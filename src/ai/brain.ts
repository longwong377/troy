// A mind for a man in a battle: sees blows coming a little late, has habits, tires, loses heart. It moves the same Intent a player does.
import { clamp, lerp, rnd, sat, wrapAngle } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { BlowKind } from '../combat/path.ts';
import type { War } from '../combat/war.ts';

export type Duty = 'fight' | 'march' | 'hold' | 'shoot' | 'flee' | 'ring' | 'guard' | 'follow' | 'still' | 'duel';
/** Tastes: how much he presses, waits, fights dirty, feints, dodges, throws. All 0..1. */
export interface Temper { bold: number; dirty: number; sly: number; nimble: number; thrower: number }
interface Goal { x: number; z: number; yaw?: number; /** close enough */ r: number; run?: boolean }

export class Brain {
  readonly f: Fighter; duty: Duty = 'fight'; aware = true; parrying = false; readonly temper: Temper; goal: Goal | null = null; /** will not go further than this from his goal when fighting */ leash = 1e9; home: { x: number; z: number } | null = null; leader: Fighter | null = null; slot = { x: 0, z: 0 }; /** only this man concerns him */ only: Fighter | null = null; /** seconds before he may do anything: surprise, awe */ stunned = 0; suspicion = 0; act = ''; skillUp = 0; mercy = 0; /** somebody else decides for him */ will: ((dt: number, W: War) => void) | null = null; /** seconds left with the shield over his head */ duck = 0; idleOff() { this.idle(''); this.act = ''; }
  private look = rnd.next() * 0.4; private mode: 'circle' | 'press' | 'back' = 'circle'; private modeT = rnd.next(); private turn = rnd.sign(); private combo = 0; private holdT = 0; private feint = false; /** height on the other man he is going for */ private high = 1.22; private seen = new Map<number, number>(); private react: { t: number; what: 'block' | 'dodge' | 'hit' | 'none'; wx: number; wy: number; by: Fighter; until: number } | null = null; private wardT = 0; private wx = 0; private wy = 0; private shot = rnd.next() * 1.5; private aimT = 0; private stuckT = 0; private lastX = 0; private lastZ = 0; private side = rnd.sign(); private flowErr = 0; private kickCd = 1; private actT = rnd.next() * 4; private threw = false; private brave = 0;
  constructor(f: Fighter, temper?: Partial<Temper>) { this.f = f; const r = () => rnd.next(); this.temper = { bold: r(), dirty: r() * r(), sly: r() * f.tr.skill, nimble: r(), thrower: r(), ...temper }; f.brain = this; }
  skill(W: War) { return clamp(this.f.tr.skill + this.skillUp + (W.player && W.player.side !== this.f.side ? W.diff.skill : 0), 0, 1); }

