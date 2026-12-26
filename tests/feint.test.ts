// Lies told with a blade: that a good man can be drawn by one, that he learns, and that a blow at the top of the rhythm can't be turned and says so.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bench, man } from '../tools/sim.ts';
import { rnd } from '../src/core/math.ts';
import { type Fighter, ST } from '../src/combat/fighter.ts';
import { DIFFS } from '../src/combat/war.ts';

(globalThis as Record<string, unknown>).window = new EventTarget(); (globalThis as Record<string, unknown>).document = new EventTarget();
const { W } = bench();
/** The player, with no mind of his own, and one man in front of him who only minds his guard. */
const pair = (seed: number, o: { skill?: number; hero?: string } = {}) => {
  for (const f of [...W.men, ...W.fallen]) W.remove(f); W.h = {}; W.diff = DIFFS[2]; rnd.s = seed; const p = man(W, 'xiphos+aspis', 0, 0, 0, 0), t = man(W, 'xiphos+aspis', 1, 0, 1.4, Math.PI, { skill: o.skill ?? 0.8 }); p.brain = null; p.player = true; W.player = p; t.brain!.only = p; if (o.hero) t.hero = t.gift = o.hero; for (const f of [p, t]) f.hp = f.hpMax = 1e5;
  const step = (n: number, each?: () => boolean) => { for (let k = 0; k < n; k++) { W.cue = 1e9; p.i.guard = true; p.i.yaw = Math.atan2(t.x - p.x, t.z - p.z); const d = p.dist(t); p.i.mx = d > 1.35 ? Math.sin(p.i.yaw) : 0; p.i.mz = d > 1.35 ? Math.cos(p.i.yaw) : 0; W.update(1 / 60); if (each?.()) return; } }; step(20); return { p, t, step };
};
const cut = (p: Fighter, x: number, hold: boolean) => { p.i.atk = 'slash'; p.i.dx = x; p.i.dy = -0.1; p.i.hold = hold; };
/** One lie: lift it, wait until his guard has gone to it (or give up), and take it back or send it round. Did he go to meet it, and did he believe it? */
const lie = (P: ReturnType<typeof pair>, how: 'keep' | 'turn') => {
  const { p, t, step } = P; let bit = false, read = false, up = 0; W.h.bit = () => { bit = true; }; W.h.read = () => { read = true; }; p.st = p.stMax; t.st = t.stMax; t.bal = t.balMax; t.limb.fill(1); p.limb.fill(1); t.bleed = 0; step(120, () => t.s === ST.free && p.s === ST.free && t.fooled <= 0 && p.dist(t) < 1.45); cut(p, 1, true); step(26, () => { up += t.ward || t.s === ST.dodge ? 1 : 0; return up > 3 || p.s !== ST.wind; });
  if (p.s === ST.wind) { if (how === 'turn') { p.i.turn = 'slash'; p.i.dx = -1; p.i.dy = -0.1; p.i.hold = true; step(1); p.i.hold = false; step(3); } else { p.i.block = true; p.i.hold = false; step(3); p.i.block = false; } } return { bit, read };
};

test('a late lie draws a good man’s guard, a hero’s too, and leaves him open to the next blow', () => {
  for (const hero of [undefined, 'hector']) for (const how of ['keep', 'turn'] as const) { let bit = 0, told = 0, opened = 0; for (let k = 0; k < 24; k++) { const P = pair(300 + k * 31, { skill: 0.9, hero }), { p, t, step } = P; if (!lie(P, how).bit) continue; bit++; if (t.fooled > 0 && t.loose > 0 && !t.ward) opened++; let hurt = false; W.h.hit = (_, f) => { if (f === t) hurt = true; }; if (how === 'keep') cut(p, -1, false); step(40); if (hurt) told++; } assert.ok(bit >= 7, `${hero ?? 'a man'}, ${how}: ${bit} of 24 believed it`); assert.ok(opened >= bit * 0.75, `${hero ?? 'a man'}, ${how}: open ${opened} of ${bit}`); assert.ok(told >= bit * 0.75, `${hero ?? 'a man'}, ${how}: the next blow told ${told} of ${bit}`); }
});

