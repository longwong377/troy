// What men wear below the neck. Measurements are metres on the rest pose of the first body.
import { AROUND, add, B, clamp, cross, dot, Fit, Geo, lerp, mad, MAT, mix3, mul, norm, rims, sat, SEG, setWeights, smooth, spline, sub, type V3, type VOpt } from './kit.ts';
import { BVH } from '../../core/bvh.ts';

const AX: V3 = [0, 0, 0.022];
const ang = (p: V3) => Math.atan2(p[0], p[2] - AX[2]);
const neckHole = (p: V3, rx: number, rz: number, z = 0.03) => (p[1] < 1.36 ? 1 : (Math.hypot(p[0] / rx, (p[2] - z) / rz) - 1) * 0.09);
const armHole = (p: V3, ry: number, rz: number, x0: number, cy = 1.385) => Math.max((Math.hypot((p[1] - cy) / ry, (p[2] - 0.010) / rz) - 1) * 0.08, x0 - Math.abs(p[0]));
const torsoUV = (hem: number) => (p: V3): [number, number] => [ang(p) * AROUND / 6.283185, p[1] - hem];

/** A finished plate as a surface to work on: the goldsmith's wire, the rivets and the raised figures are laid on the metal itself, and move as it moves. */
class Plate {
  readonly g: Geo; private b: BVH; constructor(g: Geo) { g.normals(); this.g = g; this.b = new BVH(Float32Array.from(g.p), g.t.slice()); }
  private n(t: number, u: number, v: number): V3 { const T = this.g.t; return norm(add(add(mul(this.g.N(T[t * 3]), 1 - u - v), mul(this.g.N(T[t * 3 + 1]), u)), mul(this.g.N(T[t * 3 + 2]), v))); }
  at(p: V3): { p: V3; n: V3 } { const h = this.b.near(p[0], p[1], p[2]); return { p: [h.x, h.y, h.z], n: this.n(h.tri, h.u, h.v) }; }
  /** What a man standing before it sees at x, y. */
  front(x: number, y: number): { p: V3; n: V3 } { const h = this.b.ray(x, y, 0.4, 0, 0, -1, 0.42); return h.tri < 0 ? this.at([x, y, 0.13]) : this.at([x, y, 0.4 - h.t]); }
  /** What is seen from the side that faces `a`, at one height. */
  side(a: number, y: number, R: number): { p: V3; n: V3 } { const x = Math.sin(a), z = Math.cos(a), h = this.b.ray(x * (R + 0.2), y, AX[2] + z * (R + 0.2), -x, 0, -z, R + 0.15), r = R + 0.2 - h.t; return h.tri < 0 ? this.at([x * R, y, AX[2] + z * R]) : this.at([x * r, y, AX[2] + z * r]); }
  /** Give the work on it the weights of the metal under it. */
  ride(k: Geo): Geo {
    const g = this.g, tri: number[] = []; for (let i = 0; i < k.count; i++) { const p = k.P(i), h = this.b.near(p[0], p[1], p[2]), w = new Map<number, number>(), f = [1 - h.u - h.v, h.u, h.v]; tri.push(h.tri); for (let c = 0; c < 3; c++) { const v = g.t[h.tri * 3 + c]; for (let q = 0; q < 4; q++) { const e = g.sw[v * 4 + q] * f[c]; if (e > 0) w.set(g.si[v * 4 + q], (w.get(g.si[v * 4 + q]) ?? 0) + e); } } setWeights(k, i, [...w]); const m = g.t[h.tri * 3 + (h.u > 0.5 ? 1 : h.v > 0.5 ? 2 : 0)]; k.bind[i] = g.bind[m]; k.c[i * 4 + 2] = g.c[m * 4 + 2]; }
    for (let i = 0; i < k.tm.length; i++) { const q = tri[k.t[i * 3]]; k.ts[i] = g.ts[q]; k.tf[i] = g.tf[q]; } return k;
  }
}
/** Throw away the crumbs that the shears left: patches of the arm's skin that belong to the chest and would hang in the air beside the hole. */
function tidy(g: Geo): Geo {
  const w = g.weld(), up = Int32Array.from({ length: g.count }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < g.t.length; i += 3) for (const k of [1, 2]) { const a = root(w[g.t[i]]), b = root(w[g.t[i + k]]); if (a !== b) up[a] = b; }
  const n = new Map<number, number>(); for (let i = 0; i < g.t.length; i += 3) { const r = root(w[g.t[i]]); n.set(r, (n.get(r) ?? 0) + 1); } const least = g.tm.length * 0.12, T = g.t, M = g.tm, S = g.ts, F = g.tf; g.t = []; g.tm = []; g.ts = []; g.tf = [];
  for (let i = 0; i < M.length; i++) { if (n.get(root(w[T[i * 3]]))! < least) continue; g.mat = M[i]; g.seg = S[i]; g.flag = F[i]; g.tri(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]); } return g.compact();
}
/** File the edges of a plate smooth: the shears went from one triangle to the next, and it showed at the neck. */
function file(g: Geo, times = 5): Geo { for (const l of g.loops()) { const n = l.length; if (n < 10) continue; let p = l.map((v) => g.P(v)); for (let it = 0; it < times; it++) p = p.map((c, i) => mix3(c, mix3(p[(i + n - 1) % n], p[(i + 1) % n], 0.5), 0.6)); const w = new Map<string, V3>(), key = (q: V3) => q.map((x) => Math.round(x * 5e3)).join(); l.forEach((v, i) => w.set(key(g.P(v)), p[i])); for (let i = 0; i < g.count; i++) { const q = w.get(key(g.P(i))); if (q) { g.p[i * 3] = q[0]; g.p[i * 3 + 1] = q[1]; g.p[i * 3 + 2] = q[2]; } } } return g; }
/** A place on a plate given by the way it faces and its height. */
const round = (pl: Plate, a: number, y: number, R = 0.2) => pl.side(a, y, R);
/** One row of real scales, each lapping over what lies under it. */
function scaleRow(k: Geo, pl: Plate, y: number, n: number, h: number, o: { R?: number; half?: boolean; lift?: number } = {}): void { const R = o.R ?? 0.2, l = o.lift ?? 0.0034; k.mat = MAT.bronze; for (let i = 0; i < n; i++) { const a = ((i + (o.half ? 0.5 : 0)) / n) * 6.28319, c = round(pl, a, y - h * 0.4, R), x = norm(cross([0, 1, 0], c.n)), w = (Math.hypot(c.p[0], c.p[2] - AX[2]) * 3.14159) / n * 0.97, j = 0.0008 * Math.sin(i * 8.7), at = (u: number, v: number, z: number) => k.vert(add(mad(mad(c.p, x, u * w), c.n, z + j), [0, (0.4 - v) * h, 0]), u * w, v * h, { wear: v > 0.6 ? 0.9 : 0.35, ao: v < 0.3 ? 0.5 : 1 }), q = [at(-0.96, 0, l * 0.3), at(0.96, 0, l * 0.3), at(-1, 0.62, l), at(1, 0.62, l), at(-0.55, 0.92, l * 1.05), at(0.55, 0.92, l * 1.05), at(0, 0.45, l * 1.75), at(0, 1, l * 1.1)]; for (const [e, f, g] of [[0, 6, 1], [0, 2, 6], [1, 6, 3], [2, 4, 6], [4, 7, 6], [7, 5, 6], [5, 3, 6]]) k.tri(q[e], q[f], q[g]); } }
/** Cord drawn crosswise through two rows of eyelets. */
function lacing(k: Geo, at: (u: number, t: number) => { p: V3; n: V3 }, n: number, mat = MAT.cord, eye = MAT.bronze): void { const P = (u: number, t: number, z: number) => { const h = at(u, t); return mad(h.p, h.n, z); }; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const h = at(s, i / n); k.mat = eye; rivet(k, h.p, h.n, 0.0033, 0.0018); if (i < n) { k.mat = mat; k.tube([P(s, i / n, 0.0015), P(0, (i + 0.5) / n, s > 0 ? 0.0045 : 0.0022), P(-s, (i + 1) / n, 0.0015)], 0.0015, 3, { wear: 0.3 }); } } k.mat = mat; for (const s of [-1, 1]) k.tube([P(0, 0, 0.003), P(s * 0.8, -0.06, 0.007), P(s * 1.1, 0.03, 0.006), P(s * 0.1, 0.02, 0.004)], 0.0015, 3); }
/** A nail's head: a low dome with six sides. */
function rivet(k: Geo, p: V3, n: V3, r: number, h = r * 0.6): void { const x = norm(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(n, x), b = k.count; for (let i = 0; i < 6; i++) { const a = i * 1.0472; k.vert(mad(mad(p, x, Math.cos(a) * r), y, Math.sin(a) * r), 0, 0, { wear: 0.35, ao: 0.6 }); } const m = k.vert(mad(p, n, h), 0.002, 0.002, { wear: 0.95 }); for (let i = 0; i < 6; i++) k.tri(m, b + i, b + ((i + 1) % 6)); }
/** Second line of work along every free edge of a plate: a raised wire set in from the rim, and rivets between the two that hold the lining. */
function edging(pl: Plate, o: { inset: number; r: number; mat: number; nails?: number; nailR?: number; nailMat?: number; at?: number; sides?: number; ok?: (p: V3) => boolean }): Geo {
  const g = pl.g, k = new Geo(); for (const l of g.loops()) {
    if (l.length < 10) continue; const n = l.length; let p = l.map((v) => g.P(v)); for (let it = 0; it < 7; it++) p = p.map((c, i) => mix3(c, mix3(p[(i + n - 1) % n], p[(i + 1) % n], 0.5), 0.5));
    const run = (d: number, step: number) => { const q = p.map((c, i) => { const t = norm(sub(p[(i + 1) % n], p[(i + n - 1) % n])); return mad(c, cross(g.N(l[i]), t), d); }), e: V3[] = [q[0]]; for (const c of q) if (Math.hypot(...sub(c, e[e.length - 1])) > 0.009 && Math.hypot(...sub(c, q[0])) > 0.006) e.push(c); return e.length < 5 ? [] : spline(e, true, step); };
    if (o.r > 0) { const w = run(o.inset, 0.019).map((c) => { const h = pl.at(c); return mad(h.p, h.n, o.r * 0.4); }); if (w.length > 6) { k.mat = o.mat; k.tube(w, o.r, o.sides ?? 3, { closed: true, wear: 0.75, ao: 0.9 }); } }
    if (o.nails) { k.mat = o.nailMat ?? o.mat; let far = 9, last: V3 | null = null; for (const c of run(o.at ?? o.inset * 0.55, 0.006)) { far = last ? Math.hypot(...sub(c, last)) : 9; if (far < o.nails) continue; last = c; const h = pl.at(c); if (!o.ok || o.ok(h.p)) rivet(k, h.p, h.n, o.nailR ?? 0.0032); } }
  }
  return k;
}
/** Wire laid on the front of a plate through points given as x, y; it thins toward its ends. */
function wire(k: Geo, pl: Plate, pts: [number, number][], r: number, step = 0.009): void { const q = spline(pts.map((p) => [p[0], p[1], 0] as V3), false, step).map((p) => { const h = pl.front(p[0], p[1]); return mad(h.p, h.n, r * 0.45); }), m = q.length - 1; k.tube(q, (i) => r * (0.45 + 0.55 * Math.min(1, 6 * Math.min(i, m - i) / m)), 3, { wear: 0.85, ao: 0.92 }); }
const volute = (x: number, y: number, r0: number, r1: number, a0: number, turn: number, n = 13): [number, number][] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = a0 + turn * t, r = lerp(r0, r1, t); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** A leaf or a ray beaten up from behind, with a ridge down the middle. */
function leaf(k: Geo, pl: Plate, x: number, y: number, a: number, r0: number, r1: number, w: number, h: number): void { const c = Math.cos(a), s = Math.sin(a), at = (r: number, e: number, lift: number) => { const q = pl.front(x + c * r - s * e, y + s * r + c * e); return k.vert(mad(q.p, q.n, lift), r, e, { wear: lift > 0.001 ? 0.95 : 0.25, ao: lift > 0.001 ? 1 : 0.6 }); }, m = lerp(r0, r1, 0.6), A = at(r0, 0, 0.0005), L = at(m, w, 0.0002), R = at(m, -w, 0.0002), T = at(r1, 0, 0.0004), M = at(m, 0, h); k.tri(A, R, M); k.tri(R, T, M); k.tri(T, L, M); k.tri(L, A, M); }
/** The figure on a breastplate: a sun, the gorgon with her snakes, or the mask of a lion. */
function device(k: Geo, pl: Plate, x: number, y: number, r: number, kind: 'sun' | 'gorgon' | 'lion'): void {
  const bump = (dx: number, dy: number, q: number, h: number, sq = 1) => { const n0 = 10, b = k.count, rings = [[1, 0], [0.72, 0.72], [0.36, 0.95]]; for (const [f, z] of rings) for (let i = 0; i < n0; i++) { const a = (i / n0) * 6.28319, e = pl.front(x + dx + Math.cos(a) * q * f, y + dy + Math.sin(a) * q * f * sq); k.vert(mad(e.p, e.n, h * z), i * 0.003, f * q, { wear: 0.3 + 0.6 * z, ao: 0.6 + 0.4 * z }); } const e = pl.front(x + dx, y + dy), m = k.vert(mad(e.p, e.n, h), 0, 0, { wear: 0.9 }); for (let j = 0; j < 2; j++) for (let i = 0; i < n0; i++) { const i1 = (i + 1) % n0; k.quad(b + j * n0 + i, b + j * n0 + i1, b + (j + 1) * n0 + i1, b + (j + 1) * n0 + i); } for (let i = 0; i < n0; i++) k.tri(m, b + 20 + i, b + 20 + ((i + 1) % n0)); };
  const ring = (q: number, w: number) => k.tube(Array.from({ length: 26 }, (_, i) => pl.front(x + Math.cos((i / 26) * 6.28319) * q, y + Math.sin((i / 26) * 6.28319) * q).p), w, 4, { closed: true, wear: 0.85 });
  if (kind === 'sun') { bump(0, 0, r * 0.30, 0.0055); ring(r * 0.36, 0.0011); for (let i = 0; i < 16; i++) leaf(k, pl, x, y, (i / 16) * 6.28319 + 0.19635, r * 0.42, r * (i % 2 ? 0.92 : 0.80), r * 0.10, 0.0030); ring(r, 0.0020); return; }
  if (kind === 'lion') { for (let i = 0; i < 18; i++) leaf(k, pl, x, y, (i / 18) * 6.28319, r * 0.45, r * (i % 2 ? 1.05 : 0.88), r * 0.13, 0.0036); bump(0, 0, r * 0.56, 0.0065); for (const s of [-1, 1]) { bump(s * r * 0.44, r * 0.46, r * 0.15, 0.0075); bump(s * r * 0.22, r * 0.12, r * 0.10, 0.0088); bump(s * r * 0.13, -r * 0.24, r * 0.17, 0.0100); } bump(0, -r * 0.04, r * 0.11, 0.0112, 1.7); return; }
  for (let i = 0; i < 12; i++) { const a = lerp(-0.75, Math.PI + 0.75, i / 11), c = Math.cos(a), s = Math.sin(a), side = i < 6 ? 1 : -1; wire(k, pl, [0.55, 0.72, 0.88, 1.02, 1.12].map((f, j) => { const e = side * [0, 0.11, -0.09, 0.08, 0.2][j]; return [x + (c * f - s * e) * r, y + (s * f + c * e) * r]; }), 0.0021, 0.006); }
  bump(0, 0, r * 0.60, 0.0062, 0.94); for (const s of [-1, 1]) { bump(s * r * 0.22, r * 0.12, r * 0.12, 0.0092); bump(s * r * 0.33, -r * 0.14, r * 0.13, 0.0080); wire(k, pl, [[x + s * r * 0.06, y + r * 0.24], [x + s * r * 0.24, y + r * 0.33], [x + s * r * 0.42, y + r * 0.20]], 0.0060, 0.006); } bump(0, -r * 0.08, r * 0.10, 0.0098, 1.5); bump(0, -r * 0.33, r * 0.24, 0.0080, 0.42); bump(0, -r * 0.48, r * 0.09, 0.0092, 1.6);
}
/** A square frame and its tongue, lying on `n` with the strap running along `x`. */
function buckle(k: Geo, p: V3, n: V3, x: V3, w: number, h: number, t = 0.0022): void { const y = norm(cross(n, x)), X = norm(cross(y, n)), f = { x: X, y, z: n, wear: 0.85 }, c = mad(p, n, t); for (const s of [-1, 1]) { k.box(mad(c, X, s * w), [t, h + t, t], f); k.box(mad(c, y, s * h), [w, t, t], f); } k.box(mad(mad(c, n, t * 0.9), X, w * 0.1), [w * 1.05, t * 0.7, t * 0.6], f); }
/** Three knuckles on a pin between two riveted leaves. */
function hinge(k: Geo, p: V3, n: V3, mat: number, L = 0.044): void { const x = norm(cross([0, 1, 0], n)), y = norm(cross(n, x)), f = { x, y, z: n, wear: 0.55 }; k.mat = mat; p = mad(p, n, 0.0016); for (const s of [-1, 1]) { k.box(mad(mad(p, x, s * 0.0135), n, 0.0010), [0.0115, L * 0.46, 0.0014], f); for (const e of [-1, 1]) rivet(k, mad(mad(mad(p, x, s * 0.016), y, e * L * 0.28), n, 0.0024), n, 0.0030); } for (const j of [-1, 0, 1]) k.tube([-0.47, 0.47].map((q) => mad(mad(p, n, 0.0028), y, (j + q) * L * 0.34)), 0.0048 - Math.abs(j) * 0.0004, 7, { wear: 0.8 }); rivet(k, mad(mad(p, n, 0.0028), y, L * 0.51), y, 0.0036, 0.004); }

/** Outline of hips and legs seen from the axis, so skirts clear them. */
function hull(fit: Fit, y: number, n: number): number[] {
  const r: number[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d: V3 = [Math.sin(a), 0, Math.cos(a)], h = fit.trunk.ray(d[0] * 0.27, y, AX[2] + d[2] * 0.27, -d[0], 0, -d[2], 0.27); r.push(h.tri < 0 ? 0.05 : 0.27 - h.t); }
  // convex-ish: cloth spans gaps
  for (let it = 0; it < 14; it++) for (let i = 0; i < n; i++) r[i] = Math.max(r[i], (r[(i + 1) % n] + r[(i - 1 + n) % n]) / 2 * 0.992); return r;
}
const legWeights = (p: V3, v: number, long: boolean): [number, number][] => {
  const L = smooth((p[0] + 0.075) / 0.15), k = long ? sat(v * 1.9) * 0.94 : sat(v * 1.25) * 0.78, c = long ? sat((0.62 - p[1]) / 0.25) * 0.75 : 0;
  return [[B.pelvis, 1 - k], [B.thighL, k * L * (1 - c)], [B.thighR, k * (1 - L) * (1 - c)], ...(c > 0 ? ([[B.calfL, k * L * c], [B.calfR, k * (1 - L) * c]] as [number, number][]) : [])];
};
const full26 = (a: number) => Math.sin(a * 26 + 1.5 * Math.sin(a * 5));
export interface SkirtO { top: number; hem: number; flare: number; folds: number; depth: number; mat: number; gap?: number; dye?: number; hemF?: (a: number) => number; nu?: number; nv?: number; layer?: number; open?: number }
export function skirt(fit: Fit, d: number, o: SkirtO): Geo {
  const nu = Math.round((o.nu ?? 96) * d), nv = Math.max(3, Math.round((o.nv ?? 12) * d)), H = 48, g = new Geo(), rows: number[][] = [];
  for (let j = 0; j <= nv; j++) { const y = lerp(o.top, o.hem, j / nv), h = hull(fit, Math.max(y, 0.05), H); if (j) for (let i = 0; i < H; i++) h[i] = Math.max(h[i], rows[j - 1][i] + (o.flare / nv) * 0.6, h[i] + 0); rows.push(h); }
  const waist = fit.ring([0, o.top, AX[2]], [0, 1, 0], H, 0, fit.torso).map((p) => ({ a: ang(p), r: Math.hypot(p[0], p[2] - AX[2]) })), at = (a: number) => { let b = waist[0], bd = 9; for (const w of waist) { const e = Math.abs(Math.atan2(Math.sin(w.a - a), Math.cos(w.a - a))); if (e < bd) { bd = e; b = w; } } return b.r; }, W = Array.from({ length: H }, (_, i) => at((i / H) * Math.PI * 2)), tight = W.map((_, i) => (W[i] * 2 + W[(i + 1) % H] + W[(i + H - 1) % H]) / 4);
  g.mat = o.mat; g.flag = 1 | ((o.layer ?? 0) << 1) | (o.hem < 0.45 ? 4 : 0);
  g.grid(nu, nv, (u, v) => {
    const a = (u - 0.5) * Math.PI * 2 * (o.open ? 1 - o.open : 1), hem = o.hemF ? o.hemF(a) : o.hem, y = lerp(o.top, hem, v), j = clamp((o.top - y) / (o.top - o.hem) * nv, 0, nv), j0 = Math.min(nv - 1, Math.floor(j)), ia = ((a / (Math.PI * 2) + 1) % 1) * H, i0 = Math.floor(ia) % H, f = ia - Math.floor(ia);
    const R = (q: number) => lerp(rows[q][i0], rows[q][(i0 + 1) % H], f), r0 = lerp(R(j0), R(j0 + 1), j - j0);
    const w0 = Math.sin(a * o.folds + 1.7 * Math.sin(a * 3)) * 0.6 + Math.sin(a * o.folds * 0.53 + 2) * 0.4, w = 1 - 2 * ((1 - w0) / 2) ** 1.55, /* small gathers under the belt, that run together into the folds */ pinch = d > 0.9 && !o.layer ? full26(a) * 0.0024 * smooth(v * 10) * (1 - smooth(v * 3)) : 0, r = pinch + r0 + (o.gap ?? 0.012) + o.flare * v * 0.35 + w * o.depth * smooth(v * 1.3), k = o.layer ? 1 : smooth((o.top - y) / 0.075), rr = lerp(Math.min(r, lerp(tight[i0], tight[(i0 + 1) % H], f) + 0.009 + w * 0.0016), r, k);
    return { p: [Math.sin(a) * rr, y, AX[2] + Math.cos(a) * rr], uv: [a * 0.19, y - hem], ao: 0.52 + 0.48 * sat(0.5 + w * 0.5 * (0.45 + v)), sway: v * v, dye: o.dye ?? 0, wear: v > 0.93 ? 0.5 : 0 };
  });
  g.flip(); g.weights((p) => legWeights(p, (o.top - p[1]) / (o.top - o.hem), o.hem < 0.45)); g.ts.fill(SEG.hips);
  return g;
}

/** The lower edge of a skirt, turned in and sewn: a thin roll that stays above the old edge, so the cloth is no longer than it was. */
function hemRoll(s: Geo, below: number): void { const r = rims(s, 0.0021, s.mat, { sides: 4, smooth: 0, dye: 0.65 }), n = r.count; r.xf((p) => [p[0], p[1] + 0.0022, p[2]]); const T = r.t, M = r.tm, S = r.ts, F = r.tf; r.t = []; r.tm = []; r.ts = []; r.tf = []; for (let i = 0; i < M.length; i++) if (n && r.p[T[i * 3] * 3 + 1] < below) { r.mat = M[i]; r.seg = S[i]; r.flag = F[i]; r.tri(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]); } if (r.t.length) s.add(r.compact()); }
/** The tunic every man wears under everything else. */
export function chiton(fit: Fit, d: number, o: { hem?: number; sleeve?: number; mat?: number; oneShoulder?: boolean; top?: boolean } = {}): Geo {
  /* cloth folds with broad backs and narrow valleys */ const full = (h: number) => 1 - 2 * ((1 - h) / 2) ** 1.8, folds = (t: number, y: number) => full(Math.sin(t * 17 + 1.7 * Math.sin(t * 5 + 1) + y * 5)), hem = o.hem ?? 0.60, m = o.mat ?? MAT.linen, a = fit.J(B.uarmL), e = fit.J(B.farmL), ax = norm(sub(e, a)), sl = o.sleeve ?? 0.36;
  const g = fit.shell({
    mat: m, relax: o.oneShoulder ? 3 : 7, margin: o.oneShoulder ? 0.0075 : 0.004, /* it hangs from the shoulders, stands off the ribs, and is gathered in under the belt */ off: (p) => 0.0075 + (o.oneShoulder ? 0.0095 : 0) + 0.016 * smooth((1.30 - p[1]) / 0.17) * smooth((p[1] - 1.058) / 0.035), segs: [SEG.chest, SEG.hips, SEG.uarmL, SEG.uarmR], uv: torsoUV(hem),
    keep: (p) => { const q: V3 = [Math.abs(p[0]), p[1], p[2]], t = dot(sub(q, a), ax); let k = Math.min(neckHole(p, 0.118, 0.092, 0.036), Math.max(sl * fit.gpu.rigs[0].uarm - t, 0.222 - q[0]), p[1] - (o.top ? 1.005 : 1.036)); if (o.oneShoulder) k = Math.min(k, (p[0] * 0.55 + 1.405 - p[1]) * 0.8, 0.176 - q[0] + 0.10 * sat((1.36 - p[1]) * 6) * 0.5); return k; },
    c: (p) => { const t = ang(p), w = folds(t, p[1]) * 0.5 + 0.5, low = smooth((1.27 - p[1]) / 0.16); return { ao: 1 - (0.14 + 0.28 * low) * (1 - w) }; },
  });
  // blouse over the belt, and a few honest creases
  if (d > 0.9) g.rounder((p) => p[1] > 1.16); g.normals(); g.each((i, p) => { const t = ang(p), low = smooth((1.27 - p[1]) / 0.16), in_ = Math.exp(-(((p[1] - 1.036) / 0.020) ** 2)), fold = folds(t, p[1]) * 0.85 + Math.sin(t * 29 + 2 * Math.sin(t * 7)) * 0.15, /* across the breast it hangs in shallow bows from one shoulder to the other */ bow = o.oneShoulder || d < 0.6 ? 0 : full(Math.sin(Math.hypot(p[0] * 1.15, (p[1] - 1.52) * 0.85) * 92 + 0.8 * Math.sin(p[0] * 21 + 1))) * 0.0024 * smooth((p[1] - 1.16) / 0.10) * smooth((1.44 - p[1]) / 0.06) * smooth((0.15 - Math.abs(p[0])) / 0.05) * (p[2] > 0.02 ? 1 : 0.5), /* it comes out over the belt, not through it */ out = smooth((p[1] - 1.058) / 0.034) * (1 - 0.8 * low * (p[2] > 0 ? Math.exp(-((p[0] / 0.075) ** 4)) : 0)), /* flat over the navel, where the cloth has too few threads to fold */ s = bow + (0.004 * low + fold * (0.0010 + 0.0046 * low) * (1 - in_) + Math.exp(-(((p[1] - 1.092) / 0.024) ** 2)) * 0.010 * (1 + 0.45 * Math.sin(t * 9 + 2) + 0.30 * Math.sin(t * 23 + 1))) * out - in_ * 0.004; const rl = Math.hypot(p[0], p[2] - AX[2]) || 1, N = g.N(i), q = mad(p, norm(mix3(N, [p[0] / rl, 0, (p[2] - AX[2]) / rl], low)), s); /* low down it is pushed straight out: along the wrinkled normals it tore */
    // the sleeve lies on the shoulder, falls away from the arm below it, and is creased toward the armpit
    const x = Math.abs(p[0]); if (x > 0.150 && !o.oneShoulder) { const side = Math.sign(p[0]), r = sub([x, p[1], p[2]], a), ta = sat(dot(r, ax) / Math.max(0.06, sl * fit.gpu.rigs[0].uarm)), away = sub(r, mad([0, 0, 0], ax, dot(r, ax))), l = Math.max(1e-4, Math.hypot(...away)), n: V3 = [away[0] / l, away[1] / l, away[2] / l], th = Math.atan2(n[2], n[1]), k = smooth((x - 0.150) / 0.03), f = Math.sin(th * 4 + 1.2 * Math.sin(th * 2 + 1)) * 0.6 + Math.sin(th * 9 + ta * 3) * 0.4, d = k * (-0.0045 - 0.0045 * (1 - ta) * sat(n[1] * 1.4) + 0.0070 * f * (0.25 + 0.75 * ta * (1 - 0.45 * ta)) + 0.010 * ta * sat(0.3 - n[1])); q[0] += n[0] * d * side; q[1] += n[1] * d - k * 0.010 * ta * sat(0.2 - n[1]); q[2] += n[2] * d; }
    g.p[i * 3] = q[0]; g.p[i * 3 + 1] = q[1]; g.p[i * 3 + 2] = q[2]; });
  if (d > 0.3) { g.seg = SEG.chest; g.hem((p) => p[1] > 1.10, d > 0.6 ? 0.0032 : 0.0046, (p) => fit.nearest(p), { sides: d > 0.6 ? 6 : 4, flat: 0.8, ao: 0.92, dye: 0.65, wear: 0.2 }); }
  g.tf.fill(16); if (!o.top) { const s = skirt(fit, d, { top: 1.045, hem, flare: 0.09, folds: 15, depth: 0.014, mat: m, nu: d > 0.9 ? 120 : 96, hemF: (t) => hem + 0.012 * Math.sin(t * 2 + 0.6) }); if (d > 0.9) hemRoll(s, hem + 0.05); for (let i = 0; i < s.tf.length; i++) s.tf[i] |= 32; g.add(s); }
  return g;
}
/** Ankle-length robe for kings, priests and the people of the city. */
export function robe(fit: Fit, d: number, o: { sleeve?: number; mat?: number } = {}): Geo {
  const g = chiton(fit, d, { hem: 0.98, sleeve: o.sleeve ?? 0.9, mat: o.mat ?? MAT.wool, top: true }); for (let i = 0; i < g.count; i++) g.uv[i * 2 + 1] += 1;
  g.add(skirt(fit, d, { top: 1.03, hem: 0.085, flare: 0.13, folds: 17, depth: 0.02, mat: o.mat ?? MAT.wool, nv: 20 })); return g;
}

