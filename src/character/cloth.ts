// Cloth. The men nearest to the eye wear real sheets: a skirt of 24 by 7 weighted points and a cape of 11 by 12, held at the
// belt and the shoulders, unable to stretch, pushed about by thighs, knees, back, arms and ground, and by the wind and his
// own speed through the air. The sheet that is seen, with all its folds, follows the plain one that is felt: only the
// difference from where the cloth would lie if it were stiff goes to the graphics card.
import * as THREE from 'three';
import { clamp } from '../core/math.ts';
import type { Actor } from './actor.ts';
import type { BodyGPU } from './bodygpu.ts';
import type { GearGeo } from './cast.ts';
import { B, NB } from './skeleton.ts';

export const SLOTS = 12, FLAGS = 4, NU = 24, NV = 7, CU = 11, CV = 12, ZC = 0.022, YT = 1.0, CT = 1.49;
const SK = NU * NV, CP = CU * CV, N = SK + CP; export const CLOTH_W = 1 + N * 2;
/** How a set of clothes hangs when nobody moves: a place, bones and weights for every point. */
interface Cut { skirt: boolean; cape: boolean; hem: number; len: number; wide: number; bind: Float32Array; ix: Uint8Array; w: Float32Array; /** rest lengths: across, down, and the two diagonals */ la: Float32Array; ld: Float32Array; d1: Float32Array; d2: Float32Array }
export class Sheet {
  a: Actor | null = null; cut: Cut | null = null; age = 0; w = 0; still = 0; seed = Math.random() * 6; frame = -1; told = 0;
  P = new Float32Array(N * 3); Q = new Float32Array(N * 3); R = new Float32Array(N * 3); R0 = new Float32Array(N * 3); n0 = new Float32Array(N * 3); n1 = new Float32Array(N * 3);
}
const cap = new Float32Array(8 * 12); let nc = 0; // ax ay az ra  bx by bz rb
const LEAN: Record<number, number> = { 0: 1, 1: 1.10, 2: 1.30, 3: 0.95, 4: 0.94, 5: 0.98 };

