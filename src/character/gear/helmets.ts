// Helmets, crests and hair.
import * as THREE from 'three';
import { add, B, clamp, cross, dot, Fit, Geo, lerp, mad, MAT, mix3, mul, norm, rims, sat, SEG, setWeights, smooth, spline, sub, type V3 } from './kit.ts';

const C: V3 = [0, 1.688, 0.056];
/** Skull-shaped surface. s 0..0.5 covers the dome, 0.5..1 the skirt below; returns a point for azimuth a (0 = front). */
interface Shape { ax: number; ay: number; azF: number; azB: number; drop: number; cone?: number; coneP?: number; jaw?: number; flareB?: number; flareS?: number; brow?: number }
const surf = (o: Shape) => (a: number, s: number): V3 => {
  const sa = Math.sin(a), ca = Math.cos(a), az = ca > 0 ? o.azF : o.azB;
  if (s < 0.5) { const f = (s / 0.5) * Math.PI / 2, r = Math.sin(f); let y = Math.cos(f) * o.ay; if (o.cone) { const k = 1 - r; y = lerp(y, o.ay + o.cone * Math.pow(k, o.coneP ?? 1.6) - o.ay * (1 - Math.cos(f)) * 0.9, sat(1.2 * k + 0.1)); } return [o.ax * r * sa, C[1] + y, C[2] + az * r * ca]; }
  const t = (s - 0.5) / 0.5, side = Math.abs(sa), front = sat(ca), back = sat(-ca);
  const rx = o.ax * (1 - (o.jaw ?? 0.16) * t * t) + (o.flareS ?? 0) * t * t, rz = az * (1 - front * 0.08 * t * t) + (o.flareB ?? 0) * back * t * t * t;
  return [rx * sa + 0 * side, C[1] - t * o.drop, C[2] + rz * ca - 0.004 * front * t];
};
type Keep = (p: V3, a: number, s: number) => number;
function shellOf(f: (a: number, s: number) => V3, d: number, keep: Keep, o: { mat: number; nu?: number; nv?: number; rim?: number; rimMat?: number; th?: number; s0?: number; s1?: number; bump?: (a: number, s: number, p: V3) => number; dye?: number; wear?: number; ao?: (a: number, s: number) => number } ): Geo {
  const nu = Math.max(14, Math.round((o.nu ?? 66) * d)), nv = Math.max(8, Math.round((o.nv ?? 32) * d)), g = new Geo(), A: number[] = [], S: number[] = []; g.mat = o.mat;
  g.grid(nu, nv, (u, v) => { const a = (u - 0.5) * Math.PI * 2 + Math.PI, s = lerp(o.s0 ?? 0.004, o.s1 ?? 1, v), p = f(a, s); A.push(a); S.push(s); return { p, uv: [a * 0.1, s * 0.32], wear: o.wear ?? 0.15, dye: o.dye ?? 0, ao: o.ao?.(a, s) ?? 1 }; });
  g.normals(); if (o.bump) { const N = g.n.slice(); g.each((i, p) => { const h = o.bump!(A[i], S[i], p); const q = mad(p, [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], -h); g.p[i * 3] = q[0]; g.p[i * 3 + 1] = q[1]; g.p[i * 3 + 2] = q[2]; }); }
  const wrapA = (x: number) => { x = (x + Math.PI * 3) % (Math.PI * 2); return x - Math.PI; };
  const k = A.map((a, i) => keep(g.P(i), wrapA(a), S[i])); g.flip(); g.clip((_, i) => k[i]);
  if (d > 0.3 && o.rim !== 0) { const r = rims(g, o.rim ?? 0.0036, o.rimMat ?? o.mat, { smooth: 3, sides: d > 0.7 ? 6 : 4, min: 10 }); if (o.th !== 0) g.thicken(o.th ?? 0.004, { mat: MAT.leather, ao: 0.35 }); g.add(r); }
  return g;
}
const fin = (g: Geo, seg = SEG.head as number) => { for (let i = 0; i < g.count; i++) setWeights(g, i, [[B.head, 1]]); g.ts.fill(seg); return g; };

