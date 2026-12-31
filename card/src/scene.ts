/// Where everything stands in the three views, and what the four designs look like. Numbers only, nothing is drawn here:
/// other KAYATO apps take over exactly these. One is the side of an LP's sleeve; x goes right, y up, z towards the eye.
export type View = 'stand' | 'carousel' | 'flow';
export type Design = 'gold' | 'shop' | 'walnut' | 'acrylic';
export const VIEWS: readonly View[] = ['stand', 'carousel', 'flow'];
export const DESIGNS: readonly Design[] = ['gold', 'shop', 'walnut', 'acrylic'];

/// An arrangement: a design may have a stand of its own. The shelf has one sleeve in front and shows the others' spines.
export type Setting = 'crate' | 'shelf' | 'carousel' | 'flow';
export const setting = (view: View, design: Design): Setting => (view === 'stand' ? (design === 'walnut' ? 'shelf' : 'crate') : view);

/// The eye: how far it is away, how many degrees it looks down, and the point in the middle of the picture. `size` is the
/// sleeve's side as a part of the picture's height, `wide` the most of its width. `seen` counts the sleeves before and behind.
export interface Eye { far: number; down: number; to: [number, number, number]; size: number; wide: number; seen: [number, number] }
export const EYES: Record<Setting, Eye> = {
  crate: { far: 4.4, down: 24, to: [0, 0.47, -0.12], size: 0.6, wide: 0.64, seen: [1, 13] },
  shelf: { far: 3.6, down: 9, to: [0, 0.46, 0], size: 0.56, wide: 0.44, seen: [18, 18] },
  carousel: { far: 2.7, down: 3, to: [0, 0.36, 0], size: 0.6, wide: 0.56, seen: [4, 4] },
  flow: { far: 2.7, down: 3, to: [0, 0.36, 0], size: 0.62, wide: 0.52, seen: [9, 9] },
};
/// Thickness of a sleeve, and of a wall of the crate.
export const THICK = 0.016, WALL = 0.045;
/// The crate inside: half its width, its front and its back, how high the front and the other walls are.
export const CRATE = { half: 0.56, front: 0.24, back: -1.12, low: 0.25, high: 0.4 };
/// The shelf: its front and back edge, how thick the board is, and the ledge that holds the front sleeve.
export const SHELF = { front: 0.36, back: -0.8, thick: 0.13, half: 3, ledge: { half: 0.66, high: 0.06, front: 0.2, back: -0.08 } };
/// The pictures of the rooms, made by tools/stage/render.py for exactly these eyes: how high they are in sleeves, and how much wider.
export const ROOMS: Record<'crate' | 'shelf' | 'stage', { tall: number; ratio: number }> = { crate: { tall: 1.72, ratio: 2.4 }, shelf: { tall: 2.3, ratio: 1.9 }, stage: { tall: 1.95, ratio: 2.2 } };
export const room = (at: Setting): keyof typeof ROOMS => (at === 'crate' || at === 'shelf' ? at : 'stage');
/// Distance of two sleeves in the crate, on the shelf and in the flow; how far those on the ring stand apart, and from its middle.
export const GAP = { crate: 0.074, shelf: 0.034, flow: 0.2, ring: Math.PI / 6, radius: 1.95 };

export interface Spot { x: number; y: number; z: number; turn: number; tilt: number; /** 0 dark to 1 */ light: number; /** 0 gone to 1 */ there: number }
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const smooth = (t: number): number => t * t * (3 - 2 * t);

