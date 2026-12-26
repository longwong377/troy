// A fire that goes from house to house by itself: a burning one warms its neighbours, the ones downwind most, till they smoke, and catch, and in the end come down.
import { clamp } from '../core/math.ts';
import type { Fire } from '../render/particles.ts';
import { G } from '../render/globals.ts';
import type { Battle } from './battle.ts';
import { labour } from './errands.ts';

export interface House { x: number; z: number; /** 0 cold .. 1 it catches */ heat: number; /** seconds it has burned, or -1 */ lit: number; /** seconds until it comes down */ fuel: number; down: boolean; /** seconds for which it's too wet to warm up */ wet: number }
export const house = (x: number, z: number, fuel = 55): House => ({ x, z, heat: 0, lit: -1, fuel, down: false, wet: 0 });
export const burning = (h: House) => h.lit >= 0 && !h.down;
/** How much one burning house does to another in a second. It reaches 26 m down the wind and 17 up it. */
export function warmth(from: House, to: House, wx: number, wz: number, wide = 1): number {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz), l = Math.hypot(wx, wz) || 1, c = d ? (dx * wx + dz * wz) / (d * l) : 0, far = (21.5 + 4.5 * c) * wide; if (d >= far) return 0;
  return 0.095 * (1 - d / far) * (1 + 0.4 * c) * (from.down ? 0.35 : clamp(from.lit / 9, 0.15, 1));
}
/** One step of it. Tells what has just caught, and what has just fallen in. */
export function spread(H: House[], dt: number, wx: number, wz: number, k = 1, wide = 1): { caught: number[]; fell: number[] } {
  const caught: number[] = [], fell: number[] = [], add = H.map((h, i) => (h.lit >= 0 ? 0 : H.reduce((s, q, j) => (j !== i && q.lit >= 0 ? s + warmth(q, h, wx, wz, wide) : s), 0)));
  H.forEach((h, i) => { if (h.lit >= 0) { h.lit += dt; if (!h.down && h.lit > h.fuel) { h.down = true; fell.push(i); } return; } h.wet = Math.max(0, h.wet - dt); h.heat = h.wet > 0 ? Math.max(0, h.heat - dt * 0.05) : add[i] > 0 ? h.heat + add[i] * dt * k : Math.max(0, h.heat - dt * 0.02); if (h.heat >= 1) { h.lit = 0; caught.push(i); } });
  return { caught, fell };
}

