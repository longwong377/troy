import assert from 'node:assert/strict';
import test from 'node:test';
import { bench, man } from '../tools/sim.ts';
import { rnd } from '../src/core/math.ts';
import { WEAPONS } from '../src/combat/arms.ts';
import { depth, familyOf, Knacks } from '../src/game/knacks.ts';
import { DEPTH, FAMILY, KNACK_PAGE, KNACKS } from '../src/game/lore/knacks.ts';

test('three for each family, and the words are clean', () => { for (const f of Object.keys(FAMILY)) assert.equal(KNACKS.filter((k) => k.of === f).length, 3, f); for (const k of KNACKS) { assert.ok(k.at[0] < k.at[1] && k.at[1] < k.at[2]); for (const t of [k.name, k.how, k.does, k.got]) assert.ok(t && !/['"]/.test(t), t); } for (const t of [...DEPTH, ...Object.values(FAMILY), ...Object.values(KNACK_PAGE)]) assert.ok(!/['"]/.test(t), t); for (const w of Object.keys(WEAPONS)) assert.ok(familyOf(w) in FAMILY, w); });
/** One man who hits another, again and again, with whatever he has; what he has learned at the end of it, and how much it hurt. */
const beat = (arms: string, n: Record<string, number>, secs = 40, dy = 0) => { rnd.s = 5; const { W } = bench(), a = man(W, arms, 0, 0, 0, 0), t = man(W, 'xiphos', 1, 0, 1.25, Math.PI); a.brain = t.brain = null; a.player = true; W.player = a; let told = 0, hurt = 0; const K = new Knacks(n, W, () => told++); W.h = { hit: (H, f) => { K.hit(H, f); hurt += H.dmg; }, blocked: (b, q, p) => K.blocked(b, q, p), shoved: (f, q, k) => K.shoved(f, q, k), flanked: (f, q) => K.flanked(f, q) }; for (let s = 0; s < secs * 60; s++) { t.hp = t.hpMax = 400; t.bleed = 0; t.bal = Math.max(t.bal, 60); a.st = a.stMax; if (t.up && s % 30 === 0) { t.place(0, a.reach * 0.9, Math.PI, 0); a.place(0, 0, 0, 0); a.begin(W, /spear|dory/.test(arms) ? 'thrust' : 'slash', 0.8, dy); } W.update(1 / 60); } return { told, hurt, n }; };
test('what is done often enough is learned, and nothing else is', () => { const r = beat('xiphos', {}); assert.ok(depth(r.n, 'third') >= 1, JSON.stringify(r.n)); assert.ok(r.told >= 1); assert.equal(r.n.arm, undefined); assert.equal(r.n.wrist, undefined); const s = beat('dory', {}); assert.ok((s.n.arm ?? 0) > 5, JSON.stringify(s.n)); });
test('and it tells', () => { const no = beat('xiphos', {}, 20).hurt, yes = beat('xiphos', { third: 999, hem: 999 }, 20).hurt; assert.ok(yes > no * 1.04, `${no} ${yes}`); });
