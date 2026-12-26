// The great ones have evenings, too. Each wants something; somebody may go and say a word; and if nobody does, he does it.
import { clamp, Rng } from '../core/math.ts';
import { dead, fall, left } from './fallen.ts';
import type { WarState } from './longwar.ts';
import type { HeroId } from './lore/names.ts';
import { WENT } from './lore/matters.ts';
import { type Motive, MOTIVES } from './lore/motives.ts';

const cl = (v: number) => clamp(v, 0, 10), WHEN: Record<string, (w: WarState) => boolean> = { achilles: (w) => !dead(w, 'achilles'), low: (w) => (w.side ? w.s.heartT : w.s.heartA) < 5.6, guest: (w) => w.facts?.glaucus === 'friends' };
export const motiveOf = (id?: string): Motive | undefined => MOTIVES.find((m) => m.id === id);
/** Whether there's anything the matter tonight. Everyone that it's about has to be there, and nobody's asked twice. */
export function stir(w: WarState): Motive | null {
  if (w.matter) return motiveOf(w.matter) ?? null; if (w.day < 2 || w.day - (w.stirred ?? 0) < 3) return null; const l = MOTIVES.filter((m) => m.side === w.side && !(w.minded ?? []).includes(m.id) && left(w, m.who).length === m.who.length && (!m.when || WHEN[m.when](w))); if (!l.length) return null; const m = new Rng(w.seed * 29 + w.day).pick(l); w.matter = m.id; w.stirred = w.day; (w.minded ??= []).push(m.id); return m;
}
/** What it does, written small. */
export function work(w: WarState, text: string): void {
  for (const q of text.split(' ')) {
    const [k, a, b] = q.split(':'), n = Number(a); if (k === 'laid') { (w.laid ??= []).push({ id: a as HeroId, until: w.day + Number(b) }); continue; } if (k === 'fall') { fall(w, a as HeroId); continue; } if (k === 'glory') { w.glory += n; continue; } if (k === 'spared') { w.spared += n; continue; } if (k === 'rumour') { w.boons.push('rumour'); continue; } if (k === 'trust') { for (const m of w.band?.men ?? []) m.trust = clamp(m.trust + n, 0, 10); continue; } if (k === 'hp') { w.hp = clamp(w.hp + n, 0.2, 1); continue; }
    const x = /^([A-Za-z]+)([+-][\d.]+)$/.exec(q); if (!x) throw new Error('motive: ' + q); const by = Number(x[2]), key = ({ A: 'heartA', T: 'heartT' } as Record<string, string>)[x[1]] ?? x[1]; if (!(key in w.s)) throw new Error('motive: ' + q); const s = w.s as unknown as Record<string, number>; s[key] = key === 'ground' ? clamp(s[key] + by, -3, 3) : key.startsWith('allies') ? clamp(s[key] + by, 0, Math.max(6, s[key])) : cl(s[key] + by);
  }
}
export function answer(w: WarState, i: number): string { const m = motiveOf(w.matter)!; work(w, m.ways[i].do); w.matter = undefined; return m.ways[i].then; }
/** You went along, and this is how it was: all of it, or some of it, or what comes of it when it doesn't work. */
export function went(w: WarState, id: string, i: number, r: { k: 0 | 1 | 2; line: string; do?: string } | null): string { const m = motiveOf(id)!; w.matter = undefined; if (!r) { w.hp = clamp(w.hp - 0.35, 0.2, 1); work(w, m.does); return WENT.lost; } if (r.do) { work(w, r.do); return r.line; } if (r.k === 2) { work(w, m.does); return r.line; } work(w, m.ways[i].do); if (r.k === 0) { w.glory += 60; w.s[w.side ? 'heartT' : 'heartA'] = cl(w.s[w.side ? 'heartT' : 'heartA'] + 0.3); } return r.line; }
/** Nobody came. */
export function unasked(w: WarState): string[] { const m = motiveOf(w.matter); w.matter = undefined; if (!m) return []; work(w, m.does); return [m.alone[w.side]]; }
/** And on the other side they do whatever they do; we only hear of it. */
export function overThere(w: WarState): string[] { const r = new Rng(w.seed * 43 + w.day); if (w.day < 3 || !r.chance(0.3)) return []; const l = MOTIVES.filter((m) => m.side !== w.side && !(w.minded ?? []).includes(m.id) && left(w, m.who).length === m.who.length && (!m.when || m.when === 'guest' && WHEN.guest(w) || m.when === 'achilles' && WHEN.achilles(w))); if (!l.length) return []; const m = r.pick(l); (w.minded ??= []).push(m.id); work(w, m.does); return [m.alone[w.side]]; }
