#!/usr/bin/env python3
"""Takes the shared parts out of the KAYATO source: the 3D model, the print and the pictures.

    python3 tools/export.py <folder of a KAYATO checkout>

KAYATO is the source of these files; they are written anew here and never edited by hand:
    card/src/pl333.ts     from app/src/scene/pl333.blood
    card/art/*            from app/assets
tools/shader.py translates the shader. The mechanics (motion.ts), the view (view.ts) and the patterns of coloured
vinyl (ink.ts) are ports by hand.
"""
import math
import pathlib
import re
import shutil
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent.parent
SKINS = "Plinth|Black|Satin|Gloss|Alu|Brushed|Chrome|Mat|VinylUnder|Vinyl|LabelUnder|Label|Sticker|Cream|Rubber|Strip|Gun|Gold|Bronze|White|Red|Green|Blue|Gap"
ART = ["badge-gold.png", "sticker.png"]
FACES = ["Michroma.ttf"]


def model(s: str) -> str:
    """The model's Blood code as TypeScript. It knows only the few forms that this one file uses."""
    a, b = s.index("/// Room between the arm"), s.index("/// Where the bearing of the tonearm")
    s = s[:a] + s[b:]  # only a test of the app needs this
    a, b = s.index("/// The ends of the plinth lean out"), s.index("/// The plinth with everything that never moves.")
    s = s[:a] + s[b:]  # these two are in mesh.ts
    s = s.replace("m.tris.len()", "m.out.length").replace("flare(mut m, first)", "m.flare(first, WIDE, FLARE / FRONT)").replace("m.skirt(", "m.skirt(WIDE, DEEP, ")
    s = re.sub(r"pub const (\w+): \[f32; \d\]", r"export const \1", s)
    s = s.replace("namespace scene\n", "")
    s = re.sub(r"@derive[^\n]*\npub struct Knobs \{(.*?)\}\n", lambda m: "export interface Knobs { " + "; ".join(f"{n}: number" for n in re.findall(r"(\w+): f32", m.group(1))) + " }\n", s, flags=re.S)
    s = re.sub(r"pub const (\w+): f32", r"export const \1", s)
    s = re.sub(r"^const (\w+): [^=]+=", r"const \1 =", s, flags=re.M)
    s = re.sub(r"(\d+\.?\d*)f32", r"\1", s)
    s = s.replace("simd<f32, 4>", "V3").replace("all(0.0)", "v3(0, 0, 0)")

    def head(m: re.Match) -> str:
        args = m.group(3).replace("mut m: Mesh", "m: Mesh").replace("f32", "number").replace("u64", "number").replace("bool", "boolean")
        gives = {"": "void", "f32": "number"}.get((m.group(4) or "").strip(), (m.group(4) or "").strip())
        body = m.group(5)
        if body.endswith("}"):  # all on one line: its value is what it gives
            body = f" return {body[:-1].strip()} }}"
        return f"{'export ' if m.group(1) == 'pub' else ''}function {m.group(2)}({args}): {gives} {{{body}"

    s = re.sub(r"(pub|priv) fn (\w+)\((.*?)\)(?: -> ([\w<>, 0-9]+?))? \{([^\n]*)", head, s)
    s = s.replace("mut m, ", "m, ").replace("(mut m)", "(m)")
    s = re.sub(rf"(?<!\w)\.({SKINS})\b", r"Skin.\1", s)
    s = re.sub(r"let \(([\w, ]+)\)(?:: \([^)]*\))? = if (\w+) \{ \((.*?)\) \} else \{ \((.*?)\) \}", r"let [\1] = \2 ? [\3] : [\4]", s)
    s = re.sub(r"if (\w+) \{ ([\w.]+) \} else \{ ([\w.]+) \}", r"\1 ? \2 : \3", s)
    s = re.sub(r"let \(([\w, ]+)\)(?:: \([^)]*\))? = \((.*)\)$", r"let [\1] = [\2]", s, flags=re.M)
    s = re.sub(r"let (\w+): [^=]+ = ", r"let \1 = ", s)
    s = re.sub(r"for (\w+) in (\d+)(?:u64)?\.\.(\w+?)(?:u64)? \{", r"for (let \1 = \2; \1 < \3; \1++) {", s)
    s = re.sub(r"for (\w+) in (\[.*?\]|KEYS) \{", r"for (const \1 of \2) {", s)
    s = re.sub(r"\bif (peak|needle_radius\(m\) > r) \{", r"if (\1) {", s)
    s = s.replace(".to_f32()", "").replace("(i / 2)", "Math.floor(i / 2)").replace("std.f32.sqrt", "Math.sqrt")
    s = re.sub(r"\b0\.0 - ", "-", s)
    s = re.sub(r"([\w.]+) \* all\(([^()]+)\)", r"mul(\1, \2)", s)
    s = re.sub(r"\b(at) ([+-]) (v3\([^()]*\))", lambda m: f"{'add' if m.group(2) == '+' else 'sub'}({m.group(1)}, {m.group(3)})", s)
    s = s.replace("needle(yaw) - v3(HUB_X, REC_Y, HUB_Z)", "sub(needle(yaw), v3(HUB_X, REC_Y, HUB_Z))")
    s = re.sub(r"Place \{ at(?:: ([^{}]*?))?, ex: ([^{}]*), ey: ([^{}]*), ez: ([^{}]*) \}", lambda m: f"new Place({m.group(1) or 'at'}, {m.group(2)}, {m.group(3)}, {m.group(4)})", s)
    s = re.sub(r"\[([^\[\]]*)\]: \[\w+; \d\]", r"\1", s)
    # constants stand before their first use, and the measure of the fronts comes along from view.blood
    sink = re.search(r"/// How deep the platter sits[^\n]*\nexport const SINK[^\n]*\n", s).group(0)
    s = s.replace(sink, "", 1)
    s = s.replace("export const LID ", sink.split("\n")[1] + "\n/// Points of the fronts per millimetre: a unit is 1140 points wide.\nexport const PT = 1140 / WIDE\nexport const LID ", 1)
    # up to 135 degrees the needle comes only within 75 mm of the spindle, but the grooves go on to 57
    s, n = re.subn(r"\[90\.0, 135\.0\]", "[90.0, 146.0]", s)
    assert n == 1, "yaw_for has changed"
    s = favorites(s)
    # the last line of a function is its value
    lines = s.split("\n")
    inside = False
    for i, line in enumerate(lines):
        if re.match(r"(export )?function .*: (V3|number|Place) \{$", line):
            inside = True
        elif line == "}" and inside:
            lines[i - 1] = re.sub(r"^(\s*)", r"\1return ", lines[i - 1])
            inside = False
    return "// Written by tools/export.py from src/scene/pl333.blood of KAYATO. Do not edit by hand.\n" \
        "import { Mesh, Place, Skin, add, dot, mul, sub, v3, type V3 } from './mesh';\n" + "\n".join(lines)


