// What the days that can go either way are made of: somebody that it's about, people who stand and look, and the line that says how it came out.
import { clamp } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Battle, Setup, Task } from './battle.ts';
import type { Person } from './deeds.ts';
import { left } from './fallen.ts';
import type { Great } from './greatdays.ts';
import type { HeroId } from './lore/names.ts';
import type { WarState } from './longwar.ts';

export type P3 = [number, number, number]; export type Mk = [number, number, number, string];
export interface Moment { id: string; /** which part of the war it belongs to, and how far into it at the soonest */ act: 1 | 2 | 3; since: number; /** can it still happen */ when?: (w: WarState) => boolean; great: Great; /** if nobody says otherwise: won, and lost, for each side */ ends: [[string, string], [string, string]]; /** when you aren't there: how likely each way is */ alone: [string, number][]; /** what it does to the war */ does: Record<string, (w: WarState) => void> }
// ---------------------------------------------------------------- what they're made of
const cl_ = (v: number) => clamp(v, 0, 10); export const cl = cl_, heart = (w: WarState, side: number, by: number) => { if (side) w.s.heartT = cl(w.s.heartT + by); else w.s.heartA = cl(w.s.heartA + by); };
export const lift = (b: Battle, side: number, by: number) => { for (const q of b.g.army.bands) if (q.side === side) q.morale = clamp(q.morale + by, 0.05, 1.15); };
export const P = (name: string, parent: string, town: string, side: number, people: string, weapon = 'spear'): Person => ({ name, parent, town, side: side ? 'trojan' : 'achaean', people, weapon });
export const here = (b: Battle, h: HeroId) => b.o.you.id !== h && !(b.o.war && !left(b.o.war, [h]).length);
/** Somebody that the day is about. He doesn't fall to nobody in particular. */
export function lead(b: Battle, troop: string, side: number, who: Person | null, x: number, z: number, yaw: number, o: { arms?: string; tough?: number; skill?: number; power?: number; rank?: number } = {}): Fighter {
  const g = b.g, f = g.man(troop, side, x, z, yaw, who ? { person: who, rank: o.rank ?? 2.4, arms: o.arms, traits: { tough: o.tough ?? 1.9, skill: o.skill ?? 0.75, nerve: 1, poise: 1.5, wind: 1.5, power: o.power ?? 1.1 } } : {}); f.keep = true; if (f.brain) f.brain.leash = 1e9; g.army.champion(f, g.army.laneAt(x, z)); return f;
}
export const over = (b: Battle, f: Fighter, name = f.who.name) => (): Mk | null => (f.alive && !f.gone && f.dist(b.g.hand.f) > 3 ? [f.x, f.y + 2.35, f.z, name] : null);
export const walkTo = (b: Battle, f: Fighter, x: number, z: number, k: number) => { const B = f.brain; if (!B) return; B.will = () => { if (f.s === ST.free) B.steer(b.g.W, x, z, k); }; };
export const loose = (f: Fighter) => { if (f.brain) { f.brain.will = null; f.brain.duty = 'fight'; f.brain.aware = true; f.brain.act = '' as never; f.a.c.act = ''; } };
export const foesBy = (b: Battle, side: number, x: number, z: number, r: number) => b.g.W.men.filter((m) => m.side === side && m.up && !m.yielded && m.brain?.duty !== 'flee' && Math.hypot(m.x - x, m.z - z) < r);
export const hand = (b: Battle, text: string, ok: () => boolean, use: () => void) => { b.offers.push({ text: () => text, ok: () => !b.result && b.g.hand.f.alive && ok(), use }); };
export const aside = (b: Battle): Task => ({ ...b.breakThem(), aside: true });
/** Everybody stands and looks. */
export const hush = (b: Battle, on: boolean): void => { const g = b.g, A = g.army; if (b.o.alone) { g.W.truce = on; return; } A.halt = on; g.W.truce = on; for (const L of A.lanes) if (on) { L.phase = 'lull'; L.t = 0; L.T = 1e5; A.onPhase?.(L, 'lull'); } else { L.t = 0; L.T = 1.2; } };
export const small = (n: number) => (s: Setup) => { for (const k of ['a', 't'] as const) { const l = s[k].filter((q) => !q.reserve && !/^(cretan|lycian)$/.test(q.troop)).slice(0, 1); s[k] = l.map((q) => ({ ...q, n, lane: 0 })); } s.you.lane = 0; s.rear = [-1, -1]; s.challenges = 0; s.captains = [0, 0]; s.heroes = [[], []]; };
export const quiet = (s: Setup) => { s.challenges = 0; s.heroes = [[], []]; };
export const F3 = (x: number, z: number, b: Battle, up: number, label: string): Mk => [x, b.g.world.y(x, z) + up, z, label];
/** It came out this way. */
export function came(b: Battle, t: Task, id: string, done: boolean, line: string) { if (t.state !== 'on') return; b.came = id; t.state = done ? 'done' : 'lost'; b.g.hud.verse(line, true); }

export const D = (id: string, name: string, line: string, tasks: (b: Battle) => Task[], o: Partial<Great> = {}): Great => ({ id, name, line, on: [], tasks, ...o });
