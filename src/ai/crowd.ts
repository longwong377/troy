// The rest of the army. Men without minds of their own who march, fight, fall and run by the hundred, and who become
// real fighters the moment the player comes near enough to look them in the eye.
import * as THREE from 'three';
import { clamp, damp, lerp, Rng, sat, wrapAngle } from '../core/math.ts';
import type { Kit, Stagehand } from '../character/actor.ts';
import { newLook, writeLook, type Look } from '../character/cast.ts';
import { PIECES } from '../character/gear/wardrobe.ts';
import { WEAPONS } from '../combat/arms.ts';
import type { Fighter, Traits } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import type { Voice } from '../audio/api.ts';
import { muster, TROOPS } from '../game/troops.ts';
import { Bank, CLASSES, classOf, type ClassId, type Move } from './bank.ts';

export const MAXC = 4096;
/** What one of them is doing. */
export const DO = { stand: 0, go: 1, melee: 2, shoot: 3, brace: 4, cheer: 5, flee: 6, dying: 7, corpse: 8, gone: 9 } as const;
const LOOKS_PER = 20;
/** How far one man differs from another who was dressed out of the same chest, in eleven bits: height, girth, and the set of his weapon in the hand. The shader takes it apart again (see `code` in charmat.ts). */
export const heightOf = (v: number) => 1 + ((v & 15) / 15 - 0.5) * 0.09, girthOf = (v: number) => -0.5 + ((v >> 4 & 7) / 7) * 1.35;
/** and how each of them runs at the enemy */ const CHARGE: Move[] = ['run', 'runB', 'runC', 'runB', 'run', 'runC', 'runB'];
/** how each of them waits */ const WAIT: Move[] = ['ready', 'readyB', 'readyC', 'ready', 'readyC']; /** and how they stand when nobody is coming yet */ const EASE: Move[] = ['stand', 'standB', 'standC', 'stand', 'standD', 'standC', 'standB', 'standE', 'standF']; /** those behind keep their points up, out of the backs of the men in front */ const BEHIND: Move[] = ['readyC', 'stand', 'readyC', 'standD', 'readyC', 'standB', 'readyC'];
/** One way of being dressed: a merged suit of gear shared by many, and a handful of colourings. */
interface Suit { troop: string; cls: ClassId; kit: Kit; geo: THREE.BufferGeometry[]; looks: number[]; faces: Partial<Look>[]; traits: Traits; voice: Voice; missiles: number; shieldless: boolean }

export class Crowd {
  readonly S: Stagehand; readonly bank: Bank; readonly suits: Suit[] = []; private byTroop = new Map<string, number[]>(); private rng = new Rng(9); n = 0;
  readonly x = new Float32Array(MAXC); readonly y = new Float32Array(MAXC); readonly z = new Float32Array(MAXC); readonly yaw = new Float32Array(MAXC); readonly side = new Uint8Array(MAXC); readonly suit = new Uint8Array(MAXC); readonly look = new Uint16Array(MAXC); readonly st = new Uint8Array(MAXC); readonly t = new Float32Array(MAXC); readonly move = new Uint8Array(MAXC); private phase = new Float32Array(MAXC); private rate = new Float32Array(MAXC); private was = new Uint16Array(MAXC); private wasF = new Float32Array(MAXC); private mixT = new Float32Array(MAXC);
  /** where he should be, and who he belongs to */ readonly gx = new Float32Array(MAXC); readonly gz = new Float32Array(MAXC); readonly gyaw = new Float32Array(MAXC); readonly band = new Int16Array(MAXC); readonly slot = new Int16Array(MAXC); readonly v = new Float32Array(MAXC); private next = new Float32Array(MAXC); private free: number[] = []; /** how many stand in front of him */ readonly rank = new Uint8Array(MAXC); /** what makes him himself */ private readonly vary = new Uint16Array(MAXC); /** who is this man, once he has been given a name */ readonly tag = new Int32Array(MAXC).fill(-1); drawn = 0;
  private moves: Move[] = ['ready', 'readyB', 'readyC', 'stand', 'standB', 'standC', 'standD', 'standE', 'standF', 'walk', 'run', 'runB', 'runC', 'press', 'hitA', 'hitB', 'hitC', 'ward', 'cheer', 'beat', 'shoot', 'kneel', 'die0', 'die1', 'die2', 'die3', 'die4'];
  constructor(S: Stagehand, bank: Bank) { this.S = S; this.bank = bank; }

