#!/usr/bin/env python3
"""Turns the light and surfaces of KAYATO's Metal shader into GLSL ES 3.00.

    python3 tools/shader.py <folder of a KAYATO checkout>

Writes card/src/surface.glsl.ts from app/assets/turntable.metal: everything between the rows of numbers and the entry
points. The entry points themselves are in card/src/stage.ts.
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent.parent
s = (pathlib.Path(sys.argv[1]) / "app/assets/turntable.metal").read_text()
rows = "\n".join(re.findall(r"^#define (?:EYE|RIGHT|UP|AHEAD|SIZE|SUN|PAINT|AIM|DISC|SIDE|OVER|PARTS|PANES|CUTS|MISC|ROWS) \d+", s, re.M))
s = s[s.index("constant float WIDE"):s.rindex("#ifdef __METAL_VERSION__")]
s = re.sub(r"//[^\n]*", "", s)
s = re.sub(r"\n\s*\n+", "\n", s)
s = re.sub(r"constant float (\w)", r"const float \1", s)
s = re.sub(r"constant float2 (\w+)\[(\d+)\] = \{(.*?)\};", lambda m: f"const vec2 {m.group(1)}[{m.group(2)}] = vec2[{m.group(2)}](" + re.sub(r"\{([^{}]*)\}", r"vec2(\1)", m.group(3)).strip() + ");", s)
s = re.sub(r"const float ribs\[8\] = \{(.*?)\};", r"const float ribs[8] = float[8](\1);", s)
names = re.search(r"enum \{(.*?)\};", s, re.S).group(1).split(",")
s = re.sub(r"enum \{.*?\};", "\n".join(f"const int {n.strip()} = {i};" for i, n in enumerate(names)), s, flags=re.S)
s = s.replace("static inline ", "").replace("LOOK u, ", "").replace("LOOK u", "")
s = re.sub(r"\(u, ", "(", s)
s = re.sub(r"\bF([234])\(", r"vec\1(", s)
s = re.sub(r"\bfloat([234])\b", r"vec\1", s)
s = re.sub(r"(\d)f\b", r"\1", s)
s = re.sub(r"\b1e(-?)(\d)\b", r"1.0e\1\2", s).replace("Depths map, ", "").replace("behind(map, ", "behind(").replace("depth_at(map, ", "depth_at(").replace("(map, ", "(")
s = s.replace("fabs(", "abs(").replace("atan2(", "atan(").replace("Picture ", "sampler2D ")
# whole numbers become floats, but not in indices, loops, sizes, cases and those with a name of their own
out = []
for line in s.split("\n"):
    if re.match(r"const int ", line):
        out.append(line)
        continue
    keep: list = []

    def hide(m: re.Match) -> str:
        keep.append(m.group(0))
        return f"\x00{len(keep) - 1}\x01"

    line = re.sub(r"for \(int[^;]*;[^;]*;[^)]*\)|\[(?:[^\[\]]|\[[^\]]*\])*\]|int n = int\([^;]*;|if \(i == 0\)|float\[\d\]|1\.0e-?\d|bool \w+|vec[234]|look_up|int i\b|hash2", hide, line)
    line = re.sub(r"(?<![\w.\x00])(\d+)(?![\w.\x01]|\.\d)", r"\1.0", line)
    while "\x00" in line:
        line = re.sub(r"\x00(\d+)\x01", lambda m: keep[int(m.group(1))], line)
    out.append(line)
s = "\n".join(out)
s = re.sub(r"\b(in)\b(?=[ ,.)])", "inn", s) if re.search(r"vec2 in\b", s) else s
s = re.sub(r"\bout\b", "outward", s)
# GLSL cannot choose between pictures in an expression
s = re.sub(r"stain\(skin == (Vinyl|Label) \? ink : ink_under, ([^;]*?)\)(\.xyz)?;", r"(skin == \1 ? stain(ink, \2) : stain(ink_under, \2))\3;", s)
assert "ink : ink_under" not in s
s = re.sub(r"label_print\(skin == Label \? art : under, ([^;]*)\);", r"skin == Label ? label_print(art, \1) : label_print(under, \1);", s)
head = """uniform vec4 u[ROWS];
uniform highp sampler2D raw_map;
uniform highp sampler2DShadow map;
vec4 look_up(sampler2D t, vec2 uv) { return texture(t, uv); }
float behind(vec2 uv, float z) { return textureLod(map, vec3(uv, z), 0.0); }
float depth_at(vec2 uv) { return textureLod(raw_map, uv, 0.0).x; }
"""
assert "`" not in s and "${" not in s
(HERE / "card/src/surface.glsl.ts").write_text("// Written by tools/shader.py from assets/turntable.metal of KAYATO. Do not edit by hand.\nexport const ROWS_GLSL = `" + rows + "`;\nexport const SURFACE_GLSL = `" + head + s + "`;\n")
