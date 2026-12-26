// The great ones, and which of them are left. Whoever dies in the Long War is dead for the rest of it; whoever was only carried off is back in some days.
import { clamp, Rng } from '../core/math.ts';
import type { Fighter } from '../combat/fighter.ts';
import type { Game } from './game.ts';
import { HEROES, type HeroId } from './lore/names.ts';
import { DEATHS, INSTEAD, LAID, YOU } from './lore/fallen.ts';
import type { Offer } from './lore/war.ts';
import type { WarState } from './longwar.ts';

export interface Fell { id: HeroId; side: number; day: number; /** they have had their games */ feted?: boolean }
type W = Pick<WarState, 'id' | 'day' | 'side' | 'fell' | 'laid' | 'flags' | 'seed' | 'facts'>;
const nameOf = (h: HeroId) => HEROES[h].person.name, sideOf = (h: HeroId) => (HEROES[h].person.side === 'trojan' ? 1 : 0);
export const dead = (w: W, h: string) => !!w.fell?.some((f) => f.id === h);
const FACT: Record<string, string> = { Priam: 'king_priam', Helen: 'helen', Andromache: 'andromache', Cassandra: 'cassandra', Hecuba: 'hecuba', Nestor: 'old_king' };
/** Is he, or she, somebody whom one can't talk about as if there were a tomorrow in it? Goes by the name that people use. */
export function buried(w: W, name: string): boolean { const F = w.facts ?? {}; if (FACT[name]) return F[FACT[name]] === 'dead' || (name === 'Priam' && F.father === 'king'); const h = (Object.keys(HEROES) as HeroId[]).find((q) => nameOf(q) === name); return !!h && dead(w, h); }
/** Everybody in it who is dead by now. */
export const ghosts = (w: W, text: string): string[] => [...Object.keys(FACT), ...(w.fell ?? []).map((f) => nameOf(f.id))].filter((n) => buried(w, n) && new RegExp(`\\b${n}\\b`).test(text));
/** The same words without whatever is said about them as if they were alive; all of it, if there'd be nothing left. */
export function unhaunted(w: W, text: string): string { if (!ghosts(w, text).length) return text; const l = (text.match(/[^.!?]+[.!?]+[”"]?\s*/g) ?? [text]).filter((q) => !ghosts(w, q).length || /\b(dead|buried|grave|mound|killed|funeral|used to|bones)\b/.test(q)); return l.join('').trim() || text; }
/** Those of them who could be there today. */
export const left = (w: W, l: readonly HeroId[]) => l.filter((h) => h !== w.id && !dead(w, h) && !w.laid?.some((q) => q.id === h && q.until > w.day));
export const names = (w: W) => (w.fell ?? []).map((f) => nameOf(f.id));
export function fall(w: W, h: HeroId) { if (dead(w, h)) return; (w.fell ??= []).push({ id: h, side: sideOf(h), day: w.day }); w.laid = w.laid?.filter((q) => q.id !== h); }

/** Everybody with a name who has been on the field today, written down as he is seen. */
const SEEN = new WeakMap<object, Set<Fighter>>();
export function watch(g: Game, w: WarState) { const s = new Set<Fighter>(); SEEN.set(w, s); let t = 0; const look = () => { for (const m of g.W.men) if (m.hero) s.add(m); }; look(); g.ticks.push((dt) => { if ((t -= dt) > 0) return; t = 0.5; look(); }); }
/** In the evening: who didn't come back, and what that does to those who were waiting. */
export function toll(w: WarState, r: Rng, men: Iterable<Fighter> = SEEN.get(w) ?? []): string[] {
  const out: string[] = []; for (const f of men) {
    const h = f.hero as HeroId; if (f.alive || !HEROES[h] || dead(w, h)) continue; const mine = !!f.lastBy?.player, own = f.side === w.side; if (w.laid?.some((q) => q.id === h && q.until > w.day)) continue; /* a day that could go either way has already said what became of him */ if (!mine && !f.player && h !== w.id && (h === 'hector' || h === 'achilles') && w.facts?.gates === undefined) { (w.laid ??= []).push({ id: h, until: w.day + 2 }); out.push(r.pick(LAID).replaceAll('{n}', nameOf(h))); continue; }
    if (!mine && !f.player && h !== w.id && r.chance(0.45)) { (w.laid ??= []).push({ id: h, until: w.day + r.int(3, 6) }); out.push(r.pick(LAID).replaceAll('{n}', nameOf(h))); continue; }
    fall(w, h); const k = f.side ? 'heartT' : 'heartA', o = f.side ? 'heartA' : 'heartT'; w.s[k] = clamp(w.s[k] - 0.8, 0, 10); w.s[o] = clamp(w.s[o] + 0.35, 0, 10); const D = DEATHS[h]; if (D) out.push(D[own ? 0 : 1]); if (mine) out.push(r.pick(YOU));
  } SEEN.delete(w); return out;
}
/** Before the last summer some of them die somewhere that you aren't: but not Hector or Achilles, whose days are still to come, and not Patroclus, if he was brought back over the ditch. */
export const overWinter = (w: W): HeroId[] => (['patroclus', 'sarpedon'] as HeroId[]).filter((h) => h !== w.id && !dead(w, h) && !(h === 'patroclus' && w.facts?.impostor === 'back'));
export const deathOf = (w: W, h: HeroId) => DEATHS[h]?.[sideOf(h) === w.side ? 0 : 1] ?? '';
/** What a dead man would have proposed, somebody else has to. */
export function instead(w: W, o: Offer): Offer { const h = (Object.keys(HEROES) as HeroId[]).find((q) => nameOf(q) === o.pitch.by); const brief = unhaunted(w, o.pitch.brief); if (brief !== o.pitch.brief) o = { ...o, pitch: { ...o.pitch, brief } }; if (!h || !dead(w, h)) return o; const l = INSTEAD[w.side ? 'trojan' : 'achaean'].filter(([by]) => h === 'hector' || by !== 'Deiphobus'), [by, line] = new Rng(w.seed + w.day * 13 + o.engagement.id.length).pick(l); return { ...o, pitch: { ...o.pitch, by, line: line.replaceAll('{n}', nameOf(h)) } }; }
