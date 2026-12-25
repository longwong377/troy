// Carpenter's and mason's patterns shared by every part of Troy. All in the builder's current frame; fronts face +z.
import * as THREE from 'three';
import { FLAG, type Builder, type P3, type RGB } from './builder.ts';
import type { Layer } from './layout.ts';
import { SURF } from './solids.ts';
import type { Rng } from '../core/math.ts';

export type Paint = readonly [Layer, RGB?, number?];
const ONE: RGB = [1, 1, 1];
/** Planks are painted with their boards along u, every other wood with its grain along v; `along` remembers which. */
let along = false;
export const lay = (b: Builder, p: Paint) => { along = p[0] === 'plank'; return b.use(p[0], p[1] ?? ONE, p[2] ?? 0); };
export const shade = (p: Paint, k: number): Paint => { const t = p[1] ?? ONE; return [p[0], [t[0] * k, t[1] * k, t[2] * k], p[2]]; };
export const jitter = (r: Rng, p: Paint, k = 0.1): Paint => { const t = p[1] ?? ONE, q = 1 + r.range(-k, k), h = r.range(-k, k) * 0.4; return [p[0], [t[0] * q * (1 + h), t[1] * q, t[2] * q * (1 - h)], p[2]]; };
export const WOOD = { surf: SURF.wood } as const, SOFT = { surf: SURF.cloth, soft: true } as const, EARTH = { surf: SURF.dirt } as const;

/** Colours of the city. Painted things use plaster because raw timber is too dark to carry a colour. */
export const C = {
  lime: ['plaster', [1.2, 1.27, 1.42]], cream: ['plaster', [1.08, 1.06, 1.04]], ochre: ['plaster', [1.12, 0.88, 0.55]], rose: ['plaster', [1.06, 0.8, 0.7]], red: ['plaster', [0.95, 0.55, 0.42]], mudwash: ['plaster', [0.74, 0.66, 0.58]], dusk: ['plaster', [0.72, 0.84, 1.02]],
  oxide: ['plaster', [0.6, 0.2, 0.14]], lapis: ['plaster', [0.2, 0.42, 1.0]], sky: ['plaster', [0.45, 0.8, 1.25]], leaf: ['plaster', [0.42, 0.62, 0.42]], saffron: ['plaster', [1.15, 0.78, 0.24]], black: ['plaster', [0.1, 0.1, 0.12]], bone: ['plaster', [1.25, 1.25, 1.2]],
  dark: ['dirt', [0.09, 0.085, 0.1]], timber: ['timber', [1.1, 1.1, 1.1]], grey: ['timber', [1.7, 1.85, 2]], oak: ['timber', [1.4, 1.25, 1.1]], plank: ['plank', ONE], pale: ['plank', [1.7, 1.75, 1.8]],
  lapisCloth: ['canvas', [0.2, 0.38, 1.15], FLAG.cloth], goldCloth: ['canvas', [1.5, 1.08, 0.32], FLAG.cloth], redCloth: ['canvas', [1.05, 0.24, 0.2], FLAG.cloth], linen: ['canvas', [1.4, 1.45, 1.55], FLAG.cloth], raw: ['canvas', [1.05, 1, 0.9], FLAG.cloth], purple: ['canvas', [0.46, 0.13, 0.27], FLAG.cloth], greenCloth: ['canvas', [0.5, 0.72, 0.42], FLAG.cloth],
  clay: ['terracotta', [0.92, 1.08, 1.1]], paleClay: ['terracotta', [1.4, 1.8, 1.85]], bronze: ['bronze', ONE], gold: ['bronze', [1.7, 1.45, 0.9]], dull: ['bronze', [0.55, 0.55, 0.5]], ember: ['charred', [2, 0.62, 0.12], FLAG.glow], flame: ['charred', [2, 1.05, 0.35], FLAG.glow], water: ['tar', [1.2, 2, 2], FLAG.wet],
} as const satisfies Record<string, Paint>;

