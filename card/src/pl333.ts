// Written by tools/export.py from src/scene/pl333.blood of KAYATO. Do not edit by hand.
import { Mesh, Place, Skin, add, dot, mul, sub, v3, type V3 } from './mesh';
/// The turntable PL-333 as a solid model: 420 x 92 x 340 mm. Shapes and places follow photos of a real unit.

/// Outer size of the plinth, the height of its front face, and of the dust cover above it.
export const DEEP = 340.0
export const WIDE = 420.0
export const FRONT = 27.0
export const SINK = 4.6
/// Points of the fronts per millimetre: a unit is 1140 points wide.
export const PT = 1140 / WIDE
export const LID = 47.2
/// How much wider the plinth is at the lower edge of its front than at the top, on each side: its ends lean out by 3.3 degrees.
export const FLARE = 1.55
/// Below the front its edge is cut back at 45 degrees, by this much.
export const CUT = 2.2
/// The base under it narrows downwards: how far it stands in from the ends of the top and from the front edge, above and
/// below, and how deep it reaches.
export const BASE_TOP = [6.5, 12.0]
export const BASE_LOW = [12.9, 21.0]
export const BASE = 42.0
/// The cover stands in from the plinth's ends. Its walls lean in towards the top by this much, the front one more.
export const LID_IN = 3.0
export const LID_LEAN = 1.4
export const LID_FRONT = 9.0
/// How far the cover opens, in degrees.
export const LID_OPEN = 62.0
/// The control strip lies on top along the front edge, a little lower than the rest.
export const STRIP = 26.5
const STRIP_Y = -1.2
/// Where the spindle and the arm's pivot stand on the plinth.
export const HUB_X = 169.0
export const HUB_Z = 154.0
export const ARM_X = 360.0
export const ARM_Z = 63.0
/// Height of the arm's axis, and of the top of a record.
export const ARM_Y = 36.0 - SINK
export const REC_Y = 18.5 - SINK
/// Outer edge of an LP and of a single as drawn, so that the platter's silver rim still shows.
export const LP_R = 146.0
/// From the pivot to the end of the neck; the needle sits in the headshell's own frame.
const ARM_L = 226.0
/// Height of the plastic feet.
export const FEET = 2.0
/// How far the feet stand behind the front edge, and their middle from the ends.
export const FOOT_IN = 24.0
const FOOT_X = 49.0
/// The ground the feet stand on.
export const GROUND = -BASE - FEET
/// The arm rest's distance from the pivot, and the sticker's.
const REST_Z = 97.0
/// Radius of the arm's tube.
const TUBE_R = 3.1
const STICK_Z = 68.0

/// What a hand can move on the control strip. Places are 0 to 1 along each way.
export interface Knobs { speed: number; cue: number; size: number; start: number; favorites: number }

/// Units of the measured front to millimetres on the strip.
function sx(u: number): number { return u / PT }
function sz(u: number): number { return DEEP - STRIP + u / PT }

/// A place on the control strip, in the units of the measured front (0 to 1140 across, 0 to 72 deep).
export function on_strip(x: number, y: number): V3 { return v3(sx(x), STRIP_Y, sz(y)) }