export function belt(fit: Fit, d: number, o: { y?: number; w?: number; mat?: number; off?: number; plate?: boolean; dye?: number } = {}): Geo {
  const y = o.y ?? 1.045, w = o.w ?? 0.055, n = Math.max(12, Math.round(40 * d)), g = new Geo(); g.mat = o.mat ?? MAT.leather;
  const ring = fit.ring([0, y, AX[2] + 0.01], [0, 1, 0], n, o.off ?? 0.0195, fit.torso); const r2 = ring.map((p, i) => mul(add(add(ring[(i + 1) % n], ring[(i - 1 + n) % n]), mul(p, 2)), 0.25));
  const pr: [number, number][] = [[0, -0.5], [0.0045, -0.46], [0.0055, -0.38], [0.0035, -0.33], [0.0035, 0.33], [0.0055, 0.38], [0.0045, 0.46], [0, 0.5]];
  g.grid(n, pr.length - 1, (u, v) => { const k = Math.round(v * (pr.length - 1)), p = r2[Math.round(u * n) % n], o2 = norm([p[0], 0, p[2] - AX[2]]); return { p: [p[0] + o2[0] * pr[k][0], y + pr[k][1] * w, p[2] + o2[2] * pr[k][0]], uv: [u * 0.95, pr[k][1] * w], wear: k === 1 || k === 2 || k === 5 || k === 6 ? 0.8 : 0.25, ao: k === 0 || k === 7 ? 0.5 : 1, dye: o.dye ?? 0 }; });
  if (o.plate !== false && d > 0.3) { const f = r2.reduce((a, b) => (b[2] > a[2] ? b : a)); g.mat = MAT.bronze; g.lathe([[0.001, 0.010], [0.012, 0.009], [0.015, 0.006], [0.024, 0.005], [0.027, 0.0065], [0.030, 0.005], [0.031, 0]], 20, { wear: 0.8 }); g.xf((p) => [p[0], y + p[2], f[2] + p[1] + 0.004], g.count - 21 * 7); }
  if (d > 0.6) { // stitching along both edges, a tongue that hangs down past the buckle, and a purse behind the right hip
    const at = (a: number, y1 = y): { p: V3; n: V3; x: V3 } => { let b = 0, bd = 9; for (let i = 0; i < n; i++) { const e = Math.abs(Math.atan2(Math.sin(ang(r2[i]) - a), Math.cos(ang(r2[i]) - a))); if (e < bd) { bd = e; b = i; } } const p = r2[b], q = norm([p[0], 0, p[2] - AX[2]]); return { p: mad([p[0], y1, p[2]], q, 0.0036), n: q, x: norm(cross([0, 1, 0], q)) }; }, metal = o.mat === MAT.bronze || o.mat === MAT.gold, cloth = o.mat === MAT.wool || o.mat === MAT.linen;
    if (!cloth) { g.mat = metal ? o.mat! : MAT.cord; if (metal) for (const e of [-0.27, 0.27]) { g.tube(r2.filter((_, i) => i % 2 === 0).map((p) => { const q = norm([p[0], 0, p[2] - AX[2]]); return mad([p[0], y + e * w, p[2]], q, 0.0036) as V3; }), 0.0016, 3, { closed: true, wear: 0.9 }); }
      g.mat = metal ? MAT.gold : MAT.bronze; for (let i = 0; i < 18; i++) { const h = at((i / 18) * 6.28319 + 0.1745); rivet(g, h.p, h.n, metal ? 0.0062 : 0.0045, 0.0034); }
      if (!metal) { const f = at(0.20), t0 = g.count, W = Math.min(0.013, w * 0.26); g.mat = MAT.leather; const rows: V3[][] = [[0, 0.006], [-0.028, 0.0125], [-0.070, 0.0150], [-0.108, 0.0165], [-0.122, 0.0165]].map(([dy, lift], j) => { const c = add(mad(mad(f.p, f.n, lift), f.x, 0.004 * j), [0, dy, 0]), hw = j === 4 ? W * 0.35 : W; return [mad(c, f.x, -hw), mad(mad(c, f.x, -hw * 0.85), f.n, 0.0026), mad(mad(c, f.x, hw * 0.85), f.n, 0.0026), mad(c, f.x, hw)]; }); rows.forEach((r, j) => r.forEach((p, k) => g.vert(p, k * 0.008, j * 0.03, { wear: 0.5, ao: k === 0 || k === 3 ? 0.6 : 1, dye: o.dye ?? 0 }))); for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) { const v = t0 + j * 4 + k; g.quad(v, v + 4, v + 5, v + 1); } g.mat = MAT.bronze; g.box(mad(add(f.p, [0.0, -0.112, 0]), f.n, 0.0185), [W * 1.06, 0.006, 0.0014], { x: f.x, y: [0, 1, 0], z: f.n, wear: 0.8 });
        const h = at(-1.95, y - 0.012); g.mat = MAT.hide; const P: [number, number, number][] = [[0.004, 0.020, 0.006], [-0.004, 0.027, 0.013], [-0.028, 0.034, 0.021], [-0.052, 0.034, 0.022], [-0.068, 0.022, 0.014]]; g.loft(P.map(([dy, hw, dp]) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.28319; return add(mad(mad(h.p, h.x, Math.cos(a) * hw), h.n, 0.012 + Math.sin(a) * dp), [0, dy, 0]); })), { capA: true, capB: true, wear: 0.4, dye: 0.2 });
        g.mat = MAT.leather; const F0 = g.count; for (const [dy, hw, out] of [[0.012, 0.022, 0.008], [0.004, 0.028, 0.024], [-0.018, 0.031, 0.034], [-0.036, 0.018, 0.0365]]) for (const e of [-1, 1]) g.vert(add(mad(mad(h.p, h.x, e * hw), h.n, out - (e * e) * 0.001), [0, dy, 0]), e * hw, dy, { wear: 0.55 }); for (let j = 0; j < 3; j++) g.quad(F0 + j * 2, F0 + j * 2 + 1, F0 + j * 2 + 3, F0 + j * 2 + 2); g.mat = MAT.bronze; rivet(g, add(mad(h.p, h.n, 0.0368), [0, -0.029, 0]), h.n, 0.0052, 0.005); } }
    if (o.plate !== false) { const f = at(0), c = mad(f.p, f.n, 0.0095); g.mat = MAT.bronze; for (let i = 0; i < 10; i++) { const a = i * 0.62832, u = add(mul(f.x, Math.cos(a)), [0, Math.sin(a), 0]), e = add(mul(f.x, -Math.sin(a)), [0, Math.cos(a), 0]), p = [mad(c, u, 0.009), mad(mad(c, u, 0.018), e, 0.0042), mad(c, u, 0.0245), mad(mad(c, u, 0.018), e, -0.0042), mad(mad(c, u, 0.018), f.n, 0.0030)].map((q, k) => g.vert(q, 0, 0, { wear: k === 4 ? 1 : 0.5, ao: k === 4 ? 1 : 0.7 })); for (let k = 0; k < 4; k++) g.tri(p[k], p[(k + 1) % 4], p[4]); } }
  }
  fit.bind(g, { bvh: fit.torso }); return g;
}
/** Hanging strips of leather or linen, tipped with bronze or fringe. */
export function pteruges(fit: Fit, d: number, o: { top?: number; len?: number; n?: number; mat?: number; layer?: number; dye?: number; stud?: boolean; gap?: number } = {}): Geo {
  const top = o.top ?? 1.02, L = o.len ?? 0.21, n = o.n ?? 26, g = new Geo(), H = 48, seg = d > 0.6 ? 4 : d > 0.3 ? 2 : 1, rows = Array.from({ length: seg + 1 }, (_, j) => hull(fit, lerp(top, top - L, j / seg), H));
  for (let j = 1; j <= seg; j++) for (let i = 0; i < H; i++) rows[j][i] = Math.max(rows[j][i], rows[j - 1][i] + 0.004);
  const layer = o.layer ?? 0; g.flag = 1 | 2;
  for (let i = 0; i < n; i++) {
    /* no two hang alike: each is a little out of its place, twisted, and shorter by a finger's breadth or less */ const j0 = Math.sin(i * 12.99 + layer * 7.1), j1 = Math.sin(i * 7.77 + 2 + layer * 3.3), fine = d > 0.6, a = ((i + layer * 0.5 + (fine ? j0 * 0.06 : 0)) / n) * Math.PI * 2, R = (j: number) => { const x = (a / (Math.PI * 2)) * H, k = Math.floor(x) % H, f = x - Math.floor(x); return lerp(rows[j][k], rows[j][(k + 1) % H], f) + (o.gap ?? 0.016) + layer * 0.007 + 0.018 * (j / seg); };
    const s: V3 = [Math.cos(a), 0, -Math.sin(a)], q: V3 = [Math.sin(a), 0, Math.cos(a)], hw = (Math.PI * R(0)) / n * 0.90, t = 0.0035, rings: V3[][] = [], Li = fine ? L - 0.005 - 0.005 * j1 : L, tw = (j: number) => (fine ? (j / seg) ** 1.5 * j0 * 0.004 : 0), sl = (j: number) => (fine ? (j / seg) ** 2 * j1 * 0.004 : 0), /* across a strip: its edge is turned over and sewn, so it stands a little above the middle */ X: [number, number][] = fine ? [[-1, 0], [-0.93, 1.35], [-0.72, 0.85], [0.72, 0.85], [0.93, 1.35], [1, 0]] : [[-1, 0], [-0.9, 1], [0.9, 1], [1, 0]], nx = X.length;
    for (let j = 0; j <= seg; j++) { const c = mad([q[0] * R(j), lerp(top, top - Li, j / seg), AX[2] + q[2] * R(j)], s, sl(j)), w = hw * (1 + 0.10 * (j / seg)); rings.push(X.map(([x, h]) => mad(mad(c, s, w * x), q, t * h + tw(j) * x))); }
    g.mat = o.mat ?? MAT.leather; const b = g.count;
    rings.forEach((r, j) => r.forEach((p, k) => g.vert(p, (X[k][0] * 0.5 + 0.5) * hw * 2 + i * 0.05, L * (1 - j / seg) + (g.mat === MAT.leather ? 0 : 0.002), { sway: (j / seg) ** 2, ao: (k === 0 || k === nx - 1 ? 0.55 : fine && (k === 2 || k === 3) ? 0.86 : 1) * (0.6 + 0.4 * (j / seg)), wear: k === 0 || k === nx - 1 ? 0 : fine && (k === 1 || k === 4) ? 0.6 : 0.3, dye: o.dye ?? 0 })));
    for (let j = 0; j < seg; j++) for (let k = 0; k < nx - 1; k++) { const v = b + j * nx + k; g.quad(v, v + nx, v + nx + 1, v + 1); }
    const e = b + seg * nx; for (let k = 1; k < nx - 1; k++) g.tri(e, e + k, e + k + 1);
    if (d > 0.6) { g.mat = o.stud === false ? MAT.cord : MAT.bronze; const foot = mad([q[0] * R(seg), top - Li, AX[2] + q[2] * R(seg)], s, sl(seg)), c = mad(add(foot, [0, 0.018, 0]), q, t * 0.85 + 0.0005); if (o.stud === false) { for (let k = 0; k < 5; k++) { const x = (k / 4 - 0.5) * 1.84 * hw, lean = Math.sin(i * 5.1 + k * 2.3), p0 = add(mad(foot, s, x), [0, 0.003, 0]), len = 0.0195 + 0.0025 * Math.sin(k * 4 + i), f0 = g.count; /* a twist of threads: thickest just above its end */ const pts: [V3, number][] = [[mad(p0, q, 0.001), 0.0022], [add(mad(mad(p0, s, lean * 0.0012), q, 0.0030), [0, -len * 0.62, 0]), 0.0030], [add(mad(p0, s, lean * 0.0024), [0, -len, 0]), 0.0008]]; for (const [m, w] of pts) { g.vert(mad(m, s, -w), 0, m[1], { sway: 1, dye: 1, ao: 0.75 }); g.vert(mad(m, s, w), 0.004, m[1], { sway: 1, dye: 1 }); } for (let r = 0; r < 2; r++) g.quad(f0 + r * 2, f0 + r * 2 + 2, f0 + r * 2 + 3, f0 + r * 2 + 1); }
      if (!layer) g.box(mad(add(foot, [0, 0.008, 0]), q, t * 0.8), [hw * 0.98, 0.0018, 0.0012], { x: s, y: [0, 1, 0], z: q, sway: 1, dye: 1, wear: 0.4 }); } else { const f0 = g.count; for (let k = 0; k < 8; k++) { const an = (k / 8) * 6.2832; g.vert(add(mad(c, s, Math.cos(an) * 0.009), [0, Math.sin(an) * 0.009, 0]), 0, 0, { sway: 1, wear: 0.5 }); } const m = g.vert(mad(c, q, 0.005), 0, 0, { sway: 1, wear: 1 }); for (let k = 0; k < 8; k++) g.tri(m, f0 + ((k + 1) % 8), f0 + k); /* and a smaller nail half way up */ if (!layer) { const h = seg >> 1, b0 = g.count; rivet(g, mad(mad([q[0] * R(h), lerp(top, top - Li, h / seg), AX[2] + q[2] * R(h)], s, sl(h)), q, t * 0.85), q, 0.0052, 0.0035); for (let z = b0; z < g.count; z++) g.c[z * 4 + 2] = (h / seg) ** 2; } } }
  }
  g.weights((p) => legWeights(p, (top - p[1]) / L * 0.7, false)); g.ts.fill(SEG.hips); return g;
}
/** Shoulder strips under a cuirass. */
export function shoulderPteruges(fit: Fit, d: number, o: { mat?: number; dye?: number; len?: number } = {}): Geo {
  const g = new Geo(), n = 9, a = fit.J(B.uarmL), e = fit.J(B.farmL), ax = norm(sub(e, a)), L = o.len ?? 0.105, arm = fit.bvh;
  g.mat = o.mat ?? MAT.leather; const y = norm(cross(ax, [0, 0, 1])), z = cross(ax, y);
  for (let i = 0; i < n; i++) { const an = lerp(-1.9, 1.9, i / (n - 1)) + Math.PI, dir = norm(add(mul(y, Math.cos(an)), mul(z, Math.sin(an)))), s = cross(ax, dir), b = g.count, m = d > 0.6 ? 3 : 1; for (let j = 0; j <= m; j++) { const c = mad(a, ax, 0.005 + (j / m) * L), r = Math.min(0.11, fit.radius(c, dir, arm)) + 0.011 + (i % 2) * 0.004, hw = 0.0165; for (const [k, h] of [[-1, 0], [-0.85, 0.003], [0.85, 0.003], [1, 0]] as const) g.vert(mad(mad(c, dir, r + h), s, k * hw), k * hw, L * (1 - j / m), { ao: h ? 1 : 0.5, wear: h ? 0.4 : 0, dye: o.dye ?? 0 }); } for (let j = 0; j < m; j++) for (let k = 0; k < 3; k++) { const v = b + j * 4 + k; g.quad(v, v + 1, v + 5, v + 4); } if (d > 0.6) { const was = g.mat, c = mad(a, ax, L - 0.008), r = Math.min(0.11, fit.radius(c, dir, arm)) + 0.0145 + (i % 2) * 0.004; g.mat = was === MAT.leather ? MAT.bronze : MAT.cord; g.box(mad(c, dir, r), [0.0162, 0.0045, 0.0013], { x: s, y: ax, z: dir, wear: 0.8 }); rivet(g, mad(mad(c, ax, -0.022), dir, r - 0.001), dir, 0.0048, 0.003); g.mat = was; } }
  fit.bind(g); g.ts.fill(SEG.uarmL); return g.add(fit.mirror(g));
}

