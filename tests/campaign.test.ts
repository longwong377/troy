// Whole wars, gone through on paper: do they get anywhere, and does anybody dead turn up in them?
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Rng } from '../src/core/math.ts';
import { fall, ghosts, instead, unhaunted } from '../src/game/fallen.ts';
import { dawn, ended, greatOf, settle, type WarState } from '../src/game/longwar.ts';
import { council, ENDINGS } from '../src/game/lore/war.ts';
import { HOUR_DAYS, OUTCOMES } from '../src/game/lore/moments.ts';
import { HOURS, stands, undone } from '../src/game/lasthours.ts';
import { GREAT } from '../src/game/greatdays.ts';
import { alone, could, momentOf, settleMoment, wayOf } from '../src/game/moments.ts';
import { crisis, turnOver } from '../src/game/saga.ts';

const CLIMAX = new Set(['gates', 'father', 'heel', 'shout', 'scales', 'gift', 'flood']);
function war(seed: number, side: number) {
  const r = new Rng(seed * 7919 + side), w = { v: 2, side, id: side ? 'trojan' : 'argive', you: null, seed, day: 1, hp: 1, limb: [1, 1, 1, 1, 1, 1], kit: null, scars: [], fates: [], gifts: [], boons: [], s: { wall: 9, bread: 7, ships: 9, heartA: 7, heartT: 7, timber: 2, ground: 0, alliesA: 0, alliesT: 0 }, run: 0, kills: 0, glory: 0, spared: 0, gone: [], seen: [], avoid: [], phase: 'council', flags: [], rivals: [], times: {}, act: 1, since: 1, turns: [] } as unknown as WarState, seen: string[] = [];
  while (!w.over && w.day < 90) {
    const id = greatOf(w); w.offered = { day: w.day, id }; const offers = council({ side: side ? 'trojan' : 'achaean', day: w.day, last: w.last, hungry: false, run: w.run, great: id }, new Rng(seed * 31 + w.day * 977), w.avoid.slice(-4)).offers, o = instead(w, id ? offers[0] : r.pick(offers)), M = momentOf(o.engagement.id), won = r.chance(0.6);
    if (M) { assert.ok(could(w, M), `${M.id} was offered with somebody missing`); seen.push(M.id); settleMoment(w, M.id, wayOf(M.id, side, null, won), true); } else if (r.chance(0.12)) fall(w, r.pick(['ajax', 'odysseus', 'diomedes', 'paris', 'aeneas', 'sarpedon'] as const));
    (w.times ??= {})[o.engagement.id] = 1; w.avoid.push(o.engagement.id); w.spared += r.int(0, 1); settle(w, o.engagement.gain, won ? side : 1 - side, won ? 0.7 : 0); w.last = { id: o.engagement.id, won, dead: 20 }; w.run = won ? 1 : -1;
    assert.equal(greatOf(w), id, 'the evening has the same day in it as the morning'); w.day++; dawn(w); w.over = ended(w) ?? undefined; if (!w.over) { const t = crisis(w); if (t) turnOver(w, t); }
  }
  return { over: w.over, days: w.day, seen };
}
test('a war gets to what everybody has waited for, and there is more than one way that it stops', () => {
  for (const side of [0, 1]) { const l = Array.from({ length: 150 }, (_, i) => war(i + 1, side)), n: Record<string, number> = {}; for (const q of l) n[q.over!] = (n[q.over!] ?? 0) + 1; assert.ok(l.every((q) => q.over), 'every war is over some time'); assert.ok(l.filter((q) => q.seen.filter((s) => CLIMAX.has(s)).length > 1).length > 100, 'most of them have two of the great last days'); assert.ok(Object.keys(n).length >= 5, JSON.stringify(n)); assert.ok(Math.max(...Object.values(n)) < 150 * 0.6, JSON.stringify(n)); }
});
test('nobody speaks of the dead as if they were coming to supper', () => {
  const w = { side: 0, id: 'argive', day: 9, seed: 3, facts: { king_priam: 'dead' }, fell: [{ id: 'hector', side: 1, day: 3 }] } as unknown as WarState;
  assert.deepEqual(ghosts(w, 'Priam and Hector and Paris.'), ['Priam', 'Hector']); assert.equal(unhaunted(w, 'It is raining. Hector will be there. Take a cloak.'), 'It is raining. Take a cloak.'); assert.equal(unhaunted(w, 'Hector is buried by the road.'), 'Hector is buried by the road.');
  assert.ok(alone(w, 'cycnus', new Rng(1)));
});
test('nobody under age is on a field, or has a hand laid on him', () => {
  const D = new URL('../src/game/', import.meta.url), files = [...readdirSync(D).filter((f) => f.endsWith('.ts')), ...readdirSync(new URL('lore/', D)).map((f) => 'lore/' + f)];
  for (const f of files) { const s = readFileSync(new URL(f, D), 'utf8'); assert.doesNotMatch(s, /(you're|you are|he is|he's|she is|she's|about|perhaps)\s+(only\s+)?(twelve|thirteen|fourteen|fifteen|sixteen|seventeen)\b(?! (men|of|days|hundred|times|years|steps|ships|feet|oxen|people|paces|tripods))/i, f); assert.doesNotMatch(s, /\b(a lad|boy) (with|up there with) a (bow|sling|spear|sword)/i, f); }
});
test('the last night has five places in it, and can go either way', () => {
  for (const q of HOURS) { const e = HOUR_DAYS.find((x) => x.id === q.id)!; assert.ok(e, q.id); assert.ok(GREAT[q.id], q.id); assert.equal(momentOf(q.id), q); for (const way of new Set([...q.ends.flat(), ...q.alone.map((x) => x[0])])) { const O = OUTCOMES[q.id][way]; assert.ok(O && way in q.does, `${q.id} ${way}`); for (const s of [0, 1]) for (const t of [O.after[s], O.heard[s], O.without[s]]) assert.ok(t && !/['"]/.test(t), `${q.id} ${way} ${s}`); } }
  const w = { side: 1, id: 'trojan', day: 40, seed: 5, spared: 0, s: { heartT: 3, heartA: 5 }, facts: {} } as unknown as WarState; assert.equal(undone(w).length, 5); for (const [k, v] of [['n_gate', 'shut'], ['n_doors', 'held']]) settleMoment(w, k, v, true); assert.ok(!stands(w)); settleMoment(w, 'n_altar', 'spared', true); assert.ok(stands(w)); assert.equal(undone(w).length, 2); assert.ok(ENDINGS.some((e) => e.id === 'held'));
});
