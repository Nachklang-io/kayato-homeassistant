"""What a picture shows, by its looks alone, and the parts of it that belong on a record. After look.blood and print.blood of KAYATO.

Discogs does not say which of its pictures is a label, and photos of labels often show more than the label.
Needs Pillow, which Home Assistant brings along; everything here is slow and belongs into a thread.
"""

from __future__ import annotations

import io
import math

from PIL import Image

Colour = tuple[int, int, int]
# the label's part of a record, large and small
PART = {30: 0.342, 17: 0.516}
# pixels of the largest picture that is opened, and of the pictures that come out
MOST = 40_000_000
# a scan may have more, for a JPEG is opened smaller
MOST_SCAN = 160_000_000
LABEL_PX, DISC_PX, SMALL_PX, LARGE_PX = 640, 1024, 400, 3600
_TURNS = [(math.cos(i * math.tau / 32), math.sin(i * math.tau / 32)) for i in range(32)]


def _open(data: bytes) -> Image.Image:
    img = Image.open(io.BytesIO(data))
    if img.width * img.height > MOST:
        raise ValueError("too large")
    return img.convert("RGB")


def apart(a: Colour, b: Colour) -> float:
    """How far two colours are from each other."""
    return (abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])) / 3


def _dull(c: Colour) -> bool:
    return max(c) < 95 and max(c) - min(c) < 30


class View:
    """A picture in a size that is enough for looking; all measures in parts of its shorter side."""

    def __init__(self, img: Image.Image) -> None:
        """Makes it small."""
        small = img.copy()
        small.thumbnail((480, 480))
        self.w, self.h = small.size
        self.short = min(self.w, self.h)
        self.px = small.load()
        self.mx, self.my = self.w / self.short / 2, self.h / self.short / 2

    def dot(self, x: float, y: float) -> Colour | None:
        """The colour at a place, None outside."""
        px, py = x * self.short, y * self.short
        return self.px[int(px), int(py)] if 0 <= px < self.w and 0 <= py < self.h else None

    def _edge(self, cx: float, cy: float, r: float, inner: float, outer: float) -> float:
        """How sharply the colour changes along a circle with black vinyl outside; 0 when that is not so."""
        step, bright, there = 0.0, 0, 0
        for c, s in _TURNS:
            far = self.dot(cx + c * r * outer, cy + s * r * outer)
            if not far:
                continue
            near = self.dot(cx + c * r * inner, cy + s * r * inner)
            if not near:
                continue
            there += 1
            if not _dull(far) or not _dull(self.dot(cx + c * r * 1.25, cy + s * r * 1.25) or far):
                bright += 1
                if bright > 4:  # most places are none, and this is seen soon
                    return 0.0
            step += apart(near, far)
        return step / there if there >= 24 and bright * 100 <= there * 15 else 0.0

    def _best(self, places: list[tuple[float, float, float]], inner: float, outer: float) -> tuple[float, float, float, float]:
        return max((self._edge(*p, inner, outer), *p) for p in places)

    def label(self) -> tuple[float, float, float] | None:
        """The label in a picture that shows more of the record: its middle and radius. None when it is the label itself."""
        if self.short < 64:
            return None
        # the middle need not be the picture's; coarse first, then finely round the best
        best, x, y, r = self._best([(self.mx + (i - 4) * 0.02, self.my + (j - 4) * 0.02, 0.12 + k * 0.01) for i in range(9) for j in range(9) for k in range(34)], 0.95, 1.06)
        if best < 28:
            return None
        fine = self._best([(x + (i - 4) * 0.004, y + (j - 4) * 0.004, r + (k - 4) * 0.004) for i in range(9) for j in range(9) for k in range(9)], 0.985, 1.015)
        return fine[1:] if fine[0] > 0 else (x, y, r)

    def in_record(self, part: float) -> float | None:
        """The radius of the label in a picture that a whole record fills. For vinyl that is not black."""
        best, at = 0.0, None
        for k in range(21):
            r, sharp, step = part / 2 * (0.90 + k * 0.01), 0, 0.0
            for c, s in _TURNS:
                near, far = self.dot(self.mx + c * r * 0.96, self.my + s * r * 0.96), self.dot(self.mx + c * r * 1.05, self.my + s * r * 1.05)
                if near and far:
                    d = apart(near, far)
                    step += d
                    sharp += d > 16
            if sharp >= 24 and step > best:
                best, at = step, r
        return at

    def is_round(self) -> bool:
        """A round label or a disc that fills most of the picture, on paper or on black vinyl."""
        if self.short < 64 or max(self.w, self.h) > 1.3 * self.short:
            return False
        if self.label():
            return True
        # all four corners show the same paper
        paper = self.dot(0.02, 0.02)
        if not paper or any(apart(c, paper) > 24 for x, y in ((self.mx * 2 - 0.02, 0.02), (0.02, self.my * 2 - 0.02), (self.mx * 2 - 0.02, self.my * 2 - 0.02)) if (c := self.dot(x, y))):
            return False
        for k in range(16):
            r, there, hits = 0.36 + k * 0.01, 0, 0
            for c, s in _TURNS:
                far, near = self.dot(self.mx + c * r * 1.03, self.my + s * r * 1.03), self.dot(self.mx + c * r * 0.96, self.my + s * r * 0.96)
                if far and near:
                    there += 1
                    hits += apart(far, paper) < 24 and apart(near, paper) > 30
            if there >= 12 and hits * 100 >= there * 85:
                return True
        return False


