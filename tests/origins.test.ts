import assert from 'node:assert/strict';
import test from 'node:test';
import type { Deed } from '../src/game/deeds.ts';
import type { WarState } from '../src/game/longwar.ts';
import { ORIGINS } from '../src/game/lore/origins.ts';
import { comeFrom, courted, cross, endOf, reckonCame, standingOf } from '../src/game/origins.ts';

const war = (o: Partial<WarState> = {}) => ({ v: 2, side: 0, id: 'argive', day: 1, act: 1, since: 1, seed: 7, spared: 0, glory: 0, hp: 1, you: null, kit: null, fates: [], gifts: [], boons: [], times: {}, s: { wall: 9, bread: 7, ships: 9, heartA: 7, heartT: 7, timber: 2, ground: 0, alliesA: 0, alliesT: 0 }, ...o }) as unknown as WarState;
const D = (kind: string, n: number, who?: object) => Array.from({ length: n }, () => ({ kind, who })) as unknown as Deed[];
test('everybody comes from somewhere, wants something, and can have it', () => {
  for (const O of ORIGINS) for (const side of [0, 1]) {
    const w = war({ side }); comeFrom(w, O.id, () => undefined); const q = standingOf(w)!; assert.equal(q.name, O.name); assert.ok(!/[{}]/.test(q.want + q.how)); assert.equal(endOf(w), O.end[1]); w.glory = 2000; const deeds = [...D('duel_won', 30), ...D('spared', 30), ...D('last_stand', 30), ...D('kill', 1, { name: w.came!.who ?? 'x' })], day = { won: true, kills: 40, glory: 9, alive: true }, l: string[] = []; for (let i = 0; i < 9; i++) l.push(...reckonCame(w, deeds, day)); assert.deepEqual(l, [O.got[side]], O.id); assert.equal(endOf(w), O.end[0]); for (const v of Object.values(w.s)) assert.ok(v >= 0 && v <= 10);
  }
  assert.deepEqual(reckonCame(war(), [], { won: true, kills: 9, glory: 9, alive: true }), []);
});
test('a hired man can change sides once in each part, and somebody whom he knew comes looking for him', () => {
  const w = war({ side: 0 }); comeFrom(w, 'hired', () => undefined); assert.ok(!courted(w)); w.act = 2; assert.ok(courted(w)); const old = w.band!.men.map((m) => m.who.name); cross(w); assert.equal(w.side, 1); assert.equal(w.id, 'trojan'); assert.ok(!courted(w)); assert.ok(w.rivals!.some((r) => old.includes(r.who.name) && r.side === 0)); assert.ok(w.band!.men.length); w.act = 3; assert.ok(courted(w));
});