/// The plinth with everything that never moves.
export function body(m: Mesh): void {
    let o = Place.flat(v3(0, 0, 0))
    let back = DEEP - STRIP - 0.8
    let first = m.out.length
    m.block(o, 0.0, -FRONT, 0.0, WIDE, 0.0, back, 0.9, Skin.Plinth)
    // the strip: a groove, then the lower ledge, then the front edge
    m.block(o, 0.0, -FRONT, back, WIDE, STRIP_Y - 1.4, DEEP - STRIP, 0.0, Skin.Black)
    m.block(o, 0.0, -FRONT, DEEP - STRIP, WIDE, STRIP_Y, DEEP, 0.8, Skin.Strip)
    m.flare(first, WIDE, FLARE / FRONT)
    // the edge below, cut back all round, and the base
    m.skirt(WIDE, DEEP, [-FLARE, 0.0, -FRONT], [CUT - FLARE, CUT, -FRONT - CUT], Skin.Plinth)
    m.skirt(WIDE, DEEP, [CUT - FLARE, CUT, -FRONT - CUT], [BASE_TOP[0], BASE_TOP[1], -FRONT - CUT], Skin.Plinth)
    m.skirt(WIDE, DEEP, [BASE_TOP[0], BASE_TOP[1], -FRONT - CUT], [BASE_LOW[0], BASE_LOW[1], -BASE], Skin.Black)
    // slots of the sliders, the dip under PLAY/STOP
    slot_at(m, 132.0, 14.0, 94.0, 17.0)
    slot_at(m, 601.0, 14.0, 126.0, 17.0)
    slot_at(m, 826.0, 14.0, 95.0, 17.0)
    slot_at(m, 954.0, 12.0, 152.0, 21.0)
    // FAVORITES
    for (const z of KEYS) {
        m.block(o, SIDE_X - 0.6, 0.0, z - 0.6, SIDE_X + SIDE_W + 0.6, 0.08, z + 10.6, 0.0, Skin.Black)
    }
    // the dark gap round the platter, and the 45 rpm adapter in its dish
    m.lathe(Place.flat(v3(HUB_X, 0.0, HUB_Z)), [[0.15, 154.0], [0.15, 40.0]], true, 120, Skin.Black)
    m.lathe(Place.flat(v3(38.0, 0.0, 27.0)), [[0.0, 23.0], [0.5, 22.5], [0.5, 20.4], [0.1, 19.6]], true, 56, Skin.Satin)
    // the sticker under the arm at rest
    m.block(Place.flat(v3(ARM_X, 0.0, ARM_Z + STICK_Z)), -20.5, 0.0, -12.0, 20.5, 0.25, 12.0, 0.1, Skin.Sticker)
    // the arm's round base: a dark gap, a shallow dome, the flat middle; two sunk screws and the anti-skate knob
    let arm = Place.flat(v3(ARM_X, 0.0, ARM_Z))
    m.lathe(arm, [[0.15, 44.6], [0.2, 43.0], [0.2, 43.0], [1.0, 42.4], [3.0, 38.0], [4.2, 30.0], [4.4, 26.6], [4.4, 26.6], [3.2, 26.0], [3.2, 26.0], [3.2, 0.0]], true, 88, Skin.Satin)
    for (const s of [-1.0, 1.0]) {
        m.lathe(Place.flat(v3(ARM_X + s * 36.0, 2.6, ARM_Z + 1.0)), [[0.0, 4.4], [1.4, 4.2], [1.4, 4.2], [1.5, 3.2], [0.8, 3.0], [0.8, 0.0]], true, 28, Skin.Black)
    }
    let skate = Place.flat(v3(ARM_X + 26.0, 2.6, ARM_Z + 20.0))
    m.lathe(skate, [[0.0, 9.6], [2.0, 9.4], [2.0, 8.4], [2.0, 8.4], [8.6, 8.2], [9.6, 7.2], [9.6, 7.2], [9.6, 0.0]], true, 44, Skin.Satin)
    m.block(skate, -0.35, 9.6, -7.0, 0.35, 9.75, -3.4, 0.0, Skin.Cream)
    m.lathe(arm, [[3.2, 15.0], [18.0 - SINK, 14.0], [22.0 - SINK, 14.0]], true, 40, Skin.Black)
    // the arm lifter: a small ledge under the tube with its screw
    let lift = Place.flat(v3(ARM_X, 0.0, ARM_Z))
    m.plate(lift, [[-17.0, 34.0], [9.0, 34.0], [9.0, 46.0], [-10.0, 48.0], [-21.0, 40.0]], 3.0, 13.0 - SINK, 1.0, Skin.Satin)
    m.lathe(Place.flat(v3(ARM_X - 6.0, 13.0 - SINK, ARM_Z + 40.0)), [[0.0, 5.0], [1.6, 5.0], [2.0, 4.4], [2.0, 0.0]], true, 28, Skin.Black)
    rest(m)
    // four flat feet of black plastic
    for (const fx of [FOOT_X, WIDE - FOOT_X]) {
        for (const fz of [FOOT_IN + 13.5, DEEP - FOOT_IN - 13.5]) {
            m.lathe(Place.flat(v3(fx, GROUND, fz)), [[0.0, 0.0], [0.0, 13.0], [0.5, 13.5], [FEET, 13.5]], true, 36, Skin.Black)
        }
    }
    // the dark of the narrow gap between the plinth and what it stands on
    let [left, right, near, far] = [BASE_LOW[0] + 1.0, WIDE - BASE_LOW[0] - 1.0, DEEP - BASE_LOW[1] - 6.0, BASE_LOW[1] + 4.0]
    m.quad(o, v3(left, GROUND, far), v3(right, GROUND, far), v3(right, GROUND, near), v3(left, GROUND, near), v3(0.0, 1.0, 0.0), Skin.Gap)
    m.quad(o, v3(left, GROUND - 0.4, near), v3(right, GROUND - 0.4, near), v3(right, -BASE, near), v3(left, -BASE, near), v3(0.0, 0.0, 1.0), Skin.Gap)
    // hinges of the cover behind the back edge: two cheeks, a rod with its spring
    for (const hx of [57.0, 357.0]) {
        let h = Place.flat(v3(hx, 0.0, 0.0))
        m.block(h, -12.0, -5.0, -8.5, 12.0, -0.6, 0.0, 0.3, Skin.Chrome)
        for (const s of [-11.0, 10.0]) { m.lathe(h.inner(v3(s, -0.6, -4.4), 0.0), [[0.0, 0.0], [0.0, 4.4], [1.0, 4.4], [1.0, 0.0]], false, 22, Skin.Chrome) }
        m.lathe(h.inner(v3(-10.0, -0.6, -4.4), 0.0), [[0.0, 1.5], [20.0, 1.5]], false, 14, Skin.Chrome)
        for (let i = 0; i < 11; i++) { m.lathe(h.inner(v3(-7.0 + i * 1.25, -0.6, -4.4), 0.0), [[0.0, 2.3], [0.35, 2.9], [0.7, 2.9], [1.0, 2.3]], false, 16, Skin.Bronze) }
    }
}
/// FAVORITES lies beside the arm; in millimetres.
const SIDE_X = 385.0
const SIDE_W = 28.0
const KEYS = [128.0]

