// The rope, and the grave, and what one hangs over one's door. A captive can be killed in front of everybody, by hand; and it doesn't always go as it was meant to.
import { clamp, Rng } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import * as Q from '../world/props.ts';
import type { Battle, Setup } from './battle.ts';
import { bodyOf, type Mate } from './band.ts';
import type { Deed, Person } from './deeds.ts';
import { at, clear, put as set } from './errands.ts';
import { loose } from './momentkit.ts';
import type { WarState } from './longwar.ts';
import { AXE, HEAD, HEADS_UP, MORE_WAYS } from './lore/justice.ts';
import { HEROES } from './lore/names.ts';
import type { Beat, Telling } from './song.ts';
import { crowd } from './stages.ts';
import type { Script } from './story.ts';

const cl = (v: number) => clamp(v, 0, 10), put = (s: string, k: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, a: string) => k[a] ?? '');
export type Fate = 'killed' | 'freed' | 'slain' | 'got' | 'hurt';
export interface Head { n: string; how: string; day: number }

// ---------------------------------------------------------------- the rope
/** Whose grave there is to take anybody to. */
export function graveOf(w: WarState): { name: string; great: boolean } | null { const h = [...(w.fell ?? [])].reverse().find((q) => q.side === w.side && w.day - q.day < 8); if (h) return { name: HEROES[h.id].person.name, great: true }; const l = (w.band?.lost ?? []).filter((q) => !q.away).at(-1); return l ? { name: l.who.name, great: false } : null; }
export const moreWays = (w: WarState): { id: string; say: string; plain: string }[] => { const d = graveOf(w); return MORE_WAYS.filter((x) => x.id !== 'grave' || d).map((x) => ({ id: x.id, say: put(x.say, { d: d?.name ?? '' }), plain: x.plain })); };
/** What can go wrong with it. The same evening always goes the same way. */
export type Snag = 'loose' | 'mate' | 'brother' | null;
export function snagOf(w: WarState): Snag { const r = new Rng(w.seed * 41 + w.day * 7), q = r.next(); if (q < 0.17) return 'loose'; if (q < 0.36 && w.band?.men.some((m) => m.trust > 4 && m.hp > 0.4)) return 'mate'; return q > 0.36 && q < 0.5 ? 'brother' : null; }
/** Him, on his knees; and everybody who has come to look. What became of him is left in `w.axe`. */
export const rope = (w: WarState, grave: { name: string; great: boolean } | null): Beat[] => [['rope', function* (t: Telling): Script {
  const g = t.g, W = g.W, p = t.p, foe = 1 - t.side, he = w.held!, s = Math.sin(p.yaw), c = Math.cos(p.yaw), n = grave?.great ? 3 : 1, cx = p.x + s * 4, cz = p.z + c * 4, L: Fighter[] = [], snag = n > 1 ? null : snagOf(w), names: Person[] = [he, ...Array.from({ length: n - 1 }, () => g.army.person(foe, foe ? 'levyT' : 'levyA'))]; w.axe = undefined;
  if (grave) g.world.build('rope', w.seed, (b) => { const X = cx + s * 2.6, Z = cz + c * 2.6; set(b, g, X, Z, p.yaw, () => Q.mound(b, grave.great ? 2.6 : 1.5, grave.great ? 1.3 : 0.7, { mark: 'helmet', kerb: true })); set(b, g, X + c * 3, Z - s * 3, p.yaw, () => Q.brazier(b, { light: true })); set(b, g, X - c * 3, Z + s * 3, p.yaw, () => Q.brazier(b, { light: true })); }); else g.world.build('rope', w.seed, (b) => { for (const q of [-3.4, 3.4]) set(b, g, cx + c * q + s, cz - s * q + c, p.yaw, () => Q.brazier(b, { light: true })); set(b, g, cx + s * 1.2, cz + c * 1.2, p.yaw, () => Q.stump(b, { r: 0.4, h: 0.45, axe: true })); });
  names.forEach((who, i) => { const o = (i - (n - 1) / 2) * 1.9, f = t.man(foe ? 'levyT' : 'levyA', foe, cx + c * o, cz - s * o, p.yaw + Math.PI, { arms: '-+-', person: who }); f.yielded = true; f.floor = 0; f.hp = f.hpMax = 34; t.still(f, 'ground'); L.push(f); }); crowd(t, cx, cz, 15, null, 6.8); g.hand.peace = false; W.truce = false; t.g.hud.title(grave ? AXE.grave : AXE.title[t.side], he.name + ', of ' + he.town, 4);
  const r = t.rng, say = (f: Fighter | null, l: string, k = 5) => g.hud.say(f?.who.name ?? 'Somebody', put(l, { n: he.name, t: he.town, d: grave?.name ?? '' }), k); let freed = 0, killed = 0, T = 0, next = 3, sprung = !snag, end: Fate | null = null, ask = false, mate: Fighter | null = null, came: Fighter | null = null; const live = () => L.filter((f) => f.alive && !f.gone), run = (f: Fighter) => { f.yielded = false; f.a.c.act = ''; f.keep = true; t.send(f, p.x - s * 40, p.z - c * 40, true); if (f.brain) f.brain.aware = false; };
  yield* t.obj('rope', { mark: () => { const f = live()[0]; return f ? [f.x, f.y + 1.5, f.z, ''] : null; }, note: () => (sprung && snag && came ? AXE.brother : put(AXE.how, { k: g.input.name('use'), r: g.input.name('heal') })), run: function* () {
    const cut = () => { const f = live().filter((q) => q.yielded && q.dist(p) < 2.2).sort((u, v) => u.dist(p) - v.dist(p))[0]; if (!f || end || W.pairs.of(p)) return; freed++; run(f); g.snd?.play('draw_blade', { x: f.x, y: 1, z: f.z, gain: 0.4 }); };
    { while (!end && T < 240) {
      const dt = yield; if (g.input.hit('heal')) cut(); T += dt; next -= dt; const near = Math.min(...live().filter((f) => f.yielded).map((f) => f.dist(p)), 99); if (next <= 0) { next = 6.5; if (r.chance(0.5) && live().some((f) => f.yielded)) say(r.pick(live().filter((f) => f.yielded)), r.pick(AXE.said)); else say(null, r.pick(AXE.crowd[t.side]), 3.5); }
      if (!sprung && near < 2.6 && T > 4) { sprung = true; const f = L[0]; if (snag === 'loose') { f.yielded = false; f.a.c.act = ''; f.a.arm('dagger'); f.weigh(); f.hp = f.hpMax = 60; f.st = 100; g.hud.hint(AXE.loose, 2.5); say(f, AXE.looseSaid); loose(f); f.target = p; } else if (snag === 'brother') { const [x, z] = [p.x - s * 9, p.z - c * 9]; came = t.man(foe ? 'trojan' : 'argive', foe, x, z, p.yaw, { rank: 1.3 }); came.brain!.aware = true; came.target = p; g.hud.title(AXE.brother, '', 3); say(came, AXE.brotherSaid); loose(came); came.target = p; run(f); } else if (snag === 'mate') { const M = [...w.band!.men].filter((m) => m.hp > 0.4).sort((a, b) => b.trust - a.trust)[0]; mate = bodyOf(g, M, t.side, (p.x + f.x) / 2, (p.z + f.z) / 2, Math.atan2(p.x - f.x, p.z - f.z)); if (mate) { t.made.push(mate); t.still(mate, 'stand'); mate.floor = 1; say(mate, r.pick(AXE.mateSaid), 6); ask = true; } } }
      if (ask && mate) { ask = false; yield* t.wait(1.2); const i = yield* t.ask(`${mate.who.name}. ${AXE.ask}`, [{ say: AXE.back }, { say: AXE.through }]), M = w.band!.men.find((m) => m.who.name === mate!.who.name) as Mate | undefined; if (i === 0) { freed++; run(L[0]); if (M) M.trust = clamp(M.trust + 1.5, 0, 10); } else { if (M) M.trust = clamp(M.trust - 4, 0, 10); mate.reel(1.4, true); g.snd?.cry('hurt', mate.voice, { x: mate.x, y: mate.y + 1.4, z: mate.z, force: 0.8 }); for (const q of w.band!.men) q.trust = clamp(q.trust - 0.5, 0, 10); t.still(mate, 'dazed'); } }
      killed = L.filter((f) => !f.alive).length; if (came && !came.alive) end = L[0].alive ? 'got' : 'slain'; if (p.hp < p.hpMax * 0.14 && (came || snag === 'loose')) end = 'hurt'; if (came && L[0].alive && L[0].dist(p) > 34) end = 'got'; if (!came && killed + freed >= n && !W.pairs.of(p)) end = killed ? 'killed' : 'freed'; if (p.s === ST.dead) end = 'hurt'; if (snag === 'loose' && sprung && killed && !W.pairs.of(p)) end = 'killed';
    } }
  } }); w.axe = { fate: end ?? 'freed', killed, freed, at: grave?.name }; g.hand.peace = true; const l = end === 'killed' ? r.pick(grave ? AXE.at_grave : AXE.killed) : end === 'freed' || !end ? r.pick(AXE.freed) : AXE[end as 'slain' | 'got' | 'hurt']; g.hud.verse(put(l, { n: he.name, d: grave?.name ?? '' }), true); yield* t.wait(4.5);
}, (t: Telling) => { const at_: [number, number, number] = t.side === 0 ? [-391, 74, -1.2] : [236, -24, -Math.PI / 2]; t.bare({ x: at_[0], z: at_[1], yaw: at_[2], hour: 'dusk' }); }]];
/** What it comes to: with those over there, and with those who were standing about. */
export function afterRope(w: WarState): string[] {
  const X = w.axe, q = w.held; if (!X || !q) return []; const own = w.side ? 'heartT' : 'heartA', foe = w.side ? 'heartA' : 'heartT', r = new Rng(w.seed * 43 + w.day), o: string[] = []; w.held = undefined; w.axe = undefined; const K = { n: q.name, t: q.town, d: X.at ?? '' };
  if (X.killed && X.fate !== 'got') { w.s[foe] = cl(w.s[foe] - 0.25 * X.killed); w.spared = Math.max(-6, w.spared - 1 - X.killed); w.dread = Math.min(6, (w.dread ?? 0) + X.killed); if (X.at) { w.s[own] = cl(w.s[own] + 0.3); for (const m of w.band?.men ?? []) m.trust = clamp(m.trust + (/linen|boy|old|stays|runs/.test(m.habit) ? -0.8 : 0.4), 0, 10); } else for (const m of w.band?.men ?? []) m.trust = clamp(m.trust + (/linen|boy|old|stays|runs/.test(m.habit) ? -0.9 : 0.1), 0, 10); }
  if (X.freed) { w.spared += X.freed; w.s[foe] = cl(w.s[foe] - 0.2 * X.freed); if (!X.killed) w.glory = Math.max(0, w.glory - 10); }
  if (X.fate === 'hurt') w.hp = clamp(Math.min(w.hp, 0.35), 0.15, 1); o.push(put(X.fate === 'killed' ? r.pick(X.at ? AXE.at_grave : AXE.killed) : X.fate === 'freed' ? r.pick(AXE.freed) : AXE[X.fate as 'slain' | 'got' | 'hurt'], K)); return o;
}
export function sell(w: WarState): string { const q = w.held!, r = new Rng(w.seed * 47 + w.day); w.held = undefined; w.s.bread = cl(w.s.bread + (w.side ? 0.5 : 0)); if (!w.side) w.s.heartA = cl(w.s.heartA + 0.3); w.glory += 10; w.spared = Math.max(-6, w.spared - 1); return put(r.pick(MORE_WAYS[2].then), { n: q.name }); }

