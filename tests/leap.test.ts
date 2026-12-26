// A leap is the whole man coming down behind an edge: it has to arrive, and it has to weigh something.
import test from 'node:test'; import assert from 'node:assert/strict';
import { bench, man } from '../tools/sim.ts'; import { ST } from '../src/combat/fighter.ts'; import { rnd } from '../src/core/math.ts';
const { W } = bench(), C = W as any, was = C.contact.bind(W); let hits: number[] = []; C.contact = (...a: any[]) => { hits.push(Math.hypot(a[6], a[7], a[8])); was(...a); };
const clear = () => { for (const f of [...W.men, ...W.fallen]) W.remove(f); W.player = null; W.habit.n = 0; };
for (const arms of ['xiphos+aspis', 'labrys', 'dory+aspis', 'maul']) test(`leaping with ${arms}`, () => {
  for (const d of [2.4, 3.6, 4.8, 6]) { let n = 0; for (let k = 0; k < 6; k++) { clear(); rnd.s = 5 + k * 31; hits = []; const p = man(W, arms, 0, 0, 0, 0), q = man(W, 'xiphos+aspis', 1, 0, d, Math.PI); p.brain = q.brain = null; p.target = q; for (let i = 0; i < 8; i++) W.update(1 / 60); p.vz = 4.5; (p as any).leap(W); for (let i = 0; i < 70; i++) W.update(1 / 60); if (hits.length) { n++; assert.ok(hits[0] > 3, `${d} m: ${hits[0].toFixed(1)} m/s`); } } assert.ok(n >= 5, `${arms} at ${d} m: ${n} of 6`); }
});
test('one press before the end of a blow is no fault, and two are; and what is counted against him is what he struck', () => {
  clear(); const p = man(W, 'xiphos+aspis', 0, 0, 0, 0); p.brain = null; p.player = true; W.player = p; const run = (presses: number[]) => { p.st = p.stMax; for (let i = 0; i < 90; i++) W.update(1 / 60); p.ragged = 0; p.st = p.stMax; (p as any).begin(W, 'slash', 1, -0.3); while (p.s !== ST.strike) W.update(1 / 60); let k = 0; while (p.s === ST.strike) { if (k < presses.length && p.u > presses[k]) { p.i.atk = 'slash'; p.i.dx = -1; p.i.dy = -0.3; k++; } W.update(1 / 60); p.i.atk = null; } for (let i = 0; i < 60 && p.s !== ST.wind; i++) W.update(1 / 60); return p.ragged; };
  assert.equal(run([0.6]), 0); assert.equal(run([0.1, 0.5]), 1);
  W.habit.n = 0; const dirs = [[1, 0], [0, -1], [-1, 0], [0.7, 0.7]]; for (let j = 0; j < 8; j++) { for (let i = 0; i < 60; i++) W.update(1 / 60); p.st = p.stMax; p['queued'] = null; (p as any).begin(W, 'slash', 1, -0.3); W.update(1 / 60); p.i.turn = 'slash'; [p.i.dx, p.i.dy] = dirs[j % 4]; W.update(1 / 60); p.i.turn = null; for (let i = 0; i < 60; i++) W.update(1 / 60); } assert.ok(W.habit.n <= 1, String(W.habit.n));
});
