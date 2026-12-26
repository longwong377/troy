// The mason's yard: pieces of the static world are laid here, in metres, and merged into chunks for drawing.
// Local space of a frame: +y up, yaw turns +z towards +x. Faces wind anticlockwise seen from outside.
import * as THREE from 'three';
import { LAYERS, type Layer } from './layout.ts';
import { Solids, SURF, type Solid } from './solids.ts';
import type { Rng } from '../core/math.ts';

export type P3 = readonly [number, number, number];
export type RGB = readonly [number, number, number];
/** What a vertex shader may do with a surface. */
export const FLAG = { cloth: 1, glow: 2, foliage: 4, wet: 8, /** an animal's skin: uv is a place on it, along and up */ coat: 16, /** a lock of its hair: uv is across (and which lock), and from root to tip */ hair: 32 } as const;
export interface Light { x: number; y: number; z: number; r: number; kind: 'fire' | 'torch' | 'brazier' | 'hearth' | 'lamp' | 'pyre' }
/** Places the game cares about: spawn points, doors, people, things to look at. */
export interface Mark { kind: string; x: number; y: number; z: number; yaw: number; data?: Record<string, unknown> }
export interface FaceOpt { /** occlusion at the lower and upper edge */ ao0?: number; ao1?: number; /** texture offset in metres */ u?: number; v?: number; turn?: boolean }
export interface BoxOpt { /** faces to leave out, any of 'n' (-z) 's' (+z) 'e' (+x) 'w' (-x) 't' 'b' */ skip?: string; /** inward lean of the walls per metre of height */ batter?: number; top?: Layer; topTint?: RGB; /** darken the lowest metre */ foot?: number; bevel?: number; solid?: boolean | Partial<Solid>; turn?: boolean }
const CHUNK = 48;

class Buf {
  p = new Float32Array(3072); n = new Int8Array(4096); uv = new Float32Array(2048); m = new Uint8Array(4096); t = new Uint8Array(4096); i = new Uint32Array(6144); nv = 0; ni = 0;
  room(v: number, i: number) { while (this.nv + v > this.p.length / 3) { const g = <T extends Float32Array | Int8Array | Uint8Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a as never); return b; }; this.p = g(this.p); this.n = g(this.n); this.uv = g(this.uv); this.m = g(this.m); this.t = g(this.t); } while (this.ni + i > this.i.length) { const b = new Uint32Array(this.i.length * 2); b.set(this.i); this.i = b; } }
}
export interface Chunk { geo: THREE.BufferGeometry; /** 0 always drawn, 1 middle distance, 2 near only; 3 near only, with 4 to stand in for it further off */ lod: number; x: number; z: number; tris: number }

export interface RawChunk { lod: number; x: number; z: number; p: Float32Array; n: Int8Array; uv: Float32Array; m: Uint8Array; t: Uint8Array; i: Uint32Array | Uint16Array; /** centre and radius */ ball: [number, number, number, number] }
/** Once the graphics card has its own copy nobody here will ask for these numbers again, and there are three hundred megabytes of them. */
function forget(this: THREE.BufferAttribute) { (this as { array: unknown }).array = null; }
/** Finished geometry. Attributes: position; normal (int8 x4); uv in metres; mat (uint8 x4: layer, flags, sway); tint (rgb where 0.5 is neutral, a = occlusion). */
export function dress(c: RawChunk): Chunk {
  const g = new THREE.BufferGeometry(), A = (a: THREE.TypedArray, s: number, nm = false, int = false) => { const q = new THREE.BufferAttribute(a, s, nm); if (int) q.gpuType = THREE.IntType; return q.onUpload(forget); };
  g.setAttribute('position', A(c.p, 3)); g.setAttribute('normal', A(c.n, 4, true)); g.setAttribute('uv', A(c.uv, 2)); g.setAttribute('mat', A(c.m, 4, false, true)); g.setAttribute('tint', A(c.t, 4, true)); g.setIndex(A(c.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.ball[0], c.ball[1], c.ball[2]), c.ball[3]); return { geo: g, lod: c.lod, x: c.x, z: c.z, tris: c.i.length / 3 };
}

