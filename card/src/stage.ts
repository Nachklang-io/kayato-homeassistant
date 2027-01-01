/// The turntable on the graphics card: WebGL 2, after app/host/mac/kayato_stage.m and src/tt/stage.blood of KAYATO.
/// While only the record turns, the shadows and everything that rests are taken from the last picture.
import { Mesh, Place, mul, sub, dot, type V3 } from './mesh';
import * as pl from './pl333';
import { Motion, TIP, ease } from './motion';
import { FAR, OVER, SIDE, SUN, eye_up, frame_in, lens, panes, type Frame, type Lens } from './view';
import { STRAIGHT, to_model, type Turned } from './spin';
import { back, underside, without_gap } from './under';
import { INK_GLSL, INK_PX, LOOKS, type Dye } from './ink';
import { ROWS_GLSL, SURFACE_GLSL } from './surface.glsl';

export type Slot = 'badge' | 'label' | 'under' | 'sticker' | 'strip' | 'ink' | 'ink_under' | 'plate' | 'backdrop';
const SLOTS: Slot[] = ['badge', 'label', 'under', 'sticker', 'strip', 'ink', 'ink_under', 'plate', 'backdrop'];
/// Parts of the model as the shader knows them.
const DECK = 0, KNOBS = 1, YOKE = 2, DISC = 3, WAND = 4;

