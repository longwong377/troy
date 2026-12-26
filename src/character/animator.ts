// Turns what a man is doing into bones: captured walking and running below, reasoned arms above, feet that stay where they are put.
import { angleLerp, clamp, damp, lerp, qAxis, qEuler, qExp, qFromBasis, qFromTo, qLog, qMul, qMulConjA, qMulConjB, qNlerp, qNormalize, qRot, sat, smooth, Spring, spring3, TAU, Wobble, wrapAngle } from '../core/math.ts';
import type { Clip } from '../core/assets.ts';
import { aim, B, fk, limbIK, NB, PARENT, Pose, type Rig, rigidRow, skin, toLocal } from './skeleton.ts';
import type { Guard } from '../combat/arms.ts';
import { type Blow, blowPose, type Brace, bracePose, guardPose, Hold } from '../combat/path.ts';
import { ACTS, bearing, Stance, glance } from './acts.ts';

/** What the fighter asks of his body this frame. World space unless it says otherwise. */
export class Ctl {
  x = 0; y = 0; z = 0; yaw = 0; scale = 1; vx = 0; vz = 0; air = 0; vy = 0;
  /** 0 at rest .. 1 ready to fight */ guard = 0; /** warding with shield or weapon */ ward = 0; wardX = 0; wardY = 0; /** the shield has been struck aside */ loose = 0; /** how far he opens himself as his arm goes back, for somebody who's trying to read him */ show = 0; crouch = 0; lean = 0;
  aimPitch = 0; lookX = 0; lookY = 0; lookZ = 1; /** is there something to look at */ look = 0;
  /** which way he holds it when he is waiting: 0..3 */ style = 0;
  weapon: Guard | null = null; shield = false; bigShield = false; /** half as tall as this, m */ tall = 0.42; /** held by a bar behind the boss, out in the fist */ centre = false; left: number | undefined = undefined; hands: 1 | 2 = 1;
  blow: Blow | null = null; /** 0 none, 1 winding, 2 striking, 3 recovering */ phase = 0; u = 0; /** seconds a full wind-up takes */ wind = 0.3;
  kick = -1; bash = -1; draw = 0; /** arrow release */ limp = [0, 0]; armR = 1; armL = 1; tired = 0; stagger = 0;
  /** something else he is doing, see ACTS; '' for nothing */ act = ''; /** seconds into it */ actT = 0; /** how fast one act melts into the next, 1/s */ actRate = 7; /** makes one man's fidgeting unlike another's */ seed = Math.random();
}
interface Foot { x: number; z: number; yaw: number; t: number; dur: number; sx: number; sz: number; syaw: number; tx: number; tz: number; tyaw: number; /** held to the ground at lx, lz; what that moves it by */ on: boolean; slid: boolean; lx: number; lz: number; ox: number; oz: number }
export type Ground = (x: number, z: number) => number;

const tA = new Pose(), tB = new Pose(), G0 = new Float32Array(NB * 4), P0 = new Float32Array(NB * 3), q1 = new Float32Array(4), q2 = new Float32Array(4), q3 = new Float32Array(4), v1 = new Float32Array(3), v2 = new Float32Array(3), v3 = new Float32Array(3), H1 = new Hold(), BR: Brace = { ex: 0, ey: -1, ez: 0, nx: 0, ny: 0, nz: 1, fx: 1, fy: 0, fz: 0 };
/** Sample a clip at a frame position into a pose. */
export function sampleClip(c: Clip, f: number, o: Pose, wrap: boolean) {
  const n = c.frames; let i = Math.floor(f), t = f - i, j = i + 1; if (wrap) { i = ((i % n) + n) % n; j = (i + 1) % n; } else { i = clamp(i, 0, n - 1); j = Math.min(n - 1, i + 1); if (f <= 0) t = 0; } for (let b = 0; b < NB; b++) qNlerp(o.rot, b * 4, c.rot, (i * NB + b) * 4, c.rot, (j * NB + b) * 4, t); for (let k = 0; k < 3; k++) o.pos[k] = lerp(c.pos[i * 3 + k], c.pos[j * 3 + k], t); return o;
}
export function mixPose(a: Pose, b: Pose, t: number, o: Pose) { if (t <= 0) { if (o !== a) o.copy(a); return o; } if (t >= 1) { if (o !== b) o.copy(b); return o; } for (let i = 0; i < NB; i++) qNlerp(o.rot, i * 4, a.rot, i * 4, b.rot, i * 4, t); for (let k = 0; k < 3; k++) o.pos[k] = lerp(a.pos[k], b.pos[k], t); return o; }
const gaits = ['walk', 'walk2', 'jog', 'run', 'sprint'] as const, gaitV = [1.36, 1.66, 3.3, 4.3, 5.6];

const SWING = 1.5, HB = new Float32Array(4);
export class Animator {
  readonly rig: Rig; readonly clips: Record<string, Clip>; readonly k: number;
  readonly pose = new Pose();
  /** global rotations and joint positions in the character's frame */ readonly G = new Float32Array(NB * 4); readonly P = new Float32Array(NB * 3);
  /** the same in the world, after `place` */ readonly wG = new Float32Array(NB * 4); readonly wP = new Float32Array(NB * 3);
  /** held things in the world: grip position and rotation */ readonly wp = new Float32Array(3); readonly wq = new Float32Array([0, 0, 0, 1]); readonly sp = new Float32Array(3); readonly sq = new Float32Array([0, 0, 0, 1]);
  /** current hold in the character's frame */ readonly h = new Hold(); private hp = new Float32Array(3); private hv = new Float32Array(3); private hq = new Float32Array([0, 0, 0, 1]); private hw = new Float32Array(3);
  private oP = new Float32Array(3); private oQ = new Float32Array([0, 0, 0, 1]); private oT = [0, 0, 0]; private lastPhase = 0; private shift = new Float32Array(3);
  readonly tyaw = new Spring(); readonly tpitch = new Spring(); readonly troll = new Spring(); private left = new Spring(); private leftOn = 0;
  /** how far the shaft has slid back through the hand */ slide = 0; private hip = 0; private go = 0; private back = false; private mv = 0; phase = Math.random(); private idleT = Math.random() * 9; private sp0 = 0; private leanX = new Spring(); private leanZ = new Spring(); private drop = new Spring(); private lunge = new Spring(); private vlx = 0; private vlz = 0;
  private br: Brace = { ex: 0.3, ey: -0.9, ez: 0.1, nx: 0.9, ny: 0, nz: 0.3, fx: 0, fy: -0.7, fz: 0.7 }; private hl = new Float32Array(3); private hlv = new Float32Array(3); private hy = 0; private hpz = 0;
  readonly feet: Foot[]; /** set for one frame when a foot lands: 1 left, 2 right */ stepped = 0; private started = false; private airW = 0;
  /** how he takes the blow he has just had: where it was, the way it pushed, which side of him, how hard */ private blow_ = { at: '', x: 0, z: 0, s: 0, k: 0, t: 9, T: 1, e: 0 };
  /** hits shake the body: pitch, yaw, roll, head, knees */ readonly shake = [new Wobble(2.6, 0.42), new Wobble(2.4, 0.42), new Wobble(2.6, 0.42), new Wobble(3.4, 0.38), new Wobble(2.2, 0.5)];
  /** whole-body clip played over everything */ over: { clip: Clip; f: number; rate: number; strip: boolean } | null = null; private overPose = new Pose(); /** speed the clip itself travels at in the man's frame, for whoever moves him */ rootX = 0; rootZ = 0;
  /** what was last shown, and what it was when he changed his way of moving: the change is eased */ private readonly shown = new Pose(); private readonly snap = new Pose(); private snapT = 9; private snapLen = 0.2; private wasWhole = false; private snapGo = 0;
  /** where the man must be put, relative to his hips, for the rise begun by riseFrom */ riseX = 0; riseZ = 0; riseYaw = 0;
  shout = 0; pain = 0; dead = 0; blink = 0; gripL = 1; gripR = 1; swayX = 0; swayY = 0; swayZ = 0;

