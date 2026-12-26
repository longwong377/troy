// The ground of the Troad: heights for everything that stands on it, and the skin that is drawn over them.
import * as THREE from 'three';
import { clamp, fbm2, Rng, ridged2, sat, smooth, TAU } from '../core/math.ts';
import { blit, FS_VERT, rt } from '../render/fullscreen.ts';
import { G, GLSL_LIGHT, lit, material, type Uniforms } from '../render/globals.ts';
import { Shadows } from '../render/shadows.ts';
import type { View } from '../render/view.ts';
import { GLSL_TILE } from './bakery.ts';
import { CITADEL, CITY, citadelR, cityR, landY, LAYERS, PLAY, RIVER, RIVER_Y, riverDist, ROAD, roadDist, SHORE_X } from './layout.ts';
import { type Solids, SURF } from './solids.ts';
import { NLAYER, TEX } from './stone.ts';

// ------------------------------------------------------------------------------------------
// Heights
// ------------------------------------------------------------------------------------------
export interface V3 { x: number; y: number; z: number }
interface Grid { x0: number; z0: number; h: number; nx: number; nz: number; d: Float32Array }
/** Half the width of the world. Past the play area the land is only looked at. */
export const REACH = 6144;

/** Metres inland from the still water line (as in landY). */
export const shoreS = (x: number, z: number) => x - (SHORE_X + 9 * Math.sin(z * 0.011) + 5 * Math.sin(z * 0.031 + 1) + 90 * sat((Math.abs(z) - 420) / 260) ** 2 * (z > 0 ? -1 : 0.6));

/** The same inside the bay; beyond it, where the coast wanders, judged by how high the ground lies. */
export const coast = (x: number, z: number, bed: number) => { const k = smooth((Math.abs(z) - 430) / 90); return k <= 0 ? shoreS(x, z) : shoreS(x, z) * (1 - k) + clamp(bed * 17, -200, 200) * k; };

const bell = (d: number, w: number) => Math.exp(-(d / w) * (d / w));
/** The far country: capes north and south of the bay, Tenedos, Ida, the shore of Thrace, and Imbros and Samothrace on clear days. */
export function farY(x: number, z: number): number {
  const n = fbm2(x * 0.0011 + 3, z * 0.0011 - 7, 4), m = fbm2(x * 0.0043, z * 0.0043 + 31, 4);
  const west = x - (SHORE_X + 40 - 560 * bell(z + 1190, 300) - 520 * bell(z - 1650, 420) - 700 * smooth((z - 2600) / 2200) + 260 * bell(z - 2500, 380)) + 60 * n + 26 * m;
  const north = z + 1560 + 150 * n + 0.12 * x, a = west - north; let c = 0.5 * (west + north - Math.sqrt(a * a + 14400)), y: number; // rounded corner between the two shores
  if (c > 0) {
    y = 9 * smooth(c / 40) + (30 + 26 * m) * smooth((c - 20) / 340) * (0.75 + 0.5 * n); const r = c > 60 ? ridged2(x * 0.0009 + 4, z * 0.0009, 4) : 0;
    y += smooth(c / 200) * (52 * bell(z + 1170, 260) * bell(x + 620, 420) + 74 * bell(z - 1640, 380) * bell(x + 640, 460)) * (0.8 + 0.5 * m); // Sigeion and the southern headland
    const e = smooth((c - 40) / 700); y += e * smooth((x - 900) / 2200) * (60 + 110 * r) + e * smooth((x + z * 1.1 - 1700) / 2600) * (40 + 150 * r) + e * smooth((z - 1500) / 2600) * 90 * r;
    const dx = x - 3350, dz = z - 3050, u = dx * 0.8 - dz * 0.6, v = dx * 0.6 + dz * 0.8, q = (u / 2300) ** 2 + (v / 1150) ** 2; if (q < 4) y += e * 600 * Math.exp(-1.5 * q) * (0.42 + 0.78 * ridged2(x * 0.00055 + 2.2, z * 0.00055 + 5, 5)); // Ida of the many springs
  } else y = Math.max(-14, c * 0.06);
  c = Math.min(-(z + 2980 + 240 * n + 0.22 * (x + 1000)), x + 3000 + 300 * m); if (c > -250) y = Math.max(y, c > 0 ? 170 * smooth(c / 620) * (0.45 + 0.8 * ridged2(x * 0.001 + 9, z * 0.001, 4)) + 6 * smooth(c / 40) : Math.max(-14, c * 0.06)); // Thracian shore
  const isle = (cx: number, cz: number, rx: number, rz: number, t: number, H: number) => { const ex = x - cx, ez = z - cz, C = Math.cos(t), S = Math.sin(t), u = (ex * C + ez * S) / rx, v = (ez * C - ex * S) / rz, d = 1 - Math.hypot(u, v) + 0.24 * n + 0.10 * m; if (d > -0.4) y = Math.max(y, d > 0 ? H * (0.3 * smooth(d * 5) + 0.7 * d * smooth(d * 2)) * (0.45 + 0.95 * ridged2(x * 0.0017 + cx, z * 0.0017, 4)) : -14 * sat(-d * 4)); };
  isle(-2640, 1130, 640, 300, 0.35, 120); isle(-2260, 1420, 120, 70, 0.8, 26); isle(-4350, -2520, 1250, 520, -0.4, 200); isle(-3900, -4420, 1050, 760, 0.3, 360); return y;
}
/** landY where men fight, the far country beyond, and no seam between. */
export function groundY(x: number, z: number): number {
  const d = Math.max(PLAY.x0 - x, x - PLAY.x1, PLAY.z0 - z, z - PLAY.z1), w = smooth((d - 50) / 430); if (w <= 0) return landY(x, z); const f = farY(x, z); return w >= 1 ? f : landY(x, z) * (1 - w) + f * w;
}

