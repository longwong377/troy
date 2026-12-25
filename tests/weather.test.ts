// Weather that only changes the picture is wallpaper: here is what it does to a fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { War } from '../src/combat/war.ts';

test('a low sun blinds only the man who looks into it', () => {
  const air = { wx: 0, wz: 0, wet: 0, see: 1, sx: 1, sz: 0, glare: 1 }, dazzle = War.prototype.dazzle.bind({ air } as unknown as War);
  assert.ok(dazzle({ x: 0, z: 0 }, { x: 2, z: 0 }) > 0.95); assert.equal(dazzle({ x: 2, z: 0 }, { x: 0, z: 0 }), 0); assert.equal(dazzle({ x: 0, z: 0 }, { x: 0, z: 2 }), 0);
  air.glare = 0; assert.equal(dazzle({ x: 0, z: 0 }, { x: 2, z: 0 }), 0);
});
