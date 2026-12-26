// The eight at your fire: who goes with you, how he is out there, what becomes of him, and which of them you turn into.
import { clamp, Rng } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Battle } from './battle.ts';
import type { Hour, Person } from './deeds.ts';
import type { Game } from './game.ts';
import { labour } from './greatdays.ts';
import { BAND, habitOf, HABITS, type Scene, SCENES } from './lore/band.ts';
import { fullName, makePerson, NamePool } from './lore/names.ts';
import { equip, type Kept, keptOf, type WarState } from './longwar.ts';
import { muster, TROOPS, WORD } from './troops.ts';

export interface Mate { who: Person; troop: string; arms: string; habit: string; /** out of this comes his face, and it is always the same face */ seed: number; kit: Kept | null; hp: number; limb: number[]; /** days he has gone out with you */ days: number; kills: number; /** what he thinks of you, 0..10; from six on he is a different man */ trust: number; since: number }
export interface Lost { who: Person; habit: string; day: number; where: string; /** he isn't dead: somebody sent him home */ away?: boolean }
export interface Band { men: Mate[]; lost: Lost[]; /** who goes out next */ go: string[]; seen: string[]; /** the last evening there was something to settle */ sat?: number }
export const MOST = 4, GROWN = 6;
const KIND: Record<string, [string[], string]> = { first: [['ithacan', 'levyA', 'levyT', 'levyT'], 'javelin+pelta+xiphos'], stays: [['argive', 'argive', 'trojan', 'trojan'], 'dory+aspis+xiphos'], runs: [['argive', 'levyA', 'levyT', 'trojan'], ''], talks: [['arcadian', 'levyA', 'phrygian', 'levyT'], ''], left: [['mycenaean', 'mycenaean', 'dardanian', 'dardanian'], 'dory+tower+xiphos'], linen: [['levyA', 'ithacan', 'levyT', 'levyT'], 'xiphos+pelta+dagger'], thief: [['ithacan', 'arcadian', 'phrygian', 'thracian'], ''], counts: [['argive', 'mycenaean', 'trojan', 'dardanian'], 'dory+aspis+xiphos'], angry: [['salaminian', 'salaminian', 'thracian', 'phrygian'], ''], lucky: [['myrmidon', 'argive', 'trojan', 'dardanian'], ''], old: [['argive', 'myrmidon', 'trojan', 'trojan'], 'xiphos+aspis+dagger'], boy: [['levyA', 'levyA', 'levyT', 'levyT'], 'club+pelta'] };
const TR: Record<string, Partial<Fighter['tr']>> = { first: { tough: 0.85, speed: 1.05 }, stays: { nerve: 1, tough: 1.15 }, talks: { nerve: 0.8 }, left: { tough: 1.3, poise: 1.5, speed: 0.95 }, linen: { skill: 0.32, tough: 0.95 }, angry: { power: 1.3, nerve: 1, tough: 1.2, wind: 1.3 }, old: { skill: 0.82, speed: 0.92, wind: 0.8, nerve: 1 }, boy: { skill: 0.3, power: 0.88, tough: 0.85, speed: 1.06 } };