function slot_at(m: Mesh, x: number, y: number, w: number, h: number): void {
    // a dark field with a raised hem reads as a slot
    m.block(Place.flat(v3(0, 0, 0)), sx(x), STRIP_Y, sz(y), sx(x + w), STRIP_Y + 0.08, sz(y + h), 0.0, Skin.Black)
}

/// The sliders and the PLAY/STOP bar.
export function controls(m: Mesh, k: Knobs): void {
    let o = Place.flat(v3(0, 0, 0))
    grip_at(m, 132.0 + 94.0 * (0.03 + 0.48 * k.speed), 43.2, false)
    grip_at(m, 601.0 + 126.0 * (0.03 + 0.36 * k.cue), 73.0, false)
    grip_at(m, 826.0 + 95.0 * (0.03 + 0.48 * k.size), 43.7, true)
    let down = 1.1 * k.start
    m.block(o, sx(958.0), STRIP_Y, sz(15.0), sx(1102.0), STRIP_Y + 3.4 - down, sz(30.0), 0.7, Skin.Satin)
    m.block(o, SIDE_X, 0.0, KEYS[0], SIDE_X + SIDE_W, 1.5 - 1.1 * k.favorites, KEYS[0] + 10.0, 0.4, Skin.Strip)
}

/// A slider's grip: ribbed ends, a raised ridge across the middle with a gold line, or a peaked one.
function grip_at(m: Mesh, x: number, w: number, peak: boolean): void {
    let o = Place.flat(v3(0, 0, 0))
    let [x0, x1, z0, z1] = [sx(x), sx(x + w), sz(16.0), sz(29.0)]
    let mid = (x0 + x1) * 0.5
    m.block(o, x0, STRIP_Y, z0, x1, STRIP_Y + 0.9, z1, 0.2, Skin.Black)
    if (peak) {
        let beam = new Place(v3(0, 0, 0), v3(1.0, 0.0, 0.0), v3(0.0, 0.0, 1.0), v3(0.0, 1.0, 0.0))
        m.plate(beam, [[x0 + 0.6, STRIP_Y + 0.8], [mid - 1.0, STRIP_Y + 4.6], [mid + 1.0, STRIP_Y + 4.6], [x1 - 0.6, STRIP_Y + 0.8]], z0, z1, 0.0, Skin.Satin)
    } else {
        let n = 5
        for (let i = 0; i < n; i++) {
            let a = i * 1.1
            m.block(o, x0 + 0.5 + a, STRIP_Y + 0.8, z0 + 0.3, x0 + 1.1 + a, STRIP_Y + 2.0, z1 - 0.3, 0.2, Skin.Satin)
            m.block(o, x1 - 1.1 - a, STRIP_Y + 0.8, z0 + 0.3, x1 - 0.5 - a, STRIP_Y + 2.0, z1 - 0.3, 0.2, Skin.Satin)
        }
        m.block(o, mid - 1.2, STRIP_Y + 0.8, z0, mid + 1.2, STRIP_Y + 2.8, z1, 0.4, Skin.Satin)
        m.block(o, mid - 0.4, STRIP_Y + 2.7, z0 + 0.3, mid + 0.4, STRIP_Y + 2.95, z1 - 0.1, 0.0, Skin.Gold)
    }
}

