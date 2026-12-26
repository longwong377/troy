// The ones over there who are after him don't sit still between two meetings: they're promoted, they mend crooked, they quarrel about him, and they wear what they took.
import type { Rng } from '../core/math.ts';
import type { Fighter } from '../combat/fighter.ts';
import type { WarState } from './longwar.ts';
import type { Rival } from './saga.ts';
import type { Battle } from './battle.ts';
import { lead, loose, say } from './momentkit.ts';
import { FEUD, FOE_RANK, RISE, TONIGHT, WEARS, WOUNDS } from './lore/rank.ts';

export const MOST = 6;
const put = (s: string, o: Record<string, string>) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? '');
export const foes = (w: WarState) => (w.rivals ?? []).filter((q) => q.side !== w.side && !q.mercy);
/** What they've been doing since yesterday. */
export function overnight(w: WarState, r: Rng): string[] {
  const l = foes(w), out: string[] = []; for (const q of l) if ((q.rank ?? 0) < 3 && r.chance(0.07 + 0.07 * q.kills + 0.05 * q.met)) { q.rank = (q.rank ?? 0) + 1; out.push(put(RISE[q.rank - 1], { n: q.who.name })); break; }
  const f = l.find((q) => q.foe && l.some((x) => x.who.name === q.foe)); if (f) { if (r.chance(0.3)) { const o = l.find((x) => x.who.name === f.foe)!, [a, b] = (f.rank ?? 0) + f.kills + r.next() * 2 > (o.rank ?? 0) + o.kills + r.next() * 2 ? [f, o] : [o, f]; a.foe = b.foe = undefined; a.rank = Math.min(3, (a.rank ?? 0) + 1); w.rivals = (w.rivals ?? []).filter((q) => q !== b); out.push(put(FEUD.end, { a: a.who.name, b: b.who.name })); } }
  else if (l.length > 1 && r.chance(0.12)) { const [a, b] = r.shuffle(l); a.foe = b.who.name; out.push(put(FEUD.begin, { a: a.who.name, b: b.who.name })); }
  return out.slice(0, 1);
}
/** Where he was hurt worst, if he was hurt badly enough to keep it. */
export function mark(q: Rival, f: Pick<Fighter, 'hp' | 'hpMax' | 'limb'>, r: Rng): void { if (q.wound || f.hp > f.hpMax * 0.62) return; const L = f.limb, arm = Math.min(L[2], L[3]), leg = Math.min(L[4], L[5]); q.wound = arm < 0.6 && arm <= leg ? 'arm' : leg < 0.6 ? 'leg' : r.chance(0.5) ? 'face' : 'side'; }
export const nameOf = (q: Rival) => (q.wound && WOUNDS[q.wound] ? `${q.who.name} ${WOUNDS[q.wound].name}` : q.who.name);
/** All that there is to know about him, for the evening. */
export const about = (q: Rival): string => [`${nameOf(q)} of ${q.who.town}${q.rank ? `, ${FOE_RANK[q.rank][q.side]}` : ''}.`, q.kills > 1 ? `He has killed ${q.kills} of you.` : q.kills ? `He killed you on day ${q.day}.` : 'He’s looking for you.', q.wound ? WOUNDS[q.wound].said : '', q.wears ? put(WEARS.said, { w: q.wears }) : ''].filter(Boolean).join(' ');
/** What he looks like now, and what he can do. */
export function dress(q: Rival, f: Fighter): void {
  const k = q.rank ?? 0, has = (s: string) => f.a.worn.includes(s); if (k > 0 || q.wears) { const W = f.a.worn.filter((n) => !/^(corinth|open|conical|kegel|tusk|phryg|crest|tail|hair)/.test(n)); W.push(q.side ? 'phrygian' : 'corinthian', 'crest'); if (k > 1 && !W.includes('muscle')) { for (const n of ['lino', 'scale', 'leather']) { const i = W.indexOf(n); if (i >= 0) W.splice(i, 1); } W.push('muscle'); } if (k > 1 && !has('greaves')) W.push('greaves'); f.a.worn = W; f.a.dress(); f.weigh(); }
  if (q.wound === 'arm') f.limb[2] = 0.75; if (q.wound === 'leg') f.limb[4] = 0.7;
}
export const lines = (q: Rival): string[] => [...(q.wound ? [WOUNDS[q.wound].line] : []), ...(q.wears ? WEARS.line : [])];
/** On the last night, or on a day that's told of afterwards, he has found out where you are. He'll come once in a night, and there's an end of it one way or the other. */
export function tonight(b: Battle, i: number, spot: () => [number, number], after = 22): void {
  const w = b.o.war; if (!w) return; const q = [...foes(w)].sort((a, b_) => (b_.rank ?? 0) * 2 + b_.kills * 2 + b_.met - (a.rank ?? 0) * 2 - a.kills * 2 - a.met)[i]; if (!q) return; const g = b.g, k = q.rank ?? 0; let t = 0, f: Fighter | null = null, over = false;
  g.ticks.push((dt) => {
    const p = g.hand.f; if (over || (t += dt) < after || !p.alive) return;
    if (!f) { const [x, z] = spot(); f = lead(b, q.troop, q.side, q.who, x, z, Math.atan2(p.x - x, p.z - z), { tough: 1.6 + 0.3 * k, skill: Math.min(0.95, 0.68 + 0.05 * (k + q.kills + q.met)), power: 1.1 + 0.05 * k, rank: 2.2 }); dress(q, f); loose(f); f.target = p; if (f.brain) f.brain.only = p; g.hud.title(nameOf(q), TONIGHT.title, 4.4); say(b, f, b.rng.pick([...lines(q), ...TONIGHT.line]), 6); g.snd?.cry('order', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); return; }
    if (!f.alive) { over = true; w.rivals = (w.rivals ?? []).filter((x) => x !== q); if (f.lastBy?.player) { w.glory += 120 + 60 * k; g.hud.verse(put(b.rng.pick(TONIGHT.end), { n: q.who.name })); } }
  });
}
