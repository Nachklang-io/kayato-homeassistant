"""Favorites: albums, playlists and songs, in the user's order or by the alphabet. No Home Assistant in here."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Callable
from typing import Any

KINDS = ("album", "playlist", "track")
ORDERS = ("hand", "up", "down")
MOST = 2000


def kind_of(uri: str) -> str:
    """What an address of Music Assistant stands for."""
    found = re.match(r"[^:/]+://(\w+)/", uri)
    return found[1] if found and found[1] in KINDS else "album"


def sort_name(row: dict[str, Any]) -> str:
    """As a dictionary sorts: without case, and Ä beside A."""
    name = f"{row['name']} {row['artist']}".casefold()
    return "".join(c for c in unicodedata.normalize("NFKD", name) if not unicodedata.combining(c))


class Favorites:
    """Each has `uri`, `name`, `artist`, `year`, `image`, the address of its picture at the source, and `pos`, its place by hand.

    `key` gives the same for two addresses of the same music, `count` how often that has changed.
    """

    def __init__(self, key: Callable[[str], str] = str, count: Callable[[], int] = int) -> None:
        """None yet."""
        self._key, self._count = key, count
        self.rows: list[dict[str, Any]] = []
        self.by = "hand"
        self._there: set[str] = set()
        self._at = -1

    def _keys(self) -> set[str]:
        if self._at != self._count():
            self._at, self._there = self._count(), {self._key(r["uri"]) for r in self.rows}
        return self._there

    def saved(self) -> dict[str, Any]:
        """For the storage."""
        return {"rows": self.rows, "by": self.by}

    def restore(self, data: dict[str, Any]) -> None:
        """From the storage."""
        self.rows, self.by = [{**r, "pos": r.get("pos", i + 1)} for i, r in enumerate(data["rows"])], data["by"]
        self._at = -1

    def __contains__(self, uri: str) -> bool:
        """It is one."""
        return self._key(uri) in self._keys()

    def add(self, row: dict[str, Any]) -> bool:
        """Puts it at the end; gives whether there was room."""
        if row["uri"] in self:
            return True
        if len(self.rows) >= MOST:
            return False
        self.lay({**row, "pos": max((r["pos"] for r in self.rows), default=0) + 1})
        return True

    def lay(self, row: dict[str, Any]) -> None:
        """Puts it at its place, and in the place of what was known of it."""
        key = self._key(row["uri"])
        self.rows = sorted([r for r in self.rows if self._key(r["uri"]) != key] + [row], key=lambda r: r["pos"])
        self._at = -1

    def drop(self, uri: str) -> None:
        """Takes it out."""
        key = self._key(uri)
        self.rows = [r for r in self.rows if self._key(r["uri"]) != key]
        self._at = -1

    def move(self, uri: str, by: int) -> None:
        """Changes places with its neighbour of the same kind; the other kinds between them stay where they are."""
        same = [i for i, r in enumerate(self.rows) if kind_of(r["uri"]) == kind_of(uri)]
        at = next((k for k, i in enumerate(same) if self._key(self.rows[i]["uri"]) == self._key(uri)), None)
        if self.by != "hand" or at is None or not 0 <= at + by < len(same):
            return
        a, b = same[at], same[at + by]
        x, y = self.rows[a], self.rows[b]
        self.rows[a], self.rows[b] = {**y, "pos": x["pos"]}, {**x, "pos": y["pos"]}

    def listed(self, kind: str | None = None) -> list[dict[str, Any]]:
        """All, or those of one kind, in the order in which they are shown."""
        rows = [r for r in self.rows if kind is None or kind_of(r["uri"]) == kind]
        return rows if self.by == "hand" else sorted(rows, key=sort_name, reverse=self.by == "down")
