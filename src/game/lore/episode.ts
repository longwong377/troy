// How a part of the Song is written down: plain text, read into typed parts.
import type { Hour, Side } from '../deeds.ts';
import type { HeroId } from './names.ts';

export interface Objective { id: string; text: string; why: string }
/** Something said while that objective is afoot. */
export interface Cue { at: string; who: string; say: string }
/** `id` is also the mark it leaves: later parts and the epilogue read it. */
export interface Option { id: string; say: string; then: string }
export interface Choice { id: string; at: string; ask: string; options: Option[] }
export interface Episode {
  id: string; n: number; roman: string; title: string; side: Side;
  /** a hero, or a kind of soldier from troops.ts, or the king */
  who: HeroId | 'priam' | 'argive' | 'ithacan' | 'trojan' | 'salaminian'; hero: boolean; hour: Hour; kind: 'battle' | 'duel' | 'walk' | 'games' | 'night';
  /** as RunRecord wants them */ where: string; battle: string;
  open: string; objectives: Objective[]; cues: Cue[]; choices: Choice[];
  /** 'won', 'lost', and for some endings the mark that led to them */
  close: { won: string; lost: string; [mark: string]: string };
}

export const q = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(“])’(?=[A-Z])/g, '$1‘');
export const rows = (s: string) => s.trim().split('\n').map((l) => l.split('|').map(q));
export const E = (n: number, id: string, title: string, side: Side, who: Episode['who'], hour: Hour, kind: Episode['kind'], where: string, battle: string, open: string, todo: string, cues: string, choices: Choice[], close: Record<string, string>): Episode => ({
  id, n, roman: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'][n - 1], title, side, who, hero: !/^(argive|ithacan|trojan|salaminian)$/.test(who), hour, kind, where, battle, open: q(open),
  objectives: rows(todo).map(([a, b, c]) => ({ id: a, text: b, why: c })), cues: rows(cues).map(([a, b, c]) => ({ at: a, who: b, say: c })), choices, close: Object.fromEntries(Object.entries(close).map(([k, v]) => [k, q(v)])) as Episode['close'],
});
export const C = (id: string, at: string, ask: string, options: string): Choice => ({ id, at, ask: q(ask), options: rows(options).map(([a, b, c]) => ({ id: a, say: b, then: c })) });
