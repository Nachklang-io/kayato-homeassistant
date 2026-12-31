"""Turns the rendered rooms into what the cards load: python pack.py <folder of the pictures> <card/art/rooms>."""

import sys
from pathlib import Path

from PIL import Image

for f in sorted(Path(sys.argv[1]).glob("*-*.png")):
    i = Image.open(f)
    i.save(Path(sys.argv[2]) / f"{f.stem}.webp", quality=84, alpha_quality=92, method=6)
