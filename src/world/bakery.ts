// The painter's workshop: every surface of the world is painted by the graphics card, once, while the game loads.
// Each layer is a height field in metres with colour, roughness and age; normals and hollows are read off the height.
// Wood: planks and ship's strakes run along u, sawn or hewn timber, bark and thatch have their grain along v.
import * as THREE from 'three';
import { blit, FS_VERT } from '../render/fullscreen.ts';
import { G, material } from '../render/globals.ts';
import { LAYERS, type Layer } from './layout.ts';
import { TEX } from './stone.ts';

/** Noise that repeats exactly after `n` cells. Integer hashes, so every machine paints the same wall. */
export const GLSL_TILE = /* glsl */ `
uvec3 pcg(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
ivec2 wrap(ivec2 i, ivec2 n){ return i - n * ivec2(floor(vec2(i) / vec2(n) + 1e-4)); }
int wr(int i, int n){ return i - n * int(floor(float(i) / float(n) + 1e-4)); }
vec3 h3(ivec2 i, ivec2 n, int s){ i = wrap(i, n); return vec3(pcg(uvec3(uint(i.x), uint(i.y), uint(s)))) / 4294967295.; }
vec3 h1(int i, int s){ return vec3(pcg(uvec3(uint(i + 4096), 77u, uint(s)))) / 4294967295.; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
const ivec2 FREE = ivec2(4096);
float gn(vec2 p, ivec2 n, int s){ vec2 i = floor(p), f = p - i, u = f*f*f*(f*(f*6. - 15.) + 10.); ivec2 I = ivec2(i);
  float a = dot(h3(I, n, s).xy * 2. - 1., f), b = dot(h3(I + ivec2(1,0), n, s).xy * 2. - 1., f - vec2(1,0)), c = dot(h3(I + ivec2(0,1), n, s).xy * 2. - 1., f - vec2(0,1)), d = dot(h3(I + ivec2(1,1), n, s).xy * 2. - 1., f - vec2(1,1));
  return 1.7 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float fb(vec2 uv, ivec2 n, int oct, int s){ float a = .55, v = 0.; for(int k = 0; k < oct; k++){ v += a * gn(uv * vec2(n), n, s + k); n *= 2; a *= .5; } return v; }
/** the same without repeating, for use inside one stone or board */
float fr(vec2 p, int oct, int s){ float a = .55, v = 0.; for(int k = 0; k < oct; k++){ v += a * gn(p, FREE, s + k); p = p * 2.03 + 5.7; a *= .5; } return v; }
float ridge(vec2 uv, ivec2 n, int oct, int s){ float a = .55, v = 0.; for(int k = 0; k < oct; k++){ v += a * (1. - abs(gn(uv * vec2(n), n, s + k)) * 1.6); n *= 2; a *= .5; } return v; }
struct Vor { float f, e; vec3 id; vec2 d, en; };
/** nearest cell: f distance to its seed, e distance to its border (corners rounded, more so for small k), en border normal. wg lets some cells grow at the cost of others */
Vor cel(vec2 p, ivec2 n, int s, float j, float wg, float k){
  ivec2 P = ivec2(floor(p)), mg = ivec2(0); vec2 f = fract(p), mr = vec2(0); float m = 9., w0 = 0.; Vor r;
  for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ ivec2 g = ivec2(x, y); vec3 h = h3(P + g, n, s); vec2 q = vec2(g) + .5 + (h.xy - .5) * j - f; float d = dot(q, q) - h.z * wg; if(d < m){ m = d; mr = q; mg = g; w0 = h.z * wg; } }
  float sm = 0., e = 9.; r.en = vec2(1, 0);
  for(int y = -2; y <= 2; y++) for(int x = -2; x <= 2; x++){ ivec2 g = mg + ivec2(x, y); vec3 h = h3(P + g, n, s); vec2 q = vec2(g) + .5 + (h.xy - .5) * j - f, v = q - mr; float l = dot(v, v); if(l > 1e-5){ l = sqrt(l); float d = (dot(q, q) - h.z * wg - m) / (2. * l); sm += exp(-k * d); if(d < e){ e = d; r.en = v / l; } } }
  r.e = max(0., -log(sm) / k); r.f = length(mr); r.d = -mr; r.id = h3(P + mg, n, s + 500); return r; }
Vor vor(vec2 p, ivec2 n, int s, float j){ return cel(p, n, s, j, 0., 60.); }
struct Peb { float h, d; vec3 id; };
/** loose stones, one to a cell at most: h height in cells, d 0 centre .. 1 rim, 9 where there is none */
Peb peb(vec2 p, ivec2 n, int s, float r0, float r1, float prob){
  ivec2 P = ivec2(floor(p)); vec2 f = fract(p); Peb r; r.h = 0.; r.d = 9.; r.id = vec3(0);
  for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ ivec2 g = ivec2(x, y); vec3 a = h3(P + g, n, s), b = h3(P + g, n, s + 91); if(b.x > prob) continue;
    float R = mix(r0, r1, b.y * b.y); vec2 q = f - vec2(g) - .5 - (a.xy - .5) * max(0., 1.4 - 2. * R); q = rot(a.z * 6.28) * q; q.y *= 1.25 + .5 * b.z;
    float t = atan(q.y, q.x), d = length(q) / R * (1. + .10 * sin(t * 2. + a.x * 20.) + .07 * sin(t * 3. + a.y * 20.) + .04 * sin(t * 5. + b.z * 20.));
    if(d < 1.){ float h = pow(1. - d * d, .6) * R; if(h > r.h){ r.h = h; r.d = d; r.id = h3(P + g, n, s + 17); } } else if(r.d > 1.) r.d = min(r.d, d); }
  return r; }
float BEND = .5;
/** short bent straws. x cover, y -1..1 along, z random, w order */
vec4 straw(vec2 p, ivec2 n, int s, float len, float wid, float ang, float spread, float prob){
  ivec2 P = ivec2(floor(p)); vec2 f = fract(p); vec4 r = vec4(0, 0, 0, -1);
  for(int y = -2; y <= 2; y++) for(int x = -2; x <= 2; x++){ ivec2 g = ivec2(x, y); vec3 a = h3(P + g, n, s), b = h3(P + g, n, s + 57); if(b.x > prob) continue;
    float t = ang + (a.z - .5) * spread; vec2 u = vec2(cos(t), sin(t)), d = f - vec2(g) - a.xy; float l = len * (.45 + .55 * b.y), k = dot(d, u), o = dot(d, vec2(-u.y, u.x)) + (b.z - .5) * BEND * (k * k / l - l * .3);
    if(abs(k) > l) continue; float w = wid * (.65 + .7 * b.z) * (1. - .75 * abs(k) / l), c = 1. - smoothstep(w * .35, w, abs(o)); if(c > .05 && a.x + c > r.w){ r = vec4(c, k / l, a.y, a.x + c); } }
  return r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float tap(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 q = b - a; float h = clamp(dot(p - a, q) / dot(q, q), 0., 1.); return length(p - a - q * h) - mix(ra, rb, h); }
float lum(vec3 c){ return dot(c, vec3(.3, .55, .15)); }
`;

