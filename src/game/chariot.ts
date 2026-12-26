// Two horses, two wheels, and two people standing on a floor of straps. One holds the reins; the other does the harm. It goes very well, in a straight line.
import { clamp, damp, lerp, sat, TAU, wrapAngle } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Solid } from '../world/solids.ts';
import { SURF } from '../world/builder.ts';
import * as Q from '../world/props.ts';
import type { Game } from './game.ts';
import type { Mover } from './world.ts';

const FRAMES = 8, DECK = 0.53, FLOOR = 0.52;
export interface Look { paint?: [number, number, number]; device?: string; coat?: Parameters<typeof Q.horse>[1]; gilt?: boolean }
/** What the hands on the reins want: -1..1 round to the left, -1..1 held in or let go, and the whip. */
export interface Rein { turn: number; go: number; whip: boolean }
export type Blow = 'wall' | 'over' | 'horse' | '';
/** How a car goes, with nothing in it that has to be seen: so that it can be tried without a screen. */
export class Gait {
  x: number; z: number; yaw: number; v = 0; w = 0; /** 0 upright .. 1 over */ lean = 0; /** which way it leans */ way = 1; team = 100; wind = 100; wreck: Blow = ''; bumped = 0;
  constructor(x: number, z: number, yaw: number) { this.x = x; this.z = z; this.yaw = yaw; }
  /** the pull of the ground outward, m/s² */ get pull() { return Math.abs(this.v * this.w); }
  step(dt: number, r: Rein, grip = 1, blocked: (x: number, z: number) => [number, number] | null = () => null) {
    if (this.wreck) { this.v *= Math.exp(-dt * 3); return; } const top = (r.whip && this.wind > 4 ? 13 : 9.5) * (0.6 + 0.4 * sat(this.team / 60)) * grip, want = r.go > 0 ? top * r.go : r.go < 0 ? 0 : Math.min(this.v, 6.5) * 0.98; this.wind = clamp(this.wind + dt * (r.whip && this.v > 7 ? -11 : 7), 0, 100);
    this.v += clamp(want - this.v, -dt * (r.go < 0 ? 7 : 2.2), dt * (r.whip ? 5.2 : 3.6)); /* it turns on its own wheel when it's slow, and in a great circle when it isn't */ const rate = this.v < 0.4 ? 0 : Math.min(1.5, (6.6 + 0.28 * this.v) / Math.max(1, this.v)) * (this.v < 2 ? this.v / 2 : 1); this.w += (r.turn * rate - this.w) * damp(3.4, dt); this.yaw = wrapAngle(this.yaw + this.w * dt);
    const over = this.pull / (8.6 * (0.7 + 0.3 * grip)); if (Math.abs(this.w) > 0.02) this.way = Math.sign(this.w); this.lean = clamp(this.lean + (over > 1 ? (over - 1) * 2.4 : -1.6) * dt, 0, 1); if (this.lean >= 1) { this.wreck = 'over'; return; }
    const nx = this.x + Math.sin(this.yaw) * this.v * dt, nz = this.z + Math.cos(this.yaw) * this.v * dt; this.bumped = Math.max(0, this.bumped - dt); for (const d of [2.9, 0]) { const X = nx + Math.sin(this.yaw) * d, Z = nz + Math.cos(this.yaw) * d, q = blocked(X, Z); if (!q) continue; const dx = q[0] - X, dz = q[1] - Z, l = Math.hypot(dx, dz) || 1, on = -(dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / l; if (on > 0.75 && this.v > 8.5) { this.wreck = 'wall'; return; } this.v *= 1 - clamp(on, 0.1, 0.9) * (this.bumped ? 0.2 : 0.75); this.bumped = 0.4; this.x = nx + dx; this.z = nz + dz; const a = wrapAngle(Math.atan2(dx, dz) - this.yaw); this.yaw = wrapAngle(this.yaw + clamp(a, -1, 1) * dt * 2.2); return; }
    this.x = nx; this.z = nz; if (this.team <= 0) this.wreck = 'horse';
  }
}

export class Car {
  readonly g: Game; readonly s: Gait; readonly side: number; driver: Fighter | null; rider: Fighter | null; private body: Mover; private wheels: Mover; private team: Mover[] = []; private still: Mover; private spin = 0; private stride = 0; private deck: Solid | null = null; private pitch = 0; private y = 0; private hoof = 0; private shot = new WeakSet<object>(); private struck = new WeakMap<Fighter, number>(); private done = false; private rock = 0; rein: Rein = { turn: 0, go: 0, whip: false }; /** men ridden down */ down = 0; /** nobody is hurt by it: a race */ tame = false; onWreck: ((why: Blow) => void) | null = null; private left = 0; private dead: () => Mover; private fallen: Mover | null = null;
  constructor(g: Game, side: number, x: number, z: number, yaw: number, driver: Fighter | null, rider: Fighter | null, look: Look = {}, seed = 1) {
    this.g = g; this.side = side; this.s = new Gait(x, z, yaw); this.driver = driver; this.rider = rider; const W = g.world, o = { hx: 0.6, hz: 1, h: 1, ghost: true }, coats = look.coat ? [look.coat, look.coat] : (['bay', 'black', 'grey', 'bay', 'dun'] as const).slice(seed % 4, (seed % 4) + 2) as unknown as Look['coat'][];
    this.body = W.mover(seed, (b) => Q.chariot(b, { wheels: 0, paint: look.paint ?? (side ? [0.6, 0.7, 1] : [1.3, 0.5, 0.35]), device: look.device ?? (side ? 'horse' : 'boar'), gilt: look.gilt, gear: true }), o); this.wheels = W.mover(seed, (b) => { for (const s of [-1, 1]) Q.tilt(b, s * 0.74, 0, 0, Math.PI / 2, 0, 0.3, (t) => Q.wheel(t, 0.46, 6)); }, o);
    const down = (b: Parameters<typeof Q.horse>[0]) => { for (const s of [-1, 1]) b.at(s * 0.62, 0, 2.2, s * 0.2, () => Q.horse(b, coats[s > 0 ? 1 : 0] ?? 'bay', s > 0 ? 'dead' : 'rest', { seed: seed + s + 3, solid: false, halter: true })); }; this.dead = () => W.mover(seed, down, o); const pair = (b: Parameters<typeof Q.horse>[0], k: number) => { for (const s of [-1, 1]) b.at(s * 0.5, 0, 2.2, 0, () => Q.horse(b, coats[s > 0 ? 1 : 0] ?? 'bay', k < 0 ? 'alert' : 'run', { seed: seed + s + 3, solid: false, halter: true, gait: (k / FRAMES + (s > 0 ? 0.13 : 0)) % 1 })); }; this.still = W.mover(seed, (b) => pair(b, -1), o); for (let i = 0; i < FRAMES; i++) this.team.push(W.mover(seed, (b) => pair(b, i), o)); this.y = W.y(x, z); this.draw(0); this.stand();
  }
  get x() { return this.s.x; } get z() { return this.s.z; } get yaw() { return this.s.yaw; }
  /** a place in the car's own measure */ at(x: number, z: number): [number, number] { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + x * c + z * s, this.z - x * s + z * c]; }
  private draw(dt: number) {
    const { s, g } = this, W = g.world, f = W.y(...this.at(0, 1.6)), b = W.y(...this.at(0, -0.9)), y = W.y(s.x, s.z); this.y += (y - this.y) * (dt ? damp(16, dt) : 1); this.pitch += (Math.atan2(b - f, 2.5) - this.pitch) * (dt ? damp(9, dt) : 1); this.rock += dt * s.v; const j = 0.012 * sat(s.v / 6) * Math.sin(this.rock * 2.1), roll = -s.way * s.lean * (s.wreck === 'over' ? 1.45 : 0.42) + j, up = s.wreck === 'over' ? 0.35 : s.lean * 0.16;
    this.spin = (this.spin + (s.v * dt) / 0.46) % TAU; this.stride = (this.stride + dt * lerp(0.9, 2.15, sat(s.v / 11))) % 1; this.body.place(s.x, this.y + up + j * 0.6, s.z, s.yaw, dt, this.pitch, roll); this.wheels.place(s.x, this.y + 0.46 + up, s.z, s.yaw, 0, this.spin, roll); const run = s.v > 0.8, k = Math.floor(this.stride * FRAMES), hop = run ? 0.05 + 0.06 * Math.sin(this.stride * TAU) : 0; this.still.show(!run); this.still.place(s.x, this.y, s.z, s.yaw, 0, this.pitch); this.team.forEach((m, i) => { m.show(run && i === k); if (i === k) m.place(s.x, this.y + hop, s.z, s.yaw, 0, this.pitch + 0.03 * Math.cos(this.stride * TAU)); });
  }
  /** The two of them go where the floor goes. */
  private stand() {
    const { s, g } = this, sol = g.world.sol; if (this.deck) sol.remove(this.deck); this.deck = null; if (s.wreck) return; this.deck = sol.box(s.x, s.z, s.yaw, 0.5, 0.4, this.y - 0.2, this.y + DECK, { surf: SURF.wood, soft: true }); const put = (f: Fighter | null, x: number, z: number) => { if (!f || !f.alive || f.a.doll) return; const [X, Z] = this.at(x, z); f.x = X; f.z = Z; f.y = this.y + FLOOR; f.vx = f.vz = 0; f.kx *= 0.3; f.kz *= 0.3; f.air = 0; f.i.mx = f.i.mz = 0; f.i.dodge = f.i.jump = f.i.sprint = false; if (f.bal < 30) f.bal = 30; }; put(this.driver, 0.2, 0.08); put(this.rider, this.driver ? -0.22 : 0, -0.04); if (this.driver && this.driver.alive && !this.driver.player) { this.driver.yaw = this.driver.i.yaw = s.yaw; this.driver.a.c.act = 'haul'; }
  }
  update(dt: number) {
    if (this.done) return; const { g, s } = this, W = g.W, sol = g.world.sol; if (this.driver && (!this.driver.alive || this.driver.s === ST.down)) { /* nobody has the reins */ if (this.rider?.player) this.driver = null; else { this.driver = null; } } if (!this.driver && !this.rider?.player) { this.rein.turn = clamp(this.rein.turn + 0.15 * dt, -0.4, 0.4); this.rein.go = 0.8; this.rein.whip = false; if ((this.left += dt) > 9) this.rein.go = -1; }
    const wet = g.world.depth(s.x, s.z), grip = (1 - 0.18 * W.air.wet) * (wet > 0.15 ? 0.55 : 1); if (this.deck) sol.remove(this.deck); this.deck = null; this.draw(dt); this.stand(); if (this.deck) sol.remove(this.deck); s.step(dt, this.rein, grip, (x, z) => { const y = g.world.y(x, z); return g.world.depth(x, z) > 1.1 ? [s.x, s.z] : sol.push(x, z, 0.62, y + 0.55, y + 1.5) ? [sol.px, sol.pz] : null; }); if (this.deck) sol.add(this.deck);
    if (s.v > 2 && (this.hoof -= dt * s.v) < 0) { this.hoof = 2.4; g.fx.puffs.add(1, s.x + Math.sin(s.yaw) * 1.2, this.y + 0.15, s.z + Math.cos(s.yaw) * 1.2, (Math.sin(this.rock * 5) - 0.2) * 0.5, 0.5, Math.cos(this.rock * 3) * 0.5, 1.1 + s.v * 0.06, 0.4, 1.5, 0.62, 0.54, 0.42, 0.28 * (1 - W.air.wet)); g.snd?.play('step', { x: s.x, y: this.y, z: s.z, gain: 0.7, pitch: 0.7, size: 1.6 }); if (this.rider?.player) g.eye.shake(0.02 + 0.012 * s.v); }
    this.trample(dt); if (s.wreck) this.spill(s.wreck);
  }
  /** Whoever is in the way. Friends get out of it, if they are quick. */
  private trample(dt: number) {
    const { g, s } = this, W = g.W, t = W.time; if (this.tame) return; let hedge = 0; for (const m of [...W.men]) { if (m === this.driver || m === this.rider || m.out) continue; const dx = m.x - s.x, dz = m.z - s.z; if (dx * dx + dz * dz > 60) continue; const u = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw), d = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), foe = m.side !== this.side, g_ = m.a.wdef.guard;
      if (foe && m.up && d > 2.6 && d < 6.5 && Math.abs(u) < 1.7 && (g_ === 'spear' || g_ === 'pole') && m.ward && Math.abs(wrapAngle(m.yaw - s.yaw - Math.PI)) < 0.9) hedge++; if (foe && m.up && s.v < 4 && d > 0.6 && d < 4 && Math.abs(u) < 1.7 && !m.busy) s.team -= dt * 5;
      if (d < -0.8 || d > 3.4 || Math.abs(u) > 1.05 || m.a.doll || Math.abs(m.y - this.y) > 1.2) { if (!foe && d > 0 && d < 9 && Math.abs(u) < 1.5 && s.v > 4 && m.up && !m.player) { const k = (u < 0 ? -1 : 1) * 2.6; m.kx += Math.cos(s.yaw) * k * dt * 6; m.kz -= Math.sin(s.yaw) * k * dt * 6; } continue; } if (t - (this.struck.get(m) ?? -9) < 1.1) continue; const side = u < 0 ? -1 : 1, px = Math.sin(s.yaw) * 0.75 + Math.cos(s.yaw) * side * 0.5, pz = Math.cos(s.yaw) * 0.75 - Math.sin(s.yaw) * side * 0.5; this.struck.set(m, t);
      if (!foe || s.v < 3.4) { m.kx += px * 3; m.kz += pz * 3; if (foe) m.flinch(0.4); continue; } const who = this.rider ?? this.driver; m.lastBy = who; m.lastByT = t; g.snd?.play('kick', { x: m.x, y: m.y + 1, z: m.z, gain: 0.9, pitch: 0.7 }); this.down++; s.v *= m.hero ? 0.7 : 0.94; const hurt = s.v * (m.hero ? 2.2 : 5.2); if (m.floor < m.hp - hurt) m.hp -= hurt; if (m.hp <= 0) W.kill(m, null); if (m.hero) { m.bal -= 60; m.reel(0.9); } else W.knock(m, px, 0.42, pz, 90 + 26 * s.v); if (this.rider?.player) g.eye.shake(0.22); }
    if (hedge >= 3) { /* they won't go on to a hedge of points, whoever asks them to */ s.v = Math.max(0, s.v - dt * 13); if (this.rider?.player && s.v > 1) g.hud.hint('Horses won’t run on to a hedge of spears. Go round the end of it.', 4); }
    for (const q of W.missiles.air) { if (this.shot.has(q) || !q.by || q.by.side === this.side) continue; for (const e of [-0.5, 0.5]) { const [x, z] = this.at(e, 2.3); if (Math.hypot(q.x - x, q.z - z) < 1 && q.y < this.y + 1.7 && q.y > this.y + 0.4) { this.shot.add(q); s.team -= q.name === 'arrow' ? 6 : 27; s.v *= 0.9; g.snd?.play('stab', { x, y: this.y + 1, z, gain: 0.6 }); break; } } }
  }
  /** It's over on its side, or it isn't going anywhere again. */
  private spill(why: Blow) { const { g, s } = this, W = g.W; this.done = true; if (this.deck) g.world.sol.remove(this.deck); this.deck = null; s.v = 0; this.draw(0); if (why === 'horse') { this.still.show(false); this.fallen = this.dead(); this.fallen.place(s.x, this.y, s.z, s.yaw, 0, this.pitch); } g.snd?.play('shield_break', { x: s.x, y: this.y + 0.5, z: s.z, gain: 1, pitch: 0.7 }); for (let i = 0; i < 9; i++) g.fx.puffs.add(1, s.x, this.y + 0.4, s.z, (i - 4) * 0.5, 0.7, ((i * 7) % 5) - 2, 2.2, 0.6, 2.2, 0.6, 0.52, 0.42, 0.5); const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), sx = Math.cos(s.yaw) * -s.way, sz = -Math.sin(s.yaw) * -s.way; for (const f of [this.driver, this.rider]) if (f?.alive) { const k = why === 'horse' ? 0.4 : 1; if (!this.tame) { f.hp = Math.max(f.hpMax * 0.08, f.hp - 22 * k); } f.a.c.act = ''; W.knock(f, (why === 'over' ? sx : fx) * 1, 0.5, (why === 'over' ? sz : fz) * 1, 190 * k + 40); } if (this.rider?.player) { g.eye.shake(0.9); } this.driver = this.rider = null; this.onWreck?.(why); }
  /** One of them steps off, with the car still going or not. */
  off(f: Fighter) { const [x, z] = this.at(-1.5, -0.7), y = this.g.world.y(x, z); f.a.c.act = ''; f.x = x; f.z = z; f.y = y; f.kx = Math.sin(this.yaw) * this.s.v * 0.6; f.kz = Math.cos(this.yaw) * this.s.v * 0.6; if (this.rider === f) this.rider = null; else if (this.driver === f) this.driver = null; if (this.s.v > 8.5) this.g.W.knock(f, Math.sin(this.yaw), 0.3, Math.cos(this.yaw), 120); }
  gone() { this.done = true; if (this.deck) this.g.world.sol.remove(this.deck); this.deck = null; for (const m of [this.body, this.wheels, this.still, ...this.team, ...(this.fallen ? [this.fallen] : [])]) m.gone(); }
  get broken() { return this.done; }
}
/** Which way to pull to come round to a place, and how hard to go at it, for whoever isn't you. */
export function steer(s: Gait, x: number, z: number, free: (x: number, z: number) => boolean, bold = 1): Rein {
  const a = wrapAngle(Math.atan2(x - s.x, z - s.z) - s.yaw); let turn = clamp(a * 1.6, -1, 1); const look = (d: number, w: number) => free(s.x + Math.sin(s.yaw + w) * d, s.z + Math.cos(s.yaw + w) * d), L = 3.4 + s.v * 0.8; if (!look(L, 0) || !look(L * 0.6, 0)) turn = look(L, 0.5) ? 1 : look(L, -0.5) ? -1 : a >= 0 ? 1 : -1; const sharp = Math.abs(turn) > 0.6 && Math.abs(a) > 0.5; return { turn: s.lean > 0.35 ? turn * 0.35 : turn, go: sharp && s.v > 7.2 * bold ? -0.5 : 1, whip: !sharp && Math.abs(a) < 0.22 && s.wind > 35 };
}
/** What the player's hands and feet do while he's up there. */
export function drive(g: Game, c: Car) { const w = wrapAngle(c.yaw - (last.c === c ? last.yaw : c.yaw)); last.c = c; last.yaw = c.yaw; g.eye.yaw = wrapAngle(g.eye.yaw + w); /* he looks where he likes, but he's carried round with it */ const I = g.input; g.hand.calling = true; c.rein = { turn: clamp(-I.moveX, -1, 1), go: I.moveY > 0.2 ? 1 : I.moveY < -0.2 ? -1 : 0, whip: I.held('sprint') }; g.eye.dist = lerp(g.eye.dist, 4.9 + 0.12 * c.s.v, 0.06); }
const last: { c: Car | null; yaw: number } = { c: null, yaw: 0 };
export const ashore = (g: Game) => { g.hand.calling = false; g.eye.dist = 2.95; };
