"""The stack's state: where the needle is, and when the player has to sound. No Home Assistant in here.

All clients see the same state. A place in the groove is `at`, true at the time `stamp`; while `runs` it goes on from
there with the clock, but not past `hold`: that is where the needle waits until the player really sounds.
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, Protocol

from . import arm
from .record import LEAD_IN, Record, Side

_LOGGER = logging.getLogger(__name__)
# a side in a player's queue: player, album, side, how often the album was pressed anew, and whether the groove before it sounds
type Key = tuple[str, str, int, int, bool]
# seconds: how long a hand needs for a record, how long the player may take to sound
HAND = {"put": 2.4, "turn": 1.7, "off": 1.8}
PATIENCE = 20.0
# a first guess of how long a player takes from the command to the sound, and how fast that is learned
LATENCY = 2.0
LEARN = 0.4
# seconds after the change of titles in which a player may still name the one before
MIXED = 4.0
# seconds that a title must have run before the player is believed
MOVED = 0.7
# seconds after a command in which the figures still become better
SETTLE = 9.0
# seconds until a finger is on the key after the ear has heard something
REACTION = 0.2


@dataclass
class Report:
    """What the player says about itself."""

    player: str
    playing: bool
    index: int | None
    uri: str | None
    elapsed: float
    updated: float
    ended: bool = False


class Music(Protocol):
    """What plays the titles."""

    async def load(self, player: str, uris: list[str], runs_in: bool = False) -> None:
        """Lay the titles ready without playing them; if it `runs_in`, the groove before them too."""

    async def prepare(self, player: str) -> None:
        """Give the player the tone of the record; does nothing when it has it."""

    async def play(self, player: str, index: int, seek: int, lands: bool = False) -> None:
        """Play the title `index` from second `seek`; -1 is the groove before the first. `lands`: with the needle's landing."""

    async def look(self, player: str) -> Report | None:
        """Where the player is just now."""

    async def pause(self, player: str) -> None:
        """Be silent."""

    def leave(self, player: str, taken: bool = False) -> None:
        """The player is somebody else's now."""

    async def volume(self, player: str, level: float) -> None:
        """Set the volume, 0 to 1."""


