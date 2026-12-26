// The sea, by hand: a boat that's too full, a few men whom you know, and something coming out of the south-west that has been told where to go.
import { clamp } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import * as Q from '../world/props.ts';
import { type Aboard, ship } from '../world/ships.ts';
import { STORM } from './lore/storm.ts';
import type { WarState } from './longwar.ts';
import type { Sea } from './voyage.ts';
import type { Beat, Telling } from './song.ts';
import type { Script } from './story.ts';

export interface Squall { /** how many it had, over the side */ lost: string[]; held: number; loads: number; sunk: boolean; drowned: boolean }
const X = -720, Z = 30, L = 31;
/** What the boat's got left when it has blown over, and what's said of it. */
export function blown(s: Sea, r: Squall): string {
  s.seen.push('storm'); s.crew = r.drowned ? 0 : clamp(s.crew - (r.sunk ? 3 : 0) - Math.min(r.lost.length, 4), 1, 9); s.grace = clamp(s.grace + (r.held > 1 ? 2 : r.held ? 1 : 0) + (r.loads > 1 ? 1 : 0) - (r.lost.length > 2 ? 1 : 0), -9, 9); s.marks = s.marks.filter((m) => m !== 'heavy' || r.loads < 2); if (r.sunk) s.marks.push('wreck');
  const n = r.lost, who = n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; return [r.drowned ? STORM.drowned : r.sunk ? STORM.sunk : STORM.through, n.length ? STORM.lost.replace('{who}', who).replace('{is}', n.length > 1 ? 'are' : 'is') : STORM.none, r.held && !r.sunk ? STORM.held : '', !r.sunk && r.loads === 3 ? STORM.light : ''].filter(Boolean).join(' ');
}
export const storm = (w: WarState, out: Squall): Beat[] => {
  let A: Aboard | null = null; const y0 = 0.3, crew: Fighter[] = [], on = (t: number, x: number): [number, number, number] => { const [a, b, c] = A!.on(t, x); return [X + a, y0 + b, Z + c]; };
  const LOAD: [string, number, number][] = [[STORM.loads[0], 0.3, 0.75], [STORM.loads[1], -0.08, -0.8], [STORM.loads[2], -0.42, 0.7]], left = [true, true, true];
  const cargo = (g: Telling['g']) => g.world.build('cargo', 5, (b) => { LOAD.forEach(([, t, x], i) => { if (!left[i]) return; const [a, y, c] = on(t, x); b.at(a, y, c, i * 1.4, () => { if (i === 0) { Q.tripod(b, { h: 1.25, r: 0.4, fine: true }); b.at(0.1, 0, 0.75, 1, () => Q.tripod(b, { h: 0.8 })); } else if (i === 1) Q.bed(b, { w: 0.9 }); else { Q.chest(b, { w: 0.9, h: 0.5, d: 0.5, rich: true }); b.at(0, 0, 0.7, 0.4, () => Q.chest(b, { w: 0.7, h: 0.42, d: 0.45 })); } }); }); }, true);
  return [['hold', function* (t: Telling): Script {
    const g = t.g, W = g.W, p = t.p, T = STORM, S = 100; let k = 0, water = 0.06, next = 9, warn = 0, side = 1, waves = 0, sway = 0; const going: { f: Fighter; t: number; off: () => void }[] = [], off: (() => void)[] = []; t.say(crew[0]?.who.name ?? T.steersman, T.start);
    const lift = (i: number) => { const [a, , c] = on(LOAD[i][1], LOAD[i][2]); let hold = 0; const o = t.offer(LOAD[i][0], a, c, 2, () => { if (hold) return; hold = 1; g.hand.frozen = true; p.a.c.act = 'haul'; let n = 0; const stop = t.meanwhile((dt) => { n += dt; if (n < 1.7 && p.alive && p.s === ST.free) return; stop(); g.hand.frozen = false; p.a.c.act = ''; hold = 0; if (n < 1.7) return; o(); left[i] = false; out.loads++; cargo(g); g.fx.splash(a + Math.sign(LOAD[i][2]) * 3, 0.1, c, 3); W.sound('splash', p, 1); g.hud.verse(T.over[i]); }); }); off.push(o); }; for (let i = 0; i < 3; i++) lift(i);
    const save = (f: Fighter) => { f.floor = 1; const sx = Math.sign(f.x - X) || 1; f.place(X + sx * 1.75, f.z, sx > 0 ? -Math.PI / 2 : Math.PI / 2, f.y); t.still(f, 'ground'); t.say(f.who.name, t.rng.pick(T.cry)); const G = { f, t: 5.5 - 0.5 * g.set.difficulty, off: () => { /* set below */ } }; G.off = t.offer(T.grab.replace('{who}', f.who.name), f.x, f.z, 1.9, () => { G.off(); going.splice(going.indexOf(G), 1); out.held++; f.place(X + sx * 0.4, f.z, f.yaw, f.y); t.still(f, 'warm'); g.kleos?.deed('saved', { who: f.who }); t.say(f.who.name, t.rng.pick(T.thanks)); }); going.push(G); };
    yield* t.obj('hold', { mark: () => { const G = going[0]; if (G) return [G.f.x, G.f.y + 1.7, G.f.z, G.f.who.name]; let b: [number, number, number, string] | null = null, d = 99; LOAD.forEach(([, tt, x], i) => { if (!left[i]) return; const q = on(tt, x), e = Math.hypot(q[0] - p.x, q[2] - p.z); if (e < d) { d = e; b = [q[0], q[1] + 1.3, q[2], '']; } }); return b; }, part: () => clamp(water, 0, 1), note: () => (going.length ? T.goes.replace('{who}', going[0].f.who.name) : warn > 0 ? T.brace.replace('{key}', g.input.name('crouch')) : water > 0.7 ? T.low : left.some(Boolean) ? T.heavy : T.riding), run: function* () {
      while (k < S && water < 1 && p.alive) {
        const dt = yield; k += dt; next -= dt; const load = left.filter(Boolean).length; water += dt * (load ? 0.0042 * load : -0.012); sway += dt * 0.9; const up = warn > 0 ? 1 - warn / 2.4 : 0; g.eye.heel = Math.sin(sway) * (0.045 + 0.02 * load) + side * up * 0.13;
        if (warn > 0 && (warn -= dt) <= 0) { waves++; next = Math.max(6.5, 11 - waves * 0.5); W.sound('splash', p, 1); g.eye.shake(0.8); for (let i = 0; i < 9; i++) { const q = on(-0.6 + i * 0.15, 0); g.fx.splash(X - side * (1.7 - (i % 3) * 0.9), q[1] + 0.5, q[2], 2.2); } water += 0.035 + 0.012 * load; if (!p.i.crouch) { W.knock(p, side, 0.1, 0.5, 60); p.hp = Math.max(1, p.hp - 6); g.hud.verse(t.rng.pick(T.hit)); } const free = crew.filter((f) => f.alive && !f.gone && !going.some((G) => G.f === f)); if (free.length && waves !== 1) { save(t.rng.pick(free)); if (waves > 5 && g.set.difficulty > 1 && free.length > 2) save(t.rng.pick(free.filter((f) => !going.some((G) => G.f === f)))); } }
        if (next <= 0 && warn <= 0) { warn = 2.4; next = 99; side = t.rng.sign(); t.say(T.steersman, t.rng.pick(T.comes)); g.snd?.play('omen', { gain: 0.25, pitch: 0.6 }); }
        for (const G of [...going]) if ((G.t -= dt) <= 0) { G.off(); going.splice(going.indexOf(G), 1); out.lost.push(G.f.who.name); g.fx.splash(G.f.x + Math.sign(G.f.x - X) * 1.6, 0.1, G.f.z, 2.4); W.sound('splash', G.f, 0.8); G.f.gone = true; W.remove(G.f); g.hud.verse(T.gone.replace('{who}', G.f.who.name)); }
        if (p.y < y0 - 0.4 || Math.abs(p.x - X) > 3.2 || Math.abs(p.z - Z) > L / 2) { const q = on(0, 0); p.place(q[0], q[2], p.yaw, q[1]); p.hp = Math.max(1, p.hp - 25); g.hud.verse(T.back); }
      }
    } }); for (const o of off) o(); for (const G of going) G.off(); g.eye.heel = 0; g.hand.frozen = false; out.sunk = water >= 1; out.drowned = !p.alive || out.sunk && out.lost.length >= crew.length; yield* t.wait(0.6); if (out.sunk) { yield* t.wed(g.fade(1, 1.2)); } else { g.hud.verse(T.calm, true); yield* t.wait(5); }
  }, (t: Telling) => {
    const g = t.g; t.bare({ x: X, z: Z, yaw: 0, peace: true, hour: 'storm', arms: '-+-' }); g.adrift = true; g.world.build('boat', 11, (b) => { b.at(X, y0, Z, 0, () => { A = ship(b, { L, folk: w.side ? 'rhodes' : 'ithaca', seed: 7, afloat: true, mast: 'up', sail: 'brailed', oars: 'none', shields: true, clutter: false }); }); }, true); cargo(g); const q = on(-0.25, 0); t.p.place(q[0], q[2], 0, q[1]); g.eye.reset(t.p, 0); t.p.a.shield && t.p.a.dropShield([0, 0, 0]); t.p.weigh();
    const N = clamp(w.sea?.crew ?? 5, 3, 7), M = (w.band?.men ?? []).filter((m) => m.hp > 0.2); for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, [a, y, c] = on(-0.5 + (i / N) * 1.05, s * 0.95), f = t.man(w.side ? 'trojan' : 'argive', w.side, a, c, s > 0 ? -0.3 : 0.3, { arms: '-+-', ...(M[i] ? { person: M[i].who } : {}) }); f.place(a, c, 0, y); f.floor = 1; t.still(f, i % 3 ? 'haul' : 'squat'); if (f.a.shield) f.a.dropShield([0, 0, 0]); for (const n of [...f.a.worn]) if (/corinth|open|conical|kegel|tusk|phryg|crest|tail|greave|muscle|lino|scale/.test(n)) f.a.shed(n, [0, 0, 0], 0.01); crew.push(f); } g.W.litter.clear(); t.mood = ['silence', 0.7];
    (t as Telling & { ends?: (() => void)[] }).ends = [() => { g.eye.heel = 0; g.adrift = false; g.world.raze('boat'); g.world.raze('cargo'); }];
  }]];
};
