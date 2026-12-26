// Some of what the great ones ask for in the evening can't be done by nodding. You go with him, or you stand next to him, and see.
import { clamp } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import { Steed } from '../world/steeds.ts';
import * as Q from '../world/props.ts';
import type { Episode } from './lore/episode.ts';
import type { Beat, Telling } from './song.ts';
import type { Script } from './story.ts';
import { clear as free } from './errands.ts';
import { pace, sneak, strip, crowd, clear } from './stages.ts';
import type { WarState } from './longwar.ts';
import { MATTER } from './lore/matters.ts';

export interface Matter { title: string; open: string; where: (w: WarState) => string; hour: Episode['hour']; objectives: Episode['objectives']; beats: (w: WarState, out: Out) => Beat[] }
/** how it went: 0 as well as it could, 1 somehow, 2 badly */ export interface Out { k: 0 | 1 | 2; line: string; /** what it does to the war, if that isn't what the answer would have done */ do?: string }
const STALL = { x: 598, z: 112, yaw: 1.02 }, PI = Math.PI;
const yard = (x: number, z: number): [number, number] => { const c = Math.cos(STALL.yaw), s = Math.sin(STALL.yaw); return [STALL.x + x * c + z * s, STALL.z - x * s + z * c]; };

/** So many paces off by the way that one would have to walk: a place that somebody can really get here from. */
function reach(t: Telling, from: [number, number], far: number): [number, number] {
  const S = t.g.W.sol, W = t.g.world, seen = new Set<number>(), key = (i: number, j: number) => (i + 200) * 400 + j + 200; let ring: [number, number, number][] = [[0, 0, S.floor(from[0], from[1], W.y(from[0], from[1]) + 1)]]; seen.add(key(0, 0)); const roomy: { x: number; z: number; n: number }[] = [];
  for (let n = 0; n < far && ring.length; n++) { const out: typeof ring = []; for (const [i, j, y] of ring) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, k = key(I, J); if (seen.has(k)) continue; const x = from[0] + I, z = from[1] + J, f = S.floor(x, z, y + 0.6); if (Math.abs(f - y) > 0.55 || Math.abs(f - W.y(x, z)) > 1.2 || S.push(x, z, 0.55, f + 0.3, f + 1.6)) continue; seen.add(k); out.push([I, J, f]); if (n > 14 && !S.push(x, z, 1.5, f + 0.12, f + 1.6)) roomy.push({ x, z, n }); } ring = out; }
  /* with room to turn round in, and as little to be seen from there as may be */ const q = roomy.sort((a, b) => b.n + Math.hypot(b.x - from[0], b.z - from[1]) * 0.3 - (a.n + Math.hypot(a.x - from[0], a.z - from[1]) * 0.3))[0]; return q ? [q.x, q.z] : from;
}

