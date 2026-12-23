// Small, allocation free maths used in the hot loops (poses, physics, crowds).
// Quaternions are xyzw. Array forms take (array, offset) pairs so thousands of bones can live in one buffer.

export type NumArr = Float32Array | Float64Array | number[];

export const PI = Math.PI;
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, x: number) => sat((x - a) / (b - a));
export const remap = (x: number, a: number, b: number, c: number, d: number) => c + (d - c) * sat((x - a) / (b - a));
export const smooth = (t: number) => { t = sat(t); return t * t * (3 - 2 * t); };
export const smoother = (t: number) => { t = sat(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const smoothstep = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
export const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Frame-rate independent approach factor. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const approach = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const moveTo = (a: number, b: number, step: number) => (a < b ? Math.min(a + step, b) : Math.max(a - step, b));
export const wrapAngle = (a: number) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const angleLerp = (a: number, b: number, t: number) => a + wrapAngle(b - a) * t;
export const hypot2 = (x: number, y: number) => Math.sqrt(x * x + y * y);

// Easing used by combat keyframes
export const easeIn = (t: number) => t * t;
export const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
export const easeInCubic = (t: number) => t * t * t;
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeOutBack = (t: number) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

// ------------------------------------------------------------------------------------------
// Random numbers
// ------------------------------------------------------------------------------------------
export class Rng {
  s: number;
  constructor(seed = 1) { this.s = (seed >>> 0) || 1; }
  /** Mulberry32 */
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p: number) { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(TAU * this.next()); }
  weighted<T>(items: readonly (readonly [T, number])[]): T {
    let t = 0;
    for (const i of items) t += i[1];
    let r = this.next() * t;
    for (const i of items) { r -= i[1]; if (r <= 0) return i[0]; }
    return items[items.length - 1][0];
  }
  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  fork(salt = 0) { return new Rng((Math.floor(this.next() * 4294967296) ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0); }
}
/** Cheap shared randomness for effects where determinism does not matter. */
export const rnd = new Rng((Math.random() * 0xffffffff) >>> 0);
export const hash1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return s - Math.floor(s); };
export const hash2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return s - Math.floor(s); };
export const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ------------------------------------------------------------------------------------------
// Noise
// ------------------------------------------------------------------------------------------
const PERM = new Uint8Array(512);
{
  const r = new Rng(1184); // the traditional date of the fall of Troy, BC
  const p = Array.from({ length: 256 }, (_, i) => i);
  r.shuffle(p);
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}
const G2X = new Float32Array(16), G2Y = new Float32Array(16);
for (let i = 0; i < 16; i++) { G2X[i] = Math.cos((i / 16) * TAU); G2Y[i] = Math.sin((i / 16) * TAU); }

/** Gradient noise, roughly -1..1 */
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const X = xi & 255, Y = yi & 255;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = PERM[PERM[X] + Y] & 15, b = PERM[PERM[X + 1] + Y] & 15, c = PERM[PERM[X] + Y + 1] & 15, d = PERM[PERM[X + 1] + Y + 1] & 15;
  const n0 = G2X[a] * xf + G2Y[a] * yf, n1 = G2X[b] * (xf - 1) + G2Y[b] * yf;
  const n2 = G2X[c] * xf + G2Y[c] * (yf - 1), n3 = G2X[d] * (xf - 1) + G2Y[d] * (yf - 1);
  return (lerp(lerp(n0, n1, u), lerp(n2, n3, u), v)) * 1.55;
}
export function fbm2(x: number, y: number, oct = 5, gain = 0.5, lac = 2.03): number {
  let s = 0, a = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x, y); n += a; a *= gain; const t = x * lac * 0.8 - y * lac * 0.6; y = x * lac * 0.6 + y * lac * 0.8 + 17.3; x = t + 9.1; }
  return s / n;
}
export function ridged2(x: number, y: number, oct = 5, gain = 0.5, lac = 2.1): number {
  let s = 0, a = 1, n = 0, w = 1;
  for (let i = 0; i < oct; i++) { let v = 1 - Math.abs(noise2(x, y)); v *= v * w; w = sat(v * 2); s += a * v; n += a; a *= gain; x = x * lac + 31.4; y = y * lac + 11.7; }
  return s / n;
}

