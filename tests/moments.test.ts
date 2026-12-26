import assert from 'node:assert/strict';
import test from 'node:test';
import { Rng } from '../src/core/math.ts';
import type { Setup } from '../src/game/battle.ts';
import { dead } from '../src/game/fallen.ts';
import { greatOf, type WarState } from '../src/game/longwar.ts';
import { MOMENT_DAYS, OUTCOMES } from '../src/game/lore/moments.ts';
import { council, ENGAGEMENTS, GREAT_DAYS } from '../src/game/lore/war.ts';
import { alone, heard, momentOf, MOMENTS, settleMoment, shape, wayOf } from '../src/game/moments.ts';
import { timberFor } from '../src/game/momentkit.ts';

const war = (o: Partial<WarState> = {}) => ({ v: 2, side: 0, id: 'argive', day: 5, since: 1, act: 1, seed: 7, flags: [], fates: [], gifts: [], avoid: [], times: {}, spared: 0, s: { wall: 7, bread: 7, ships: 7, heartA: 6, heartT: 6, timber: 3, ground: 0, alliesA: 0, alliesT: 0 }, ...o }) as unknown as WarState;
test('every moment has a day, and every way that it can go has words for both sides and does something', () => {
  for (const e of [...ENGAGEMENTS, ...GREAT_DAYS]) assert.ok(!MOMENTS.some((m) => m.id === e.id), `${e.id} is two days`);
  assert.deepEqual(MOMENTS.map((m) => m.id).sort(), MOMENT_DAYS.map((e) => e.id).sort());
  for (const m of MOMENTS) { const ways = Object.keys(OUTCOMES[m.id]).sort(); assert.deepEqual(Object.keys(m.does).sort(), ways, m.id); assert.ok(ways.length >= 2); for (const w of [...m.ends.flat(), ...m.alone.map((q) => q[0])]) assert.ok(ways.includes(w), `${m.id} ${w}`); for (const [k] of m.alone) for (const s of [0, 1]) assert.ok(OUTCOMES[m.id][k].without[s], `${m.id} ${k} happened without you, and nobody can say so`); for (const w of ways) assert.ok(OUTCOMES[m.id][w].name && OUTCOMES[m.id][w].means); }
});
test('a way that only one side can bring about is told to that side', () => { const only: Record<string, number> = { 'surrounded/taken': 1, 'ring/caught': 0, 'rhesus/slaughter': 0, 'luck/copy': 0, 'town/fed': 0, 'sickness/mercy': 1, 'queen/spared': 0, 'gateside/pushed': 0, 'gateside/back': 0, 'gateside/said': 1, 'gateside/cut': 1 }; for (const [id, l] of Object.entries(OUTCOMES)) for (const [k, o] of Object.entries(l)) for (const s of [0, 1]) if (only[`${id}/${k}`] === undefined || only[`${id}/${k}`] === s) assert.ok(o.after[s], `${id} ${k} ${s}`); });
test('each comes on one day, and not again; and the council says so', () => {
  for (const act of [1, 2, 3]) { const w = war({ act, since: 20 * act + 1 }), seen: string[] = []; for (let d = 1; d <= 14; d++) { w.day = 20 * act + d; const id = greatOf(w); if (!id || !momentOf(id)) continue; assert.ok(!seen.includes(id)); assert.equal(momentOf(id)!.act, act); for (const side of ['achaean', 'trojan'] as const) assert.ok(council({ side, day: w.day, great: id }, new Rng(3), []).offers.some((o) => o.engagement.id === id)); seen.push(id); settleMoment(w, id, alone(w, id, new Rng(d)), false); const again = greatOf(w); assert.ok(!again || !momentOf(again), 'two in one day'); } assert.ok(seen.length >= 2, `${act}: ${seen}`); }
});
test('what happened stays happened', () => {
  const w = war({ act: 3 }); settleMoment(w, 'gates', 'dragged', true); assert.ok(dead(w, 'hector')); const v = war({ act: 3 }); settleMoment(v, 'gates', 'inside', true); assert.ok(!dead(v, 'hector')); const o = war(); assert.equal(timberFor(o), 7.5); settleMoment(o, 'surrounded', 'dead', true); assert.ok(timberFor(o) > 8); settleMoment(o, 'troilus', 'twenty', true); assert.ok(timberFor(o) <= 9.6); assert.equal(heard(o).length, 2);
  for (const m of MOMENTS) for (const k of Object.keys(m.does)) for (const side of [0, 1]) { const q = war({ side }); settleMoment(q, m.id, k, true); for (const [k2, n] of Object.entries(q.s)) assert.ok(Number.isFinite(n) && n >= (k2 === 'ground' ? -3 : 0) && n <= (k2 === 'ground' ? 3 : 10), `${m.id} ${k}`); }
  const h = war({ facts: { impostor: 'back' } }), S = { mood: [{}, {}], heroes: [['achilles', 'ajax'], []], a: [], t: [] } as unknown as Setup; shape(S, h); assert.deepEqual(S.heroes![0], ['ajax']);
});
test('if nothing says otherwise it goes with whoever won the day', () => { for (const m of MOMENTS) for (const s of [0, 1]) { assert.notEqual(wayOf(m.id, s, null, true), wayOf(m.id, s, null, false)); assert.equal(wayOf(m.id, s, 'x', true), 'x'); } });
