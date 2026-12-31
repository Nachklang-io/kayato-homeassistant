"""Renders the rooms of the covers card: what stands around the sleeves, seen from exactly the eye of card/src/scene.ts.

    pip install bpy pillow        (Blender as a module, Python 3.13)
    python render.py <picture> <folder> [pixels per sleeve] [samples]

A picture is <design>-<crate|front|shelf|stage>. All that is seen here is made here: no pictures from elsewhere.
One is the side of an LP's sleeve; in the card x goes right, y up and z towards the eye, in Blender that is (x, -z, y).
"""

import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

NAME, OUT = sys.argv[1], Path(sys.argv[2])
DOTS = int(sys.argv[3]) if len(sys.argv) > 3 else 640
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 160
DESIGN, PART = NAME.split("-")

# the same numbers as in scene.ts; tests compare them
EYES = json.loads((Path(__file__).parent / "eyes.json").read_text())
EYE = EYES[{"front": "crate"}.get(PART, PART)]
WALL, HALF, FRONT, BACK, LOW, HIGH = 0.045, 0.56, 0.24, -1.12, 0.25, 0.4

rnd = random.Random(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def at(x, y, z):
    return Vector((x, -z, y))


# -- materials -----------------------------------------------------------------------------------------------------------


def hexed(c):
    """#rrggbb as light, not as the screen counts it."""
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v], 1)


class Stuff:
    """A material and a short way to its nodes."""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.b = next(n for n in self.t.nodes if n.type == "BSDF_PRINCIPLED")

    def node(self, kind, **ins):
        n = self.t.nodes.new(kind)
        for k, v in ins.items():
            self.put(n, k, v)
        return n

    def put(self, n, key, v):
        i = n.inputs[int(key[1:])] if key[0] == "_" and key[1:].isdigit() else n.inputs[key.replace("_", " ")]
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, i)
        else:
            i.default_value = v

    def set(self, **ins):
        for k, v in ins.items():
            self.put(self.b, k, v)
        return self

    def math(self, op, a, b=0.0):
        n = self.node("ShaderNodeMath", _0=a, _1=b)
        n.operation = op
        return n.outputs[0]

    def noise(self, vec, scale, detail=4.0, rough=0.55):
        return self.node("ShaderNodeTexNoise", Vector=vec, Scale=scale, Detail=detail, Roughness=rough).outputs[0]

    def ramp(self, fac, *stops):
        n = self.node("ShaderNodeValToRGB", Fac=fac)
        r = n.color_ramp
        while len(r.elements) < len(stops):
            r.elements.new(0.5)
        for e, (p, c) in zip(r.elements, stops, strict=True):
            e.position, e.color = p, hexed(c) if isinstance(c, str) else (c, c, c, 1)
        return n.outputs[0]

    def mix(self, fac, a, b, kind="MIX"):
        n = self.t.nodes.new("ShaderNodeMix")
        n.data_type, n.blend_type = "RGBA", kind
        for i, v in ((0, fac), (6, a), (7, b)):
            v = hexed(v) if isinstance(v, str) else v
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[2]

    def bump(self, height, strength, far=0.01):
        self.set(Normal=self.node("ShaderNodeBump", Height=height, Strength=strength, Distance=far).outputs[0])


def plain(name, colour, rough=0.5, **more):
    return Stuff(name).set(Base_Color=hexed(colour), Roughness=rough, **more).m