/** The same thing where it can be seen, and where a man with a bucket can do something about it. */
export class Wildfire {
  readonly H: House[]; private b: Battle; private high: number; private big: number; private fires: Fire[][]; private L: ReturnType<typeof labour> | null = null; private seen = new Set<string>(); private hurt = 0; private k: number; private down?: (i: number) => void; private half?: (i: number) => void; private wide: number; private bare = new Set<number>();
  /** `high` is how far up the roof is; `water` lets the player put wet hides over one that has begun to smoke. */
  constructor(b: Battle, at: readonly [number, number][], o: { high: number; big?: number; water?: boolean; fuel?: number; k?: number; done?: (i: number) => void; /** the roof is in */ fell?: (i: number) => void; /** the straw's gone, and one can see the rafters */ half?: (i: number) => void; /** how far apart these are, against huts */ wide?: number }) {
    this.b = b; this.high = o.high; this.big = o.big ?? 1; this.k = o.k ?? 1; this.down = o.fell; this.half = o.half; this.wide = o.wide ?? 1; this.H = at.map(([x, z]) => house(x, z, (o.fuel ?? 55) * b.rng.range(0.8, 1.25))); this.fires = this.H.map(() => []); b.cleanup.push(() => { for (const l of this.fires) for (const f of l) b.g.fx.fires.remove(f); });
    if (o.water) { let at_ = -1; const by = () => this.H.findIndex((h) => h.lit < 0 && h.heat > 0.2 && h.wet <= 0 && Math.hypot(h.x - b.g.hand.f.x, h.z - b.g.hand.f.z) < 5); this.L = labour(b, { text: () => 'Wet the roof before it goes', secs: 2.6, act: 'haul', ok: () => (at_ = by()) >= 0, done: () => { const h = this.H[at_]; if (!h) return; h.heat = 0; h.wet = 45; const y = b.g.world.y(h.x, h.z) + this.high; for (let i = 0; i < 9; i++) b.g.fx.puffs.add(0, h.x + b.rng.range(-2, 2), y, h.z + b.rng.range(-2, 2), 0.2, 1.4, 0.1, 3, 0.6, 2.6, 0.75, 0.75, 0.75, 0.5); b.g.hud.verse(b.rng.pick(['It hisses at you, and goes out.', 'Three jars. It steams like a horse. It’ll do, for now.']), true); o.done?.(at_); } }); }
  }
  /** Set light to it. */
  light(i: number) { const h = this.H[i]; if (!h || h.lit >= 0) return; h.lit = 0; h.heat = 1; this.catch(i); }
  get burning() { return this.H.filter(burning).length; }
  get gone() { return this.H.filter((h) => h.lit >= 0).length; }
  private catch(i: number) { const g = this.b.g, h = this.H[i], r = this.b.rng, y = g.world.y(h.x, h.z) + this.high; for (let j = 0; j < 3; j++) { const q = j === 2 ? 2.2 : 1.4; this.fires[i].push(g.fx.fires.add(h.x + r.range(-q, q), y + (j === 1 ? 0.4 : 0), h.z + r.range(-q, q), 'house', 0.2)); } g.snd?.play('fire_flare', { x: h.x, y, z: h.z, gain: 1 }); }
  private tell(id: string, line: string) { if (this.seen.has(id)) return; this.seen.add(id); this.b.g.hud.verse(line, true); }
  step(dt: number) {
    const b = this.b, g = b.g, w = G.uWind.value, r = b.rng, p = g.hand.f, was = this.gone, { caught, fell } = spread(this.H, dt, w.x, w.y, this.k, this.wide); this.L?.step(dt);
    for (const i of caught) { this.catch(i); if (was) this.tell('next', 'The next one’s caught. Nobody lit it.'); } if (this.gone > 3) this.tell('all', 'It’s going along the roofs now by itself, faster than people walk.');
    this.H.forEach((h, i) => {
      const y = g.world.y(h.x, h.z);
      if (h.lit < 0) { if (h.heat > 0.2 && h.wet <= 0 && r.chance(dt * (2 + 9 * h.heat))) { g.fx.puffs.add(0, h.x + r.range(-2, 2), y + this.high * r.range(0.8, 1), h.z + r.range(-2, 2), w.x * 0.5, 1.1, 0, 4, 0.4, 2.2, 0.3, 0.29, 0.28, 0.2 + 0.35 * h.heat); } return; }
      if (!h.down && h.lit > h.fuel * 0.42 && !this.bare.has(i)) { this.bare.add(i); this.half?.(i); }
      const grow = h.down ? 0.42 : clamp(h.lit / 14, 0.2, 1); this.fires[i].forEach((f, j) => { f.size = FIRE[0] * this.big * grow * [1, 1.25, 0.7][j]; f.width = FIRE[1] * this.big * (h.down ? 1.2 : 0.5 + 0.5 * grow); if (h.down) f.y += (y + 0.5 - f.y) * Math.min(1, dt * 3); });
    });
    for (const i of fell) { this.down?.(i); const h = this.H[i], y = g.world.y(h.x, h.z), d = Math.hypot(p.x - h.x, p.z - h.z); for (let j = 0; j < 16; j++) { const a = r.next() * 6.28, v = r.range(1, 4); g.fx.puffs.add(0, h.x, y + 1, h.z, Math.sin(a) * v, r.range(0.5, 3), Math.cos(a) * v, 5, 1, 4.5, 0.16, 0.14, 0.13, 0.55); } g.snd?.play('gate_boom', { x: h.x, y: y + 2, z: h.z, gain: 0.8, pitch: 1.3 }); if (d < 40) g.eye.shake(0.5 * (1 - d / 40)); this.tell('fell', 'The roof goes in, all at once, and the sparks go up as if they’d been let out.');
      for (const m of g.W.men) if (m.alive && Math.hypot(m.x - h.x, m.z - h.z) < 3.4) this.burn(m, m.player ? 30 : 45); }
    /* it's too hot to stand by */ this.hurt -= dt; for (const h of this.H) if (burning(h) && h.lit > 8) for (const m of g.W.men) if (m.alive && Math.hypot(m.x - h.x, m.z - h.z) < 2.6) { this.burn(m, (m.player ? 8 : 5) * dt); if (m.player && this.hurt <= 0) { this.hurt = 1.4; g.snd?.cry('hurt', m.voice, { x: m.x, y: m.y + 1.5, z: m.z, force: 0.4 }); g.hud.hint('It’s too hot to stand here'); } }
  }
  private burn(m: Battle['g']['W']['men'][number], hp: number) { m.hp -= hp; if (m.hp <= Math.max(0, m.floor)) { if (m.floor > 0) m.hp = m.floor; else this.b.g.W.kill(m, null); } }
}
const FIRE = [2.6, 1.6];
