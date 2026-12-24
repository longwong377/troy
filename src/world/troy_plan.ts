// The town plan of Troy: streets first, then public ground, then what is left for houses.
// An address in the lower town is (a, t): a = degrees round the hill from west through south, t = 0 on the outer wall, 1 at the foot of the citadel.
import { CITADEL, ROAD, WALL } from './layout.ts';

export type XZ = [number, number];
export interface Street { id: string; pts: XZ[]; w: number; kind: 'main' | 'ring' | 'climb' | 'wall' | 'lane' }

const D = Math.PI / 180;
/** Distance from the citadel's centre to its rim (scaled by k) along world direction dx, dz. */
export const rimR = (dx: number, dz: number, k = 1) => k / Math.pow(Math.pow(Math.abs(dx) / CITADEL.rx, 3) + Math.pow(Math.abs(dz) / CITADEL.rz, 3), 1 / 3);
export function spot(a: number, t: number): XZ {
  const dx = -Math.cos(a * D), dz = Math.sin(a * D); let r = 1e9;
  for (let i = 0; i < WALL.length; i++) { const p = WALL[i], q = WALL[(i + 1) % WALL.length], px = p[0] - 474, pz = p[1], ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const s = (px * ez - pz * ex) / den, u = (px * dz - pz * dx) / den; if (s > 0 && u >= -1e-6 && u <= 1.000001 && s < r) r = s; }
  const c = rimR(dx, dz, 1.06), wx = 474 + dx * r, wz = dz * r, cx = CITADEL.cx + dx * c, cz = CITADEL.cz + dz * c; return [wx + (cx - wx) * t, wz + (cz - wz) * t];
}
/** Point `d` metres outside the citadel's foot. */
export const foot = (a: number, d: number): XZ => { const dx = -Math.cos(a * D), dz = Math.sin(a * D), r = rimR(dx, dz, 1.06) + d; return [CITADEL.cx + dx * r, CITADEL.cz + dz * r]; };
/** Smooth path through points, one vertex about every `step` metres. */
export function way(p: readonly XZ[], step = 4): XZ[] {
  const o: XZ[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); o.push([f(0), f(1)]); } } o.push([...p[p.length - 1]] as XZ); return o;
}
/** The outer wall's line moved `d` metres inward, corner by corner. */
export function wallInset(d: number): XZ[] {
  const n = WALL.length; return WALL.map((p, i) => { const a = WALL[(i + n - 1) % n], c = WALL[(i + 1) % n], N = (u: readonly [number, number], v: readonly [number, number]): XZ => { const x = v[0] - u[0], z = v[1] - u[1], l = Math.hypot(x, z); return [z / l, -x / l]; }, m = N(a, p), k = N(p, c), sx = m[0] + k[0], sz = m[1] + k[1], q = (2 * d) / (sx * sx + sz * sz); return [p[0] + sx * q, p[1] + sz * q]; });
}