export class Drapery {
  readonly data = new Float32Array(CLOTH_W * 4 * (SLOTS + FLAGS)); readonly tex: THREE.DataTexture; readonly sheets = Array.from({ length: SLOTS }, () => new Sheet()); private cuts = new Map<string, Cut | null>(); private gpu: BodyGPU;
  /** how many men may wear one now */ most = SLOTS; /** height of the ground */ floor: ((x: number, z: number, y: number) => number) | null = null; private g0 = -1e3; private gx = 0; private gz = 0; private ox = 0; private oz = 0; wind = [1, 0, 0.3, 1]; private dt = 0; private t = 0; private frame = 0; private dirty = false; /** milliseconds that the last frame of cloth took */ cost = 0;
  constructor(gpu: BodyGPU) { this.gpu = gpu; this.tex = new THREE.DataTexture(this.data, CLOTH_W, SLOTS + FLAGS, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.needsUpdate = true; }

  /** The pattern for what he has on. Points are put on the garment that hangs lowest, and smoothed, since it has folds and the plain sheet has none. */
  private cutOf(gear: GearGeo[], body: number): Cut | null {
    const key = body + '|' + gear.map((g) => g.name).join(); let c = this.cuts.get(key); if (c !== undefined) return c; let best: GearGeo | null = null, hem = 9, cloak: GearGeo | null = null, wide = 0.1, low = 9;
    const flags = (g: GearGeo) => g.lods[Math.min(1, g.lods.length - 1)];
    for (const g of gear) { const q = flags(g), id = q.getAttribute('gid'), p = q.getAttribute('position'); let h = 9, any = false; for (let i = 0; i < p.count; i++) { const f = id.getW(i); if (f & 1) h = Math.min(h, p.getY(i)); if ((f & 8) && !(f & 1) && id.getZ(i) !== 6) { any = true; if (p.getY(i) < low) low = p.getY(i); } } if (h < hem) { hem = h; best = g; } if (any) cloak = g; }
    if (!best && !cloak) { this.cuts.set(key, null); return null; }
    c = { skirt: !!best && hem < 0.93, cape: !!cloak, hem: Math.max(0.06, hem), len: 1, wide: 0.3, bind: new Float32Array(N * 3), ix: new Uint8Array(N * 4), w: new Float32Array(N * 4), la: new Float32Array(N), ld: new Float32Array(N), d1: new Float32Array(N), d2: new Float32Array(N) };
    const P0 = this.gpu.pos[0], Pb = this.gpu.pos[body], take = (g: GearGeo, bit: number, at: (x: number, y: number, z: number) => [number, number], to: (i: number) => [number, number], from: number, n: number) => {
      const q = flags(g), id = q.getAttribute('gid'), p = q.getAttribute('position'), si = q.getAttribute('skinIndex'), sw = q.getAttribute('skinWeight'), L: number[][] = []; for (let i = 0; i < p.count; i++) if (id.getW(i) & bit) { const e = at(p.getX(i), p.getY(i), p.getZ(i)); L.push([i, e[0], e[1]]); }
      for (let k = 0; k < n; k++) { const [u, v] = to(k); let b = 0, bd = 1e9; for (const [i, x, y] of L) { let du = x - u; if (bit === 1) du -= Math.round(du); const d = du * du + (y - v) * (y - v); if (d < bd) { bd = d; b = i; } } const o = from + k, vid = id.getX(b); for (let j = 0; j < 3; j++) c!.bind[o * 3 + j] = p.getComponent(b, j) + (vid < 60000 ? Pb[vid * 3 + j] - P0[vid * 3 + j] : 0); for (let j = 0; j < 4; j++) { c!.ix[o * 4 + j] = si.getComponent(b, j); c!.w[o * 4 + j] = sw.getComponent(b, j); } }
    };
    if (c.skirt) { const h = c.hem; take(best!, 1, (x, y, z) => [Math.atan2(x, z - ZC) / 6.28319, (YT - y) / (YT - h)], (k) => [(k % NU) / NU, Math.floor(k / NU) / (NV - 1)], 0, SK); }
    if (c.cape) { const q = flags(cloak!).getAttribute('position'), id = flags(cloak!).getAttribute('gid'); c.len = (CT - low) * 1.0; for (let i = 0; i < q.count; i++) if (id.getW(i) & 8 && q.getY(i) < 1.2) { const v = (CT - q.getY(i)) / c.len; wide = Math.max(wide, Math.abs(q.getX(i)) / (0.74 + 0.42 * v)); } c.wide = wide; const { len, wide: w } = c; take(cloak!, 8, (x, y) => { const v = (CT - y) / len; return [clamp(x / (w * (0.74 + 0.42 * v)), -1, 1), v]; }, (k) => [((k % CU) / (CU - 1)) * 2 - 1, Math.floor(k / CU) / (CV - 1)], SK, CP); }
    // even it out: the folds belong to the sheet that is seen
    for (let it = 0; it < 3; it++) { const s = c.bind.slice(), f = (o: number, nu: number, nv: number, wrap: boolean) => { for (let j = 1; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * nu + i, l = o + j * nu + (wrap ? (i + nu - 1) % nu : Math.max(0, i - 1)), r = o + j * nu + (wrap ? (i + 1) % nu : Math.min(nu - 1, i + 1)); for (const x of [0, 2]) c!.bind[k * 3 + x] = s[k * 3 + x] * 0.5 + (s[l * 3 + x] + s[r * 3 + x]) * 0.25; } }; if (c.skirt) f(0, NU, NV, true); if (c.cape) f(SK, CU, CV, false); }
    const b = c.bind, len = (i: number, j: number) => Math.hypot(b[i * 3] - b[j * 3], b[i * 3 + 1] - b[j * 3 + 1], b[i * 3 + 2] - b[j * 3 + 2]), rest = (o: number, nu: number, nv: number, wrap: boolean) => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * nu + i, r = wrap ? o + j * nu + ((i + 1) % nu) : i < nu - 1 ? k + 1 : k; c!.la[k] = len(k, r); if (j < nv - 1) { c!.ld[k] = len(k, k + nu); c!.d1[k] = len(k, r + nu); c!.d2[k] = len(r, k + nu); } } }; if (c.skirt) rest(0, NU, NV, true); if (c.cape) rest(SK, CU, CV, false);
    this.cuts.set(key, c); return c;
  }

  /** Once a frame, before anybody is drawn: who is near enough to have his clothes felt out. */
  begin(dt: number, men: { a: Actor; d: number }[]) {
    this.dt = Math.min(dt, 0.05); this.t += dt; this.cost = 0; this.frame++; men.sort((p, q) => p.d - q.d); const keep = new Set<Actor>(); let n = 0; for (const m of men) { if (n >= this.most) break; if (!m.a.clothes.length || !this.cutOf(m.a.clothes, m.a.kit.body)) continue; keep.add(m.a); n++; }
    for (const s of this.sheets) if (s.a && !keep.has(s.a)) { s.w -= dt * 5; if (s.w <= 0 || n >= this.most) this.free(s); }
    for (const a of keep) if (!a.sheet) { const s = this.sheets.find((q) => !q.a); if (!s) break; s.a = a; s.cut = null; s.w = 0; s.age = 0; s.still = 0; a.sheet = s; }
  }
  private free(s: Sheet) { const a = s.a; s.a = null; if (a) { a.sheet = null; a.unhang(); } }
  drop(a: Actor) { if (a.sheet) this.free(a.sheet); }

  /** His bones have been put where they are for this frame: let the cloth catch up. Returns what the shader is told. */
  step(a: Actor, gear: GearGeo[], M: Float32Array, o: number): number {
    const s = a.sheet!; if (s.frame === this.frame) return s.told; s.frame = this.frame; const at = this.sheets.indexOf(s), cut = this.cutOf(gear, a.kit.body); if (!cut) return (s.told = 0); const T0 = performance.now(), { P, Q, R, R0 } = s, fresh = s.cut !== cut || s.age === 0; s.cut = cut;
    const from = cut.skirt ? 0 : SK, to = cut.cape ? N : SK; R0.set(R);
    for (let k = from; k < to; k++) { const bx = cut.bind[k * 3], by = cut.bind[k * 3 + 1], bz = cut.bind[k * 3 + 2]; let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { const w = cut.w[k * 4 + j]; if (w <= 0) continue; const m = o + cut.ix[k * 4 + j] * 12; x += w * (M[m] * bx + M[m + 1] * by + M[m + 2] * bz + M[m + 3]); y += w * (M[m + 4] * bx + M[m + 5] * by + M[m + 6] * bz + M[m + 7]); z += w * (M[m + 8] * bx + M[m + 9] * by + M[m + 10] * bz + M[m + 11]); } R[k * 3] = x; R[k * 3 + 1] = y; R[k * 3 + 2] = z; }
    const jump = Math.abs(R[from * 3] - R0[from * 3]) + Math.abs(R[from * 3 + 1] - R0[from * 3 + 1]) + Math.abs(R[from * 3 + 2] - R0[from * 3 + 2]) > 1.1; if (fresh || jump) { P.set(R); Q.set(R); R0.set(R); s.age = 0; }
    const dt = this.dt; s.age += dt; s.w = Math.min(1, s.w + dt * 5); const down = !!a.doll; if (down && a.doll!.asleep) s.still += dt; else s.still = 0;
    if (dt > 0 && s.still < 1.2) { const ns = fresh ? 12 : Math.max(2, Math.min(5, Math.round(dt * 110))), h = fresh ? 0.009 : dt / ns; this.solids(a, M, o, cut); this.earth(R, from, a.c.scale); for (let i = 1; i <= ns; i++) this.sub(s, cut, h, i / ns, down, a.c.scale * 1); }
    this.write(s, cut, at, from, to); this.cost += performance.now() - T0; return (s.told = at + 1 + s.w * 0.98);
  }

  /** The ground under him, as one slope. */
  private earth(R: Float32Array, k: number, s: number) { const x = (this.ox = R[k * 3]), y = R[k * 3 + 1], z = (this.oz = R[k * 3 + 2]), f = this.floor; if (!f) { this.g0 = -1e3; return; } const t = y + 0.3 * s; this.g0 = f(x, z, t); this.gx = clamp((f(x + 0.5, z, t) - f(x - 0.5, z, t)), -0.6, 0.6); this.gz = clamp((f(x, z + 0.5, t) - f(x, z - 0.5, t)), -0.6, 0.6); }

  /** Thighs, shins, back and upper arms as rounded bars. */
  private solids(a: Actor, M: Float32Array, o: number, cut: Cut) {
    const J = a.rig.joint, k = a.c.scale * (LEAN[a.kit.body] ?? 1), put = (b0: number, x0: number, y0: number, z0: number, r0: number, b1: number, x1: number, y1: number, z1: number, r1: number) => { const p = nc * 8, m = o + b0 * 12, n = o + b1 * 12; cap[p] = M[m] * x0 + M[m + 1] * y0 + M[m + 2] * z0 + M[m + 3]; cap[p + 1] = M[m + 4] * x0 + M[m + 5] * y0 + M[m + 6] * z0 + M[m + 7]; cap[p + 2] = M[m + 8] * x0 + M[m + 9] * y0 + M[m + 10] * z0 + M[m + 11]; cap[p + 3] = r0 * k; cap[p + 4] = M[n] * x1 + M[n + 1] * y1 + M[n + 2] * z1 + M[n + 3]; cap[p + 5] = M[n + 4] * x1 + M[n + 5] * y1 + M[n + 6] * z1 + M[n + 7]; cap[p + 6] = M[n + 8] * x1 + M[n + 9] * y1 + M[n + 10] * z1 + M[n + 11]; cap[p + 7] = r1 * k; nc++; }, j = (b: number, c: number) => J[b * 3 + c]; nc = 0;
    for (const [t, c, f] of [[B.thighL, B.calfL, B.footL], [B.thighR, B.calfR, B.footR]]) { put(t, j(t, 0), j(t, 1) - 0.04, j(t, 2), 0.096, t, j(c, 0), j(c, 1), j(c, 2), 0.072); put(c, j(c, 0), j(c, 1), j(c, 2), 0.068, c, j(f, 0), j(f, 1), j(f, 2), 0.050); }
    if (cut.cape) { for (const s of [-1, 1]) { put(B.pelvis, 0.075 * s, 0.98, -0.024, 0.150, B.spine3, 0.085 * s, 1.36, -0.022, 0.166); const u = s < 0 ? B.uarmR : B.uarmL, f = s < 0 ? B.farmR : B.farmL; put(u, j(u, 0), j(u, 1), j(u, 2), 0.066, u, j(f, 0), j(f, 1), j(f, 2), 0.050); } }
  }

  private sub(s: Sheet, c: Cut, h: number, f: number, down: boolean, scale: number) {
    const { P, Q, R, R0 } = s, W = this.wind, t = this.t, gust = W[3] * (0.55 + 0.45 * Math.sin(t * 1.3 + s.seed) * Math.sin(t * 0.47 + 1)) * 3.4, wx = W[0] * gust, wz = W[1] * gust, g = -9.81 * h * h, inv = 1 / h;
    const sheet = (o: number, nu: number, nv: number, wrap: boolean, air: number, damp: number, own: number) => {
      const n = nu * nv; this.normals(P, s.n1, o, nu, nv, wrap);
      for (let k = o; k < o + n; k++) {
        const x = k * 3, j = Math.floor((k - o) / nu); if (j === 0) { for (let e = 0; e < 3; e++) { Q[x + e] = P[x + e]; P[x + e] = R0[x + e] + (R[x + e] - R0[x + e]) * f; } continue; }
        const vx = P[x] - Q[x], vy = P[x + 1] - Q[x + 1], vz = P[x + 2] - Q[x + 2], nx = s.n1[x], ny = s.n1[x + 1], nz = s.n1[x + 2], fl = 1 + 0.55 * Math.sin(t * 5.1 + k * 0.9 + P[x] * 3) + 0.35 * Math.sin(t * 8.7 + j * 1.3 - k * 0.37);
        const ax = wx * fl - vx * inv, ay = -vy * inv, az = wz * fl - vz * inv, q = clamp((ax * nx + ay * ny + az * nz), -14, 14) * air * h * h; Q[x] = P[x]; Q[x + 1] = P[x + 1]; Q[x + 2] = P[x + 2];
        P[x] += vx * damp + nx * q + ax * 0.25 * h * h; P[x + 1] += vy * damp + ny * q + g; P[x + 2] += vz * damp + nz * q + az * 0.25 * h * h;
        if (own > 0 && !down) { /* cloth remembers how it was cut */ const m = own * (1.6 - 1.4 * j / (nv - 1)); P[x] += (R0[x] + (R[x] - R0[x]) * f - P[x]) * m; P[x + 1] += (R0[x + 1] + (R[x + 1] - R0[x + 1]) * f - P[x + 1]) * m * 0.5; P[x + 2] += (R0[x + 2] + (R[x + 2] - R0[x + 2]) * f - P[x + 2]) * m; }
      }
      for (let it = 0; it < 4; it++) {
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          const k = o + j * nu + i, last = !wrap && i === nu - 1, r = wrap ? o + j * nu + ((i + 1) % nu) : k + 1;
          if (j < nv - 1) tie(P, k, k + nu, c.ld[k] * scale, j === 0 ? 0 : 0.5, j === 0 ? 1 : 0.5, 0.95); if (last) continue;
          if (j) tie(P, k, r, c.la[k] * scale, 0.5, 0.5, 0.7); if (j < nv - 1) { tie(P, k, r + nu, c.d1[k] * scale, j === 0 ? 0 : 0.5, j === 0 ? 1 : 0.5, 0.35); tie(P, r, k + nu, c.d2[k] * scale, j === 0 ? 0 : 0.5, j === 0 ? 1 : 0.5, 0.35); }
        }
        if (it & 1) this.push(s, o, nu, nv, wrap, f, down, scale);
      }
      // no thread is longer than itself: nothing hangs farther from the belt than its own length
      for (let i = 0; i < nu; i++) { let L = 0; const p = (o + i) * 3; for (let j = 1; j < nv; j++) { const k = o + j * nu + i, x = k * 3; L += c.ld[k - nu] * scale * 1.03; const dx = P[x] - P[p], dy = P[x + 1] - P[p + 1], dz = P[x + 2] - P[p + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > L) { const q = L / l; P[x] = P[p] + dx * q; P[x + 1] = P[p + 1] + dy * q; P[x + 2] = P[p + 2] + dz * q; } } }
    };
    if (c.skirt) sheet(0, NU, NV, true, 1.5, 0.965, 0.030); if (c.cape) sheet(SK, CU, CV, false, 2.6, 0.985, 0.0012);
  }

  private push(s: Sheet, o: number, nu: number, nv: number, wrap: boolean, f: number, down: boolean, scale: number) {
    const { P, Q, R, R0 } = s, up = wrap ? 0 : 0.030 * scale, { g0, gx, gz, ox, oz } = this;
    for (let j = 1; j < nv; j++) { const soft = wrap ? clamp((j - 0.4) / 1.6, 0, 1) : 1; for (let i = 0; i < nu; i++) {
      const x = (o + j * nu + i) * 3; let px = P[x], py = P[x + 1], pz = P[x + 2], hit = 0;
      for (let q = 0; q < nc; q++) { const e = q * 8, ax = cap[e], ay = cap[e + 1], az = cap[e + 2], bx = cap[e + 4] - ax, by = cap[e + 5] - ay, bz = cap[e + 6] - az, qx = px - ax, qy = py - ay, qz = pz - az, tt = clamp((qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz + 1e-9), 0, 1), r = (cap[e + 3] + (cap[e + 7] - cap[e + 3]) * tt) * (q > 3 ? 1 : 0.55 + 0.45 * soft) + (q < 4 ? up : 0), dx = qx - bx * tt, dy = qy - by * tt, dz = qz - bz * tt, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) + 1e-6, m = (r - d) / d; px += dx * m; py += dy * m; pz += dz * m; hit = 1; } }
      if (wrap && !down && j < nv * 0.45) { /* over the hips it lies on the man, whatever his legs do */ const cx = (R[(o + i) * 3] + R[(o + ((i + (nu >> 1)) % nu)) * 3]) / 2, cz = (R[(o + i) * 3 + 2] + R[(o + ((i + (nu >> 1)) % nu)) * 3 + 2]) / 2, rx = R0[x] + (R[x] - R0[x]) * f - cx, rz = R0[x + 2] + (R[x + 2] - R0[x + 2]) * f - cz, l = Math.hypot(rx, rz) + 1e-5, out = ((px - cx) * rx + (pz - cz) * rz) / l, need = l * 0.97 - out; if (need > 0) { px += rx / l * need; pz += rz / l * need; } }
      { const y = g0 + gx * (px - ox) + gz * (pz - oz) + 0.014; if (py < y) { py = y; hit = 2; } }
      if (hit) { const k = hit === 2 ? 0.5 : 0.18; Q[x] += (px - Q[x]) * k; Q[x + 1] += (py - Q[x + 1]) * k; Q[x + 2] += (pz - Q[x + 2]) * k; } P[x] = px; P[x + 1] = py; P[x + 2] = pz;
    } }
  }

  private normals(P: Float32Array, O: Float32Array, o: number, nu: number, nv: number, wrap: boolean) {
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = (o + j * nu + i) * 3, l = (o + j * nu + (wrap ? (i + nu - 1) % nu : Math.max(0, i - 1))) * 3, r = (o + j * nu + (wrap ? (i + 1) % nu : Math.min(nu - 1, i + 1))) * 3, u = (o + Math.max(0, j - 1) * nu + i) * 3, d = (o + Math.min(nv - 1, j + 1) * nu + i) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const m = 1 / (Math.sqrt(x * x + y * y + z * z) + 1e-9); x *= m; y *= m; z *= m; O[k] = x; O[k + 1] = y; O[k + 2] = z; }
  }
  private write(s: Sheet, c: Cut, at: number, from: number, to: number) {
    const D = this.data, b = at * CLOTH_W * 4, { P, R, n0, n1 } = s; D[b] = c.skirt ? c.hem : 0; D[b + 1] = c.cape ? c.len : 0; D[b + 2] = c.wide; D[b + 3] = 0;
    if (c.skirt) { this.normals(P, n1, 0, NU, NV, true); this.normals(R, n0, 0, NU, NV, true); } if (c.cape) { this.normals(P, n1, SK, CU, CV, false); this.normals(R, n0, SK, CU, CV, false); }
    for (let k = from; k < to; k++) { const q = b + (1 + k) * 4, e = q + N * 4, x = k * 3; D[q] = P[x] - R[x]; D[q + 1] = P[x + 1] - R[x + 1]; D[q + 2] = P[x + 2] - R[x + 2]; D[e] = n1[x] - n0[x]; D[e + 1] = n1[x + 1] - n0[x + 1]; D[e + 2] = n1[x + 2] - n0[x + 2]; }
    this.dirty = true;
  }
  private flags = Array.from({ length: FLAGS }, () => ({ s: new Sheet(), of: null as object | null, frame: -1 })); private shapes = new Map<string, { x: number; y: number; w: number; h: number; z: number; cut: Cut }>();
  /** A standard on its pole: the cloth hangs from the crossbar, and the bar goes where the bearer goes. Returns what to add to the number of its look, or 0 if all the sheets are taken. */
  flag(of: object, g: GearGeo, emblem: number, p: ArrayLike<number>, q: ArrayLike<number>): number {
    let at = this.flags.findIndex((f) => f.of === of); if (at < 0) { at = this.flags.findIndex((f) => !f.of || f.frame < this.frame - 1); if (at < 0) return 0; const f = this.flags[at]; f.of = of; f.s.age = 0; } const F = this.flags[at], s = F.s, row = SLOTS + at, tell = (row + 1) / 64; if (F.frame === this.frame) return tell; F.frame = this.frame;
    let S = this.shapes.get(g.name); if (!S) { const pos = g.lods[0].getAttribute('position'), id = g.lods[0].getAttribute('gid'); let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z = 0, n = 0; for (let i = 0; i < pos.count; i++) if (id.getZ(i) === emblem) { x0 = Math.min(x0, pos.getX(i)); x1 = Math.max(x1, pos.getX(i)); y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i)); z += pos.getZ(i); n++; } if (!n) return 0; const w = x1 - x0, h = y1 - y0, dx = w / (CU - 1), dy = h / (CV - 1), c: Cut = { skirt: false, cape: true, hem: 0, len: h, wide: w, bind: new Float32Array(N * 3), ix: new Uint8Array(0), w: new Float32Array(0), la: new Float32Array(N).fill(dx), ld: new Float32Array(N).fill(dy), d1: new Float32Array(N).fill(Math.hypot(dx, dy)), d2: new Float32Array(N).fill(Math.hypot(dx, dy)) }; for (let k = 0; k < CP; k++) { const o = (SK + k) * 3; c.bind[o] = x1 - (k % CU) * dx - g.pivot.x; c.bind[o + 1] = y1 - Math.floor(k / CU) * dy - g.pivot.y; c.bind[o + 2] = z / n - g.pivot.z; } S = { x: x1, y: y1, w, h, z: z / n, cut: c }; this.shapes.set(g.name, S); }
    const c = S.cut, { P, Q, R, R0 } = s, [qx, qy, qz, qw] = [q[0], q[1], q[2], q[3]]; R0.set(R); for (let k = SK; k < N; k++) { const o = k * 3, x = c.bind[o], y = c.bind[o + 1], z = c.bind[o + 2], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); R[o] = p[0] + x + qw * tx + qy * tz - qz * ty; R[o + 1] = p[1] + y + qw * ty + qz * tx - qx * tz; R[o + 2] = p[2] + z + qw * tz + qx * ty - qy * tx; }
    if (s.age === 0 || Math.hypot(R[SK * 3] - R0[SK * 3], R[SK * 3 + 2] - R0[SK * 3 + 2]) > 1.5) { P.set(R); Q.set(R); R0.set(R); } s.age += this.dt; if (this.dt > 0) { const ns = Math.max(2, Math.min(4, Math.round(this.dt * 100))); nc = 1; const dx = R[(SK + CU * 5 + 5) * 3], dz = R[(SK + CU * 5 + 5) * 3 + 2]; /* the pole */ cap[0] = cap[4] = dx - (R[SK * 3 + 2] - R[(SK + CU - 1) * 3 + 2]) * 0.02; cap[2] = cap[6] = dz; cap[1] = R[SK * 3 + 1] - 3; cap[5] = R[SK * 3 + 1] + 0.3; cap[3] = cap[7] = 0.001; this.g0 = -1e3; this.gx = this.gz = 0; for (let i = 1; i <= ns; i++) this.sub(s, c, this.dt / ns, i / ns, false, 1); }
    this.write(s, c, row, SK, N); const b = row * CLOTH_W * 4; this.data[b] = S.x; this.data[b + 1] = S.y; this.data[b + 2] = S.w; this.data[b + 3] = S.h; return tell;
  }
  end() { if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; } }
}
/** Bring two points back to the length of the thread between them. It gives when pushed together, and hardly at all when pulled. */
function tie(P: Float32Array, a: number, b: number, L: number, wa: number, wb: number, k: number) {
  const i = a * 3, j = b * 3, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, m = (l - L) / l * (l > L ? k : k * 0.22); P[i] += dx * m * wa; P[i + 1] += dy * m * wa; P[i + 2] += dz * m * wa; P[j] -= dx * m * wb; P[j + 1] -= dy * m * wb; P[j + 2] -= dz * m * wb;
}
void NB;

