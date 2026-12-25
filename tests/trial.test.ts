import test from 'node:test'; import assert from 'node:assert/strict'; import { said, sum } from '../src/game/trial.ts';
test('the speed test counts frames honestly', () => {
  const ms = Array.from({ length: 200 }, (_, i) => (i === 7 || i === 90 ? 50 : 10)), s = sum('x', ms); assert.equal(s.frames, 200); assert.ok(Math.abs(s.fps - 200000 / 2080) < 0.01); assert.equal(s.low, 20); assert.equal(s.worst, 50); assert.equal(sum('none', []).fps, 0);
  assert.match(said({ machine: 'm', size: '1 by 1', quality: 'High', men: 3, shots: [s], capped: true }), /96 frames a second, slowest hundredth 20/);
});
