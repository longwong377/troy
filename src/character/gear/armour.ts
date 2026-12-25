// What men wear below the neck. Measurements are metres on the rest pose of the first body.
import { AROUND, add, B, clamp, cross, dot, Fit, Geo, lerp, mad, MAT, mix3, mul, norm, rims, sat, SEG, setWeights, smooth, spline, sub, type V3, type VOpt } from './kit.ts';

const AX: V3 = [0, 0, 0.022];
const ang = (p: V3) => Math.atan2(p[0], p[2] - AX[2]);
const neckHole = (p: V3, rx: number, rz: number, z = 0.03) => (p[1] < 1.36 ? 1 : (Math.hypot(p[0] / rx, (p[2] - z) / rz) - 1) * 0.09);
const armHole = (p: V3, ry: number, rz: number, x0: number, cy = 1.385) => Math.max((Math.hypot((p[1] - cy) / ry, (p[2] - 0.010) / rz) - 1) * 0.08, x0 - Math.abs(p[0]));
const torsoUV = (hem: number) => (p: V3): [number, number] => [ang(p) * AROUND / 6.283185, p[1] - hem];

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
export interface SkirtO { top: number; hem: number; flare: number; folds: number; depth: number; mat: number; gap?: number; dye?: number; hemF?: (a: number) => number; nu?: number; nv?: number; layer?: number; open?: number }
export function skirt(fit: Fit, d: number, o: SkirtO): Geo {
  const nu = Math.round((o.nu ?? 96) * d), nv = Math.max(3, Math.round((o.nv ?? 12) * d)), H = 48, g = new Geo(), rows: number[][] = [];
  for (let j = 0; j <= nv; j++) { const y = lerp(o.top, o.hem, j / nv), h = hull(fit, Math.max(y, 0.05), H); if (j) for (let i = 0; i < H; i++) h[i] = Math.max(h[i], rows[j - 1][i] + (o.flare / nv) * 0.6, h[i] + 0); rows.push(h); }
  const waist = fit.ring([0, o.top, AX[2]], [0, 1, 0], H, 0, fit.torso).map((p) => ({ a: ang(p), r: Math.hypot(p[0], p[2] - AX[2]) })), at = (a: number) => { let b = waist[0], bd = 9; for (const w of waist) { const e = Math.abs(Math.atan2(Math.sin(w.a - a), Math.cos(w.a - a))); if (e < bd) { bd = e; b = w; } } return b.r; }, W = Array.from({ length: H }, (_, i) => at((i / H) * Math.PI * 2)), tight = W.map((_, i) => (W[i] * 2 + W[(i + 1) % H] + W[(i + H - 1) % H]) / 4);
  g.mat = o.mat; g.flag = 1 | ((o.layer ?? 0) << 1) | (o.hem < 0.45 ? 4 : 0);
  g.grid(nu, nv, (u, v) => {
    const a = (u - 0.5) * Math.PI * 2 * (o.open ? 1 - o.open : 1), hem = o.hemF ? o.hemF(a) : o.hem, y = lerp(o.top, hem, v), j = clamp((o.top - y) / (o.top - o.hem) * nv, 0, nv), j0 = Math.min(nv - 1, Math.floor(j)), ia = ((a / (Math.PI * 2) + 1) % 1) * H, i0 = Math.floor(ia) % H, f = ia - Math.floor(ia);
    const R = (q: number) => lerp(rows[q][i0], rows[q][(i0 + 1) % H], f), r0 = lerp(R(j0), R(j0 + 1), j - j0);
    const w = Math.sin(a * o.folds + 1.7 * Math.sin(a * 3)) * 0.6 + Math.sin(a * o.folds * 0.53 + 2) * 0.4, r = r0 + (o.gap ?? 0.012) + o.flare * v * 0.35 + w * o.depth * smooth(v * 1.3), k = o.layer ? 1 : smooth((o.top - y) / 0.075), rr = lerp(Math.min(r, lerp(tight[i0], tight[(i0 + 1) % H], f) + 0.009 + w * 0.0016), r, k);
    return { p: [Math.sin(a) * rr, y, AX[2] + Math.cos(a) * rr], uv: [a * 0.19, y - hem], ao: 0.62 + 0.38 * sat(0.5 + w * 0.5 * (0.3 + v)), sway: v * v, dye: o.dye ?? 0, wear: v > 0.93 ? 0.5 : 0 };
  });
  g.flip(); g.weights((p) => legWeights(p, (o.top - p[1]) / (o.top - o.hem), o.hem < 0.45)); g.ts.fill(SEG.hips);
  return g;
}