// ---------------------------------------------------------------- walls with openings
export interface Hole { x0: number; x1: number; y0: number; y1: number; /** depth of the reveal */ d?: number; /** what closes it behind; null leaves it open */ back?: Paint | null }
export interface FaceO { foot?: number; eave?: number; /** painted band along the bottom: height, paint */ dado?: readonly [number, Paint]; rev?: Paint }
const FRONT: P3 = [0, 0, 1];
/** Piece of wall face at z = 0; its lower edge may slope from ya to yb. */
export function pane(b: Builder, x0: number, x1: number, ya: number, yb: number, y1: number, ao0 = 1, ao1 = 1, z = 0, v = 0) { const i = b.reserve(4, 6); b.vert([x0, ya, z], FRONT, x0, ya - v, ao0); b.vert([x1, yb, z], FRONT, x1, yb - v, ao0); b.vert([x1, y1, z], FRONT, x1, y1 - v, ao1); b.vert([x0, y1, z], FRONT, x0, y1 - v, ao1); b.idx(i, i + 1, i + 2); b.idx(i, i + 2, i + 3); }
const OVER: Paint = ['plaster', [1.16, 1.14, 1.12]], LINE: Paint = ['plaster', [0.95, 0.30, 0.20]];
/** Wall face in the plane z = 0 looking to +z, with real openings, darker at the foot and under the eaves. */
export function face(b: Builder, p: Paint, x0: number, x1: number, y0: number, y1: number, holes: readonly Hole[] = [], o: FaceO = {}) {
  const foot = o.foot ?? 0.55, eave = o.eave ?? 0.8, H = y1 - y0; if (H < 0.01 || x1 - x0 < 0.01) return;
  const ao = (y: number) => Math.min(foot + (1 - foot) * Math.min(1, (y - y0) / 0.9), eave + (1 - eave) * Math.min(1, (y1 - y) / 0.5)), ys = [y0, y1], cut = (y: number) => { if (y > y0 + 0.02 && y < y1 - 0.02 && !ys.some((q) => Math.abs(q - y) < 0.02)) ys.push(y); };
  for (const h of holes) { cut(h.y0); cut(h.y1); } if (o.dado) cut(y0 + o.dado[0]); if (H > 1.5) { if (foot < 1) cut(y0 + 0.9); if (eave < 1) cut(y1 - 0.5); } const top = p[0] === 'fresco' && H > 3.3 ? y0 + Math.min(3.86, H) : 1e9, up = top < 1e9 ? y0 : 0; cut(top); cut(top + 0.16); /* a painting is as high as it was painted; over it a red line, and plain wall */ ys.sort((a, c) => a - c);
  const hs = holes.length > 1 ? [...holes].sort((a, c) => a.x0 - c.x0) : holes; lay(b, p); let last = p;
  for (let j = 0; j < ys.length - 1; j++) {
    const a = ys[j], c = ys[j + 1], m = (a + c) / 2, A = ao(a), B = ao(c), q = o.dado && m < y0 + o.dado[0] ? o.dado[1] : m > top + 0.16 ? OVER : m > top ? LINE : p; if (q !== last) { lay(b, q); last = q; } let x = x0;
    for (const h of hs) { if (h.y0 > m || h.y1 < m) continue; if (h.x0 > x + 0.005) pane(b, x, h.x0, a, a, c, A, B, 0, up); x = Math.max(x, h.x1); }
    if (x1 > x + 0.005) pane(b, x, x1, a, a, c, A, B, 0, up);
  }
  for (const h of holes) reveal(b, o.rev ?? p, h);
}
export function reveal(b: Builder, p: Paint, h: Hole) {
  const z = -(h.d ?? 0.26), { x0, x1, y0, y1 } = h, k = { ao0: 0.55, ao1: 0.6 }; lay(b, p); b.quad([x0, y0, 0], [x0, y0, z], [x0, y1, z], [x0, y1, 0], k); b.quad([x1, y0, z], [x1, y0, 0], [x1, y1, 0], [x1, y1, z], k); b.detail(1, () => { b.quad([x0, y0, 0], [x1, y0, 0], [x1, y0, z], [x0, y0, z], { ao0: 0.8, ao1: 0.5 }); b.quad([x0, y1, z], [x1, y1, z], [x1, y1, 0], [x0, y1, 0], { ao0: 0.4, ao1: 0.5 }); });
  if (h.back !== null) { lay(b, h.back ?? C.dark); b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { ao0: 0.6, ao1: 0.45, turn: along, u: x0 }); }
}
export type Side = 's' | 'e' | 'n' | 'w';
/** Run f in the frame of one side of a rectangle: x runs 0..length along it, +z looks outward. */
export function onSide(b: Builder, s: Side, x0: number, x1: number, z0: number, z1: number, f: (len: number) => void) {
  if (s === 's') b.at(x0, 0, z1, 0, () => f(x1 - x0)); else if (s === 'e') b.at(x1, 0, z1, Math.PI / 2, () => f(z1 - z0)); else if (s === 'n') b.at(x1, 0, z0, Math.PI, () => f(x1 - x0)); else b.at(x0, 0, z0, -Math.PI / 2, () => f(z1 - z0));
}
export const mirror = (len: number, h: readonly Hole[]): Hole[] => h.map((q) => ({ ...q, x0: len - q.x1, x1: len - q.x0 }));
/** Free-standing wall of thickness t behind the plane z = 0: both faces, through openings, collision. Openings that reach the floor can be walked through. */
export function wall(b: Builder, out: Paint, inn: Paint, len: number, y0: number, y1: number, t: number, holes: readonly Hole[] = [], o: FaceO & { inAo?: number; outAo?: number; inDado?: readonly [number, Paint]; solid?: boolean; floor?: number; top?: boolean; ends?: boolean } = {}) {
  const hs = holes.map((h) => ({ ...h, d: h.back ? Math.min(h.d ?? t, t - 0.03) : t, back: h.back ?? null })); const a = b.ao; b.ao = a * (o.outAo ?? 1); face(b, out, 0, len, y0, y1, hs, o); b.at(len, 0, -t, Math.PI, () => { b.ao = a * (o.inAo ?? 1); face(b, inn, 0, len, o.floor ?? y0, y1, mirror(len, hs.filter((h) => h.back === null)).map((h) => ({ ...h, d: 0.001, back: null })), { foot: 0.6, eave: 0.6, dado: o.inDado }); }); b.ao = a;
  lay(b, out); if (o.top) b.quad([0, y1, 0], [len, y1, 0], [len, y1, -t], [0, y1, -t], { turn: true }); if (o.ends) { b.quad([len, y0, 0], [len, y0, -t], [len, y1, -t], [len, y1, 0], { ao0: 0.6 }); b.quad([0, y0, -t], [0, y0, 0], [0, y1, 0], [0, y1, -t], { ao0: 0.6 }); }
  if (o.solid !== false) wallSolid(b, len, y0, y1, t, holes, o.floor ?? y0);
}
export function wallSolid(b: Builder, len: number, y0: number, y1: number, t: number, holes: readonly Hole[], floor: number) {
  let x = 0; for (const h of [...holes].sort((p, q) => p.x0 - q.x0)) { if (h.y0 > floor + 0.3 || h.back) continue; if (h.x0 > x) b.block((x + h.x0) / 2, -t / 2, 0, (h.x0 - x) / 2, t / 2, y0, y1); if (h.y1 < y1 - 0.05) b.block((h.x0 + h.x1) / 2, -t / 2, 0, (h.x1 - h.x0) / 2, t / 2, h.y1, y1); x = h.x1; } if (len > x) b.block((x + len) / 2, -t / 2, 0, (len - x) / 2, t / 2, y0, y1);
}

