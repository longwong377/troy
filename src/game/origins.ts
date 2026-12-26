// Where he comes from, what that does, and whether he got what he came for.
import { clamp, Rng } from '../core/math.ts';
import type { Deed } from './deeds.ts';
import { gather } from './band.ts';
import type { WarState } from './longwar.ts';
import type { Fighter } from '../combat/fighter.ts';
import { makePerson, pickPeople } from './lore/names.ts';
import { ASKS, HEIRS, type Origin, ORIGINS } from './lore/origins.ts';

export interface Came { id: string; have: number; got?: boolean; /** whom he's looking for */ who?: string; crossed?: number }
export const originOf = (id?: string): Origin | undefined => ORIGINS.find((o) => o.id === id);
const cl = (v: number) => clamp(v, 0, 10);
/** Before the first day. */
export function comeFrom(w: WarState, id: string, gift: () => string | undefined) {
  if (!originOf(id)) return; const r = new Rng(w.seed * 61 + 3), s = w.s, trust = (d: number) => { w.band ??= gather(w); for (const m of w.band.men) m.trust = clamp(m.trust + d, 0, 10); }; w.came = { id, have: 0 };
  switch (id) {
    case 'son': { const q = gift(); if (q) w.gifts.push(q); trust(-1); break; } case 'slave': trust(1.5); break; case 'deserter': w.boons.push('rumour', 'lore'); trust(-1.5); hunt(w, r, 0); break; case 'farmer': s.bread = cl(s.bread + (w.side ? 1.2 : 0)); if (!w.side) s.heartA = cl(s.heartA + 0.5); break;
    case 'brother': w.came.who = hunt(w, r, 1); if (!w.fates.includes('wrath')) w.boons.push('light'); break; case 'hired': w.glory += 60; trust(-0.5); break; case 'healer': w.spared += 1; break; case 'ran': trust(-2); w.boons.push('light'); break;
  }
}
/** Somebody over there with a reason. */
function hunt(w: WarState, r: Rng, kills: number): string { const foe = 1 - w.side, side = foe ? 'trojan' as const : 'achaean' as const, who = makePerson(r, side, pickPeople(r, side)); (w.rivals ??= []).push({ who, troop: r.pick(foe ? ['dardanian', 'lycian', 'trojan'] : ['mycenaean', 'myrmidon', 'argive']), side: foe, met: 0, kills, day: 1, seen: w.day - 9 }); return who.name; }
/** What it has done to his hands and his feet. The first day he has what he came with. */
export function bearing(w: WarState, f: Fighter) {
  const id = w.came?.id; if (!id) return; const t = (o: Partial<Fighter['tr']>) => { f.tr = { ...f.tr, ...o }; }; if (id === 'ran') t({ speed: f.tr.speed * 1.07 }); if (id === 'brother') t({ power: f.tr.power * 1.1 });
  if (!w.kit && w.day === 1 && (id === 'slave' || id === 'hired')) { if (id === 'slave') { f.a.arm('club'); f.a.carry('pelta'); } else f.a.arm('khopesh'); f.weigh(); }
}
/** What today was worth to him. Says so on the evening that he has it. */
export function reckonCame(w: WarState, deeds: readonly Deed[], o: { won: boolean; kills: number; glory: number; alive: boolean }): string[] {
  const C = w.came, O = originOf(C?.id); if (!C || !O) return []; const n = (...k: string[]) => deeds.filter((d) => k.includes(d.kind)).length; if (C.id === 'farmer' && o.won) { if (w.side) w.s.bread = cl(w.s.bread + 0.2); else w.s.heartA = cl(w.s.heartA + 0.1); } if (C.id === 'healer') for (const m of w.band?.men ?? []) m.hp = clamp(m.hp + 0.12, 0, 1); if (C.id === 'deserter' && w.day % 2) w.boons.push('rumour'); if (C.got) return [];
  switch (C.id) { case 'son': C.have += n('duel_won'); break; case 'slave': C.have += o.kills; break; case 'deserter': C.have += n('champion', 'duel_won'); break; case 'farmer': C.have += o.won ? 1 : 0; break; case 'brother': if (deeds.some((d) => /^(kill|champion|duel_won|execute|behead)$/.test(d.kind) && d.who?.name === C.who)) C.have = 1; else { const q = w.rivals?.find((x) => x.who.name === C.who); if (!q && o.alive) C.have = 1; } break; case 'hired': C.have = w.glory; break; case 'healer': C.have += n('spared'); break; case 'ran': C.have += n('last_stand', 'saved', 'body_won'); break; }
  if (C.have < O.need) return []; C.got = true; const k = w.side ? 'heartT' : 'heartA'; w.s[k] = cl(w.s[k] + 0.3); w.glory += 150; for (const m of w.band?.men ?? []) m.trust = clamp(m.trust + 1.5, 0, 10); return [O.got[w.side]];
}
export const standingOf = (w: WarState): { name: string; want: string; how: string } | null => { const C = w.came, O = originOf(C?.id); return C && O ? { name: O.name, want: C.got ? O.got[w.side] : O.want[w.side] + (C.who ? ` He’s called ${C.who}.` : ''), how: C.got || O.need < 2 ? '' : ASKS.have.replace('{k}', String(Math.min(C.have, O.need))).replace('{n}', String(O.need)) } : null; };
export const endOf = (w: WarState): string => { const C = w.came, O = originOf(C?.id); return C && O ? O.end[C.got ? 0 : 1] : ''; };
/** Whether somebody's waiting for him behind the wagons. */
export const courted = (w: WarState) => w.came?.id === 'hired' && w.came.crossed !== w.act && !w.over && (w.act ?? 0) > 1;
/** The same man, on the other side of it: everybody whom he knew is now somebody whom he might meet. */
export function cross(w: WarState): string[] {
  const old = w.band?.men ?? [], foe = w.side; w.side = 1 - w.side; if (w.came) w.came.crossed = w.act; w.id = w.side ? 'trojan' : 'argive'; w.alt = false; w.arms = undefined; w.held = undefined; w.dread = undefined; w.legacy = undefined; w.run = 0; w.band = gather({ ...w, seed: w.seed + 1000 + (w.act ?? 0) } as WarState); for (const m of w.band.men) m.trust = clamp(m.trust - 1.5, 0, 10);
  w.rivals = (w.rivals ?? []).filter((q) => q.side !== w.side); const M = [...old].sort((a, b) => b.trust - a.trust)[0]; if (M && w.rivals.length < 3) w.rivals.push({ who: M.who, troop: M.troop, side: foe, met: 0, kills: 0, day: w.day, seen: w.day }); if (w.you) w.you = { ...w.you, side: w.side ? 'trojan' : 'achaean' }; return [...ASKS.crossed];
}
/** He's dead, and there's still a war. Who takes it up? One of those at his fire; or somebody who had a reason. */
export type Heir = 'brother' | 'killer' | 'water';
export const heirsOf = (w: WarState): Heir[] => ['brother', ...(w.slain && w.slain.side !== w.side ? ['killer' as const] : []), 'water'];
export function takeUp(w: WarState, how: Heir): string[] {
  const r = new Rng(w.seed * 17 + w.day), side = w.side ? 'trojan' as const : 'achaean' as const, S = w.slain; w.came = undefined;
  if (how === 'killer' && S) { cross(w); w.you = S.who; w.id = S.troop; w.rivals = (w.rivals ?? []).filter((q) => q.who.name !== S.who.name); w.slain = undefined; return [...HEIRS.killer.then]; }
  const who = makePerson(r, side, pickPeople(r, side)); if (how === 'brother') { const of = S?.of; w.you = of ? { ...who, parent: of.parent, town: of.town } : who; w.came = { id: 'brother', have: 0, who: S && S.side !== w.side ? S.who.name : undefined }; if (S && S.side !== w.side && !(w.rivals ?? []).some((q) => q.who.name === S.who.name)) (w.rivals ??= []).push({ who: S.who, troop: S.troop, side: S.side, met: 0, kills: 1, day: w.day, seen: w.day - 9 }); if (!w.came.who) comeFrom(w, 'brother', () => undefined); }
  else { w.you = null; comeFrom(w, 'slave', () => undefined); } w.slain = undefined; return [...HEIRS[how].then];
}