def wood(name, light, mid, dark, rough=0.45, ring=34.0, coat=0.0, pores=0.6, along=0, bump=0.25):
    """Solid wood: rings around an axis beside the board, fibres and pores along it. Every board is cut from another place."""
    s = Stuff(name)
    c, info = s.node("ShaderNodeTexCoord").outputs["Object"], s.node("ShaderNodeObjectInfo").outputs["Random"]
    away = s.node("ShaderNodeCombineXYZ", X=s.math("MULTIPLY", info, 37.0), Y=s.math("MULTIPLY", info, 1.7), Z=s.math("MULTIPLY", info, 0.9)).outputs[0]
    turn = [(0, 0, 0), (0, 0, math.pi / 2), (0, math.pi / 2, 0)][along]
    p = s.node("ShaderNodeVectorMath", _0=s.node("ShaderNodeMapping", Vector=c, Rotation=turn).outputs[0], _1=away).outputs[0]
    slow = s.node("ShaderNodeMapping", Vector=p, Scale=(0.32, 1.9, 1.9)).outputs[0]
    bend = s.noise(slow, 1.1, 3, 0.5)
    x = s.node("ShaderNodeSeparateXYZ", Vector=p)
    a, b = s.math("ADD", x.outputs[1], -0.62), s.math("ADD", x.outputs[2], 0.35)
    r = s.math("SQRT", s.math("ADD", s.math("MULTIPLY", a, a), s.math("MULTIPLY", b, b)))
    r = s.math("ADD", r, s.math("MULTIPLY", bend, 0.26))
    saw = s.math("FRACT", s.math("MULTIPLY", r, ring))
    # early wood slowly turns into late wood, which ends sharply
    rings = s.ramp(saw, (0.0, 0.25), (0.12, 0.0), (0.62, 0.32), (0.93, 1.0), (1.0, 0.25))
    fibre = s.noise(s.node("ShaderNodeMapping", Vector=p, Scale=(3.0, 150.0, 150.0)).outputs[0], 1.0, 5, 0.65)
    pore = s.ramp(s.noise(s.node("ShaderNodeMapping", Vector=p, Scale=(9.0, 210.0, 210.0)).outputs[0], 1.0, 2, 0.5), (0.60, 0.0), (0.70, 1.0))
    cloud = s.noise(s.node("ShaderNodeMapping", Vector=p, Scale=(0.9, 3.2, 3.2)).outputs[0], 1.0, 3, 0.5)
    k = s.math("ADD", s.math("MULTIPLY", rings, 0.42), s.math("ADD", s.math("MULTIPLY", s.math("ADD", fibre, -0.5), 0.75), s.math("MULTIPLY", s.math("ADD", cloud, -0.5), 0.55)))
    tone = s.math("ADD", k, s.math("MULTIPLY", s.math("ADD", info, -0.5), 0.16))
    colour = s.ramp(s.math("ADD", tone, 0.2), (0.05, light), (0.42, mid), (0.95, dark))
    colour = s.mix(s.math("MULTIPLY", pore, pores), colour, dark)
    s.set(Base_Color=colour, Roughness=s.math("ADD", s.math("MULTIPLY", fibre, 0.22), rough - 0.1), Coat_Weight=coat, Coat_Roughness=0.12)
    s.bump(s.math("SUBTRACT", s.math("MULTIPLY", fibre, 0.5), s.math("MULTIPLY", pore, pores)), bump, 0.004)
    return s.m


def plaster(name, colour, rough=0.9, deep=0.35):
    s = Stuff(name)
    c = s.node("ShaderNodeTexCoord").outputs["Object"]
    big, small = s.noise(c, 1.3, 5, 0.6), s.noise(c, 22.0, 6, 0.7)
    s.set(Base_Color=s.mix(s.ramp(big, (0.3, 0.0), (0.7, 1.0)), colour, _darker(colour, 0.9)), Roughness=rough)
    s.bump(s.math("ADD", small, s.math("MULTIPLY", big, 2.0)), deep, 0.02)
    return s.m


