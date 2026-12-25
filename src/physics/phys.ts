// Rigid bodies by extended position based dynamics: ragdolls, severed parts, dropped arms, and the heaps they make.
// Everything lives in flat arrays; a step is many small substeps with one pass over the constraints in each.
import { clamp, qExp, qFromBasis, qLog, qMul, qMulConjA, qNormalize, qRot, qRotInv, sat, segSeg } from '../core/math.ts';
import { B, BONE_SEG, NB, PARENT, type Rig, SEG_PARENT, toLocal } from '../character/skeleton.ts';

export interface Contact { t: number; nx: number; ny: number; nz: number }
export interface Env {
  /** Deepest overlap of a ball with the world: penetration in t and the way out. */ ball(x: number, y: number, z: number, r: number, out: Contact): boolean;
}
export interface Shape { /** kg */ m: number; /** inverse inertia across and along the axis */ ip: number; ia: number; ax: number; ay: number; az: number; /** contact balls: x y z r, relative to the centre of mass */ pts: Float32Array; mu: number; bounce: number }

const CAP = 1400, MAXC = 9000, G9 = 9.81;
/** Main bone of every segment, chest first. */
export const SEG_BONE = [B.spine3, B.pelvis, B.head, B.uarmL, B.farmL, B.uarmR, B.farmR, B.thighL, B.calfL, B.thighR, B.calfR];
const MASS = [24, 15, 5.2, 2.5, 2.0, 2.5, 2.0, 9, 4.6, 9, 4.6];
/** joint between segment and its parent happens at this bone's joint */
const JOINT_BONE = [-1, B.spine2, B.neck, B.uarmL, B.farmL, B.uarmR, B.farmR, B.thighL, B.calfL, B.thighR, B.calfR];
/** how far each joint gives, about its bend, twist and side axes: lo, hi (radians, from the bind pose) */
const LIMIT: Record<number, number[]> = {
  1: [-0.85, 0.42, -0.55, 0.55, -0.42, 0.42], 2: [-0.75, 0.70, -1.0, 1.0, -0.62, 0.62],
  3: [-2.0, 0.85, -0.9, 0.9, -1.0, 1.45], 4: [-0.66, 1.65, -0.9, 0.9, -0.06, 0.06], 5: [-2.0, 0.85, -0.9, 0.9, -1.45, 1.0], 6: [-0.66, 1.65, -0.9, 0.9, -0.06, 0.06],
  7: [-0.45, 1.75, -0.55, 0.55, -0.75, 0.32], 8: [-2.25, 0.03, -0.25, 0.25, -0.05, 0.05], 9: [-0.45, 1.75, -0.55, 0.55, -0.32, 0.75], 10: [-2.25, 0.03, -0.25, 0.25, -0.05, 0.05],
};
interface RigShapes { shape: Shape[]; com: Float32Array; frame: Float32Array; self: number[][] }
const cache = new Map<Rig, RigShapes>();
function capsuleInertia(m: number, r: number, l: number) { const ia = 0.5 * m * r * r * 1.15, ip = m * (0.25 * r * r + (l * l) / 12) + ia * 0.25; return [1 / ip, 1 / ia]; }
function shapesOf(rig: Rig): RigShapes {
  let c = cache.get(rig); if (c) return c; const J = (b: number) => [rig.joint[b * 3], rig.joint[b * 3 + 1], rig.joint[b * 3 + 2]], k = rig.height / 1.76, mid = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t), g = (s: number) => { const h = J(s ? B.handR : B.handL), q = rig.grip[s]; return [h[0] + q[0], h[1] + q[1], h[2] + q[2]]; };
  const com = new Float32Array(33), shape: Shape[] = [], frame = new Float32Array(44);
  const def: { c: number[]; a: number[]; b: number[]; r: number; p: number[][] }[] = [];
  const sh = J(B.uarmL)[1], hp = J(B.thighL)[1], nk = J(B.neck), hd = J(B.head);
  def.push({ c: [0, sh - 0.13 * k, 0.0], a: J(B.spine2), b: nk, r: 0.145 * k, p: [[0.125, sh - 0.01, -0.02, 0.085], [-0.125, sh - 0.01, -0.02, 0.085], [0.075, sh - 0.20, 0.035, 0.11], [-0.075, sh - 0.20, 0.035, 0.11], [0, sh - 0.10, -0.06, 0.09]] });
  def.push({ c: [0, hp + 0.03, 0.0], a: [-0.1, hp, 0], b: [0.1, hp, 0], r: 0.13 * k, p: [[0.085, hp + 0.0, -0.015, 0.115], [-0.085, hp + 0.0, -0.015, 0.115], [0, hp + 0.12, 0.02, 0.11]] });
  def.push({ c: [0, hd[1] + 0.07, hd[2] - 0.0], a: hd, b: [0, hd[1] + 0.16, hd[2]], r: 0.09 * k, p: [[0, hd[1] + 0.085, hd[2] - 0.012, 0.098], [0, hd[1] + 0.02, hd[2] + 0.045, 0.062]] });
  for (const s of [0, 1]) { const u = J(s ? B.uarmR : B.uarmL), f = J(s ? B.farmR : B.farmL), h = J(s ? B.handR : B.handL), q = g(s); def.push({ c: mid(u, f, 0.46), a: u, b: f, r: 0.048 * k, p: [[...f, 0.043], [...mid(u, f, 0.5), 0.05]] }); def.push({ c: mid(f, h, 0.52), a: f, b: q, r: 0.04 * k, p: [[...q, 0.042], [...mid(f, h, 0.85), 0.034]] }); }
  for (const s of [0, 1]) { const u = J(s ? B.thighR : B.thighL), f = J(s ? B.calfR : B.calfL), h = J(s ? B.footR : B.footL), t = J(s ? B.toeR : B.toeL); def.push({ c: mid(u, f, 0.42), a: u, b: f, r: 0.075 * k, p: [[...f, 0.060], [...mid(u, f, 0.45), 0.078]] }); def.push({ c: mid(f, h, 0.45), a: f, b: h, r: 0.05 * k, p: [[h[0], h[1] - 0.03, h[2] - 0.035, 0.040], [t[0], t[1] + 0.022, t[2] + 0.05, 0.026], [...mid(f, h, 0.35), 0.055]] }); }
  def.forEach((d, s) => {
    com.set(d.c, s * 3); const l = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1], d.b[2] - d.a[2]) + d.r * 1.2, [ip, ia] = capsuleInertia(MASS[s] * k * k * k, d.r * 1.15, l), n = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1], d.b[2] - d.a[2]);
    shape.push({ m: MASS[s] * k * k * k, ip, ia, ax: (d.b[0] - d.a[0]) / n, ay: (d.b[1] - d.a[1]) / n, az: (d.b[2] - d.a[2]) / n, pts: Float32Array.from(d.p.flatMap((p) => [p[0] - d.c[0], p[1] - d.c[1], p[2] - d.c[2], p[3] * k])), mu: 0.75, bounce: 0.02 });
  });
  // joint frames: x bend, y along the limb, z to the side
  for (let s = 1; s < 11; s++) {
    let yx = 0, yy = 1, yz = 0, xx = 1, xy = 0, xz = 0;
    if (s >= 3) { const a = J(JOINT_BONE[s]), b = s <= 6 ? J(JOINT_BONE[s] + 2) : J(JOINT_BONE[s] + 1), n = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); yx = (a[0] - b[0]) / n; yy = (a[1] - b[1]) / n; yz = (a[2] - b[2]) / n; }
    if (s === 4 || s === 6) { // the elbow is a hinge: its axis stands on the plane of the arm; positive folds the hand towards the shoulder
      const u = J(JOINT_BONE[s] - 2), e = J(JOINT_BONE[s]), h = J(JOINT_BONE[s] + 2), a = [e[0] - u[0], e[1] - u[1], e[2] - u[2]], b = [h[0] - e[0], h[1] - e[1], h[2] - e[2]]; xx = a[1] * b[2] - a[2] * b[1]; xy = a[2] * b[0] - a[0] * b[2]; xz = a[0] * b[1] - a[1] * b[0]; }
    else if (s >= 7) { xx = -1; } // positive swings the leg forward, negative folds the knee back
    let d = xx * yx + xy * yy + xz * yz; xx -= yx * d; xy -= yy * d; xz -= yz * d; d = 1 / Math.hypot(xx, xy, xz); xx *= d; xy *= d; xz *= d;
    qFromBasis(frame, s * 4, xx, xy, xz, yx, yy, yz, xy * yz - xz * yy, xz * yx - xx * yz, xx * yy - xy * yx); qNormalize(frame, s * 4);
  }
  // parts of one man that must not pass through each other: point index of a, capsule of b, reach
  const self = [[4, 0, 0, 0.165], [6, 0, 0, 0.165], [4, 0, 1, 0.17], [6, 0, 1, 0.17], [8, 0, 10, 0.095], [7, 0, 9, 0.125], [2, 0, 0, 0.0], [3, 0, 0, 0.145], [5, 0, 0, 0.145], [8, 0, 9, 0.11], [10, 0, 7, 0.11]];
  c = { shape, com, frame, self }; cache.set(rig, c); return c;
}