/** lo..hi metres are stored as height 0..1. ao: how strongly hollows darken. Every body defines `void layer(vec2 uv)` and writes A colour, Z height, R roughness, K occlusion, T opacity. */
interface Paint { lo: number; hi: number; ao?: number; glsl: string }
const JOINT = /* glsl */ `
int jid(int k, int n, int c){ return c * 32 + wr(k, n); }
float jt(int k, int n, int c, float j){ return float(k) + (h1(jid(k, n, c), 9).x - .5) * j; }
/** which stone or brick of a course: returns left edge, right edge in course units, and its index */
vec3 course(float X, int n, int c, float j){ int I = int(floor(X)); if(X < jt(I, n, c, j)) I--; else if(X >= jt(I + 1, n, c, j)) I++; return vec3(jt(I, n, c, j), jt(I + 1, n, c, j), float(jid(I, n, c))); }
float inset(vec2 e, float r){ return max(e.x, e.y) < r ? r - length(r - e) : min(e.x, e.y); }
`;
const PAINT: Record<Layer, Paint> = {
  ashlar: { lo: -0.034, hi: 0.014, glsl: JOINT + /* glsl */ `
const float CY[8] = float[8](0., .157, .287, .431, .556, .713, .856, 1.);
void layer(vec2 uv){
  vec2 w = uv + .0020 * vec2(fb(uv, ivec2(9), 4, 3), fb(uv, ivec2(9), 4, 13)); float y = fract(w.y); int c = 0; for(int k = 1; k < 7; k++) if(y >= CY[k]) c = k;
  vec3 q = h1(c, 5); int n = q.x < .35 ? 3 : q.x < .8 ? 4 : 5; float X = w.x * float(n) + q.y; vec3 J = course(X, n, c, .5); int id = int(J.z); vec3 h = h1(id, 21), g = h1(id, 22);
  vec2 sz = vec2((J.y - J.x) / float(n), CY[c + 1] - CY[c]) * 3.2, p = vec2((X - J.x) / float(n), y - CY[c]) * 3.2, L = p + h.xy * 90.;
  float n1 = fr(L * 2.4, 5, 31), n2 = fr(L * 11., 4, 41), n3 = fr(L * 60., 3, 51), old = sat(.25 + 1.3 * fb(uv, ivec2(4), 4, 55) + .5 * (g.z - .4)); // how far the weather has got
  float ed = inset(min(p, sz - p), .03), d = ed + n2 * .010 - .010 * old - .11 * pow(max(0., fr(L * 4.2, 3, 61) + .02), 1.6) * smoothstep(.16, .0, ed); // chipped arrises
  float face = smoothstep(.0, .012 + .040 * old, d), gap = 1. - smoothstep(.0015, .008, d), slab = smoothstep(.10, .0, ed) * old;
  vec2 t = rot((g.z - .5) * 1.1 + (h.x > .5 ? .8 : -.7)) * L; float tool = gn(vec2(t.x * 58., t.y * 5.), FREE, 71) * smoothstep(-.35, .30, fr(L * 3.1, 2, 72)) * (1. - .8 * old), pit = smoothstep(.34, .62, gn(L * 34., FREE, 81) + .25 * gn(L * 9., FREE, 82)) * smoothstep(-.3, .4, n1 + old - .3);
  Z = -.028 * (1. - face) * (1. - .35 * smoothstep(.0, .4, fb(uv, ivec2(12), 3, 85))) + face * (n1 * (.007 + .008 * old) + n2 * (.0022 + .004 * old) + n3 * .0010 + tool * .0018 + dot(p / sz - .5, g.xy - .5) * .014) - pit * .0040;
  A = mix(vec3(.545, .49, .40), vec3(.445, .405, .335), h.z); A = mix(A, vec3(.545, .435, .30), .50 * smoothstep(.66, .95, g.x)); A = mix(A, vec3(.375, .355, .31), .60 * smoothstep(.70, 1., g.y));
  A *= .96 + .24 * n1 + .16 * n2 + .13 * n3 + .06 * tool; A = mix(A, vec3(.565, .52, .435), .35 * slab);
  A = mix(A, vec3(.285, .262, .222), .62 * smoothstep(-.02, .42, fb(uv, ivec2(5, 4), 5, 101) + n2 * .22)); // grey crust
  A = mix(A, A * vec3(.62, .56, .49), smoothstep(.05, .5, fb(uv, ivec2(36, 3), 4, 111)) * .60 * smoothstep(-.1, .8, p.y / sz.y)); // rain streaks
  A = mix(A, vec3(.50, .365, .19), .40 * smoothstep(.28, .52, fb(uv, ivec2(13), 4, 121)) * face); A = mix(A, vec3(.43, .42, .33), .45 * smoothstep(.34, .44, fb(uv + .7, ivec2(26), 3, 125)) * face); // lichen
  A *= 1. - .28 * pit; A = mix(A, mix(vec3(.17, .135, .098), vec3(.40, .33, .24), smoothstep(-.1, .4, fb(uv, ivec2(12), 3, 85))), gap * .85); R = .87 + .07 * n2 + .05 * gap; }` },

  rubble: { lo: -0.05, hi: 0.032, ao: 0.75, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .020 * vec2(fb(uv, ivec2(5), 5, 3), .7 * fb(uv, ivec2(6), 5, 13)); w.y += .010 * sin(w.y * 6.28318 * 14.) * .55; Vor a = cel(w * vec2(8, 14), ivec2(8, 14), 1, .86, .62, 26.); vec3 g = h3(ivec2(a.id.xy * 4000.), FREE, 5);
  vec2 L = a.d * vec2(.26, .17) + a.id.xy * 70.; float n1 = fr(L * 9., 4, 21), n2 = fr(L * 48., 3, 31), e = a.e + n1 * .06, m = fb(uv, ivec2(40), 4, 41);
  float st = smoothstep(.03, .10, e), dome = .55 + .45 * smoothstep(.02, .22, e); // split faces with knocked edges, not river pebbles
  vec2 fc = normalize(g.xy - .5); // split faces
  Peb s = peb(uv * 46., ivec2(46), 51, .2, .46, .6); float mortar = -.012 + m * .008 + s.h * .012 + .016 * smoothstep(-.1, .5, fb(uv, ivec2(7), 3, 55));
  float stone = dome * .036 - .018 + dot(a.d, fc) * .026 * (g.z + .2) + n1 * .010 + n2 * .0028; Z = max(mortar, mix(-.05, stone, smoothstep(.0, .10, e))); st = smoothstep(-.004, .003, stone - mortar) * smoothstep(.02, .07, e);
  vec3 c = mix(vec3(.465, .42, .345), vec3(.335, .31, .27), a.id.z); c = mix(c, vec3(.44, .325, .225), .65 * smoothstep(.76, .92, g.z)); c = mix(c, vec3(.56, .525, .455), .8 * smoothstep(.82, .95, g.x)); c = mix(c, vec3(.245, .23, .21), .7 * smoothstep(.85, .97, g.y));
  A = mix(mix(vec3(.405, .335, .245) * (1. + m * .35), mix(vec3(.42, .375, .305), vec3(.27, .25, .22), s.id.x), step(s.d, 1.) * .8), c * (1. + n1 * .34 + n2 * .26), st);
  A = mix(A, vec3(.42, .345, .245), .42 * smoothstep(-.05, .5, fb(uv, ivec2(5), 4, 61))); A = mix(A, vec3(.38, .365, .245), .40 * st * smoothstep(.30, .5, fb(uv, ivec2(17), 3, 71))); R = .92 - .07 * st; }` },

  mudbrick: { lo: -0.034, hi: 0.016, glsl: JOINT + /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .0075 * vec2(fb(uv, ivec2(8), 4, 3), fb(uv, ivec2(8), 4, 13)); float Y = w.y * 16. + .22 * sin(w.y * TAU * 3.) ; int c = wr(int(floor(Y)), 16); float X = w.x * 5. + (c % 2 == 0 ? .0 : .5) + h1(c, 5).y * .3; vec3 J = course(X, 5, c, .30); int id = int(J.z); vec3 h = h1(id, 21), g = h1(id, 22);
  vec2 sz = vec2((J.y - J.x) * .4, .125), p = vec2((X - J.x) * .4, fract(Y) * .125), L = p + h.xy * 80.; float n1 = fr(L * 7., 4, 31), n2 = fr(L * 40., 3, 41), wear = fb(uv, ivec2(4, 5), 5, 51), smear = smoothstep(-.02, .24, fb(uv + .27, ivec2(3, 4), 5, 55)); // smeared over with mud
  float ed = inset(min(p, sz - p), .030) + n1 * .010 - .006 * h.z, face = smoothstep(-.002, .026, ed), m = fb(uv, ivec2(48), 4, 61), m1 = fb(uv, ivec2(13), 4, 65);
  float crack = .55 * smoothstep(.95, .99, ridge(uv + .012 * vec2(m1, m), ivec2(8), 2, 71)) * smoothstep(-.10, .25, fb(uv, ivec2(6), 2, 81));
  vec4 s = straw(uv * 24., ivec2(24), 91, .62, .060, 0., 6.28, .85), s2 = straw(uv * 38. + .5, ivec2(38), 95, .6, .07, 0., 6.28, .7); float st = max(s.x, s2.x);
  float brick = -.019 * (1. - face) + n1 * .005 * face + (g.x - .5) * .014 * face, coat = m1 * .006 - .001; Z = mix(brick, coat, smear * .85) - max(0., wear - .06) * .040 + n2 * .0016 * (1. - smear) + m * .0024 + st * .0014 - crack * .011;
  A = mix(vec3(.385, .29, .20), vec3(.305, .225, .152), h.z); A = mix(A, vec3(.40, .27, .175), .55 * smoothstep(.65, .95, g.y)); A = mix(A, vec3(.37, .33, .27), .5 * smoothstep(.80, .98, g.x)); A = mix(vec3(.36, .295, .215), A, face) * (1. + n1 * .24 + n2 * .18 * (1. - smear) + m * .18);
  A = mix(A, vec3(.385, .305, .215) * (1. + m1 * .30 + m * .22), smear * .85); A = mix(A, vec3(.44, .36, .255), smoothstep(.08, .5, wear) * .5); A = mix(A, A * vec3(.62, .585, .55), smoothstep(.05, .5, fb(uv, ivec2(28, 2), 4, 111)) * .65);
  A = mix(A, mix(vec3(.54, .44, .275), vec3(.33, .25, .15), max(s.z, s2.z)), st * .70); A *= 1. - .30 * crack; R = .95; }` },

  plaster: { lo: -0.022, hi: 0.008, glsl: /* glsl */ `
void layer(vec2 uv){
  float n1 = fb(uv, ivec2(3), 5, 1), n2 = fb(uv, ivec2(22), 4, 11), n3 = fb(uv, ivec2(110), 3, 21), tr = fb(uv + .02 * vec2(n1, n2), ivec2(5, 26), 3, 31);
  vec2 w = uv + .03 * vec2(fb(uv, ivec2(8), 4, 41), fb(uv, ivec2(8), 4, 51)); Vor v = vor(w * 6., ivec2(6), 61, .95), v2 = vor(w * 17., ivec2(17), 65, .95);
  float zone = smoothstep(.20, .46, fb(uv, ivec2(4), 3, 71)), cr = smoothstep(.009, .001, v.e + n2 * .006) * zone * .8 + .35 * smoothstep(.014, .003, v2.e) * smoothstep(.75, 1.05, zone + n2);
  float fall = fb(uv, ivec2(4), 5, 81) + .10 * fb(uv, ivec2(31), 3, 91), f = smoothstep(.80, .825, fall), lip = smoothstep(.76, .80, fall) * (1. - f); // where it has come away: hardly anywhere, or every wall has the same two holes in it. The great holes belong to the walls (stone.ts)
  Z = n1 * .006 + tr * .0022 + n2 * .0010 + n3 * .0005 - cr * .0035 + lip * .0015 + f * (-.016 + fb(uv, ivec2(18), 4, 101) * .006);
  A = vec3(.625, .575, .485) * (1. + n1 * .14 + tr * .09 + n2 * .07 + n3 * .06); A = mix(A, vec3(.52, .435, .325), .60 * smoothstep(.0, .5, fb(uv, ivec2(5), 5, 111)));
  A = mix(A, vec3(.36, .32, .265), .60 * smoothstep(.06, .5, fb(uv, ivec2(24, 2), 4, 121))); A = mix(A, vec3(.69, .65, .565), .7 * smoothstep(.22, .26, fb(uv + 3.3, ivec2(3, 4), 5, 131))); // limewashed again
  A *= 1. - .42 * cr; vec4 s = straw(uv * 40., ivec2(40), 141, .5, .06, 0., 6.28, .8); A = mix(A, mix(vec3(.40, .29, .185), vec3(.52, .41, .24), s.x * .8) * (1. + n2 * .3 + n3 * .3), f); R = mix(.80 + .08 * n2, .95, f); }` },

  plank: { lo: -0.014, hi: 0.006, glsl: JOINT + /* glsl */ `
void layer(vec2 uv){
  float Y = uv.y * 9.; int c = wr(int(floor(Y)), 9); vec3 q = h1(c, 5); float X = uv.x * 1. + q.y; vec3 J = course(X, 1, c, .0); vec3 h = h1(int(J.z), 21), g = h1(int(J.z), 22);
  float bend = .0035 * gn(vec2(uv.x * 3., float(c) + .5), ivec2(3, 9), 7); vec2 p = vec2((X - J.x) * 2., fract(Y) * .2222 + bend), sz = vec2(2., .2222), L = p + h.xy * 50.;
  vec2 k = vec2(h.x * 1.6 + .2, .06 + .10 * h.y), kd = (p - k) * vec2(.55, 1.); float kr = length(kd), knot = step(.35, h.z) * smoothstep(.030, .012, kr); float bow = step(.35, h.z) * .030 * exp(-kr * kr * 420.) * sign(kd.y + 1e-4);
  float gy = L.y - bow, gr = gn(vec2(L.x * 1.3, gy * 150.), FREE, 31) * .6 + gn(vec2(L.x * 3.1, gy * 320.), FREE, 32) * .4, ring = sin(gy * 210. + 5. * gn(vec2(L.x * .8, gy * 9.), FREE, 33) + 9. * h.y), n1 = fr(L * vec2(1.5, 7.), 3, 34);
  float e = min(p.y, sz.y - p.y) + .003 * fr(vec2(L.x * 9., float(c)), 3, 35), ends = min(p.x, sz.x - p.x), d = min(e, ends), gap = 1. - smoothstep(.0025, .0065, d), round_ = 1. - smoothstep(.004, .020, d);
  float split = smoothstep(.955, .99, 1. - abs(gn(vec2(L.x * 1.1, gy * 26.), FREE, 36))) * smoothstep(.05, .35, gn(vec2(L.x * 1.7, gy * 5.), FREE, 37));
  float nx = min(abs(p.x - .06), abs(p.x - 1.94)); nx = min(nx, abs(p.x - 1.)); vec2 nd = vec2(nx, min(abs(p.y - .05), abs(p.y - sz.y + .05))); float nl = length(nd), nail = smoothstep(.0085, .0065, nl);
  Z = -.013 * gap - .005 * round_ * round_ + gr * .0011 + ring * .0005 + n1 * .0016 + (g.x - .5) * .005 - split * .006 + nail * .0022 + knot * .0012;
  A = mix(vec3(.275, .195, .125), vec3(.195, .137, .090), g.y); A = mix(A, vec3(.285, .255, .215), .72 * smoothstep(-.1, .5, fr(L * vec2(1.2, 5.), 3, 38) + g.z * .4 - .1)); // silvered by weather
  A *= 1. + gr * .34 + ring * .09 + n1 * .20; A = mix(A, vec3(.12, .07, .04), knot * .75 + split * .8); A = mix(A, vec3(.11, .085, .065), .55 * smoothstep(.045, .008, nl) * step(.008, nl)); A = mix(A, vec3(.17, .10, .06), nail);
  A = mix(A, vec3(.035, .025, .018), gap * .92); R = .80 + gr * .08 - nail * .2; }` },

  timber: { lo: -0.016, hi: 0.009, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv; float kn = 0., kr = 0.; for(int i = 0; i < 4; i++){ vec3 a = h1(i, 3); vec2 q = fract(uv - a.xy + .5) - .5; q.x *= 1.35; float d = length(q * vec2(1., .58)); w.x += sign(q.x + 1e-5) * .022 * exp(-d * d * 800.); kn = max(kn, smoothstep(.020, .009, d)); kr += sin(d * 900.) * smoothstep(.024, .004, d); }
  w.x += .012 * gn(uv * vec2(3, 2), ivec2(3, 2), 5) + .003 * gn(uv * vec2(9, 5), ivec2(9, 5), 6);
  float f1 = gn(w * vec2(120, 4), ivec2(120, 4), 11), f2 = gn(w * vec2(250, 9), ivec2(250, 9), 12), rg = sin(w.x * TAU * 26. + 4. * gn(w * vec2(7, 2), ivec2(7, 2), 13)), n1 = fb(uv, ivec2(5), 4, 21), n2 = fb(uv, ivec2(60, 40), 3, 25);
  float ad = 0.; { vec2 a = uv * vec2(11, 13) + .25 * vec2(n1, -n1); ivec2 P = ivec2(floor(a)); vec2 f = fract(a); for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec3 h = h3(P + ivec2(x, y), ivec2(11, 13), 31); vec2 q = vec2(x, y) + h.xy - f; ad += exp(-7. * dot(q, q)); } ad = -log(ad) / 7.; } // scoops left by the adze
  BEND = .18; vec4 k1 = straw(w * vec2(10, 3) + .3 * n1, ivec2(10, 3), 41, 1.45, .040, 1.5708, .10, .62), k2 = straw(w * vec2(26, 7), ivec2(26, 7), 43, 1.3, .055, 1.5708, .14, .55); float ck = max(k1.x, k2.x * .55);
  Z = f1 * .0011 + f2 * .0006 + rg * .0004 + ad * .0085 + n1 * .003 - ck * .011 + kn * .002 + kr * .0006;
  A = mix(vec3(.235, .165, .108), vec3(.165, .112, .072), sat(.5 + n1)); A = mix(A, vec3(.265, .235, .195), .72 * smoothstep(-.2, .45, fb(uv, ivec2(6, 3), 4, 51))); A *= 1. + f1 * .34 + f2 * .20 + rg * .07 + n2 * .20 - ad * .25; A = mix(A, vec3(.085, .053, .032), kn * .75); A = mix(A, A * .42, ck * .85); R = .86 + f1 * .06; }` },

  dirt: { lo: -0.018, hi: 0.022, glsl: /* glsl */ `