  constructor(rig: Rig, clips: Record<string, Clip>, soldierHeight: number) { this.rig = rig; this.clips = clips; this.k = rig.height / soldierHeight; const f = (): Foot => ({ x: 0, z: 0, yaw: 0, t: 1, dur: 0.22, sx: 0, sz: 0, syaw: 0, tx: 0, tz: 0, tyaw: 0, on: false, slid: false, lx: 0, lz: 0, ox: 0, oz: 0 }); this.feet = [f(), f()]; this.h.set(-0.3, 0.85, 0.05, 0, -0.5, 0.86, 0, -0.86, -0.5); this.hp.set([-0.3, 0.85, 0.05]); qBasisHold(this.hq, this.h); }
  /** A push, in the character's frame, at a height: turns into bending and stumbling. */
  jolt(x: number, y: number, z: number, k: number) { const s = this.shake, up = clamp((y - 1.0) * 1.6, -0.4, 1); s[0].v += z * k * (1.3 + 2.2 * up); s[2].v += -x * k * (1.3 + 2.2 * up); s[1].v += (x * 1.6 + z * 0.7 * Math.sign(x || 1)) * k; s[3].v += z * k * Math.max(0, up) * 3.2; s[4].v += k * 1.5; }
  /** What a blow does to the shield it lands on: driven back on the arm, turned about its grip toward the side it was hit, and back again with a shiver. */
  private buck = [0, 0, 0]; private buckV = [0, 0, 0];
  struck(k: number, side: number, up: number) { this.buckV[0] += 7.5 * k; this.buckV[1] += 11 * k * clamp(side * 3, -1, 1); this.buckV[2] += 8 * k * clamp(up * 2.4, -1, 1); }
  /** Struck: the body gives where the blow went in, before he has a say in it. x,z the push and s the side, in his own frame. */
  hurt(at: string, x: number, z: number, s: number, k: number) { const b = this.blow_; if (b.e > 0.3 && k < b.k * 0.7) return; b.at = at; b.x = x; b.z = z; b.s = s; b.k = k; b.t = 0; b.T = 0.42 + 0.42 * k; }
  play(name: string, from: number, rate: number, strip = false) { this.over = { clip: this.clips[name], f: from, rate, strip }; }
  /** Stand up: `G`,`P` is the pose in the world that the physics left, `gy` the ground there. */
  riseFrom(name: string, f0: number, G: Float32Array, P: Float32Array, gy: number, scale: number, rate: number) {
    const rig = this.rig, N = B.neck * 3, s = this.snap; sampleClip(this.clips[name], f0, tA, false); tA.pos[1] *= rig.hipY / 0.96689; fk(rig, tA.rot, tA.pos, G0, P0); const a = this.riseYaw = wrapAngle(Math.atan2(P[N] - P[0], P[N + 2] - P[2]) - Math.atan2(P0[N] - P0[0], P0[N + 2] - P0[2])), cs = Math.cos(a), sn = Math.sin(a), x = P0[0] * scale, z = P0[2] * scale; this.riseX = x * cs + z * sn; this.riseZ = -x * sn + z * cs;
    for (let b = 1; b < NB; b++) toLocal(s.rot, G, b); qAxis(q1, 0, 0, 1, 0, -a); qMul(s.rot, 0, q1, 0, G, 0); s.pos[0] = P0[0]; s.pos[1] = (P[1] - gy) / scale; s.pos[2] = P0[2]; this.play(name, f0, rate); this.wasWhole = true; this.snapT = 0; this.snapLen = 0.5; this.snapGo = 1; for (const w of this.shake) { w.x = 0; w.v = 0; }
  }

