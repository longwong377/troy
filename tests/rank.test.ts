// What glory gets a man, and what the ones who are after him do between two meetings.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Rng } from '../src/core/math.ts';
import type { WarState } from '../src/game/longwar.ts';
import { STEPS, WOUNDS } from '../src/game/lore/rank.ts';
import { about, foes, mark, overnight } from '../src/game/nemesis.ts';
import { earn, handOn, heardOut, rankLine, rankOf } from '../src/game/rank.ts';
import type { Rival } from '../src/game/saga.ts';

const war = (o: Partial<WarState> = {}) => ({ v: 2, side: 0, id: 'argive', day: 9, ...o }) as unknown as WarState;
const rival = (name: string, o: Partial<Rival> = {}): Rival => ({ who: { name, parent: 'Teuthras', town: 'Zeleia', side: 'trojan', people: 'Trojan', weapon: 'xiphos', shield: null } as never, troop: 'trojan', side: 1, met: 0, kills: 1, day: 3, seen: 3, ...o });
test('glory makes something of him, and says so once', () => { const w = war(); assert.equal(rankOf(w), 0); assert.equal(earn(w, 100).length, 0); assert.equal(earn(w, STEPS[2].at).length, 2); assert.equal(rankOf(w), 2); assert.equal(earn(w, 1).length, 0); assert.match(rankLine(w).next, /^\d+ glory to reach member of the kings’ council\.$/); });
test('the next man gets less than half of it', () => { const w = war({ renown: 3300 }); assert.ok(heardOut(w)); assert.equal(handOn(w).length, 1); assert.ok(rankOf(w) < 3 && !heardOut(w)); });
test('a king is listened to, and nobody twice in three days', () => { const w = war({ id: 'hector', side: 1 }); assert.ok(heardOut(w)); w.spoke = 8; assert.ok(!heardOut(w)); w.day = 11; assert.ok(heardOut(w)); });
test('they rise, quarrel, and kill each other, one thing in a night', () => {
  let rose = 0, fewer = 0; for (let k = 0; k < 30; k++) { const w = war({ rivals: ['Asius', 'Adrastus', 'Polydamas', 'Thymbraeus'].map((n) => rival(n)) }), r = new Rng(k + 1); for (let i = 0; i < 25; i++) assert.ok(overnight(w, r).length < 2); rose += foes(w).filter((q) => q.rank).length; if (foes(w).length < 4) fewer++; assert.ok(foes(w).length >= 1); for (const q of foes(w)) assert.ok((q.rank ?? 0) <= 3); } assert.ok(rose > 30); assert.ok(fewer > 5);
});
test('what you did to him stays done, and only the first time', () => { const q = rival('Asius'), f = (hp: number, limb: number[]) => ({ hp, hpMax: 100, limb: new Float32Array(limb) }), r = new Rng(2); mark(q, f(90, [1, 1, 1, 1, 1, 1]), r); assert.equal(q.wound, undefined); mark(q, f(40, [1, 1, 0.3, 1, 1, 1]), r); assert.equal(q.wound, 'arm'); mark(q, f(40, [1, 1, 1, 1, 0.2, 1]), r); assert.equal(q.wound, 'arm'); q.wears = 'Kreon'; q.rank = 2; const t = about(q); assert.match(t, /the Crooked of Zeleia, captain/); assert.match(t, /Kreon’s helmet/); assert.ok(WOUNDS.face); });