/// The platter with its bare mat and the spindle.
export function platter(m: Mesh): void {
    let p = Place.flat(v3(HUB_X, -SINK, HUB_Z))
    m.lathe(p, [[1.6, 146.0], [1.6, 151.0], [2.4, 152.0]], true, 180, Skin.Alu)
    m.lathe(p, [[2.4, 152.0], [12.4, 152.0], [13.0, 151.7]], true, 180, Skin.Chrome)
    m.lathe(p, [[13.0, 151.7], [13.4, 151.2], [13.4, 151.2], [13.6, 143.6]], true, 180, Skin.Alu)
    m.lathe(p, [[13.4, 143.6], [15.6, 143.4], [16.0, 142.8], [16.0, 142.8], [16.2, 20.0], [16.2, 20.0], [16.2, 0.0]], true, 160, Skin.Mat)
    m.lathe(p, [[16.0, 3.6], [25.0, 3.6], [27.0, 3.0], [28.2, 1.8], [28.6, 0.0]], true, 28, Skin.Chrome)
}

/// Where the middle of a record lies on the platter, and how thick it is.
export const DISC_Y = 17.35 - SINK
const HALF = 1.05

/// A record of `size` 30 or 17 cm round `p`, with both sides; the under side has its own label.
export function disc(m: Mesh, p: Place, size: number): void {
    let turned = new Place(p.at, p.ex, mul(p.ey, -1.0), mul(p.ez, -1.0))
    let single = size == 17
    let [rim, last, label, hole] = single ? [87.2, 84.0, 45.0, 19.0] : [LP_R, LP_R - 4.0, 50.0, 3.4]
    for (const under of [false, true]) {
        let q = under ? turned : p
        m.lathe(q, [[0.0, rim], [HALF - 0.25, rim - 0.6], [HALF, rim - 1.2], [HALF, rim - 1.2], [HALF - 0.4, last], [HALF - 0.4, label - 2.0]], true, 160, under ? Skin.VinylUnder : Skin.Vinyl)
        m.lathe(q, [[HALF - 0.4, label], [HALF + 0.1, label - 1.0], [HALF + 0.1, hole]], true, 96, under ? Skin.LabelUnder : Skin.Label)
    }
}
/// The same adapter in its dish at the back, while no single needs it.
export function puck(m: Mesh): void {
    m.lathe(Place.flat(v3(38.0, 0.0, 27.0)), [[0.1, 18.8], [3.6, 18.8], [4.2, 18.4], [4.2, 18.4], [10.2, 10.2], [10.2, 10.2], [10.4, 9.8], [10.4, 3.8], [10.4, 3.8], [3.0, 3.6], [3.0, 0.0]], true, 64, Skin.Alu)
}
/// The adapter that fills the large hole of a single; it stays on the spindle.
export function adapter(m: Mesh): void {
    let p = Place.flat(v3(HUB_X, -SINK, HUB_Z))
    m.lathe(p, [[16.2, 18.6], [19.4, 18.6], [25.0, 10.2], [25.0, 10.2], [25.2, 3.8], [22.0, 3.6]], true, 60, Skin.Alu)
}

/// The arm rest: a flared foot and post, a cradle under the tube with a low lip towards the platter, and the
/// high upright on the outer side. The arm rises over the lip and leaves towards the platter; nothing is in its way.
export function rest(m: Mesh): void {
    let at = v3(ARM_X, 0.0, ARM_Z + REST_Z)
    m.lathe(Place.flat(add(at, v3(-3.0, 0.0, 0.0))), [[0.0, 6.6], [1.5, 6.4], [9.0, 4.6], [10.0, 4.6], [10.0, 3.0], [10.0, 3.0], [29.6 - SINK, 2.8], [29.6 - SINK, 0.0]], true, 28, Skin.Satin)
    let clip = Place.flat(sub(at, v3(0.0, SINK, 0.0)))
    m.block(clip, -6.6, 29.0, -3.2, 7.2, 32.6, 3.2, 0.4, Skin.Satin)
    m.block(clip, -6.6, 32.0, -3.0, -4.2, 34.8, 3.0, 0.4, Skin.Satin)
    m.block(clip, 4.2, 32.0, -2.6, 7.2, 47.0, 2.6, 0.5, Skin.Satin)
    m.block(clip, 4.0, 46.4, -3.6, 8.4, 48.2, 3.6, 0.5, Skin.Satin)
}

