"""The records that were put on, with what is known of their pressings and what hands have chosen for them."""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field, replace
from typing import Any

from . import archive as ar
from . import vinyl
from .const import DOMAIN
from .favorites import kind_of
from .finder import Finder, Gone
from .look import PART
from .music import Album, Music
from .pictures import FRESH, Pictures
from .record import Record, press

_LOGGER = logging.getLogger(__name__)
# how many sleeves are in the stand, and how many are remembered for their choices
ROW, KEPT = 50, 2000
# seconds until somebody who did not answer is asked again, and how often
AGAIN, TIMES = 90.0, 4
# seconds that a list of pressings is good for
LISTS = 3600.0


@dataclass
class Sleeve:
    """An album that has been on the platter, or for which something was chosen."""

    uri: str
    name: str
    artist: str
    year: int | None = None
    image: str | None = None
    size: int = 30
    # it has been on the platter
    played: bool = False
    # when that was last, in milliseconds since 1970; before that was kept only the order is known: 1, 2, 3 ...
    when: int = 0
    # of a single song its length
    secs: int = 0
    # what was found by itself, and the version that a hand has chosen with what was found of it
    auto: ar.Art = field(default_factory=ar.Art)
    pick: str = ""
    front: bool = False
    own: ar.Art = field(default_factory=ar.Art)
    # the words for the vinyl that a hand has set
    dye: str = ""
    # side -> the picture on it that a hand has chosen, see `archive.is_print`
    prints: dict[str, str] = field(default_factory=dict)
    # record of the album -> whether a hand wants the picture on the whole of it, or in its middle only
    wholes: dict[str, bool] = field(default_factory=dict)

    @property
    def theirs(self) -> set[str]:
        """The releases at Discogs that chosen pictures belong to."""
        return {r for p in self.prints.values() if ar.is_number(r := p.partition("/")[0])}

    @property
    def art(self) -> ar.Art:
        """What counts."""
        if not self.pick:
            return self.auto
        return replace(self.auto, pages=[], back=False) if self.pick == ar.OWN else self.own

    def as_dict(self) -> dict[str, Any]:
        """For the storage."""
        return {**self.__dict__, "auto": self.auto.as_dict(), "own": self.own.as_dict()}

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Sleeve:
        """From the storage."""
        return cls(**{**data, "auto": ar.Art.from_dict(data["auto"]), "own": ar.Art.from_dict(data["own"])})