export class Builder {
  readonly solids: Solids; readonly marks: Mark[] = []; readonly lights: Light[] = []; readonly rng: Rng;
  /** 0 silhouettes that are always drawn, 1 details out to ~170 m, 2 small things out to ~60 m; 3 and 4 are the same thing done twice, the good one for near by and the light one for beyond that */
  lod = 0; ao = 1;
  /** 0..1, how freely vertices laid from now on move in the wind (with FLAG.cloth or FLAG.foliage) */
  sway = 0;
  private bufs = new Map<string, Buf>(); private fx = 0; private fy = 0; private fz = 0; private fc = 1; private fs = 0; private yaw = 0; private fk = 1; private layer = 0; private flags = 0; private tint: RGB = [1, 1, 1]; private cur: Buf | null = null;
  constructor(solids: Solids, rng: Rng) { this.solids = solids; this.rng = rng; }
  /** How much coarser things have to be cut here, 1 as drawn: a patch of ground can only carry so much, and where it is full the next jar gets fewer facets, not the player fewer frames. */
  get thrift(): number { const t = this.buf().ni / 3 * this.lean; return this.lod < 1 ? 1 : this.lean * (this.lod === 1 ? (t < 12e3 ? 1 : t < 20e3 ? 1.7 : t < 30e3 ? 2.6 : 4) : t < 26e3 ? 1 : t < 44e3 ? 1.8 : t < 64e3 ? 2.8 : t < 90e3 ? 4 : 6); }
  /** 1 as drawn; more on a machine that has little to draw it with */ lean = 1;
  /** Bare terrain height at a world position. */
  ground(x: number, z: number) { return this.solids.terrain(x, z); }

  /** Run `f` in a child frame placed at x, y, z (in the current frame) and turned by yaw. */
  at(x: number, y: number, z: number, yaw: number, f: () => void): this {
    const s = [this.fx, this.fy, this.fz, this.fc, this.fs, this.yaw] as const, w = this.world([x, y, z]); this.fx = w[0]; this.fy = w[1]; this.fz = w[2]; this.yaw += yaw; this.fc = Math.cos(this.yaw); this.fs = Math.sin(this.yaw); this.cur = null; f();
    [this.fx, this.fy, this.fz, this.fc, this.fs, this.yaw] = s; this.cur = null; return this;
  }
  /** Everything laid by `f` is k times as large about the present origin (faces only, not solids). */
  scaled(k: number, f: () => void): this { const o = this.fk; this.fk = o * k; f(); this.fk = o; return this; }
  world(p: P3): [number, number, number] { const x = p[0] * this.fk, z = p[2] * this.fk; return [this.fx + x * this.fc + z * this.fs, this.fy + p[1] * this.fk, this.fz - x * this.fs + z * this.fc]; }
  dir(d: P3): [number, number, number] { return [d[0] * this.fc + d[2] * this.fs, d[1], -d[0] * this.fs + d[2] * this.fc]; }
  heading(yaw = 0) { return this.yaw + yaw; }
  /** Surface used by everything laid after this. Tint 1 is neutral, up to 2. */
  use(layer: Layer, tint: RGB = [1, 1, 1], flags = 0): this { this.layer = LAYERS[layer][0]; this.tint = tint; this.flags = flags; return this; }
  detail(lod: number, f: () => void): this { const l = this.lod; this.lod = Math.max(l, lod); this.cur = null; f(); this.lod = l; this.cur = null; return this; }

