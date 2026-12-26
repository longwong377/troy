// The Song: eighteen parts, an old singer, and what you did when he got to the part about you.
import type { Mood } from '../audio/api.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { BandDef } from '../ai/army.ts';
import { Battle, type Ground, type Setup, type Task } from './battle.ts';
import { count, host } from './field.ts';
import type { Game, Mode } from './game.ts';
import { type Bout, Single } from './single.ts';
import { type Episode, EPISODES, epilogue } from './lore/episodes.ts';
import { HOUR_NAMES, MODES } from './lore/ui.ts';
import { type Echo, echoesOf, whence } from './lore/echoes.ts';
import { type Script, Story, streets, Teller } from './story.ts';
import { type Cam, cut, regard, unregard } from './film.ts';
import { HEROKIT } from './troops.ts';
import { el } from '../ui/hud.ts';
import { heading, type Menu, type Pick as Who } from '../ui/menu.ts';
import type { Person } from './deeds.ts';
import { choice, say } from '../ui/pages.ts';
import { STAGES } from './stages.ts';
import { OTHER_STAGES } from './other.ts';
import { OTHERS, otherOf } from './lore/other.ts';
import { Rng } from '../core/math.ts';

/** One step of an episode: its name in the text, where to stand him when it is begun from here, and what happens. */
export type Beat = [id: string, run: (t: Telling) => Script, set?: (t: Telling) => void];
export interface Do { mark?: Task['mark']; until?: () => boolean; run?: () => Script; note?: () => string; part?: () => number; max?: number; /** seconds before the reason for it is told */ late?: number }
/** An empty stage for the parts with no armies in them. */
class Bare extends Story { readonly id = 'song'; readonly where: Parameters<Bare['open']>[0]; constructor(g: Game, m: Menu, o: Parameters<Bare['open']>[0]) { super(g, m); this.where = o; } *script(): Script { yield; } start() { this.open(this.where); return this; } update() { /* the teller does it all */ } }

Object.assign(STAGES, OTHER_STAGES);
/** Not every part has a stage of its own: from where is this one really taken up again? */
export const stageAt = (id: string, at: number) => { const B = STAGES[id]; let i = Math.min(at, B.length - 1); while (i > 0 && !B[i][2]) i--; return i; };
export class Telling extends Teller {
  readonly ep: Episode; readonly marks: Set<string>; mode: Mode | null = null; private gen: Script | null = null; at = 0; readonly beats: Beat[]; mood: [Mood, number?] | null = null; private fin = false; readonly over: (won: boolean, mark?: string) => void; private spoken = new Set<string>(); lost: string | null = null; private k: Game['kleos'] = null;
  constructor(g: Game, m: Menu, ep: Episode, from: number, marks: Iterable<string>, over: (won: boolean, mark?: string) => void, beats?: Beat[]) { super(g, m, ep.n * 31 + from); this.ep = ep; this.marks = new Set(marks); this.beats = beats ?? STAGES[ep.id]; this.over = over; this.at = from; }
  /** the last night of a long war: he comes as he is, with what he has on */ war: { you: Who; day: number; dress: (f: Fighter) => void; /** he has come as far as this */ mark?: (beat: number) => void } | null = null;
  start() { this.gen = this.run(); this.gen.next(0); if (!this.mode) throw new Error(`${this.ep.id}: nothing on the stage`); this.g.hud.title(this.ep.title, this.war ? `Day ${this.war.day}` : `${this.ep.roman}. ${HOUR_NAMES[this.ep.hour]}.`, 5); return this.mode; }
  private *run(): Script { const first = this.beats[this.at]; let i = STAGES[this.ep.id] === this.beats ? stageAt(this.ep.id, this.at) : this.at; this.at = this.gone = i; (this.beats[i][2] ?? first[2])?.(this); for (; i < this.beats.length; i++) { this.at = i; if (this.g.eye.shot || this.g.hud.root.classList.contains('film')) cut(this); /* whatever the last part was shown through, this one is walked through */ if (this.war) this.war.mark?.(i); else { this.g.save.at = { id: this.ep.id, beat: i }; this.g.keep(); } this.sky(i, i === this.gone); this.gone = -1; this.echo(this.beats[i][0]); yield* this.beats[i][1](this); } yield* this.wait(2.5); this.done(true); }
  /** Something done in an earlier part is heard of again in this one, once there is a quiet moment for it. */
  private echo(beat: string) { this.due = echoesOf(this.ep.id, beat, this.marks); this.dueT = 6.5; } private due: Echo[] = []; private dueT = 0;
  private echoes(dt: number) { const g = this.g, e = this.due[0]; if (!e || g.hud.speaking || g.eye.shot || g.state !== 'play' || g.hud.root.classList.contains('film') || (this.dueT -= dt) > 0) return; this.due.shift(); this.dueT = 5; if (e.who) this.say(e.who, e.say); else g.hud.verse(e.say, true); const w = whence(e.mark); if (w) g.hud.hint(`This happened because of your choice in “${w}”.`, 7); }
  /** how easily he's seen: less with some people beside him, more with others */ ease = 1; private gone = -1; private sky(i: number, again: boolean) { this.g.temper.tell(this.ep.id, this.beats.map((b) => b[0]), i, again); }
  private tick = (dt: number) => { if (this.fin) return; this.echoes(dt); if (this.gen) { const r = this.gen.next(dt); if (r.done) this.gen = null; } if (!(this.mode instanceof Battle)) this.show(); };
  done(won: boolean, mark?: string) { if (this.fin) return; this.fin = true; this.g.W.truce = false; const k = this.g.kleos; if (k) k.rec.won = won; this.g.hud.unpointAll(); this.over(won, mark); }
  get you(): { id: string; side: number; alt: boolean; person?: Person } { if (this.war) { const y = this.war.you; return { id: y.id, side: y.side, alt: y.alt, person: y.person }; } return { id: this.ep.who as string, side: this.ep.side === 'trojan' ? 1 : 0, alt: false, person: PEOPLE[this.ep.id] }; }
  get side() { return this.war ? this.war.you.side : this.ep.side === 'trojan' ? 1 : 0; }

