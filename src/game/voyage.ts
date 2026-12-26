// The way home, for whoever has one. Which harbours he comes to depends on what he did; and who is in the boat, on what he chose.
import { clamp, Rng } from '../core/math.ts';
import type { WarState } from './longwar.ts';
import { HOMES, type Stop, STOPS } from './lore/voyage.ts';

export type Road = 'home' | 'exile' | 'stay';
export interface Sea { road: Road; seen: string[]; crew: number; grace: number; marks: string[]; end?: string }
/** Which way it is from here. */
export const roadOf = (w: Pick<WarState, 'side' | 'over'>): Road | null => { const o = w.over; if (!o || o === 'eleventh') return null; if (w.side === 0) return o === 'burned' ? 'exile' : 'home'; return o === 'wall' || o === 'horse' || o === 'hunger' ? 'exile' : 'stay'; };
export const setOut = (w: WarState): Sea => ({ road: roadOf(w)!, seen: [], crew: clamp(4 + Math.round((w.band?.men.filter((m) => m.hp > 0.3).length ?? 4) / 2), 4, 8), grace: clamp(Math.round(w.spared / 3), -3, 3), marks: [] });
const HAS: Record<string, (w: WarState, s: Sea) => boolean> = {
  heavy: (_, s) => s.marks.includes('heavy') && s.seen.includes('storm'), kind: (w) => w.spared >= 4, cruel: (w) => w.spared <= -3 || (w.dread ?? 0) > 2 || w.facts?.town === 'sacked' && w.side === 0, dread: (w) => (w.heads ?? []).some((h) => h.how === 'stake' || h.how === 'drag'), queen: (w) => w.facts?.queen === 'spared', guest: (w) => w.facts?.glaucus === 'friends', altar: (w) => w.facts?.troilus === 'altar' || w.facts?.troilus === 'caught',
};
const FIRST: Record<Road, string> = { home: 'load', exile: 'father', stay: 'after' };
const LONG: Record<Road, number> = { home: 6, exile: 5, stay: 3 };
/** Where he comes to next; or nowhere, and it's over. What he's owed comes before the weather. */
export function nextStop(w: WarState, s: Sea): Stop | null {
  if (s.end || s.crew <= 0) return null; const of = STOPS.filter((q) => q.on.includes(s.road) && !s.seen.includes(q.id) && (!q.when || HAS[q.when](w, s))), late = of.find((q) => q.late), n = s.seen.length; if (!n) return STOPS.find((q) => q.id === FIRST[s.road])!; if (s.marks.some((m) => /^(hands|back|city|wall|stayed|wreck)$/.test(m))) return null; if (n >= LONG[s.road] - 1 && (late || n >= LONG[s.road])) return n >= LONG[s.road] + 1 ? null : late ?? null;
  const l = of.filter((q) => !q.late), r = new Rng(w.seed * 71 + n * 13); if (!l.length) return late ?? null; if (s.road === 'home' && n === 1) return l.find((q) => q.id === 'storm') ?? r.pick(l); const deep = l.find((q) => q.id === 'deep'); if (deep) return deep; if (s.road === 'exile') { const last = l.find((q) => q.id === 'king'); if (n >= 3 && last) return last; } const owed = l.filter((q) => q.when); return owed.length && r.chance(0.8) ? r.pick(owed) : r.pick(l);
}
export function choose(s: Sea, stop: Stop, i: number): string { const c = stop.ways[i]; s.seen.push(stop.id); s.crew = clamp(s.crew + c.crew, 0, 9); s.grace = clamp(s.grace + c.grace, -9, 9); if (c.mark) s.marks.push(c.mark); /* the last of them won't let go of him if there's anything to be said for him */ if (s.crew <= 0 && s.grace > 0) s.crew = 1; return c.then; }
/** How it was in the end. */
export function homeOf(s: Sea): { id: string; title: string; text: string } { const m = (id: string) => HOMES.find((h) => h.id === id)!; if (s.crew <= 0) return m('drowned'); for (const h of HOMES) if (s.marks.includes(h.id) && (!h.on || h.on === s.road)) return h; if (s.marks.includes('wreck')) return m('shore'); return m('quiet'); }
export const manned = (s: Sea) => (s.road === 'stay' ? '' : s.crew <= 0 ? 'All your men are dead.' : s.crew === 1 ? 'You’re the only one left.' : s.crew < 4 ? 'Only a few of your men are left.' : s.crew < 7 ? 'You’ve lost some of your men.' : 'All your men are alive.');