void layer(vec2 uv){
  float n0 = fb(uv, ivec2(4), 5, 1), n1 = fb(uv, ivec2(19), 5, 11), n2 = fb(uv, ivec2(90), 3, 21), n3 = fb(uv, ivec2(200), 2, 25); Vor v = vor(uv * 30. + n1 * .7, ivec2(30), 31, 1.);
  float clod = smoothstep(.75, .1, v.f) * smoothstep(-.1, .35, fb(uv, ivec2(7), 3, 41));
  Peb a = peb(uv * 17., ivec2(17), 51, .07, .20, .42), b = peb(uv * 46., ivec2(46), 52, .12, .32, .55), c = peb(uv * 118., ivec2(118), 53, .18, .42, .55); float sa = step(a.d, 1.), sb = step(b.d, 1.), sc = step(c.d, 1.);
  float trod = smoothstep(-.25, .3, fb(uv, ivec2(5), 3, 61)); vec4 s = straw(uv * 24., ivec2(24), 71, .7, .035, 0., 6.28, .30);
  float g = n0 * .012 + n1 * .0055 * mix(1.4, .6, trod) + n2 * .0022 + n3 * .0008 + clod * .005 * (1. - trod * .6), pz = max(max(a.h * .176 * .62, b.h * .065 * .7), c.h * .025 * .7); Z = g + pz + s.x * .0016;
  A = mix(vec3(.352, .275, .186), vec3(.258, .195, .127), sat(.5 - n0 * .9 + n1 * .5)); A = mix(A, vec3(.43, .35, .248), .5 * trod * smoothstep(-.2, .4, n1)); A *= 1. + n2 * .24 + n3 * .22 + clod * .06;
  vec3 pc = c.h * .025 > b.h * .065 && c.h * .025 > a.h * .176 ? c.id : b.h * .065 > a.h * .176 ? b.id : a.id; vec3 sc0 = mix(vec3(.40, .355, .285), vec3(.27, .24, .205), pc.x); sc0 = mix(sc0, vec3(.40, .26, .165), .7 * step(.76, pc.y)); sc0 = mix(sc0, vec3(.56, .52, .44), step(.90, pc.z));
  float st = max(max(sa, sb), sc * .8); A = mix(A, sc0 * (1. + n2 * .2), st * .85); A *= 1. - .30 * smoothstep(1.45, 1.0, min(a.d, b.d)) * (1. - st); A = mix(A, mix(vec3(.52, .42, .25), vec3(.33, .25, .14), s.z), s.x * .8); R = .95 - .10 * st; }` },

  sand: { lo: -0.012, hi: 0.012, glsl: /* glsl */ `
void layer(vec2 uv){
  float n0 = fb(uv, ivec2(3), 4, 1), n1 = fb(uv, ivec2(14), 4, 11), n2 = fb(uv, ivec2(120), 2, 21); float gr = h3(ivec2(uv * 512.), ivec2(512), 25).x - .5;
  float ph = uv.y * 27. + 1.9 * gn(uv * vec2(3, 2), ivec2(3, 2), 31) + .62 * gn(uv * vec2(9, 7), ivec2(9, 7), 32) + .22 * gn(uv * vec2(21, 14), ivec2(21, 14), 33), t = fract(ph), rp = t < .68 ? smoothstep(0., .68, t) : smoothstep(1., .68, t); // long windward side, short lee
  float am = smoothstep(-.18, .30, fb(uv, ivec2(4), 4, 41)) * .92 + .08, dm = 0.; { vec2 a = uv * 11.; ivec2 I = ivec2(floor(a)); vec2 f = fract(a); for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec3 h = h3(I + ivec2(x, y), ivec2(11), 43); vec2 q = rot(h.z * 6.28) * (vec2(x, y) + h.xy - f); q.y *= .62; dm += h.z * (exp(-9. * dot(q, q)) - .45 * exp(-4. * dot(q, q))); } } dm *= 1. - am; Peb s = peb(uv * 40., ivec2(40), 51, .10, .26, .10), d = peb(uv * 100., ivec2(100), 52, .15, .34, .16);
  Z = (rp - .5) * .0066 * am - dm * .017 + n0 * .008 + n1 * .0026 + n2 * .0007 + gr * .0005 + s.h * .075 * .35 + d.h * .03 * .5;
  A = mix(vec3(.435, .36, .255), vec3(.50, .425, .315), sat(.5 + (rp - .5) * am * .8 + n1 * .5)); A = mix(A, vec3(.345, .275, .19), .42 * smoothstep(.45, .05, rp) * am); A *= 1. + n0 * .10 + n2 * .12 + gr * .17 - dm * .10; A = mix(A, vec3(.375, .30, .205), .42 * smoothstep(.1, .5, fb(uv + .4, ivec2(5), 4, 61)));
  float sh = step(s.d, 1.), dg = step(d.d, 1.); A = mix(A, mix(vec3(.70, .64, .54), vec3(.52, .37, .28), step(.7, s.id.x)) * (.85 + .2 * sin(s.d * 16.)), sh * .85); A = mix(A, mix(vec3(.30, .26, .21), vec3(.66, .62, .54), step(.6, d.id.x)), dg * .7); R = .93 - .25 * sh; }` },

  drygrass: { lo: -0.012, hi: 0.03, ao: 1.1, glsl: /* glsl */ `