const A = (...l: [number, number][]) => l.map(([a, t]) => spot(a, t));
function plan(): Street[] {
  const s: Street[] = [], add = (id: string, kind: Street['kind'], w: number, p: XZ[], step = 4) => s.push({ id, kind, w, pts: way(p, step) });
  add('main', 'main', 7.2, ROAD.filter((p) => p[0] >= 304).map((p) => [p[0], p[1]] as XZ));
  const w0 = wallInset(6.0).map((p, i) => (i === 0 ? [310.6, 15] : i === 22 ? [310.6, -15] : p) as XZ), W: XZ[] = []; w0.forEach((p, i) => { const q = w0[i + 1]; if (!q) return void W.push(p); const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6); for (let k = 0; k < n; k++) W.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); }); s.push({ id: 'wall', kind: 'wall', w: 3.5, pts: W });
  // level streets, broken where they cross the climbing ones
  add('r1s', 'ring', 3.6, A([0.5, 0.36], [10, 0.335], [22, 0.35], [33, 0.39], [45, 0.385]));
  add('r1t', 'ring', 3.2, A([45, 0.33], [57, 0.35], [68, 0.41], [84, 0.40], [101, 0.35]));
  add('r1d', 'ring', 3.2, A([101, 0.42], [112, 0.40], [125, 0.45], [139, 0.58], [152, 0.49]));
  add('r1e', 'ring', 3.0, A([152, 0.53], [166, 0.50], [180, 0.52], [194, 0.55], [208, 0.5], [222, 0.52], [235, 0.46]));
  add('r1o', 'ring', 3.0, A([235, 0.40], [248, 0.37], [262, 0.4], [276, 0.37], [290, 0.4]));
  add('r1p', 'ring', 3.2, A([290, 0.33], [301, 0.36], [312, 0.41], [324, 0.385], [336, 0.36]));
  add('r1n', 'ring', 4.0, A([336, 0.4], [346, 0.385], [353, 0.35], [359, 0.36]));
  add('r2s', 'ring', 3.4, A([0, 0.675], [9, 0.67], [20, 0.70], [33, 0.67], [45, 0.70]));
  add('r2t', 'ring', 3.0, A([45, 0.655], [58, 0.70], [70, 0.69], [85, 0.72], [101, 0.68]));
  add('r2d', 'ring', 3.0, A([101, 0.72], [112, 0.70], [125, 0.74]));
  add('r2o', 'ring', 3.0, A([235, 0.74], [248, 0.71], [262, 0.68], [276, 0.71], [290, 0.69]));
  add('r2p', 'ring', 3.0, A([290, 0.735], [301, 0.70], [313, 0.71], [325, 0.68], [336, 0.70]));
  add('r2n', 'ring', 3.4, A([336, 0.655], [347, 0.68], [360, 0.675]));
  add('foot', 'ring', 3.6, [[437, 47], ...[36, 45, 56, 68, 80, 92, 104, 116, 128, 140, 152, 164, 176, 188, 200, 212, 224, 236, 248, 260, 272, 284, 296, 308, 317, 325].map((a) => foot(a, 3.6 + 1.1 * Math.sin(a * 0.21))), [437, -47]]);
  // climbing streets
  const climb: [string, number, [number, number][]][] = [
    ['c22', 3.0, [[20, 0.045], [22, 0.19], [21, 0.35], [24.5, 0.52], [22, 0.695], [27, 0.86], [27, 0.93]]],
    ['c45', 2.8, [[43, 0.045], [47, 0.2], [45, 0.33], [44, 0.5], [46, 0.7], [44, 0.97]]],
    ['c68', 3.0, [[69, 0.045], [65, 0.2], [68, 0.405], [71, 0.56], [69, 0.7], [66, 0.97]]],
    ['c101', 4.4, [[101.5, 0.0], [100.5, 0.12], [103, 0.24], [101, 0.35], [100, 0.52], [101.5, 0.7], [100, 0.97]]],
    ['c125', 2.8, [[126, 0.045], [122, 0.24], [125, 0.44], [128, 0.6], [125, 0.74], [122, 0.95]]],
    ['c152', 4.2, [[151.8, 0.0], [152.5, 0.2], [150, 0.36], [152, 0.5], [154, 0.72], [151, 0.94]]],
    ['c180', 2.6, [[181, 0.09], [178, 0.28], [181, 0.52], [179, 0.93]]],
    ['c208', 2.6, [[206, 0.09], [210, 0.28], [208, 0.5], [205, 0.93]]],
    ['c235', 2.8, [[234, 0.045], [238, 0.24], [235, 0.43], [233, 0.6], [236, 0.74], [233, 0.95]]],
    ['c262', 2.8, [[263, 0.045], [260, 0.2], [262, 0.4], [264, 0.54], [262, 0.68], [260, 0.97]]],
    ['c290', 3.0, [[288, 0.045], [292, 0.2], [290, 0.34], [288, 0.5], [290, 0.71], [292, 0.97]]],
    ['c312', 2.8, [[314, 0.045], [311, 0.24], [312, 0.41], [315, 0.55], [313, 0.71], [314, 0.97]]],
    ['c336', 3.0, [[339, 0.045], [335, 0.2], [336, 0.38], [333, 0.52], [336, 0.675], [333, 0.87], [333, 0.93]]],
  ]; for (const [id, w, p] of climb) add(id, 'climb', w, A(...p));
  // alleys that end in a yard, a well or a stair
  const lane: [string, number, [number, number][]][] = [
    ['l1', 1.9, [[11, 0.05], [12, 0.18], [9.5, 0.335]]], ['l2', 1.8, [[33.5, 0.39], [35, 0.53], [32, 0.67]]], ['l3', 1.8, [[56, 0.045], [57, 0.2], [57, 0.35]]], ['l4', 1.8, [[84, 0.40], [87, 0.55], [84.5, 0.72]]],
    ['l5', 1.8, [[113, 0.045], [111, 0.22], [112, 0.40]]], ['l6', 1.8, [[248, 0.37], [250, 0.55], [248, 0.71]]], ['l7', 1.8, [[276, 0.045], [274, 0.2], [276, 0.37]]], ['l8', 1.8, [[301, 0.36], [303, 0.54], [301, 0.70]]], ['l9', 1.8, [[324, 0.385], [322, 0.54], [325, 0.68]]], ['l10', 1.8, [[348, 0.385], [349.5, 0.52], [348, 0.68]]],
  ]; for (const [id, w, p] of lane) add(id, 'lane', w, A(...p), 3);
  return s;
}
export const STREET_PLAN: Street[] = plan();