/** The tunic every man wears under everything else. */
export function chiton(fit: Fit, d: number, o: { hem?: number; sleeve?: number; mat?: number; oneShoulder?: boolean; top?: boolean } = {}): Geo {
  const hem = o.hem ?? 0.60, m = o.mat ?? MAT.linen, a = fit.J(B.uarmL), e = fit.J(B.farmL), ax = norm(sub(e, a)), sl = o.sleeve ?? 0.36;
  const g = fit.shell({
    mat: m, relax: o.oneShoulder ? 3 : 7, margin: o.oneShoulder ? 0.0075 : 0.004, /* it hangs from the shoulders, stands off the ribs, and is gathered in under the belt */ off: (p) => 0.0075 + (o.oneShoulder ? 0.0095 : 0) + 0.016 * smooth((1.30 - p[1]) / 0.17) * smooth((p[1] - 1.058) / 0.035), segs: [SEG.chest, SEG.hips, SEG.uarmL, SEG.uarmR], uv: torsoUV(hem),
    keep: (p) => { const q: V3 = [Math.abs(p[0]), p[1], p[2]], t = dot(sub(q, a), ax); let k = Math.min(neckHole(p, 0.118, 0.092, 0.036), Math.max(sl * fit.gpu.rigs[0].uarm - t, 0.222 - q[0]), p[1] - (o.top ? 1.005 : 1.036)); if (o.oneShoulder) k = Math.min(k, (p[0] * 0.55 + 1.405 - p[1]) * 0.8, 0.176 - q[0] + 0.10 * sat((1.36 - p[1]) * 6) * 0.5); return k; },
    c: (p) => { const t = ang(p), w = Math.sin(t * 17 + 1.7 * Math.sin(t * 5 + 1) + p[1] * 5) * 0.5 + 0.5, low = smooth((1.27 - p[1]) / 0.16); return { ao: 1 - (0.10 + 0.20 * low) * (1 - w) }; },
  });
  // blouse over the belt, and a few honest creases
  if (d > 0.9) g.rounder((p) => p[1] > 1.16); g.normals(); g.each((i, p) => { const t = ang(p), low = smooth((1.27 - p[1]) / 0.16), in_ = Math.exp(-(((p[1] - 1.036) / 0.020) ** 2)), fold = Math.sin(t * 17 + 1.7 * Math.sin(t * 5 + 1) + p[1] * 5) * 0.6 + Math.sin(t * 29 + 2 * Math.sin(t * 7)) * 0.4, s = fold * (0.0012 + 0.0052 * low) * (1 - in_) + Math.exp(-(((p[1] - 1.098) / 0.024) ** 2)) * 0.009 * (1 + 0.5 * Math.sin(t * 9 + 2)) - in_ * 0.004; const q = mad(p, g.N(i), s);
    // the sleeve lies on the shoulder, falls away from the arm below it, and is creased toward the armpit
    const x = Math.abs(p[0]); if (x > 0.150 && !o.oneShoulder) { const side = Math.sign(p[0]), r = sub([x, p[1], p[2]], a), ta = sat(dot(r, ax) / Math.max(0.06, sl * fit.gpu.rigs[0].uarm)), away = sub(r, mad([0, 0, 0], ax, dot(r, ax))), l = Math.max(1e-4, Math.hypot(...away)), n: V3 = [away[0] / l, away[1] / l, away[2] / l], th = Math.atan2(n[2], n[1]), k = smooth((x - 0.150) / 0.03), f = Math.sin(th * 4 + 1.2 * Math.sin(th * 2 + 1)) * 0.6 + Math.sin(th * 9 + ta * 3) * 0.4, d = k * (-0.0045 + 0.0062 * f * (0.35 + 0.65 * ta) + 0.010 * ta * sat(0.3 - n[1])); q[0] += n[0] * d * side; q[1] += n[1] * d - k * 0.010 * ta * sat(0.2 - n[1]); q[2] += n[2] * d; }
    g.p[i * 3] = q[0]; g.p[i * 3 + 1] = q[1]; g.p[i * 3 + 2] = q[2]; });
  if (d > 0.3) { g.seg = SEG.chest; g.hem((p) => p[1] > 1.10, d > 0.6 ? 0.0032 : 0.0046, (p) => fit.nearest(p), { sides: d > 0.6 ? 6 : 4, flat: 0.8, ao: 0.92, dye: 0.65, wear: 0.2 }); }
  g.tf.fill(16); if (!o.top) { const s = skirt(fit, d, { top: 1.045, hem, flare: 0.09, folds: 15, depth: 0.014, mat: m, hemF: (t) => hem + 0.012 * Math.sin(t * 2 + 0.6) }); for (let i = 0; i < s.tf.length; i++) s.tf[i] |= 32; g.add(s); }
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
  fit.bind(g, { bvh: fit.torso }); return g;
}
/** Hanging strips of leather or linen, tipped with bronze or fringe. */
export function pteruges(fit: Fit, d: number, o: { top?: number; len?: number; n?: number; mat?: number; layer?: number; dye?: number; stud?: boolean; gap?: number } = {}): Geo {
  const top = o.top ?? 1.02, L = o.len ?? 0.21, n = o.n ?? 26, g = new Geo(), H = 48, seg = d > 0.6 ? 4 : d > 0.3 ? 2 : 1, rows = Array.from({ length: seg + 1 }, (_, j) => hull(fit, lerp(top, top - L, j / seg), H));
  for (let j = 1; j <= seg; j++) for (let i = 0; i < H; i++) rows[j][i] = Math.max(rows[j][i], rows[j - 1][i] + 0.004);
  const layer = o.layer ?? 0; g.flag = 1 | 2;
  for (let i = 0; i < n; i++) {
    const a = ((i + layer * 0.5) / n) * Math.PI * 2, R = (j: number) => { const x = (a / (Math.PI * 2)) * H, k = Math.floor(x) % H, f = x - Math.floor(x); return lerp(rows[j][k], rows[j][(k + 1) % H], f) + (o.gap ?? 0.016) + layer * 0.007 + 0.018 * (j / seg); };
    const s: V3 = [Math.cos(a), 0, -Math.sin(a)], q: V3 = [Math.sin(a), 0, Math.cos(a)], hw = (Math.PI * R(0)) / n * 0.90, t = 0.0035, rings: V3[][] = [];
    for (let j = 0; j <= seg; j++) { const c: V3 = [q[0] * R(j), lerp(top, top - L, j / seg), AX[2] + q[2] * R(j)], w = hw * (1 + 0.10 * (j / seg)); rings.push([mad(c, s, -w), mad(mad(c, s, -w * 0.9), q, t), mad(mad(c, s, w * 0.9), q, t), mad(c, s, w)]); }
    g.mat = o.mat ?? MAT.leather; const b = g.count;
    rings.forEach((r, j) => r.forEach((p, k) => g.vert(p, (k / 3) * hw * 2 + i * 0.05, L * (1 - j / seg) + (g.mat === MAT.leather ? 0 : 0.002), { sway: (j / seg) ** 2, ao: (k === 0 || k === 3 ? 0.55 : 1) * (0.6 + 0.4 * (j / seg)), wear: k === 0 || k === 3 ? 0 : 0.35, dye: o.dye ?? 0 })));
    for (let j = 0; j < seg; j++) for (let k = 0; k < 3; k++) { const v = b + j * 4 + k; g.quad(v, v + 4, v + 5, v + 1); }
    const e = b + seg * 4; g.quad(e, e + 1, e + 2, e + 3);
    if (d > 0.6) { g.mat = o.stud === false ? MAT.cord : MAT.bronze; const c = mad([q[0] * R(seg), top - L + 0.018, AX[2] + q[2] * R(seg)], q, t + 0.001); if (o.stud === false) for (let k = 0; k < 5; k++) { const x = (k / 4 - 0.5) * 1.8 * hw, p0 = mad([q[0] * R(seg), top - L + 0.002, AX[2] + q[2] * R(seg)], s, x), f0 = g.count; g.vert(mad(p0, s, -0.002), 0, 0, { sway: 1, dye: 1 }); g.vert(mad(p0, s, 0.002), 0.004, 0, { sway: 1, dye: 1 }); g.vert(add(p0, [0, -0.022, 0]), 0.002, 0.022, { sway: 1, dye: 1 }); g.tri(f0 + 1, f0, f0 + 2); } else { const f0 = g.count; for (let k = 0; k < 8; k++) { const an = (k / 8) * 6.2832; g.vert(add(mad(c, s, Math.cos(an) * 0.009), [0, Math.sin(an) * 0.009, 0]), 0, 0, { sway: 1, wear: 0.5 }); } const m = g.vert(mad(c, q, 0.005), 0, 0, { sway: 1, wear: 1 }); for (let k = 0; k < 8; k++) g.tri(m, f0 + ((k + 1) % 8), f0 + k); } }
  }
  g.weights((p) => legWeights(p, (top - p[1]) / L * 0.7, false)); g.ts.fill(SEG.hips); return g;
}
/** Shoulder strips under a cuirass. */
export function shoulderPteruges(fit: Fit, d: number, o: { mat?: number; dye?: number; len?: number } = {}): Geo {
  const g = new Geo(), n = 9, a = fit.J(B.uarmL), e = fit.J(B.farmL), ax = norm(sub(e, a)), L = o.len ?? 0.105, arm = fit.bvh;
  g.mat = o.mat ?? MAT.leather; const y = norm(cross(ax, [0, 0, 1])), z = cross(ax, y);
  for (let i = 0; i < n; i++) { const an = lerp(-1.9, 1.9, i / (n - 1)) + Math.PI, dir = norm(add(mul(y, Math.cos(an)), mul(z, Math.sin(an)))), s = cross(ax, dir), b = g.count, m = d > 0.6 ? 3 : 1; for (let j = 0; j <= m; j++) { const c = mad(a, ax, 0.005 + (j / m) * L), r = Math.min(0.11, fit.radius(c, dir, arm)) + 0.011 + (i % 2) * 0.004, hw = 0.0165; for (const [k, h] of [[-1, 0], [-0.85, 0.003], [0.85, 0.003], [1, 0]] as const) g.vert(mad(mad(c, dir, r + h), s, k * hw), k * hw, L * (1 - j / m), { ao: h ? 1 : 0.5, wear: h ? 0.4 : 0, dye: o.dye ?? 0 }); } for (let j = 0; j < m; j++) for (let k = 0; k < 3; k++) { const v = b + j * 4 + k; g.quad(v, v + 1, v + 5, v + 4); } }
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
  const g = fit.shell({ mat: m, relax: 5, boost: d > 0.4 ? [2, 18, 0.75] : undefined, off: 0.014, margin: 0.013, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: cuirassKeep(low), c: (p) => ({ ao: 1, wear: 0.15 + 0.35 * sat((p[2] - 0.12) * 25) }) });
  const r = d > 0.4 ? rims(g, 0.0052, o.rim ?? m, { sides: d > 0.7 ? 6 : 4, smooth: 3 }) : new Geo(); // carve the hollows darker
  const lo = fit.relaxed(3), hi = fit.relaxed(14); g.each((i) => { const v = g.bind[i]; const c = (lo.P[v * 3] - hi.P[v * 3]) * lo.N[v * 3] + (lo.P[v * 3 + 1] - hi.P[v * 3 + 1]) * lo.N[v * 3 + 1] + (lo.P[v * 3 + 2] - hi.P[v * 3 + 2]) * lo.N[v * 3 + 2]; g.c[i * 4] = sat(0.80 + c * 95); });
  if (d > 0.4) g.thicken(0.004, { mat: MAT.leather, ao: 0.4 }); g.add(r);
  if (d > 0.6) for (const s of [-1, 1]) { // shoulder clasps and side buckles
    const h = fit.touch([0.128 * s, 1.49, 0.045]), k = new Geo(); k.mat = MAT.gold; k.sphere(mad(h.p, h.n, 0.018), [0.013, 0.008, 0.013], 10, 6, { wear: 0.8 }); for (const y of [1.10, 1.20]) { const q = fit.touch([0.17 * s, y, 0.02]); k.mat = MAT.leather; k.box(mad(q.p, q.n, 0.019), [0.004, 0.009, 0.034]); k.mat = MAT.gold; k.box(mad(q.p, q.n, 0.022), [0.004, 0.013, 0.008], { wear: 0.8 }); } fit.bind(k, { bvh: fit.torso }); g.add(k); }
  return stiff(g, 0.88);
}
/** Layers of glued linen, stiff as a board and half the weight of bronze. */
export function linothorax(fit: Fit, d: number, o: { scales?: boolean } = {}): Geo {
  const g = fit.shell({ mat: MAT.lino, relax: 16, off: 0.014, margin: 0.013, segs: [SEG.chest, SEG.hips], uv: torsoUV(1.01), keep: cuirassKeep(() => 1.015, 0.100, 0.080), c: () => ({ ao: 0.95 }) });
  if (o.scales) { const h = fit.shell({ mat: MAT.scale, relax: 16, off: 0.0185, margin: 0.0175, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: (p) => Math.min(cuirassKeep(() => 1.03)(p), 1.235 - p[1]) }); g.add(h); }
  const r = d > 0.4 ? rims(g, 0.0042, MAT.lino, { sides: 4, dye: 1, smooth: 3 }) : new Geo(); g.add(r);
  for (const s of [-1, 1]) { const y = fit.strap([[0.075 * s, 1.36, -0.09], [0.095 * s, 1.45, -0.075], [0.112 * s, 1.50, -0.01], [0.110 * s, 1.485, 0.055], [0.095 * s, 1.42, 0.10], [0.080 * s, 1.345, 0.14]], { w: 0.078, t: 0.006, off: 0.019, mat: MAT.lino, dye: 1, bvh: fit.torso, step: d > 0.6 ? 0.02 : 0.05 }); g.add(y); if (d > 0.6) { const h = fit.touch([0.078 * s, 1.35, 0.14]), k = new Geo(); k.mat = MAT.gold; k.sphere(mad(h.p, h.n, 0.026), 0.0085, 8, 6, { wear: 0.8 }); fit.bind(k, { bvh: fit.torso }); g.add(k); } }
  if (d > 0.6) { const h = [fit.touch([-0.078, 1.35, 0.14]), fit.touch([0, 1.285, 0.14]), fit.touch([0.078, 1.35, 0.14])].map((q) => mad(q.p, q.n, 0.027)), k = new Geo(); k.mat = MAT.cord; k.tube(spline(h, false, 0.012), 0.0032, 5, { dye: 0 }); fit.bind(k, { bvh: fit.torso }); g.add(k); }
  return stiff(g, 0.7);
}
/** Hoops of plate: the suit of a man who means to stand still. */
export function panoply(fit: Fit, d: number): Geo {
  const g = fit.shell({ mat: MAT.bronze, relax: 26, off: 0.027, margin: 0.017, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: cuirassKeep((p) => 1.05 + 0 * p[0], 0.108, 0.088) });
  if (d > 0.4) { const r = rims(g, 0.006, MAT.bronze, { smooth: 4 }); g.thicken(0.004, { mat: MAT.leather, ao: 0.4 }); g.add(r); }
  const nu = Math.max(14, Math.round(44 * d)), hoop = (y0: number, y1: number, r0: number, r1: number, sw: number) => { const h = new Geo(); h.mat = MAT.bronze; h.flag = 1; const H = hull(fit, (y0 + y1) / 2, 48), at = (a: number) => { const x = ((a / 6.28319 + 1) % 1) * 48, i = Math.floor(x) % 48; return lerp(H[i], H[(i + 1) % 48], x - Math.floor(x)); }; const nv = d > 0.5 ? 5 : 2; h.grid(nu, nv, (u, v) => { const a = u * 6.28319, r = at(a) * 0.4 + 0.11 + lerp(r0, r1, v) + 0.008 * Math.sin(v * 3.1416); return { p: [Math.sin(a) * r * 1.06, lerp(y0, y1, v), AX[2] + Math.cos(a) * r * 0.92], uv: [a * 0.2, lerp(y0, y1, v)], sway: sw * v, wear: v > 0.95 || v < 0.05 ? 0.8 : 0.15, ao: 0.75 + 0.25 * v }; }); h.flip(); h.weights((p) => legWeights(p, sw * 0.5, false)); h.ts.fill(SEG.hips); if (d > 0.5) { const r = rims(h, 0.0045, MAT.bronze, { smooth: 0, sides: 5 }); h.thicken(0.003, { mat: MAT.leather, ao: 0.35 }); h.add(r); } g.add(h); };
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
  g.add(skirt(fit, d, { top: 1.03, hem: 0.74, flare: 0.07, folds: 7, depth: 0.005, mat: MAT.scale, gap: 0.018, layer: 1 })); return g;
}
/** Boiled leather with a disc over the heart. */
export function leatherCuirass(fit: Fit, d: number, o: { disc?: boolean } = {}): Geo {
  const g = fit.shell({ mat: MAT.leather, relax: 9, boost: [4, 20, 0.35], off: 0.013, margin: 0.012, segs: [SEG.chest, SEG.hips], uv: torsoUV(1), keep: cuirassKeep((p) => 1.02 - 0.02 * smooth(1 - Math.abs(p[0]) / 0.1), 0.102, 0.083), c: () => ({ ao: 0.95, wear: 0.25, dye: 0.35 }) });
  if (d > 0.4) g.add(rims(g, 0.0042, MAT.leather, { sides: 5, smooth: 3 }));
  if (o.disc !== false) { const h = fit.touch([0, 1.29, 0.16]), k = new Geo(); k.mat = MAT.bronze; k.lathe([[0.001, 0.020], [0.018, 0.019], [0.024, 0.013], [0.05, 0.010], [0.056, 0.013], [0.062, 0.010], [0.075, 0.006], [0.079, 0.0075], [0.083, 0.004], [0.083, 0]], Math.round(32 * d) + 6, { wear: 0.55 }); k.xf((p) => [p[0] * 1, 1.29 + p[2], h.p[2] + 0.014 + p[1] - 0.9 * (p[0] * p[0] + p[2] * p[2]) * 1.4]); fit.bind(k, { bvh: fit.torso }); g.add(k);
    for (const s of [-1, 1]) { g.add(fit.strap([[0.06 * s, 1.335, 0.15], [0.11 * s, 1.44, 0.09], [0.118 * s, 1.497, 0.01], [0.10 * s, 1.43, -0.08], [0.03 * s, 1.30, -0.09]], { w: 0.030, off: 0.017, mat: MAT.leather, bvh: fit.torso, step: 0.03 })); g.add(fit.strap([[0.065 * s, 1.26, 0.15], [0.14 * s, 1.20, 0.10], [0.155 * s, 1.19, 0], [0.11 * s, 1.22, -0.07], [0.03 * s, 1.27, -0.09]], { w: 0.026, off: 0.017, mat: MAT.leather, bvh: fit.torso, step: 0.03 })); } }
  return g;
}
/** Strap over the right shoulder to the left hip: swords and quivers hang from it. */
export function baldric(fit: Fit, d: number, o: { flip?: boolean; w?: number; off?: number; mat?: number; dye?: number } = {}): Geo {
  const s = o.flip ? 1 : -1; return fit.strap([[0.105 * s, 1.495, 0.02], [0.075 * s, 1.42, 0.12], [0, 1.27, 0.16], [-0.11 * s, 1.10, 0.13], [-0.165 * s, 1.03, 0.03], [-0.12 * s, 1.09, -0.06], [0, 1.26, -0.10], [0.085 * s, 1.43, -0.085]], { w: o.w ?? 0.036, off: o.off ?? 0.020, t: 0.004, mat: o.mat ?? MAT.leather, closed: true, bvh: fit.torso, step: d > 0.6 ? 0.022 : 0.05, dye: o.dye ?? 0 });
}

