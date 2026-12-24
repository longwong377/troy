// The fight, without a screen: that bronze stops what it covers, that beaten men end, and that no body ever leaves the world.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bench, man } from '../tools/sim.ts';
import { rnd } from '../src/core/math.ts';
import { SCRIPTS } from '../src/combat/pairs.ts';
import { ARMOUR, SHIELDS, WEAPONS } from '../src/combat/arms.ts';
import type { Fighter } from '../src/combat/fighter.ts';
import { ST } from '../src/combat/fighter.ts';
import { DIFFS, type War } from '../src/combat/war.ts';

const run = (W: War, secs: number, each?: () => boolean | void) => { for (let t = 0; t < secs; t += 1 / 60) { W.update(1 / 60); if (each?.()) return; } };
const quiet = (f: Fighter) => { f.brain = null; f.i.clear(); return f; };
const whole = (W: War) => { for (const f of [...W.men, ...W.fallen]) for (const v of f.a.bonesP) assert.ok(Number.isFinite(v) && Math.abs(v) < 500, `man ${f.id} left the world`); };

test('every arm and piece of armour has sane numbers', () => {
  for (const [id, w] of Object.entries(WEAPONS)) { assert.ok(w.wind > 0.05 && w.wind < 1.6, `${id} wind-up`); assert.ok(w.strike > 0.05 && w.strike < 0.8, `${id} strike`); assert.ok(w.mass >= 0 && w.mass < 12, `${id} mass`); assert.ok(w.tip < 4, `${id} length`); }
  for (const [id, a] of Object.entries(ARMOUR)) assert.ok(a.hp > 0 && a.mass > 0 && a.mass < 20, id); for (const [id, s] of Object.entries(SHIELDS)) assert.ok(s.hp > 0 && s.mass > 0, id);
});

test('a duel between bots always ends, and nobody falls out of the world', () => {
  const { W } = bench(); let over = 0; for (let k = 0; k < 6; k++) { rnd.s = 40 + k * 7; const a = man(W, 'xiphos+aspis', 0, 0, -2, 0), b = man(W, 'dory+aspis', 1, 0, 2, Math.PI); run(W, 90, () => !a.alive || !b.alive); if (!a.alive || !b.alive) over++; run(W, 1); whole(W); for (const f of [...W.men, ...W.fallen]) W.remove(f); } assert.ok(over >= 5, `${over} of 6 decided`);
});

test('bronze keeps a man alive longer than wool', () => {
  const blows = (armour: string) => { let n = 0; for (let k = 0; k < 6; k++) { rnd.s = 9 + k; const { W } = bench(), a = quiet(man(W, 'xiphos', 0, 0, -0.75, 0)), t = quiet(man(W, 'xiphos', 1, 0, 0.5, Math.PI, { armour })); run(W, 0.3); for (let i = 0; i < 40 && t.alive; i++) { if (a.s === ST.free) { a.st = a.stMax; a.begin(W, 'slash', i % 2 ? 0.9 : -0.9, -0.3); n++; } run(W, 0.7); const d = Math.hypot(t.x - a.x, t.z - a.z); if (d > 1.4) { a.x = t.x; a.z = t.z - 1.2; } a.yaw = Math.atan2(t.x - a.x, t.z - a.z); } } return n; }; const bare = blows('none'), clad = blows('heavy'); assert.ok(clad > bare * 1.4, `heavy ${clad} against bare ${bare}`);
});

test('a guard turned to the blow stops it', () => {
  let hurt = 0, stopped = 0; for (let k = 0; k < 4; k++) { rnd.s = 77 + k; const { W } = bench(); W.h = { hit: () => { hurt++; }, blocked: () => { stopped++; } }; const a = quiet(man(W, 'xiphos', 0, 0, -0.8, 0)), t = quiet(man(W, 'xiphos+aspis', 1, 0, 0.6, Math.PI)); t.i.guard = t.i.block = true; run(W, 0.5); a.i.guard = true; a.begin(W, 'slash', 0.9, -0.3); run(W, 1.2); } assert.ok(stopped >= 3, `${stopped} stopped`); assert.ok(hurt <= 1, `${hurt} through`);
});

test('every way of finishing a man finishes him, and leaves him on the ground', () => {
  for (const s of SCRIPTS) { rnd.s = 5; const { W } = bench(), a = quiet(man(W, 'xiphos', 0, 0, 0, 0)), t = quiet(man(W, 'xiphos', 1, 0, 1.4, Math.PI)), arm = Object.keys(WEAPONS).filter((k) => k !== 'fist').find((k) => s.ok(a, t, WEAPONS[k]) > 0.8); if (arm) a.a.arm(arm); else { a.a.arm(null); } if (s.id.startsWith('rim')) a.a.carry('aspis'); a.weigh(); run(W, 0.2); if (s.from === 'down') { W.knock(t, 0, 0.2, 1, 80); run(W, 0.8); } W.pairs.start(a, t, s); let high = 0; run(W, 6, () => { const d = t.a.doll; if (d) high = Math.max(high, d.cy); }); assert.ok(!t.alive, `${s.id} left him alive`); assert.ok(high < 2, `${s.id} threw him ${high.toFixed(1)} m up`); assert.ok(t.a.doll && t.a.doll.cy < 0.6, `${s.id}: not lying down`); whole(W); }
});