void layer(vec2 uv){
  float n0 = fb(uv, ivec2(5), 4, 1), n1 = fb(uv, ivec2(24), 4, 11), n2 = fb(uv, ivec2(130), 2, 21), den = smoothstep(-.55, .22, n0 + n1 * .45); Z = n0 * .008 + n1 * .005 + n2 * .0015; BEND = .28;
  Peb p = peb(uv * 40., ivec2(40), 25, .1, .3, .3); A = mix(vec3(.275, .21, .137), vec3(.35, .28, .19), sat(.5 + n1)) * (1. + n2 * .28); if(p.d < 1.){ Z += p.h * .04; A = mix(vec3(.40, .36, .29), vec3(.28, .25, .21), p.id.x); }
  A = mix(A, vec3(.24, .195, .12) * (1. + n2 * .5), den * .60);
  for(int k = 0; k < 10; k++){ float f = float(k) / 9.; int n = 17 + k * 3; vec4 s = straw(uv * float(n) + f * 3., ivec2(n), 31 + k * 7, 1.5, .042, gn(uv * 3., ivec2(3), 90 + k) * 2.2, 2.2, mix(.40, 1., den)); if(s.x > 0.){ float w = s.x * (.40 + .60 * den);
    vec3 c = mix(vec3(.23, .185, .105), vec3(.52, .43, .262), sat(f * .75 + s.z * .45)); c = mix(c, vec3(.29, .285, .155), .55 * step(.82, s.z) * (1. - f)); c = mix(c, vec3(.41, .38, .32), .7 * step(s.z, .14)); A = mix(A, c * (.80 + .30 * abs(s.y)), w); Z += w * (.0030 + .0018 * f) * (1. - s.y * s.y * .6); } }
  A *= 1. + n0 * .16; R = .92; }` },

  rock: { lo: -0.24, hi: 0.15, ao: 1.3, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + vec2(.030, .022) * vec2(fb(uv, ivec2(4), 6, 1), fb(uv, ivec2(4), 6, 11)); float n0 = fb(uv, ivec2(3), 6, 15), n1 = fb(uv, ivec2(13, 17), 5, 51), n2 = fb(uv, ivec2(80, 100), 3, 61);
  float Y = w.y * 9. + .75 * gn(uv * vec2(2, 3), ivec2(2, 3), 21) + .22 * gn(uv * vec2(7, 6), ivec2(7, 6), 22), b = floor(Y), t = Y - b; vec3 h = h1(wr(int(b), 9), 31), h2 = h1(wr(int(b) + 1, 9), 31); // beds
  float lip = smoothstep(.0, .10, t) * (1. - smoothstep(.80, 1., t)), bed = mix(h.x, h2.x, smoothstep(.78, 1., t));
  Vor v = cel(vec2(w.x * 6. + h.y * 6., Y * .667), ivec2(6, 6), 41, .85, .35, 14.), v2 = cel(w * vec2(17, 21), ivec2(17, 21), 45, .9, .3, 12.); vec3 g = h3(ivec2(v.id.xy * 4000.), FREE, 43), g2 = h3(ivec2(v2.id.xy * 4000.), FREE, 44);
  float open_ = smoothstep(-.15, .35, fb(uv, ivec2(7), 3, 47)), crack = smoothstep(.10, .0, v.e + n1 * .06) * open_ * lip, chip = smoothstep(.12, .0, v2.e + n1 * .10) * smoothstep(.0, .4, fb(uv + .4, ivec2(6), 3, 48)), rd = ridge(uv + .03 * n1, ivec2(5, 7), 6, 71);
  float fine = smoothstep(.90, .99, ridge(uv + .05 * vec2(n1, -n0), ivec2(4, 5), 2, 81)) * smoothstep(-.1, .3, n0), in1 = smoothstep(.0, .16, v.e) * lip, in2 = smoothstep(.0, .14, v2.e); // planes meet, they do not jump
  Z = (bed - .5) * .11 * smoothstep(-.4, .3, n0) + n0 * .06 + (rd - .62) * .11 + (dot(v.d, g.xy - .5) * .15 + (g.z - .5) * .05) * in1 + dot(v2.d, g2.xy - .5) * .050 * in2 + n1 * .030 + n2 * .010 - (1. - lip) * .030 * h.z - crack * .050 - chip * .014 - fine * .016;
  A = mix(vec3(.455, .42, .35), vec3(.345, .325, .29), sat(h.y * .7 + n1 * .5 + .15 + n0 * .3)); A = mix(A, vec3(.475, .37, .245), .50 * smoothstep(.05, .55, fb(uv, ivec2(4, 9), 4, 91) + h.z * .3 - .12)); A *= 1. + n1 * .26 + n2 * .24 + (g.x - .5) * .14 + (g2.z - .5) * .10; A = mix(A, vec3(.53, .50, .44), .45 * smoothstep(.62, .9, rd));
  A = mix(A, vec3(.225, .21, .185), .62 * smoothstep(.06, .46, fb(uv, ivec2(9, 6), 5, 101))); A = mix(A, vec3(.37, .355, .235), .45 * smoothstep(.32, .46, fb(uv, ivec2(21), 3, 111))); A = mix(A, vec3(.46, .34, .16), .35 * smoothstep(.36, .46, fb(uv + .5, ivec2(26), 3, 115))); A *= 1. - .50 * max(crack, fine) - .18 * (1. - lip) * h.z - .2 * chip; R = .9 + n2 * .06; }` },

  paving: { lo: -0.032, hi: 0.016, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .013 * vec2(fb(uv, ivec2(7), 5, 3), fb(uv, ivec2(7), 5, 13)); Vor v = cel(w * 5., ivec2(5), 21, .80, .38, 22.); vec3 g = h3(ivec2(v.id.xy * 4000.), FREE, 5), g1 = h3(ivec2(v.id.yx * 4000.), FREE, 6); vec2 L = v.d * .6 + v.id.xy * 70.;
  float n1 = fr(L * 3., 5, 31), n2 = fr(L * 16., 4, 41), n3 = fr(L * 75., 3, 51), old = sat(g1.x + n1), e = v.e * .6 + n2 * .012 - .10 * pow(max(0., fr(L * 5., 3, 55) + .02), 1.6), face = smoothstep(.008, .030 + .025 * old, e), gap = 1. - smoothstep(.008, .018, e);
  float cr = step(.72, g.z) * smoothstep(.010, .003, abs(dot(v.d, normalize(g.xy - .5)) + .16 * n1 + .04 * n2)) * face, pit = smoothstep(.36, .64, gn(L * 36., FREE, 81) + .25 * gn(L * 8., FREE, 82)) * smoothstep(-.2, .5, n1);
  float m = fb(uv, ivec2(44), 4, 71), fill = smoothstep(-.25, .3, fb(uv, ivec2(4), 3, 75)); Peb p = peb(uv * 70., ivec2(70), 81, .16, .42, .6); BEND = .3; vec4 s = straw(uv * 28., ivec2(28), 85, .9, .06, 0., 6.28, .95);
  float dirt = -.024 + .012 * fill + m * .006 + p.h * .02, slab = n1 * .007 + n2 * .0030 + n3 * .0010 + (g.x - .5) * .013 + dot(v.d, g.yz - .5) * .022 - pit * .0035 - cr * .008; Z = max(dirt, mix(-.03, slab, smoothstep(.0, .030, e)));
  A = mix(vec3(.445, .405, .335), vec3(.33, .31, .27), v.id.z); A = mix(A, vec3(.44, .36, .26), .55 * smoothstep(.70, .95, g.y)); A = mix(A, vec3(.265, .255, .235), .6 * smoothstep(.80, .98, g1.y)); A *= 1. + n1 * .26 + n2 * .20 + n3 * .14 - pit * .22 - cr * .55; float worn = smoothstep(-.25, .4, fb(uv, ivec2(3), 4, 91)) * smoothstep(.03, .12, e) * (1. - .5 * old); A = mix(A, A * 1.12 + .02, worn);
  A = mix(A, vec3(.24, .215, .175), .50 * smoothstep(.05, .48, fb(uv, ivec2(6), 5, 93))); vec3 dt = mix(vec3(.31, .245, .17), mix(vec3(.36, .32, .26), vec3(.24, .21, .17), p.id.x), step(p.d, 1.) * .7) * (1. + m * .35); A = mix(A, dt, .35 * smoothstep(.0, .5, fb(uv + .3, ivec2(5), 4, 94)));
  dt = mix(dt, mix(vec3(.40, .34, .19), vec3(.235, .245, .125), step(.55, s.z)), s.x * .85 * smoothstep(-.15, .25, fb(uv, ivec2(6), 3, 95))); A = mix(A, dt, max(gap, smoothstep(-.002, .003, dirt - slab))); R = mix(.95, .82 - .20 * worn + n2 * .08, face); }` },

  thatch: { lo: -0.03, hi: 0.035, ao: 1.2, glsl: /* glsl */ `
void layer(vec2 uv){
  float rag = .10 * gn(uv * vec2(3, 1), ivec2(3, 1), 1) + .05 * gn(uv * vec2(40, 1), ivec2(40, 1), 2) + .22 * (h1(wr(int(floor(uv.x * 170.)), 170), 3).x - .5), Y = uv.y * 4. + rag, t = fract(Y); int c = wr(int(floor(Y)), 4); vec2 w = uv + vec2(.006 * gn(uv * vec2(5, 4), ivec2(5, 4), 5 + c), 0.);
  float a = gn(w * vec2(190, 7), ivec2(190, 7), 11 + c * 3), b = gn(w * vec2(90, 5), ivec2(90, 5), 12 + c * 3), d = gn(w * vec2(26, 4), ivec2(26, 4), 13 + c * 3), n = fb(uv, ivec2(5), 4, 31); vec4 s = straw(uv * vec2(22, 22), ivec2(22), 41, 1.3, .06, 1.57, .9, .5), s2 = straw(uv * vec2(28, 28) + .5, ivec2(28), 45, 1.2, .06, 1.57, 1.6, .25);
  Z = (1. - t) * .020 * (.6 + .4 * n) - .006 + a * .0045 + b * .005 + d * .007 + n * .008 + s.x * .005 + s2.x * .006; float ends = smoothstep(.10, .0, t), under = smoothstep(.80, 1., t) * (.35 + .65 * smoothstep(-.35, .35, d + n));
  A = mix(vec3(.385, .305, .185), vec3(.265, .212, .138), sat(.5 + d * .5 + n * .6)); A = mix(A, vec3(.30, .275, .23), .68 * smoothstep(-.1, .5, fb(uv, ivec2(4, 3), 4, 51))); A *= 1. + a * .40 + b * .26; A = mix(A, vec3(.56, .455, .27), s.x * (.35 + .4 * s.z)); A = mix(A, vec3(.50, .41, .25), s2.x * .55); A = mix(A, vec3(.50, .39, .22) * (1. + a * .4), ends * .4); A *= 1. - .34 * under; K = 1. - .30 * under; R = .9; }` },

  canvas: { lo: -0.006, hi: 0.008, glsl: /* glsl */ `
void layer(vec2 uv){
  const float N = 116.; float n0 = fb(uv, ivec2(3), 5, 1), n1 = fb(uv, ivec2(16), 4, 11); vec2 w = uv + .0035 * vec2(gn(uv * 6., ivec2(6), 21), gn(uv * 6., ivec2(6), 22)); vec2 q = w * N; ivec2 I = ivec2(floor(q)); vec2 f = abs(sin(q * PI)); bool up = ((I.x + I.y) & 1) == 0;
  vec3 ta = h1(wr(I.x, 116), 31), tb = h1(wr(I.y, 116), 32); float slub = max(smoothstep(.90, .97, ta.x) * smoothstep(-.1, .3, gn(uv * vec2(1, 6), ivec2(1, 6), 33)), smoothstep(.88, .96, tb.x) * smoothstep(-.1, .3, gn(uv * vec2(6, 1), ivec2(6, 1), 34)));
  float th = up ? f.x * .75 + .25 : f.y * .75 + .25, tone = up ? ta.y : tb.y; float sx = abs(fract(uv.x * 2. + .5) - .5) * .75, flap = smoothstep(.024, .020, fract(uv.x * 2.) * .75), st = max(smoothstep(.0035, .0015, abs(fract(uv.x * 2.) * .75 - .004)), smoothstep(.0035, .0015, abs(fract(uv.x * 2.) * .75 - .019))) * step(.35, fract(uv.y * 62.));
  float cr = ridge(uv + .03 * n0, ivec2(3, 4), 3, 41); Z = th * .0018 + slub * .0012 + n0 * .005 + n1 * .0012 + flap * .0022 - st * .0012 + smoothstep(.75, .95, cr) * .0035;
  A = vec3(.565, .505, .405) * (.86 + .20 * tone) * (.72 + .34 * th) * (1. + n0 * .10); A = mix(A, A * vec3(1.10, 1.08, 1.03), slub); A = mix(A, vec3(.43, .345, .225), .50 * smoothstep(.05, .5, fb(uv, ivec2(4), 5, 51))); A = mix(A, vec3(.36, .31, .24), .45 * smoothstep(.22, .5, fb(uv + .3, ivec2(7, 2), 4, 61))); A = mix(A, vec3(.30, .22, .13), st * .8); A *= 1. - .22 * smoothstep(.030, .022, sx) * (1. - flap); R = .93; }` },

  terracotta: { lo: -0.006, hi: 0.005, glsl: /* glsl */ `
