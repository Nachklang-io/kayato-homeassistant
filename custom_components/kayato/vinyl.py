"""Records that are not black: what the words of a catalogue say about their colour.

The words are all there is ("Red Translucent With White Splatter"); the card makes the pattern up after them.
No Home Assistant in here. After app/src/vinyl/vinyl.blood of KAYATO.
"""

from __future__ import annotations

import re
import zlib
from dataclasses import dataclass, field, replace
from typing import Any

PICTURE, BLACK = "Picture Disc", "Black"
# how the colours lie in the vinyl; "picture" is a picture under clear vinyl
LOOKS = ("plain", "marble", "splatter", "halves", "rays", "rings")
# the colours that the card offers, by the names that catalogues use
COLOURS = ("Black", "White", "Clear", "Grey", "Red", "Orange", "Yellow", "Gold", "Green", "Turquoise", "Blue", "Purple", "Pink", "Brown")
# stained vinyl still hides something; vinyl without any colour hardly
STAINED = 0.42


@dataclass(frozen=True)
class Ink:
    """A colour from 0 to 255, and how much of what lies behind it covers, 0 to 1."""

    c: tuple[float, float, float]
    thick: float = 1.0


BARE = Ink((226, 232, 234), 0.07)


@dataclass
class Dye:
    """The first ink is the ground, or the outer ring. Under drops the first `base` inks are the ground, laid as `under`."""

    look: str
    inks: list[Ink] = field(default_factory=list)
    under: str = "plain"
    base: int = 1

    @property
    def clear(self) -> bool:
        """Something behind it can be seen."""
        return any(i.thick < 0.99 for i in self.inks)

    def as_dict(self) -> dict[str, Any]:
        """For the card."""
        return {"look": self.look, "inks": [[*map(round, i.c), i.thick] for i in self.inks], "under": self.under, "base": self.base, "clear": self.clear}


NAMED: dict[str, tuple[int, int, int]] = {
    name: rgb
    for names, rgb in {
        "black": (12, 12, 13), "white milky snow": (238, 238, 234), "cream ivory": (238, 226, 196), "bone beige sand tan": (222, 206, 172),
        "grey gray ash": (132, 134, 138), "silver platinum aluminum aluminium": (182, 186, 192), "gold golden": (196, 150, 52), "bronze copper": (168, 98, 52),
        "red ruby cherry crimson scarlet blood": (198, 22, 28), "maroon burgundy oxblood wine": (112, 18, 34), "orange tangerine": (240, 112, 20), "amber honey": (226, 138, 18),
        "peach salmon coral apricot": (246, 146, 116), "yellow lemon canary": (246, 212, 32), "mustard": (190, 128, 26), "lime": (156, 214, 44), "olive": (110, 114, 44),
        "green emerald": (26, 138, 66), "mint seafoam": (150, 220, 188), "turquoise teal aqua cyan aquamarine": (28, 168, 176), "blue": (28, 84, 190), "cobalt navy sapphire": (20, 44, 132),
        "purple grape plum": (100, 38, 142), "violet": (122, 66, 182), "lavender lilac": (186, 160, 220), "pink": (244, 132, 176), "magenta fuchsia raspberry": (214, 34, 122), "rose": (226, 110, 134),
        "brown chocolate coffee": (96, 56, 34), "glow": (208, 228, 182),
    }.items()
    for name in names.split()
}
# what makes a colour that stands before it say nothing about the vinyl
PAPER = set(
    "label labels sleeve sleeves cover covers jacket obi sticker stickers stamp"
    " stamped foil print printed text lettering letters logo inner inners note series barcode border font numbered numbers box back spine insert".split()
)
THROUGH = {"clear", "translucent", "transparent", "trans", "crystal", "transluscent"}
DROPS = {"splatter", "splattered", "splatters", "spatter", "speckled", "speckle", "speckles", "splash", "spots"}
MARBLE = {"marble", "marbled", "marbling", "swirl", "swirled", "swirls", "galaxy", "cloudy", "ecomix", "nebula", "mix", "mixed"}
SMOKE = {"smoke", "smoky", "smokey", "smoked"}
HALVES = {"half", "halves", "split", "striped", "stripes", "stripe", "tricolor", "tricolour", "bicolor", "bicolour"}
RAYS = {"starburst", "sunburst", "pinwheel", "cornetto", "burst", "quad"}
RINGS = {"ring", "rings", "blob", "bullseye", "centre", "center"}


def _mixed(a: tuple[float, ...], b: tuple[float, ...], k: float) -> tuple[float, float, float]:
    return tuple(x + (y - x) * k for x, y in zip(a, b, strict=True))  # type: ignore[return-value]


def _words(text: str) -> list[str]:
    return ["/" if w in "/&+" else w.lower() for w in re.findall(r"[A-Za-z]+|[/&+]", text)]


def _singly(inks: list[Ink]) -> list[Ink]:
    """Each colour once; the one that hides less counts."""
    once: dict[tuple[float, ...], Ink] = {}
    for x in inks:
        old = once.get(x.c)
        once[x.c] = Ink(x.c, min(x.thick, old.thick)) if old else x
    return list(once.values())


def _paler(a: Ink) -> Ink:
    """What a single colour is marbled with."""
    return Ink(_mixed(a.c, (60, 62, 68), 0.45) if sum(a.c) > 540 else _mixed(a.c, (255, 255, 255), 0.42), a.thick)