const _c: Contact = { t: 0, nx: 0, ny: 1, nz: 0 }, a3 = new Float64Array(3), b3 = new Float64Array(3), c3 = new Float64Array(3), d3 = new Float64Array(3), qa = new Float64Array(4), qb = new Float64Array(4);

/** A dead or falling man, or what is left of him. */
export class Ragdoll {
  readonly rig: Rig; readonly scale: number; /** body index per segment */ readonly b = new Int32Array(11).fill(-1); readonly shapes: RigShapes;
  /** the segments it really has: a lost arm is a doll of its own, and what it lacks points at the nearest thing it kept */ own: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; /** only a limb */ part = false; /** joint still whole, per segment (to its parent) */ readonly whole = new Uint8Array(11).fill(1); readonly rP = new Float64Array(33); readonly rC = new Float64Array(33);
  /** pose the muscles still try to hold */ readonly hold = new Float64Array(33); tone = 0; toneFade = 2.2; lift = 0; /** seconds his legs go on giving way under him before he is only weight, and how far through that he is */ stay = 0; stayT = 0; /** the foot he goes down over: 8 left, 10 right, 0 neither */ foot = 0; /** 0..1 per segment: how much of the tone it gets */ readonly grip = new Float32Array(11).fill(1);
  /** how his legs stood when he was struck and how they mean to fold, hip and knee of each: the fold is drawn out over the dying */ readonly from = new Float64Array(12); readonly goal = new Float64Array(12); /** which way he tips when his knees are down */ tx = 0; tz = 1; /** he has put his hands out */ reach = false; /** seconds since the will went out of him: hands and feet hang only after that */ limp = 0; /** seconds his trunk has lain on something */ down = 0; /** how fast the liveliest part of him moved last frame, squared */ stir = 9; /** where every part lay when he last moved in earnest */ readonly lay = new Float64Array(33);
  asleep = false; still = 0; age = 0; dead = false; /** set by the owner */ tag = 0; readonly wG = new Float32Array(NB * 4); readonly wP = new Float32Array(NB * 3); readonly rot = new Float32Array(NB * 4);
  /** local rotations the simulation does not carry: collar, hands, feet */ readonly loose = new Float32Array(NB * 4); private relax = 0; cx = 0; cy = 0; cz = 0; /** someone is holding this point: body segment and world position */ drag: { seg: number; x: number; y: number; z: number; k: number } | null = null; pinned: { seg: number; lx: number; ly: number; lz: number; x: number; y: number; z: number; k: number } | null = null;
  constructor(rig: Rig, scale: number, shapes: RigShapes) { this.rig = rig; this.scale = scale; this.shapes = shapes; }
  /** Segments still joined to `s`. */
  mask(s: number): number { let m = 1 << s; for (let k = 0; k < 11; k++) for (let i = 1; i < 11; i++) { const p = SEG_PARENT[i]; if (!this.whole[i]) continue; if (m >> i & 1) m |= 1 << p; else if (m >> p & 1) m |= 1 << i; } return m; }
}
export class Prop { readonly b: number; readonly shape: Shape; asleep = false; still = 0; age = 0; tag = 0; /** heard the last landing at this speed */ thud = 0; readonly p = new Float32Array(3); readonly q = new Float32Array([0, 0, 0, 1]); constructor(b: number, s: Shape) { this.b = b; this.shape = s; } }
/** Beads on a string: gut, reins, a slung strap. Drawn as a tube. */
export class Rope {
  readonly n: number; readonly x: Float64Array; readonly px: Float64Array; readonly len: number; /** body and local point the first bead hangs from; -1 when loose */ body = -1; lx = 0; ly = 0; lz = 0; r: number; asleep = false; age = 0; /** where its first bead is held, when a man still on his feet carries it */ world: Float32Array | null = null; owner: unknown = null; hook: number[] | null = null;
  constructor(n: number, len: number, r: number, x: number, y: number, z: number, dx: number, dy: number, dz: number) { this.n = n; this.len = len; this.r = r; this.x = new Float64Array(n * 3); this.px = new Float64Array(n * 3); for (let i = 0; i < n; i++) { const w = Math.sin(i * 1.9) * 0.5, u = Math.cos(i * 2.3) * 0.5; this.x[i * 3] = x + dx * i * len * 0.3 + w * len; this.x[i * 3 + 1] = y + dy * i * len * 0.3; this.x[i * 3 + 2] = z + dz * i * len * 0.3 + u * len; } this.px.set(this.x); }
}

export class Phys {
  env: Env; readonly X = new Float64Array(CAP * 3); readonly Q = new Float64Array(CAP * 4); readonly V = new Float64Array(CAP * 3); readonly W = new Float64Array(CAP * 3); private pX = new Float64Array(CAP * 3); private pQ = new Float64Array(CAP * 4);
  private im = new Float64Array(CAP); private ip = new Float64Array(CAP); private ia = new Float64Array(CAP); private ax = new Float64Array(CAP * 3); private wa = new Float64Array(CAP * 3); private sc = new Float64Array(CAP); private gs = new Float64Array(CAP).fill(1); private shape: (Shape | null)[] = new Array(CAP).fill(null); private free: number[] = [];
  /** contact balls added to a body: a spear standing in a chest */ private extra = new Map<number, number[]>();
  readonly dolls: Ragdoll[] = []; readonly props: Prop[] = []; readonly ropes: Rope[] = [];
  private cb = new Int32Array(MAXC); private cr = new Float64Array(MAXC * 3); private cn = new Float64Array(MAXC * 4); private cs = new Float64Array(MAXC); private cmu = new Float64Array(MAXC); /** how deep it was already when the frame began: that much is given back gently, not shot out */ private ck = new Float64Array(MAXC); private cv = new Float64Array(MAXC); private nc = 0; /** whose limb a body is, and which */ private man: (Ragdoll | null)[] = new Array(CAP).fill(null); private part = new Int8Array(CAP); /** extra drag on a body that has come down, per second */ private mire = new Float64Array(CAP); private hit = new Uint8Array(CAP);
  /** something struck the ground: body kind, speed, place */ onThud: ((what: Ragdoll | Prop, v: number, x: number, y: number, z: number) => void) | null = null; sub = 8; active = 0; time = 0;
  constructor(env: Env) { this.env = env; for (let i = CAP - 1; i >= 0; i--) this.free.push(i); }

