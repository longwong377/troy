import assert from 'node:assert/strict';
import test from 'node:test';
import type { Setup } from '../src/game/battle.ts';
import { lay, type Mark, remembered, reminded } from '../src/game/land.ts';
import type { WarState } from '../src/game/longwar.ts';
import { LAND } from '../src/game/lore/land.ts';

const mark = (k: Mark['k'], day: number, side = 0, o: Partial<Mark> = {}): Mark => ({ k, x: 0, z: 0, yaw: 0, day, side, left: 6, ...o });
test('a place keeps one post, and only so many graves', () => { const w = { side: 0 } as WarState; lay(w, 'plain', mark('post', 1, 0)); lay(w, 'plain', mark('post', 2, 1)); assert.deepEqual(w.land!.plain.map((m) => m.side), [1]); for (let i = 0; i < 9; i++) lay(w, 'plain', mark('grave', i, 0, { who: 'Man' + i })); const g = w.land!.plain.filter((m) => m.k === 'grave'); assert.equal(g.length, 5); assert.equal(g[0].who, 'Man4'); });
test('it is said beforehand, and whose post it is counts', () => { const w = { side: 0 } as WarState; lay(w, 'plain', mark('post', 3, 1)); lay(w, 'plain', mark('grave', 4, 0, { who: 'Croesmus' })); const l = remembered(w, 'plain'); assert.equal(l.length, 2); assert.ok(l[1].includes('Croesmus')); for (const t of l) assert.ok(!/[{}]/.test(t)); assert.equal(remembered(w, 'gate').length, 0); const S = reminded({ ground: 'plain' } as Setup, w); assert.ok(S.mood![1].morale! > 0); assert.equal(S.mood![0].morale, undefined); });
test('the words are clean', () => { for (const t of Object.values(LAND).flat()) assert.ok(t && !/['"]/.test(t), t); });