  think(dt: number, W: War) {
    const f = this.f, i = f.i; i.mx = i.mz = 0; i.sprint = false; i.block = false; i.hold = false; i.aim = false; i.crouch = false; this.modeT -= dt; if (this.duck > 0) { this.duck -= dt; if (!f.target || f.dist(f.target) > 4) { i.crouch = true; i.block = true; i.wy = 1; i.guard = true; return; } } this.kickCd -= dt; this.shot -= dt; if (this.stunned > 0) { this.stunned -= dt; return; } if (f.s === ST.dead || f.s === ST.bound) return; if (f.s === ST.down || f.s === ST.rise) { this.react = null; W.endTurn(f); return; }
    if (this.will) { this.will(dt, W); return; } const sk = this.skill(W); this.look -= dt; if (this.look <= 0) { this.look = 0.25 + rnd.next() * 0.3; this.choose(W); }
    if (f.side === 1 && !f.hero) for (const m of W.men) if (m.gift === 'patroclus' && m.up && f.dist(m) < 13 && m.a.worn.some((n) => n.startsWith('corinth'))) f.fear = Math.min(1, f.fear + W.dt * 0.05 * (1.2 - f.tr.nerve)); // it is Achilles, they think
    if (f.fear > 0.62 + 0.5 * f.tr.nerve && this.duty !== 'flee' && !f.hero && this.duty !== 'duel' && !W.steady(f)) { this.brave = 6 + rnd.next() * 8; this.duty = 'flee'; W.endTurn(f); f.target = null; }
    switch (this.duty) { case 'flee': this.flee(dt, W); return; case 'ring': this.ring(dt, W); return; case 'guard': case 'still': this.guard(dt, W); return; default: }
    if (f.a.wdef.guard === 'fist' && !f.spare) this.rearm(W);
    const t = f.target; if (!t || !t.alive) { this.walk(dt, W); return; } i.guard = true; this.idle('');
    if (f.a.wdef.guard === 'bow') { this.archer(dt, W, t, sk); return; } this.melee(dt, W, t, sk);
  }
  private idle(name: string) { const c = this.f.a.c; if (c.act !== name && (name || c.act)) { c.act = name; c.actT = 0; c.actRate = 6; } }
  private choose(W: War) {
    const f = this.f; if (this.only) { f.target = this.only.alive && !this.only.gone ? this.only : null; return; } const range = this.duty === 'march' ? 7 : this.duty === 'hold' ? 5.5 : this.duty === 'follow' ? 11 : 16, bow = f.a.wdef.guard === 'bow'; let best: Fighter | null = null, bs = 1e9; const gx = this.goal?.x ?? f.x, gz = this.goal?.z ?? f.z;
    for (const t of W.men) { if (t.side === f.side || t.gone || t.held || Math.abs(t.y - f.y) > (bow ? 14 : 1.8)) continue; const d = f.dist(t); if (d > (bow ? 55 : range)) continue; if (this.leash < 1e8 && Math.hypot(t.x - gx, t.z - gz) > this.leash) continue; let s = d + W.crowdOn(t) * 1.6 + (t === f.target ? -1.6 : 0) + (t.s === ST.down ? 1.5 : 0) + f.facing(t) * 0.5; if (t.player) s += W.crowdOn(t) >= W.diff.press + 2 ? 4 : -0.6; if (f.lastBy === t && W.time - f.lastByT < 2.5) s -= 2; if (bow && d < 7) s -= 3; if (s < bs) { bs = s; best = t; } } if (best !== f.target) { f.target = best; this.mode = 'circle'; this.modeT = rnd.next() * 0.5; this.react = null; }
  }
  /** Go somewhere without walking through walls or friends. */
  steer(W: War, x: number, z: number, k: number, face = true) {
    const f = this.f, i = f.i; let dx = x - f.x, dz = z - f.z; const d = Math.hypot(dx, dz); if (d < 1e-3) return d; if (W.nav && d > 2.2) { const p = W.nav(f, x, z); if (p) { dx = p[0] - f.x; dz = p[1] - f.z; } } let l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    for (const m of W.men) { if (m === f || !m.up) continue; const ax = f.x - m.x, az = f.z - m.z; if (Math.abs(ax) > 1.7 || Math.abs(az) > 1.7) continue; const q = Math.hypot(ax, az); if (q > 0.05 && q < 1.7 && (m.side === f.side || m !== f.target)) { const w = (1.7 - q) * 0.55; dx += (ax / q) * w; dz += (az / q) * w; } }
    l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const s = W.sol; if (s.push(f.x + dx * 0.9, f.z + dz * 0.9, 0.34, f.y + 0.5, f.y + 1.5)) { const c = Math.cos(0.9 * this.side), q = Math.sin(0.9 * this.side), ex = dx * c - dz * q, ez = dx * q + dz * c; if (s.push(f.x + ex * 0.9, f.z + ez * 0.9, 0.34, f.y + 0.5, f.y + 1.5)) { if (rnd.next() < 0.05) this.side = -this.side; const g = Math.cos(1.6 * this.side), h = Math.sin(1.6 * this.side), a = dx; dx = dx * g - dz * h; dz = a * h + dz * g; } else { dx = ex; dz = ez; } }
    i.mx = dx * k; i.mz = dz * k; if (face) { i.yaw = Math.atan2(dx, dz); i.pitch = 0; } return d;
  }
  private walk(dt: number, W: War) {
    const f = this.f, i = f.i; W.endTurn(f); if (f.a.wdef.guard === 'bow') i.pitch = 0; if (this.duty === 'follow' && this.leader && this.leader.alive) { const L = this.leader, c = Math.cos(L.yaw), s = Math.sin(L.yaw), x = L.x + this.slot.x * c + this.slot.z * s, z = L.z - this.slot.x * s + this.slot.z * c, d = Math.hypot(x - f.x, z - f.z); i.guard = L.i.guard && !!L.target; if (d > 1.1) { i.sprint = d > 7; this.steer(W, x, z, clamp(d / 2.5, 0.35, 1)); } else i.yaw = L.yaw; return; }
    const g = this.goal; if (!g) { i.guard = false; this.actT -= dt; return; } const d = Math.hypot(g.x - f.x, g.z - f.z); if (d > g.r) { i.guard = false; i.sprint = !!g.run && d > 5; this.steer(W, g.x, g.z, d < 1.5 ? 0.4 : g.run ? 1 : 0.62); this.unstick(dt); } else { if (g.yaw !== undefined) i.yaw = g.yaw; i.guard = this.duty === 'hold'; }
  }
  private unstick(dt: number) { const f = this.f; if (Math.hypot(f.x - this.lastX, f.z - this.lastZ) < 0.25 * dt) this.stuckT += dt; else this.stuckT = Math.max(0, this.stuckT - dt); this.lastX = f.x; this.lastZ = f.z; if (this.stuckT > 0.9) { this.side = -this.side; this.stuckT = 0; } }