void layer(vec2 uv){
  float n0 = fb(uv, ivec2(3), 5, 1), n1 = fb(uv, ivec2(20), 4, 11), n2 = fb(uv, ivec2(140), 2, 21), y = uv.y + .004 * gn(uv * vec2(3, 5), ivec2(3, 5), 25), wh = gn(vec2(uv.x * 2., y * 60.), ivec2(2, 60), 31) * .6 + gn(vec2(uv.x * 3., y * 140.), ivec2(3, 140), 32) * .4; Vor c = vor((uv + .02 * vec2(n1, n0)) * 5., ivec2(5), 42, 1.);
  float pit = smoothstep(.40, .66, gn(uv * 90., ivec2(90), 41)), rub = smoothstep(.20, .40, fb(uv + .2, ivec2(5, 7), 6, 45)), hair = smoothstep(.010, .003, c.e) * smoothstep(.10, .32, n0);
  Z = wh * .0010 + n0 * .0022 + n1 * .0008 + n2 * .0003 - pit * .0013 - rub * .0006 - hair * .0015; A = mix(vec3(.43, .20, .112), vec3(.335, .145, .078), sat(.5 + n0)); A = mix(A, vec3(.47, .285, .175), .50 * smoothstep(-.05, .5, fb(uv, ivec2(4, 6), 5, 51))); A *= 1. + wh * .12 + n1 * .15 + n2 * .20;
  A = mix(A, vec3(.135, .085, .062), .62 * smoothstep(.12, .52, fb(uv + .37, ivec2(3), 5, 61))); A = mix(A, vec3(.46, .345, .25), rub * .45); A = mix(A, vec3(.50, .44, .355), .32 * smoothstep(.16, .5, fb(uv, ivec2(9, 5), 4, 71))); A *= 1. - .30 * pit - .4 * hair; R = .74 + n1 * .10 + rub * .15; }` },

  marble: { lo: -0.007, hi: 0.005, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .10 * vec2(fb(uv, ivec2(2), 5, 1), fb(uv, ivec2(2), 5, 11)); float a = 1. - abs(gn(w * vec2(3, 5), ivec2(3, 5), 21)) * 1.5, b = 1. - abs(gn(w * vec2(7, 11) + .5, ivec2(7, 11), 22)) * 1.5, n0 = fb(uv, ivec2(4), 5, 31), n1 = fb(uv, ivec2(40), 4, 41), n2 = fb(uv, ivec2(150), 2, 45); Vor v = vor(uv * 60., ivec2(60), 51, 1.);
  float ve = pow(sat(a), 9.) * smoothstep(-.35, .3, n0) + .5 * pow(sat(b), 14.) * smoothstep(-.1, .4, fb(uv, ivec2(5), 3, 55)), sug = smoothstep(-.05, .45, fb(uv, ivec2(5), 5, 61)), pit = smoothstep(.32, .1, v.f) * step(.80, v.id.x) * (.3 + sug); // sugared where rain has reached it
  float hair = smoothstep(.985, .998, 1. - abs(gn(w * 4. + .3, ivec2(4), 65))) * smoothstep(.0, .3, n0);
  Z = n0 * .0028 + n1 * .0007 * (1. + 2. * sug) + n2 * .0005 * (1. + 2. * sug) - ve * .0006 - pit * .0024 - hair * .003; A = mix(vec3(.665, .635, .575), vec3(.60, .56, .485), sat(.5 + n0)); A = mix(A, vec3(.42, .42, .42), ve * .62); A = mix(A, vec3(.60, .49, .345), .42 * smoothstep(.05, .5, fb(uv + .21, ivec2(3, 4), 5, 71)));
  A = mix(A, vec3(.36, .335, .29), .45 * smoothstep(.16, .55, fb(uv, ivec2(22, 2), 4, 81))); A *= 1. + n1 * .10 + n2 * .08 - pit * .35 - hair * .5; R = .58 + sug * .28 + n1 * .06; }` },

  bronze: { lo: -0.005, hi: 0.004, glsl: /* glsl */ `
float dents(vec2 p, ivec2 n, int s){ ivec2 P = ivec2(floor(p)); vec2 f = fract(p); float a = 0.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec3 h = h3(P + ivec2(x, y), n, s); vec2 q = vec2(x, y) + .15 + .7 * h.xy - f; a += exp(-8. * dot(q, q) + h.z * .8); } return -log(a) / 8.; }
void layer(vec2 uv){
  vec2 w = uv + .016 * vec2(gn(uv * 5., ivec2(5), 1), gn(uv * 5., ivec2(5), 2)); float n0 = fb(uv, ivec2(3), 5, 21), n1 = fb(uv, ivec2(24), 4, 31), n2 = fb(uv, ivec2(150), 2, 41), d1 = dents(w * 17., ivec2(17), 11), d2 = dents(w * 29. + .5, ivec2(29), 12);
  BEND = .2; float sc = straw(uv * vec2(7, 9), ivec2(7, 9), 52, 1.3, .010, .4, 1.6, .6).x, hol = smoothstep(.12, .52, fb(uv, ivec2(7), 6, 61) + .5 * d1); // verdigris sits in the hollows
  Z = d1 * .0026 + d2 * .0007 + n0 * .0022 + n1 * .0003 + n2 * .0001 - sc * .0004; A = mix(vec3(.74, .525, .275), vec3(.54, .355, .175), sat(.45 + n0 * .7 + n1 * .5)); A = mix(A, vec3(.31, .19, .10), .55 * smoothstep(-.05, .5, fb(uv, ivec2(4), 5, 71))); A = mix(A, vec3(.135, .20, .145), hol * .50); A *= 1. + n2 * .10 + sc * .35; R = .33 + .12 * n1 + .36 * hol + .12 * smoothstep(-.1, .5, n0); }` },

  shingle: { lo: -0.03, hi: 0.035, ao: 1.4, glsl: /* glsl */ `
void layer(vec2 uv){
  Peb a = peb(uv * 13., ivec2(13), 1, .24, .60, .62), b = peb(uv * 27., ivec2(27), 2, .28, .62, .86), c = peb(uv * 58., ivec2(58), 3, .30, .60, .96); float n0 = fb(uv, ivec2(4), 4, 11), n1 = fb(uv, ivec2(50), 4, 21), n2 = fb(uv, ivec2(150), 2, 25);
  float ha = a.h * .154 * .55, hb = b.h * .074 * .75, hc = c.h * .0345 * .8, g = -.018 + n1 * .004; vec3 id = vec3(0); float st = 0., d = 1.; Z = g; if(hc - .016 > Z && c.d < 1.){ Z = hc - .016; id = c.id; st = 1.; d = c.d; } if(hb - .015 > Z && b.d < 1.){ Z = hb - .015; id = b.id; st = 1.; d = b.d; } if(ha - .015 > Z && a.d < 1.){ Z = ha - .015; id = a.id; st = 1.; d = a.d; } Z += n0 * .006;
  vec3 s = id.x < .30 ? vec3(.46, .43, .375) : id.x < .55 ? vec3(.29, .28, .265) : id.x < .72 ? vec3(.56, .53, .47) : id.x < .86 ? vec3(.43, .315, .215) : vec3(.225, .20, .19); s *= .80 + .40 * id.y; float band = smoothstep(.75, .95, sin((uv.x * cos(id.z * 6.3) + uv.y * sin(id.z * 6.3)) * 260. + id.y * 9.)) * step(.72, id.z); s = mix(s, vec3(.62, .59, .53), band * .6);
  s *= 1. + n1 * .20 + n2 * .16; A = mix(vec3(.30, .25, .185) * (1. + n1 * .4 + n2 * .3), s, st); A *= mix(1., .62, st * smoothstep(.70, 1., d)); R = mix(.95, .66 + n1 * .10, st); }` },

  mud: { lo: -0.05, hi: 0.036, glsl: /* glsl */ `
void layer(vec2 uv){
  float n0 = fb(uv, ivec2(4), 5, 1), n1 = fb(uv, ivec2(15), 5, 11), n2 = fb(uv, ivec2(90), 3, 21); Z = n0 * .030 + n1 * .020 + n2 * .0026; float rim = 0., pr = 0.;
  for(int k = 0; k < 3; k++){ int n = 5 + k * 2; vec2 p = uv * float(n) + float(k) * .37; ivec2 P = ivec2(floor(p)); vec2 f = fract(p); for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ ivec2 g = ivec2(x, y); vec3 a = h3(P + g, ivec2(n), 31 + k), b = h3(P + g, ivec2(n), 41 + k); if(b.x > .62) continue;
      vec2 q = rot(b.y * 6.28) * ((f - vec2(g) - .15 - .7 * a.xy) * 3. / float(n)); q.x *= b.z > .5 ? 1. : -1.; q += .020 * vec2(n1, n0); q *= .88 + .3 * b.y; float d = smin(length((q - vec2(.006, .062)) * vec2(1., .70)) - .049, smin(length((q + vec2(.004, .086)) * vec2(1., .86)) - .034, tap(q, vec2(.012, .04), vec2(.008, -.06), .030, .024), .03), .035) + n2 * .006; // a man's foot, 28 cm
      float dp = smoothstep(.014, -.020, d) * (.35 + .75 * a.z * a.z); Z -= dp * .030 * (1. + .35 * smoothstep(.02, -.12, q.y)); pr = max(pr, dp); rim = max(rim, smoothstep(.045, .010, d) * smoothstep(-.004, .008, d) * (.4 + .6 * a.z)); } }
  Z += rim * .012 * (.7 + n1 * 1.4); Vor v = cel(uv * 26. + n1 * 1.6, ivec2(26), 51, 1., .5, 8.); float clod = sqrt(sat(v.e * 2.2)) * smoothstep(-.20, .25, n0 + rim * .5 + v.id.x * .3 - .2); Z += clod * .010; float wet = smoothstep(-.006, -.026, Z + n2 * .003);
  A = mix(vec3(.205, .15, .100), vec3(.150, .106, .070), sat(.5 + n1)); A = mix(A, vec3(.275, .212, .147), .8 * smoothstep(.000, .026, Z)); A *= 1. + n2 * .28 + n1 * .18; A = mix(A, vec3(.088, .064, .044), wet * .8); BEND = .3; vec4 s = straw(uv * 20., ivec2(20), 61, 1., .035, 0., 6.28, .45); A = mix(A, vec3(.36, .29, .18), s.x * .6 * (1. - wet)); Z += s.x * .0015; R = mix(.86, .22, wet); }` },

  roofclay: { lo: -0.012, hi: 0.012, glsl: /* glsl */ `
void layer(vec2 uv){
  float n0 = fb(uv, ivec2(3), 5, 1), n1 = fb(uv, ivec2(18), 5, 11), n2 = fb(uv, ivec2(110), 3, 21); vec2 w = uv + .022 * vec2(fb(uv, ivec2(9), 4, 31), fb(uv, ivec2(9), 4, 41)); Vor v = vor(w * 9., ivec2(9), 51, .9), pt = vor(uv * 2. + .3 * vec2(n0, n1), ivec2(2), 55, .9);
  float dry = smoothstep(-.2, .3, fb(uv, ivec2(4), 3, 61)), cr = smoothstep(.030, .008, v.e) * dry, worn = smoothstep(.26, .40, fb(uv + .5, ivec2(4), 5, 71)); // where the reeds under the clay show
  float ry = uv.y * 62. + 1.2 * gn(uv * vec2(3, 5), ivec2(3, 5), 81), rd = sqrt(sat(1. - pow(fract(ry) * 2. - 1., 2.))); vec3 ri = h1(wr(int(floor(ry)), 62), 82); vec4 s = straw(uv * 30., ivec2(30), 91, .7, .05, 0., 6.28, .8);
  float patch_ = step(.60, pt.id.x) * smoothstep(.02, .05, pt.e); Z = n0 * .008 + n1 * .0028 + n2 * .0010 - cr * .0065 + s.x * .0012 + patch_ * .0016; Z = mix(Z, -.008 + rd * .012 + (ri.x - .5) * .004 + n2 * .001, worn);
  A = mix(vec3(.475, .395, .295), vec3(.385, .31, .225), sat(.5 + n0 + n1 * .5)); A = mix(A, vec3(.52, .44, .335), patch_ * .5); A *= 1. + n1 * .14 + n2 * .14; A = mix(A, mix(vec3(.62, .51, .32), vec3(.40, .30, .18), s.z), s.x * .7); A = mix(A, vec3(.36, .29, .215), .45 * smoothstep(.1, .5, fb(uv, ivec2(5), 5, 101))); A *= 1. - .5 * cr; A = mix(A, mix(vec3(.40, .315, .18), vec3(.27, .20, .12), ri.y) * (.55 + .6 * rd) * (1. + n2 * .3), worn); R = .93; }` },

  fresco: { lo: -0.008, hi: 0.003, glsl: /* glsl */ `
const vec3 RED = vec3(.37, .072, .042), BLU = vec3(.055, .165, .31), PAL = vec3(.42, .55, .58), OCH = vec3(.56, .345, .105), WHI = vec3(.74, .68, .56), BLK = vec3(.035, .030, .028);
float aa(float d){ return smoothstep(.004, -.004, d); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = b - a; return length(p - a - q * clamp(dot(p - a, q) / dot(q, q), 0., 1.)); }
vec3 dolphin(vec3 c, vec2 p, float s){ // about a metre long, swimming to +x
  p /= s; float cy = .10 - .62 * p.x * p.x + .10 * p.x, x = p.x; vec2 q = vec2(x, p.y - cy); float t = sat((x + .50) / .90), w = .108 * pow(sin(pow(t, .78) * PI * .93 + .10), 1.05); float d = max(abs(q.y + .012) - w, max(-.50 - x, x - .44)) * .9;
  d = min(d, tap(q, vec2(.36, -.030), vec2(.52, -.046), .030, .008)); d = min(d, tap(p, vec2(.00, .17), vec2(-.17, .285), .045, .006)); d = min(d, tap(q, vec2(.17, -.06), vec2(.05, -.21), .034, .008)); d = min(d, min(tap(p, vec2(-.47, -.085), vec2(-.64, -.045), .022, .010), tap(p, vec2(-.47, -.085), vec2(-.585, -.235), .022, .010))); // beak, fins, flukes
  vec3 b = q.y < -.030 + .014 * sin(x * 26.) ? WHI : BLU; b = mix(b, OCH, aa(abs(q.y + .012 - .012 * sin(x * 21.)) - .013) * step(-.40, x) * step(x, .33)); b = mix(b, WHI, aa(length(q - vec2(.335, .018)) - .017)); b = mix(b, BLK, aa(length(q - vec2(.335, .018)) - .008)); b = mix(b, BLK, aa(abs(d + .006) - .007)); return mix(c, b, aa(d)); }
void layer(vec2 uv){
  vec2 m = uv * 4. + .010 * vec2(fb(uv, ivec2(9), 3, 1), fb(uv, ivec2(9), 3, 5)); float y = m.y, x = m.x, hand = fb(uv, ivec2(60), 3, 11); vec3 c = WHI; y += hand * .006;
  if(y < .92){ float px = fract(x) - .5; vec2 q = uv + .05 * vec2(fb(uv, ivec2(6), 4, 21), fb(uv, ivec2(6), 4, 25)); float vn_ = sin((q.x * 30. + q.y * 24. + 3. * fb(q, ivec2(8), 3, 31)) * TAU * .5); float o = mod(floor(x), 2.); c = o < .5 ? mix(OCH, OCH * vec3(.62, .45, .42), smoothstep(.35, .8, vn_)) : mix(PAL * .92, BLU * 1.25, smoothstep(.45, .9, vn_)); c = mix(c, WHI, aa(abs(abs(px) - .478) - .008)); c = mix(c, RED * .8, aa(.490 - abs(px))); c = mix(c, WHI, aa(abs(y - .035) - .010)); c = mix(c, RED * .7, aa(y - .025)); }
  else if(y < 1.06){ c = y < .955 ? BLK : y < .985 ? WHI : y < 1.03 ? RED : BLK; }
  else if(y < 1.24){ float p = fract(x * 2.5) - .5; vec2 q = vec2(p * .4, y - 1.06); c = PAL * 1.12; float cr = q.y - (.050 + .055 * smoothstep(-.20, .10, q.x)); vec2 o = q - vec2(.085, .098); float r = length(o), an = atan(o.y, o.x); float sp = abs(fract(r / .034 - an / TAU + .25) - .5) * .034 - .008; c = mix(c, BLU, aa(cr)); c = mix(c, BLU, aa(max(r - .058, sp)) ); c = mix(c, WHI, aa(max(abs(cr) - .006, .050 - r))); }
  else if(y < 2.10){ vec2 p = vec2(x, y); c = mix(PAL * vec3(1.12, 1.10, 1.02), WHI, .35); float wv = abs(fract((y - 1.24) * 7. + .22 * sin(x * TAU * 1.5) + .1 * sin(x * TAU * 3.25)) - .5); c = mix(c, PAL * .86, .55 * aa((wv - .10) * .12)); for(int i = 0; i < 9; i++){ vec3 h = h1(i, 41); vec2 q = vec2(mod(x - h.x * 4. + 2., 4.) - 2., y - 1.34 - h.y * .62); q.x *= h.z > .5 ? 1. : -1.; float b = length(q * vec2(.42, 1.)) - .030, t = max(abs(q.y) - .030 * sat((-q.x - .05) * 14.), abs(q.x + .085) - .030), d = min(b, t); c = mix(c, h.z > .3 ? RED : OCH, aa(d)); c = mix(c, BLK, aa(abs(d) - .003) * .8); }
    for(int i = -1; i <= 1; i++){ c = dolphin(c, vec2(x - 1.05 + float(i) * 4., y - 1.70), .92); c = dolphin(c, vec2(-(x - 3.0 + float(i) * 4.), y - 1.62) * vec2(-1., 1.), .92); }
    for(int i = 0; i < 9; i++){ vec3 h = h1(i, 51); float X = mod(x - h.x * 4. + 2., 4.) - 2., hh = .05 + .07 * h.y, a = atan(y - 1.24, X), d = length(vec2(X * .62, y - 1.24)) - hh * (.85 + .15 * abs(sin(a * 4. + h.z * 9.))); c = mix(c, h.z > .5 ? RED * 1.1 : OCH, aa(d)); c = mix(c, BLK, aa(abs(d) - .004) * .7); c = mix(c, WHI, aa(abs(d + hh * .45) - .004) * .7); } }
  else if(y < 2.27){ c = y < 2.125 ? BLK : y < 2.155 ? WHI : y < 2.215 ? OCH : y < 2.245 ? WHI : BLK; }
  else if(y < 2.79){ c = RED; const float P = .5, RR = .172, PT = .086; float k = floor(x / P), u = x / P - k, z = y - 2.53; // spirals running into one another
    float b = abs(z - RR * cos(u * PI)) * inversesqrt(1. + pow(RR * PI / P * sin(u * PI), 2.)) - .0125; for(int i = 0; i < 2; i++){ vec2 q = vec2(x - (k + float(i)) * P, z); float r = length(q), a = atan(q.y, q.x), s = abs(fract(2. * (r - RR) / PT + a / PI) - .5); s = (.5 - s) * PT * .5 - .0125; if(r < RR + .004) b = min(max(s, r - RR - .012), max(b, RR - .014 - r)); c = mix(c, OCH, aa(length(vec2((u - float(i)) * P, abs(z) - .222)) - .016)); } c = mix(c, WHI, aa(b)); for(int i = 0; i < 2; i++){ float r = length(vec2(x - (k + float(i)) * P, z)); c = mix(c, WHI, aa(r - .034)); c = mix(c, BLU, aa(r - .024)); } }
  else if(y < 2.98){ c = y < 2.815 ? BLK : y < 2.85 ? WHI : y < 2.915 ? BLU : y < 2.95 ? WHI : BLK; }
  else if(y < 3.86){ c = mix(WHI, vec3(.68, .57, .40), .35); vec2 q = vec2(fract(x * 2. + floor((y - 2.98) * 3.4) * .5) - .5, fract((y - 2.98) * 3.4) - .5) * vec2(.5, .294); float r = length(q), a = atan(q.y, q.x); c = mix(c, BLU, aa(r - .060 - .008 * cos(a * 8.))); c = mix(c, WHI, aa(r - .046 - .008 * cos(a * 8.))); c = mix(c, RED, aa(r - .022)); }
  else { c = y < 3.90 ? BLK : y < 3.93 ? WHI : RED; }
  float n0 = fb(uv, ivec2(4), 5, 61), n1 = fb(uv, ivec2(30), 4, 71), n2 = fb(uv, ivec2(150), 2, 81); c *= .90 + .20 * hand + n1 * .14 + n0 * .12; vec3 pl = vec3(.66, .59, .47) * (1. + n1 * .14 + n2 * .12); float fade = smoothstep(.05, .55, n0 + n1 * .5) * .55; c = mix(c, mix(c, pl, .55), fade);
  vec2 w = uv + .02 * vec2(n1, fb(uv, ivec2(12), 4, 91)); Vor v = vor(w * 7., ivec2(7), 95, .95); float cr = smoothstep(.014, .003, v.e) * smoothstep(-.15, .25, fb(uv, ivec2(5), 3, 97)), los = fb(uv + .13, ivec2(6), 5, 101) + .12 * n1, f = smoothstep(.62, .64, los) /* the big losses are put in on the wall itself, or every dolphin has lost the same tail */, sc = smoothstep(.40, .48, fb(uv + .6, ivec2(40, 34), 4, 111) + .25 * n0); c = mix(c, pl, max(sc * .8, 0.)); c *= 1. - .5 * cr;
  A = mix(c, vec3(.47, .385, .275) * (1. + n1 * .3 + n2 * .3), f); Z = n0 * .0025 + n1 * .0007 + n2 * .0003 - cr * .0025 - f * .0055 - sc * .0006; R = mix(.62 + .12 * fade + n1 * .06, .95, f); }` },

  hide: { lo: -0.008, hi: 0.009, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .020 * vec2(fb(uv, ivec2(4), 4, 1), fb(uv, ivec2(4), 4, 11)); Vor v = vor(w * 3., ivec2(3), 21, .75); vec3 g = h3(ivec2(v.id.xy * 4000.), FREE, 23); vec2 L = v.d * .5 + v.id.xy * 60.; float a = g.x * 6.28; vec2 q = rot(a + .9 * fr(L * 2., 2, 31)) * L;
  float fur = gn(q * vec2(28., 260.), FREE, 41) * .6 + gn(q * vec2(60., 420.), FREE, 42) * .4, n0 = fr(L * 3., 4, 51), n1 = fr(L * 14., 4, 61), cr = ridge(uv + .02 * n1, ivec2(7), 4, 65), e = v.e * .5, t = dot(L, vec2(-v.en.y, v.en.x)); float seam = smoothstep(.012, .002, e), fold = smoothstep(.045, .012, e), st = smoothstep(.0045, .002, abs(fract(t / .034) - .5) * .034) * smoothstep(.026, .022, e), hole = smoothstep(.006, .003, length(vec2((fract(t / .034) - .5) * .034, e - .025)));
  Z = fur * .0009 + n0 * .0030 + n1 * .0012 + fold * .0032 - seam * .0065 + st * .0016 - hole * .003 + smoothstep(.72, .95, cr) * .0016; vec3 b = g.y < .35 ? vec3(.33, .175, .085) : g.y < .62 ? vec3(.215, .125, .07) : g.y < .85 ? vec3(.42, .275, .155) : vec3(.145, .09, .06); float sp = smoothstep(.06, .14, fr(L * 4.2 + 9., 3, 71) + (g.z - .62) * .8); A = mix(b, vec3(.60, .515, .40), sp * step(.35, g.z)); A *= 1. + fur * .32 + n0 * .20 + n1 * .14;
  A = mix(A, vec3(.40, .29, .19), .45 * smoothstep(.15, .5, fb(uv, ivec2(6), 4, 81))); A = mix(A, vec3(.50, .40, .26), st * .8); A *= 1. - .65 * seam - .6 * hole; R = .80 + fur * .08; }` },

  charred: { lo: -0.024, hi: 0.009, ao: 1.4, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + vec2(.012, .018) * vec2(fb(uv, ivec2(5), 5, 1), fb(uv, ivec2(5), 5, 11)); Vor v = cel(w * vec2(15, 9), ivec2(15, 9), 21, .70, .45, 13.); float n1 = fb(uv, ivec2(20), 4, 31), gr = gn(w * vec2(130, 6), ivec2(130, 6), 41), g2 = gn(w * vec2(40, 3), ivec2(40, 3), 42), n2 = fb(uv, ivec2(140), 2, 45), e = v.e + n1 * .07 + gr * .02;
  float op = smoothstep(-.25, .25, fb(uv, ivec2(6), 3, 43)), ck = smoothstep(.12, .012, e) * mix(.25, 1., op), dome = sqrt(sat(e * 2.2)); // alligator skin of burnt wood
  Z = dome * .013 * mix(.4, 1., op) - .010 - ck * .010 + gr * .0014 + g2 * .0030 + n1 * .0025 + (v.id.x - .5) * .006; A = mix(vec3(.034, .031, .029), vec3(.018, .017, .017), v.id.y) * (1. + gr * .45 + n1 * .3); float ash = smoothstep(.10, .45, fb(uv, ivec2(7), 6, 51)) * (.35 + .65 * (1. - ck)); A = mix(A, vec3(.27, .26, .245) * (1. + n2 * .4), ash * .40); A = mix(A, vec3(.10, .055, .032), .55 * smoothstep(.22, .5, fb(uv + .4, ivec2(4), 5, 61))); R = mix(.50 + .18 * v.id.z, .95, max(ash, ck)); }` },

  wicker: { lo: -0.02, hi: 0.022, ao: 1.5, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .003 * vec2(gn(uv * 6., ivec2(6), 1), gn(uv * vec2(5, 9), ivec2(5, 9), 2)); float Y = w.y * 44.; int r = wr(int(floor(Y)), 44); vec3 h = h1(r, 11); float t = fract(Y) * 2. - 1., wv = sin(w.x * TAU * 6. + float(r & 1) * PI), rd = sqrt(sat(1. - t * t * 1.12)), hw = wv * .0095 + rd * .0085; float X = w.x * 12.; vec3 g = h1(wr(int(floor(X)), 12), 21); float s = (fract(X) * 2. - 1.) / .42, hs = abs(s) < 1. ? sqrt(1. - s * s) * .0145 - .002 : -.02; bool st = hs > hw;
  float gr = st ? gn(vec2(uv.x * 190., uv.y * 8.), ivec2(190, 8), 31) : gn(vec2(uv.x * 9., uv.y * 300.), ivec2(9, 300), 32), n1 = fb(uv, ivec2(9), 4, 41); Z = max(max(hs, hw), -.018) + gr * .0006; vec3 a = mix(vec3(.315, .262, .178), vec3(.205, .163, .112), h.x); a = mix(a, vec3(.40, .36, .27), .6 * step(.8, h.y)); if(st) a = mix(vec3(.265, .205, .135), vec3(.20, .15, .10), g.x); A = a * (1. + gr * .28 + n1 * .25); A *= mix(.30, 1., smoothstep(-.012, .008, Z)); R = .74; }` },

  net: { lo: -0.004, hi: 0.006, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .010 * vec2(gn(uv * 4., ivec2(4), 1), gn(uv * 4., ivec2(4), 2)) + .003 * vec2(gn(uv * 13., ivec2(13), 3), gn(uv * 13., ivec2(13), 4)); vec2 q = vec2(w.x + w.y, w.x - w.y) * 10.; vec2 f = abs(fract(q) - .5); float ln = (.5 - max(f.x, f.y)) * .0707, d = min(ln, 9.); ivec2 I = ivec2(floor(q + .5)); vec2 k = (fract(q + .5) - .5) * .0707; float kn = length(k) - .0075; float co = d - .0030; float s = min(co, kn);
  float tw = sin((f.x > f.y ? q.y : q.x) * TAU * 11. + (f.x > f.y ? k.x : k.y) * 900.); T = smoothstep(.0012, -.0008, s); float rd = sqrt(sat(1. - pow(max(0., d) / .0034, 2.))); Z = max(rd * .0032, sqrt(sat(1. - pow(length(k) / .0085, 2.))) * .0058) + tw * .0004; float n = fb(uv, ivec2(9), 4, 21); A = mix(vec3(.36, .285, .18), vec3(.25, .195, .125), sat(.5 + n)) * (1. + tw * .16) * (.7 + .3 * rd); R = .92; K = .85; }` },

  logs: { lo: -0.10, hi: 0.03, ao: 1.0, glsl: /* glsl */ `
void layer(vec2 uv){ // trunks laid one on another, eight to the repeat, clay pressed into the joints
  float Y = uv.y * 8. + .16 * gn(uv * vec2(2, 8), ivec2(2, 8), 3) + .05 * gn(uv * vec2(7, 8), ivec2(7, 8), 4); int c = wr(int(floor(Y)), 8); float t = fract(Y) * 2. - 1.; vec3 h = h1(c, 5), g = h1(c, 6); vec2 w = vec2(uv.x + h.x, (float(c) + .5 + t * .5) / 8.);
  float r = sqrt(max(0., 1. - t * t * .97)), a = asin(clamp(t, -1., 1.)); float f1 = gn(vec2(w.x * 5., a * 9. + float(c) * 31.), ivec2(5, 4096), 11), f2 = gn(vec2(w.x * 11., a * 24. + float(c) * 47.), ivec2(11, 4096), 12), n1 = fb(uv, ivec2(9, 12), 4, 21), n2 = fb(uv, ivec2(70, 80), 3, 25), nb = fb(uv, ivec2(3, 8), 4, 27);
  float bare = smoothstep(-.12, .10, nb + h.y * .5 - .2), crk = smoothstep(.80, .97, 1. - abs(gn(vec2(w.x * 3., a * 5. + float(c) * 13.), ivec2(3, 4096), 31)) * 1.4) * bare, fis = smoothstep(.62, .95, 1. - abs(gn(vec2(w.x * 9., a * 5.5 + float(c) * 19.), ivec2(9, 4096), 33)) * 1.5) * (1. - bare);
  float kn = 0.; for(int i = 0; i < 2; i++){ vec3 k = h1(c * 4 + i, 41); float dx = fract(w.x - k.x + .5) - .5; kn = max(kn, step(.4, k.z) * smoothstep(.030, .014, length(vec2(dx * 1.96, (a - (k.y - .5) * 1.8) * .12)))); }
  float log_ = r * .115 - .100 + f1 * .004 + f2 * .002 + n1 * .006 + (1. - bare) * .008 - crk * .010 - fis * .012 + kn * .008, clay = -.066 + fb(uv, ivec2(24), 4, 51) * .016; float cl = smoothstep(-.004, .006, clay - log_); Z = max(log_, clay) + n2 * .0015;
  vec3 wood = mix(vec3(.265, .195, .130), vec3(.185, .132, .088), sat(.5 + f1 * .6 + (g.x - .5))), bk = mix(vec3(.165, .130, .100), vec3(.225, .190, .155), sat(.5 + n1 + f2 * .5)); wood = mix(wood, vec3(.275, .250, .215), .75 * smoothstep(-.3, .5, n1 + g.y - .5)); A = mix(bk, wood, bare); A *= (1. + f1 * .22 + f2 * .24 + n2 * .22) * (.80 + .35 * h.z);
  A = mix(A, vec3(.060, .042, .030), max(crk * .85, fis * .70)); A = mix(A, vec3(.10, .065, .042), kn * .7); A = mix(A, vec3(.335, .275, .200) * (1. + n2 * .4 + n1 * .3), cl); K = mix(.45 + .55 * smoothstep(0., .75, r), .55, cl); R = .90; }` },

  bark: { lo: -0.055, hi: 0.03, ao: 1.3, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + vec2(.040, .030) * vec2(fb(uv, ivec2(4, 3), 5, 1), fb(uv, ivec2(4, 3), 5, 11)); float n1 = fb(uv, ivec2(18, 9), 5, 31), n2 = fb(uv, ivec2(110, 50), 3, 41), n0 = fb(uv, ivec2(3), 4, 35), fi = gn(w * vec2(90, 6), ivec2(90, 6), 45) * .6 + gn(w * vec2(170, 10), ivec2(170, 10), 46) * .4;
  float a = 1. - abs(gn(w * vec2(9, 2), ivec2(9, 2), 21)) * 1.5, b = 1. - abs(gn(w * vec2(20, 4) + .5, ivec2(20, 4), 22)) * 1.5, c = 1. - abs(gn(w * vec2(12, 9), ivec2(12, 9), 23)) * 1.7; float f1 = smoothstep(.62, .98, a), f2 = smoothstep(.70, .98, b) * (.4 + .6 * smoothstep(-.3, .2, n1)), f3 = smoothstep(.80, .98, c) * smoothstep(-.1, .3, n0);
  Z = -.042 * f1 - .016 * f2 - .014 * f3 + n1 * .014 + n0 * .012 + fi * .0032 + n2 * .0026; float hol = max(f1, max(f2 * .55, f3 * .5)); A = mix(vec3(.255, .212, .168), vec3(.180, .143, .110), sat(.5 + n1 + fi * .3)); A = mix(A, vec3(.315, .295, .26), .62 * smoothstep(-.05, .5, fb(uv, ivec2(5), 5, 61))); A *= 1. + n2 * .30 + fi * .28 + n1 * .18; A = mix(A, vec3(.066, .048, .036), hol * .86); A = mix(A, vec3(.36, .37, .28), .5 * smoothstep(.28, .44, fb(uv, ivec2(14), 3, 71)) * (1. - hol)); R = .93; }` },

  leaves: { lo: 0, hi: 0.02, ao: .6, glsl: /* glsl */ `