  private body(s: Shape, x: number, y: number, z: number, q: ArrayLike<number>, qi: number, scale: number): number {
    const b = this.free.pop(); if (b === undefined) return -1; const X = this.X, k = scale; X[b * 3] = x; X[b * 3 + 1] = y; X[b * 3 + 2] = z; for (let i = 0; i < 4; i++) this.Q[b * 4 + i] = q[qi + i]; for (let i = 0; i < 3; i++) this.V[b * 3 + i] = this.W[b * 3 + i] = 0;
    this.im[b] = 1 / (s.m * k * k * k); this.ip[b] = s.ip / k ** 5; this.ia[b] = s.ia / k ** 5; this.ax[b * 3] = s.ax; this.ax[b * 3 + 1] = s.ay; this.ax[b * 3 + 2] = s.az; this.sc[b] = k; this.gs[b] = 1; this.mire[b] = 0; this.man[b] = null; this.shape[b] = s; return b;
  }
  /** The blow has landed: note how he stands and which way it sends him. */
  private brace(d: Ragdoll) {
    for (let k = 0; k < 4; k++) { this.jointAngles(d, 7 + k, a3); for (let i = 0; i < 3; i++) { d.from[k * 3 + i] = a3[i]; d.goal[k * 3 + i] = d.hold[(7 + k) * 3 + i]; } }
    qRot(a3, 0, this.Q, d.b[0] * 4, 0, 0, 1); const c = d.b[0] * 3, p = d.b[1] * 3, V = this.V, side = d.foot === 10 ? -0.4 : 0.4; let x = (V[c] + V[p]) * 0.6 + a3[0] * 0.5 + a3[2] * side, z = (V[c + 2] + V[p + 2]) * 0.6 + a3[2] * 0.5 - a3[0] * side; const l = Math.hypot(x, z) || 1; x /= l; z /= l; d.tx = x; d.tz = z; d.reach = false; d.limp = 0;
    if (d.grip[3] <= 1 && d.grip[3] > 0.3) { d.hold[11] = Math.max(d.hold[11], 0.12); d.hold[17] = Math.min(d.hold[17], -0.12); for (const s of [3, 4, 5, 6]) d.grip[s] = Math.min(d.grip[s], 0.38); } // arms go out from the sides as he loses his balance
  }
  /** Nobody drops as a stone does. He is thrown on to his other foot and stands a moment on giving legs, his back still trying to keep him upright; then the knees go down to the ground, and only then he tips, with his hands out if there is time. */
  private fail(d: Ragdoll, dt: number) {
    d.stayT += dt; const all = d.stay * 1.55, t = d.stayT / all, V = this.V, W = this.W, X = this.X; if (t >= 1) { d.stay = 0; /* the legs unfold again under no will but their own weight */ for (const k of [7, 8, 9, 10]) { d.hold[k * 3] = k & 1 ? 0.1 : k === d.foot ? -0.9 : -0.3; d.grip[k] *= 0.75; } return; }
    const will = clamp(d.grip[1], 0.25, 1), c = d.b[0] * 3, p = d.b[1] * 3, ease = sat(t / 0.55), e = ease * ease * (3 - 2 * ease), kn = sat((t - 0.35) / 0.3);
    // the fold of the legs, from how he stood to his knees
    for (let k = 0; k < 4; k++) { const knee = k & 1, g = d.goal[k * 3], to = knee ? g + (Math.min(g, -1.75) - g) * kn + 0.8 * sat((t - 0.8) / 0.15) : g + (0.12 - g) * kn; d.hold[(7 + k) * 3] = d.from[k * 3] + (to - d.from[k * 3]) * e; }
    // what is left in him lets the weight down slowly at first, then not at all
    const most = t < 0.3 ? 0.22 + 1.6 * t : 0.7 + 4.2 * (t - 0.3); for (const s of [0, 1, 2]) { const i = d.b[s] * 3 + 1; if (V[i] < -most) V[i] += (-most - V[i]) * (0.55 + 0.45 * will); else if (V[i] > 0.4) V[i] = 0.4; }
    // the back keeps its balance while it can
    const up = 1 - sat((t - 0.45) / 0.3); for (const [s, k] of [[0, 16], [1, 22]]) { const i = d.b[s] * 3; qRot(a3, 0, this.Q, d.b[s] * 4, 0, 1, 0); const lx = d.tx * 0.22, lz = d.tz * 0.22, f = k * up * will * dt; W[i] += (a3[1] * lz - a3[2]) * f; W[i + 2] += (a3[0] - a3[1] * lx) * f; const calm = Math.max(0, 1 - 7 * (1 - t) * dt); W[i] *= calm; W[i + 1] *= calm; W[i + 2] *= calm; }
    // and when the knees are down he goes over the way he was sent
    if (t > 0.6) { const f = 3.2 * dt; V[c] += d.tx * f; V[c + 2] += d.tz * f; }
    const other = d.foot === 8 ? 10 : 8, fast = Math.hypot(V[p], V[p + 2]); for (const s of [8, 10]) { if (!d.whole[s] || !d.whole[s - 1]) continue; /* a leg he has lost holds nothing up */
      const i = d.b[s] * 3;
      if (s === other && d.foot && t < 0.34 && fast > 0.35 && will > 0.5) { /* the catching step */ const w = t / 0.34, gx = X[p] + V[p] * 0.22 - X[i], gz = X[p + 2] + V[p + 2] * 0.22 - X[i + 2], l = Math.hypot(gx, gz) || 1, q = Math.min(3, l * 9), m = Math.min(1, 14 * dt); V[i] += ((gx / l) * q - V[i]) * m; V[i + 2] += ((gz / l) * q - V[i + 2]) * m; const uy = 0.7 - 1.6 * w; V[i + 1] += (uy - V[i + 1]) * m; continue; }
      if (V[i + 1] > 0.35) V[i + 1] = 0.35; const k = Math.max(0, 1 - (s === d.foot || t < 0.5 ? 26 : 9) * (1 - t) * dt); V[i] *= k; V[i + 2] *= k; }
    for (const s of [7, 9]) { if (!d.whole[s]) continue; const i = d.b[s] * 3 + 1; if (V[i] > 0.5) V[i] = 0.5; }
  }
  /** A falling man puts his hands out, forwards or behind him, as long as there is anything left in him to do it. */
  private catchFall(d: Ragdoll) {
    const c = d.b[0] * 3, V = this.V; if (d.reach || d.part || d.tone < 0.12 || V[c + 1] > -0.9 || d.grip[3] < 0.3 && d.grip[5] < 0.3) return; if (d.stay > 0 && d.stayT < d.stay * 0.75) return;
    d.reach = true; qRot(a3, 0, this.Q, d.b[0] * 4, 0, 0, 1); qRot(b3, 0, this.Q, d.b[0] * 4, 0, 1, 0); const ahead = a3[1] < -0.15 ? 1 : a3[1] > 0.25 ? -1 : V[c] * a3[0] + V[c + 2] * a3[2];
    for (const s of [3, 5]) { if (d.grip[s] > 1.2 && (s === 3) === (d.foot === 8)) continue; /* one hand stays on the wound */ const z = s === 3 ? 0.35 : -0.35; d.hold[s * 3] = ahead >= 0 ? -1.15 : 0.6; d.hold[s * 3 + 1] = 0; d.hold[s * 3 + 2] = z; d.hold[(s + 1) * 3] = ahead >= 0 ? 0.35 : 0.1; d.grip[s] = d.grip[s + 1] = 0.8; }
  }
  private drop(b: number) { if (b < 0) return; this.shape[b] = null; this.extra.delete(b); this.free.push(b); }
  get room() { return this.free.length; }