const cuirassKeep = (low: (p: V3) => number, nx = 0.097, nz = 0.078) => (p: V3) => Math.min(neckHole(p, nx, nz, 0.032), armHole(p, 0.098, 0.088, 0.158, 1.375), p[1] - low(p));
/** Plate doesn't bend: what the arms ask of it goes to the ribs instead, `k` of the way; the arm moves in its hole. */
function stiff(g: Geo, k: number): Geo {
  const arm: Record<number, number> = { [B.uarmL]: B.clavL, [B.uarmRollL]: B.clavL, [B.farmL]: B.clavL, [B.uarmR]: B.clavR, [B.uarmRollR]: B.clavR, [B.farmR]: B.clavR };
  for (let i = 0; i < g.count; i++) { const w = new Map<number, number>(), put = (b: number, v: number) => w.set(b, (w.get(b) ?? 0) + v); for (let c = 0; c < 4; c++) { const b = g.si[i * 4 + c], v = g.sw[i * 4 + c]; if (v <= 0) continue; const cl = arm[b]; if (cl !== undefined) { put(b, v * (1 - k)); put(cl, v * k * 0.4); put(B.spine3, v * k * 0.6); } else if (b === B.clavL || b === B.clavR) { put(b, v * (1 - k * 0.45)); put(B.spine3, v * k * 0.45); } else put(b, v); } setWeights(g, i, [...w]); }
  return g;
}
/** Bronze shaped like the man inside it, only better. */
export function muscleCuirass(fit: Fit, d: number, o: { mat?: number; rim?: number } = {}): Geo {
  const low = (p: V3) => 1.012 - 0.030 * smooth(1 - Math.abs(p[0]) / 0.10) * (p[2] > 0 ? 1 : 0.2) + 0.020 * smooth((Math.abs(p[0]) - 0.09) / 0.05), m = o.mat ?? MAT.bronze;
  const g = fit.shell({ mat: m, relax: 5, boost: d > 0.4 ? [2, 18, 0.75] : undefined, off: 0.014, margin: 0.013, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: cuirassKeep(low, 0.102, 0.083), c: (p) => ({ ao: 1, wear: 0.15 + 0.35 * sat((p[2] - 0.12) * 25) }) }); file(tidy(g));
  const r = d > 0.4 ? rims(g, 0.0052, o.rim ?? m, { sides: d > 0.7 ? 6 : 4, smooth: 3 }) : new Geo(); // carve the hollows darker
  const lo = fit.relaxed(3), hi = fit.relaxed(14); g.each((i) => { const v = g.bind[i]; const c = (lo.P[v * 3] - hi.P[v * 3]) * lo.N[v * 3] + (lo.P[v * 3 + 1] - hi.P[v * 3 + 1]) * lo.N[v * 3 + 1] + (lo.P[v * 3 + 2] - hi.P[v * 3 + 2]) * lo.N[v * 3 + 2]; g.c[i * 4] = sat(0.80 + c * 95); });
  let work: Geo | null = null; if (d > 0.6) { // everything that the hammer and the chasing tool did after the shape was right
    const pl = new Plate(g), second = m === MAT.bronze ? MAT.gold : m === MAT.gold ? MAT.bronze : o.rim ?? MAT.bronze, k = edging(pl, { inset: 0.017, r: 0.0017, mat: o.rim ?? m, nails: 0.046, nailR: 0.0034, at: 0.0095, nailMat: second });
    k.mat = o.rim ?? m; for (const s of [-1, 1]) { const M = (q: [number, number][]) => q.map(([x, y]) => [x * s, y] as [number, number]); wire(k, pl, M([[0.010, 1.262], [0.030, 1.250], [0.058, 1.247], [0.086, 1.257], ...volute(0.082, 1.281, 0.025, 0.005, -1.2, 9.6, 22)]), 0.0021); wire(k, pl, M([[0.008, 1.212], [0.040, 1.206], [0.070, 1.182], [0.086, 1.140], [0.086, 1.100], ...volute(0.070, 1.088, 0.016, 0.004, 0, -7.6, 15)]), 0.0018); leaf(k, pl, 0.014 * s, 1.236, s > 0 ? 0.3 : Math.PI - 0.3, 0, 0.022, 0.0045, 0.0022); }
    k.mat = second; device(k, pl, 0, m === MAT.bronze ? 1.318 : 1.322, m === MAT.bronze ? 0.028 : 0.033, m === MAT.gold ? 'gorgon' : m === MAT.bronze ? 'sun' : 'lion');
    for (const s of [-1, 1]) {
      for (const y of [1.075, 1.215]) { const h = pl.at([0.21 * s, y, 0.012]); hinge(k, h.p, h.n, second); }
      { const h = pl.at([0.20 * s, 1.145, 0.012]), x = norm(cross([0, 1, 0], h.n)); k.mat = MAT.leather; for (const q of [-0.022, 0, 0.022]) { const e = pl.at(mad(h.p, x, q)); k.box(mad(e.p, e.n, 0.0016), [0.0125, 0.0095, 0.0018], { x: norm(cross([0, 1, 0], e.n)), y: [0, 1, 0], z: e.n, wear: 0.4 }); } k.mat = second; buckle(k, mad(h.p, h.n, 0.0032), h.n, x, 0.0095, 0.0125); }
      // the back half is pinned to the front over the shoulder, and tied down to a ring so that the pin cannot work out
      const a = pl.at([0.126 * s, 1.50, 0.035]), b = pl.at([0.104 * s, 1.43, 0.12]); k.mat = second; const fw = norm(sub(b.p, a.p)); k.box(mad(a.p, a.n, 0.0018), [0.0135, 0.024, 0.0020], { x: norm(cross(fw, a.n)), y: fw, z: a.n, wear: 0.6 }); for (const e of [-0.017, 0.017]) rivet(k, mad(mad(a.p, fw, e), a.n, 0.0038), a.n, 0.0046); k.sphere(mad(a.p, a.n, 0.0055), 0.0072, 8, 6, { wear: 0.85 });
      const rx = norm(cross([0, 1, 0], b.n)), ry = cross(b.n, rx); k.tube(Array.from({ length: 12 }, (_, i) => mad(mad(mad(b.p, b.n, 0.004), rx, Math.cos(i * 0.5236) * 0.0085), ry, Math.sin(i * 0.5236) * 0.0085)), 0.0017, 5, { closed: true, wear: 0.9 }); rivet(k, mad(mad(b.p, ry, 0.0085), b.n, 0.002), b.n, 0.004); k.mat = MAT.cord; for (const e of [-0.0022, 0.0022]) k.tube([0, 0.33, 0.66, 1].map((t) => { const q = pl.at(mix3(mad(b.p, ry, 0.006), a.p, t)); return mad(mad(q.p, q.n, 0.0045), rx, e); }), 0.0016, 4);
    }
    work = pl.ride(k);
  }
  if (d > 0.4) g.thicken(0.004, { mat: MAT.leather, ao: 0.4 }); g.add(r); if (work) g.add(work);
  return stiff(g, 0.88);
}
/** Layers of glued linen, stiff as a board and half the weight of bronze. */
export function linothorax(fit: Fit, d: number, o: { scales?: boolean } = {}): Geo {
  const g = fit.shell({ mat: MAT.lino, relax: 16, off: 0.014, margin: 0.013, segs: [SEG.chest, SEG.hips], uv: torsoUV(1.01), keep: cuirassKeep(() => 1.015, 0.100, 0.080), c: () => ({ ao: 0.95 }) });
  if (o.scales) { const h = fit.shell({ mat: MAT.scale, relax: 16, off: 0.0185, margin: 0.0175, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: (p) => Math.min(cuirassKeep(() => 1.03)(p), 1.235 - p[1]) }); g.add(h); }
  file(tidy(g)); const r = d > 0.4 ? rims(g, 0.0042, MAT.lino, { sides: 4, dye: 1, smooth: 3 }) : new Geo();
  if (d > 0.6) { const pl = new Plate(g), k = edging(pl, { inset: 0.013, r: 0.0013, mat: MAT.cord }); // sewn borders, a zigzag in red wool between two lines, and the lacing under the left arm
    k.mat = MAT.cord; const c0 = k.count; for (const y of [1.046, 1.084]) k.tube(Array.from({ length: 40 }, (_, i) => round(pl, (i / 40) * 6.28319, y).p), 0.0014, 3, { closed: true, dye: 1 }); k.tube(Array.from({ length: 64 }, (_, i) => round(pl, (i / 64) * 6.28319, i % 2 ? 1.052 : 1.078).p), 0.0017, 3, { closed: true, dye: 1 }); void c0;
    lacing(k, (u, t) => pl.at([0.21, lerp(1.24, 1.10, t), 0.012 + u * 0.013]), 5); if (o.scales) { scaleRow(k, pl, 1.246, 40, 0.026, { lift: 0.0085 }); scaleRow(k, pl, 1.124, 40, 0.024, { lift: 0.0085, half: true }); } else { k.mat = MAT.bronze; device(k, pl, 0, 1.215, 0.027, 'sun'); }
    r.add(pl.ride(k)); }
  g.add(r);
  for (const s of [-1, 1]) { const y = fit.strap([[0.075 * s, 1.36, -0.09], [0.095 * s, 1.45, -0.075], [0.112 * s, 1.50, -0.01], [0.110 * s, 1.485, 0.055], [0.095 * s, 1.42, 0.10], [0.080 * s, 1.345, 0.14]], { w: 0.078, t: 0.006, off: 0.019, mat: MAT.lino, dye: 1, bvh: fit.torso, step: d > 0.6 ? 0.02 : 0.05 }); if (d > 0.6) { const pl = new Plate(y), e = pl.ride(edging(pl, { inset: 0.008, r: 0.0016, mat: MAT.cord })); g.add(e); } g.add(y); if (d > 0.6) { const h = fit.touch([0.078 * s, 1.35, 0.14]), k = new Geo(); k.mat = MAT.gold; k.sphere(mad(h.p, h.n, 0.026), 0.0085, 8, 6, { wear: 0.8 }); fit.bind(k, { bvh: fit.torso }); g.add(k); } }
  if (d > 0.6) { const h = [fit.touch([-0.078, 1.35, 0.14]), fit.touch([0, 1.285, 0.14]), fit.touch([0.078, 1.35, 0.14])].map((q) => mad(q.p, q.n, 0.027)), k = new Geo(); k.mat = MAT.cord; k.tube(spline(h, false, 0.012), 0.0032, 5, { dye: 0 }); fit.bind(k, { bvh: fit.torso }); g.add(k); }
  return stiff(g, 0.7);
}
/** Hoops of plate: the suit of a man who means to stand still. */
export function panoply(fit: Fit, d: number): Geo {
  const g = fit.shell({ mat: MAT.bronze, relax: 26, off: 0.027, margin: 0.017, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: cuirassKeep((p) => 1.05 + 0 * p[0], 0.108, 0.088) }); file(tidy(g));
  if (d > 0.4) { const r = rims(g, 0.006, MAT.bronze, { smooth: 4 }); if (d > 0.6) { const pl = new Plate(g), k = edging(pl, { inset: 0.018, r: 0.0016, mat: MAT.bronze, nails: 0.044, nailR: 0.0036, at: 0.0105, nailMat: MAT.gold }); for (const s of [-1, 1]) for (const y of [1.10, 1.22]) { const h = pl.at([0.23 * s, y, 0.012]); hinge(k, h.p, h.n, MAT.bronze, 0.05); } r.add(pl.ride(k)); } g.thicken(0.004, { mat: MAT.leather, ao: 0.4 }); g.add(r); }
  const nu = Math.max(14, Math.round(44 * d)), hoop = (y0: number, y1: number, r0: number, r1: number, sw: number) => { const h = new Geo(); h.mat = MAT.bronze; h.flag = 1; const H = hull(fit, (y0 + y1) / 2, 48), at = (a: number) => { const x = ((a / 6.28319 + 1) % 1) * 48, i = Math.floor(x) % 48; return lerp(H[i], H[(i + 1) % 48], x - Math.floor(x)); }; const nv = d > 0.5 ? 5 : 2; h.grid(nu, nv, (u, v) => { const a = u * 6.28319, r = at(a) * 0.4 + 0.11 + lerp(r0, r1, v) + 0.008 * Math.sin(v * 3.1416); return { p: [Math.sin(a) * r * 1.06, lerp(y0, y1, v), AX[2] + Math.cos(a) * r * 0.92], uv: [a * 0.2, lerp(y0, y1, v)], sway: sw * v, wear: v > 0.95 || v < 0.05 ? 0.8 : 0.15, ao: 0.75 + 0.25 * v }; }); h.flip(); h.weights((p) => legWeights(p, sw * 0.5, false)); h.ts.fill(SEG.hips); if (d > 0.5) { const r = rims(h, 0.0045, MAT.bronze, { smooth: 0, sides: 5 }); if (d > 0.6) { const pl = new Plate(h), k = new Geo(); k.mat = MAT.gold; for (let i = 0; i < 16; i++) { const q = round(pl, (i + 0.5) / 16 * 6.28319, y1 + 0.016, 0.3); rivet(k, q.p, q.n[0] * q.p[0] + q.n[2] * (q.p[2] - AX[2]) < 0 ? mul(q.n, -1) : q.n, 0.0042); } r.add(pl.ride(k)); } h.thicken(0.003, { mat: MAT.leather, ao: 0.35 }); h.add(r); } g.add(h); };
  hoop(1.075, 0.955, 0.0, 0.020, 0.05); hoop(0.965, 0.845, 0.022, 0.036, 0.25); hoop(0.855, 0.74, 0.038, 0.050, 0.5);
  // shoulder pieces and a high collar
  const a = fit.J(B.uarmL), e = fit.J(B.farmL), ax = norm(sub(e, a)), y = norm(cross(ax, [0, 0, 1])), z = cross(ax, y);
  const s = new Geo(); s.mat = MAT.bronze; for (const [t0, t1, r0, r1] of [[-0.035, 0.055, 0.052, 0.098], [0.045, 0.115, 0.090, 0.098]]) { s.grid(Math.round(22 * d) + 4, d > 0.5 ? 6 : 3, (u, v) => { const an = lerp(-2.15, 2.15, u) + Math.PI, b = v, r = lerp(r0, r1, Math.sin(b * 1.5708)), c = mad(a, ax, lerp(t0, t1, b * b)); return { p: add(mad(mad(c, y, Math.cos(an) * r), z, Math.sin(an) * r), [0.012, 0.012, 0]), uv: [an * 0.09, b * 0.1], wear: v > 0.9 ? 0.8 : 0.2 }; }); }
  s.weights(() => [[B.uarmL, 0.55], [B.clavL, 0.45]]); s.ts.fill(SEG.uarmL); if (d > 0.5) { const r = rims(s, 0.004, MAT.bronze, { smooth: 1, sides: 5 }); s.thicken(0.003, { mat: MAT.leather, ao: 0.4 }); s.add(r); } g.add(s); g.add(fit.mirror(s));
  const c = new Geo(); c.mat = MAT.bronze; c.grid(Math.round(30 * d) + 6, d > 0.5 ? 6 : 2, (u, v) => { const an = u * 6.28319, r = lerp(0.112, 0.128, v * v) + 0.006 * Math.sin(v * 3.14); return { p: [Math.sin(an) * r * 1.02, 1.485 + v * 0.088 - 0.020 * Math.cos(an), 0.026 + Math.cos(an) * r * 0.92 - 0.01 * v], uv: [an * 0.12, v * 0.09], wear: v > 0.9 ? 0.9 : 0.2 }; }); c.rigid(B.spine3, SEG.chest); if (d > 0.5) { const r = rims(c, 0.005, MAT.bronze, { smooth: 0 }); c.thicken(0.003, { mat: MAT.leather, ao: 0.4 }); c.add(r); } g.add(c);
  return g;
}
/** Knee-length coat of bronze scales, eastern fashion. */
export function scaleCoat(fit: Fit, d: number): Geo {
  const a = fit.J(B.uarmL), ax = norm(sub(fit.J(B.farmL), a));
  const g = fit.shell({ mat: MAT.scale, relax: 14, off: 0.015, margin: 0.013, segs: [SEG.chest, SEG.hips, SEG.uarmL, SEG.uarmR], uv: torsoUV(0.7), keep: (p) => Math.min(neckHole(p, 0.105, 0.084, 0.034), Math.max(0.115 - dot(sub([Math.abs(p[0]), p[1], p[2]], a), ax), 0.222 - Math.abs(p[0])), p[1] - 1.0) });
  if (d > 0.4) g.add(rims(g, 0.0045, MAT.leather, { sides: 4, smooth: 3 }));
  const s = skirt(fit, d, { top: 1.03, hem: 0.74, flare: 0.07, folds: 7, depth: 0.005, mat: MAT.scale, gap: 0.018, layer: 1 });
  if (d > 0.6) { const pl = new Plate(s), k = new Geo(), e = new Geo(); /* the lowest rows are scales that can be counted, sewn to a hide backing whose edge looks out under them */ scaleRow(k, pl, 0.8025, 54, 0.028, { R: 0.32, half: true }); scaleRow(k, pl, 0.7800, 54, 0.029, { R: 0.32, lift: 0.0026 }); pl.ride(k); e.mat = MAT.leather; e.tube(Array.from({ length: 48 }, (_, i) => round(pl, (i / 48) * 6.28319, 0.7480, 0.32).p), 0.0030, 4, { closed: true, wear: 0.4 }); pl.ride(e); s.add(k).add(e); }
  g.add(s); return g;
}
/** Boiled leather with a disc over the heart. */
export function leatherCuirass(fit: Fit, d: number, o: { disc?: boolean } = {}): Geo {
  const g = fit.shell({ mat: MAT.leather, relax: 9, boost: [4, 20, 0.35], off: 0.013, margin: 0.012, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: cuirassKeep((p) => 1.02 - 0.02 * smooth(1 - Math.abs(p[0]) / 0.1), 0.102, 0.083), c: () => ({ ao: 0.95, wear: 0.25, dye: 0.35 }) });
  file(tidy(g)); if (d > 0.4) { const r = rims(g, 0.0042, MAT.leather, { sides: 5, smooth: 3 }); if (d > 0.6) { const pl = new Plate(g), k = edging(pl, { inset: 0.015, r: 0.0012, mat: MAT.cord, nails: 0.038, nailR: 0.0036, at: 0.0085, nailMat: MAT.bronze }); /* laced down the breast, and under both arms */ if (o.disc === false) { lacing(k, (u, t) => pl.front(u * 0.016, lerp(1.35, 1.05, t)), 8); for (const s of [-1, 1]) { k.mat = MAT.bronze; for (const [x, y] of [[0.075, 1.31], [0.082, 1.20], [0.075, 1.09]]) { const h = pl.front(x * s, y); rivet(k, h.p, h.n, 0.0085, 0.0045); } } } for (const s of [-1, 1]) lacing(k, (u, t) => pl.at([0.21 * s, lerp(1.235, 1.06, t), 0.012 + u * 0.012]), 4); r.add(pl.ride(k)); } g.add(r); }
  if (o.disc !== false) { const h = fit.touch([0, 1.29, 0.16]), k = new Geo(); k.mat = MAT.bronze; k.lathe([[0.001, 0.020], [0.018, 0.019], [0.024, 0.013], [0.05, 0.010], [0.056, 0.013], [0.062, 0.010], [0.075, 0.006], [0.079, 0.0075], [0.083, 0.004], [0.083, 0]], Math.round(32 * d) + 6, { wear: 0.55 }); k.xf((p) => [p[0] * 1, 1.29 + p[2], h.p[2] + 0.014 + p[1] - 0.9 * (p[0] * p[0] + p[2] * p[2]) * 1.4]); if (d > 0.6) { const pl = new Plate(k), f = new Geo(); f.mat = MAT.gold; device(f, pl, 0, 1.29, 0.043, 'lion'); for (let i = 0; i < 12; i++) { const h = pl.front(Math.cos(i * 0.5236) * 0.069, 1.29 + Math.sin(i * 0.5236) * 0.069); rivet(f, h.p, h.n[2] < 0 ? mul(h.n, -1) : h.n, 0.0036); } k.add(f); } fit.bind(k, { bvh: fit.torso }); g.add(k);
    for (const s of [-1, 1]) { g.add(fit.strap([[0.06 * s, 1.335, 0.15], [0.11 * s, 1.44, 0.09], [0.118 * s, 1.497, 0.01], [0.10 * s, 1.43, -0.08], [0.03 * s, 1.30, -0.09]], { w: 0.030, off: 0.017, mat: MAT.leather, bvh: fit.torso, step: 0.03 })); g.add(fit.strap([[0.065 * s, 1.26, 0.15], [0.14 * s, 1.20, 0.10], [0.155 * s, 1.19, 0], [0.11 * s, 1.22, -0.07], [0.03 * s, 1.27, -0.09]], { w: 0.026, off: 0.017, mat: MAT.leather, bvh: fit.torso, step: 0.03 })); } }
  return g;
}
/** Strap over the right shoulder to the left hip: swords and quivers hang from it. */
export function baldric(fit: Fit, d: number, o: { flip?: boolean; w?: number; off?: number; mat?: number; dye?: number } = {}): Geo {
  const s = o.flip ? 1 : -1; return fit.strap([[0.105 * s, 1.495, 0.02], [0.075 * s, 1.42, 0.12], [0, 1.27, 0.16], [-0.11 * s, 1.10, 0.13], [-0.165 * s, 1.03, 0.03], [-0.12 * s, 1.09, -0.06], [0, 1.26, -0.10], [0.085 * s, 1.43, -0.085]], { w: o.w ?? 0.036, off: o.off ?? 0.030, t: 0.004, mat: o.mat ?? MAT.leather, closed: true, bvh: fit.torso, step: d > 0.6 ? 0.022 : 0.05, dye: o.dye ?? 0 });
}