// ---------------------------------------------------------------- what's left of them
/** Somebody whom everyone has heard of, and whom he killed today with his own hand. */
export function headOf(w: WarState, deeds: readonly Deed[]): Person | null { if (w.headed === w.day) return null; const l = deeds.filter((d) => /^(duel_won|champion|behead|execute|kill)$/.test(d.kind) && d.who?.name && (d.who.hero || d.kind === 'duel_won' || d.kind === 'champion') && !d.who.daughter).map((d) => d.who!); return l.find((p) => p.hero) ?? l.at(-1) ?? null; }
export const headAsk = (w: WarState, p: Person) => ({ open: put(new Rng(w.seed * 53 + w.day).pick(HEAD.open), { n: p.name }), ways: HEAD.ways.map((x) => ({ id: x.id, say: x.say, plain: x.plain })) });
export function keepHead(w: WarState, p: Person, id: string): string {
  const X = HEAD.ways.find((q) => q.id === id)!, big = p.hero ? 1.8 : 1, own = w.side ? 'heartT' : 'heartA', foe = w.side ? 'heartA' : 'heartT'; w.headed = w.day; if (id !== 'burn' && id !== 'home') (w.heads ??= []).push({ n: p.name, how: id, day: w.day });
  switch (id) { case 'stake': w.dread = Math.min(6, (w.dread ?? 0) + 1.5 * big); w.s[foe] = cl(w.s[foe] - 0.3 * big); w.spared = Math.max(-6, w.spared - 2); break; case 'door': w.glory += 40 * big; w.dread = Math.min(6, (w.dread ?? 0) + 0.5); break; case 'drag': w.dread = Math.min(6, (w.dread ?? 0) + 1 * big); w.s[foe] = cl(w.s[foe] - 0.6 * big); w.s[own] = cl(w.s[own] - 0.2); w.spared = Math.max(-6, w.spared - 3); break; case 'home': w.spared += 2; w.s[foe] = cl(w.s[foe] - 0.15); w.s[own] = cl(w.s[own] + 0.15); w.dread = Math.max(0, (w.dread ?? 0) - 1); break; case 'burn': w.spared += 1; w.s[own] = cl(w.s[own] + 0.2 * big); break; }
  return put(new Rng(w.seed * 59 + w.day).pick(X.then), { n: p.name });
}
/** Every battle after that: they break sooner, and those who don't break hit harder. It wears off, if one lets it. */
export function dreaded(S: Setup, w: WarState): Setup { const d = Math.min(1, (w.dread ?? 0) / 6); if (!d) return S; const M = (S.mood ??= [{}, {}]), foe = 1 - w.side; M[foe].morale = (M[foe].morale ?? 0) - 0.12 * d; M[foe].skill = (M[foe].skill ?? 0) + 0.07 * d; if (S.captains && d > 0.55) S.captains[foe]++; return S; }
export const wears = (w: WarState) => { if (w.dread) { w.dread = Math.max(0, w.dread - 0.35); if (!w.dread) w.dread = undefined; } };
/** And there they are: on poles, at his own end of the ground. */
export function poles(b: Battle, w: WarState) {
  const l = (w.heads ?? []).filter((h) => h.how === 'stake' && w.day - h.day < 9).slice(-4); if (!l.length || b.o.alone) return; const g = b.g, r = new Rng(w.seed + 5); g.world.build('poles', w.seed + l.length, (k) => l.forEach((h, i) => { const [x, z] = clear(g, ...at(b, b.me, -3 - (i % 2), (i - 1.5) * 4.4 + g.army.lanes[Math.min(b.lane, g.army.lanes.length - 1)].l), r, 0.4); set(k, g, x, z, g.army.facing(b.me), () => { k.use('timber', [0.4, 0.3, 0.2]); Q.rod(k, [0, -0.3, 0], [0.04, 2.35, 0.02], 0.035, 0.028, 6); const pale = 0.8 - 0.08 * (w.day - h.day); k.use('plaster', [0.62 * pale, 0.47 * pale, 0.38 * pale]); Q.lump(k, [0.04, 2.46, 0.05], 0.085, 0.125, 0.1, { seed: i + 3, rough: 0.12 }); k.use('hide', [0.16, 0.1, 0.07]); Q.lump(k, [0.04, 2.52, 0.0], 0.1, 0.11, 0.1, { seed: i + 9, rough: 0.3 }); Q.lump(k, [0.04, 2.36, 0.11], 0.06, 0.09, 0.05, { seed: i + 11, rough: 0.35 }); k.use('plaster', [0.3, 0.03, 0.02]); Q.rod(k, [0.04, 2.32, 0.03], [0.03, 1.5, 0.045], 0.036, 0.01, 5); }); }), true); b.cleanup.push(() => g.world.raze('poles'));
  let T = 40; g.ticks.push((dt) => { if (b.result || (T -= dt) > 0) return; T = 90; const f = g.W.men.find((m) => m.side === b.me && !m.player && !m.hero && m.up && m.who?.name && m.dist(g.hand.f) < 7); if (f) g.hud.say(f.who.name, r.pick(HEADS_UP), 4); });
}
