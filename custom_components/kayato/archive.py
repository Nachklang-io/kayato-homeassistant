"""Real sleeves and labels: what MusicBrainz, the Cover Art Archive and Discogs say about the pressings of an album.

Only the reading of their answers; `finder.py` asks. No Home Assistant in here. After app/src/archive of KAYATO.
"""

from __future__ import annotations

import re
from collections.abc import Iterator
from dataclasses import asdict, dataclass, field, replace
from typing import Any

from . import vinyl
from .record import Track

# chosen instead of a release: the cover of the music's own source
OWN = "own"
# the most pictures to look through
PAGES = 12


@dataclass
class Art:
    """What was found for one album. Without a release the cover of its source stays."""

    # the archives have been asked, whatever they had
    asked: bool = False
    # the release at MusicBrainz that the pictures come from, and the one at Discogs that fills the gaps
    release: str = ""
    discogs: str = ""
    # pictures to look through: the sleeve's front, then its back, then what else was in it
    pages: list[str] = field(default_factory=list)
    back: bool = False
    # the labels in the order of the sides; empty where there is none
    labels: list[str] = field(default_factory=list)
    # the titles on each side, by their addresses
    sides: list[list[str]] = field(default_factory=list)
    # what is said about the vinyl of each record; empty when it is black
    dyes: list[str] = field(default_factory=list)
    # size and speed as "12/45"; empty when nobody was asked, "-" when it is not known
    form: str = ""
    # which of Discogs' pictures show a label: looking takes long
    round: list[bool] = field(default_factory=list)

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> Art:
        """From the storage."""
        return cls(**data) if data else cls()

    def as_dict(self) -> dict[str, Any]:
        """For the storage: Discogs does not allow its pictures to be kept."""
        return asdict(self.lasting())

    def lasting(self) -> Art:
        """Without what comes from Discogs' pictures."""
        pages = [p for p in self.pages if not is_discogs(p)]
        return replace(self, pages=pages, back=self.back and len(self.pages) > 1 and len(pages) > 1 and pages[1] == self.pages[1], labels=["" if is_discogs(x) else x for x in self.labels])

    def cut(self) -> tuple[int, int] | None:
        """Size in inches and turns a minute."""
        m = re.fullmatch(r"(\d+)/(\d+)", self.form)
        return (int(m[1]), int(m[2])) if m else None

    def label(self, i: int) -> str:
        """The label of a side."""
        return self.labels[i] if i < len(self.labels) else ""

    def dye(self, i: int) -> str:
        """The words for the vinyl of the album's record `i`."""
        return self.dyes[min(i, len(self.dyes) - 1)] if self.dyes else ""

    def gaps(self, songs: int = 0) -> bool:
        """Whether something of the real thing is still missing."""
        return not self.pages or not self.back or not self.label(0) or not self.label(1) or (songs > 0 and not self.sides)

    def worth(self) -> int:
        """How much of the real thing it shows: the front counts most, then both labels and the back."""
        if not self.pages:
            return 0
        return 100 + 40 * self.back + 30 * bool(self.label(0)) + 30 * bool(self.label(1)) + min(5, len(self.pages))

    def fill(self, d: Art) -> None:
        """Fills the gaps from what Discogs has. Labels come in one set, so that both sides belong to the same record."""
        took = False
        if (self.form in ("", "-") or not self.pages) and d.form:
            self.form = d.form
        if not self.pages:
            if d.pages:
                self.pages, self.back, took = list(d.pages), d.back, True
        elif not self.back and d.back:
            self.pages.insert(1, d.pages[1])
            self.back = took = True
        if sum(map(bool, d.labels)) > sum(map(bool, self.labels)):
            self.labels, took = list(d.labels), True
        if not self.sides and d.sides:
            self.sides, took = d.sides, True
        if took:
            self.discogs = d.discogs

    def newer(self, new: Art) -> Art:
        """What is known after a newer answer: one that found no pictures takes none away."""
        if new.pages or new.discogs or not self.pages:
            return new
        return replace(self, asked=True, sides=new.sides or self.sides)


