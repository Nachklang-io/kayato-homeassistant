"""Presses an album: which titles are on which side, and where they begin. No Home Assistant in here."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

# seconds from the needle's touch to the first title, and the longest side
LEAD_IN = 2.0
FULL = 1680.0


@dataclass
class Track:
    """A title as Music Assistant plays it."""

    uri: str
    title: str
    secs: float


@dataclass
class Cut(Track):
    """A title on a side; `at` is the second of the side where it begins."""

    at: float


@dataclass
class Side:
    """One side of a record."""

    cuts: list[Cut] = field(default_factory=list)

    @property
    def secs(self) -> float:
        """Length of the side."""
        return self.cuts[-1].at + self.cuts[-1].secs if self.cuts else LEAD_IN

    def find(self, sec: float) -> tuple[int, float]:
        """Title under the needle, and how far into it."""
        at = 0
        for i, cut in enumerate(self.cuts):
            if sec >= cut.at:
                at = i
        cut = self.cuts[at]
        return at, max(0.0, min(sec - cut.at, max(0.0, cut.secs - 1)))


@dataclass
class Record:
    """A pressed album. An album that is too long for one record has more; two sides each."""

    uri: str
    name: str
    artist: str
    image: str | None
    size: int
    rpm: float
    sides: list[Side]

    def as_dict(self) -> dict[str, Any]:
        """For the storage."""
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Record:
        """From the storage."""
        sides = [Side([Cut(**c) for c in s["cuts"]]) for s in data["sides"]]
        return cls(**{**data, "sides": sides})


def _side(tracks: list[Track]) -> Side:
    side, at = Side(), LEAD_IN
    for t in tracks:
        side.cuts.append(Cut(t.uri, t.title, t.secs, at))
        at += t.secs
    return side


def press(uri: str, name: str, artist: str, image: str | None, tracks: list[Track], real: list[list[str]] | None = None, form: tuple[int, int] | None = None) -> Record:
    """Up to two titles make a single with one on each side. Otherwise the sides of a record are about equally long.

    `real` are the titles of each side of the real record, `form` its size in inches and its speed.
    """
    tracks = [t for t in tracks if t.secs > 0]
    if not tracks:
        raise ValueError("no titles")
    single = len(tracks) <= 2
    size, rpm = (17, 45.0) if single else (30, 33.333)
    if form and (form[0] > 7 or single):
        size, rpm = 30 if form[0] > 7 else 17, 45.0 if form[1] == 45 else 33.333
    known = {t.uri: t for t in tracks}
    sides = [_side([known[u] for u in row if u in known]) for row in real or []]
    if sides and all(s.cuts for s in sides):
        return Record(uri, name, artist, image, size, rpm, sides)
    if single:
        return Record(uri, name, artist, image, size, rpm, [_side([t]) for t in tracks])
    total = sum(t.secs for t in tracks)
    # no side is longer than FULL, unless a single title is
    count = max(2, 2 * -(-int(total) // int(2 * FULL)))
    while True:
        cuts, share, before = [[] for _ in range(count)], total / count, 0.0
        for t in tracks:
            cuts[min(count - 1, int((before + t.secs / 2) / share))].append(t)
            before += t.secs
        if count >= 2 * len(tracks) or all(len(c) < 2 or sum(t.secs for t in c) <= FULL for c in cuts):
            break
        count += 2
    # a long title can leave a side empty
    cuts = [c for c in cuts if c]
    return Record(uri, name, artist, image, size, rpm, [_side(c) for c in cuts])
