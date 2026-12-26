// The armourer's bench: sheets that can be cut, thickened, rimmed and fitted to a body.
// Everything is modelled on the first body ("soldier") in its rest pose and follows other bodies through the skin under it.
import * as THREE from 'three';
import { BVH } from '../../core/bvh.ts';
import { clamp, lerp, sat, smooth } from '../../core/math.ts';
import { BONE_SEG, B, NB, SEG } from '../skeleton.ts';
import type { BodyGPU } from '../bodygpu.ts';
import type { GearGeo } from '../cast.ts';
import { MAT } from '../charmat.ts';

export type V3 = [number, number, number];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mad = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export interface VOpt { ao?: number; wear?: number; sway?: number; dye?: number; vid?: number }
const NOBIND = 65535;

/** Growable triangle soup with everything a gear vertex needs. */
/** Once round the body, in the measure of the cloth: 48 scales exactly. */
export const AROUND = 48 * 0.021;
export class Geo {
  p: number[] = []; n: number[] = []; uv: number[] = [];
  /** occlusion, wear, sway, dye */
  c: number[] = [];
  si: number[] = []; sw: number[] = []; bind: number[] = [];
  t: number[] = []; tm: number[] = []; ts: number[] = []; tf: number[] = [];
  mat = 0; seg = 255; flag = 0;
  get count() { return this.p.length / 3; }
  vert(p: V3, u = 0, v = 0, o: VOpt = {}): number {
    const i = this.p.length / 3;
    this.p.push(p[0], p[1], p[2]); this.n.push(0, 0, 0); this.uv.push(u, v); this.c.push(o.ao ?? 1, o.wear ?? 0, o.sway ?? 0, o.dye ?? 0);
    this.si.push(0, 0, 0, 0); this.sw.push(0, 0, 0, 0); this.bind.push(o.vid ?? NOBIND);
    return i;
  }
  /** A garment's cloth is measured round the body, and behind the back the measure starts again: without a second set of vertices there one strip of it would hold the whole pattern, squeezed. */
  unseam(): this {
    const again = new Map<number, number>(); for (let i = 0; i < this.t.length; i += 3) { if (this.tm[i / 3] === MAT.emblem) continue; const u = [0, 1, 2].map((k) => this.uv[this.t[i + k] * 2]); if (Math.max(...u) - Math.min(...u) < 0.5 || Math.max(...u) < 0.15 || Math.min(...u) > -0.15 || Math.max(...u) > 0.51 || Math.min(...u) < -0.51) continue;
      for (let k = 0; k < 3; k++) { if (u[k] > 0) continue; const v = this.t[i + k]; let w = again.get(v); if (w === undefined) { w = this.count; again.set(v, w); this.p.push(...this.P(v)); this.n.push(...this.N(v)); this.uv.push(this.uv[v * 2] + AROUND, this.uv[v * 2 + 1]); this.c.push(...this.c.slice(v * 4, v * 4 + 4)); this.si.push(...this.si.slice(v * 4, v * 4 + 4)); this.sw.push(...this.sw.slice(v * 4, v * 4 + 4)); this.bind.push(this.bind[v]); } this.t[i + k] = w; } }
    return this;
  }
  tri(a: number, b: number, c: number) { this.t.push(a, b, c); this.tm.push(this.mat); this.ts.push(this.seg); this.tf.push(this.flag); }
  quad(a: number, b: number, c: number, d: number) { this.tri(a, b, c); this.tri(a, c, d); }
  P(i: number): V3 { return [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]]; }
  N(i: number): V3 { return [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]]; }

  /** (nu+1) x (nv+1) sheet; outward is u cross v. */
  grid(nu: number, nv: number, f: (u: number, v: number) => { p: V3; uv?: [number, number] } & VOpt, wrap = false): this {
    const o = this.count, w = nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = f(i / nu, j / nv); this.vert(r.p, r.uv?.[0] ?? i / nu, r.uv?.[1] ?? j / nv, r); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * w + i, b = a + 1, c = a + w, d = c + 1; this.quad(a, b, d, c); }
    void wrap;
    return this;
  }
  /** Body of revolution around +y: profile of [radius, y]. */
  lathe(prof: [number, number][], nu: number, o: VOpt & { sharp?: boolean; uvScale?: number; center?: V3; squash?: [number, number] } = {}): this {
    let l = 0; const L = prof.map((p, i) => (l += i ? Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]) : 0)), c = o.center ?? [0, 0, 0], sq = o.squash ?? [1, 1];
    const mr = Math.max(...prof.map((p) => p[0]));
    return this.grid(nu, prof.length - 1, (u, v) => { const k = Math.round(v * (prof.length - 1)), a = u * Math.PI * 2; return { p: [c[0] + Math.sin(a) * prof[k][0] * sq[0], c[1] + prof[k][1], c[2] + Math.cos(a) * prof[k][0] * sq[1]], uv: [u * Math.PI * 2 * mr, L[k]], ...o }; });
  }
  /** Loft closed cross sections (each the same number of points) along a path. */
  loft(rings: V3[][], o: VOpt & { capA?: boolean; capB?: boolean; uv?: (ring: number, k: number) => [number, number] } = {}): this {
    const n = rings[0].length, base = this.count;
    rings.forEach((r, j) => { for (let k = 0; k <= n; k++) { const q = r[k % n], w = o.uv ? o.uv(j, k) : ([k / n * 0.1, j / rings.length] as [number, number]); this.vert(q, w[0], w[1], o); } });
    for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < n; k++) { const a = base + j * (n + 1) + k, b = a + 1, c = a + n + 1, d = c + 1; this.quad(a, b, d, c); }
    const cap = (j: number, flip: boolean) => { const m = rings[j].reduce((s, q) => add(s, q), [0, 0, 0] as V3), c = this.vert(mul(m, 1 / n), 0, 0, o), s = base + j * (n + 1); for (let k = 0; k < n; k++) flip ? this.tri(c, s + k + 1, s + k) : this.tri(c, s + k, s + k + 1); };
    if (o.capA) cap(0, true); if (o.capB) cap(rings.length - 1, false);
    return this;
  }
  /** Tube with n sides following points; radius may vary. */
  tube(path: V3[], r: number | ((i: number) => number), n = 6, o: VOpt & { closed?: boolean; flat?: number; up?: V3 } = {}): this {
    const m = path.length, rings: V3[][] = [];
    let up: V3 = o.up ?? [0, 1, 0]; let L = 0; const ls: number[] = [];
    for (let i = 0; i < m; i++) {
      const a = path[o.closed ? (i - 1 + m) % m : Math.max(0, i - 1)], b = path[o.closed ? (i + 1) % m : Math.min(m - 1, i + 1)], t = norm(sub(b, a));
      let s = cross(t, up); if (len(s) < 1e-3) s = cross(t, [1, 0, 0.1]); s = norm(s); const q = cross(s, t); up = q;
      const R = typeof r === 'number' ? r : r(i), ring: V3[] = [];
      for (let k = 0; k < n; k++) { const an = (k / n) * Math.PI * 2; ring.push(mad(mad(path[i], s, Math.cos(an) * R), q, -Math.sin(an) * R * (o.flat ?? 1))); /* this way round, or every cord and rim is seen from its inside */ }
      rings.push(ring); L += i ? len(sub(path[i], path[i - 1])) : 0; ls.push(L);
    }
    if (o.closed) { rings.push(rings[0]); ls.push(L + len(sub(path[0], path[m - 1]))); }
    return this.loft(rings, { ...o, capA: !o.closed, capB: !o.closed, uv: (j, k) => [k / n * 0.06, ls[j]] });
  }
  box(c: V3, h: V3, o: VOpt & { x?: V3; y?: V3; z?: V3 } = {}): this {
    const X = o.x ?? [1, 0, 0], Y = o.y ?? [0, 1, 0], Z = o.z ?? [0, 0, 1], q = (a: number, b: number, d: number): V3 => mad(mad(mad(c, X, a * h[0]), Y, b * h[1]), Z, d * h[2]);
    const f: [number, number, number][][] = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const s of f) { const v = s.map((e, i) => this.vert(q(...e), [0, 0.1, 0.1, 0][i], [0, 0, 0.1, 0.1][i], o)); this.quad(v[0], v[1], v[2], v[3]); }
    return this;
  }
  sphere(c: V3, r: V3 | number, nu = 12, nv = 8, o: VOpt = {}): this {
    const R: V3 = typeof r === 'number' ? [r, r, r] : r;
    return this.grid(nu, nv, (u, v) => { const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI; return { p: [c[0] + Math.sin(a) * Math.cos(b) * R[0], c[1] + Math.sin(b) * R[1], c[2] + Math.cos(a) * Math.cos(b) * R[2]], uv: [u * 6.28 * R[0], v * 3.14 * R[1]], ...o }; });
  }
  /** Keep the part of the triangles where f > 0, cutting cleanly along f = 0. */
  clip(f: (p: V3, i: number) => number): this {
    const n0 = this.count, val: number[] = []; for (let i = 0; i < n0; i++) val.push(f(this.P(i), i));
    const T = this.t, M = this.tm, S = this.ts, F = this.tf; this.t = []; this.tm = []; this.ts = []; this.tf = [];
    const cut = new Map<number, number>();
    const edge = (a: number, b: number) => {
      if (a > b) { const q = a; a = b; b = q; } const k = a * 4194304 + b; let r = cut.get(k); if (r !== undefined) return r;
      const t = clamp(val[a] / (val[a] - val[b]), 0.02, 0.98); r = this.lerpVert(a, b, t); cut.set(k, r); return r;
    };
    for (let i = 0; i < M.length; i++) {
      const v = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]], s = v.map((k) => val[k] > 0), c = +s[0] + +s[1] + +s[2]; if (!c) continue;
      this.mat = M[i]; this.seg = S[i]; this.flag = F[i];
      if (c === 3) { this.tri(v[0], v[1], v[2]); continue; }
      const k = c === 1 ? s.indexOf(true) : s.indexOf(false), a = v[k], b = v[(k + 1) % 3], d = v[(k + 2) % 3], x = edge(a, b), y = edge(a, d);
      if (c === 1) this.tri(a, x, y); else { this.tri(x, b, d); this.tri(x, d, y); }
    }
    return this.compact();
  }
  /** Cut every edge that lies where `ok` says in two, and lift the new points on to the curve that the normals describe: a sleeve with twelve sides becomes one with twenty-four, and round. */
  rounder(ok: (p: V3) => boolean, k = 0.72): this {
    this.normals(); const w = this.weld(), in_ = Array.from({ length: this.count }, (_, i) => ok(this.P(i))), T = this.t, M = this.tm, S = this.ts, F = this.tf, cut = new Map<number, number>(); this.t = []; this.tm = []; this.ts = []; this.tf = [];
    const mid = (a: number, b: number): number => { if (!in_[a] || !in_[b]) return -1; const q = a < b ? a * 4194304 + b : b * 4194304 + a; let r = cut.get(q); if (r !== undefined) return r; const A = this.P(a), D = this.P(b), m = mix3(A, D, 0.5), x = w[a] < w[b] ? a : b, y = x === a ? b : a, na = this.N(x), nb = this.N(y), pa = mad(m, na, -dot(sub(m, this.P(x)), na)), pb = mad(m, nb, -dot(sub(m, this.P(y)), nb)), p = mix3(m, mix3(pa, pb, 0.5), k); r = this.lerpVert(x, y, 0.49); this.p.splice(r * 3, 3, ...p); cut.set(q, r); return r; };
    for (let i = 0; i < M.length; i++) { this.mat = M[i]; this.seg = S[i]; this.flag = F[i]; const v = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]], e = [mid(v[0], v[1]), mid(v[1], v[2]), mid(v[2], v[0])], n = e.filter((q) => q >= 0).length;
      if (!n) this.tri(v[0], v[1], v[2]); else if (n === 3) { this.tri(v[0], e[0], e[2]); this.tri(e[0], v[1], e[1]); this.tri(e[2], e[1], v[2]); this.tri(e[0], e[1], e[2]); }
      else if (n === 1) { const j = e.findIndex((q) => q >= 0); this.tri(v[j], e[j], v[(j + 2) % 3]); this.tri(e[j], v[(j + 1) % 3], v[(j + 2) % 3]); }
      else { const j = e.findIndex((q) => q < 0), a = v[j], b = v[(j + 1) % 3], c = v[(j + 2) % 3], x = e[(j + 1) % 3], y = e[(j + 2) % 3]; this.tri(c, y, x); this.tri(a, b, x); this.tri(a, x, y); } }
    return this;
  }
  /** Turn in the open edges of a cloth: each is drawn out into a smooth line, and a narrow rolled seam is sewn along it. */
  hem(ok: (p: V3) => boolean, r: number, near: (p: V3) => number, o: VOpt & { sides?: number; flat?: number } = {}): this {
    const T = this.t, use = new Map<number, number>(), next = new Map<number, number>(), key = (a: number, b: number) => a * 4194304 + b; for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) use.set(key(T[i + k], T[i + ((k + 1) % 3)]), 1);
    for (const k of use.keys()) { const a = Math.floor(k / 4194304), b = k % 4194304; if (!use.has(key(b, a)) && ok(this.P(a)) && ok(this.P(b))) next.set(a, b); }
    let follow = NOBIND; const seen = new Set<number>(); for (const s of [...next.keys()]) {
      if (seen.has(s)) continue; const L: number[] = []; let v: number | undefined = s; while (v !== undefined && !seen.has(v)) { seen.add(v); L.push(v); v = next.get(v); } if (v !== s || L.length < 9) continue;
      const n = L.length; let q = L.map((i) => this.P(i)); for (let it = 0; it < 26; it++) q = q.map((c, i) => { const m = mix3(q[(i + n - 1) % n], q[(i + 1) % n], 0.5); return mix3(c, m, it > 13 && it % 2 ? -0.52 : 0.5); }); /* smoothed, first freely, then without drawing it in further */ L.forEach((i, j) => { this.p.splice(i * 3, 3, ...q[j]); this.bind[i] = near(q[j]); }); /* each follows the skin right under it, or the line would jog on another build */
      // close neighbours are one point; then the line is run through the rest as a curve
      const pick: number[] = [0]; for (let j = 1; j < n; j++) if (len(sub(q[j], q[pick[pick.length - 1]])) > 0.007 && len(sub(q[j], q[0])) > 0.004) pick.push(j); if (pick.length < 6) continue; const path = spline(pick.map((j) => q[j]), true, 0.009), b = this.count, S = o.sides ?? 5; this.tube(path, r, S, { ...o, closed: true });
      for (let i = b; i < this.count; i++) { const f = Math.floor((i - b) / (S + 1)) % path.length, p = path[f]; if ((i - b) % (S + 1) === 0) follow = near(p); let w = 0, bd = 9; for (let j = 0; j < n; j++) { const d = len(sub(q[j], p)); if (d < bd) { bd = d; w = L[j]; } } for (let c = 0; c < 4; c++) { this.si[i * 4 + c] = this.si[w * 4 + c]; this.sw[i * 4 + c] = this.sw[w * 4 + c]; } this.bind[i] = follow; }
    }
    return this;
  }
  lerpVert(a: number, b: number, t: number): number {
    const r = this.count, m = (A: number[], k: number) => { for (let c = 0; c < k; c++) A.push(lerp(A[a * k + c], A[b * k + c], t)); };
    m(this.p, 3); m(this.n, 3); m(this.uv, 2); m(this.c, 4);
    const w = new Map<number, number>(); for (const [v, k] of [[a, 1 - t], [b, t]]) for (let c = 0; c < 4; c++) { const g = this.sw[v * 4 + c] * k; if (g > 0) w.set(this.si[v * 4 + c], (w.get(this.si[v * 4 + c]) ?? 0) + g); }
    pushWeights(this, w); this.bind.push(t < 0.5 ? this.bind[a] : this.bind[b]);
    return r;
  }
  compact(): this {
    const n = this.count, map = new Int32Array(n).fill(-1); let m = 0; for (const v of this.t) if (map[v] < 0) map[v] = m++;
    const re = (A: number[], k: number) => { const o = new Array(m * k); for (let i = 0; i < n; i++) if (map[i] >= 0) for (let c = 0; c < k; c++) o[map[i] * k + c] = A[i * k + c]; return o; };
    this.p = re(this.p, 3); this.n = re(this.n, 3); this.uv = re(this.uv, 2); this.c = re(this.c, 4); this.si = re(this.si, 4); this.sw = re(this.sw, 4); this.bind = re(this.bind, 1); this.t = this.t.map((v) => map[v]);
    return this;
  }
  /** Identify vertices that share a place. */
  weld(eps = 2e-4): Int32Array {
    const n = this.count, r = new Int32Array(n), m = new Map<string, number>(), k = 1 / eps;
    for (let i = 0; i < n; i++) { const s = `${Math.round(this.p[i * 3] * k)},${Math.round(this.p[i * 3 + 1] * k)},${Math.round(this.p[i * 3 + 2] * k)}`; const e = m.get(s); if (e === undefined) { m.set(s, i); r[i] = i; } else r[i] = e; }
    return r;
  }
  /** Smooth normals across coincident vertices. */
  normals(): this {
    const w = this.weld(), n = this.count, a = new Float64Array(n * 3);
    for (let i = 0; i < this.t.length; i += 3) { const A = this.t[i], B2 = this.t[i + 1], C = this.t[i + 2], c = cross(sub(this.P(B2), this.P(A)), sub(this.P(C), this.P(A))); for (const v of [A, B2, C]) for (let k = 0; k < 3; k++) a[w[v] * 3 + k] += c[k]; }
    for (let i = 0; i < n; i++) { const q = norm([a[w[i] * 3], a[w[i] * 3 + 1], a[w[i] * 3 + 2]]); this.n[i * 3] = q[0]; this.n[i * 3 + 1] = q[1]; this.n[i * 3 + 2] = q[2]; }
    return this;
  }
  /** Boundary loops as ordered vertex lists. */
  loops(): number[][] {
    const w = this.weld(), e = new Map<string, [number, number]>();
    for (let i = 0; i < this.t.length; i += 3) for (let k = 0; k < 3; k++) { const a = this.t[i + k], b = this.t[i + ((k + 1) % 3)], x = w[a], y = w[b]; if (x === y) continue; const r = `${y},${x}`; if (e.has(r)) e.delete(r); else e.set(`${x},${y}`, [a, b]); }
    const next = new Map<number, [number, number]>(); for (const [a, b] of e.values()) next.set(w[a], [a, b]);
    const out: number[][] = [];
    while (next.size) { const s = next.keys().next().value as number; const l: number[] = []; let c = s; for (let g = 0; g < 20000; g++) { const q = next.get(c); if (!q) break; next.delete(c); l.push(q[0]); c = w[q[1]]; if (c === s) break; } if (l.length > 3) out.push(l); }
    return out;
  }
  /** Give a sheet an inside and an edge. */
  thicken(t: number | ((i: number) => number), inner?: { mat?: number; ao?: number }): this {
    this.normals(); const n = this.count, T = this.t.slice(), M = this.tm.slice(), S = this.ts.slice(), F = this.tf.slice(), lp = this.loops();
    const dup = (i: number, k: number, ao: number) => { const r = this.count; this.vert(mad(this.P(i), this.N(i), -k), this.uv[i * 2], this.uv[i * 2 + 1], { ao: this.c[i * 4] * ao, wear: this.c[i * 4 + 1], sway: this.c[i * 4 + 2], dye: this.c[i * 4 + 3], vid: this.bind[i] }); for (let c = 0; c < 4; c++) { this.si[r * 4 + c] = this.si[i * 4 + c]; this.sw[r * 4 + c] = this.sw[i * 4 + c]; } return r; };
    const T0 = (i: number) => (typeof t === 'number' ? t : t(i));
    for (let i = 0; i < n; i++) dup(i, T0(i), inner?.ao ?? 0.45);
    for (let i = 0; i < M.length; i++) { this.mat = inner?.mat ?? M[i]; this.seg = S[i]; this.flag = F[i]; this.tri(T[i * 3] + n, T[i * 3 + 2] + n, T[i * 3 + 1] + n); }
    for (const l of lp) { this.mat = M[0]; this.seg = S[0]; this.flag = F[0]; const a = l.map((v) => dup(v, 0, 1)), b = l.map((v) => dup(v, T0(v), 0.8)); for (let i = 0; i < l.length; i++) { const j = (i + 1) % l.length; this.quad(a[j], a[i], b[i], b[j]); } }
    return this;
  }
  /** Append another piece. */
  add(g: Geo): this {
    const o = this.count; const cat = (a: number[], b: number[]) => { for (const x of b) a.push(x); };
    cat(this.p, g.p); cat(this.n, g.n); cat(this.uv, g.uv); cat(this.c, g.c); cat(this.si, g.si); cat(this.sw, g.sw); cat(this.bind, g.bind); for (const v of g.t) this.t.push(v + o); cat(this.tm, g.tm); cat(this.ts, g.ts); cat(this.tf, g.tf);
    return this;
  }
  xf(f: (p: V3) => V3, from = 0): this { for (let i = from; i < this.count; i++) { const q = f(this.P(i)); this.p[i * 3] = q[0]; this.p[i * 3 + 1] = q[1]; this.p[i * 3 + 2] = q[2]; } return this; }
  mirror(): Geo {
    const g = new Geo().add(this); for (let i = 0; i < g.count; i++) { g.p[i * 3] *= -1; g.n[i * 3] *= -1; g.bind[i] = NOBIND; } for (let i = 0; i < g.t.length; i += 3) { const q = g.t[i + 1]; g.t[i + 1] = g.t[i + 2]; g.t[i + 2] = q; }
    const mb = (b: number) => (b >= 6 && b < 12 ? b + 6 : b >= 12 && b < 18 ? b - 6 : b >= 18 && b < 22 ? b + 4 : b >= 22 && b < 26 ? b - 4 : b), ms = (s: number) => (s === 3 || s === 4 || s === 7 || s === 8 ? s + 2 : s === 5 || s === 6 || s === 9 || s === 10 ? s - 2 : s);
    g.si = g.si.map(mb); g.ts = g.ts.map(ms); return g;
  }
  flip(): this { for (let i = 0; i < this.t.length; i += 3) { const q = this.t[i + 1]; this.t[i + 1] = this.t[i + 2]; this.t[i + 2] = q; } return this; }
  each(f: (i: number, p: V3) => void): this { for (let i = 0; i < this.count; i++) f(i, this.P(i)); return this; }

  /** Everything rides on one bone. */
  rigid(bone: number, seg = bone < NB ? BONE_SEG[bone] : 255, vid = NOBIND): this { for (let i = 0; i < this.count; i++) { this.si[i * 4] = bone; this.sw[i * 4] = 1; for (let c = 1; c < 4; c++) this.sw[i * 4 + c] = 0; this.bind[i] = vid; } this.ts.fill(seg); this.seg = seg; return this; }
  weights(f: (p: V3, i: number) => [number, number][]): this { for (let i = 0; i < this.count; i++) setWeights(this, i, f(this.P(i), i)); return this; }

  /** Split corners sharper than `crease` degrees, then write GPU buffers. */
  build(crease = 50): THREE.BufferGeometry {
    const w = this.weld(1e-4), nt = this.tm.length, fn = new Float32Array(nt * 3), by = new Map<number, number[]>(), cos = Math.cos((crease * Math.PI) / 180);
    for (let i = 0; i < nt; i++) { const c = cross(sub(this.P(this.t[i * 3 + 1]), this.P(this.t[i * 3])), sub(this.P(this.t[i * 3 + 2]), this.P(this.t[i * 3]))); fn.set(c, i * 3); for (let k = 0; k < 3; k++) { const v = w[this.t[i * 3 + k]]; const l = by.get(v); if (l) l.push(i); else by.set(v, [i]); } }
    const key = new Map<string, number>(), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], SI: number[] = [], SW: number[] = [], G: number[] = [], I: number[] = [];
    for (let i = 0; i < nt; i++) {
      const fl = Math.hypot(fn[i * 3], fn[i * 3 + 1], fn[i * 3 + 2]); if (fl < 1e-12) continue;
      for (let k = 0; k < 3; k++) {
        const v = this.t[i * 3 + k]; let x = 0, y = 0, z = 0;
        for (const j of by.get(w[v])!) { const jl = Math.hypot(fn[j * 3], fn[j * 3 + 1], fn[j * 3 + 2]) || 1; if ((fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2]) / (fl * jl) >= cos) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } }
        const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
        const s = `${v},${this.tm[i]},${this.ts[i]},${this.tf[i]},${Math.round(x * 40)},${Math.round(y * 40)},${Math.round(z * 40)}`; let r = key.get(s);
        if (r === undefined) {
          r = P.length / 3; key.set(s, r); P.push(this.p[v * 3], this.p[v * 3 + 1], this.p[v * 3 + 2]); N.push(x, y, z); U.push(this.uv[v * 2], this.uv[v * 2 + 1]); for (let c = 0; c < 4; c++) { C.push(Math.round(sat(this.c[v * 4 + c]) * 255)); SI.push(this.si[v * 4 + c]); }
          let sum = 0; for (let c = 0; c < 4; c++) sum += this.sw[v * 4 + c]; sum = sum || 1; let q = 255; for (let c = 3; c > 0; c--) { const e = Math.round((this.sw[v * 4 + c] / sum) * 255); q -= e; SW.push(e); } SW.splice(SW.length - 3, 3, q, SW[SW.length - 1], SW[SW.length - 2], SW[SW.length - 3]);
          G.push(this.bind[v], this.ts[i], this.tm[i], this.tf[i]);
        }
        I.push(r);
      }
    }
    const g = new THREE.BufferGeometry(), A = (a: THREE.TypedArray, n: number, nm = false, int = false) => { const b = new THREE.BufferAttribute(a, n, nm); if (int) b.gpuType = THREE.IntType; return b; };
    g.setAttribute('position', A(new Float32Array(P), 3)); g.setAttribute('normal', A(new Float32Array(N), 3)); g.setAttribute('uv', A(new Float32Array(U), 2)); g.setAttribute('gp', A(new Uint8Array(C), 4, true));
    g.setAttribute('skinIndex', A(new Uint8Array(SI), 4, false, true)); g.setAttribute('skinWeight', A(new Uint8Array(SW), 4, true)); g.setAttribute('gid', A(new Uint16Array(G), 4, false, true));
    g.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1));
    return g;
  }
}
export function setWeights(g: Geo, i: number, l: [number, number][]) { const s = l.filter((x) => x[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((a, b) => a + b[1], 0) || 1; for (let c = 0; c < 4; c++) { g.si[i * 4 + c] = s[c]?.[0] ?? 0; g.sw[i * 4 + c] = (s[c]?.[1] ?? 0) / t; } }
function pushWeights(g: Geo, w: Map<number, number>) { const s = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((a, b) => a + b[1], 0) || 1; for (let c = 0; c < 4; c++) { g.si.push(s[c]?.[0] ?? 0); g.sw.push((s[c]?.[1] ?? 0) / t); } }

/** Merge several finished geometries (used for crowd archetypes). */
export function mergeGeos(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); let nv = 0, ni = 0; for (const l of list) { nv += l.attributes.position.count; ni += l.index!.count; }
  for (const k of ['position', 'normal', 'uv', 'gp', 'skinIndex', 'skinWeight', 'gid']) {
    const a0 = list[0].attributes[k] as THREE.BufferAttribute, T = a0.array.constructor as new (n: number) => THREE.TypedArray, arr = new T(nv * a0.itemSize); let o = 0; for (const l of list) { const a = l.attributes[k].array as THREE.TypedArray; (arr as Float32Array).set(a as Float32Array, o); o += a.length; }
    const b = new THREE.BufferAttribute(arr, a0.itemSize, a0.normalized); b.gpuType = a0.gpuType; g.setAttribute(k, b);
  }
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, v = 0; for (const l of list) { const a = l.index!.array; for (let i = 0; i < a.length; i++) I[o++] = a[i] + v; v += l.attributes.position.count; }
  g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

/** The dummy the armour is hammered over. */
export class Fit {
  readonly gpu: BodyGPU; readonly P: Float32Array; readonly n: number;
  /** skin triangles at level 1 */
  readonly tris: Uint16Array; readonly rep: Uint16Array;
  readonly bvh: BVH; readonly torso: BVH; /** without the arms, which hang where a skirt would be */ readonly trunk: BVH; readonly torsoTris: Uint32Array;
  readonly J: (b: number) => V3;
  private adj: { start: Uint32Array; list: Uint16Array };
  private cache = new Map<number, { P: Float32Array; N: Float32Array }>();
  constructor(gpu: BodyGPU, level: 1 | 2 = 1) {
    this.gpu = gpu; this.P = gpu.pos[0]; this.n = gpu.asset.prefix[level];
    const ix = gpu.index[level], id = gpu.ident, T: number[] = [], To: number[] = [], Tr: number[] = [];
    for (let i = 0; i < ix.length; i += 3) { if ((id[ix[i] * 4 + 2] & 7) || (id[ix[i + 1] * 4 + 2] & 7) || (id[ix[i + 2] * 4 + 2] & 7)) continue; T.push(ix[i], ix[i + 1], ix[i + 2]); if (id[ix[i] * 4] <= 1) To.push(ix[i], ix[i + 1], ix[i + 2]); if ([0, 1, 2].every((k) => { const s = id[ix[i + k] * 4]; return s <= 1 || s >= 7; })) Tr.push(ix[i], ix[i + 1], ix[i + 2]); }
    this.tris = Uint16Array.from(T);
    const rep = (this.rep = new Uint16Array(this.n)), m = new Map<string, number>(), P = this.P;
    for (let i = 0; i < this.n; i++) { const k = `${Math.round(P[i * 3] * 5e3)},${Math.round(P[i * 3 + 1] * 5e3)},${Math.round(P[i * 3 + 2] * 5e3)}`; const e = m.get(k); if (e === undefined) { m.set(k, i); rep[i] = i; } else rep[i] = e; }
    this.bvh = new BVH(P, this.tris); this.torsoTris = Uint32Array.from(To); this.torso = new BVH(P, To); this.trunk = new BVH(P, Tr);
    const cnt = new Uint32Array(this.n + 1); for (const v of T) cnt[rep[v] + 1] += 2; for (let i = 0; i < this.n; i++) cnt[i + 1] += cnt[i];
    const list = new Uint16Array(T.length * 2), at = cnt.slice(); for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const v = rep[T[i + k]]; list[at[v]++] = rep[T[i + ((k + 1) % 3)]]; list[at[v]++] = rep[T[i + ((k + 2) % 3)]]; }
    this.adj = { start: cnt, list };
    const J = gpu.rigs[0].joint; this.J = (b) => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]];
  }
  /** Skin relaxed by k rounds of averaging, with normals. */
  relaxed(k: number) {
    let r = this.cache.get(k); if (r) return r;
    const { n, rep, adj } = this; let a = Float32Array.from(this.P.subarray(0, n * 3)), b = new Float32Array(n * 3);
    for (let it = 0; it < k; it++) { for (let i = 0; i < n; i++) { if (rep[i] !== i) continue; const s = adj.start[i], e = adj.start[i + 1]; if (e === s) { b[i * 3] = a[i * 3]; b[i * 3 + 1] = a[i * 3 + 1]; b[i * 3 + 2] = a[i * 3 + 2]; continue; } let x = 0, y = 0, z = 0; for (let q = s; q < e; q++) { const j = adj.list[q] * 3; x += a[j]; y += a[j + 1]; z += a[j + 2]; } const w = 1 / (e - s); for (let c = 0; c < 3; c++) b[i * 3 + c] = lerp(a[i * 3 + c], [x, y, z][c] * w, 0.7); } const t = a; a = b; b = t; }
    const N = new Float32Array(n * 3); for (let i = 0; i < this.tris.length; i += 3) { const A = rep[this.tris[i]] * 3, B2 = rep[this.tris[i + 1]] * 3, C = rep[this.tris[i + 2]] * 3, c = cross([a[B2] - a[A], a[B2 + 1] - a[A + 1], a[B2 + 2] - a[A + 2]], [a[C] - a[A], a[C + 1] - a[A + 1], a[C + 2] - a[A + 2]]); for (const v of [A, B2, C]) for (let q = 0; q < 3; q++) N[v + q] += c[q]; }
    for (let i = 0; i < n; i++) { const q = norm([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); N.set(q, i * 3); }
    r = { P: a, N }; this.cache.set(k, r); return r;
  }
  /** A sheet lifted off the body: `keep` > 0 selects the region, `off` is the gap above the skin. */
  shell(o: { keep: (p: V3, v: number) => number; off: number | ((p: V3, n: V3) => number); relax: number; boost?: [number, number, number]; uv: (p: V3) => [number, number]; mat: number; c?: (p: V3) => VOpt; segs?: number[]; margin?: number | ((p: V3) => number) }): Geo {
    const R = this.relaxed(o.relax), g = new Geo(), { n, rep, P } = this, map = new Int32Array(n).fill(-1), lo = o.boost ? this.relaxed(o.boost[0]) : null, hi = o.boost ? this.relaxed(o.boost[1]) : null;
    const q: Float32Array = new Float32Array(n * 3), lift = new Float32Array(n);
    for (let i = 0; i < n; i++) { if (rep[i] !== i) continue; const N: V3 = [R.N[i * 3], R.N[i * 3 + 1], R.N[i * 3 + 2]]; const b: V3 = [R.P[i * 3], R.P[i * 3 + 1], R.P[i * 3 + 2]]; if (lo && hi) for (let c = 0; c < 3; c++) b[c] += (lo.P[i * 3 + c] - hi.P[i * 3 + c]) * o.boost![2]; q.set(b, i * 3); const off = typeof o.off === 'number' ? o.off : o.off(b, N); lift[i] = Math.max(off, (P[i * 3] - b[0]) * N[0] + (P[i * 3 + 1] - b[1]) * N[1] + (P[i * 3 + 2] - b[2]) * N[2] + (typeof o.margin === 'function' ? o.margin(b) : o.margin ?? 0.003)); }
    const l2 = lift.slice(); for (let it = 0; it < 2; it++) { for (let i = 0; i < n; i++) { if (rep[i] !== i) continue; let s = lift[i], w = 1; for (let k = this.adj.start[i]; k < this.adj.start[i + 1]; k++) { s += lift[this.adj.list[k]]; w++; } l2[i] = Math.max(lift[i] * 0.98, s / w); } lift.set(l2); }
    const segs = o.segs ? new Set(o.segs) : null, id = this.gpu.ident; g.mat = o.mat;
    for (let i = 0; i < this.tris.length; i += 3) {
      const sg = id[this.tris[i] * 4]; if (segs && !segs.has(sg)) continue; g.seg = sg;
      const v = [0, 1, 2].map((k) => { const r = rep[this.tris[i + k]]; if (map[r] < 0) { const p: V3 = [q[r * 3] + R.N[r * 3] * lift[r], q[r * 3 + 1] + R.N[r * 3 + 1] * lift[r], q[r * 3 + 2] + R.N[r * 3 + 2] * lift[r]], w = o.uv(p); map[r] = g.vert(p, w[0], w[1], { ...(o.c?.(p) ?? {}), vid: r }); for (let c = 0; c < 4; c++) { g.si[map[r] * 4 + c] = this.gpu.skinIndex[r * 4 + c]; g.sw[map[r] * 4 + c] = this.gpu.skinWeight[r * 4 + c] / 255; } } return map[r]; });
      g.tri(v[0], v[1], v[2]);
    }
    const vids = g.bind; return g.clip((p, i) => o.keep(p, vids[i]));
  }
  /** Skin and body-fit data from the nearest skin. */
  bind(g: Geo, o: { bvh?: BVH; from?: number; seg?: number } = {}): Geo {
    const h = o.bvh ?? this.bvh, id = this.gpu.ident;
    for (let i = o.from ?? 0; i < g.count; i++) { const p = g.P(i), r = h.near(p[0], p[1], p[2]), k = r.u > 0.5 ? 1 : r.v > 0.5 ? 2 : 0, v = [0, 1, 2].map((c) => h.I[r.tri * 3 + c]), b = [1 - r.u - r.v, r.u, r.v], w = new Map<number, number>(); for (let c = 0; c < 3; c++) for (let q = 0; q < 4; q++) { const s = (this.gpu.skinWeight[v[c] * 4 + q] / 255) * b[c]; if (s > 0) w.set(this.gpu.skinIndex[v[c] * 4 + q], (w.get(this.gpu.skinIndex[v[c] * 4 + q]) ?? 0) + s); } setWeights(g, i, [...w]); g.bind[i] = v[k]; }
    const nt = g.tm.length; for (let i = 0; i < nt; i++) { const v = g.t[i * 3]; if ((o.from ?? 0) > v) continue; g.ts[i] = o.seg ?? (g.bind[v] < this.gpu.n ? id[g.bind[v] * 4] : 255); }
    return g;
  }
  /** The skin vertex nearest a point, out of all there are. */
  nearest(p: V3): number { const P = this.gpu.pos[0], id = this.gpu.ident; let b = 0, bd = 9; for (let i = 0; i < P.length / 3; i++) { const dy = P[i * 3 + 1] - p[1]; if (dy > 0.05 || dy < -0.05 || id[i * 4 + 2] & 7) continue; const dx = P[i * 3] - p[0], dz = P[i * 3 + 2] - p[2], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; b = i; } } return b; }
  /** Keeps the bones it has, but moves in and out with whatever skin is under it, so that it sits as close on a small head as on a large one. */
  ride(g: Geo): Geo { for (let i = 0; i < g.count; i++) { const p = g.P(i), r = this.bvh.near(p[0], Math.max(p[1], 1.62), p[2]), k = r.u > 0.5 ? 1 : r.v > 0.5 ? 2 : 0; if (r.tri >= 0) g.bind[i] = this.bvh.I[r.tri * 3 + k]; } return g; }
  private near = new Map<string, BVH>();
  private zone(name: 'head' | 'legs' | 'all'): BVH {
    if (name === 'all') return this.bvh; let b = this.near.get(name); if (b) return b;
    const id = this.gpu.ident, ok = name === 'head' ? (s: number) => s === SEG.head : (s: number) => s <= 1 || s >= SEG.thighL, T: number[] = [];
    for (let i = 0; i < this.tris.length; i += 3) if (ok(id[this.tris[i] * 4])) T.push(this.tris[i], this.tris[i + 1], this.tris[i + 2]);
    b = new BVH(this.P, T); this.near.set(name, b); return b;
  }
  /** Give loose vertices a skin vertex to follow when the wearer is built differently. Weights stay as they are. */
  attach(g: Geo, zone: 'head' | 'legs' | 'all' = 'all'): Geo {
    const h = this.zone(zone), seen = new Map<string, number>();
    for (let i = 0; i < g.count; i++) { if (g.bind[i] !== NOBIND) continue; const p = g.P(i), k = `${Math.round(p[0] * 400)},${Math.round(p[1] * 400)},${Math.round(p[2] * 400)}`; let v = seen.get(k); if (v === undefined) { const r = h.near(p[0], p[1], p[2]); v = h.I[r.tri * 3 + (r.u > 0.5 ? 1 : r.v > 0.5 ? 2 : 0)]; seen.set(k, v); } g.bind[i] = v; }
    return g;
  }
  private twin = new Map<number, number>();
  /** The same piece for the other side of the body. */
  mirror(g: Geo): Geo {
    const m = g.mirror(), P = this.P;
    for (let i = 0; i < g.count; i++) { const v = g.bind[i]; if (v === NOBIND) continue; let w = this.twin.get(v); if (w === undefined) { const r = this.bvh.near(-P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); w = this.bvh.I[r.tri * 3 + (r.u > 0.5 ? 1 : r.v > 0.5 ? 2 : 0)]; this.twin.set(v, w); } m.bind[i] = w; }
    return m;
  }
  /** Distance from an axis point outwards to the skin. */
  radius(c: V3, d: V3, bvh = this.bvh): number { const h = bvh.ray(c[0], c[1], c[2], d[0], d[1], d[2], 0.6); return h.tri < 0 ? 0.05 : h.t; }
  /** Nearest skin point and a smooth normal there. */
  touch(p: V3, bvh = this.torso): { p: V3; n: V3; v: number } {
    const h = bvh.near(p[0], p[1], p[2]), R = this.relaxed(4), v = [0, 1, 2].map((c) => this.rep[bvh.I[h.tri * 3 + c]]), b = [1 - h.u - h.v, h.u, h.v], n: V3 = [0, 0, 0]; for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) n[k] += R.N[v[c] * 3 + k] * b[c];
    return { p: [h.x, h.y, h.z], n: norm(n), v: v[0] };
  }
  /** A band laid on the body along a path of rough points. */
  strap(pts: V3[], o: { w: number; t?: number; off?: number; mat: number; closed?: boolean; bvh?: BVH; seg?: number; step?: number; dye?: number; round?: boolean }): Geo {
    const path = spline(pts, o.closed ?? false, o.step ?? 0.02), g = new Geo(), n = path.length, t = o.t ?? 0.003, off = o.off ?? 0.004; g.mat = o.mat;
    let q = path.map((p) => { const h = this.touch(p, o.bvh); return { p: mad(h.p, h.n, off), n: h.n }; });
    for (let it = 0; it < 3; it++) q = q.map((c, i) => { if (!o.closed && (i === 0 || i === n - 1)) return c; const a = q[(i - 1 + n) % n], b = q[(i + 1) % n], m = mul(add(a.p, b.p), 0.5), l = dot(sub(m, c.p), c.n); return { p: mad(c.p, c.n, Math.max(0, l) * 0.9), n: norm(add(add(a.n, b.n), mul(c.n, 2))) }; });
    const rows: V3[][] = [];
    for (let i = 0; i < n; i++) { const a = q[o.closed ? (i - 1 + n) % n : Math.max(0, i - 1)].p, b = q[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)].p, tn = norm(sub(b, a)), s = norm(cross(q[i].n, tn)), c = q[i]; const e = (x: number, y: number) => mad(mad(c.p, s, x * o.w * 0.5), c.n, y); rows.push([e(-1, 0), e(-0.92, t), e(0.92, t), e(1, 0)]); }
    if (o.closed) rows.push(rows[0]);
    let L = 0; const ls = rows.map((r, i) => (L += i ? len(sub(r[1], rows[i - 1][1])) : 0)), base = 0;
    rows.forEach((r, j) => r.forEach((p, k) => g.vert(p, k * o.w / 3, ls[j], { ao: k === 0 || k === 3 ? 0.6 : 1, wear: k === 1 || k === 2 ? 0.45 : 0.1, dye: o.dye ?? 0 })));
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < 3; k++) { const a = base + j * 4 + k; g.quad(a, a + 4, a + 5, a + 1); }
    return this.bind(g.flip(), { bvh: o.bvh, seg: o.seg });
  }
  /** Closed ring around a limb, found by casting outwards from its axis. */
  ring(c: V3, axis: V3, n: number, off: number, bvh = this.bvh, tilt?: V3): V3[] {
    const ax = norm(tilt ? add(axis, tilt) : axis); let x = norm(cross(ax, [0, 0, 1])); if (len(cross(ax, [0, 0, 1])) < 0.1) x = [1, 0, 0]; const y = cross(ax, x), out: V3[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d: V3 = norm(add(mul(x, Math.cos(a)), mul(y, Math.sin(a)))); out.push(mad(c, d, this.radius(c, d, bvh) + off)); }
    return out;
  }
}
/** Catmull-Rom resampled to an even step. */
export function spline(p: V3[], closed: boolean, step: number): V3[] {
  const n = p.length, at = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]), out: V3[] = [], m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = Math.max(1, Math.round(len(sub(c, b)) / step)); for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)) as V3); } }
  if (!closed) out.push(p[n - 1]); return out;
}
/** Beaded or rolled edge along every open border of a sheet. */
export function rims(g: Geo, r: number, mat: number, o: { sides?: number; min?: number; dye?: number; smooth?: number; out?: number; flat?: number } = {}): Geo {
  const out = new Geo(); g.normals();
  for (const l of g.loops()) {
    if (l.length < (o.min ?? 6)) continue; const n = l.length; let p = l.map((v) => mad(g.P(v), g.N(v), o.out ?? 0));
    for (let it = 0; it < (o.smooth ?? 2); it++) p = p.map((c, i) => mix3(c, mul(add(p[(i - 1 + n) % n], p[(i + 1) % n]), 0.5), 0.6));
    const t = new Geo(), s = o.sides ?? 6; t.mat = mat; t.flag = g.tf[0] ?? 0; t.tube(p, r, s, { closed: true, wear: 0.7, dye: o.dye ?? 0, flat: o.flat });
    for (let j = 0; j <= n; j++) for (let k = 0; k <= s; k++) { const i = j * (s + 1) + k, v = l[j % n]; for (let c = 0; c < 4; c++) { t.si[i * 4 + c] = g.si[v * 4 + c]; t.sw[i * 4 + c] = g.sw[v * 4 + c]; } t.bind[i] = g.bind[v]; t.c[i * 4 + 2] = g.c[v * 4 + 2]; }
    const segOf = new Map<number, number>(); for (let i = 0; i < g.tm.length; i++) for (let k = 0; k < 3; k++) segOf.set(g.t[i * 3 + k], g.ts[i]);
    for (let i = 0; i < t.tm.length; i++) t.ts[i] = segOf.get(l[Math.floor(t.t[i * 3] / (s + 1)) % n]) ?? 255;
    out.add(t);
  }
  return out;
}

export function gear(name: string, lods: Geo[], o: { crease?: number; pivot?: V3 } = {}): GearGeo {
  const g = lods.map((l) => l.unseam().build(o.crease ?? 50)); g[0].computeBoundingBox(); const c = new THREE.Vector3(); g[0].boundingBox!.getCenter(c);
  return { name, lods: g, pivot: o.pivot ? new THREE.Vector3(...o.pivot) : c };
}
export { B, SEG, MAT, clamp, lerp, sat, smooth };