  // ---- hand to hand
  private melee(dt: number, W: War, t: Fighter, sk: number) {
    const f = this.f, i = f.i, w = f.a.wdef, d = f.dist(t), yaw = Math.atan2(t.x - f.x, t.z - f.z), R = f.reach, down = t.s === ST.down; i.yaw = yaw; i.pitch = clamp(Math.atan2(f.y + 1.36 - (t.y + (down ? 0.25 : this.high)), d), -0.6, 0.8); i.wx = this.wx; i.wy = this.wy;
    this.defend(dt, W, sk);
    if (f.s === ST.wind) { this.wind(dt, W, t, d, R, sk); return; }
    if (f.s === ST.recover && this.combo > 0 && t.up) { // carry on, on the beat if he is good enough
      const e = f.t - W.diff.beat - this.flowErr; if (t.player) this.combo = Math.min(this.combo, W.diff.chain); if (e > 0 && f.st > 14 && d < R + 0.75 && this.combo > 0) { this.combo--; this.flowErr = (rnd.next() - 0.5) * lerp(0.42, 0.06, sk); this.aim(W, t, sk, true); } return; }
    if (f.busy && f.s !== ST.recover) return; if (f.ward && !this.react && this.wardT > 0) { this.wardT -= dt; i.block = true; }
    if (f.riposte > 0 && d < R + 0.7 && t.up && f.s === ST.free && f.st > 8) { this.combo = Math.floor(rnd.next() * 2.4 * (0.4 + sk)); this.aim(W, t, sk); this.holdT = 0; this.feint = false; return; }
    // a beaten man in front of him
    if (d < 2.1 && (t.open || down) && rnd.next() < dt * (t.player ? (W.diff.press > 2 ? 0.8 : 0) : 2.6 * (0.4 + this.temper.bold)) && W.pairs.victim(f)?.t === t) { i.finish = true; return; }
    if (this.duty === 'hold' && this.goal && Math.hypot(f.x - this.goal.x, f.z - this.goal.z) > 1.6) { this.steer(W, this.goal.x, this.goal.z, 0.8, false); i.block = d < 5 && !!f.a.shield; if (d > R + 0.6) return; }
    // spear thrown on the way in
    if (w.throw && f.spare && !this.threw && d > 6 && d < 17 && t.up && this.temper.thrower > (w.id === 'javelin' ? 0.1 : 0.62)) { if (W.sees(f, t) && this.clear(W, t, d)) { i.aim = true; f.aimAt = lead(f, t, w.throw * 0.95); if (f.draw >= 0.98) { this.aimT += dt; if (this.aimT > 0.15 + 0.4 * rnd.next()) { i.aim = false; this.threw = true; this.aimT = 0; } } return; } } if (f.a.weapon === null && f.spare) { i.swap = true; return; }
    if (d > R + 3.2) { W.endTurn(f); i.guard = d < 9; i.sprint = d > 8 && f.st > 40; this.steer(W, t.x, t.z, 1, d > 5); this.unstick(dt); return; }
    const tired = f.st < 20 + 14 * (1 - this.temper.bold); if (this.mode !== 'back' && tired && !down) { this.mode = 'back'; this.modeT = 1 + rnd.next(); W.endTurn(f); }
    if (this.modeT <= 0) { const bold = this.temper.bold * 0.6 + 0.25 + (f.side === W.player?.side ? 0 : sk * 0.15) - f.fear * 0.5; if (this.mode === 'press') { this.mode = 'circle'; this.modeT = 0.5 + rnd.next() * 1.1 * (1.2 - bold); W.endTurn(f); } else if (rnd.next() < bold + (down || t.open ? 0.5 : 0) && W.askTurn(f, t)) { this.mode = 'press'; this.modeT = 1.6 + rnd.next() * 2.2; this.combo = Math.floor(rnd.next() * (1.2 + 3 * sk)); } else { this.mode = 'circle'; this.modeT = 0.3 + rnd.next() * 0.6; if (rnd.next() < 0.4) this.turn = -this.turn; } }
    const sx = Math.sin(yaw), sz = Math.cos(yaw); let go = 0, side = 0;
    if (this.mode === 'press') {
      const want = R + (w.guard === 'two' ? 0.28 : 0.40); if (d > want) go = clamp((d - want) * 2.2, 0.4, 1); else if (d < R * 0.55) go = -0.6; if (d <= want + 0.25 + Math.max(0, -(t.vx * sx + t.vz * sz)) * 0.25 && f.facing(t) < 0.5 && !i.block && f.st > 10) { this.aim(W, t, sk); this.modeT = Math.max(this.modeT, 0.8); return; }
    } else { const keep = Math.max(t.reach, 1.4) + (this.mode === 'back' ? 1.7 : 0.75 + 0.5 * (1 - this.temper.bold)); go = clamp((d - keep) * 1.2, -1, 0.8); side = this.turn * (0.30 + 0.35 * this.temper.nimble); if (go < -0.3 && d < keep - 0.9 && this.temper.dirty > 0.35 && this.kickCd <= 0 && d < 1.35) this.dirty(sk); }
    // a man hiding behind his shield is kicked out of it
    if (t.ward && t.wardT > 0.55 && d < 1.5 && this.kickCd <= 0 && rnd.next() < dt * (1.2 + 3 * sk) * (0.4 + this.temper.dirty)) { this.dirty(sk); return; }
    let mx = sx * go + sz * side, mz = sz * go - sx * side; for (const m of W.men) { if (m === f || m.side !== f.side || !m.up) continue; const ax = f.x - m.x, az = f.z - m.z, q = Math.hypot(ax, az); if (q < 1.5 && q > 0.02) { mx += (ax / q) * (1.5 - q) * 0.7; mz += (az / q) * (1.5 - q) * 0.7; } } const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (W.sol.push(f.x + mx * 0.8, f.z + mz * 0.8, 0.34, f.y + 0.5, f.y + 1.5)) this.turn = -this.turn; if (go < 0 && W.sol.floor(f.x + mx * 1.1, f.z + mz * 1.1, f.y + 0.5) < f.y - 1) { mx = mz = 0; } i.mx = mx; i.mz = mz; if (f.a.shield && this.mode !== 'press' && d < t.reach + 0.8 && f.st > 35 && !this.react) i.block = this.temper.bold < 0.45;
  }
  private dirty(sk: number) { const i = this.f.i; this.kickCd = 2.2 + rnd.next() * 2.5 * (1.3 - sk); if (this.f.a.shield && rnd.next() < 0.5) i.bash = true; else i.kick = true; i.block = false; }
  /** Pick a line of attack: where he is open, what flows from the last blow, and a little whim. */
  private aim(W: War, t: Fighter, sk: number, chain = false) {
    if (t.player) { if (!chain && W.time < W.cue) return; W.cue = W.time + W.diff.gap * (0.8 + 0.4 * rnd.next()); }
    const f = this.f, i = f.i, w = f.a.wdef, opts: [BlowKind, number, number, number][] = [['slash', 1, -0.1, 0], ['slash', -1, -0.1, 0], ['slash', 0.7, -0.7, 0], ['slash', -0.7, -0.7, 0], ['slash', 0.08, -1, 0], ['slash', 0.6, 0.75, 0.12], ['slash', -0.6, 0.75, 0.12], ['thrust', 0, 0, 0], ['thrust', 0, 0, 0.30], ['over', 0, -1, 0]]; let best = opts[0], bs = -9; const spear = w.guard === 'spear' || w.guard === 'pole', sh = !!t.a.shield, down = t.s === ST.down;
    for (const o of opts) { const sl = o[0] === 'slash'; if (!sl && w.stab < 0.35) continue; if (o[0] === 'over' && !spear) continue; let s = sl ? w.cut * (spear ? 0.35 : 1) + w.blunt * 0.45 : w.stab * (spear ? 1.5 : 0.85); if (sl && w.guard === 'fist') s *= 0.6; if (sh) { if (sl && o[1] > 0.5) s -= 0.35 * sk; if (sl && o[1] < -0.5) s += 0.25 * sk; if (o[0] === 'over') s += t.ward ? 0.7 : 0.2; if (o[0] === 'thrust') s += o[3] > 0.1 ? 0.35 * sk : -0.15; } if (sl && f.s === ST.recover && f.lastKind === 'slash') s -= 0.4 * (f.lx * o[1] + f.ly * o[2]); if (down) s += o[2] < -0.5 ? 0.8 : -0.4; s += rnd.next() * lerp(1.1, 0.6, sk); if (s > bs) { bs = s; best = o; } }
    i.atk = best[0]; i.dx = best[1]; i.dy = best[2] || -0.01;
    // over the rim at the throat, under it at the legs, or straight in where nothing covers him
    const lowShield = !sh || t.i.wy < -0.3, r1 = rnd.next(), up = best[0] === 'over' ? 0.8 : best[2] < -0.5 ? 0.75 : best[3] > 0.1 ? 0.06 : 0.46 + (lowShield ? 0.12 : 0) + 0.10 * sk; this.high = r1 < up ? 1.50 + rnd.next() * 0.09 : sh && !t.open ? (best[3] > 0.1 || rnd.next() < 0.34 ? 0.80 : 1.18) : 1.0 + rnd.next() * 0.35; i.hold = true; const r = rnd.next(); this.holdT = r < 0.22 + 0.3 * sk ? 0.12 + rnd.next() * 0.55 : 0; this.feint = sk > 0.4 && this.temper.sly > 0.25 && rnd.next() < 0.18 * sk + 0.16 * this.temper.sly;
  }
  private wind(dt: number, W: War, t: Fighter, d: number, R: number, sk: number) {
    const f = this.f, i = f.i; void W; i.hold = this.holdT > 0; const ready = f.t > f.windT * 0.72; if (ready) this.holdT -= dt; if (this.feint && ready) { this.feint = false; i.block = true; this.wardT = 0; this.combo = Math.max(this.combo, 1); this.modeT = Math.max(this.modeT, 0.9); this.mode = 'press'; return; } const sx = Math.sin(i.yaw), sz = Math.cos(i.yaw); if (d > R + 0.15) { i.mx = sx; i.mz = sz; } else if (d < R * 0.6) { i.mx = -sx * 0.5; i.mz = -sz * 0.5; } if (d > R + 1.3) i.hold = f.t < f.windT + 0.6; void sk;
  }
  /** Notice blows aimed at him and do something about them, a human moment later. */
  private defend(dt: number, W: War, sk: number) {
    const f = this.f, i = f.i; for (const o of W.men) { if (o.side === f.side || (o.s !== ST.wind && o.s !== ST.strike && o.s !== ST.leap)) continue; const d = f.dist(o); if (d > o.reach + 1.0 || o.facing(f) > 0.65) continue; if (this.seen.get(o.id) === o.swings) continue; this.seen.set(o.id, o.swings); if (this.seen.size > 24) this.seen.clear();
      const vis = f.facing(o) < 1.5, rt = lerp(0.36, 0.13, sk) * (0.8 + rnd.next() * 0.5) + (f.target === o ? 0 : 0.12), b = o.blow, heavy = o.a.wdef.mass > 2; if (!vis || !f.able) continue; const rep = o.player ? W.habit.n : 0, block = lerp(0.42, 0.92, sk) * (o.player ? W.diff.ward : 1) * (f.st > 14 ? 1 : 0.4) * (f.s === ST.strike ? 0 : 1); let what: 'block' | 'dodge' | 'hit' | 'none' = 'none'; const r = rnd.next(); if (r < block) what = (heavy && !f.a.shield) || (!f.a.shield && this.temper.nimble > 0.6 && rnd.next() < 0.5) || (heavy && rnd.next() < 0.5 * sk) ? 'dodge' : 'block'; else if (sk > 0.5 && r < block + 0.06 && f.a.wdef.wind < 0.34) what = 'hit'; if (f.s === ST.wind && what === 'block' && f.t > f.windT * 0.6 && rnd.next() < 0.5) what = 'none';
      this.parrying = what === 'block' && rnd.next() < (lerp(-0.05, 0.36, sk) + Math.min(0.4, rep * 0.10)) * (o.player && o.blow.power > 0.5 ? 0.6 : 1); this.react = { t: rt, what, wx: Math.abs(b.dx) > 0.35 && b.kind === 'slash' ? Math.sign(b.dx) : 0, wy: b.kind === 'over' ? 0.8 : clamp(-b.dy, -1, 1), by: o, until: 0 }; }
    const a = this.react; if (!a) return; a.t -= dt; const o = a.by, on = o.s === ST.wind || o.s === ST.strike || o.s === ST.leap; if (a.t > 0) { if (!on) this.react = null; return; }
    if (a.what === 'block') { this.wx = a.wx; this.wy = a.wy; i.block = true; if (!on) { a.until += dt; if (a.until > 0.10 + (1 - sk) * 0.3) { this.react = null; this.parrying = false; } } if (W.time - o.swungAt > 3) this.react = null; }
    else if (a.what === 'dodge') { const s = Math.sin(f.yaw), c = Math.cos(f.yaw), q = this.turn; if (o.s === ST.strike || o.t > o.windT * 0.7) { i.mx = -s * 0.6 + c * q * 0.8; i.mz = -c * 0.6 - s * q * 0.8; i.dodge = true; this.react = null; if (sk > 0.5 && rnd.next() < sk * 0.6) { this.mode = 'press'; this.modeT = 1.2; } } if (!on) this.react = null; }
    else if (a.what === 'hit') { if (f.s === ST.free && f.dist(o) < f.reach + 0.5) this.aim(W, o, sk); this.react = null; } else this.react = null;
  }

