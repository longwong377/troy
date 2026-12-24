// Bones, forward kinematics and skin matrices. No rendering here: tests and crowds bake through this too.
import { qMul, qMulConjB, qNormalize, qRot } from '../core/math.ts';
import type { BodyAsset } from '../core/assets.ts';

export const NB = 26;
export const B = {
  pelvis: 0, spine1: 1, spine2: 2, spine3: 3, neck: 4, head: 5,
  clavL: 6, uarmL: 7, uarmRollL: 8, farmL: 9, farmRollL: 10, handL: 11,
  clavR: 12, uarmR: 13, uarmRollR: 14, farmR: 15, farmRollR: 16, handR: 17,
  thighL: 18, calfL: 19, footL: 20, toeL: 21, thighR: 22, calfR: 23, footR: 24, toeR: 25,
  /** things held; not part of the skeleton but skinned the same way */
  weapon: 26, shield: 27,
} as const;
export const PARENT = Int8Array.from([-1, 0, 1, 2, 3, 4, 3, 6, 7, 7, 9, 9, 3, 12, 13, 13, 15, 15, 0, 18, 19, 20, 0, 22, 23, 24]);

/** Body segments that can be parted from one another, and the bones each owns. */
export const SEG = { chest: 0, hips: 1, head: 2, uarmL: 3, farmL: 4, uarmR: 5, farmR: 6, thighL: 7, shinL: 8, thighR: 9, shinR: 10 } as const;
export const NSEG = 11;
export const ALL_SEGS = (1 << NSEG) - 1;
export const BONE_SEG = Int8Array.from([1, 1, 0, 0, 0, 2, 0, 3, 3, 4, 4, 4, 0, 5, 5, 6, 6, 6, 7, 8, 8, 8, 9, 10, 10, 10]);
/** segment -> the segment it hangs from (chest is the root) */
export const SEG_PARENT = Int8Array.from([-1, 0, 0, 0, 3, 0, 5, 1, 7, 1, 9]);
export function segSubtree(seg: number): number {
  let m = 1 << seg;
  for (let k = 0; k < 3; k++) for (let s = 0; s < NSEG; s++) if (SEG_PARENT[s] >= 0 && m & (1 << SEG_PARENT[s])) m |= 1 << s;
  return m;
}

/** Bone lengths and landmarks of one body type. */
export class Rig {
  readonly name: string; readonly id: number;
  readonly joint = new Float32Array(NB * 3);
  readonly off = new Float32Array(NB * 3);
  readonly height: number;
  /** limb lengths, [left, right] are symmetric */
  readonly uarm: number; readonly farm: number; readonly thigh: number; readonly calf: number;
  /** centre of the closed fist, its axis (towards the thumb) and forward (wrist to knuckles), relative to the hand joint: [L, R] */
  readonly grip: Float32Array[];
  /** ankle height above the sole */
  readonly ankle: number; readonly hipY: number;
  readonly eye: number[][];
  constructor(a: BodyAsset, i: number) {
    const b = a.bodies[i];
    this.id = i; this.name = b.name; this.eye = b.eyes;
    for (let k = 0; k < NB; k++) for (let c = 0; c < 3; c++) {
      this.joint[k * 3 + c] = b.joints[k][c];
      this.off[k * 3 + c] = b.joints[k][c] - (PARENT[k] >= 0 ? b.joints[PARENT[k]][c] : 0);
    }
    const d = (p: number, q: number) => Math.hypot(b.joints[p][0] - b.joints[q][0], b.joints[p][1] - b.joints[q][1], b.joints[p][2] - b.joints[q][2]);
    this.uarm = d(B.uarmL, B.farmL); this.farm = d(B.farmL, B.handL); this.thigh = d(B.thighL, B.calfL); this.calf = d(B.calfL, B.footL);
    this.ankle = b.joints[B.footL][1]; this.hipY = b.joints[B.thighL][1];
    this.grip = b.grips.map((g, s) => { const h = b.joints[s ? B.handR : B.handL]; return Float32Array.from([g[0] - h[0], g[1] - h[1], g[2] - h[2], g[3], g[4], g[5], g[6], g[7], g[8]]); });
    this.height = b.eyes[0][1] + 0.112;
  }
}

/** Local rotations plus pelvis position in character space (feet at the origin, facing +z). */
export class Pose {
  rot = new Float32Array(NB * 4);
  pos = new Float32Array(3);
  constructor() { this.identity(); }
  identity() { this.rot.fill(0); for (let i = 0; i < NB; i++) this.rot[i * 4 + 3] = 1; return this; }
  copy(p: Pose) { this.rot.set(p.rot); this.pos.set(p.pos); return this; }
}