/** Over the wall for a horse, with somebody who can't be stopped. */
const mares = (_w: WarState, out: Out): Beat[] => {
  let dio: Fighter | null = null, men: Fighter[] = [], home: [number, number] = [0, 0], at: [number, number] = [0, 0], loud = false, caught = 0;
  return [['in', function* (t: Telling): Script {
    const g = t.g, T = MATTER.mares; at = clear(t, ...yard(7.6, 6.4), 0.8, 5); yield* t.wait(1.2); if (dio) t.say('Diomedes', T.start); let said = false;
    yield* t.obj('in', { mark: t.at3(at[0], at[1], 'The horses', 2.2), run: function* () { const from: [number, number, number] = [home[0], home[1], t.p.yaw]; const s = sneak(t, men, () => t.near(at[0], at[1], 3.2), from, T.sentry); let r = s.next(0); while (!r.done) { const dt = yield; if (g.view && g.time && t.g.hud.speaking && !caught && t.p.i.crouch) said = true; r = s.next(dt); } } }); void said;
  }, (t) => {
    const g = t.g; g.world.gate('scaean', false, true); const at0 = clear(t, ...yard(7.6, 6.4), 0.8, 5); home = reach(t, at0, 46); const [hx, hz] = yard(0, 6); t.bare({ x: home[0], z: home[1], yaw: Math.atan2(hx - home[0], hz - home[1]), arms: 'xiphos', hour: 'night' }); t.mood = ['silence']; dio = t.man('diomedes', 0, ...clear(t, home[0] + 1.6, home[1] + 1, 0.6, 5), t.p.yaw, { kit: { shield: null, weapon: 'xiphos', spare: null } }); dio.floor = dio.hpMax * 0.4; dio.i.crouch = true; dio.brain!.aware = false; const D = dio; dio.brain!.will = () => { D.i.guard = false; D.i.crouch = t.p.i.crouch || !loud; if (D.dist(t.p) > 2.6) D.brain!.steer(g.W, t.p.x - Math.sin(t.p.yaw) * 1.4, t.p.z - Math.cos(t.p.yaw) * 1.4, D.dist(t.p) > 7 ? 0.9 : 0.5); };
    const P: [number, number, number, number][] = [[-12, 1.5, 6, 1.5], [9, 9.6, -8, 10.4], [-15, 8, -15, -9]]; men = P.slice(0, 2 + (g.set.difficulty > 1 ? 1 : 0)).map(([a, b, c, d], i) => { const [x, z] = clear(t, ...yard(a, b), 0.6, 6), f = t.man('trojan', 1, x, z, 0); pace(t, f, x, z, ...clear(t, ...yard(c, d), 0.6, 6), i * 1.7); return f; });
  }],
  ['mare', function* (t: Telling): Script {
    const T = MATTER.mares, g = t.g, [mx, mz] = at; yield* t.obj('mare', { mark: t.at3(mx, mz, 'The white mare'), run: function* () { yield* t.use('Put a rope on the mare', () => [mx, mz], 2.6); } }); g.world.raze('mare'); const mv = new Steed(g.view, 'white', 4); (t as Telling & { ends?: (() => void)[] }).ends = [() => mv.gone()]; let x = mx, z = mz, yaw = t.p.yaw, balk = 5; t.say('Diomedes', T.got); g.snd?.play('horse', { x, y: 1, z, gain: 0.35 });
    let sure = 0, tugs = 0; const stop = t.meanwhile((dt) => { const p = t.p, d = Math.hypot(p.x - x, p.z - z), k = d > 2.3 && balk > 0 ? Math.min(3.2, (d - 2.1) * 2.4) : 0; if (k > 0) { const a = Math.atan2(p.x - x, p.z - z); let e = a - yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); yaw += clamp(e, -dt * 2.6, dt * 2.6); x += Math.sin(a) * k * dt; z += Math.cos(a) * k * dt; } mv.step(dt, k); mv.place(x, g.world.y(x, z), z, yaw); });
    yield* t.obj('out', { mark: t.at3(home[0], home[1], 'The tunnel out'), note: () => (loud ? 'The guards are awake! Get the mare out' : balk <= 0 ? `The mare won’t move. Calm her: ${g.input.name('use')}` : ''), run: function* () {
      let off: (() => void) | null = null; while (!(t.near(home[0], home[1], 4.5) && Math.hypot(x - home[0], z - home[1]) < 9)) { const dt = yield; if (!loud) balk -= dt * (Math.hypot(t.p.x - x, t.p.z - z) > 2.2 ? 1 : 0.3); if (!off && balk <= 0) { g.snd?.play('horse', { x, y: 1.5, z, gain: 0.7 }); sure += 0.34; tugs++; if (tugs === 1) g.hud.verse(T.bites); off = t.offer('Calm the mare', x, z, 2.6, () => { balk = 7 + t.rng.next() * 5; off?.(); off = null; }); }
        for (const f of men) if (f.alive && !loud) { const d = f.dist(t.p); if (d < 4 || d < 12 && f.facing(t.p) < 0.9 && g.W.sees(f, t.p)) sure += dt * (1 - d / 14) * (t.p.i.crouch ? 0.5 : 1.1); } sure = Math.max(0, sure - dt * 0.05); const bar = t.tasks.at(-1); if (bar) bar.part = loud ? undefined : clamp(sure, 0, 1);
        if (!loud && sure >= 1) { loud = true; off?.(); off = null; balk = 1e9; t.say('A sentry', T.awake); g.snd?.play('horn', { gain: 0.8 }); g.hand.peace = false; for (const f of men) { f.brain!.will = null; f.brain!.aware = true; t.hunt(f); } men.push(...t.foes(['trojan', 'trojan', 'dardanian'].slice(0, 2 + (g.set.difficulty > 1 ? 1 : 0)), ...yard(-13, 4))); dio!.brain!.will = null; dio!.brain!.aware = true; dio!.brain!.duty = 'fight'; dio!.i.crouch = false; t.mood = ['battle', 0.8]; }
      } off?.();
    } }); stop(); out.k = loud ? 1 : 0; out.line = T.ends[out.k]; yield* t.wait(1); t.say('Diomedes', T.home); yield* t.wait(3);
  }, (t) => { const g = t.g; g.world.build('mare', 3, (b) => { b.at(at[0], g.world.y(at[0], at[1]), at[1], 1, () => Q.horse(b, 'white', 'stand', { h: 1.6, seed: 4, halter: true })); }, true); }]];
};

