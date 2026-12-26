import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fateOf } from '../src/game/lore/fates.ts';
import { LABEL } from '../src/game/input.ts';
import { HOW, mastered, markOf, TAUGHT, TRIALS } from '../src/game/lore/masters.ts';
import { HEROES, type HeroId } from '../src/game/lore/names.ts';
import { WEAPONS, SHIELDS } from '../src/combat/arms.ts';

test('every hero has three trials that can be read, and teaches something that exists', () => {
  const all = Object.keys(HEROES) as HeroId[]; assert.equal(TRIALS.length, 39);
  for (const h of all) { const l = TRIALS.filter((t) => t.foe === h); assert.deepEqual(l.map((t) => t.n), [1, 2, 3], h); assert.ok(fateOf(TAUGHT[h].fate), TAUGHT[h].fate); }
  for (const t of TRIALS) { assert.ok(t.need.length && t.need.every(([, n]) => n > 0), t.id); assert.ok(t.gold < t.silver && t.k > 0, t.id); for (const a of [t.you, t.his]) { const [w, s, p] = a.split('+'); assert.ok(w in WEAPONS, `${t.id} ${w}`); if (s && s !== '-') assert.ok(s in SHIELDS, `${t.id} ${s}`); if (p && p !== '-') assert.ok(p in WEAPONS, `${t.id} ${p}`); } const lim = t.ban.find(([k]) => k === 'time'); if (lim) assert.ok(lim[1] > t.silver, t.id); const s = t.need.find(([k]) => k === 'stand'); if (s) assert.ok(t.gold > s[1], t.id); }
});
test('marks go by the clock, and a master is done with when all three are', () => {
  const t = TRIALS[0]; assert.equal(markOf(t, undefined), 0); assert.equal(markOf(t, 999), 1); assert.equal(markOf(t, t.silver), 2); assert.equal(markOf(t, 1), 3);
  assert.deepEqual(mastered({ ajax_1: 9, ajax_2: 9 }), []); assert.deepEqual(mastered({ ajax_1: 9, ajax_2: 9, ajax_3: 9 }), ['ajax']);
});

test('whatever is asked for is explained, unless it says enough by itself', () => {
  const plain = new Set(['hit', 'thrust', 'body', 'flow', 'stand', 'beat']); for (const t of TRIALS) for (const [k] of t.need) assert.ok(HOW[k] || plain.has(k), `${t.id}: ${k}`); for (const h of Object.values(HOW)) for (const [, a] of h.matchAll(/\{(\w+)\}/g)) assert.ok(a in LABEL, a);
});
