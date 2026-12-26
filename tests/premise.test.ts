import assert from 'node:assert/strict';
import test from 'node:test';
import { PREMISES } from '../src/game/lore/premise.ts';
import { actText, begin, goesOn, openTo, premised } from '../src/game/premise.ts';
import { ended } from '../src/game/longwar.ts';
import { dead } from '../src/game/fallen.ts';
import type { WarState } from '../src/game/longwar.ts';
import type { Setup } from '../src/game/battle.ts';
const war = (side: number, id: string) => ({ v: 2, side, id, seed: 5, day: 1, facts: {}, flags: [], fates: [], gifts: [], boons: [], burdens: [], s: { wall: 9, bread: 7, ships: 9, heartA: 7, heartT: 7, timber: 2, ground: 0, alliesA: 0, alliesT: 0 } }) as unknown as WarState;
test('every way that the war can begin leaves something to fight for, on both sides', () => {
  assert.ok(PREMISES.length >= 8); for (const q of PREMISES) for (const side of [0, 1]) {
    const w = war(side, side ? 'trojan' : 'argive'); begin(w, q.id); assert.equal(w.premise, q.id); for (const h of q.dead ?? []) assert.ok(dead(w, h)); assert.ok(!ended(w), q.id); for (const v of Object.values(w.s)) assert.ok(v >= 0 && v <= 10);
    if (q.id !== 'poem') assert.ok(q.open[side].split(' ').length > 25); assert.ok(!/["']/.test(q.open[side] + q.line)); for (let d = 1; d < 60; d++) { w.day = d; goesOn(w); } for (const k of ['wall', 'bread', 'ships', 'heartA', 'heartT'] as const) assert.ok(w.s[k] > 0, `${q.id} ends by itself: ${k}`); for (const n of [1, 2, 3]) { const A = actText(w, n); assert.ok(A.name); if (q.dead?.length && n === 2) assert.ok(q.act2); }
    const S = { mood: [{}, {}], a: [{ n: 40 }], t: [{ n: 40 }] } as unknown as Setup; premised(S, w); assert.ok(S.a[0].n >= 25 && S.t[0].n <= 60);
  }
});
test('nobody sets out as a man who is dead', () => { assert.ok(!openTo('achilles').some((q) => q.id === 'achilles')); const w = war(0, 'achilles'); begin(w, 'achilles'); assert.equal(w.premise, 'poem'); assert.ok(!dead(w, 'achilles')); });
