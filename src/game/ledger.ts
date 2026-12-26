// What each side has against you, and what it owes you. Plain numbers and no imports: kept with the save, and read by whoever asks.

/** One side's account. The first five are for good; the last three wear away with every visit. */
export interface Tally { killed: number; robbed: number; spared: number; taken: number; /** people who got away and could tell of it */ seenBy: number; /** what they hold against you today */ heat: number; /** and what they thank you for */ thanks: number; /** whose place is empty, and for how many visits more */ gone: Record<string, number> }
/** By side: 0 the Achaeans, 1 the Trojans. */
export type Crimes = [Tally, Tally];
export type Mood = 'plain' | 'thanked' | 'wary' | 'feared' | 'hated';
export interface Repute { mood: Mood; heat: number; thanks: number; /** 0..1: how many of the stalls are shut to you */ shut: number; gone: readonly string[] }
export type Act = 'steel' | 'harm' | 'rob' | 'take' | 'kill';
/** What each comes to, if somebody lives to tell of it. */
export const WEIGHT: Record<Act, number> = { steel: 0.3, harm: 0.8, rob: 1, take: 2, kill: 3 };
/** how much is left at the next visit */ const WEARS = 0.55; const MOST = 30;

export const blank = (): Tally => ({ killed: 0, robbed: 0, spared: 0, taken: 0, seenBy: 0, heat: 0, thanks: 0, gone: {} });
export const clean = (): Crimes => [blank(), blank()];
/** Anything read from a file: every number a number, and nothing below nought. */
export function mendCrimes(v: unknown): Crimes {
  const n = (q: unknown) => (typeof q === 'number' && Number.isFinite(q) && q > 0 ? q : 0), one = (q: unknown): Tally => { const o = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>, g = o.gone && typeof o.gone === 'object' && !Array.isArray(o.gone) ? o.gone : {}; return { killed: n(o.killed), robbed: n(o.robbed), spared: n(o.spared), taken: n(o.taken), seenBy: n(o.seenBy), heat: Math.min(MOST, n(o.heat)), thanks: Math.min(MOST, n(o.thanks)), gone: Object.fromEntries(Object.entries(g).filter(([, k]) => n(k) >= 1).map(([k, q2]) => [k, Math.min(9, Math.floor(n(q2)))])) }; };
  return Array.isArray(v) ? [one(v[0]), one(v[1])] : clean();
}
/** How they look at you there. Anybody may ask; nothing is changed by asking. */
export function repute(c: Crimes | null | undefined, side: number): Repute {
  const t = c?.[side ? 1 : 0] ?? blank(), h = t.heat, mood: Mood = h >= 8 ? 'hated' : h >= 2.4 ? 'feared' : h >= 0.7 ? 'wary' : t.thanks >= 0.7 ? 'thanked' : 'plain'; return { mood, heat: h, thanks: t.thanks, shut: Math.max(0, Math.min(0.8, (h - 1.2) / 9)), gone: Object.keys(t.gone) };
}
export function blame(t: Tally, w: number) { t.heat = Math.min(MOST, t.heat + w); }
/** Another visit: people have had time to think of something else. */
export function fade(t: Tally) { t.heat *= WEARS; t.thanks *= WEARS; if (t.heat < 0.25) t.heat = 0; if (t.thanks < 0.25) t.thanks = 0; for (const k of Object.keys(t.gone)) if (--t.gone[k] <= 0) delete t.gone[k]; }