  // ---- bows
  private clear(W: War, t: Fighter, d: number) { const f = this.f, dx = (t.x - f.x) / d, dz = (t.z - f.z) / d; for (const m of W.men) { if (m === f || m.side !== f.side || !m.up) continue; const ax = m.x - f.x, az = m.z - f.z, q = ax * dx + az * dz; if (q > 0.3 && q < d && Math.abs(ax * dz - az * dx) < 0.55 + (q > 14 ? -0.2 : 0)) return false; } return true; }
  private archer(dt: number, W: War, t: Fighter, sk: number) {
    const f = this.f, i = f.i, d = f.dist(t); i.yaw = Math.atan2(t.x - f.x, t.z - f.z); if (f.missiles <= 0 || (d < 4.2 && f.spare)) { if (f.spare) { i.swap = true; return; } } if (d < 7 && t.up) { const s = Math.sin(i.yaw), c = Math.cos(i.yaw); i.mx = -s; i.mz = -c; if (d < 2 && this.kickCd <= 0) { this.kickCd = 2.5; i.kick = true; } this.defend(dt, W, sk * 0.6); if (d < 4) return; } if (d > 42) { this.steer(W, t.x, t.z, 0.8); return; }
    if (this.shot > 0) { if (d > 7) this.sidestep(W); return; } if (!W.sees(f, t) || !this.clear(W, t, d)) { this.sidestep(W); if (f.s === ST.aim) i.aim = true; return; } i.aim = true; f.aimAt = lead(f, t, 54); if (f.draw >= 1) { this.aimT += dt; if (this.aimT > lerp(0.7, 0.2, sk) * (0.6 + rnd.next() * 0.8)) { i.aim = false; this.aimT = 0; this.shot = lerp(2.6, 0.9, sk) * (0.6 + rnd.next()); } }
  }
  private sidestep(W: War) { const f = this.f, i = f.i, s = Math.sin(i.yaw), c = Math.cos(i.yaw); i.mx = c * this.turn * 0.45; i.mz = -s * this.turn * 0.45; if (rnd.next() < 0.006 || W.sol.push(f.x + i.mx * 2, f.z + i.mz * 2, 0.34, f.y + 0.5, f.y + 1.5)) this.turn = -this.turn; }