  // ---- stages
  private bind<T extends Mode>(m: T): T { const g = this.g; this.mode = m; g.ticks.push(this.tick); this.sky(this.at, true); if (this.k) g.kleos = this.k; else this.k = g.kleos; m.prompt = () => this.prompt(); m.use = () => this.useNow(); const music = m.music?.bind(m); m.music = () => this.mood ?? music?.() ?? ['eve', 0.3]; if (!(m instanceof Battle)) m.heir = () => null; m.over = () => this.done(false); if (this.war) { this.war.dress(g.hand.f); if (g.kleos) { g.kleos.rec.mode = 'long_war'; g.kleos.rec.day = this.war.day; } } return m; }
  private rec() { return { mode: this.war ? 'long_war' as const : 'song' as const, where: this.ep.where, battle: this.ep.battle, day: this.war?.day ?? this.ep.n }; }
  /** Two hosts and a ground. */
  battle(ground: string | Ground, o: Partial<Setup> & { size?: number; only?: string[]; foes?: string[]; alt?: boolean } = {}): Battle {
    const g = this.g, n = Math.round(count(g, 1) * (o.size ?? 1)), r = new Rng(this.ep.n * 7), lanes = typeof ground === 'string' ? 3 : ground.lanes, me = this.side, you = this.you.id in HEROKIT ? '' : this.you.id, L = Math.floor(lanes / 2), b = new Battle(g, { ground, hour: this.ep.hour, seed: this.ep.n * 13, you: { ...this.you, alt: o.alt, lane: L }, a: o.a ?? host(r, 0, lanes, n, me ? '' : you, L, me ? o.foes : o.only), t: o.t ?? host(r, 1, lanes, n, me ? you : '', L, me ? o.only : o.foes), title: this.ep.title, sub: `${this.ep.roman}.`, open: 'fight', rec: this.rec(), heirs: 6, challenges: 0, tasks: () => [], ...o }); b.scripted = true; b.tasks = this.tasks; b.start(); if (typeof ground !== 'string' && ground.id === 'among') streets(g); /* there is a way between the hulls, and nobody finds it by walking straight */ g.army.endless = true; this.bind(b); b.onOver = () => this.done(false); if (this.you.id in HEROKIT) b.heir = () => null; return b;
  }
  single(o: Partial<Bout> & Pick<Bout, 'foe'>): Single { const s = new Single(this.g, { you: this.you, place: 'between', hour: this.ep.hour, ladder: false, seed: this.ep.n, title: this.ep.title, sub: this.ep.roman, rec: this.rec(), ...o }); s.start(); this.bind(s); s.close = () => { /* the teller closes */ }; const up = s.update.bind(s); s.update = (dt) => { up(dt); }; s.g.hud.setGoals([]); s.plain = true; return s; }
  bare(o: Partial<Parameters<Bare['open']>[0]> & { x: number; z: number; yaw: number }) { const s = new Bare(this.g, this.m, { person: this.war ? undefined : this.you.person, id: this.you.id, side: this.side, hour: this.ep.hour, where: this.ep.where, battle: this.ep.battle, ...o }).start(); this.bind(s); return s; }