  /** Prepare `k` suits for a kind of soldier. */
  outfit(troop: string, k = 5) {
    if (this.byTroop.has(troop)) return this.byTroop.get(troop)!; const T = TROOPS[troop], ids: number[] = [], cast = this.S.cast, w = this.S.ward;
    for (let i = 0; i < k; i++) {
      const arms = T.arms_[i % T.arms_.length], m = muster(T, this.rng, 1, arms), kit = m.kit, wd = WEAPONS[kit.weapon ?? 'fist'], all = [...kit.gear.filter((g) => !['baldric', 'quiver', 'armRing', 'armRingR', 'beardLong'].includes(g) && PIECES[g])]; if (kit.weapon) all.push(kit.weapon); if (kit.shield && wd.hands === 1) all.push(kit.shield); if (!w.covers(kit.gear) && !all.some((g) => PIECES[g].slot === 'hair')) all.push('hairWarrior');
      const looks: number[] = [], faces: Partial<Look>[] = [], hidden = w.hidden(kit.gear); for (let j = 0; j < LOOKS_PER; j++) { const v = muster(T, this.rng, 1, arms), L: Partial<Look> = { ...v.kit.look, scale: 1, team: T.side === 'trojan' ? 2 : 1 }, r = cast.allocLook(); if (r < 0) break; writeLook(cast, r, newLook({ ...L, body: kit.body, face: v.kit.face, hidden, scale: v.kit.scale ?? 1, dirt: 0.2 + this.rng.next() * 0.35 })); looks.push(r); faces.push({ ...L, face: v.kit.face, scale: v.kit.scale ?? 1 }); }
      ids.push(this.suits.length); this.suits.push({ troop, cls: classOf(wd.guard, kit.body, kit.gear.some((g) => g.startsWith('load'))), kit, geo: [0, 1, 2].map((l) => w.suit(all, l)), looks, faces, traits: m.traits, voice: m.voice, missiles: m.missiles, shieldless: !kit.shield });
    }
    this.byTroop.set(troop, ids); return ids;
  }
  /** how often everyone has been sent home: whoever keeps numbers of theirs can tell when those are old */ gen = 0;
  clear() { this.n = 0; this.free.length = 0; this.gen++; }
  add(troop: string, side: number, x: number, z: number, yaw: number, band: number, slot: number): number {
    const i = this.free.pop() ?? (this.n < MAXC ? this.n++ : -1); if (i < 0) return -1; const ids = this.outfit(troop), r = this.rng; this.suit[i] = r.pick(ids); this.look[i] = r.int(0, this.suits[this.suit[i]].looks.length - 1); this.place(i, side, x, z, yaw, band, slot); return i;
  }
  private place(i: number, side: number, x: number, z: number, yaw: number, band: number, slot: number) { this.x[i] = this.gx[i] = x; this.z[i] = this.gz[i] = z; this.y[i] = -99; this.yaw[i] = this.gyaw[i] = yaw; this.side[i] = side; this.band[i] = band; this.slot[i] = slot; this.st[i] = DO.stand; this.t[i] = 0; this.v[i] = 0; this.move[i] = 0; this.phase[i] = this.rng.next() * 9; this.rate[i] = this.rng.range(0.92, 1.08); this.next[i] = this.rng.next() * 2; this.mixT[i] = 1; this.tag[i] = -1; this.rank[i] = 0; this.vary[i] = this.rng.int(0, 2047); this.foe[i] = -1; this.due[i] = -1; }
  drop(i: number) { this.st[i] = DO.gone; this.free.push(i); }
  private go(i: number, m: Move, restart = false) { const k = this.moves.indexOf(m); if (this.move[i] === k && !restart) return; const s = this.bank.strips[this.suits[this.suit[i]].cls], a = s[this.moves[this.move[i]]], f = a.loop ? this.phase[i] % a.n : Math.min(a.n - 1, this.phase[i]); this.was[i] = a.row + Math.floor(f); this.wasF[i] = 0; this.mixT[i] = 0; this.move[i] = k; this.phase[i] = s[m].loop ? this.rng.next() * s[m].n : 0; }