/** Antenor says it, out loud, on the steps; and then somebody has to go on standing next to him. */
const steps = (_w: WarState, out: Out): Beat[] => [['stand', function* (t: Telling): Script {
  const g = t.g, W = g.W, T = MATTER.offer_, p = t.p, s = Math.sin(p.yaw), c = Math.cos(p.yaw), old = t.man('levyT', 1, ...clear(t, p.x - s * 2.4, p.z - c * 2.4, 0.5, 4), p.yaw, { arms: '-+-' }); t.still(old, 'talk'); old.floor = 1; old.safe = 1e4; old.a.look.hair = [0.75, 0.74, 0.72]; old.a.touch(); crowd(t, p.x + s * 1.5, p.z + c * 1.5, 16, null, 8.5);
  t.say('Antenor', T.start); yield* t.wait(3.4); W.sport = true; g.hand.peace = false; let k = 0, wave = 0, next = 0, shoved = 0, downs = 0; const L = 50, mob: Fighter[] = []; const was = W.onYield; W.onYield = (v) => { if (mob.includes(v)) W.knock(v, 0, 0.2, 0.3, 90); }; const down = new Set<Fighter>();
  yield* t.obj('stand', { mark: () => [old.x, old.y + 2.3, old.z, 'Antenor'], part: () => clamp(k / L, 0, 1), note: () => (shoved ? `They’ve reached Antenor ${['once', 'twice', 'three times'][shoved - 1]}. The fourth time, he’s finished` : `Punch: ${g.input.name('attack')}. Kick: ${g.input.name('kick')}. Don’t let them reach Antenor`), run: function* () {
    while (k < L && shoved < 4) { const dt = yield; k += dt; next -= dt; if (next <= 0 && mob.filter((f) => f.alive && !f.gone).length < 2 + (g.set.difficulty > 1 ? 1 : 0)) { next = 9; const a = p.yaw + (wave % 2 ? 0.7 : -0.7) + t.rng.range(-0.3, 0.3), [x, z] = clear(t, old.x + Math.sin(a) * 9, old.z + Math.cos(a) * 9, 0.6, 5), f = t.man('trojan', 0, x, z, a + PI, { arms: '-+-' }); for (const n of [...f.a.worn]) if (/corinth|open|conical|kegel|phryg|crest|tail|greave|muscle|lino|scale|leather/.test(n)) f.a.shed(n, [0, 0, 0], 0.01); f.hpMax = f.hp = 46; f.tr = { ...f.tr, skill: clamp(0.3 + 0.09 * g.set.difficulty, 0.3, 0.7), nerve: 1 }; mob.push(f); t.say('One of Paris’s friends', T.mob[wave++ % T.mob.length]); f.brain!.will = () => { if (f.s !== ST.free) return; if (f.dist(p) < 3) { f.brain!.will = null; f.target = p; return; } f.brain!.steer(W, old.x, old.z, 0.8); }; }
      for (const f of mob) { if (!f.alive || f.gone) continue; if (f.s === ST.down) { if (!down.has(f)) { down.add(f); downs++; g.snd?.cry('cheer', f.voice, { x: f.x, y: f.y + 1, z: f.z, force: 0.6 }); f.brain!.will = () => { if (f.s === ST.free) f.brain!.steer(W, old.x + (f.x - old.x) * 9, old.z + (f.z - old.z) * 9, 0.6); if (f.dist(old) > 13) { f.gone = true; W.remove(f); } }; } continue; } if (!down.has(f) && f.dist(old) < 1.4 && f.s === ST.free) { shoved++; down.add(f); W.sound('land', old, 0.6); t.say('Antenor', T.shoved[Math.min(shoved, 3) - 1]); W.knock(old, Math.sin(f.yaw), Math.cos(f.yaw), 0.4, 60); f.brain!.will = () => { if (f.s === ST.free) f.brain!.steer(W, old.x + (f.x - old.x) * 9, old.z + (f.z - old.z) * 9, 0.7); if (f.dist(old) > 13) { f.gone = true; W.remove(f); } }; } }
      p.bleed = 0; if (p.hp < p.hpMax * 0.2) { p.hp = p.hpMax * 0.6; W.knock(p, 0, 0.2, 0.3, 90); } }
  } }); W.sport = false; W.onYield = was; g.hand.peace = true; for (const f of mob) if (f.alive && !f.gone) t.still(f, 'stand'); out.k = shoved >= 4 ? 2 : shoved ? 1 : 0; out.line = T.ends[out.k]; void downs; g.hud.verse(T.after[out.k], true); yield* t.wait(5);
}, (t: Telling) => { const g = t.g; g.world.gate('scaean', false, true); const [x, z] = free(g, 424, 2, t.rng, 6); t.bare({ x, z, yaw: -PI / 2, peace: true, hour: 'gold', arms: '-+-' }); strip(t); t.mood = ['eve', 0.7]; }]];