  // ---- telling
  cue(id: string) { if (this.spoken.has(id)) return; this.spoken.add(id); for (const c of this.ep.cues) if (c.at === id) this.say(c.who, c.say); }
  *obj(id: string, o: Do = {}): Script {
    const g = this.g, q = this.ep.objectives.find((x) => x.id === id)!; const why = () => { told = true; g.hud.verse(q.why, true); g.snd?.play('verse', { gain: 0.5 }); }; let told = false; if (!o.late) why(); const t = this.task(id, q.text, { mark: o.mark }); let t0 = 0, cued = false; const dress = () => { if (o.note) t.note = o.note(); if (o.part) t.part = o.part(); };
    if (o.run) { const r = o.run(); let s = r.next(); while (!s.done) { const dt = yield; t0 += dt; if (!told && t0 > o.late!) why(); if (!cued && t0 > 2) { cued = true; this.cue(id); } dress(); s = r.next(dt); } } else while (!o.until!()) { const dt = yield; t0 += dt; if (!cued && t0 > 2) { cued = true; this.cue(id); } dress(); if (o.max && t0 > o.max) break; }
    if (!cued) this.cue(id); t.state = 'done'; t.part = undefined; g.snd?.play('ui_ok', { gain: 0.4 }); g.hud.unpoint(id); const c = this.ep.choices.find((x) => x.at === id); if (c && !c.options.some((x) => this.marks.has(x.id))) { yield* this.wait(0.8); }
  }
  /** What will you do? Returns the mark it leaves. */
  *choose(id: string, see?: Cam): Script<string> { const c = this.ep.choices.find((x) => x.id === id)!; if (see) yield* regard(this, see); const i = yield* this.ask(c.ask, c.options.map((o) => ({ say: o.say }))), o = c.options[i]; if (see) unregard(this); for (const q of c.options) this.marks.delete(q.id); this.marks.add(o.id); this.last = o.then; this.g.kleos?.deed(/spared|bound|woke|pulled|freed|unhelmed|drag$|gave/.test(o.id) ? 'spared' : 'omen', { note: o.id }); return o.id; }
  private last = '';
  /** …and how that went. */
  *then(): Script { if (this.last) yield* this.read('', [this.last]); this.last = ''; }