export function greaves(fit: Fit, d: number, o: { mat?: number; one?: boolean; short?: boolean } = {}): Geo {
  const k = fit.J(B.calfL), a = fit.J(B.footL), ax = norm(sub(a, k)), L = Math.hypot(...sub(a, k)), m = o.mat ?? MAT.bronze, top = o.short ? 0.10 : -0.075;
  const g = fit.shell({ mat: m, relax: 4, boost: d > 0.4 ? [2, 10, 0.6] : undefined, off: 0.008, segs: [SEG.shinL, SEG.thighL], uv: (p) => [Math.atan2(p[0] - k[0], p[2]) * 0.06, p[1]], keep: (p) => { const t = dot(sub(p, k), ax), c = mad(k, ax, t), an = Math.atan2(p[0] - c[0] - 0.004, p[2] - c[2] + 0.012); const lim = 2.35 - 0.55 * smooth(1 - t / (L * 0.3)) * (t < 0.12 ? 1 : 0); return Math.min(t - top - 0.045 * (1 - Math.cos(an)) * (t < 0.1 ? 1 : 0), L * 0.90 - t + 0.03 * (1 - Math.cos(an)) * -0.6, (lim - Math.abs(an)) * 0.05); }, c: (p) => ({ wear: 0.2 + 0.5 * sat(1 - Math.abs(p[0] - k[0]) / 0.02), ao: 0.95 }) });
  g.each((i) => { const p = g.P(i), t = dot(sub(p, k), ax), q = smooth((0.05 - t) / 0.11) * 0.017; if (q > 0) { const c = mad(k, ax, t), n = norm(sub(p, c)); for (let e = 0; e < 3; e++) g.p[i * 3 + e] += (n[e] * 0.6 + (e === 2 ? 0.6 : 0)) * q; } }); // it stands off the knee, or no one could bend one
  file(g, 3); g.normals(); if (d > 0.4) { const r = rims(g, 0.0040, m, { smooth: 3, sides: 5 });
    if (d > 0.6) { const pl = new Plate(g), metal = m !== MAT.leather, second = m === MAT.bronze ? MAT.gold : MAT.bronze, w = edging(pl, { inset: 0.0125, r: metal ? 0.0014 : 0, mat: m, nails: 0.042, nailR: 0.0028, at: 0.0072, nailMat: second });
      if (metal) { // a face for the knee, a spiral on either side of the shin under it, and the hem over the ankle turned out twice
        const at = (x: number, t: number): [number, number] => { const c = mad(k, ax, t); return [c[0] + x, c[1]]; }; w.mat = m; for (const s of [-1, 1]) { const V = (cx: number, t: number, r: number, a0: number, turn: number) => { const c = at(cx * s, t); return volute(0, 0, r, r * 0.2, a0, turn, 11).map(([x, y]) => [c[0] + x * s, c[1] + y] as [number, number]); }; wire(w, pl, [at(0.004 * s, 0.205), at(0.012 * s, 0.150), at(0.026 * s, 0.105), ...V(0.024, 0.078, 0.013, -0.6, 7.4)], 0.0018, 0.012); wire(w, pl, [at(0.006 * s, 0.040), at(0.018 * s, 0.045), at(0.034 * s, 0.026), at(0.036 * s, 0.000), at(0.022 * s, -0.022), at(0.004 * s, -0.030)], 0.0019, 0.012); }
        const c = at(0, 0.008); w.mat = second; for (let i = 0; i < 8; i++) leaf(w, pl, c[0], c[1], (i / 8) * 6.28319 + 0.3927, 0.004, 0.0155, 0.0036, 0.0028); { const h = pl.front(c[0], c[1]); rivet(w, h.p, h.n, 0.0048, 0.0042); }
        w.mat = m; for (const e of [0.034]) { const cc = mad(k, ax, L * 0.90 - e), pts: V3[] = []; for (let i = 0; i <= 11; i++) { const an = lerp(-1.95, 1.95, i / 11); pts.push(pl.at(add(cc, [Math.sin(an) * 0.055 + 0.004, 0, Math.cos(an) * 0.055 - 0.012])).p); } w.tube(pts, 0.0021, 3, { wear: 0.8 }); }
      }
      pl.ride(w); r.add(w); }
    g.thicken(0.003, { mat: MAT.leather, ao: 0.4 }); g.add(r);
    if (d > 0.6 && !o.short) { // the lining shows as a soft edge inside the metal, and two straps close it behind the calf
      for (const t of [0.24, 0.62]) { const c = mad(k, ax, L * t); g.add(ringBand(fit, c, ax, 0.014, 0.0052, MAT.leather, SEG.shinL, 0, 14)); const h = fit.touch([c[0] + 0.012, c[1], c[2] - 0.07], fit.bvh), b = new Geo(); b.mat = MAT.bronze; buckle(b, mad(h.p, h.n, 0.0052), h.n, norm(cross([0, 1, 0], h.n)), 0.0075, 0.0085, 0.0016); fit.bind(b, { seg: SEG.shinL }); g.add(b); } } }
  g.ts.fill(SEG.shinL); if (o.one) return g; return g.add(fit.mirror(g));
}
export function bracers(fit: Fit, d: number, o: { mat?: number } = {}): Geo {
  const e = fit.J(B.farmL), h = fit.J(B.handL), ax = norm(sub(h, e)), L = Math.hypot(...sub(h, e)), m = o.mat ?? MAT.leather;
  const g = fit.shell({ mat: m, relax: 6, off: 0.006, segs: [SEG.farmL], uv: (p) => [Math.atan2(p[1] - 1.17, p[0] - 0.46) * 0.045, dot(sub(p, e), ax)], keep: (p) => { const t = dot(sub(p, e), ax); return Math.min(t - L * 0.30, L * 0.93 - t); }, c: () => ({ wear: 0.35 }) });
  if (d > 0.4) { const r = rims(g, 0.0032, m === MAT.leather ? MAT.leather : m, { sides: 4, smooth: 3 }); if (d > 0.6) { const pl = new Plate(g), k = edging(pl, { inset: 0.0105, r: 0.0012, mat: m === MAT.leather ? MAT.cord : m, nails: m === MAT.leather ? 0 : 0.022, nailR: 0.0024, at: 0.0062, nailMat: m === MAT.bronze ? MAT.gold : MAT.bronze }); if (m === MAT.leather) lacing(k, (u, t) => pl.at(add(mad(e, ax, L * lerp(0.36, 0.88, t)), [u * 0.007, -0.05, 0.012])), 5); r.add(pl.ride(k)); } g.add(r); }
  if (d > 0.6 && m === MAT.leather) for (const t of [0.42, 0.62, 0.82]) { const c = mad(e, ax, L * t); g.add(ringBand(fit, c, ax, 0.010, 0.0085, MAT.leather, SEG.farmL, 1)); }
  return g.add(fit.mirror(g));
}
function ringBand(fit: Fit, c: V3, ax: V3, w: number, off: number, mat: number, seg: number, dye = 0, n = 18, tilt?: V3): Geo {
  const r = fit.ring(c, ax, n, 0, fit.bvh, tilt), g = new Geo(), A = norm(tilt ? add(ax, tilt) : ax); g.mat = mat; const m = r.map((p, i) => mul(add(add(r[(i + 1) % n], r[(i - 1 + n) % n]), mul(p, 2)), 0.25));
  g.grid(n, 3, (u, v) => { const k = Math.round(v * 3), p = m[Math.round(u * n) % n], o = norm(sub(p, c)), h = k === 0 || k === 3 ? off * 0.2 : off; return { p: mad(mad(p, o, h), A, [-0.5, -0.4, 0.4, 0.5][k] * w), uv: [u * 0.25, v * w], ao: k === 0 || k === 3 ? 0.5 : 1, wear: 0.4, dye }; }); fit.bind(g, { seg }); return g;
}
export function armRing(fit: Fit, o: { mat?: number; side?: number } = {}): Geo { const a = fit.J(B.uarmL), ax = norm(sub(fit.J(B.farmL), a)), g = new Geo(), c = mad(a, ax, 0.125), r = fit.ring(c, ax, 20, 0.004); g.mat = o.mat ?? MAT.gold; g.tube(r, 0.0052, 6, { closed: true, wear: 0.8 }); g.tube(r.map((p) => mad(p, ax, 0.011)), 0.0042, 6, { closed: true, wear: 0.8 }); fit.bind(g, { seg: SEG.uarmL }); return o.side === 1 ? fit.mirror(g) : g; }

