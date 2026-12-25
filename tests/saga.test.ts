import assert from 'node:assert/strict';
import test from 'node:test';
import { Rng } from '../src/core/math.ts';
import { dawn, ended, nightOf, settle, type WarState } from '../src/game/longwar.ts';
import { gifts, LIVE_FATES, LIVE_GIFTS } from '../src/game/luck.ts';
import { AGAIN, BURDENS, LEGACIES, SPLITS, TURNS } from '../src/game/lore/saga.ts';
import { FATES, GIFTS } from '../src/game/lore/fates.ts';
import { council, ENDINGS, ENGAGEMENTS } from '../src/game/lore/war.ts';
import { actOf, crisis, heritage, pay, take, turnOver } from '../src/game/saga.ts';

const war = (side: number, o: Partial<WarState> = {}) => ({ v: 2, side, id: 'argive', day: 1, act: 1, since: 1, flags: [], spared: 0, run: 0, fates: [], gifts: [], avoid: [], s: { wall: 9, bread: 7, ships: 9, heartA: 7, heartT: 7, timber: 2, ground: 0, alliesA: 0, alliesT: 0 }, ...o }) as unknown as WarState;

test('everything the fates hold out can be taken', () => { for (const f of FATES) assert.ok(LIVE_FATES.has(f.id), f.id); for (const g of GIFTS) assert.ok(LIVE_GIFTS.has(g.id), g.id); assert.equal(gifts(new Rng(3), [], 3).length, 3); });
test('every engagement has something new to say the second time', () => { for (const e of ENGAGEMENTS) assert.equal(AGAIN[e.id]?.length, 4, e.id); });
test('a long war goes through its three parts and ends', () => {
  const ends = new Set<string>(); for (let k = 0; k < 160; k++) { const side = k % 2, r = new Rng(k * 7 + 3), w = war(side), S = side ? 'trojan' : 'achaean'; let over: string | null = null; for (let i = 0; i < 90 && !over; i++) { const o = r.pick(council({ side: S, day: w.day, last: w.last, run: w.run }, r, w.avoid.slice(-4)).offers), won = r.chance([0.4, 0.6, 0.85][k % 3]); settle(w, o.engagement.gain, won ? side : 1 - side, won ? 0.6 : 0); w.last = { id: o.engagement.id, won, dead: 20 }; w.avoid.push(o.engagement.id); w.day++; dawn(w); over = ended(w); if (!over) { const t = crisis(w); if (t) { assert.ok(TURNS.some((q) => q.id === t), t); const a = actOf(w); turnOver(w, t); assert.equal(actOf(w), a + 1); const q = SPLITS.find((x) => x.act === actOf(w) && x.side === S)!; take(w, r.pick(q.ways).id); assert.equal(crisis(w), null, 'a new part does not end as it begins'); assert.equal(ended(w), null, `day ${w.day}: ended as it began, after ${t}`); } } for (const v of Object.values(w.s)) assert.ok(Number.isFinite(v)); } assert.ok(over, `war ${k} never ends`); assert.equal(actOf(w), 3 - (over === 'oak' && actOf(w) === 2 ? 1 : 0)); assert.ok(w.day > 14, `only ${w.day} days`); assert.ok(ENDINGS.some((e) => e.id === over)); ends.add(over!); void nightOf; } assert.ok(ends.size >= 4, [...ends].join());
});
test('what a dead man owed can be paid', () => { const deeds = Array.from({ length: 5 }, () => ({ kind: 'throw' as const, t: 0 })); assert.equal(heritage({ deeds } as never), 'throw'); const w = war(0, { legacy: { key: 'throw', name: 'Kreon', have: 0 } }); assert.equal(pay(w, deeds), false); assert.equal(pay(w, deeds), false); assert.equal(pay(w, deeds), true); assert.equal(pay(w, deeds), false); for (const l of Object.values(LEGACIES)) assert.ok(LIVE_FATES.has(l.art), l.art); assert.equal(new Set(BURDENS.map((b) => b.id)).size, 10); });