const enlist = (w: { side: number; day: number }, b: Band, habit: string, r: Rng, pool: NamePool): Mate => { const [t, arms] = KIND[habit], troop = r.pick(t.slice(w.side * 2, w.side * 2 + 2)), T = TROOPS[troop], arm = arms || r.pick(T.arms_), who = makePerson(r, T.side, T.people, { weapon: WORD[arm.split('+')[0]] ?? 'spear', daughter: false, pool }); void b; return { who, troop, arms: arm, habit, seed: r.int(1, 1e6), kit: null, hp: 1, limb: [1, 1, 1, 1, 1, 1], days: 0, kills: 0, trust: 3, since: w.day }; };
/** The man himself, as he always looks. */
export function bodyOf(g: Game, q: Mate, side: number, x: number, z: number, yaw: number, arms?: string): Fighter | null { const M = muster(TROOPS[q.troop], new Rng(q.seed), 1.5, arms ?? q.arms); try { return g.man(q.troop, side, x, z, yaw, { person: q.who, arms: arms ?? q.arms, kit: M.kit, voice: M.voice, traits: M.traits }); } catch { return null; } }
/** Somebody from the other side, who has sat down. */
export function enlistAs(w: WarState, who: Person, r: Rng) { const b = w.band; if (!b || b.men.length >= 8) return; const have = new Set(b.men.map((q) => q.habit)), m = enlist(w, b, r.pick(HABITS.filter((h) => !have.has(h.id)).map((h) => h.id)), r, new NamePool()); if (b.men.some((q) => q.who.name === who.name)) return; m.who = { ...who }; m.trust = 4; b.men.push(m); if (b.go.length < MOST) b.go.push(m.who.name); }
const poolOf = (b: Band) => new NamePool().add(...b.men.map((q) => q.who.name), ...b.lost.map((q) => q.who.name));
/** The first evening. Out of twelve sorts of people there are eight, so that the next war's fire has others at it. */
export function gather(w: { side: number; day: number; seed: number; you?: Person | null }): Band { const r = new Rng(w.seed * 77 + 5), b: Band = { men: [], lost: [], go: [], seen: [] }, pool = new NamePool(); if (w.you) pool.add(w.you.name); for (const h of r.shuffle(HABITS.map((q) => q.id)).slice(0, 8)) b.men.push(enlist(w, b, h, r, pool)); b.go = b.men.slice(0, MOST).map((q) => q.who.name); return b; }
export const grown = (q: { trust: number; habit?: string; days?: number }) => q.trust >= GROWN || (q.habit === 'boy' && (q.days ?? 0) >= 8);
export const fit = (q: Mate) => q.hp >= 0.35;
/** Those who are to go tomorrow and can. */
export const going = (b: Band) => b.go.map((n) => b.men.find((q) => q.who.name === n)).filter((q): q is Mate => !!q && fit(q)).slice(0, MOST);
export const state = (q: Mate) => (q.hp < 0.35 ? 'can’t stand' : q.hp < 0.6 ? 'badly hurt' : q.hp < 0.85 ? 'hurt' : 'well');
const tell = (s: string, n: string, h = '') => s.replaceAll('{n}', n).replaceAll('{h}', h);

/** A night: those who are hurt mend, and now and then there's somebody new. What is worth saying comes back. */
export function night(w: WarState, went: readonly string[] = []): string[] {
  const b = w.band; if (!b) return []; const r = new Rng(w.seed * 13 + w.day * 409), o: string[] = [], leech = b.men.find((q) => q.habit === 'linen'), k = leech ? (grown(leech) ? 0.16 : 0.08) : 0; for (const q of b.men) { q.hp = clamp(q.hp + 0.14 + k + (went.includes(q.who.name) ? 0 : 0.12), 0, 1); q.limb = q.limb.map((v) => Math.min(1, v + 0.3)); }
  if (b.men.length < 8 && (b.men.length < 4 || w.day % 2 === 0)) { const have = new Set(b.men.map((q) => q.habit)), free = HABITS.filter((h) => !have.has(h.id)).map((h) => h.id), unmet = free.filter((h) => !b.lost.some((q) => q.habit === h)), m = enlist(w, b, r.pick(unmet.length ? unmet : free), r, poolOf(b).add(...(w.you ? [w.you.name] : []))); b.men.push(m); if (b.go.length < MOST) b.go.push(m.who.name); o.push(tell(r.pick(BAND.fresh), fullName(m.who), habitOf(m.habit).is) + ' ' + habitOf(m.habit).comes); } return o;
}
/** He was one of them, and now he's you. */
export function become(w: WarState, name: string): boolean { const b = w.band, i = b?.men.findIndex((q) => q.who.name === name) ?? -1; if (!b || i < 0) return false; const q = b.men.splice(i, 1)[0]; b.go = b.go.filter((n) => n !== name); w.you = q.who; w.id = q.troop; w.alt = false; w.arms = q.arms; w.kit = q.kit; w.hp = Math.max(0.5, q.hp); w.limb = [...q.limb]; w.own = q.habit; w.scars = []; return true; }