  // ---- useful things
  /** Where the fighting is, once he has strayed from it. */
  fray = () => (this.g.mode instanceof Battle ? this.g.mode.fray() : null);
  /** How far along a beat is that asks for a number of men: yours in full, a share for those who go down near you, and a little for having stood there. */
  mean(k: number) { const g = this.g, n = g.kleos!.rec.kills, t0 = g.time, foe = 1 - g.hand.f.side, was = g.W.lost[foe]; return () => { const mine = g.kleos!.rec.kills - n, near = Math.max(0, g.W.lost[foe] - was - mine); return (mine + Math.min(near * 0.5, k * 0.6) + Math.min((g.time - t0) / 20, k * 0.75) * (mine > 0 ? 1 : 0.5)) / k; }; }
  /** Put some of them there, and set them on. */
  foes(ids: string[], x: number, z: number, o: { spread?: number; skill?: number; y?: number } = {}): Fighter[] { const p = this.p, l = ids.map((id, i) => { const a = (i / ids.length) * 6.283, r = ids.length > 1 ? o.spread ?? 1.3 : 0, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r, f = this.man(id, 1 - this.side, fx, fz, Math.atan2(p.x - x, p.z - z), o.skill === undefined ? {} : { traits: { skill: o.skill } }); this.hunt(f); return f; }); return l; }
  /** He knows where you are. */
  hunt(f: Fighter) { const B = f.brain; if (!B) return; B.duty = 'march'; const T = this; B.goal = { get x() { return T.p.x; }, get z() { return T.p.z; }, r: 1.6, run: true }; f.target = this.p; }
  left(l: Fighter[]) { return l.filter((f) => f.alive && !f.gone && f.brain?.duty !== 'flee').length; }
  /** Arrows, or stones, coming down where he is. */
  rain(n: number, from: [number, number, number], spread = 5, name = 'arrow', v = 38) { const p = this.p, W = this.g.W, r = this.rng; for (let i = 0; i < n; i++) { const x = from[0] + r.range(-3, 3), z = from[2] + r.range(-6, 6), y = from[1], tx = p.x + p.vx * 0.9 + r.range(-spread, spread), tz = p.z + p.vz * 0.9 + r.range(-spread, spread), dx = tx - x, dz = tz - z, dy = p.y + 0.4 - y, d = Math.hypot(dx, dz) || 1, q = v * v, k = q * q - 9.81 * (9.81 * d * d + 2 * dy * q); if (k < 0) continue; const a = Math.atan2(q - Math.sqrt(k), 9.81 * d); W.missiles.shoot(name, x, y, z, (dx / d) * Math.cos(a) * v, Math.sin(a) * v, (dz / d) * Math.cos(a) * v, null, 1 - this.side, -1, 1, true); } this.g.snd?.play(name === 'arrow' ? 'bow_loose' : 'spear_throw', { x: from[0], y: from[1], z: from[2], gain: 1 }); }
  /** Goes on doing something beside the story, until told to stop. */
  meanwhile(f: (dt: number) => void) { this.g.ticks.push(f); return () => { const i = this.g.ticks.indexOf(f); if (i >= 0) this.g.ticks.splice(i, 1); }; }
  at3(x: number, z: number, label = '', up = 1.6): Task['mark'] { const y = this.g.W.sol.floor(x, z, this.g.world.y(x, z) + 6) + up; return () => [x, y, z, label]; }
  over3(f: Fighter, label?: string): Task['mark'] { return () => (f.alive ? [f.x, f.y + 2.3, f.z, label ?? f.who.name] : null); }
  still(f: Fighter, act = '') { const B = f.brain; if (B) { B.duty = 'still'; B.goal = null; B.act = act; B.will = null; } f.target = null; f.i.clear(); }
  get calm() { return this.p.s === ST.free; }
}

