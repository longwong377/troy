// The hour before one sleeps: what is said to the singer, who is sitting there with his hands tied, and games, when there's somebody to have them for.
import { clamp, Rng } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Battle, Setup } from './battle.ts';
import { bodyOf, enlistAs, grown, type Mate } from './band.ts';
import type { Deed, DeedKind, Person } from './deeds.ts';
import { GAMES, type Game_, TAKEN, TOLD, TRUE, type Way, WAYS } from './lore/evenings.ts';
import { habitOf } from './lore/band.ts';
import type { WarState } from './longwar.ts';
import type { Fell } from './fallen.ts';
import { HEROES } from './lore/names.ts';
import type { Beat, Telling } from './song.ts';
import { carRace, courseOn } from './cars.ts';
import { RACE } from './lore/cars.ts';
import { crowd, strip } from './stages.ts';
import type { Script } from './story.ts';

const cl = (v: number) => clamp(v, 0, 10), put = (s: string, k: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, a: string) => k[a] ?? '');
// ---------------------------------------------------------------- telling it
export type Fame = Record<Way['id'], number>;
export interface Say { id: Way['id']; text: string; plain: string; mate?: string; worth: number }
const WORTH: Partial<Record<DeedKind, number>> = { duel_won: 60, champion: 50, body_won: 45, saved: 40, last_stand: 40, wall: 40, spared: 30, streak: 30, barehands: 30, leap: 25, shieldkill: 25, riposte: 20, throw: 20, shot: 20, behead: 20, sever: 15, stripped: 15, execute: 10, kill: 8 };
/** What could be said of today: two or three true things, one that isn't, somebody else's, or nothing. */
export function sayings(w: WarState, deeds: readonly Deed[]): Say[] {
  const r = new Rng(w.seed * 3 + w.day * 17), best = new Map<DeedKind, Deed>(); for (const d of deeds) if (TRUE[d.kind] && (d.who?.name || /^(streak|last_stand|wall)$/.test(d.kind))) best.set(d.kind, d); const l = [...best.values()].sort((a, b) => (WORTH[b.kind] ?? 0) - (WORTH[a.kind] ?? 0)).slice(0, 2), o: Say[] = l.map((d) => ({ id: 'true', text: put(r.pick(TRUE[d.kind]!), { who: d.who?.name ?? '', n: String(d.n ?? 'a good many') }), plain: 'It’s true.', worth: WORTH[d.kind] ?? 10 })); if (!o.length) return o;
  const m = w.band?.men.filter((q) => (w.went ?? []).includes(q.who.name)) ?? [], mate = m.length ? r.pick(m) : null; for (const v of WAYS) if (v.id !== 'theirs' || mate) o.push({ id: v.id, text: put(r.pick(v.say), { m: mate?.who.name ?? '' }), plain: v.plain, mate: v.id === 'theirs' ? mate!.who.name : undefined, worth: v.id === 'big' ? 70 : 0 }); return o;
}
/** What he's said, and what the singer makes of it. */
export function tellIt(w: WarState, s: Say): string {
  const r = new Rng(w.seed * 5 + w.day * 23), F = (w.fame ??= { true: 0, big: 0, theirs: 0, hush: 0 }), was = known(w); F[s.id]++; w.sung = w.day; w.glory += s.worth; let line = put(r.pick(TOLD[s.id]), { m: s.mate ?? '' }); if (s.id === 'theirs') { const q = w.band?.men.find((x) => x.who.name === s.mate); if (q) q.trust = cl(q.trust + 2); } if (s.id === 'hush') for (const q of w.band?.men ?? []) q.trust = cl(q.trust + 0.3);
  if (s.id === 'big') { const c = w.band?.men.find((q) => q.habit === 'counts'); if (c && r.chance(0.6)) { line = put(TOLD.caught, { m: c.who.name }); w.glory = Math.max(0, w.glory - 60); } } const now = known(w); if (now && now !== was) line += ` They’ve a name for you now, along the fires: ${TOLD.known[now][0]}. ${TOLD.known[now][1]}`; return line;
}
/** What people say about him, once he has given them reason. */
export const known = (w: { fame?: Fame }): Way['id'] | null => { if (!w.fame) return null; const l = (Object.entries(w.fame) as [Way['id'], number][]).sort((a, b) => b[1] - a[1]); return l[0][1] >= 3 && l[0][1] > l[1][1] ? l[0][0] : null; };
export function famous(set: Setup, w: WarState): Setup { const k = known(w), M = (set.mood ??= [{}, {}]), foe = 1 - w.side; if (k === 'big') { M[foe].morale = (M[foe].morale ?? 0) - 0.07; if (set.captains) set.captains[foe]++; } if (k === 'true') M[w.side].morale = (M[w.side].morale ?? 0) + 0.05; return set; }
export function wary(b: Battle, w: WarState) { if (known(w) !== 'hush') return; const seen = new WeakSet<Fighter>(); b.g.ticks.push(() => { for (const m of b.g.W.men) if (m.side !== b.me && m.brain && !m.hero && !seen.has(m)) { seen.add(m); m.brain.shy = Math.max(m.brain.shy, 1.3); } }); }