// ---------------------------------------------------------------- timber
/** Squared timber or board from corner to corner; grain along its longest side. Faces named in `skip` (n s e w t b) are left out. */
export function beam(b: Builder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, skip = '', ao = 1) {
  const X = x1 - x0, Y = y1 - y0, Z = z1 - z0, L = Math.max(X, Y, Z), h = (L === X) !== along, v = (L === Z) !== along, u = x0 * 0.37 + z0 * 0.71, w = y0 * 0.53 + x0 * 0.19, q = { turn: h, u: w, v: u, ao0: ao, ao1: ao }, e = { turn: v, u: w, v: u, ao0: ao, ao1: ao };
  if (!skip.includes('s')) b.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], q); if (!skip.includes('n')) b.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], q);
  if (!skip.includes('e')) b.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], e); if (!skip.includes('w')) b.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], e);
  if (!skip.includes('t')) b.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], q); if (!skip.includes('b')) b.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], { turn: h, ao0: ao * 0.6, ao1: ao * 0.6 });
}
/** Beam between two points, square section s (or s wide, h high). */
export function strut(b: Builder, p: P3, q: P3, s: number, h = s) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, f = [d[0] / L, d[1] / L, d[2] / L]; let r = [f[2], 0, -f[0]]; const rl = Math.hypot(r[0], r[2]); r = rl < 1e-3 ? [1, 0, 0] : [r[0] / rl, 0, r[2] / rl]; const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const P = (e: P3, i: number, j: number): P3 => [e[0] + r[0] * i * s / 2 + u[0] * j * h / 2, e[1] + r[1] * i * s / 2 + u[1] * j * h / 2, e[2] + r[2] * i * s / 2 + u[2] * j * h / 2], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [i, j] = c[k], [m, n] = c[(k + 1) % 4]; b.quad(P(p, i, j), P(p, m, n), P(q, m, n), P(q, i, j), { u: L * k * 0.3, turn: along }); } b.quad(P(p, 1, -1), P(p, -1, -1), P(p, -1, 1), P(p, 1, 1)); b.quad(P(q, -1, -1), P(q, 1, -1), P(q, 1, 1), P(q, -1, 1));
}
/** Row of beam ends standing out of the face z = 0. */
export function joists(b: Builder, x0: number, x1: number, y: number, step: number, s: number, out: number, top = false) { const n = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; beam(b, x - s / 2, y - s / 2, 0, x + s / 2, y + s / 2, out, top ? 'n' : 'nt'); } }

