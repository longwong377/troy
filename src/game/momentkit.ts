// What the days that can go either way are made of: somebody that it's about, people who stand and look, and the line that says how it came out.
import { clamp } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Battle, Setup, Task } from './battle.ts';
import { at, clear } from './errands.ts';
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
export const pose = (f: Fighter, act: string) => { if (f.brain) { f.brain.duty = 'still'; f.brain.act = act as never; } f.a.c.act = act as never; f.i.guard = false; };
export const say = (b: Battle, f: Fighter | string, t: string, s = 6) => b.g.hud.say(typeof f === 'string' ? f : f.who.name, t, s);
export const lay = (b: Battle, f: Parameters<Battle['g']['world']['build']>[2]) => { b.g.world.build('great', b.o.seed, f, true); b.cleanup.push(() => b.g.world.raze('great')); };
/** Somebody who isn't on the field to fight, and may yet have to. */
export const guest = (b: Battle, troop: string, side: number, name: Parameters<typeof lead>[3], x: number, z: number, yaw: number, o: Parameters<typeof lead>[7] = {}) => { const f = lead(b, troop, side, name, x, z, yaw, o); f.brain!.duty = 'still'; f.brain!.aware = false; f.i.guard = false; return f; };
/** Those who are asleep, or on watch, and how sure the watch is of him. */
export function watch(b: Battle, l: Fighter[], onSeen: () => void) { const sure = new Map<Fighter, number>(); let loud = false; return { get loud() { return loud; }, raise() { if (!loud) { loud = true; onSeen(); } }, step(dt: number): number { if (loud) return 1; const p = b.g.hand.f; let top = 0; for (const f of l) { if (!f.alive) continue; if (f.hp < f.hpMax * 0.98 && f.up && f.a.c.act !== 'sleep') { this.raise(); return 1; } if (f.a.c.act === 'sleep') continue; const d = f.dist(p), a = f.facing(p), low = p.i.crouch ? 0.42 : p.i.sprint ? 1.7 : 1, see = a < 0.95 && d < 13 * low && b.g.W.sees(f, p) ? (1 - d / (14 * low)) * 1.4 : d < 1.9 * low ? 1.3 : 0, k = clamp((sure.get(f) ?? 0) + (see > 0 ? see * 0.8 : -0.35) * dt, 0, 1); sure.set(f, k); top = Math.max(top, k); if (k > 0.35) f.i.yaw = Math.atan2(p.x - f.x, p.z - f.z); if (k >= 1) { this.raise(); return 1; } } return top; } }; }
export const beat = (b: Battle, f: Fighter, a: [number, number], c: [number, number]) => { let far = false, rest = b.rng.next() * 3; f.brain!.aware = false; f.brain!.will = (dt) => { rest -= dt; f.i.guard = false; if (rest > 0) return; const g = far ? c : a; if (Math.hypot(f.x - g[0], f.z - g[1]) < 0.8) { far = !far; rest = 3; } else f.brain!.steer(b.g.W, g[0], g[1], 0.34); }; };
export const wake = (l: Fighter[]) => { for (const f of l) if (f.alive && f.brain) { f.out = false; f.floor = 0; f.brain.leash = 1e9; loose(f); } };
export const bring = (b: Battle, s: number, l: number, side = b.me) => { const [x, z] = clear(b.g, ...at(b, side, s, l), b.rng), p = b.g.hand.f; p.place(x, z, b.g.army.facing(side), b.g.world.y(x, z)); b.g.eye.yaw = b.g.army.facing(side); };
/** The armies are somewhere else today. */
export const alone_ = (s: Setup) => { small(4)(s); s.alone = true; };
/** How much wood it takes: more, if there's somebody who'd have looked at it, or nobody left who could think of it. */
export const timberFor = (w: WarState) => 7.5 + (w.facts?.troilus === 'twenty' ? 0.9 : 0) + (w.facts?.surrounded === 'dead' ? 1.1 : 0);
/** And they go on standing and looking, whatever anybody else has told them. */
export const hushed = (b: Battle): void => { const A = b.g.army; b.g.W.truce = true; A.halt = true; for (const L of A.lanes) if (L.phase !== 'lull' || L.T < 1e4) { L.phase = 'lull'; L.t = 0; L.T = 1e5; } };