// ------------------------------------------------------------------------------------------
// Quaternions in arrays
// ------------------------------------------------------------------------------------------
export function qMul(o: NumArr, oi: number, a: NumArr, ai: number, b: NumArr, bi: number) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** o = conj(a) * b */
export function qMulConjA(o: NumArr, oi: number, a: NumArr, ai: number, b: NumArr, bi: number) {
  const ax = -a[ai], ay = -a[ai + 1], az = -a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
/** o = a * conj(b) */
export function qMulConjB(o: NumArr, oi: number, a: NumArr, ai: number, b: NumArr, bi: number) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = -b[bi], by = -b[bi + 1], bz = -b[bi + 2], bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
export function qNormalize(q: NumArr, i: number) {
  const l = 1 / Math.sqrt(q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2] + q[i + 3] * q[i + 3] || 1);
  q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l;
}
/** Normalised lerp along the short arc: indistinguishable from slerp at the small angles animation uses. */
export function qNlerp(o: NumArr, oi: number, a: NumArr, ai: number, b: NumArr, bi: number, t: number) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3];
  let bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  const s = ax * bx + ay * by + az * bz + aw * bw < 0 ? -t : t, r = 1 - t;
  bx = ax * r + bx * s; by = ay * r + by * s; bz = az * r + bz * s; bw = aw * r + bw * s;
  const l = 1 / Math.sqrt(bx * bx + by * by + bz * bz + bw * bw || 1);
  o[oi] = bx * l; o[oi + 1] = by * l; o[oi + 2] = bz * l; o[oi + 3] = bw * l;
}
export function qSlerp(o: NumArr, oi: number, a: NumArr, ai: number, b: NumArr, bi: number, t: number) {
  let d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3];
  const sg = d < 0 ? -1 : 1; d *= sg;
  if (d > 0.9995) return qNlerp(o, oi, a, ai, b, bi, t);
  const th = Math.acos(d), s = 1 / Math.sin(th), wa = Math.sin((1 - t) * th) * s, wb = Math.sin(t * th) * s * sg;
  o[oi] = a[ai] * wa + b[bi] * wb; o[oi + 1] = a[ai + 1] * wa + b[bi + 1] * wb; o[oi + 2] = a[ai + 2] * wa + b[bi + 2] * wb; o[oi + 3] = a[ai + 3] * wa + b[bi + 3] * wb;
}
/** Rotate vector v by quaternion q */
export function qRot(o: NumArr, oi: number, q: NumArr, qi: number, x: number, y: number, z: number) {
  const qx = q[qi], qy = q[qi + 1], qz = q[qi + 2], qw = q[qi + 3];
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  o[oi] = x + qw * tx + qy * tz - qz * ty;
  o[oi + 1] = y + qw * ty + qz * tx - qx * tz;
  o[oi + 2] = z + qw * tz + qx * ty - qy * tx;
}
/** Rotate v by the inverse of q */
export function qRotInv(o: NumArr, oi: number, q: NumArr, qi: number, x: number, y: number, z: number) {
  const qx = -q[qi], qy = -q[qi + 1], qz = -q[qi + 2], qw = q[qi + 3];
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  o[oi] = x + qw * tx + qy * tz - qz * ty;
  o[oi + 1] = y + qw * ty + qz * tx - qx * tz;
  o[oi + 2] = z + qw * tz + qx * ty - qy * tx;
}
export function qAxis(o: NumArr, oi: number, x: number, y: number, z: number, ang: number) {
  const s = Math.sin(ang / 2);
  o[oi] = x * s; o[oi + 1] = y * s; o[oi + 2] = z * s; o[oi + 3] = Math.cos(ang / 2);
}
/** Yaw, then pitch, then roll (intrinsic YXZ): yaw + turns left, pitch + leans forward, roll + tilts to the character's right. */
export function qEuler(o: NumArr, oi: number, pitch: number, yaw: number, roll: number) {
  const cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2), cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cz = Math.cos(roll / 2), sz = Math.sin(roll / 2);
  o[oi] = sx * cy * cz + cx * sy * sz;
  o[oi + 1] = cx * sy * cz - sx * cy * sz;
  o[oi + 2] = cx * cy * sz - sx * sy * cz;
  o[oi + 3] = cx * cy * cz + sx * sy * sz;
}
/** Shortest rotation taking unit a to unit b */
export function qFromTo(o: NumArr, oi: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  const d = ax * bx + ay * by + az * bz;
  if (d < -0.999999) {
    let x = 0, y = -az, z = ay; // cross with x axis
    let l = x * x + y * y + z * z;
    if (l < 1e-6) { x = az; y = 0; z = -ax; l = x * x + z * z; }
    l = 1 / Math.sqrt(l);
    o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = 0;
    return;
  }
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, w = 1 + d;
  const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
  o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l;
}
/** Quaternion from an orthonormal basis given as columns x, y, z */
export function qFromBasis(o: NumArr, oi: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number) {
  const tr = xx + yy + zz;
  let x, y, z, w;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); w = 0.25 / s; x = (yz - zy) * s; y = (zx - xz) * s; z = (xy - yx) * s; }
  else if (xx > yy && xx > zz) { const s = 2 * Math.sqrt(1 + xx - yy - zz); w = (yz - zy) / s; x = 0.25 * s; y = (yx + xy) / s; z = (zx + xz) / s; }
  else if (yy > zz) { const s = 2 * Math.sqrt(1 + yy - xx - zz); w = (zx - xz) / s; x = (yx + xy) / s; y = 0.25 * s; z = (zy + yz) / s; }
  else { const s = 2 * Math.sqrt(1 + zz - xx - yy); w = (xy - yx) / s; x = (zx + xz) / s; y = (zy + yz) / s; z = 0.25 * s; }
  o[oi] = x; o[oi + 1] = y; o[oi + 2] = z; o[oi + 3] = w;
}
/** Rotation vector of q: axis times angle */
export function qLog(o: NumArr, oi: number, q: NumArr, qi: number) {
  const s = q[qi + 3] < 0 ? -1 : 1, x = q[qi] * s, y = q[qi + 1] * s, z = q[qi + 2] * s, w = q[qi + 3] * s;
  const l = Math.sqrt(x * x + y * y + z * z);
  const k = l < 1e-6 ? 2 : (2 * Math.atan2(l, w)) / l;
  o[oi] = x * k; o[oi + 1] = y * k; o[oi + 2] = z * k;
}
export function qExp(o: NumArr, oi: number, x: number, y: number, z: number) {
  const a = Math.sqrt(x * x + y * y + z * z);
  if (a < 1e-7) { o[oi] = x / 2; o[oi + 1] = y / 2; o[oi + 2] = z / 2; o[oi + 3] = 1; return; }
  const s = Math.sin(a / 2) / a;
  o[oi] = x * s; o[oi + 1] = y * s; o[oi + 2] = z * s; o[oi + 3] = Math.cos(a / 2);
}