export function sandals(fit: Fit, d: number, o: { boot?: boolean } = {}): Geo {
  const g = new Geo(), J = fit.J(B.footL), T = fit.J(B.toeL), id = fit.gpu.ident, P = fit.P;
  if (o.boot) { const k = fit.J(B.calfL), b = fit.shell({ mat: MAT.leather, relax: 5, off: 0.006, segs: [SEG.shinL], uv: (p) => [p[0], p[1]], keep: (p) => Math.min(0.27 + 0.02 * Math.sin(p[2] * 40) - p[1], p[1] > 0.1 ? 1 : T[2] - 0.022 - p[2]), c: () => ({ wear: 0.2 }) }); void k;
    { // the toe of a boot has no toes: a rounded box of leather drawn over them, and a sole
      const fw = norm([T[0] - J[0], 0, T[2] - J[2]]), sd: V3 = [fw[2], 0, -fw[0]], F: [number, number, number][] = []; for (let i = 0; i < fit.gpu.n; i++) if (id[i * 4] === SEG.shinL && P[i * 3 + 1] < 0.09 && P[i * 3 + 2] > J[2] + 0.02) { const q: V3 = [P[i * 3] - J[0], P[i * 3 + 1], P[i * 3 + 2] - J[2]]; F.push([q[0] * fw[0] + q[2] * fw[2], q[0] * sd[0] + q[2] * sd[2], q[1]]); }
      const end = Math.max(...F.map((q) => q[0])) + 0.007, s0 = T[2] - J[2] - 0.045, m = d > 0.6 ? 8 : 4, n = d > 0.6 ? 18 : 10, rows: V3[][] = []; let a0 = 0, a1 = 0, top = 0; for (const q of F) if (Math.abs(q[0] - s0 - 0.02) < 0.022) { a0 = Math.min(a0, q[1]); a1 = Math.max(a1, q[1]); top = Math.max(top, q[2]); }
      for (let j = 0; j <= m; j++) { const t = j / m, s = lerp(s0, end, 1 - (1 - t) ** 1.7), u = Math.max(0, (s - s0) / (end - s0)), k = Math.sqrt(Math.max(0.0001, 1 - u ** 4.5)), hh = lerp(top + 0.011, 0.034, smooth(u * 1.15)) * (0.35 + 0.65 * k); let l = 0, r = 0, c = 0; for (const q of F) if (Math.abs(q[0] - s) < 0.016) { l = c ? Math.min(l, q[1]) : q[1]; r = c ? Math.max(r, q[1]) : q[1]; c++; } if (!c) { l = a0; r = a1; } const mid = (l + r) / 2 * (1 - u * 0.2), w = Math.max(0.030, (Math.max(r - l, (a1 - a0) * 0.72) / 2 + 0.008)) * k;
        rows.push(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a), p = mid + Math.sign(x) * Math.abs(x) ** 0.75 * w, h = y > 0 ? 0.012 + (hh - 0.012) * y ** 0.8 : 0.012 - 0.016 * Math.min(1, -y * 2.2); return [J[0] + fw[0] * s + sd[0] * p, h, J[2] + fw[2] * s + sd[2] * p] as V3; })); }
      const cap = new Geo(); cap.mat = MAT.leather; cap.loft(rows, { capB: true, wear: 0.2 }); fit.bind(cap, { seg: SEG.shinL }); b.add(cap); } b.each((i, p) => { if (p[1] < 0) b.p[i * 3 + 1] = -0.003; }); if (d > 0.4) b.add(rims(b, 0.007, MAT.fur, { smooth: 1, sides: 5 })); for (const y of [0.13, 0.19, 0.245]) if (d > 0.6) b.add(ringBand(fit, [J[0] - (y - 0.074) * 0.11, y, J[2] - 0.004 + (y - 0.07) * 0.03], [0, 1, 0], 0.012, 0.010, MAT.leather, SEG.shinL, 1)); return b.add(fit.mirror(b)); }
  // sole: outline of the foot on the ground
  const pts: [number, number][] = []; for (let i = 0; i < fit.gpu.n; i++) if (id[i * 4] === SEG.shinL && P[i * 3 + 1] < 0.03 && !(id[i * 4 + 2] & 7)) pts.push([P[i * 3], P[i * 3 + 2]]);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length, n = d > 0.6 ? 26 : 12, R: number[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28319; let m = 0; for (const p of pts) m = Math.max(m, (p[0] - cx) * Math.sin(a) + (p[1] - cz) * Math.cos(a)); return m; });
  // support function -> outline
  const out: V3[] = R.map((h, i) => { const a = (i / n) * 6.28319, d1 = (R[(i + 1) % n] - R[(i - 1 + n) % n]) / (2 * 6.28319 / n); return [cx + h * Math.sin(a) + d1 * Math.cos(a), 0, cz + h * Math.cos(a) - d1 * Math.sin(a)]; });
  g.mat = MAT.leather; /* oxhide in layers: the tread, a waist where they are sewn, and the bed the foot lies on, a little wider */ g.loft((d > 0.6 ? [[-0.006, 1.035], [0.0008, 1.05], [0.0018, 1.02], [0.0032, 1.02], [0.0042, 1.065], [0.0075, 1.06], [0.0080, 1.02]] : [[-0.006, 1.04], [0.0075, 1.04]]).map(([y, k]) => out.map((p) => [cx + (p[0] - cx) * k, y, cz + (p[2] - cz) * (1 + (k - 1) * 0.6)] as V3)), { capA: true, capB: true, wear: 0.3 });
  fit.bind(g, { seg: SEG.shinL });
  if (d > 0.3) {
    const ay: V3 = [0, 1, 0]; if (d > 0.6) { // two thongs cross over each other up the shin and are tied in front, ends hanging
      const cx1 = (y: number): V3 => [J[0] - (y - 0.074) * 0.11, y, J[2] - 0.004 + (y - 0.07) * 0.03]; for (const s of [-1, 1]) { const w: V3[] = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = s * t * 6.28319 * 1.5, y = 0.088 + t * 0.112, c = cx1(y), dir: V3 = [Math.sin(a), 0, Math.cos(a)]; w.push(mad(c, dir, fit.radius(c, dir) + 0.0030 + (s > 0 ? 0.0012 : 0))); } g.mat = MAT.leather; const f0 = g.count; w.forEach((p, i) => { const o2 = norm(sub(p, cx1(p[1]))); for (const [h, l] of [[-0.0042, -0.0025], [0, 0.0012], [0.0042, -0.0025]]) g.vert(add(mad(p, o2, l), [0, h, 0]), h, i * 0.02, { wear: 0.5, ao: l > 0 ? 1 : 0.6 }); }); for (let i = 0; i < 22; i++) for (let k = 0; k < 2; k++) { const v = f0 + i * 3 + k; g.quad(v, v + 3, v + 4, v + 1); }
        fit.bind(g, { from: f0, seg: SEG.shinL }); }
      const c = cx1(0.106), z = c[2] + fit.radius(c, [0, 0, 1]) + 0.007, f1 = g.count; g.sphere([c[0], 0.106, z], [0.0062, 0.0050, 0.0045], 6, 4, { wear: 0.5 }); for (const s of [-1, 1]) { g.tube([[c[0], 0.107, z], [c[0] + s * 0.013, 0.114, z + 0.002], [c[0] + s * 0.018, 0.105, z + 0.002], [c[0] + s * 0.004, 0.104, z + 0.001]], 0.0017, 3, { wear: 0.4 }); g.tube([[c[0], 0.105, z], [c[0] + s * 0.009, 0.092, z + 0.011], [c[0] + s * 0.014, 0.078, z + 0.024]], 0.0017, 3, { wear: 0.4 }); } fit.bind(g, { from: f1, seg: SEG.shinL }); }
    for (const [y, w] of (d > 0.6 ? [[0.085, 0.013], [0.202, 0.009]] : [[0.10, 0.02]]) as [number, number][]) g.add(ringBand(fit, [J[0] - (y - 0.074) * 0.11, y, J[2] - 0.004 + (y - 0.07) * 0.03], ay, w, 0.0045, MAT.leather, SEG.shinL, 0, 18));
    if (d > 0.6) { const fw = norm(sub(T, J)); for (const t of [0.045, 0.085, 0.118]) { const c: V3 = [lerp(J[0], T[0], t / 0.146) + 0.002, 0.034 - t * 0.13, J[2] + t]; g.add(ringBand(fit, c, [fw[0], fw[1] * 0.4, fw[2]], 0.011, 0.004, MAT.leather, SEG.shinL, 0, 16)); } const mid = fit.strap([[J[0] + 0.004, 0.105, J[2] + 0.045], [J[0] + 0.006, 0.07, J[2] + 0.075], [T[0] + 0.002, 0.04, T[2] - 0.015], [T[0] - 0.012, 0.022, T[2] + 0.02]], { w: 0.010, off: 0.004, mat: MAT.leather, bvh: fit.bvh, seg: SEG.shinL, step: 0.015 }); g.add(mid); }
  }
  return g.add(fit.mirror(g));
}
/** Wrapped loincloth for men who fight almost bare. */
export function kilt(fit: Fit, d: number, o: { mat?: number; hem?: number } = {}): Geo {
  const hem = o.hem ?? 0.66, g = skirt(fit, d, { top: 1.06, hem, flare: 0.05, folds: 11, depth: 0.010, mat: o.mat ?? MAT.linen, gap: 0.009, hemF: (a) => hem - 0.06 * smooth(1 - Math.abs(a - 0.25) / 0.9) }); return g;
}
/** Lion or wolf over the shoulders. */
/** Tufts, standing out of whatever fur there is in `g` and lying down again under their own weight: an animal has an outline that nothing smooth has. */
function shag(g: Geo, n: number) {
  if (!n) return; const T = g.t.length / 3, at: number[] = []; let sum = 0; for (let i = 0; i < T; i++) { const [a, b, c] = [0, 1, 2].map((k) => g.P(g.t[i * 3 + k])), q = cross(sub(b, a), sub(c, a)); if (g.tm[i] === MAT.fur) sum += Math.hypot(...q); at.push(sum); }
  let s = 31; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, mat = g.mat, seg = g.seg; g.mat = MAT.fur;
  for (let j = 0; j < n; j++) { const want = ((j + rnd()) / n) * sum; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (at[m] < want) lo = m + 1; else hi = m; } const v = [0, 1, 2].map((k) => g.t[lo * 3 + k]); let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const [A0, B0, C0] = v.map((i) => g.P(i)), p = mad(mad(A0, sub(B0, A0), u), sub(C0, A0), w), N = norm(cross(sub(B0, A0), sub(C0, A0)));
    const lay = norm(add([(rnd() - 0.5) * 0.7, -1, (rnd() - 0.5) * 0.7], mul(N, -dot([0, -1, 0], N)))), side = norm(cross(lay, N)), L = 0.024 + 0.030 * rnd(), W = (n > 1000 ? 0.0024 : 0.005) * (0.7 + 0.8 * rnd()), up = 0.35 + 0.5 * rnd(), k = rnd(), src = v[u + w < 0.5 ? 0 : u > w ? 1 : 2], ao = 0.55 + 0.45 * rnd(); g.seg = g.ts[lo]; const row: number[][] = [];
    for (let e = 0; e < 4; e++) { const t = e / 3, m = mad(mad(p, lay, L * t), N, L * up * t * (1 - 0.55 * t) - 0.002), r: number[] = []; for (const x of e < 3 ? [-1, 1] : [0]) { const i = g.vert(mad(m, side, x * W * (1 - 0.35 * t)), k + (x + 1) * W * 0.5, k * 3 + t * L, { ao: ao * (0.55 + 0.45 * t), wear: 0.3 * t }); for (let c = 0; c < 4; c++) { g.si[i * 4 + c] = g.si[src * 4 + c]; g.sw[i * 4 + c] = g.sw[src * 4 + c]; } r.push(i); } row.push(r); }
    for (let e = 0; e < 2; e++) g.quad(row[e][0], row[e][1], row[e + 1][1], row[e + 1][0]); g.tri(row[2][0], row[2][1], row[3][0]); }
  g.mat = mat; g.seg = seg;
}
export function pelt(fit: Fit, d: number): Geo {
  // the hide itself hangs down his back to the thigh, cut to nobody's pattern; what lies over the shoulders is thick enough to stand off them
  const g = fit.shell({ mat: MAT.fur, relax: 6, off: (p) => 0.030 + 0.016 * smooth((0.02 - p[2]) * 12) + 0.006 * Math.sin(p[0] * 90) * Math.sin(p[1] * 70), segs: [SEG.chest, SEG.uarmL, SEG.uarmR], uv: torsoUV(1), keep: (p) => { const back = p[2] < 0.02 ? 1 : 0; const e = 1.31 + 0.02 * Math.sin(p[0] * 60); return Math.min(neckHole(p, 0.105, 0.086, 0.036), back ? p[1] - e : p[1] - (1.36 + 0.5 * Math.max(0, 0.12 - Math.abs(p[0]))), Math.max(0.222 - Math.abs(p[0]), 0.115 - dot(sub([Math.abs(p[0]), p[1], p[2]], fit.J(B.uarmL)), norm(sub(fit.J(B.farmL), fit.J(B.uarmL)))))); }, c: () => ({ ao: 0.9 }) });
  if (d > 0.4) g.add(rims(g, 0.012, MAT.fur, { sides: 5, smooth: 0 }));
  shag(g, d > 0.6 ? 2600 : d > 0.4 ? 520 : 0);
  g.add(cloak(fit, d, { len: 0.80, width: 0.24, mat: MAT.fur, torn: 1 }));
  // forepaws knotted on the chest
  if (d > 0.4) for (const s of [-1, 1]) { const y = fit.strap([[0.12 * s, 1.47, 0.07], [0.07 * s, 1.40, 0.12], [0.015 * s, 1.345, 0.15]], { w: 0.045, t: 0.014, off: 0.022, mat: MAT.fur, bvh: fit.torso, step: 0.02 }); g.add(y); }
  return g;
}
/** Cape: a sheet hung from the shoulders, moved by the wind in the shader. `side` drapes it over one shoulder. */
export function cloak(fit: Fit, d: number, o: { len?: number; mat?: number; width?: number; dye?: number; torn?: number } = {}): Geo {
  const L = o.len ?? 0.98, nu = Math.max(6, Math.round(44 * d)), nv = Math.max(5, Math.round(22 * d)), g = new Geo(); g.mat = o.mat ?? MAT.wool; g.flag = 8;
  const shoulder = spline([[-0.105, 1.462, 0.105], [-0.150, 1.485, 0.045], [-0.135, 1.500, -0.030], [-0.07, 1.500, -0.072], [0, 1.495, -0.085], [0.07, 1.500, -0.072], [0.135, 1.500, -0.030], [0.150, 1.485, 0.045], [0.105, 1.462, 0.105]], false, 0.008).map((p) => { const h = fit.touch(p); return mad(h.p, h.n, 0.046); }); /* it lies over whatever he has on, and the thickest of that is four fingers off the skin between the shoulder blades */ const back = (x: number, y: number) => { let z = 9; for (const q of [-0.05, 0, 0.05]) z = Math.min(z, fit.touch([x + q, y, -0.25]).p[2]); return z - 0.052; };
  g.grid(nu, nv, (u, v) => { const s = shoulder[Math.min(shoulder.length - 1, Math.round(u * (shoulder.length - 1)))], a = (u - 0.5) * 2, /* the gathers start at the shoulder close together, and run into one another on the way down */ f = Math.sin(a * 19 + 0.7 + 1.3 * Math.sin(a * 3.1)) * 0.5 * (1 - 0.6 * v) + Math.sin(a * 8.3 + 2 + 0.7 * v) * 0.45 + Math.sin(a * 4.1 - 0.6 + v) * 0.35 * v, w = o.width ?? 0.30, hem = 1 - 0.13 * a * a + 0.020 * Math.sin(a * 5.3 + 1) + 0.014 * Math.sin(a * 23) + 0.010 * Math.sin(a * 41 + 2) - (o.torn ?? 0) * (0.10 * Math.abs(a) + 0.09 * Math.sin(a * 7.7 + 1) ** 2 + 0.05 * Math.sin(a * 17) ** 2), y = s[1] - v * L * hem, r = smooth(v * 3.2), tx = a * w * (0.74 + 0.42 * v) + 0.012 * Math.sin(a * 9 + v * 3) * v, tz = -0.150 - 0.075 * v + 0.13 * a * a * (1 - v * 0.35) + f * (0.016 + 0.026 * v) * smooth(v * 2); const X = lerp(s[0], tx, r); let Z = lerp(s[2], tz, r); if (v > 0.02 && y > 1.02 && s[2] < 0.02) Z = Math.min(Z, back(clamp(X, -0.16, 0.16), y) + f * 0.010); return { p: [X, y, Z], uv: [a * w, L * (1 - v)], sway: v ** 1.4 * 1.0, ao: 0.50 + 0.50 * sat(0.5 + -f * 0.8 * smooth(v * 4)), dye: v > 0.93 ? 0 : o.dye ?? 0, wear: v > 0.97 ? 0.4 : 0 }; });
  g.weights((p) => { const v = sat((1.49 - p[1]) / L), c = 1 - smooth(v * 4), s = sat(0.5 + p[0] * 4), h = smooth((v - 0.45) * 2) * 0.6; return [[B.spine3, (1 - c * 0.35) * (1 - h)], [B.clavL, c * 0.35 * s], [B.clavR, c * 0.35 * (1 - s)], [B.pelvis, h]]; }); g.ts.fill(SEG.chest);
  if (o.torn && d > 0.4) { // tufts, lying the way that it grew
    const N = Math.round(420 * d), fr = (x: number) => x - Math.floor(x); for (let i = 0; i < N; i++) { const u = fr(Math.sin(i * 91.7) * 43758.5), v = fr(Math.sin(i * 47.3 + 1) * 24634.6), iu = Math.floor(u * nu), iv = i % 4 === 0 ? nv : Math.floor(v * nv), q = iu + iv * (nu + 1), p = g.P(q), sw = g.c[q * 4 + 2], len = 0.035 + 0.035 * u, k = g.count; g.vert([p[0] - 0.008, p[1] + 0.01, p[2] - 0.002], 0, 0, { sway: sw, ao: 0.8 }); g.vert([p[0] + 0.008, p[1] + 0.01, p[2] - 0.002], 0.02, 0, { sway: sw, ao: 0.8 }); g.vert([p[0] + 0.012 * Math.sin(i), p[1] - len, p[2] - 0.016 - 0.008 * Math.sin(i * 3)], 0.01, len, { sway: sw, ao: 1 }); g.tri(k, k + 1, k + 2); }
  }
  if (d > 0.4 && !o.torn) for (const s of [-1, 1]) { const h = fit.touch([0.105 * s, 1.462, 0.105]), k = new Geo(); k.mat = MAT.gold; k.sphere(mad(h.p, h.n, 0.050), [0.017, 0.017, 0.007], 12, 6, { wear: 0.8 }); fit.bind(k, { bvh: fit.torso }); g.add(k); }
  return g;
}
export function quiver(fit: Fit, d: number): Geo {
  const g = new Geo(), up = norm([-0.42, 0.90, -0.05]), c: V3 = [-0.02, 1.27, -0.165], y = (r: number, h: number) => { const s = norm(cross(up, [0, 0, 1])), t = cross(s, up); return Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832; return mad(mad(mad(c, up, h), s, Math.cos(a) * r), t, Math.sin(a) * r * 0.8); }); };
  g.mat = MAT.hide; g.loft([y(0.040, -0.26), y(0.046, -0.25), y(0.050, 0), y(0.058, 0.21), y(0.060, 0.215), y(0.052, 0.21), y(0.046, 0.05)], { capA: true, wear: 0.3, dye: 0.4 }); g.mat = MAT.bronze; g.loft([y(0.0590, 0.175), y(0.0630, 0.18), y(0.0635, 0.205), y(0.060, 0.21)], { wear: 0.7 }); g.loft([y(0.0475, -0.225), y(0.052, -0.22), y(0.053, -0.19), y(0.0495, -0.185)], { wear: 0.7 });
  if (d > 0.3) for (let i = 0; i < 11; i++) { const a = i * 2.4, r = Math.sqrt(i / 11) * 0.036, s = norm(cross(up, [0, 0, 1])), t = cross(s, up), b = mad(mad(mad(c, up, 0.05), s, Math.cos(a) * r), t, Math.sin(a) * r * 0.8), e = mad(b, up, 0.22 + 0.03 * Math.sin(i * 5)); g.mat = MAT.wood; g.tube([b, e], 0.0032, 4); g.mat = MAT.feather; for (let k = 0; k < 3; k++) { const q = a + k * 2.094, f = norm(add(mul(s, Math.cos(q)), mul(t, Math.sin(q)))), v = [mad(e, up, -0.075), mad(mad(e, up, -0.06), f, 0.011), mad(mad(e, up, -0.012), f, 0.011), mad(e, up, -0.004)].map((p, m) => g.vert(p, m * 0.01, 0.02 * m, { dye: i % 3 === 0 ? 1 : 0 })); g.quad(v[0], v[1], v[2], v[3]); } }
  g.rigid(B.spine3, SEG.chest, fit.touch([0, 1.3, -0.12]).v); return g;
}
/** Scabbard at the left hip. */
export function scabbard(fit: Fit, d: number, o: { len?: number; curved?: boolean } = {}): Geo {
  const g = new Geo(), up = norm([0.10, 0.86, 0.50]), c: V3 = [0.215, 1.02, 0.02], L = o.len ?? 0.56, fw = norm(cross([1, 0, 0], up)), n = d > 0.6 ? 8 : 4;
  g.mat = MAT.leather; g.loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = lerp(0.030, 0.021, t) * (t > 0.96 ? 0.7 : 1), p = mad(mad(c, up, -t * L), fw, o.curved ? 0.05 * t * t : 0); return [[-0.35, 1], [0.35, 1], [1, 0], [0.35, -1], [-0.35, -1], [-1, 0]].map(([a, b]) => mad(mad(p, fw, a * w), [1, 0, 0], b * 0.010)); }), { capA: true, capB: true, wear: 0.35 });
  g.mat = MAT.bronze; for (const [t, h] of [[0.0, 0.03], [0.30, 0.018], [0.95, 0.05]]) { const w = lerp(0.032, 0.023, t) + 0.0012; g.loft([0, h].map((q) => [[-0.35, 1], [0.35, 1], [1, 0], [0.35, -1], [-0.35, -1], [-1, 0]].map(([a, b]) => mad(mad(mad(mad(c, up, -t * L - q), fw, o.curved ? 0.05 * t * t : 0), fw, a * w), [1, 0, 0], b * 0.0118))), { capA: true, capB: true, wear: 0.7 }); }
  g.weights(() => [[B.pelvis, 0.7], [B.thighL, 0.3]]); g.ts.fill(SEG.hips); return g;
}
export { ringBand, mix3 };
export type { VOpt };