  /** Hand a man over to gravity. `pG`,`pP` are the bones one frame ago, `dt` that frame, for the speed of every limb. */
  ragdoll(rig: Rig, scale: number, G: Float32Array, P: Float32Array, pG: Float32Array | null, pP: Float32Array | null, dt: number): Ragdoll | null {
    if (this.free.length < 14) return null; const S = shapesOf(rig), d = new Ragdoll(rig, scale, S), J = rig.joint, k = scale;
    for (let s = 0; s < 11; s++) {
      const bn = SEG_BONE[s], c = S.com, ox = (c[s * 3] - J[bn * 3]) * k, oy = (c[s * 3 + 1] - J[bn * 3 + 1]) * k, oz = (c[s * 3 + 2] - J[bn * 3 + 2]) * k; qRot(a3, 0, G, bn * 4, ox, oy, oz); const x = P[bn * 3] + a3[0], y = P[bn * 3 + 1] + a3[1], z = P[bn * 3 + 2] + a3[2], b = this.body(S.shape[s], x, y, z, G, bn * 4, k); d.b[s] = b; this.man[b] = d; this.part[b] = s;
      if (pG && pP && dt > 0) { qRot(b3, 0, pG, bn * 4, ox, oy, oz); const m = 1 / dt; this.V[b * 3] = clamp((x - pP[bn * 3] - b3[0]) * m, -14, 14); this.V[b * 3 + 1] = clamp((y - pP[bn * 3 + 1] - b3[1]) * m, -14, 14); this.V[b * 3 + 2] = clamp((z - pP[bn * 3 + 2] - b3[2]) * m, -14, 14); qMulB(qa, G, bn * 4, pG, bn * 4); qLog(c3, 0, qa, 0); for (let i = 0; i < 3; i++) this.W[b * 3 + i] = clamp(c3[i] * m, -14, 14); }
    }
    for (let s = 1; s < 11; s++) {
      const p = SEG_PARENT[s], jb = JOINT_BONE[s], b = d.b[s], a = d.b[p]; for (const [o, bi] of [[d.rP, a], [d.rC, b]] as [Float64Array, number][]) qRotInv(o, s * 3, this.Q, bi * 4, P[jb * 3] - this.X[bi * 3], P[jb * 3 + 1] - this.X[bi * 3 + 1], P[jb * 3 + 2] - this.X[bi * 3 + 2]); this.jointAngles(d, s, a3); d.hold[s * 3] = a3[0]; d.hold[s * 3 + 1] = a3[1]; d.hold[s * 3 + 2] = a3[2];
    }
    d.wG.set(G); d.wP.set(P); for (let b = 0; b < NB; b++) toLocal2(d.loose, G, b); this.dolls.push(d); this.sync(d); return d;
  }
  /** Take the segments in `mask` out of a doll and let them be a doll by themselves. */
  split(d: Ragdoll, mask: number): Ragdoll {
    const e = new Ragdoll(d.rig, d.scale, d.shapes), lost = d.own.filter((s) => mask >> s & 1), kept = d.own.filter((s) => !(mask >> s & 1)); e.whole.set(d.whole); e.rP.set(d.rP); e.rC.set(d.rC); e.hold.set(d.hold); e.b.set(d.b); e.wG.set(d.wG); e.wP.set(d.wP); e.loose.set(d.loose); e.own = lost; e.part = !(mask & 1); e.age = d.age; e.limp = d.limp; d.own = kept; for (const s of lost) this.man[d.b[s]] = e;
    for (const [q, l] of [[e, lost], [d, kept]] as const) for (let s = 0; s < 11; s++) { if (!l.includes(s)) { q.b[s] = q.b[l[0]]; q.whole[s] = 0; } else if (s && !l.includes(SEG_PARENT[s])) q.whole[s] = 0; } this.wake(d); this.dolls.push(e); this.sync(e); return e;
  }
  removeDoll(d: Ragdoll) { const i = this.dolls.indexOf(d); if (i < 0) return; this.dolls.splice(i, 1); for (const s of d.own) this.drop(d.b[s]); d.dead = true; for (const r of this.ropes) if (r.body >= 0 && !this.shape[r.body]) r.body = -1; }
  prop(s: Shape, p: ArrayLike<number>, q: ArrayLike<number>, v: ArrayLike<number>, w: ArrayLike<number>, scale = 1): Prop | null { const b = this.body(s, p[0], p[1], p[2], q, 0, scale); if (b < 0) return null; for (let i = 0; i < 3; i++) { this.V[b * 3 + i] = v[i]; this.W[b * 3 + i] = w[i]; } const o = new Prop(b, s); this.props.push(o); this.syncProp(o); return o; }
  removeProp(p: Prop) { const i = this.props.indexOf(p); if (i >= 0) { this.props.splice(i, 1); this.drop(p.b); } }
  /** Fix extra contact balls to a body, given in its own frame relative to the centre of mass. */
  attach(b: number, pts: number[]) { const l = this.extra.get(b) ?? []; l.push(...pts); this.extra.set(b, l); }
  local(b: number, x: number, y: number, z: number, o: Float64Array | Float32Array, oi = 0) { qRotInv(o, oi, this.Q, b * 4, x - this.X[b * 3], y - this.X[b * 3 + 1], z - this.X[b * 3 + 2]); }
  world(b: number, x: number, y: number, z: number, o: Float64Array | Float32Array, oi = 0) { qRot(o, oi, this.Q, b * 4, x, y, z); o[oi] += this.X[b * 3]; o[oi + 1] += this.X[b * 3 + 1]; o[oi + 2] += this.X[b * 3 + 2]; }
  /** A blow at a point. A light limb takes only as much as flesh lets it run away with; the rest goes through the joint into what it hangs on. */
  impulse(b: number, x: number, y: number, z: number, jx: number, jy: number, jz: number) {
    const d = this.man[b], s = this.part[b]; if (d && s && d.whole[s]) { const most = s === 2 ? 3.2 : 5.5, dv = Math.sqrt(jx * jx + jy * jy + jz * jz) * this.im[b]; if (dv > most) { const k = most / dv, q = 1 - k; qRot(d3, 0, this.Q, b * 4, d.rC[s * 3], d.rC[s * 3 + 1], d.rC[s * 3 + 2]); this.impulse(d.b[SEG_PARENT[s]], this.X[b * 3] + d3[0], this.X[b * 3 + 1] + d3[1], this.X[b * 3 + 2] + d3[2], jx * q, jy * q, jz * q); jx *= k; jy *= k; jz *= k; } } const spin = !d ? 22 : s === 2 ? 7 : 11;
    const rx = x - this.X[b * 3], ry = y - this.X[b * 3 + 1], rz = z - this.X[b * 3 + 2], m = this.im[b]; this.V[b * 3] += jx * m; this.V[b * 3 + 1] += jy * m; this.V[b * 3 + 2] += jz * m; this.axisW(b); this.inv(b, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx, a3); for (let i = 0; i < 3; i++) this.W[b * 3 + i] = clamp(this.W[b * 3 + i] + a3[i], -spin, spin);
  }
  wake(d: Ragdoll | Prop) { d.asleep = false; d.still = 0; if (d instanceof Ragdoll) d.stir = 9; }
  sever(d: Ragdoll, s: number) { d.whole[s] = 0; this.wake(d); }

  // ---- small algebra on body b
  private axisW(b: number) { qRot(this.wa, b * 3, this.Q, b * 4, this.ax[b * 3], this.ax[b * 3 + 1], this.ax[b * 3 + 2]); }
  /** inverse inertia times v */
  private inv(b: number, x: number, y: number, z: number, o: Float64Array) { const w = this.wa, i = b * 3, d = (x * w[i] + y * w[i + 1] + z * w[i + 2]) * (this.ia[b] - this.ip[b]), k = this.ip[b]; o[0] = x * k + w[i] * d; o[1] = y * k + w[i + 1] * d; o[2] = z * k + w[i + 2] * d; }
  private turn(b: number, x: number, y: number, z: number) { const Q = this.Q, i = b * 4, qx = Q[i], qy = Q[i + 1], qz = Q[i + 2], qw = Q[i + 3], hx = x * 0.5, hy = y * 0.5, hz = z * 0.5; let a = qx + (hx * qw + hy * qz - hz * qy), c = qy + (hy * qw + hz * qx - hx * qz), d = qz + (hz * qw + hx * qy - hy * qx), e = qw - (hx * qx + hy * qy + hz * qz); const l = 1 / Math.sqrt(a * a + c * c + d * d + e * e); a *= l; c *= l; d *= l; e *= l; Q[i] = a; Q[i + 1] = c; Q[i + 2] = d; Q[i + 3] = e; }
  private jointAngles(d: Ragdoll, s: number, o: Float64Array) { const p = d.b[SEG_PARENT[s]], c = d.b[s]; qMulConjA(qa, 0, this.Q, p * 4, this.Q, c * 4); qLog(d3, 0, qa, 0); qRotInv(o, 0, d.shapes.frame, s * 4, d3[0], d3[1], d3[2]); }

