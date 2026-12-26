// One thing for the weapon and one for the rest of him: what a practised man does on purpose, once in a while, for a good deal of breath.
import { angleLerp, clamp, sat, wrapAngle } from '../core/math.ts';
import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import { jolt, type War } from '../combat/war.ts';
import type { BlowKind } from '../combat/path.ts';
import { depth, familyOf } from './knacks.ts';
import { type Family, KNACKS } from './lore/knacks.ts';
import { RIPE, type Trick, TRICKS } from './lore/tricks.ts';

export type Slot = 'hand' | 'body'; export const BODY: readonly Family[] = ['shield', 'foot', 'thrown'];
export const ripe = (n: Record<string, number>, of: Family) => KNACKS.reduce((s, k) => s + (k.of === of ? depth(n, k.id) : 0), 0) >= RIPE;
/** What he would do now: the one he chose, or the first there is. */
export function trickOf(n: Record<string, number>, own: Record<string, string>, slot: Slot, weapon: string): Trick | null {
  if (slot === 'hand') { const of = familyOf(weapon); if (of === 'thrown' || !ripe(n, of)) return null; const l = TRICKS.filter((t) => t.of === of); return l.find((t) => t.id === own[of]) ?? l[0]; }
  const l = TRICKS.filter((t) => BODY.includes(t.of) && ripe(n, t.of)); return l.find((t) => t.id === own.body) ?? l[0] ?? null;
}
export const REST: Record<Slot, number> = { hand: 11, body: 14 }, COST: Record<Slot, number> = { hand: 24, body: 20 };
interface Blow1 { k: BlowKind; dx: number; dy: number; /** seconds it is drawn back, how hard, and how low */ T: number; p?: number; pitch?: number; full?: boolean }
const BLOWS: Record<string, readonly Blow1[]> = {
  hemcollar: [{ k: 'slash', dx: 1, dy: -0.12, T: 0.2, pitch: 0.6 }, { k: 'slash', dx: -1, dy: 0.12, T: 0.12, p: 0.3, pitch: -0.08, full: true }], longstep: [{ k: 'thrust', dx: 0, dy: 0.01, T: 0.32, p: 0.55, full: true }], reap: [{ k: 'slash', dx: 1, dy: -0.05, T: 0.28, p: 0.3, pitch: 0.62 }], threes: [{ k: 'thrust', dx: 0, dy: 0.2, T: 0.17 }, { k: 'thrust', dx: 0.5, dy: 0.2, T: 0.1 }, { k: 'thrust', dx: -0.4, dy: -0.4, T: 0.1, p: 0.35 }],
  hook: [{ k: 'slash', dx: 0.5, dy: -0.85, T: 0.26, p: 0.2 }], wheel: [{ k: 'slash', dx: 1, dy: 0, T: 0.3, p: 0.4, pitch: 0.05 }], ground: [{ k: 'slash', dx: 0.1, dy: -1, T: 0.42, p: 0.7, pitch: 0.7 }], anvil: [{ k: 'slash', dx: 0.25, dy: -1, T: 0.62, p: 1, full: true }], fling: [{ k: 'slash', dx: 1, dy: -0.2, T: 0.14 }], mine: [{ k: 'slash', dx: 1, dy: -0.5, T: 0.12, pitch: 0.3 }],
};
export class Tricks {
  private W: War; private n: () => Record<string, number>; private own: () => Record<string, string>; readonly cool: Record<Slot, number> = { hand: 0, body: 0 };
  /** the one that he is in the middle of */ now: { id: string; t: number; step: number; swing: number; done: boolean; hit: Set<Fighter>; spun: number; mark: Fighter | null; from: number } | null = null; /** where the eye ought to look, if it's been left behind */ look: number | null = null;
  constructor(W: War, n: () => Record<string, number>, own: () => Record<string, string>) { this.W = W; this.n = n; this.own = own; }
  of(slot: Slot, f: Fighter) { const t = trickOf(this.n(), this.own(), slot, f.a.wdef.id); return t && t.needs === 'shield' && !f.a.shield ? null : t; }
  /** Asked for. False: he hasn't one, and the key means what it always did. */
  ask(slot: Slot, f: Fighter): boolean {
    const t = this.of(slot, f); if (!t) return false; if (this.now) return true; if (this.cool[slot] > 0 || f.st < COST[slot] || f.held || f.air > 0) { this.W.h.spent?.(f); return true; } if (f.s !== ST.free && f.s !== ST.recover) return true;
    this.cool[slot] = REST[slot]; this.start(t.id, f); f.spend(COST[slot]); return true;
  }
  /** Straight to it, with nobody's leave: for the tests, and for whoever else is taught one. */
  start(id: string, f: Fighter) {
    const W = this.W, T = f.target && f.target.up ? f.target : null; this.now = { id, t: 0, step: 0, swing: f.swings, done: false, hit: new Set(), spun: 0, mark: T, from: f.yaw }; f.ward = false; if (T && f.dist(T) < 6) f.yaw = f.i.yaw = Math.atan2(T.x - f.x, T.z - f.z); W.effort(f, 0.9); if (BLOWS[id]) { this.blow(f); return; }
    if (id === 'ram') { f.shoves++; f.set(ST.bash, 0.86); W.snd?.cry('rage', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 0.8 }); } else if (id === 'rim') { f.shoves++; f.set(ST.bash, 0.52); f.kx += Math.sin(f.yaw) * 4; f.kz += Math.cos(f.yaw) * 4; } else if (id === 'scythe') { f.shoves++; f.set(ST.kick, 0.6); } else if (id === 'behind') { f.set(ST.dodge, 0.42); f.safe = Math.max(f.safe, 0.42); W.sound('slide', f, 0.7); } else f.set(ST.throw, id === 'sand' ? 0.42 : 0.5);
  }
  private blow(f: Fighter) { const N = this.now!, b = BLOWS[N.id][N.step]; f.begin(this.W, b.k, b.dx, b.dy); f.windT = b.T / (0.72 + 1.25 * (b.p ?? 0)); if (b.full) f.full = true; N.swing = f.swings; N.done = false; if (N.id === 'longstep') { const d = N.mark ? clamp(f.dist(N.mark) - f.reach + 0.35, 0, 3.2) : 2.4; f.kx += Math.sin(f.yaw) * d * 7.2; f.kz += Math.cos(f.yaw) * d * 7.2; } }
  /** everybody in front of him, or all round */
  private round(f: Fighter, r: number, half: number, fn: (m: Fighter, dx: number, dz: number, d: number) => void) { const W = this.W; for (const m of [...W.men]) { if (m === f || !W.foes(f, m) || !m.up || m.held || m.safe > 0 || Math.abs(m.y - f.y) > 1.2) continue; const d = f.dist(m); if (d > r || f.facing(m) > half) continue; m.lastBy = f; m.lastByT = W.time; fn(m, (m.x - f.x) / (d || 1), (m.z - f.z) / (d || 1), d); } }
  /** The feet go: a man at once, and one of the great ones only if there wasn't much left holding him up. */
  private trip(m: Fighter, dx: number, dz: number, bal: number, J = 130) { m.bal -= bal * (m.hero ? 0.55 : 1); jolt(m, dx, dz, 0.5, 6); if (m.bal <= 0) this.W.knock(m, dx, 0.2, dz, J); else m.hero ? m.flinch(0.35) : m.reel(0.8); }
  /** before the fight moves on, once a frame */
  update(dt: number, f: Fighter) {
    for (const k of ['hand', 'body'] as const) this.cool[k] = Math.max(0, this.cool[k] - dt); const N = this.now, W = this.W, i = f.i; this.look = null; if (!N) return; N.t += dt; if (!f.alive || f.held || f.s === ST.reel || f.s === ST.flinch || f.s >= ST.down || N.t > 2.6) { this.now = null; return; }
    i.block = i.dodge = i.kick = i.bash = i.jump = i.finish = i.swap = i.aim = false; i.atk = i.turn = null; i.crouch = false; const L = BLOWS[N.id], m = N.mark; if (m?.up && N.id !== 'wheel' && f.dist(m) < 6) i.yaw = Math.atan2(m.x - f.x, m.z - f.z);
    if (L) {
      const b = L[N.step]; if (b.pitch !== undefined) i.pitch = b.pitch; i.hold = f.s === ST.wind && f.t / f.windT < 0.72 + 1.25 * (b.p ?? 0) - 0.02; if (f.s === ST.strike) {
        if (N.id === 'wheel') { const u = sat(f.u / 0.9), a = u * Math.PI * 2; f.yaw = wrapAngle(f.yaw + a - N.spun); i.yaw = f.yaw; N.spun = a; } if (!N.done && f.u > 0.45) { N.done = true; this.lands(f, N.id); }
      } else if (f.s === ST.recover || (f.s === ST.free && N.t > 0.1)) { if (!N.done && f.s === ST.recover) { N.done = true; this.lands(f, N.id); /* it met something on the way, and that was near enough */ } if (++N.step < L.length) this.blow(f); else this.now = null; }
      return;
    }
    if (N.id === 'ram') { const s = 6.6 * sat((0.8 - N.t) * 6); f.kx = Math.sin(f.yaw) * s; f.kz = Math.cos(f.yaw) * s; i.mx = i.mz = 0; this.round(f, 1.5, 0.95, (t, dx, dz) => { if (N.hit.has(t)) return; N.hit.add(t); W.sound('block', t, 1, { a: 'hide', b: t.a.sdef ? 'hide' : 'flesh' }); W.h.shake?.(0.45, t.x, t.y + 1.2, t.z); t.kx += dx * 5.5; t.kz += dz * 5.5; t.ward = false; this.trip(t, dx, dz, 72, 230); }); if (N.t > 0.86) this.now = null; return; }
    if (N.id === 'behind') {
      if (m?.up && f.dist(m) < 4) { const a = Math.atan2(f.x - m.x, f.z - m.z), back = wrapAngle(m.yaw + Math.PI - a), w = Math.sign(back || 1) * Math.min(Math.abs(back), 11 * dt), r = 1.25, d = f.dist(m), n = a + w, q = d + (r - d) * sat(dt * 9); f.kx = (m.x + Math.sin(n) * q - f.x) / Math.max(dt, 1e-3); f.kz = (m.z + Math.cos(n) * q - f.z) / Math.max(dt, 1e-3); const v = Math.hypot(f.kx, f.kz); if (v > 13) { f.kx *= 13 / v; f.kz *= 13 / v; } f.yaw = i.yaw = Math.atan2(m.x - f.x, m.z - f.z); this.look = f.yaw; }
      else if (N.t < 0.05) { f.kx = Math.sin(f.yaw) * 7; f.kz = Math.cos(f.yaw) * 7; } if (N.t > 0.4) { f.kx *= 0.15; f.kz *= 0.15; if (m?.up && f.dist(m) < 2.4) { m.ward = false; m.fooled = Math.max(m.fooled, m.hero ? 0.35 : 0.75); W.h.flanked?.(f, m); } this.now = null; } return;
    }
    const at: Record<string, number> = { rim: 0.2, scythe: 0.24, sand: 0.14, stone: 0.16 }; if (!N.done && N.t >= at[N.id]) { N.done = true; this.lands(f, N.id); } if (N.t > at[N.id] + 0.3) this.now = null;
  }
  /** Where it comes to something. */
  private lands(f: Fighter, id: string) {
    const W = this.W, T = this.now!.mark, near = (r: number, half = 1) => { let b: Fighter | null = T?.up && !T.held && f.dist(T) < r && f.facing(T) < half ? T : null; if (!b) this.round(f, r, half, (m) => { if (!b || f.dist(m) < f.dist(b)) b = m; }); return b as Fighter | null; };
    switch (id) {
      case 'reap': this.round(f, f.reach + 0.25, 1.35, (m, dx, dz) => { W.sound('bone', m, 0.5); this.trip(m, dx * 0.3, dz * 0.3, 105); }); break;
      case 'wheel': break;
      case 'ground': W.h.shake?.(0.8, f.x, f.y, f.z); for (let a = 0; a < 6; a++) W.h.dust?.(f.x + Math.sin(a) * 1.4, f.y, f.z + Math.cos(a) * 1.4, 0.9, f.surf); W.sound('bodyfall', f, 1); this.round(f, 3, Math.PI, (m, dx, dz, d) => this.trip(m, dx, dz, 85 * (1.2 - d / 4), 150)); break;
      case 'hook': { const m = near(f.reach + 0.5); if (!m) break; const d = f.dist(m) || 1; m.ward = false; m.wardT = 9; m.loose = Math.max(m.loose, m.hero ? 1 : 1.8); if (m.a.shield) { m.shieldHp -= m.shieldMax * 0.35; W.sound('block', m, 1, { a: 'bronze', b: 'wood' }); if (m.shieldHp <= 0 || (!m.hero && m.shieldHp < m.shieldMax * 0.4)) { m.a.dropShield([(f.x - m.x) / d * 3, 1.5, (f.z - m.z) / d * 3]); m.a.carry(null); m.weigh(); } } m.kx += (f.x - m.x) / d * 5; m.kz += (f.z - m.z) / d * 5; m.hero ? m.flinch(0.4) : m.reel(0.9); break; }
      case 'fling': { const m = near(1.75, 1.1); if (!m) break; const s = Math.sin(f.yaw), c = Math.cos(f.yaw); if (m.hero && m.bal > m.balMax * 0.6) { this.trip(m, s, c, 60); break; } const d = 0.9; m.x = f.x - c * d; m.z = f.z + s * d; m.place(m.x, m.z, m.yaw, m.y); W.knock(m, -s, 0.75, -c, 300); m.hp = Math.max(W.sport ? 1 : m.floor || 1, m.hp - 9); W.h.shake?.(0.5, m.x, m.y, m.z); W.sound('kick', m, 1, { b: 'flesh' }); break; }
      case 'mine': { const m = near(1.9, 1.1); if (!m) break; m.ward = false; if (m.a.weapon && !m.hero) { m.a.dropWeapon([Math.cos(f.yaw) * 3, 2, -Math.sin(f.yaw) * 3]); m.a.arm(null); m.weigh(); } else m.fooled = Math.max(m.fooled, 0.7); m.loose = Math.max(m.loose, 1.2); m.flinch(0.6); W.sound('bone', m, 0.7); break; }
      case 'rim': { const m = near(1.9, 1.1); if (!m) break; W.sound('block', m, 1, { a: 'bronze', b: 'bone' }); m.daze = Math.min(1, m.daze + (m.hero ? 0.5 : 1)); m.hp = Math.max(W.sport ? 1 : m.floor || 1, m.hp - 8); m.ward = false; jolt(m, Math.sin(f.yaw), Math.cos(f.yaw), 1.6, 7); m.bal -= 20; m.reel(m.hero ? 0.8 : 1.6); W.h.shake?.(0.35, m.x, m.y + 1.4, m.z); W.h.broke?.(m, 'guard'); break; }
      case 'scythe': W.h.dust?.(f.x, f.y, f.z, 0.7, f.surf); this.round(f, 1.95, 1.7, (m, dx, dz) => { W.sound('kick', m, 0.8, { b: 'flesh' }); this.trip(m, -dx * 0.3, -dz * 0.3, 105, 120); }); break;
      case 'sand': { const s = Math.sin(f.yaw), c = Math.cos(f.yaw); for (let k = 1; k < 4; k++) W.h.dust?.(f.x + s * k, f.y + 1.3, f.z + c * k, 0.7, f.surf); this.round(f, 4, 0.6, (m) => { const h = m.hero ? 0.45 : 1; m.daze = Math.min(1, m.daze + 0.6 * h); m.fooled = Math.max(m.fooled, 1.1 * h); m.ward = false; m.flinch(0.7 * h); if (m.brain) m.brain.stunned = Math.max(m.brain.stunned, 1.4 * h); }); break; }
      case 'stone': { const v = 26, x = f.x + Math.sin(f.yaw) * 0.45, y = f.y + 1.65, z = f.z + Math.cos(f.yaw) * 0.45, a = f.aimAt, to = T?.up ? [T.x + T.vx * 0.25, T.y + 1.6 * T.a.anim.k, T.z + T.vz * 0.25] : a ?? [f.x + Math.sin(f.yaw) * 14, f.y + 1.2, f.z + Math.cos(f.yaw) * 14], dx = to[0] - x, dy = to[1] - y, dz = to[2] - z, t = Math.hypot(dx, dy, dz) / v || 0.1; W.missiles.shoot('rock', x, y, z, dx / t, dy / t + 4.9 * t, dz / t, f, f.side); W.sound('spear_throw', f, 0.8); break; }
      default:
    }
  }
  /** Bronze has gone in somewhere while he was doing it. */
  hit(H: Hurt, m: Fighter) { const N = this.now; if (!H.by?.player || m.player) return; if (H.weapon === 'rock' && /^(head|face|neck|jaw)$/.test(H.place)) { m.daze = Math.min(1, m.daze + 0.6); if (!m.hero) m.reel(1.1); } if (!N || !BLOWS[N.id]) return; if (N.id === 'wheel') { m.bal -= 35; if (m.bal <= 0 && !m.hero && m.up) this.W.knock(m, H.dx, 0.2, H.dz, 150); } }
  blocked(by: Fighter, att: Fighter) { const N = this.now; if (!N || !att.player) return; if (N.id === 'anvil' && by.a.shield) { by.shieldHp -= by.shieldMax * 0.5; by.bal -= 30; if (by.shieldHp <= 0) { by.a.dropShield([0, 2, 0]); by.a.carry(null); by.weigh(); } if (!by.hero) by.reel(1); } if (N.id === 'wheel') by.bal -= 30; }
}
export const eyeTo = (yaw: number, to: number, dt: number) => angleLerp(yaw, to, 1 - Math.exp(-dt * 9));