// ---------------------------------------------------------------- hands tied
/** One of those who gave themselves up today, if there was one. */
export const taken = (w: { seed: number; day: number }, deeds: readonly Deed[], won: boolean): Person | undefined => { const l = deeds.filter((d) => d.kind === 'spared' && d.who?.name && !d.who.hero && !d.who.daughter).map((d) => d.who!), r = new Rng(w.seed + w.day * 7); return l.length && (won || r.chance(0.4)) ? r.pick(l) : undefined; };
export function tied(w: WarState): { open: string; ways: { id: string; say: string; plain: string }[] } | null { const q = w.held; if (!q) return null; const r = new Rng(w.seed * 11 + w.day); return { open: `${put(r.pick(TAKEN.open), { n: q.name, t: q.town })} ${r.pick(TAKEN.does)}`, ways: TAKEN.ways.filter((x) => x.id !== 'stay' || (w.band && w.band.men.length < 8)) }; }
export function settleHim(w: WarState, id: string): string {
  const q = w.held!, r = new Rng(w.seed * 19 + w.day), s = w.s, A = w.side === 0, W = TAKEN.ways.find((x) => x.id === id)!; w.held = undefined; switch (id) { case 'ransom': if (A) s.timber = cl(s.timber + 0.5); else s.bread = cl(s.bread + 0.6); w.glory += 20; break; case 'free': w.spared++; if (A) s.heartT = cl(s.heartT - 0.2); else s.heartA = cl(s.heartA - 0.2); break; case 'ask': w.boons.push('rumour', 'lore'); w.spared = Math.max(0, w.spared - 1); break; case 'work': if (A) s.ships = cl(s.ships + 0.5); else s.wall = cl(s.wall + 0.5); break; case 'stay': enlistAs(w, q, r); break; } return put(r.pick(W.then), { n: q.name });
}

