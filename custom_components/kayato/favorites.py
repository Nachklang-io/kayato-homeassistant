"""Favorites: albums, playlists and songs, in the user's order or by the alphabet. No Home Assistant in here."""

from __future__ import annotations

import re
import unicodedata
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
    """Each has `uri`, `name`, `artist`, `year` and `image`, the address of its picture at the source."""

    def __init__(self) -> None:
        """None yet."""
        self.rows: list[dict[str, Any]] = []
        self.by = "hand"
        self._there: set[str] = set()

    def saved(self) -> dict[str, Any]:
        """For the storage."""
        return {"rows": self.rows, "by": self.by}

    def restore(self, data: dict[str, Any]) -> None:
        """From the storage."""
        self.rows, self.by = list(data["rows"]), data["by"]
        self._there = {r["uri"] for r in self.rows}

    def __contains__(self, uri: str) -> bool:
        """It is one."""
        return uri in self._there

    def add(self, row: dict[str, Any]) -> bool:
        """Puts it at the end; gives whether there was room."""
        if row["uri"] in self._there:
            return True
        if len(self.rows) >= MOST:
            return False
        self.rows.append(row)
        self._there.add(row["uri"])
        return True

    def drop(self, uri: str) -> None:
        """Takes it out."""
        self.rows = [r for r in self.rows if r["uri"] != uri]
        self._there.discard(uri)

    def move(self, uri: str, by: int) -> None:
        """Changes places with its neighbour of the same kind; the other kinds between them stay where they are."""
        same = [i for i, r in enumerate(self.rows) if kind_of(r["uri"]) == kind_of(uri)]
        at = next((k for k, i in enumerate(same) if self.rows[i]["uri"] == uri), None)
        if self.by != "hand" or at is None or not 0 <= at + by < len(same):
            return
        a, b = same[at], same[at + by]
        self.rows[a], self.rows[b] = self.rows[b], self.rows[a]

    def listed(self, kind: str | None = None) -> list[dict[str, Any]]:
        """All, or those of one kind, in the order in which they are shown."""
        rows = [r for r in self.rows if kind is None or kind_of(r["uri"]) == kind]
        return rows if self.by == "hand" else sorted(rows, key=sort_name, reverse=self.by == "down")