  // ---- losing heart, keeping watch, standing in the ring
  private flee(dt: number, W: War) {
    const f = this.f, i = f.i; i.guard = false; i.sprint = true; this.brave -= dt; let x = 0, z = 0; for (const o of W.men) { if (o.side === f.side || !o.up) continue; const ax = f.x - o.x, az = f.z - o.z, q = Math.hypot(ax, az); if (q < 14) { x += ax / (q * q + 0.5); z += az / (q * q + 0.5); } } const h = this.home; if (h) { const ax = h.x - f.x, az = h.z - f.z, q = Math.hypot(ax, az); if (q > 3) { x += (ax / q) * 0.35; z += (az / q) * 0.35; } } const l = Math.hypot(x, z); if (l > 1e-4) this.steer(W, f.x + (x / l) * 6, f.z + (z / l) * 6, 1); this.unstick(dt); f.fear = Math.max(0, f.fear - dt * 0.03); if (rnd.next() < dt * 0.25) W.snd?.cry('fear', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 0.7 }); if (this.brave <= 0) { f.fear = 0.25; this.duty = 'fight'; }
  }
  private ring(dt: number, W: War) {
    const f = this.f, i = f.i, g = this.goal; i.guard = false; W.endTurn(f); if (!g) return; const d = Math.hypot(g.x - f.x, g.z - f.z); if (d > 0.5) { this.idle(''); this.steer(W, g.x, g.z, clamp(d / 3, 0.35, 0.8)); if (g.yaw !== undefined && d < 1.2) i.yaw = g.yaw; } else { if (g.yaw !== undefined) i.yaw = g.yaw; this.actT -= dt; if (this.actT <= 0) { this.actT = 2 + rnd.next() * 5; const x = W.heat; this.act = rnd.next() < 0.25 + x ? (f.a.shield && rnd.next() < 0.5 ? 'beat' : rnd.next() < 0.6 ? 'cheer' : 'shout') : rnd.next() < 0.4 ? 'look' : ''; if (this.act === 'cheer' || this.act === 'shout') { f.cheer = 1.5; if (rnd.next() < 0.3) W.snd?.cry(rnd.next() < 0.7 ? 'cheer' : 'taunt', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 0.7 }); } } this.idle(this.act); }
    if (this.only === null && W.player && W.player.side !== f.side && false) this.duty = 'fight';
  }
  private guard(dt: number, W: War) {
    const f = this.f, i = f.i, p = W.player, g = this.goal; i.guard = false; f.target = null; if (this.duty === 'still') { this.idle(this.act); if (g && g.yaw !== undefined) i.yaw = g.yaw; return; }
    if (p && p.side !== f.side && p.alive) { const d = f.dist(p), a = f.facing(p), v = Math.hypot(p.vx, p.vz); let s = 0; if (d < 26 && a < 1.0 && Math.abs(p.y - f.y) < 6 && W.sees(f, p)) s = (1 - d / 26) * (p.i.crouch ? 0.45 : 1.2) * W.light * (p.gift === 'odysseus' ? 0.5 : 1); if (d < 9 && v > 2.4 && !p.i.crouch) s += 0.6 * (1 - d / 9); if (d < 1.4) s += 1.2; this.suspicion = clamp(this.suspicion + (s > 0.03 ? s * 1.1 : -0.22) * dt, 0, 1); if (this.suspicion > 0.35) { i.yaw = Math.atan2(p.x - f.x, p.z - f.z); this.idle(''); } if (this.suspicion >= 1 || f.lastByT > W.time - 0.5) { this.alarm(W); return; } } for (const m of W.fallen) if (m.side === f.side && W.time - m.diedT < 30 && f.dist(m) < 9 && f.facing(m) < 1.1 && W.sees(f, m)) { this.suspicion = 1; }
    if (this.suspicion > 0.35) return; if (g) { const d = Math.hypot(g.x - f.x, g.z - f.z); if (d > g.r) { this.idle(''); this.steer(W, g.x, g.z, 0.42); } else { if (g.yaw !== undefined) i.yaw = g.yaw; this.idle(this.act); } }
  }
  /** Seen! */
  alarm(W: War) { const f = this.f; this.aware = true; this.duty = 'fight'; this.idle(''); f.shout = 1; W.snd?.cry('order', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); for (const m of W.men) if (m.side === f.side && m.brain && !m.brain.aware && f.dist(m) < 24) { m.brain.stunned = 0.3 + rnd.next() * 0.8; m.brain.aware = true; m.brain.duty = 'fight'; } }
  private rearm(W: War) { const f = this.f, it = W.litter.nearest(f.x, f.y, f.z, 5, (i) => i.kind === 'weapon' && !i.load.length); if (!it) return; const d = Math.hypot(it.p[0] - f.x, it.p[2] - f.z); if (d < 0.9 && f.s === ST.free) { W.pickUp(f, it); return; } if (!f.target || f.dist(f.target) > 2) this.steer(W, it.p[0], it.p[2], 1); }
}
function lead(f: Fighter, t: Fighter, v: number): [number, number, number] { const d = f.dist(t), s = (d / v) * 1.02, k = 0.8 + 0.2 * sat(f.tr.skill); return [t.x + t.vx * s * k, t.y + (t.s === ST.down ? 0.25 : t.i.crouch ? 0.8 : 1.22), t.z + t.vz * s * k]; }
void wrapAngle;
