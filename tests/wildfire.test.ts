import assert from 'node:assert/strict';
import { test } from 'node:test';
import { burning, house, spread, warmth } from '../src/game/wildfire.ts';

const row = (n: number, gap: number) => Array.from({ length: n }, (_, i) => house(i * gap, 0));
const run = (H: ReturnType<typeof row>, secs: number, wx: number, wz = 0) => { const at: number[] = []; for (let t = 0; t < secs; t += 0.1) for (const i of spread(H, 0.1, wx, wz).caught) at[i] = t; return at; };

test('one house takes the row with it, one after another, sooner down the wind than up it', () => {
  const H = row(5, 11); H[2].lit = 0; const at = run(H, 200, 1); assert.ok(at[3] < at[4] && at[1] < at[0], String(at)); assert.ok(at[3] < at[1], String(at)); assert.ok(at[3] > 10, 'nobody has time to do anything: ' + at[3]);
});
test('a gap stops it, and so does water', () => {
  const far = row(3, 30); far[0].lit = 0; assert.equal(run(far, 300, 1).filter((v) => v !== undefined).length, 0);
  const wet = row(2, 11); wet[0].lit = 0; for (let t = 0; t < 300; t += 0.1) { if (wet[1].heat > 0.6) { wet[1].heat = 0; wet[1].wet = 45; } spread(wet, 0.1, 1, 0); } assert.equal(wet[1].lit, -1); assert.ok(wet[0].down && !burning(wet[0]));
});
test('what has fallen in warms less', () => { const a = house(0, 0), c = house(10, 0); a.lit = 20; const hot = warmth(a, c, 1, 0); a.down = true; assert.ok(warmth(a, c, 1, 0) < hot / 2); });
