/// The patterns of coloured vinyl, painted once by the graphics card; after app/src/vinyl/vinyl.blood of KAYATO.
/// The catalogues have words only ("Red Translucent With White Splatter"), so the pattern is made up after them; each
/// record gets its own, and always the same.
export type LookName = 'plain' | 'marble' | 'splatter' | 'halves' | 'rays' | 'rings' | 'picture';
/// `inks`: red, green, blue from 0 to 255, and how much each hides of what lies behind it. Under drops the first `base`
/// inks are the ground, laid as `under`.
export interface Dye { look: LookName; inks: [number, number, number, number][]; under: LookName; base: number; clear: boolean; seed?: number; faces?: (string | null)[] }
export const LOOKS: LookName[] = ['plain', 'marble', 'splatter', 'halves', 'rays', 'rings'];
export const COLOURS = ['Black', 'White', 'Clear', 'Grey', 'Red', 'Orange', 'Yellow', 'Gold', 'Green', 'Turquoise', 'Blue', 'Purple', 'Pink', 'Brown'] as const;
export const SWATCH: Record<(typeof COLOURS)[number], string> = {
  Black: '#0c0c0d', White: '#eeeeea', Clear: '#9ba0a2', Grey: '#84868a', Red: '#c6161c', Orange: '#f07014', Yellow: '#f6d420', Gold: '#c49634', Green: '#1a8a42', Turquoise: '#1ca8b0', Blue: '#1c54be', Purple: '#64268e', Pink: '#f484b0', Brown: '#603822',
};
/// A small record for the lists, as CSS.
export function sample(d: Dye): string {
  // what can be seen through looks darker on the panel
  const c = d.inks.map(([r, g, b, t]) => `rgb(${[r, g, b].map((x) => Math.round(x * (0.45 + 0.55 * t))).join(' ')})`), n = c.length;
  if (d.look === 'picture' || !n) return 'conic-gradient(#c8452e, #e8b23a, #2b7a4b, #2f62a8, #c8452e)';
  if (d.look === 'halves' || d.look === 'rays') { const k = d.look === 'halves' ? n : n * 3; return `conic-gradient(${Array.from({ length: k }, (_, i) => `${c[i % n]} ${(i * 360) / k}deg ${((i + 1) * 360) / k}deg`).join(',')})`; }
  if (d.look === 'rings') return `radial-gradient(${[...c].reverse().map((x, i) => `${x} ${(i * 70) / n}% ${((i + 1) * 70) / n}%`).join(',')})`;
  if (d.look === 'splatter') return `${Array.from({ length: 26 }, (_, i) => { const r = 24 + 21 * Math.sqrt(((i * 7) % 26) / 26), a = i * 2.39996; return `radial-gradient(circle at ${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%, ${c[d.base + (i % Math.max(1, n - d.base))] ?? c[0]} 0 ${1.2 + (i % 3) * 0.5}%, transparent ${2 + (i % 3) * 0.5}%)`; }).join(',')}, ${c[0]}`;
  return n > 1 ? `radial-gradient(circle at 30% 35%, ${c[1]} 0, transparent 45%), radial-gradient(circle at 70% 72%, ${c[n - 1]} 0, transparent 40%), ${c[0]}` : c[0];
}

export const INK_PX = 1024;
export const INK_GLSL = `
uniform vec4 inks[6];
uniform int look, under, count, base;
uniform float rim;
uniform uint seed;
out vec4 result;
const float TAU = 6.2831853;
float chance(int x, int y, uint s) {
  uint h = s * 0x9E3779B9u ^ uint(x + 100003) * 0xD6E8FEB9u ^ uint(y + 200003) * 0xC2B2AE35u;
  h = (h ^ (h >> 15)) * 0xBF58476Du; h = (h ^ (h >> 13)) * 0x94D049BBu;
  return float((h ^ (h >> 16)) & 0xFFFFFFu) / 16777216.0;
}
float cloud(float x, float y, uint s) {
  int i = int(floor(x)), j = int(floor(y));
  float a = x - floor(x), b = y - floor(y);
  a = a * a * (3.0 - 2.0 * a); b = b * b * (3.0 - 2.0 * b);
  return mix(mix(chance(i, j, s), chance(i + 1, j, s), a), mix(chance(i, j + 1, s), chance(i + 1, j + 1, s), a), b);
}
float clouds(float x, float y, uint s) { return cloud(x, y, s) * 0.5 + cloud(x * 2.1 + 7.0, y * 2.1, s) * 0.27 + cloud(x * 4.3, y * 4.3 + 3.0, s) * 0.15 + cloud(x * 8.9, y * 8.9, s) * 0.08; }
// an ink that hides more also gives more of its colour
vec4 blend(vec4 a, vec4 b, float k) {
  float t = mix(a.w, b.w, k), q = t > 0.001 ? b.w * k / t : k;
  return vec4(mix(a.xyz, b.xyz, q), t);
}
float soft(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
// crumbs of vinyl that were strewn round the label and pressed outwards: each leaves a thin, pale ray behind it and lies
// at its end as a drop
vec2 drops(float turn, float r, int n, float wide_apart, float thick, uint s, int kinds) {
  float a = (turn / TAU + 0.5) * float(n), b = r / wide_apart, best = 0.0, kind = 0.0;
  int i = int(floor(a)), j = int(floor(b));
  for (int dj = -1; dj < 2; dj++) for (int di = -1; di < 2; di++) {
    int p = i + di, q = j + dj, home = (p + n) % n;
    float head = (float(q) + chance(home, q, s + 2u)) * wide_apart;
    if (chance(home, q, s) > 0.12 + 0.50 * (1.0 - soft(52.0, 118.0, head))) continue;
    float size = chance(home, q, s + 3u), wide = thick * (0.35 + 0.65 * size * size), along = r - head;
    float sway = (cloud(r / 16.0, float(home) * 3.0, s + 4u) - 0.5) * 1.6;
    float across = (a - float(p) - chance(home, q, s + 1u)) / float(n) * TAU * r + sway;
    float rough = 0.75 + 0.5 * cloud(across / wide * 1.3 + float(home) * 9.0, along / wide + float(q) * 5.0, s + 6u);
    float d = length(vec2(across / wide, along / (wide * (1.5 + size)))) * rough;
    float k = 1.0 - soft(1.0 - 0.3 / wide, 1.0 + 0.3 / wide, d);
    float t = -along / (wide_apart * (0.45 + 0.5 * chance(home, q, s + 7u)));
    if (t > 0.0 && t < 1.0) {
      float slim = max(0.28, wide * 0.62 * (1.0 - 0.6 * t));
      k = max(k, (1.0 - soft(slim * 0.5, slim * 1.3, abs(across))) * (0.8 - 0.6 * t) * rough);
    }
    if (k > best) { best = min(k, 1.0); kind = floor(chance(home, q, s + 5u) * float(kinds)); }
  }
  return vec2(best, kind);
}
vec4 lay(int how, int n, vec2 at) {
  if (n < 2) return inks[0];
  float r = length(at), turn = atan(at.y, at.x);
  if (how == 1) { // the vinyl flows outwards from the middle when it is pressed
    vec2 p = at / (26.0 + r * 0.22), w = vec2(clouds(p.x + 11.0, p.y + 5.0, seed + 20u), clouds(p.x + 3.0, p.y + 17.0, seed + 21u)) - 0.5;
    float v = clouds(p.x * 1.1 + w.x * 5.0, p.y * 1.1 + w.y * 5.0, seed + 22u), fine = clouds(p.x * 4.0 + w.x * 9.0, p.y * 4.0 + w.y * 9.0, seed + 30u) - 0.5;
    float flow = look == 2 ? (r / rim - 0.66) * 0.42 : 0.0;
    vec4 c = inks[0];
    for (int i = 1; i < n; i++) {
      float x = i == 1 ? v : clouds(p.x * 1.3 + w.y * 4.0 + 31.0 * float(i), p.y * 1.3 - w.x * 4.0, seed + 23u + uint(i));
      // where they flow into each other, no colour stays quite clean
      float dull = 0.50 * (1.0 - soft(0.40, 0.62, clouds(p.x * 2.0 + w.y * 6.0, p.y * 2.0 - w.x * 6.0, seed + 34u)));
      c = blend(c, vec4(mix(inks[i].xyz, inks[0].xyz, dull), inks[i].w), soft(0.42, 0.60, x + fine * 0.16 + flow));
    }
    return c;
  }
  if (how == 3 || how == 4) {
    int parts = how == 3 ? n : n * max(1, 10 / n);
    float sway = (clouds(at.x / 22.0, at.y / 22.0, seed + 70u) - 0.5) * (how == 3 ? 9.0 : 14.0) / max(r, 8.0), a = (turn + sway) / TAU + 1.0 + chance(1, 2, seed);
    float p = (a - floor(a)) * float(parts);
    int i = min(int(p), parts - 1);
    float left = (p - float(i)) * TAU * r / float(parts), run = 0.6 + 1.6 * cloud(at.x / 5.0, at.y / 5.0, seed + 71u);
    return blend(inks[(i + parts - 1) % parts % n], inks[i % n], soft(-run, run, left));
  }
  if (how == 5) {
    vec4 c = inks[0];
    for (int i = 1; i < n; i++) {
      float edge = rim / 3.0 + rim * 0.651 * float(n - i) / float(n);
      float sway = (clouds(cos(turn) * 1.6 + 4.0, sin(turn) * 1.6 + 4.0, seed + 80u + uint(i)) - 0.5) * 34.0 + (clouds(at.x / 9.0, at.y / 9.0, seed + 90u) - 0.5) * 7.0;
      c = blend(c, inks[i], 1.0 - soft(-0.9, 0.9, r - edge - sway));
    }
    return c;
  }
  return inks[0];
}
void main() {
  vec2 at = (gl_FragCoord.xy / ${INK_PX}.0 * 2.0 - 1.0) * rim;
  vec4 c;
  if (look == 2) {
    float r = length(at), turn = atan(at.y, at.x);
    int kinds = count - base;
    c = lay(under, base, at);
    vec2 k = drops(turn, r, 120, 15.0, 0.8, seed + 40u, kinds);
    c = blend(c, inks[base + min(int(k.y), kinds - 1)], k.x);
    k = drops(turn, r, 62, 27.0, 1.5, seed + 50u, kinds);
    c = blend(c, inks[base + min(int(k.y), kinds - 1)], k.x);
    k = drops(turn, r, 22, 40.0, 2.9, seed + 60u, kinds);
    c = blend(c, inks[base + min(int(k.y), kinds - 1)], k.x);
  } else c = lay(look, count, at);
  // the lit picture of the turntable lifts middle tones: this takes it back, so that colours come out as they are named
  vec3 v = pow(max(c.xyz, 0.0), vec3(1.25));
  result = vec4(mix(v / 12.92, pow((v + 0.055) / 1.055, vec3(2.4)), step(0.04045, v)), c.w);
}`;