// ---------------------------------------------------------------- games
/** Whoever is owed them. */
export const owed = (w: WarState): { who: { name: string }; great?: Fell } | null => { const l = (w.band?.lost ?? []).filter((q) => !q.away), h = w.fell?.find((q) => q.side === w.side && !q.feted && w.day - q.day < 4); return h ? { who: HEROES[h.id].person, great: h } : l.length > (w.games ?? 0) ? l.at(-1)! : null; };
export const gameList = (): readonly Game_[] => GAMES;
const PI = Math.PI;
/** Somewhere flat, among his own. */
function arena(t: Telling): [number, number, number] { if (t.side === 0) return [-391, 74, -1.2]; const g = t.g; for (const x of [236, 224, 248, 212, 260]) for (const z of [-24, 24, -44, 44, 0]) { let ok = true; for (let a = 0; a < 6.28 && ok; a += 0.6) for (const d of [0.1, 4, 8]) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = g.world.y(X, Z); if (g.world.sol.push(X, Z, 0.5, y + 0.4, y + 1.6)) { ok = false; break; } } if (ok) return [x, z, -PI / 2]; } return [236, -24, -PI / 2]; }
/** A straight run of so many paces with nothing standing in it. */
function track(t: Telling): { x: number; z: number; yaw: number; D: number } { const g = t.g; if (t.side === 0) { const m = g.world.mark('race'); if (m) return { x: m.x, z: m.z, yaw: m.yaw, D: 95 }; } for (const x of [232, 244, 220, 208, 256, 196]) for (const z0 of [-50, 50, -40, 40]) { const dir = Math.sign(-z0), D = 90; let ok = true; for (let d = -2; d < D + 6 && ok; d += 1.2) for (const o of [0, 1.6, 3.2, 4.6]) { const X = x + o, Z = z0 + d * dir, y = g.world.y(X, Z); if (g.world.sol.push(X, Z, 0.4, y + 0.4, y + 1.6) || g.world.depth(X, Z) > 0.2) { ok = false; break; } } if (ok) return { x, z: z0, yaw: dir > 0 ? 0 : PI, D }; } return { x: 232, z: -45, yaw: 0, D: 80 }; }
const rivals = (t: Telling, w: WarState, n: number, spot: (i: number) => [number, number, number], bare = true): Fighter[] => { const M: Mate[] = [...(w.band?.men ?? [])].sort((a, b) => b.hp - a.hp).slice(0, n), o: Fighter[] = []; for (let i = 0; i < n; i++) { const [x, z, yaw] = spot(i), q = M[i], f = q ? bodyOf(t.g, q, t.side, x, z, yaw, bare ? '-+-' : undefined) : t.man(t.side ? 'levyT' : 'levyA', t.side, x, z, yaw, { arms: bare ? '-+-' : undefined }); if (f) { t.made.push(f); t.still(f); o.push(f); } } return o; };
/** The contest he has gone in for. The answer is left in `w.cup`. */
export const contest = (id: string, w: WarState): Beat[] => [[id, function* (t: Telling): Script {
  const g = t.g, W = g.W, G_ = GAMES.find((x) => x.id === id)!; let won = false; const say = (l: string[], f: Fighter) => g.hud.say(f.who.name, t.rng.pick(l), 4);
  if (id === 'race') {
    const m = track(t), s = Math.sin(m.yaw), c = Math.cos(m.yaw), al = (f: Fighter) => (f.x - m.x) * s + (f.z - m.z) * c, R = rivals(t, w, 3, (i) => [m.x + (i + 1) * 1.5, m.z, m.yaw]); R.forEach((f, i) => { f.tr = { ...f.tr, speed: 1.1 + 0.05 * i + 0.02 * g.set.difficulty, wind: 2 }; }); crowd(t, m.x + 8, m.z + c * 12, 9, m.yaw - (PI / 2) * Math.sign(c || 1)); g.hand.frozen = true; let r = 3; yield* t.obj(id, { mark: t.at3(m.x + s * m.D, m.z + c * m.D, 'The post'), run: function* () { while (r > 0) r -= yield; g.hand.frozen = false; g.snd?.play('horn', { gain: 0.8 }); for (const f of R) { t.send(f, m.x + s * (m.D + 8) + (f.x - m.x) * Math.abs(c), m.z + c * (m.D + 8), true); f.brain!.aware = false; } let T = 0; while (al(t.p) < m.D && !R.some((f) => al(f) >= m.D) && T < 60) { T += yield; t.p.st = Math.max(14, t.p.st); } won = al(t.p) >= m.D; } }); if (won) g.kleos?.deed('race_won', { who: R[0]?.who }); if (R[0]) say(won ? ['I’d a stone in my shoe.', 'You started before the horn. I’m not saying that you did.', 'He’d have beaten us both. Well. He wouldn’t.'] : ['Breathe. It goes away if you breathe.', 'You run like someone carrying a table.'], R[0]);
  } else if (id === 'cars') {
    const res = { place: 0, time: 0, tell: (s: string, f?: Fighter) => { g.hud.say(f?.who.name ?? '', s, 3.5); } }, M = [...(w.band?.men ?? [])].sort((a, b) => b.hp - a.hp).slice(0, 3); const L = RACE.men[t.side]; yield* carRace(t, t.side, courseOn(g), [0, 1, 2].map((i) => ({ ...L[i], name: M[i]?.who.name ?? L[i].name, say: t.rng.pick(RACE.passed), bold: 0.88 + 0.05 * i + 0.02 * g.set.difficulty })), res); won = res.place === 1; if (won) g.kleos?.deed('race_won', {});
  } else if (id === 'spear') {
    const p0 = t.p, line = [p0.x, p0.z], R = rivals(t, w, 2, (i) => [p0.x + Math.cos(p0.yaw) * (2 + i * 1.6), p0.z - Math.sin(p0.yaw) * (2 + i * 1.6), p0.yaw]), to = Math.round(23 + 2.6 * g.set.difficulty + t.rng.next() * 4); g.hand.peace = false; p0.a.arm('javelin'); p0.missiles = 3; let best = 0, n = 0; crowd(t, p0.x - Math.sin(p0.yaw) * 5, p0.z - Math.cos(p0.yaw) * 5, 8, p0.yaw);
    yield* t.obj(id, { note: () => `Hold ${g.input.name('throw')}, aim high, and let go. Best ${best.toFixed(0)} paces; ${R[0]?.who.name ?? 'the best of them'} has ${to}`, run: function* () { let fly: (typeof W.missiles.air)[number] | null = null, x = 0, z = 0, idle = 0, T = 0; while (n < 3 && best <= to && T < 120) { const dt = yield, now = W.missiles.air.find((s) => s.by === t.p) ?? null; T += dt; if (now) { fly = now; x = now.x; z = now.z; idle = 0; } else if (fly) { fly = null; const d = Math.hypot(x - line[0], z - line[1]) / 0.74; best = Math.max(best, d); n++; g.hud.verse(`${d.toFixed(0)} paces.`); } else if (t.p.a.weapon !== 'javelin' && t.p.s === ST.free && (idle += dt) > 1.2) { idle = 0; t.p.a.arm('javelin'); t.p.spare = null; } } won = best > to; } }); g.hand.peace = true; if (won) g.kleos?.deed('contest_won', { note: 'the spear' });
  } else {
    const fists = id === 'wrestle', p = t.p, big = [...(w.band?.men ?? [])].filter((q) => q.hp > 0.4).sort((a, b) => (/angry|left/.test(b.habit) ? 1 : 0) - (/angry|left/.test(a.habit) ? 1 : 0))[0], x = p.x + Math.sin(p.yaw) * 3, z = p.z + Math.cos(p.yaw) * 3, foe = 1 - t.side, f = (big && bodyOf(g, big, foe, x, z, p.yaw + PI, fists ? '-+-' : undefined)) || t.man(foe ? 'trojan' : 'argive', foe, x, z, p.yaw + PI, { arms: fists ? '-+-' : undefined }); t.made.push(f); f.tr = { ...f.tr, tough: fists ? 1 : 1.8, skill: clamp(0.4 + 0.08 * g.set.difficulty, 0.4, 0.8), nerve: 1 }; f.hpMax = f.hp = fists ? 62 : 200; if (fists) for (const n of [...f.a.worn]) if (/corinth|open|conical|kegel|tusk|phryg|crest|tail|greave|muscle|lino|scale|leather/.test(n)) f.a.shed(n, [0, 0, 0], 0.01); crowd(t, (p.x + x) / 2, (p.z + z) / 2, 13, null, 6.5);
    let you = 0, him = 0, T = 0, last = -9; W.sport = true; g.hand.peace = false; const need = fists ? 2 : 3, fall = (v: Fighter) => { if (T - last < (fists ? 2.4 : 1.1)) return; last = T; if (v === f) you++; else him++; g.hud.title(`${you} to ${him}`, '', 1.4); g.snd?.cry('cheer', f.voice, { x: v.x, y: v.y + 1, z: v.z, force: 0.6 }); t.p.hp = t.p.hpMax; f.hp = f.hpMax; t.p.bleed = f.bleed = 0; }; W.onYield = (v) => { if (v === f || v === t.p) { if (fists) W.knock(v, 0, 0.2, 0.3, 90); fall(v); } }; let hf = f.hp, hp = t.p.hp, df = false, dp = false;
    yield* t.obj(id, { mark: t.over3(f), note: () => (fists ? `Fists: ${g.input.name('attack')}. Kick his legs away: ${g.input.name('kick')}. First to two` : 'First to three'), run: function* () { while (you < need && him < need && T < 180) { T += yield; const a = f.s === ST.down, b = t.p.s === ST.down; if (fists) { if (a && !df) fall(f); if (b && !dp) fall(t.p); } else { if (f.hp < hf - 1.5) fall(f); else if (t.p.hp < hp - 1.5) fall(t.p); } df = a; dp = b; hf = Math.max(f.hp, T - last < 1.1 ? 0 : f.hp); hp = t.p.hp; } } }); W.sport = false; W.onYield = null; g.hand.peace = true; won = you > him; if (won) g.kleos?.deed('contest_won', { who: f.who, note: fists ? 'wrestling' : 'a touch' }); t.still(f, 'stand'); say(won ? ['All right. All right! That’s my ear.', 'Again. No? No. Quite right.'] : ['There, there. Sit down. Have some water.', 'You were thinking. I saw you think.'], f);
  }
  w.cup = won; g.hud.title(won ? 'First' : 'Not first', won ? G_.won : G_.lost, 6); yield* t.wait(5.5);
}, (t: Telling) => { if (id === 'cars') { const C = courseOn(t.g); t.bare({ x: C.x + 4, z: C.z + 4, yaw: C.yaw, peace: true, hour: 'gold', arms: '-+-' }); return; } if (id === 'race') { const m = track(t); t.bare({ x: m.x, z: m.z, yaw: m.yaw, peace: true, hour: 'gold', arms: '-+-' }); } else { const [x, z, yaw] = arena(t); t.bare({ x, z, yaw, peace: true, hour: 'gold', ...(id === 'touch' ? {} : { arms: '-+-' }) }); } if (id !== 'touch') strip(t); }]];
/** They were held, and everybody feels the better for it. */
export function played(w: WarState) { const G = owed(w)?.great; if (G) G.feted = true; else w.games = (w.band?.lost ?? []).filter((q) => !q.away).length; for (const q of w.band?.men ?? []) q.trust = cl(q.trust + (w.cup ? 0.8 : 0.5)); const k = w.side ? 'heartT' : 'heartA'; w.s[k] = cl(w.s[k] + 0.35); if (w.cup) w.glory += 60; }
/** Who, of those who have decided about him, is still there. */
export const sworn = (w: WarState) => (w.band?.men ?? []).filter(grown).map((q) => `${q.who.name}, who ${habitOf(q.habit).is}`);
