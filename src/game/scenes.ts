// What is going on behind the menus: a jar that never stops fighting, and one man standing still to be looked at.
import * as THREE from 'three';
import { clamp, damp, lerp, Rng, sat } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Hour } from './deeds.ts';
import type { Game, Mode } from './game.ts';
import { HEROKIT } from './troops.ts';

const E = Math.PI / 2;
/** The jar: men come in from both ends and go out by the middle. Seen square from the side through a long lens, as painters saw it. */
export class Living implements Mode {
  readonly id = 'living'; readonly idle = true; private g: Game; private rng = new Rng((Date.now() % 9973) + 1); private t = 0; private due = [0, 0]; private cx = 0; private readonly x0 = 96; private readonly z0 = 40; private readonly n: number; /** how far the picture stands to the right, for the writing on the left */ private shift = 0; private great = 14;
  constructor(g: Game) { this.g = g; this.n = [4, 5, 6, 7][g.view.q.tier]; }
  start() { const g = this.g; g.clear(); g.begin(this, null); g.state = 'menu'; g.hud.show(false); g.freeCam = true; g.setHour('morning', 3); g.vase(1, true); this.cx = this.x0; for (const s of [0, 1]) for (let i = 0; i < this.n; i++) this.come(s, 1.3 + i * 1.15); this.look(1); return this; }
  private come(side: number, off: number, hero = '') {
    const g = this.g, r = this.rng, id = hero || r.pick(side ? ['trojan', 'dardanian', 'thracian', 'amazon', 'ethiopian', 'trojan', 'dardanian'] : ['argive', 'myrmidon', 'argive', 'salaminian', 'mycenaean', 'arcadian', 'myrmidon']); try { const f = g.man(id, side, this.cx + (side ? 1 : -1) * off, this.z0 + r.range(-1.5, 1.5), side ? -E : E, { rank: 1.4 }), B = f.brain!; B.duty = 'fight'; B.leash = 1e9; B.aware = true; f.tr.tough *= hero ? 0.6 : 0.8; f.hp = f.hpMax = 100 * f.tr.tough; } catch { /* the stage is full */ }
  }
  update(dt: number) {
    const g = this.g, W = g.W; this.t += dt; this.great -= dt; for (const s of [0, 1]) { const n = W.men.filter((m) => m.side === s && m.up).length; if (n < this.n) { this.due[s] -= dt; if (this.due[s] <= 0) { this.due[s] = this.rng.range(0.6, 2.4); const hero = this.great < 0 ? this.rng.pick(Object.keys(HEROKIT).filter((h) => !/paris/.test(h) && (Object.keys(HEROKIT).indexOf(h) > 6 ? 1 : 0) === s)) : ''; if (hero) this.great = 26; this.come(s, 7.5 + this.half(), hero); } } }
    for (const f of W.men) { const B = f.brain; if (B && f.s === ST.free && Math.abs(f.z - this.z0) > 2.6 && !f.target) B.goal = { x: this.cx, z: this.z0, r: 1.5 }; f.fear = 0; if (f.st < 30) f.st = 60; }
    const dead = W.fallen.filter((f) => f.a.doll && W.time - f.diedT > 6).sort((a, b) => Math.abs(b.x - this.cx) - Math.abs(a.x - this.cx)); if (dead.length && (W.fallen.length > 6 || Math.abs(dead[0].x - this.cx) > this.half() + 2)) W.remove(dead[0]); if (g.W.litter.items.length > 26) g.W.litter.clear(); this.look(dt);
  }
  end() { /* the jar goes on without anyone */ }
  private half() { return 2.2 * Math.max(1, this.g.view.cam.aspect) + 0.8; }
  private look(dt: number) {
    const c = this.g.view.cam, l = this.g.W.men.filter((m) => m.up), m = l.length ? l.reduce((n, f) => n + f.x, 0) / l.length : this.cx; this.cx += clamp(m - this.cx, -1, 1) * damp(0.5, dt); this.cx = clamp(this.cx, this.x0 - 14, this.x0 + 14); const wide = c.aspect > 1.05, h = wide ? 4.3 : 5.2, D = 24; this.shift = wide ? -0.215 * h * c.aspect : 0; const y = this.g.world.y(this.cx, this.z0); c.fov = (Math.atan(h / 2 / D) * 360) / Math.PI; const x = this.cx + this.shift, up = wide ? h * 0.5 - 0.62 : h * 0.5 - 0.8; c.position.set(x, y + up, this.z0 + D); c.up.set(0, 1, 0); c.lookAt(x, y + up, this.z0); c.updateProjectionMatrix();
  }
}

