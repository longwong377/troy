// One battle, set by hand: which ground, how many, and who is there.
import { GREAT } from './greatdays.ts';
import { ERRANDS } from './errands.ts';
import { follows, turning } from './turns.ts';
import { Rng } from '../core/math.ts';
import type { BandDef } from '../ai/army.ts';
import type { Hour } from './deeds.ts';
import { Battle, GROUNDS, type Setup } from './battle.ts';
import type { Game } from './game.ts';
import type { HeroId } from './lore/names.ts';
import { HEROKIT, ROLL_A, ROLL_T, TROOPS } from './troops.ts';
import type { Pick } from '../ui/menu.ts';

export const ACH = ['achilles', 'patroclus', 'ajax', 'odysseus', 'diomedes', 'menelaus', 'agamemnon'] as HeroId[], TRO = ['hector', 'paris', 'aeneas', 'sarpedon', 'penthesilea', 'memnon'] as HeroId[];
const weigh = (r: Rng, l: [string, number][]) => { let n = r.next() * l.reduce((a, b) => a + b[1], 0); for (const [id, w] of l) if ((n -= w) <= 0) return id; return l[0][0]; };
/** Bands for one side: a line across every lane, bowmen behind, something held back. */
export function host(r: Rng, side: number, lanes: number, total: number, first = '', lane = 0, only?: string[]): BandDef[] {
  const roll = (side ? ROLL_T : ROLL_A).filter(([id]) => id !== 'cretan' && id !== 'lycian' && (!only || only.includes(id))), o: BandDef[] = [], /* big hosts stand in two lines: when the first is spent the second goes through it */ two = total / lanes >= 30, per = Math.max(8, Math.round((total * (two ? 0.42 : 0.62)) / lanes)), back = two ? Math.round((total * 0.30) / lanes) : 0, mine = first && !(first in HEROKIT) && !['cretan', 'lycian'].includes(first) ? first : ''; for (let i = 0; i < lanes; i++) o.push({ troop: i === lane && mine ? mine : weigh(r, roll.length ? roll : side ? ROLL_T : ROLL_A), n: per, lane: i }); if (back) for (let i = 0; i < lanes; i++) o.push({ troop: weigh(r, roll.length ? roll : side ? ROLL_T : ROLL_A), n: back, lane: i, reserve: true }); const bows = Math.round(total * 0.16); if (bows >= 6) o.push({ troop: side ? 'lycian' : 'cretan', n: bows, lane: first === 'cretan' || first === 'lycian' ? lane : r.int(0, lanes - 1) }); const rest = total - (per + back) * lanes - bows; if (rest >= 8) o.push({ troop: side ? 'levyT' : 'levyA', n: rest, lane: r.int(0, lanes - 1), reserve: true }); return o;
}
/** As many as this machine can carry, by the size asked for. */
export const count = (g: Game, size: number) => Math.round([50, 180, 720][size] * [0.4, 0.8, 1.05, 1.4][g.view.q.tier]);
/** What may be laid down beforehand for a battle that isn't in any poem. */
export type Rule = 'quarter' | 'glass' | 'grudge' | 'waves' | 'last';
export const RULES: readonly { id: Rule; name: string; line: string }[] = [
  { id: 'glass', name: 'One blow', line: 'Bronze does what bronze does. A clean hit kills nearly anyone, and you’re anyone.' },
  { id: 'quarter', name: 'No quarter', line: 'Nobody puts his hands up, on either side.' },
  { id: 'last', name: 'To the last man', line: 'Nobody runs.' },
  { id: 'waves', name: 'They keep coming', line: 'Fresh men come up behind, on both sides, for as long as there’s a fight.' },
  { id: 'grudge', name: 'Mind your elbows', line: 'Your own side can be hit, by anybody. That includes you, in both ways.' },
];
/** Against you, or for you: how many there are to each of yours. */
export const ODDS: readonly [number, string][] = [[1, 'Man for man'], [2, 'Two to one against'], [3.5, 'Hopeless'], [0.5, 'Two to one for you']];
export interface FieldOpt { odds?: number; rules?: Rule[]; /** by name, instead of so many of each */ names?: HeroId[]; you: Pick; ground: string; hour: Hour; size: number; great: number; seed: number; title?: string; /** an errand, by name */ job?: string; /** what it turns into, if that has been decided */ turn?: string }
export function field(g: Game, o: FieldOpt): Battle {
  const r = new Rng(o.seed), great = o.job ? GREAT[o.job] : undefined, job = great ?? (o.job ? ERRANDS[o.job] : undefined), G = job?.ground ?? GROUNDS[o.ground], lane = Math.floor(G.lanes / 2), n = count(g, o.size) * (G.lanes === 1 ? 0.55 : G.lanes === 2 ? 0.8 : 1), some = (l: HeroId[], k: number) => r.shuffle([...l]).filter((h) => h !== o.you.id).slice(0, k), k = [0, 1, 3][o.great], odds = great ? 1 : o.odds ?? 1, share = (side: number) => Math.max(10, Math.round((2 * n * (side === o.you.side ? 1 : odds)) / (1 + odds))), named = (l: HeroId[]) => l.filter((h) => o.names!.includes(h) && h !== o.you.id), R = new Set(o.rules ?? []), s: Setup = { ground: G, hour: o.hour, seed: o.seed, you: { id: o.you.id, side: o.you.side, lane, alt: o.you.alt, person: o.you.person }, a: host(r, 0, G.lanes, share(0), o.you.side === 0 ? o.you.id : '', lane), t: host(r, 1, G.lanes, share(1), o.you.side === 1 ? o.you.id : '', lane), heroes: o.names ? [named(ACH), named(TRO)] : [some(ACH, k), some(TRO, k)], captains: [o.size, o.size + 1], title: o.title ?? job?.name ?? G.name, sub: job?.line ?? G.line, tasks: job && !great ? turning(job.tasks, o.turn ?? follows(o.job!, o.you.side, o.seed)) : job?.tasks, rec: { mode: 'ares' }, rear: R.has('waves') ? [40, 40] : o.size ? [1, 1] : [0, 0], challenges: o.size ? 2 : 1 }; if (o.you.side) s.captains = [o.size + 1, o.size]; void TROOPS; great?.tune?.(s); if (R.size) { s.law = () => { const W = g.W; W.frail = R.has('glass') ? 2.8 : 1; W.quarter = !R.has('quarter'); W.feud = R.has('grudge'); g.army.endless = R.has('last') || R.has('waves'); }; } return new Battle(g, s);
}