/** Fills a grid from a function that is too slow to ask at every point: a sparse lattice, smooth curves between, and the true value wherever the curve would be wrong. */
function fill(g: Grid, f: (x: number, z: number) => number, step: number, tol: number): number {
  const { nx, nz, h, d } = g, H = h * step, lx = Math.ceil((nx - 1) / step) + 3, lz = Math.ceil((nz - 1) / step) + 3, L = new Float64Array(lx * lz); let asked = lx * lz;
  for (let j = 0; j < lz; j++) for (let i = 0; i < lx; i++) L[j * lx + i] = f(g.x0 + (i - 1) * H, g.z0 + (j - 1) * H);
  const W = Array.from({ length: step }, (_, k) => { const t = k / step, t2 = t * t, t3 = t2 * t; return [-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2]; }), R = new Float64Array(nx * lz);
  for (let j = 0; j < lz; j++) for (let x = 0; x < nx; x++) { const i = j * lx + ((x / step) | 0), w = W[x % step]; R[j * nx + x] = L[i] * w[0] + L[i + 1] * w[1] + L[i + 2] * w[2] + (i + 3 < (j + 1) * lx ? L[i + 3] : L[i + 2]) * w[3]; }
  for (let z = 0; z < nz; z++) { const j = ((z / step) | 0) * nx, w = W[z % step], e = Math.min(j + 3 * nx, (lz - 1) * nx); for (let x = 0; x < nx; x++) d[z * nx + x] = R[j + x] * w[0] + R[j + nx + x] * w[1] + R[j + 2 * nx + x] * w[2] + R[e + x] * w[3]; }
  const t3 = (i: number, s: number) => Math.abs(L[i + 2 * s] - 3 * L[i + s] + 3 * L[i] - L[i - s]);
  for (let j = 1; j < lz - 2; j++) for (let i = 1; i < lx - 2; i++) { const k = j * lx + i; if (Math.max(t3(k, 1), t3(k + lx, 1), t3(k, lx), t3(k + 1, lx)) < tol) continue;
    for (let b = 0; b <= step; b++) for (let a = 0; a <= step; a++) { const x = (i - 1) * step + a, z = (j - 1) * step + b; if (x < nx && z < nz && (a % step || b % step)) { d[z * nx + x] = f(g.x0 + x * h, g.z0 + z * h); asked++; } } }
  return asked;
}
const grid = (x0: number, z0: number, h: number, nx: number, nz: number): Grid => ({ x0, z0, h, nx, nz, d: new Float32Array(nx * nz) });
function at(g: Grid, x: number, z: number): number {
  const u = clamp((x - g.x0) / g.h, 0, g.nx - 1.0001), v = clamp((z - g.z0) / g.h, 0, g.nz - 1.0001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * g.nx + i, d = g.d, A = d[k], B = d[k + 1], C = d[k + g.nx]; return A + (B - A) * a + (C - A) * b + (A - B - C + d[k + g.nx + 1]) * a * b;
}
/** Near its rim a grid turns into the coarser one around it. */
function rim(g: Grid, o: Grid, band: number) {
  for (let j = 0; j < g.nz; j++) { const ej = Math.min(j, g.nz - 1 - j); for (let i = 0; i < g.nx; i++) { const e = Math.min(ej, i, g.nx - 1 - i); if (e >= band) { i = g.nx - 1 - band; continue; } const k = j * g.nx + i, t = smooth(e / band); g.d[k] = at(o, g.x0 + i * g.h, g.z0 + j * g.h) * (1 - t) + g.d[k] * t; } }
}

/** Ground heights without any graphics, so that tests and servers can use them. */
export class HeightField {
  readonly fine = grid(PLAY.x0, PLAY.z0, 1, PLAY.x1 - PLAY.x0 + 1, PLAY.z1 - PLAY.z0 + 1);
  readonly mid = grid(-1400, -1304, 8, 376, 327);
  readonly wide = grid(-REACH, -REACH, 32, 385, 385);
  /** lowest and highest ground in squares of 32 m, 64 m ... 1024 m */
  readonly lo: Float32Array[] = []; readonly hi: Float32Array[] = [];
  private readonly F: Float32Array; private readonly nx: number; private readonly mx: number; private readonly mz: number;
  constructor() {
    const { fine, mid, wide } = this; fill(wide, groundY, 1, 1e9); fill(mid, groundY, 2, 1.6); fill(fine, landY, 4, 0.16); rim(mid, wide, 6); rim(fine, mid, 40);
    this.F = fine.d; this.nx = fine.nx; this.mx = fine.nx - 1; this.mz = fine.nz - 1; let n = 384; const lo = new Float32Array(n * n).fill(1e9), hi = new Float32Array(n * n).fill(-1e9);
    const scan = (g: Grid) => { for (let j = 0; j < g.nz; j++) { const z = (g.z0 + j * g.h + REACH) / 32, z1 = Math.min(n - 1, z | 0), z0 = z === z1 && z1 > 0 ? z1 - 1 : z1; for (let i = 0; i < g.nx; i++) { const x = (g.x0 + i * g.h + REACH) / 32, x1 = Math.min(n - 1, x | 0), x0 = x === x1 && x1 > 0 ? x1 - 1 : x1, y = g.d[j * g.nx + i]; for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { const k = b * n + a; if (y < lo[k]) lo[k] = y; if (y > hi[k]) hi[k] = y; } } } };
    scan(wide); scan(mid); scan(fine); this.lo.push(lo); this.hi.push(hi);
    for (let l = 1; l < 6; l++) { const m = n >> 1, a = this.lo[l - 1], b = this.hi[l - 1], p = new Float32Array(m * m), q = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = 2 * j * n + 2 * i; p[j * m + i] = Math.min(a[k], a[k + 1], a[k + n], a[k + n + 1]); q[j * m + i] = Math.max(b[k], b[k + 1], b[k + n], b[k + n + 1]); } this.lo.push(p); this.hi.push(q); n = m; }
  }
  y(x: number, z: number): number {
    const u = x - PLAY.x0, v = z - PLAY.z0; if (!(u >= 0 && v >= 0 && u < this.mx && v < this.mz)) return this.out(x, z);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, n = this.nx, k = j * n + i, d = this.F, A = d[k], B = d[k + 1], C = d[k + n]; return A + (B - A) * a + (C - A) * b + (A - B - C + d[k + n + 1]) * a * b;
  }
  private out(x: number, z: number): number {
    const f = this.fine, m = this.mid; if (x >= f.x0 && z >= f.z0 && x <= PLAY.x1 && z <= PLAY.z1) return at(f, x, z);
    return x >= m.x0 && z >= m.z0 && x <= m.x0 + 8 * (m.nx - 1) && z <= m.z0 + 8 * (m.nz - 1) ? at(m, x, z) : at(this.wide, x, z);
  }
  normal<T extends V3>(x: number, z: number, out: T): T { const e = 0.6, a = (this.y(x - e, z) - this.y(x + e, z)) / (2 * e), b = (this.y(x, z - e) - this.y(x, z + e)) / (2 * e), l = 1 / Math.sqrt(a * a + b * b + 1); out.x = a * l; out.y = l; out.z = b * l; return out; }
  /** What a foot lands on (SURF kinds). */
  surf(x: number, z: number): number {
    const y = this.y(x, z); if (y < -0.03) return SURF.water;
    const r = cityR(x, z); if (r < 1) return citadelR(x, z) < 1 || roadDist(x, z) < 3.6 ? SURF.stone : SURF.dirt;
    if (x > -190 && x < 40 || Math.abs(z) > 400) { const rd = riverDist(x, z); if (rd < 18) { const d = RIVER_Y(x, z) - y; if (d > 0.03) return SURF.water; if (d > -0.4) return SURF.mud; } }
    const s = shoreS(x, z); if (s < 44) return SURF.sand; if (r < 1.7 || Math.abs(z) > 300) { const e = 1.5; if (Math.hypot(this.y(x + e, z) - this.y(x - e, z), this.y(x, z + e) - this.y(x, z - e)) > 2 * e * 0.62) return SURF.stone; }
    if (roadDist(x, z) < 3.2) return SURF.dirt; const c = campAt(x, z); if (c > 0.45) return landNoise(x / 37 + 0.31, z / 37 + 0.12, 0) < 0.22 ? SURF.mud : SURF.dirt;
    return landNoise(x / 260, z / 260, 0) * 0.5 + landNoise(x / 37 + 0.31, z / 37 + 0.12, 0) * 0.5 + (landNoise(x / 2900 + 0.37, z / 2900 + 0.37, 1) - 0.5) * 0.16 < 0.3 ? SURF.dirt : SURF.grass;
  }
}
let shared: HeightField | null = null;
/** The one ground that land, sea and flora agree on. */
export const field = (): HeightField => (shared ??= new HeightField());
/** 0..1: ground beaten bare by the army. */
export function campAt(x: number, z: number): number { return smooth((shoreS(x, z) - 34) / 26) * (1 - smooth((x + 244) / 16)) * (1 - smooth((Math.abs(z) - 318) / 40)); }

// ------------------------------------------------------------------------------------------
// Noise that both sides can read
// ------------------------------------------------------------------------------------------
const NN = 256; let noiseData: Uint8Array | null = null;
/** Four tiling channels, each with every value equally common, so a threshold is a share of the ground. r clouds, g broad and soft, b clumps, a grain. */
function noiseTile(): Uint8Array {
  if (noiseData) return noiseData; const out = new Uint8Array(NN * NN * 4), rng = new Rng(77);
  const lat = (n: number) => { const a = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { const t = rng.next() * TAU; a[2 * i] = Math.cos(t); a[2 * i + 1] = Math.sin(t); } return a; };
  const add = (v: Float32Array, n: number, amp: number, fold: boolean) => { const g = lat(n), q = (i: number, j: number, x: number, y: number) => { const k = ((j % n) * n + (i % n)) * 2; return g[k] * x + g[k + 1] * y; }; for (let y = 0; y < NN; y++) { const fy = (y / NN) * n, j = fy | 0, b = fy - j, w = b * b * b * (b * (b * 6 - 15) + 10); for (let x = 0; x < NN; x++) { const fx = (x / NN) * n, i = fx | 0, a = fx - i, u = a * a * a * (a * (a * 6 - 15) + 10), p = q(i, j, a, b), r = q(i + 1, j, a - 1, b), s = q(i, j + 1, a, b - 1), t = q(i + 1, j + 1, a - 1, b - 1), e = p + (r - p) * u + (s - p + (p - r - s + t) * u) * w; v[y * NN + x] += amp * (fold ? Math.abs(e) * 1.6 : e); } } };
  const ch: [number, number, number, number, boolean][] = [[0, 5, 6, 0.55, false], [1, 4, 3, 0.4, false], [2, 18, 3, 0.45, true], [3, 40, 3, 0.7, false]];
  for (const [c, n0, oct, gain, fold] of ch) { const v = new Float32Array(NN * NN); for (let o = 0, a = 1; o < oct; o++, a *= gain) add(v, n0 << o, a, fold); const s = Float32Array.from(v).sort(), q = new Float32Array(257); for (let i = 0; i <= 256; i++) q[i] = s[Math.min(s.length - 1, Math.round((i / 256) * s.length))]; for (let i = 0; i < v.length; i++) { let a = 0, b = 256; while (b - a > 1) { const m = (a + b) >> 1; if (q[m] <= v[i]) a = m; else b = m; } out[4 * i + c] = a; } }
  return (noiseData = out);
}
/** The same texture the shaders read, 0..1, u and v in repeats. */
export function landNoise(u: number, v: number, c: number): number {
  const d = noiseTile(), x = (u - Math.floor(u)) * NN - 0.5, y = (v - Math.floor(v)) * NN - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i0 = (i + NN) % NN, i1 = (i + 1) % NN, j0 = ((j + NN) % NN) * NN, j1 = ((j + 1) % NN) * NN, A = d[4 * (j0 + i0) + c], B = d[4 * (j0 + i1) + c], C = d[4 * (j1 + i0) + c], D = d[4 * (j1 + i1) + c]; return (A + (B - A) * a + (C - A) * b + (A - B - C + D) * a * b) / 255;
}

// ------------------------------------------------------------------------------------------
// The breathing edge of the sea. Sand, water and sound all ask the same clock.
// ------------------------------------------------------------------------------------------
/** What the shaders of land, sea and flora share. uSwell: breaker height in metres, seconds between waves, run-up in metres, storm 0..1 */
export const LAND: Uniforms = { uHF: { value: null }, uHM: { value: null }, uHW: { value: null }, uLand: { value: null }, uPlace: { value: null }, uWide: { value: null }, uNoi: { value: null }, uSwell: { value: new THREE.Vector4(0.42, 7.5, 7, 0) } };
export const shoreLag = (z: number) => 0.55 * Math.sin(z * 0.013 + 1) + 0.3 * Math.sin(z * 0.041) + 0.13 * Math.sin(z * 0.097 + 2);
export const surge = (k: number, z: number) => 0.7 + 0.18 * Math.sin(k * 2.4 + z * 0.011) + 0.12 * Math.sin(k * 5.1 - z * 0.037);
/** How far up the beach the water stands now, in metres inland of the still water line. */
export function swashEdge(z: number, t: number): number { const w = LAND.uSwell.value as THREE.Vector4, p = t / w.y + shoreLag(z), k = Math.floor(p), f = p - k; return w.z * surge(k, z) * 4 * f * (1 - f); }