def stone(name, colour, vein, rough=0.08):
    """Polished dark stone with few fine veins, and the traces of use that a real surface has."""
    s = Stuff(name)
    c = s.node("ShaderNodeTexCoord").outputs["Object"]
    warp = s.node("ShaderNodeVectorMath", _0=c, _1=s.node("ShaderNodeVectorMath", _0=s.node("ShaderNodeTexNoise", Vector=c, Scale=0.9, Detail=6.0).outputs[1], _1=(1.6, 1.6, 1.6)).outputs[0]).outputs[0]
    line = s.math("ABSOLUTE", s.math("ADD", s.noise(warp, 0.7, 8, 0.6), -0.5))
    dust = s.noise(c, 5.0, 8, 0.7)
    s.set(Base_Color=s.mix(s.math("MULTIPLY", s.ramp(line, (0.0, 1.0), (0.012, 0.0)), 0.35), colour, vein), Roughness=s.math("ADD", s.math("MULTIPLY", dust, 0.12), rough - 0.03))
    return s.m


def _darker(c, k):
    return "#" + "".join(f"{int(int(c[i:i + 2], 16) * k):02x}" for i in (1, 3, 5))


def glow(name, colour, power):
    s = Stuff(name)
    return s.set(Base_Color=(0, 0, 0, 1), Emission_Color=hexed(colour), Emission_Strength=power).m


def clear():
    """Acrylic: light goes through it nearly unweakened, which the simulation would need hours to find out by itself."""
    s = Stuff("acrylic").set(Base_Color=(0.985, 0.995, 1, 1), Roughness=0.0, IOR=1.49, Transmission_Weight=1.0)
    out = next(n for n in s.t.nodes if n.type == "OUTPUT_MATERIAL")
    path = s.node("ShaderNodeLightPath")
    through = s.math("MAXIMUM", path.outputs["Is Shadow Ray"], path.outputs["Is Diffuse Ray"])
    n = s.node("ShaderNodeMixShader", _0=through, _1=s.b.outputs[0], _2=s.node("ShaderNodeBsdfTransparent", Color=(0.88, 0.92, 0.945, 1)).outputs[0])
    s.t.links.new(n.outputs[0], out.inputs[0])
    return s.m


# -- things --------------------------------------------------------------------------------------------------------------