/// Where a sleeve stands that is `d` places behind the front one. `luck` is its own number from 0 to 1, for nothing stands quite
/// straight. `rush` is the speed of leafing in sleeves a second: what stands behind gives way a little.
export function place(at: Setting, d: number, luck = 0.5, rush = 0): Spot {
  const odd = luck * 2 - 1, far = Math.abs(d), t = clamp(d, -1, 1), near = Math.abs(t);
  if (at === 'carousel') {
    const a = d * GAP.ring;
    return { x: GAP.radius * Math.sin(a), y: 0, z: GAP.radius * (Math.cos(a) - 1), turn: (a * 180) / Math.PI, tilt: 0, light: clamp(1.02 - far * 0.17, 0.3, 1), there: clamp(4.4 - far, 0, 1) };
  }
  if (at === 'flow') {
    const e = smooth(near) * Math.sign(d);
    return { x: e * 0.74 + (d - t) * GAP.flow, y: 0, z: -0.5 * Math.abs(e), turn: -64 * e, tilt: 0, light: clamp(1 - near * 0.16 - Math.max(0, far - 1) * 0.07, 0.3, 1), there: clamp(9 - far, 0, 1) };
  }
  if (at === 'shelf') {
    // drawn out towards the eye, turned, and set on the ledge: held above it until it is past its end
    const e = smooth(near), down = smooth(clamp((near - 0.78) / 0.22, 0, 1));
    return { x: Math.sign(d) * (0.93 * e + Math.max(0, far - 1) * GAP.shelf), y: SHELF.ledge.high * (1 - down) + 0.05 * Math.sin(Math.PI * e), z: 0.05 - 0.25 * e + 0.34 * Math.sin(Math.PI * e) + odd * 0.012 * e, turn: 90 * e, tilt: 7 * (1 - e), light: 1 - 0.12 * e, there: 1 };
  }
  // the crate: the front one leans back a little; pulled over it falls by its own weight, slowly at first
  const over = clamp(-d, 0, 1), fall = over * over * (1.9 - 0.9 * over), back = clamp(d, 0, 1);
  return {
    x: odd * 0.014, y: 0, z: d >= 0 ? -d * GAP.crate : -d * 0.12, turn: odd * 0.9,
    tilt: 9 + odd * 0.5 * back + clamp(rush * 0.35, -3, 3) * back * clamp(1.4 - d * 0.12, 0, 1) - fall * 70, light: d > 0 ? clamp(1 - d * 0.035, 0.45, 1) : 1 - fall * 0.3, there: clamp((1 - over) * 4, 0, 1),
  };
}
/// Where the divider with a letter stands, just before the sleeve at `d`: it falls before that comes to the front.
export const divider = (d: number): Spot => place('crate', d < 0.5 ? (d - 0.5) * 2 : d - 0.5);

/// What a design is made of. Colours as #rrggbb. The light comes from the upper left in all of them.
export interface Look {
  /// Behind everything: the middle of the light, its rim, and its place from above; then the floor from near the wall to the eye.
  wall: [string, string]; lit: number; floor: [string, string];
  /// What stands on the front of the crate, the thin lines, and the light of the room as it falls on the sleeves.
  sign: 'logo' | 'name'; gold: string; tint: string;
  /// Writing and lines on it, the text below, its quieter kind, and the keys.
  mark: string; ink: string; dim: string; key: string; main: [string, string]; on_main: string;
  /// How strongly the floor mirrors, and how dark shadows are.
  mirror: number; shade: number;
}
export const LOOKS: Record<Design, Look> = {
  gold: { wall: ['#47464a', '#161618'], lit: 0.3, floor: ['#1c1c1f', '#0c0c0e'], sign: 'logo', gold: '#ddb866', tint: 'rgba(255, 214, 160, .05)', mark: '#ddb866', ink: '#f2ead8', dim: '#a39d90', key: '#2d2d31', main: ['#e8c67c', '#b98f3c'], on_main: '#17130a', mirror: 0.3, shade: 0.75 },
  shop: { wall: ['#7a6150', '#3a2b22'], lit: 0.25, floor: ['#4a372b', '#2a1e17'], sign: 'name', gold: '#c78f4d', tint: 'rgba(255, 205, 140, .09)', mark: '#4a2c14', ink: '#fbf1e2', dim: '#cdb9a3', key: '#5a4436', main: ['#edc387', '#c78f4d'], on_main: '#2a1808', mirror: 0.16, shade: 0.6 },
  walnut: { wall: ['#f1ebe1', '#cfc3b2'], lit: 0.2, floor: ['#c4b49b', '#cdbfa9'], sign: 'name', gold: '#5a3520', tint: 'rgba(255, 214, 160, .12)', mark: '#e9cfae', ink: '#2c2119', dim: '#574a3c', key: '#efe7da', main: ['#7f5133', '#5a3520'], on_main: '#fff6ea', mirror: 0.14, shade: 0.45 },
  acrylic: { wall: ['#ffffff', '#d5dae1'], lit: 0.35, floor: ['#e9ecf0', '#c3cad3'], sign: 'logo', gold: '#1f262e', tint: 'rgba(225, 238, 255, .08)', mark: '#5a6675', ink: '#1d242c', dim: '#47515d', key: '#ffffff', main: ['#39434f', '#1f262e'], on_main: '#ffffff', mirror: 0.24, shade: 0.32 },
};
/// The dividers of the record shop: paper and letter.
export const CARD = { paper: '#efe6cf', letter: '#3a332a', high: 1.075 };

/// Follows a goal like a thing with weight: quickly, and at the end a little too far.
export function follow(at: number, to: number, speed: number, dt: number): [number, number] {
  const k = 150, c = 21;
  // small steps: a late picture must not throw it about
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = Math.min(left, 1 / 240);
    speed += ((to - at) * k - speed * c) * h;
    at += speed * h;
  }
  return [at, speed];
}
/// A number from 0 to 1 that belongs to a name.
export function luck(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
