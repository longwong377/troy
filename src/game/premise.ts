// The war needn't begin where the poem does. What was different is put in place on the first day, and goes on being different.
import { clamp } from '../core/math.ts';
import { fall } from './fallen.ts';
import { ACTS } from './lore/saga.ts';
import { type Act, type Premise, PREMISES } from './lore/premise.ts';
import type { Setup } from './battle.ts';
import type { WarState } from './longwar.ts';

export const premiseOf = (w: Pick<WarState, 'premise'>): Premise => PREMISES.find((q) => q.id === w.premise) ?? PREMISES[0];
/** Nobody can set out as a man who is dead. */
export const openTo = (id: string) => PREMISES.filter((q) => !q.dead?.includes(id as never));
const shift = (w: WarState, s: Readonly<Record<string, number>> | undefined) => { const S = w.s as unknown as Record<string, number>; for (const [k, v] of Object.entries(s ?? {})) S[k] = clamp((S[k] ?? 0) + v, k === 'ground' ? -10 : 0, 10); };
export function begin(w: WarState, id: string) { const q = openTo(w.id).find((x) => x.id === id) ?? PREMISES[0]; w.premise = q.id; for (const h of q.dead ?? []) { fall(w, h); w.fell!.at(-1)!.feted = true; } shift(w, q.s); }
/** What it does by itself, as the days go by. */
export function goesOn(w: WarState): string[] { const g = premiseOf(w).goes; if (!g || w.day % g.every) return []; for (const k of Object.keys(g.s)) if ((w.s as unknown as Record<string, number>)[k] <= 1) return []; /* it wears them down, but it doesn't end the war without you */ shift(w, g.s); return [g.say[w.side]]; }
/** And in a battle. */
export function premised(S: Setup, w: WarState) { const q = premiseOf(w); if (q.mood) for (const s of [0, 1] as const) { const M = S.mood![s]; M.morale = (M.morale ?? 0) + q.mood[s][0]; M.skill = (M.skill ?? 0) + q.mood[s][1]; } if (q.men) { for (const x of S.a) x.n = Math.max(1, Math.round(x.n * q.men[0])); for (const x of S.t) x.n = Math.max(1, Math.round(x.n * q.men[1])); } }
export const actText = (w: WarState, n: number): Act => (n === 2 && premiseOf(w).act2) || ACTS[n - 1];