def box(name, w, h, d, x, y, z, stuff, edge=0.004, eye=True):
    """A box that stands on y, with its middle at x and z; its edges are broken, as those of every real thing."""
    m = bpy.data.meshes.new(name)
    corners = [(a * w / 2, b * d / 2, c * h / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    m.from_pydata(corners, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = bpy.data.objects.new(name, m)
    scene.collection.objects.link(o)
    o.location = at(x, y + h / 2, z)
    if edge:
        m = o.modifiers.new("edge", "BEVEL")
        m.width, m.segments, m.limit_method = edge, 3, "NONE"
        m.harden_normals = True
        for p in o.data.polygons:
            p.use_smooth = True
    o.data.materials.append(stuff)
    o.visible_camera = o.visible_glossy = eye
    return o


def ball(r, x, y, z, stuff):
    """All balls of a material share one body."""
    m = bpy.data.meshes.get(f"ball {stuff.name}")
    if not m:
        m = bpy.data.meshes.new(f"ball {stuff.name}")
        n, k = 24, 12
        verts = [(math.sin(math.pi * j / k) * math.cos(2 * math.pi * i / n), math.sin(math.pi * j / k) * math.sin(2 * math.pi * i / n), math.cos(math.pi * j / k)) for j in range(k + 1) for i in range(n)]
        m.from_pydata(verts, [], [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(k) for i in range(n)])
        m.materials.append(stuff)
        for p in m.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new("ball", m)
    scene.collection.objects.link(o)
    o.location, o.scale = at(x, y, z), (r, r, r)
    return o


def lathe(outline, x, y, z, stuff):
    """A turned body out of (radius, height) pairs."""
    n, verts, faces = 64, [], []
    for r, h in outline:
        verts += [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), h) for i in range(n)]
    for j in range(len(outline) - 1):
        faces += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    m = bpy.data.meshes.new("turned")
    m.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("turned", m)
    scene.collection.objects.link(o)
    o.location = at(x, y, z)
    for p in m.polygons:
        p.use_smooth = True
    m.materials.append(stuff)
    return o


def lamp(x, y, z, to, size, power, colour="#ffffff", mirrored=True):
    d = bpy.data.lights.new("lamp", "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", size[0], size[1], power, hexed(colour)[:3]
    o = bpy.data.objects.new("lamp", d)
    scene.collection.objects.link(o)
    o.location = at(x, y, z)
    o.rotation_euler = (at(*to) - o.location).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera, o.visible_glossy = False, mirrored
    return o


def sun(x, y, z, power, colour, soft):
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.color, d.angle = power, hexed(colour)[:3], math.radians(soft)
    o = bpy.data.objects.new("sun", d)
    scene.collection.objects.link(o)
    o.rotation_euler = (-at(x, y, z)).to_track_quat("-Z", "Y").to_euler()


def world(colour, power):
    w = bpy.data.worlds.new("world")
    scene.world = w
    w.use_nodes = True
    n = next(x for x in w.node_tree.nodes if x.type == "BACKGROUND")
    n.inputs[0].default_value, n.inputs[1].default_value = hexed(colour), power


INKS = ["#7c2f26", "#26394f", "#d8cdb4", "#1d1c1b", "#4b5a3c", "#b98534", "#8b9aa0", "#5a2b45", "#e6e0d2", "#2f5d63", "#a4492c", "#3a3230"]


def ink(colour, k):
    """The printed paper of a sleeve, made once for each colour."""
    name = f"ink {colour} {k}"
    return bpy.data.materials.get(name) or plain(name, _darker(colour, k), 0.45)


def sleeves(x, z, n, step, lean=9.0, y=0.0, shade=1.0):
    """Other records, out of focus."""
    for i in range(n):
        o = box("other", 1, 1, 0.016, x + rnd.uniform(-0.02, 0.02), y, z - i * step, ink(rnd.choice(INKS), shade), 0)
        o.rotation_euler = (math.radians(rnd.uniform(-1, 1) - lean), 0, math.radians(rnd.uniform(-1, 1)))


def spines(x, y, z, wide):
    """A shelf full of records, seen from the side."""
    end = x + wide
    while x < end:
        w = rnd.choice([0.012, 0.014, 0.018, 0.026])
        box("spine", w, rnd.uniform(0.985, 1.0), 1, x + w / 2, y, z - rnd.uniform(0, 0.03) - 0.5, ink(rnd.choice(INKS), rnd.choice((0.6, 0.8, 1))), 0)
        x += w + 0.002


# -- the crate -----------------------------------------------------------------------------------------------------------


def handle(board):
    """The hole for the hand in the front board."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    c = bpy.context.object
    c.data.transform(Matrix.Diagonal((0.29, 0.4, 0.068, 1)))
    c.location = at(0, 0.166, FRONT - WALL / 2)
    m = c.modifiers.new("round", "BEVEL")
    m.width, m.segments, m.limit_method = 0.0335, 12, "ANGLE"
    b = board.modifiers.new("hole", "BOOLEAN")
    b.object, b.operation, b.solver = c, "DIFFERENCE", "EXACT"
    board.modifiers.move(1, 0)
    board.modifiers["edge"].limit_method = "ANGLE"
    c.hide_render = c.hide_viewport = True


def crate(stuff, along=None, planks=False, edge=0.006, metal=None, whole=False):
    """The crate, and which of its parts stand before the sleeves."""
    deep, mid, ahead = FRONT - BACK, (FRONT + BACK) / 2, []
    side = along or stuff
    box("bottom", 2 * HALF - 0.01, 0.02, deep - (0.012 if whole else 0), 0, 0.001, mid - (0.03 if whole else 0), side, 0)
    halves = [(0, HIGH / 2 - 0.004), (HIGH / 2 + 0.004, HIGH / 2 - 0.004)] if planks else [(0, HIGH)]
    if whole:  # clear walls: nothing may stand within them, the front board fits in between
        for s in (-1, 1):
            box("side", WALL, HIGH, deep + WALL, s * (HALF + WALL / 2), 0, mid - WALL / 2, stuff, edge)
        box("end", 2 * HALF - 0.002, HIGH, WALL, 0, 0, BACK - WALL / 2, stuff, edge)
        return [box("front", 2 * HALF - 0.002, LOW, WALL, 0, 0, FRONT - WALL / 2, stuff, edge)]
    for y, h in halves:
        box("end", 2 * HALF, h, WALL, 0, y, BACK - WALL / 2, stuff, edge)
        for s in (-1, 1):
            box("side", WALL, h, deep + WALL - 0.045, s * (HALF + WALL / 2), y, mid - WALL / 2 - 0.0225, side, edge)
    # the front board and the ends of the side walls beside it
    f = box("front", 2 * HALF + 2 * WALL, LOW, WALL, 0, 0, FRONT - WALL / 2 + 0.001, stuff, edge)
    ahead.append(f)
    if planks:
        handle(f)
        for s in (-1, 1):
            ahead.append(box("post", WALL * 0.98, HIGH - LOW, WALL, s * (HALF + WALL / 2), LOW + 0.002, FRONT - WALL / 2, side, edge))
            for y in (0.055, 0.195):
                bpy.ops.mesh.primitive_cylinder_add(radius=0.0105, depth=0.004, vertices=32, location=at(s * (HALF + WALL / 2), y, FRONT + 0.002), rotation=(math.pi / 2, 0, 0))
                bpy.context.object.data.materials.append(metal)
                ahead.append(bpy.context.object)
    else:
        for s in (-1, 1):
            ahead.append(box("post", WALL, HIGH - LOW, WALL, s * (HALF + WALL / 2), LOW, FRONT - WALL / 2, side, edge))
    if metal and not planks:
        # a fine line of brass let into the front
        w, h, t = 2 * HALF + 2 * WALL - 0.05, LOW - 0.05, 0.006
        for args in ((w, t, 0, 0.025), (w, t, 0, LOW - 0.025 - t), (t, h, -w / 2, 0.025), (t, h, w / 2, 0.025)):
            ahead.append(box("line", args[0], args[1], 0.002, args[2], args[3], FRONT + 0.0015, metal, 0))
    return ahead


# -- the rooms -----------------------------------------------------------------------------------------------------------


def lines(mesh_stuff, y, z0, z1, wide, step):
    """Boards beside each other, running from left to right."""
    z = z0
    while z > z1:
        box("board", wide, 0.06, step - 0.006, rnd.uniform(-1, 1), y - 0.06, z - step / 2, mesh_stuff, 0.004)
        z -= step


def window(x, y, z, to, power, colour, bars=True):
    """Light through a window with bars and a plant before it, falling on a wall."""
    sun(x, y, z, power, colour, 2.2)
    black = plain("black", "#000000", 1)
    d = Vector((x, y, z)).normalized() * 5
    m = Vector(to) + d
    if bars:
        for i in range(-3, 4):
            if i % 2:
                box("bar", 0.09, 14, 0.02, m.x + i * 0.62, m.y - 7, m.z, black, 0, False)
        for i in (-9, -4, -3, -2, -1, 0, 1, 2, 4):
            box("bar", 14, 0.07, 0.02, m.x, m.y + i * 0.95, m.z, black, 0, False)
    for _ in range(9):  # twigs hang in from the upper right, with leaves on both sides
        px, py, a = m.x + rnd.uniform(1.0, 3.4), m.y + rnd.uniform(1.0, 2.4), rnd.uniform(3.7, 4.5)
        for _ in range(15):
            px, py, a = px + 0.1 * math.cos(a), py + 0.1 * math.sin(a), a + rnd.uniform(-0.12, 0.12)
            o = ball(1, px, py, m.z - 0.8, black)
            o.scale, o.rotation_euler, o.visible_camera = (0.06, 0.004, 0.006), (0, -a, 0), False
            o.visible_glossy = False
            for side in (-1, 1):
                b = a + side * rnd.uniform(0.6, 1.0)
                o = ball(1, px + 0.11 * math.cos(b), py + 0.11 * math.sin(b), m.z - 0.8, black)
                o.scale, o.rotation_euler, o.visible_camera = (0.11, 0.004, rnd.uniform(0.02, 0.036)), (0, -b, 0), False
                o.visible_glossy = False


def branches(x, y, z):
    leaf, twig = plain("leaf", "#59683f", 0.5, Subsurface_Weight=0.1), plain("twig", "#54402b", 0.8)
    for i in range(9):
        a, lean = i * 0.7, rnd.uniform(0.15, 0.5)
        for j in range(120):
            t = j / 119
            px, py, pz = x + math.cos(a) * lean * t * 1.1, y + t * 1.1, z + math.sin(a) * lean * t
            ball(0.008, px, py, pz, twig)
            if j > 28 and j % 6 == 0:
                o = ball(1, px + rnd.uniform(-0.05, 0.05), py, pz + rnd.uniform(-0.05, 0.05), leaf)
                o.scale, o.rotation_euler = (0.085, 0.032, 0.004), (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 6))


def room():
    """Table, wall and light of a design."""
    looks_down = PART in ("crate", "front")
    if DESIGN == "gold":
        world("#2a2d36", 0.35)
        box("table", 40, 0.1, 5.6 if looks_down else 11, 0, -0.1, 1.2 if looks_down else -1.5, stone("stone", "#141416", "#4c4640", 0.13 if looks_down else 0.16), 0.01)
        lamp(-3.4, 4.2, 2.2, (0, 0.2, -0.3), (2.4, 2.4), 420, "#fff0dc")
        lamp(4.4, 2.6, -2.5, (0, 0.2, -0.4), (0.6, 3), 160, "#ffd3a0")
        lamp(-1.0, 5.6, -5.4, (0, 0, -0.5), (9, 3.4), 260, "#e9edff")
        lamp(-1.5, 2.2, 5.5, (0, 0.2, 0.2), (3, 1.2), 200, "#ffe9d0")
        warm = glow("bulb", "#ffb45e", 26)
        if looks_down:
            box("floor", 60, 0.1, 40, 0, -3, -12, plain("rug", "#1a1612", 0.9), 0)
            for _ in range(60):
                ball(rnd.uniform(0.03, 0.06), rnd.uniform(-7, 7), rnd.uniform(-2.7, -1.7), rnd.uniform(-9, -3.4), warm)
        else:
            box("wall", 60, 20, 0.1, 0, -4, -9, plaster("wall", "#1c1a1b", 0.8), 0)
            lamp(-1.5, 5, -6.5, (0, 1.6, -9), (3, 0.4), 260, "#ffc88a")
            for _ in range(46):
                ball(rnd.uniform(0.025, 0.055), rnd.uniform(-7, 7), rnd.uniform(0.25, 3.2), rnd.uniform(-8.5, -5), warm)
    elif DESIGN == "shop":
        world("#fff6ea", 0.4)
        old = wood("counter", "#7d6552", "#5d4637", "#2c2019", 0.42, 22, 0.25, 0.7, bump=0.3)
        lines(old, 0, 1.9, -1.75 if looks_down else -2.6, 14, 0.62)
        lamp(-3, 4.6, 2.4, (0, 0.2, -0.3), (1.7, 1.7), 250, "#fff3e2")
        lamp(-1.8, 2.4, 5.5, (0, 0.2, 0.2), (3, 1.5), 130, "#fff1e0")
        lamp(3.6, 3.4, -1.6, (0, 0.3, -0.6), (0.9, 0.9), 70, "#ffc890")
        pine = wood("others", "#d6bd98", "#b59872", "#7d6245", 0.6, 26)
        if looks_down:
            box("floor", 60, 0.1, 40, 0, -2.6, -12, wood("floor", "#6b4a31", "#4f3421", "#2a190d", 0.5, 20), 0)
            for r, z in enumerate((-2.55, -4.35, -6.2)):
                for i in range(-4, 5):
                    x, y = i * 1.27 + (r % 2) * 0.5, -0.75 - r * 0.1
                    for s in (-1, 1):
                        box("side", 0.045, 0.42, 1.5, x + s * 0.58, y, z, pine, 0)
                    box("front", 1.2, 0.25, 0.045, x, y, z + 0.75, pine, 0)
                    sleeves(x, z + 0.55, 14, 0.085, 11, y, 0.9)
        else:
            for j in range(4):
                box("shelf", 24, 0.05, 1.1, 0, j * 1.2 - 0.9, -6.6, pine, 0)
                spines(-7.5, j * 1.2 - 0.85, -6.1, 15)
            box("wall", 60, 20, 0.1, 0, -4, -7.3, plain("wall", "#4d3223", 0.9), 0)
            lamp(-2, 4.6, -3.4, (0, 1, -6.4), (6, 0.5), 330, "#ffd9a6")
            bulb = glow("bulb", "#ffc47a", 22)
            for x, y in ((-3.1, 1.45), (-1.1, 1.62), (1.5, 1.5), (3.6, 1.64)):
                ball(0.075, x, y, -4.4, bulb)
    elif DESIGN == "walnut":
        world("#fff2df", 0.55)
        nut = wood("walnut", "#8b6a52", "#5d4232", "#281a12", 0.36, 24, 0.18, 0.65, bump=0.22)
        far = -0.8 if PART == "shelf" else -3.4
        box("wall", 60, 30, 0.1, 0, -10, far - 0.06, plaster("wall", "#e4d9c7"), 0)
        if PART == "shelf":
            box("board", 9, 0.13, 1.16, 0, -0.13, -0.22, nut, 0.008)
            box("ledge", 1.32, 0.06, 0.28, 0, 0, 0.06, nut, 0.006)
        else:
            lines(nut, 0, 1.9, -3.4, 14, 0.9)
        window(-3.0, 3.1, 4.6, (-0.3, 0.75, far), 3.4, "#ffdfb4")
        lamp(3.5, 3, 4, (0, 0.4, -0.4), (3, 3), 40, "#dfe9ff")
        clay = plaster("clay", "#b9a890", 0.7, 0.2)
        for x, k in ((-2.35, 1.0), (2.3, 0.72)):
            z = -0.35 if PART == "shelf" else -2.7
            lathe([(0.001, 0), (0.13 * k, 0), (0.2 * k, 0.12 * k), (0.215 * k, 0.26 * k), (0.15 * k, 0.45 * k), (0.07 * k, 0.55 * k), (0.085 * k, 0.6 * k), (0.07 * k, 0.6 * k), (0.055 * k, 0.5 * k)], x, 0, z, clay)
            if k == 1:
                branches(x, 0.5, z)
    else:
        world("#f4f8ff", 1.0)
        table = Stuff("table").set(Base_Color=hexed("#eceff2"), Roughness=0.22, Coat_Weight=0.5, Coat_Roughness=0.05).m
        # table and wall are one: a long bend
        n, verts, faces = 40, [], []
        curve = [(3.0, 0)] + [(-4.0 - 3 * math.sin(math.pi / 2 * i / n), 3 - 3 * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)] + [(-7.0, 12)]
        for z, y in curve:
            verts += [(-30, -z, y), (30, -z, y)]
        faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(curve) - 1)]
        m = bpy.data.meshes.new("bend")
        m.from_pydata(verts, [], faces)
        for p in m.polygons:
            p.use_smooth = True
        m.materials.append(table)
        scene.collection.objects.link(bpy.data.objects.new("bend", m))
        window(-3.4, 4.0, 2.6, (-0.4, 0, -1.2) if looks_down else (0.4, 1.0, -6), 2.0, "#fff3e2")
        lamp(3.8, 4.5, 1.5, (0, 0.2, -0.4), (2.5, 2.5), 70, "#dfeaff", False)
        if not looks_down:
            clay = plaster("clay", "#dfe1e2", 0.6, 0.15)
            lathe([(0.001, 0), (0.15, 0), (0.2, 0.15), (0.16, 0.5), (0.07, 0.7), (0.07, 0.74), (0.05, 0.7)], -2.5, 0, -3.2, clay)
            branches(-2.5, 0.6, -3.2)


room()
ahead = []
if PART in ("crate", "front"):
    if DESIGN == "gold":
        ash = [wood(f"ash{i}", "#232326", "#141416", "#050506", 0.36, 30, 0.35, 0.5, along=i, bump=0.1) for i in (0, 1)]
        ahead = crate(ash[0], ash[1], metal=plain("brass", "#d9a94f", 0.22, Metallic=1.0))
    elif DESIGN == "shop":
        pine = [wood(f"pine{i}", "#ecd7b6", "#d3b48a", "#97744d", 0.5, 26, 0.04, 0.4, along=i) for i in (0, 1)]
        ahead = crate(pine[0], pine[1], planks=True, metal=plain("screw", "#8d8a84", 0.35, Metallic=1.0))
    else:
        ahead = crate(clear(), edge=0.004, whole=True)
for o in scene.objects:
    if o.type == "MESH" and PART == "front":
        # through a clear front the card shows what is behind it, not this picture
        o.visible_camera = o.visible_transmission = o in ahead
    elif o in ahead:
        o.visible_camera = False

# -- the eye ------------------------------------------------------------------------------------------------------------

down, far, to = math.radians(EYE["down"]), EYE["far"], EYE["to"]
high, wide = EYE["tall"], EYE["tall"] * EYE["ratio"]
cam = bpy.data.cameras.new("eye")
eye = bpy.data.objects.new("eye", cam)
scene.collection.objects.link(eye)
scene.camera = eye
eye.location = at(to[0], to[1] + far * math.sin(down), to[2] + far * math.cos(down))
eye.rotation_euler = (math.pi / 2 - down, 0, 0)
cam.sensor_fit, cam.lens_unit, cam.angle = "HORIZONTAL", "FOV", 2 * math.atan(wide / 2 / far)
cam.clip_end = 200
if PART != "front":
    cam.dof.use_dof, cam.dof.focus_distance = True, far - 0.1
    cam.dof.aperture_fstop = cam.lens / 1000 / (2 * {"crate": 0.08, "shelf": 0.02, "stage": 0.085}[PART])

r = scene.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y = round(wide * DOTS), round(high * DOTS)
r.film_transparent = PART == "front"
if PART == "front":  # nothing is anywhere else
    r.use_border, r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = True, 0.3, 0.7, 0.1, 0.45
c = scene.cycles
c.film_transparent_glass, c.samples, c.use_denoising, c.denoiser = True, SAMPLES, True, "OPENIMAGEDENOISE"
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.02
c.max_bounces, c.transmission_bounces, c.transparent_max_bounces, c.caustics_reflective, c.caustics_refractive, c.sample_clamp_indirect = 10, 10, 16, False, False, 4
c.blur_glossy = 0.5
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = {"gold": 0.35, "shop": 0.15, "walnut": 0.1, "acrylic": 0.45}[DESIGN]
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA" if PART == "front" else "RGB"
r.filepath = str(OUT / f"{NAME}.png")
bpy.ops.render.render(write_still=True)