/** Horsehair comb over the crown. `along` 0 runs front to back, 1 from ear to ear. */
export function crest(d: number, o: { h?: number; w?: number; along?: 0 | 1; from?: number; to?: number; base?: number; tail?: number; r?: (t: number) => number; stem?: number; dye?: number; box?: number } = {}): Geo {
  const n = Math.max(8, Math.round(34 * d)), m = d > 0.6 ? 5 : d > 0.3 ? 3 : 2, H = o.h ?? 0.085, W = o.w ?? 0.020, f0 = o.from ?? -0.62, f1 = o.to ?? 2.35, g = new Geo(), base = o.base ?? 0.128, stem = o.stem ?? 0;
  const at = (t: number, h: number): V3 => { const a = lerp(f0, f1, t), over = sat((t - 0.72) / 0.28), rr = (o.r ? o.r(t) : base) + stem + h, y = Math.cos(a) * rr, z = -Math.sin(a) * rr * 1.02 - over * over * (o.tail ?? 0) * (0.4 + h * 3); return o.along ? [z, C[1] + y, C[2] - 0.01] : [0, C[1] + y - over * over * (o.tail ?? 0), C[2] + z]; };
  const side = (t: number, h: number, x: number): V3 => { const p = at(t, h); return o.along ? [p[0], p[1], p[2] + x] : [p[0] + x, p[1], p[2]]; };
  g.mat = MAT.crest;
  for (const s of [-1, 1]) { const b = g.count; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n, v = j / m, env = Math.pow(Math.sin(sat(t * 1.02 + 0.03) * Math.PI), 0.35), jag = d > 0.3 ? 0.0016 * Math.sin(i * 2.7) * v : 0, h = v * H * env + jag; g.vert(side(t, h, s * W * 0.5 * (0.75 + 0.7 * Math.sin(v * 2.6)) * (1 - 0.75 * v * v * v)), t * 0.55, v * H, { sway: v * v * 0.55, ao: 0.55 + 0.45 * v, dye: o.dye ?? 0 }); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j; s * (o.along ? -1 : 1) > 0 ? g.quad(a, a + m + 1, a + m + 2, a + 1) : g.quad(a, a + 1, a + m + 2, a + m + 1); } }
  { const b = g.count; for (let i = 0; i <= n; i++) { const t = i / n, env = Math.pow(Math.sin(sat(t * 1.02 + 0.03) * Math.PI), 0.35), h = H * env + (d > 0.3 ? 0.0016 * Math.sin(i * 2.7) : 0); for (const x of [-1, 1]) g.vert(side(t, h, x * W * 0.14), t * 0.55, H, { sway: 0.55, dye: o.dye ?? 0 }); } for (let i = 0; i < n; i++) { const a = b + i * 2; g.quad(a, a + 1, a + 3, a + 2); } }
  if (d > 0.3) { // hairs standing out of it, no two the same length
    const N = d > 0.6 ? 320 : 90; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, r1 = Math.sin(i * 91.7) * 0.5 + 0.5, r2 = Math.sin(i * 47.3 + 1) * 0.5 + 0.5, env = Math.pow(Math.sin(sat(t * 1.02 + 0.03) * Math.PI), 0.35), h0 = H * env * (0.45 + 0.3 * r2), h1 = H * env * (1.0 + 0.09 * r1), x0 = (r2 - 0.5) * W * 0.5, x1 = (r1 - 0.5) * W * 0.8, dt = (r1 - 0.5) * 0.030, w = d > 0.6 ? 0.0035 : 0.009, b = g.vert(side(t - w, h0, x0), t * 0.55, 0.3 * H, { sway: 0.3, ao: 0.75 + 0.25 * r1, dye: o.dye ?? 0 }); g.vert(side(t + w, h0, x0), t * 0.55 + 0.004, 0.3 * H, { sway: 0.3, ao: 0.75 + 0.25 * r1, dye: o.dye ?? 0 }); g.vert(side(sat(t + dt), h1, x1), t * 0.55 + 0.002, H, { sway: 0.7, ao: 1, dye: o.dye ?? 0 }); g.tri(b, b + 1, b + 2); } }
  // the holder
  g.mat = MAT.bronze; const box = o.box ?? 0.012, path = Array.from({ length: n + 1 }, (_, i) => at(i / n, -0.006)); g.loft(path.map((p, i) => { const q = at(i / n, box - 0.006); const x = W * 0.62; return o.along ? [[p[0], p[1], p[2] - x], [q[0], q[1], q[2] - x * 0.8], [q[0], q[1], q[2] + x * 0.8], [p[0], p[1], p[2] + x]] as V3[] : [[p[0] - x, p[1], p[2]], [q[0] - x * 0.8, q[1], q[2]], [q[0] + x * 0.8, q[1], q[2]], [p[0] + x, p[1], p[2]]] as V3[]; }), { capA: true, capB: true, wear: 0.6 });
  if (stem > 0.02) for (const t of [0.12, 0.34, 0.56]) { const a = at(t, -0.004), b = at(t, -stem - 0.004); g.tube([b, a], 0.0055, 6, { wear: 0.6 }); }
  return fin(g);
}
/** A single long tail of hair from the crown. */
export function horsetail(d: number, top: V3, o: { len?: number; back?: number; dye?: number } = {}): Geo {
  const g = new Geo(), L0 = o.len ?? 0.46, hi = d > 0.6, n = hi ? 16 : d > 0.2 ? 11 : 6, k = hi ? 15 : d > 0.2 ? 8 : 3, E = hi ? 6 : 5; g.mat = MAT.crest;
  for (let q = 0; q < k; q++) { /* locks of it, each going its own way a little: bound at the root, full at the shoulder, thin at the ends */
    const h1 = Math.sin(q * 91.7 + 2) * 0.5 + 0.5, h2 = Math.sin(q * 47.3 + 5) * 0.5 + 0.5, h3 = Math.sin(q * 23.1 + 1) * 0.5 + 0.5, a = (q * 2.39996) % 6.2832, e = Math.sqrt((q + 0.5) / k), L = L0 * (0.72 + 0.34 * h1), rings: V3[][] = [], sw: number[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, full = 0.35 + 0.65 * smooth(t * 2.4) - 0.42 * smooth((t - 0.55) / 0.45), wav = Math.sin(t * (5 + 3 * h2) + q) * 0.007 * t, z = -Math.sin(Math.min(1, t * 2.2) * 1.57) * (o.back ?? 0.13) - t * (0.02 + 0.03 * h3) + Math.cos(a) * e * 0.030 * full, y = 0.035 * Math.sin(Math.min(1, t * 3.2) * 2.6) - t * t * L * 1.05, x = Math.sin(a) * e * 0.043 * full + wav, r = (hi ? 0.0125 : d > 0.2 ? 0.0175 : 0.027) * (0.6 + 0.6 * smooth(t * 3)) * (1 - 0.86 * smooth((t - 0.42) / 0.58)), c: V3 = [top[0] + x, top[1] + y, top[2] + z]; rings.push(Array.from({ length: E }, (_, m) => { const b = (m / E) * 6.2832 + q; return [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r * 0.5, c[2] + Math.sin(b) * r * 0.85] as V3; })); sw.push(t); }
    const b0 = g.count; g.loft(rings, { capB: true, uv: (j, m) => [m / E * 0.12 + q * 0.05, (j / n) * L], dye: o.dye ?? 0 }); const deep = 0.55 + 0.45 * e; for (let i = b0; i < g.count; i++) { const j = Math.min(n, Math.floor((i - b0) / (E + 1))); g.c[i * 4 + 2] = sw[j] * sw[j] * 0.95; g.c[i * 4] = (0.62 + 0.38 * sw[j]) * deep * (0.82 + 0.18 * h2); } }
  return fin(g);
}
const cheeks = (d: number, f: (a: number, s: number) => V3, mat: number, o: { front?: number; back?: number; low?: number } = {}): Geo => shellOf((a, s) => mad(f(a, s), norm(sub(f(a, s), [0, f(a, s)[1], C[2]])), 0.004), d, (p, a) => {
  const x = Math.abs(a), y = p[1], t = sat((1.70 - y) / 0.14), fr = (o.front ?? 0.62) + 0.20 * Math.sin(t * 3.1), bk = lerp(o.back ?? 1.62, 1.02, t * t); return Math.min((x - fr) * 0.08, (bk - x) * 0.08, y - (o.low ?? 1.556) - 0.10 * Math.max(0, x - 0.95), 1.722 - y);
}, { mat, s0: 0.42, s1: 1, nu: 96, nv: 30, rim: 0.0030, th: 0.0025 });

const eyes = (p: V3, w = 0.034, h = 0.0155, y0 = 1.678, tilt = 0.20) => { const x = Math.abs(p[0]) - 0.037, y = p[1] - y0 - x * tilt; return Math.hypot(x / w, y / h) - 1; };