export function greaves(fit: Fit, d: number, o: { mat?: number; one?: boolean; short?: boolean } = {}): Geo {
  const k = fit.J(B.calfL), a = fit.J(B.footL), ax = norm(sub(a, k)), L = Math.hypot(...sub(a, k)), m = o.mat ?? MAT.bronze, top = o.short ? 0.10 : -0.075;
  const g = fit.shell({ mat: m, relax: 4, boost: d > 0.4 ? [2, 10, 0.6] : undefined, off: 0.008, segs: [SEG.shinL, SEG.thighL], uv: (p) => [Math.atan2(p[0] - k[0], p[2]) * 0.06, p[1]], keep: (p) => { const t = dot(sub(p, k), ax), c = mad(k, ax, t), an = Math.atan2(p[0] - c[0] - 0.004, p[2] - c[2] + 0.012); const lim = 2.35 - 0.55 * smooth(1 - t / (L * 0.3)) * (t < 0.12 ? 1 : 0); return Math.min(t - top - 0.045 * (1 - Math.cos(an)) * (t < 0.1 ? 1 : 0), L * 0.90 - t + 0.03 * (1 - Math.cos(an)) * -0.6, (lim - Math.abs(an)) * 0.05); }, c: (p) => ({ wear: 0.2 + 0.5 * sat(1 - Math.abs(p[0] - k[0]) / 0.02), ao: 0.95 }) });
  g.each((i) => { const p = g.P(i), t = dot(sub(p, k), ax), q = smooth((0.05 - t) / 0.11) * 0.017; if (q > 0) { const c = mad(k, ax, t), n = norm(sub(p, c)); for (let e = 0; e < 3; e++) g.p[i * 3 + e] += (n[e] * 0.6 + (e === 2 ? 0.6 : 0)) * q; } }); // it stands off the knee, or no one could bend one
  g.normals(); if (d > 0.4) { const r = rims(g, 0.0040, m, { smooth: 3, sides: 5 }); g.thicken(0.003, { mat: MAT.leather, ao: 0.4 }); g.add(r); }
  g.ts.fill(SEG.shinL); if (o.one) return g; return g.add(fit.mirror(g));
}
export function bracers(fit: Fit, d: number, o: { mat?: number } = {}): Geo {
  const e = fit.J(B.farmL), h = fit.J(B.handL), ax = norm(sub(h, e)), L = Math.hypot(...sub(h, e)), m = o.mat ?? MAT.leather;
  const g = fit.shell({ mat: m, relax: 6, off: 0.006, segs: [SEG.farmL], uv: (p) => [Math.atan2(p[1] - 1.17, p[0] - 0.46) * 0.045, dot(sub(p, e), ax)], keep: (p) => { const t = dot(sub(p, e), ax); return Math.min(t - L * 0.30, L * 0.93 - t); }, c: () => ({ wear: 0.35 }) });
  if (d > 0.4) g.add(rims(g, 0.0032, m === MAT.leather ? MAT.leather : m, { sides: 4, smooth: 3 }));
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
  g.mat = MAT.leather; g.loft([-0.006, 0.0075].map((y) => out.map((p) => [cx + (p[0] - cx) * 1.04, y, cz + (p[2] - cz) * 1.03] as V3)), { capA: true, capB: true, wear: 0.2 });
  fit.bind(g, { seg: SEG.shinL });
  if (d > 0.3) {
    const ay: V3 = [0, 1, 0]; for (const [y, w] of (d > 0.6 ? [[0.085, 0.013], [0.125, 0.010], [0.165, 0.010]] : [[0.10, 0.02]]) as [number, number][]) g.add(ringBand(fit, [J[0] - (y - 0.074) * 0.11, y, J[2] - 0.004 + (y - 0.07) * 0.03], ay, w, 0.0045, MAT.leather, SEG.shinL, 0, 18));
    if (d > 0.6) { const fw = norm(sub(T, J)); for (const t of [0.045, 0.085, 0.118]) { const c: V3 = [lerp(J[0], T[0], t / 0.146) + 0.002, 0.034 - t * 0.13, J[2] + t]; g.add(ringBand(fit, c, [fw[0], fw[1] * 0.4, fw[2]], 0.011, 0.004, MAT.leather, SEG.shinL, 0, 16)); } const mid = fit.strap([[J[0] + 0.004, 0.105, J[2] + 0.045], [J[0] + 0.006, 0.07, J[2] + 0.075], [T[0] + 0.002, 0.04, T[2] - 0.015], [T[0] - 0.012, 0.022, T[2] + 0.02]], { w: 0.010, off: 0.004, mat: MAT.leather, bvh: fit.bvh, seg: SEG.shinL, step: 0.015 }); g.add(mid); }
  }
  return g.add(fit.mirror(g));
}
/** Wrapped loincloth for men who fight almost bare. */
export function kilt(fit: Fit, d: number, o: { mat?: number; hem?: number } = {}): Geo {
  const hem = o.hem ?? 0.66, g = skirt(fit, d, { top: 1.06, hem, flare: 0.05, folds: 11, depth: 0.010, mat: o.mat ?? MAT.linen, gap: 0.009, hemF: (a) => hem - 0.06 * smooth(1 - Math.abs(a - 0.25) / 0.9) }); return g;
}
/** Lion or wolf over the shoulders. */
export function pelt(fit: Fit, d: number): Geo {
  // the hide itself hangs down his back to the thigh, cut to nobody's pattern; what lies over the shoulders is thick enough to stand off them
  const g = fit.shell({ mat: MAT.fur, relax: 6, off: (p) => 0.030 + 0.016 * smooth((0.02 - p[2]) * 12) + 0.006 * Math.sin(p[0] * 90) * Math.sin(p[1] * 70), segs: [SEG.chest, SEG.uarmL, SEG.uarmR], uv: torsoUV(1), keep: (p) => { const back = p[2] < 0.02 ? 1 : 0; const e = 1.31 + 0.02 * Math.sin(p[0] * 60); return Math.min(neckHole(p, 0.105, 0.086, 0.036), back ? p[1] - e : p[1] - (1.36 + 0.5 * Math.max(0, 0.12 - Math.abs(p[0]))), Math.max(0.222 - Math.abs(p[0]), 0.115 - dot(sub([Math.abs(p[0]), p[1], p[2]], fit.J(B.uarmL)), norm(sub(fit.J(B.farmL), fit.J(B.uarmL)))))); }, c: () => ({ ao: 0.9 }) });
  if (d > 0.4) g.add(rims(g, 0.012, MAT.fur, { sides: 5, smooth: 0 }));
  g.add(cloak(fit, d, { len: 0.80, width: 0.24, mat: MAT.fur, torn: 1 }));
  // forepaws knotted on the chest
  if (d > 0.4) for (const s of [-1, 1]) { const y = fit.strap([[0.12 * s, 1.47, 0.07], [0.07 * s, 1.40, 0.12], [0.015 * s, 1.345, 0.15]], { w: 0.045, t: 0.014, off: 0.022, mat: MAT.fur, bvh: fit.torso, step: 0.02 }); g.add(y); }
  return g;
}
/** Cape: a sheet hung from the shoulders, moved by the wind in the shader. `side` drapes it over one shoulder. */
export function cloak(fit: Fit, d: number, o: { len?: number; mat?: number; width?: number; dye?: number; torn?: number } = {}): Geo {
  const L = o.len ?? 0.98, nu = Math.max(6, Math.round(44 * d)), nv = Math.max(5, Math.round(22 * d)), g = new Geo(); g.mat = o.mat ?? MAT.wool; g.flag = 8;
  const shoulder = spline([[-0.105, 1.462, 0.105], [-0.150, 1.485, 0.045], [-0.135, 1.500, -0.030], [-0.07, 1.500, -0.072], [0, 1.495, -0.085], [0.07, 1.500, -0.072], [0.135, 1.500, -0.030], [0.150, 1.485, 0.045], [0.105, 1.462, 0.105]], false, 0.008).map((p) => { const h = fit.touch(p); return mad(h.p, h.n, 0.026); });
  g.grid(nu, nv, (u, v) => { const s = shoulder[Math.min(shoulder.length - 1, Math.round(u * (shoulder.length - 1)))], a = (u - 0.5) * 2, /* the gathers start at the shoulder close together, and run into one another on the way down */ f = Math.sin(a * 19 + 0.7 + 1.3 * Math.sin(a * 3.1)) * 0.5 * (1 - 0.6 * v) + Math.sin(a * 8.3 + 2 + 0.7 * v) * 0.45 + Math.sin(a * 4.1 - 0.6 + v) * 0.35 * v, w = o.width ?? 0.30, hem = 1 - 0.13 * a * a + 0.020 * Math.sin(a * 5.3 + 1) + 0.014 * Math.sin(a * 23) + 0.010 * Math.sin(a * 41 + 2) - (o.torn ?? 0) * (0.10 * Math.abs(a) + 0.09 * Math.sin(a * 7.7 + 1) ** 2 + 0.05 * Math.sin(a * 17) ** 2), y = s[1] - v * L * hem, r = smooth(v * 3.2), tx = a * w * (0.74 + 0.42 * v) + 0.012 * Math.sin(a * 9 + v * 3) * v, tz = -0.150 - 0.075 * v + 0.13 * a * a * (1 - v * 0.35) + f * (0.016 + 0.026 * v) * smooth(v * 2); return { p: [lerp(s[0], tx, r), y, lerp(s[2], tz, r)], uv: [a * w, L * (1 - v)], sway: v ** 1.4 * 1.0, ao: 0.50 + 0.50 * sat(0.5 + -f * 0.8 * smooth(v * 4)), dye: v > 0.93 ? 0 : o.dye ?? 0, wear: v > 0.97 ? 0.4 : 0 }; });
  g.weights((p) => { const v = sat((1.49 - p[1]) / L), c = 1 - smooth(v * 4), s = sat(0.5 + p[0] * 4), h = smooth((v - 0.45) * 2) * 0.6; return [[B.spine3, (1 - c * 0.35) * (1 - h)], [B.clavL, c * 0.35 * s], [B.clavR, c * 0.35 * (1 - s)], [B.pelvis, h]]; }); g.ts.fill(SEG.chest);
  if (o.torn && d > 0.4) { // tufts, lying the way that it grew
    const N = Math.round(420 * d), fr = (x: number) => x - Math.floor(x); for (let i = 0; i < N; i++) { const u = fr(Math.sin(i * 91.7) * 43758.5), v = fr(Math.sin(i * 47.3 + 1) * 24634.6), iu = Math.floor(u * nu), iv = i % 4 === 0 ? nv : Math.floor(v * nv), q = iu + iv * (nu + 1), p = g.P(q), sw = g.c[q * 4 + 2], len = 0.035 + 0.035 * u, k = g.count; g.vert([p[0] - 0.008, p[1] + 0.01, p[2] - 0.002], 0, 0, { sway: sw, ao: 0.8 }); g.vert([p[0] + 0.008, p[1] + 0.01, p[2] - 0.002], 0.02, 0, { sway: sw, ao: 0.8 }); g.vert([p[0] + 0.012 * Math.sin(i), p[1] - len, p[2] - 0.016 - 0.008 * Math.sin(i * 3)], 0.01, len, { sway: sw, ao: 1 }); g.tri(k, k + 1, k + 2); }
  }
  if (d > 0.4 && !o.torn) for (const s of [-1, 1]) { const h = fit.touch([0.105 * s, 1.462, 0.105]), k = new Geo(); k.mat = MAT.gold; k.sphere(mad(h.p, h.n, 0.030), [0.017, 0.017, 0.007], 12, 6, { wear: 0.8 }); fit.bind(k, { bvh: fit.torso }); g.add(k); }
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
