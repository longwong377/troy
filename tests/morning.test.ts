import assert from 'node:assert/strict';
import { test } from 'node:test';
import { morning, nameOf, numberOf, seedOf, tally } from '../src/game/morning.ts';

test('a morning has a name, and the name finds it again', () => { for (const n of [0, 1, 49, 50, 6249999, 123456]) assert.equal(numberOf(nameOf(n)), n); assert.equal(numberOf('Hector'), null); assert.equal(numberOf('  kARE lodu '), numberOf('Karelodu')); });
test('it is the same for everybody, and different tomorrow', () => { const a = seedOf('2026-12-25'), b = seedOf('2026-12-26'); assert.notEqual(a, b); assert.deepEqual(morning(a), morning(a)); const kinds = new Set<string>(); for (let i = 0; i < 60; i++) { const q = morning(seedOf(`2027-01-${i}`)); kinds.add(`${q.side}${q.ground}`); assert.equal(q.fates.length, 2); assert.ok(q.gift && q.who.name); } assert.ok(kinds.size > 9); });
test('harder counts for more', () => { assert.ok(tally(100, true, true, 4) > tally(100, true, true, 1)); });
