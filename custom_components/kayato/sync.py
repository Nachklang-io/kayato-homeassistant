"""What KAYATO's apps have in common: favorites, choices for albums, records played. No Home Assistant in here.

The turntable's own lists are looked at with `see`, and what has changed in them gets a time. What other apps send goes
through `take`; the newer one wins. docs/sync.md says what the apps are told.
"""

from __future__ import annotations

import re
import unicodedata
import uuid
from collections.abc import Iterable
from functools import lru_cache
from typing import Any

import voluptuous as vol

from . import vinyl
from .archive import is_pick, is_print
from .favorites import KINDS, MOST, ORDERS, kind_of

VERSION = 1
# rows in one answer and in one question, records played that are kept, and rows of things taken away
PAGE, PLAYED, GONE = 500, 200, 5000
# what was there before there were times
BEFORE = 1
SPOTIFY = r"[A-Za-z0-9]{22}"
# where covers may be fetched from when somebody else names the address
COVERS = re.compile(r"https://(?:i\.scdn\.co|mosaic\.scdn\.co|[a-z0-9-]+\.spotifycdn\.com|coverartarchive\.org)/[\w./-]{1,300}")
EMPTY: dict[str, Any] = {"pick": "", "front": False, "dye": "", "prints": {}, "wholes": {}}

type Row = dict[str, Any]


def cover_of(url: str | None) -> str:
    """The address, if anybody may have it: those of Music Assistant lead into the house, those of Discogs must not be kept."""
    return url if url and COVERS.fullmatch(url) else ""


def bare(text: str) -> str:
    """What every app makes of a name: small letters and digits, without what else ASCII has; of the rest what is no space and no punctuation."""
    out = []
    for c in unicodedata.normalize("NFC", text):
        n = ord(c)
        if n < 128:
            out.append(c.lower() if c.isalnum() else "")
        elif 0xC0 <= n <= 0xDE and n != 0xD7:
            out.append(chr(n + 32))
        elif n > 0xA0 and not 0x2000 <= n <= 0x206F:
            out.append(c)
    return "".join(out)


def own_of(artist: str, name: str) -> str:
    """The name of music that somebody has as files: the same wherever the same tags are."""
    return f"{bare(artist)}|{bare(name)}" if bare(name) else ""


@lru_cache(20000)
def _named(uri: str) -> str:
    found = re.fullmatch(rf"spotify[^:/]*://(?:album|playlist|track)/({SPOTIFY})", uri)
    return found[1] if found else ""


class Ids:
    """The numbers at Spotify of what Music Assistant names in its own way."""

    def __init__(self) -> None:
        """None."""
        self._known: dict[str, str] = {}
        # address -> the name of one's own files, and that with its kind -> the number at Spotify
        self._own: dict[str, str] = {}
        self._linked: dict[str, str] = {}
        self.count = 0

    def of(self, uri: str) -> str:
        """The bare number, or nothing."""
        return _named(uri) or self._known.get(uri, "")

    def note(self, uri: str, spotify: str) -> None:
        """It is this one."""
        if uri and re.fullmatch(SPOTIFY, spotify) and self.of(uri) != spotify:
            self._known[uri] = spotify
            self.count += 1
        if spotify and (own := self._own.get(uri)):
            self._linked[f"{kind_of(uri)}:{own}"] = spotify

    def own(self, uri: str) -> str:
        """The name of one's own files, or nothing."""
        return self._own.get(uri, "")

    def note_own(self, uri: str, own: str) -> None:
        """These are one's own files."""
        if uri and own and self._own.get(uri) != own:
            self._own[uri] = own
            self.count += 1
            self.link(kind_of(uri), own, self.of(uri))

    def link(self, kind: str, own: str, spotify: str) -> None:
        """The files have the same music as this at Spotify."""
        if own and spotify:
            self._linked[f"{kind}:{own}"] = spotify

    def linked(self, kind: str, own: str) -> str:
        """The number at Spotify of somebody's files."""
        return self._linked.get(f"{kind}:{own}", "") if own else ""

    def key(self, uri: str) -> str:
        """The same for all addresses of the same music."""
        return f"{kind_of(uri)}:{s}" if (s := self.of(uri) or self.own(uri)) else uri

    def saved(self, uris: Iterable[str]) -> dict[str, str]:
        """For the storage: those of these addresses."""
        return {u: self._known[u] for u in uris if u in self._known}

    def restore(self, data: dict[str, str]) -> None:
        """From the storage."""
        self._known |= data
        self.count += 1


