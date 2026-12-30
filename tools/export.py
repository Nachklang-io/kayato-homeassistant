#!/usr/bin/env python3
"""Takes the shared parts out of the KAYATO source: the 3D model, the measured front of the amplifier and the pictures.

    python3 tools/export.py <folder of a KAYATO checkout>

KAYATO is the source of these files; they are written anew here and never edited by hand:
    card/src/pl333.ts     from app/src/scene/pl333.blood
    card/src/a676.json    from app/src/front/data.blood
    card/art/*            from app/assets
tools/shader.py translates the shader. The mechanics (motion.ts), the view (view.ts) and the painting of the front
(card/face/paint.ts) are ports by hand.
"""
import json
import pathlib
import re
import shutil
import sys

HERE = pathlib.Path(__file__).resolve().parent.parent
SKINS = "Plinth|Black|Satin|Gloss|Alu|Brushed|Chrome|Mat|VinylUnder|Vinyl|LabelUnder|Label|Sticker|Cream|Rubber|Strip|Gun|Gold|Bronze|White|Red|Green|Blue|Gap"
ART = ["badge.png", "badge-gold.png", "sticker.png", "strip.png"]
FACES = ["Michroma.ttf", "Marcellus.ttf", "PinyonScript.ttf", "KayatoSymbols.ttf"]


def model(s: str) -> str:
    """The model's Blood code as TypeScript. It knows only the few forms that this one file uses."""
    a, b = s.index("/// Room between the arm"), s.index("/// Where the bearing of the tonearm")
    s = s[:a] + s[b:]  # only a test of the app needs this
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


def front(s: str) -> dict:
    """The measured front of the A-676."""
    def table(name: str) -> str:
        return re.search(rf"pub const {name}: \[\w+; \d+\] = \[(.*?)\n\]", s, re.S).group(1)

    def fields(row: str) -> dict:
        out: dict = {}
        for k, v in re.findall(r'(\w+): ("(?:[^"\\]|\\.)*"|[^,}]+)', row):
            v = v.strip()
            out[k] = json.loads(v) if v[0] == '"' else v[1:] if v[0] == "." else v if v[0].isalpha() else float(v)
        return out

    def rows(name: str) -> list:
        return [fields(r) for r in re.findall(r"\{ (.*) \}", table(name))]

    return {
        "h": float(re.search(r"pub const AMP_H: f32 = ([\d.]+)", s).group(1)),
        "prints": rows("AMP_PRINT"),
        "parts": [{k: v for k, v in p.items() if k != "hint"} for p in rows("AMP_PART")],
        "ticks": rows("AMP_TICK"),
    }


def main() -> None:
    app = pathlib.Path(sys.argv[1]) / "app"
    version = re.search(r'version: "([^"]+)"', (app / "package.blood").read_text()).group(1)
    (HERE / "card/src/pl333.ts").write_text(model((app / "src/scene/pl333.blood").read_text()))
    (HERE / "card/src/a676.json").write_text(json.dumps(front((app / "src/front/data.blood").read_text()), ensure_ascii=False, indent=1) + "\n")
    art = HERE / "card/art"
    art.mkdir(exist_ok=True)
    for name in ART + FACES + ["OFL.txt"]:
        shutil.copyfile(app / "assets" / name, art / name)
    (HERE / "card/KAYATO_VERSION").write_text(version + "\n")
    print(f"shared parts of KAYATO {version}")


if __name__ == "__main__":
    main()
