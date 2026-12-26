import assert from 'node:assert/strict';
import test from 'node:test';
import type { WarState } from '../src/game/longwar.ts';
import { MOTIVES } from '../src/game/lore/motives.ts';
import { left } from '../src/game/fallen.ts';
import { answer, overThere, stir, unasked, work } from '../src/game/motives.ts';
const war = (o: Partial<WarState> = {}) => ({ side: 0, id: 'argive', seed: 4, day: 5, spared: 0, glory: 0, hp: 0.8, boons: [], facts: { glaucus: 'friends' }, band: { men: [{ trust: 4 }] }, s: { wall: 7, bread: 7, ships: 7, heartA: 5, heartT: 5, timber: 3, ground: 0, alliesA: 0, alliesT: 2 }, ...o }) as unknown as WarState;
test('everything that a great one wants can be said, and does something', () => { for (const m of MOTIVES) { assert.ok(m.alone[0] && m.alone[1] && m.ways.length >= 2, m.id); for (const d of [m.does, ...m.ways.map((x) => x.do)]) { const w = war(), was = JSON.stringify(w); work(w, d); assert.notEqual(JSON.stringify(w), was, m.id + ' ' + d); assert.ok(Object.values(w.s).every((v) => Number.isFinite(v))); } for (const t of [m.title, m.text, ...m.alone, ...m.ways.flatMap((x) => [x.say, x.note, x.then])]) assert.ok(!/['"]/.test(t), t); } });
test('each comes up once, and not every night; and what nobody answers is done anyway', () => {
  for (const side of [0, 1]) { const w = war({ side }), seen: string[] = [], days: number[] = []; for (w.day = 1; w.day < 80; w.day++) { const m = stir(w); if (!m) continue; assert.equal(m.side, side); assert.equal(stir(w), m); if (!seen.includes(m.id)) { seen.push(m.id); days.push(w.day); } if (w.day % 2) assert.ok(answer(w, 0)); else assert.equal(unasked(w).length, 1); assert.equal(w.matter, undefined); } assert.equal(seen.length, MOTIVES.filter((m) => m.side === side).length); assert.ok(days.every((d, i) => !i || d - days[i - 1] >= 3)); }
  const w = war(); work(w, 'laid:ajax:3'); assert.deepEqual(left(w, ['ajax']), []); w.day += 4; assert.deepEqual(left(w, ['ajax']), ['ajax']); let n = 0; for (w.day = 3; w.day < 60; w.day++) n += overThere(w).length; assert.ok(n > 3);
});
