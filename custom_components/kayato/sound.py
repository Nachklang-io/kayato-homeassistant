"""How the record sounds: tone and pitch by Music Assistant's filters, noise and the needle's landing laid over the music.

Both belong to the speakers and not to the turntable, so they are only borrowed: what was set there before comes back
when the needle has been up for a while, and also after Home Assistant has been stopped in between.
"""

from __future__ import annotations

import asyncio
import logging
import secrets
import time
from collections.abc import Callable
from dataclasses import asdict, dataclass
from typing import TYPE_CHECKING, Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.network import NoURLAvailableError, get_url

from . import noises
from .const import DOMAIN

if TYPE_CHECKING:
    from music_assistant_client import MusicAssistantClient

_LOGGER = logging.getLogger(__name__)
# seconds without the needle until the speakers get back what they had
REST = 20.0
# seconds in which the landing belongs to a stream that begins: some are opened twice
LANDS = 12.0
# what can be set, from where to where
RANGES: dict[str, tuple[float, float, float]] = {"bass": (-10, 10, 1), "treble": (-10, 10, 1), "balance": (-100, 100, 5), "pitch": (-12, 12, 0.1), "noise": (0, 100, 1)}


@dataclass
class Tone:
    """What the ear gets. Bass and treble in decibels, the pitch in semitones."""

    bass: float = 0.0
    treble: float = 0.0
    balance: float = 0.0
    pitch: float = 0.0
    noise: float = 0.0
    needle: bool = False

    @property
    def runs_in(self) -> bool:
        """The groove itself can be heard, also before the music."""
        return self.noise > 0 or self.needle

    def filters(self) -> list[dict[str, Any]]:
        """As Music Assistant wants them."""
        out: list[dict[str, Any]] = []
        if self.bass or self.treble:
            out.append({"type": "tone_control", "enabled": True, "bass_level": self.bass, "mid_level": 0.0, "treble_level": self.treble})
        if self.balance:
            out.append({"type": "balance", "enabled": True, "balance": self.balance})
        if self.pitch:
            out.append({"type": "transpose", "enabled": True, "semitones": self.pitch})
        return out


def mixed(theirs: dict[str, Any], ours: list[dict[str, Any]]) -> dict[str, Any]:
    """The speaker's own filters, if they are on, and behind them those of the turntable."""
    if not ours:
        return theirs
    if not theirs.get("enabled"):
        return {"enabled": True, "filters": ours, "input_gain": 0.0, "output_gain": 0.0, "preset_id": None}
    return {**theirs, "filters": [*theirs.get("filters", []), *ours], "preset_id": None}


def is_groove(uri: str) -> bool:
    """Whether something in a player's queue is our silent groove."""
    return f"/api/{DOMAIN}/sound/" in uri


def same(a: dict[str, Any], b: dict[str, Any]) -> bool:
    """Whether two setups of filters sound the same."""
    return all(a.get(k) == b.get(k) for k in ("enabled", "filters", "input_gain", "output_gain"))


def unmixed(now: dict[str, Any], theirs: dict[str, Any], ours: list[dict[str, Any]]) -> dict[str, Any]:
    """What the speaker gets back. What somebody has changed in the meantime stays, only our filters go."""
    if same(now, mixed(theirs, ours)):
        return theirs
    left = [f for f in now.get("filters", []) if f not in ours]
    return {**now, "filters": left, "enabled": bool(now.get("enabled")) and (bool(left) or bool(theirs.get("enabled")))}