/** The closed helm: nothing of the man but eyes and mouth. */
export function corinthian(d: number, o: { mat?: number } = {}): Geo {
  const f = surf({ ax: 0.100, ay: 0.126, azF: 0.121, azB: 0.121, drop: 0.165, jaw: 0.20, flareB: 0.030 }), m = o.mat ?? MAT.bronze;
  return fin(shellOf(f, d, (p, a) => {
    const front = Math.abs(a) < 1.3; let k = 1;
    if (front) { const slit = Math.max(Math.abs(p[0]) - (0.0125 + 0.10 * Math.max(0, 1.62 - p[1])), p[1] - 1.660), e = eyes(p) * 0.016, open = Math.min(e, slit), nose = Math.max(Math.abs(p[0]) - 0.0078 - 0.02 * Math.max(0, p[1] - 1.66), 1.628 - p[1]); k = Math.min(k, Math.max(open, -nose)); }
    const x = Math.abs(a), low = x < 1.25 ? 1.540 + 0.030 * smooth(x / 1.25) * 0.6 + 0.012 * sat(1 - x / 0.18) : lerp(1.560, 1.578, smooth((x - 1.25) / 0.5)) - 0.018 * smooth((x - 2.1) / 0.8); const notch = 0.030 * Math.exp(-(((x - 1.42) / 0.13) ** 2));
    return Math.min(k, p[1] - low - notch);
  }, { mat: m, bump: (a, s, p) => { const x = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI), br = Math.exp(-(((p[1] - 1.705 - 0.010 * Math.cos(x * 3)) / 0.0075) ** 2)) * smooth((1.35 - x) / 0.35), ridge = Math.exp(-((p[0] / 0.007) ** 2)) * sat((p[1] - 1.63) * 14) * (x < 1 ? 1 : 0); return 0.0055 * br + 0.006 * ridge; }, ao: (a, s) => 1 - 0.0 * s * a }));
}
/** Open-faced helm with brow band, hinged cheeks and neck guard: the Trojan pattern. */
export function openHelm(d: number, o: { mat?: number; cheek?: boolean; tall?: number; brim?: boolean } = {}): Geo {
  const m = o.mat ?? MAT.bronze, sh: Shape = { ax: 0.099, ay: 0.128, azF: 0.121, azB: 0.120, drop: 0.150, jaw: 0.10, flareB: 0.040, cone: o.tall ?? 0, coneP: 1.3 }, f = surf(sh);
  const g = shellOf(f, d, (p, a) => { const x = Math.abs(a), low = x < 1.15 ? 1.712 + 0.010 * Math.cos(x * 2.4) - 0.006 * sat(1 - x / 0.12) : lerp(1.700, 1.575, smooth((x - 1.15) / 0.55)); return p[1] - low; }, { mat: m, bump: (a, s, p) => { const x = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return 0.0045 * Math.exp(-(((p[1] - 1.735) / 0.006) ** 2)) * smooth((1.9 - x) / 0.4) + 0.0030 * Math.exp(-(((((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / 0.05) ** 2)) * sat((p[1] - 1.72) * 10); } });
  if (o.cheek !== false) g.add(cheeks(d, f, m)); if (o.brim) { const b = shellOf((a, s) => { const q = f(a, 0.5 - 0.02), k = (s - 0.4) / 0.2; return [q[0] * (1 + k * 0.12), 1.715 - k * 0.012, C[2] + (q[2] - C[2]) * (1 + k * 0.20)]; }, d, (_, a) => (1.05 - Math.abs(a)) * 0.1, { mat: m, s0: 0.4, s1: 0.6, nv: 5, th: 0.003 }); g.add(b); }
  return fin(g);
}
/** Tall cone with a rolled brim. */
export function conical(d: number, o: { mat?: number; cheek?: boolean; h?: number; bands?: boolean } = {}): Geo {
  const m = o.mat ?? MAT.bronze, f = surf({ ax: 0.099, ay: 0.105, azF: 0.121, azB: 0.119, drop: 0.140, cone: o.h ?? 0.115, coneP: 1.15, jaw: 0.10 });
  const g = shellOf(f, d, (p) => p[1] - 1.698, { mat: m, rim: 0.0055, bump: o.bands ? (a, s) => 0.0025 * Math.max(0, Math.sin(s * 40)) : undefined }); if (o.cheek !== false) g.add(cheeks(d, f, m)); g.mat = MAT.bronze; g.sphere([0, C[1] + 0.105 + (o.h ?? 0.115) + 0.008, C[2]], 0.011, 10, 7, { wear: 0.8 }); return fin(g);
}
/** Rows of split tusks sewn on a leather cap: an heirloom, already old at Troy. */
export function boarsTusk(d: number): Geo {
  const f = surf({ ax: 0.094, ay: 0.130, azF: 0.116, azB: 0.114, drop: 0.150, cone: 0.035, coneP: 1.4, jaw: 0.08 }), g = shellOf(f, d, (p, a) => p[1] - (Math.abs(a) < 1.2 ? 1.706 : 1.650), { mat: MAT.leather, th: 0.003 });
  if (d < 0.3) { g.tm.fill(MAT.ivory); g.add(cheeks(d, f, MAT.ivory)); return fin(g); }
  const rows = 5; for (let r = 0; r < rows; r++) { const s0 = lerp(0.12, 0.415, r / (rows - 1)), n = Math.round(lerp(13, 34, Math.pow(r / (rows - 1), 0.8))), flip = r % 2 ? 1 : -1; for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * 6.2832, w = (3.1416 / n) * 0.96, rings: V3[][] = []; for (let j = 0; j <= 4; j++) { const t = j / 4, s = s0 + t * 0.088, bend = flip * 0.34 * w * Math.sin(t * 3.14), wd = w * (0.99 - 0.30 * Math.pow(Math.abs(t - 0.5) * 2, 3) * 0.6), h = 0.0022 + 0.0020 * Math.sin(t * 3.14 * 0.9 + 0.2) + 0.0006 * Math.sin(i * 7.3 + r), c0 = f(a + bend - wd, s), c1 = f(a + bend, s), c2 = f(a + bend + wd, s), nn = norm(sub(c1, [0, C[1] - 0.02, C[2]])); rings.push([mad(c0, nn, 0.001), mad(mix3(c0, c1, 0.5), nn, h), mad(c1, nn, h * 1.35), mad(mix3(c1, c2, 0.5), nn, h), mad(c2, nn, 0.001)]); } const b = g.count; g.mat = MAT.ivory; rings.forEach((q, j) => q.forEach((p, k) => g.vert(p, k * 0.004, j * 0.012, { ao: k === 0 || k === 4 ? 0.35 : 1 }))); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { const v = b + j * 5 + k; g.quad(v, v + 5, v + 6, v + 1); } } if (d > 0.5) { // the thread that holds each row down
      g.mat = MAT.cord; const s = s0 + 0.010, q = 48; g.tube(Array.from({ length: q }, (_, i): V3 => { const a = (i / q) * 6.2832, p = f(a, s), nn = norm(sub(p, [0, C[1] - 0.02, C[2]])); return mad(p, nn, 0.0048 + 0.0010 * Math.sin(i * 2.6)); }), 0.0011, 4, { closed: true, wear: 0.5 }); } }
  g.add(cheeks(d, f, MAT.leather)); g.mat = MAT.bronze; g.lathe([[0.022, 0], [0.017, 0.012], [0.007, 0.022], [0.009, 0.032], [0.001, 0.038]], 14, { wear: 0.8, center: [0, C[1] + 0.155, C[2]] }); return fin(g);
}
/** Soft cap with its peak folded forward. */
export function phrygian(d: number, o: { mat?: number; dye?: number; flaps?: boolean } = {}): Geo {
  const f0 = surf({ ax: 0.093, ay: 0.115, azF: 0.115, azB: 0.114, drop: 0.150, cone: 0.105, coneP: 1.05, jaw: 0.04 }), f = (a: number, s: number): V3 => { const p = f0(a, s), k = smooth((p[1] - 1.775) / 0.13); return [p[0], p[1] - 0.035 * k * k, p[2] + 0.075 * k * k]; }, m = o.mat ?? MAT.wool;
  const g = shellOf(f, d, (p, a) => { const x = Math.abs(a); return p[1] - (x < 1.0 ? 1.722 : o.flaps === false ? 1.680 : lerp(1.715, 1.575, smooth((x - 1.0) / 0.35)) + 0.030 * smooth((x - 1.6) / 0.5)); }, { mat: m, rim: 0.004, rimMat: m, th: 0.004, dye: o.dye ?? 0, bump: (a, s) => 0.003 * Math.sin(a * 5) * sat(1 - s * 1.6) }); return fin(g);
}
export function feltCap(d: number, o: { mat?: number; dye?: number } = {}): Geo { const f = surf({ ax: 0.092, ay: 0.118, azF: 0.114, azB: 0.112, drop: 0.14, cone: 0.05 }); return fin(shellOf(f, d, (p, a) => p[1] - (1.722 - 0.030 * smooth((Math.abs(a) - 0.8) / 0.8)), { mat: o.mat ?? MAT.leather, rim: 0.0045, rimMat: o.mat ?? MAT.leather, dye: o.dye ?? 0 })); }
/** Head ring for princes, priestesses and winners. */
export function diadem(fit: Fit, d: number, o: { mat?: number; leaves?: boolean; tall?: number; band?: boolean } = {}): Geo {
  const g = new Geo(), n = Math.max(14, Math.round(40 * d)), y0 = 1.728, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, dd: V3 = [Math.sin(a), 0.10 * -Math.cos(a), Math.cos(a)], c: V3 = [0, y0, 0.056]; return mad(c, dd, fit.radius(c, norm(dd)) + (o.band ? 0.006 + 0.006 * smooth(0.35 - Math.cos(a)) : 0.009) /* close on the brow, over the hair behind */); });
  g.mat = o.mat ?? MAT.gold; if (o.band) { g.grid(n, 3, (u, v) => { const p = ring[Math.round(u * n) % n], q = norm(sub(p, [0, p[1], 0.056])); const k = Math.round(v * 3); return { p: add(mad(p, q, k === 0 || k === 3 ? -0.004 : 0.0005), [0, [-0.013, -0.011, 0.011, 0.013][k], 0]), uv: [u * 0.6, v * 0.026], wear: 0.3, dye: 1 }; }); }
  else { g.tube(ring, 0.0042, 6, { closed: true, wear: 0.8 }); g.tube(ring.map((p) => add(p, [0, 0.008, 0])), 0.0026, 5, { closed: true, wear: 0.8 }); }
  if (o.tall) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, h = o.tall * (0.35 + 0.65 * sat(Math.cos(a) * 1.1)); const p = ring[i], q = ring[(i + 1) % n], b = g.vert(p, 0, 0, { wear: 0.4 }); g.vert(q, 0.02, 0, { wear: 0.4 }); g.vert(add(mul(add(p, q), 0.5), [0, h, 0]), 0.01, h, { wear: 0.8 }); g.tri(b, b + 1, b + 2); }
  if (o.leaves && d > 0.3) for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, a = s * (0.10 + (i >> 1) * 0.185), k = Math.round(((a + 6.2832) % 6.2832) / 6.2832 * n) % n, p = ring[k], out = norm(sub(p, [0, p[1], 0.056])), al = norm(cross([0, 1, 0], out)), dr = norm(add(add(mul(al, -s), mul(out, 0.35)), [0, 0.45 * (i % 3 - 0.6), 0])), w = norm(cross(dr, out)), b = g.vert(p, 0, 0, { wear: 0.2 }); g.vert(mad(mad(p, dr, 0.018), w, 0.0065), 0.005, 0.02, { wear: 0.6 }); g.vert(mad(mad(p, dr, 0.020), out, 0.003), 0, 0.02, { wear: 0.9 }); g.vert(mad(mad(p, dr, 0.018), w, -0.0065), -0.005, 0.02, { wear: 0.6 }); g.vert(mad(p, dr, 0.040), 0, 0.04, { wear: 0.6 }); g.quad(b, b + 1, b + 4, b + 2); g.quad(b, b + 2, b + 4, b + 3); }
  return fin(g);
}
export const CROWN: V3 = [0, C[1] + 0.225, C[2]];