/** Public places: a frame facing its street (+z), reaching hx either side and from z0 behind to z1 in front. */
export interface Site { id: string; x: number; z: number; yaw: number; x0: number; x1: number; z0: number; z1: number }

/** What stands where, in half-metre cells. */
export class Ground {
  static readonly S = 0.5; readonly x0 = 286; readonly z0 = -216; readonly nx = 744; readonly nz = 864; readonly c = new Uint8Array(744 * 864);
  private i(x: number, z: number) { const i = Math.floor((x - this.x0) * 2), j = Math.floor((z - this.z0) * 2); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  get(x: number, z: number) { const k = this.i(x, z); return k < 0 ? 255 : this.c[k]; }
  /** Thick line. */
  line(p: readonly (readonly [number, number])[], r: number, v: number, closed = false) {
    for (let q = 0; q < p.length - (closed ? 0 : 1); q++) { const [ax, az] = p[q], [bx, bz] = p[(q + 1) % p.length], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1; this.each(Math.min(ax, bx) - r, Math.max(ax, bx) + r, Math.min(az, bz) - r, Math.max(az, bz) + r, (x, z, k) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), ex = x - ax - dx * t, ez = z - az - dz * t; if (ex * ex + ez * ez < r * r) this.c[k] = v; }); }
  }
  each(xa: number, xb: number, za: number, zb: number, f: (x: number, z: number, k: number) => void) { const i0 = Math.max(0, Math.floor((xa - this.x0) * 2)), i1 = Math.min(this.nx - 1, Math.floor((xb - this.x0) * 2)), j0 = Math.max(0, Math.floor((za - this.z0) * 2)), j1 = Math.min(this.nz - 1, Math.floor((zb - this.z0) * 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(this.x0 + (i + 0.5) * 0.5, this.z0 + (j + 0.5) * 0.5, j * this.nx + i); }
  rect(x: number, z: number, yaw: number, x0: number, x1: number, z0: number, z1: number, v: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw), R = Math.hypot(Math.max(Math.abs(x0), Math.abs(x1)), Math.max(Math.abs(z0), Math.abs(z1))); this.each(x - R, x + R, z - R, z + R, (px, pz, k) => { const dx = px - x, dz = pz - z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1) this.c[k] = v; });
  }
  /** Is a turned rectangle empty? */
  free(x: number, z: number, yaw: number, x0: number, x1: number, z0: number, z1: number): boolean {
    const c = Math.cos(yaw), s = Math.sin(yaw), n = Math.max(1, Math.ceil((x1 - x0) / 0.6)), m = Math.max(1, Math.ceil((z1 - z0) / 0.6));
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const lx = x0 + ((x1 - x0) * i) / n, lz = z0 + ((z1 - z0) * j) / m, k = this.i(x + lx * c + lz * s, z - lx * s + lz * c); if (k < 0 || this.c[k]) return false; } return true;
  }
}