const f1 = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(5)));
const PW = PLAY.x1 - PLAY.x0 + 1, PH = PLAY.z1 - PLAY.z0 + 1;
export const GLSL_LAND = /* glsl */ `
uniform highp sampler2D uHF, uHM, uHW; uniform sampler2D uLand, uPlace, uNoi; uniform vec4 uSwell;
const vec2 PLAY0 = vec2(${f1(PLAY.x0)}, ${f1(PLAY.z0)}), PLAYN = vec2(${f1(PW)}, ${f1(PH)});
float hAt(highp sampler2D t, vec2 g, ivec2 n){ ivec2 i = clamp(ivec2(floor(g)), ivec2(0), n - 2); vec2 f = g - vec2(i); return mix(mix(texelFetch(t, i, 0).r, texelFetch(t, i + ivec2(1,0), 0).r, f.x), mix(texelFetch(t, i + ivec2(0,1), 0).r, texelFetch(t, i + ivec2(1,1), 0).r, f.x), f.y); }
float landH(vec2 p){
  vec2 g = p - PLAY0; if(g.x >= 0. && g.y >= 0. && g.x <= PLAYN.x - 1. && g.y <= PLAYN.y - 1.) return hAt(uHF, g, ivec2(PLAYN));
  g = (p + vec2(1400, 1304)) / 8.; if(g.x >= 0. && g.y >= 0. && g.x <= 375. && g.y <= 326.) return hAt(uHM, g, ivec2(376, 327)); return hAt(uHW, (p + ${f1(REACH)}) / 32., ivec2(385)); }
vec2 landUV(vec2 p){ return (p - PLAY0 + .5) / PLAYN; }
/** 1 well inside the play area, 0 outside it */
float landIn(vec2 p){ vec2 e = min(p - PLAY0, PLAY0 + PLAYN - 1. - p); return sat(min(e.x, e.y) / 30.); }
float shoreS(vec2 p){ float k = sat((abs(p.y) - 420.) / 260.); return p.x - (${f1(SHORE_X)} + 9. * sin(p.y * .011) + 5. * sin(p.y * .031 + 1.) + 90. * k * k * (p.y > 0. ? -1. : .6)); }
float coast(vec2 p, float bed){ return mix(shoreS(p), clamp(bed * 17., -200., 200.), smoothstep(430., 520., abs(p.y))); }
float riverY(float z){ return 2.35 + .0011 * (z + 520.); }
/** share of naked earth; n0, n1, n2: the noise at 2900, 260 and 37 m */
float lush(vec4 n0, vec4 n1, vec4 n2){ return n1.r * .5 + n2.r * .5 + (n0.g - .5) * .16; }
float bareAt(vec4 n0, vec4 n1, vec4 n2){ return smoothstep(.37, .13, lush(n0, n1, n2)); }
/** Old beds of the river: bands that bend with it, damp enough to stay green. rd: metres to the river */
float scarAt(float rd, vec4 n0, vec4 n1){ return smoothstep(.35, .95, sin(rd * .083 + n1.g * 7. + n0.r * 6.)) * smoothstep(20., 44., rd) * smoothstep(176., 100., rd); }
float greenAt(float rd, float z, vec4 n0, vec4 n1, vec4 n2){ return sat(exp(-max(rd - 13., 0.) / 24.) * 1.1 + scarAt(rd, n0, n1) * .34 + smoothstep(.76, .97, n1.g) * .32 + smoothstep(300., 380., abs(z)) * .12) * (.45 + .55 * n2.r); }
float shoreLag(float z){ return .55 * sin(z * .013 + 1.) + .30 * sin(z * .041) + .13 * sin(z * .097 + 2.); }
float surge(float k, float z){ return .70 + .18 * sin(k * 2.4 + z * .011) + .12 * sin(k * 5.1 - z * .037); }
/** x: where the edge of the water stands (metres inland), y: seconds since the sand at s was last under water, z: reach of this wave */
vec3 swash(float s, float z){
  float f = uTime / uSwell.y + shoreLag(z), k = floor(f), R = uSwell.z * surge(k, z), Q = uSwell.z * surge(k - 1., z); f -= k;
  float q = s < R ? .5 * sqrt(1. - max(s, -9.) / R) : -1., dry = 99.; if(q >= 0. && f > .5 - q) dry = max(0., f - .5 - q); else if(s < Q) dry = f + .5 - .5 * sqrt(1. - max(s, -9.) / Q); return vec3(R * 4. * f * (1. - f), dry * uSwell.y, R); }
`;

export const GLSL_FARM = /* glsl */ `
/** Fields on the flat land away from where armies meet. x: how much of one; y: 1 stubble, 2 ploughed, 3 vines, 4 beans; z: metres across the rows; w: metres to the baulk */
vec4 farmAt(vec2 p, vec4 n0){
  float mid = 1. - smoothstep(660., 700., p.x), m = smoothstep(142., 156., abs(p.y) + (n0.r - .5) * 30.) * mid + 1. - mid; m *= smoothstep(-206., -190., p.x) * smoothstep(1500., 1100., p.x) * mix(smoothstep(330., 306., abs(p.y)), smoothstep(620., 480., abs(p.y)), 1. - mid); if(m <= 0.) return vec4(0);
  vec2 e = abs(p - vec2(474, 0)) / vec2(170, 200); m *= smoothstep(1.16, 1.22, pow(pow(e.x, 2.4) + pow(e.y, 2.4), 1. / 2.4)); vec2 w = p + 9. * vec2(sin(p.y * .021), sin(p.x * .017)); w = mat2(.978, .208, -.208, .978) * w;
  float r = floor(w.y / 41.), o = hash11(r + 40.) * 63., c = floor((w.x + o) / 63.); vec2 f = vec2(w.x + o - c * 63., w.y - r * 41.), h = hash22(vec2(c, r) + 7.); float b = min(min(f.x, 63. - f.x), min(f.y, 41. - f.y)), k = h.x < .30 ? 1. : h.x < .54 ? 2. : h.x < .68 ? 3. : h.x < .80 ? 4. : 0.;
  return k == 0. ? vec4(0) : vec4(m * smoothstep(.6, 1.8, b), k, h.y < .5 ? w.x : w.y, b); }
`;

// ------------------------------------------------------------------------------------------
// Ground in tiles, finer near the eye
// ------------------------------------------------------------------------------------------
const Q = 16; // quads along a side
/** Vertex shader part: patchXZ() gives the world position of a tile's vertex, sliding onto the coarser tile's before that takes over. */
export const GLSL_PATCH = /* glsl */ `
in vec2 g; in vec4 inst; uniform vec4 uEye;
vec2 patchXZ(){ float s = inst.z; vec2 p = inst.xy + g * s, e = p - uEye.xy; float m = s > 31. ? 0. : sat((sqrt(dot(e, e) + uEye.z) / (uEye.w * s) - .70) / .27); return p - fract(g * .5) * 2. * s * m; }
`;
export function tileGeometry(cap: number): { geo: THREE.InstancedBufferGeometry; inst: THREE.InstancedBufferAttribute } {
  const n = Q + 1, v = new Float32Array(n * n * 2), ix = new Uint16Array(Q * Q * 6); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { v[k++] = i; v[k++] = j; }
  for (let j = 0, k = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const a = j * n + i; ix.set([a, a + n, a + n + 1, a, a + n + 1, a + 1], k); k += 6; }
  const geo = new THREE.InstancedBufferGeometry(), inst = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('g', new THREE.BufferAttribute(v, 2)); geo.setAttribute('inst', inst); geo.setIndex(new THREE.BufferAttribute(ix, 1)); geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere(); return { geo, inst };
}
const _m = new THREE.Matrix4(), _f = new THREE.Frustum();
/** Chooses which tiles to draw. Every material made for it must share `uEye`. */
export class Patches {
  readonly uEye = { value: new THREE.Vector4(0, 0, 0, 128) }; readonly mesh: THREE.Mesh; tiles = 0; readonly near: number;
  private hf: HeightField; private want: (lo: number, hi: number) => boolean; private y0: number; private y1: number; private inst: THREE.InstancedBufferAttribute; private geo: THREE.InstancedBufferGeometry; private p = new Float32Array(24); private ex = 0; private ez = 0; private eh = 0; private cap: number;
  /** near: reach of the 1 m tiles. y0, y1: drawn heights if they are not the ground's own. */
  constructor(hf: HeightField, near: number, cap: number, want: (lo: number, hi: number) => boolean, y0 = NaN, y1 = NaN) {
    this.hf = hf; this.near = near; this.cap = cap; this.want = want; this.y0 = y0; this.y1 = y1; const t = tileGeometry(cap); this.geo = t.geo; this.inst = t.inst; this.mesh = new THREE.Mesh(t.geo); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false;
  }
  get tris() { return this.tiles * Q * Q * 2; }
  update(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (let i = 0; i < 6; i++) { const q = _f.planes[i]; this.p.set([q.normal.x, q.normal.y, q.normal.z, q.constant], i * 4); }
    const e = cam.matrixWorld.elements; this.ex = e[12]; this.ez = e[14]; this.eh = Math.max(0, e[13] - this.hf.y(e[12], e[14])); this.eh *= this.eh; this.uEye.value.set(this.ex, this.ez, this.eh, this.near); this.tiles = 0;
    const n = (2 * REACH) / 1024, ci = clamp(Math.floor((this.ex + REACH) / 1024), 0, n - 1), cj = clamp(Math.floor((this.ez + REACH) / 1024), 0, n - 1); // rings outward, so that near ground hides far ground
    for (let r = 0; r < n; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) === r && i >= 0 && j >= 0 && i < n && j < n) this.visit(5, i, j);
    this.geo.instanceCount = this.tiles; this.inst.clearUpdateRanges(); this.inst.addUpdateRange(0, this.tiles * 4); this.inst.needsUpdate = true;
  }
  private dist(x: number, z: number, S: number) { const dx = Math.max(x - this.ex, 0, this.ex - x - S), dz = Math.max(z - this.ez, 0, this.ez - z - S); return Math.sqrt(dx * dx + dz * dz + this.eh); }
  private hidden(x: number, z: number, S: number, lo: number, hi: number) { const p = this.p; for (let i = 0; i < 24; i += 4) { const a = p[i], b = p[i + 1], c = p[i + 2]; if (a * (a > 0 ? x + S : x) + b * (b > 0 ? hi : lo) + c * (c > 0 ? z + S : z) + p[i + 3] < -3) return true; } return false; }
  private visit(l: number, i: number, j: number) {
    const S = 32 << l, n = 384 >> l, k = j * n + i, a = this.hf.lo[l][k], b = this.hf.hi[l][k]; if (!this.want(a, b)) return; const lo = this.y0 === this.y0 ? this.y0 : a, hi = this.y1 === this.y1 ? this.y1 : b, x = i * S - REACH, z = j * S - REACH; if (this.hidden(x, z, S, lo, hi)) return;
    const h = S / 2, R = l > 0 ? this.near * (1 << (l - 1)) : 0, sx = this.ex > x + h ? 1 : 0, sz = this.ez > z + h ? 1 : 0; for (let q = 0; q < 4; q++) { const u = (q & 1) ^ sx, v = (q >> 1) ^ sz, qx = x + u * h, qz = z + v * h; if (l > 0 && this.dist(qx, qz, h) < R) this.visit(l - 1, 2 * i + u, 2 * j + v); else if (this.tiles < this.cap && !this.hidden(qx, qz, h, lo, hi)) { const o = this.tiles++ * 4, d = this.inst.array; d[o] = qx; d[o + 1] = qz; d[o + 2] = 1 << l; d[o + 3] = l; } }
  }
}