// ------------------------------------------------------------------------------------------
// Springs
// ------------------------------------------------------------------------------------------
/** Critically damped spring on a scalar, exact for any time step. */
export class Spring {
  x: number; v = 0;
  constructor(x = 0) { this.x = x; }
  to(target: number, omega: number, dt: number): number {
    const e = Math.exp(-omega * dt), d = this.x - target, t = (this.v + omega * d) * dt;
    this.v = (this.v - omega * t) * e;
    this.x = target + (d + t) * e;
    return this.x;
  }
  set(x: number) { this.x = x; this.v = 0; }
}
/** Under-damped spring for things that should wobble: crests, impacts, cameras. */
export class Wobble {
  x = 0; v = 0;
  freq: number; zeta: number;
  constructor(freq = 8, zeta = 0.35) { this.freq = freq; this.zeta = zeta; }
  step(target: number, dt: number): number {
    const w = this.freq * TAU, n = Math.max(1, Math.ceil(dt * this.freq * 8)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (w * w * (target - this.x) - 2 * this.zeta * w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}
/** Three dimensional critically damped spring over arrays. */
export function spring3(x: NumArr, xi: number, v: NumArr, vi: number, tx: number, ty: number, tz: number, omega: number, dt: number) {
  const e = Math.exp(-omega * dt);
  for (let k = 0; k < 3; k++) {
    const tg = k === 0 ? tx : k === 1 ? ty : tz, d = x[xi + k] - tg, t = (v[vi + k] + omega * d) * dt;
    v[vi + k] = (v[vi + k] - omega * t) * e;
    x[xi + k] = tg + (d + t) * e;
  }
}
/** Catmull-Rom through keyed values with uneven times. */
export function hermite(p0: number, m0: number, p1: number, m1: number, t: number, h: number) {
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * m1;
}

// ------------------------------------------------------------------------------------------
// Geometry queries
// ------------------------------------------------------------------------------------------
export interface SegHit { d2: number; s: number; t: number }
const _sh: SegHit = { d2: 0, s: 0, t: 0 };
/** Closest points between segments p1q1 and p2q2. Returned object is reused. */
export function segSeg(
  p1x: number, p1y: number, p1z: number, q1x: number, q1y: number, q1z: number,
  p2x: number, p2y: number, p2z: number, q2x: number, q2y: number, q2z: number): SegHit {
  const d1x = q1x - p1x, d1y = q1y - p1y, d1z = q1z - p1z, d2x = q2x - p2x, d2y = q2y - p2y, d2z = q2z - p2z;
  const rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
  let s = 0, t = 0;
  if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
  else if (a <= 1e-9) { t = sat(f / e); }
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-9) { s = sat(-c / a); }
    else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
      s = den > 1e-9 ? sat((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = sat(-c / a); } else if (t > 1) { t = 1; s = sat((b - c) / a); }
    }
  }
  const x = rx + d1x * s - d2x * t, y = ry + d1y * s - d2y * t, z = rz + d1z * s - d2z * t;
  _sh.d2 = x * x + y * y + z * z; _sh.s = s; _sh.t = t;
  return _sh;
}
export function ptSeg(px: number, py: number, pz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz;
  return l < 1e-12 ? 0 : sat(((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l);
}