/** Local -> global. `root` is an optional world transform: [x, y, z, qx, qy, qz, qw]. */
export function fk(rig: Rig, rot: Float32Array, pos: Float32Array, G: Float32Array, P: Float32Array) {
  G[0] = rot[0]; G[1] = rot[1]; G[2] = rot[2]; G[3] = rot[3];
  P[0] = pos[0]; P[1] = pos[1]; P[2] = pos[2];
  const o = rig.off;
  for (let b = 1; b < NB; b++) {
    const p = PARENT[b];
    qMul(G, b * 4, G, p * 4, rot, b * 4);
    qRot(P, b * 3, G, p * 4, o[b * 3], o[b * 3 + 1], o[b * 3 + 2]);
    P[b * 3] += P[p * 3]; P[b * 3 + 1] += P[p * 3 + 1]; P[b * 3 + 2] += P[p * 3 + 2];
  }
}

const _t = new Float32Array(4), _q = new Float32Array(4), _s = new Float32Array(4);
/** Twist of q about unit axis a, raised to a power. */
function twistPow(o: Float32Array, q: Float32Array, qi: number, ax: number, ay: number, az: number, k: number) {
  let d = q[qi] * ax + q[qi + 1] * ay + q[qi + 2] * az, w = q[qi + 3];
  if (w < 0) { d = -d; w = -w; }
  const h = Math.atan2(d, w) * k, s = Math.sin(h);
  o[0] = ax * s; o[1] = ay * s; o[2] = az * s; o[3] = Math.cos(h);
}
function row(o: Float32Array, i: number, q: Float32Array, qi: number, px: number, py: number, pz: number, jx: number, jy: number, jz: number, sc: number) {
  const x = q[qi], y = q[qi + 1], z = q[qi + 2], w = q[qi + 3];
  const a = (1 - 2 * (y * y + z * z)) * sc, b = 2 * (x * y - w * z) * sc, c = 2 * (x * z + w * y) * sc, d = 2 * (x * y + w * z) * sc, e = (1 - 2 * (x * x + z * z)) * sc, f = 2 * (y * z - w * x) * sc, g = 2 * (x * z - w * y) * sc, h = 2 * (y * z + w * x) * sc, k = (1 - 2 * (x * x + y * y)) * sc;
  o[i] = a; o[i + 1] = b; o[i + 2] = c; o[i + 3] = px - (a * jx + b * jy + c * jz);
  o[i + 4] = d; o[i + 5] = e; o[i + 6] = f; o[i + 7] = py - (d * jx + e * jy + f * jz);
  o[i + 8] = g; o[i + 9] = h; o[i + 10] = k; o[i + 11] = pz - (g * jx + h * jy + k * jz);
}

/** Skin matrices (rows, bind space to world) for the 26 bones. Twist is spread along the arms the way skin does it. */
export function skin(rig: Rig, rot: Float32Array, G: Float32Array, P: Float32Array, out: Float32Array, o: number, scale = 1) {
  const J = rig.joint;
  for (let b = 0; b < NB; b++) {
    let q = G, qi = b * 4;
    if (b === B.uarmL || b === B.uarmR || b === B.uarmRollL || b === B.uarmRollR) {
      const u = b === B.uarmL || b === B.uarmRollL ? B.uarmL : B.uarmR, f = u + 2, l = 1 / rig.uarm;
      // remove part of the twist near the shoulder
      twistPow(_t, rot, u * 4, (J[f * 3] - J[u * 3]) * l, (J[f * 3 + 1] - J[u * 3 + 1]) * l, (J[f * 3 + 2] - J[u * 3 + 2]) * l, b === u ? 0.68 : 0.12);
      qMulConjB(_q, 0, G, u * 4, _t, 0); q = _q; qi = 0;
    } else if (b === B.farmL || b === B.farmR || b === B.farmRollL || b === B.farmRollR) {
      const f = b === B.farmL || b === B.farmRollL ? B.farmL : B.farmR, h = f + 2, l = 1 / rig.farm;
      twistPow(_t, rot, h * 4, (J[h * 3] - J[f * 3]) * l, (J[h * 3 + 1] - J[f * 3 + 1]) * l, (J[h * 3 + 2] - J[f * 3 + 2]) * l, b === f ? 0.08 : 0.62);
      qMul(_q, 0, G, f * 4, _t, 0); q = _q; qi = 0;
    }
    row(out, o + b * 12, q, qi, P[b * 3], P[b * 3 + 1], P[b * 3 + 2], J[b * 3], J[b * 3 + 1], J[b * 3 + 2], scale);
  }
}
/** Rigid matrix for something held or worn loose: rotation q, position p, no bind offset. */
export function rigidRow(out: Float32Array, o: number, q: Float32Array, qi: number, x: number, y: number, z: number, scale = 1) { row(out, o, q, qi, x, y, z, 0, 0, 0, scale); }

