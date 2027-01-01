"""The records that were put on, with what is known of their pressings and what hands have chosen for them."""

from __future__ import annotations

import asyncio
import logging
import time
import zlib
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
    # what was found by itself, and the version that a hand has chosen with what was found of it
    auto: ar.Art = field(default_factory=ar.Art)
    pick: str = ""
    front: bool = False
    own: ar.Art = field(default_factory=ar.Art)
    # the words for the vinyl that a hand has set
    dye: str = ""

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
        self._music, self._finder, self._pictures, self._changed, self._enabled = music, finder, pictures, changed, enabled
        self.sleeves: dict[str, Sleeve] = {}  # the newest last
        self.count = 0
        # who is being looked up, and when the pictures of Discogs came
        self.busy: set[str] = set()
        self._came: dict[str, float] = {}
        self._albums: dict[str, Album] = {}
        self._lists: dict[str, tuple[float, list[ar.Version]]] = {}
        self._jobs: dict[str, asyncio.Task[None]] = {}

    def saved(self) -> dict[str, Any]:
        """For the storage."""
        return {"sleeves": [s.as_dict() for s in self.sleeves.values()]}

    def restore(self, data: dict[str, Any]) -> None:
        """From the storage."""
        for row in data.get("sleeves", []):
            s = Sleeve.from_dict(row)
            self.sleeves[s.uri] = s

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
        s = self.sleeves.pop(uri, None) or Sleeve(uri, a.ask.name, a.ask.artist)
        s.name, s.artist, s.year, s.image, s.played = a.ask.name, a.ask.artist, a.year, a.image, True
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

    def _wants(self, s: Sleeve) -> bool:
        if kind_of(s.uri) != "album":  # nobody has ever pressed it
            return False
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
            if s.art.discogs:
                self.seek(s.uri)

    # -- hands -------------------------------------------------------------------------------------------------------

    async def _sleeve(self, uri: str) -> Sleeve:
        if uri not in self.sleeves:  # from the library, never played: it goes to the very back
            a = await self._album(uri)
            self.sleeves = {uri: Sleeve(uri, a.ask.name, a.ask.artist, a.year, a.image), **self.sleeves}
        return self.sleeves[uri]

    async def choose(self, uri: str, pick: str) -> None:
        """Chooses a version for good; empty gives the choice back."""
        s = await self._sleeve(uri)
        if s.pick == pick:
            return
        s.pick, s.own = pick, ar.Art()
        s.front = any(v.id == pick and not v.fits for v in self._lists.get(uri, (0, []))[1])
        self._came.pop(uri, None)
        if job := self._jobs.pop(uri, None):
            job.cancel()
            self.busy.discard(uri)
        self.seek(uri)
        self._news(uri)

    async def settle(self, uri: str, secs: float) -> None:
        """Waits a while for what is being looked up."""
        if job := self._jobs.get(uri):
            await asyncio.wait([job], timeout=secs)

    async def stain(self, uri: str, dye: str) -> None:
        """Sets the colour of the vinyl for good; empty: as the pressing."""
        (await self._sleeve(uri)).dye = dye
        self._news(uri)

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
        words = s.dye or art.dye(disc)
        dye = vinyl.read(words)
        real = [art.label(disc * 2 + i) for i in (0, 1)]
        ink = None
        if dye:
            ink = {**dye.as_dict(), "seed": zlib.crc32(f"{uri}|{disc}".encode()) % 100003}
            if dye.look == "picture":  # the picture goes over the whole record, and there is no paper on it
                cover = art.pages[0] if art.pages else s.image
                ink["faces"] = [self._pictures.path(x or cover, "disc") for x in real]
        part = PART.get(size, 0.342) if dye and dye.look != "picture" else 0
        return {
            "labels": [self._pictures.path(x, f"label:{part}") for x in real], "ink": ink, "dye": words, "own_dye": bool(s.dye), "pick": s.pick,
            "busy": uri in self.busy, "pages": self.pages(s), "discogs": art.discogs,
        }

    async def close(self) -> None:
        """Stops asking."""
        jobs = list(self._jobs.values())
        for job in jobs:
            job.cancel()
        await asyncio.gather(*jobs, return_exceptions=True)


STORE = f"{DOMAIN}.shelf"