def key_of(row: Row) -> str:
    """What a row is about."""
    if row["t"] == "order":
        return "order"
    if row["t"] == "match":
        return f"match|{row['release']}"
    return f"{row['t']}|" + (f"{row['kind']}:{s}" if (s := row["spotify"] or row["own"]) else row["uri"])


def _whole(x: Any) -> int:
    if isinstance(x, bool) or not isinstance(x, int | float) or not -1e15 < x < 1e15:
        raise vol.Invalid("no number")
    return int(x)


def _place(x: Any) -> float:
    if isinstance(x, bool) or not isinstance(x, int | float) or not -1e9 < x < 1e9:
        raise vol.Invalid("no place")
    return float(x)


def _fits(test: Any, why: str) -> Any:
    def check(x: Any) -> str:
        if not isinstance(x, str) or (x and not test(x)):
            raise vol.Invalid(why)
        return x
    return check


def _by_number(most: int) -> Any:
    def check(x: Any) -> str:
        if not isinstance(x, str) or not re.fullmatch(r"0|[1-9][0-9]?", x) or int(x) >= most:
            raise vol.Invalid("no such side or record")
        return x
    return check


def _own(x: Any) -> str:
    if not isinstance(x, str) or len(x) > 1000 or (x and (x.count("|") != 1 or own_of(*x.split("|")) != x)):
        raise vol.Invalid("own is not made as it should be")
    return x


def _dye(x: str) -> str:
    if re.search(r"[^\w /&+,.'()#-]", x):
        raise vol.Invalid("no words for vinyl")
    return "" if (d := vinyl.read(x)) and d.look == "picture" else x


_URI = _fits(re.compile(r"[\w.-]{1,80}://(?:album|playlist|track)/[^\x00-\x1f\x7f]{1,400}").fullmatch, "no address")
_WHAT = {
    vol.Required("kind"): vol.In(KINDS), vol.Optional("spotify", default=""): _fits(re.compile(SPOTIFY).fullmatch, "no number at Spotify"), vol.Optional("uri", default=""): _URI,
    vol.Optional("own", default=""): _own,
    vol.Required("at"): _whole, vol.Optional("gone", default=False): bool,
}
_ABOUT = {
    vol.Optional("name"): vol.All(str, vol.Length(max=500)), vol.Optional("artist"): vol.All(str, vol.Length(max=500)),
    vol.Optional("year"): vol.Any(None, vol.All(_whole, vol.Range(min=0, max=9999))), vol.Optional("cover"): vol.All(vol.Any(None, str), cover_of),
}
SHAPES = {
    "favorite": {**_WHAT, **_ABOUT, vol.Optional("secs"): _whole, vol.Optional("pos"): vol.Any(None, _place)},
    "played": {**_WHAT, **_ABOUT, vol.Optional("secs"): _whole},
    "choice": {
        **_WHAT, vol.Optional("pick"): _fits(is_pick, "no pressing"), vol.Optional("front"): bool, vol.Optional("dye"): vol.All(str, vol.Length(max=120), _dye),
        vol.Optional("prints"): vol.Schema({_by_number(64): vol.All(vol.Length(min=1), _fits(is_print, "no picture of a record"))}), vol.Optional("wholes"): vol.Schema({_by_number(32): bool}),
    },
    "match": {**_WHAT, vol.Required("release"): vol.All(str, vol.Match(r"^[0-9]{1,12}$"))},
    "order": {vol.Required("at"): _whole, vol.Required("by"): vol.In(ORDERS)},
}
_SHAPES = {t: vol.Schema(s, extra=vol.REMOVE_EXTRA) for t, s in SHAPES.items()}
_BARE = {"name": "", "artist": "", "year": None, "cover": ""}
FRESH: dict[str, Row] = {"favorite": {**_BARE, "secs": 0}, "played": {**_BARE, "secs": 0}, "choice": EMPTY, "match": {}, "order": {}}


