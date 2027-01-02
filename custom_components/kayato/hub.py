"""Keeps the turntable's own lists and what KAYATO's other apps have in step."""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Iterator
from typing import TYPE_CHECKING, Any

from . import archive as ar
from .collection import rate
from .favorites import kind_of
from .shelf import Sleeve
from .sync import EMPTY, PLAYED, Ids, Ledger, Row, cover_of, key_of

if TYPE_CHECKING:
    from . import Kayato

_LOGGER = logging.getLogger(__name__)


def choice_of(s: Sleeve) -> Row:
    """What a hand has chosen for an album."""
    return {"pick": s.pick, "front": s.front and bool(s.pick), "dye": s.dye, "prints": dict(s.prints), "wholes": dict(s.wholes)}


class Hub:
    """Looks at the lists after every change, and lays into them what comes from elsewhere."""

    def __init__(self, kayato: Kayato, ids: Ids) -> None:
        """Nothing has been looked at."""
        self._k, self.ids, self.ledger = kayato, ids, Ledger(ids)
        # the lists are there: before that, nothing in them would look like everything taken away
        self.on = False
        # addresses whose number at Spotify was asked for, and rows that Music Assistant does not have
        self._asked: set[str] = set()
        self._none: set[str] = set()
        self._job: asyncio.Task[None] | None = None
        # albums that have got a choice from their twin
        self._evened: set[str] = set()

    @staticmethod
    def _now() -> int:
        return int(time.time() * 1000)

    # -- from here ---------------------------------------------------------------------------------------------------

    def _rows(self) -> Iterator[Row]:
        k, ids = self._k, self.ids
        yield {"t": "order", "by": k.favorites.by}
        once: set[str] = set()
        for r in k.favorites.rows:
            if (key := ids.key(r["uri"])) in once:
                continue
            once.add(key)
            yield {
                "t": "favorite", "kind": kind_of(r["uri"]), "spotify": ids.of(r["uri"]), "own": ids.own(r["uri"]), "uri": r["uri"], "name": r["name"], "artist": r["artist"], "year": r["year"],
                "cover": cover_of(r["image"]), "secs": r.get("secs", 0), "pos": r["pos"],
            }
        played: dict[str, Row] = {}
        twins: dict[str, list[Sleeve]] = {}
        for s in k.shelf.sleeves.values():
            what = {"kind": kind_of(s.uri), "spotify": ids.of(s.uri), "own": ids.own(s.uri), "uri": s.uri}
            if s.played:
                row = {"t": "played", **what, "at": s.when, "name": s.name, "artist": s.artist, "year": s.year, "cover": cover_of(s.image), "secs": s.secs}
                if (key := key_of(row)) not in played or played[key]["at"] <= s.when:
                    played[key] = row
            twins.setdefault(key_of({"t": "choice", **what}), []).append(s)
        yield from sorted(played.values(), key=lambda r: r["at"])[-PLAYED:]
        for key, same in twins.items():
            old = self.ledger.rows.get(key)
            # the same album under two addresses: what was changed last counts for both
            s = next((s for s in same if old and any(choice_of(s)[f] != old[f] for f in EMPTY)), None) or next((s for s in same if choice_of(s) != EMPTY), same[0])
            if (c := choice_of(s)) != EMPTY:
                yield {"t": "choice", "kind": kind_of(s.uri), "spotify": ids.of(s.uri), "own": ids.own(s.uri), "uri": s.uri, **c}
            for other in same:
                if choice_of(other) != c:
                    k.shelf.wear(other, c)
                    self._evened.add(other.uri)
        for release, m in k.collection.matches.items():
            if m["hand"] and m["uri"]:
                yield {"t": "match", "release": release, "kind": kind_of(m["uri"]), "spotify": ids.of(m["uri"]), "own": ids.own(m["uri"]), "uri": m["uri"]}

    def start(self, data: dict[str, Any] | None, lost: set[str]) -> None:
        """All lists have been read. `lost`: what had none."""
        if data:
            self.ledger.restore(data)
            self.ledger.lost(lost)
        self.on = True
        self._lay()
        self.see()

    def see(self) -> None:
        """Something here may have changed."""
        if not self.on:
            return
        if self.ledger.see(list(self._rows()), self._now()):
            self._k.keep()
        if self._evened:
            uris, self._evened = self._evened, set()
            self._k.shelf.worn_by(uris)

    def born(self, s: Sleeve) -> None:
        """An album is on the shelf for the first time: another app may have chosen something for it, or the same one under another address."""
        row = self.ledger.rows.get(f"choice|{self.ids.key(s.uri)}")
        if row and not row["gone"]:
            self._k.shelf.wear(s, {f: row[f] for f in EMPTY})

    # -- names -------------------------------------------------------------------------------------------------------

    async def learn(self) -> None:
        """Asks Music Assistant for the numbers at Spotify that are not known yet."""
        k = self._k
        uris = [*(r["uri"] for r in k.favorites.rows), *(s.uri for s in reversed(k.shelf.sleeves.values()) if s.played or choice_of(s) != EMPTY), *(m["uri"] for m in k.collection.matches.values() if m["hand"])]
        for uri in dict.fromkeys(uris):
            if not uri or uri in self._asked or self.ids.key(uri) != uri:
                continue
            try:
                await k.music.about(uri)
            except Exception as e:  # noqa: BLE001  it is away, or has lost it: then the address is its name
                _LOGGER.debug("%s: %s", uri, e)
                if not k.music.there():
                    return
            self._asked.add(uri)

    def _places(self) -> dict[str, str]:
        """The addresses of what is here, by its name everywhere."""
        k = self._k
        return {self.ids.key(u): u for u in (*(r["uri"] for r in k.favorites.rows), *k.shelf.sleeves)}

    def _uri(self, row: Row, places: dict[str, str]) -> str:
        """Where Music Assistant has it."""
        if row["spotify"]:
            if known := places.get(f"{row['kind']}:{row['spotify']}"):
                return known
            if self._k.music.has_spotify():
                return f"spotify://{row['kind']}/{row['spotify']}"
            return row["uri"] if row["uri"] and not row["uri"].startswith("spotify") else ""
        if row["own"]:
            return places.get(f"{row['kind']}:{row['own']}") or (row["uri"] if self.ids.own(row["uri"]) == row["own"] else "")
        return str(row["uri"])

    def _missing(self) -> list[tuple[str, Row]]:
        """What nobody has looked for yet."""
        if not self._k.music.there():
            return []
        places = self._places()
        return [(k, r) for k, r in self.ledger.waiting() if k not in self._none and r["t"] in ("favorite", "played") and r["kind"] != "playlist" and not self._uri(r, places)]

    async def _search(self) -> None:
        """Files of the same name may be there too; and without Spotify in Music Assistant its music may be there from elsewhere."""
        for key, row in self._missing():
            try:
                found = await self._k.music.search(f"{row['artist'].split(',')[0]} {ar.bare(row['name'])}", 25, row["kind"])
            except Exception as e:  # noqa: BLE001  another time
                _LOGGER.debug("%s", e)
                return
            o = ar.Owned(id="", name=row["name"], artist=row["artist"])
            if best := next((a for a in found if (rate(o, a) == 3 if row["spotify"] else self.ids.own(a["uri"]) == row["own"])), None):
                self.ids.note(best["uri"], row["spotify"])
                self.ledger.find(key, best["uri"])
            else:
                self._none.add(key)
        self._lay()

    # -- from elsewhere ----------------------------------------------------------------------------------------------

    def _lay(self) -> None:
        """Lays what has come into the turntable's own lists."""
        k, news, places = self._k, set(), self._places()
        for key, row in self.ledger.waiting():
            if row["t"] == "order":
                k.favorites.by = row["by"]
            elif row["t"] == "choice":
                if not self._wear(key, row):
                    continue
            elif not (uri := self._uri(row, places)):
                continue
            elif row["t"] == "match":
                k.collection.matches[row["release"]] = {"uri": uri, "hand": True, "at": row["at"] / 1000}
                k.collection.unsure.pop(row["release"], None)
            elif row["t"] == "favorite":
                k.favorites.lay({"uri": uri, "name": row["name"], "artist": row["artist"], "year": row["year"], "image": row["cover"] or None, "secs": row["secs"], "pos": row["pos"]})
            else:
                k.shelf.lay(uri, row["name"], row["artist"], row["year"], row["cover"] or None, row["at"], row["secs"])
            row["here"] = True
            news.add(row["t"])
        self._told(news)

    def _wear(self, key: str, row: Row) -> bool:
        same = [s for s in self._k.shelf.sleeves.values() if f"choice|{self.ids.key(s.uri)}" == key]
        for s in same:
            self._k.shelf.wear(s, {f: row[f] for f in EMPTY})
        self._k.shelf.worn_by({s.uri for s in same})
        return bool(same)

    def _away(self, key: str, row: Row) -> None:
        """Another app has taken it away."""
        k = self._k
        if row["t"] == "favorite":
            for uri in [r["uri"] for r in k.favorites.rows if f"favorite|{self.ids.key(r['uri'])}" == key]:
                k.favorites.drop(uri)
        elif row["t"] == "choice":
            self._wear(key, row)
        elif row["t"] == "match" and k.collection.matches.get(row["release"], {}).get("hand"):
            del k.collection.matches[row["release"]]
        elif row["t"] == "played":
            for s in k.shelf.sleeves.values():
                if s.played and f"played|{self.ids.key(s.uri)}" == key:
                    s.played = False
        self._told({row["t"]})

    def _told(self, news: set[str]) -> None:
        k = self._k
        if news & {"favorite", "order"}:
            k.favored()
        if "match" in news:
            k.collection.news()
        if "played" in news:
            k.shelf.count += 1
            k.shelved()
            k.shelf.tend()

    async def sync(self, store: str, since: int, changes: list[Any]) -> dict[str, Any]:
        """One question of an app, see docs/sync.md."""
        try:
            async with asyncio.timeout(15):
                await self.learn()
        except TimeoutError:
            pass
        self.see()
        also, refused, now = [], [], self._now()
        for i, change in enumerate(changes):
            try:
                key, row = self.ledger.take(change, now)
            except ValueError as e:
                refused.append({"i": i, "why": str(e)})
                continue
            also.append(key)
            if row and row["gone"]:
                self._away(key, row)
        self._lay()
        self.see()
        if not self._job and self._missing():
            self._job = asyncio.create_task(self._search())
            self._job.add_done_callback(self._done)
        path = self._k.pictures.path
        out = self.ledger.answer(store, since, also)
        for row in out["rows"]:
            if "cover" in row:
                row["image"] = path(row["cover"] or self._picture(row))
        return {**out, "now": now, "refused": refused}

    def _picture(self, row: Row) -> str | None:
        """A cover that only Home Assistant can fetch."""
        if (s := self._k.shelf.sleeves.get(row["uri"])) and s.image:
            return s.image
        return next((r["image"] for r in self._k.favorites.rows if r["uri"] == row["uri"]), None) if row["t"] == "favorite" else None

    def _done(self, job: asyncio.Task[None]) -> None:
        self._job = None
        if not job.cancelled() and (e := job.exception()):
            _LOGGER.warning("Albums of other apps could not be looked for: %s", e)

    async def close(self) -> None:
        """Stops asking."""
        if self._job:
            self._job.cancel()
            await asyncio.gather(self._job, return_exceptions=True)