class Stack:
    """The turntable, and the player that it sounds from."""

    def __init__(self, music: Music, clock: Callable[[], float], changed: Callable[[], None], limit: float = 1.0) -> None:
        """`clock` gives seconds since 1970, `changed` is called after every change."""
        self._music, self._clock, self._changed = music, clock, changed
        self.limit = limit
        self.player: str | None = None
        self.volume = 0.0
        self._volume_at = 0.0
        # turntable
        self.lid, self.fast, self.cue_up, self.motor = False, False, False, False
        self.record: Record | None = None
        self.side = 0
        # the album's name is on the label
        self.print = False
        # the same record as the archives know it: its titles change their places as soon as the arm rests
        self._better: Record | None = None
        self._pressed = 0
        self.act, self.act_at = "none", 0.0
        self.phase = "rest"
        self.at, self.stamp, self.runs, self.touch = 0.0, 0.0, False, 0.0
        self.hold: float | None = None
        self._yaw, self._home_at = arm.REST, 0.0
        self._next: Callable[[], None] | None = None
        self.holder: object | None = None
        # sound
        self.sound = "off"
        # the groove itself is heard, from the moment when the needle touches it
        self.runs_in = False
        self.latency: dict[str, float] = {}
        self.ear: dict[str, float] = {}
        self.delay: float | None = None
        self.note, self.note_at = "", 0.0
        self._fresh = True
        self._asked, self._ask_index, self._ask_seek, self._due_at, self._began = 0.0, 0, 0, 0.0, 0.0
        self._quiet: float | None = None
        self._loaded: Key | None = None
        self._loading: Key | None = None
        self._ended = False
        self._heard_at: float | None = None
        self._latency_was: float | None = None
        self._turn = 0
        self._lock = asyncio.Lock()
        self._tasks: set[asyncio.Task[None]] = set()
        self._timer: asyncio.TimerHandle | None = None

    # -- what there is -----------------------------------------------------------------------------------------------

    def clock(self) -> float:
        """Now."""
        return self._clock()

    def groove(self) -> Side | None:
        """The side that faces up."""
        if self.record and self.side < len(self.record.sides):
            return self.record.sides[self.side]
        return None

    def place(self, now: float | None = None) -> float:
        """Second of the side under the needle."""
        at = self._free(self._clock() if now is None else now)
        return at if self.hold is None else min(at, self.hold)

    def _free(self, now: float) -> float:
        return self.at + max(0.0, now - self.stamp) if self.runs else self.at

    @property
    def lead(self) -> float:
        """Seconds that the player is told ahead of the needle."""
        p = self.player or ""
        return min(12.0, max(0.0, self.latency.get(p, LATENCY) + self.ear.get(p, 0.0)))

    def state(self) -> dict[str, Any]:
        """Everything that a card shows."""
        now, r, side = self._clock(), self.record, self.groove()
        cut = side.find(self.place(now))[0] if side else -1
        return {
            "now": now, "player": self.player, "print": self.print,
            "volume": self.volume, "limit": self.limit, "lid": self.lid, "fast": self.fast, "cue_up": self.cue_up, "motor": self.motor,
            "act": self.act, "act_at": self.act_at, "phase": self.phase, "at": self.at, "stamp": self.stamp, "runs": self.runs, "touch": self.touch, "hold": self.hold,
            "sound": self.sound, "delay": self.delay, "lead": self.lead, "note": self.note, "note_at": self.note_at, "side": self.side, "cut": cut,
            "record": r and {"uri": r.uri, "name": r.name, "artist": r.artist, "size": r.size, "rpm": r.rpm, "sides": len(r.sides)},
            "groove": side and {"secs": side.secs, "cuts": [{"uri": c.uri, "at": c.at, "title": c.title, "secs": c.secs} for c in side.cuts]},
        }

    def saved(self) -> dict[str, Any]:
        """What outlives a restart."""
        return {
            "player": self.player, "print": self.print, "lid": self.lid, "side": self.side,
            "record": self.record and self.record.as_dict(), "latency": self.latency, "ear": self.ear,
        }

    def restore(self, data: dict[str, Any]) -> None:
        """Puts everything back; the arm is on its rest."""
        self.player, self.print = data.get("player"), data.get("print", False)
        self.lid, self.side = data.get("lid", False), data.get("side", 0)
        self.latency, self.ear = dict(data.get("latency", {})), dict(data.get("ear", {}))
        if data.get("record"):
            self.record = Record.from_dict(data["record"])
            self.fast = self.record.rpm > 40

    # -- hands on the unit -------------------------------------------------------------------------------------------

    def set_volume(self, level: float) -> None:
        """The volume. The player gets the newest value only."""
        self.volume = max(0.0, min(self.limit, level))
        self._volume_at = self._clock()
        if self.player:
            self._do(self._send_volume(self.player, self.volume))
        self._changed()

    def player_volume(self, player: str, level: float) -> None:
        """The player's volume was changed elsewhere."""
        if player == self.player and self._clock() - self._volume_at > 2.0 and abs(level - self.volume) > 0.004:
            self.volume = level
            self._changed()

    def set_player(self, player: str | None, level: float | None = None) -> None:
        """Another player takes over where the needle is."""
        if player != self.player:
            self._silence()
            self.player, self._loaded = player, None
            if level is not None:
                self.volume = level
        self._go()

    def retune(self, runs_in: bool) -> None:
        """The record is to sound otherwise: a player that sounds begins anew where the needle is."""
        self.runs_in = runs_in
        if self.sound in ("asked", "on"):
            self._turn += 1
            self.at, self.stamp = self.place(), max(self._clock(), self.stamp)
            self.sound, self.hold, self._quiet, self._fresh = "off", None, None, False
        self._go()

    def set_lid(self, is_open: bool) -> None:
        """The dust cover."""
        self.lid = is_open
        self._changed()

    def set_fast(self, fast: bool) -> None:
        """SPEED: 45 instead of 33. The player cannot play faster: only the platter turns so."""
        self.fast = fast
        self._changed()

    def set_print(self, on: bool) -> None:
        """TITLE."""
        self.print = on
        self._changed()

    @property
    def started(self) -> bool:
        """PLAY/STOP is down."""
        return self.phase in ("lead", "play", "hand") or (self.motor and self.phase == "rest")

    def press_start(self) -> None:
        """PLAY/STOP."""
        if self.started:
            self._home()
        elif self.phase == "home":
            self._next = self.start
        else:
            self.start()
        self._go()

    def start(self, sec: float = 0.0) -> None:
        """The automatic leads the arm over the record, or over a second of its side."""
        now, side = self._clock(), self.groove()
        if self.act != "none" or self._next:
            # after what still has to be done, such as another record
            first = self._next

            def then() -> None:
                if first:
                    first()
                self.start(sec)
            self._next = then
            return
        self.motor = True
        if not side or not self.record:
            self._changed()
            return
        if self.phase in ("play", "lead"):
            self._yaw = arm.yaw_at(self.record.size, side.secs, max(0.01, self.place(now)))
        self._silence()
        sec = max(0.0, min(sec, side.secs - 1))
        to = arm.yaw_at(self.record.size, side.secs, sec)
        self.phase, self._yaw = "lead", self._yaw if self.phase != "rest" else arm.REST
        self.touch = now + arm.RISE + arm.travel(self._yaw, to) + arm.FALL
        self._land(sec, self.touch)
        if self.player and not self.cue_up:
            self._do(self._prepare(self.player))  # while the arm is on its way there is time for it
        self._go()

    def stop(self) -> None:
        """The arm goes to its rest."""
        self._next = None
        self._home()
        self._go()

    def set_cue(self, up: bool) -> None:
        """ARM ELEVATION."""
        if up == self.cue_up:
            return
        now = self._clock()
        self.cue_up = up
        if self.phase in ("lead", "play"):
            if up:
                self.at, self.runs = self.place(now), False
                self._silence()
            else:
                self._land(self.at, max(self.touch if self.phase == "lead" else 0.0, now + arm.FALL))
        self._go()

    def take(self, holder: object) -> None:
        """A hand takes the arm."""
        if self.act != "none":
            return
        self.at, self.runs, self.hold = self.place(), False, None
        self._silence()
        self.phase, self.holder, self._next = "hand", holder, None
        self._go()

    def let_go(self, holder: object, sec: float | None) -> None:
        """The hand lets the needle down at a second of the side, or puts the arm on its rest (None)."""
        side = self.groove()
        if self.phase != "hand" or holder is not self.holder:
            return
        self.holder = None
        if sec is None or not side or not self.record:
            self._home()
        else:
            self.phase, self.motor = "play", True
            sec = max(0.0, min(sec, side.secs - 1))
            self._land(sec, self._clock() + arm.FALL)
            self.touch = self.stamp
        self._go()

    def gone(self, holder: object) -> None:
        """A client has left; what it held falls to its rest."""
        if self.holder is holder:
            self.let_go(holder, None)

    def put(self, record: Record) -> None:
        """Lays a record on the platter."""
        def lay() -> None:
            self.record, self.side, self.fast, self.lid, self._loaded, self._better = record, 0, record.rpm > 40, True, None, None
            self._hand("put")
        self._when_free(lay)

    def press_anew(self, record: Record) -> None:
        """The archives know better how the album on the platter was pressed."""
        if self.record and record.uri == self.record.uri:
            self._better = record
            self._go()

    def _swap(self) -> None:
        new, old = self._better, self.record
        self._better = None
        if not new or not old or new.uri != old.uri or new == old:
            return
        other = (new.size, new.rpm) != (old.size, old.rpm)
        self.record, self._loaded = new, None
        self._pressed += 1
        self.side = min(self.side, len(new.sides) - 1)
        if other:
            self.side, self.fast = 0, new.rpm > 40
            if self.lid:  # another record: the hand changes it
                self.act, self.act_at, self.at = "put", self._clock(), 0.0

    def step(self, by: int) -> None:
        """To the next title of the side, or back: first to the beginning of this one."""
        side = self.groove()
        if not side:
            return
        at = self.place()
        i, into = side.find(at) if self.phase == "play" else (-1, 0.0)
        to = i + by if by > 0 or into < 4 else i
        if to < len(side.cuts):
            self.start(side.cuts[to].at if to > 0 else 0.0)

    def turn(self) -> None:
        """Turns the record over."""
        def over() -> None:
            if not self.record or self.side ^ 1 >= len(self.record.sides):
                self.say("one_side" if self.record else "no_record")
                return
            self.side ^= 1
            self.lid, self._loaded = True, None
            self._hand("turn")
        self._when_free(over)

    def other(self, side: int) -> None:
        """Lays another record of the same album on."""
        def lay() -> None:
            if self.record and 0 <= side < len(self.record.sides):
                self.side, self.lid, self._loaded = side, True, None
                self._hand("put")
        self._when_free(lay)

    def off(self) -> None:
        """Takes the record off."""
        def away() -> None:
            if self.record:
                self.lid = True
                self._hand("off")
        self._when_free(away)

    def heard(self) -> None:
        """Somebody hears the sound begin: that corrects what the player says about itself."""
        if self.sound not in ("asked", "on") or not self.player or not self._asked or self._clock() > self._asked + 20:
            return
        self._heard_at = self._clock() - REACTION
        if self.sound == "on":
            self._learn(self._began)
        self._changed()

    def set_ear(self, late: float) -> None:
        """The correction by hand."""
        if self.player:
            self.ear[self.player], self._heard_at = min(8.0, max(-3.0, late)), None
            self._changed()

    def say(self, note: str) -> None:
        """A word for the people at the cards."""
        self.note, self.note_at = note, self._clock()
        self._changed()

    # -- the mechanics -----------------------------------------------------------------------------------------------

    def _hand(self, act: str) -> None:
        self.act, self.act_at, self.at = act, self._clock(), 0.0
        self._go()

    def _when_free(self, then: Callable[[], None]) -> None:
        if self.act == "none" and self.phase == "rest":
            self.motor = False
            then()
        else:
            self._next = then
            if self.phase in ("lead", "play", "hand"):
                self._home()
        self._go()

    def _land(self, sec: float, when: float) -> None:
        """The needle will be in the groove at `when`."""
        self.at, self.stamp, self.runs, self.hold, self._fresh = sec, when, not self.cue_up, None, True

    def _home(self) -> None:
        now, side = self._clock(), self.groove()
        self._silence()
        self.motor = False
        if self.phase in ("lead", "play", "hand") and self.record and side:
            self.at = self.place(now)
            self._yaw = arm.yaw_at(self.record.size, side.secs, self.at)
            self.phase, self._home_at = "home", now + arm.RISE + arm.travel(self._yaw, arm.REST) + arm.FALL
        elif self.phase != "home":
            self.phase = "rest"
        self.runs, self.hold, self.holder = False, None, None

    def _audible(self) -> bool:
        return bool(self.player and not self.cue_up and self.groove())

    def _target(self) -> tuple[float, float]:
        """When the next sound belongs, and which second of the side it is."""
        now = self._clock()
        if self._fresh and self.runs_in:
            return self.stamp, self.at
        if self._fresh:
            return self.stamp + max(0.0, LEAD_IN - self.at), max(LEAD_IN, self.at)
        first = 0.0 if self.runs_in else LEAD_IN
        when = max(now + self.lead, self.stamp + max(0.0, first - self.at))
        return when, self._free(when)

    def _go(self) -> None:
        """Does what is due now, and comes again when the next thing is."""
        now = self._clock()
        due: list[float] = []
        if self.act != "none":
            if now >= self.act_at + HAND[self.act]:
                if self.act == "off":
                    self.record, self.side = None, 0
                self.act = "none"
            else:
                due.append(self.act_at + HAND[self.act])
        if self.phase == "home":
            if now >= self._home_at:
                self.phase, self.at, self._yaw = "rest", 0.0, arm.REST
            else:
                due.append(self._home_at)
        if self.phase == "lead":
            if now >= self.touch:
                self.phase = "play"
            else:
                due.append(self.touch)
        if self._better and self.act == "none" and self.phase == "rest" and not self.motor and not self._next:
            self._swap()
            if self.act != "none":
                due.append(self.act_at + HAND[self.act])
        side = self.groove()
        if self._quiet is not None and self.sound == "on" and side:
            if self._ended or self.place(now) > side.secs - 6:
                self._home()
                due.append(self._home_at)
            elif now >= self._quiet + 1.5:  # paused elsewhere: the lift shows it
                self.at, self.runs, self.cue_up, self.sound = self.place(self._quiet), False, True, "off"
                self._turn += 1
                self._music.leave(self.player or "")
            else:
                due.append(self._quiet + 1.5)
        if self.phase == "play" and side and self.runs and self.hold is None:
            # a player that sounds says itself when it is through
            end = self.stamp + side.secs - self.at + (4.0 if self.sound == "on" else 0.2)
            if now >= end:
                self._home()
                due.append(self._home_at)
            else:
                due.append(end)
        if self._next and self.act == "none" and self.phase == "rest":
            then, self._next = self._next, None
            then()  # comes back here
            return
        if self._audible() and self.phase in ("lead", "play", "hand"):
            key = self._key()
            if self._loaded != key:
                if self._loading != key:
                    self._loading = key
                    self._do(self._load(key))
            elif self.sound == "off" and self.phase != "hand":
                when, sec = self._target()
                if now >= when - self.lead - 0.01:
                    self._ask(when, sec)
                else:
                    due.append(when - self.lead)
        elif self.sound != "off":
            self._silence()
        if self.sound == "asked":
            if self._asked and now > self._asked + PATIENCE:
                self.sound, self.hold, self._fresh = "failed", None, False
                self.say("no_sound")
            else:
                due.append((self._asked or now) + PATIENCE + 0.1)
        if self._timer:
            self._timer.cancel()
            self._timer = None
        if due:
            self._timer = asyncio.get_running_loop().call_later(max(0.005, min(due) - now), self._go)
        self._changed()

    # -- the player --------------------------------------------------------------------------------------------------

    def _key(self) -> Key:
        assert self.player and self.record
        return self.player, self.record.uri, self.side, self._pressed, self.runs_in

    def _do(self, job: Any) -> None:
        task = asyncio.get_running_loop().create_task(job)
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def _send_volume(self, player: str, level: float) -> None:
        async with self._lock:
            if level == self.volume and player == self.player:
                await self._try(self._music.volume(player, level))

    async def _try(self, job: Any) -> bool:
        try:
            async with asyncio.timeout(PATIENCE):
                await job
        except Exception as e:  # noqa: BLE001  whatever the player's side throws, the turntable goes on
            _LOGGER.warning("The player did not obey: %s", e or type(e).__name__)
            return False
        return True

    async def _prepare(self, player: str) -> None:
        async with self._lock:
            if player == self.player and self.phase == "lead" and self.sound == "off":
                await self._try(self._music.prepare(player))

    async def _load(self, key: Key) -> None:
        async with self._lock:
            side = self.groove()
            if not side or not self.player or not self.record or self._key() != key:
                self._loading = None
                return
            done = await self._try(self._music.load(key[0], [c.uri for c in side.cuts], key[4]))
            self._loading = None
            if done:
                self._loaded = key
        if done:
            self._go()
        else:
            self.say("no_load")
            self._home()
            self._go()

    def _ask(self, when: float, sec: float) -> None:
        side = self.groove()
        assert side and self.player
        self._turn += 1
        index, into = (-1, max(0.0, sec)) if self.runs_in and sec < side.cuts[0].at else side.find(sec)
        self.sound, self._due_at, self._asked, self._heard_at = "asked", when, 0.0, None
        lands = self._fresh
        if self._fresh:
            self.hold = max(sec, self.at)
        self._ask_index, self._ask_seek = index, int(into)
        self._do(self._play(self._turn, self.player, index, int(into), lands))

    async def _play(self, turn: int, player: str, index: int, seek: int, lands: bool) -> None:
        async with self._lock:
            if turn != self._turn or self.sound != "asked":
                return
            await self._try(self._music.prepare(player))
            if turn != self._turn or self.sound != "asked":
                return
            self._asked = self._clock()
            done = await self._try(self._music.play(player, index, seek, lands))
        if done and turn == self._turn:
            self._do(self._watch(turn, player))
        if not done and turn == self._turn:
            self._home()
            self.say("no_sound")
        self._go()

    def _silence(self) -> None:
        """The player is silent; the record may go on turning."""
        if self.sound in ("asked", "on") and self.player:
            self._do(self._pause(self._turn, self.player))
        if self.sound != "off" and self.hold is not None:
            self.at, self.stamp = self.place(), max(self._clock(), self.stamp)
        self.sound, self.hold, self._quiet = "off", None, None
        self._fresh = False
        self._turn += 1

    async def _pause(self, turn: int, player: str) -> None:
        async with self._lock:
            # a new command that waits behind this one makes the pause needless only on the same player
            await self._try(self._music.pause(player))

    def _learn(self, began: float) -> None:
        """The sound began then. The figures of the first seconds are the better the later they come."""
        assert self.player
        took, old = began - self._asked, self._latency_was
        if not -0.5 < took < 15:
            return
        took = max(0.0, took)
        self._began = began
        self.latency[self.player] = took if old is None else old + (took - old) * LEARN
        if self._heard_at is not None:
            self.ear[self.player] = min(8.0, max(-3.0, self._heard_at - began))
        self.delay = began + self.ear.get(self.player, 0.0) - self._due_at

    async def _watch(self, turn: int, player: str) -> None:
        """Music Assistant reports changes only. While a side plays, it is asked where it is."""
        while turn == self._turn and self.sound in ("asked", "on"):
            since = self._clock() - self._asked
            await asyncio.sleep(0.5 if self.sound == "asked" else 1.5 if since < SETTLE else 10)
            try:
                async with asyncio.timeout(5):
                    news = await self._music.look(player)
            except Exception as e:  # noqa: BLE001
                _LOGGER.debug("No figures: %s", e)
                continue
            if news and turn == self._turn:
                self.report(news)

    def report(self, r: Report) -> None:
        """News from the player."""
        _LOGGER.debug("%s, %s", self.sound, r)
        side = self.groove()
        if r.player != self.player or not side:
            return
        first = self.runs_in and r.index == -1 and r.uri is None
        ours = first or (r.index is not None and 0 <= r.index < len(side.cuts) and r.uri in (None, side.cuts[r.index].uri))

        def second(index: int) -> float:
            return side.cuts[index].at if index >= 0 else 0.0
        # the groove before the first title is so short that a report may come only after it
        near = r.index == self._ask_index or (self._ask_index == -1 and r.index == 0)
        if self.sound == "off":
            if r.uri and not ours:
                self._loaded = None
            return
        if self.sound != "on":
            if not self._asked or r.updated < self._asked or not r.playing or not ours or not near:
                return
            assert r.index is not None
            gone = second(r.index) + r.elapsed - second(self._ask_index) - self._ask_seek
            # many players say "playing" as soon as they are asked: only when their clock goes on they are believed
            if gone < 0 or gone > 60 or self._clock() - (r.updated - gone) < MOVED:
                return
            self._latency_was = self.latency.get(self.player)
            self._learn(r.updated - gone)
            self.sound, self.hold, self._fresh, self._quiet = "on", None, False, None
        elif r.index is None and r.playing:
            return
        elif r.uri and not ours:
            # somebody plays something else there: the player is theirs
            self.sound, self._loaded = "off", None
            self._music.leave(r.player, True)
            self._home()
            self.say("taken")
            self._go()
            return
        elif not r.playing:
            # between two titles a player may fall silent for a moment
            if self._quiet is None:
                self._quiet = self._clock()
            self._ended = r.ended
            self._go()
            return
        if r.index is None:
            return
        self._quiet = None
        now = self._clock()
        # at the change of titles the figures are mixed up for a moment
        lasts = side.cuts[0].secs if self._ask_index < 0 else side.cuts[self._ask_index].secs - self._ask_seek
        if near and now < self._asked + SETTLE and lasts > SETTLE + 4:
            self._learn(r.updated - second(r.index) - r.elapsed + second(self._ask_index) + self._ask_seek)
        # what the ear hears is a little behind what the player says
        at = second(r.index) + r.elapsed + (now - r.updated) - self.ear.get(self.player, 0.0)
        here = self.place(now)
        if self.runs and r.index + 1 < len(side.cuts) and at < side.cuts[r.index + 1].at <= here < side.cuts[r.index + 1].at + MIXED and here - at < 2 * MIXED:
            return  # the title before is still named, though the next one has begun
        if not self.runs or abs(at - here) > 0.25:
            self.at, self.stamp, self.runs = max(0.0, at), now, True
        self._go()

    async def close(self) -> None:
        """Home Assistant stops, or the integration goes away."""
        if self.phase not in ("rest", "home"):
            self._next = None
            self._home()
        if self._timer:
            self._timer.cancel()
        self._turn += 1
        if self._tasks:
            await asyncio.wait(self._tasks, timeout=5)
        if self._timer:
            self._timer.cancel()
