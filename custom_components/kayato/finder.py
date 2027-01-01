"""Asks MusicBrainz, the Cover Art Archive and Discogs for the pressings of an album. No Home Assistant in here."""

from __future__ import annotations

import asyncio
import json
import logging
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field, replace
from typing import Any
from urllib.parse import quote

import aiohttp

from . import archive as ar
from . import look, vinyl
from .const import AGENT
from .pictures import FRESH, Pictures
from .record import Track

_LOGGER = logging.getLogger(__name__)
MB, CAA, DISCOGS = "https://musicbrainz.org/ws/2", "https://coverartarchive.org", "https://api.discogs.com"
# both catalogues want a second between two questions
PAUSE = 1.1
TRIES = 6
MOST_BYTES = 8_000_000
MOST_PICS = 24


class Gone(Exception):
    """A catalogue does not answer. That is no answer."""


class Barred(Gone):
    """A catalogue does not let us in."""


@dataclass
class Ask:
    """An album to look up, with everything that its source knows of it."""

    name: str
    artist: str
    songs: list[Track] = field(default_factory=list)
    single: bool = False
    # its address at Spotify, its barcode, and its numbers at MusicBrainz
    link: str = ""
    code: str = ""
    release: str = ""
    group: str = ""

    @property
    def both(self) -> bool:
        """A few songs may be a maxi single as well as an album."""
        return not self.single and 2 < len(self.songs) <= 8

    @property
    def words(self) -> tuple[str, str]:
        """Name and first artist, for a search."""
        return ar.bare(self.name), self.artist.split(",")[0].strip()