@dataclass
class Release:
    """A release of an album, as a list names it."""

    id: str
    vinyl: int = 0
    other: int = 0
    tracks: int = 0
    # how many pictures the archive has of it; None when the list does not say
    count: int | None = None
    front: bool = False
    back: bool = False
    note: str = ""
    dye: str = ""
    # size of its first record in inches; 0 when the list does not say
    inch: int = 0


@dataclass
class Version:
    """A pressing to choose from. `at` is a small picture of its front."""

    id: str
    note: str
    at: str
    # it came out on vinyl, so that its labels fit too
    fits: bool = True
    dye: str = ""


@dataclass
class Pic:
    """A picture of a release."""

    types: list[str]
    comment: str
    at: str

    @property
    def rough(self) -> bool:
        """Scans that are not trimmed or carry somebody's mark."""
        return "Raw/Unedited" in self.types or "Watermark" in self.types


@dataclass
class Place:
    """A title's place on a real record: the side's letters with the number of the record, its name and length."""

    side: str
    name: str
    secs: float


# -- careful looks into answers ------------------------------------------------------------------------------------------


def _rows(x: Any, key: str) -> Iterator[dict[str, Any]]:
    found = x.get(key) if isinstance(x, dict) else None
    return (r for r in found if isinstance(r, dict)) if isinstance(found, list) else iter(())


def _sub(x: Any, key: str) -> dict[str, Any]:
    found = x.get(key) if isinstance(x, dict) else None
    return found if isinstance(found, dict) else {}


def _str(x: dict[str, Any], key: str) -> str:
    found = x.get(key)
    return found if isinstance(found, str) else ""


def _int(x: dict[str, Any], key: str) -> int:
    found = x.get(key) if isinstance(x, dict) else None
    return int(found) if isinstance(found, int | float) else 0


def _strs(x: dict[str, Any], key: str) -> list[str]:
    found = x.get(key)
    return [w for w in found if isinstance(w, str)] if isinstance(found, list) else []