  update(dt: number, c: Ctl, ground: Ground) {
    this.dt_ = dt;
    this.slide += ((c.phase > 0 && c.blow?.choke ? c.blow.choke : c.act && c.weapon !== 'bow' && c.guard < 0.5 ? this.actNow.v[45] * this.actW : 0) - this.slide) * damp(c.phase === 2 ? 26 : 7, dt);
    const { rig, pose, G, P, k } = this, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), sc = c.scale, S = k * sc; this.stepped = 0;
    // ---- where the legs are going
    const lx = c.vx * cs - c.vz * sn, lz = c.vx * sn + c.vz * cs, v = Math.hypot(lx, lz) / S; this.sp0 += (v - this.sp0) * damp(14, dt); const sp = this.sp0, attack = c.phase === 1 || c.phase === 2;
    const wantMv = c.air > 0 ? 0 : smooth((v - 0.22) / 0.55) * (attack ? smooth((v - 1.7) / 1.2) : 1); this.mv += (wantMv - this.mv) * damp(wantMv > this.mv ? 11 : 13, dt); let mv = this.mv; if (mv < 0.002) mv = 0;
    const ma = Math.atan2(lx, lz); if (v > 0.25) { const a = Math.abs(ma); if (a > 1.95) this.back = true; else if (a < 1.5) this.back = false; } const ha = v > 0.25 ? clamp(this.back ? wrapAngle(ma - Math.PI) : ma, -1.12, 1.12) : 0; this.hip = angleLerp(this.hip, ha * mv, damp(9, dt)); { const g = v > 0.25 ? (this.back ? wrapAngle(ma - Math.PI) : ma) : 0; this.go = angleLerp(this.go, g * mv, damp(13, dt)); }
    // ---- gait
    this.idleT += dt * (1 + c.tired * 0.9); const idle = this.clips.idle, id = sampleClip(idle, (this.idleT / idle.duration) * idle.frames, tA, true); id.pos[0] *= 0.55; id.pos[2] *= 0.5; mixPose(id, id, 0, pose);
    if (mv > 0) {
      let i = 0; while (i < 3 && sp > gaitV[i + 1]) i++; const w = smooth((sp - gaitV[i]) / (gaitV[i + 1] - gaitV[i])), a = this.clips[gaits[i]], b = this.clips[gaits[i + 1]], stride = lerp(a.stride, b.stride, w) * (sp < 1.36 ? lerp(0.62, 1, sp / 1.36) : 1), old = this.phase; const limp = c.limp[0] - c.limp[1];
      this.phase += ((this.back ? -1 : 1) * sp * dt) / stride; this.phase -= Math.floor(this.phase); const ph = this.phase + (limp * 0.07 * Math.sin(this.phase * TAU)) * 1, f = ph * 32; sampleClip(a, f, tB, true); if (w > 0) { sampleClip(b, f, tC, true); mixPose(tB, tC, w, tB); } mixPose(pose, tB, mv, pose);
      if (sp > 0.4) { const L = this.back ? 0.0 : 0.03, crossed = (x: number) => (this.back ? (old > x && this.phase <= x) || (old < this.phase && (old > x || this.phase <= x) && old < 0.5) : (old < x && this.phase >= x) || (old > this.phase && (old < x || this.phase >= x))); if (crossed(L)) this.stepped = 1; else if (crossed(L + 0.5)) this.stepped = 2; }
      if (limp && mv > 0.3) pose.pos[1] -= Math.abs(limp) * 0.035 * Math.max(0, Math.sin((this.phase + (limp > 0 ? 0 : 0.5)) * TAU));
    }
    if (k !== 1) { pose.pos[0] *= k; pose.pos[1] *= rig.hipY / 0.96689; pose.pos[2] *= k; }
    if (this.over) {
      const o = this.over, a = o.f, n = o.clip.frames; o.f += o.rate * dt * (n / o.clip.duration); if (o.f >= n - 1) { this.over = null; this.rootX = this.rootZ = 0; }
      else { const p = this.overPose; if (o.strip) { sampleClip(o.clip, a, p, false); const x = p.pos[0], z = p.pos[2]; sampleClip(o.clip, o.f, p, false); this.rootX = ((p.pos[0] - x) * k) / Math.max(1e-3, dt); this.rootZ = ((p.pos[2] - z) * k) / Math.max(1e-3, dt); p.pos[0] = p.pos[2] = 0; } else sampleClip(o.clip, o.f, p, false); p.pos[1] *= rig.hipY / 0.96689; return this.whole(dt, c, p); }
    }
    // ---- trunk intentions
    this.holdStep(dt, c);
    const st = (1 - mv) * c.guard, ty = this.tyaw.x, tp = this.tpitch.x, tr = this.troll.x, s = this.shake; for (let i = 0; i < 5; i++) s[i].step(0, dt); const o = this.blow_; let oX = 0, oHip = 0, oY = 0, oP = 0, oR = 0, oH = 0, oHy = 0, oDrop = 0, oZ = 0; if (o.t < o.T) { o.t += dt; const q = o.t / o.T, e = o.e = (o.t < 0.05 ? smooth(o.t / 0.05) : q < 0.3 ? 1 : 1 - smooth((q - 0.3) / 0.7)) * o.k; switch (o.at) {
      case 'head': case 'face': case 'neck': oH = o.z * 0.95 * e; oHy = -o.x * 1.0 * e; oP = o.z * 0.34 * e; oR = -o.x * 0.34 * e; oY = o.x * 0.25 * e; oDrop = 0.04 * e; break;
      case 'belly': case 'groin': oP = 0.72 * e; oH = 0.35 * e; oZ = -0.14 * e; oDrop = 0.10 * e; oR = -o.x * 0.2 * e; break;
      case 'thrown': oY = -0.95 * e; oP = -0.26 * e; oR = 0.16 * e; oH = 0.12 * e; oHy = 0.5 * e; oZ = -0.10 * e; oDrop = 0.03 * e; break;
      case 'back': oP = -0.42 * e; oH = -0.55 * e; oZ = 0.10 * e; oDrop = 0.04 * e; oY = o.s * 0.3 * e; break;
      case 'thigh': case 'shin': oDrop = 0.17 * e; oR = -o.s * 0.42 * e; oP = 0.34 * e; oY = -o.s * 0.3 * e; oH = 0.2 * e; break;
      default: { const tw = clamp(o.s * -o.z * 1.2 + o.x * 0.6, -1.05, 1.05); oY = tw * e; oP = o.z * 0.42 * e; oR = -o.x * 0.36 * e - o.s * 0.20 * e; oH = -o.z * 0.48 * e; oHy = -tw * 0.45 * e; oDrop = 0.07 * e; oHip = tw * 0.42 * e; oZ = o.z * 0.15 * e; } } oX = o.x * 0.13 * e; if (o.at === 'head' || o.at === 'face' || o.at === 'neck') oZ = o.z * 0.09 * e; } else o.e = 0; /* it goes through him to the hips, or it was only a slap on the arm */
    // leaning into speed and turns
    const ax = (lx - this.vlx) / Math.max(dt, 1e-3), az = (lz - this.vlz) / Math.max(dt, 1e-3); this.vlx = lx; this.vlz = lz; this.leanZ.to(clamp(az * 0.012 + (sp * 0.005 + 0.013 * Math.max(0, sp - 2.4) * (1 - 0.5 * c.ward)) * (this.back ? -1 : 1), -0.16, 0.34), 8, dt); this.leanX.to(clamp(ax * 0.012, -0.16, 0.16), 8, dt);
    const act = this.actStep(dt, c), aw = this.actW, lw = aw * act[8], crouch = clamp(c.crouch, 0, 1), dropTo = (0.045 * c.guard + 0.30 * crouch + (c.phase === 2 ? 0.085 + 0.05 * (c.blow?.power ?? 0) : c.phase === 1 ? 0.05 + 0.075 * (c.blow?.power ?? 0) * sat(c.u) : 0) + 0.05 * c.tired + s[4].x * 0.05 + oDrop * 1.3 + 0.02 * c.ward) * k; this.drop.to(dropTo, 13, dt);
    fk(rig, pose.rot, pose.pos, G0, P0);
    // ---- pelvis
    const heft = c.phase && c.blow ? sat(c.blow.power) : 0; /* the more there is behind a blow, the more of him goes into it: back and down over the rear foot, then through */ let py = this.hip - 0.30 * st * (1 - aw) + ty * 0.44 * (1 - mv * 0.6) + (c.phase === 1 || c.phase === 2 ? clamp(this.tyaw.v * (0.05 + 0.03 * heft), -0.34 - 0.2 * heft, 0.34 + 0.2 * heft) * (1 - mv * 0.5) : 0) /* the hips go first and drag the shoulders after them */ + oHip + act[4] * aw * 0.4 - Math.cos((this.phase - 0.03) * TAU) * (0.02 + 0.075 * sat((sp - 2.6) / 1.6)) * mv * (this.back ? 0.3 : 1) * (c.phase ? 0.4 : 1) * (1 - aw), pp = this.leanZ.x * 0.55 + tp * 0.22 + crouch * 0.25 + act[2] * lw, pr = -this.leanX.x * 0.6 + tr * 0.3 + Math.sin((this.phase - 0.03) * TAU) * 0.035 * sat((sp - 2.6) / 1.6) * mv * (1 - aw); /* a man at ease stands on one leg: that hip out and up, the other knee loose, the shoulders tipped back the other way; and after a while he changes legs */
    const easeT = (c.phase || c.air > 0 || c.kick >= 0 || c.bash >= 0 || c.draw > 0 ? 0 : 1) * (1 - mv) * (1 - st) * (1 - 0.8 * c.guard) * (1 - c.ward) * (1 - crouch) * (1 - lw * sat((0.93 - act[0]) * 30)) * (o.e > 0.02 ? 0 : 1); this.slack += (easeT - this.slack) * damp(5, dt); const g1 = glance(this.idleT, c.seed + 0.37, 7.3, 0.9), lean = this.slack * Math.sign(g1) * Math.min(1, Math.abs(g1) * 3); pr += 0.085 * lean; py -= 0.05 * lean; qEuler(q1, 0, pp, py, pr); qMul(G, 0, q1, 0, G0, 0); const bend = clamp(crouch, 0, 1);
    this.lunge.to(c.phase === 2 ? (0.17 + 0.06 * heft) * smooth(c.u * 1.8) : c.phase === 1 ? -0.075 - 0.075 * heft * sat(c.u) : c.phase === 3 ? 0.10 * (1 - c.u) : 0, c.phase === 2 ? 26 : 11, dt); const shz = this.lunge.x; P[0] = P0[0] * (1 - 0.5 * c.guard) + (attack ? ty * 0.02 : 0) + oX * k + 0.042 * lean * k; P[1] = lerp(P0[1] - this.drop.x, act[0] * (rig.hipY / 0.967) + (P0[1] - rig.hipY) * 0.4, lw) - 0.012 * Math.abs(lean) * k; P[2] = P0[2] + (shz + oZ + tp * -0.10 - bend * 0.10) * k * (1 - mv) + act[1] * k * lw;
    // ---- spine: rotations about the man's own upright axes, shared out along the back
    const Y = ty + oY + s[1].x * 0.35 + act[4] * aw, PT = tp + 0.03 * c.guard + this.leanZ.x + s[0].x * 0.35 + oP + 0.10 * c.tired + crouch * 0.30 + c.lean + act[3] * aw - 0.07 * sat((sp - 3.2) / 2) * mv, RL = tr - this.leanX.x * 0.5 + s[2].x * 0.35 + oR + act[5] * aw - 0.075 * lean; const runs = sat((sp - 2.6) / 1.6) * mv, damping = 1 - 0.55 * Math.max(c.guard, 0) * mv * (1 - 0.85 * runs), /* hips and shoulders wind against each other at every stride, more the faster he goes */ wind = Math.cos((this.phase - 0.03) * TAU) * (0.085 * mv + 0.20 * runs) * (this.back ? 0.4 : 1) * (c.phase ? 0.3 : 1) * (1 - aw), bob = Math.sin((this.phase - 0.03) * TAU) * (0.035 * mv + 0.05 * runs);
    for (let i = 1; i <= 3; i++) {
      const f = i === 1 ? 0.35 : i === 2 ? 0.7 : 1, o = PARENT[i] * 3; qRot(v1, 0, G, PARENT[i] * 4, rig.off[i * 3], rig.off[i * 3 + 1], rig.off[i * 3 + 2]); P[i * 3] = P[o] + v1[0]; P[i * 3 + 1] = P[o + 1] + v1[1]; P[i * 3 + 2] = P[o + 2] + v1[2];
      // captured sway, calmed when on guard, then ours on top
      qNlerp(q2, 0, ID, 0, G0, i * 4, damping); qEuler(q1, 0, lerp(pp, PT, f), lerp(py, Y, f) + wind * f, lerp(pr, RL, f) + bob * f); qMul(G, i * 4, q1, 0, q2, 0);
    }
    // ---- head: looks where the man looks
    let hy = Y * 0.35, hp = PT * 0.25; if (c.look > 0) { const dx = c.lookX - c.x, dz = c.lookZ - c.z, dy = c.lookY - (c.y + 1.62 * S), a = wrapAngle(Math.atan2(dx, dz) - c.yaw), e = -Math.atan2(dy, Math.hypot(dx, dz)); hy = lerp(hy, clamp(a, Y - 1.15, Y + 1.15), c.look); hp = lerp(hp, clamp(e, -0.7, 0.75), c.look); } else hp += c.aimPitch * 0.5; hp += s[3].x * 0.5 + 0.12 * c.tired; if (aw > 0) { hy = lerp(hy, Y + act[7], aw * (1 - 0.6 * c.look)); hp = lerp(hp, PT + act[6], aw * (1 - 0.6 * c.look)); } hy += oHy; hp += oH; { const q = o.e > 0.02 ? 70 : 13; this.hy += (hy - this.hy) * damp(q, dt); this.hpz += (hp - this.hpz) * damp(q, dt); }
    for (const b of [B.neck, B.head]) { const p = PARENT[b]; qRot(v1, 0, G, p * 4, rig.off[b * 3], rig.off[b * 3 + 1], rig.off[b * 3 + 2]); for (let i = 0; i < 3; i++) P[b * 3 + i] = P[p * 3 + i] + v1[i]; const f = b === B.neck ? 0.45 : 1; qNlerp(q2, 0, ID, 0, G0, b * 4, 0.35 * damping); qEuler(q1, 0, lerp(PT, this.hpz, f), lerp(Y, this.hy, f), lerp(RL, RL * 0.2 + oR * 0.7, f)); qMul(G, b * 4, q1, 0, q2, 0); }
    // ---- arms as captured, hung on the new trunk
    for (let b: number = B.clavL; b <= B.farmRollR; b++) { const p = PARENT[b]; if (b === B.uarmL || b === B.uarmR) { qAxis(q3, 0, 0, 0, 1, (b === B.uarmL ? -1 : 1) * 0.16); qMul(q2, 0, q3, 0, pose.rot, b * 4); qMul(G, b * 4, G, p * 4, q2, 0); } else qMul(G, b * 4, G, p * 4, pose.rot, b * 4); qRot(v1, 0, G, p * 4, rig.off[b * 3], rig.off[b * 3 + 1], rig.off[b * 3 + 2]); for (let i = 0; i < 3; i++) P[b * 3 + i] = P[p * 3 + i] + v1[i]; }
    qMul(G, B.handR * 4, G, B.farmR * 4, pose.rot, B.handR * 4); qRot(v1, 0, G, B.farmR * 4, rig.off[B.handR * 3], rig.off[B.handR * 3 + 1], rig.off[B.handR * 3 + 2]); for (let i = 0; i < 3; i++) P[B.handR * 3 + i] = P[B.farmR * 3 + i] + v1[i];
    // ---- weapon and shield
    { const t = Math.cos((this.phase - 0.03) * TAU), run = sat((sp - 1.4) / 3); this.swingA = (this.back ? 0.4 : 1) * mv * (1 - aw) * (0.055 + 0.13 * run) * (1 - 0.62 * c.guard * (1 - run * 0.5)) * (1 - c.ward) * (c.phase || c.draw > 0 || c.bash >= 0 ? 0 : 1); this.swing += (t * this.swingA - this.swing) * damp(18, dt); }
    this.arms(dt, c); if (aw > 0.01) for (const s of [0, 1] as const) { const w = aw * act[9 + s], o = 27 + s * 9; if (w < 0.01) continue; let hx = act[o] * k, hy_ = act[o + 1] * k, hz_ = act[o + 2] * k; if (c.act === 'carry') { /* what he carries rides on his chest and leans when he leans: the hand goes where it is */ const wide = (rig.off[B.clavL * 3] + rig.off[B.uarmL * 3]) / (0.185 * k); qRot(v1, 0, G, B.spine3 * 4, hx - (1 - Math.min(1, wide)) * 0.19 * k, hy_ - 1.182 * k, hz_ + 0.02 * k); hx = P[9] + v1[0]; hy_ = P[10] + v1[1]; hz_ = P[11] + v1[2]; } this.hand(s, hx, hy_, hz_, act[o + 3], act[o + 4], act[o + 5], act[o + 6], act[o + 7], act[o + 8], w); if (s) this.regripR(c, w); else this.regripL(c, w); }
    // ---- feet
    this.legs(dt, c, ground, mv, st, act, lw);
    for (const b of [B.uarmL, B.uarmR, B.handL, B.handR, B.farmL, B.farmR]) toLocal(pose.rot, G, b); this.ease(dt, c, false); this.finish(c);
  }
  private actNow = new Stance(); private actTo = new Stance(); private actW = 0; /** how far he has let himself stand easy */ private slack = 0;
  private actStep(dt: number, c: Ctl): Float32Array { const f = c.act ? ACTS[c.act !== 'stand' || !c.weapon || c.weapon === 'fist' || c.weapon === 'bow' ? c.act : c.weapon === 'spear' || c.weapon === 'pole' ? 'post' : 'low'] : undefined; if (f) { this.actTo.reset(); f(c.actT, this.actTo, c.seed); if (c.weapon && c.weapon !== 'fist') bearing(this.actTo, c.act, c.seed, c.weapon === 'spear' || c.weapon === 'pole', c.weapon === 'bow', c.shield); if (this.actW < 0.01) this.actNow.v.set(this.actTo.v); else this.actNow.toward(this.actTo, damp(c.actRate * 1.6, dt)); } this.actW += ((f ? 1 : 0) - this.actW) * damp(c.actRate, dt); if (!f && this.actW < 0.005) this.actW = 0; else if (f && this.actW > 0.995) this.actW = 1; return this.actNow.v; }
  /** Springs that carry the weapon between poses; blows are followed exactly. */
  private holdStep(dt: number, c: Ctl) {
    const h = H1, g = c.weapon ?? 'fist'; let w = 11; if (c.phase === 1 && c.blow) { blowPose(c.blow, 1, 0, h); w = clamp(3.6 / Math.max(0.08, c.wind), 8, 24); } else if (c.phase === 2 && c.blow) blowPose(c.blow, 2, c.u, h); else { guardPose(g, c.guard, c.ward, c.shield, c.aimPitch, c.wardX, c.wardY, c.left, h, c.style); if (c.phase === 3) w = 9.5; else if (c.ward > 0.5) w = 19; const br = Math.sin(this.idleT * 1.9) * (0.004 + 0.012 * c.tired); h.py += br; h.pz += br * 0.4; if (c.bash >= 0) { h.pz -= 0.05; h.yaw = -0.7 * Math.sin(sat(c.bash) * 3.14); h.pitch += 0.2; } }
    const O = this.blow_; if (O.e > 0.02 && O.at === 'thrown') { const e = Math.min(1, O.e); h.px -= 0.30 * e; h.py += 0.20 * e; h.pz -= 0.34 * e; h.yx -= 1.1 * e; h.yy += 0.5 * e; h.yz -= 1.0 * e; h.fix(); w = 26; } else if (O.e > 0.02 && c.phase !== 2 && c.phase !== 1) { /* the hands forget what they were doing */ const e = Math.min(1.25, O.e), low = O.at === 'belly' || O.at === 'groin' ? 0.10 : O.at === 'head' || O.at === 'face' ? 0.20 : 0.26, mine = O.s < -0.1 ? 1.35 : 1; h.py -= low * e * mine; h.pz -= (O.at === 'belly' || O.at === 'groin' ? 0.16 : 0.03) * e; h.px += (-0.10 * mine + O.x * 0.12) * e; h.yy -= 0.75 * e * mine; h.yx -= 0.45 * e; h.yz += 0.25 * e; h.fix(); w = Math.max(w, 9 + 15 * e); }
    qBasisHold(q1, h);
    if (c.phase === 2 && c.blow) {
      if (this.lastPhase !== 2) { for (let i = 0; i < 3; i++) this.oP[i] = this.hp[i] - [h.px, h.py, h.pz][i]; qMulConjB(this.oQ, 0, this.hq, 0, q1, 0); this.oT = [this.tyaw.x - h.yaw, this.tpitch.x - h.pitch, this.troll.x - h.roll]; }
      const r = 1 - smooth(c.u / 0.32), v = this.hv; qLog(v1, 0, this.oQ, 0); qExp(q2, 0, v1[0] * r, v1[1] * r, v1[2] * r); qMul(this.hq, 0, q2, 0, q1, 0); const n = [h.px + this.oP[0] * r, h.py + this.oP[1] * r, h.pz + this.oP[2] * r]; if (dt > 0) for (let i = 0; i < 3; i++) { v[i] = clamp((n[i] - this.hp[i]) / dt, -12, 12); this.hp[i] = n[i]; }
      const set = (s: Spring, x: number) => { if (dt > 0) s.v = clamp((x - s.x) / dt, -9, 9); s.x = x; }; set(this.tyaw, h.yaw + this.oT[0] * r); set(this.tpitch, h.pitch + this.oT[1] * r); set(this.troll, h.roll + this.oT[2] * r); this.hw.fill(0);
    } else {
      if (this.lastPhase === 2) { for (let i = 0; i < 3; i++) this.hv[i] *= 0.45; this.tyaw.v *= 0.4; this.tpitch.v *= 0.4; }
      spring3(this.hp, 0, this.hv, 0, h.px, h.py, h.pz, w, dt);
      // orientation spring on the rotation vector
      const n = Math.max(1, Math.ceil(dt * w * 1.5)), d = dt / n; for (let i = 0; i < n; i++) { qMulConjB(q2, 0, q1, 0, this.hq, 0); qLog(v1, 0, q2, 0); for (let j = 0; j < 3; j++) this.hw[j] += (w * w * v1[j] - 2 * w * this.hw[j]) * d; qExp(q3, 0, this.hw[0] * d, this.hw[1] * d, this.hw[2] * d); qMul(q2, 0, q3, 0, this.hq, 0); qNormalize(q2, 0); this.hq.set(q2); }
      this.tyaw.to(h.yaw, w * 0.9, dt); this.tpitch.to(h.pitch, w * 0.9, dt); this.troll.to(h.roll, w * 0.9, dt);
    }
    this.lastPhase = c.phase; const on = Number.isNaN(h.left) ? 0 : 1; this.leftOn += (on - this.leftOn) * damp(12, dt); if (on) this.left.to(h.left, 12, dt);
    qRot(v1, 0, this.hq, 0, 0, 1, 0); qRot(v2, 0, this.hq, 0, 0, 0, 1); const o = this.h; o.px = this.hp[0]; o.py = this.hp[1]; o.pz = this.hp[2]; o.yx = v1[0]; o.yy = v1[1]; o.yz = v1[2]; o.zx = v2[0]; o.zy = v2[1]; o.zz = v2[2];
  }
  /** A blow is struck back: throw the weapon the other way. */
  rebound(k: number) { for (let i = 0; i < 3; i++) this.hv[i] = clamp(-this.hv[i] * k, -5, 5); this.tyaw.v = -this.tyaw.v * k * 0.7; this.tpitch.v = -this.tpitch.v * k * 0.7; this.lastPhase = 3; }

  /** how far the right hand has swung ahead of the body; the left goes the other way */ private swing = 0; private swingA = 0; /** where the shield thinks the shoulder still is */ private sag = 0;
  private arms(dt: number, c: Ctl) {
    const { rig, G, P, h, k } = this, bow = c.weapon === 'bow';
    // where the chest has gone compared with a man standing still: held things go with it
    qRot(v1, 0, G, B.spine3 * 4, 0, 0.25, 0); const cx = P[9] + v1[0], cy = P[10] + v1[1], cz = P[11] + v1[2]; this.shift[0] = (cx - 0) * 0.85; this.shift[1] = cy - 1.432 * k; this.shift[2] = (cz + 0.02) * 0.8; if (this.blow_.e > 0.02 && c.phase !== 2) { this.shift[1] -= 0.10 * this.blow_.e; this.shift[2] -= 0.05 * this.blow_.e; }
    const sx = this.shift[0], sy = this.shift[1], sz = this.shift[2];
    if (c.weapon && !bow) {
      const w0 = this.swing, gx = h.px * k + sx * 0.6 + Math.max(0, w0) * 0.25, gy = h.py * k + sy + Math.abs(w0) * 0.22, gz = h.pz * k + sz * 0.6 + w0 * lerp(1.15, 0.4, this.leftOn), any = c.weapon === 'spear' || c.weapon === 'pole'; let zx = h.zx, zy = h.zy, zz = h.zz;
      if (any) { zx = gx - P[B.uarmR * 3] * 1.1; zy = gy - P[B.uarmR * 3 + 1] + 0.1; zz = gz - P[B.uarmR * 3 + 2] + 0.12; }
      this.hand(1, gx, gy, gz, h.yx, h.yy, h.yz, zx, zy, zz, c.armR, -1, 0, c.weapon === 'fist' ? 0.8 : 0); this.gripR = 1;
      // the weapon stays in the fist even when the arm cannot reach
      this.wp[0] = this.gp[0]; this.wp[1] = this.gp[1]; this.wp[2] = this.gp[2]; this.wq.set(this.hq); if (c.armR < 0.99) { qMulConjB(q1, 0, G, B.handR * 4, this.basis(1), 0); qNlerp(this.wq, 0, q1, 0, this.hq, 0, c.armR); }
    } else if (c.weapon === null) { this.gripR = 0.42; this.hang(1, c); }
    const L = B.uarmL * 3;
    if (c.shield) {
      const op = c.phase === 2 ? smooth(c.u * 1.5) * (c.bigShield ? 0.62 : 0.85) : c.phase === 3 ? (1 - c.u) * 0.6 : 0; const ope = Math.max(op, c.loose * 0.95, c.phase === 1 ? c.show * smooth(sat(c.u * 1.8)) : 0); const at = c.act === 'charge' || c.act === 'bear' ? this.actW : this.actNow.v[46] * this.actW; /* running at them, the shield goes first */ bracePose(Math.max(c.guard, at), Math.max(c.ward, c.act === 'charge' ? at * 0.12 : c.act === 'bear' ? at * 0.5 : 0), c.bigShield, c.aimPitch, c.wardX, ope * (1 - c.ward), BR); const b = this.br, r = damp(c.ward > 0.5 || c.loose > 0.5 ? 20 : c.phase === 2 ? 16 : 11, dt); for (const n of KEYS) b[n] += (BR[n] - b[n]) * r;
      let ex = b.ex, ey = b.ey, ez = b.ez, l = 1 / Math.hypot(ex, ey, ez); const ba = c.bash >= 0 ? Math.sin(sat(c.bash) * 3.1416) : 0; this.sag += (sy - this.sag) * damp(c.bigShield ? 9 : 13, dt); const late = clamp((this.sag - sy) * (c.bigShield ? 5 : 3.4), -0.3, 0.3); /* it is heavy: the shoulder drops and it comes after */ for (let i = 0, m = Math.max(1, Math.ceil(dt * 90)), d = dt / m; i < m; i++) for (let j = 0; j < 3; j++) { this.buckV[j] += (-520 * this.buck[j] - 19 * this.buckV[j]) * d; this.buck[j] = clamp(this.buck[j] + this.buckV[j] * d, -0.6, 0.6); } const bk = this.buck; ez = ez * l + ba * 0.7 - this.swing * 1.7 - bk[0] * 2.1; ex *= l; ey = ey * l + ba * 0.35 + late; l = 1 / Math.hypot(ex, ey, ez); ex *= l; ey *= l; ez *= l; const yw = this.tyaw.x * 0.35, cw = Math.cos(yw), sw = Math.sin(yw);
      const u = rig.uarm, tx = P[L] + (ex * cw + ez * sw) * u, ty = P[L + 1] + ey * u, tz = P[L + 2] + (-ex * sw + ez * cw) * u; let nx = b.nx * cw + b.nz * sw, ny = b.ny, nz = -b.nx * sw + b.nz * cw; nx -= bk[1] * 1.6; ny += bk[2] * 1.5; l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l; let fx = b.fx * cw + b.fz * sw, fy = b.fy, fz = -b.fx * sw + b.fz * cw; const d = fx * nx + fy * ny + fz * nz; fx -= nx * d; fy -= ny * d; fz -= nz * d; l = 1 / Math.hypot(fx, fy, fz); fx *= l; fy *= l; fz *= l;
      aim(rig, G, P, B.uarmL, B.farmL, tx, ty, tz, ex * 0.3 + 0.5, -1, -0.4); P[B.farmL * 3] = tx; P[B.farmL * 3 + 1] = ty; P[B.farmL * 3 + 2] = tz; const F = rig.farm, hx = tx + fx * F, hyy = ty + fy * F, hz = tz + fz * F; aim(rig, G, P, B.farmL, B.handL, hx, hyy, hz, -nx, -ny, -nz); P[B.handL * 3] = hx; P[B.handL * 3 + 1] = hyy; P[B.handL * 3 + 2] = hz;
      // X = -f, Y = N x X
      /* the forearm slants in the straps; the shield itself hangs nearly plumb until it is needed */ const pl = 0.65 * (1 - c.ward); let X = -fx, Y = -fy * (1 - pl), Z = -fz; { const e = X * nx + Y * ny + Z * nz; X -= nx * e; Y -= ny * e; Z -= nz * e; const m = 1 / Math.hypot(X, Y, Z); X *= m; Y *= m; Z *= m; } const ux = ny * Z - nz * Y, uy = nz * X - nx * Z, uz = nx * Y - ny * X; qFromBasis(this.sq, 0, X, Y, Z, ux, uy, uz, nx, ny, nz); const o = (c.centre ? 0.268 : 0.09) * k, w = 0.055 * k; this.sp[0] = tx + fx * o + nx * w; this.sp[1] = ty + fy * o + ny * w; this.sp[2] = tz + fz * o + nz * w;
      // fist round the grip at the rim
      const ax = uy * fz - uz * fy, ay = uz * fx - ux * fz, azz = ux * fy - uy * fx; qFromBasis(q1, 0, ax, ay, azz, ux, uy, uz, fx, fy, fz); qMulConjB(G, B.handL * 4, q1, 0, this.basis(0), 0); this.gripL = 1; this.hl[0] = hx; this.hl[1] = hyy; this.hl[2] = hz;
    } else if (bow) {
      // the bow lives in the left hand; the right draws to the cheek
      const dr = c.draw, a = Math.max(c.guard * 0.35, dr > 0 ? 1 : 0), pt = c.aimPitch, fx = 0.06, fy = -Math.sin(pt), fz = Math.cos(pt), S = P[L + 1], gx = lerp(h.px * k, 0.10 * k + fx * 0.6, a) + sx * 0.5, gy = lerp(h.py * k + sy, S + 0.02 + fy * 0.6, a), gz = lerp(h.pz * k, 0.05 + fz * 0.58 * k, a), yx = lerp(-0.2, -0.12, a), yy = 1, yz = lerp(0.4, Math.sin(pt), a); this.hand(0, gx, gy, gz, yx, yy, yz, 0.05, fy, fz, c.armL); this.wp.set(this.gp); qMul(this.wq, 0, G, B.handL * 4, this.basis(0), 0); this.gripL = 1;
      if (dr > 0) { const t = smooth(dr), cxx = -0.06 * k, cyy = P[B.head * 3 + 1] - 0.03, czz = P[B.head * 3 + 2] + 0.06, nx = lerp(gx - 0.02, cxx, t), ny = lerp(gy, cyy, t), nz = lerp(gz - 0.18, czz - 0.02, t); this.hand(1, nx, ny, nz, 0.25, 0.95, 0.1, gx - nx, gy - ny, gz - nz, 1, -1, 0.1); this.gripR = 0.8; } else this.gripR = 0.4;
    } else if (this.leftOn > 0.02 && c.weapon) {
      const y = this.left.x, gx = this.wp[0] + h.yx * y * k, gy = this.wp[1] + h.yy * y * k, gz = this.wp[2] + h.yz * y * k, zx = gx - P[L], zy = gy - P[L + 1] + 0.25, zz = gz - P[L + 2] + 0.15; const w = this.leftOn; if (w > 0.98) this.hand(0, gx, gy, gz, h.yx, h.yy, h.yz, zx, zy, zz, c.armL); else { const hx = P[L] + 0.05, hy2 = P[L + 1] - 0.45 * k, hz2 = P[L + 2] + 0.14; this.hand(0, lerp(hx, gx, w), lerp(hy2, gy, w), lerp(hz2, gz, w), h.yx, h.yy, h.yz, zx, zy, zz, c.armL); } this.gripL = w;
    } else {
      // a free arm: loose when walking, held ready when fighting
      const w = c.guard * c.armL; this.gripL = 0.3 + 0.6 * w; if (w > 0.02) { const fist = c.weapon === null || c.weapon === 'fist'; const ro = this.tyaw.x * 0.5, gx = (fist ? 0.13 : 0.25 + 0.10 * Math.sin(ro)) * k + sx, gy = (fist ? 1.40 : 1.13) * k + sy + 0.10 * c.ward, gz = (fist ? 0.40 : 0.33 - 0.16 * Math.max(0, ro)) * k + sz; const hx = P[B.farmL * 3] + (G[0] * 0), a = w; void hx; qRot(v1, 0, G, B.farmL * 4, rig.off[B.handL * 3], rig.off[B.handL * 3 + 1], rig.off[B.handL * 3 + 2]); this.hand(0, lerp(P[B.farmL * 3] + v1[0], gx, a), lerp(P[B.farmL * 3 + 1] + v1[1], gy, a), lerp(P[B.farmL * 3 + 2] + v1[2], gz, a), -0.35, 0.92, -0.1, -0.22, fist ? 0.75 : 0.30, 0.92, 1, 1, 0, 1); }
      else { qMul(G, B.handL * 4, G, B.farmL * 4, this.pose.rot, B.handL * 4); qRot(v1, 0, G, B.farmL * 4, rig.off[B.handL * 3], rig.off[B.handL * 3 + 1], rig.off[B.handL * 3 + 2]); for (let i = 0; i < 3; i++) P[B.handL * 3 + i] = P[B.farmL * 3 + i] + v1[i]; this.gripL = 0.42; this.hang(0, c); }
    }
  }
  private bas: (Float32Array | null)[] = [null, null];
  /** Weapon axes in the closed fist's rest frame. */
  private basis(s: 0 | 1): Float32Array { let b = this.bas[s]; if (b) return b; const g = this.rig.grip[s], y = [g[3], g[4], g[5]], z = [g[6], g[7], g[8]], x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; b = new Float32Array(4); qFromBasis(b, 0, x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]); qNormalize(b, 0); this.bas[s] = b; return b; }
  private gp = new Float32Array(3);
  /** Close a fist at a point, the haft along y and the knuckles towards z, and bring the arm there. */
  /** An empty hand hangs with its thumb to the front and its palm to the thigh, fingers half closed; and it hangs by the side, not out from it. */
  private hang(s: 0 | 1, c: Ctl) { const P = this.P, H = (s ? B.handR : B.handL) * 3, d = s ? -1 : 1, still = 1 - this.mv, stout = c.scale * this.k; this.hand(s, lerp(P[H], d * 0.255 * stout, 0.65 * still) + 0, P[H + 1] - 0.075, P[H + 2] + 0.02, -d * 0.16, -0.12, 1, -d * 0.10, -1, 0.05, 1); }
  /** how far each hand is turned on its forearm */ readonly turn = [0, 0]; readonly sw = [0, 0];
  private hand(s: 0 | 1, gx: number, gy: number, gz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number, w: number, side = s ? -1 : 1, lift = 0, tuck = 0) {
    const { rig, G, P } = this, U = s ? B.uarmR : B.uarmL, F = s ? B.farmR : B.farmL, H = s ? B.handR : B.handL, Cl = s ? B.clavR : B.clavL, g = rig.grip[s]; q4.set(G.subarray(H * 4, H * 4 + 4)); let l = 1 / Math.hypot(yx, yy, yz); yx *= l; yy *= l; yz *= l; const d = zx * yx + zy * yy + zz * yz; zx -= yx * d; zy -= yy * d; zz -= yz * d; l = Math.hypot(zx, zy, zz); if (l < 1e-3) { zx = 0; zy = -yz; zz = yy; l = Math.hypot(zy, zz) || 1; } l = 1 / l; zx *= l; zy *= l; zz *= l;
    const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx; qFromBasis(q1, 0, xx, xy, xz, yx, yy, yz, zx, zy, zz); qMulConjB(q2, 0, q1, 0, this.basis(s), 0); qRot(v1, 0, q2, 0, g[0], g[1], g[2]); let tx = gx - v1[0], ty = gy - v1[1], tz = gz - v1[2];
    // the shoulder goes with the arm
    const dx = tx - P[U * 3], dy = ty - P[U * 3 + 1], dz = tz - P[U * 3 + 2], up = clamp(dy * 0.9 + 0.12, -0.12, 0.45) * w, fw = clamp(dz * 0.55, -0.22, 0.42) * w; if (Math.abs(up) + Math.abs(fw) > 0.01) { qEuler(q3, 0, 0, side * -fw, side * up); qMul(v4, 0, q3, 0, G, Cl * 4); G.set(v4, Cl * 4); qRot(v2, 0, G, Cl * 4, rig.off[U * 3], rig.off[U * 3 + 1], rig.off[U * 3 + 2]); for (let i = 0; i < 3; i++) P[U * 3 + i] = P[Cl * 3 + i] + v2[i]; } void dx;
    if (w < 1) { tx = lerp(P[H * 3], tx, w); ty = lerp(P[H * 3 + 1], ty, w); tz = lerp(P[H * 3 + 2], tz, w); }
    const hi = clamp((ty - P[U * 3 + 1]) * 2.2 + lift, -0.3, 1); let ox = side * lerp(0.85 + 0.2 * hi, 0.22, tuck), oy = lerp(-0.75 + 0.85 * hi, -1, tuck), oz = lerp(-0.45 + 0.1 * hi, -0.6, tuck); limbIK(rig, G, P, U, F, H, tx, ty, tz, ox, oy, oz);
    HB.set(q2); // the wrist bends only so far;
    // the forearm turns only so far: past that the elbow swings to help, and past that the hand gives up some of its angle
    const T = this.turn, off = rig.off, il = 1 / Math.hypot(off[H * 3], off[H * 3 + 1], off[H * 3 + 2]), bx = off[H * 3] * il, by = off[H * 3 + 1] * il, bz = off[H * 3 + 2] * il, roll = () => { q2.set(HB); { const fx = P[H * 3] - P[F * 3], fy = P[H * 3 + 1] - P[F * 3 + 1], fz = P[H * 3 + 2] - P[F * 3 + 2], fl = 1 / (Math.hypot(fx, fy, fz) || 1); qRot(v2, 0, q2, 0, g[6], g[7], g[8]); const co = clamp((fx * v2[0] + fy * v2[1] + fz * v2[2]) * fl, -1, 1), a = Math.acos(co), lim = 1.05; if (a > lim) { qFromTo(q3, 0, v2[0], v2[1], v2[2], fx * fl, fy * fl, fz * fl); qLog(v3, 0, q3, 0); const r = (a - lim) / a; qExp(q3, 0, v3[0] * r, v3[1] * r, v3[2] * r); qMul(v4, 0, q3, 0, q2, 0); q2.set(v4); } } const i = F * 4, ax = -G[i], ay = -G[i + 1], az = -G[i + 2], aw = G[i + 3], X = q2[0], Y = q2[1], Z = q2[2], W = q2[3]; const rx = aw * X + ax * W + ay * Z - az * Y, ry = aw * Y - ax * Z + ay * W + az * X, rz = aw * Z + ax * Y - ay * X + az * W, rw = aw * W - ax * X - ay * Y - az * Z; let t = 2 * Math.atan2(rx * bx + ry * by + rz * bz, rw); t = wrapAngle(t); const near = t + Math.round((T[s] - t) / 6.2832) * 6.2832; return Math.abs(t) > 2.8 && Math.abs(near) < 3.5 ? near : t; };
    let t = roll(), sw = 0; if (Math.abs(t) > 1.2) { let ux = P[H * 3] - P[U * 3], uy = P[H * 3 + 1] - P[U * 3 + 1], uz = P[H * 3 + 2] - P[U * 3 + 2]; const n = 1 / (Math.hypot(ux, uy, uz) || 1); ux *= n; uy *= n; uz *= n; const t0 = t, at = (v: number) => { sw = v; qAxis(q3, 0, ux, uy, uz, v); qRot(v3, 0, q3, 0, ox, oy, oz); limbIK(rig, G, P, U, F, H, tx, ty, tz, v3[0], v3[1], v3[2]); T[s] = t; t = roll(); };
      for (let it = 0; it < 3 && Math.abs(t) > 1.25; it++) { const v = clamp(sw + t - Math.sign(t) * 1.2, -SWING, SWING); if (v === sw) break; at(v); } if (Math.abs(t) > 1.9) { const v = sw, r = Math.abs(t); T[s] = t = t0; at(clamp(Math.sign(t0) * 1.2 - t0, -SWING, SWING)); if (Math.abs(t) > r) at(v); if (Math.abs(t) > Math.abs(t0)) at(0); } } T[s] = t; this.sw[s] = sw;
    if (Math.abs(t) > 1.75) { const n = 1 / (Math.hypot(P[H * 3] - P[F * 3], P[H * 3 + 1] - P[F * 3 + 1], P[H * 3 + 2] - P[F * 3 + 2]) || 1); qAxis(q3, 0, (P[H * 3] - P[F * 3]) * n, (P[H * 3 + 1] - P[F * 3 + 1]) * n, (P[H * 3 + 2] - P[F * 3 + 2]) * n, Math.sign(t) * 1.75 - t); qMul(v4, 0, q3, 0, q2, 0); q2.set(v4); }
    G.set(q2, H * 4); if (w < 1) qNlerp(G, H * 4, q4, 0, q2, 0, w); qRot(v1, 0, G, H * 4, g[0], g[1], g[2]); for (let i = 0; i < 3; i++) this.gp[i] = P[H * 3 + i] + v1[i];
  }

  /** The floor he stands on has gone from one place to another, and round by so much, and taken his feet with it. */
  carried(x0: number, z0: number, x1: number, z1: number, turn: number) { const c = Math.cos(turn), s = Math.sin(turn), m = (x: number, z: number): [number, number] => { const a = x - x0, b = z - z0; return [x1 + a * c + b * s, z1 - a * s + b * c]; }; for (const f of this.feet) { [f.x, f.z] = m(f.x, f.z); [f.sx, f.sz] = m(f.sx, f.sz); [f.tx, f.tz] = m(f.tx, f.tz); [f.lx, f.lz] = m(f.lx, f.lz); f.yaw += turn; f.syaw += turn; f.tyaw += turn; } }
  private legs(dt: number, c: Ctl, ground: Ground, mv: number, st: number, act: Float32Array, lw: number) {
    const { rig, G, P, k } = this, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), S = c.scale; if (!this.started) { this.started = true; for (let i = 0; i < 2; i++) { const f = this.feet[i], o = i ? -0.13 : 0.13; f.x = f.tx = c.x + o * cs * S; f.z = f.tz = c.z - o * sn * S; f.yaw = f.tyaw = c.yaw; f.t = 1; } }
    const strike = c.phase === 2 || c.phase === 1, air = (this.airW += ((c.air > 0 ? 1 : 0) - this.airW) * damp(c.air > 0 ? 16 : 22, dt)), hx = Math.cos(this.go), hs = Math.sin(this.go); let lowest = 0; const tgt: number[][] = [];
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], sd = i ? -1 : 1, F = i ? B.footR : B.footL, wide = 1 + 0.35 * c.crouch; // where the foot wants to stand
      let ox = (i ? lerp(-0.125, -0.165, c.guard) : lerp(0.125, 0.115, c.guard)) * wide, oz = i ? -0.23 * c.guard - 0.02 : 0.24 * c.guard + 0.02, oy = i ? lerp(-0.22, -0.72, c.guard) : lerp(0.2, 0.10, c.guard); if (c.phase === 2 && !i) oz += 0.30; else if (c.phase === 3 && !i) oz += 0.22 * (1 - c.u); ox *= k * S; oz *= k * S;
      const lead = Math.min(0.24, f.dur + 0.04), wx = c.x + ox * cs + oz * sn + c.vx * lead, wz = c.z - ox * sn + oz * cs + c.vz * lead, wy = c.yaw + oy;
      if (mv > 0.9 || c.air > 0) { // the gait decides; keep the print under the foot
        const a = P0[F * 3], b = P0[F * 3 + 2], ax = a * hx + b * hs, az = -a * hs + b * hx; f.x = c.x + (ax * cs + az * sn) * S; f.z = c.z + (-ax * sn + az * cs) * S; f.yaw = c.yaw + this.hip + oy * 0.3; f.t = 1; f.tx = f.x; f.tz = f.z; f.tyaw = f.yaw;
      } else if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.dur); if (f.t < 0.7) { f.tx += (wx - f.tx) * damp(14, dt); f.tz += (wz - f.tz) * damp(14, dt); f.tyaw = wy; } const e = smooth(f.t); f.x = lerp(f.sx, f.tx, e); f.z = lerp(f.sz, f.tz, e); f.yaw = angleLerp(f.syaw, f.tyaw, e); if (f.t >= 1) this.stepped = i + 1; }
      else { const o = this.feet[1 - i], d = Math.hypot(wx - f.x, wz - f.z) / (k * S), ya = Math.abs(wrapAngle(wy - f.yaw)), od = Math.hypot(o.x - c.x, o.z - c.z); if (((d > (strike ? 0.13 : 0.17) || ya > 0.62) && o.t >= 1) || d > 0.46) { f.t = 0; f.sx = f.x; f.sz = f.z; f.syaw = f.yaw; f.tx = wx; f.tz = wz; f.tyaw = wy; f.dur = strike ? 0.13 : clamp(0.27 - 0.05 * Math.hypot(c.vx, c.vz), 0.15, 0.27); } void od; void sd; }
      // blend captured foot and planted foot, both in the character's frame
      const wdx = (f.x - c.x) / S, wdz = (f.z - c.z) / S, px = wdx * cs - wdz * sn, pz = wdx * sn + wdz * cs, lift = f.t < 1 ? Math.sin(f.t * Math.PI) * 0.085 * k : 0, a = P0[F * 3], b = P0[F * 3 + 2], gx = a * hx + b * hs, gz = -a * hs + b * hx; let X = lerp(px, gx, mv), Y = lerp(rig.ankle + lift, P0[F * 3 + 1], mv), Z = lerp(pz, gz, mv);
      const gw = (ground(c.x + (X * cs + Z * sn) * S, c.z + (-X * sn + Z * cs) * S) - c.y) / S, dy = clamp(gw, -0.45, 0.45) * (1 - air); Y += dy; lowest = Math.min(lowest, dy);
      // a foot that has come down stays where it came down until it is lifted
      { const E = F + 1, low = P0[E * 3 + 1] < 0.050 * k, hold = mv > 0.55 && air < 0.1 && lw < 0.3 && c.kick < 0; const e0 = P0[E * 3], e2 = P0[E * 3 + 2], ex = e0 * hx + e2 * hs, ez = -e0 * hs + e2 * hx, tx = c.x + (ex * cs + ez * sn) * S, tz = c.z + (-ex * sn + ez * cs) * S;
        if (hold && low) { if (!f.on && !f.slid) { f.on = true; f.lx = tx + f.ox; f.lz = tz + f.oz; } if (f.on) { const ox = f.lx - tx, oz = f.lz - tz, l = Math.hypot(ox, oz), m = 0.24 * k * S; if (l > m) { f.on = false; f.slid = true; } else { f.ox = ox; f.oz = oz; } } } else { f.on = false; f.slid = false; } if (!f.on) { const q = 1 - damp(hold ? 11 : 16, dt); f.ox *= q; f.oz *= q; }
        if (f.ox || f.oz) { X += ((f.ox * cs - f.oz * sn) / S) * mv; Z += ((f.ox * sn + f.oz * cs) / S) * mv; } }
      // the captured run is a jog: past that the knee drives up and forward as the leg comes through, and the foot reaches
      { const fast = sat((this.sp0 - 2.9) / 2.3) * mv * (1 - air) * (1 - lw) * (this.back || c.kick >= 0 ? 0 : 1), u = (((this.phase + (i ? 0.5 : 0)) % 1) - 0.6) / 0.41; if (fast > 0 && u > 0 && u < 1) { const w = Math.sin(u * Math.PI) ** 2 * fast * k, fw = Math.sin(Math.min(1, u * 1.08) * Math.PI) * u * fast * k; Y += w * 0.19; X += fw * 0.21 * hs; Z += fw * 0.21 * hx; } }
      if (air > 0.01) { X = lerp(X, (i ? -0.12 : 0.12) * k, air); Y = lerp(Y, (i ? 0.42 : 0.30) * k, air); Z = lerp(Z, (i ? -0.38 : 0.28) * k, air); }
      let pitch = 0, roll = 0; if (mv < 1) { pitch = f.t < 1 ? 0.45 * Math.sin(f.t * Math.PI) * (f.t < 0.5 ? 1 : -0.4) : 0; }
      const e = 0.12; if (air < 0.5) { const y1 = ground(c.x + ((X) * cs + (Z + e) * sn) * S, c.z + (-(X) * sn + (Z + e) * cs) * S), y0 = ground(c.x + ((X) * cs + (Z - e) * sn) * S, c.z + (-(X) * sn + (Z - e) * cs) * S); pitch -= Math.atan2(y1 - y0, 2 * e * S) * (1 - sat((Y - dy - rig.ankle) * 8)); }
      if (i === 1 && c.kick >= 0) { // the sole goes in first
        const t = c.kick, ch = smooth(t / 0.38) * (1 - smooth((t - 0.62) / 0.38)), ex = smooth((t - 0.30) / 0.18) * (1 - smooth((t - 0.58) / 0.25)); X = lerp(X, lerp(-0.13, -0.03, ex) * k, ch); Y = lerp(Y, lerp(0.62, 0.98 - c.aimPitch * 0.5, ex) * k, ch); Z = lerp(Z, lerp(0.22, 0.92, ex) * k, ch); pitch = lerp(pitch, -1.25, ch); this.shake[0].v -= dt * 4 * ch; }
      let ty = lerp(wrapAngle(f.yaw - c.yaw), this.hip, mv); if (lw > 0) { const o = 11 + i * 8, ax = act[o] * k, az = act[o + 2] * k, gh = (ground(c.x + (ax * cs + az * sn) * S, c.z + (-ax * sn + az * cs) * S) - c.y) / S; X = lerp(X, ax, lw); Y = lerp(Y, act[o + 1] * k + clamp(gh, -0.45, 0.45), lw); Z = lerp(Z, az, lw); pitch = lerp(pitch, act[o + 3], lw); ty = lerp(ty, act[o + 4], lw); if (lw > 0.9) { f.x = f.tx = c.x + (X * cs + Z * sn) * S; f.z = f.tz = c.z + (-X * sn + Z * cs) * S; f.yaw = f.tyaw = c.yaw + ty; f.t = 1; } }
      tgt.push([X, Y, Z, pitch, roll, ty]);
    }
    P[1] += lowest * 0.9; if (lowest) for (let b = 1; b < NB; b++) if (b < B.thighL) P[b * 3 + 1] += lowest * 0.9; if (lowest) { this.wp[1] += lowest * 0.9; this.sp[1] += lowest * 0.9; }
    for (let i = 0; i < 2; i++) {
      const T = i ? B.thighR : B.thighL, C = T + 1, F = T + 2, E = T + 3, [X, Y, Z, pitch, , yaw] = tgt[i]; qRot(v1, 0, G, 0, rig.off[T * 3], rig.off[T * 3 + 1], rig.off[T * 3 + 2]); for (let j = 0; j < 3; j++) P[T * 3 + j] = P[j] + v1[j];
      const ky = lerp(yaw, this.hip, 0.3), kn = i ? -0.16 : 0.10, a = ky + (i ? -1 : 1) * (0.10 + 0.25 * c.crouch) * (1 - mv) + kn * (1 - mv); const o = 11 + i * 8; limbIK(rig, G, P, T, C, F, X, Y, Z, lerp(Math.sin(a), act[o + 5], lw), lerp(0.12, act[o + 6], lw), lerp(Math.cos(a), act[o + 7], lw), 0.992);
      // foot: flat on the ground when planted, as captured when walking
      qEuler(q1, 0, pitch, yaw, 0); qMul(q2, 0, q1, 0, ID, 0); if (mv > 0) { qEuler(q3, 0, pitch, this.hip, 0); qMul(v4, 0, q3, 0, G0, F * 4); qNlerp(G, F * 4, q2, 0, v4, 0, mv); } else G.set(q2, F * 4);
      if (c.air > 0) { qEuler(q3, 0, 0.6, yaw, 0); qNlerp(G, F * 4, G, F * 4, q3, 0, this.airW); }
      qMul(G, E * 4, G, F * 4, this.pose.rot, E * 4); if (mv < 1) qNlerp(G, E * 4, G, E * 4, G, F * 4, 1 - mv); qRot(v1, 0, G, F * 4, rig.off[E * 3], rig.off[E * 3 + 1], rig.off[E * 3 + 2]); for (let j = 0; j < 3; j++) P[E * 3 + j] = P[F * 3 + j] + v1[j];
    } void st;
  }
  /** Captured whole-body motion (rolls, rising): no corrections, hands keep what they hold. */
  private whole(dt: number, c: Ctl, p: Pose) { const { G, P, rig } = this; fk(rig, p.rot, p.pos, G, P); this.pose.copy(p); this.regripR(c, 1); this.regripL(c, 1); this.hq.set(this.wq); this.hp.set(this.wp); this.hv.fill(0); this.hw.fill(0); this.started = false; this.mv = 0; this.ease(dt, c, true); this.finish(c); }
  /** Weapon and shield go where the hands are, by a share of w. */
  private regripR(c: Ctl, w: number) {
    const { G, P, rig } = this; if (c.weapon && c.weapon !== 'bow') { const g = rig.grip[1], H = B.handR; qRot(v1, 0, G, H * 4, g[0], g[1], g[2]); for (let i = 0; i < 3; i++) this.wp[i] = P[H * 3 + i] + v1[i]; qMul(q1, 0, G, H * 4, this.basis(1), 0); qNlerp(this.wq, 0, this.wq, 0, q1, 0, w); }
  }
  private regripL(c: Ctl, w: number) {
    const { G, P } = this; if (c.shield) { const E = B.farmL * 3, H = B.handL * 3; let fx = P[H] - P[E], fy = P[H + 1] - P[E + 1], fz = P[H + 2] - P[E + 2]; const l = 1 / Math.hypot(fx, fy, fz); fx *= l; fy *= l; fz *= l; qRot(v2, 0, G, B.farmL * 4, -0.208, 0.339, 0.918); let nx = v2[0], ny = v2[1], nz = v2[2]; const d = nx * fx + ny * fy + nz * fz; nx -= fx * d; ny -= fy * d; nz -= fz * d; const m = 1 / Math.hypot(nx, ny, nz); nx *= m; ny *= m; nz *= m; const X = -fx, Y = -fy, Z = -fz; qFromBasis(q1, 0, X, Y, Z, ny * Z - nz * Y, nz * X - nx * Z, nx * Y - ny * X, nx, ny, nz); qNlerp(this.sq, 0, this.sq, 0, q1, 0, w); const o = c.centre ? 0.268 : 0.09, u = 0.055; this.sp[0] = lerp(this.sp[0], P[E] + fx * o + nx * u, w); this.sp[1] = lerp(this.sp[1], P[E + 1] + fy * o + ny * u, w); this.sp[2] = lerp(this.sp[2], P[E + 2] + fz * o + nz * u, w); }
  }
  /** Going from one way of moving to another starts from the pose he was last seen in. */
  private ease(dt: number, c: Ctl, whole: boolean) {
    const { G, P, rig, shown: o, snap } = this; if (whole !== this.wasWhole) { this.wasWhole = whole; snap.copy(o); this.snapT = 0; this.snapLen = whole ? 0.12 : 0.26; }
    o.rot.set(G.subarray(0, 4), 0); for (let b = 1; b < NB; b++) toLocal(o.rot, G, b); o.pos[0] = P[0]; o.pos[1] = P[1]; o.pos[2] = P[2]; if (this.snapT >= this.snapLen) return; if (this.snapGo) this.snapGo = 0; else this.snapT += dt; const w = 1 - smooth(this.snapT / this.snapLen); if (w <= 0) return; mixPose(o, snap, w, o); fk(rig, o.rot, o.pos, G, P); this.pose.rot.set(o.rot); this.regripR(c, w); this.regripL(c, w);
  }
  private hung = 0; private dt_ = 0;
  /** To the world. */
  private finish(c: Ctl) {
    const { G, P, wG, wP } = this, S = c.scale; for (const b of [B.uarmL, B.uarmR, B.farmL, B.farmR]) { for (let i = 0; i < 3; i++) P[b * 3 + 3 + i] = P[b * 3 + i]; for (let i = 0; i < 4; i++) G[b * 4 + 4 + i] = G[b * 4 + i]; } /* the turning half of a limb goes wherever the limb was sent */ qAxis(q1, 0, 0, 1, 0, c.yaw);
    /* a tall shield hangs from the strap over his shoulder and is carried low, so that he can see over it; he only heaves it up to meet something */ if (c.shield) { const to = Math.max(c.tall > 0.44 ? (c.tall - 0.42) * (1 - 0.85 * c.ward) : 0, c.show * 0.17 * (1 - c.ward)); this.hung += (to - this.hung) * damp(9, this.dt_); if (this.hung > 0.002) { qRot(v1, 0, this.sq, 0, 0, -this.hung * this.k, 0); for (let i = 0; i < 3; i++) this.sp[i] += v1[i]; } }
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), pt = (o: Float32Array, i: number, a: Float32Array, j: number) => { const x = a[j] * S, y = a[j + 1] * S, z = a[j + 2] * S; o[i] = c.x + x * cs + z * sn; o[i + 1] = c.y + y; o[i + 2] = c.z - x * sn + z * cs; };
    for (let b = 0; b < NB; b++) { qMul(wG, b * 4, q1, 0, G, b * 4); pt(wP, b * 3, P, b * 3); } v1.set(this.wp); pt(this.wp, 0, v1, 0); v1.set(this.sp); pt(this.sp, 0, v1, 0); q2.set(this.wq); qMul(this.wq, 0, q1, 0, q2, 0); q2.set(this.sq); qMul(this.sq, 0, q1, 0, q2, 0);
  }
  /** Write skin matrices for the character shader. `scale` as given in Ctl. */
  write(out: Float32Array, o: number, scale: number) {
    skin(this.rig, this.pose.rot, this.wG, this.wP, out, o, scale); rigidRow(out, o + 78 * 4, this.wq, 0, this.wp[0], this.wp[1], this.wp[2], this.k * scale); if (Math.abs(this.slide) > 0.01) { qRot(v1, 0, this.wq, 0, 0, -this.slide * this.k * scale, 0); for (let i = 0; i < 3; i++) out[o + 78 * 4 + i * 4 + 3] += v1[i]; } rigidRow(out, o + 81 * 4, this.sq, 0, this.sp[0], this.sp[1], this.sp[2], this.k * scale);
    this.writeExtras(out, o, false);
  }
  gazeX = 0; gazeY = 0; /** nobody goes about with his eyes wide open, unless he is afraid */ lid = 0.17;
  writeExtras(out: Float32Array, o: number, part: boolean) { const a = o + 84 * 4; out[a] = part ? 0.35 : this.gripL; out[a + 1] = part ? 0.35 : this.gripR; out[a + 2] = this.shout; out[a + 3] = this.pain; out[a + 4] = this.gazeX; out[a + 5] = this.gazeY; out[a + 6] = Math.max(this.blink, this.lid); out[a + 7] = this.dead; out[a + 8] = this.swayX; out[a + 9] = this.swayY; out[a + 10] = this.swayZ; out[a + 12] = this.hemX; out[a + 13] = this.hemY; out[a + 14] = this.hemZ; }
  /** where the hem of a cape has swung to, from where it would hang if he stood still */ hemX = 0; hemY = 0; hemZ = 0; private hvX = 0; private hvZ = 0; private yaw0 = 9;
  drape(vx: number, vy: number, vz: number, yaw: number, dt: number) {
    if (this.yaw0 === 9) this.yaw0 = yaw; dt = Math.min(dt, 0.05); const bx = -Math.sin(yaw) * 0.26, bz = -Math.cos(yaw) * 0.26; this.hemX += -Math.sin(this.yaw0) * 0.26 - bx; this.hemZ += -Math.cos(this.yaw0) * 0.26 - bz; this.yaw0 = yaw; // when he turns, the hem is still where it was
    for (let n = 0; n < 2; n++) { const h = dt / 2; this.hvX += ((-vx * 0.085 - this.hemX) * 46 - this.hvX * 6.5) * h; this.hvZ += ((-vz * 0.085 - this.hemZ) * 46 - this.hvZ * 6.5) * h; this.hemX = clamp(this.hemX + this.hvX * h, -0.8, 0.8); this.hemZ = clamp(this.hemZ + this.hvZ * h, -0.8, 0.8); } this.hemY += (clamp(-vy * 0.07, -0.05, 0.4) - this.hemY) * Math.min(1, dt * 9);
  }
  /** World transform the weapon has at strike position u, with the body as it is now. For fine sweeps between frames. */
  strikeAt(b: Blow, u: number, c: Ctl, p: Float32Array, q: Float32Array) {
    const h = blowPose(b, 2, u, H1), k = this.k, S = c.scale, r = 1 - smooth(u / 0.32), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); qBasisHold(q1, h); qLog(v1, 0, this.oQ, 0); qExp(q2, 0, v1[0] * r, v1[1] * r, v1[2] * r); qMul(q3, 0, q2, 0, q1, 0); qAxis(q1, 0, 0, 1, 0, c.yaw); qMul(q, 0, q1, 0, q3, 0);
    const x = ((h.px + this.oP[0] * r) * k + this.shift[0] * 0.6) * S, y = ((h.py + this.oP[1] * r) * k + this.shift[1]) * S, z = ((h.pz + this.oP[2] * r) * k + this.shift[2] * 0.6) * S; p[0] = c.x + x * cs + z * sn; p[1] = c.y + y; p[2] = c.z - x * sn + z * cs;
  }
}
const ID = new Float32Array([0, 0, 0, 1]), v4 = new Float32Array(4), q4 = new Float32Array(4), tC = new Pose(), KEYS = ['ex', 'ey', 'ez', 'nx', 'ny', 'nz', 'fx', 'fy', 'fz'] as const;
function qBasisHold(q: Float32Array, h: Hold) { const xx = h.yy * h.zz - h.yz * h.zy, xy = h.yz * h.zx - h.yx * h.zz, xz = h.yx * h.zy - h.yy * h.zx; qFromBasis(q, 0, xx, xy, xz, h.yx, h.yy, h.yz, h.zx, h.zy, h.zz); qNormalize(q, 0); }
void qMulConjA;