  /** Make a thinking man of him: same clothes, same face, same place. */
  wake(i: number, W: War, who: (side: number, troop: string, tag: number) => import('../game/deeds.ts').Person): Fighter | null {
    const s = this.suits[this.suit[i]], L = s.faces[this.look[i]], jig = (v: number) => v * this.rng.range(0.94, 1.06), t = s.traits; const kit: Kit = { ...s.kit, face: L.face ?? s.kit.face, look: { ...L, build: girthOf(this.vary[i]) }, scale: (L.scale ?? 1) * heightOf(this.vary[i]) }; const f = W.add(kit, this.side[i], who(this.side[i], s.troop, this.tag[i]), { ...t, power: jig(t.power), speed: jig(t.speed), tough: jig(t.tough), wind: jig(t.wind), poise: jig(t.poise), skill: clamp(t.skill + this.rng.range(-0.12, 0.12), 0.05, 0.95), nerve: clamp(t.nerve + this.rng.range(-0.15, 0.15), 0.05, 1) }, { ...s.voice, seed: this.rng.int(1, 1e6), pitch: clamp(s.voice.pitch + this.rng.range(-0.15, 0.15), 0, 1) }, this.x[i], this.z[i], this.yaw[i]); if (!f) return null; f.missiles = s.missiles; f.linen = 1; f.mark = this.vary[i] * 16384 + this.suit[i] * 64 + this.look[i] + 1; f.a.c.seed = this.phase[i]; return f;
  }
  /** And back again, when he has been left behind. */
  sleep(f: Fighter, band: number, slot: number): number { const k = f.mark - 1; if (k < 0) return -1; const i = this.free.pop() ?? (this.n < MAXC ? this.n++ : -1); if (i < 0) return -1; this.suit[i] = (k >> 6) & 255; this.look[i] = k & 63; this.place(i, f.side, f.x, f.z, f.yaw, band, slot); this.y[i] = f.y; this.vary[i] = k >> 14; return i; }
  /** He goes for that man, now. */
  strike(i: number, x: number, z: number) { this.yaw[i] = this.gyaw[i] = Math.atan2(x - this.x[i], z - this.z[i]); this.next[i] = 1.4; this.go(i, this.rng.chance(0.5) ? 'hitA' : 'hitB', true); }
  fell(i: number) { if (this.st[i] >= DO.dying) return; this.st[i] = DO.dying; this.t[i] = 0; this.go(i, `die${this.rng.int(0, 4)}` as Move, true); }
  /** Lay a long-dead fighter down among the crowd's own dead, so that the field stays covered. */
  inter(f: Fighter) { const i = this.sleep(f, -1, 0); if (i < 0) return; const c = this.bank.strips[this.suits[this.suit[i]].cls], m = `die${this.rng.int(0, 4)}` as Move; this.move[i] = this.moves.indexOf(m); this.phase[i] = c[m].n - 1; this.st[i] = DO.corpse; this.t[i] = 0; }