/** For the vertex program: where the felt sheet has gone from where the stiff one would be, smoothly between its points. */
export const GLSL_CLOTH = /* glsl */ `
uniform highp sampler2D uCloth;
vec3 sheet(int row, int from, ivec2 n, bool wrap, vec2 g, out vec3 dn){
  g.y = clamp(g.y, 0., float(n.y) - 1.); if(!wrap) g.x = clamp(g.x, 0., float(n.x) - 1.); vec2 c = floor(g + .5), f = g - c; vec3 wx = vec3(.5 * (.5 - f.x) * (.5 - f.x), .75 - f.x * f.x, .5 * (.5 + f.x) * (.5 + f.x)), wy = vec3(.5 * (.5 - f.y) * (.5 - f.y), .75 - f.y * f.y, .5 * (.5 + f.y) * (.5 + f.y)); vec3 d = vec3(0.); dn = vec3(0.);
  for(int j = 0; j < 3; j++) for(int i = 0; i < 3; i++){ ivec2 q = ivec2(c) + ivec2(i - 1, j - 1); q.y = clamp(q.y, 0, n.y - 1); q.x = wrap ? (q.x + n.x * 4) % n.x : clamp(q.x, 0, n.x - 1); int k = 1 + from + q.y * n.x + q.x; float w = wx[i] * wy[j]; d += w * texelFetch(uCloth, ivec2(k, row), 0).xyz; dn += w * texelFetch(uCloth, ivec2(k + ${N}, row), 0).xyz; }
  return d;
}
/** flags as the gear has them: 1 a skirt, 8 a cape */
vec3 draped(float told, int fl, vec3 rest, out vec3 dn){
  int row = int(told) - 1; vec4 h = texelFetch(uCloth, ivec2(0, row), 0); dn = vec3(0.);
  if((fl & 8) == 8){ if(h.y <= 0.) return vec3(0.); float v = (${CT.toFixed(2)} - rest.y) / h.y, a = rest.x / (h.z * (.74 + .42 * v)); return sheet(row, ${SK}, ivec2(${CU}, ${CV}), false, vec2((a * .5 + .5) * ${CU - 1}., v * ${CV - 1}.), dn); }
  if(h.x <= 0.) return vec3(0.); return sheet(row, 0, ivec2(${NU}, ${NV}), true, vec2(atan(rest.x, rest.z - (${ZC})) / 6.28319 * ${NU}., (${YT.toFixed(2)} - rest.y) / (${YT.toFixed(2)} - h.x) * ${NV - 1}.), dn);
}
`;
