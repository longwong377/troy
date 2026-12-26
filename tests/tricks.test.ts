import assert from 'node:assert/strict';
import test from 'node:test';
import { bench, man } from '../tools/sim.ts';
import { rnd } from '../src/core/math.ts';
import { ST } from '../src/combat/fighter.ts';
import { FAMILY, type Family, KNACKS } from '../src/game/lore/knacks.ts';
import { TRICK_PAGE, TRICKS } from '../src/game/lore/tricks.ts';
import { ripe, trickOf, Tricks } from '../src/game/tricks.ts';

const all = Object.fromEntries(KNACKS.map((k) => [k.id, 999]));
/** He does it once, to somebody who stands there with his guard up; what became of the other. */
function once(id: string, arms: string, dist = 1.5, his = 'xiphos+aspis', secs = 2) {
  rnd.s = 7; const { W } = bench(), a = man(W, arms, 0, 0, 0, 0), t = man(W, his, 1, 0, dist, Math.PI, { armour: 'light' }); a.brain = t.brain = null; a.player = true; W.player = a; const T = new Tricks(W, () => all, () => ({})); W.h = { hit: (H, f) => T.hit(H, f), blocked: (b, q) => T.blocked(b, q) }; for (let s = 0; s < 20; s++) { a.i.guard = t.i.guard = true; W.update(1 / 60); }
  a.target = t; const hp0 = t.hp, sh0 = t.shieldHp, x = { down: false, reel: false, hits: 0, near: 9, back: 0, moved: 0, W, a, t, hp0, sh0, daze: 0 }; const h = W.h.hit!; W.h.hit = (H, f) => { x.hits++; h(H, f); }; T.start(id, a); for (let s = 0; s < secs * 60; s++) { a.target = t; t.i.guard = true; t.i.block = his.includes('aspis'); t.i.yaw = t.yaw; T.update(1 / 60, a); W.update(1 / 60); x.down ||= t.s === ST.down || t.s === ST.dead; x.reel ||= t.s === ST.reel; x.daze = Math.max(x.daze, t.daze); x.near = Math.min(x.near, a.dist(t)); if (!T.now && !x.back) x.back = Math.abs(t.facing(a)); } assert.ok([...a.a.bonesP].every(Number.isFinite)); assert.equal(T.now, null, `${id} never ends`); return x;
}
test('two for each family, the words are clean, and they come when they should', () => { for (const f of Object.keys(FAMILY) as Family[]) { assert.equal(TRICKS.filter((t) => t.of === f).length, 2, f); assert.ok(ripe(all, f)); assert.ok(!ripe({}, f)); } for (const t of TRICKS) for (const w of [t.name, t.does]) assert.ok(!/['"]/.test(w), w); assert.ok(!/['"]/.test(TRICK_PAGE.press('a', 'b', 'c') + TRICK_PAGE.got('x') + TRICK_PAGE.ripe)); assert.equal(trickOf({}, {}, 'hand', 'xiphos'), null); assert.equal(trickOf(all, { blade: 'longstep' }, 'hand', 'xiphos')?.id, 'longstep'); assert.equal(trickOf(all, { body: 'sand' }, 'body', 'xiphos')?.id, 'sand'); });
test('each does what it says', () => {
  const r = (id: string, arms: string, d?: number, his?: string) => { const x = once(id, arms, d, his); console.log(`# ${id}: hp ${x.hp0.toFixed(0)}>${x.t.hp.toFixed(0)} shield ${x.sh0.toFixed(0)}>${x.t.shieldHp.toFixed(0)}${x.t.a.shield ? '' : ' gone'} hits ${x.hits} down ${x.down} reel ${x.reel} near ${x.near.toFixed(1)} daze ${x.daze.toFixed(1)}`); return x; };
  assert.ok(r('hemcollar', 'xiphos', 1.3, 'xiphos').hits >= 2); const L = r('longstep', 'xiphos', 4.2, 'xiphos'); assert.ok(L.near < 2 && L.hits > 0); assert.ok(r('reap', 'dory', 2.2).down); assert.ok(r('threes', 'dory', 2.1, 'xiphos').hits >= 2);
  const H = r('hook', 'axe', 1.5); assert.ok(H.reel || H.down); assert.ok(H.t.shieldHp < H.sh0 * 0.75); assert.ok(r('wheel', 'axe', 1.4, 'xiphos').hits > 0); const G = r('ground', 'club', 1.8); assert.ok(G.down || G.reel); const A = r('anvil', 'club', 1.4); assert.ok(A.t.shieldHp < A.sh0 * 0.6 || A.down);
  assert.ok(r('fling', 'fist', 1.2).down); assert.equal(r('mine', 'fist', 1.2, 'xiphos').t.a.weapon, null); const R = r('ram', 'xiphos+aspis', 3); assert.ok(R.near < 1.6 && (R.reel || R.down)); assert.ok(r('rim', 'xiphos+aspis', 1.3).daze > 0.9); assert.ok(r('scythe', 'xiphos', 1.4).down); assert.ok(r('behind', 'xiphos', 2).back > 2); assert.ok(r('sand', 'xiphos', 2.5).daze > 0.5); const S = r('stone', 'xiphos', 8, 'xiphos'); assert.ok(S.hits > 0);
});
test('it costs breath, wants a while, and nobody does what he hasn’t learned', () => { const { W } = bench(), a = man(W, 'xiphos', 0, 0, 0, 0); a.brain = null; a.player = true; let n: Record<string, number> = {}; const T = new Tricks(W, () => n, () => ({})); W.update(1 / 60); assert.equal(T.ask('hand', a), false); n = all; const s = a.st; assert.equal(T.ask('hand', a), true); assert.ok(a.st < s && T.cool.hand > 0 && T.now); T.now = null; a.set(ST.free); assert.equal(T.ask('hand', a), true); assert.equal(T.now, null); });