/// Where the bearing of the tonearm stands at `yaw` degrees (90 is its rest), and the arm in it, raised by `lift` degrees at the head.
export function yoke_at(yaw: number): Place { return Place.turned(v3(ARM_X, ARM_Y, ARM_Z), yaw, 0.0) }
export function wand_at(yaw: number, lift: number): Place { return Place.turned(v3(ARM_X, ARM_Y, ARM_Z), yaw, lift) }

/// The part of the tonearm that turns but does not tip.
export function yoke(m: Mesh, y: Place): void {
    // the bearing carrier turns with the arm but does not tip: a black body like a roof, with brushed plates on its slopes
    let roof = new Place(y.at, y.ez, y.ex, y.ey)
    m.plate(roof, [[-9.0, 7.6], [9.0, 7.6], [26.0, -10.4], [26.0, -14.0], [-26.0, -14.0], [-26.0, -10.4]], -13.0, 17.0, 0.4, Skin.Satin)
    m.plate(y, [[17.0, -21.0], [38.0, -9.0], [38.0, 9.0], [17.0, 21.0]], -13.0, -6.5, 0.8, Skin.Satin)
    m.block(y, 34.0, -13.0, -11.0, 47.0, -5.0, 11.0, 0.8, Skin.Satin)
    for (const s of [-1.0, 1.0]) {
        // plates on the slope: own x along the arm, own z down the slope
        let [c, d] = [0.6866, 0.7270]
        let slope = new Place(y.put(v3(0.0, 8.4, s * 9.0)), y.ex, y.spin(v3(0.0, c, s * d)), y.spin(v3(0.0, -d, s * c)))
        m.plate(slope, [[-13.4, 0.0], [18.0, 0.0], [18.0, 17.6], [7.0, 17.6], [7.0, 10.0], [-4.3, 10.0], [-4.3, 25.4], [-13.4, 25.4]], 0.0, 1.3, 0.3, Skin.Brushed)
        let pin = new Place(y.put(v3(1.4, -1.4, s * 13.0)), mul(y.ez, s), y.ey, y.ex)
        m.lathe(pin, [[0.0, 4.6], [6.4, 4.6], [7.0, 4.0], [7.0, 1.8], [6.6, 1.6], [6.6, 0.0]], false, 28, Skin.Chrome)
    }
}
/// The part of the tonearm that also tips with the lift.
export function wand(m: Mesh, p: Place): void {
    m.lathe(p, [[-54.0, 0.0], [-54.0, 3.8], [-53.0, 4.6], [-40.0, 4.6]], false, 28, Skin.Gun)
    m.lathe(p, [[-45.0, 0.0], [-45.0, 13.6], [-44.0, 14.6], [-37.0, 14.8], [-37.0, 13.8]], false, 100, Skin.Rubber)
    m.lathe(p, [[-37.2, 13.8], [-36.8, 15.0], [-18.6, 15.0], [-17.4, 14.0], [-17.4, 14.0], [-17.4, 0.0]], false, 64, Skin.Satin)
    m.lathe(p, [[-18.0, 4.3], [-13.0, 4.3]], false, 24, Skin.Gun)
    m.block(p, -13.0, -6.0, -9.2, 13.4, 9.4, 9.2, 0.6, Skin.Satin)
    m.lathe(p.inner(v3(0.0, 9.4, 0.0), 0.0), [[0.0, 4.4], [0.35, 4.4], [0.35, 3.5], [0.6, 3.3], [0.6, 0.0]], true, 28, Skin.Alu)
    // the collar: a long block with sloped shoulders
    let collar = new Place(p.at, p.ez, p.ex, p.ey)
    m.plate(collar, [[-4.6, 9.0], [4.6, 9.0], [9.0, 5.0], [9.0, -9.0], [-9.0, -9.0], [-9.0, 5.0]], 39.0, 52.6, 0.5, Skin.Gun)
    m.lathe(p, [[52.0, 6.2], [56.0, 6.2], [57.4, 4.6], [57.4, 3.0]], false, 28, Skin.Satin)
    // tube, cone, sleeve with its knurled lock knob
    m.lathe(p, [[13.0, TUBE_R], [150.0, TUBE_R], [150.0, 5.0], [151.0, 5.4], [167.0, 6.3], [167.0, 6.3], [167.3, 6.0], [167.6, 6.4], [189.0, 6.8], [189.0, 6.8], [189.0, 0.0]], false, 36, Skin.Gun)
    m.lathe(p.inner(v3(182.0, 5.5, -1.0), 0.0), [[0.0, 2.4], [2.6, 2.4], [2.6, 4.9], [6.0, 5.0], [6.4, 4.6], [6.4, 4.6], [6.4, 0.0]], true, 48, Skin.Rubber)
    // the neck, wider towards the finger lift's far side
    m.plate(p, [[188.6, 11.0], [ARM_L - 6.0, 12.0], [ARM_L - 6.0, -4.0], [188.6, -6.4]], -2.2, 4.4, 0.4, Skin.Satin)
    // the headshell, turned inwards by 27 degrees: plate with a step, two silver screws, the long finger lift
    let h = p.inner(v3(ARM_L - 22.7, 0.0, 0.0), 27.0)
    m.plate(h, [[5.6, 1.4], [25.4, 1.4], [25.4, -21.6], [5.6, -21.6]], 4.0, 6.2, 0.5, Skin.Satin)
    m.plate(h, [[5.2, 1.4], [9.4, 1.4], [9.4, -21.6], [8.4, -50.0], [5.6, -50.0]], 5.6, 7.2, 0.5, Skin.Satin)
    for (const z of [-3.4, -16.6]) {
        m.block(h, 11.8, 6.15, z - 1.5, 23.2, 6.3, z + 1.5, 0.0, Skin.Black)
        let screw = h.inner(v3(15.6, 6.2, z), 35.0)
        m.lathe(screw, [[0.0, 2.9], [2.2, 2.9], [2.6, 2.5], [2.6, 2.5], [2.6, 0.0]], true, 26, Skin.Alu)
        m.block(screw, -2.5, 2.5, -0.35, 2.5, 2.66, 0.35, 0.0, Skin.Black)
    }
    // the cartridge: black mount, bronze body, cream needle holder
    m.block(h, 8.0, -4.5, -18.0, 23.0, 4.0, -2.0, 0.6, Skin.Black)
    m.block(h, 7.0, -12.6, -15.6, 22.0, -4.0, -4.4, 0.6, Skin.Bronze)
    m.plate(h, [[21.6, -16.6], [30.0, -16.0], [30.0, -4.0], [21.6, -3.4]], -14.6, -3.0, 0.8, Skin.Cream)
    m.block(h, 24.0, -15.4, -13.6, 29.6, -14.4, -6.4, 0.2, Skin.Cream)
    m.rod(h, [v3(22.0, -12.0, -10.0), v3(25.7, -17.4, -10.0)], 0.35, 6, Skin.Chrome)
    // the four wires loop from the sleeve to the pins at the cartridge's back
    let skins = [Skin.White, Skin.Red, Skin.Green, Skin.Blue]
    for (let i = 0; i < 4; i++) {
        let k = i
        let [a, b] = [v3(188.0, -1.0 - k * 0.8, -4.0), v3(200.5 + k * 0.6, -5.0 - Math.floor(i / 2) * 4.0, -4.6 - (i % 2) * 3.0)]
        m.rod(p, [a, v3(191.0, 0.5 - k, -10.5 - k * 0.8), v3(196.5, -k, -14.0 - k * 0.6), v3(200.0, -2.5 - k, -11.0 - k * 0.5), b], 0.6, 6, skins[i])
    }
}

/// Place of the needle with the arm at `yaw`, and its distance from the spindle.
export function needle(yaw: number): V3 {
    let p = Place.turned(v3(ARM_X, REC_Y, ARM_Z), yaw, 0.0)
    return p.inner(v3(ARM_L - 22.7, 0.0, 0.0), 27.0).put(v3(25.7, 0.0, -10.0))
}
export function needle_radius(yaw: number): number {
    let d = sub(needle(yaw), v3(HUB_X, REC_Y, HUB_Z))
    return Math.sqrt(dot(d, d))
}
/// The arm's angle that puts the needle `r` millimetres from the spindle.
export function yaw_for(r: number): number {
    let [a, b] = [90.0, 146.0]
    for (let _ = 0; _ < 24; _++) {
        let m = (a + b) * 0.5
        if (needle_radius(m) > r) { a = m } else { b = m }
    }
    return (a + b) * 0.5
}
