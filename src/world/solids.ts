// What cannot be walked through: upright boxes (any heading, optionally with a sloping top) and upright cylinders.
import { clamp } from '../core/math.ts';

/** Surface kinds, for footsteps, dust and sparks. */
export const SURF = { dirt: 0, sand: 1, grass: 2, stone: 3, wood: 4, water: 5, mud: 6, cloth: 7, metal: 8 } as const;
export interface Solid {
  x: number; z: number; /** cos and sin of heading */ c: number; s: number; hx: number; hz: number; y0: number; y1: number;
  /** top height changes by `rise` from local -z edge to local +z edge (y1 is the height in the middle) */ rise: number;
  round: boolean; surf: number; /** arrows and spears stick in it */ soft: boolean; tag: number;
}
export interface Hit { t: number; nx: number; ny: number; nz: number; s: Solid | null }
const CELL = 6, K = 4096;

export class Solids {
  readonly list: Solid[] = []; private grid = new Map<number, Solid[]>(); private seen = new Int32Array(1024); private stamp = 0; private id = new Map<Solid, number>();
  /** Terrain height under everything. */
  terrain: (x: number, z: number) => number;
  constructor(terrain: (x: number, z: number) => number) { this.terrain = terrain; }
  box(x: number, z: number, yaw: number, hx: number, hz: number, y0: number, y1: number, o: Partial<Solid> = {}): Solid { return this.add({ x, z, c: Math.cos(yaw), s: Math.sin(yaw), hx, hz, y0, y1, rise: 0, round: false, surf: SURF.stone, soft: false, tag: 0, ...o }); }
  cyl(x: number, z: number, r: number, y0: number, y1: number, o: Partial<Solid> = {}): Solid { return this.add({ x, z, c: 1, s: 0, hx: r, hz: r, y0, y1, rise: 0, round: true, surf: SURF.stone, soft: false, tag: 0, ...o }); }
  add(b: Solid): Solid {
    this.id.set(b, this.list.length); this.list.push(b); if (this.list.length > this.seen.length) { const n = new Int32Array(this.seen.length * 2); n.set(this.seen); this.seen = n; }
    this.cells(b, (k) => { const l = this.grid.get(k); if (l) l.push(b); else this.grid.set(k, [b]); }); return b;
  }
  remove(b: Solid) { this.cells(b, (k) => { const l = this.grid.get(k), i = l ? l.indexOf(b) : -1; if (i >= 0) l!.splice(i, 1); }); }
  private cells(b: Solid, f: (k: number) => void) {
    const ex = b.round ? b.hx : Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz, ez = b.round ? b.hx : Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz;
    for (let i = Math.floor((b.x - ex) / CELL); i <= Math.floor((b.x + ex) / CELL); i++) for (let j = Math.floor((b.z - ez) / CELL); j <= Math.floor((b.z + ez) / CELL); j++) f((i + K) * 8192 + j + K);
  }
  at(x: number, z: number): readonly Solid[] | undefined { return this.grid.get((Math.floor(x / CELL) + K) * 8192 + Math.floor(z / CELL) + K); }
  /** Every solid whose cells touch the square, once each. */
  near(x: number, z: number, r: number, f: (b: Solid) => void) {
    const st = ++this.stamp; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const l = this.grid.get((i + K) * 8192 + j + K); if (l) for (const b of l) { const n = this.id.get(b)!; if (this.seen[n] !== st) { this.seen[n] = st; f(b); } } }
  }
  /** local coordinates: x along the box's width, z along its depth */
  static top(b: Solid, x: number, z: number): number { return b.rise ? b.y1 + b.rise * clamp(((x - b.x) * b.s + (z - b.z) * b.c) / (2 * b.hz), -0.5, 0.5) : b.y1; }
  static inside(b: Solid, x: number, z: number, m = 0): boolean { const dx = x - b.x, dz = z - b.z; return b.round ? dx * dx + dz * dz < (b.hx + m) * (b.hx + m) : Math.abs(dx * b.c - dz * b.s) < b.hx + m && Math.abs(dx * b.s + dz * b.c) < b.hz + m; }
  surf = 0;
  /** Highest floor not above `y` (feet height plus the step a man can take). Sets `surf`. */
  floor(x: number, z: number, y: number): number {
    let h = this.terrain(x, z); this.surf = -1; const l = this.at(x, z); if (l) for (const b of l) { if (b.y0 > y) continue; const t = Solids.top(b, x, z); if (t > h && t <= y && Solids.inside(b, x, z)) { h = t; this.surf = b.surf; } } return h;
  }
  px = 0; pz = 0; hit: Solid | null = null;
  /** Push a standing circle out of walls between y0 and y1. Result in px, pz. */
  push(x: number, z: number, r: number, y0: number, y1: number): boolean {
    let any = false; this.hit = null;
    for (let it = 0; it < 3; it++) {
      let moved = false; this.near(x, z, r, (b) => {
        if (b.y0 >= y1 || Solids.top(b, x, z) <= y0) return; const dx = x - b.x, dz = z - b.z;
        if (b.round) { const d = Math.hypot(dx, dz), m = b.hx + r; if (d < m) { const k = d > 1e-4 ? (m - d) / d : 1; x += dx * k + (d > 1e-4 ? 0 : m); z += dz * k; moved = true; this.hit = b; } return; }
        const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, qx = clamp(lx, -b.hx, b.hx), qz = clamp(lz, -b.hz, b.hz); let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez); if (d >= r) return; let nx: number, nz: number;
        if (d > 1e-5) { const k = r / d; nx = qx + ex * k; nz = qz + ez * k; } else { ex = b.hx - Math.abs(lx); ez = b.hz - Math.abs(lz); if (ex < ez) { nx = Math.sign(lx || 1) * (b.hx + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (b.hz + r); } }
        x = b.x + nx * b.c + nz * b.s; z = b.z - nx * b.s + nz * b.c; moved = true; this.hit = b;
      }); any ||= moved; if (!moved) break;
    }
    this.px = x; this.pz = z; return any;
  }
  private h: Hit = { t: 0, nx: 0, ny: 1, nz: 0, s: null };
  /** In the thickness of something. */
  inside(x: number, y: number, z: number) { const l = this.grid.get((Math.floor(x / CELL) + K) * 8192 + Math.floor(z / CELL) + K); if (l) for (const b of l) { if (y < b.y0 || y > b.y1) continue; const px = x - b.x, pz = z - b.z; if (b.round ? px * px + pz * pz < b.hx * b.hx : Math.abs(px * b.c - pz * b.s) < b.hx && Math.abs(px * b.s + pz * b.c) < b.hz) return true; } return false; }
  /** Nearest hit along a ray. Terrain is marched, solids are exact. The result object is reused. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, ground = true): Hit | null {
    const h = this.h; h.t = max; h.s = null; let found = false;
    // walk the grid
    let i = Math.floor(ox / CELL), j = Math.floor(oz / CELL); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tdx = Math.abs(CELL / (dx || 1e-9)), tdz = Math.abs(CELL / (dz || 1e-9)); let tx = ((dx > 0 ? (i + 1) * CELL : i * CELL) - ox) / (dx || 1e-9), tz = ((dz > 0 ? (j + 1) * CELL : j * CELL) - oz) / (dz || 1e-9), t0 = 0; const st = ++this.stamp;
    for (let g = 0; g < 400 && t0 < h.t; g++) { const l = this.grid.get((i + K) * 8192 + j + K); if (l) for (const b of l) { const n = this.id.get(b)!; if (this.seen[n] === st) continue; this.seen[n] = st; if (Solids.hit(b, ox, oy, oz, dx, dy, dz, h)) found = true; } if (tx < tz) { t0 = tx; tx += tdx; i += si; } else { t0 = tz; tz += tdz; j += sj; } }
    if (ground) { let a = 0, fa = oy - this.terrain(ox, oz); if (fa > 0) for (let t = 0.5; ; t += Math.max(0.5, fa * 0.6)) { const u = Math.min(t, h.t), f = oy + dy * u - this.terrain(ox + dx * u, oz + dz * u); if (f < 0) { let b = u; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (oy + dy * m < this.terrain(ox + dx * m, oz + dz * m)) b = m; else a = m; } h.t = b; const x = ox + dx * b, z = oz + dz * b, e = 0.4, nx = this.terrain(x - e, z) - this.terrain(x + e, z), nz = this.terrain(x, z - e) - this.terrain(x, z + e), n = Math.hypot(nx, 2 * e, nz); h.nx = nx / n; h.ny = (2 * e) / n; h.nz = nz / n; h.s = null; found = true; break; } if (u >= h.t) break; a = u; fa = f; } }
    return found ? h : null;
  }
  static hit(b: Solid, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, h: Hit): boolean {
    const px = ox - b.x, pz = oz - b.z; let t0 = 0, t1 = h.t, nx = 0, ny = 0, nz = 0, face = 0; const top = b.y1 + Math.abs(b.rise) * 0.5;
    const slab = (p: number, d: number, lo: number, hi: number, id: number) => { if (Math.abs(d) < 1e-9) return p >= lo && p <= hi; let a = (lo - p) / d, c = (hi - p) / d, f = -id; if (a > c) { const q = a; a = c; c = q; f = id; } if (a > t0) { t0 = a; face = f; } if (c < t1) t1 = c; return t0 <= t1; };
    if (!slab(oy, dy, b.y0, top, 2)) return false;
    if (b.round) { const A = dx * dx + dz * dz, B = px * dx + pz * dz, C = px * px + pz * pz - b.hx * b.hx; if (A < 1e-12) { if (C > 0) return false; } else { const D = B * B - A * C; if (D < 0) return false; const q = Math.sqrt(D), a = (-B - q) / A, c = (-B + q) / A; if (a > t0) { t0 = a; face = 9; } if (c < t1) t1 = c; if (t0 > t1) return false; } }
    else { if (!slab(px * b.c - pz * b.s, dx * b.c - dz * b.s, -b.hx, b.hx, 1)) return false; if (!slab(px * b.s + pz * b.c, dx * b.s + dz * b.c, -b.hz, b.hz, 3)) return false; }
    if (!face) return false;
    if (b.rise) { // sloping top: step to the surface
      for (let k = 0; k < 24; k++) { const t = t0 + ((t1 - t0) * k) / 23, x = ox + dx * t, z = oz + dz * t; if (oy + dy * t <= Solids.top(b, x, z)) { if (k) { t0 = t; face = 2; } break; } if (k === 23) return false; } }
    if (t0 >= h.t) return false;
    if (face === 9) { nx = (px + dx * t0) / b.hx; nz = (pz + dz * t0) / b.hx; } else if (Math.abs(face) === 2) ny = Math.sign(face); else if (Math.abs(face) === 1) { nx = b.c * Math.sign(face); nz = -b.s * Math.sign(face); } else { nx = b.s * Math.sign(face); nz = b.c * Math.sign(face); }
    h.t = t0; h.nx = nx; h.ny = ny; h.nz = nz; h.s = b; return true;
  }
  /** Deepest overlap of a ball with solids and ground: pushes out along the returned normal. */
  ball(x: number, y: number, z: number, r: number, out: Hit): boolean {
    let d = this.terrain(x, z) + r - y; out.t = 0; out.s = null; if (d > 0) { const e = 0.25, nx = this.terrain(x - e, z) - this.terrain(x + e, z), nz = this.terrain(x, z - e) - this.terrain(x, z + e), n = Math.hypot(nx, 2 * e, nz); out.nx = nx / n; out.ny = (2 * e) / n; out.nz = nz / n; d *= out.ny; out.t = d; } else d = 0;
    this.near(x, z, r, (b) => {
      const tp = Solids.top(b, x, z); if (y - r > tp || y + r < b.y0) return; const dx = x - b.x, dz = z - b.z; let ex: number, ez: number, wx: number, wz: number, inside: boolean, side: number;
      if (b.round) { const l = Math.hypot(dx, dz) || 1e-6; inside = l < b.hx; side = l - b.hx; wx = dx / l; wz = dz / l; ex = ez = 0; }
      else { const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, qx = Math.abs(lx) - b.hx, qz = Math.abs(lz) - b.hz; inside = qx < 0 && qz < 0; if (inside) { side = Math.max(qx, qz); ex = qx > qz ? Math.sign(lx) : 0; ez = qx > qz ? 0 : Math.sign(lz); } else { ex = Math.max(qx, 0) * Math.sign(lx); ez = Math.max(qz, 0) * Math.sign(lz); side = Math.hypot(ex, ez); ex /= side; ez /= side; } wx = ex * b.c + ez * b.s; wz = -ex * b.s + ez * b.c; }
      const up = y - tp, dn = b.y0 - y; let p: number, nx = 0, ny = 0, nz = 0;
      if (inside) { if (up > side && up >= dn) { p = r - up; ny = 1; } else if (dn > side) { p = r - dn; ny = -1; } else { p = r - side; nx = wx; nz = wz; } }
      else if (up <= 0 && dn <= 0) { p = r - side; nx = wx; nz = wz; } else { const v = up > 0 ? up : dn, l = Math.hypot(side, v) || 1e-6; p = r - l; nx = (wx * side) / l; nz = (wz * side) / l; ny = ((up > 0 ? 1 : -1) * v) / l; }
      if (p > d) { d = p; out.t = p; out.nx = nx; out.ny = ny; out.nz = nz; out.s = b; }
    }); return d > 0;
  }
}
