import assert from 'node:assert/strict';
import test from 'node:test';
import { Rng } from '../src/core/math.ts';
import type { WarState } from '../src/game/longwar.ts';
import { HOMES, STOPS } from '../src/game/lore/voyage.ts';
import { choose, homeOf, nextStop, roadOf, setOut } from '../src/game/voyage.ts';
const war = (o: Partial<WarState>) => ({ side: 0, over: 'horse', seed: 5, spared: 0, facts: {}, ...o }) as unknown as WarState;
test('everybody gets somewhere, and every harbour and every end can be come to', () => {
  const S = new Set<string>(), E = new Set<string>(); let longest = 0; for (const side of [0, 1]) for (const over of ['wall', 'horse', 'hunger', 'burned', 'oars', 'oak']) for (let seed = 1; seed < 160; seed++) {
    const w = war({ side, over, seed, spared: (seed % 14) - 6, dread: seed % 5, heads: seed % 3 ? [] : [{ n: 'x', how: 'stake', day: 1 }], facts: { ...(seed % 4 === 1 ? { queen: 'spared' } : {}), ...(seed % 4 === 2 ? { glaucus: 'friends' } : {}), ...(seed % 4 === 3 ? { troilus: 'caught' } : {}) } } as never), s = setOut(w), r = new Rng(seed * 31 + side); let q = nextStop(w, s), n = 0; while (q) { S.add(q.id); assert.ok(!s.seen.includes(q.id)); choose(s, q, Math.floor(r.next() * q.ways.length)); q = nextStop(w, s); assert.ok(++n < 9); } assert.ok(n >= 1); longest = Math.max(longest, n); E.add(homeOf(s).id);
  } assert.ok(longest >= 5); assert.deepEqual([...S].sort(), STOPS.map((s) => s.id).sort()); assert.deepEqual([...E].sort(), HOMES.map((h) => h.id).filter((h) => h !== 'quiet').sort()); assert.equal(roadOf(war({ over: 'eleventh' })), null); assert.equal(roadOf(war({ over: undefined })), null);
});
test('the words are clean', () => { for (const q of STOPS) for (const t of [q.title, q.text, ...q.ways.flatMap((x) => [x.say, x.note, x.then])]) assert.ok(t && !/['"]/.test(t), t); });
