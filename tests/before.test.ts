import assert from 'node:assert/strict';
import test from 'node:test';
import { altered, offered, SPOTS } from '../src/game/before.ts';
import type { Setup } from '../src/game/battle.ts';
import { WORKS } from '../src/game/lore/before.ts';

const set = (): Setup => ({ ground: 'plain', hour: 'noon', seed: 1, you: { id: 'argive', side: 0 }, a: [{ troop: 'argive', n: 50, lane: 0 }], t: [{ troop: 'trojan', n: 50, lane: 0 }], title: '', rear: [1, 1] }) as unknown as Setup;
test('two things can be done before each day, the same however often one asks', () => { const seen = new Set<string>(); for (let day = 1; day < 40; day++) { const l = offered({ seed: 5, day }, 'wood').map((w) => w.id); assert.equal(new Set(l).size, 2); assert.deepEqual(l, offered({ seed: 5, day }, 'wood').map((w) => w.id)); for (const k of l) seen.add(k); } assert.equal(seen.size, WORKS.length); });
test('each has its places, its words and something to show for it', () => { for (const w of WORKS) { assert.ok(SPOTS[w.id] > 0, w.id); for (const t of [w.name, w.note, w.title, w.open, w.todo, w.why, w.mark, w.act, w.home, w.homeWhy, w.caught, ...w.ends, w.comes]) assert.ok(t && !/['"]/.test(t), t); assert.equal(w.ends.length, 3); if (w.id !== 'straps' && w.id !== 'stakes') assert.notDeepEqual(altered(set(), { day: 1, e: 'wood', id: w.id, k: 1, loud: false }, 0), set(), w.id); } });
test('being seen with nothing done makes it worse', () => { const s = altered(set(), { day: 1, e: 'wood', id: 'fires', k: 0, loud: true }, 0); assert.ok(s.t[0].n > 50); assert.equal(s.a[0].n, 50); });
