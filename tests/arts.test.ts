// Fates that change what a man's hands and feet can do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bench, man } from '../tools/sim.ts';
import { rnd } from '../src/core/math.ts';
import type { Fighter } from '../src/combat/fighter.ts';
import { ST } from '../src/combat/fighter.ts';
import type { War } from '../src/combat/war.ts';

const run = (W: War, secs: number, each?: () => boolean | void) => { for (let t = 0; t < secs; t += 1 / 60) { W.update(1 / 60); if (each?.()) return; } };
const quiet = (f: Fighter) => { f.brain = null; f.i.clear(); return f; };

test('fates that teach a man something change what his hands do', () => {
  const duel = (art: string, arms = 'xiphos+aspis', gap = 0.5) => { const { W } = bench(), a = quiet(man(W, arms, 0, 0, -0.6, 0)), t = quiet(man(W, 'xiphos+aspis', 1, 0, gap, Math.PI)); if (art) a.arts.add(art); return { W, a, t }; };
  const floored = (art: string) => { let n = 0; for (let k = 0; k < 4; k++) { rnd.s = 30 + k; const { W, a, t } = duel(art); t.i.block = t.i.guard = true; run(W, 0.4); a.i.kick = true; run(W, 0.5); if (t.s === ST.down) n++; } return n; }; assert.equal(floored('wrestlers_son'), 4); assert.ok(floored('') < 2);
  const rim = (art: string) => { let n = 0; for (let k = 0; k < 4; k++) { rnd.s = 77 + k; const { W, a, t } = duel(art, 'xiphos+aspis', 0.7); a.player = true; W.player = a; run(W, 0.4); t.begin(W, 'slash', 0.9, -0.3); run(W, 1.4, () => { if (t.s === ST.wind && t.t > t.windT - 0.12) a.i.block = a.i.guard = true; return t.s === ST.down; }); if (t.s === ST.down) n++; } return n; }; assert.ok(rim('answering_rim') >= 3, `${rim('answering_rim')} thrown down`); assert.ok(rim('') <= 1);
  const through = (art: string) => { let n = 0; for (let k = 0; k < 8; k++) { rnd.s = 11 + k; const { W } = bench(), a = quiet(man(W, 'javelin', 0, 0, -6, 0)), b = quiet(man(W, 'xiphos', 1, 0, 0, Math.PI)), c = quiet(man(W, 'xiphos', 1, 0, 0.9, Math.PI)); if (art) a.arts.add(art); run(W, 0.2); const hit = new Set<number>(); W.h = { hit: (_, f) => { hit.add(f.id); } }; W.missiles.shoot('javelin', 0, 1.25, -5, 0, 0.9, 22, a, 0); run(W, 1); if (hit.has(b.id) && hit.has(c.id)) n++; } return n; }; const with_ = through('ash_from_pelion'), without = through(''); assert.ok(with_ > without + 2, `${with_} of 8 went through, against ${without}`);
});

test('a blow held back does what only that arm can do', () => {
  const swing = (arm: string, kind: 'slash' | 'thrust', held: boolean, gap: number, second = false) => { rnd.s = 9; const { W } = bench(), a = quiet(man(W, arm, 0, 0, 0, 0)), t = quiet(man(W, 'xiphos+aspis', 1, 0, gap, Math.PI)), o = second ? quiet(man(W, 'xiphos', 1, 1.1, gap + 0.2, Math.PI)) : null; t.i.block = t.i.guard = true; t.hp = t.hpMax = 400; run(W, 0.6); a.target = t; const sh = t.shieldHp, bal = o?.bal ?? 0; a.i.hold = held; a.begin(W, kind, kind === 'slash' ? 0.6 : 0, kind === 'slash' ? -0.7 : 0.01); let open = false, moved = 0; run(W, 2.2, () => { if (a.s === ST.wind && a.blow.power > 0.6) a.i.hold = false; if (!t.ward) open = true; if (o) moved = Math.max(moved, bal - o.bal); }); return { open, bit: sh - t.shieldHp, moved, hurt: 400 - t.hp }; };
  assert.ok(swing('club', 'slash', true, 1.1, true).open, 'a held club opens a guard'); assert.ok(!swing('club', 'slash', false, 1.1).open, 'a quick one does not');
  assert.ok(swing('kopis', 'slash', true, 1.1).bit > swing('kopis', 'slash', false, 1.1).bit * 1.6, 'the kopis bites');
});