def read(text: str, strict: bool = False) -> Dye | None:  # noqa: C901
    """Reads what a catalogue says about the vinyl; None when it is black or nothing is said.

    `strict`: the words are about the whole release, so that a colour counts only when they speak of the vinyl.
    """
    w = _words(text)
    n, low = len(w), text.lower()
    # `look` is how the ground lies; drops come on top. The counts say how many colours stood before a word
    look, splash, before, upon, base = "plain", False, 0, False, 0
    inks: list[Ink] = []
    spoken = through = smoke = turned = False
    shade = 0.0
    for i, x in enumerate(w):
        after = w[i + 1] if i + 1 < n else ""
        if x in DROPS:
            if not splash:
                splash, before = True, len(inks)
            spoken = True
        elif x in ("with", "w"):
            if not splash:
                base = max(base, len(inks))
        elif x in MARBLE:
            if look == "plain":
                look = "marble"
            if not splash:
                base = len(inks)
            spoken = True
        elif x in SMOKE:
            smoke = spoken = True
        elif x in HALVES:
            if look == "plain":
                look, spoken = "halves", True
            if not splash:
                base = max(base, len(inks))
        elif x in RAYS or x in RINGS:
            look = "rays" if x in RAYS else "rings"
            if not splash:
                base = len(inks)
            spoken = True
        elif x in ("on", "in"):
            # "red in clear", "white splatter on blue": the ground comes last
            if inks and after not in ("the", "a"):
                if splash:
                    upon = True
                else:
                    turned = True
                    if x == "in" and look == "plain":
                        look = "rings"
        elif x in ("vinyl", "coloured", "colored", "wax"):
            spoken = True
        elif x == "picture":
            if after in ("disc", "discs", "disk"):
                return Dye("picture")
        elif x == "bottle":
            if after in ("clear", "green"):
                inks.append(Ink((128, 176, 160), 0.35))
                spoken = True
        elif x in ("light", "pale", "baby", "pastel", "sky"):
            shade = 0.45
        elif x in ("dark", "deep", "midnight"):
            shade = -0.45
        elif x in THROUGH:
            spoken = spoken or x != "clear"
            if i and w[i - 1] == "bottle":
                continue
            # "translucent red" and "red translucent", but "clear red splatter" has red drops in clear vinyl
            drops = x == "clear" and any(s in low for s in ("splatter", "marble", "swirl"))
            if (after in NAMED or after in ("light", "dark")) and not drops:
                through = True
            elif i and w[i - 1] in NAMED and inks and not drops and inks[-1].thick == 1.0:
                inks[-1] = replace(inks[-1], thick=STAINED)
            else:
                inks.append(BARE)
        elif x not in NAMED:
            shade = 0.0
        else:
            if after in PAPER or (after == "and" and i + 3 < n and w[i + 3] in PAPER) or (after == "ice" and x == "black"):
                if after == "ice":
                    inks.append(Ink((40, 42, 46), 0.6))
                shade, through = 0.0, False
                continue
            c = _mixed(NAMED[x], (255, 255, 255), shade) if shade > 0 else _mixed(NAMED[x], (0, 0, 0), -shade)
            inks.append(Ink(c, STAINED if through else 1.0))
            through, shade = False, 0.0
    if (strict and not spoken) or (not inks and not smoke):
        return None
    if smoke:
        if not inks:
            return Dye("plain", [Ink((70, 72, 76), STAINED)])
        if look == "plain":
            look = "marble"
            inks.append(Ink(_mixed(inks[0].c, (255, 255, 255), 0.5), 0.4))
    if splash:
        if upon and 0 < before < len(inks):  # "red splatter on white": the ground comes last
            inks = inks[before:] + inks[:before]
            base = len(inks) - before
        elif base == 0 or base >= before:
            base, look = 1, "plain"
        if base > 1 or look == "marble":
            ground, thrown = _singly(inks[:base]), _singly(inks[base:])
            if len(ground) == 1 and look == "marble":
                ground.append(_paler(ground[0]))
            if len(ground) > 1 and thrown:
                if turned:
                    ground.insert(0, ground.pop())
                ground = ground[:4]
                return Dye("splatter", [*ground, *thrown][:6], "marble" if look == "plain" else look, len(ground))
        look = "splatter"
    # "Blue [Translucent Blue]" is one colour
    inks = _singly(inks)
    if turned and len(inks) > 1:
        inks.insert(0, inks.pop())
    if len(inks) == 1:
        if look == "splatter":
            inks.insert(0, BARE)
        elif look == "marble":
            inks.append(_paler(inks[0]))
        else:
            look = "plain"
    elif look == "plain":
        look = "marble"
    if look == "plain" and inks[0].thick == 1.0 and inks[0].c[0] < 20 and inks[0].c[1] < 20:
        return None
    return Dye(look, inks[:6])


def share(text: str, n: int) -> list[str]:
    """The words for each of `n` records: "Red / Blue" of two records means one of each. Empty when all are black."""
    d = read(text)
    if not d:
        return []
    if n > 1 and d.look == "marble" and len(d.inks) == n and not set(_words(text)) & (MARBLE | SMOKE):
        parts = [p.strip() for p in re.split(r"[/&+,]| and ", text) if p.strip()]
        if len(parts) == n:
            return parts
    return [text] * max(n, 1)


def seed(name: str, disc: int) -> int:
    """What the pattern of a record is made from: the same in every app. `name` is the number at Spotify, else the address."""
    return zlib.crc32(f"{name}|{disc}".encode()) % 100003


def say(look: str, a: str, b: str, through: bool) -> str:
    """The words for what was put together on the card; `read` understands them."""
    first = f"Translucent {a}" if through and a != "Clear" else a
    ways = {"splatter": f"{first} With {b} Splatter", "marble": f"{first} / {b} Marbled", "halves": f"{first} / {b} Half", "rays": f"{first} / {b} Starburst", "rings": f"{first} / {b} Ring"}
    return ways.get(look, first)