def _says(row: Row) -> Row:
    """What a row says, without when, and without the address, which each Home Assistant has for itself."""
    return {k: v for k, v in row.items() if k not in ("at", "gone", "rev", "here", "uri", "own")}


class Ledger:
    """Each row has `rev`, the place of its change among all, and `here`: the turntable's own lists have it."""

    def __init__(self, ids: Ids) -> None:
        """Empty."""
        self.ids = ids
        self.store, self.rev, self.began = uuid.uuid4().hex, 0, False
        # the newest change that an app was told of
        self.told = 0
        self.rows: dict[str, Row] = {}

    def saved(self) -> dict[str, Any]:
        """For the storage."""
        return {"store": self.store, "rev": self.rev, "began": self.began, "told": self.told, "rows": list(self.rows.values()), "ids": self.ids.saved(r["uri"] for r in self.rows.values() if r.get("uri"))}

    def restore(self, data: dict[str, Any]) -> None:
        """From the storage."""
        self.store, self.rev, self.began, self.told = data["store"], data["rev"], data["began"], data["told"]
        self.rows = {key_of(r): r for r in ({"own": "", **r} for r in data["rows"])}
        self.ids.restore(data["ids"])
        for r in self.rows.values():
            if r.get("uri"):
                self.ids.note_own(r["uri"], r["own"])
            if r.get("kind"):
                self.ids.link(r["kind"], r["own"], r["spotify"])

    def lost(self, kinds: set[str]) -> None:
        """The turntable's own lists of these are gone with their files, not by a hand: what is known here is laid into them again."""
        for r in self.rows.values():
            if r["t"] in kinds:
                r["here"] = False

    def _set(self, key: str, row: Row) -> Row:
        self.rev += 1
        self.rows.pop(key, None)
        self.rows[key] = {**row, "rev": self.rev}
        return self.rows[key]

    def see(self, found: Iterable[Row], now: int) -> bool:
        """Looks at the turntable's own lists, and gives whether something has changed. A row may say itself when it was, with `at`."""
        was, there = self.rev, set()
        for row in found:
            key = key_of(row)
            there.add(key)
            old = self.rows.get(key)
            at = row.get("at") or (now if self.began else BEFORE)
            if old and not old["gone"] and _says(old) == _says(row) and row.get("at", 0) <= old["at"]:
                old["here"] = True
                if old.get("uri") != row.get("uri") or (row.get("own") and old["own"] != row["own"]):
                    self._set(key, {**old, "uri": row["uri"], "own": row["own"] or old["own"]})
                continue
            # the same as before, and only now it is known under this name
            before = [r for less in ({"spotify": ""}, {"spotify": "", "own": ""}) if "uri" in row and (k := key_of({**row, **less})) != key and (r := self.rows.get(k)) and not r["gone"]]
            if before and _says(before[0]) | {"spotify": ""} == _says(row) | {"spotify": ""}:
                if old and old["at"] >= before[0]["at"] and not old["gone"]:
                    continue
                at = before[0]["at"]
            self._set(key, {**row, "at": max(at, old["at"] + (not row.get("at")) if old else 0), "gone": False, "here": True})
        for key, old in list(self.rows.items()):
            if not old["here"] or old["gone"] or key in there:
                continue
            renamed = old["t"] in ("favorite", "choice", "played") and old["uri"] and f"{old['t']}|{self.ids.key(old['uri'])}" != key
            if old["rev"] > self.told if renamed else old["t"] == "played":
                del self.rows[key]
            else:
                self._set(key, {**old, "at": max(now, old["at"] + 1), "gone": True, "here": False, **(EMPTY if old["t"] == "choice" else {})})
        self.began = True
        self._trim()
        return self.rev != was

    def _trim(self) -> None:
        for some, most in (([k for k, r in self.rows.items() if r["gone"]], GONE), (sorted((k for k, r in self.rows.items() if r["t"] == "played"), key=lambda k: self.rows[k]["at"]), PLAYED)):
            for key in some[: max(0, len(some) - most)]:
                del self.rows[key]

    def take(self, change: Any, now: int) -> tuple[str, Row | None]:
        """A change from an app: what it is about, and its row if it counts. Raises ValueError when it cannot be understood."""
        t = change.get("t") if isinstance(change, dict) else None
        if t not in _SHAPES:
            raise ValueError("unknown t")
        try:
            new: Row = {"t": t, **_SHAPES[t](change)}
        except vol.Invalid as e:
            raise ValueError(str(e)) from None
        if t != "order":
            if new["uri"] and kind_of(new["uri"]) != new["kind"]:
                raise ValueError("kind and uri do not fit")
            if new["uri"].startswith("file:"):
                raise ValueError("uri is for addresses of Music Assistant")
            if new["spotify"]:
                self.ids.note(new["uri"], new["spotify"])
            else:
                new["spotify"] = self.ids.of(new["uri"]) or self.ids.linked(new["kind"], new["own"])
            new["own"] = new["own"] or self.ids.own(new["uri"])
            self.ids.link(new["kind"], new["own"], new["spotify"])
            if not new["spotify"] and not new["uri"] and not new["own"] and not (t == "match" and new["gone"]):
                raise ValueError("neither spotify nor own nor uri")
        new["at"] = max(BEFORE, min(new["at"], now))
        key = key_of(new)
        old = self.rows.get(key)
        if old and new["at"] <= old["at"]:
            return key, None
        if t == "choice":
            base = {**EMPTY, **{k: old[k] for k in EMPTY}} if old else dict(EMPTY)
            if "pick" in new and new["pick"] != base["pick"]:
                base |= {"front": False, "prints": {}, "wholes": {}}
            new = {**base, **new, **(EMPTY if new["gone"] else {})}
            new["gone"] = all(new[k] == v for k, v in EMPTY.items())
        else:
            new = {**FRESH[t], **({k: v for k, v in _says(old).items() if k not in new} if old else {}), **new}
        if t in ("favorite", "played") and not new["gone"] and not new["name"]:
            raise ValueError("no name")
        if t == "favorite":
            hearts = [r["pos"] for k, r in self.rows.items() if r["t"] == t and not r["gone"] and k != key]
            if not new["gone"] and len(hearts) >= MOST:
                raise ValueError("too many favorites")
            if new.get("pos") is None:
                new["pos"] = old["pos"] if old and not old["gone"] else max(hearts, default=0) + 1
        if t != "order" and old:
            new["uri"], new["own"] = new["uri"] or old["uri"], new["own"] or old["own"]
        return key, self._set(key, {"gone": False, **new, "here": False})

    def find(self, key: str, uri: str) -> None:
        """Music Assistant has it under this address."""
        if (r := self.rows.get(key)) and r["uri"] != uri:
            self._set(key, {**r, "uri": uri})

    def waiting(self) -> list[tuple[str, Row]]:
        """What other apps have sent and is not in the turntable's own lists."""
        return [(k, r) for k, r in self.rows.items() if not r["here"] and not r["gone"]]

    def answer(self, store: str, since: int, also: Iterable[str]) -> dict[str, Any]:
        """What is newer than what an app has, and the rows that it asks for besides."""
        since = since if store == self.store and 0 <= since <= self.rev else 0
        news = sorted((r for r in self.rows.values() if r["rev"] > since), key=lambda r: r["rev"])
        page = news[:PAGE]
        there = {id(r) for r in page}
        more = len(news) > PAGE
        self.told = max(self.told, page[-1]["rev"] if page else 0)
        rows = page + [r for k in dict.fromkeys(also) if (r := self.rows.get(k)) and id(r) not in there]
        return {"v": VERSION, "store": self.store, "rev": page[-1]["rev"] if more else self.rev, "more": more, "rows": [{k: v for k, v in r.items() if k not in ("rev", "here")} for r in rows]}