class Shelf:
    """`changed` is called with an album's address when something about it is new."""

    def __init__(self, music: Music, finder: Finder, pictures: Pictures, changed: Callable[[str], None], enabled: Callable[[], bool]) -> None:
        """Empty."""
        # is told of every sleeve that is new
        self.born: Callable[[Sleeve], None] = lambda _: None
        self._music, self._finder, self._pictures, self._changed, self._enabled = music, finder, pictures, changed, enabled
        self.sleeves: dict[str, Sleeve] = {}  # the newest last
        self.count = 0
        # who is being looked up, and when the pictures of Discogs came
        self.busy: set[str] = set()
        self._came: dict[str, float] = {}
        self._albums: dict[str, Album] = {}
        self._lists: dict[str, tuple[float, list[ar.Version]]] = {}
        self._jobs: dict[str, asyncio.Task[None]] = {}
        # the pictures of releases at Discogs, by their place, and when they came
        self._seen: dict[str, tuple[float, dict[int, str]]] = {}

    def saved(self) -> dict[str, Any]:
        """For the storage."""
        return {"sleeves": [s.as_dict() for s in self.sleeves.values()]}

    def restore(self, data: dict[str, Any]) -> None:
        """From the storage."""
        for row in data.get("sleeves", []):
            s = Sleeve.from_dict(row)
            self.sleeves[s.uri] = s
        for i, s in enumerate(s for s in self.sleeves.values() if s.played):
            s.when = s.when or i + 1

    def _news(self, uri: str) -> None:
        self.count += 1
        self._changed(uri)

    # -- records -----------------------------------------------------------------------------------------------------

    async def _album(self, uri: str) -> Album:
        if uri not in self._albums:
            self._albums[uri] = await self._music.album(uri)
            while len(self._albums) > 60:
                self._albums.pop(next(iter(self._albums)))
        return self._albums[uri]

    def _pressed(self, a: Album) -> Record:
        art = self._art(self.sleeves[a.uri])
        return press(a.uri, a.ask.name, a.ask.artist, a.image, a.ask.songs, art.sides, art.cut())

    async def record(self, uri: str) -> Record:
        """The album as a record; its sleeve comes to the front of the stand."""
        self._albums.pop(uri, None)  # the source may have changed it
        a = await self._album(uri)
        if not (s := self.sleeves.pop(uri, None)):
            self.born(s := Sleeve(uri, a.ask.name, a.ask.artist))
        s.name, s.artist, s.year, s.image, s.played = a.ask.name, a.ask.artist, a.year, a.image, True
        s.secs = round(a.ask.songs[0].secs) if kind_of(uri) == "track" else 0
        s.when = max(int(time.time() * 1000), 1 + max((x.when for x in self.sleeves.values()), default=0))
        self.sleeves[uri] = s
        while len(self.sleeves) > KEPT:
            self.sleeves.pop(next(iter(self.sleeves)))
        r = self._pressed(a)
        s.size = r.size
        self._news(uri)
        self.seek(uri)
        return r

    async def pressed(self, uri: str) -> Record:
        """How an album is, or would be, pressed."""
        a = await self._album(uri)
        return self._pressed(a) if uri in self.sleeves else press(a.uri, a.ask.name, a.ask.artist, a.image, a.ask.songs)

    async def again(self, uri: str) -> Record | None:
        """The record as it is known now."""
        if uri not in self.sleeves:
            return None
        r = self._pressed(await self._album(uri))
        self.sleeves[uri].size = r.size
        return r

    # -- looking things up -------------------------------------------------------------------------------------------

    def _art(self, s: Sleeve) -> ar.Art:
        """What may be shown just now."""
        if not self._enabled():
            return ar.Art()
        art = s.art
        # Discogs' pictures must not be shown for longer than six hours without asking again
        return art.lasting() if art.discogs and time.monotonic() - self._came.get(s.uri, -FRESH) >= FRESH else art

    def _known(self, release: str) -> bool:
        return time.monotonic() - self._seen.get(release, (-FRESH, {}))[0] < FRESH

    def _print(self, s: Sleeve, side: int) -> str:
        """The picture on a side: the chosen one as soon as it is there, else what was found by itself."""
        pick, art = s.prints.get(str(side), ""), self._art(s)
        if pick == ar.COVER:
            return art.pages[0] if art.pages else s.image or ""
        if not pick or not self._enabled():
            return art.label(side)
        if pick == ar.PRINTED:
            return ""
        if pick == ar.BACK:
            return art.pages[1] if art.back and len(art.pages) > 1 else art.label(side)
        if ar.is_archive(pick):
            return pick
        release, _, at = pick.partition("/")
        return (self._seen[release][1].get(int(at), "") if self._known(release) else "") or art.label(side)

    def _whole(self, s: Sleeve, disc: int) -> bool:
        """Whether a picture covers the whole record: by hand, or because it was pressed so."""
        by_hand = s.wholes.get(str(disc))
        return bool((d := vinyl.read(s.dye or self._art(s).dye(disc))) and d.look == "picture") if by_hand is None else by_hand

    def _face(self, s: Sleeve, side: int) -> str | None:
        """The picture that covers a side. A record that was not pressed so wears its sleeve: the front, and the back behind it."""
        art = self._art(s)
        cover = art.pages[0] if art.pages else s.image
        if s.prints.get(str(side), ar.PRINTED) != ar.PRINTED:
            return self._print(s, side) or cover
        if (d := vinyl.read(art.dye(side // 2))) and d.look == "picture":
            return art.label(side) or cover
        return art.pages[1] if side % 2 and art.back and len(art.pages) > 1 else cover

    def _wants(self, s: Sleeve) -> bool:
        if kind_of(s.uri) != "album":  # nobody has ever pressed it
            return False
        if any(not self._known(r) for r in s.theirs):
            return True
        if s.art.discogs:
            return time.monotonic() - self._came.get(s.uri, -FRESH) >= FRESH
        if s.pick and s.pick != ar.OWN:
            return not s.own.asked
        return not s.auto.asked or not s.auto.pages or not s.auto.sides or not s.auto.form

    def seek(self, uri: str, turn: int = 0) -> None:
        """Looks for the real thing, when something is missing."""
        s = self.sleeves.get(uri)
        if not s or not self._enabled() or uri in self._jobs or not self._wants(s):
            return
        job = self._jobs[uri] = asyncio.create_task(self._seek(s, turn))
        def done(_: asyncio.Task[None]) -> None:
            if self._jobs.get(uri) is job:
                del self._jobs[uri]
        job.add_done_callback(done)

    async def _seek(self, s: Sleeve, turn: int) -> None:
        self.busy.add(s.uri)
        short, pick = False, s.pick
        try:
            a = await self._album(s.uri)
            if pick and pick != ar.OWN:
                s.own, short = await self._finder.chosen(a.ask, pick, s.front, replace(s.own, sides=s.own.sides or s.auto.sides))
            else:
                art, short = await self._finder.look(a.ask, s.auto.lasting())
                s.auto = s.auto.lasting().newer(art)
            self._came[s.uri] = time.monotonic()
            for release in s.theirs:
                if not self._known(release):
                    self._seen[release] = time.monotonic(), dict(enumerate(await self._finder.seen(release)))
        except Gone as e:
            _LOGGER.debug("%s: %s", s.name, e)
            short = True
        except Exception as e:  # noqa: BLE001  a sleeve is no reason to stop the music
            _LOGGER.warning("Nothing can be found about %s: %s", s.name, e or type(e).__name__)
        finally:
            self.busy.discard(s.uri)
        self._news(s.uri)
        if short and turn + 1 < TIMES:
            loop = asyncio.get_running_loop()
            loop.call_later(AGAIN, lambda: self.sleeves.get(s.uri) is s and s.pick == pick and self.seek(s.uri, turn + 1))

    def tend(self, uri: str | None = None) -> None:
        """Asks anew for what is seen and has become too old."""
        if uri:
            self.seek(uri)
        for s in self.row():
            if s.art.discogs or s.theirs or (s.pick and not s.own.asked):
                self.seek(s.uri)

    # -- hands -------------------------------------------------------------------------------------------------------

    async def _sleeve(self, uri: str) -> Sleeve:
        if uri not in self.sleeves:  # from the library, never played: it goes to the very back
            a = await self._album(uri)
            self.born(s := Sleeve(uri, a.ask.name, a.ask.artist, a.year, a.image))
            self.sleeves = {uri: s, **self.sleeves}
        return self.sleeves[uri]

    async def choose(self, uri: str, pick: str) -> None:
        """Chooses a version for good; empty gives the choice back."""
        s = await self._sleeve(uri)
        if s.pick == pick:
            return
        # another pressing has other labels
        s.pick, s.prints, s.wholes = pick, {}, {}
        s.front = any(v.id == pick and not v.fits for v in self._lists.get(uri, (0, []))[1])
        self._anew(s)
        self.seek(uri)
        self._news(uri)

    def _anew(self, s: Sleeve) -> None:
        """What was found of another pressing does not count any more."""
        s.own = ar.Art()
        self._came.pop(s.uri, None)
        if job := self._jobs.pop(s.uri, None):
            job.cancel()
            self.busy.discard(s.uri)

    def wear(self, s: Sleeve, choice: dict[str, Any]) -> None:
        """Takes over what was chosen elsewhere."""
        new = s.pick != choice["pick"]
        s.pick, s.front, s.dye, s.prints, s.wholes = choice["pick"], choice["front"], choice["dye"], dict(choice["prints"]), dict(choice["wholes"])
        if new:
            self._anew(s)

    def worn_by(self, uris: set[str]) -> None:
        """These have got a choice from elsewhere."""
        for uri in uris:
            self.seek(uri)
            self._news(uri)

    def lay(self, uri: str, name: str, artist: str, year: int | None, image: str | None, when: int, secs: int = 0) -> None:
        """A record that was put on elsewhere. What is known of it here stays."""
        if not (s := self.sleeves.get(uri)):
            s = self.sleeves[uri] = Sleeve(uri, name, artist, year, image, 17 if kind_of(uri) == "track" else 30)
            self.born(s)
        s.name, s.artist, s.year, s.image = name, artist, year, image or s.image
        s.played, s.when, s.secs = True, when, secs or s.secs
        # the newest last, and what was never put on at the very back
        self.sleeves = {x.uri: x for x in sorted(self.sleeves.values(), key=lambda x: (x.played, x.when))}
        while len(self.sleeves) > KEPT:
            self.sleeves.pop(next(iter(self.sleeves)))

    async def settle(self, uri: str, secs: float) -> None:
        """Waits a while for what is being looked up."""
        if job := self._jobs.get(uri):
            await asyncio.wait([job], timeout=secs)

    async def stain(self, uri: str, dye: str) -> None:
        """Sets the colour of the vinyl for good; empty: as the pressing."""
        s = await self._sleeve(uri)
        s.dye = dye
        if dye:  # it is to be seen
            s.wholes = {k: v for k, v in s.wholes.items() if not v}
        self._news(uri)

    async def spread(self, uri: str, disc: int, whole: bool) -> None:
        """Whether the picture covers a whole record or its middle only, for good."""
        s = await self._sleeve(uri)
        s.wholes = {k: v for k, v in s.wholes.items() if k != str(disc)}
        if self._whole(s, disc) != whole:
            s.wholes[str(disc)] = whole
        self._news(uri)

    async def imprint(self, uri: str, side: int, pick: str) -> None:
        """Sets the picture on a side for good; empty: as it is found."""
        s = await self._sleeve(uri)
        s.prints = {**{k: v for k, v in s.prints.items() if k != str(side)}, **({str(side): pick} if pick else {})}
        self.seek(uri)
        self._news(uri)

    async def prints(self, uri: str, quick: bool = False) -> dict[str, Any]:
        """The pictures to choose from for the sides of a record, as they will look on it. `quick`: without asking anybody."""
        s = await self._sleeve(uri)
        sides, art = len((await self.pressed(uri)).sides), self._art(s)
        found: list[tuple[str, str]] = []
        short = False
        ask = self._enabled() and kind_of(uri) == "album" and s.pick != ar.OWN
        if ask and not quick:
            found, short = await self._finder.prints(art.release or next((r for p in art.pages if (r := ar.release_in(p))), ""), art.discogs)
        for pick, at in found:
            release, _, n = pick.partition("/")
            if ar.is_number(release):
                # what is chosen now is there at once
                self._seen.setdefault(release, (time.monotonic(), {}))[1][int(n)] = at
        if cover := art.pages[0] if art.pages else s.image:
            found += [(ar.COVER, cover), *([(ar.BACK, art.pages[1])] if art.back and len(art.pages) > 1 else [])]
        found.insert(0, (ar.PRINTED, ""))
        bare, path = replace(s, prints={}), self._pictures.path
        return {
            "short": short, "busy": uri in self.busy or (ask and quick), "whole": [self._whole(s, i) for i in range((sides + 1) // 2)],
            # both as they look in the middle and on the whole record
            "sides": [{"pick": s.prints.get(str(i), ""), "auto": path(art.label(i), "label:0"), "disc": path(self._face(bare, i), "disc")} for i in range(sides)],
            "list": [
                {"id": pick, "from": pick if pick in (ar.COVER, ar.BACK, ar.PRINTED)
                 else "archive" if ar.is_archive(at) else "discogs", "image": path(at, "label:0"), "disc": path(at, "disc")}
                for pick, at in found
            ],
        }

    async def versions(self, uri: str) -> AsyncIterator[dict[str, Any]]:
        """The pressings to choose from, more with every step."""
        a, kept = await self._album(uri), self._lists.get(uri)
        if kept and time.monotonic() - kept[0] < LISTS:
            yield self._list(uri, kept[1], True, False)
            return
        if not self._enabled() or kind_of(uri) != "album":
            yield self._list(uri, [], True, False)
            return
        async for found, end, short in self._finder.versions(a.ask):
            if end and not short:
                self._lists[uri] = (time.monotonic(), found)
                while len(self._lists) > 20:
                    self._lists.pop(next(iter(self._lists)))
            yield self._list(uri, found, end, short)

    def _list(self, uri: str, found: list[ar.Version], end: bool, short: bool) -> dict[str, Any]:
        s = self.sleeves.get(uri)
        auto = s.auto if s and self._enabled() else ar.Art()
        return {
            "end": end, "short": short, "pick": s.pick if s else "", "auto": self._pictures.path(auto.pages[0]) if auto.pages else None,
            "own": self._pictures.path(self._albums[uri].image if uri in self._albums else None),
            "list": [{"id": v.id, "note": v.note, "image": self._pictures.path(v.at), "fits": v.fits, "dye": (d := vinyl.read(v.dye)) and d.as_dict()} for v in found],
        }

    def forget(self) -> None:
        """The lists of pressings are made anew: other catalogues may be asked now."""
        self._lists.clear()
        self.count += 1

    # -- for the cards -----------------------------------------------------------------------------------------------

    def row(self) -> list[Sleeve]:
        """The sleeves in the stand, the newest first."""
        return [s for s in reversed(self.sleeves.values()) if s.played][:ROW]

    def raw(self, uri: str) -> tuple[list[str], str, str | None]:
        """A sleeve's pictures at their own addresses, its number at Discogs, and the cover of the music service."""
        if not (s := self.sleeves.get(uri)):
            return [], "", None
        art = self._art(s)
        return art.pages or [s.image] if s.image or art.pages else [], art.discogs, s.image

    def pages(self, s: Sleeve) -> list[str]:
        """The pictures to look through."""
        found = [self._pictures.path(p) for p in self._art(s).pages] or [self._pictures.path(s.image)]
        return [p for p in found if p]

    def show(self, s: Sleeve) -> dict[str, Any]:
        """A sleeve in the stand."""
        art = self._art(s)
        return {
            "uri": s.uri, "name": s.name, "artist": s.artist, "year": s.year, "size": s.size, "pages": self.pages(s), "small": self._pictures.path(art.pages[0] if art.pages else s.image, "small"),
            "pick": s.pick, "discogs": art.discogs, "busy": s.uri in self.busy, "played": s.played,
        }

    def worn(self, uri: str, disc: int, size: int) -> dict[str, Any]:
        """What a card shows of the record on the platter: its labels and its vinyl."""
        s = self.sleeves.get(uri)
        if not s:
            return {"labels": [None, None], "ink": None, "dye": "", "own_dye": False, "pick": "", "busy": False, "pages": []}
        art = self._art(s)
        words, whole = s.dye or art.dye(disc), self._whole(s, disc)
        if whole:
            words = vinyl.PICTURE
        elif (dye := vinyl.read(words)) and dye.look == "picture":
            words = ""
        dye = vinyl.read(words)
        real = [self._print(s, disc * 2 + i) for i in (0, 1)]
        ink = None
        if dye:
            ink = {**dye.as_dict(), "seed": vinyl.seed(self._music.ids.of(uri) or self._music.ids.own(uri) or uri, disc)}
            if dye.look == "picture":  # the picture goes over the whole record, and there is no paper on it
                ink["faces"] = [self._pictures.path(self._face(s, disc * 2 + i), "disc") for i in (0, 1)]
        part = PART.get(size, 0.342) if dye and dye.look != "picture" else 0
        return {
            "labels": [self._pictures.path(x, f"label:{part}") for x in real], "ink": ink, "dye": words, "own_dye": bool(s.dye) and not whole, "pick": s.pick,
            "busy": uri in self.busy, "pages": self.pages(s), "discogs": art.discogs,
        }

    async def close(self) -> None:
        """Stops asking."""
        jobs = list(self._jobs.values())
        for job in jobs:
            job.cancel()
        await asyncio.gather(*jobs, return_exceptions=True)


STORE = f"{DOMAIN}.shelf"
