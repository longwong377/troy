// A dead man is dead for the rest of the war, and nobody goes on as if he were expected.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Rng } from '../src/core/math.ts';
import { dead, fall, instead, left, names, overWinter, toll } from '../src/game/fallen.ts';
import { ACH, TRO } from '../src/game/field.ts';
import { DEATHS, INSTEAD } from '../src/game/lore/fallen.ts';
import { council, dayReport, engagementOf, rumour } from '../src/game/lore/war.ts';
import { pickTalk, TALKS } from '../src/game/lore/talk.ts';
import { owed, played } from '../src/game/evenings.ts';
const war = (o: object = {}) => ({ side: 1, id: 'trojan', day: 5, seed: 3, s: { heartA: 6, heartT: 6 }, ...o }) as any, man = (hero: string, o: object = {}) => ({ hero, side: (ACH as string[]).includes(hero) ? 0 : 1, alive: false, ...o }) as any;
test('whoever you kill is dead, and whoever others bring down may only be hurt', () => {
  const w = war(); const l = toll(w, new Rng(1), [man('ajax', { lastBy: { player: true } }), man('paris', { alive: true })]); assert.ok(dead(w, 'ajax') && !dead(w, 'paris')); assert.ok(l.length === 2); assert.ok(!left(w, ACH).includes('ajax' as any)); assert.ok(w.s.heartA < 6);
  let hurt = 0, gone = 0; for (let i = 1; i < 60; i++) { const v = war(); toll(v, new Rng(i), [man('sarpedon')]); if (dead(v, 'sarpedon')) gone++; else { hurt++; assert.ok(!left(v, TRO).includes('sarpedon' as any)); v.day += 8; assert.ok(left(v, TRO).includes('sarpedon' as any)); } } assert.ok(hurt > 10 && gone > 10, `${hurt} ${gone}`); { const v = war(); toll(v, new Rng(3), [man('hector')]); assert.ok(!dead(v, 'hector'), 'his own day is still to come'); }
});
test('there are words for each of them, and somebody to speak instead', () => {
  for (const h of [...ACH, ...TRO]) { assert.equal(DEATHS[h]?.length, 2, h); for (const t of DEATHS[h]!) assert.ok(!/['"]/.test(t), t); } for (const s of ['achaean', 'trojan'] as const) assert.ok(INSTEAD[s].length >= 4);
  const w = war(); fall(w, 'hector' as any); const e = engagementOf('ford')!, o = { engagement: e, hour: 'dawn', pitch: e.trojan } as any; assert.equal(o.pitch.by, 'Hector'); const q = instead(w, o); assert.notEqual(q.pitch.by, 'Hector'); assert.match(q.pitch.line, /Hector/); assert.equal(q.pitch.brief, o.pitch.brief); assert.equal(instead(war(), o), o);
});
test('nobody speaks of him as if he were coming in to supper', () => {
  const w = war(); for (const h of ['hector', 'paris'] as any[]) fall(w, h); const gone = names(w), bad = /Hector|Paris/; for (let i = 0; i < 300; i++) { const r = new Rng(i), d = { side: 'trojan' as const, day: 5, gone }; assert.doesNotMatch(council(d, r).opening + dayReport(d, r) + rumour('trojan', r, gone), bad); }
  const s = { side: 'trojan', day: 8, hour: 'dusk', kills: 3, spared: 0, gone } as any; for (const role of new Set(TALKS.map((t) => t.role))) { const all = TALKS.filter((t) => t.role === role), ok = all.filter((t) => !bad.test(JSON.stringify(t.nodes))); if (ok.length) for (let i = 0; i < 12; i++) assert.ok(ok.includes(pickTalk(role, s, new Rng(i)))); }
});
test('before the last summer the best of them are gone; and they are owed their games', () => {
  const w = war({ side: 0, id: 'argive', band: { men: [], lost: [] } }); assert.deepEqual(overWinter(w), ['patroclus', 'sarpedon']); assert.ok(!overWinter({ ...w, facts: { impostor: 'back' } } as any).includes('patroclus' as any)); assert.ok(!overWinter({ ...w, id: 'sarpedon' }).includes('sarpedon' as any)); for (const h of overWinter(w)) fall(w, h); fall(w, 'achilles');
  assert.equal(owed(w)?.who.name, 'Patroclus'); played(w); assert.equal(owed(w)?.who.name, 'Achilles'); played(w); assert.equal(owed(w), null);
});
