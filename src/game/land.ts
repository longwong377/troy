// The ground doesn't forget. Whoever was buried on it is still there, and so are the stakes, and the post with their armour on it that says who turned here.
import { clamp, Rng } from '../core/math.ts';
import { type Fighter } from '../combat/fighter.ts';
import * as Q from '../world/props.ts';
import type { Battle, Setup } from './battle.ts';
import { labour } from './greatdays.ts';
import { LAND } from './lore/land.ts';
import type { WarState } from './longwar.ts';

export interface Mark { k: 'post' | 'grave' | 'stakes' | 'burnt'; x: number; z: number; yaw: number; day: number; /** whose doing */ side: number; who?: string; /** he was you */ me?: boolean; /** days out there that it will still last */ left: number; n?: number }
export type Land = Record<string, Mark[]>;
const MOST = { post: 1, grave: 5, stakes: 1, burnt: 3 } as const, put = (s: string, m: Mark) => s.replace('{n}', m.who ?? 'Somebody').replace('{d}', String(m.day));
const key = (g: Setup['ground']) => (typeof g === 'string' ? g : g.id);
export const onIt = (w: { land?: Land }, ground: Setup['ground']): Mark[] => w.land?.[key(ground)] ?? [];
/** What can be said about it beforehand. */
export function remembered(w: WarState, ground: Setup['ground']): string[] { return onIt(w, ground).map((m) => put(m.k === 'post' ? LAND.post[m.side === w.side ? 0 : 1] : m.k === 'grave' ? LAND.grave[m.me ? 1 : 0] : m.k === 'stakes' ? LAND.stakes[(m.n ?? 5) >= 5 ? 0 : 1] : LAND.burnt[0], m)); }
/** One more thing on that ground. Of each kind only so many are kept, and the oldest goes first. */
export function lay(w: { land?: Land }, ground: string, m: Mark) { const l = ((w.land ??= {})[ground] ??= []); if (m.k === 'post') { const i = l.findIndex((q) => q.k === 'post'); if (i >= 0) l.splice(i, 1); } l.push(m); while (l.filter((q) => q.k === m.k).length > MOST[m.k]) l.splice(l.findIndex((q) => q.k === m.k), 1); }
/** It counts before anybody has struck a blow: whoever's post it is, they won here. */
export function reminded(set: Setup, w: WarState): Setup { const p = onIt(w, set.ground).find((m) => m.k === 'post'); if (p) { const M = (set.mood ??= [{}, {}]); M[p.side].morale = (M[p.side].morale ?? 0) + 0.05; } return set; }