/** Down through the town with Paris, whom nobody can bear to look at; and one man who's been waiting on the way. */
const walkDown = (_w: WarState, out: Out): Beat[] => {
  let P_: Fighter, K: Fighter | null = null; const goal: [number, number] = [322, 1];
  return [['down', function* (t: Telling): Script {
    const g = t.g, W = g.W, T = MATTER.dressing, p = t.p, P = P_; yield* t.wait(1); t.say('Paris', T.start); let stop = false, met = false, done = '', nerve = 7, stops = 0, next = 0, turn = 0, off: (() => void) | null = null, told = 0, jeer = 9; const drop = () => { off?.(); off = null; };
    P.brain!.will = () => { P.i.guard = false; if (stop || met) return; const d = P.dist(p); if (d > 2) P.brain!.steer(W, p.x - Math.sin(p.yaw) * 1.2, p.z - Math.cos(p.yaw) * 1.2, d > 7 ? 0.8 : 0.42); };
    const ask = () => { drop(); const S = T.stops[Math.min(stops, 3) - 1], i = turn++ % 3; off = t.offer(S.say[i], P.x, P.z, 3, () => { drop(); if (i === S.ok) { t.say('Paris', S.yes); stop = false; nerve = 11; told++; } else { t.say('Paris', S.no); next = 3.5; nerve = 0; } }); };
    yield* t.obj('down', { mark: () => (met && K?.alive && !done ? [K.x, K.y + 2.2, K.z, 'The attacker'] : stop ? [P.x, P.y + 2.2, P.z, 'Paris'] : [goal[0], g.world.y(...goal) + 1.8, goal[1], 'The gate']), part: () => clamp(1 - (P.x - goal[0]) / 100, 0, 1), note: () => (met && !done ? `Knock him down with ${g.input.name('attack')}, or let him reach Paris` : stop ? 'Paris has stopped. Find the right words to keep him moving' : 'Paris is following you'), run: function* () {
      while (!done) { const dt = yield; P.hp = Math.min(P.hp, P.hpMax * 0.45); if (!met) { jeer -= dt; if (jeer <= 0) { jeer = 13; t.say(t.rng.pick(['A woman', 'A man at a window', 'An old woman']), t.rng.pick(T.jeers)); } }
        if (!met && !stop && Math.hypot(p.vx, p.vz) > 0.8) { nerve -= dt; if (nerve <= 0 && stops < 3 && P.x > 352) { stop = true; stops++; t.say('Paris', T.stops[stops - 1].ask); next = 4; turn = t.rng.int(0, 2); } }
        if (stop) { next -= dt; if (next <= 0) { next = 2; ask(); } }
        if (!met && !stop && P.x < 366 && stops > 0) { met = true; drop(); const a = Math.atan2(P.x - goal[0], P.z - goal[1]), [x, z] = clear(t, P.x - Math.sin(a) * 9, P.z - Math.cos(a) * 9 + 2, 0.6, 5); K = t.man('trojan', 0, x, z, Math.atan2(P.x - x, P.z - z), { arms: 'xiphos' }); const k = K; for (const n of [...k.a.worn]) if (/corinth|open|conical|kegel|phryg|crest|tail|greave|muscle|lino|scale|leather/.test(n)) k.a.shed(n, [0, 0, 0], 0.01); k.who = { ...k.who, name: 'Ilioneus’ brother' }; k.hpMax = k.hp = 60; k.tr = { ...k.tr, skill: 0.35, nerve: 1 }; k.brain!.will = () => { if (k.s !== ST.free) return; if (k.dist(P) < 2.4) { k.brain!.will = null; k.target = P; return; } k.brain!.steer(W, P.x, P.z, 0.62); }; g.hand.peace = false; t.mood = ['silence']; t.say('Ilioneus’ brother', T.knife, 6); g.hud.verse(T.see, true); }
        if (K) { if (K.alive && !K.brain?.will) K.target = K.dist(p) < 1.5 && p.i.atk ? p : P; if (!P.alive || P.hp <= 1) done = 'dead'; else if (!K.alive) done = 'killed'; else if (K.s === ST.down || K.yielded || K.hp < K.hpMax * 0.35) done = 'down'; }
      } } });
    g.hand.peace = true; if (done === 'dead') { if (P.alive) W.smite(P, K ?? p, 3, 1, 0, 0, 200, 'stab', 'xiphos', true); if (K) { t.still(K, 'kneel'); K.a.arm(null as never); } t.say('Ilioneus’ brother', T.did, 7); out.k = 2; out.do = 'fall:paris T-0.2 A+0.3'; out.line = T.ends[2]; yield* t.wait(6); return; }
    if (done === 'down' && K) { K.hp = Math.max(K.hp, 10); K.bleed = 0; K.a.arm(null as never); t.still(K, 'sit'); t.say('Paris', T.asks, 7); } else t.say('Paris', T.dead, 6); out.k = done === 'down' ? 0 : 1; if (out.k) out.do = 'T-0.2 ground-0.3'; out.line = T.ends[out.k]; yield* t.wait(7);
  }, (t) => {
    const g = t.g, [x, z] = free(g, 420, 1, t.rng, 6); g.world.gate('scaean', false, true); t.bare({ x, z, yaw: -PI / 2, peace: true, hour: 'dawn', arms: '-+-' }); strip(t); t.mood = ['eve', 0.7]; P_ = t.man('paris', 1, ...clear(t, x + 1.8, z + 0.8, 0.5, 4), -PI / 2); P_.floor = 0; P_.brain!.aware = false; P_.brain!.duty = 'still'; for (const [a, b] of [[398, -5], [378, 5], [352, -5]]) crowd(t, a, b, 4, b > 0 ? PI : 0); for (const m of g.W.men) if (m !== t.p && m !== P_ && m.brain && m.brain.act) { m.brain.act = t.rng.pick(['talk', 'stand', 'sit']); m.a.c.act = m.brain.act; }
  }]];
};

/** by motive, and which of its answers it is */
export const MATTERS: Record<string, Matter> = {
  'dressing:0': { title: MATTER.dressing.title, open: MATTER.dressing.open, where: () => 'the road to the gate', hour: 'dawn', objectives: [...MATTER.dressing.todo], beats: walkDown },
  'mares:0': { title: MATTER.mares.title, open: MATTER.mares.open, where: () => 'King Priam’s stables', hour: 'night', objectives: [...MATTER.mares.todo], beats: mares },
  'offer_:0': { title: MATTER.offer_.title, open: MATTER.offer_.open, where: () => 'the assembly place', hour: 'gold', objectives: [...MATTER.offer_.todo], beats: steps },
};
