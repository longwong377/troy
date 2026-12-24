// A small bounding volume hierarchy over triangles: rays and closest points, used to fit armour and to find exactly
// where on a body a blade lands.
export interface RayHit { t: number; tri: number; u: number; v: number }
export interface NearHit { d2: number; tri: number; x: number; y: number; z: number; u: number; v: number }

export class BVH {
  readonly P: Float32Array; readonly I: Uint32Array;
  private bb: Float32Array; private meta: Int32Array; private order: Uint32Array; private nodes = 0;
  constructor(P: Float32Array, I: ArrayLike<number>) {
    this.P = P; this.I = Uint32Array.from(I as ArrayLike<number>);
    const n = this.I.length / 3, cen = new Float32Array(n * 3), order = (this.order = Uint32Array.from({ length: n }, (_, i) => i));
    for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) cen[t * 3 + c] = (P[this.I[t * 3] * 3 + c] + P[this.I[t * 3 + 1] * 3 + c] + P[this.I[t * 3 + 2] * 3 + c]) / 3;
    this.bb = new Float32Array(n * 2 * 6 + 12); this.meta = new Int32Array(n * 2 * 2 + 4);
    const build = (s: number, e: number): number => {
      const id = this.nodes++, b = id * 6, bb = this.bb;
      bb[b] = bb[b + 1] = bb[b + 2] = 1e9; bb[b + 3] = bb[b + 4] = bb[b + 5] = -1e9;
      const cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9];
      for (let i = s; i < e; i++) { const t = order[i]; for (let c = 0; c < 3; c++) { const m = cen[t * 3 + c]; if (m < cl[c]) cl[c] = m; if (m > ch[c]) ch[c] = m; for (let k = 0; k < 3; k++) { const v = P[this.I[t * 3 + k] * 3 + c]; if (v < bb[b + c]) bb[b + c] = v; if (v > bb[b + 3 + c]) bb[b + 3 + c] = v; } } }
      if (e - s <= 4) { this.meta[id * 2] = -s - 1; this.meta[id * 2 + 1] = e; return id; }
      let ax = 0; for (let c = 1; c < 3; c++) if (ch[c] - cl[c] > ch[ax] - cl[ax]) ax = c;
      const mid = (cl[ax] + ch[ax]) / 2; let i = s, j = e - 1;
      while (i <= j) { if (cen[order[i] * 3 + ax] < mid) i++; else { const q = order[i]; order[i] = order[j]; order[j] = q; j--; } }
      if (i === s || i === e) i = (s + e) >> 1;
      this.meta[id * 2] = build(s, i); this.meta[id * 2 + 1] = build(i, e);
      return id;
    };
    build(0, n);
  }
  private st = new Int32Array(64);
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max = 1e9, out: RayHit = { t: 0, tri: -1, u: 0, v: 0 }, last = false): RayHit {
    const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12), { bb, meta, st, P, I } = this;
    let best = last ? -1 : max; out.tri = -1; let sp = 0; st[sp++] = 0;
    while (sp) {
      const id = st[--sp], b = id * 6;
      let t0 = (bb[b] - ox) * ix, t1 = (bb[b + 3] - ox) * ix; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; }
      let a = (bb[b + 1] - oy) * iy, c = (bb[b + 4] - oy) * iy; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c;
      a = (bb[b + 2] - oz) * iz; c = (bb[b + 5] - oz) * iz; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c;
      if (t1 < Math.max(t0, 0) || (!last && t0 > best) || t0 > max) continue;
      const m = meta[id * 2];
      if (m >= 0) { st[sp++] = m; st[sp++] = meta[id * 2 + 1]; continue; }
      for (let i = -m - 1; i < meta[id * 2 + 1]; i++) {
        const t = this.order[i], A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, C = I[t * 3 + 2] * 3;
        const e1x = P[B] - P[A], e1y = P[B + 1] - P[A + 1], e1z = P[B + 2] - P[A + 2], e2x = P[C] - P[A], e2y = P[C + 1] - P[A + 1], e2z = P[C + 2] - P[A + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-14) continue;
        const inv = 1 / det, tx = ox - P[A], ty = oy - P[A + 1], tz = oz - P[A + 2], u = (tx * px + ty * py + tz * pz) * inv;
        if (u < -1e-6 || u > 1.000001) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < -1e-6 || u + v > 1.000001) continue;
        const w = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (w > 0 && w <= max && (last ? w > best : w < best)) { best = w; out.t = w; out.tri = t; out.u = u; out.v = v; }
      }
    }
    return out;
  }
  near(x: number, y: number, z: number, maxD = 1e9, out: NearHit = { d2: 0, tri: -1, x: 0, y: 0, z: 0, u: 0, v: 0 }): NearHit {
    const { bb, meta, st, P, I } = this; let best = maxD * maxD; out.tri = -1; out.d2 = best; let sp = 0; st[sp++] = 0;
    const box = (id: number) => { const b = id * 6, a = Math.max(bb[b] - x, 0, x - bb[b + 3]), c = Math.max(bb[b + 1] - y, 0, y - bb[b + 4]), d = Math.max(bb[b + 2] - z, 0, z - bb[b + 5]); return a * a + c * c + d * d; };
    while (sp) {
      const id = st[--sp]; if (box(id) >= best) continue;
      const m = meta[id * 2];
      if (m >= 0) { const r = meta[id * 2 + 1], da = box(m), db = box(r); if (da < db) { st[sp++] = r; st[sp++] = m; } else { st[sp++] = m; st[sp++] = r; } continue; }
      for (let i = -m - 1; i < meta[id * 2 + 1]; i++) {
        const t = this.order[i], A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, C = I[t * 3 + 2] * 3;
        // closest point on triangle (Ericson)
        const ax = P[A], ay = P[A + 1], az = P[A + 2], abx = P[B] - ax, aby = P[B + 1] - ay, abz = P[B + 2] - az, acx = P[C] - ax, acy = P[C + 1] - ay, acz = P[C + 2] - az, apx = x - ax, apy = y - ay, apz = z - az;
        const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let u: number, v: number;
        if (d1 <= 0 && d2 <= 0) { u = 0; v = 0; } else {
          const bx = x - P[B], by = y - P[B + 1], bz = z - P[B + 2], d3 = abx * bx + aby * by + abz * bz, d4 = acx * bx + acy * by + acz * bz;
          if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else {
            const vc = d1 * d4 - d3 * d2;
            if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else {
              const cx = x - P[C], cy = y - P[C + 1], cz = z - P[C + 2], d5 = abx * cx + aby * cy + abz * cz, d6 = acx * cx + acy * cy + acz * cz;
              if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; } else {
                const vb = d5 * d2 - d1 * d6;
                if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); } else {
                  const va = d3 * d6 - d5 * d4;
                  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + (d5 - d6)); u = 1 - v; } else { const k = 1 / (va + vb + vc); u = vb * k; v = vc * k; }
                }
              }
            }
          }
        }
        const qx = ax + abx * u + acx * v, qy = ay + aby * u + acy * v, qz = az + abz * u + acz * v, d = (qx - x) ** 2 + (qy - y) ** 2 + (qz - z) ** 2;
        if (d < best) { best = d; out.d2 = d; out.tri = t; out.x = qx; out.y = qy; out.z = qz; out.u = u; out.v = v; }
      }
    }
    return out;
  }
}