/** Apply a world transform (yaw and translation, then scale) to global joints in place. */
export function toWorld(G: Float32Array, P: Float32Array, x: number, y: number, z: number, qy: Float32Array, scale: number) {
  for (let b = 0; b < NB; b++) {
    _s[0] = G[b * 4]; _s[1] = G[b * 4 + 1]; _s[2] = G[b * 4 + 2]; _s[3] = G[b * 4 + 3];
    qMul(G, b * 4, qy, 0, _s, 0);
    qRot(P, b * 3, qy, 0, P[b * 3] * scale, P[b * 3 + 1] * scale, P[b * 3 + 2] * scale);
    P[b * 3] += x; P[b * 3 + 1] += y; P[b * 3 + 2] += z;
  }
}

/** Two bone limb solver working on global rotations. Moves `end` (hand or ankle) to t, bending towards the pole. */
export function limbIK(rig: Rig, G: Float32Array, P: Float32Array, up: number, low: number, end: number, tx: number, ty: number, tz: number, px: number, py: number, pz: number, stretch = 0.995) {
  const l1 = up === B.thighL || up === B.thighR ? rig.thigh : rig.uarm, l2 = up === B.thighL || up === B.thighR ? rig.calf : rig.farm;
  const ax = P[up * 3], ay = P[up * 3 + 1], az = P[up * 3 + 2];
  let dx = tx - ax, dy = ty - ay, dz = tz - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
  dx /= d; dy /= d; dz /= d;
  const max = (l1 + l2) * stretch, min = up === B.thighL || up === B.thighR ? Math.abs(l1 - l2) * 1.05 + 0.02 : Math.sqrt(l1 * l1 + l2 * l2 - 1.60 * l1 * l2); // an elbow shuts to about 143 degrees, and there is flesh in the way
  d = d > max ? max : d < min ? min : d;
  // pole made perpendicular to the reach
  const k = px * dx + py * dy + pz * dz; px -= dx * k; py -= dy * k; pz -= dz * k;
  let pl = Math.sqrt(px * px + py * py + pz * pz);
  if (pl < 1e-5) { px = 0; py = 0; pz = 1; const k2 = dz; px -= dx * k2; py -= dy * k2; pz -= dz * k2; pl = Math.sqrt(px * px + py * py + pz * pz) || 1; }
  px /= pl; py /= pl; pz /= pl;
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
  const kx = ax + (dx * c + px * s) * l1, ky = ay + (dy * c + py * s) * l1, kz = az + (dz * c + pz * s) * l1;
  const ex = ax + dx * d, ey = ay + dy * d, ez = az + dz * d;
  aim(rig, G, P, up, low, kx, ky, kz, px, py, pz);
  P[low * 3] = kx; P[low * 3 + 1] = ky; P[low * 3 + 2] = kz;
  aim(rig, G, P, low, end, ex, ey, ez, px, py, pz);
  P[end * 3] = ex; P[end * 3 + 1] = ey; P[end * 3 + 2] = ez;
}