void leaf(vec2 p, vec2 at, float an, float len, float wid, float z, vec3 h, inout float top){ // a lance of an olive leaf
  vec2 q = rot(-an) * (p - at); q.y += .35 * (h.x - .5) * q.x * q.x / len; float t = q.x / len; if(t < -.02 || t > 1.02) return; float w = wid * pow(sat(4. * t * (1. - t)), .62) * (1. - .22 * t), d = abs(q.y) - w; float c = smoothstep(.0011, -.0011, d); if(c < .02 || z < top) return; top = z; T = max(T, c); if(c < .5) return;
  float rib = smoothstep(.0016, .0004, abs(q.y)), sd = sign(q.y), u = q.y / wid; bool pale = h.y > .66; vec3 a = pale ? vec3(.33, .355, .255) : mix(vec3(.125, .165, .062), vec3(.17, .205, .085), h.z); a = mix(a, vec3(.30, .275, .105), .7 * step(.93, h.x)); A = a * (1. - .16 * sat(u * 2. + .2)) * (.80 + .35 * t); A = mix(A, vec3(.33, .345, .20), rib * .7); Z = z * .02 + .003 * (1. - u * u) - rib * .0008; R = pale ? .72 : .46; }
void layer(vec2 uv){
  A = vec3(.14, .165, .075); T = 0.; Z = 0.; R = .6; vec2 c = floor(uv * 2.), p = (fract(uv * 2.) - .5) * .5; int id = int(c.x + c.y * 2.); float top = -1.; // four sprigs, half a metre each, growing upwards
  for(int b = 0; b < 11; b++){ vec3 hb = h1(id * 16 + b, 3); float side = b % 2 == 0 ? 1. : -1., s = float(b) / 11.; vec2 o = b == 0 ? vec2(0., -.245) : vec2(.022 * sin(s * 5. + float(id)), -.235 + .36 * s); float an = 1.5708 + (b == 0 ? (hb.x - .5) * .3 : side * (1.02 - .55 * s + .30 * (hb.x - .5))), L = b == 0 ? .45 : .235 * (1.12 - .58 * s) * (.82 + .3 * hb.y), cv = (b == 0 ? .3 : -side * .8) * (.4 + hb.z);
    for(int k = 0; k < 15; k++){ float t = (float(k) + .6) / 15.; vec3 h = h1(id * 512 + b * 32 + k, 7); float a = an + cv * t; vec2 at = o + vec2(cos(an + cv * t * .5), sin(an + cv * t * .5)) * L * t; if(k == 0){ vec2 e = o + vec2(cos(an + cv * .5), sin(an + cv * .5)) * L, v = e - o; float u = clamp(dot(p - o, v) / dot(v, v), 0., 1.), d = length(p - o - v * u + vec2(-v.y, v.x) * cv * .25 * u * (1. - u)); float cw = smoothstep(.0032, .0016, d - (b == 0 ? .0016 : .0004) * (1. - u)); if(cw > .3 && top < .1){ T = max(T, cw); A = vec3(.24, .205, .15); Z = .004; top = .1; R = .85; } }
      float ls = (k & 1) == 0 ? 1. : -1.; leaf(p, at, a + ls * (.55 + .55 * h.x) * (1. - .75 * smoothstep(.8, 1., t)), .048 + .026 * h.y, .0066 + .0026 * h.z, .15 + .85 * h.x, h.yzx, top); } }
  vec2 ed = .25 - abs(p); T *= smoothstep(.0, .006, min(ed.x, ed.y)); }` },

  cobble: { lo: -0.045, hi: 0.03, ao: 1.2, glsl: /* glsl */ `