/** The things themselves, and what can be done about them while the rest are fighting. */
export class Ground_ {
  readonly marks: Mark[]; private b: Battle; private w: WarState; private seen = new Set<Mark>(); private t = 0; private at = 0; private spiked = new WeakMap<Fighter, number>(); private base: Mark | null;
  constructor(b: Battle, w: WarState) {
    this.b = b; this.w = w; const g = b.g, me = b.me, p = g.hand.f; this.marks = onIt(w, b.o.ground).filter((m) => Math.hypot(m.x - p.x, m.z - p.z) > 3.5 && !(g.world.depth(m.x, m.z) > 0.2)); this.base = this.marks.find((m) => m.k === 'post') ?? null; if (!this.marks.length) return; this.build(); b.cleanup.push(() => g.world.raze('land'));
    const A = labour(b, { text: () => LAND.pull, secs: 2.6, act: 'haul', ok: () => !!this.base && this.base.side !== me && this.near(this.base) < 2.1, done: () => { this.fell(this.base!); g.hud.verse(LAND.pulled); for (const q of g.army.bands) q.morale = clamp(q.morale + (q.side === me ? 0.07 : -0.1), 0, 1.1); w.glory += 40; } });
    const S = labour(b, { text: () => LAND.stand, secs: 1.8, act: 'squat', ok: () => !!this.stone(), done: () => { const m = this.stone(); if (!m) return; this.seen.add(m); g.hud.verse(new Rng(m.day * 7 + w.day).pick(LAND.stood)); p.st = p.stMax; const f = g.hand.f; f.st = f.stMax; f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.12); f.bleed = 0; } });
    g.ticks.push((dt) => { A.step(dt); S.step(dt); this.tick(dt); });
  }
  private near(m: Mark) { const p = this.b.g.hand.f; return Math.hypot(p.x - m.x, p.z - m.z); }
  private stone() { const p = this.b.g.hand.f; return this.marks.find((m) => m.k === 'grave' && !this.seen.has(m) && this.near(m) < 2.3 && !this.b.g.W.men.some((f) => f.side !== p.side && f.up && f.dist(p) < 4)) ?? null; }
  private build() {
    const g = this.b.g; g.world.build('land', this.w.seed + 3, (k) => { for (const m of this.marks) k.at(m.x, g.world.y(m.x, m.z), m.z, m.yaw, () => {
      if (m.k === 'grave') Q.mound(k, 1.05, 0.5, { mark: 'helmet', fresh: this.w.day - m.day < 4, seed: m.day + 3, long: 1.5 });
      else if (m.k === 'stakes') for (let i = 0; i < (m.n ?? 5); i++) k.at((i - ((m.n ?? 5) - 1) / 2) * 3.1, 0, 0, 0, () => Q.stakes(k, 2.2, { h: 0.75, seed: i + m.day, solid: false }));
      else if (m.k === 'post') { k.use('timber', [0.9, 0.82, 0.74]); Q.rod(k, [0, -0.4, 0], [0, 2.55, 0], 0.075, 0.06, 7); Q.rod(k, [-0.72, 1.72, 0], [0.72, 1.76, 0], 0.045, 0.04, 6); for (const s of [-1, 1]) Q.rod(k, [s * 0.55, 0, 0.5], [0, 1.1, 0], 0.04, 0.035, 5); Q.tilt(k, 0, 2.42, 0, 0, 0.05, 0.08, (t) => Q.helmet(t, { crest: m.side ? [0.5, 0.12, 0.1] : [0.16, 0.25, 0.5] })); const L: [number, number, number][] = [[0, 1.35, 0.16], [-0.62, 1.3, 0.1], [0.62, 1.32, 0.1], [-0.3, 0.62, 0.32], [0.36, 0.58, 0.34]]; L.forEach(([x, y, z], i) => Q.tilt(k, x, y, z, 0, -0.22, 0.1 * (i % 2 ? 1 : -1), (t) => Q.shield(t, m.side ? 'round' : i % 2 ? 'eight' : 'round', { plain: true, seed: i + m.day, r: 0.38, tint: i % 2 ? [1.05, 0.7, 0.5] : [0.75, 0.6, 0.52] }))); for (const s of [-1, 1]) Q.spear(k, [s * 0.75, 2.5, -0.12], [s * -0.35, 0, 0.1]); k.post(0, 0, 0.2, 0, 2.2, { soft: true }); }
      else { k.use('charred', [0.5, 0.48, 0.47]); Q.lump(k, [0, 0, 0], 2.3, 0.09, 2, { nu: 14, nv: 4, rough: 0.4, seed: m.day }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + m.day, r = 0.7 + (i % 3) * 0.55; Q.pipe(k, [[Math.sin(a) * r, 0.03, Math.cos(a) * r], [Math.sin(a) * r * 0.6, 0.12 + 0.05 * (i % 3), Math.cos(a) * r * 0.6 + 0.4]], 0.05, 5); } }
    }); }, true);
  }
  /** Down it comes. */
  private fell(m: Mark) { const g = this.b.g, y = g.world.y(m.x, m.z), i = this.marks.indexOf(m), l = this.w.land?.[key(this.b.o.ground)]; if (i >= 0) this.marks.splice(i, 1); if (l?.includes(m)) l.splice(l.indexOf(m), 1); this.base = null; for (let q = 0; q < 6; q++) g.fx.puffs.add(1, m.x, y + 0.4, m.z, (q - 2.5) * 0.4, 0.5, 0.3, 1.6, 0.5, 1.8, 0.55, 0.48, 0.4, 0.4); g.snd?.play('shield_break', { x: m.x, y: y + 1, z: m.z, gain: 0.9 }); g.world.raze('land'); if (this.marks.length) this.build(); }
  private tick(dt: number) {
    if ((this.t -= dt) > 0) return; this.t = 0.25; const g = this.b.g, me = this.b.me; for (const m of this.marks) if (m.k === 'stakes') { const c = Math.cos(m.yaw), s = Math.sin(m.yaw), n = m.n ?? 5; for (const f of g.W.men) { if (!f.up || f.hero || f.out || f.side === m.side || f.player) continue; const dx = f.x - m.x, dz = f.z - m.z, u = dx * c - dz * s, d = dx * s + dz * c; if (Math.abs(d) < 0.55 && Math.abs(u) < n * 1.6 && Math.hypot(f.vx, f.vz) > 0.8 && (this.spiked.get(f) ?? 0) < 2) { this.spiked.set(f, (this.spiked.get(f) ?? 0) + 1); f.hp -= 11; f.bal -= 20; f.bleed = Math.max(f.bleed, 0.9); f.limb[4] = Math.max(0.4, f.limb[4] - 0.15); if (f.hp <= 0) g.W.kill(f, null); } } }
    const P = this.base; if (P && P.side === me) { const N = g.W.men.filter((f) => f.up && Math.hypot(f.x - P.x, f.z - P.z) < 3), them = N.filter((f) => f.side !== me).length, us = N.length - them; if (them && !us) { this.at += 0.25; if (this.at === 1.5) g.hud.verse(LAND.worry); if (this.at > 9) { this.fell(P); g.hud.verse(LAND.lost); for (const q of g.army.bands) if (q.side === me) q.morale -= 0.08; } } else this.at = Math.max(0, this.at - 0.25); }
  }
}
/** What this day has left there. `gone` are those of his own who died, and where. */
export function leave(b: Battle, w: WarState, won: boolean, gone: { who: string; x: number; z: number; me?: boolean }[]) {
  const G = key(b.o.ground), g = b.g, p = g.hand.f, A = g.army, dry = (x: number, z: number) => !(g.world.depth(x, z) > 0.1); for (const l of [w.land?.[G] ?? []]) for (let i = l.length - 1; i >= 0; i--) if (l[i].day < w.day && --l[i].left <= 0) l.splice(i, 1); for (const l of [w.land?.[G] ?? []]) for (const m of l) if (m.k === 'stakes' && m.day < w.day) m.n = Math.max(2, (m.n ?? 5) - 1);
  for (const q of gone) if (dry(q.x, q.z)) lay(w, G, { k: 'grave', x: q.x, z: q.z, yaw: b.rng.range(-0.5, 0.5), day: w.day, side: b.me, who: q.who, me: q.me, left: 12 });
  const e = w.eve?.day === w.day ? w.eve : null; if (e?.id === 'stakes' && e.k > 0) { const [x, z] = A.at((b.me ? 1 : -1) * 3, A.lanes[b.lane]?.l ?? 0); if (dry(x, z)) lay(w, G, { k: 'stakes', x, z, yaw: A.facing(b.me), day: w.day, side: b.me, left: 3, n: Math.max(2, Math.round(5 * e.k) - 1) }); }
  const side = won ? b.me : 1 - b.me, s = b.lane >= 0 ? (A.lanes[b.lane]?.l ?? 0) : 0, [x, z] = won && p.alive ? [p.x + Math.sin(p.yaw) * 1.5, p.z + Math.cos(p.yaw) * 1.5] : A.at((side ? -1 : 1) * 4, s); if (dry(x, z) && !b.o.calm) { const sol = g.world.sol.push(x, z, 0.8, g.world.y(x, z) + 0.4, g.world.y(x, z) + 1.8); if (!sol) lay(w, G, { k: 'post', x, z, yaw: A.facing(1 - side) + Math.PI, day: w.day, side, left: 6 }); }
}