  private buf(): Buf { if (this.cur) return this.cur; const k = `${Math.floor(this.fx / CHUNK)},${Math.floor(this.fz / CHUNK)},${this.lod}`; let b = this.bufs.get(k); if (!b) { b = new Buf(); this.bufs.set(k, b); } return (this.cur = b); }
  /** Lowest level: one vertex in local space. Call `reserve` first. */
  reserve(v: number, i: number): number { const b = this.buf(); b.room(v, i); return b.nv; }
  vert(p: P3, n: P3, u: number, v: number, ao = 1): number {
    const b = this.cur!, i = b.nv++, w = this.world(p), d = this.dir(n), a = ao * this.ao; b.p.set(w, i * 3); b.n[i * 4] = d[0] * 127; b.n[i * 4 + 1] = d[1] * 127; b.n[i * 4 + 2] = d[2] * 127; b.uv[i * 2] = u; b.uv[i * 2 + 1] = v; b.m[i * 4] = this.layer; b.m[i * 4 + 1] = this.flags; b.m[i * 4 + 2] = this.sway * 255; b.t[i * 4] = Math.min(255, this.tint[0] * 127.5); b.t[i * 4 + 1] = Math.min(255, this.tint[1] * 127.5); b.t[i * 4 + 2] = Math.min(255, this.tint[2] * 127.5); b.t[i * 4 + 3] = Math.max(0, Math.min(255, a * 255)); return i;
  }
  idx(a: number, b: number, c: number) { const q = this.cur!; q.i[q.ni++] = a; q.i[q.ni++] = b; q.i[q.ni++] = c; }

