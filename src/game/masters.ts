// Thirteen people who are better at it than you, and what each of them will show you: three trials apiece, timed, and begun again in a breath.
import { clamp } from '../core/math.ts';
import type { Mood } from '../audio/api.ts';
import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import type { Goal } from '../ui/hud.ts';
import { heading, type Menu } from '../ui/menu.ts';
import { el } from '../ui/hud.ts';
import { choice, say } from '../ui/pages.ts';
import type { Game, Mode } from './game.ts';
import { Kleos } from './kleos.ts';
import type { Action } from './input.ts';
import { BAN, type Ban, HOW, mastered, markOf, MARKS, NEED, type Need, TAUGHT, type Trial, TRIALS } from './lore/masters.ts';
import { fateOf } from './lore/fates.ts';
import { HEROES, type HeroId } from './lore/names.ts';
import { TELLS } from './lore/tells.ts';
import { HEROES as FIGHTS } from '../ai/school.ts';
const tellsOf = (id: string) => [...new Set((FIGHTS[id] ?? []).flatMap((q) => q.line.map((p) => p.sig)).filter((q): q is string => !!q && !!TELLS[q]))];
import { PLACES } from './single.ts';
import { HEROKIT } from './troops.ts';
import { earned } from './honours.ts';

const SHOWN: Need[] = ['stand', 'flow'];
const FAIL: Record<Ban, string[]> = {
  hurt: ['Once too often. He stops, with the edge laid on you as one lays a hand.', 'That one would have counted.'], guard: ['Your shield’s up. He shakes his head.', 'You hid. He’d asked you not to.'], held: ['Too much of it. He wanted it quick.'], miss: ['You’re cutting grass, he says.', 'That was a good deal of air.'], step: ['You moved your feet. He’d asked you not to.'], kick: ['Not with your feet, he says. He seems rather hurt.'], down: ['You’re looking at the sky. It is quite blue.', 'He gives you his hand, and pulls you up.'], time: ['The shadow has got to the rope.'],
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, exact = (s: number) => `${s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}` : `${s.toFixed(1)} seconds`}`;

export class Master implements Mode {
  readonly id = 'single'; readonly level = true; readonly quiet = 2; readonly g: Game; readonly T: Trial; foe!: Fighter; you!: Fighter; secs = 0; tries = 0; /** what the last try ended on */ why: Ban | 'end' | null = null; result: 'won' | null = null; readonly got = new Map<Need, number>(); readonly bad = new Map<Ban, number>(); private lull = 0; private openT = -9; private airT = -9; /** when his last blow went by */ private byT = -9; private past = 0; /** the blow of his that you're stepping out of */ private side = -1; /** what has been explained */ private readonly told2 = new Set<string>(); private all = 0; private was: number[] = [0, 0]; private guard = false; private swungT = -1; private endT = 0; private off: (() => void) | null = null; private line = ''; onWon: ((t: Master) => void) | null = null; private told = '';
  constructor(g: Game, T: Trial) { this.g = g; this.T = T; }
  get mine() { return HEROES[this.T.foe].person.side === 'trojan' ? 0 : 1; }
  start() {
    const g = this.g, T = this.T, P = PLACES[T.place] ?? PLACES.between, A = g.army; g.clear(); g.setHour(T.hour, T.n * 7 + 3, false); A.awakeMax = [12, 16, 22, 28][g.view.q.tier]; const n = Math.round(P.crowd * [0.6, 0.8, 1.1, 1.4][g.view.q.tier]); A.deploy({ x: P.x, z: P.z, yaw: P.yaw, lanes: 1, width: 22, gap: 20, deep: 90, a: [{ troop: this.mine ? (T.foe === 'achilles' || T.foe === 'patroclus' ? 'myrmidon' : 'argive') : 'argive', n, lane: 0 }], t: [{ troop: 'trojan', n, lane: 0 }], seed: T.n + 11 }); A.halt = true; for (const b of A.bands) b.state = 'ring';
    this.you = this.put(); g.begin(this, new Kleos({ you: this.you.who, mode: 'single_combat', seed: T.n, hour: T.hour, where: P.where, battle: 'a day of truce' })); g.become(this.you, { kleos: false, yaw: A.facing(this.mine) }); this.wire(); g.W.sport = true; this.call(); g.hud.title(T.title, HEROES[T.foe].person.name, 3); g.hud.say(HEROES[T.foe].person.name, T.says, 7); this.lull = 3.2; return this;
  }
  private put() { const A = this.g.army, s = this.mine, [x, z] = A.at(s ? 3.6 : -3.6, 0); return this.g.man(s ? 'trojan' : 'argive', s, x, z, A.facing(s), { arms: this.T.you, brain: false, rank: 1.8 }); }
  private call() {
    const g = this.g, A = g.army, T = this.T, s = 1 - this.mine, far = T.his.startsWith('bow') ? 8.5 : 3.6, [x, z] = A.at(s ? far : -far, 0), [w, sh, sp] = T.his.split('+').map((q) => (q && q !== '-' ? q : null)), tr = HEROKIT[T.foe].traits; this.foe = g.man(T.foe, s, x, z, A.facing(s), { kit: { weapon: w, shield: sh ?? null, spare: sp ?? null }, traits: { skill: clamp(tr.skill * (0.35 + 0.65 * T.k), 0, 1), speed: 1 + (tr.speed - 1) * T.k, power: 1 + (tr.power - 1) * T.k, wind: 1 + (tr.wind - 1) * T.k, tough: tr.tough * (T.need.some(([k]) => k === 'beat') ? 2.2 : 1) } }); if (T.foe === 'paris' && w === 'bow') this.foe.missiles = 60; A.ring = null; A.challenge(this.you, this.foe, far > 6 ? 9 : 6.4); this.foe.brain!.aware = true;
  }
  /** The same again, at once: nobody learns anything from a loading page. */
  private again() {
    const g = this.g, was = this.you, him = this.foe; this.tries++; this.secs = 0; this.got.clear(); this.bad.clear(); this.guard = false; this.swungT = -1; this.openT = this.airT = -9; this.past = 0; g.W.litter.clear(); for (const f of [was, him]) { const i = g.heroes.indexOf(f); if (i >= 0) g.heroes.splice(i, 1); } g.W.remove(him); this.you = this.put(); this.you.who = was.who; g.become(this.you, { kleos: false, yaw: g.army.facing(this.mine) }); g.W.remove(was); this.call(); this.was = [0, 0]; this.lull = 1.1; g.hud.hush();
  }
  private add(k: Need, n = 1) { this.got.set(k, (this.got.get(k) ?? 0) + n); if (this.lull <= 0 && !this.result && this.T.need.some(([q, m]) => q === k && (this.got.get(k) ?? 0) <= m)) { this.g.hud.beat(); this.g.snd?.play('drum', { gain: 0.35, pitch: 1.4 }); } }
  private broke(k: Ban, n = 1) { if (this.lull > 0 || this.result) return; const have = (this.bad.get(k) ?? 0) + n; this.bad.set(k, have); const b = this.T.ban.find(([q]) => q === k); if (b && have > b[1]) this.fail(k); }
  private fail(k: Ban | 'end') { if (this.lull > 0 || this.result) return; this.why = k; const L = k === 'end' ? ['He stops with the edge a finger from your neck, and waits until you’ve noticed.', 'That would have been that. He helps you up.'] : FAIL[k]; this.line = L[this.tries % L.length]; this.g.hud.verse(this.line, true); this.lull = 2.4; this.g.W.truce = true; this.endT = -1; }
  /** What the fight says, listened to on the way past. */
  private wire() {
    const h = this.g.W.h, was = { hit: h.hit, blocked: h.blocked, broke: h.broke, swung: h.swung, bit: h.bit }, now = () => this.g.W.time;
    h.hit = (H: Hurt, f: Fighter) => {
      was.hit?.(H, f); if (this.lull > 0) return; if (f === this.you && H.by === this.foe) { this.side = -1; this.broke('hurt'); return; } if (f !== this.foe || H.by !== this.you) return; const b = this.you.blow; this.swungT = -1; this.add('hit'); /* the edges are bound: nothing here cuts, so it goes by how it was meant */ if (b.kind === 'slash') this.add('cut'); if (b.kind === 'thrust') this.add('thrust'); if (b.kind === 'over') this.add('over'); if (b.power > 0.45) this.add('held'); if (/head|face|neck/.test(H.place)) this.add('head'); else if (/thigh|knee|shin|foot/.test(H.place)) this.add('legs'); else if (/arm|hand|shoulder/.test(H.place)) this.add('hand'); else this.add('body');
      if (f.facing(this.you) > 1.1 || f.fooled > 0 || now() - this.byT < 1.1) { this.byT = -9; this.add('behind'); } if (now() - this.openT < 1.8) { this.openT = -9; this.add('answer'); } if (this.you.s === ST.leap || now() - this.airT < 0.5) this.add('air');
    };
    h.blocked = (by, att, perfect) => { was.blocked?.(by, att, perfect); if (att === this.foe) this.side = -1; if (by === this.you && perfect) { this.openT = now(); this.add('turn'); } if (att === this.you) this.swungT = -1; };
    h.broke = (f, what) => { was.broke?.(f, what); if (f === this.foe) { if (what === 'shield') { this.add('shield'); this.add('open'); } else if (what === 'guard') this.add('open'); } };
    h.bit = (by, t) => { was.bit?.(by, t); if (by === this.you && t === this.foe) this.add('open'); };
    h.swung = (f) => { was.swung?.(f); if (f === this.you) { this.swungT = now(); if (f.blow.power > 0.45) this.broke('held'); } };
    this.g.W.onYield = (t) => { if (this.lull > 0 || this.result) return; if (t === this.you) this.fail('end'); else if (t === this.foe) { this.add('beat'); this.g.W.knock(t, -Math.sin(t.yaw), 0.2, -Math.cos(t.yaw), 80); t.hp = t.hpMax * 0.7; } };
    this.off = () => { Object.assign(h, was); this.g.W.onYield = null; };
  }
  update(dt: number) {
    const g = this.g, W = g.W, p = this.you, f = this.foe, T = this.T, A = g.army; for (const b of A.bands) if (b.state !== 'ring') b.state = 'ring'; A.halt = true;
    if (this.result) { this.endT += dt; if (this.endT > 3.2 && this.onWon) { const w = this.onWon; this.onWon = null; w(this); } return; }
    if (this.lull > 0) { this.lull -= dt; W.truce = true; if (this.lull <= 0) { if (this.endT < 0) { this.endT = 0; this.again(); W.truce = true; } else { W.truce = false; g.hud.verse('Now.', true); } } this.show(); return; }
    this.secs += dt; this.all += dt; this.how(); const now = W.time; if (p.s === ST.leap) this.airT = now; for (const [i, q] of [p, f].entries()) { const s = q.s; if (s !== this.was[i]) { if (s === ST.down) { if (i) this.add('down'); else this.broke('down'); } if (!i && (s === ST.dodge || s === ST.roll)) this.broke('step'); if (!i && s === ST.kick) this.broke('kick'); this.was[i] = s; } }
    const by = f.past === p && f.pastT !== this.past, went = this.side === f.swings && f.s !== ST.strike; /* by a hair, or by a yard: he struck at you and you weren't there */ if (by || went) { this.past = f.pastT; this.side = by ? -2 - f.swings : -1; this.openT = this.byT = now; this.add('slip'); } else if ((p.s === ST.dodge || p.s === ST.roll) && f.s === ST.strike && this.side !== -2 - f.swings && f.dist(p) < f.reach + 0.7) this.side = f.swings; const up = p.i.block && p.ward && p.kept !== p.swings /* taking a blow back isn't hiding */; if (up && !this.guard) this.broke('guard'); this.guard = up; if (this.swungT > 0 && now - this.swungT > 0.75) { this.swungT = -1; this.broke('miss'); }
    this.got.set('flow', Math.max(this.got.get('flow') ?? 0, p.flow)); this.got.set('stand', Math.floor(this.secs)); const lim = T.ban.find(([k]) => k === 'time'); if (lim && this.secs > lim[1]) this.fail('time'); if (!p.alive) return;
    if (this.lull <= 0 && T.need.every(([k, n]) => (this.got.get(k) ?? 0) >= n)) this.won(); this.show();
  }
  /** Nobody should fail because he hasn't been told which finger to use. */
  private how() {
    const L = this.T.need.filter(([k, n]) => HOW[k] && !this.told2.has(k) && (this.got.get(k) ?? 0) < n && (this.got.get(k) ?? 0) < 2); if (!L.length || this.all < 12 + 16 * this.told2.size) return; const k = L[0][0]; this.told2.add(k); this.g.hud.hint(HOW[k]!.replace(/\{(\w+)\}/g, (_, a) => this.g.input.name(a as Action)), 9);
  }
  private won() { const g = this.g, S = g.save, T = this.T, m = (S.masters ??= {}), best = m[T.id]; this.result = 'won'; this.endT = 0; g.W.truce = true; const all = !mastered(m).includes(T.foe); if (!best || this.secs < best) m[T.id] = Math.max(0.1, Math.round(this.secs * 10) / 10); this.told = all && mastered(m).includes(T.foe) ? TAUGHT[T.foe].line : ''; if (g.kleos) g.kleos.rec.won = true; for (const h of earned(S, null)) g.hud.honour(h.name, h.line); g.keep(); if (this.foe.brain) this.foe.brain.duty = 'hold'; g.snd?.cry('cheer', this.you.voice, { x: this.you.x, y: this.you.y + 1, z: this.you.z, force: 1 }); for (const q of g.W.men) if (q !== this.you) q.cheer = 4; g.hud.title(MARKS[markOf(T, this.secs)], exact(this.secs), 3); this.show(); }
  get taught() { return this.told; }
  private show() {
    const T = this.T, L: Goal[] = T.need.map(([k, n]) => { const have = Math.min(n, this.got.get(k) ?? 0); return { text: NEED[k], note: n > 1 ? (SHOWN.includes(k) ? `${have} of ${n}${k === 'stand' ? ' seconds' : ''}` : `${have} of ${n}`) : undefined, state: have >= n ? 'done' : 'on', part: n > 1 ? have / n : undefined }; }); for (const [k, n] of T.ban) { const b = this.bad.get(k) ?? 0; L.push({ text: BAN[k], note: k === 'time' ? `${clock(Math.max(0, n - this.secs))} left` : n ? `${n - b >= 0 ? n - b : 0} left` : undefined, state: b > n ? 'lost' : 'on' }); }
    const k = this.secs <= T.gold ? `Gold until ${clock(T.gold)}` : this.secs <= T.silver ? `Silver until ${clock(T.silver)}` : 'Bronze'; L.push({ text: clock(this.secs), note: k }); const key = JSON.stringify(L); if (key !== this.key) { this.key = key; this.g.hud.setGoals(L); }
  }
  private key = '';
  heir() { return null; }
  over() { this.fail('end'); }
  music(): [Mood, number?] { return this.result ? ['victory'] : ['duel', clamp(0.35 + this.secs / 90, 0, 1)]; }
  end() { this.off?.(); this.off = null; this.g.W.sport = false; this.g.W.truce = false; this.g.army.halt = false; }
}

/** All of them, and how far one has got with each. */
export function mastersPage(m: Menu, at?: HeroId) {
  const S = m.g.save, M = S.masters ?? {}, p = el('div'), c = el('div', 'col wide', '', p), ids = [...new Set(TRIALS.map((t) => t.foe))], n = TRIALS.filter((t) => M[t.id]).length, gold = TRIALS.filter((t) => markOf(t, M[t.id]) === 3).length; heading('The Masters', c); say('p', 'On days of truce the best of them would take on anybody, with the edges bound in cloth. Each has three things to show you. When you’ve done all three of somebody’s you may begin a long war with what they taught you.', c); say('p', `${n} of ${TRIALS.length} done${gold ? `, ${gold} in gold` : ''}.`, c, 'soft');
  let first: HTMLElement | null = null; const know = mastered(M); for (const side of [0, 1]) { el('h3', '', side ? 'From the city' : 'From the ships', c); const l = el('div', 'list masters', '', c); for (const id of ids.filter((h) => (HEROES[h].person.side === 'trojan') === !!side)) { const done = TRIALS.filter((t) => t.foe === id && M[t.id]).length, b = choice(l, HEROES[id].person.name, () => heroPage(m, id), { note: know.includes(id) ? 'All three' : done ? `${done} of 3` : HEROES[id].epithets[0] }); if (id === at || !first) first = b; } }
  const f = el('div', 'row stick-foot', '', c); choice(f, 'Back', () => m.title(), { quiet: true }); m.pages.show({ el: p, theme: 'dark', back: () => m.title(), first });
}
function heroPage(m: Menu, id: HeroId) {
  const M = m.g.save.masters ?? {}, p = el('div'), c = el('div', 'col', '', p), H = HEROES[id], L = TRIALS.filter((t) => t.foe === id), back = () => mastersPage(m, id), F = fateOf(TAUGHT[id].fate); heading(H.person.name, c); say('p', H.epithets[0], c, 'soft'); let first: HTMLElement | null = null;
  const l = el('div', 'list', '', c); for (const t of L) { const open = t.n === 1 || !!M[L[t.n - 2].id], k = markOf(t, M[t.id]), b = choice(l, t.title, () => void play(m, t), { note: k ? `${MARKS[k]}. ${exact(M[t.id])}` : open ? 'Not yet' : 'After the one before it', big: true }); if (!open) (b as HTMLButtonElement).disabled = true; else if (!first || !k) first = b; say('p', rules(t), l, 'soft'); }
  const K = tellsOf(id).filter((q) => m.g.save.seen.includes('rule_tell_' + q)); if (K.length) { say('h3', 'What you’ve found out', c); for (const q of K) say('p', TELLS[q], c, 'soft'); }
  if (F) say('p', L.every((t) => M[t.id]) ? `${TAUGHT[id].line} You may begin a long war with “${F.name}”: ${F.plain}` : `Do all three, and you may begin a long war with “${F.name}”: ${F.plain}`, c, 'soft'); choice(el('div', 'row', '', c), 'Somebody else', back, { quiet: true }); m.pages.show({ el: p, theme: 'dark', back, first });
}
export const rules = (t: Trial) => { const low = (s: string) => s[0].toLowerCase() + s.slice(1), W = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times']; return `${t.need.map(([k, n], i) => (i ? low : (s: string) => s)(k === 'stand' ? `Stay on your feet for ${n} seconds` : k === 'flow' ? `Strike ${n} on the beat` : NEED[k] + (n > 1 || !/^(Break|Beat|Put)/.test(NEED[k]) ? ` ${W[n] ?? `${n} times`}` : ''))).join(', and ')}. ${t.ban.map(([k, n]) => (k === 'time' ? `You have ${n} seconds.` : n ? `${{ hurt: 'You may be hit', guard: 'You may raise your guard', held: 'You may hold a blow back', miss: 'You may swing at nothing', step: 'You may dodge', kick: 'You may kick', down: 'You may fall' }[k]} ${W[n] ?? `${n} times`}.` : `${BAN[k]}.`)).join(' ')} Silver ${clock(t.silver)}, gold ${clock(t.gold)}.`.replace(/ {2,}/g, ' '); };
export async function play(m: Menu, t: Trial) { const run = () => m.go(t.title, () => { const M = new Master(m.g, t); M.onWon = (w) => done(m, w); return M.start(); }, run, t.says); await run(); }
function done(m: Menu, w: Master) {
  const g = m.g, t = w.T, S = g.save, best = S.masters?.[t.id] ?? w.secs, k = markOf(t, w.secs), p = el('div'), c = el('div', 'col', '', p), next = TRIALS.find((q) => q.foe === t.foe && q.n === t.n + 1), go = async (f: () => void) => { m.pages.show(null); await g.fade(1, 0.4); g.begin(null); g.hud.show(false); g.state = 'menu'; f(); void g.fade(0, 0.6); }; g.state = 'menu'; g.hud.show(false); heading(t.title, c); say('p', t.after, c); say('p', `${MARKS[k]}, in ${exact(w.secs)}${best < w.secs ? `. Your best is ${exact(best)}` : w.tries ? `. It took you ${w.tries + 1} goes` : ', at the first go'}.${k < 3 ? ` ${MARKS[k + 1]} is ${exact(k === 1 ? t.silver : t.gold)}.` : ''}`, c, 'soft');
  if (w.taught) { const F = fateOf(TAUGHT[t.foe].fate); say('p', `${w.taught}${F ? ` You may begin a long war with “${F.name}”.` : ''}`, c); } const l = el('div', 'list', '', c), a = next ? choice(l, next.title, () => void play(m, next), { big: true, note: 'The next thing he has to show you' }) : null, b = choice(l, k < 3 ? 'Quicker' : 'Again', () => void play(m, t)); choice(l, 'The Masters', () => void go(() => mastersPage(m, t.foe)), { quiet: true }); m.pages.show({ el: p, theme: 'dark', back: () => void go(() => mastersPage(m, t.foe)), first: a ?? b });
}
