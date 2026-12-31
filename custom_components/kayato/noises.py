"""What a needle makes of a groove without music: hiss, rumble, crackle, and its landing. No Home Assistant in here.

All of it is made here from chance; there is no recording in it. A turn of the record is the smallest piece: what is
scratched into the vinyl comes back with every turn, and the turns follow each other in ever new order.
"""

from __future__ import annotations

import math
import random
import struct
from array import array
from collections.abc import Iterator
from functools import lru_cache

RATE = 32000
# samples of one turn at 33 1/3
TURN = RATE * 9 // 5
TURNS = 11
# loudness of hiss, rumble and the loudest crack when the noise is turned all the way up; 1 is full scale
HISS, RUMBLE, CRACK = 0.0045, 0.009, 0.42


def wav(samples: int | None, title: str = "KAYATO") -> bytes:
    """The head of a file with so many samples in two channels at 32 kHz; None never ends."""
    name = title.encode() + b"\0" * (len(title.encode()) % 2)
    info = b"INFO" + b"INAM" + struct.pack("<I", len(name)) + name
    size = 0xFFFFFFFF if samples is None else samples * 4
    parts = b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 2, RATE, RATE * 4, 4, 16) + b"LIST" + struct.pack("<I", len(info)) + info + b"data" + struct.pack("<I", size)
    return b"RIFF" + struct.pack("<I", 0xFFFFFFFF if samples is None else len(parts) + size) + parts


def silence(secs: float) -> bytes:
    """A file of nothing: the run-in groove, over which the noise is laid."""
    n = round(secs * RATE)
    return wav(n) + bytes(n * 4)


def _cut(x: float) -> int:
    return max(-32767, min(32767, round(x * 32767)))


def _crack(out: list[list[float]], at: int, loud: float, dice: random.Random) -> None:
    """A speck of dust: a short, damped swing, seldom in the middle."""
    pan, freq, fade = dice.uniform(0.35, 1.0), dice.uniform(1500, 6500), dice.uniform(0.0001, 0.0009)
    sides = (loud, loud * pan) if dice.random() < 0.5 else (loud * pan, loud)
    for k in range(min(int(fade * 7 * RATE), len(out[0]) - at)):
        v = math.exp(-k / (fade * RATE)) * math.cos(2 * math.pi * freq * k / RATE)
        out[0][at + k] += sides[0] * v
        out[1][at + k] += sides[1] * v


@lru_cache(maxsize=1)
def _groove() -> list[list[float]]:
    """The turns at full noise, one behind the other."""
    dice, n = random.Random(333), TURN * TURNS
    out: list[list[float]] = []
    hum = [sum(a * math.sin(2 * math.pi * h * k / TURN + p) for h, a, p in ((18, 0.5, 0.0), (45, 1.0, 1.0), (61, 0.6, 2.0), (90, 0.35, 4.0))) for k in range(TURN)]
    for _ in range(2):
        white, low, side = array("h", dice.randbytes(n * 2)), 0.0, []
        for k in range(n):
            low += 0.45 * (white[k] / 32768 - low)
            side.append(low * HISS * 3.3 + hum[k % TURN] * RUMBLE)
        out.append(side)
    for _ in range(int(TURNS * 1.8 * 14)):  # many small ones
        _crack(out, dice.randrange(n - 400), CRACK * 0.03 * dice.paretovariate(1.3) ** 0.8, dice)
    for _ in range(9):  # and a few that one waits for
        _crack(out, dice.randrange(n - 400), CRACK * dice.uniform(0.35, 1.0), dice)
    for scar in (0.13, 0.62):  # a scratch meets the needle once in every turn
        for turn in range(TURNS):
            _crack(out, int((turn + scar) * TURN), CRACK * dice.uniform(0.05, 0.12), dice)
    return out


@lru_cache(maxsize=2)
def turns(level: int) -> list[bytes]:
    """The turns of the record at a level from 0 to 100, each as samples. Takes a moment the first time."""
    if level <= 0:
        return [bytes(TURN * 4)]
    k, (left, right), pieces = (level / 100) ** 1.5, _groove(), []
    for t in range(TURNS):
        both = array("h", bytes(TURN * 4))
        both[0::2] = array("h", [_cut(x * k) for x in left[t * TURN : (t + 1) * TURN]])
        both[1::2] = array("h", [_cut(x * k) for x in right[t * TURN : (t + 1) * TURN]])
        pieces.append(both.tobytes())
    return pieces


@lru_cache(maxsize=1)
def landing() -> bytes:
    """The needle meets the vinyl: a dull thud, a scrape while it finds the groove, and a small hop."""
    dice, n = random.Random(45), int(0.42 * RATE)
    out = [[0.0] * n, [0.0] * n]
    for at, loud in ((0.0, 0.27), (0.085, 0.09)):
        a, low = int(at * RATE), 0.0
        for k in range(n - a):
            t = k / RATE
            low += 0.35 * (dice.uniform(-1, 1) - low)
            thud = math.sin(2 * math.pi * (52 + 40 * math.exp(-t * 30)) * t) * math.exp(-t / 0.045)
            v = loud * (thud * 0.9 + low * 1.4 * math.exp(-t / 0.012) + low * 0.10 * math.exp(-t / 0.09))
            out[0][a + k] += v
            out[1][a + k] += v * 0.94
        _crack(out, a, loud * 0.9, dice)
    for _ in range(7):
        _crack(out, dice.randrange(int(0.02 * RATE), n - 300), dice.uniform(0.02, 0.09), dice)
    both = array("h", bytes(n * 4))
    both[0::2], both[1::2] = array("h", map(_cut, out[0])), array("h", map(_cut, out[1]))
    return both.tobytes()


@lru_cache(maxsize=1)
def tick() -> bytes:
    """How a stream begins that goes on in the middle: Music Assistant throws away what is too quiet at the beginning."""
    dice, both = random.Random(7), array("h")
    for k in range(int(0.045 * RATE)):
        v = _cut(0.03 * dice.uniform(-1, 1) * math.sin(math.pi * k / (0.045 * RATE)))
        both.extend((v, v))
    return both.tobytes()


def stream(level: int, lands: bool) -> Iterator[bytes]:
    """The samples of a needle that stays in the groove, without end."""
    pieces = turns(level)
    first = landing() if lands else tick()
    if level > 0:  # the groove sounds at once under the landing
        under, over = array("h", random.choice(pieces)[: len(first)]), array("h", first)
        first = array("h", [max(-32767, min(32767, a + b)) for a, b in zip(under, over, strict=True)]).tobytes()
    yield first
    last = -1
    while True:
        i = random.randrange(len(pieces))
        if i == last and len(pieces) > 1:
            continue
        last = i
        yield pieces[i]
