// Written by tools/shader.py from assets/turntable.metal of KAYATO. Do not edit by hand.
export const ROWS_GLSL = `#define EYE 0
#define RIGHT 1
#define UP 2
#define AHEAD 3
#define SIZE 4
#define SUN 5
#define PAINT 6
#define AIM 7
#define DISC 8
#define SIDE 9
#define OVER 10
#define PARTS 11
#define PANES 31
#define CUTS 51
#define MISC 59
#define ROWS 60`;
export const SURFACE_GLSL = `uniform vec4 u[ROWS];
uniform mat3 room_of;
uniform sampler2D plate;
uniform sampler2D backdrop;
uniform float backed;
vec3 behind_it(vec3 to, float soft) {
  vec3 d = room_of * to;
  return textureLod(backdrop, vec2(0.5 + 0.48 * d.x, 0.5 - 0.48 * d.y), 1.0 + soft * 8.0).xyz;
}
uniform highp sampler2D raw_map;
uniform highp sampler2DShadow map;
vec4 look_up(sampler2D t, vec2 uv) { return texture(t, uv); }
float behind(vec2 uv, float z) { return textureLod(map, vec3(uv, z), 0.0); }
float depth_at(vec2 uv) { return textureLod(raw_map, uv, 0.0).x; }
const float WIDE = 420.0, DEEP = 340.0, HUB_X = 169.0, HUB_Z = 154.0, STRIP = 26.5, STRIP_Y = -1.2, ARM_X = 360.0, ARM_Z = 63.0, STICK_Z = 68.0;
const float PT = 1140.0 / 420.0, REC = 13.8;
const float MAP_MM = 640.0; 
const int Plinth = 0;
const int Black = 1;
const int Satin = 2;
const int Gloss = 3;
const int Alu = 4;
const int Brushed = 5;
const int Chrome = 6;
const int Mat = 7;
const int Vinyl = 8;
const int Label = 9;
const int Sticker = 10;
const int Cream = 11;
const int Rubber = 12;
const int Strip = 13;
const int Gun = 14;
const int Gold = 15;
const int Bronze = 16;
const int White = 17;
const int Red = 18;
const int Green = 19;
const int Blue = 20;
const int VinylUnder = 21;
const int LabelUnder = 22;
const int Gap = 23;
float hash2(float x, float y) { float v = sin(x * 127.1 + y * 311.7) * 43758.5453; return v - floor(v); }
float edge(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec3 room(vec3 d, float soft) {
    d = room_of * d;
    float y = d.y;
    float wall = 0.030 + 0.045 * max(0.0, y) + 0.05 * edge(-0.25 - soft, 0.1 + soft, y) * edge(0.5 + soft, 0.0 - soft * 0.5, y);
    float e = 0.012 + soft * 0.42;
    float big = edge(0.93 - e, 0.93 + e * 0.5, dot(d, vec3(-0.421, 0.822, 0.391)));
    float slim = edge(0.965 - e * 0.8, 0.965 + e * 0.4, dot(d, vec3(0.60, 0.70, -0.387)));
    float bar = edge(0.045 + e, 0.02, abs(dot(d, vec3(0.0, 0.707, 0.707)) - 0.20)) * edge(-0.2, 0.3, y);
    float k = 1.0 / (1.0 + soft * 2.2);
    vec3 q = d - vec3(-0.421, 0.822, 0.391) * dot(d, vec3(-0.421, 0.822, 0.391));
    float cross_bar = 1.0 - 0.75 * edge(0.05, 0.0, soft) * max(edge(0.014, 0.008, abs(q.x)), edge(0.014, 0.008, abs(q.z)));
    return vec3(1.0, 0.985, 0.95) * (wall + big * 2.3 * k * cross_bar + bar * 0.35 * k) + vec3(0.86, 0.93, 1.0) * (slim * 1.3 * k);
}
float windows(vec3 d) {
    d = room_of * d;
    float s = d.x;
    return edge(0.5, 0.2, abs(d.y)) * (edge(-0.72, -0.66, s) * edge(-0.46, -0.52, s) + 0.8 * edge(0.30, 0.34, s) * edge(0.52, 0.47, s) + 0.35 * edge(-0.16, -0.10, s) * edge(0.05, 0.0, s));
}
const vec2 SPOT8[8] = vec2[8](vec2(0.250000, 0.000000), vec2(-0.319290, 0.292496), vec2(0.048872, -0.556877), vec2(0.402445, 0.524917), vec2(-0.738535, -0.130636), vec2(0.699604, -0.445032), vec2(-0.234003, 0.870484), vec2(-0.446273, -0.859268));
const vec2 SPOT20[20] = vec2[20](vec2(0.158114, 0.000000), vec2(-0.201937, 0.184991), vec2(0.030909, -0.352200), vec2(0.254528, 0.331987), vec2(-0.467091, -0.082621), vec2(0.442469, -0.281463), vec2(-0.147996, 0.550543), vec2(-0.282248, -0.543449), vec2(0.612363, 0.223633), vec2(-0.637061, 0.262971), vec2(0.307104, -0.656268), vec2(0.226945, 0.723530), vec2(-0.684011, -0.396396), vec2(0.802421, -0.176412), vec2(-0.489703, 0.696557), vec2(-0.113136, -0.873041), vec2(0.694529, 0.585345), vec2(-0.934615, 0.038653), vec2(0.681727, -0.678416), vec2(-0.045606, 0.986367));
float reach(vec3 p, float grain) {
    vec3 q = p - vec3(WIDE * 0.5, 0.0, DEEP * 0.5);
    vec2 at = vec2(dot(q, u[SIDE].xyz), dot(q, u[OVER].xyz)) / MAP_MM + 0.5;
    float z = 0.5 - dot(q, u[SUN].xyz) / 1200.0;
    if (at.x < 0.01 || at.y < 0.01 || at.x > 0.99 || at.y > 0.99) return 1.0;
    float a = grain * 6.2831853, near = 0.0, n = 0.0;
    vec2 ax = vec2(cos(a), sin(a)), ay = vec2(-ax.y, ax.x);
    for (int i = 0; i < 8; i++) {
        vec2 o = SPOT8[i];
        float d = depth_at(at + (ax * o.x + ay * o.y) * (9.0 / MAP_MM));
        if (d < z - 0.0012) { near += d; n += 1.0; }
    }
    if (n < 0.5) return 1.0;
    float wide = clamp((z - near / n) * 1200.0 * 0.075, 0.7, 9.0) / MAP_MM, sum = 0.0;
    for (int i = 0; i < 20; i++) {
        vec2 o = SPOT20[i];
        sum += behind(at + (ax * o.x + ay * o.y) * wide, z - 0.0009);
    }
    return sum / 20.0;
}
struct Face { vec3 base; vec3 extra; float soft; };
vec3 label_print(sampler2D art, vec3 local, float radius, bool under) {
    vec2 uv = vec2(local.x, under ? -local.z : local.z) / (2.0 * radius) + 0.5;
    return look_up(art, uv).xyz * 0.62;
}
float groove_gap(float r) { 
    float g = 1.0;
    if (r > u[DISC].x || r < u[DISC].y) g = 0.16;
    int n = int(u[AIM].w);
    for (int i = 1; i < n; i++) { float at = u[CUTS + i / 4][i % 4]; g = min(g, 0.16 + 0.84 * edge(0.25, 0.55, abs(r - at - 0.25))); }
    return g;
}
vec4 stain(sampler2D ink, vec3 local, bool under) {
    vec4 c = look_up(ink, vec2(local.x, under ? -local.z : local.z) / (2.0 * u[MISC].y) + 0.5);
    float bright = 0.42 - 0.10 * min(c.x, min(c.y, c.z)); 
    return vec4(c.xyz * bright, u[SUN].w > 1.5 && u[SUN].w < 2.5 ? c.w : 1.0);
}
vec3 around(vec3 o, vec3 d, float soft, sampler2D art, sampler2D ink) {
    vec3 far = room(d, soft);
    float best = 1.0e6;
    vec3 c = far;
    vec2 q = vec2(o.x - HUB_X, o.z - HUB_Z), e = vec2(d.x, d.z);
    float a = dot(e, e), b = dot(q, e), k = dot(q, q) - 152.0 * 152.0, det = b * b - a * k;
    if (det > 0.0 && a > 1.0e-5 && k > 0.0) {
        float t = (-b - sqrt(det)) / a, y = o.y + d.y * t;
        if (t > 0.5 && y > 0.0 && y < 8.8) {
            vec2 n = (q + e * t) / 152.0;
            vec3 m = vec3(n.x, 0.0, n.y), r = d - m * (2.0 * dot(d, m));
            best = t; c = room(r, 0.05) * 0.7 + vec3(1.0, 1.0, 1.0) * (0.06 + 0.5 * windows(r));
        }
    }
    if (d.y < -0.01) {
        float t = (REC - o.y) / d.y;
        vec2 h = q + e * t;
        float r = length(h);
        if (t > 0.5 && t < best && r < 152.0) {
            best = t;
            if (u[MISC].x > 0.5 && r < u[DISC].z) {
                float s = sin(u[SIZE].z), w = cos(u[SIZE].z);
                c = label_print(art, vec3(h.x * w + h.y * s, 0.0, h.y * w - h.x * s), u[DISC].z, false) * 0.7;
            } else if (u[MISC].x > 0.5 && r < u[MISC].y && u[SUN].w > 0.5) {
                float s = sin(u[SIZE].z), w = cos(u[SIZE].z);
                vec4 v = stain(ink, vec3(h.x * w + h.y * s, 0.0, h.y * w - h.x * s), false);
                c = v.xyz * (0.75 * v.w);
            } else if (u[MISC].x > 0.5 && r < u[MISC].y) c = vec3(1.0, 1.0, 1.0) * (0.010 + 0.03 * edge(0.96, 1.0, abs(dot(h / r, normalize(vec2(-0.42, 0.39))))));
            else c = vec3(1.0, 1.0, 1.0) * (r > 146.0 ? 0.30 : 0.016);
        }
        t = -o.y / d.y;
        vec3 g = o + d * t;
        if (t > 0.5 && t < best && g.x > 0.0 && g.x < WIDE && g.z > 0.0 && g.z < DEEP) c = u[PAINT].xyz * 0.9 + vec3(1.0, 1.0, 1.0) * 0.012;
    }
    return mix(c, far, clamp(soft * 1.6, 0.0, 1.0));
}
float passages(float turn, float r, float n, float wide) {
    float a = (turn / 6.2831853 + 1.0) * n, b = r / wide;
    float i = floor(a), j = floor(b), s = a - i, t = b - j;
    float i0 = i - n * floor(i / n), i1 = i + 1.0 - n * floor((i + 1.0) / n);
    s = s * s * (3.0 - 2.0 * s); t = t * t * (3.0 - 2.0 * t);
    float low = hash2(i0, j) * (1.0 - s) + hash2(i1, j) * s, high = hash2(i0, j + 1.0) * (1.0 - s) + hash2(i1, j + 1.0) * s;
    return low * (1.0 - t) + high * t;
}
float groove_line(float r, float wide, float px) { return sin(r / wide * 6.2831853) * edge(0.48, 0.30, px / wide); }
float ring_tone(float x, float seed) {
    float i = floor(x), t = x - i;
    t = t * t * (3.0 - 2.0 * t);
    return hash2(i, seed) * (1.0 - t) + hash2(i + 1.0, seed) * t;
}
vec3 colour(int skin, vec3 p, vec3 n, vec3 see, vec3 local, float light, sampler2D art, sampler2D under, sampler2D sticker, sampler2D strip, sampler2D ink, sampler2D ink_under) {
    vec3 base = vec3(0.0085, 0.0085, 0.0085), extra = vec3(0.0, 0.0, 0.0);
    float metal = 0.0, soft = 0.3, dark = 1.0;
    switch (skin) {
        case Plinth: base = u[PAINT].xyz * (1.0 + 0.25 * (hash2(floor(p.x * 5.0), floor(p.z * 5.0)) - 0.5)); soft = 0.22; break;
        case Black: base = vec3(0.006, 0.006, 0.006); soft = 0.55; break;
        case Satin: base = vec3(0.013, 0.013, 0.013); break;
        case Gloss: base = vec3(0.008, 0.008, 0.008); soft = 0.1; break;
        case Alu: base = vec3(0.76, 0.77, 0.78); metal = 1.0; soft = 0.13; break;
        case Brushed: base = vec3(0.60, 0.61, 0.62); metal = 1.0; soft = 0.34; break;
        case Chrome: base = vec3(0.84, 0.85, 0.87); metal = 1.0; soft = 0.02; break;
        case Mat: base = vec3(0.0095, 0.0095, 0.0095); soft = 0.62; break;
        case Vinyl: case VinylUnder: base = vec3(0.0042, 0.0042, 0.0045); soft = 0.03; break;
        case Label: case LabelUnder: soft = 0.45; break;
        case Sticker: base = vec3(0.040, 0.041, 0.043); soft = 0.4; break;
        case Cream: base = vec3(0.46, 0.44, 0.35); soft = 0.35; break;
        case Rubber: base = vec3(0.011, 0.011, 0.011) * (0.5 + hash2(floor(atan(n.y, n.z) * 34.0), 3.0)); soft = 0.45; break;
        case Strip: base = u[PAINT].xyz * 1.05; soft = 0.34; break;
        case Gun: base = vec3(0.070, 0.072, 0.075); metal = 0.7; break;
        case Gold: base = vec3(0.40, 0.27, 0.09); metal = 0.3; soft = 0.4; break;
        case Bronze: base = vec3(0.115, 0.062, 0.036); metal = 0.2; soft = 0.35; break;
        case White: base = vec3(0.36, 0.36, 0.36); soft = 0.4; break;
        case Red: base = vec3(0.26, 0.02, 0.02); soft = 0.4; break;
        case Green: base = vec3(0.03, 0.15, 0.04); soft = 0.4; break;
        case Blue: base = vec3(0.02, 0.05, 0.20); soft = 0.4; break;
        case Gap: return vec3(0.001, 0.001, 0.001);
        default: break;
    }
    if (skin == Mat) {
        vec3 d = vec3(p.x - HUB_X, 0.0, p.z - HUB_Z);
        float r = length(d);
        const float ribs[8] = float[8](140.0, 135.5, 124.0, 111.0, 97.0, 80.0, 66.0, 54.0);
        for (int i = 0; i < 8; i++) { float w = r - ribs[i]; if (abs(w) < 1.6) n = normalize(n + d / r * (-w * 0.75 * (1.0 - abs(w) / 1.6))); }
        base *= 0.85 + 0.3 * hash2(floor(p.x * 4.0), floor(p.z * 4.0));
    }
    if (skin == Vinyl || skin == VinylUnder) {
        float r = length(vec2(local.x, local.z));
        vec3 ex = u[PARTS + 3 * 4 + 1].xyz, ez = u[PARTS + 3 * 4 + 3].xyz;
        vec3 outward = (ex * local.x + ez * local.z) / max(r, 0.01), round = normalize(cross(outward, n));
        if (r < u[DISC].x + 3.6 && r > u[DISC].z) {
            float turn = atan(local.z, local.x);
            n = normalize(n + round * (0.018 * sin(turn * 2.0 + 1.0) + 0.008 * sin(turn * 3.0)) + outward * (0.008 * sin(turn + 2.0)));
            vec3 far = p - u[EYE].xyz;
            float across = dot(outward, see), px = length(far) / (u[EYE].w * u[AHEAD].w * sqrt(max(0.04, 1.0 - across * across)));
            float fine = edge(0.46, 0.30, px / 0.72);
            float lines = groove_line(r, 0.36, px) + groove_line(r, 0.72, px) + (1.5 - 1.2 * fine) * groove_line(r, 1.2, px);
            float quiet = ring_tone(r * 0.21, 5.0), song = ring_tone(r * 1.8, 1.0) - 0.5;
            float loud = 0.62 * (0.80 + 0.40 * quiet) * (1.0 + 0.22 * song) * (1.0 + 0.20 * lines);
            float cut = 0.78 + 0.44 * passages(turn, r, 9.0, 2.6);
            float gap = groove_gap(r + 0.4 * sin(turn));
            vec3 h1 = normalize(u[SUN].xyz - see), h2 = normalize((vec3(0.60, 0.70, -0.387) * room_of) - see);
            float t1 = dot(h1, round) + 0.022 * song, t2 = dot(h2, round) - 0.018 * song;
            float fan1 = exp(-t1 * t1 * 150.0) * 0.17 + exp(-t1 * t1 * 18.0) * 0.012, fan2 = exp(-t2 * t2 * 240.0) * 0.085 + exp(-t2 * t2 * 30.0) * 0.006;
            vec3 warm = vec3(1.0 + 0.8 * t1, 0.98, 0.95 - 0.8 * t1);
            extra = (warm * (fan1 * light) + vec3(0.9, 0.96, 1.0) * fan2 + vec3(1.0, 1.0, 1.0) * (0.0030 + 0.0015 * light)) * (loud * gap * cut);
            if (u[SUN].w > 0.5) {
                vec4 v = (skin == Vinyl ? stain(ink, local, skin == VinylUnder) : stain(ink_under, local, skin == VinylUnder));
                float deep = max(v.x, max(v.y, v.z)) * v.w;
                base = v.xyz * v.w * (gap > 0.5 ? 0.62 + 0.26 * loud + 0.20 * cut : 1.12);
                extra = extra * (1.0 - 0.35 * clamp(deep * 2.4, 0.0, 1.0)) + v.xyz * (0.10 * v.w * light * edge(0.2, 0.9, dot(normalize(see + n * (2.0 * max(0.0, -dot(n, see)))), (vec3(-0.421, 0.822, 0.391) * room_of))));
            }
            soft = gap > 0.5 ? 0.10 : 0.03;
            vec2 cell = vec2(floor(r * 1.4), floor(turn * r * 0.7));
            vec2 inn = vec2(r * 1.4, turn * r * 0.7) - cell - 0.5;
            if (hash2(cell.x, cell.y) > 0.9965 && u[SUN].w < 0.5) extra += vec3(1.0, 1.0, 1.0) * (0.05 * light * edge(0.22, 0.05, length(inn)));
        } else if (u[SUN].w > 0.5) { vec4 v = (skin == Vinyl ? stain(ink, local, skin == VinylUnder) : stain(ink_under, local, skin == VinylUnder)); base = v.xyz * v.w; }
    }
    if (skin == Label || skin == LabelUnder) {
        float r = length(vec2(local.x, local.z)), size = u[DISC].z;
        base = skin == Label ? label_print(art, local, size, skin == LabelUnder) : label_print(under, local, size, skin == LabelUnder);
        if (u[SUN].w > 2.5) base = (skin == Label ? stain(ink, local, skin == LabelUnder) : stain(ink_under, local, skin == LabelUnder)).xyz;
        else base *= 0.93 + 0.14 * hash2(floor(local.x * 7.0), floor(local.z * 7.0)); 
        float press = abs(r - size * 0.71); 
        if (press < 0.5) n = normalize(n + vec3(local.x, 0.0, local.z) / max(r, 0.1) * (0.35 * (r < size * 0.71 ? 1.0 : -1.0)));
    }
    if (skin == Sticker && n.y > 0.9) base = look_up(sticker, vec2((p.x - ARM_X + 20.5) / 41.0, (p.z - ARM_Z - STICK_Z + 12.0) / 24.0)).xyz * 0.8;
    if (skin == Strip && n.y > 0.9) {
        vec2 uv = p.z > DEEP - STRIP ? vec2(p.x / WIDE, (p.z - DEEP + STRIP) * PT / 432.0) : vec2((p.x - 382.0) / 228.0, (p.z - 92.6) / 86.4);
        vec4 c = look_up(strip, uv);
        base = mix(base, u[PAINT].w > 0.5 ? vec3(0.47, 0.32, 0.12) : vec3(0.007, 0.007, 0.007), c.w);
    }
    if (skin == 24) { base = look_up(plate, vec2((336.0 - p.x) / 70.0, (-3.0 - p.y) / 21.0)).xyz; metal = 0.55; soft = 0.35; }
    if (skin == Brushed) n = normalize(n + vec3(0.0, (hash2(floor(p.y * 9.0), 7.0) - 0.5) * 0.12, 0.0));
    if (skin == Alu || skin == Chrome) { 
        float r = length(vec2(p.x - HUB_X, p.z - HUB_Z));
        if (r > 140.0 && r < 153.0 && skin == Alu) n = normalize(n + vec3(p.x - HUB_X, 0.0, p.z - HUB_Z) / r * (0.05 * (hash2(floor(r * 11.0), 2.0) - 0.5)));
    }
    if (skin == Plinth || skin == Black) {
        float r = length(vec2(p.x - HUB_X, p.z - HUB_Z)), a = length(vec2(p.x - ARM_X, p.z - ARM_Z));
        dark = (1.0 - 0.65 * exp(-max(0.0, r - 152.0) / 9.0)) * (1.0 - 0.45 * exp(-max(0.0, a - 44.0) / 5.0));
    }
    float face = max(0.0, -dot(n, see)), back = 1.0 - face, rise = back * back * back * back * back;
    vec3 to = normalize(see + n * (2.0 * face));
    vec3 mirror = (soft < 0.45 && skin != Vinyl && skin != VinylUnder ? around(p + n * 0.3, to, soft, art, ink) : room(to, soft))
        + vec3(1.0, 1.0, 1.0) * (metal * (windows(to) * 0.55 * (1.0 - soft) + 0.10 + 0.16 * max(0.0, (room_of * to).z) + 0.10 * max(0.0, (room_of * to).y)));
    if (metal > 0.0 && backed > 0.0) mirror += behind_it(to, soft) * (backed * metal * 0.5);
    float sky = (0.55 + 0.45 * (room_of * n).y) * dark, sun = max(0.0, dot(n, u[SUN].xyz)) * light;
    vec3 dull = base * ((1.0 - metal) * (sky * 0.42 + sun * 2.1));
    float strong = (0.045 + 0.955 * rise * (1.0 - soft * 0.75)) * (1.0 - metal);
    vec3 shine = base * metal + vec3(strong, strong, strong);
    vec3 c = dull + mirror * shine * ((0.45 + 0.55 * light) * (0.4 + 0.6 * dark)) + extra;
    if (u[AIM].z > 0.0 && (skin == Vinyl || skin == Label)) { 
        vec3 d = vec3(p.x - HUB_X, 0.0, p.z - HUB_Z);
        float r = length(d), w = atan(d.z, d.x) - u[AIM].y;
        w -= 6.2831853 * floor(w / 6.2831853 + 0.5);
        c += vec3(0.55, 0.55, 0.58) * (u[AIM].z * edge(0.75, 0.35, abs(r - u[AIM].x)) * edge(11.0, 7.0, abs(w) * r));
    }
    return c;
}
vec4 pane(int i, vec3 p, vec3 see, sampler2D badge, sampler2D art, sampler2D ink) {
    vec3 f = p - u[PANES + i * 4].xyz, own = u[PANES + i * 4 + 3].xyz;
    float lon = u[PANES + i * 4].w, wid = u[PANES + i * 4 + 1].w, s = dot(f, u[PANES + i * 4 + 1].xyz), t = dot(f, u[PANES + i * 4 + 2].xyz);
    vec3 n = dot(see, own) > 0.0 ? -own : own;
    float face = max(0.02, -dot(see, n)), x = 1.0 - face, bounce = 0.04 + 0.96 * x * x * x * x * x;
    vec3 glare = around(p + n * 0.2, normalize(see + n * (2.0 * face)), 0.012, art, ink) * (bounce * 0.8);
    float wipe = 0.5 + 0.5 * sin(s * 0.11 + 3.0 * sin(t * 0.021 + s * 0.004)) * sin(t * 0.07 + s * 0.013);
    glare += vec3(1.0, 0.985, 0.95) * (0.006 * wipe * edge(0.55, 0.98, dot(normalize(see + n * (2.0 * face)), (vec3(-0.421, 0.822, 0.391) * room_of))));
    float keep = 1.0 - 0.16 / max(0.35, face) * 0.9;
    float rim = min(min(s - t * u[PANES + i * 4 + 2].w, lon - s - t * u[PANES + i * 4 + 3].w), min(t, wid - t)), side = edge(1.9, 0.3, rim);
    vec3 col = vec3(0.020, 0.0185, 0.017) * ((1.0 - keep) * 2.0) + glare + vec3(0.62, 0.65, 0.70) * (side * 0.18 + edge(0.6, 0.2, rim) * 0.12);
    float block = clamp(1.0 - keep + side * 0.25, 0.0, 1.0);
    if (i == 0) { 
        float bx = (s - lon * 0.5) / 19.0, bz = (t - 34.0) / 5.4;
        if (abs(bx) < 1.0 && abs(bz) < 1.0) {
            bool hem = abs(bx) > 0.965 || abs(bz) > 0.88, front = dot(see, own) < 0.0;
            vec2 uv = vec2(bx * 0.58 + 0.5, bz * 1.12 * 0.62 + 0.5);
            vec4 g = look_up(badge, uv);
            if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) g.w = 0.0;
            vec3 plate = hem && front ? vec3(0.42, 0.42, 0.42) : front ? vec3(0.004, 0.004, 0.004) * (1.0 - g.w) + g.xyz * (g.w * 0.9) : vec3(0.004, 0.004, 0.004);
            return vec4(plate + glare, 1.0);
        }
    }
    return vec4(col, 1.0 - (1.0 - block) * (1.0 - min(0.9, glare.y * 1.5)));
}
float tone(float x) {
    float v = max(0.0, x * 1.25), c = min(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 1.0);
    return c < 0.0031308 ? c * 12.92 : 1.055 * pow(c, 0.41666) - 0.055;
}
`;