// ---------------------------------------------------------------- the evenings
export function sceneOf(w: WarState): { s: Scene; a: Mate; b?: Mate } | null {
  const b = w.band; if (!b || b.sat === w.day) return null; const died = b.lost.some((q) => !q.away && q.day === w.day), by = (h?: string) => b.men.find((q) => q.habit === h), l = SCENES.filter((s) => !b.seen.includes(s.id) && by(s.a) && (!s.b || by(s.b)) && (s.when === undefined || (s.when === 'dead' ? died : s.when === 'won' ? !!w.last?.won : w.last?.won === false))), now = l.filter((s) => s.when), from = now.length ? now : l; if (!from.length) return null; const s = from[(w.seed + w.day * 7) % from.length]; return { s, a: by(s.a)!, b: by(s.b) };
}
export const spoken = (t: string, a: Mate, b?: Mate) => t.replaceAll('{a}', a.who.name).replaceAll('{b}', b?.who.name ?? '');
/** What was said has been said. */
export function act(w: WarState, doing: string, a: Mate, b?: Mate): void {
  const B = w.band!, s = w.s, mine = w.side ? 'heartT' : 'heartA', his = w.side ? 'heartA' : 'heartT'; const cl = (v: number) => clamp(v, 0, 10);
  for (const t of doing.split(' ')) { let m: RegExpExecArray | null;
    if ((m = /^(a|b|all)([+-]\d+)$/.exec(t))) { for (const q of m[1] === 'all' ? B.men : [m[1] === 'a' ? a : b]) if (q) q.trust = cl(q.trust + +m[2]); }
    else if ((m = /^hp:(a|b|all)([+-][\d.]+)$/.exec(t))) { for (const q of m[1] === 'all' ? B.men : [m[1] === 'a' ? a : b]) if (q) q.hp = clamp(q.hp + +m[2], 0.1, 1); }
    else if ((m = /^hurt:me([+-][\d.]+)$/.exec(t))) w.hp = clamp(w.hp + +m[1], 0.3, 1); else if ((m = /^heart([+-][\d.]+)$/.exec(t))) s[mine] = cl(s[mine] + +m[1]); else if ((m = /^theirs([+-][\d.]+)$/.exec(t))) s[his] = cl(s[his] + +m[1]);
    else if ((m = /^glory([+-]\d+)$/.exec(t))) w.glory = Math.max(0, w.glory + +m[1]); else if ((m = /^boon:(\w+)$/.exec(t))) w.boons.push(m[1]); else if (t === 'lore' || t === 'omen') w.boons.push(t); else if (t === 'mercy') w.spared++; else if ((m = /^away:(a|b)$/.exec(t))) { const q = m[1] === 'a' ? a : b; if (q) { B.men = B.men.filter((x) => x !== q); B.go = B.go.filter((n) => n !== q.who.name); B.lost.push({ who: q.who, habit: q.habit, day: w.day, where: '', away: true }); } } else throw new Error(`what is ${t}?`); }
}
/** How it was with each of them, when it's over: 0 their side has won, 1 lost, 2 neither. */
export function ends(b: Band, how: 0 | 1 | 2): string[] { return [...b.men.map((q) => `${q.who.name}, who ${habitOf(q.habit).is}. ${habitOf(q.habit).ends[how]}`), ...b.lost.map((q) => (q.away ? `${q.who.name} went home on day ${q.day}, and was angry about it for years.` : `${q.who.name}, on day ${q.day}${q.where ? `, at ${q.where}` : ''}. ${habitOf(q.habit).gone}`))]; }

