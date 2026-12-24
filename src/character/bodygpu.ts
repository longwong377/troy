// Turns the anatomy asset into textures and index buffers. All six bodies, fourteen faces, expressions and fists
// live in one array texture that the vertex shader reads by gl_VertexID, so any man can be drawn in one call.
import * as THREE from 'three';
import type { BodyAsset } from '../core/assets.ts';
import { B, NB, Rig } from './skeleton.ts';

export const TW = 256;
/** texels per pose row: 28 matrices of three rows, then per-frame extras */
export const POSE_W = 88;
/** texels per look row: colours, dirt and wounds */
export const LOOK_W = 28;
export const MAX_WOUNDS = 8;

/** the lattice for cloth: size, first corner, spacing */
export const FN = [48, 52, 18], FO = [-0.846, -0.02, -0.31], FS = 0.036;

function oct(x: number, y: number, z: number): [number, number] {
  const l = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); x *= l; y *= l; z *= l;
  if (z < 0) { const ox = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), oy = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = ox; y = oy; }
  return [x, y];
}
export const packOct = (x: number, y: number) => Math.round((x * 0.5 + 0.5) * 4095) * 4096 + Math.round((y * 0.5 + 0.5) * 4095);
export const packNormal = (x: number, y: number, z: number) => { const o = oct(x, y, z); return packOct(o[0], o[1]); };
export function unOct(x: number, y: number, o: Float32Array, i: number) {
  let z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) { const ox = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), oy = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = ox; y = oy; }
  const l = 1 / Math.hypot(x, y, z); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l;
}

export class BodyGPU {
  readonly asset: BodyAsset;
  readonly rigs: Rig[];
  readonly tex: THREE.DataArrayTexture;
  /** The same differences between bodies as an even field in the air around them, which cloth reads by where it hangs and not by the skin beneath: a hem that is a smooth line on one man is one on all. */
  readonly field: THREE.Data3DTexture;
  readonly n: number;
  /** first layer of each group */
  readonly L: { body: number; delta: number; face: number; expr: number; grip: number };
  /** CPU copies for building armour and for hit tests: per body, xyz */
  readonly pos: Float32Array[] = [];
  readonly nrm: Float32Array[] = [];
  readonly ident: Uint8Array;
  readonly skinIndex: Uint8Array; readonly skinWeight: Uint8Array;
  readonly index: Uint16Array[];
  readonly attrs: Record<string, THREE.BufferAttribute>;
  /** hip and knee and ankle landmarks used by skirts, eyes and head centre, per body */
  readonly uJoints: { value: THREE.Vector4[] };