const HEAD = `#version 300 es\nprecision highp float;\nprecision highp int;\n${ROWS_GLSL}\n`;
const PLACED = `uniform vec4 u[ROWS];
uniform int part;
const float MAP_MM = 640.0;
vec4 on_picture(vec3 p) {
  vec3 r = p - u[EYE].xyz;
  float d = dot(r, u[AHEAD].xyz), k = u[EYE].w * u[AHEAD].w, near = 300.0, far = 3000.0;
  return vec4((u[RIGHT].w * d + dot(r, u[RIGHT].xyz) * k) / u[SIZE].x * 2.0 - d, d - (u[UP].w * d - dot(r, u[UP].xyz) * k) / u[SIZE].y * 2.0, 2.0 * (d - near) * far / (far - near) - d, d);
}
vec3 placed(vec3 v) { int i = PARTS + part * 4; return u[i].xyz + u[i + 1].xyz * v.x + u[i + 2].xyz * v.y + u[i + 3].xyz * v.z; }
`;
const CORNER = `${HEAD}${PLACED}
layout(location = 0) in vec4 at; layout(location = 1) in vec3 dir;
out vec3 p; out vec3 n; out vec3 local; flat out int skin;
void main() {
  int k = PARTS + part * 4;
  local = at.xyz; p = placed(local);
  n = u[k + 1].xyz * dir.x + u[k + 2].xyz * dir.y + u[k + 3].xyz * dir.z;
  skin = int(at.w + 0.5);
  gl_Position = on_picture(p);
}`;
const SOLID = `${HEAD}precision highp sampler2D;
${SURFACE_GLSL}
uniform int part;
uniform sampler2D art, under, sticker, strip, ink, ink_under;
in vec3 p; in vec3 n; in vec3 local; flat in int skin;
out vec4 result;
void main() {
  vec3 m = normalize(n), see = normalize(p - u[EYE].xyz);
  // clear vinyl: only what faces the eye, or its far side would count twice
  float hides = 1.0;
  if (part == 3 && u[SUN].w > 1.5 && u[SUN].w < 2.5) {
    if (dot(m, see) > 0.05) { result = vec4(0.0); return; }
    if (skin == Vinyl) hides = stain(ink, local, false).w;
    if (skin == VinylUnder) hides = stain(ink_under, local, true).w;
  }
  float light = reach(p + m * 0.7, hash2(gl_FragCoord.x, gl_FragCoord.y));
  vec3 c = vec3(0.0);
  if (part == 3 && u[MISC].w > 0.5) {
    // smoothed edges do not help inside a surface: on coarse pixels the grooves are the mean of four places
    vec3 px = dFdx(p), py = dFdy(p), lx = dFdx(local), ly = dFdy(local);
    vec2 o[4] = vec2[4](vec2(-0.125, -0.375), vec2(0.375, -0.125), vec2(-0.375, 0.125), vec2(0.125, 0.375));
    for (int i = 0; i < 4; i++) {
      vec3 q = p + px * o[i].x + py * o[i].y;
      c += colour(skin, q, m, normalize(q - u[EYE].xyz), local + lx * o[i].x + ly * o[i].y, light, art, under, sticker, strip, ink, ink_under) * 0.25;
    }
  } else c = colour(skin, p, m, see, local, light, art, under, sticker, strip, ink, ink_under);
  result = vec4(c, hides) * (part == 3 ? u[DISC].w : 1.0);
}`;
const NOTHING = `${HEAD}void main() {}`;
const SHADE = `${HEAD}${PLACED}
layout(location = 0) in vec4 at;
void main() {
  vec3 q = placed(at.xyz) - vec3(210.0, 0.0, 170.0);
  gl_Position = vec4(dot(q, u[SIDE].xyz) / MAP_MM * 2.0, dot(q, u[OVER].xyz) / MAP_MM * 2.0, -dot(q, u[SUN].xyz) / 600.0, 1.0);
}`;
const PANE = `${HEAD}${PLACED}
out vec3 p;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  int k = PANES + part * 4;
  float t = u[k + 1].w * c.y;
  p = u[k].xyz + u[k + 1].xyz * mix(t * u[k + 2].w, u[k].w - t * u[k + 3].w, c.x) + u[k + 2].xyz * t;
  gl_Position = on_picture(p);
}`;
const GLASS = `${HEAD}precision highp sampler2D;
${SURFACE_GLSL}
uniform int part;
uniform sampler2D badge, art, ink;
in vec3 p; out vec4 result;
void main() {
  result = pane(part, p, normalize(p - u[EYE].xyz), badge, art, ink);
  if (backed > 0.0) {
    vec3 see = normalize(p - u[EYE].xyz), own = u[PANES + part * 4 + 3].xyz, m = dot(see, own) > 0.0 ? -own : own;
    float face = max(0.02, -dot(see, m)), x = 1.0 - face;
    vec3 back = behind_it(see + m * (2.0 * face), 0.0) * (backed * (0.11 + 0.89 * x * x * x * x * x));
    result = vec4(result.xyz + back, 1.0 - (1.0 - result.w) * (1.0 - min(0.9, max(back.x, max(back.y, back.z)) * 1.5)));
  }
  if (part == 2) { // smoked blocks where the hinges hold the cover
    vec3 f = p - u[PANES + 8].xyz;
    float s = dot(f, u[PANES + 9].xyz) + 3.0, t = dot(f, u[PANES + 10].xyz), x = min(abs(s - 57.0), abs(s - 357.0)), in_it = edge(12.3, 11.9, x) * edge(24.3, 23.9, t);
    vec3 smoke = vec3(0.012, 0.011, 0.010) + result.xyz * 0.6 + vec3(0.05) * edge(11.2, 11.8, x) + vec3(0.05) * edge(23.2, 23.8, t);
    result = mix(result, vec4(smoke, 0.93), in_it);
  }
}`;
const ALL = `${HEAD}void main() { gl_Position = vec4(vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0, 0.0, 1.0); }`;
const AGAIN = `${HEAD}uniform highp sampler2D lights; out vec4 result; void main() { result = texelFetch(lights, ivec2(gl_FragCoord.xy), 0); }`;
const FINISH = `${HEAD}uniform highp sampler2D lights; out vec4 result;
float tone(float x) {
  float v = max(0.0, x * 1.25), c = min(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 1.0);
  return c < 0.0031308 ? c * 12.92 : 1.055 * pow(c, 0.41666) - 0.055;
}
void main() {
  vec4 c = texelFetch(lights, ivec2(gl_FragCoord.xy), 0);
  if (c.w < 0.002) { result = vec4(0.0); return; }
  vec3 v = c.xyz / c.w;
  float s = sin(gl_FragCoord.x * 127.1 + gl_FragCoord.y * 311.7) * 43758.5453, grain = (s - floor(s) - 0.5) / 255.0;
  float a = min(c.w, 1.0);
  result = vec4(clamp(vec3(tone(v.x), tone(v.y), tone(v.z)) + grain, 0.0, 1.0) * a, a);
}`;