def is_id(s: str) -> bool:
    """A number of MusicBrainz. Nothing else gets into an address."""
    return bool(re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", s))


def is_number(s: str) -> bool:
    """A number of Discogs."""
    return bool(re.fullmatch(r"[0-9]{1,12}", s))


def is_pick(s: str) -> bool:
    """Whether it stands for a version that can be chosen."""
    return s == OWN or is_id(s) or is_number(s)


# chosen for a record instead of a picture of a label: the sleeve's front or back, or the label that the card prints itself
COVER, BACK, PRINTED = "cover", "back", "printed"


def is_print(s: str) -> bool:
    """Whether it stands for a picture on a record: one of the archive by its address, one of Discogs by release and place, or one of the words."""
    return s in (COVER, BACK, PRINTED) or bool(re.fullmatch(r"[0-9]{1,12}/[0-9]{1,2}|https://coverartarchive\.org/release/[0-9a-f-]{36}/[\w-]{1,40}\.jpg", s))


def is_discogs(u: str) -> bool:
    """A picture at Discogs; it is never written to the disk."""
    return u.startswith("https://i.discogs.com/")


def is_archive(u: str) -> bool:
    """A picture at the Cover Art Archive."""
    return u.startswith("https://coverartarchive.org/")


MARKS = str.maketrans("", "", "’‘“”…–—‐′")


def plain(name: str) -> str:
    """A name to compare: small letters and digits only, without what stands in brackets or behind a dash."""
    low = name.lower()
    cut = low.find(" - ")
    if cut > 0:
        low = low[:cut]
    out, deep = "", 0
    for c in low:
        if c in "([" and out:
            deep += 1
        elif c in ")]" and deep:
            deep -= 1
        elif not deep:
            out += "and" if c == "&" else c if c.isascii() and c.isalnum() or not c.isascii() else ""
    return out.translate(MARKS)


def _like(a: str, b: str) -> bool:
    x, y = plain(a), plain(b)
    return bool(x) and (x == y or (len(x) > 3 and len(y) > 3 and (x.startswith(y) or y.startswith(x))))


def bare(name: str) -> str:
    """An album's name for a search: without what a source adds to it."""
    return re.split(r" \(| \[| - ", name, maxsplit=1)[0]


# -- size and speed ------------------------------------------------------------------------------------------------------


def form_in(words: list[str]) -> str:
    """What a catalogue's words say about size and speed. A maxi single without a speed turns at 45, an album at 33."""
    inch = 12 if '12"' in words else 10 if '10"' in words else 7 if '7"' in words else 12 if "LP" in words or "Maxi-Single" in words else 0
    if not inch:
        return ""
    small, fast, slow = "Single" in words or "Maxi-Single" in words, "45 RPM" in words, "33 ⅓ RPM" in words
    return f"{inch}/{45 if fast and (not slow or small) else 33 if slow else 45 if small or inch == 7 else 33}"


def form_for(inch: int, single: bool, songs: list[Track]) -> str:
    """The same from the size alone, which is all that MusicBrainz knows: a few songs on a large record are a maxi single."""
    if not inch:
        return "-"
    return f"{inch}/{45 if single or inch == 7 or (0 < len(songs) <= 6 and sum(s.secs for s in songs) < 1700) else 33}"


def _inch(form: str) -> int:
    return next((n for n in (12, 10, 7) if f'{n}"' in form), 0) if "Vinyl" in form else 0


def read_inch(data: Any) -> int:
    """The size of a release's first record."""
    return next((n for m in _rows(data, "media") if (n := _inch(_str(m, "format")))), 0)


# -- MusicBrainz ---------------------------------------------------------------------------------------------------------


def read_link(data: Any) -> str:
    """The release that carries an address."""
    return next((i for r in _rows(data, "relations") if (i := _str(_sub(r, "release"), "id"))), "")


def read_links(data: Any) -> list[str]:
    """All releases that carry an address."""
    return list(dict.fromkeys(i for r in _rows(data, "relations") if is_id(i := _str(_sub(r, "release"), "id"))))


def read_group(data: Any) -> str:
    """The group of releases that an answer names first."""
    for g in _rows(data, "release-groups"):
        return _str(g, "id")
    return next((i for r in _rows(data, "releases") if (i := _str(_sub(r, "release-group"), "id"))), "")


def find_group(data: Any, name: str, artist: str, single: bool) -> str:
    """The group in the answer to a search by words that has this name and this artist; a guess is worse than none."""
    second = ""
    for g in _rows(data, "release-groups"):
        if plain(_str(g, "title")) != plain(name):
            continue
        if not any((who := plain(_str(a, "name"))) and who in plain(artist) for a in _rows(g, "artist-credit")):
            continue
        if (_str(g, "primary-type") == "Single") == single:
            return _str(g, "id")
        second = second or _str(g, "id")
    # an album is not a single's sleeve, but an EP is one
    return "" if single else second


def noted(*parts: str) -> str:
    """What is known of a version in one line."""
    return " · ".join(p for p in parts if p)


def _counted(forms: list[str]) -> str:
    """'2×12" Vinyl', or "CD + DVD"."""
    out: list[tuple[str, int]] = []
    for f in forms:
        if out and out[-1][0] == f:
            out[-1] = (f, out[-1][1] + 1)
        else:
            out.append((f, 1))
    return " + ".join(f"{n}×{f}" if n > 1 else f for f, n in out if f)


def read_releases(data: Any) -> tuple[list[Release], int, int]:
    """A page of a group's releases, how many there are altogether, and how many came."""
    out, came = [], 0
    for x in _rows(data, "releases"):
        came += 1
        r, forms = Release(_str(x, "id")), []
        for m in _rows(x, "media"):
            f = _str(m, "format")
            forms.append(f)
            r.inch = r.inch or _inch(f)
            if "Vinyl" in f:
                r.vinyl += 1
            else:
                r.other += 1
            r.tracks += _int(m, "track-count")
        if a := _sub(x, "cover-art-archive"):
            r.count, r.front, r.back = _int(a, "count"), a.get("front") is True, a.get("back") is True
        maker = next((n for i in _rows(x, "label-info") if (n := _str(_sub(i, "label"), "name"))), "")
        about = _str(x, "disambiguation")
        r.note = noted(_str(x, "date")[:4], _str(x, "country"), _counted(forms), maker, about)
        if r.vinyl and vinyl.read(about, True):
            r.dye = about
        if is_id(r.id):
            out.append(r)
    return out, _int(data, "release-count") or came, came


def read_about(data: Any) -> tuple[str, str]:
    """What a release says about its vinyl, and the number of the same release at Discogs; either may be empty."""
    about, same = _str(data, "disambiguation") if isinstance(data, dict) else "", ""
    for x in _rows(data, "relations"):
        if _str(x, "type") == "discogs" and (m := re.fullmatch(r"https?://(?:www\.)?discogs\.com/release/(\d{1,12})", _str(_sub(x, "url"), "resource"))):
            same = m[1]
    return about if vinyl.read(about, True) else "", same


def read_places(data: Any) -> list[Place]:
    """The titles of a release's records, side by side; empty when it has none or its sides have no letters."""
    out, record = [], 0
    for m in _rows(data, "media"):
        if "Vinyl" not in _str(m, "format"):
            continue
        record += 1
        for t in _rows(m, "tracks"):
            letters = re.match(r"[A-Za-z]+", _str(t, "number"))
            if not letters:
                return []
            out.append(Place(f"{record}{letters[0].upper()}", _str(t, "title"), _int(t, "length") / 1000))
    return out


def sides_of(places: list[Place], songs: list[Track]) -> list[list[str]] | None:
    """The songs in the places that they have on the real record.

    None when too many of its titles are not among them: then it is another record. Songs that the record does not have
    stay off it.
    """
    if not places or not songs:
        return None
    free, out, side, hits = list(songs), [], None, 0
    for p in places:
        if p.side != side:
            side = p.side
            out.append([])
        # the same name twice: the length tells them apart; the exact name comes before a similar one
        fits = [((abs(s.secs - p.secs) if p.secs > 0 else 0) + (0 if plain(s.title) == plain(p.name) else 1000), i) for i, s in enumerate(free) if _like(s.title, p.name)]
        if fits:
            hits += 1
            out[-1].append(free.pop(min(fits)[1]).uri)
    return out if hits * 5 >= len(places) * 4 and all(out) else None


def rank(releases: list[Release], songs: int, on_vinyl: bool = True) -> list[Release]:
    """The order in which releases are looked at: vinyl with front and back and many pictures first.

    Among them the one with as many titles as the album has here.
    """
    def mark(r: Release) -> float:
        n = min(8, 1 if r.count is None else r.count) * 6 + 30 * r.front + 20 * r.back
        if songs and r.tracks:
            n += 30 * min(songs, r.tracks) // max(songs, r.tracks)
        return n / 2 if r.other and on_vinyl else n

    return sorted((r for r in releases if r.count != 0 and (r.vinyl or not on_vinyl)), key=mark, reverse=True)


def nearest(releases: list[Release], songs: int) -> str:
    """The record whose number of titles comes nearest, with or without pictures, for its sides alone."""
    fits = [(abs(r.tracks - songs), i) for i, r in enumerate(releases) if r.vinyl and r.tracks]
    return releases[min(fits)[1]].id if fits else ""


def versions_of(releases: list[Release], songs: int) -> list[Version]:
    """The releases with pictures: first those on vinyl, in the order in which they are looked at."""
    def small(r: Release, fits: bool) -> Version:
        return Version(r.id, r.note, f"https://coverartarchive.org/release/{r.id}/front-250", fits, r.dye if fits else "")

    return [small(r, True) for r in rank(releases, songs) if r.front] + [small(r, False) for r in rank(releases, songs, False) if r.front and not r.vinyl]


# -- Cover Art Archive ---------------------------------------------------------------------------------------------------


def read_pictures(data: Any) -> list[Pic]:
    """The list of a release's pictures. Each comes in the size of 1200 pixels, or the largest there is below it."""
    out: list[Pic] = []
    for x in _rows(data, "images"):
        small = _sub(x, "thumbnails")
        at = next((a for size in ("1200", "large", "500", "small", "250") if (a := _str(small, size))), "")
        at = re.sub(r"^http://", "https://", at)
        if not is_archive(at):
            continue
        p = Pic(_strs(x, "types"), _str(x, "comment"), at)
        # the one that the archive itself shows as the front comes first
        out.insert(0 if x.get("front") is True else len(out), p)
    return out


def original(u: str) -> str:
    """The address of the scan as somebody has uploaded it; empty when there is nothing larger than the picture itself."""
    return re.sub(r"-(250|500|1200)\.jpg$", "", u) if is_archive(u) and re.search(r"-(250|500|1200)\.jpg$", u) else ""


def release_in(u: str) -> str:
    """The release at MusicBrainz that a picture of the archive belongs to."""
    m = re.match(r"https://coverartarchive\.org/release/([0-9a-f-]{36})/", u)
    return m[1] if m and is_id(m[1]) else ""


def takes(pics: list[Pic], kind: str) -> list[str]:
    """All pictures that show the front, or the back, and nothing else: several people may have scanned it. Rough ones come last."""
    return [p.at for p in sorted(pics, key=lambda p: p.rough) if set(p.types) - {"Raw/Unedited", "Watermark"} == {kind}]


def on_record(pics: list[Pic]) -> list[str]:
    """All pictures of labels and discs, in the order of the sides as far as it is told."""
    def place(p: Pic) -> tuple[bool, int]:
        n = side_of(p.comment)
        return p.rough, 99 if n is None else n

    return list(dict.fromkeys(p.at for p in sorted(pics, key=place) if "Medium" in p.types and "Matrix/Runout" not in p.types))


def _mark(w: str) -> int | None:
    if w in ("one", "two"):
        return 0 if w == "one" else 1
    if len(w) == 1:
        return ord(w) - ord("a") if "a" <= w <= "l" else ord(w) - ord("1") if "1" <= w <= "9" else None
    return None


def side_of(comment: str) -> int | None:
    """Which side a label's comment names, counted from 0: "Side A", "B-side", "Record 2 side 1", "Disc 2, Side D"."""
    words = re.findall(r"[a-z0-9]+", comment.lower())
    disc, found = 0, None
    for i, w in enumerate(words):
        after = words[i + 1] if i + 1 < len(words) else ""
        if w in ("disc", "disk", "lp", "record", "vinyl") and re.fullmatch("[1-9]", after):
            disc = int(after) - 1
        if w not in ("side", "seite", "face", "label"):
            continue
        n = _mark(after)
        if n is None and i:
            n = _mark(words[i - 1])
        if n is None:
            continue
        # a picture of two sides shows neither as a label
        if found is not None and found != n:
            return None
        found = n
    if found is None and len(words) == 1:
        found = _mark(words[0])
    # "record 2 side 1" counts anew on every record, "record 2 side C" does not
    return found if found is None else disc * 2 + found if found < 2 else found


def _best(pics: list[Pic], kind: str, other: str) -> str:
    fits = [p for p in pics if kind in p.types and other not in p.types and "Medium" not in p.types]
    return min(fits, key=lambda p: p.rough).at if fits else ""


def _labels(pics: list[Pic]) -> list[str]:
    """The labels in the order of the sides. Those whose comment says nothing fill the free places in their order."""
    placed: dict[int, str] = {}
    rest = []
    for p in pics:
        low = p.comment.lower()
        if "Medium" not in p.types or {"Matrix/Runout", "Front", "Back"} & set(p.types) or "cd" in low or "dvd" in low:
            continue
        n = side_of(p.comment)
        if n is not None:
            placed.setdefault(n, p.at)
        elif not (" and " in low or "both" in low or "&" in low or "/" in low):
            rest.append(p.at)
    out = [placed.get(i, "") for i in range(max(placed, default=-1) + 1)]
    for at in rest:
        if "" in out:
            out[out.index("")] = at
        else:
            out.append(at)
    return out


def art_of(release: str, pics: list[Pic], faces: int = 64, front_only: bool = False) -> Art:
    """What a release's pictures give. `faces` is the number of its labels, when that is known."""
    a = Art(asked=True, release=release)
    front = _best(pics, "Front", "Back")
    if not front:
        return a
    a.pages.append(front)
    if front_only:
        return a
    if back := _best(pics, "Back", "Front"):
        a.pages.append(back)
        a.back = True
    a.labels = _labels(pics)[:faces]
    for p in pics:
        if p.types and not p.rough and not {"Front", "Back", "Medium", "Matrix/Runout", "Spine", "Track", "Top", "Bottom"} & set(p.types) and len(a.pages) < PAGES and p.at not in a.pages:
            a.pages.append(p.at)
    return a


# -- Discogs -------------------------------------------------------------------------------------------------------------


@dataclass
class Found:
    """A release at Discogs: its pictures, the main one first, and its titles by their sides."""

    id: str
    pics: list[str] = field(default_factory=list)
    places: list[Place] = field(default_factory=list)
    records: int = 0
    dyes: list[str] = field(default_factory=list)
    form: str = ""

    @property
    def is_picture(self) -> bool:
        """It is a picture disc."""
        return vinyl.PICTURE in self.dyes


def read_pages(data: Any) -> int:
    """How many pages of answers there are."""
    return _int(_sub(data, "pagination"), "pages") or 1


def _dye_in(f: dict[str, Any]) -> str:
    return vinyl.PICTURE if vinyl.PICTURE in _strs(f, "descriptions") else _str(f, "text")


def read_hits(data: Any, name: str, artist: str, single: bool, both: bool = False) -> list[Version]:
    """The releases of a search that have this name, those that most people own first.

    `both`: a few songs may be a maxi single as well as an album.
    """
    out: list[tuple[int, Version]] = []
    for r in _rows(data, "results"):
        # "Artist (2) - Title"
        by, dash, title = _str(r, "title").partition(" - ")
        who = plain(by)
        if not dash or not _like(title, name) or not who or not (who in plain(artist) or plain(artist) in who):
            continue
        forms = _strs(r, "format")
        small = bool({"Single", '7"', "Maxi-Single"} & set(forms)) or ("45 RPM" in forms and not {"LP", "Album"} & set(forms))
        if small != single and not both:
            continue
        dye = next((t for f in _rows(r, "formats") if vinyl.read(t := _dye_in(f))), "")
        pic, year = _str(r, "cover_image"), r.get("year")
        note = noted(str(year) if year else "", _str(r, "country"), dye, ", ".join(forms), next(iter(_strs(r, "label")), ""))
        out.append((_int(_sub(r, "community"), "have"), Version(str(_int(r, "id")), note, pic if is_discogs(pic) else "", True, dye)))
    return [v for _, v in sorted(out, key=lambda x: -x[0])]


@dataclass
class Owned:
    """A record in somebody's collection at Discogs."""

    id: str
    name: str
    artist: str
    year: int | None = None
    pic: str = ""
    # colour or edition as Discogs names it, and the size of the sleeve: 30 or 17 centimetres
    note: str = ""
    size: int = 30


def _artists(rows: Iterator[dict[str, Any]]) -> str:
    out = ""
    for a in rows:
        # "Genesis (2)" is the second of that name; anv is the name as it stands on this sleeve
        who = _str(a, "anv") or re.sub(r" \(\d+\)$", "", _str(a, "name"))
        out += who
        join = _str(a, "join").strip()
        out += ", " if join == "," else f" {join} " if join else ", "
    return re.sub(r"[\s,&/]+$", "", out)


def read_owned(data: Any) -> list[Owned]:
    """A page of a collection: only what is on vinyl."""
    out = []
    for r in _rows(data, "releases"):
        x = _sub(r, "basic_information")
        disc = [f for f in _rows(x, "formats") if _str(f, "name") == "Vinyl"]
        if not disc or not (id_ := _int(x, "id") or _int(r, "id")):
            continue
        words = [w for f in disc for w in _strs(f, "descriptions")]
        text = next((t for f in _rows(x, "formats") if (t := _dye_in(f))), "")
        pic = next((p for k in ("cover_image", "thumb") if is_discogs(p := _str(x, k))), "")
        out.append(Owned(str(id_), _str(x, "title"), _artists(_rows(x, "artists")), _int(x, "year") or None, pic, text, 17 if form_in(words).startswith("7/") else 30))
    return out


def read_titles(data: Any) -> list[Place]:
    """The titles of a release with their places, as Discogs names them."""
    return [Place(_str(t, "position"), _str(t, "title"), read_time(_str(t, "duration"))) for t in _rows(data, "tracklist") if _str(t, "type_") != "heading"]


def read_time(t: str) -> float:
    """'4:05' or '1:02:03' in seconds."""
    n = 0.0
    for p in t.split(":"):
        if not p.strip().isdecimal():
            return 0.0
        n = n * 60 + int(p)
    return n


def read_found(data: Any) -> Found:
    """A release at Discogs."""
    out, every = Found(str(_int(data, "id")) if isinstance(data, dict) else "0"), ""
    for p in _rows(data, "images"):
        if is_discogs(at := _str(p, "uri")):
            out.pics.insert(0 if _str(p, "type") == "primary" else len(out.pics), at)
    for f in _rows(data, "formats"):
        if _str(f, "name") == "All Media":
            every = _dye_in(f)
        elif _str(f, "name") == "Vinyl":
            qty = _str(f, "qty")
            n = max(1, min(40, int(qty) if qty.isdecimal() else 1))
            out.records += n
            out.form = out.form or form_in(_strs(f, "descriptions"))
            out.dyes += vinyl.share(_dye_in(f), n) or [""] * n
    # what is said once about all of it
    if vinyl.read(every):
        out.dyes = [d or every for d in out.dyes]
    if not any(out.dyes):
        out.dyes = []
    for t in _rows(data, "tracklist"):
        no = _str(t, "position")
        if not no or _str(t, "type_") == "heading":
            continue
        letters = re.match(r"[A-Za-z]+", no)
        if not letters:  # numbers alone say nothing about sides
            out.places = []
            break
        out.places.append(Place(letters[0].upper(), _str(t, "title"), read_time(_str(t, "duration"))))
    return out


def art_from(f: Found, is_round: list[bool], faces: int) -> Art:
    """Sorts a release's pictures into sleeve and labels. `is_round` says of each whether it shows a label or a disc."""
    a = Art(asked=True, discogs=f.id, dyes=list(f.dyes), form=f.form)
    for i, at in enumerate(f.pics):
        if (i or f.is_picture) and i < len(is_round) and is_round[i]:
            if len(a.labels) < faces:
                a.labels.append(at)
        elif len(a.pages) < PAGES:
            a.pages.append(at)
    # a picture disc is often sold without a sleeve: then it is seen itself
    if not a.pages and f.pics:
        a.pages.append(f.pics[0])
    a.back = len(a.pages) > 1
    return a
