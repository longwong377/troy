// What comes of it when somebody in the Long War draws steel among his own people: who's gone, who saw, and what they'll be like tomorrow.
import { clamp } from '../core/math.ts';
import type { WarState } from './longwar.ts';
import { fall } from './fallen.ts';
import { VERDICT } from './lore/verdict.ts';
import type { Tale } from './steel.ts';

const cl = (v: number) => clamp(v, 0, 10);
/** The great ones whom one can walk up to: what the war has lost by it. */
const GREAT_: Record<string, (w: WarState) => void> = {
  high_king: (w) => { fall(w, 'agamemnon'); w.s.heartA = cl(w.s.heartA - 1.6); }, king_priam: (w) => { w.s.heartT = cl(w.s.heartT - 1.8); }, helen: (w) => { w.s.heartT = cl(w.s.heartT - 0.4); w.s.heartA = cl(w.s.heartA - 1.2); w.spared += 2; }, andromache: (w) => { w.s.heartT = cl(w.s.heartT - 1); }, cassandra: () => {}, old_king: (w) => { w.s.heartA = cl(w.s.heartA - 0.9); },
};
/** The evening's words for it, and everything that it changes. True if he didn't come home. */
export function verdict(w: WarState, t: Tale): { lines: string[]; died: boolean } {
  const L = VERDICT, s = w.side, own = s ? 'heartT' : 'heartA', n = t.killed.length + t.watch, known = t.seenBy > 0 || t.end === 'yield' || t.end === 'away' || t.end === 'died', lines: string[] = [], put = (l: readonly [string, string], who = '') => { if (l[s]) lines.push(l[s].replaceAll('{n}', who)); };
  for (const r of t.roles) if (GREAT_[r]) { (w.facts ??= {})[r] = 'dead'; GREAT_[r](w); if (L.great[r]) put(L.great[r]); }
  if (n) { w.s[own] = cl(w.s[own] - Math.min(1.4, n * (known ? 0.22 : 0.1))); w.spared = Math.max(-6, w.spared - n); put(known ? (n > 3 ? L.many : L.some) : L.unseen, t.killed[0]?.name ?? ''); for (const q of w.band?.men ?? []) q.trust = clamp(q.trust - (known ? Math.min(3, 0.6 + n * 0.4) : 0), 0, 10); if (known) w.glory = Math.max(0, w.glory - 15 * n); }
  if (t.robbed.length) { if (s) w.s.bread = cl(w.s.bread + 0.05 * t.robbed.length); w.glory += 6 * t.robbed.length; put(known ? L.robbed : L.pocketed, t.robbed[0].who.name); }
  if (t.taken.length && !w.held) { w.held = t.taken[0]; put(L.taken, t.taken[0].name); }
  if (t.spared.length && !n) { w.s[own] = cl(w.s[own] + 0.05); put(L.spared, t.spared[0].name); }
  if (t.end === 'yield') { w.hp = clamp(w.hp - 0.25, 0.15, 1); put(L.yield); } else if (t.end === 'lost' && n) put(L.lost); else if (t.end === 'died') put(L.died); else if (t.drew && !n && !t.robbed.length && !t.taken.length && !t.spared.length) put(L.drew);
  return { lines, died: t.end === 'died' };
}