const done = (m: Menu) => { const S = m.g.save.song; return (e: Episode) => S[e.id]; };
/** The eighteen parts, and which have been sung. */
/** Men from the ranks who had names, and are called by them. */
const PEOPLE: Record<string, Person> = { other_landing: { name: 'Hicetas', parent: 'Clytius', town: 'Troy', side: 'trojan', people: 'Trojan', weapon: 'javelin' }, other_fire: { name: 'Eurysaces', parent: 'Pheidias', town: 'Salamis', side: 'achaean', people: 'Salaminian', weapon: 'spear' }, other_horse: { name: 'Thymoetes', parent: 'Lampus', town: 'Troy', side: 'trojan', people: 'Trojan', weapon: 'spear' }, wolfskin: { name: 'Dolon', parent: 'Eumedes', town: 'Troy', side: 'trojan', people: 'Trojan', weapon: 'javelin' }, dawns_son: { name: 'Antilochus', parent: 'Nestor', town: 'Pylos', side: 'achaean', people: 'Pylian', weapon: 'spear' }, bad_foot: { name: 'Neoptolemus', parent: 'Achilles', town: 'Scyros', side: 'achaean', people: 'Myrmidon', weapon: 'spear' }, wooden_goddess: { name: 'Xanthias', parent: 'Theano', town: 'Troy', side: 'trojan', people: 'Trojan', weapon: 'spear' } };
export function songPage(m: Menu) {
  const g = m.g, S = g.save, p = el('div', 'episodes'), c = el('div', 'col wide', '', p), D = done(m); heading(MODES.song.name, c); say('p', MODES.song.text + (EPISODES.some((e) => !D(e)) ? ' Each episode opens when you finish the one before it.' : ''), c, 'soft'); const l = el('div', 'list parts', '', c); let first: HTMLElement | null = null, open = true; { const a = S.at, e = a ? [...EPISODES, ...OTHERS].find((q) => q.id === a.id) : null, k = a && e ? stageAt(e.id, a.beat) : 0; if (e && k > 0) { first = choice(l, 'Continue', () => void begin(m, e, k), { note: `${e.roman}. ${e.title}, from “${e.objectives[Math.min(k, e.objectives.length - 1)].text}”`, big: true }); open = false; } }
  for (const e of EPISODES) { const won = !!D(e), prev = EPISODES.filter((q) => q.n < e.n), ok = prev.every((q) => D(q) || EPISODES.some((x) => x.n === q.n && x !== q && D(x))); const b = choice(l, `${e.roman}. ${e.title}`, () => void begin(m, e, 0), { note: `${e.side === 'trojan' ? 'Trojan side' : 'Greek side'}. ${HOUR_NAMES[e.hour]}, ${e.where}.${won ? ' Finished.' : ''}`, off: !ok && !won }); if (ok && !won && open) { first = b; open = false; b.classList.add('next'); } }
  if (EPISODES.some((e) => D(e) && otherOf(e.id))) { say('h3', 'The other side of the story', c); say('p', 'Some episodes can be played again as a soldier or a hero on the other side. Finish the episode first.', c, 'soft'); const o = el('div', 'list parts', '', c); for (const e of OTHERS) { const of = EPISODES.find((q) => otherOf(q.id) === e)!, on = !!D(of), won = !!D(e); choice(o, on ? e.title : `The other side of “${of.title}”`, () => void begin(m, e, 0), { note: `${on ? `“${of.title}”, ${e.side === 'trojan' ? 'Trojan side' : 'Greek side'}.${won ? ' Finished.' : ''}` : 'Finish that episode first.'}`, off: !on }); } }
  const f = el('div', 'row', '', c); if (EPISODES.filter((e) => e.n === 18).some((e) => D(e))) choice(f, 'Epilogue', () => void ending(m)); choice(f, 'Back', () => m.title(), { quiet: true }); m.pages.show({ el: p, theme: 'clay', back: () => m.title(), first: first ?? l.querySelector('button') }); void S; first?.scrollIntoView({ block: 'center' });
}
const marksOf = (g: Game) => Object.values(g.save.song).flatMap((v) => v.split(' ')).filter(Boolean);
export async function begin(m: Menu, e: Episode, from: number) {
  const g = m.g, play = async (at: number) => { m.quiet = true; await m.go(e.title, async () => { sweep(g); await g.world.era(/landing/.test(e.id)); const t = new Telling(g, m, e, at, marksOf(g), (won, mark) => void close(m, e, t, won, mark)); return t.start(); }, () => void play(at), e.objectives[at].text + '.'); };
  if (from > 0) { await play(from); return; }
  const p = el('div'), c = el('div', 'col', '', p); say('p', `${e.roman}.`, c, 'soft'); heading(e.title, c); const v = el('div', 'telling', '', c); say('p', e.open, v); const f = el('div', 'row', '', c), b = choice(f, 'Start', () => void play(0)); b.classList.add('go'); choice(f, 'Choose another episode', () => songPage(m), { quiet: true }); m.pages.show({ el: p, theme: 'clay', back: () => songPage(m), first: b });
}
/** Take away whatever was put up for the telling. */
export function sweep(g: Game) { for (const n of ['ladders', 'horse', 'hold', 'mast', 'cart']) g.world.raze(n); g.world.flood = 0; g.world.gate('scaean', true, true); }
/** how often he has fallen at each part, this sitting */
const falls = new Map<string, number>();
async function close(m: Menu, e: Episode, t: Telling, won: boolean, mark?: string) {
  const here = `${e.id}${t.at}`, n = won ? 0 : (falls.get(here) ?? 0) + 1; falls.set(here, n);
  const g = m.g; g.input.enabled = false; g.input.touch.show(false); g.state = 'menu'; g.input.unlock(); await g.fade(1, 1.4); g.hud.show(false); sweep(g); if (won) { const mine = e.choices.flatMap((c) => c.options.map((o) => o.id)).filter((id) => t.marks.has(id)); g.save.song[e.id] = mine.join(' ') || 'sung'; g.save.at = null; g.keep(); }
  const p = el('div'), c = el('div', 'col', '', p), text = won ? e.close[mark ?? [...t.marks].find((k) => k in e.close) ?? 'won'] ?? e.close.won : e.close.lost; heading(e.title, c); const v = el('div', 'telling', '', c); say('p', text, v); const f = el('div', 'list', '', c), mirror = OTHERS.includes(e), next = mirror ? undefined : EPISODES.find((q) => q.n === e.n + 1), leave = async () => { m.quiet = false; await g.world.era(false); await m.leave(); };
  if (won) { if (next) choice(f, 'Next episode', () => { m.quiet = false; void begin(m, next, 0); }, { note: `${next.roman}. ${next.title}`, big: true }); else if (!mirror) choice(f, 'Epilogue', () => void ending(m), { big: true }); const twin = otherOf(e.id); if (twin && !g.save.song[twin.id]) choice(f, 'Play it from the other side', () => void begin(m, twin, 0), { note: twin.title }); if (mirror) choice(f, 'Back to the episodes', () => { m.quiet = false; songPage(m); }, { big: true }); const alt = mirror ? undefined : EPISODES.find((q) => q.n === e.n && q !== e && !g.save.song[q.id]); if (alt) choice(f, 'Play the last night from the other side', () => void begin(m, alt, 0), { note: alt.title }); choice(f, 'See it painted on a vase', () => { m.quiet = false; void m.told(() => { if (next) void begin(m, next, 0); else { void g.world.era(false); songPage(m); void m.leave(); } }); }); choice(f, 'Quit to the main menu', () => void leave(), { quiet: true }); }
  else { const k = stageAt(e.id, t.at); if (k > 0) choice(f, 'Go back to the last checkpoint', () => void begin(m, e, k), { note: `From “${e.objectives[Math.min(k, e.objectives.length - 1)].text}”`, big: true }); choice(f, k > 0 ? 'Start the episode again' : 'Try again', () => void begin(m, e, 0), { big: k === 0 }); if (n >= 2) { const last = t.at + 1 >= t.beats.length; choice(f, 'Skip this part', () => { falls.delete(here); if (last) void close(m, e, t, true); else void begin(m, e, t.at + 1); }, { note: last ? 'This finishes the episode.' : e.objectives[Math.min(t.at + 1, e.objectives.length - 1)].text }); } choice(f, 'Quit to the main menu', () => void leave(), { quiet: true }); }
  m.pages.show({ el: p, theme: 'clay', back: () => void leave(), first: f.querySelector('button') }); void g.fade(0, 0.8);
}
function ending(m: Menu) { const p = el('div'), c = el('div', 'col', '', p); heading('What happened to them', c); const v = el('div', 'telling', '', c); for (const t of epilogue(marksOf(m.g))) say('p', t, v); choice(el('div', 'row', '', c), 'Finish', () => void m.leave()).classList.add('go'); m.pages.show({ el: p, theme: 'clay', back: () => void m.leave() }); }
export type { BandDef };