void layer(vec2 uv){
  vec2 w = uv + .009 * vec2(fb(uv, ivec2(9), 4, 1), fb(uv, ivec2(9), 4, 11)); Vor v = cel(w * vec2(14, 15), ivec2(14, 15), 21, .78, .42, 9.); vec3 g = h3(ivec2(v.id.xy * 4000.), FREE, 23); vec2 L = v.d * .14 + v.id.xy * 60.; float n1 = fr(L * 12., 4, 31), n2 = fr(L * 70., 3, 41), m = fb(uv, ivec2(50), 4, 51), e = v.e + n1 * .035; Peb p = peb(uv * 56., ivec2(56), 61, .2, .48, .8);
  float dirt = -.026 + m * .008 + p.h * .022 + .014 * smoothstep(-.15, .4, fb(uv, ivec2(5), 3, 55)), stone = sqrt(sat((e - .02) * 2.3)) * .046 - .026 + n1 * .0045 + n2 * .0012 + (g.x - .5) * .014, st = smoothstep(-.003, .003, stone - dirt); Z = max(dirt, stone);
  A = mix(vec3(.40, .37, .315), vec3(.27, .255, .23), v.id.z); A = mix(A, vec3(.40, .305, .215), .65 * step(.82, g.y)); A = mix(A, vec3(.51, .485, .43), .8 * step(.88, g.z)); A = mix(A, vec3(.20, .19, .18), .7 * step(.90, g.x)); A *= 1. + n1 * .28 + n2 * .20; float worn = smoothstep(.0, .025, stone); vec3 dt = mix(vec3(.285, .222, .152), vec3(.36, .32, .26), step(p.d, 1.) * p.id.x) * (1. + m * .35); A = mix(dt, A, st); A = mix(A, vec3(.33, .27, .19), .30 * smoothstep(.0, .5, fb(uv + .3, ivec2(5), 4, 71))); R = mix(.95, .84 - .20 * worn, st); }` },

  tar: { lo: -0.016, hi: 0.009, glsl: JOINT + /* glsl */ `