class Sound:
    """Sets the speakers before the needle comes down, and gives them back."""

    def __init__(self, hass: HomeAssistant, mass: Callable[[], MusicAssistantClient], changed: Callable[[], None]) -> None:
        """`changed` is called when something is to be kept or shown."""
        self.hass, self._mass, self._changed = hass, mass, changed
        self.tone = Tone()
        # the address of the noise is its own secret: Music Assistant cannot sign in here
        self.key = secrets.token_urlsafe(18)
        self._source = ""
        self.trouble = ""
        # player -> what it had, and what it was given
        self.borrowed: dict[str, dict[str, Any]] = {}
        self._landed = -LANDS * 2
        self._timers: dict[str, CALLBACK_TYPE] = {}
        self._lock = asyncio.Lock()

    def saved(self) -> dict[str, Any]:
        """What outlives a restart."""
        return {"tone": asdict(self.tone), "key": self.key, "source": self._source, "borrowed": self.borrowed}

    def restore(self, data: dict[str, Any]) -> None:
        """Puts it back."""
        self.tone = Tone(**{k: v for k, v in data.get("tone", {}).items() if k in Tone.__dataclass_fields__})
        self.key, self._source = data.get("key", self.key), data.get("source", "")
        self.borrowed = data.get("borrowed", {})

    def set(self, name: str, value: float | bool) -> bool:
        """Changes one thing; says whether it is another now."""
        if name != "needle":
            low, high, step = RANGES[name]
            value = round(min(high, max(low, round(float(value) / step) * step)), 1) + 0.0
        if getattr(self.tone, name) == value:
            return False
        setattr(self.tone, name, value)
        self.trouble = ""
        return True

    # -- the files ---------------------------------------------------------------------------------------------------

    def _url(self, name: str) -> str:
        base = get_url(self.hass, allow_external=False, allow_cloud=False, prefer_external=False)
        return f"{base}/api/{DOMAIN}/sound/{self.key}/{name}.wav"

    def run_in(self) -> str:
        """The silent groove before the first title, as Music Assistant finds it."""
        return f"builtin://track/{self._url('groove')}"

    def lands(self) -> bool:
        """Whether a stream that begins now begins with the landing."""
        return time.monotonic() - self._landed < LANDS

    async def ready(self) -> None:
        """Makes the noise, which takes a moment, before it is needed."""
        if self.tone.runs_in:
            await self.hass.async_add_executor_job(self._make, int(self.tone.noise))

    @staticmethod
    def _make(level: int) -> None:
        noises.turns(level)
        noises.landing()

    # -- the speakers ------------------------------------------------------------------------------------------------

    def _playing(self, queue: str) -> bool:
        return bool((q := self._mass().player_queues.get(queue)) and q.state == "playing")

    async def _hush(self, queue: str) -> None:
        """A change while something plays makes Music Assistant begin anew, once for each: better after a pause."""
        if self._playing(queue):
            await self._mass().player_queues.pause(queue)
            for _ in range(20):
                await asyncio.sleep(0.1)
                if not self._playing(queue):
                    return

    def land(self, lands: bool) -> None:
        """The next stream begins with the landing, or not."""
        self._landed = time.monotonic() if lands and self.tone.needle else -LANDS * 2

    async def before(self, player: str, queue: str) -> None:
        """The needle is about to come down: `player` renders the sound, `queue` holds the titles."""
        async with self._lock:
            if stop := self._timers.pop(player, None):
                stop()
            trouble = ""
            try:
                await self._filters(player, queue)
            except Exception as e:  # noqa: BLE001  without the filters the music plays all the same
                _LOGGER.warning("The filters could not be set: %s", e)
                trouble = "tone_failed"
            try:
                await self._noise(player, queue)
            except NoURLAvailableError:
                trouble = "noise_no_url"
            except Exception as e:  # noqa: BLE001
                _LOGGER.warning("The noise could not be added: %s", e)
                trouble = "noise_method" if self._refused(e) else "noise_failed"
            if trouble != self.trouble:
                self.trouble = trouble
            self._changed()

    @staticmethod
    def _refused(e: Exception) -> bool:
        from music_assistant_models.errors import InvalidCommand  # noqa: PLC0415  comes with Music Assistant

        return isinstance(e, InvalidCommand)

    async def _filters(self, player: str, queue: str) -> None:
        ours, lent, mass = self.tone.filters(), self.borrowed.get(player, {}), self._mass()
        if lent.get("ours", []) == ours:
            return
        now = await mass.send_command("config/players/dsp/get", player_id=player)
        theirs = unmixed(now, lent["dsp"], lent["ours"]) if "dsp" in lent else now
        await self._hush(queue)
        # kept first: if everything stops here, it is known what to give back
        self.borrowed[player] = {**lent, "dsp": theirs, "ours": ours}
        self._changed()
        await mass.send_command("config/players/dsp/save", player_id=player, config=mixed(theirs, ours))
        if not ours:
            self._forget(player, "dsp", "ours")

    async def _noise(self, player: str, queue: str) -> None:
        lent, mass = self.borrowed.get(player, {}), self._mass()
        if not self.tone.runs_in:
            if "overlay" in lent:
                await self._hush(queue)
                await self._quiet(player)
            return
        await self.ready()
        url = self._url("needle")
        if url != self._source:
            await mass.send_command("ambient_sounds/add_sound", url=url, name="KAYATO")
            if self._source:
                await mass.send_command("ambient_sounds/remove_sound", url=self._source)
            self._source = url
        q = mass.player_queues.get(queue)
        source = f"ambient_sounds://sound_effect/{url}"
        if q and q.overlay_enabled and q.overlay_volume == 100 and q.overlay_source and q.overlay_source.uri == source:
            return
        await self._hush(queue)
        if "overlay" not in lent:
            had = {"enabled": bool(q and q.overlay_enabled), "source": q.overlay_source.uri if q and q.overlay_source else None, "volume": q.overlay_volume if q else 100}
            self.borrowed[player] = {**lent, "overlay": had, "queue": queue}
            self._changed()
        try:
            await mass.send_command("player_queues/overlay", queue_id=queue, enabled=True, source=source, volume=100)
        except Exception:
            self._forget(player, "overlay", "queue")
            raise

    async def _quiet(self, player: str) -> None:
        """The noise goes, and what the player had laid over its music comes back."""
        lent, mass = self.borrowed.get(player, {}), self._mass()
        had, queue = lent["overlay"], lent["queue"]
        q = mass.player_queues.get(queue)
        if q and q.overlay_source and is_groove(q.overlay_source.uri):
            await mass.send_command("player_queues/overlay", queue_id=queue, enabled=had["enabled"], volume=had["volume"], **({"source": had["source"]} if had["source"] else {}))
        self._forget(player, "overlay", "queue")

    def _forget(self, player: str, *names: str) -> None:
        left = {k: v for k, v in self.borrowed.get(player, {}).items() if k not in names}
        if left:
            self.borrowed[player] = left
        else:
            self.borrowed.pop(player, None)
        self._changed()

    @callback
    def after(self, player: str, wait: float = REST) -> None:
        """The needle is up; if it stays there, the speakers get back what they had."""
        if player not in self.borrowed:
            return
        if stop := self._timers.pop(player, None):
            stop()

        async def back(_now: Any) -> None:
            self._timers.pop(player, None)
            await self.give_back(player)

        self._timers[player] = async_call_later(self.hass, wait, back)

    async def give_back(self, player: str) -> None:
        """The speakers are again as they were."""
        async with self._lock:
            lent = self.borrowed.get(player)
            if not lent:
                return
            try:
                if "overlay" in lent:
                    await self._quiet(player)
                if "dsp" in lent:
                    now = await self._mass().send_command("config/players/dsp/get", player_id=player)
                    await self._mass().send_command("config/players/dsp/save", player_id=player, config=unmixed(now, lent["dsp"], lent["ours"]))
                    self._forget(player, "dsp", "ours")
            except Exception as e:  # noqa: BLE001  it stays in the books and is tried again
                _LOGGER.debug("Not given back yet: %s", e)

    async def close(self) -> None:
        """Everything goes back now."""
        for stop in self._timers.values():
            stop()
        self._timers.clear()
        for player in list(self.borrowed):
            try:
                async with asyncio.timeout(5):
                    await self.give_back(player)
            except TimeoutError:
                return

    async def allow(self, player: str) -> None:
        """Lets Music Assistant send this player one continuous stream, which the noise needs."""
        await self._mass().send_command("config/players/save", player_id=player, values={"playback_method": "continuous"})
        self.trouble = ""
        self._changed()