def favorites(s: str) -> str:
    """Here the deck has one key, FAVORITES, in place of LYRICS, YT SEARCH, TITLE, COVERS and NOISE."""
    for old, new, times in [
        (r"noise: number; start: number; lyrics: number; search: number; title: number; covers: number", "start: number; favorites: number", 1),
        (r"slots of the sliders, the gold line of NOISE, the dip", "slots of the sliders, the dip", 1),
        (r"\n[^\n]*NOISE_Z[^\n]*Skin\.(Gold|Alu)\)(?=\n)", "", 2),
        (r"\n    m\.block\(o, 382\.0, 0\.0, 167\.5[^\n]*", "", 1),
        (r"\n    let nx = SIDE_X[^\n]*", "", 1),
        (r"\nconst NOISE_Z[^\n]*", "", 1),
        (r"const KEYS = \[[^\]]*\]", "const KEYS = [128.0]", 1),
        (r"\n    let pressed = [^\n]*\n[^\n]*pressed\[i\][^\n]*", r"\n    m.block(o, SIDE_X, 0.0, KEYS[0], SIDE_X + SIDE_W, 1.5 - 1.1 * k.favorites, KEYS[0] + 10.0, 0.4, Skin.Strip)", 1),
        (r"// LYRICS, YT SEARCH, TITLE, COVERS", "// FAVORITES", 1),
        (r"/// LYRICS, YT SEARCH, TITLE and COVERS lie[^\n]*", "/// FAVORITES lies beside the arm; in millimetres.", 1),
    ]:
        s, n = re.subn(old, new, s)
        assert n == times, f"the deck has changed: {old}"
    return s


def print_strip(assets: pathlib.Path) -> None:
    """The print of the strip as it is, and below it that of the one key: ten points for a millimetre."""
    img = Image.open(assets / "strip.png").convert("RGBA")
    img.paste((0, 0, 0, 0), (0, 150, *img.size))
    d, gold = ImageDraw.Draw(img), (220, 182, 104, 255)
    d.rounded_rectangle((37, 361, 302, 447), 9, outline=gold[:3] + (150,), width=2)
    d.text((190, 405), "FAVORITES", font=ImageFont.truetype(assets / "KeyFace.ttf", 38), fill=gold, anchor="mm")
    heart = [(8 * math.sin(t) ** 3 * 2, -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (i * math.tau / 60 for i in range(60))]
    d.polygon([(65 + x * 0.95, 403 + y * 0.95) for x, y in heart], fill=gold)
    img.save(HERE / "card/art/strip.png", optimize=True)


def main() -> None:
    app = pathlib.Path(sys.argv[1]) / "app"
    version = re.search(r'version: "([^"]+)"', (app / "package.blood").read_text()).group(1)
    (HERE / "card/src/pl333.ts").write_text(model((app / "src/scene/pl333.blood").read_text()))
    art = HERE / "card/art"
    art.mkdir(exist_ok=True)
    for name in ART + FACES + ["OFL.txt"]:
        shutil.copyfile(app / "assets" / name, art / name)
    print_strip(app / "assets")
    (HERE / "card/KAYATO_VERSION").write_text(version + "\n")
    print(f"shared parts of KAYATO {version}")


if __name__ == "__main__":
    main()