// ---------------------------------------------------------------- out there
const DARK: Hour[] = ['night', 'dusk', 'storm'];
interface Out { q: Mate; f: Fighter; slot: { x: number; z: number }; /** seconds he has been lying there, or -1 */ down: number; falls: number; idle: number; k: number; used: number; luck: boolean; carried: boolean; kills0: number }
/** Those of them who are on the field today. */
export class Company {
  readonly out: Out[] = []; private b: Battle; private w: WarState; private you: Fighter; private lift: ReturnType<typeof labour>; private t = 0; private warnT = 0; private saved = false; private r: Rng; private told = new Set<string>();
  constructor(b: Battle, w: WarState) {
    this.b = b; this.w = w; const g = b.g; this.r = new Rng(w.seed + w.day * 61); this.you = g.hand.f; const own = [w.own ?? ''];
    const SL = [[-1.35, -0.55], [1.4, -0.8], [-0.8, -2], [0.9, -2.2]]; going(w.band!).forEach((q, i) => {
      const p = g.hand.f, a = p.yaw, [sx, sz] = q.habit === 'left' ? [-1.05, -0.1] : SL[i], x = p.x + Math.cos(a) * sx + Math.sin(a) * sz, z = p.z - Math.sin(a) * sx + Math.cos(a) * sz, M = muster(TROOPS[q.troop], new Rng(q.seed), 1.5, q.arms); let f: Fighter; const more = grown(q), T = TR[q.habit] ?? {}, up = q.habit === 'boy' ? Math.min(0.55, q.days * 0.06) : Math.min(0.2, q.days * 0.015) + (more ? 0.08 : 0);
      try { f = g.man(q.troop, b.me, x, z, a, { person: q.who, arms: q.arms, kit: { ...M.kit }, voice: M.voice, traits: { ...M.traits, nerve: 0.8, ...T, skill: Math.min(0.92, (T.skill ?? Math.max(0.5, M.traits.skill)) + up), tough: (T.tough ?? 1) * 1.35 } }); } catch { return; }
      if (q.habit === 'old') { f.a.look.hair = [0.45, 0.42, 0.38]; f.a.look.age = 0.95; f.a.dress(); } if (q.habit === 'boy') { f.a.look.beard = 0; f.a.look.age = 0.05; f.a.c.scale *= 0.95; f.a.dress(); } equip(g, f, { kit: q.kit, hp: Math.max(0.4, q.hp), limb: q.limb }); if (q.habit === 'first') { f.missiles = Math.max(f.missiles, 1); f.brain!.temper.thrower = 1; } if (q.habit === 'angry') f.brain!.temper.bold = 1; f.floor = f.hpMax * 0.04; f.keep = true; b.bring(f); f.brain!.slot = { x: sx, z: sz }; this.out.push({ q, f, slot: { x: sx, z: sz }, down: -1, falls: 0, idle: 0, k: 0, used: 0, luck: q.habit !== 'lucky', carried: false, kills0: f.kills });
    });
    this.lift = labour(b, { text: () => `Get ${this.near()?.q.who.name ?? 'him'} on his feet`, secs: 1.7, act: 'bind', ok: () => !!this.near(), done: () => { const o = this.near(); if (o) this.raise(o, true); } });
    { const p = g.hand.f, h = own[0]; if (h === 'first') p.missiles += 3; if (h === 'linen') p.linen += 2; } if (own[0] === 'thief' || this.has('thief', true)) { g.hand.f.linen++; g.hand.f.missiles = Math.max(g.hand.f.missiles, 2); } if (this.has('old', true)) for (const o of this.out) if (o.f.brain) o.f.brain.skillUp = 0.06; g.ticks.push((dt) => this.tick(dt));
  }
  /** Those of them who are dead, and where they were left. */
  graves() { return this.out.filter((o) => !o.f.alive).map((o) => ({ who: o.q.who.name, x: o.f.x, z: o.f.z })); }
  has(h: string, more = false) { return this.out.some((o) => o.q.habit === h && o.f.alive && o.down < 0 && !o.carried && (!more || grown(o.q))); }
  private near(): Out | null { const p = this.b.g.hand.f; let best: Out | null = null, bd = 2.3; for (const o of this.out) if (o.down >= 0 && o.f.alive && !o.f.gone) { const d = o.f.dist(p); if (d < bd) { bd = d; best = o; } } return best; }
  private say(o: Out, line: string) { this.b.g.hud.say(o.q.who.name, line); }
  /** Up again, and good for a while; a second time he's sent home. */
  private raise(o: Out, me: boolean) {
    const f = o.f, B = f.brain!, g = this.b.g; g.hud.unpoint('m' + f.id); o.down = -1; f.out = false; f.a.c.act = ''; f.bleed = 0; B.will = null; if (me) o.q.trust = clamp(o.q.trust + 1, 0, 10); g.kleos?.deed('saved', { who: f.who }); if (o.falls >= 2) { o.carried = true; f.out = true; const [x, z] = g.army.at(this.b.me ? 58 : -58, 0); B.duty = 'still'; B.will = () => { B.steer(g.W, x, z, 0.45); }; f.hp = f.hpMax * 0.25; if (!this.told.has(f.who.name)) { this.told.add(f.who.name); this.say(o, 'I can walk. Go on. I can walk.'); } return; } f.hp = f.hpMax * 0.5; f.st = 60; f.safe = 1.5; f.fear = 0; this.b.bring(f); B.slot = o.slot; this.say(o, habitOf(o.q.habit).up);
  }
  private fell(o: Out) { const f = o.f, B = f.brain!, g = this.b.g; o.down = 0; o.falls++; f.out = true; f.bleed = 0; f.hp = Math.max(1, f.floor); f.i.clear(); f.i.block = f.i.guard = false; B.duty = 'still'; B.leader = null; B.will = () => { f.i.guard = false; f.i.mx = f.i.mz = 0; if (f.s === ST.free) f.a.c.act = 'ground'; }; this.say(o, habitOf(o.q.habit).down); g.hud.point('m' + f.id, f.x, f.y + 1.3, f.z, f.who.name); }
  private tick(dt: number) {
    const b = this.b, g = b.g, W = g.W, p = g.hand.f, live = b.phase === 'fight' && !b.result; if (g.mode !== b) return; this.t += dt; this.lift.step(dt); const night = DARK.includes(b.o.hour);
    if (p !== this.you) { this.you = p; for (const o of this.out) if (o.f !== p && o.f.alive && o.down < 0 && !o.carried) { b.bring(o.f); if (o.f.brain) o.f.brain.slot = o.slot; } }
    for (const o of this.out) {
      const f = o.f, B = f.brain, h = o.q.habit, more = grown(o.q); if (!f.alive || f === p || !B) { if (o.down >= 0) { g.hud.unpoint('m' + f.id); o.down = -1; } continue; }
      if (o.down >= 0) { o.down += dt; g.hud.point('m' + f.id, f.x, f.y + 1.3, f.z, `${f.who.name}, ${Math.max(0, Math.ceil(60 - o.down))}`); if (this.out.some((q) => q !== o && q.q.habit === 'stays' && grown(q.q) && q.down < 0 && q.f.alive && !q.carried && q.f.dist(f) < 2.6)) o.k += dt; if (o.k > 7) { o.k = 0; this.raise(o, false); } else if (o.down > 60) { f.floor = 0; f.out = false; o.down = -1; g.hud.unpoint('m' + f.id); W.kill(f, null); } continue; }
      if (o.carried) { if (f.dist(p) > 30) f.out = true; continue; }
      if (f.hp <= f.floor + 0.5) { if (!o.luck) { o.luck = true; f.hp = f.hpMax * 0.6; f.bleed = 0; f.safe = 1.2; f.a.shed(f.a.worn.find((n) => /corinth|open|kegel|conical|phryg/.test(n)) ?? ''); this.say(o, 'It went straight past me. Did you see that?'); for (const m of W.men) if (m.side === f.side && m !== f && !m.player && !m.hero && m.dist(f) < 2.4 && !m.keep) { m.hp *= 0.6; } } else { this.fell(o); continue; } }
      let foe: Fighter | null = null, fd = 99; for (const m of W.men) if (m.side !== f.side && m.up && !m.yielded && !m.out && m.brain?.duty !== 'flee') { const d = m.dist(f); if (d < fd) { fd = d; foe = m; } }
      // he drifts back when there's nothing to do where he is
      if (B.duty !== 'follow' && !B.will && fd > 9) { o.idle += dt; if (o.idle > 3) { o.idle = 0; b.bring(f); B.slot = o.slot; } } else o.idle = 0; if (!live) continue;
      switch (h) {
        case 'first': if (f.a.weapon === 'javelin' && !f.spare) f.spare = 'xiphos'; if ((o.k += dt) > (more ? 7 : 12) && f.s === ST.free && fd > 6 && fd < 15) { o.k = 0; if (f.a.weapon !== 'javelin') { f.spare = f.a.weapon ?? 'xiphos'; f.a.arm('javelin'); f.weigh(); } (B as unknown as { threw: boolean }).threw = false; if (more && p.target && p.target.dist(f) < 15) f.target = p.target; } break;
        case 'stays': { const d = this.out.find((q) => q !== o && q.down >= 0) ?? null; if (d && B.duty !== 'hold') { B.duty = 'hold'; B.leader = null; B.goal = { x: d.f.x, z: d.f.z, r: 1 }; B.leash = 5; } else if (!d && B.duty === 'hold') { b.bring(f); B.slot = o.slot; } break; }
        case 'runs': if (night && !more && !B.will && f.hp < f.hpMax * 0.55 && !o.used) { o.used = 1; const [x, z] = g.army.at(b.me ? 46 : -46, 0); let T = 24; g.hud.verse(`${f.who.name} has gone.`); B.will = (q) => { T -= q; B.steer(W, T > 8 ? x : g.hand.f.x, T > 8 ? z : g.hand.f.z, 1); if (T <= 0 || (T < 8 && f.dist(g.hand.f) < 4)) { B.will = null; f.hp = Math.max(f.hp, f.hpMax * 0.7); b.bring(f); B.slot = o.slot; this.say(o, 'I’m here. I’m here. Don’t say anything.'); } }; } break;
        case 'talks': { const L = g.army.lead(g.army.laneAt(f.x, f.z), b.me); if (L && L.morale < 0.9) L.morale += dt * 0.004; if (more && (o.k += dt) > 16 && foe && fd < 6) { o.k = 0; foe.fear = Math.min(1, foe.fear + 0.45); foe.st *= 0.6; W.snd?.cry('taunt', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); this.say(o, this.r.pick(['Is that your own nose? I am sorry.', 'I knew your aunt! So did everybody!', 'You’ve got it on back to front!', 'Go home! There’s somebody in your bed!', 'My mule’s got better legs, and it’s dead!'])); } if (!g.hud.speaking && (o.used += dt) > 21) { o.used = 0; this.say(o, this.r.pick(['And I said to him, that isn’t a goat.', 'Anyway. So there we were.', 'You’d have liked my uncle. Mind that one. Lovely man.', 'This reminds me of a wedding.', 'Cheese is different, you see. Cheese is alive.', 'No, wait, I’ve told it wrong. There were two of them.'])); } break; }
        case 'left': if (f.dist(p) < 2.6 && p.alive) { p.st = Math.min(p.stMax, p.st + dt * 5); if (more && !this.saved && p.hp < p.hpMax * 0.16 && p.hp > 0) { this.saved = true; p.hp = Math.max(p.hp, p.hpMax * 0.35); p.bleed = 0; p.safe = 2; f.hp *= 0.6; f.a.anim.jolt?.(0, 1.2, 0.6, 1.2); W.sound('block', f, 1, { a: 'bronze', b: 'hide' }); g.eye.shake(0.3); this.say(o, 'That one was mine, thank you.'); } } break;
        case 'linen': if (o.used < (more ? 4 : 2) && p.alive && p.hp < p.hpMax * 0.45 && f.dist(p) < 9 && !W.men.some((m) => m.side !== f.side && m.up && !m.yielded && m.dist(p) < 4.5)) { if (f.dist(p) > 1.5) B.steer(W, p.x, p.z, 0.9); else { f.a.c.act = 'bind'; if ((o.k += dt) > 1.6) { o.k = 0; o.used++; f.a.c.act = ''; p.hp = Math.min(p.hpMax, p.hp + p.hpMax * 0.35); p.bleed = 0; W.sound('strap', p, 0.7); this.say(o, this.r.pick(['Don’t look at it. Look at me. There.', 'That’ll hold. Don’t laugh for a day or two.', 'Hold still. Hold STILL.', 'I’ve sewn it to your shirt. Never mind.'])); } } } else if (f.a.c.act === 'bind') { f.a.c.act = ''; o.k = 0; } break;
        case 'counts': this.warnT -= dt; if (this.warnT <= 0 && p.alive) { const m = W.men.find((q) => q.side !== p.side && q.target === p && q.s === ST.wind && p.facing(q) > 1.7 && q.dist(p) < 3.5); if (m) { this.warnT = 6; this.say(o, this.r.pick(['Behind you!', 'Your back! Your back!', 'Turn round!'])); } } if (more && (o.k -= dt) <= 0) { o.k = 3; for (const c of b.captains) if (c.f.side !== b.me && c.f.alive && !c.f.gone) g.hud.point('cap' + c.f.id, c.f.x, c.f.y + 2.3, c.f.z, ''); else if (c.f.side !== b.me && !this.told.has('c' + c.f.id)) { this.told.add('c' + c.f.id); g.hud.unpoint('cap' + c.f.id); for (const q of g.army.bands) if (q.side !== b.me && q.lane === c.lane) q.morale = Math.max(0.05, q.morale - 0.1); } } break;
        case 'angry': if (foe && fd < (more ? 11 : 18) && B.duty === 'follow' && !(more && p.i.crouch)) { B.duty = 'fight'; B.leader = null; B.leash = 1e9; if (o.used++ === 0) W.snd?.cry('rage', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); } break;
        case 'lucky': if (more && !this.saved && p.alive && p.hp > 0 && p.hp < p.hpMax * 0.16) { this.saved = true; p.hp = p.hpMax * 0.3; p.bleed = 0; p.safe = 2; g.hud.verse('It went past. You can feel where it went past.', true); } break;
        case 'old': if (more && p.alive) for (const m of W.men) if (m.target === p && m.s === ST.wind && m.t < 0.04) m.shout = Math.max(m.shout, 0.7); for (const q of this.out) if (q !== o && q.f.brain && q.down < 0) q.f.brain.skillUp = Math.max(q.f.brain.skillUp, q.f.dist(f) < 6 ? 0.1 : 0); break;
        case 'thief': if (!o.used && live && this.t > 40 && !foe) { o.used = 1; this.say(o, 'You go on. I’ve just got to see to something.'); } break;
      }
    }
  }
  /** Which of them could go on, if he can't. */
  next(): Fighter[] { return this.out.filter((o) => o.f.alive && !o.f.gone && o.down < 0 && !o.carried && o.f.up).map((o) => o.f); }
  /** After it. */
  back(won: boolean, where: string): string[] {
    const w = this.w, B = w.band!, l: string[] = [], p = this.b.g.hand.f; for (const o of this.out) {
      const q = o.q, f = o.f, n = q.who.name; this.b.g.hud.unpoint('m' + f.id); if (f.player || f.who === p.who) { B.men = B.men.filter((x) => x !== q); B.go = B.go.filter((x) => x !== n); w.own = q.habit; continue; } q.kills += f.kills - o.kills0; const left = o.down >= 0;
      if (!f.alive || (left && !won && this.r.chance(0.45))) { B.men = B.men.filter((x) => x !== q); B.go = B.go.filter((x) => x !== n); if (!B.lost.some((x) => x.who === q.who)) B.lost.push({ who: q.who, habit: q.habit, day: w.day, where }); l.push(`${n} is dead. ${habitOf(q.habit).gone}`); const h = w.side ? 'heartT' : 'heartA'; w.s[h] = clamp(w.s[h] - 0.15, 0, 10); continue; }
      const was = grown(q); q.days++; q.trust = clamp(q.trust + (won ? 0.8 : 0.4) - (left ? 1.4 : 0), 0, 10); if (q.habit === 'boy') q.kit = null; else q.kit = keptOf(f); q.hp = left || o.carried ? 0.2 : clamp(f.hp / f.hpMax, 0.15, 1); q.limb = [...f.limb]; if (left || o.carried) l.push(tell(this.r.pick(BAND.home), n)); if (!was && grown(q)) l.push(`${tell(this.r.pick(BAND.grown), n)} ${habitOf(q.habit).more}`);
    } return l;
  }
}
