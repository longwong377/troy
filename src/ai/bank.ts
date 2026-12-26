// The memory of the crowd: short pieces of motion, taken once from real fighters, that thousands can wear at the same time.
import * as THREE from 'three';
import { POSE_W } from '../character/bodygpu.ts';
import { type Kit, Stagehand } from '../character/actor.ts';
import { rnd } from '../core/math.ts';
import { B } from '../character/skeleton.ts';
import { War } from '../combat/war.ts';
import { PLAIN, type Fighter } from '../combat/fighter.ts';
import type { BlowKind } from '../combat/path.ts';
import { Phys } from '../physics/phys.ts';
import { Solids } from '../world/solids.ts';

export const MOVES = ['ready', 'readyB', 'readyC', 'stand', 'standB', 'standC', 'standD', 'standE', 'standF', 'walk', 'run', 'runB', 'runC', 'press', 'hitA', 'hitB', 'hitC', 'ward', 'cheer', 'beat', 'shoot', 'kneel', 'die0', 'die1', 'die2', 'die3', 'die4'] as const;
export type Move = (typeof MOVES)[number];
export interface Strip { row: number; n: number; fps: number; loop: boolean; /** metres per second it was taken at */ v: number }
/** Ways of holding arms that need motion of their own. */
export const CLASSES = ['sword', 'spear', 'two', 'bow', 'axeF', 'calm', 'load'] as const;
export type ClassId = (typeof CLASSES)[number];
const KITS: Record<ClassId, { body: number; w: string | null; s: string | null }> = { /** with empty hands, going about his business */ calm: { body: 0, w: null, s: null }, /** with a jar on his shoulder */ load: { body: 0, w: null, s: null }, sword: { body: 0, w: 'xiphos', s: 'aspis' }, spear: { body: 0, w: 'dory', s: 'aspis' }, two: { body: 0, w: 'falx', s: null }, bow: { body: 0, w: 'bow', s: null }, axeF: { body: 5, w: 'sagaris', s: 'pelta' } };
export const classOf = (guard: string, body: number, load = false): ClassId => (guard === 'fist' ? (load ? 'load' : 'calm') : body === 5 ? 'axeF' : guard === 'bow' ? 'bow' : guard === 'spear' ? 'spear' : guard === 'two' || guard === 'pole' ? 'two' : 'sword');