/** Layers of scalp or beard for the shell hair shader. */
export function hairShells(fit: Fit, which: 'scalp' | 'beard' | 'both', layers: number, lod: 0 | 1): THREE.BufferGeometry {
  const gpu = fit.gpu, ix = gpu.index[lod], pa = gpu.attrs.paintA.array as Uint8Array, T: number[] = [], ch = which === 'scalp' ? [1] : which === 'beard' ? [2] : [1, 2], id = gpu.ident;
  for (let i = 0; i < ix.length; i += 3) { if (id[ix[i] * 4] !== SEG.head || id[ix[i] * 4 + 2] & 7) continue; if (ch.some((c) => Math.max(pa[ix[i] * 4 + c], pa[ix[i + 1] * 4 + c], pa[ix[i + 2] * 4 + c]) > 40)) T.push(ix[i], ix[i + 1], ix[i + 2]); }
  // gl_VertexID must stay the skin vertex, so layers are drawn as separate index ranges over a repeated layer attribute: fold the layer into the id instead
  const used = [...new Set(T)], at = new Map(used.map((v, i) => [v, i])), n = used.length, g = new THREE.BufferGeometry();
  const sh = new Float32Array(n * layers), vid = new Float32Array(n * layers), si = new Uint8Array(n * layers * 4), sw = new Uint8Array(n * layers * 4), idn = new Uint8Array(n * layers * 4), pA = new Uint8Array(n * layers * 4), I = new Uint32Array(T.length * layers);
  for (let l = 0; l < layers; l++) { for (let i = 0; i < n; i++) { const o = l * n + i, v = used[i]; sh[o] = l / Math.max(1, layers - 1); vid[o] = v; for (let c = 0; c < 4; c++) { si[o * 4 + c] = gpu.skinIndex[v * 4 + c]; sw[o * 4 + c] = gpu.skinWeight[v * 4 + c]; idn[o * 4 + c] = id[v * 4 + c]; pA[o * 4 + c] = pa[v * 4 + c]; } } for (let k = 0; k < T.length; k++) I[l * T.length + k] = l * n + at.get(T[k])!; }
  const A = (k: string, a: THREE.TypedArray, s: number, nm = false, int = false) => { const b = new THREE.BufferAttribute(a, s, nm); if (int) b.gpuType = THREE.IntType; g.setAttribute(k, b); };
  A('aShell', sh, 1); A('aVid', vid, 1); A('skinIndex', si, 4, false, true); A('skinWeight', sw, 4, true); A('ident', idn, 4, false, true); A('paintA', pA, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

/** A lock as a ribbon that lies on the head, bowed a little across; the shader combs it into hairs and lets them run out at the edges and the tip. */
function ribbon(g: Geo, path: V3[], w: number, c0: V3, k: number) {
  const m = path.length, rows: number[][] = []; let L = k; for (let i = 0; i < m; i++) {
    const p = path[i], t = norm(sub(path[Math.min(m - 1, i + 1)], path[Math.max(0, i - 1)])), out = norm(sub(p, [c0[0], Math.min(c0[1], p[1] + 0.02), c0[2] - 0.03])), s = norm(cross(t, out)), n = cross(s, t), q = i / (m - 1), W = w * (0.40 + 0.60 * smooth(q * 3.4)) * (1 - 0.86 * smooth((q - 0.45) / 0.55)); if (i) L += Math.hypot(...sub(p, path[i - 1]));
    rows.push([-1, 0, 1].map((x) => g.vert(mad(mad(p, s, x * W), n, (1 - x * x) * W * 0.30), (x * 0.5 + 0.5) * 0.02 + k * 0.06, L, { ao: 0.9, wear: i ? Math.abs(x) : 1.15 })));
  }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < 2; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], e = rows[i + 1][j]; g.quad(a, b, c, e); }
}
/** Long hair as falling locks. style: 'warrior' loose to the shoulder, 'kouros' beaded, 'woman' long, 'short' cropped waves, 'beard' for elders */
export function locks(fit: Fit, d: number, o: { len?: number; beads?: boolean; n?: number; from?: number; curl?: number; r?: number; tie?: boolean; fringe?: boolean } = {}): Geo {
  const g = new Geo(), N = Math.round((o.n ?? 110) * (d > 0.6 ? (o.beads ? 2 : 2.2) : d > 0.3 ? 0.7 : 0.28)), L = o.len ?? 0.30, seg = d > 0.6 ? 8 : 5, R = (o.r ?? 0.0095) * (d > 0.6 ? (o.beads ? 0.74 : 1.02) : d > 0.3 ? 1.3 : 2.1), sides = 3, c0: V3 = [0, 1.69, 0.045]; g.mat = MAT.locks;
  let s1 = 7; const rnd = () => { s1 = (s1 * 16807) % 2147483647; return s1 / 2147483647; };
  for (let i = 0; i < N; i++) {
    // even spread over the scalp, hairline to nape
    const k = (i + 0.5) / N, a = i * 2.39996, ph = Math.acos(1 - k * 1.25), dir: V3 = [Math.sin(ph) * Math.sin(a), Math.cos(ph), Math.sin(ph) * Math.cos(a)], face = dir[2] > 0.12 && dir[1] < 0.62; if (face && !(o.fringe && dir[1] > 0.45)) continue; if (dir[2] > 0.05 && dir[1] < 0.35) continue;
    const root = mad(c0, dir, fit.radius(c0, dir) - 0.002), part = Math.sign(root[0] || 1), len = L * (0.80 + 0.35 * rnd()) * (dir[1] > 0.5 ? 1.12 : 1), pts: V3[] = [root]; let p = mad(root, dir, 0.012), back = smooth(0.5 - dir[2] * 1.6), v = norm([dir[0] * lerp(0.8, 0.45, back) + part * 0.35 * (1 - back) + (rnd() - 0.5) * 0.22, dir[1] * 0.4 - 0.1, dir[2] * 0.6 - 0.55]); if (o.tie) v = norm([dir[0] * 0.22 + (rnd() - 0.5) * 0.1, dir[1] * 0.25 - 0.12, -0.9]); const step = len / seg, cz = (rnd() - 0.5) * 2, w0 = rnd() * 6.28, curly = (o.curl ?? 0) > 1.5 && d > 0.3, ring = 0.0036 + 0.0030 * rnd();
    for (let j = 0; j < seg; j++) { v = norm([v[0] * 0.75, v[1] * 0.75 - 0.42, v[2] * 0.75 - 0.03]); p = mad(p, v, step); const h = fit.bvh.near(p[0], p[1], p[2], 0.2); if (h.tri >= 0) { const q = fit.touch(p, fit.bvh), below = dot(sub(p, q.p), q.n), min = 0.010 + 0.010 * rnd() * (j / seg) + (d < 0.6 ? 0.006 : 0); if (below < min) { p = mad(q.p, q.n, min); if (p[1] < 1.50 && Math.abs(p[0]) > 0.055) { v = norm([v[0] * 0.2 - Math.sign(p[0]) * 0.25, v[1], v[2] * 0.4 + (p[2] > 0.03 ? 0.35 : -0.35)]); p[0] *= 0.94; } } } const cu = curly ? ring * Math.min(1, 0.4 + j * 0.3) : (o.curl ?? 0.5) * 0.010 * (0.4 + 0.9 * rnd()); pts.push([p[0] + Math.sin(j * 1.9 + w0) * cu, p[1], p[2] + Math.cos(j * 1.7 + w0) * cu * 0.7 + cz * 0.002]); }
    if (o.tie) for (let j = 2; j < pts.length; j++) { const t = smooth((j - 1) / 3), tz = -0.085 - 0.02 * Math.sin(j), ty = 1.60 - (j - 2) * step * 0.95; pts[j] = mix3(pts[j], [pts[j][0] * 0.16, Math.min(pts[j][1], ty), tz - 0.01 * rnd()], t); }
    const b = g.count, path = d > 0.6 && !o.beads ? spline(pts, false, step * 0.62) : pts, thin = 0.65 + 0.6 * rnd(); if (d > 0.6 && !o.beads) { const kids = 4, spread = R * (curly ? 0.55 : 1.05), w1 = rnd() * 6.28; for (let e = 0; e < kids; e++) { const f = rnd(), ea = w1 + e / kids * 6.28 + rnd(), wild = rnd() < 0.12 ? 0.011 : 0.0025, wx = (rnd() - 0.5) * wild, wz = (rnd() - 0.5) * wild, wy = rnd() * 0.10; const m = path.length - 1, sub1 = path.map((q, j): V3 => { const t = j / m, r = spread * (1 - 0.72 * smooth(t * 1.15)) * (e ? 1 : 0.2), tw = ea + t * 2.2, lift = Math.min(1, t * 5); return [q[0] + Math.cos(tw) * r + wx * t * t * 2, q[1] + Math.sin(tw * 1.3) * r * 0.35 * lift + wy * R * t, q[2] + Math.sin(tw) * r * 0.9 + wz * t * t * 2]; }).filter((_, j) => curly || j === m || j % 2 === 0 || j < 3); ribbon(g, sub1, R * (0.26 + 0.52 * f * f), c0, rnd()); } } else g.tube(path, (q) => { const t = q / (path.length - 1); return R * thin * (0.70 + 0.45 * Math.sin(Math.min(1, t * 1.6 + 0.2) * 3)) * (1 - 0.8 * sat((t - 0.72) / 0.28)) * (o.beads ? 0.72 + 0.40 * Math.abs(Math.sin(t * 13)) : 1); }, sides, { flat: o.beads ? 0.7 : 0.34, ao: 0.9 });
    const shade = 0.84 + 0.16 * rnd(), top = root[1], bottom = path[path.length - 1][1]; for (let q = b; q < g.count; q++) { const t = sat((top - g.p[q * 3 + 1]) / Math.max(0.05, top - bottom)); g.c[q * 4] = shade * (0.78 + 0.22 * t); g.c[q * 4 + 2] = t * t * 0.42; const y = g.p[q * 3 + 1], h = smooth((y - 1.475) / 0.10); setWeights(g, q, [[B.head, h], [B.neck, (1 - h) * 0.45], [B.spine3, (1 - h) * 0.55]]); }
  }
  g.ts.fill(SEG.head); return g;
}
/** Something heavy on the left shoulder, held there by the hand. */
export function load(d: number, kind: 'jar' | 'sack' | 'wood'): Geo {
  const g = new Geo(), hi = d > 0.6, c: V3 = [kind === 'wood' ? 0.222 : 0.250, kind === 'wood' ? 1.635 : 1.632, -0.10], nu = hi ? 32 : d > 0.25 ? 20 : 10, nv = hi ? 24 : d > 0.25 ? 16 : 8;
  if (kind === 'wood') { g.mat = MAT.wood; for (let i = 0; i < (hi ? 11 : 5); i++) { const a = i * 2.4, r = 0.026 * Math.sqrt(i), x = c[0] + Math.cos(a) * r, y = c[1] - 0.02 + Math.sin(a) * r, l = 0.40 + 0.05 * Math.sin(i * 7); g.tube([[x, y, c[2] - l], [x + 0.008 * Math.sin(i * 3), y + 0.006, c[2]], [x, y - 0.012, c[2] + l * 0.9]], hi ? 0.016 : 0.026, hi ? 6 : 4, { ao: 0.85, wear: 0.4 }); } g.mat = MAT.cord; for (const z of [-0.2, 0.2]) g.tube(Array.from({ length: 12 }, (_, j): V3 => [c[0] + Math.cos(j / 12 * 6.283) * 0.098, c[1] - 0.02 + Math.sin(j / 12 * 6.283) * 0.098, c[2] + z]), 0.006, 4, { closed: true }); }
  else { const jar = kind === 'jar', L = jar ? 0.27 : 0.30, POT = [[0, 0.004], [0.015, 0.046], [0.05, 0.050], [0.08, 0.044], [0.18, 0.078], [0.32, 0.112], [0.48, 0.130], [0.62, 0.124], [0.73, 0.090], [0.81, 0.054], [0.88, 0.045], [0.95, 0.052], [0.975, 0.066], [1, 0.068]], prof = (t: number) => (jar ? (() => { let i = 0; while (i < POT.length - 2 && POT[i + 1][0] < t) i++; const k = sat((t - POT[i][0]) / (POT[i + 1][0] - POT[i][0])), s = t > 0.1 && t < 0.93 ? smooth(k) * 0.35 + k * 0.65 : k; return lerp(POT[i][1], POT[i + 1][1], s); })() : 0.115 * Math.pow(Math.sin((0.04 + 0.92 * t) * Math.PI), 0.55)); g.mat = jar ? MAT.clay : MAT.linen;
    g.grid(nu, nv, (u, v) => { const a = u * 6.2832, r = Math.max(0.004, prof(v)) * (jar ? 1 : 1 + 0.10 * Math.sin(a * 3 + v * 9) * Math.sin(v * 3.1)), sag = jar ? 0 : 0.045 * Math.cos((v - 0.5) * 3.1); return { p: [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * (jar ? 1 : 0.82) - (jar ? 0 : 0.045 - sag), c[2] + (v - 0.5) * 2 * L], uv: [u * 0.7, v * 0.6], ao: jar ? 1 : 0.8 + 0.2 * Math.sin(a * 3 + v * 9), dye: 0 }; });
    if (jar) { /* the dark inside, down to the water */ g.grid(nu, 3, (u, v) => { const a = -u * 6.2832, r = [0.066, 0.050, 0.043, 0.002][Math.round(v * 3)]; return { p: [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + L - [0, 0.012, 0.06, 0.075][Math.round(v * 3)]], uv: [u * 0.4, v * 0.1], ao: [0.9, 0.5, 0.16, 0.08][Math.round(v * 3)] }; }); }
    if (jar) for (const s of [-1, 1]) g.tube([[c[0] + s * 0.05, c[1], c[2] + 0.23], [c[0] + s * 0.105, c[1], c[2] + 0.19], [c[0] + s * 0.112, c[1], c[2] + 0.10], [c[0] + s * 0.09, c[1], c[2] + 0.03]], 0.011, 5, {}); else { g.mat = MAT.cord; g.tube(Array.from({ length: 10 }, (_, j): V3 => [c[0] + Math.cos(j / 10 * 6.283) * 0.05, c[1] - 0.03 + Math.sin(j / 10 * 6.283) * 0.045, c[2] + 0.268]), 0.007, 4, { closed: true }); } }
  { const ca = Math.cos(0.30), sa = Math.sin(0.30); for (let q = 0; q < g.count; q++) { const x = g.p[q * 3] - c[0], z = g.p[q * 3 + 2] - c[2]; g.p[q * 3] = c[0] + x * ca + z * sa; g.p[q * 3 + 2] = c[2] - x * sa + z * ca; } } // it points a little outward, clear of the face
  for (let q = 0; q < g.count; q++) setWeights(g, q, [[B.spine3, 0.75], [B.clavL, 0.25]]); g.ts.fill(SEG.chest); return g;
}
/** A woman's hair: parted in the middle, drawn back in waves over the ears, and knotted at the nape. tail lets it fall from the knot instead. */
export function coif(fit: Fit, d: number, o: { tail?: number; loose?: number } = {}): Geo {
  const g = new Geo(), hi = d > 0.6, mid = d > 0.3, n = hi ? 62 : mid ? 18 : 7, c: V3 = [0, 1.69, 0.045], m = hi ? 15 : mid ? 8 : 5, knot: V3 = [0, 1.652, -0.064]; g.mat = MAT.locks; let s1 = 23; const rnd = () => { s1 = (s1 * 16807) % 2147483647; return s1 / 2147483647; };
  const shade = (b: number, k: number, dye = 0) => { for (let q = b; q < g.count; q++) { g.c[q * 4] = k; g.c[q * 4 + 2] = dye; } }, on = (q: V3, lift: number): V3 => { const e = norm(q); return mad(c, e, fit.radius(c, e) + lift); };
  for (const s of [-1, 1]) for (let layer = 0; layer < (mid ? 2 : 1); layer++) for (let i = 0; i < n; i++) {
    const u = (i + (layer ? 0.5 : 0) + rnd() * 0.3) / n, th = lerp(1.13, -1.05, u), a: V3 = [s * 0.015, Math.cos(th), Math.sin(th)], low = 1 - u, b1: V3 = [s * (0.80 + 0.1 * low), lerp(0.62, 0.60, low), lerp(-0.45, 0.70, low)], b2: V3 = [s * lerp(0.55, 1.05, low), lerp(-0.05, -0.02, low) - 0.10 * low, lerp(-0.85, 0.02, low)], e: V3 = [s * 0.10, -0.26 - 0.10 * low, -1], tress = Math.floor(u * 9), ph = tress * 1.7 + (u * 9 - tress) * 0.5 + rnd() * 0.25, bed = 0.0035 * (1 - (2 * (u * 9 - tress) - 1) ** 2), w = 0.0026 + 0.0012 * rnd(), pts: V3[] = [];
    for (let j = 0; j <= m; j++) { const t = j / m, k = 1 - t, q: V3 = [0, 1, 2].map((x) => k * k * k * a[x] + 3 * k * k * t * b1[x] + 3 * k * t * t * b2[x] + t * t * t * e[x]) as V3, wave = Math.sin(t * 8.5 + ph) * w * Math.sin(Math.min(1, t * 2.2) * 1.57) * (1 - t * 0.6); const lie = lerp(0.30, 1, smooth(u / 0.30)), hug = lerp(0.10, 1, smooth(u / 0.17)); /* flat where it leaves the brow, fuller behind */ pts.push(add(on(q, (0.005 + (layer ? 0 : 0.0035 + bed)) * (0.55 + 0.45 * lie) * hug + 0.010 * lie * hug * Math.sin(t * Math.PI) * (0.6 + 0.4 * low) + wave * 0.8), [0, wave * 1.4, 0])); }
    const b = g.count, R = lerp(0.42, 1, smooth(u / 0.17)) * (hi ? 0.0046 * (0.75 + 0.5 * rnd()) : mid ? 0.0098 : 0.02); g.tube(pts, (q) => R * (0.55 + 0.6 * Math.sin((0.12 + 0.80 * q / m) * Math.PI)), hi ? 5 : 4, { flat: 0.45, ao: 0.9 }); shade(b, (layer ? 0.45 : 0.68 + 60 * bed) + 0.14 * rnd());
  }
  // along the brow and temples the hair starts from the skin: fine short strands, combed back until they lie on the first of the waves
  if (mid) { const pa = fit.gpu.attrs.paintA.array as Uint8Array, id = fit.gpu.ident, V: [V3, number][] = []; for (let v = 0; v < fit.n; v++) if (id[v * 4] === SEG.head && fit.P[v * 3 + 1] > 1.60) V.push([norm(sub([fit.P[v * 3], fit.P[v * 3 + 1], fit.P[v * 3 + 2]], c)), pa[v * 4 + 1] / 255]);
    const den = (e: V3) => { let a = 0, w = 0; for (const [q, k] of V) { const x = 1 - dot(q, e); if (x < 0.006) { const y = 0.0065 - x; a += k * y * y; w += y * y; } } return w ? a / w : 0; }, N = hi ? 150 : 26, dir = (az: number, el: number, s: number): V3 => [s * Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], EL = Array.from({ length: 25 }, (_, i) => { const az = (i / 24) * 1.75; let el = 1.25; while (el > -0.5 && den(dir(az, el, 1)) > 0.30) el -= 0.05; return el; });
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const u = (i + rnd()) / N, az = u * 1.72, x = u * 1.72 / 1.75 * 24, k = Math.floor(x), el = lerp(EL[k], EL[Math.min(24, k + 1)], x - k) + (rnd() - 0.65) * 0.05, e0 = dir(az, el, s), side = smooth((az - 0.7) / 0.7), to = norm([s * lerp(0.80, 0.45, side), lerp(0.72, 0.05, side), lerp(0.10, -1, side)]), len = (0.40 + 0.35 * rnd()) * (i % 3 ? 1 : 0.6), m2 = hi ? 6 : 3, wob = rnd() * 6, pts: V3[] = [];
      const ax2 = norm(cross(e0, to)), full = Math.acos(clamp(dot(e0, to), -1, 1)), L = Math.min(len, full * 0.9), per = cross(ax2, e0); for (let j = 0; j <= m2; j++) { const t = j / m2, a = L * t; pts.push(on([e0[0] * Math.cos(a) + per[0] * Math.sin(a), e0[1] * Math.cos(a) + per[1] * Math.sin(a) + 0.012 * Math.sin(t * 5 + wob) * t, e0[2] * Math.cos(a) + per[2] * Math.sin(a)], 0.0006 + 0.0098 * smooth(t * 1.25) + 0.002 * Math.sin(wob * 3) * t)); }
      const b = g.count, R = (hi ? 0.0019 : 0.0052) * (0.7 + 0.6 * rnd()); g.tube(pts, (q) => R * (0.28 + 1.1 * Math.sin((0.06 + 0.9 * q / m2) * Math.PI)), hi ? 4 : 3, { flat: 0.6, ao: 0.95 }); shade(b, 0.66 + 0.26 * rnd()); } }
  // the knot: strands wound round one another
  const turns = hi ? 7 : mid ? 4 : 2; for (let i = 0; i < turns; i++) { const f = i / turns, r = 0.026 * (1 - f * 0.55), k = hi ? 16 : 8, tip = 0.018 + 0.026 * f, pts = Array.from({ length: k }, (_, j): V3 => { const an = (j / k) * 6.2832 + i; return [knot[0] + Math.cos(an) * r * 1.12, knot[1] + Math.sin(an) * r + 0.0025 * Math.sin(an * 3 + i), knot[2] - tip + 0.004 * Math.sin(an * 2 + i * 2)]; }), b = g.count; g.tube(pts, (hi ? 0.0085 : 0.013), hi ? 5 : 4, { closed: true, flat: 0.8, ao: 0.9 }); shade(b, 0.62 + 0.38 * f); }
  { const b = g.count, k = hi ? 10 : 6, q0 = g.count; for (let i = 0; i <= 3; i++) for (let j = 0; j < k; j++) { const an = (j / k) * 6.2832, r = [0.036, 0.034, 0.024, 0.004][i]; g.vert([knot[0] + Math.cos(an) * r, knot[1] + Math.sin(an) * r, knot[2] - [-0.034, 0.02, 0.040, 0.047][i]], j / k * 0.2, i * 0.01, { ao: 0.7 }); } for (let i = 0; i < 3; i++) for (let j = 0; j < k; j++) g.quad(q0 + i * k + j, q0 + i * k + (j + 1) % k, q0 + (i + 1) * k + (j + 1) % k, q0 + (i + 1) * k + j); shade(b, 0.6); }
  const fall = (root: V3, dir: V3, len: number, r: number, curl: number) => { const k = hi ? 26 : 8, W = 12 / k, pts: V3[] = [root]; let p = root, v = dir; const w0 = rnd() * 6; for (let j = 1; j <= k; j++) { v = norm([v[0] * 0.7, v[1] * 0.7 - 0.45, v[2] * 0.7]); p = mad(p, v, len / k); const q = fit.touch(p, fit.bvh), out = dot(sub(p, q.p), q.n), min = 0.010 + 0.012 * rnd() * W; if (out < min) p = mad(q.p, q.n, min); pts.push([p[0] + Math.sin(j * W * 1.35 + w0) * curl, p[1], p[2] + Math.cos(j * W * 1.35 + w0) * curl * 0.7]); } const b = g.count; g.tube(pts, (q) => r * (0.8 + 0.3 * Math.sin(q)) * (1 - 0.75 * sat((q / k - 0.7) / 0.3)), hi ? 4 : 3, { flat: 0.55, ao: 0.9 }); shade(b, 0.7 + 0.3 * rnd()); for (let q = b; q < g.count; q++) { const y = g.p[q * 3 + 1], h = smooth((y - 1.475) / 0.10); g.c[q * 4 + 2] = sat((root[1] - y) / len) ** 2 * 0.4; setWeights(g, q, [[B.head, h], [B.neck, (1 - h) * 0.4], [B.spine3, (1 - h) * 0.6]]); } };
  const body = g.count; for (let q = 0; q < body; q++) setWeights(g, q, [[B.head, 1]]);
  for (const s of [-1, 1]) for (let i = 0; i < (o.loose ?? 2); i++) { const e: V3 = [s * 0.95, 0.14 - i * 0.12, 0.40 - i * 0.16]; fall(on(e, 0.007), [s * 0.25, -1, 0.05], 0.10 + 0.05 * rnd(), hi ? 0.0032 : 0.006, 0.005); }
  if (o.tail) for (let i = 0, N = hi ? 46 : mid ? 18 : 7; i < N; i++) { const an = i * 2.4, r = 0.026 * Math.sqrt((i + 0.5) / N); fall([knot[0] + Math.cos(an) * r, knot[1] - 0.012 + Math.sin(an) * r * 0.7, knot[2] - 0.022 + Math.sin(an * 2) * 0.008], [Math.cos(an) * 0.35, -0.6, -0.55], o.tail * (0.75 + 0.35 * rnd()), hi ? 0.0072 : mid ? 0.012 : 0.02, 0.006); }
  g.ts.fill(SEG.head); return g;
}
export function longBeard(fit: Fit, d: number, len = 0.125): Geo {
  // locks in five rows from the lip to under the jaw, drawing together toward a blunt point, over a body of hair that shuts the gaps between them
  const g = new Geo(), fine = d > 0.6, N = fine ? 120 : 26; g.mat = MAT.locks; let s1 = 11; const rnd = () => { s1 = (s1 * 16807) % 2147483647; return s1 / 2147483647; };
  for (let i = 0; i < N; i++) {
    const row = i % 5, u = clamp(((Math.floor(i / 5) + 0.5 + (rnd() - 0.5) * 0.7) / Math.ceil(N / 5) - 0.5) * 2, -1, 1), a = u * (1.12 - row * 0.07), c: V3 = [0, 1.60 - row * 0.009, 0.060 - row * 0.006], dd: V3 = norm([Math.sin(a), -0.06 - row * 0.16, Math.cos(a)]), r = mad(c, dd, fit.radius(c, dd) - 0.004), L = len * (1 - 0.5 * u * u) * (1.05 - row * 0.07) * (0.82 + 0.36 * rnd()), pts: V3[] = [r], ph = rnd() * 6.3, w = 0.0035 + 0.003 * rnd();
    for (let j = 1; j <= 5; j++) { const v = j / 5, out = 0.016 * Math.sin(Math.min(1, v * 1.5) * 1.57) * (1 - row * 0.16); pts.push([r[0] * (1 - 0.50 * v * v) + dd[0] * out * 0.6 + w * Math.sin(v * 7 + ph), r[1] - L * v, r[2] + dd[2] * out - 0.012 * v * v + w * Math.cos(v * 6 + ph)]); }
    g.tube(fine ? spline(pts, false, L / 7) : pts, (q) => { const v = q / (fine ? 7 : 5); return (fine ? 0.0064 : 0.013) * (0.75 + 0.6 * v - 1.15 * v * v); }, fine ? 5 : 3, { flat: 0.85, ao: 0.62 + 0.38 * rnd() });
  }
  for (let q = 0; q < g.count; q++) g.c[q * 4 + 2] = sat((1.58 - g.p[q * 3 + 1]) / len) ** 2 * 0.25;
  return fin(g);
}
export { clamp };