class Program {
  readonly id: WebGLProgram;
  private readonly places = new Map<string, WebGLUniformLocation | null>();
  constructor(private readonly gl: WebGL2RenderingContext, corner: string, colour: string) {
    this.id = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, corner], [gl.FRAGMENT_SHADER, colour]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(this.id, s);
    }
    gl.linkProgram(this.id);
  }
  /// Waits for the compiler; throws with its words when it failed.
  check(): void {
    const gl = this.gl;
    if (gl.getProgramParameter(this.id, gl.LINK_STATUS) || gl.isContextLost()) return;
    throw new Error([gl.getProgramInfoLog(this.id), ...(gl.getAttachedShaders(this.id) ?? []).map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join('\n'));
  }
  at(name: string): WebGLUniformLocation | null {
    if (!this.places.has(name)) this.places.set(name, this.gl.getUniformLocation(this.id, name));
    return this.places.get(name)!;
  }
}
interface Part { buffer: WebGLBuffer; way: WebGLVertexArrayObject; corners: number }
interface Field { fbo: WebGLFramebuffer; texture: WebGLTexture }

/// The turntable turned in space: its picture in pixels, the eye, and how it lies in the room.
export interface Space { w: number; h: number; res: number; lens: Lens; turn: Turned }
export interface StageOptions { samples: number; map: number }

export class Stage {
  readonly gl: WebGL2RenderingContext;
  private readonly solid: Program;
  private readonly mask: Program;
  private readonly shade: Program;
  private readonly glass: Program;
  private readonly again: Program;
  private readonly finish: Program;
  private readonly parts: (Part | null)[] = [null, null, null, null, null];
  private readonly art = new Map<Slot, WebGLTexture>();
  private readonly empty: WebGLVertexArrayObject;
  private readonly map: { fbo: WebGLFramebuffer; texture: WebGLTexture; soft: WebGLSampler; raw: WebGLSampler };
  private many: { fbo: WebGLFramebuffer; colour: WebGLRenderbuffer; depth: WebGLRenderbuffer } | null = null;
  private light: Field | null = null;
  private keep: Field | null = null;
  private size = [0, 0];
  private was: Float32Array | null = null;
  private kept = false;
  private lie: Turned = STRAIGHT;
  /// How strongly the picture behind the turntable is mirrored; 0 without one.
  private backed = 0;
  private changed = true;
  /// How the record is coloured: 0 black, 1 in a colour, 2 one can look through it, 3 a picture.
  private stained = 0;
  private painter: Program | null = null;
  private knobs = '';
  private there = 0;
  /// The body as one sees it from above, and all round.
  private bodies: Float32Array[] = [];
  private round = false;
  private readonly samples: number;
  private readonly aniso: EXT_texture_filter_anisotropic | null;