/** Hinge axes in bind space, one per limb, so elbows and knees fold the way they should. */
const _a = new Float32Array(3);
export function aim(rig: Rig, G: Float32Array, P: Float32Array, b: number, child: number, x: number, y: number, z: number, px: number, py: number, pz: number) {
  // bind frame: bone direction and the direction its joint bends towards (elbow back, knee forward)
  const J = rig.joint, leg = b >= B.thighL;
  let bx = J[child * 3] - J[b * 3], by = J[child * 3 + 1] - J[b * 3 + 1], bz = J[child * 3 + 2] - J[b * 3 + 2];
  let l = 1 / Math.sqrt(bx * bx + by * by + bz * bz); bx *= l; by *= l; bz *= l;
  let ox: number, oy: number, oz: number;
  if (leg) { ox = 0; oy = 0; oz = 1; }
  else { const u = b === B.uarmL || b === B.farmL ? B.uarmL : B.uarmR, f = u + 2, h = u + 4; // elbow points away from the line shoulder-hand
    const sx = J[h * 3] - J[u * 3], sy = J[h * 3 + 1] - J[u * 3 + 1], sz = J[h * 3 + 2] - J[u * 3 + 2], ex = J[f * 3] - J[u * 3], ey = J[f * 3 + 1] - J[u * 3 + 1], ez = J[f * 3 + 2] - J[u * 3 + 2];
    const k = (sx * ex + sy * ey + sz * ez) / (sx * sx + sy * sy + sz * sz); ox = ex - sx * k; oy = ey - sy * k; oz = ez - sz * k; }
  let k = ox * bx + oy * by + oz * bz; ox -= bx * k; oy -= by * k; oz -= bz * k; l = 1 / Math.sqrt(ox * ox + oy * oy + oz * oz); ox *= l; oy *= l; oz *= l;
  let tx = x - P[b * 3], ty = y - P[b * 3 + 1], tz = z - P[b * 3 + 2]; l = 1 / Math.sqrt(tx * tx + ty * ty + tz * tz || 1e-9); tx *= l; ty *= l; tz *= l;
  k = px * tx + py * ty + pz * tz; let qx = px - tx * k, qy = py - ty * k, qz = pz - tz * k; l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz || 1e-9); qx *= l; qy *= l; qz *= l;
  // rotation = [t q t×q] * [b o b×o]^T
  const cx = by * oz - bz * oy, cy = bz * ox - bx * oz, cz = bx * oy - by * ox, dx = ty * qz - tz * qy, dy = tz * qx - tx * qz, dz = tx * qy - ty * qx;
  const m00 = tx * bx + qx * ox + dx * cx, m01 = tx * by + qx * oy + dx * cy, m02 = tx * bz + qx * oz + dx * cz;
  const m10 = ty * bx + qy * ox + dy * cx, m11 = ty * by + qy * oy + dy * cy, m12 = ty * bz + qy * oz + dy * cz;
  const m20 = tz * bx + qz * ox + dz * cx, m21 = tz * by + qz * oy + dz * cy, m22 = tz * bz + qz * oz + dz * cz;
  const tr = m00 + m11 + m22, i = b * 4;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); G[i + 3] = 0.25 / s; G[i] = (m21 - m12) * s; G[i + 1] = (m02 - m20) * s; G[i + 2] = (m10 - m01) * s; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); G[i + 3] = (m21 - m12) / s; G[i] = 0.25 * s; G[i + 1] = (m01 + m10) / s; G[i + 2] = (m02 + m20) / s; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); G[i + 3] = (m02 - m20) / s; G[i] = (m01 + m10) / s; G[i + 1] = 0.25 * s; G[i + 2] = (m12 + m21) / s; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); G[i + 3] = (m10 - m01) / s; G[i] = (m02 + m20) / s; G[i + 1] = (m12 + m21) / s; G[i + 2] = 0.25 * s; }
  qNormalize(G, i);
  void _a;
}

/** Recompute the global transforms of everything below bone b from local rotations (after b itself was changed globally). */
export function fkBelow(rig: Rig, rot: Float32Array, G: Float32Array, P: Float32Array, b: number, stop = NB) {
  const o = rig.off;
  let mask = 1 << b;
  for (let c = b + 1; c < stop; c++) {
    const p = PARENT[c];
    if (p < 0 || !(mask & (1 << p))) continue;
    mask |= 1 << c;
    qMul(G, c * 4, G, p * 4, rot, c * 4);
    qRot(P, c * 3, G, p * 4, o[c * 3], o[c * 3 + 1], o[c * 3 + 2]);
    P[c * 3] += P[p * 3]; P[c * 3 + 1] += P[p * 3 + 1]; P[c * 3 + 2] += P[p * 3 + 2];
  }
}
/** Local rotation of b from globals. */
export function toLocal(rot: Float32Array, G: Float32Array, b: number) {
  const p = PARENT[b] * 4, i = b * 4;
  const ax = -G[p], ay = -G[p + 1], az = -G[p + 2], aw = G[p + 3], bx = G[i], by = G[i + 1], bz = G[i + 2], bw = G[i + 3];
  rot[i] = aw * bx + ax * bw + ay * bz - az * by; rot[i + 1] = aw * by - ax * bz + ay * bw + az * bx;
  rot[i + 2] = aw * bz + ax * by - ay * bx + az * bw; rot[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