void layer(vec2 uv){
  float Y = uv.y * 11.; int c = wr(int(floor(Y)), 11); vec3 q = h1(c, 5); float X = uv.x + q.y; vec3 h = h1(c, 21), g = h1(c, 22); vec2 p = vec2(fract(X) * 2., fract(Y) * .1818 + .002 * gn(vec2(uv.x * 4., float(c) + .5), ivec2(4, 11), 7)), L = p + h.xy * 50.; float n0 = fb(uv, ivec2(4), 5, 11), n1 = fb(uv, ivec2(26), 4, 21), n2 = fb(uv, ivec2(140), 2, 25);
  float gr = gn(vec2(L.x * 1.5, L.y * 160.), FREE, 31) * .6 + gn(vec2(L.x * 4., L.y * 330.), FREE, 32) * .4, e = min(p.y, .1818 - p.y), but = min(p.x, 2. - p.x), d = min(e, but), seam = smoothstep(.008, .003, d), caulk = smoothstep(.016, .004, d + n1 * .004), run = smoothstep(.05, .42, fb(uv, ivec2(20, 2), 4, 41)), bare = smoothstep(.24, .46, fb(uv + .31, ivec2(3, 7), 5, 51)); // where salt and sun have eaten the pitch
  float peg = length(vec2(min(abs(p.x - .5), abs(p.x - 1.5)) , abs(p.y - .09))); float pg = smoothstep(.010, .007, peg), bl = smoothstep(.36, .10, vor(uv * 30., ivec2(30), 61, 1.).f) * run;
  Z = gr * .0011 * (.4 + .8 * bare) + n0 * .0022 - .0085 * seam * (1. - .4 * run) + caulk * .0026 + run * .0014 + bl * .0011 + (g.x - .5) * .005 + pg * .0015; A = mix(vec3(.026, .022, .019), vec3(.040, .032, .025), sat(.5 + n0 + gr * .5)); A = mix(A, mix(vec3(.17, .135, .105), vec3(.115, .085, .062), g.y) * (1. + gr * .4), bare * .75); A = mix(A, vec3(.20, .19, .175), .22 * smoothstep(.2, .5, fb(uv, ivec2(8, 5), 5, 71))); A *= 1. - .6 * seam; A *= 1. + n2 * .15; R = mix(.50 - .20 * run, .85, bare); R = mix(R, .30, caulk * (1. - bare) * .7); }` },
};

const PAINT_FRAG = (p: Paint) => /* glsl */ `
in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${GLSL_TILE}
vec3 A = vec3(.5); float Z = 0., R = .85, K = 1., T = 1.;
${p.glsl}
void main(){ layer(vUv); o0 = vec4(clamp(A, .004, 1.), Z); o1 = vec4(sat(R), sat(K), sat(T), 1.); }`;
/** Reads normals and hollows off the height, packs the result. uMode 0: colour and height, 1: normal, roughness, occlusion. */
const PACK_FRAG = /* glsl */ `
in vec2 vUv; layout(location=0) out vec4 o; uniform sampler2D uA, uB; uniform float uTexel, uLo, uHi, uAo, uMode, uCut;
void main(){
  ivec2 N = textureSize(uA, 0), P = ivec2(gl_FragCoord.xy);
  #define Hh(x, y) texelFetch(uA, (P + ivec2(x, y) + N) % N, 0).a
  vec4 a = texelFetch(uA, P, 0), b = texelFetch(uB, P, 0); float c = 0.;
  for(int l = 2; l < 7; l++){ float s = uTexel * exp2(float(l)); c += max(0., textureLod(uA, vUv, float(l)).a - a.a - .02 * s) / s * (l < 4 ? 1. : .8); }
  float ao = b.g / (1. + c * uAo * 1.6);
  if(uMode < .5){ o = vec4(sqrt(a.rgb * mix(1., ao, .45)), uCut > .5 ? b.b : sat((a.a - uLo) / (uHi - uLo))); return; }
  vec2 g = vec2(3. * (Hh(1,1) + Hh(1,-1) - Hh(-1,1) - Hh(-1,-1)) + 10. * (Hh(1,0) - Hh(-1,0)), 3. * (Hh(1,1) + Hh(-1,1) - Hh(1,-1) - Hh(-1,-1)) + 10. * (Hh(0,1) - Hh(0,-1))) / (32. * uTexel);
  vec3 n = normalize(vec3(-g, 1.)); o = vec4(n.xy * .5 + .5, b.r, ao);
}`;

const breathe = () => new Promise<void>((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 40); });

export async function bakeTextures(gl: THREE.WebGLRenderer, size = 512, onProgress?: (k: number) => void): Promise<void> {
  const names = Object.keys(LAYERS) as Layer[], base = { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind };
  const o: THREE.RenderTargetOptions = { depthBuffer: false, stencilBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace };
  const raw = new THREE.WebGLRenderTarget(size, size, { ...o, count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true });
  const out = [0, 1].map(() => { const t = new THREE.WebGLArrayRenderTarget(size, size, names.length, { ...o, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) }); return t; });
  const flat = { depthTest: false, depthWrite: false }, paint = names.map((k) => material({ vertex: FS_VERT, fragment: PAINT_FRAG(PAINT[k]), uniforms: base, ...flat, name: `bake-${k}` }));
  const pack = material({ vertex: FS_VERT, fragment: PACK_FRAG, uniforms: { ...base, uA: { value: raw.textures[0] }, uB: { value: raw.textures[1] }, uTexel: { value: 1 }, uLo: { value: 0 }, uHi: { value: 1 }, uAo: { value: 1 }, uMode: { value: 0 }, uCut: { value: 0 } }, ...flat, name: 'bake-pack' });
  // let the driver compile them side by side while the page goes on
  const yard = new THREE.Scene(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); for (const m of [...paint, pack]) yard.add(new THREE.Mesh(tri, m)); await gl.compileAsync(yard, new THREE.Camera());
  for (let i = 0; i < names.length; i++) {
    const k = names[i], p = PAINT[k], u = pack.uniforms, L = LAYERS[k][0], last = i === names.length - 1; blit(gl, paint[i], raw);
    u.uTexel.value = LAYERS[k][1] / size; u.uLo.value = p.lo; u.uHi.value = p.hi; u.uAo.value = p.ao ?? 1; u.uCut.value = k === 'leaves' || k === 'net' ? 1 : 0;
    for (const m of [0, 1]) { u.uMode.value = m; out[m].texture.generateMipmaps = i === 0 || last; blit(gl, pack, out[m], L); }
    paint[i].dispose(); onProgress?.((i + 1) / names.length); if (i % 2) { gl.setRenderTarget(null); await breathe(); }
  }
  gl.setRenderTarget(null); pack.dispose(); raw.dispose(); tri.dispose(); TEX.uAlb.value = out[0].texture; TEX.uNrm.value = out[1].texture;
}