  constructor(readonly canvas: HTMLCanvasElement, private readonly options: StageOptions) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL 2');
    this.gl = gl;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('EXT_color_buffer_float');
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const most = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null;
    this.samples = Math.min(options.samples, most?.[0] ?? 0);
    this.solid = new Program(gl, CORNER, SOLID);
    this.mask = new Program(gl, CORNER, NOTHING);
    this.shade = new Program(gl, SHADE, NOTHING);
    this.glass = new Program(gl, PANE, GLASS);
    this.again = new Program(gl, ALL, AGAIN);
    this.finish = new Program(gl, ALL, FINISH);
    for (const p of [this.solid, this.mask, this.shade, this.glass, this.again, this.finish]) p.check();
    this.empty = gl.createVertexArray()!;
    const texture = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, options.map, options.map);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const sampler = (filter: number, compare: boolean): WebGLSampler => {
      const s = gl.createSampler()!;
      gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, filter);
      gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, filter);
      gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (compare) { gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
      return s;
    };
    this.map = { fbo, texture, soft: sampler(gl.LINEAR, true), raw: sampler(gl.NEAREST, false) };
    const grey = new ImageData(new Uint8ClampedArray([70, 12, 12, 255]), 1, 1);
    for (const s of SLOTS) this.picture(s, grey);
    const deck = new Mesh(), yoke = new Mesh(), wand = new Mesh(), o = Place.flat([0, 0, 0]);
    pl.body(deck);
    pl.platter(deck);
    pl.yoke(yoke, o);
    pl.wand(wand, o);
    const all = new Mesh();
    underside(all);
    back(all);
    this.bodies = [deck.packed(), new Float32Array([...without_gap(deck.packed()), ...all.packed()])];
    this.give(DECK, this.bodies[0]);
    this.give(YOKE, yoke);
    this.give(WAND, wand);
  }

  private give(ix: number, mesh: Mesh | Float32Array): void {
    const gl = this.gl, data = mesh instanceof Mesh ? mesh.packed() : mesh;
    let part = this.parts[ix];
    if (!part) {
      part = this.parts[ix] = { buffer: gl.createBuffer()!, way: gl.createVertexArray()!, corners: 0 };
      gl.bindVertexArray(part.way);
      gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 16);
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, ix === KNOBS ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    part.corners = data.length / 8;
    this.changed = true;
  }

  /// Lays a picture on the model.
  picture(slot: Slot, from: ImageBitmap | HTMLCanvasElement | ImageData): void {
    const gl = this.gl, old = this.art.get(slot), t = gl.createTexture()!;
    if (old && ![...this.art].some(([s, o]) => s !== slot && o === old)) gl.deleteTexture(old);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, from as TexImageSource);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.finer();
    this.art.set(slot, t);
    this.changed = true;
  }
  /// What stands behind the turntable, to be mirrored in it; null for nothing.
  backdrop(from: HTMLCanvasElement | null): void { this.backed = from ? 1.6 : 0; if (from) this.picture('backdrop', from); this.changed = true; }
  private finer(): void {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  /// Paints the vinyl; without a colour it is black. The pictures of a picture disc come as pictures for `ink` and `ink_under`.
  dye(d: Dye | null, rim: number): void {
    this.changed = true;
    this.stained = !d ? 0 : d.look === 'picture' ? 3 : d.clear ? 2 : 1;
    if (!d || d.look === 'picture' || !d.inks.length) return;
    const gl = this.gl, t = gl.createTexture()!, fbo = gl.createFramebuffer()!, p = this.painter ??= new Program(gl, ALL, `${HEAD}${INK_GLSL}`);
    p.check();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(INK_PX) + 1, gl.SRGB8_ALPHA8, INK_PX, INK_PX);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, INK_PX, INK_PX);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(p.id);
    gl.uniform4fv(p.at('inks'), new Float32Array(24).map((_, i) => { const v = d.inks[i >> 2]?.[i % 4] ?? 0; return i % 4 === 3 ? v : v / 255; }));
    gl.uniform1i(p.at('look'), LOOKS.indexOf(d.look));
    gl.uniform1i(p.at('under'), LOOKS.indexOf(d.under));
    gl.uniform1i(p.at('count'), d.inks.length);
    gl.uniform1i(p.at('base'), d.base);
    gl.uniform1ui(p.at('seed'), d.seed ?? 1);
    gl.uniform1f(p.at('rim'), rim);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteFramebuffer(fbo);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.finer();
    // through the vinyl both sides have the same colours
    for (const s of ['ink', 'ink_under'] as const) { const old = this.art.get(s); if (old && old !== this.art.get(s === 'ink' ? 'ink_under' : 'ink')) gl.deleteTexture(old); }
    this.art.set('ink', t);
    this.art.set('ink_under', t);
  }

  private field(w: number, h: number): Field {
    const gl = this.gl, texture = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { fbo, texture };
  }
  private fit(w: number, h: number): void {
    if (this.size[0] === w && this.size[1] === h) return;
    const gl = this.gl;
    this.canvas.width = w;
    this.canvas.height = h;
    this.size = [w, h];
    for (const f of [this.light, this.keep]) if (f) { gl.deleteFramebuffer(f.fbo); gl.deleteTexture(f.texture); }
    if (this.many) { gl.deleteFramebuffer(this.many.fbo); gl.deleteRenderbuffer(this.many.colour); gl.deleteRenderbuffer(this.many.depth); }
    this.light = this.field(w, h);
    this.keep = this.field(w, h);
    const fbo = gl.createFramebuffer()!, colour = gl.createRenderbuffer()!, depth = gl.createRenderbuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.bindRenderbuffer(gl.RENDERBUFFER, colour);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA16F, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    this.many = { fbo, colour, depth };
    this.changed = true;
  }

  /// The rows of numbers that the shader reads; surface.glsl.ts names them.
  private look(m: Motion, f: Frame, coarse: boolean, space: Space | null): Float32Array {
    const rows: number[] = [], row = (v: V3, w: number): void => { rows.push(v[0], v[1], v[2], w); };
    const l = space?.lens ?? lens(eye_up(m.lid), f), lie = space?.turn ?? STRAIGHT, [outer, inner] = m.grooves(), r = pl.needle_radius(m.yaw);
    row(l.eye, FAR);
    row(l.right, l.cx);
    row(l.up, l.cy);
    row(l.ahead, l.k);
    rows.push(Math.round(f.w * f.res), Math.round(f.h * f.res), m.spin, 0);
    row(to_model(lie, SUN), this.stained);
    rows.push(0.0085, 0.0085, 0.0085, 1);
    // the groove under the raised needle
    const over = m.record !== 0 && m.act === 'none' && r < outer + 2 && r > inner - 4, d = sub(pl.needle(m.yaw), [pl.HUB_X, 0, pl.HUB_Z]);
    const cuts = m.starts.slice(0, 32);
    rows.push(r, Math.atan2(d[2], d[0]), over ? Math.min(1, Math.max(0, (m.lift - 0.15) * 3)) : 0, cuts.length);
    const [at, all] = m.disc();
    rows.push(outer, cuts.length ? m.radius_at(m.long) - 0.4 : inner, m.record === 17 ? 45 : 50, m.record ? all : 0);
    row(to_model(lie, SIDE), 0);
    row(to_model(lie, OVER), 0);
    const o = Place.flat([0, 0, 0]);
    for (const p of [o, o, pl.yoke_at(m.yaw), at, pl.wand_at(m.yaw, m.lift * TIP)]) for (const v of [p.at, p.ex, p.ey, p.ez]) row(v, 0);
    for (const p of panes(pl.LID_OPEN * ease(m.lid))) { row(p.at, p.long); row(p.u, p.wide); row(p.w, p.first); row(p.n, p.last); }
    for (let i = 0; i < 32; i++) rows.push(m.radius_at(cuts[i] ?? 0));
    rows.push(m.record && m.act === 'none' ? 1 : 0, m.record === 17 ? 87.2 : pl.LP_R, m.back ? 1 : 0, coarse ? 1 : 0);
    return new Float32Array(rows);
  }
  /// True while the record turns and nothing else has moved so far that it shows. The arm creeps on all the time: a tenth
  /// of a millimetre at the needle is let go.
  private same(rows: Float32Array): boolean {
    const was = this.was;
    if (was) {
      let same = true;
      for (let i = 0; i < rows.length && same; i++) {
        const row = i >> 2, first = 11 + DISC * 4;
        if (i === 18 || i === 19 || row === 7) continue; // turn and time, the groove under the raised needle
        if (row >= first + 1 && row <= first + 3 && row !== first + 2) continue; // a round record looks the same however it is turned
        const arm = row >= 11 && row < 31, slack = arm ? (row % 4 === 3 ? 0.05 : 0.0004) : 0;
        if (Math.abs(rows[i] - was[i]) > slack) same = false;
      }
      if (same) return true;
    }
    this.was = rows;
    return false;
  }

  private use(p: Program, rows: Float32Array | null): void {
    this.gl.useProgram(p.id);
    if (rows) this.gl.uniform4fv(p.at('u'), rows);
    if (p.at('room_of')) this.gl.uniformMatrix3fv(p.at('room_of'), false, this.lie.flat());
  }
  private bind(p: Program, name: string, unit: number, t: WebGLTexture, sampler: WebGLSampler | null = null): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.bindSampler(unit, sampler);
    gl.uniform1i(p.at(name), unit);
  }
  private part(p: Program, ix: number): void {
    const gl = this.gl, m = this.parts[ix];
    if (!m) return;
    gl.uniform1i(p.at('part'), ix);
    gl.bindVertexArray(m.way);
    gl.drawArrays(gl.TRIANGLES, 0, m.corners);
  }
  private surfaces(rows: Float32Array, label: WebGLTexture, under: WebGLTexture, ink: WebGLTexture, ink_under: WebGLTexture): void {
    this.use(this.solid, rows);
    this.maps(this.solid);
    this.bind(this.solid, 'art', 2, label);
    this.bind(this.solid, 'under', 3, under);
    this.bind(this.solid, 'sticker', 4, this.art.get('sticker')!);
    this.bind(this.solid, 'strip', 5, this.art.get('strip')!);
    this.bind(this.solid, 'ink', 6, ink);
    this.bind(this.solid, 'ink_under', 7, ink_under);
    this.bind(this.solid, 'plate', 8, this.art.get('plate')!);
    this.behind(this.solid, 9);
  }
  private behind(p: Program, unit: number): void { this.bind(p, 'backdrop', unit, this.art.get('backdrop')!); this.gl.uniform1f(p.at('backed'), this.backed); }
  private maps(p: Program): void {
    this.bind(p, 'map', 0, this.map.texture, this.map.soft);
    this.bind(p, 'raw_map', 1, this.map.texture, this.map.raw);
  }
  private begin(): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.many!.fbo);
    gl.viewport(0, 0, this.size[0], this.size[1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  private end(to: Field): void {
    const gl = this.gl, [w, h] = this.size;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.many!.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.many!.fbo);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
  }

  /// Draws the turntable as `m` says, `high` points high at `res` pixels a point; or turned in `space`.
  draw(m: Motion, high: number, res: number, space: Space | null = null): void {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    const f = space ? { w: space.w, h: space.h, edge: 0, res: space.res } : frame_in(m.lid, high, res);
    res = f.res;
    this.lie = space?.turn ?? STRAIGHT;
    if (this.round !== !!space) { this.round = !!space; this.give(DECK, this.bodies[space ? 1 : 0]); }
    // while a page is laid out the card may be next to nothing
    this.fit(Math.max(1, Math.round(f.w * res)), Math.max(1, Math.round(f.h * res)));
    const knobs = JSON.stringify([m.knobs, m.record === 17]);
    if (knobs !== this.knobs) {
      this.knobs = knobs;
      const k = new Mesh();
      pl.controls(k, m.knobs);
      if (m.record === 17) pl.adapter(k); else pl.puck(k);
      this.give(KNOBS, k);
    }
    if (m.record && m.record !== this.there) {
      this.there = m.record;
      const d = new Mesh();
      pl.disc(d, Place.flat([0, 0, 0]), m.record);
      this.give(DISC, d);
    }
    const rows = this.look(m, f, (space ? space.lens.k / pl.PT : res) < 1.6 && this.options.samples > 2, space), shows = rows[35], still = this.same(rows) && !this.changed;
    this.changed = false;
    const label = this.art.get(m.back ? 'under' : 'label')!, under = this.art.get(m.back ? 'label' : 'under')!;
    const ink = this.art.get(m.back ? 'ink_under' : 'ink')!, ink_under = this.art.get(m.back ? 'ink' : 'ink_under')!;

    if (!still) {
      this.kept = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.map.fbo);
      gl.viewport(0, 0, this.options.map, this.options.map);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.use(this.shade, rows);
      for (let i = 0; i < 5; i++) if (!(i === DISC && shows < 0.5)) this.part(this.shade, i);
    } else if (!this.kept) { // it stood still once: from now on it pays
      this.begin();
      this.surfaces(rows, label, under, ink, ink_under);
      this.part(this.solid, DECK);
      this.part(this.solid, KNOBS);
      this.end(this.keep!);
      this.kept = true;
    }

    this.begin();
    if (this.kept) {
      gl.disable(gl.DEPTH_TEST);
      this.use(this.again, null);
      this.bind(this.again, 'lights', 0, this.keep!.texture);
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // where the body stands in front of something, it still hides it
      gl.enable(gl.DEPTH_TEST);
      gl.colorMask(false, false, false, false);
      this.use(this.mask, rows);
      this.part(this.mask, DECK);
      this.part(this.mask, KNOBS);
      gl.colorMask(true, true, true, true);
    }
    this.surfaces(rows, label, under, ink, ink_under);
    if (!this.kept) { this.part(this.solid, DECK); this.part(this.solid, KNOBS); }
    this.part(this.solid, YOKE);
    this.part(this.solid, WAND);
    // the record comes last: it may be half clear
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (shows > 0) {
      if (shows < 1 || this.stained === 2) gl.enable(gl.BLEND);
      this.part(this.solid, DISC);
    }
    // the cover's panes, the farthest from the eye first
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    this.use(this.glass, rows);
    this.maps(this.glass);
    this.bind(this.glass, 'badge', 2, this.art.get('badge')!);
    this.bind(this.glass, 'art', 3, label);
    this.bind(this.glass, 'ink', 4, ink);
    this.behind(this.glass, 5);
    gl.bindVertexArray(this.empty);
    const eye: V3 = [rows[0], rows[1], rows[2]], ahead: V3 = [rows[12], rows[13], rows[14]];
    const order = panes(pl.LID_OPEN * ease(m.lid)).map((p, i) => ({ i, far: dot(sub([0, 1, 2].map((j) => p.at[j] + mul(p.u, p.long / 2)[j] + mul(p.w, p.wide / 2)[j]) as V3, eye), ahead) }));
    order.sort((a, b) => b.far - a.far);
    for (const { i } of order) { gl.uniform1i(this.glass.at('part'), i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.depthMask(true);
    this.end(this.light!);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.size[0], this.size[1]);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.use(this.finish, null);
    this.bind(this.finish, 'lights', 0, this.light!.texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  close(): void { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