export class Bank {
  readonly tex: THREE.DataTexture; readonly data: Float32Array; readonly strips = {} as Record<ClassId, Record<Move, Strip>>; rows = 0; readonly H: number;
  constructor(H = 3072) { this.H = H; this.data = new Float32Array(POSE_W * 4 * H); this.tex = new THREE.DataTexture(this.data, POSE_W, H, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; }

  /** Take the motion of one class; call for each, a frame apart, to keep the loading screen alive. */
  take(S: Stagehand, id: ClassId) {
    const sol = new Solids(() => 0), T = new Stagehand(S.cast, S.ward, S.clips, new Phys(sol)), W = new War(T, sol), k = KITS[id], out = {} as Record<Move, Strip>, cast = S.cast, seed = rnd.s; rnd.s = 77;
    const kit: Kit = { body: k.body, face: 0, gear: [], weapon: k.w, shield: k.s, look: {} }, add = () => { const f = W.add(kit, 0, {} as never, { ...PLAIN }, { pitch: 1, rough: 0, seed: 1 }, 0, 0, 0)!; f.missiles = 99; f.i.guard = true; f.a.c.seed = 3; return f; };
    const run = (t: number, g?: (f: Fighter) => void) => { for (let i = 0; i < Math.round(t * 60); i++) { for (const f of W.men) { g?.(f); f.i.yaw = 0; } W.update(1 / 60); W.missiles.clear(); } };
    const snap = (f: Fighter) => { cast.begin(); f.a.draw(3); const o = f.a.pieces[0].row * POSE_W * 4, d = this.rows * POSE_W * 4, D = this.data; if (this.rows >= this.H) return; D.set(cast.pose.subarray(o, o + POSE_W * 4), d); for (let b = 0; b < 28; b++) { D[d + b * 12 + 3] -= f.x; D[d + b * 12 + 7] -= f.y; D[d + b * 12 + 11] -= f.z; } this.rows++; };
    /** a dead man's weapon goes with his hand: M_w = M_h · (M_h0⁻¹ · M_w0) */
    const glue = (r0: number, r: number) => { const D = this.data, H0 = affine(D, r0, B.handR), R = mul(inv(H0), affine(D, r0, 26)), M = mul(affine(D, r, B.handR), R), o = r * POSE_W * 4 + 26 * 12; for (let i = 0; i < 12; i++) D[o + i] = M[i]; };
    /** record a loop: find where it closes best, then blend the seam */
    const loop = (m: Move, fps: number, lo: number, hi: number, v: number, warm: number, g: (f: Fighter) => void) => {
      const f = add(); run(warm, g); const r0 = this.rows, st = Math.round(60 / fps), N = hi + 7; for (let i = 0; i < N; i++) { snap(f); for (let j = 0; j < st; j++) run(1 / 60, g); }
      const D = this.data, w = POSE_W * 4, dist = (a: number, b: number) => { let s = 0; for (let i = 0; i < 26 * 12; i++) { const q = D[(r0 + a) * w + i] - D[(r0 + b) * w + i]; s += q * q; } return s; }; let L = hi, bd = 1e9; for (let l = lo; l <= hi; l++) { const e = dist(0, l) + dist(3, l + 3) + dist(6, l + 6); if (e < bd) { bd = e; L = l; } }
      const B = Math.min(6, L >> 1); for (let j = 0; j < B; j++) { const k2 = (j + 0.5) / B, a = (r0 + j) * w, b = (r0 + L + j) * w; for (let i = 0; i < w; i++) D[a + i] = D[b + i] + (D[a + i] - D[b + i]) * k2; }
      this.rows = r0 + L; out[m] = { row: r0, n: L, fps, loop: true, v }; W.remove(f);
    };
    const once = (m: Move, fps: number, n: number, start: (f: Fighter) => void, g?: (f: Fighter, i: number) => void) => { const f = add(); run(0.7); start(f); const r0 = this.rows, st = 60 / fps; let acc = 0; for (let i = 0; i < n; i++) { snap(f); acc += st; while (acc >= 1) { acc--; g?.(f, i); run(1 / 60); } } out[m] = { row: r0, n, fps, loop: false, v: 0 }; W.remove(f); };
    const blow = (kd: BlowKind, dx: number, dy: number, pitch = 0) => (f: Fighter) => { f.i.atk = kd; f.i.dx = dx; f.i.dy = dy; f.i.pitch = pitch; f.i.hold = false; };
    const spear = id === 'spear', two = id === 'two', bow = id === 'bow';
    if (id === 'load') { loop('stand', 8, 20, 28, 0, 1.2, (f) => { f.i.guard = false; f.a.c.act = 'carry'; }); loop('walk', 20, 14, 26, 1.3, 1.4, (f) => { f.i.guard = false; f.i.mz = 0.36; f.a.c.act = 'carry'; }); for (const m of MOVES) out[m] ??= m === 'run' || m === 'runB' || m === 'runC' || m === 'press' ? out.walk : out.stand; this.strips[id] = out; rnd.s = seed; cast.begin(); this.tex.needsUpdate = true; return; }
    if (id === 'calm') { ([['stand', 0.02], ['standB', 0.048], ['standC', 0.072], ['standD', 0.10]] as [Move, number][]).forEach(([m, sd]) => loop(m, 8, 20, 28, 0, 1, (f) => { f.i.guard = false; f.a.c.seed = sd; f.a.c.act = 'stand'; })); if (spear) { loop('standE', 6, 16, 28, 0, 1.4, (f) => { f.i.guard = false; f.a.c.seed = 0.3; f.a.c.act = 'hunker'; }); loop('standF', 6, 16, 28, 0, 1.4, (f) => { f.i.guard = false; f.a.c.seed = 0.7; f.a.c.act = 'slump'; }); } else { out.standE = out.standC; out.standF = out.standB; } loop('walk', 20, 14, 26, 1.4, 1.2, (f) => { f.i.guard = false; f.i.mz = 0.38; }); loop('cheer', 12, 20, 30, 0, 0.6, (f) => { f.i.guard = false; f.a.c.act = 'talk'; }); for (const m of MOVES) out[m] ??= m === 'run' || m === 'runB' || m === 'runC' || m === 'press' ? out.walk : out.stand; this.strips[id] = out; rnd.s = seed; cast.begin(); this.tex.needsUpdate = true; return; }
    loop('ready', 10, 24, 30, 0, 0.8, (f) => { f.i.guard = !bow; f.a.c.style = 0; }); if (bow) out.readyB = out.readyC = out.ready; else { loop('readyB', 8, 18, 24, 0, 1.0, (f) => { f.i.guard = true; f.a.c.style = 1; }); loop('readyC', 8, 18, 24, 0, 1.2, (f) => { f.i.guard = true; f.a.c.style = spear ? 2 : 3; }); } /* at ease, four ways: what the seed picks is how he holds it (see PORT) */ ([['stand', 0.0193], ['standB', 0.0658], ['standC', 0.0986], ['standD', 0.1373]] as [Move, number][]).forEach(([m, sd]) => loop(m, 8, 20, 28, 0, 1.2, (f) => { f.i.guard = false; f.a.c.seed = sd; f.a.c.act = 'stand'; })); if (spear) { loop('standE', 6, 16, 28, 0, 1.4, (f) => { f.i.guard = false; f.a.c.seed = 0.3; f.a.c.act = 'hunker'; }); loop('standF', 6, 16, 28, 0, 1.4, (f) => { f.i.guard = false; f.a.c.seed = 0.7; f.a.c.act = 'slump'; }); } else { out.standE = out.standC; out.standF = out.standB; }
    loop('walk', 20, 14, 26, 1.55, 1.2, (f) => { f.i.guard = false; f.i.mz = 0.42; }); loop('run', 24, 11, 22, 4.6, 1.4, (f) => { f.i.guard = false; f.i.mz = 1; f.i.sprint = true; f.st = 100; }); if (bow) out.runB = out.runC = out.run; else { loop('runB', 24, 11, 22, 4.6, 1.4, (f) => { f.i.guard = false; f.i.mz = 1; f.i.sprint = true; f.st = 100; f.a.c.act = 'charge'; }); loop('runC', 24, 11, 22, 4.6, 1.5, (f) => { f.i.guard = false; f.i.mz = 1; f.i.sprint = true; f.st = 100; f.a.c.act = 'bear'; }); } loop('press', 20, 14, 26, 1.7, 1.2, (f) => { f.i.guard = !bow; f.i.mz = 0.55; f.i.block = !bow; f.st = 100; });
    if (bow) { once('shoot', 16, 34, () => 0, (f, i) => { f.i.aim = i < 22; f.i.pitch = -0.55; f.aimAt = [0, 14, 25]; f.missiles = 9; }); out.hitA = out.hitB = out.hitC = out.shoot; }
    else { once('hitA', 20, 22, blow(spear ? 'over' : 'slash', 1, -0.35, 0.05)); once('hitB', 20, 22, blow(spear ? 'thrust' : 'slash', -1, -0.3, spear ? -0.02 : 0.1)); once('hitC', 20, 24, blow(spear ? 'over' : two ? 'slash' : 'thrust', two ? 0.2 : 0.01, -1, spear ? 0.3 : 0)); }
    once('ward', 16, 14, () => 0, (f, i) => { f.i.block = !bow && i < 10; f.i.wy = i % 9 < 5 ? 0.4 : -0.2; if (i === 4) { f.kz = -2.2; f.a.anim.jolt(0, 1.1, -1, 2); } });
    loop('cheer', 12, 20, 30, 0, 0.6, (f) => { f.i.guard = false; f.a.c.act = 'cheer'; f.cheer = 1; f.shout = 0.8; }); if (k.s) loop('beat', 14, 12, 24, 0, 0.8, (f) => { f.i.guard = false; f.a.c.act = 'beat'; f.shout = 0.7; }); else out.beat = out.cheer; loop('kneel', 8, 10, 14, 0, 1.4, (f) => { f.i.crouch = true; f.i.block = !bow; f.i.wy = 1; f.st = 100; }); if (!bow) out.shoot = out.ready;
    // five ways to fall, handed to the physics
    const DIE: [number, number, number, number][] = [[0.2, 0.3, -1, 70], [-0.8, 0.1, -0.6, 120], [0, -0.2, 1, 60], [0.9, 0.2, 0.2, 90], [0, 0.5, -1, 150]]; DIE.forEach(([x, y, z, j], i) => { const f = add(); run(0.6, (q) => { q.i.mz = i === 2 ? 0.8 : 0; }); const fx = f.x, fz = f.z, keep = rnd.next; f.x = f.z = 0; const r0 = this.rows; f.x = fx; f.z = fz; snap(f); rnd.next = () => 0.93; f.hp = 0; W.kill(f, null); const D = f.a.doll, P = T.phys; if (D) for (const b of [D.b[0], D.b[1], D.b[i === 1 ? 9 : 0]]) P.impulse(b, P.X[b * 3], P.X[b * 3 + 1] + 0.12, P.X[b * 3 + 2], x * j * 0.4, y * j * 0.4 + 3, z * j * 0.4); rnd.next = keep; const n = 34; for (let q = 1; q < n; q++) { const X = f.x, Z = f.z, Y = f.y; f.x = fx; f.z = fz; f.y = 0; snap(f); if (this.rows < this.H) glue(r0, this.rows - 1); f.x = X; f.z = Z; f.y = Y; for (let s = 0; s < (q < 26 ? 3 : 6); s++) W.update(1 / 60); } out[`die${i}` as Move] = { row: r0, n, fps: 20, loop: false, v: 0 }; W.remove(f); });
    this.strips[id] = out; rnd.s = seed; cast.begin(); this.tex.needsUpdate = true;
  }
}
type M34 = Float64Array;
const affine = (D: Float32Array, r: number, b: number): M34 => Float64Array.from(D.subarray(r * POSE_W * 4 + b * 12, r * POSE_W * 4 + b * 12 + 12));
const mul = (a: M34, b: M34): M34 => { const o = new Float64Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0); return o; };
/** inverse of rotation with uniform scale and translation */
const inv = (a: M34): M34 => { const s2 = a[0] * a[0] + a[4] * a[4] + a[8] * a[8] || 1, o = new Float64Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = a[j * 4 + i] / s2; for (let i = 0; i < 3; i++) o[i * 4 + 3] = -(o[i * 4] * a[3] + o[i * 4 + 1] * a[7] + o[i * 4 + 2] * a[11]); return o; };