// ---------------------------------------------------------------- stairs
/** Flight climbing towards +z from the origin, w wide, with closed sides reaching `down` below its foot, and one sloping solid. */
export function stairs(b: Builder, p: Paint, w: number, rise: number, run: number, o: { down?: number; n?: number; side?: Paint; solid?: boolean; left?: boolean; right?: boolean; surf?: number } = {}) {
  const n = o.n ?? Math.max(1, Math.round(rise / 0.23)), h = rise / n, r = run / n, W = w / 2, D = -(o.down ?? 0.3); lay(b, p);
  for (let i = 0; i < n; i++) { const y = i * h, z = i * r, f = i ? y : D; b.quad([W, f, z], [-W, f, z], [-W, y + h, z], [W, y + h, z], { ao0: 0.6, u: i * 0.7 }); b.quad([-W, y + h, z + r], [W, y + h, z + r], [W, y + h, z], [-W, y + h, z], { ao0: 0.75, v: i * 0.9 }); }
  if (o.side) lay(b, o.side); for (let i = 0; i < n; i++) { const y = (i + 1) * h, z = i * r, e = { u: z, v: D, ao0: 0.6 }; if (o.left !== false) b.quad([W, D, z + r], [W, D, z], [W, y, z], [W, y, z + r], { ...e, u: -z }); if (o.right !== false) b.quad([-W, D, z], [-W, D, z + r], [-W, y, z + r], [-W, y, z], e); }
  b.quad([-W, D, run], [W, D, run], [W, rise, run], [-W, rise, run], { ao0: 0.6, v: D }); if (o.solid !== false) b.block(0, run / 2, 0, W, run / 2, D, rise / 2 + h / 2, { rise, surf: o.surf ?? SURF.stone });
}
/** Ladder leaning towards +z; can be climbed. */
export function ladder(b: Builder, rise: number, run: number, w = 0.5, solid = true) {
  lay(b, C.grey); for (const s of [-1, 1]) strut(b, [s * w / 2, 0, 0], [s * w / 2, rise + 0.7, run * (1 + 0.7 / rise)], 0.07); const n = Math.round(rise / 0.32); for (let i = 1; i <= n; i++) { const t = i / (n + 0.3); beam(b, -w / 2, rise * t - 0.02, run * t - 0.025, w / 2, rise * t + 0.025, run * t + 0.025, 'ewb'); }
  if (solid) b.block(0, run / 2, 0, w / 2, run / 2, 0, rise / 2 + 0.05, { rise, surf: SURF.wood });
}

