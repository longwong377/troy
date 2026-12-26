// Glory that is good for something. It's counted for the man you are now, and the next one gets less than half of it with the shield.
import type { WarState } from './longwar.ts';
import { RANK_WORDS, STEPS } from './lore/rank.ts';

export const HERO_IDS_ = /^(achilles|ajax|odysseus|diomedes|menelaus|agamemnon|patroclus|hector|paris|aeneas|sarpedon|memnon|penthesilea)$/;
/** 0 one of the line .. 4. A king is listened to anyhow. */
export function rankOf(w: WarState): number { const n = STEPS.reduce((k, s, i) => ((w.renown ?? 0) >= s.at ? i : k), 0); return HERO_IDS_.test(w.id) ? Math.max(3, n) : n; }
/** What the day was worth to his name; and whether they've made something of him. */
export function earn(w: WarState, glory: number): string[] { const was = rankOf(w); w.renown = Math.max(0, (w.renown ?? 0) + glory); const now = rankOf(w); if (now <= was) return []; const l: string[] = []; for (let i = was + 1; i <= now; i++) l.push(`${STEPS[i].got[w.side]} ${STEPS[i].does}`); return l; }
/** He's dead, and somebody has picked up the shield. */
export function handOn(w: WarState): string[] { const was = rankOf(w); w.renown = Math.round((w.renown ?? 0) * 0.45); return rankOf(w) < was ? [RANK_WORDS.fell] : []; }
export function rankLine(w: WarState): { name: string; next: string } { const k = rankOf(w), n = STEPS[k + 1]; return { name: STEPS[k].name[w.side], next: n ? `${n.at - (w.renown ?? 0)} ${RANK_WORDS.next} ${n.name[w.side].charAt(0).toLowerCase() + n.name[w.side].slice(1)}.` : '' }; }
/** Whether he may say today what he'd do himself. */
export const heardOut = (w: WarState) => rankOf(w) >= 3 && w.day - (w.spoke ?? -9) >= 3;