  private solveJoint(d: Ragdoll, s: number, h: number) {
    const { X, Q, im } = this, p = d.b[SEG_PARENT[s]], c = d.b[s]; this.axisW(p); this.axisW(c);
    // ---- limits first, then the muscle that is left
    this.jointAngles(d, s, a3); const L = LIMIT[s], e0 = a3[0] < L[0] ? a3[0] - L[0] : a3[0] > L[1] ? a3[0] - L[1] : 0, e1 = a3[1] < L[2] ? a3[1] - L[2] : a3[1] > L[3] ? a3[1] - L[3] : 0, e2 = a3[2] < L[4] ? a3[2] - L[4] : a3[2] > L[5] ? a3[2] - L[5] : 0;
    if (e0 || e1 || e2) this.twistBack(d, s, p, c, e0, e1, e2, 0.0002 / (h * h)); { /* sinew tightens before bone meets bone */ const m0 = Math.min(0.22, (L[1] - L[0]) * 0.15), low = s === 8 || s === 10 ? 0.85 : m0 /* calf and thigh are thick: a dead knee does not stay shut */, m1 = Math.min(0.2, (L[3] - L[2]) * 0.2), m2 = Math.min(0.2, (L[5] - L[4]) * 0.2), f0 = a3[0] < L[0] + low ? a3[0] - L[0] - low : a3[0] > L[1] - m0 ? a3[0] - L[1] + m0 : 0, f1 = a3[1] < L[2] + m1 ? a3[1] - L[2] - m1 : a3[1] > L[3] - m1 ? a3[1] - L[3] + m1 : 0, f2 = a3[2] < L[4] + m2 ? a3[2] - L[4] - m2 : a3[2] > L[5] - m2 ? a3[2] - L[5] + m2 : 0; if (f0 || f1 || f2) this.twistBack(d, s, p, c, f0, f1, f2, 0.012 / (h * h)); } const tn = d.tone * d.grip[s]; if (tn > 0.01) this.twistBack(d, s, p, c, a3[0] - e0 - d.hold[s * 3], a3[1] - e1 - d.hold[s * 3 + 1], a3[2] - e2 - d.hold[s * 3 + 2], 0.0012 / (tn * tn) / (h * h));
    // ---- the joint itself
    qRot(b3, 0, Q, p * 4, d.rP[s * 3], d.rP[s * 3 + 1], d.rP[s * 3 + 2]); qRot(c3, 0, Q, c * 4, d.rC[s * 3], d.rC[s * 3 + 1], d.rC[s * 3 + 2]); const rx = b3[0], ry = b3[1], rz = b3[2], sx = c3[0], sy = c3[1], sz = c3[2]; let nx = X[c * 3] + sx - X[p * 3] - rx, ny = X[c * 3 + 1] + sy - X[p * 3 + 1] - ry, nz = X[c * 3 + 2] + sz - X[p * 3 + 2] - rz; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-7) return; nx /= l; ny /= l; nz /= l;
    const ux = ry * nz - rz * ny, uy = rz * nx - rx * nz, uz = rx * ny - ry * nx, vx = sy * nz - sz * ny, vy = sz * nx - sx * nz, vz = sx * ny - sy * nx; this.inv(p, ux, uy, uz, b3); this.inv(c, vx, vy, vz, c3); const w = im[p] + im[c] + ux * b3[0] + uy * b3[1] + uz * b3[2] + vx * c3[0] + vy * c3[1] + vz * c3[2], k = l / w;
    const kp = k * im[p], kc = k * im[c]; X[p * 3] += nx * kp; X[p * 3 + 1] += ny * kp; X[p * 3 + 2] += nz * kp; X[c * 3] -= nx * kc; X[c * 3 + 1] -= ny * kc; X[c * 3 + 2] -= nz * kc; this.turn(p, b3[0] * k, b3[1] * k, b3[2] * k); this.turn(c, -c3[0] * k, -c3[1] * k, -c3[2] * k);
  }
  /** Turn child back and parent on by the error, given in the joint's frame. */
  private twistBack(d: Ragdoll, s: number, p: number, c: number, x: number, y: number, z: number, soft: number) {
    const t = Math.sqrt(x * x + y * y + z * z); if (t < 1e-6) return; qRot(b3, 0, d.shapes.frame, s * 4, x / t, y / t, z / t); qRot(c3, 0, this.Q, p * 4, b3[0], b3[1], b3[2]); const nx = c3[0], ny = c3[1], nz = c3[2]; this.inv(p, nx, ny, nz, b3); this.inv(c, nx, ny, nz, c3); const w = nx * b3[0] + ny * b3[1] + nz * b3[2] + nx * c3[0] + ny * c3[1] + nz * c3[2], k = Math.min(t, 0.5) / (w + soft); this.turn(p, b3[0] * k, b3[1] * k, b3[2] * k); this.turn(c, -c3[0] * k, -c3[1] * k, -c3[2] * k); this.axisW(p); this.axisW(c);
  }
  /** Move a point of body b by a world vector, sharing between travel and spin. */
  private shove(b: number, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number, c: number, share = 1) { const ux = ry * nz - rz * ny, uy = rz * nx - rx * nz, uz = rx * ny - ry * nx; this.inv(b, ux, uy, uz, b3); const w = this.im[b] + ux * b3[0] + uy * b3[1] + uz * b3[2], k = (c * share) / w, m = k * this.im[b]; this.X[b * 3] += nx * m; this.X[b * 3 + 1] += ny * m; this.X[b * 3 + 2] += nz * m; this.turn(b, b3[0] * k, b3[1] * k, b3[2] * k); }

  private touch(b: number, lx: number, ly: number, lz: number, r: number, mu: number, margin: number, self: Ragdoll | null) {
    if (this.nc >= MAXC - 4) return; qRot(a3, 0, this.Q, b * 4, lx, ly, lz); const x = this.X[b * 3] + a3[0], y = this.X[b * 3 + 1] + a3[1], z = this.X[b * 3 + 2] + a3[2], R = r + margin;
    if (this.env.ball(x, y, z, R, _c)) this.addContact(b, lx, ly, lz, _c.nx, _c.ny, _c.nz, x * _c.nx + y * _c.ny + z * _c.nz + _c.t - margin, mu, _c.t - margin, 2);
    // other bodies lying about are round and soft
    if (self) for (const o of this.dolls) { if (o === self || o.part) continue; const dx = x - o.cx, dy = y - o.cy, dz = z - o.cz; if (dx * dx + dy * dy + dz * dz > 1.3) continue; for (const [s, e, rr] of MOUND) { const i = o.b[s], j = o.b[e]; if (i < 0) continue; const ax = this.X[i * 3], ay = this.X[i * 3 + 1], az = this.X[i * 3 + 2], bx = this.X[j * 3] - ax, by = this.X[j * 3 + 1] - ay, bz = this.X[j * 3 + 2] - az, l = bx * bx + by * by + bz * bz; if (l > 0.6) continue; const t = sat(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (l + 1e-6)); let nx = x - ax - bx * t, ny = y - ay - by * t, nz = z - az - bz * t; const q = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6; if (q > rr + R) continue; nx /= q; ny /= q; nz /= q; if (o.asleep && s === 0 && this.part[b] < 2) { /* a man falling hard on one who lies still stirs him */ const u = -(this.V[b * 3] * nx + this.V[b * 3 + 1] * ny + this.V[b * 3 + 2] * nz); if (u > 2.2) { this.wake(o); const J = u * 3; this.impulse(i, x, y, z, -nx * J, -ny * J, -nz * J); } } this.addContact(b, lx, ly, lz, nx, ny, nz, x * nx + y * ny + z * nz + rr + r - q, 0.6, rr + r - q, 0.8); if (this.nc >= MAXC - 4) return; } }
  }
  private addContact(b: number, lx: number, ly: number, lz: number, nx: number, ny: number, nz: number, d: number, mu: number, deep: number, out: number) { const n = this.nc++; this.ck[n] = Math.max(0, deep - 0.004); this.cv[n] = out; this.cb[n] = b; this.cr[n * 3] = lx; this.cr[n * 3 + 1] = ly; this.cr[n * 3 + 2] = lz; this.cn[n * 4] = nx; this.cn[n * 4 + 1] = ny; this.cn[n * 4 + 2] = nz; this.cn[n * 4 + 3] = d; this.cs[n] = 0; this.cmu[n] = mu; }
  private gather(b: number, dt: number, self: Ragdoll | null) {
    const s = this.shape[b]!, k = this.sc[b], v = Math.hypot(this.V[b * 3], this.V[b * 3 + 1], this.V[b * 3 + 2]) + 0.3 * Math.hypot(this.W[b * 3], this.W[b * 3 + 1], this.W[b * 3 + 2]), m = Math.min(0.5, 0.03 + v * dt * 1.3 + 0.5 * G9 * dt * dt); for (let i = 0; i < s.pts.length; i += 4) this.touch(b, s.pts[i] * k, s.pts[i + 1] * k, s.pts[i + 2] * k, s.pts[i + 3] * k, s.mu, m, self); const e = this.extra.get(b); if (e) for (let i = 0; i < e.length; i += 4) this.touch(b, e[i], e[i + 1], e[i + 2], e[i + 3], 0.8, m, null);
  }

  step(dt: number) { this.tick++;
    if (dt <= 0) return; this.time += dt; const { X, Q, V, W, pX, pQ, im } = this, live: number[] = [], dolls: Ragdoll[] = []; this.nc = 0;
    for (const d of this.dolls) if (!d.asleep) { dolls.push(d); for (const s of d.own) live.push(d.b[s]); } for (const p of this.props) if (!p.asleep) live.push(p.b); this.active = live.length; if (!live.length && !this.ropes.length) return;
    for (const d of dolls) { for (const s of d.own) this.gather(d.b[s], dt, d); const g = 1 - d.lift; for (const s of d.own) this.gs[d.b[s]] = g; if (d.stay > 0 && d.stayT === 0) this.brace(d); /* once he is down and all but still, the ground has him: it takes the last of the movement out */ const my = d.stay > 0 || d.age < 0.6 || d.drag ? 0 : 7 * sat(1 - d.stir / 0.6) + 5 * sat((d.down - 0.5) / 1.5) + 18 * sat((d.down - 2) / 2); for (const s of d.own) this.mire[d.b[s]] = my; } for (const p of this.props) if (!p.asleep) this.gather(p.b, dt, null);
    const n = this.sub, h = dt / n, ih = 1 / h;
    for (let it = 0; it < n; it++) {
      for (const b of live) {
        const i = b * 3, j = b * 4; V[i + 1] -= G9 * this.gs[b] * h; for (let k = 0; k < 3; k++) { pX[i + k] = X[i + k]; X[i + k] += V[i + k] * h; } for (let k = 0; k < 4; k++) pQ[j + k] = Q[j + k]; this.turn(b, W[i] * h, W[i + 1] * h, W[i + 2] * h); this.axisW(b);
      }
      for (const d of dolls) { for (let s = 1; s < 11; s++) if (d.whole[s]) this.solveJoint(d, s, h); this.selfTouch(d); if (d.drag) this.pull(d, d.drag.seg, 0, 0, 0, d.drag.x, d.drag.y, d.drag.z, d.drag.k); if (d.pinned) this.pull(d, d.pinned.seg, d.pinned.lx, d.pinned.ly, d.pinned.lz, d.pinned.x, d.pinned.y, d.pinned.z, d.pinned.k); }
      for (let round = 0; round < 2; round++) for (let c = 0; c < this.nc; c++) { const flesh = this.cv[c] < 1; if (flesh !== !round) continue; /* men lying on men first, the ground last: it has the final word */
        const b = this.cb[c]; qRot(d3, 0, Q, b * 4, this.cr[c * 3], this.cr[c * 3 + 1], this.cr[c * 3 + 2]); const rx = d3[0], ry = d3[1], rz = d3[2], nx = this.cn[c * 4], ny = this.cn[c * 4 + 1], nz = this.cn[c * 4 + 2], px = X[b * 3] + rx, py = X[b * 3 + 1] + ry, pz = X[b * 3 + 2] + rz; let pen = this.cn[c * 4 + 3] - Math.max(0, this.ck[c] - this.cv[c] * h * (it + 1)) - (px * nx + py * ny + pz * nz); if (pen <= 0) { this.cs[c] = 0; continue; } if (flesh) { const o = this.man[b]; if (o && o.down > 0.4 && this.part[b] > 2) pen *= 0.12; /* an arm caught under another man is pressed flat, it does not fight him */ if (pen > 5 * h) pen = 5 * h; }
        this.axisW(b); this.shove(b, rx, ry, rz, nx, ny, nz, pen); this.cs[c] = pen; this.hit[b] = 1;
        // friction: undo sliding since the last substep, as far as the load allows
        qRot(d3, 0, pQ, b * 4, this.cr[c * 3], this.cr[c * 3 + 1], this.cr[c * 3 + 2]); qRot(a3, 0, Q, b * 4, this.cr[c * 3], this.cr[c * 3 + 1], this.cr[c * 3 + 2]); let tx = X[b * 3] + a3[0] - pX[b * 3] - d3[0], ty = X[b * 3 + 1] + a3[1] - pX[b * 3 + 1] - d3[1], tz = X[b * 3 + 2] + a3[2] - pX[b * 3 + 2] - d3[2]; const tn = tx * nx + ty * ny + tz * nz; tx -= nx * tn; ty -= ny * tn; tz -= nz * tn; const t = Math.sqrt(tx * tx + ty * ty + tz * tz); if (t > 1e-7) this.shove(b, a3[0], a3[1], a3[2], -tx / t, -ty / t, -tz / t, Math.min(t, pen * this.cmu[c]));
      }
      for (const b of live) {
        const i = b * 3, j = b * 4; for (let k = 0; k < 3; k++) V[i + k] = (X[i + k] - pX[i + k]) * ih; qMulB(qb, Q, j, pQ, j); const sg = qb[3] < 0 ? -2 * ih : 2 * ih; W[i] = qb[0] * sg; W[i + 1] = qb[1] * sg; W[i + 2] = qb[2] * sg; const v2 = V[i] * V[i] + V[i + 1] * V[i + 1] + V[i + 2] * V[i + 2]; if (v2 > 900) { const k = 30 / Math.sqrt(v2); V[i] *= k; V[i + 1] *= k; V[i + 2] *= k; } const w2 = W[i] * W[i] + W[i + 1] * W[i + 1] + W[i + 2] * W[i + 2]; if (w2 > 900) { const k = 30 / Math.sqrt(w2); W[i] *= k; W[i + 1] *= k; W[i + 2] *= k; } const my = this.mire[b], f = 1 - (0.35 + my) * h, g = 1 - (1.1 + my + (this.hit[b] && this.man[b] ? 5 : 0)) * h; this.hit[b] = 0; V[i] *= f; V[i + 1] *= f; V[i + 2] *= f; W[i] *= g; W[i + 1] *= g; W[i + 2] *= g;
      }
      // flesh: joints resist being whirled about
      for (const d of dolls) { const settle = 9 + 45 * sat((d.down - 0.3) / 1.2); for (let s = 1; s < 11; s++) if (d.whole[s]) { const kd = Math.min(1, (settle + 16 * d.tone) * FLESH[s] * h), p = d.b[SEG_PARENT[s]] * 3, c = d.b[s] * 3, ip = this.ip[d.b[SEG_PARENT[s]]], ic = this.ip[d.b[s]], k = kd / (ip + ic); for (let i = 0; i < 3; i++) { const w = W[c + i] - W[p + i]; W[p + i] += w * k * ip; W[c + i] -= w * k * ic; } } }
      if (it === 0 && this.onThud) this.thuds();
      for (const p of this.props) if (!p.asleep && p.shape.bounce > 0) this.bounce(p);
    }
    for (const r of this.ropes) this.stepRope(r, dt);
    for (const d of dolls) { if (d.stay > 0) this.fail(d, dt); else if (d.stayT > 0 && !d.down && d.limp < 2 && !d.drag) { /* a dead man does not sit balanced on his heels */ const i = d.b[0] * 3; V[i] += d.tx * 2.4 * dt; V[i + 2] += d.tz * 2.4 * dt; } this.catchFall(d); }
    for (const d of dolls) {
      d.age += dt; if (d.stay <= 0) d.limp += dt; let lies = false; for (let c = 0; c < this.nc; c++) if (this.cs[c] > 0) { const b = this.cb[c]; if (this.man[b] === d && (d.part || this.part[b] < 2)) { lies = true; break; } } if (d.stay > 0 || d.drag) d.down = 0; else if (lies) d.down += dt; else d.down = Math.max(0, d.down - dt * 0.5); const fade = d.stay > 0 ? 0.35 : d.down > 0.12 ? 3.2 : d.reach ? 0.8 : 1.6; d.tone = Math.max(0, d.tone - (d.tone * d.toneFade + 0.12) * fade * dt); d.lift = Math.max(0, d.lift - dt * 1.4);
      let m = 0, far = 0; for (const s of d.own) { if (s > 1 && d.down > 4) continue; /* after so long only his trunk is asked */ const i = d.b[s] * 3; m = Math.max(m, V[i] * V[i] + V[i + 1] * V[i + 1] + V[i + 2] * V[i + 2] + 0.03 * (W[i] * W[i] + W[i + 1] * W[i + 1] + W[i + 2] * W[i + 2])); far = Math.max(far, Math.abs(X[i] - d.lay[s * 3]) + Math.abs(X[i + 1] - d.lay[s * 3 + 1]) + Math.abs(X[i + 2] - d.lay[s * 3 + 2])); }
      d.stir = m; /* he sleeps when he has gone nowhere for a while, whatever trembles */ const long = Math.min(d.down, 6); if (far > 0.014 + 0.008 * long || m > 0.15 + 0.1 * long || d.drag || d.pinned || d.stay > 0) { d.still = 0; for (const s of d.own) { const i = d.b[s] * 3; for (let k = 0; k < 3; k++) d.lay[s * 3 + k] = X[i + k]; } } else d.still += dt;
      this.sync(d); if (d.still > 0.4) { d.asleep = true; for (const s of d.own) { const i = d.b[s] * 3; for (let k = 0; k < 3; k++) V[i + k] = W[i + k] = 0; } }
    }
    for (const p of this.props) if (!p.asleep) { p.age += dt; const i = p.b * 3, m = V[i] * V[i] + V[i + 1] * V[i + 1] + V[i + 2] * V[i + 2] + 0.02 * (W[i] * W[i] + W[i + 1] * W[i + 1] + W[i + 2] * W[i + 2]); p.still = m < 0.02 ? p.still + dt : 0; this.syncProp(p); if (p.still > 0.4 || p.age > 12) p.asleep = true; }
  }
  private pull(d: Ragdoll, s: number, lx: number, ly: number, lz: number, x: number, y: number, z: number, k: number) { const b = d.b[s]; qRot(d3, 0, this.Q, b * 4, lx, ly, lz); const rx = d3[0], ry = d3[1], rz = d3[2]; let nx = x - this.X[b * 3] - rx, ny = y - this.X[b * 3 + 1] - ry, nz = z - this.X[b * 3 + 2] - rz; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l; this.axisW(b); this.shove(b, rx, ry, rz, nx, ny, nz, Math.min(l, 0.06) * k); }
  private selfTouch(d: Ragdoll) {
    const { X, Q } = this; for (const [a, pi, s, r] of d.shapes.self) {
      if (!r) continue; const A = d.b[a], C = d.b[s]; if (A === C || !d.own.includes(a) || !d.own.includes(s)) continue; const sh = d.shapes.shape[a], k = d.scale; qRot(d3, 0, Q, A * 4, sh.pts[pi * 4] * k, sh.pts[pi * 4 + 1] * k, sh.pts[pi * 4 + 2] * k); const rx = d3[0], ry = d3[1], rz = d3[2], x = X[A * 3] + rx, y = X[A * 3 + 1] + ry, z = X[A * 3 + 2] + rz, hl = (s === 0 ? 0.13 : s === 1 ? 0.10 : 0.17) * k; this.axisW(C); const wx = this.wa[C * 3], wy = this.wa[C * 3 + 1], wz = this.wa[C * 3 + 2], t = clamp((x - X[C * 3]) * wx + (y - X[C * 3 + 1]) * wy + (z - X[C * 3 + 2]) * wz, -hl, hl); let nx = x - X[C * 3] - wx * t, ny = y - X[C * 3 + 1] - wy * t, nz = z - X[C * 3 + 2] - wz * t; const l = Math.sqrt(nx * nx + ny * ny + nz * nz), pen = r * k - l; if (pen <= 0 || l < 1e-5) continue; nx /= l; ny /= l; nz /= l; this.axisW(A); const ma = this.im[A], mc = this.im[C], f = ma / (ma + mc); this.shove(A, rx, ry, rz, nx, ny, nz, pen, f * 0.6); this.shove(C, wx * t, wy * t, wz * t, -nx, -ny, -nz, pen, (1 - f) * 0.6);
    }
  }
  private bounce(p: Prop) { const b = p.b; for (let c = 0; c < this.nc; c++) { if (this.cb[c] !== b || this.cs[c] <= 0) continue; const nx = this.cn[c * 4], ny = this.cn[c * 4 + 1], nz = this.cn[c * 4 + 2]; const before = this.cs[c] * this.sub * 60; if (before > 1.2) { const k = Math.min(3, before) * p.shape.bounce; this.V[b * 3] += nx * k; this.V[b * 3 + 1] += ny * k; this.V[b * 3 + 2] += nz * k; if (before > p.thud) p.thud = before; } } }
  private thuds() {
    // loudest new contact of each body this frame
    for (const d of this.dolls) { if (d.asleep || d.age < 0.05) continue; let best = 0, x = 0, y = 0, z = 0; for (let c = 0; c < this.nc; c++) { if (this.cs[c] <= 0) continue; const b = this.cb[c]; if (b !== d.b[0] && b !== d.b[1] && b !== d.b[2]) continue; const v = this.cs[c] * this.sub * 60; if (v > best) { best = v; x = this.X[b * 3]; y = this.X[b * 3 + 1]; z = this.X[b * 3 + 2]; } } if (best > 0.9) this.onThud!(d, best, x, y, z); }
    for (const p of this.props) if (!p.asleep && p.thud > 1.4) { this.onThud!(p, p.thud, this.X[p.b * 3], this.X[p.b * 3 + 1], this.X[p.b * 3 + 2]); p.thud = -1e3; } else if (p.thud < 0) p.thud = Math.min(0, p.thud + 60);
  }
  /** counts steps, so others can tell a fresh pose from an old one */ tick = 0;
  private stepRope(r: Rope, dt: number) {
    if (r.asleep) return; r.age += dt; const x = r.x, p = r.px, n = r.n, sub = 4, h = dt / sub; let mv = 0;
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < n * 3; i += 3) for (let k = 0; k < 3; k++) { const v = (x[i + k] - p[i + k]) * (1 - 1.2 * h); p[i + k] = x[i + k]; x[i + k] += clamp(v, -0.2, 0.2) - (k === 1 ? G9 * h * h : 0); }
      if (r.body >= 0) this.world(r.body, r.lx, r.ly, r.lz, x); else if (r.world) { x[0] = r.world[0]; x[1] = r.world[1]; x[2] = r.world[2]; }
      for (let it = 0; it < 3; it++) for (let i = 0; i < n - 1; i++) { const a = i * 3, b = a + 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; if (l <= r.len) continue; const wa = i === 0 && (r.body >= 0 || r.world) ? 0 : 1, k = (l - r.len) / l / (wa + 1); x[a] += dx * k * wa; x[a + 1] += dy * k * wa; x[a + 2] += dz * k * wa; x[b] -= dx * k; x[b + 1] -= dy * k; x[b + 2] -= dz * k; }
      if (s === sub - 1) for (let i = 3; i < n * 3; i += 3) if (this.env.ball(x[i], x[i + 1], x[i + 2], r.r, _c)) { x[i] += _c.nx * _c.t; x[i + 1] += _c.ny * _c.t; x[i + 2] += _c.nz * _c.t; for (let k = 0; k < 3; k++) p[i + k] = x[i + k] - (x[i + k] - p[i + k]) * 0.35; }
    }
    for (let i = 0; i < n * 3; i++) mv = Math.max(mv, Math.abs(x[i] - p[i])); if (r.age > 3 && mv < 4e-4) r.asleep = true;
  }

  // ---- back to bones
  private syncProp(p: Prop) { for (let i = 0; i < 3; i++) p.p[i] = this.X[p.b * 3 + i]; for (let i = 0; i < 4; i++) p.q[i] = this.Q[p.b * 4 + i]; }
  private sync(d: Ragdoll) { const b = d.b[0] * 3, c = d.b[1] * 3; d.cx = (this.X[b] + this.X[c]) / 2; d.cy = (this.X[b + 1] + this.X[c + 1]) / 2; d.cz = (this.X[b + 2] + this.X[c + 2]) / 2; }
  /** Bones of one piece (all segments in `mask`), in world space, ready for skinning. Bones the piece has lost go stiffly with the nearest one it kept. */
  pose(d: Ragdoll, mask: number, G: Float32Array, P: Float32Array, rot: Float32Array) {
    const { rig, scale: S } = d, J = rig.joint, X = this.X, Q = this.Q, com = d.shapes.com; d;
    const put = (b: number, s: number) => { const i = d.b[s]; for (let k = 0; k < 4; k++) G[b * 4 + k] = Q[i * 4 + k]; qRot(a3, 0, Q, i * 4, (J[b * 3] - com[s * 3]) * S, (J[b * 3 + 1] - com[s * 3 + 1]) * S, (J[b * 3 + 2] - com[s * 3 + 2]) * S); for (let k = 0; k < 3; k++) P[b * 3 + k] = X[i * 3 + k] + a3[k]; };
    const host = HOSTS[mask] ?? (HOSTS[mask] = hosts(mask)); for (let b = 0; b < NB; b++) put(b, host[BONE_SEG[b]]);
    const has = (s: number) => mask >> s & 1, mixQ = (b: number, s: number, e: number, t: number) => { const i = d.b[s] * 4, j = d.b[e] * 4; let dot = 0; for (let k = 0; k < 4; k++) dot += Q[i + k] * Q[j + k]; const sg = dot < 0 ? -t : t; for (let k = 0; k < 4; k++) G[b * 4 + k] = Q[i + k] * (1 - t) + Q[j + k] * sg; qNormalize(G, b * 4); }, from = (b: number, p: number) => { qRot(a3, 0, G, p * 4, rig.off[b * 3] * S, rig.off[b * 3 + 1] * S, rig.off[b * 3 + 2] * S); for (let k = 0; k < 3; k++) P[b * 3 + k] = P[p * 3 + k] + a3[k]; };
    if (has(0) && has(1)) { mixQ(B.spine1, 1, 0, 0.30); mixQ(B.spine2, 1, 0, 0.72); from(B.spine1, B.pelvis); from(B.spine2, B.spine1); }
    if (has(0) && has(2)) { mixQ(B.neck, 0, 2, 0.5); from(B.neck, B.spine3); }
    const slack = d.part ? d.age : d.limp; for (const [b, s] of LOOSE) { if (!has(s)) continue; const hand = b === B.handL || b === B.handR, w = sat(hand ? (slack - 0.5) / 1.1 : slack / 0.8), f = w * w * (3 - 2 * w); /* the fingers are the last to know */ const p = PARENT[b], t = RELAX[b]; qNl(qa, d.loose, b * 4, t, f * (b === B.clavL || b === B.clavR ? 0.35 : 0.8)); qMul(G, b * 4, G, p * 4, qa, 0); from(b, p); }
    for (const [s, c] of [[3, B.clavL], [5, B.clavR]]) if (has(0) && has(s)) { /* the arm hangs where the simulation has it */ void c; }
    for (let b = 0; b < NB; b++) toLocal(rot, G, b); rot[0] = G[0]; rot[1] = G[1]; rot[2] = G[2]; rot[3] = G[3];
  }
  /** Height of bodies underfoot, so men climb over the fallen. */
  mound(x: number, y: number, z: number): number {
    let h = -1e9; for (const o of this.dolls) { if (o.part) continue; const dx = x - o.cx, dz = z - o.cz; if (dx * dx + dz * dz > 1.2 || o.cy > y + 0.5) continue; for (const [s, e, rr] of MOUND) { const i = o.b[s], j = o.b[e], t = segPt(x, z, this.X[i * 3], this.X[i * 3 + 2], this.X[j * 3], this.X[j * 3 + 2]), px = this.X[i * 3] + (this.X[j * 3] - this.X[i * 3]) * t, pz = this.X[i * 3 + 2] + (this.X[j * 3 + 2] - this.X[i * 3 + 2]) * t, d = Math.hypot(x - px, z - pz); if (d < rr) h = Math.max(h, this.X[i * 3 + 1] + (this.X[j * 3 + 1] - this.X[i * 3 + 1]) * t + Math.sqrt(rr * rr - d * d)); } } return h;
  }
  /** Nearest fallen body part to a segment (a blade or a hand): doll, segment and distance squared. */
  probe(ax: number, ay: number, az: number, bx: number, by: number, bz: number, reach: number): { d: Ragdoll; s: number; d2: number } | null {
    let best: { d: Ragdoll; s: number; d2: number } | null = null; for (const o of this.dolls) { if (o.part) continue; const t = 1.6 + reach, mx = (ax + bx) / 2 - o.cx, my = (ay + by) / 2 - o.cy, mz = (az + bz) / 2 - o.cz; if (mx * mx + my * my + mz * mz > t * t) continue; for (let s = 0; s < 11; s++) { const b = o.b[s] * 3; this.axisW(o.b[s]); const l = (s < 3 ? 0.10 : 0.19) * o.scale, ux = this.wa[b] * l, uy = this.wa[b + 1] * l, uz = this.wa[b + 2] * l, h = segSeg(ax, ay, az, bx, by, bz, this.X[b] - ux, this.X[b + 1] - uy, this.X[b + 2] - uz, this.X[b] + ux, this.X[b + 1] + uy, this.X[b + 2] + uz), r = s < 2 ? 0.14 : s === 2 ? 0.1 : 0.06, q = Math.max(0, Math.sqrt(h.d2) - r); if (q < reach && (!best || q * q < best.d2)) best = { d: o, s, d2: q * q }; } } return best;
  }
}
const MOUND: [number, number, number][] = [[0, 1, 0.135], [7, 8, 0.075], [9, 10, 0.075]];
/** how thick the flesh is about each joint: a neck does not whip, a wrist or an ankle may */
const FLESH = [1, 2.2, 6, 1.1, 1, 1.1, 1, 1.5, 1.2, 1.5, 1.2];
const LOOSE: [number, number][] = [[B.clavL, 0], [B.clavR, 0], [B.uarmRollL, 3], [B.uarmRollR, 5], [B.farmRollL, 4], [B.farmRollR, 6], [B.handL, 4], [B.handR, 6], [B.footL, 8], [B.footR, 10], [B.toeL, 8], [B.toeR, 10]];
/** hands curl in, feet point */
const RELAX: Record<number, Float64Array> = {}; for (const [b] of LOOSE) { const q = new Float64Array([0, 0, 0, 1]); if (b === B.footL || b === B.footR) qExp(q, 0, 0.42, 0, 0); RELAX[b] = q; }
const HOSTS: Record<number, Int8Array> = {};
function hosts(mask: number): Int8Array { const o = new Int8Array(11); for (let s = 0; s < 11; s++) { let best = -1, bd = 99; for (let k = 0; k < 11; k++) if (mask >> k & 1) { const d = hops(s, k); if (d < bd) { bd = d; best = k; } } o[s] = best < 0 ? 0 : best; } return o; }
function hops(a: number, b: number): number { const up = (s: number) => { const l = [s]; while (SEG_PARENT[l[l.length - 1]] >= 0) l.push(SEG_PARENT[l[l.length - 1]]); return l; }, x = up(a), y = up(b); for (let i = 0; i < x.length; i++) { const j = y.indexOf(x[i]); if (j >= 0) return i + j; } return 99; }
/** o = a * conj(b) into a double array */
function qMulB(o: Float64Array, a: ArrayLike<number>, ai: number, b: ArrayLike<number>, bi: number) { const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = -b[bi], by = -b[bi + 1], bz = -b[bi + 2], bw = b[bi + 3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; }
function qNl(o: Float64Array, a: ArrayLike<number>, ai: number, b: ArrayLike<number>, t: number) { let d = 0; for (let k = 0; k < 4; k++) d += a[ai + k] * b[k]; const s = d < 0 ? -t : t; for (let k = 0; k < 4; k++) o[k] = a[ai + k] * (1 - t) + b[k] * s; const l = 1 / Math.hypot(o[0], o[1], o[2], o[3]); for (let k = 0; k < 4; k++) o[k] *= l; }
function toLocal2(rot: Float32Array, G: Float32Array, b: number) { if (PARENT[b] < 0) { for (let k = 0; k < 4; k++) rot[k] = G[k]; } else toLocal(rot, G, b); }
function segPt(x: number, z: number, ax: number, az: number, bx: number, bz: number) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; return l < 1e-9 ? 0 : sat(((x - ax) * dx + (z - az) * dz) / l); }

/** Shape of a loose thing from a few points of its outline (relative to the centre of mass) and its long axis. */
export function propShape(m: number, pts: number[][], axis: [number, number, number], mu = 0.55, bounce = 0.16): Shape {
  let ia = 0, ip = 0, n = pts.length; for (const p of pts) { const d = p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2], r2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2]; ia += r2 - d * d; ip += (r2 + d * d) / 2; } ia = Math.max(ia / n, 0.0012) * m * 0.55; ip = Math.max(ip / n, 0.0012) * m * 0.55; n = 0; return { m, ip: 1 / ip, ia: 1 / ia, ax: axis[0], ay: axis[1], az: axis[2], pts: Float32Array.from(pts.flat()), mu, bounce };
}
