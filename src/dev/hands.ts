// A pair of virtual hands with human limits: it sees late, forgets, mistimes. Used by the playtests and the browser bench.
import { clamp, Rng, wrapAngle } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import type { Eye } from '../game/camera.ts';
import type { Action, Input } from '../game/input.ts';
import type { Hand } from '../game/player.ts';

export interface Nature { /** seconds to notice a blow */ react: number; /** share of blows he does something about */ alert: number; /** share he times for a perfect block */ timing: number; /** share of blows on the beat */ rhythm: number; /** 0..1 how well he picks lines, kicks shields, steps back */ craft: number; /** 0..1 how much he presses */ bold: number }
export const NATURES: Record<string, Nature> = { novice: { react: 0.40, alert: 0.5, timing: 0.05, rhythm: 0.15, craft: 0.1, bold: 0.8 }, average: { react: 0.30, alert: 0.72, timing: 0.22, rhythm: 0.45, craft: 0.45, bold: 0.6 }, good: { react: 0.24, alert: 0.88, timing: 0.5, rhythm: 0.75, craft: 0.8, bold: 0.6 }, master: { react: 0.18, alert: 0.97, timing: 0.82, rhythm: 0.95, craft: 1, bold: 0.7 } };
/** Plays through the keyboard like anyone else. */
export class Hands {
  readonly n: Nature; readonly I: Input; readonly eye: Eye; readonly W: War; readonly rng: Rng; private seen: { by: Fighter; sw: number; at: number; what: 'block' | 'parry' | 'miss' | 'dodge' } | null = null; private t = 0; private next = 0; private release = 0; private keep = 0; private guardT = 0; private kickAt = 0; private combo = 0; walk: ((f: Fighter) => [number, number] | null) | null = null; use = true;
  constructor(n: Nature, I: Input, eye: Eye, W: War, seed = 1) { this.n = n; this.I = I; this.eye = eye; this.W = W; this.rng = new Rng(seed); }
  update(dt: number, hand: Hand) {
    const { I, eye, W, n, rng } = this, p = hand.f, set = (a: Action, on: boolean) => I.act(a, on); this.t += dt; for (const a of ['forward', 'back', 'left', 'right', 'sprint', 'use', 'dodge', 'kick', 'bash', 'thrust', 'over', 'heal'] as Action[]) set(a, false); if (!p.alive) { set('attack', false); set('block', false); return; }
    let t: Fighter | null = null, bd = 1e9, near = 0; for (const m of W.men) if (W.foes(p, m) && m.up && !m.yielded && m.brain?.duty !== 'ring') { const d = p.dist(m); if (d < 5) near++; const s = d + p.facing(m) * 0.8 + (m === p.target ? -0.8 : 0) + (m.brain?.duty === 'flee' ? 6 : 0); if (s < bd) { bd = s; t = m; } }
    const E = eye.pos, turn = (x: number, z: number, k: number) => { const q = Math.hypot(x - p.x, z - p.z), w = q < 14 && q > 0.7 ? Math.atan2(x - E.x, z - E.z) : Math.atan2(x - p.x, z - p.z); eye.yaw = wrapAngle(eye.yaw + wrapAngle(w - eye.yaw) * k); };
    if (!t || p.dist(t) > 30) { set('attack', false); set('block', false); const w = this.walk?.(p); if (w && Math.hypot(w[0] - p.x, w[1] - p.z) > 2) { turn(w[0], w[1], 0.15); set('forward', true); set('sprint', Math.hypot(w[0] - p.x, w[1] - p.z) > 9 && p.st > 40); } if (p.bleed > 0.6 && p.linen > 0) { set('forward', false); set('heal', true); } return; }
    const d = p.dist(t); turn(t.x, t.z, 0.28); eye.pitch += (0.12 - eye.pitch) * 0.2; I.lookX += 0;
    // ---- what is coming
    const T = hand.threat; if (T && T !== t && n.craft > 0.3) turn(T.x, T.z, 0.5); if (T && (!this.seen || this.seen.by !== T || this.seen.sw !== T.swings)) { const r = rng.next(); this.seen = { by: T, sw: T.swings, at: this.t + n.react * rng.range(0.85, 1.3), what: r > n.alert ? 'miss' : rng.next() < n.timing ? 'parry' : p.a.shield || rng.next() < 0.6 ? 'block' : 'dodge' }; }
    const s = this.seen; let ward = false; if (s && T === s.by && this.t >= s.at) { if (s.what === 'block') ward = true; else if (s.what === 'parry') { const left = T.s === ST.wind ? T.windT - T.t : 0; ward = left < W.diff.parry * 0.45 || T.s === ST.strike; } else if (s.what === 'dodge' && T.s === ST.strike && p.st > 20) { set(rng.next() < 0.5 ? 'left' : 'right', true); set('dodge', true); s.what = 'miss'; } } if (ward) this.guardT = 0.12; this.guardT -= dt; const guard = this.guardT > 0; set('block', guard); if (guard) { if (T) { const b = T.blow, k = 42 * n.craft; I.flickX = b.kind === 'slash' && Math.abs(b.dx) > 0.35 ? -Math.sign(b.dx) * k : 0; I.flickY = -clamp(b.kind === 'over' ? 0.8 : -b.dy + (b.pitch > 0.28 ? -0.6 : b.pitch < -0.05 ? 0.3 : 0), -1, 1) * k; } set('attack', false); this.keep = 0; return; }
    const v = W.pairs.victim(p); if (v && this.use && !T) { set('use', true); return; }
    if (n.craft > 0.3 && p.bleed > 1.6 && p.linen > 0 && near === 0) { set('heal', true); return; }
    if (this.keep > 0) { this.keep -= dt; if (this.keep <= 0) set('attack', false); if (d > p.reach) set('forward', true); return; }
    let o: Fighter | null = null; for (const m of W.men) if (m !== t && W.foes(p, m) && m.up && p.dist(m) < 4.2 && (!o || p.dist(m) < p.dist(o))) o = m; if (o && n.craft > 0.3) { // keep them in a line, one behind the other, and give ground when they are not
      const q = wrapAngle(Math.atan2(o.x - p.x, o.z - p.z) - Math.atan2(t.x - p.x, t.z - p.z)); if (Math.abs(q) > 0.35) set(q > 0 ? 'right' : 'left', true); if (Math.abs(q) > 0.7 || (p.dist(o) < 2 && rng.next() < n.craft)) { set('back', true); if (rng.next() < 0.6 * n.craft && T) { set('attack', false); return; } } if (n.craft > 0.7 && p.a.shield && p.dist(o) < 1.7 && d < 1.7 && this.t > this.kickAt && p.st > 40) { set('bash', true); this.kickAt = this.t + 2.5; return; } }
    if (near > 2 && rng.next() < n.craft * 0.5) set('back', true); else if (d > p.reach + 0.25) { set('forward', true); set('sprint', d > 7 && p.st > 40); } else if (d < p.reach * 0.55) set('back', true);
    if (d > p.reach + 0.75 || p.st < 18 + 20 * n.craft) { set('attack', false); return; }
    const beat = W.diff.beat + (rng.next() - 0.5) * (1 - n.rhythm) * 0.3, ready = p.s === ST.free ? this.t > this.next : p.s === ST.recover && p.t >= beat && this.combo > 0; if (!ready) return;
    if (n.craft > 0.4 && t.ward && t.wardT > 0.3 && this.t > this.kickAt && d < 1.7 && rng.next() < 0.6 * n.craft) { set('kick', true); this.kickAt = this.t + 1.6; this.next = this.t + 0.5; return; }
    this.combo = this.combo > 0 ? this.combo - 1 : rng.next() < n.rhythm ? 3 : 1; const q = rng.next(), sp = p.a.wdef.guard === 'spear' || p.a.wdef.guard === 'pole'; I.flickX = I.flickY = 0; if (sp && q < 0.35) set('over', true); else if (q < 0.5 && (sp || p.a.wdef.stab > 0.8)) set('thrust', true); else { const a = rng.range(-0.5, 0.9), l = 60, x = (p.lastKind === 'slash' && this.combo < 3 ? Math.sign(p.lx || 1) : rng.sign()) * Math.cos(a) * l; I.flickX = x; I.flickY = Math.sin(a) * l; set('attack', true); this.keep = 0.07 + (rng.next() < 0.3 * n.craft ? 0.25 : 0); } this.next = this.t + rng.range(0.12, 0.5) * (1.4 - n.bold); void clamp;
  }
}