class Finder:
    """`key` gives the user's own key for Discogs, or nothing."""

    def __init__(self, session: aiohttp.ClientSession, pictures: Pictures, key: Callable[[], str]) -> None:
        """Nobody has been asked yet."""
        self._session, self._pictures, self._key = session, pictures, key
        self._free = {MB: 0.0, DISCOGS: 0.0}
        self._takes: dict[tuple[str, str], tuple[float, list[str], list[str], str]] = {}

    # -- one question ------------------------------------------------------------------------------------------------

    async def _turn(self, who: str) -> None:
        now = time.monotonic()
        at = max(now, self._free[who])
        self._free[who] = at + PAUSE
        if at > now:
            await asyncio.sleep(at - now)

    async def _get(self, url: str, who: str = "", **headers: str) -> Any:
        """The answer; None means that there is no such thing."""
        lost = 0
        for i in range(TRIES):
            if who:
                await self._turn(who)
            try:
                async with asyncio.timeout(25), self._session.get(url, headers={"User-Agent": AGENT, "Accept": "application/json", **headers}) as r:
                    if r.status == 200:
                        body = bytearray()
                        async for part in r.content.iter_chunked(65536):
                            body += part
                            if len(body) > MOST_BYTES:
                                return None
                        return json.loads(body)
                    if r.status in (400, 404):
                        return None
                    if r.status in (401, 403):
                        raise Barred(f"{r.status} from {url.split('/')[2]}")
            except ValueError:
                return None
            except (aiohttp.ClientError, TimeoutError):
                lost += 1
                if lost > 1:
                    break
            if i + 1 < TRIES:  # MusicBrainz is often busy for a few seconds
                await asyncio.sleep(min(4.0, 1.2 * (i + 1)))
        raise Gone(f"no answer from {url.split('/')[2]}")

    async def _mb(self, path: str) -> Any:
        return await self._get(f"{MB}{path}{'&' if '?' in path else '?'}fmt=json", MB)

    async def _pics(self, path: str) -> list[ar.Pic]:
        return ar.read_pictures(await self._get(f"{CAA}{path}"))

    async def _discogs(self, path: str) -> Any:
        return await self._get(f"{DISCOGS}/{path}", DISCOGS, Authorization=f"Discogs token={self._key()}")

    async def titles(self, id_: str) -> list[ar.Place]:
        """The titles of a release at Discogs."""
        return ar.read_titles(await self._discogs(f"releases/{id_}")) if ar.is_number(id_) else []

    async def seen(self, id_: str) -> list[str]:
        """All pictures of a release at Discogs, its front first."""
        return ar.read_found(await self._discogs(f"releases/{id_}")).pics[:MOST_PICS] if ar.is_number(id_) else []

    async def scans(self, id_: str) -> tuple[list[str], bool]:
        """The pictures of the same pressing in the Cover Art Archive, where MusicBrainz knows it by its number at Discogs; and whether the back is among them."""
        if not ar.is_number(id_):
            return [], False
        link = quote(f"https://www.discogs.com/release/{id_}", safe="")
        for release in ar.read_links(await self._mb(f"/url?resource={link}&inc=release-rels"))[:3]:
            art = ar.art_of(release, await self._pics(f"/release/{release}/"))
            if art.pages:
                return [*art.pages, *filter(None, art.labels)], art.back
        return [], False

    async def prints(self, release: str, discogs: str) -> tuple[list[tuple[str, str]], bool]:
        """All pictures of labels or discs of one pressing, each with the words that stand for it; and whether somebody did not answer."""
        out: list[tuple[str, str]] = []
        # Discogs does not say what a picture shows: those that do not look like a label come last
        rest: list[tuple[str, str]] = []
        short, same = False, discogs
        try:
            if ar.is_id(release):
                out += [(at, at) for at in ar.on_record(await self._pics(f"/release/{release}/"))]
                if not same and self._key():
                    same = ar.read_about(await self._mb(f"/release/{release}?inc=url-rels"))[1]
        except Gone:
            short = True
        try:
            if same and self._key():
                for i, at in enumerate((await self.seen(same))[:12]):
                    got = await self._pictures.get(at)
                    (out if got and await asyncio.to_thread(look.is_round, got[1]) else rest).append((f"{same}/{i}", at))
        except Gone:
            short = True
        return [*out, *rest], short

    async def takes(self, pages: list[str], discogs: str, own: str | None) -> list[list[str]]:
        """Every picture of `pages` with what else shows the same: other scans, Discogs' main picture, the music service's cover (`own`)."""
        if not pages:
            return []
        fronts: list[str] = []
        backs: list[str] = []
        main, key = "", (next((r for p in pages if (r := ar.release_in(p))), ""), discogs)
        if (kept := self._takes.get(key)) and time.monotonic() - kept[0] < FRESH:
            _, fronts, backs, main = kept
        elif any(key):
            whole = True
            try:
                if key[0]:
                    pics = await self._pics(f"/release/{key[0]}/")
                    fronts, backs = ar.takes(pics, "Front"), ar.takes(pics, "Back")
            except Gone:
                whole = False
            try:
                if self._key():
                    same = discogs or ar.read_about(await self._mb(f"/release/{key[0]}?inc=url-rels"))[1]
                    main = next(iter(await self.seen(same)), "") if same else ""
            except Gone:
                whole = False
            if whole:
                self._takes[key] = time.monotonic(), fronts, backs, main
                while len(self._takes) > 50:
                    self._takes.pop(next(iter(self._takes)))
        out: list[list[str]] = []
        for i, p in enumerate(pages):
            # Discogs has several addresses for one and the same picture
            more = [*fronts, "" if ar.is_discogs(p) else main, own or ""] if not i else backs if p in backs else []
            out.append(list(dict.fromkeys([p, *filter(None, more)])))
        return out

    async def owned(self, user: str, part: Callable[[list[ar.Owned]], None] | None = None) -> list[ar.Owned]:
        """The vinyl in somebody's collection, the newest first. Without a name it is the key's own user. `part` gets what is there after each page."""
        if not user:
            who = await self._discogs("oauth/identity")
            user = str(who.get("username", "")) if isinstance(who, dict) else ""
        if not user:
            raise LookupError("no such user")
        out: dict[str, ar.Owned] = {}
        page = last = 1
        while page <= last:
            data = await self._discogs(f"users/{quote(user, safe='')}/collection/folders/0/releases?per_page=100&page={page}&sort=added&sort_order=desc")
            if data is None:
                raise LookupError("no such user")
            last = min(200, ar.read_pages(data))
            for x in ar.read_owned(data):  # who has a record twice sees it once
                out.setdefault(x.id, x)
            page += 1
            if part and page <= last:
                part(list(out.values()))
        return list(out.values())

    # -- MusicBrainz -------------------------------------------------------------------------------------------------

    async def _group(self, a: Ask, release: str = "") -> str:
        """The group of releases: by what the source knows, by the barcode, and by name and artist."""
        if ar.is_id(a.group):
            return a.group
        release = release or a.release
        if not ar.is_id(release) and a.link:
            release = ar.read_link(await self._mb(f"/url?resource={quote(a.link, safe='')}&inc=release-rels"))
        if ar.is_id(release) and ar.is_id(g := ar.read_group(await self._mb(f"/release-group?release={release}"))):
            return g
        if a.code.isdecimal():
            short = a.code.lstrip("0")
            if ar.is_id(g := ar.read_group(await self._mb(f"/release?query={quote(f'barcode:{a.code} OR barcode:{short} OR barcode:0{short}', safe='')}&limit=5"))):
                return g
        name, first = a.words
        if not ar.plain(name) or not ar.plain(first):
            return ""
        def said(s: str) -> str:
            return '"' + s.replace("\\", " ").replace('"', " ") + '"'
        g = ar.find_group(await self._mb(f"/release-group?query={quote(f'releasegroup:{said(name)} AND artist:{said(first)}', safe='')}&limit=10"), name, a.artist, a.single)
        return g if ar.is_id(g) else ""

    async def _releases(self, group: str) -> list[ar.Release]:
        out: list[ar.Release] = []
        for _ in range(4):
            more, total, came = ar.read_releases(await self._mb(f"/release?release-group={group}&inc=media%2Blabels&limit=100&offset={len(out)}"))
            out += more
            if not came or len(out) >= total:
                break
        return out

    # -- Discogs -----------------------------------------------------------------------------------------------------

    async def _hits(self, a: Ask, pages: int = 1, form: str = "Vinyl") -> AsyncIterator[tuple[list[ar.Version], bool]]:
        """The releases at Discogs that have this name, page after page; and whether there are more than were looked at."""
        name, first = a.words
        if not ar.plain(name) or not ar.plain(first):
            return
        out: dict[str, ar.Version] = {}
        page = last = 1
        while page <= last and page <= pages:
            data = await self._discogs(f"database/search?type=release&artist={quote(first, safe='')}&release_title={quote(name, safe='')}&format={quote(form, safe='')}&per_page=100&page={page}")
            last = ar.read_pages(data)
            for v in ar.read_hits(data, name, a.artist, a.single, a.both):
                out.setdefault(v.id, v)
            yield list(out.values()), last > pages
            page += 1

    async def _round(self, f: ar.Found, known: list[bool]) -> list[bool]:
        """Which of its pictures show a label or a disc. The first is the sleeve, but a picture disc may be shown at once."""
        if known and len(known) <= len(f.pics):
            return known
        out = [] if f.is_picture else [False]
        for at in f.pics[len(out):10]:
            got = await self._pictures.get(at)
            out.append(bool(got) and await asyncio.to_thread(look.is_round, got[1]))
        return out

    async def _at_discogs(self, a: Ask, only: str = "", known: list[bool] | None = None) -> ar.Art:
        """What Discogs has. The release that shows the most sides is taken, among those that most people own."""
        ids = [only] if ar.is_number(only) else []
        if not ids:
            async for hits, _ in self._hits(a):
                ids = [h.id for h in hits]
        best, sides = ar.Art(), []
        for id_ in ids[:4]:
            f = ar.read_found(await self._discogs(f"releases/{id_}"))
            if f.id != id_:
                continue
            sides = sides or ar.sides_of(f.places, a.songs) or []
            is_round = await self._round(f, known or [])
            x = ar.art_from(f, is_round, max(1, f.records) * 2)
            x.round = is_round
            if x.worth() > best.worth() or only:
                best = x
            if not best.gaps() and (not a.songs or sides):
                break
        if sides:
            best = replace(best, sides=sides, discogs=best.discogs or ids[0])
        return best

    # -- what is wanted ----------------------------------------------------------------------------------------------

    async def versions(self, a: Ask) -> AsyncIterator[tuple[list[ar.Version], bool, bool]]:
        """All pressings that there are, more with every step: the list, whether it is the end, whether somebody did not answer."""
        theirs: dict[str, ar.Version] = {}
        ours: list[ar.Version] = []
        short, more = False, False
        if self._key():  # Discogs answers quickly
            try:
                async for hits, rest in self._hits(a, 5):
                    more = rest
                    theirs |= {h.id: h for h in hits}
                    yield list(theirs.values()), False, False
                if more:  # a famous record has more pressings than were looked at: its picture discs are asked for by themselves
                    async for hits, _ in self._hits(a, 1, vinyl.PICTURE):
                        for h in hits:
                            theirs.setdefault(h.id, h)
            except Gone as e:
                _LOGGER.debug("%s", e)
                short = True
        try:
            if group := await self._group(a):
                ours = ar.versions_of(await self._releases(group), len(a.songs))
        except Gone as e:
            _LOGGER.debug("%s", e)
            short = True
        yield [*ours, *theirs.values()], True, short

    async def chosen(self, a: Ask, pick: str, front_only: bool, had: ar.Art) -> tuple[ar.Art, bool]:
        """The version that a hand has chosen, and nothing of any other; and whether somebody did not answer.

        Only the order of the songs may come from what was known before, when this one does not tell it.
        """
        short = False
        if ar.is_number(pick):
            art = await self._at_discogs(a, pick, had.round if had.discogs == pick else None)
            art.discogs = pick
        else:
            art = ar.art_of(pick, await self._pics(f"/release/{pick}/"), front_only=front_only)
            if not front_only:
                try:
                    more = await self._mb(f"/release/{pick}?inc=recordings%2Burl-rels")
                except Gone:
                    more, short = None, True
                art.sides = ar.sides_of(ar.read_places(more), a.songs) or []
                about, same = ar.read_about(more)
                art.dyes = [about] if about else []
                art.form = ar.form_for(ar.read_inch(more), a.single, a.songs)
                # Discogs tells the colour of the vinyl more often
                if same and self._key() and (not about or ("picture disc" in about.lower() and not art.labels)):
                    try:
                        d = await self._at_discogs(a, same, had.round if had.discogs == same else None)
                    except Gone:
                        d, short = ar.Art(), True
                    art.form = d.form or art.form
                    if d.dyes:
                        art.dyes, art.discogs, art.round = d.dyes, same, d.round
                        if d.dye(0) == vinyl.PICTURE and any(d.labels):
                            art.labels = d.labels
        art.sides = art.sides or had.sides
        art.asked = True
        return art, short

    async def look(self, a: Ask, had: ar.Art) -> tuple[ar.Art, bool]:
        """The release that shows the most sides, and the sides of the record; and whether somebody did not answer."""
        art, short = had, False
        if not had.asked or not had.pages or not had.sides or not had.form:
            try:
                art, short = await self._search(a, had)
            except Gone as e:
                _LOGGER.debug("%s", e)
                short = True
        if self._key() and art.gaps(len(a.songs)):
            try:
                art = replace(art, pages=list(art.pages), labels=list(art.labels))
                more = await self._at_discogs(a, had.discogs, had.round)
                art.fill(more)
                if art.discogs:
                    art.round = more.round
            except Gone as e:
                _LOGGER.debug("%s", e)
                short = True
        return art, short

    async def _search(self, a: Ask, had: ar.Art) -> tuple[ar.Art, bool]:
        n, short = len(a.songs), False
        # the sleeve is known already, and only its sides are still to be found
        if ar.is_id(had.release) and had.pages:
            data = await self._mb(f"/release/{had.release}?inc=recordings")
            form = had.form or ar.form_for(ar.read_inch(data), a.single, a.songs)
            if sides := had.sides or ar.sides_of(ar.read_places(data), a.songs):
                return replace(had, sides=sides, form=form), False
        group = await self._group(a, had.release)
        if not group:
            return ar.Art(asked=True), False
        releases, best = await self._releases(group), ar.Art(asked=True)
        for r in ar.rank(releases, n)[:8]:  # the pictures of the likeliest ones
            try:
                x = ar.art_of(r.id, await self._pics(f"/release/{r.id}/"), r.vinyl * 2)
            except Gone:
                short = True
                continue
            x.form = ar.form_for(r.inch, a.single, a.songs)
            if x.worth() > best.worth():
                best = x
            if best.worth() >= 200:  # nothing is missing: front, back and labels
                break
        if not best.pages:  # no such record has pictures: the group's front alone
            x = ar.art_of(group, await self._pics(f"/release-group/{group}/"), front_only=True)
            if x.pages:
                x.release, best = "", x
        for id_ in dict.fromkeys([best.release, ar.nearest(releases, n)]):
            if not id_ or not n:
                continue
            try:
                data = await self._mb(f"/release/{id_}?inc=recordings")
            except Gone:  # pictures that were found are not given up for this
                short = True
                continue
            if sides := ar.sides_of(ar.read_places(data), a.songs):
                best.sides = sides
                best.form = best.form or ar.form_for(ar.read_inch(data), a.single, a.songs)
                break
        best.form = best.form or "-"
        return best, short