// ---------------------------------------------------------------- free forms
export interface Vx { p: P3; uv?: readonly [number, number]; ao?: number; /** how much it moves in the wind */ k?: number }
/** Net of points with smooth normals. Outward is u cross v; `wrap` joins the first and last column. */
export function skin(b: Builder, nu: number, nv: number, f: (u: number, v: number) => Vx, o: { wrap?: boolean; both?: boolean } = {}) {
  const w = nu + 1, P: Vx[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv)); const sw = b.sway;
  for (const s of o.both ? [1, -1] : [1]) {
    const base = b.reserve(P.length, nu * nv * 6);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const q = P[j * w + i], i1 = o.wrap ? (i + 1) % nu : Math.min(nu, i + 1), i0 = o.wrap ? (i + nu - 1) % nu : Math.max(0, i - 1), d = P[Math.min(nv, j + 1) * w + i].p, e = P[Math.max(0, j - 1) * w + i].p; let a = P[j * w + i1].p, c = P[j * w + i0].p; if (Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) + Math.abs(a[2] - c[2]) < 1e-6) { const k = (j ? j - 1 : 1) * w; a = P[k + i1].p; c = P[k + i0].p; } // at a pole the next ring tells the direction
      const ux = a[0] - c[0], uy = a[1] - c[1], uz = a[2] - c[2], vx = d[0] - e[0], vy = d[1] - e[1], vz = d[2] - e[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (s / (Math.hypot(x, y, z) || 1)); x *= l; y *= l; z *= l; if (q.k !== undefined) b.sway = q.k; b.vert(s > 0 ? q.p : [q.p[0] + x * 0.012, q.p[1] + y * 0.012, q.p[2] + z * 0.012], [x, y, z], q.uv?.[0] ?? i, q.uv?.[1] ?? j, q.ao ?? 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * w + i, c = a + w; if (s > 0) { b.idx(a, a + 1, c + 1); b.idx(a, c + 1, c); } else { b.idx(a, c + 1, a + 1); b.idx(a, c, c + 1); } }
  } b.sway = sw;
}
/** Body lofted through ellipses stacked along y: [y, rx, rz, x, z, ao]. Facing +z is u = 0. */
export function loft(b: Builder, n: number, rings: readonly (readonly [number, number, number, number?, number?, number?])[], o: { pow?: number; sub?: number; cap?: boolean } = {}) {
  const m = rings.length - 1, S = o.sub ?? 1, e = o.pow ?? 1, R = rings[Math.floor(m / 2)][1], at = (v: number) => { const t = v * m, i = Math.min(m - 1, Math.floor(t)), k = t - i, s = k * k * (3 - 2 * k), A = rings[i], B = rings[i + 1], L = (q: number) => (A[q] ?? (q === 5 ? 1 : 0)) + ((B[q] ?? (q === 5 ? 1 : 0)) - (A[q] ?? (q === 5 ? 1 : 0))) * (S > 1 ? s : k); return [(A[0] + (B[0] - A[0]) * k), L(1), L(2), L(3), L(4), L(5)]; };
  skin(b, n, m * S, (u, v) => { const q = at(v), a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), f = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), e); return { p: [q[3] + f(s) * q[1], q[0], q[4] + f(c) * q[2]], uv: [a * R, q[0]], ao: q[5] }; }, { wrap: true });
  if (o.cap) { const q = at(1), c = b.reserve(n + 1, n * 3); b.vert([q[3], q[0], q[4]], [0, 1, 0], 0, 0); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, f = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), e); b.vert([q[3] + f(Math.sin(a)) * q[1], q[0], q[4] + f(Math.cos(a)) * q[2]], [0, 1, 0], Math.sin(a) * q[1], Math.cos(a) * q[2]); } for (let i = 0; i < n; i++) b.idx(c, c + 1 + i, c + 1 + ((i + 1) % n)); }
}
/** Lumpy stone. */
export function rock(b: Builder, r: Rng, x: number, y: number, z: number, sx: number, sy: number, sz: number, n = 6) {
  const m = Math.max(3, Math.round(n * 0.6)), h = Array.from({ length: (n + 1) * (m + 1) }, () => r.range(0.78, 1.12)); b.at(x, y, z, r.range(0, 6.28), () => skin(b, n, m, (u, v) => { const i = Math.round(u * n) % n, j = Math.round(v * m), k = j === 0 || j === m ? 0.9 : h[j * n + i], a = u * 6.28319, e = (v - 0.5) * Math.PI, c = Math.cos(e) * k; return { p: [Math.sin(a) * c * sx, Math.sin(e) * k * sy, Math.cos(a) * c * sz], uv: [a * sx, e * sy * 2], ao: 0.55 + 0.45 * v }; }, { wrap: true }));
}
/** Flat many-sided patch lying on the face z = 0, e.g. bare brick where plaster has fallen. */
export function patch(b: Builder, r: Rng, p: Paint, x: number, y: number, w: number, h: number, z = 0.012, ao = 0.9) {
  const n = 9, i = b.reserve(n + 1, n * 3); lay(b, p); b.vert([x, y, z], [0, 0, 1], x, y, ao); for (let k = 0; k < n; k++) { const a = (k / n) * 6.28319, q = r.range(0.62, 1.05), px = x + Math.cos(a) * w * q * 0.5, py = y + Math.sin(a) * h * q * 0.5; b.vert([px, py, z], [0, 0, 1], px, py, ao); } for (let k = 0; k < n; k++) b.idx(i, i + 1 + k, i + 1 + ((k + 1) % n));
}
/** Silhouette cut from a slab: anticlockwise outline in x, y; from z0 to z1. */
export function relief(b: Builder, pts: readonly (readonly [number, number])[], z0: number, z1: number, bevel = 0.04) {
  const n = pts.length; let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / n; cy += p[1] / n; } const inn = pts.map((p, i) => { const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1; return [p[0] - (ty / l) * bevel, p[1] + (tx / l) * bevel] as const; });
  for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n], d = inn[i], e = inn[(i + 1) % n], zb = z1 - bevel * 0.8; b.quad([a[0], a[1], zb], [a[0], a[1], z0], [c[0], c[1], z0], [c[0], c[1], zb], { ao0: 0.7, ao1: 0.7 }); b.quad([a[0], a[1], zb], [c[0], c[1], zb], [e[0], e[1], z1], [d[0], d[1], z1]); }
  poly(b, inn, z1);
}
/** Flat outline in x, y at depth z, facing +z. */
export function poly(b: Builder, pts: readonly (readonly [number, number])[], z: number, ao = 1) { const t = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []), i = b.reserve(pts.length, t.length * 3); for (const p of pts) b.vert([p[0], p[1], z], [0, 0, 1], p[0], p[1], ao); let a = 0; pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); for (const q of t) if (a > 0) b.idx(i + q[0], i + q[1], i + q[2]); else b.idx(i + q[0], i + q[2], i + q[1]); }
/** Round plate facing up. */
export function disc(b: Builder, r: number, y: number, n = 8, ao = 1, x = 0, z = 0) { const i = b.reserve(n + 1, n * 3); b.vert([x, y, z], [0, 1, 0], 0, 0, ao); for (let k = 0; k < n; k++) { const a = (k / n) * 6.28319, s = Math.sin(a) * r, c = Math.cos(a) * r; b.vert([x + s, y, z + c], [0, 1, 0], s, c, ao); } for (let k = 0; k < n; k++) b.idx(i, i + 1 + k, i + 1 + ((k + 1) % n)); }
/** Level floor or roof with darkened borders. */
export function deck(b: Builder, x0: number, x1: number, z0: number, z1: number, y: number, edge = 0.62, m = 0.8) {
  if (x1 - x0 < m * 2.4 || z1 - z0 < m * 2.4) { b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { ao0: (1 + edge) / 2, ao1: (1 + edge) / 2, u: x0, v: -z1 }); return; }
  const X = [x0, x0 + m, x1 - m, x1], Z = [z1, z1 - m, z0 + m, z0], i = b.reserve(16, 54); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) b.vert([X[k], y, Z[j]], [0, 1, 0], X[k], -Z[j], j % 3 && k % 3 ? 1 : edge); for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const a = i + j * 4 + k; if ((j === 0 || j === 2) && (k === 0 || k === 2) && (j === 0) !== (k === 0)) { b.idx(a, a + 1, a + 4); b.idx(a + 1, a + 5, a + 4); } else { b.idx(a, a + 1, a + 5); b.idx(a, a + 5, a + 4); } }
}