/** Where a man can stand to be looked at, on either side of the war. */
export interface Spot { x: number; z: number; yaw: number; hour: Hour; /** lens and distance */ fov: number; d: number; /** camera direction from him */ from: number; up: number }
export const SPOTS: Record<'ships' | 'wall', Spot> = {
  ships: { x: -410, z: 30, yaw: -1.9, hour: 'gold', fov: 30, d: 4.6, from: -2.15, up: 1.25 },
  wall: { x: 276, z: 3, yaw: -1.3, hour: 'gold', fov: 30, d: 4.6, from: -1.75, up: 1.25 },
};
export class Stand implements Mode {
  readonly id = 'stand'; readonly idle = true; private g: Game; f: Fighter | null = null; spot: Spot; private turn = 0; private want = 0; private near = 1; private t = 0; private showT = 3; private key = '';
  constructor(g: Game, spot: Spot) { this.g = g; this.spot = spot; }
  start() { const g = this.g, s = this.spot; g.clear(); g.begin(this, null); g.state = 'menu'; g.hud.show(false); g.freeCam = true; if (g.hour !== s.hour) g.setHour(s.hour, 2); this.look(1); return this; }
  put(id: string, alt = false, arms?: string) {
    const g = this.g, s = this.spot, k = `${id}${alt}${arms ?? ''}`; if (k === this.key) return this.f; this.key = k; if (this.f) g.W.remove(this.f); this.f = g.man(id, id in HEROKIT ? (Object.keys(HEROKIT).indexOf(id) > 6 ? 1 : 0) : 0, s.x, s.z, s.yaw + this.turn, { alt, arms, brain: false, rank: 1.6 }); this.f.i.guard = false; this.f.a.c.act = 'stand'; this.showT = 2.4; this.near = 1.05; return this.f;
  }
  /** The mouse takes him by the shoulder. */
  rotate(dx: number) { this.want += dx * 0.009; }
  flourish() { this.showT = 0; }
  update(dt: number) {
    const f = this.f; this.t += dt; this.near += (1 - this.near) * damp(2, dt); const d = (this.want - this.turn) * damp(8, dt); this.turn += d; if (f) { f.x = this.spot.x; f.z = this.spot.z; f.yaw = this.spot.yaw + this.turn; f.st = f.stMax; f.hp = f.hpMax; this.showT -= dt; if (this.showT <= 0 && this.showT + dt > 0) { f.i.guard = true; f.a.c.act = ''; } if (this.showT < -0.55 && this.showT + dt >= -0.55 && f.a.wdef.guard !== 'bow') { f.i.atk = 'slash'; f.i.dx = 0.8; f.i.dy = -0.5; f.i.hold = false; } if (this.showT < -2.6) { f.i.guard = false; f.a.c.act = 'stand'; this.showT = 9; } } this.look(dt);
  }
  private look(dt: number) {
    void dt; const c = this.g.view.cam, s = this.spot, wide = c.aspect > 1.05, d = s.d * this.near * (wide ? 1 : 1.25), a = s.from + Math.sin(this.t * 0.11) * 0.05, y = this.g.world.y(s.x, s.z), h = s.up + Math.sin(this.t * 0.17) * 0.03; c.fov = s.fov; const X = s.x + Math.sin(a) * d, Z = s.z + Math.cos(a) * d, side = wide ? -0.17 * 2 * Math.tan((s.fov * Math.PI) / 360) * d * c.aspect : 0, rx = -Math.cos(a), rz = Math.sin(a); c.position.set(X - rx * side * 0, Math.max(y + h, this.g.world.y(X, Z) + 0.3), Z - rz * side * 0); const tx = s.x + rx * -side, tz = s.z + rz * -side, ty = y + (wide ? 1.02 : 0.82); c.up.set(0, 1, 0); c.lookAt(tx, ty, tz); c.updateProjectionMatrix(); const p = this.g.view.post.s; p.focus = d; p.aperture = lerp(0, 0.55, sat(this.t));
  }
  end() { this.g.view.post.s.aperture = 0; }
}
void THREE;