test('a limb that is cut off stays off, and the rest falls', () => {
  rnd.s = 3; const { W } = bench(), a = quiet(man(W, 'labrys', 0, 0, 0, 0)), t = quiet(man(W, 'xiphos', 1, 0, 1.2, Math.PI)), n = t.a.pieces.length; run(W, 0.2); W.smite(t, a, 0, 1, 0, 0, 400, 'cut', 'labrys', true, 2); run(W, 3); assert.equal(t.s, ST.dead); assert.ok(t.a.pieces.length > n, 'nothing came off'); whole(W);
});

test('sixteen against sixteen for half a minute stays whole', () => {
  rnd.s = 21; const { W } = bench((x, z) => Math.sin(x * 0.05) * 0.6 + Math.cos(z * 0.04) * 0.5), A = ['dory+aspis+xiphos', 'xiphos+aspis', 'labrys', 'javelin+pelta+kopis', 'bow+-+dagger']; for (let i = 0; i < 16; i++) { man(W, A[i % 5], 0, i * 1.2 - 9, -7, 0); man(W, A[(i * 3) % 5], 1, i * 1.2 - 9, 7, Math.PI); } run(W, 30); whole(W); assert.ok(W.fallen.length > 6, `only ${W.fallen.length} fell`);
});

test('a kick opens a guard but does not hand over the man', () => {
  let given = 0; for (let k = 0; k < 6; k++) { rnd.s = 30 + k; const { W } = bench(), a = quiet(man(W, 'xiphos+aspis', 0, 0, -0.6, 0)), t = quiet(man(W, 'xiphos+aspis', 1, 0, 0.5, Math.PI)); t.i.block = t.i.guard = true; run(W, 0.4); a.i.kick = true; run(W, 0.45); assert.ok(t.s === ST.reel || t.s === ST.flinch || t.s === ST.down, 'the kick told'); if (t.s !== ST.down && W.pairs.victim(a)) given++; } assert.equal(given, 0);
});

test('a spearman with something else to hold throws on the way in', () => {
  let threw = 0; for (let k = 0; k < 6; k++) { rnd.s = 60 + k; const { W } = bench(), a = man(W, 'dory+aspis+xiphos', 0, 0, -12, 0), t = quiet(man(W, 'xiphos+aspis', 1, 0, 2, Math.PI)); a.brain!.temper.thrower = 1; run(W, 8, () => { if (a.a.weapon !== 'dory') { threw++; return true; } }); void t; } assert.ok(threw >= 5, `${threw} of 6 threw`);
});

test('no opening blow at the player comes too fast to see', () => {
  for (const d of DIFFS) { const { W } = bench(); W.diff = d; let least = 9, n = 0; const p = quiet(man(W, 'xiphos+aspis', 0, 0, 0, 0)); p.player = true; W.player = p; p.hp = p.hpMax = 1e6; const t = man(W, 'dagger', 1, 0, 2, Math.PI, { skill: 0.9 }); let was = 0, at = 0, first = true; run(W, 25, () => { if (t.s === ST.wind && was !== ST.wind) { at = W.time; first = was === ST.free; } if (t.s === ST.strike && was === ST.wind && first && t.riposte <= 0) { least = Math.min(least, W.time - at); n++; } was = t.s; p.s = ST.free; p.st = 100; }); assert.ok(n > 1, `${d.id}: he never struck`); assert.ok(least >= d.floor * 0.7, `${d.id}: ${least.toFixed(2)} s`); }
});

test('a press asked for a moment too soon is not lost', () => {
  const { W } = bench(), p = quiet(man(W, 'xiphos+aspis', 0, 0, 0, 0)); p.player = true; W.player = p; run(W, 0.2); p.flinch(0.3); run(W, 0.1); p.i.atk = 'slash'; p.i.dx = 1; p.i.dy = 0; let struck = false; run(W, 0.6, () => { if (p.s === ST.wind || p.s === ST.strike) struck = true; }); assert.ok(struck, 'the blow was forgotten'); run(W, 1); p.i.kick = true; run(W, 0.1); assert.equal(p.s, ST.kick); run(W, 2, () => p.t > p.T - 0.2); p.i.dodge = true; let slipped = false; run(W, 0.9, () => { if (p.s === ST.dodge) slipped = true; }); assert.ok(slipped, 'the step was forgotten');
});

test('no arm is an answer to every other', () => {
  const wins = (a: string, b: string) => { let n = 0; for (let k = 0; k < 14; k++) { rnd.s = 500 + k * 77; const { W } = bench(), p = man(W, a, 0, 0, -3, 0), q = man(W, b, 1, 0, 3, Math.PI); run(W, 60, () => !p.alive || !q.alive); if (p.alive && !q.alive) n++; } return n; }; const m = wins('xiphos+aspis', 'mace+aspis'), f = wins('xiphos+aspis', 'fist'); assert.ok(m >= 2 && m <= 12, `sword beat mace ${m} of 14`); assert.ok(f >= 10, `sword beat bare hands only ${f} of 14`);
});
