import assert from 'node:assert/strict';
import test from 'node:test';
import { GROUNDS } from '../src/game/battle.ts';
import { GREAT } from '../src/game/greatdays.ts';
import { greatOf, type WarState } from '../src/game/longwar.ts';
import { council, dayReport, engagementOf, GREAT_DAYS } from '../src/game/lore/war.ts';
import { HOUR_DAYS, MOMENT_DAYS } from '../src/game/lore/moments.ts';
import { momentOf } from '../src/game/moments.ts';
import { Rng } from '../src/core/math.ts';

const war = (o: Partial<WarState>) => ({ v: 2, side: 0, id: 'argive', day: 1, seed: 7, flags: [], fates: [], gifts: [], avoid: [], times: {}, ...o }) as unknown as WarState;
test('every day that comes once has its words, its ground, its hour and its work', () => { assert.deepEqual([...GREAT_DAYS, ...MOMENT_DAYS, ...HOUR_DAYS].map((e) => e.id).sort(), Object.keys(GREAT).sort()); for (const e of [...GREAT_DAYS, ...MOMENT_DAYS, ...HOUR_DAYS]) { assert.equal(engagementOf(e.id), e); assert.ok(GREAT[e.id].ground ?? GROUNDS[e.ground], e.id); assert.ok(e.hours.length, e.id); assert.equal(typeof GREAT[e.id].tasks, 'function'); } });
test('each comes once, two to a part and three to the first, and none is asked for twice', () => {
  for (let seed = 1; seed < 40; seed++) { const seen: string[] = [], times: Record<string, number> = {}; for (const act of [1, 2, 3]) { const mine: string[] = []; for (let day = 1; day <= 12; day++) { const id = greatOf(war({ act, since: 20 * act + 1, day: 20 * act + day, seed, times } as Partial<WarState>)); if (!id || momentOf(id)) continue; assert.equal((day - 3) % 4, 0); assert.ok(!seen.includes(id), id); seen.push(id); mine.push(id); times[id] = 1; } assert.equal(mine.length, act === 1 ? 3 : 2, `part ${act}: ${mine}`); } assert.equal(seen.length, 7); }
  assert.ok(greatOf(war({ day: 3, fates: ['kings_quarrel'] })), 'a quarrel leaves fewer things to choose from, and doesn’t hide the days that come once');
});
test('on such a day the council offers it, and says so', () => { for (const side of ['achaean', 'trojan'] as const) for (const e of GREAT_DAYS) { const r = new Rng(5), C = council({ side, day: 3, great: e.id }, r, []); assert.ok(C.offers.some((o) => o.engagement.id === e.id), e.id); assert.ok(dayReport({ side, day: 3, great: e.id }, r).length > 20); } });
