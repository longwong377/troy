import assert from 'node:assert/strict';
import test from 'node:test';
import { blown } from '../src/game/storm.ts';
import { MATTERS } from '../src/game/matters.ts';
import { motiveOf, went } from '../src/game/motives.ts';
import { dead } from '../src/game/fallen.ts';
import { MATTER, WENT } from '../src/game/lore/matters.ts';
import { STORM } from '../src/game/lore/storm.ts';
import type { WarState } from '../src/game/longwar.ts';

const sea = () => ({ road: 'home' as const, seen: ['load'], crew: 6, grace: 0, marks: ['heavy'] }), R = (o: object) => ({ lost: [] as string[], held: 0, loads: 0, sunk: false, drowned: false, ...o });
test('a storm that was held through costs whoever was lost, and nothing else', () => {
  let s: ReturnType<typeof sea> & { end?: string } = sea(); let t = blown(s, R({ loads: 3, held: 2 })); assert.equal(s.crew, 6); assert.equal(s.grace, 3); assert.deepEqual(s.marks, []); assert.match(t, /came through.*three times/); s = sea(); t = blown(s, R({ lost: ['A', 'B'], sunk: true })); assert.equal(s.crew, 1); assert.ok(s.marks.includes('wreck')); assert.match(t, /A and B are dead, lost in the storm/); s = sea(); blown(s, R({ drowned: true })); assert.equal(s.crew, 0); assert.ok(s.seen.includes('storm'));
});
test('everything that one can go along to belongs to something', () => {
  for (const id of Object.keys(MATTERS)) { const [m, i] = id.split(':'); assert.ok(motiveOf(m)?.ways[Number(i)], id); assert.ok(MATTERS[id].objectives.length); for (const k of [0, 1, 2] as const) { const w = { side: motiveOf(m)!.side, day: 5, hp: 1, glory: 0, spared: 0, boons: [], s: { heartA: 5, heartT: 5, ground: 0, wall: 5, bread: 5, timber: 5, alliesT: 3 } } as unknown as WarState; assert.equal(went(w, m, Number(i), { k, line: 'x' }), 'x'); assert.equal(went(w, m, Number(i), null), WENT.lost); } }
});
test('and the words are clean', () => { const all: string[] = []; const walk = (o: unknown): void => { if (typeof o === 'string') all.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; walk(MATTER); walk(STORM); for (const t of all) assert.ok(!/['"]|undefined/.test(t), t); });
test('Paris can be let die in the road, and then he is dead', () => { const w = { side: 1, day: 5, hp: 1, glory: 0, spared: 0, boons: [], s: { heartA: 5, heartT: 5, ground: 0, wall: 5, bread: 5, timber: 5, alliesT: 3, alliesA: 3 } } as unknown as WarState; went(w, 'dressing', 0, { k: 2, line: 'x', do: 'fall:paris T-0.2 A+0.3' }); assert.ok(dead(w, 'paris')); assert.equal(w.s.heartT, 4.8); });
