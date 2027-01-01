"""Fetches pictures for the cards and keeps the last ones for a while, in memory only."""

from __future__ import annotations

import asyncio
import hashlib
import secrets
import time
from collections import OrderedDict

import aiohttp

from . import look
from .archive import is_archive, is_discogs, original
from .const import AGENT, DOMAIN

MOST_BYTES = 6_000_000
KEEP_BYTES = 24_000_000
# a scan as it was uploaded
MOST_SCAN = 60_000_000
# pictures of Discogs must not be shown for longer than six hours without asking again
FRESH = 5 * 3600
KINDS = ("image/jpeg", "image/png", "image/webp")


class Pictures:
    """Only pictures that were found get an address that cards may use; it is random and changes with every start."""

    def __init__(self, session: aiohttp.ClientSession) -> None:
        """Nothing yet."""
        self._session, self._salt = session, secrets.token_hex(16)
        self._one = asyncio.Semaphore(1)
        # what people gave themselves: what it is for -> address, kind and bytes
        self.given: dict[str, tuple[str, str, bytes]] = {}
        self._known: OrderedDict[str, tuple[str, str]] = OrderedDict()
        self._kept: OrderedDict[tuple[str, str], tuple[float, str, bytes]] = OrderedDict()
        self._sizes: OrderedDict[str, tuple[int, int]] = OrderedDict()
        self._busy: dict[tuple[str, str], asyncio.Task[tuple[str, bytes] | None]] = {}

    def path(self, url: str | None, form: str = "") -> str | None:
        """The address for a card. `form`: "" as it is, "label:0.342" the label in it, "disc" a picture disc, "small" for the row."""
        if not url or not url.startswith(("http://", "https://")):
            return None
        key = hashlib.sha256(f"{self._salt}{form}|{url}".encode()).hexdigest()[:32]
        self._known[key] = (url, form)
        self._known.move_to_end(key)
        while len(self._known) > 20000:
            self._known.popitem(last=False)
        # the cards see by the ending that it can be had larger, with ?full
        return f"/api/{DOMAIN}/cover/{key}{'' if form or not original(url) else '#full'}"

    def give(self, data: bytes, use: str = "logo", kind: str = "image/png") -> str:
        """The address of a picture that did not come from anywhere; it takes the place of the last one for that use."""
        key = hashlib.sha256(self._salt.encode() + data).hexdigest()[:32]
        self.given[use] = (key, kind, data)
        return f"/api/{DOMAIN}/cover/{key}"

    def known(self, key: str) -> tuple[str, str] | None:
        """The picture's own address, and its form."""
        return self._known.get(key)

    async def get(self, url: str, form: str = "") -> tuple[str, bytes] | None:
        """The picture with its kind; None when it cannot be had."""
        key = (url, form)
        if kept := self._kept.get(key):
            if time.monotonic() - kept[0] < FRESH:
                self._kept.move_to_end(key)
                return kept[1:]
            del self._kept[key]
        job = self._busy.get(key)
        if not job:
            job = self._busy[key] = asyncio.create_task(self._make(url, form))
            job.add_done_callback(lambda _: self._busy.pop(key, None))
        return await asyncio.shield(job)

    async def measure(self, url: str) -> dict[str, int | bool] | None:
        """Width and height at its source; `original` is False when only a smaller copy could be had."""
        at = original(url)
        if at and at not in self._sizes:
            await self.get(url, "full")
        if size := self._sizes.get(at):
            return {"width": size[0], "height": size[1], "original": True}
        if not (got := await self.get(url)) or not (size := look.size(got[1])):
            return None
        return {"width": size[0], "height": size[1], "original": not at}

    async def _make(self, url: str, form: str) -> tuple[str, bytes] | None:
        if form == "full":
            done = await self._scan(url)
        elif form:
            raw = await self.get(url)
            if not raw:
                return None
            name, _, part = form.partition(":")
            try:
                work = {"label": lambda: look.label(raw[1], float(part)), "disc": lambda: look.disc(raw[1]), "small": lambda: look.small(raw[1])}[name]
                done = "image/jpeg", await asyncio.to_thread(work)
            except (OSError, ValueError, look.Image.DecompressionBombError):
                return None
        else:
            done = await self._fetch(url)
        if done:
            self._kept[(url, form)] = (time.monotonic(), *done)
            while sum(len(k[2]) for k in self._kept.values()) > KEEP_BYTES:
                self._kept.popitem(last=False)
        return done

    async def _scan(self, url: str) -> tuple[str, bytes] | None:
        """The scan itself, in a size that a tablet can still hold. One after the other: such a picture is large while it is open."""
        if not (at := original(url)):
            return await self.get(url)
        async with self._one:
            if not (raw := await self._fetch(at, MOST_SCAN, 90)):
                return None
            if size := look.size(raw[1]):
                self._sizes[at] = size
                while len(self._sizes) > 2000:
                    self._sizes.popitem(last=False)
            try:
                return "image/jpeg", await asyncio.to_thread(look.large, raw[1])
            except (OSError, ValueError, look.Image.DecompressionBombError):
                return None

    async def _fetch(self, url: str, most: int = MOST_BYTES, secs: float = 25) -> tuple[str, bytes] | None:
        headers = {"User-Agent": AGENT} if is_archive(url) or is_discogs(url) else {}
        for turn in range(3):
            try:
                async with asyncio.timeout(secs), self._session.get(url, headers=headers) as r:
                    if r.status in (429, 503) and turn < 2:
                        await asyncio.sleep(1.5 * (turn + 1))
                        continue
                    if r.status != 200 or r.content_type not in KINDS:
                        return None
                    body = bytearray()
                    async for part in r.content.iter_chunked(65536):
                        body += part
                        if len(body) > most:
                            return None
                    return r.content_type, bytes(body)
            except (aiohttp.ClientError, TimeoutError):
                return None
        return None