  constructor(a: BodyAsset) {
    this.asset = a; this.n = a.verts;
    const n = a.verts, H = Math.ceil(n / TW), nb = a.bodies.length, nf = a.faces.length, ne = a.expressions.length;
    this.rigs = a.bodies.map((_, i) => new Rig(a, i));
    this.L = { body: 0, delta: nb, face: nb * 2, expr: nb * 2 + nf, grip: nb * 2 + nf + ne };
    const FD = new Uint16Array(FN[0] * FN[1] * FN[2] * nb * 4);
    const layers = nb * 3 + nf + ne, data = new Float32Array(TW * H * 4 * layers), stride = TW * H * 4;
    const O = a.origin, S = a.posScale, D = a.deltaScale;
    for (let b = 0; b < nb; b++) {
      const p = a.buf(`body.${a.bodies[b].name}.pos`) as Int16Array, q = a.buf(`body.${a.bodies[b].name}.nrm`) as Int16Array;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const o = b * stride + i * 4;
        for (let c = 0; c < 3; c++) data[o + c] = P[i * 3 + c] = p[i * 3 + c] * S + O[c];
        const x = q[i * 2] / 32767, y = q[i * 2 + 1] / 32767;
        data[o + 3] = packOct(x, y); unOct(x, y, N, i * 3);
      }
      this.pos.push(P); this.nrm.push(N);
    }
    this.index = [0, 1, 2, 3].map((l) => a.buf(`index${l}`) as Uint16Array);
    this.ident = Uint8Array.from(a.buf('ident') as Uint8Array);
    this.skinIndex = a.buf('skinIndex') as Uint8Array; this.skinWeight = a.buf('skinWeight') as Uint8Array;
    // Smoothed difference between bodies: armour cut for one man fits another through this field
    const adj = this.neighbours();
    for (let b = 0; b < nb; b++) {
      let d = new Float32Array(n * 3), e = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) d[i] = this.pos[b][i] - this.pos[0][i];
      if (b) for (let it = 0; it < (/wom|fem/.test(a.bodies[b].name) ? 34 : 8); it++) {
        for (let i = 0; i < n; i++) {
          const s = adj.start[i], t = adj.start[i + 1]; let x = d[i * 3], y = d[i * 3 + 1], z = d[i * 3 + 2], w = 1;
          for (let k = s; k < t; k++) { const j = adj.list[k] * 3; x += d[j]; y += d[j + 1]; z += d[j + 2]; w++; }
          e[i * 3] = x / w; e[i * 3 + 1] = y / w; e[i * 3 + 2] = z / w;
        }
        const t = d; d = e; e = t;
      }
      if (b) this.spread(d, FD, b);
      const o = (this.L.delta + b) * stride;
      for (let i = 0; i < n; i++) { data[o + i * 4] = d[i * 3]; data[o + i * 4 + 1] = d[i * 3 + 1]; data[o + i * 4 + 2] = d[i * 3 + 2]; }
    }
    const hid = a.buf('head.ids') as Uint16Array;
    a.faces.forEach((f, k) => {
      const p = a.buf(`face.${f}.pos`) as Int16Array, q = a.buf(`face.${f}.nrm`) as Int16Array, o = (this.L.face + k) * stride;
      for (let i = 0; i < hid.length; i++) { const v = o + hid[i] * 4; for (let c = 0; c < 3; c++) data[v + c] = p[i * 3 + c] * D; data[v + 3] = packOct(q[i * 2] / 32767, q[i * 2 + 1] / 32767); }
    });
    a.expressions.forEach((f, k) => {
      const p = a.buf(`expr.${f}.pos`) as Int16Array, o = (this.L.expr + k) * stride;
      for (let i = 0; i < hid.length; i++) for (let c = 0; c < 3; c++) data[o + hid[i] * 4 + c] = p[i * 3 + c] * D;
    });
    const gid = a.buf('grip.ids') as Uint16Array;
    for (let b = 0; b < nb; b++) {
      const p = a.buf(`grip.${a.bodies[b].name}.pos`) as Int16Array, q = a.buf(`grip.${a.bodies[b].name}.nrm`) as Int16Array, o = (this.L.grip + b) * stride;
      // start from the open hand so vertices outside the fist do not move
      data.copyWithin(o, b * stride, (b + 1) * stride);
      for (let i = 0; i < gid.length; i++) { const v = o + gid[i] * 4; for (let c = 0; c < 3; c++) data[v + c] += p[i * 3 + c] * S; data[v + 3] = packOct(q[i * 2] / 32767, q[i * 2 + 1] / 32767); }
    }
    this.tex = new THREE.DataArrayTexture(data, TW, H, layers);
    this.tex.format = THREE.RGBAFormat; this.tex.type = THREE.FloatType; this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.needsUpdate = true;

    this.field = new THREE.Data3DTexture(FD, FN[0], FN[1], FN[2] * nb); this.field.format = THREE.RGBAFormat; this.field.type = THREE.HalfFloatType; this.field.minFilter = this.field.magFilter = THREE.LinearFilter; this.field.needsUpdate = true;

    this.packInterior(adj);
    const at = (arr: THREE.TypedArray, k: number, norm: boolean) => new THREE.BufferAttribute(arr, k, norm);
    this.attrs = {
      skinIndex: at(this.skinIndex, 4, false), skinWeight: at(this.skinWeight, 4, true), ident: at(this.ident, 4, false),
      paintA: at(a.buf('paintA') as Uint8Array, 4, true), paintB: at(a.buf('paintB') as Uint8Array, 4, true), uv: at(a.buf('uv') as Int16Array, 2, true),
    };
    this.attrs.skinIndex.gpuType = this.attrs.ident.gpuType = THREE.IntType;
    // rows of six bodies: hip(L), knee(L), ankle(L), eye(L)+radius, skull centre
    const J: THREE.Vector4[] = [];
    for (const [k, g] of [B.thighL, B.calfL, B.footL].entries()) { void g; for (const r of this.rigs) J.push(new THREE.Vector4(r.joint[g * 3], r.joint[g * 3 + 1], r.joint[g * 3 + 2], k)); }
    for (const r of this.rigs) J.push(new THREE.Vector4(r.eye[0][0], r.eye[0][1], r.eye[0][2], r.eye[0][3]));
    this.uJoints = { value: J };
  }

  /** Scatter the differences at the skin into the lattice, then let them run out into the empty part. */
  private spread(d: Float32Array, out: Uint16Array, b: number) {
    const [X, Y, Z] = FN, P = this.pos[0], m = X * Y * Z, w = new Float32Array(m), a = new Float32Array(m * 3), id = this.ident, R = 2;
    for (let i = 0; i < this.n; i++) {
      if (id[i * 4 + 2]) continue; const x = (P[i * 3] - FO[0]) / FS, y = (P[i * 3 + 1] - FO[1]) / FS, z = (P[i * 3 + 2] - FO[2]) / FS, x0 = Math.round(x), y0 = Math.round(y), z0 = Math.round(z);
      for (let k = Math.max(0, z0 - R); k <= Math.min(Z - 1, z0 + R); k++) for (let j = Math.max(0, y0 - R); j <= Math.min(Y - 1, y0 + R); j++) for (let h = Math.max(0, x0 - R); h <= Math.min(X - 1, x0 + R); h++) { const q = Math.exp(-((h - x) ** 2 + (j - y) ** 2 + (k - z) ** 2) * 1.5), e = h + X * (j + Y * k); w[e] += q; for (let c = 0; c < 3; c++) a[e * 3 + c] += q * d[i * 3 + c]; }
    }
    let todo: number[] = []; for (let e = 0; e < m; e++) if (w[e] > 0.02) { for (let c = 0; c < 3; c++) a[e * 3 + c] /= w[e]; w[e] = 1; } else { w[e] = 0; todo.push(e); }
    while (todo.length) { const left: number[] = [], got: number[] = []; for (const e of todo) { const h = e % X, j = ((e / X) | 0) % Y, k = (e / (X * Y)) | 0; let n = 0, s0 = 0, s1 = 0, s2 = 0; for (const [q, ok] of [[e - 1, h > 0], [e + 1, h < X - 1], [e - X, j > 0], [e + X, j < Y - 1], [e - X * Y, k > 0], [e + X * Y, k < Z - 1]] as [number, boolean][]) if (ok && w[q] === 1) { n++; s0 += a[q * 3]; s1 += a[q * 3 + 1]; s2 += a[q * 3 + 2]; } if (n) { a[e * 3] = s0 / n; a[e * 3 + 1] = s1 / n; a[e * 3 + 2] = s2 / n; got.push(e); } else left.push(e); } if (!got.length) break; for (const e of got) w[e] = 1; todo = left; }
    for (let e = 0; e < m; e++) for (let c = 0; c < 3; c++) out[(b * m + e) * 4 + c] = THREE.DataUtils.toHalfFloat(a[e * 3 + c]);
  }
  neighbours() {
    const n = this.n, ix = this.index[0], cnt = new Uint32Array(n + 1);
    for (let i = 0; i < ix.length; i++) cnt[ix[i] + 1] += 2;
    for (let i = 0; i < n; i++) cnt[i + 1] += cnt[i];
    const list = new Uint16Array(ix.length * 2), at = cnt.slice();
    for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const v = ix[t + k]; list[at[v]++] = ix[t + ((k + 1) % 3)]; list[at[v]++] = ix[t + ((k + 2) % 3)]; }
    return { start: cnt, list };
  }

  /** ident.z becomes kind + 8 * depth inside its zone (0..31), so skin under armour can sink without tearing at the edge. */
  private packInterior(adj: { start: Uint32Array; list: Uint16Array }) {
    const n = this.n, id = this.ident, P = this.pos[0], edge: number[][] = Array.from({ length: 32 }, () => []);
    for (let i = 0; i < n; i++) {
      if (id[i * 4 + 2]) continue;
      for (let k = adj.start[i]; k < adj.start[i + 1]; k++) if (id[adj.list[k] * 4 + 3] !== id[i * 4 + 3]) { edge[id[i * 4 + 3]].push(i); break; }
    }
    for (let i = 0; i < n; i++) {
      if (id[i * 4 + 2]) continue;
      let m = 1; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      for (const e of edge[id[i * 4 + 3]]) { const dx = P[e * 3] - x, dy = P[e * 3 + 1] - y, dz = P[e * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; }
      id[i * 4 + 2] = Math.min(31, Math.round(Math.sqrt(m) / 0.045 * 31)) * 8;
    }
  }
  /** Instanced geometry over a level of detail; every caller gets its own instance attribute. */
  geometry(lod: number, index?: Uint16Array): THREE.InstancedBufferGeometry {
    const g = new THREE.InstancedBufferGeometry();
    for (const k in this.attrs) g.setAttribute(k, this.attrs[k]);
    g.setIndex(new THREE.BufferAttribute(index ?? this.index[lod], 1));
    return g;
  }
}
void NB;