  /** Flat four-sided face a b c d, anticlockwise from outside; a-b is the lower edge. Texture runs in metres along a-b and up. */
  quad(a: P3, b: P3, c: P3, d: P3, o: FaceOpt = {}): this {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], e3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n: P3 = norm(cross(e3 as unknown as P3, sub3(d, b))); void e2; const w = Math.hypot(e1[0], e1[1], e1[2]) || 1, ux = [e1[0] / w, e1[1] / w, e1[2] / w] as const, vx = cross(n, ux); n = norm(n);
    const U = (p: P3) => { const q = sub3(p, a), s = q[0] * ux[0] + q[1] * ux[1] + q[2] * ux[2] + (o.u ?? 0), t = q[0] * vx[0] + q[1] * vx[1] + q[2] * vx[2] + (o.v ?? 0); return o.turn ? [t, s] : [s, t]; };
    this.reserve(4, 6); const A = U(a), B = U(b), C = U(c), D = U(d), l = o.ao0 ?? 1, h = o.ao1 ?? 1, i = this.vert(a, n, A[0], A[1], l); this.vert(b, n, B[0], B[1], l); this.vert(c, n, C[0], C[1], h); this.vert(d, n, D[0], D[1], h); this.idx(i, i + 1, i + 2); this.idx(i, i + 2, i + 3); return this;
  }
  tri(a: P3, b: P3, c: P3, o: FaceOpt = {}): this { const n = norm(cross(sub3(b, a), sub3(c, a))), e = sub3(b, a), w = Math.hypot(...e) || 1, ux: P3 = [e[0] / w, e[1] / w, e[2] / w], vx = cross(n, ux), U = (p: P3) => { const q = sub3(p, a); return [q[0] * ux[0] + q[1] * ux[1] + q[2] * ux[2] + (o.u ?? 0), q[0] * vx[0] + q[1] * vx[1] + q[2] * vx[2] + (o.v ?? 0)]; }; this.reserve(3, 3); const A = U(a), B = U(b), C = U(c), i = this.vert(a, n, A[0], A[1], o.ao0 ?? 1); this.vert(b, n, B[0], B[1], o.ao0 ?? 1); this.vert(c, n, C[0], C[1], o.ao1 ?? 1); this.idx(i, i + 1, i + 2); return this; }
  /** Upright block from corner to corner in the local frame. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: BoxOpt = {}): this {
    const k = (o.batter ?? 0) * (y1 - y0), S = o.skip ?? '', f = o.foot ?? 1, h = y1 - y0, bv = o.bevel ?? 0;
    const lvl = (y: number): [number, number, number, number] => { const t = ((y - y0) / h) * k; return [x0 + t, z0 + t, x1 - t, z1 - t]; };
    const ys = f < 1 && h > 1.4 ? [y0, y0 + 1, y1 - bv] : [y0, y1 - bv];
    for (let j = 0; j < ys.length - 1; j++) {
      const [ax, az, bx, bz] = lvl(ys[j]), [cx, cz, dx, dz] = lvl(ys[j + 1]), a0 = j === 0 ? f : 1, q: FaceOpt = { ao0: a0, ao1: 1, v: ys[j], turn: o.turn }, Y = ys[j], Z = ys[j + 1];
      if (bv && ys.length > 1) { // chamfered corners
        const A: [number, number][] = [[ax + bv, bz], [bx - bv, bz], [bx, bz - bv], [bx, az + bv], [bx - bv, az], [ax + bv, az], [ax, az + bv], [ax, bz - bv]], B: [number, number][] = [[cx + bv, dz], [dx - bv, dz], [dx, dz - bv], [dx, cz + bv], [dx - bv, cz], [cx + bv, cz], [cx, cz + bv], [cx, dz - bv]];
        for (let e = 0; e < 8; e++) { const g = (e + 1) % 8; this.quad([A[e][0], Y, A[e][1]], [A[g][0], Y, A[g][1]], [B[g][0], Z, B[g][1]], [B[e][0], Z, B[e][1]], q); }
        if (j === ys.length - 2) { const T = B.map(([x, z]) => [Math.max(dx < cx ? dx : cx + bv, Math.min(dx - bv, x)), y1, Math.max(cz + bv, Math.min(dz - bv, z))] as P3); for (let e = 0; e < 8; e++) { const g = (e + 1) % 8; this.quad([B[e][0], Z, B[e][1]], [B[g][0], Z, B[g][1]], T[g], T[e]); } }
      } else {
        if (!S.includes('s')) this.quad([ax, Y, bz], [bx, Y, bz], [dx, Z, dz], [cx, Z, dz], q); if (!S.includes('n')) this.quad([bx, Y, az], [ax, Y, az], [cx, Z, cz], [dx, Z, cz], q);
        if (!S.includes('e')) this.quad([bx, Y, bz], [bx, Y, az], [dx, Z, cz], [dx, Z, dz], q); if (!S.includes('w')) this.quad([ax, Y, az], [ax, Y, bz], [cx, Z, dz], [cx, Z, cz], q);
      }
    }
    const [cx, cz, dx, dz] = lvl(y1), i = bv; const L = this.layer, T = this.tint; if (o.top) this.layer = LAYERS[o.top][0]; if (o.topTint) this.tint = o.topTint; if (!S.includes('t')) this.quad([cx + i, y1, dz - i], [dx - i, y1, dz - i], [dx - i, y1, cz + i], [cx + i, y1, cz + i], { turn: o.turn }); this.layer = L; this.tint = T;
    if (!S.includes('b') && S !== '' ) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], { ao0: 0.4, ao1: 0.4 });
    if (o.solid) this.block((x0 + x1) / 2, (z0 + z1) / 2, 0, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1, typeof o.solid === 'object' ? o.solid : {}); return this;
  }
  /** Solid of revolution round the local y axis: [radius, y] from bottom to top. */
  lathe(prof: readonly (readonly [number, number])[], n: number, o: { ao?: (i: number) => number; smooth?: boolean; flute?: number } = {}): this {
    const m = prof.length; this.reserve((n + 1) * m * 2, n * (m - 1) * 6); let l = 0; const R = Math.max(...prof.map((p) => p[0]));
    for (let j = 0; j < m - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], d = Math.hypot(r1 - r0, y1 - y0); if (d < 1e-6) continue; const nr = (y1 - y0) / d, ny = -(r1 - r0) / d, b = this.cur!.nv; for (let q = 0; q <= 1; q++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), r = (q ? r1 : r0) * (o.flute && i % 2 ? 1 - o.flute : 1); this.vert([s * r, q ? y1 : y0, c * r], [s * nr, ny, c * nr], a * R, l + q * d, o.ao?.(j + q) ?? 1); } for (let i = 0; i < n; i++) { const p = b + i; if (r0 > 1e-5) this.idx(p, p + 1, p + n + 2); if (r1 > 1e-5) this.idx(p, p + n + 2, p + n + 1); } l += d; } return this;
  }
  /** Round bar along a path, for beams, ropes, masts, rails. */
  tube(path: readonly P3[], r: number | ((i: number) => number), n = 6, o: { cap?: boolean; ao?: number } = {}): this {
    const m = path.length; this.reserve((n + 1) * m + 2 * (n + 1), n * (m - 1) * 6 + n * 6); const b = this.cur!.nv; let up: P3 = [0, 1, 0], l = 0; const ends: { c: P3; t: P3; ring: P3[] }[] = [];
    for (let i = 0; i < m; i++) { const t = norm(sub3(path[Math.min(m - 1, i + 1)], path[Math.max(0, i - 1)])); let s = cross(t, up); if (Math.hypot(...s) < 1e-3) s = cross(t, [1, 0, 0.1]); s = norm(s); const q = cross(s, t); up = q; const R = typeof r === 'number' ? r : r(i), ring: P3[] = []; if (i) l += Math.hypot(...sub3(path[i], path[i - 1])); for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), d: P3 = [s[0] * c + q[0] * e, s[1] * c + q[1] * e, s[2] * c + q[2] * e], p: P3 = [path[i][0] + d[0] * R, path[i][1] + d[1] * R, path[i][2] + d[2] * R]; ring.push(p); this.vert(p, d, a * R, l, o.ao ?? 1); } if (i === 0 || i === m - 1) ends.push({ c: path[i], t, ring }); }
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const p = b + i * (n + 1) + k; this.idx(p, p + 1, p + n + 2); this.idx(p, p + n + 2, p + n + 1); }
    if (o.cap !== false) ends.forEach((e, w) => { const s = w ? 1 : -1, d: P3 = [e.t[0] * s, e.t[1] * s, e.t[2] * s], c = this.vert(e.c, d, 0, 0); for (let k = 0; k < n; k++) this.vert(e.ring[k], d, 0.1, k * 0.05); for (let k = 0; k < n; k++) { const x = c + 1 + k, y = c + 1 + ((k + 1) % n); if (w) this.idx(c, x, y); else this.idx(c, y, x); } }); return this;
  }
  /** Curved or draped sheet. Outward is u cross v; `both` adds the back. */
  sheet(nu: number, nv: number, f: (u: number, v: number) => { p: P3; uv?: readonly [number, number]; ao?: number }, o: { both?: boolean } = {}): this {
    const w = nu + 1, P: { p: P3; uv?: readonly [number, number]; ao?: number }[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    const N = P.map((q, k) => { const i = k % w, j = (k / w) | 0, a = P[j * w + Math.min(nu, i + 1)].p, b = P[j * w + Math.max(0, i - 1)].p, c = P[Math.min(nv, j + 1) * w + i].p, d = P[Math.max(0, j - 1) * w + i].p; void q; return norm(cross(sub3(a, b), sub3(c, d))); });
    for (const s of o.both ? [1, -1] : [1]) { this.reserve(P.length, nu * nv * 6); const b = this.cur!.nv; P.forEach((q, k) => { const n = N[k]; this.vert(q.p, [n[0] * s, n[1] * s, n[2] * s], q.uv?.[0] ?? k % w, q.uv?.[1] ?? 0, q.ao ?? 1); }); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i, c = a + w; if (s > 0) { this.idx(a, a + 1, c + 1); this.idx(a, c + 1, c); } else { this.idx(a, c + 1, a + 1); this.idx(a, c, c + 1); } } } return this;
  }
  /** Upright prism over an anticlockwise (seen from above) outline of [x, z]. */
  prism(pts: readonly (readonly [number, number])[], y0: number, y1: number, o: { top?: Layer; topTint?: RGB; foot?: number; skipTop?: boolean } = {}): this {
    const n = pts.length; let turn = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; turn += a[0] * b[1] - b[0] * a[1]; } if (turn > 0) pts = [...pts].reverse(); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], { v: y0, ao0: o.foot ?? 1 }); }
    if (!o.skipTop) { const L = this.layer, T = this.tint; if (o.top) this.layer = LAYERS[o.top][0]; if (o.topTint) this.tint = o.topTint; const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], -p[1])), []); this.reserve(n, tris.length * 3); const b = this.cur!.nv; for (const p of pts) this.vert([p[0], y1, p[1]], [0, 1, 0], p[0], -p[1]); let ar = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; ar += p[0] * -q[1] - q[0] * -p[1]; } for (const t of tris) if (ar > 0) this.idx(b + t[0], b + t[1], b + t[2]); else this.idx(b + t[0], b + t[2], b + t[1]); this.layer = L; this.tint = T; } return this;
  }

  // ---- what the game feels
  /** Collision box in the local frame. */
  block(x: number, z: number, yaw: number, hx: number, hz: number, y0: number, y1: number, o: Partial<Solid> = {}): Solid { const w = this.world([x, 0, z]); return this.solids.box(w[0], w[2], this.yaw + yaw, hx, hz, this.fy + y0, this.fy + y1, o); }
  /** Collision cylinder in the local frame. */
  post(x: number, z: number, r: number, y0: number, y1: number, o: Partial<Solid> = {}): Solid { const w = this.world([x, 0, z]); return this.solids.cyl(w[0], w[2], r, this.fy + y0, this.fy + y1, o); }
  light(x: number, y: number, z: number, kind: Light['kind'], r = kind === 'fire' ? 11 : kind === 'brazier' ? 9 : 7): this { const w = this.world([x, y, z]); this.lights.push({ x: w[0], y: w[1], z: w[2], r, kind }); return this; }
  mark(kind: string, x: number, y: number, z: number, yaw = 0, data?: Record<string, unknown>): this { const w = this.world([x, y, z]); this.marks.push({ kind, x: w[0], y: w[1], z: w[2], yaw: this.yaw + yaw, data }); return this; }

  /** What has been laid, as bare numbers: this can be sent from one thread to another without copying. */
  raw(): RawChunk[] {
    const out: RawChunk[] = []; for (const [k, b] of this.bufs) { if (!b.ni) continue; const [cx, cz, lod] = k.split(',').map(Number), p = b.p.slice(0, b.nv * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const c = i % 3, v = p[i]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
      const o = [0, 1, 2].map((c) => (lo[c] + hi[c]) / 2); let r = 0; for (let i = 0; i < p.length; i += 3) r = Math.max(r, (p[i] - o[0]) ** 2 + (p[i + 1] - o[1]) ** 2 + (p[i + 2] - o[2]) ** 2);
      out.push({ lod, x: (cx + 0.5) * CHUNK, z: (cz + 0.5) * CHUNK, p, n: b.n.slice(0, b.nv * 4), uv: b.uv.slice(0, b.nv * 2), m: b.m.slice(0, b.nv * 4), t: b.t.slice(0, b.nv * 4), i: b.nv > 65535 ? b.i.slice(0, b.ni) : Uint16Array.from(b.i.subarray(0, b.ni)), ball: [o[0], o[1], o[2], Math.sqrt(r)] }); }
    this.bufs.clear(); this.cur = null; return out;
  }
  build(): Chunk[] { return this.raw().map(dress); }
}
const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export { SURF };
