import assert from 'node:assert/strict';
import test from 'node:test';
import type { Setup } from '../src/game/battle.ts';
import type { Deed, Person } from '../src/game/deeds.ts';
import { afterRope, dreaded, graveOf, headAsk, headOf, keepHead, moreWays, sell, snagOf, wears } from '../src/game/justice.ts';
import type { WarState } from '../src/game/longwar.ts';
import { AXE, HEAD } from '../src/game/lore/justice.ts';
import { verdict } from '../src/game/verdict.ts';
import type { Tale } from '../src/game/steel.ts';

const he = { name: 'Lykon', parent: 'Dares', town: 'Percote', side: 'trojan', people: 'Trojan', weapon: 'spear' } as unknown as Person;
const war = (o: Partial<WarState> = {}) => ({ v: 2, side: 0, id: 'argive', day: 5, seed: 7, spared: 0, glory: 100, hp: 1, held: he, s: { wall: 7, bread: 6, ships: 7, heartA: 6, heartT: 6, timber: 3, ground: 0, alliesA: 0, alliesT: 0 }, band: { men: [{ who: he, habit: 'linen', trust: 5, hp: 1 }, { who: he, habit: 'angry', trust: 5, hp: 1 }], lost: [] }, ...o }) as unknown as WarState;
test('there is only a grave to take him to if somebody is in it', () => { assert.ok(!moreWays(war()).some((x) => x.id === 'grave')); const w = war({ fell: [{ id: 'patroclus', side: 0, day: 3 }] as never }); assert.equal(graveOf(w)?.great, true); assert.ok(moreWays(w).find((x) => x.id === 'grave')!.say.includes('Patroclus')); });
test('every end of the rope is told, and the gentle ones mind', () => {
  for (const fate of ['killed', 'freed', 'slain', 'got', 'hurt'] as const) { const w = war({ axe: { fate, killed: fate === 'killed' || fate === 'slain' ? 1 : 0, freed: fate === 'freed' || fate === 'got' ? 1 : 0 } }), l = afterRope(w); assert.equal(l.length, 1); assert.ok(l[0] && !l[0].includes('{')); assert.equal(w.held, undefined); if (fate === 'killed') { assert.ok(w.dread! > 0 && w.band!.men[0].trust < 5 && w.spared < 0); } if (fate === 'freed') assert.ok(w.spared > 0 && !w.dread); }
  assert.deepEqual(afterRope(war()), []); const s = new Set(Array.from({ length: 90 }, (_, i) => snagOf(war({ seed: i })))); assert.equal(s.size, 4); assert.ok(sell(war()).length > 20); assert.ok(AXE.crowd.every((l) => l.length > 3));
});
test('a head is asked about once in a day, and fear wears off', () => {
  const D = [{ kind: 'kill', who: he }, { kind: 'duel_won', who: he }] as unknown as Deed[], w = war(); assert.equal(headOf(w, D)?.name, 'Lykon'); assert.equal(headOf(w, D.slice(0, 1)), null); assert.equal(headAsk(w, he).ways.length, HEAD.ways.length);
  for (const x of HEAD.ways) { const q = war(); assert.ok(keepHead(q, he, x.id).length > 20); assert.equal(headOf(q, D), null); for (const v of Object.values(q.s)) assert.ok(v >= 0 && v <= 10); } keepHead(w, he, 'stake'); const S = dreaded({ captains: [1, 1] } as unknown as Setup, w); assert.ok(S.mood![1].morale! < 0 && S.mood![1].skill! > 0); for (let i = 0; i < 20; i++) wears(w); assert.equal(w.dread, undefined);
});
test('what he does with a sword in the camp comes home with him', () => {
  const t = (o: Partial<Tale>): Tale => ({ side: 0, killed: [], robbed: [], spared: [], taken: [], watch: 0, roles: [], seenBy: 0, drew: true, end: null, ...o }) as Tale, w = war({ held: undefined }), v = verdict(w, t({ killed: [he], roles: ['high_king'], seenBy: 4 })); assert.ok(v.lines.length >= 2 && !v.died && w.facts!.high_king === 'dead' && w.s.heartA < 6 && w.band!.men[0].trust < 5); const q = war({ held: undefined }); verdict(q, t({ taken: [he] })); assert.equal(q.held?.name, 'Lykon'); assert.ok(verdict(war(), t({ end: 'died' })).died); assert.equal(verdict(war(), t({})).lines.length, 1);
});