// ------------------------------------------------------------------------------------------
// Maps of the play area, drawn once on the graphics card
// ------------------------------------------------------------------------------------------
const poly = (n: string, p: readonly (readonly [number, number])[]) => `const vec2 ${n}[${p.length}] = vec2[${p.length}](${p.map((q) => `vec2(${f1(q[0])}, ${f1(q[1])})`).join(', ')});\n`;
const BAKE_HEAD = /* glsl */ `in vec2 vUv; layout(location=0) out vec4 o; uniform highp sampler2D uHF, uHW; uniform sampler2D uWays;
const vec2 PLAY0 = vec2(${f1(PLAY.x0)}, ${f1(PLAY.z0)}); float H(ivec2 i){ return texelFetch(uHF, clamp(i, ivec2(0), ivec2(${PW - 1}, ${PH - 1})), 0).r; }
${poly('RIV', RIVER)}${poly('ROAD', ROAD)}
/** distance to a segment; positive on its right hand side */
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a, q = p - a; float t = sat(dot(q, d) / dot(d, d)); return length(q - d * t) * (d.x * q.y - d.y * q.x < 0. ? -1. : 1.); }`;
/** xy = horizontal part of the ground normal, z = metres to the middle of the river, w = signed metres to the middle of the road */
const LAND_BAKE = BAKE_HEAD + /* glsl */ `
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy); vec2 p = PLAY0 + vec2(i);
  float dx = H(i + ivec2(1,-1)) + 2. * H(i + ivec2(1,0)) + H(i + ivec2(1,1)) - H(i + ivec2(-1,-1)) - 2. * H(i + ivec2(-1,0)) - H(i + ivec2(-1,1)), dz = H(i + ivec2(-1,1)) + 2. * H(i + ivec2(0,1)) + H(i + ivec2(1,1)) - H(i + ivec2(-1,-1)) - 2. * H(i + ivec2(0,-1)) - H(i + ivec2(1,-1));
  vec3 n = normalize(vec3(-dx, 8., -dz)); vec2 q = p + vec2(9. * sin(p.y * .021) + 4. * sin(p.y * .057), 0); float r = 1e3, w = 1e3;
  for(int k = 0; k < ${RIVER.length - 1}; k++) r = min(r, abs(seg(q, RIV[k], RIV[k + 1]))); for(int k = 0; k < ${ROAD.length - 1}; k++){ float d = seg(p, ROAD[k], ROAD[k + 1]); if(abs(d) < abs(w)) w = d; } o = vec4(n.xz, min(r, 200.), clamp(w, -200., 200.)); }`;
/** x = open sky, y = trampled, z = inside a paved way (.5 at its edge, 8 m from 0 to 1), w = how well it is paved */
const PLACE_BAKE = BAKE_HEAD + /* glsl */ `
float bell(vec2 d, vec2 r){ d /= r; return exp(-dot(d, d)); }
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy); vec2 p = PLAY0 + vec2(i); float h = H(i), v = 0.; const int R[5] = int[5](1, 3, 7, 15, 31);
  for(int k = 0; k < 12; k++){ float a = (float(k) + .5) * TAU / 12., t = 0.; vec2 d = vec2(cos(a), sin(a)); for(int j = 0; j < 5; j++) t = max(t, (H(i + ivec2(round(d * float(R[j])))) - h) / float(R[j])); v += 1. - t / sqrt(1. + t * t); } v /= 12.;
  float k = sat((abs(p.y) - 420.) / 260.), s = p.x - (${f1(SHORE_X)} + 9. * sin(p.y * .011) + 5. * sin(p.y * .031 + 1.) + 90. * k * k * (p.y > 0. ? -1. : .6));
  float camp = smoothstep(34., 60., s) * (1. - smoothstep(-244., -228., p.x)) * (1. - smoothstep(318., 358., abs(p.y)));
  float feet = max(bell(p - vec2(278, 0), vec2(34, 30)), max(.8 * bell(p - vec2(-222, 0), vec2(26, 20)), max(.7 * bell(p - vec2(-88, 0), vec2(34, 12)), .7 * bell(p - vec2(-84, 236), vec2(30, 12)))));
  vec2 c = abs(p - vec2(${f1(CITY.cx)}, ${f1(CITY.cz)})) / vec2(${f1(CITY.rx)}, ${f1(CITY.rz)}); float cr = pow(pow(c.x, 2.4) + pow(c.y, 2.4), 1. / 2.4); feet = max(feet, .55 * smoothstep(1.11, 1.05, cr)); // a path runs under the walls
  vec4 w = texelFetch(uWays, i, 0); feet = max(feet, w.b); vec2 e = abs(p - vec2(${f1(CITADEL.cx)}, ${f1(CITADEL.cz)})) / vec2(${f1(CITADEL.rx)}, ${f1(CITADEL.rz)}); float er = pow(pow(e.x, 3.) + pow(e.y, 3.), 1. / 3.), in_ = sat(.5 + (1. - er) * 8.); if(in_ > w.r) w.rg = vec2(in_, .9);
  o = vec4(v, max(camp * .80, feet), w.r, w.g); }`;
/** The far country has only a point every 32 m. Gullies and spurs between them are invented here. xy = normal, z = hollow, w = bare rock */
const WIDE_BAKE = GLSL_TILE + /* glsl */ `in vec2 vUv; layout(location=0) out vec4 o; uniform highp sampler2D uHW;
float base(vec2 p){ vec2 g = (p + ${f1(REACH)}) / 32., f = fract(g); ivec2 i = ivec2(floor(g)); vec2 f2 = f * f, f3 = f2 * f; vec4 X = vec4(1. - 3. * f.x + 3. * f2.x - f3.x, 4. - 6. * f2.x + 3. * f3.x, 1. + 3. * f.x + 3. * f2.x - 3. * f3.x, f3.x) / 6., Y = vec4(1. - 3. * f.y + 3. * f2.y - f3.y, 4. - 6. * f2.y + 3. * f3.y, 1. + 3. * f.y + 3. * f2.y - 3. * f3.y, f3.y) / 6.;
  float s = 0.; for(int b = 0; b < 4; b++) for(int a = 0; a < 4; a++) s += X[a] * Y[b] * texelFetch(uHW, clamp(i + ivec2(a - 1, b - 1), ivec2(0), ivec2(384)), 0).r; return s; }
float gully(vec2 p){ float v = 0., a = .5, w = 1.; p /= 300.; p += .35 * vec2(gn(p * 1.3, FREE, 61), gn(p * 1.3, FREE, 62)); for(int k = 0; k < 5; k++){ float n = 1. - abs(gn(p, FREE, 50 + k)) * 1.7; n *= max(n, 0.); v += a * n * w; w = sat(n * 1.6); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return v; }
void main(){ vec2 p = (vUv - .5) * ${f1(2 * REACH)}; float h = base(p), hx = base(p + vec2(12, 0)) - h, hz = base(p + vec2(0, 12)) - h, g = gully(p), gx = gully(p + vec2(12, 0)) - g, gz = gully(p + vec2(0, 12)) - g, k = smoothstep(4., 60., h) * 26. + smoothstep(60., 380., h) * 78.;
  vec2 d = vec2(hx + gx * k, hz + gz * k) / 12.; vec3 n = normalize(vec3(-d.x, 1., -d.y)); o = vec4(n.xz, g, smoothstep(.45, .85, length(d) * 1.2 + (g - .4) * .9 + smoothstep(160., 520., h) * .30)); }`;