def _cut(img: Image.Image, x: float, y: float, r: float) -> Image.Image:
    short = min(img.size)
    return img.crop((round((x - r) * short), round((y - r) * short), round((x + r) * short), round((y + r) * short)))


def _trimmed(img: Image.Image) -> Image.Image:
    """A round thing on paper as the square that it fills. A picture without such an edge gives its middle."""
    w, h = img.size
    short, px = min(w, h), img.load()
    if short < 16:
        return img
    paper = px[0, 0]
    # from each edge of the middle lines inwards while it stays the colour of the corner
    left = next((x for x in range(w // 4) if apart(px[x, h // 2], paper) >= 14), w)
    right = next((x for x in range(w - 1, w * 3 // 4, -1) if apart(px[x, h // 2], paper) >= 14), -1)
    top = next((y for y in range(h // 4) if apart(px[w // 2, y], paper) >= 14), h)
    bottom = next((y for y in range(h - 1, h * 3 // 4, -1) if apart(px[w // 2, y], paper) >= 14), -1)
    if left == w or right < 0 or top == h or bottom < 0:  # the corner's colour goes on inside: it is no paper
        return _cut(img, w / short / 2, h / short / 2, 0.5)
    return _cut(img, (left + right + 1) / 2 / short, (top + bottom + 1) / 2 / short, min(right - left + 1, bottom - top + 1) / 2 / short)


def _jpeg(img: Image.Image, n: int) -> bytes:
    out = io.BytesIO()
    img.resize((n, n), Image.Resampling.LANCZOS).save(out, "JPEG", quality=90)
    return out.getvalue()


def size(data: bytes) -> tuple[int, int] | None:
    """Width and height, from the first bytes alone."""
    try:
        return Image.open(io.BytesIO(data)).size
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return None


def is_logo(data: bytes) -> bool:
    """Whether it is a PNG of the size that the cards send."""
    return _is(data, "PNG", 1040, 400)


def is_backdrop(data: bytes) -> bool:
    """Whether it is a JPEG of the size that the cards send."""
    return _is(data, "JPEG", 2560, 2560)


def _is(data: bytes, form: str, wide: int, high: int) -> bool:
    try:
        img = Image.open(io.BytesIO(data))
        if img.format != form or img.width > wide or img.height > high:
            return False
        img.load()
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return False
    return True


def is_round(data: bytes) -> bool:
    """Whether a picture shows a label or a disc."""
    try:
        return View(_open(data)).is_round()
    except (OSError, ValueError, Image.DecompressionBombError):
        return False


def label(data: bytes, part: float) -> bytes:
    """The record's own label as a square that it fills. `part`: how much of the record it takes when the vinyl is not black, else 0."""
    img = _open(data)
    if part:
        whole = _trimmed(img)
        view = View(whole)
        if r := view.in_record(part):
            return _jpeg(_cut(whole, view.mx, view.my, r), LABEL_PX)
    found = View(img).label()
    return _jpeg(_cut(img, *found) if found else _trimmed(img), LABEL_PX)


def disc(data: bytes) -> bytes:
    """A picture disc as a square that it fills."""
    return _jpeg(_trimmed(_open(data)), DISC_PX)


def large(data: bytes) -> bytes:
    """A scan for the whole screen, where small print is to be read; a small enough JPEG stays as it is."""
    img = Image.open(io.BytesIO(data))
    if img.width * img.height > (MOST_SCAN if img.format == "JPEG" else 2 * MOST):
        raise ValueError("too large")
    if img.format == "JPEG" and max(img.size) <= LARGE_PX and len(data) < 6_000_000 and img.mode in ("RGB", "L"):
        return data
    img.draft("RGB", (LARGE_PX, LARGE_PX))
    img = img.convert("RGB")
    img.thumbnail((LARGE_PX, LARGE_PX), Image.Resampling.LANCZOS)
    out = io.BytesIO()
    img.save(out, "JPEG", quality=88)
    return out.getvalue()


def small(data: bytes) -> bytes:
    """A cover for the row of sleeves, where it is not seen large."""
    img = Image.open(io.BytesIO(data))
    if img.width * img.height > MOST:
        raise ValueError("too large")
    img.draft("RGB", (SMALL_PX, SMALL_PX))  # a JPEG need not be read in its full size
    img = img.convert("RGB")
    img.thumbnail((SMALL_PX, SMALL_PX))
    out = io.BytesIO()
    img.save(out, "JPEG", quality=84)
    return out.getvalue()
