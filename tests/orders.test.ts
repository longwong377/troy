// What an order is worth: the fields the captains look at, and nothing else of the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Army, type Band } from '../src/ai/army.ts';

function scene() {
  const mk = (side: number) => ({ id: side, side, lane: 0, bow: false, state: 'melee', s: side ? 1 : -1, alive: 40, n0: 40, files: 10, morale: 0.8, q: 1, spent: 0, waver: 0, ord: null }) as unknown as Band, a = mk(0), t = mk(1), L = { phase: 'clash', front: 0, t: 0, T: 30, l: 0, press: 0 }; let fell = 0; const how: string[] = [];
  const A = Object.create(Army.prototype) as Army; Object.assign(A, { bands: [a, t], lanes: [L], C: { runs: [] }, rng: { next: () => 0.5 }, onOrder: null, onPhase: null, onTurn: (_b: Band, _f: Band, h: string) => how.push(h), fallOne: () => { fell++; } }); return { A, a, t, L, how, fell: () => fell };
}
test('a wall breaks a push that is still coming, and not one long past', () => {
  const s = scene(); s.A.command(0, 1, 'push'); s.A.command(0, 0, 'wall'); assert.deepEqual(s.how, ['broken']); assert.equal(s.t.ord, null); assert.ok(s.t.morale < 0.75 && s.a.morale > 0.8 && s.t.spent > 0 && s.fell() > 0);
  const q = scene(); q.A.command(0, 1, 'push'); q.t.ord!.t = 2; q.A.command(0, 0, 'wall'); assert.deepEqual(q.how, []);
});
test('stepping back from a push leaves them blown, and a push then tells', () => {
  const s = scene(); s.A.command(0, 1, 'push'); s.A.command(0, 0, 'back'); assert.ok(s.t.spent > 10); s.L.phase = 'clash'; const m = s.t.morale; s.A.command(0, 0, 'push'); assert.deepEqual(s.how, ['overrun', 'blown']); assert.ok(s.t.morale < m);
});
test('pushing onto a set wall costs the one who does it', () => { const s = scene(); s.A.command(0, 1, 'wall'); s.A.command(0, 0, 'push'); assert.deepEqual(s.how, ['spiked']); assert.ok(s.a.morale < 0.8 && s.t.morale === 0.8); });