  corpses = 0; maxCorpses = 700;
  update(dt: number, ground: (x: number, z: number, y: number) => number, near: (x: number, z: number) => boolean) {
    const r = this.rng; let dead = 0; for (let i = 0; i < this.n; i++) {
      const s = this.st[i]; if (s === DO.gone) continue; this.t[i] += dt; const cls = this.bank.strips[this.suits[this.suit[i]].cls]; if (s === DO.corpse) { dead++; if (dead > this.maxCorpses) this.drop(i); continue; }
      const dx = this.gx[i] - this.x[i], dz = this.gz[i] - this.z[i], d = Math.hypot(dx, dz); let want = 0; if (this.y[i] < -90) this.y[i] = ground(this.x[i], this.z[i], 60);
      if (s === DO.dying) { if (this.phase[i] >= cls[this.moves[this.move[i]]].n - 1) { this.st[i] = DO.corpse; this.t[i] = 0; } }
      else {
        const flee = s === DO.flee, top = flee ? 5.0 : this.v[i] > 0.1 || d > 0.55 ? (d > 6 || s === DO.go && this.band[i] >= 0 && this.runs[this.band[i]] ? 4.6 : 1.6) : 0; want = d > (this.v[i] > 0.2 ? 0.16 : 0.5) ? Math.min(top, d * 2.4 + 0.25) : 0; const v = (this.v[i] += (want - this.v[i]) * damp(5, dt)); if (v > 0.05 && d > 0.01) { const k = Math.min(1, (v * dt) / d); this.x[i] += dx * k; this.z[i] += dz * k; const run = v > 2.6; const face = s === DO.melee && !run ? this.eyes(i) : Math.atan2(dx, dz); this.yaw[i] += wrapAngle(face - this.yaw[i]) * damp(run ? 9 : 7, dt); const m: Move = run ? (flee ? 'run' : CHARGE[(i * 5) % 7]) : s === DO.melee ? 'press' : 'walk'; if (v > 0.35) { this.go(i, m); } this.y[i] += (ground(this.x[i], this.z[i], this.y[i] + 1) - this.y[i]) * damp(12, dt); }
        else this.yaw[i] += wrapAngle((s === DO.melee ? this.eyes(i) : this.gyaw[i]) - this.yaw[i]) * damp(6, dt);
        if (v <= 0.35) this.rest(i, s, dt, near);
      }
      const m = this.moves[this.move[i]], c = cls[m], sp = c.v > 0 ? clamp(this.v[i] / c.v, 0.6, 1.5) : 1; this.phase[i] += dt * c.fps * this.rate[i] * sp; if (!c.loop && this.phase[i] >= c.n - 1 && s !== DO.dying) { this.phase[i] = c.n - 1.001; if (s === DO.melee || s === DO.shoot) this.go(i, this.wait(i)); } if (this.mixT[i] < 1) this.mixT[i] = Math.min(1, this.mixT[i] + dt / 0.16); void r;
    } this.corpses = dead;
  }
  /** bands told to run */ readonly runs: boolean[] = []; /** arrows leaving: the army module turns them into volleys */ onLoose: ((i: number) => void) | null = null; onHit: ((i: number) => void) | null = null;
  private eyes(i: number) { const j = this.foe[i]; if (j < 0 || j >= this.n || this.st[j] !== DO.melee || this.side[j] === this.side[i]) return this.gyaw[i]; const dx = this.x[j] - this.x[i], dz = this.z[j] - this.z[i]; return dx * dx + dz * dz < 12 ? Math.atan2(dx, dz) : this.gyaw[i]; }
  /** whom he is fighting, and in how long the blow that has been started at him arrives */ private readonly foe = new Int32Array(MAXC).fill(-1); private readonly due = new Float32Array(MAXC).fill(-1);
  /** The man across from him: the last one if he is still there, else the nearest who has nobody. */
  private across(i: number): number {
    const ok = (j: number, q: number) => j >= 0 && j < this.n && this.st[j] === DO.melee && this.side[j] !== this.side[i] && Math.hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]) < q; const had = this.foe[i]; if (ok(had, 3.4)) return had; let best = -1, bd = 3.0;
    for (let j = 0; j < this.n; j++) { if (this.side[j] === this.side[i] || this.st[j] !== DO.melee) continue; const dx = Math.abs(this.x[j] - this.x[i]); if (dx > 3) continue; const d = Math.hypot(dx, this.z[j] - this.z[i]) + (this.foe[j] >= 0 && this.foe[j] !== i ? 0.9 : 0); if (d < bd) { bd = d; best = j; } } this.foe[i] = best; if (best >= 0 && !ok(this.foe[best], 3.4)) this.foe[best] = i; return best;
  }
  /** What he does while he has nothing to do. */
  private wait(i: number): Move { const s = this.st[i], k = this.rank[i], q = (i * 7) % 9; if (s === DO.stand) return this.band[i] >= 0 && k === 0 && q < 2 ? WAIT[i % 5] : EASE[(i * 5) % 9]; return k > 1 && s !== DO.melee && s !== DO.shoot ? BEHIND[(i * 5) % 7] : k === 1 && s === DO.go ? 'readyC' : WAIT[(i * 7) % 5]; }
  private rest(i: number, s: number, dt: number, near: (x: number, z: number) => boolean) {
    const r = this.rng; void near; this.next[i] -= dt; const m = this.moves[this.move[i]], busy = m === 'hitA' || m === 'hitB' || m === 'hitC' || m === 'ward' || m === 'shoot';
    if (s === DO.melee && this.due[i] > 0) { this.due[i] -= dt; if (this.due[i] <= 0 && (!busy || m === 'ward')) { this.go(i, 'ward', true); this.next[i] = Math.min(this.next[i], r.range(0.75, 1.3)); /* and then he answers */ return; } } if (busy && s !== DO.flee) return;
    switch (s) {
      case DO.melee: if (this.next[i] <= 0) { this.next[i] = r.range(0.5, 2.2); const q = r.next(), o = this.across(i); if (o < 0) { this.go(i, q < 0.35 ? 'hitA' : q < 0.6 ? 'hitB' : this.wait(i), true); break; } this.go(i, q < 0.42 ? 'hitA' : q < 0.78 ? 'hitB' : 'hitC', true); if (this.due[o] <= 0) this.due[o] = 0.30; this.next[i] = r.range(1.3, 2.8); this.onHit?.(i); } else this.go(i, this.wait(i)); break;
      case DO.shoot: if (this.next[i] <= 0) { this.next[i] = r.range(2.4, 3.4); this.go(i, 'shoot', true); this.onLoose?.(i); } else this.go(i, this.wait(i)); break;
      case DO.brace: this.go(i, 'kneel'); break; case DO.cheer: if (this.next[i] <= 0) { this.next[i] = r.range(1.5, 5); this.go(i, r.chance(0.45) ? 'beat' : r.chance(0.7) ? 'cheer' : this.wait(i)); } break; default: this.go(i, this.wait(i));
    }
  }

  private ai = new Float32Array(4); private ax = new Float32Array(4); private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private sp = new THREE.Sphere(new THREE.Vector3(), 1.6); near = 11; mid = 30; far = 460;
  draw(cam: THREE.PerspectiveCamera, tier: number) {
    const cast = this.S.cast, a = this.ai, x = this.ax, c = cam.position, s2 = this.sp; this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); this.drawn = 0; const lk = tier < 1 ? 0.7 : 1;
    for (let i = 0; i < this.n; i++) {
      const s = this.st[i]; if (s === DO.gone) continue; const dx = this.x[i] - c.x, dz = this.z[i] - c.z, d2 = dx * dx + dz * dz; if (d2 > this.far * this.far) continue; s2.center.set(this.x[i], this.y[i] + 1, this.z[i]); const seen = this.fr.intersectsSphere(s2); if (!seen && d2 > 60 * 60) continue; const d = Math.sqrt(d2); if (s === DO.corpse && d > 170) continue;
      const suit = this.suits[this.suit[i]], cl = this.bank.strips[suit.cls][this.moves[this.move[i]]], f = cl.loop ? this.phase[i] % cl.n : Math.min(cl.n - 1.001, this.phase[i]), f0 = Math.floor(f); let r0 = cl.row + f0, r1 = cl.row + (cl.loop ? (f0 + 1) % cl.n : Math.min(cl.n - 1, f0 + 1)), k = f - f0; if (this.mixT[i] < 1) { r1 = r0; r0 = this.was[i]; k = this.mixT[i]; k = k * k * (3 - 2 * k); }
      a[0] = r0; a[1] = r1; a[2] = k; a[3] = suit.looks[this.look[i]]; x[0] = this.x[i]; x[1] = this.y[i]; x[2] = this.z[i]; { const w = this.yaw[i] + Math.PI; x[3] = clamp(w - Math.floor(w / 6.283185307) * 6.283185307, 0, 6.2831) + 8 * this.vary[i]; } const l = d < this.near * lk ? 0 : d < this.mid * lk ? 1 : 2;
      if (seen) { cast.drawBank(`body${l + 1}`, cast.bodyLod(l + 1), 'body', a, x); cast.drawBank(`s${this.suit[i]}:${l}`, suit.geo[l], 'gear', a, x); this.drawn++; }
      if (d < 330) { const r = d < 34 ? 0 : d < 150 ? 1 : 2; cast.drawBank(`bsh${r}`, cast.bodyLod(3), 'body', a, x, RING[r]); cast.drawBank(`sh${this.suit[i]}:${r}`, suit.geo[2], 'gear', a, x, RING[r]); }
    }
  }
  /** Living men of a side. */
  count(side: number) { let n = 0; for (let i = 0; i < this.n; i++) if (this.st[i] < DO.dying && this.side[i] === side) n++; return n; }
}
/** which shadow cascades reach how far */ const RING = [[0, 1, 2], [2, 3], [3]];
void lerp; void sat; void CLASSES;