// ------------------------------------------------------------------------------------------
// The skin
// ------------------------------------------------------------------------------------------
const VERT = GLSL_PATCH + GLSL_LAND + /* glsl */ `
uniform mat4 projectionMatrix, viewMatrix; out vec3 vP; out vec2 vC;
void main(){ vec2 p = patchXZ(); vP = vec3(p.x, landH(p), p.y); vec2 a = abs(p - vec2(${f1(CITY.cx)}, ${f1(CITY.cz)})) / vec2(${f1(CITY.rx)}, ${f1(CITY.rz)}); vC = vec2(pow(pow(a.x, 2.4) + pow(a.y, 2.4), 1. / 2.4), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const id = (k: keyof typeof LAYERS) => LAYERS[k][0];
/** Layers laid so that the eye finds no repeat: two turned copies that take turns, the higher one winning where they meet. */
export const GLSL_LAY = /* glsl */ `
uniform sampler2DArray uAlb, uNrm; uniform float uSize[${NLAYER}];
struct Lay { vec4 a, q; }; // colour and height; tilt in the plane, roughness, occlusion
mat2 turnM(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
Lay layOne(int id, vec2 p, vec2 gx, vec2 gy, mat2 M, vec2 off){ float z = uSize[id]; vec3 u = vec3(M * p * z + off, float(id)); vec2 a = M * gx * z, b = M * gy * z; Lay r; r.a = textureGrad(uAlb, u, a, b); r.a.rgb *= r.a.rgb; r.q = textureGrad(uNrm, u, a, b); r.q.xy = (r.q.xy * 2. - 1.) * M; return r; }
Lay layTwo(int id, vec2 p, vec2 gx, vec2 gy, float slow, float base, float spin){
  float l = slow * 9. + float(id) * 1.7, i = floor(l), f = l - i; Lay A = layOne(id, p, gx, gy, turnM(base + spin * (hash11(i * 3.1 + 1.) - .5)), hash22(vec2(i, 3. + float(id)))); if(f < .42) return A;
  Lay B = layOne(id, p, gx, gy, turnM(base + spin * (hash11(i * 3.1 + 4.1) - .5)), hash22(vec2(i + 1., 3. + float(id)))); if(f > .92) return B; float m = (f - .42) * 2., w = sat((m * 2.2 - 1.1 + B.a.a - A.a.a) * 2.5 + .5); w = mix(w, m, max(0., abs(m - .5) * 6. - 2.)); A.a = mix(A.a, B.a, w); A.q = mix(A.q, B.q, w); return A; }
`;
/** Air between the eye and the far hills. The shared fog lies low, this does not. */
export const GLSL_HAZE = /* glsl */ `
vec3 haze(vec3 c, vec3 P, float dist){ if(dist < 500.) return c; vec3 rd = (P - uCam) / dist; float k = (dist - 500.) * 1.15e-4; return c * exp(-k * vec3(.62, .85, 1.25)) + fogColor(rd) * (1. - exp(-k * vec3(.62, .85, 1.25))) * vec3(.88, .95, 1.06); }
float lum(vec3 c){ return dot(c, vec3(.30, .55, .15)); }
`;
const FRAG = /* glsl */ `
in vec3 vP; in vec2 vC; layout(location=0) out vec4 o; uniform sampler2D uWide, uMark; uniform vec4 uMarkRect;
${GLSL_LIGHT}${GLSL_HAZE}${GLSL_LAND}${GLSL_FARM}${GLSL_LAY}
const int NW = 8; const int ID[NW] = int[NW](${(['drygrass', 'dirt', 'sand', 'shingle', 'mud', 'rock', 'paving', 'cobble'] as const).map(id).join(', ')});
float W[NW]; void over(float k){ for(int i = 0; i < NW; i++) W[i] *= 1. - k; }
void main(){
  vec3 P = vP; vec2 p = P.xz, gx = dFdx(p), gy = dFdy(p); vec3 toE = uCam - P; float dist = length(toE), in_ = landIn(p); vec3 V = toE / dist;
  vec4 L = texture(uLand, landUV(p)), pl = texture(uPlace, landUV(p)), wd = vec4(0, 0, .5, 0); if(in_ < 1.){ wd = textureGrad(uWide, (p + ${f1(REACH)}) / ${f1(2 * REACH)}, gx / ${f1(2 * REACH)}, gy / ${f1(2 * REACH)}); L = mix(vec4(wd.xy, 200., 200.), L, in_); pl = mix(vec4(1, 0, 0, 0), pl, in_); }
  vec4 n0 = textureLod(uNoi, p / 2900. + .37, 0.), n1 = texture(uNoi, p / 260.), n2 = texture(uNoi, p / 37. + vec2(.31, .12)), n3 = texture(uNoi, p.yx / 8.7); vec3 N = vec3(L.x, 0., L.y); N.y = sqrt(max(.02, 1. - dot(N, N)));
  vec4 mk = vec4(0); if(uMarkRect.w > 0.){ vec2 g = (p - uMarkRect.xy) * uMarkRect.z; float e = max(abs(g.x), abs(g.y)); if(e < .5) mk = textureLod(uMark, g + .5, 0.) * smoothstep(.5, .46, e); } mk.g = max(mk.g, fieldTrod(p));

  // what lies here
  float s = coast(p, P.y), rd = L.z, hw = P.y - riverY(p.y), off = L.w, road = abs(off), hill = max(smoothstep(300., 380., abs(p.y)) * in_, 1. - in_), jag = n2.r - .5, fine = n3.r - .5;
  float wide_ = smoothstep(45., 260., dist), bare = mix(bareAt(n0, n1, n2), smoothstep(.60, .06, lush(n0, n1, n2) + (n2.a - .5) * .16) * .85, wide_) * mix(1., smoothstep(.004, .060, dot(V, N)), smoothstep(40., 95., dist)) /* standing grass hides the gaps behind it */, steep = smoothstep(.20, .40, 1. - N.y + (n2.b - .5) * .16 + fine * .06), city = smoothstep(1.0, .985, vC.x);
  W[0] = 1. - bare; W[1] = bare; W[2] = W[3] = W[4] = W[5] = W[6] = W[7] = 0.;
  float yard = smoothstep(-196., -232., p.x + jag * 20.), camp = smoothstep(.25, .75, max(pl.g, mk.g * .9) + jag * .5 + fine * .25); over(camp); float slop = yard * smoothstep(.30, .08, n2.r + (n1.g - .5) * .2 + fine * .10); float worn = yard * smoothstep(.83, .92, pl.g + (n2.r - .5) * .05 + fine * .06), wisp = camp * yard * (1. - worn) * smoothstep(.50, .66, n2.b * .55 + n3.g * .45) * .62; /* paths are beaten pale; straw and old grass lie where nobody walks */ slop *= 1. - worn * .8; W[4] += camp * slop * (1. - wisp); W[1] += camp * (1. - slop) * (1. - wisp); W[0] += wisp;
  float beach = smoothstep(58., 38., s + jag * 20. + fine * 6.) ; over(beach); float stones = smoothstep(.46, .92, n2.g * .5 + n1.r * .35 + fine * .35 + .62 * exp(-pow((s - 3.) / 3.2, 2.)) + .34 * exp(-pow((s - 15. - jag * 9.) / 3.5, 2.)) - .12); stones *= mix(1., .50, smoothstep(7., 11., s)); W[3] += beach * stones; W[2] += beach * (1. - stones);
  float bank = smoothstep(19.5, 13.5, rd + jag * 7. + fine * 2.), low = smoothstep(1.20, .40, hw + jag * .9 + fine * .3), grit = smoothstep(.30, .72, n2.g * .7 + n1.r * .3 + fine * .5); over(bank); W[0] += bank * (1. - low) * (1. - bare) * .6; W[1] += bank * (1. - low) * (.4 + .6 * bare); W[3] += bank * low * grit; W[4] += bank * low * (1. - grit);
  float way = smoothstep(4.4, 2.5, road + jag * 2.2 + fine * 1.2) * (1. - city) * smoothstep(-322., -300., p.x) * (1. - .7 * bank); over(way); W[1] += way;
  over(city); if(city > 0.){ float e = smoothstep(-.35, .35, (pl.b - .5) * 8. + fine * .4), pv = e * smoothstep(.82, .9, pl.a), cb = e * smoothstep(.45, .6, pl.a) * (1. - pv); W[6] += city * pv; W[7] += city * cb; W[1] += city * (1. - pv - cb); }
  steep = max(steep, (1. - in_) * wd.w * smoothstep(300., 900., dist)); over(steep); W[5] += steep;
  float soak = max(sat(slop * 1.4 - .3) * .42, smoothstep(.62, .10, hw + jag * .3) * step(rd, 24.)); soak = max(soak, uWet); // dried mud is as pale as any earth

  // the three that matter most
  int a = 0, b = 1, c = 2; { float A = -1., B = -1., C = -1.; for(int i = 0; i < NW; i++){ float w = W[i]; if(w > A){ C = B; c = b; B = A; b = a; A = w; a = i; } else if(w > B){ C = B; c = b; B = w; b = i; } else if(w > C){ C = w; c = i; } } }
  float slow = texture(uNoi, p / 71. + .5).g; vec4 col = vec4(0), q = vec4(0); float T = 0., top = -1.; Lay y[3]; float w[3]; ivec3 pick = ivec3(a, b, c);
  for(int i = 0; i < 3; i++){ int k = pick[i]; w[i] = W[k]; if(w[i] < .03){ w[i] = 0.; y[i].a = vec4(0); y[i].q = vec4(0, 0, 1, 1); continue; }
    if(k == 5){ bool side = abs(N.x) > abs(N.z); vec2 r = side ? P.zy : P.xy, rx = dFdx(r), ry = dFdy(r); if(N.y > .86){ r = p; rx = gx; ry = gy; } y[i] = layTwo(ID[k], r, rx, ry, slow, 0., N.y > .86 ? 6.28 : .5); y[i].a.rgb *= vec3(.80, .74, .65) * (.72 + .56 * n2.r); }
    else y[i] = layTwo(ID[k], p, gx, gy, slow, k == 2 ? 1.57 : 0., k == 2 ? .7 : 6.28); if(k == 0) y[i].q.xy *= .62; if(k == 4) y[i].a.rgb *= mix(vec3(1.66, 1.80, 1.86), vec3(1), soak); if(k == 1) y[i].a.rgb *= vec3(.95, 1., 1.06); if(k == 2) y[i].a.rgb *= vec3(.90, .94, 1.); if(k == 2) y[i].q.xy *= .12 + .62 * smoothstep(.40, .78, n2.g) * smoothstep(7., 22., s); if(k == 3) y[i].a.rgb *= vec3(1.10, 1.02, .92) * mix(1.25, 1., low);
    top = max(top, w[i] + y[i].a.a * .55 * smoothstep(0., .12, w[i])); }
  float soft = .18 + .30 * smoothstep(60., 400., dist) + .30 * sat(W[4] * 2.); for(int i = 0; i < 3; i++) if(w[i] > 0.){ float k = max(0., w[i] + y[i].a.a * .55 * smoothstep(0., .12, w[i]) - top + soft); col += y[i].a * k; q += y[i].q * k; T += k; } col /= T; q /= T;
  float grass = sat(W[0]), sand = W[2] + W[3] * .5, earth = W[1] + W[4]; vec3 alb = col.rgb * mix(1., .80, sat(grass + earth * .7 + sand * .95));

  // colour of the country: burnt gold, bleached, or still green where there is water
  float green = grass * greenAt(rd, p.y, n0, n1, n2), tone = n0.r * .30 + n1.r * .42 + n2.r * .28, away = smoothstep(32., 60., dist), graze = grass * away * smoothstep(.50, .06, V.y);
  alb = mix(alb, mix(vec3(.200, .160, .095), vec3(.305, .252, .158), tone) * (.8 + .4 * col.a), graze * .8); // past the drawn blades the field is still made of them
  alb *= mix(vec3(1), mix(vec3(.52, .50, .43), vec3(1.16, 1.09, .97), smoothstep(.22, .78, tone)), grass + .45 * earth + .3 * sand); alb = mix(alb, lum(alb) * vec3(.86, 1.08, .46), green * .80); alb = mix(alb, lum(alb) * vec3(.98, 1.06, .56), grass * (1. - bare) * .42 * smoothstep(.40, .85, n1.g * .7 + n2.r * .3)); /* olive where the soil is deep, as the blades are */ alb *= 1. + (.5 - n2.a) * (.16 + .40 * grass * away) + (n3.b - .5) * .16;
  alb = mix(alb, alb * vec3(1.26, .86, .58), earth * (1. - way) * (1. - camp * .5) * (.22 + .55 * smoothstep(.36, .70, n0.a * .3 + n0.b * .7))); // the red earth of the Troad
  alb *= mix(1., mix(.80, 1.24, worn), yard * camp * (1. - city));
  // what has been sown: rows of stubble, turned earth, vines, beans
  vec4 fm = farmAt(p, n0); fm.x *= (1. - way) * (1. - camp) * (1. - steep) * smoothstep(17., 24., rd) * (1. - city); if(fm.x > .01){ float pit = fm.y < 1.5 ? .42 : fm.y < 2.5 ? .62 : fm.y < 3.5 ? 2.1 : .9, z = fm.z + (n3.g - .5) * .16 * pit, fw = max(length(gx), length(gy)) / pit, row = .5 + .5 * cos(z / pit * 6.2832), seen = smoothstep(.55, .15, fw); row = mix(.5, row, seen);
    vec3 earth_ = vec3(.165, .108, .066) * (.8 + .5 * n2.r), c = fm.y < 1.5 ? mix(vec3(.29, .215, .115), vec3(.42, .325, .16), smoothstep(.1, .9, row + (n3.r - .5) * .8)) : fm.y < 2.5 ? earth_ * mix(.62, 1.25, row) : mix(vec3(.25, .185, .115), fm.y < 3.5 ? vec3(.085, .118, .040) : vec3(.120, .150, .060), smoothstep(.42, .78, row + (n3.r - .5) * .7 + (n2.g - .5) * .3)); alb = mix(alb, c * (.72 + .56 * col.a), fm.x * .88); grass *= 1. - fm.x * (fm.y < 1.5 ? .4 : 1.); graze *= 1. - fm.x * .7; }
  // the road: pale dust and two ruts
  float rut = 0., u = 0.; if(way > .01){ u = off + .30 * (n2.g - .5); rut = exp(-pow((abs(u) - .76) / .19, 2.)) * (.45 + .55 * n1.r) * way; alb = mix(alb, lum(alb) * vec3(1.66, 1.28, .86), .70 * way); alb *= 1. - .30 * rut; } float path = camp * (1. - yard) * (1. - city) * (1. - sat(mk.g * 1.5)); alb = mix(alb, lum(alb) * vec3(1.42, 1.18, .88), .6 * path);
  alb = mix(alb, alb * vec3(.78, .75, .73), camp * yard * (.35 + .5 * n1.r)); // ash and dung
  float home = camp * yard * (1. - city), sodden = 0., puddle = 0.; if(home > .02 && dist < 130.){ /* nine years of it: straw thrown down on the wet, hearths raked out, slops, and where the horses stood */
    float h0 = vnoise(p * .21 + 3.), h1 = vnoise(p * .83 + 17.), h2 = vnoise(p * 3.1), h3 = vnoise(p * 9.7 + 5.), pit_ = h1 * .66 + h2 * .24 + h3 * .16 + .10 * (h0 - .5), ash = smoothstep(.72, .86, pit_) * home; alb = mix(alb, mix(vec3(.050, .043, .037), vec3(.150, .134, .118) * (.55 + .9 * h3), smoothstep(.80, .95, pit_ + .10 * (h3 - .5))), ash * .62 * (.55 + .45 * smoothstep(.3, .6, h3))); /* raked-out hearths: charcoal trodden in, and a little grey */
    sodden = smoothstep(.60, .74, vnoise(p * .37 + 41.) * .68 + h2 * .16 + n2.r * .16) * home * (1. - ash); alb *= mix(vec3(1.), vec3(.50, .45, .42), sodden * .85); puddle = smoothstep(.735, .775, vnoise(p * .37 + 41.) * .68 + h2 * .16 + n2.r * .16) * home * smoothstep(80., 40., dist);
    float bed = smoothstep(.46, .64, vnoise(p * .31 + 71.) * .7 + h2 * .3) * home * (1. - ash) * smoothstep(60., 25., dist); if(bed > .01){ float w = 0.; for(int i = 0; i < 6; i++){ vec2 g = p * (3.6 + float(i) * .9) + float(i) * 13.7, k = floor(g), f = fract(g) - .5; float h = hash12(k + float(i) * 17.), an = h * 40., l = .22 + .24 * fract(h * 57.); vec2 r = vec2(dot(f, vec2(cos(an), sin(an))), dot(f, vec2(-sin(an), cos(an)))); r.y += r.x * r.x * (fract(h * 91.) - .5); w = max(w, step(.55 - .50 * bed, fract(h * 23.)) * smoothstep(.030, .010, abs(r.y)) * smoothstep(l, l - .04, abs(r.x)) * (.55 + .45 * fract(h * 131.))); }
      float far = smoothstep(9., 22., dist); w = mix(w, .30, far); alb = mix(alb, vec3(.47, .37, .19) * (.75 + .5 * n3.r), w * bed * .88); } }

  // hills covered with thorn and holm oak, painted because no one goes there
  float open_ = smoothstep(262., 320., max(abs(p.y) * 1.95, abs(p.x - 32.) * 1.02)), far_ = max(hill * smoothstep(90., 240., dist), smoothstep(130., 230., dist) * sat(W[0] + W[1]) * (1. - way) * (1. - camp)) * (1. - steep * .7), bush = 0.; if(far_ > 0.){ vec4 b1 = texture(uNoi, p / 118. + .2); float ida = (1. - in_) * smoothstep(900., 2600., p.x + p.y * .6) * smoothstep(520., 260., P.y), cover = mix(mix(.03, .16, open_) * sat(W[0] + W[1]), mix(.26, .60, n0.r) + .34 * (.46 - wd.z) * (1. - in_) + .30 * ida, hill), m = smoothstep(cover + .06, cover - .16, b1.b) * smoothstep(.95, .55, b1.r * .6 + .2); bush = mix(m, sat(cover * .78), smoothstep(1100., 2600., dist)) * far_ * smoothstep(1., 6., P.y); alb = mix(alb, mix(vec3(.070, .074, .036), vec3(.125, .120, .060), b1.a), bush * .9); }

  // water has been here
  vec3 sw = swash(s, p.y); float damp_ = smoothstep(sw.z + 3.5 + jag * 3., uSwell.z * .35, s) * smoothstep(1.4, .6, P.y), film = exp(-sw.y / 3.8) * step(P.y, 1.6);
  float wet = max(damp_ * .8, film); if(rd < 24.) wet = max(wet, smoothstep(.78, .22, hw + fine * .22 + jag * .30) * smoothstep(24., 19., rd)); float skin = rd < 20. ? smoothstep(.13, .035, hw + fine * .06 + .012 * sin(uTime * 1.3 + n3.r * 21.)) * step(-.3, hw) : 0.; wet = max(wet, skin); wet = max(wet, W[4] * soak * .45); wet = max(wet, sodden * .55); wet = max(wet, mk.a);
  float rain = uWet * (.55 + .45 * N.y); wet = max(wet, rain * .85); float pool = rain * smoothstep(.74, .90, camp * mix(.20, .30, yard) + rut * .44 + n2.g * .38 + n2.r * .20 + (1. - col.a) * .22) * smoothstep(.97, .995, N.y) * (1. - city * .4); if(uWet > 0. && dist < 260.){ float hol = texture(uNoi, p / 23. + .31).r * .72 + texture(uNoi, p / 6.1).g * .20 + n2.g * .10; pool = max(pool, rain * smoothstep(.565, .605, hol) * smoothstep(.985, .997, N.y) * (1. - city) * (1. - .55 * camp)); if(city > 0.) pool = max(pool, .92 * city * rain * smoothstep(.55, .64, hol + (1. - col.a) * .16) * smoothstep(.985, .997, N.y)); } pool = max(pool, puddle * smoothstep(.97, .995, N.y) * .92); // standing water in every hollow of the plain
  float porous = sat(1. - q.z * .2); alb *= mix(1., .46, wet * porous); float rough = mix(q.z, mix(.42, .055, film), wet * mix(.85, 1., film)); rough = mix(rough, .20, skin * .85); /* where the river has just drawn back */ rough = mix(rough, .17 + .30 * (1. - col.a), rain * sat(W[6] + W[7]) * .85); /* rain lies as a skin on dressed stone */

  // normals: the lie of the land, then what the layers say, less with distance; a field of grass turns its blades to the eye
  float nk = smoothstep(260., 30., dist) * (1. - .94 * film) * (1. - pool); vec2 t = q.xy * nk * (1. + .35 * steep); vec3 Nd = normalize(vec3(N.x + t.x, N.y, N.z + t.y)); if(rut > .001 && dist < 80.){ float ox = dFdx(off), oy = dFdy(off), det = gx.x * gy.y - gx.y * gy.x; vec2 g = vec2(ox * gy.y - oy * gx.y, oy * gx.x - ox * gy.x) / (abs(det) < 1e-9 ? 1e-9 : det); g /= max(length(g), 1.); Nd = normalize(Nd + vec3(g.x, 0., g.y) * sign(u) * (abs(u) - .76) * -1.5 * rut); }
  Nd = normalize(mix(Nd, normalize(vec3(V.x, .55, V.z)), graze * .55)); alb = mix(alb, alb * .45, pool); rough = mix(rough, .05, pool); vec3 lap = vec3(0, 1, 0); if(pool > .1 && uWet > .05 && dist < 22.){ for(int i = 0; i < 2; i++){ vec2 g = p * (3.1 + float(i) * 1.7) + float(i) * 5.3, c = floor(g), f = fract(g) - .5; float h = hash12(c + float(i) * 31.), age = fract(uTime * 1.3 + h * 7.), r = length(f - (vec2(hash12(c + 3.), hash12(c + 9.)) - .5) * .4), w = sin((r - age * .5) * 46.) * exp(-pow((r - age * .45) * 11., 2.)) * (1. - age); lap.xz += normalize(f + 1e-4) * w * .16 * smoothstep(18., 5., dist); } lap = normalize(lap); } lap = normalize(lap + vec3(V.x, 0., V.z) * .20 * uWet * smoothstep(3., 14., dist)); /* water that is being rained on shows the eye the sides of its waves, and in them the sky higher up */ Nd = normalize(mix(Nd, lap, pool * .9)); rough = max(rough, .20 * pool * uWet * smoothstep(5., 30., dist));

  // what men have done
  if(uMarkRect.w > 0. || uFieldS.z > 0.){ float lo = 1. - col.a; alb = mix(alb, lum(alb) * mix(vec3(1.22, 1., .72), vec3(.74, .55, .38), sat(uWet * 1.2 + smoothstep(.55, .85, n2.g * .6 + n3.r * .4) * .7)), sat(mk.g * 1.1)); /* summer earth under many feet goes to pale dust, dark only in the hollows and after rain */ alb = mix(alb, vec3(.022, .020, .019) * (.7 + .8 * n3.a), mk.b * smoothstep(.0, .5, mk.b + fine * .5)); float br = 0.; if(mk.r > .01) br = mk.r * 1.25 + (lo - .5) * .55 + (n3.g - .5) * .30 + (vnoise(p * 19.) - .5) * .34 + (vnoise(p * 61.) - .5) * .16; /* it runs between the grains and round the stones, and never has a clean edge */ float bl = smoothstep(.20, .58, br); alb = mix(alb, mix(alb * vec3(.46, .135, .10), mix(vec3(.026, .0090, .0062), vec3(.090, .0060, .0046), sat(mk.a * 1.3)) * (.75 + .5 * n3.r), smoothstep(.48, .98, br)), bl * .95); /* red while it is wet, and then the brown of old iron */ /* soaked in at the rim, standing in the middle */ rough = mix(rough, mix(.80, .20, smoothstep(.62, 1.05, br)), bl * .9); Nd = normalize(mix(Nd, N, bl * .6)); }

  vec3 bn = burnAt(p); float glede = 0.; if(bn.y > 0. || bn.x > -1.){ float was = 1. - smoothstep(-.3, .3, bn.x); alb = mix(alb, mix(vec3(.270, .205, .105), vec3(.420, .335, .180), n2.r * .6 + n3.r * .4), bn.y * was * .62); /* long dry grass, where it still stands */
    float burnt = 1. - was, ashy = smoothstep(.46, .86, n2.g * .55 + n3.r * .45) * smoothstep(1., 9., bn.x); vec3 black_ = mix(vec3(.018, .016, .015), vec3(.150, .144, .136), ashy * .70) * (.65 + .8 * n3.a) + vec3(.060, .042, .026) * smoothstep(.55, .95, n3.g) * .7; alb = mix(alb, mix(black_, alb * .35, mk.r * .5), burnt * .96); rough = mix(rough, .93, burnt); /* black, with white ash in the lee of things, and the red earth where a tuft came up */
glede = burnt * bn.z * (smoothstep(1.1, .05, bn.x) * smoothstep(.30, .75, n3.r * .6 + n2.g * .4) * .9 + smoothstep(.70, .82, n3.a * .55 + vnoise(p * 17.) * .45) * (.45 + .55 * sin(uTime * 2.1 + n2.g * 60.)) * .5) * smoothstep(150., 40., dist); }

  Surf sf = newSurf(P, Nd, normalize(V + Nd * (.5 * grass + 1.6 * smoothstep(60., 500., dist)) * (1. - wet))); sf.albedo = alb; /* rough country does not shine at a shallow angle */ sf.rough = clamp(rough + .10 * smoothstep(40., 300., dist) * (1. - wet), .04, 1.); sf.ao = mix(1., q.w, .85 * smoothstep(400., 60., dist)) * pl.r * (1. - .35 * bush) * mix(1., .62 + .7 * wd.z, (1. - in_) * .8); sf.sheen = grass * .5; sf.f0 = mix(.035, .025, mk.r); sf.f0 = mix(sf.f0, .045, film);
  float sh = shadowAt(P, N); if(dist > 380.){ vec2 cp = p - uWind.xy * uTime * 9.; float cl = texture(uNoi, cp / 1900.).r * .72 + texture(uNoi, cp / 610. + .37).g * .28; sh *= mix(1., mix(.30, 1., smoothstep(.40, .58, cl)), smoothstep(380., 900., dist) * .82); } // clouds pass over the fields
  sh *= 1. - .26 * grass * (1. - away) * (1. - mk.g); sf.emissive = alb * vec3(1.25, 1.2, .7) * graze * (.08 + .55 * pow(sat(dot(-V, uSunDir)), 3.)) * uSunCol * sh / PI + vec3(1., .20, .022) * glede * 3.2; o = vec4(applyFog(haze(shade(sf, sh), P, dist), P), 0.);
}`;

const CAST_VERT = /* glsl */ `in vec2 g; in vec4 inst; uniform mat4 projectionMatrix, viewMatrix; ${GLSL_LAND} void main(){ vec2 p = inst.xy + g * inst.z; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, landH(p), p.y, 1.); }`;
const WAY_VERT = /* glsl */ `in vec3 position; in vec4 seg; in vec3 wk; out vec2 vq; flat out vec4 vs; flat out vec3 vw; void main(){ vq = position.xy; vs = seg; vw = wk; gl_Position = vec4((position.xy - vec2(${f1(PLAY.x0)}, ${f1(PLAY.z0)}) + .5) / vec2(${f1(PW)}, ${f1(PH)}) * 2. - 1., 0., 1.); }`;
const WAY_FRAG = /* glsl */ `in vec2 vq; flat in vec4 vs; flat in vec3 vw; layout(location=0) out vec4 o; void main(){ vec2 d = vs.zw - vs.xy, q = vq - vs.xy; float e = vw.x - length(q - d * sat(dot(q, d) / max(dot(d, d), 1e-4))); o = vec4(vw.y > 0. ? .5 + e / 8. : 0., vw.y * step(-1.2, e), vw.z * smoothstep(-1.2, .4, e), 1.); }`;

/** A street or path: 'main' dressed slabs, 'ring' and 'climb' cobbles, 'lane' and 'wall' earth, 'path' trodden ground outside the walls. */
export interface Way { pts: readonly (readonly [number, number])[]; w: number; kind: string }
const curve = (w: number, ...q: [number, number][]): Way => { const pts: [number, number][] = [], g = (i: number) => q[clamp(i, 0, q.length - 1)]; for (let i = 0; i < q.length - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9)); for (let k = 0; k < n; k++) { const t = k / n, h = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); pts.push([h(0) + 1.6 * Math.sin(h(1) * 0.09 + i), h(1) + 1.6 * Math.sin(h(0) * 0.08)]); } } pts.push(q[q.length - 1]); return { pts, w, kind: 'path' }; };
/** Trodden ways across the plain: to the second ford, along the river, round the walls to the other gates, north to the narrows, south to Ida. */
export const TRACKS: readonly Way[] = [
  curve(1.5, [-214, 6], [-176, 66], [-140, 160], [-84, 236], [10, 206], [120, 148], [214, 70], [286, 14]), curve(1.0, [-52, 4], [-44, -70], [-62, -170], [-70, -300], [-58, -474]), curve(1.2, [262, -8], [214, -96], [226, -210], [290, -330], [352, -474]), curve(1.3, [508, 206], [478, 262], [500, 340], [560, 420], [604, 476]), curve(1.1, [640, 92], [684, 128], [736, 140]), curve(0.9, [10, 206], [64, 300], [150, 372], [204, 474]), curve(0.8, [120, 148], [60, 60], [-20, 24], [-52, 4]),
];
const PAVED: Record<string, number> = { main: 1, ring: 0.68, climb: 0.68, lane: 0.3, wall: 0.3 };

export class Terrain {
  readonly hf = field(); readonly patches: Patches;
  private view: View; private ways: Way[] = []; private wayRT: THREE.WebGLRenderTarget; private placeRT: THREE.WebGLRenderTarget; private placeMat: THREE.RawShaderMaterial;
  private cast: { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; inst: THREE.InstancedBufferAttribute; reach: number; key: string }[] = []; private slopes: Float32Array; private sun = new THREE.Vector3(9, 9, 9);
  constructor(view: View, solids?: Solids) {
    this.view = view; const gl = view.gl, hf = this.hf; if (solids) solids.terrain = (x, z) => hf.y(x, z);
    const tex = (g: Grid) => { const t = new THREE.DataTexture(g.d, g.nx, g.nz, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return t; }; LAND.uHF.value = tex(hf.fine); LAND.uHM.value = tex(hf.mid); LAND.uHW.value = tex(hf.wide);
    const n = new THREE.DataTexture(noiseTile(), NN, NN, THREE.RGBAFormat); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.minFilter = THREE.LinearMipmapLinearFilter; n.magFilter = THREE.LinearFilter; n.generateMipmaps = true; n.anisotropy = 8; n.needsUpdate = true; LAND.uNoi.value = n;
    const mip = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 } as const, bake = (f: string, w: number, h: number, o: object = {}) => { const t = rt(w, h, { ...mip, ...o }), m = this.baker(f); blit(gl, m, t); m.dispose(); return t; };
    LAND.uLand.value = bake(LAND_BAKE, PW, PH).texture; LAND.uWide.value = bake(WIDE_BAKE, 1024, 1024).texture;
    this.wayRT = rt(PW, PH, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.placeRT = rt(PW, PH, { ...mip, type: THREE.UnsignedByteType }); this.placeMat = this.baker(PLACE_BAKE); LAND.uPlace.value = this.placeRT.texture;
    this.pave([{ pts: ROAD.filter((p) => p[0] >= 304), w: 7.2, kind: 'main' }, ...TRACKS]);
    const p = (this.patches = new Patches(hf, view.q.tier === 0 ? 56 : 96, 1600, (_, hi) => hi > -1)); p.mesh.material = material({ vertex: VERT, fragment: FRAG, uniforms: lit({ ...LAND, ...TEX, uEye: p.uEye } as Uniforms), name: 'land', defines: view.q.tier === 0 ? { SHADOW_CHEAP: 1 } : {} }); p.mesh.renderOrder = 900; p.mesh.name = 'land'; view.scene.add(p.mesh);
    // Only ground that turns its back to the sun throws a shadow worth drawing: remember for each 64 m tile how steeply it rises towards eight winds.
    const S = this.slopes = new Float32Array(NT * NT * 8); for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) { const x = TX + i * 64 + a * 4, z = TZ + j * 64 + b * 4, y = hf.y(x, z), dx = (hf.y(x + 4, z) - y) / 4, dz = (hf.y(x, z + 4) - y) / 4, k = (j * NT + i) * 8; for (let d = 0; d < 8; d++) { const v = dx * Math.cos((d * TAU) / 8) + dz * Math.sin((d * TAU) / 8); if (v > S[k + d]) S[k + d] = v; } }
    const cm = material({ vertex: CAST_VERT, fragment: 'layout(location=0) out vec4 o; void main(){ o = vec4(1); }', uniforms: lit(LAND), side: THREE.BackSide, name: 'land-shadow' });
    for (const [reach, ...c] of [[250, 0, 1, 2], [680, 3]]) { const t = tileGeometry(420), mesh = new THREE.Mesh(t.geo, cm); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; Shadows.only(mesh, ...c); view.shadows.casters.add(mesh); this.cast.push({ mesh, ...t, reach, key: '' }); }
  }
  private baker(f: string) { return material({ vertex: FS_VERT, fragment: f, uniforms: { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind, uHF: LAND.uHF, uHW: LAND.uHW, uWays: { value: null } }, depthTest: false, depthWrite: false }); }
  /** Lays streets and paths into the ground. Adds to what is there; `STREET_PLAN` of the city can be passed as it is. */
  pave(ways: readonly Way[]) {
    this.ways.push(...ways); const P: number[] = [], S: number[] = [], K: number[] = [], gl = this.view.gl;
    for (const w of this.ways) for (let i = 0; i < w.pts.length - 1; i++) { const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, r = w.w / 2 + 4.2, ux = ((bx - ax) / l) * r, uz = ((bz - az) / l) * r, k = PAVED[w.kind] ?? 0; for (const [e, s] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) { P.push((e ? bx + ux : ax - ux) - uz * s, (e ? bz + uz : az - uz) + ux * s, 0); S.push(ax, az, bx, bz); K.push(w.w / 2, k, k ? 0 : 0.95); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('seg', new THREE.Float32BufferAttribute(S, 4)); g.setAttribute('wk', new THREE.Float32BufferAttribute(K, 3));
    const m = material({ vertex: WAY_VERT, fragment: WAY_FRAG, uniforms: { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, transparent: true }); m.blendEquation = THREE.MaxEquation; m.blendSrc = m.blendDst = THREE.OneFactor;
    const sc = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; sc.add(o); const c = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.setRenderTarget(this.wayRT); gl.setClearColor(0, 0); gl.clear(true, false, false); gl.render(sc, new THREE.Camera()); gl.setClearColor(c, a);
    this.placeMat.uniforms.uWays.value = this.wayRT.texture; blit(gl, this.placeMat, this.placeRT); gl.setRenderTarget(null); g.dispose(); m.dispose();
  }
  y(x: number, z: number) { return this.hf.y(x, z); }
  normal<T extends V3>(x: number, z: number, out: T): T { return this.hf.normal(x, z, out); }
  surf(x: number, z: number): number {
    if (cityR(x, z) < 1.02 && citadelR(x, z) > 1) { for (const w of this.ways) if ((PAVED[w.kind] ?? 0) > 0.5) for (let i = 0; i < w.pts.length - 1; i++) { const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1], dx = bx - ax, dz = bz - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < (w.w / 2) ** 2) return SURF.stone; } return SURF.dirt; } return this.hf.surf(x, z);
  }
  /** Call once a frame, after the camera has been placed. */
  update(focus: THREE.Vector3) {
    this.patches.update(this.view.cam); const s = G.uSunDir.value, turned = this.sun.distanceToSquared(s) > 4e-6; if (turned) this.sun.copy(s);
    const ct = Math.hypot(s.x, s.z) || 1e-6, tan = Math.max(0.012, s.y / ct), az = (((Math.atan2(s.z, s.x) / TAU) * 8) % 8 + 8) % 8, d0 = Math.floor(az) % 8, d1 = (d0 + 1) % 8, f = az - Math.floor(az);
    for (const c of this.cast) { const key = `${Math.round(focus.x / 32)},${Math.round(focus.z / 32)}`; if (!turned && key === c.key) continue; c.key = key; let n = 0; const a = c.inst.array; for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) { const x = TX + i * 64, z = TZ + j * 64, k = (j * NT + i) * 8, v = this.slopes[k + d0] * (1 - f) + this.slopes[k + d1] * f; if (v * 1.09 < tan || Math.hypot(x + 32 - focus.x - (s.x / ct) * c.reach * 0.35, z + 32 - focus.z - (s.z / ct) * c.reach * 0.35) > c.reach || n >= 420) continue; a[n * 4] = x; a[n * 4 + 1] = z; a[n * 4 + 2] = 4; n++; } c.geo.instanceCount = n; c.inst.needsUpdate = true; c.mesh.visible = n > 0; }
  }
  get castTris() { return this.cast.map((c) => c.geo.instanceCount * Q * Q * 2); }
}
const NT = 28, TX = PLAY.x0 - 192, TZ = PLAY.z0 - 416;