test('the same lie over and over is seen through', () => {
  const believed = [0, 0, 0, 0], shown = [0, 0, 0, 0]; for (let k = 0; k < 20; k++) { const P = pair(900 + k * 17, { skill: 0.9 }); for (let n = 0, tries = 0; n < 4 && tries < 14; tries++) { const r = lie(P, 'keep'); if (r.bit || r.read) { shown[n]++; if (r.bit) believed[n]++; n++; } } } const rate = believed.map((b, n) => b / Math.max(1, shown[n])); assert.ok(shown[0] >= 14 && shown[3] >= 10, `shown ${shown}`); assert.ok(rate[0] > 0.8, `the first: ${rate}`); assert.ok(rate[1] < rate[0] && rate[2] < 0.5 && rate[3] < 0.35, `and after: ${rate}`);
});

test('a lie told before anybody has moved draws nothing', () => {
  let bit = 0; for (let k = 0; k < 16; k++) { const { p, step } = pair(40 + k * 13, { skill: 0.8 }); W.h.bit = () => { bit++; }; cut(p, 1, true); step(4); p.i.block = true; p.i.hold = false; step(3); p.i.block = false; step(20); } assert.equal(bit, 0);
});

test('nobody turns a blow from the top of the rhythm, and the bronze says so first', () => {
  const run = (flow: number, mine: boolean) => { let turned = 0, stopped = 0, sang = 0; for (let k = 0; k < 10; k++) { const { p, t, step } = pair(70 + k * 7, { skill: 0.9 }), a = mine ? p : t, d = mine ? t : p; t.brain = null; step(10); let heard = false; W.h.sings = (f) => { if (f === a) { heard = true; assert.ok(a.s === ST.wind || a.s === ST.free, 'before the blow, not with it'); } }; W.h.blocked = (by, _, perfect) => { if (by !== d) return; if (perfect) turned++; else stopped++; }; a.flow = flow; a.i.guard = d.i.guard = true; a.i.yaw = Math.atan2(d.x - a.x, d.z - a.z); d.i.yaw = Math.atan2(a.x - d.x, a.z - d.z); a.i.atk = 'slash'; a.i.dx = 0.9; a.i.dy = -0.3; a.i.hold = false; d.pressed = 0; step(60, () => { d.i.wx = 1; d.i.block = a.s === ST.strike; return a.s === ST.recover || a.s === ST.reel; }); if (heard) sang++; } return { turned, stopped, sang }; };
  for (const mine of [true, false]) { const low = run(0, mine), top = run(6, mine); assert.ok(low.turned >= 6, `off the rhythm ${JSON.stringify(low)}`); assert.equal(low.sang, 0); assert.equal(top.turned, 0, 'turned the one that cannot be'); assert.ok(top.stopped >= 6, `but a shield still stops it ${JSON.stringify(top)}`); assert.equal(top.sang, 10); }
});

test('the old man in the lesson can be lied to, either way, every time, and not by an honest blow', async () => {
  const { Lesson } = await import('../src/game/lesson.ts'), him = (Lesson.prototype as unknown as { him: (this: unknown, dt: number) => void }).him;
  for (const how of ['keep', 'turn', 'honest'] as const) for (let k = 0; k < 4; k++) { const P = pair(20 + k * 9, { skill: 0.5 }), { p, t, step } = P, S = { pal: t, g: { hand: { f: p }, W }, coax: true, went: -1, goes: [1, 0], swing: 'none', shut: false, spot: null, after: null }; t.brain!.will = (dt) => him.call(S, dt); let bit = false; W.h.bit = () => { bit = true; }; step(30); cut(p, 1, how !== 'honest'); if (how === 'honest') { step(50); assert.ok(!bit, 'he fell for the truth'); continue; } step(23); assert.ok(t.ward, `${how}: his shield is up for it`); if (how === 'keep') { p.i.block = true; p.i.hold = false; step(3); p.i.block = false; } else { p.i.turn = 'slash'; p.i.dx = -1; p.i.dy = 0; p.i.hold = false; step(4); } assert.ok(bit && t.fooled > 0, `${how}: and he's still over there`); }
});

test('a man who has lost his feet goes down to a kick from somebody with nothing in his hands', () => {
  for (const arms of ['fist', 'xiphos+aspis']) { const { p, t, step } = pair(5); p.a.arm(arms.split('+')[0]); if (arms === 'fist') p.a.carry(null); p.weigh(); t.brain = null; step(20); t.bal = t.balMax; t.reel(0.9); p.i.kick = true; let down = false; step(40, () => (down ||= t.s === ST.down)); assert.equal(down, arms === 'fist', arms); }
});
