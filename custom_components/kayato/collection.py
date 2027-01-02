"""The user's own records at Discogs, and which album in Music Assistant each of them is.

What Discogs says about them is kept in memory only and never shown when it is older than six hours: its terms want that.
Kept for good is only what belongs to the user: which album plays for which record.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Awaitable, Callable
from typing import Any

from .archive import Owned, bare, plain
from .finder import Barred, Finder, Gone

_LOGGER = logging.getLogger(__name__)
# seconds: when it is read anew, how long it may be shown, how long an answer "there is none" is good for, and until a failure is tried again
FRESH, OLD, NONE, AGAIN = 5 * 3600, 6 * 3600 - 300, 7 * 86400, 600
PREFIX = "discogs://release/"


def rate(o: Owned, a: dict[str, Any]) -> int:
    """How well an album fits: 3 for sure, 2 and 1 perhaps, 0 not at all."""
    name, other, who, by = plain(bare(o.name)), plain(bare(a["name"])), plain(o.artist), plain(a["artist"])
    if not name or not other:
        return 0
    first = plain(o.artist.split(",")[0].split(" & ")[0])
    same_artist = bool(who and by) and (who == by or first == by or by.startswith(first) or who.startswith(by))
    if name == other:
        # what stands in brackets tells editions apart: with it the album is not another, only perhaps longer
        return 3 if same_artist else 1
    return 2 if same_artist and min(len(name), len(other)) > 3 and (name.startswith(other) or other.startswith(name)) else 0


class Collection:
    """`search` finds albums by words, `changed` is called when something is new or is to be kept."""

    def __init__(self, finder: Finder, search: Callable[[str], Awaitable[list[dict[str, Any]]]], changed: Callable[[], None]) -> None:
        """Nothing has been read yet."""
        self._finder, self._search, self._changed = finder, search, changed
        self.on, self.user = False, ""
        self.records: dict[str, Owned] = {}
        # release -> album, "" for none; and whether a hand has said so
        self.matches: dict[str, dict[str, Any]] = {}
        self.unsure: dict[str, list[dict[str, Any]]] = {}
        # all pictures of those that were looked at, and when they came
        self._pages: dict[str, tuple[float, list[str]]] = {}
        # whose scans were asked for
        self._asked: set[str] = set()
        self.rev = 0
        self.trouble = ""
        self._came = self._tried = -1e9
        self._at: float | None = None
        self._job: asyncio.Task[None] | None = None

    def saved(self) -> dict[str, Any]:
        """For the storage: only the matches."""
        return {"matches": self.matches}

    def restore(self, data: dict[str, Any]) -> None:
        """From the storage."""
        self.matches = data.get("matches", {})

    def setup(self, on: bool, user: str) -> None:
        """The options."""
        self.on, self.user = on, user
        self.records, self._pages, self._at, self.trouble = {}, {}, None, ""
        self._asked = set()
        self._came = self._tried = -1e9
        if self._job:
            self._job.cancel()
            self._job = None
        self.news()

    def news(self) -> None:
        """Something is new."""
        self.rev += 1
        self._changed()

    def state(self) -> dict[str, Any]:
        """For the cards."""
        return {"on": self.on, "rev": self.rev, "busy": self._job is not None, "at": self._at, "trouble": self.trouble}

    # -- reading -----------------------------------------------------------------------------------------------------

    def tend(self, now: bool = False) -> None:
        """Reads the collection when it is time for it, or at once."""
        clock = time.monotonic()
        if self.records and clock - self._came >= OLD:
            self.records, self._at = {}, None
            self.news()
        if not self.on or self._job or (not now and (clock - self._came < FRESH or clock - self._tried < AGAIN)):
            return
        self._tried = clock
        self._job = asyncio.create_task(self._read())
        self._changed()

    async def _read(self) -> None:
        me, trouble = asyncio.current_task(), ""
        try:
            # the first time nobody waits for the last page
            found = await self._finder.owned(self.user, None if self.records else self._part)
            self.records = {o.id: o for o in found}
            self._came, self._at = time.monotonic(), time.time()
        except LookupError:
            trouble = "collection_name"
        except Barred:
            trouble = "collection_key"
        except Gone as e:
            _LOGGER.debug("%s", e)
            trouble = "collection_away"
        except Exception:
            _LOGGER.exception("The collection could not be read")
            trouble = "collection_away"
        finally:
            if self._job is me:
                self._job = None
        self.trouble = trouble
        self.news()

    def _part(self, found: list[Owned]) -> None:
        self.records = {o.id: o for o in found}
        # as old as may be: when the rest does not come it is read again soon
        self._came = time.monotonic() - FRESH
        self.news()

    async def close(self) -> None:
        """Stops reading."""
        if self._job:
            self._job.cancel()
            await asyncio.gather(self._job, return_exceptions=True)

    def listed(self) -> list[Owned]:
        """What may be shown now, the newest first."""
        self.tend()
        return list(self.records.values())

    async def open(self, id_: str) -> list[str]:
        """All pictures of a record: its front as the list has it, then what else Discogs shows of this pressing."""
        o = self.records.get(id_)
        if not o:
            raise LookupError(id_)
        if not (pages := self.pages(id_)):
            found = await self._finder.seen(id_)
            pages = [o.pic, *found[1:]] if o.pic else found
            self._pages[id_] = time.monotonic(), pages
        return pages

    async def scans(self, id_: str) -> list[str]:
        """The same with the large scans of the Cover Art Archive before all others, where it has this pressing."""
        pages = await self.open(id_)
        if id_ not in self._asked:
            found, back = await self._finder.scans(id_)
            self._asked.add(id_)
            if found:
                # Discogs may know more of it; its front and back come first there
                more = pages[2 if back else 1:] if len(pages) > len(found) else []
                pages = [*found, *more]
                self._pages[id_] = self._pages[id_][0], pages
        return pages

    def pages(self, id_: str) -> list[str]:
        """Those pictures of a record that are known and may still be shown."""
        came, pages = self._pages.get(id_, (0, []))
        if pages and time.monotonic() - came >= OLD:
            del self._pages[id_]
            self._asked.discard(id_)
            return []
        return pages

    # -- which album it is -------------------------------------------------------------------------------------------

    def match(self, id_: str) -> str | None:
        """The album; "" when there is none, None when that is not known."""
        m = self.matches.get(id_)
        if not m or (not m["uri"] and not m["hand"] and time.time() - m["at"] > NONE):
            return None
        return str(m["uri"])

    def set(self, id_: str, uri: str, hand: bool = True) -> None:
        """This album it is, or there is none."""
        self.matches[id_] = {"uri": uri, "hand": hand, "at": time.time()}
        self.unsure.pop(id_, None)
        self.news()

    async def look(self, id_: str) -> tuple[str, list[dict[str, Any]]]:
        """The album of a record; or nothing, and those that it could be."""
        o = self.records.get(id_)
        if not o:
            raise LookupError(id_)
        if known := self.match(id_):
            return known, []
        if id_ in self.unsure:
            return "", self.unsure[id_]
        # the services know artist and title together, files and the library often only the title
        found: list[tuple[int, dict[str, Any]]] = []
        for words in (f"{o.artist.split(',')[0]} {bare(o.name)}", bare(o.name)):
            found += [(rate(o, a), a) for a in await self._search(words) if all(a["uri"] != b["uri"] for _, b in found)]
            if (best := max((n for n, _ in found), default=0)) == 3:
                break
        if best == 3:
            # among several editions the one whose whole name fits, then the one whose year is the nearest
            sure = [a for n, a in found if n == 3]
            uri = min(sure, key=lambda a: (a["name"].lower() != o.name.lower(), abs((a["year"] or 0) - (o.year or 0)) if a["year"] and o.year else 50))["uri"]
            self.set(id_, uri, False)
            return uri, []
        if best == 0:
            self.set(id_, "", False)
            return "", []
        self.unsure[id_] = [a for n, a in sorted(found, key=lambda x: -x[0]) if n]
        self.news()
        return "", self.unsure[id_]
