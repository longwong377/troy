// The screens round the game: the title on its living jar, choosing who to be and where, the pause, the settings, the shelf.
import { Rng } from '../core/math.ts';
import type { Hour, Person } from '../game/deeds.ts';
import type { Game, Mode } from '../game/game.ts';
import { ACTIONS, type Action, DEFAULTS, keyName, LABEL } from '../game/input.ts';
import { HEROES, type HeroId } from '../game/lore/names.ts';
import { CONTROLS, CREDITS, DIFFICULTIES, HOUR_NAMES, LOADING, MENU, MODES, SIDES, TITLE } from '../game/lore/ui.ts';
import { Living, SPOTS, Stand } from '../game/scenes.ts';
import { defaults, type Settings } from '../game/settings.ts';
import { HEROKIT, TROOPS, WORD } from '../game/troops.ts';
import { inscribe } from './glyph.ts';
import { el } from './hud.ts';
import { choice, Pages, pick, say, slide, toggle } from './pages.ts';

export interface Pick { id: string; side: number; alt: boolean; arms?: string; person?: Person }
export const sideOfId = (id: string) => (id in HEROKIT ? (Object.keys(HEROKIT).indexOf(id) > 6 ? 1 : 0) : TROOPS[id]?.side === 'trojan' ? 1 : 0);
const heading = (text: string, into: HTMLElement, write = 0) => { const h = el('h2', '', '', into); h.append(inscribe(text, { size: 60, w: 0.105, track: 0.2, hand: 0.35, write })); return h; };
const words = (arms: string) => arms.split('+').filter((x) => x && x !== '-').map((x) => WORD[x] ?? SHIELD[x] ?? x);
const SHIELD: Record<string, string> = { aspis: 'round shield', tower: 'tower shield', eight: 'figure-eight shield', dipylon: 'waisted shield', pelta: 'light shield', buckler: 'small shield' };
const sentence = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] ?? 'nothing');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export class Menu {
  readonly g: Game; readonly pages: Pages; private scene: Living | Stand | null = null; private between: HTMLElement; rng = new Rng((Date.now() % 99991) + 3); /** what to start again, and what to do when it is over */ private again: (() => void) | null = null; busy = false; private woke = false;
  constructor(g: Game) {
    this.g = g; this.pages = new Pages(g.ui); this.pages.tick = (k) => { void this.wake(); g.snd?.play(k === 'move' ? 'ui_move' : k === 'back' ? 'ui_back' : 'ui_ok', { gain: k === 'move' ? 0.25 : 0.5 }); }; this.between = el('div', 'between', '', g.ui); g.onPause = () => this.pause();
    let from = 0, drag = false; g.canvas.addEventListener('pointerdown', (e) => { if (this.scene instanceof Stand) { drag = true; from = e.clientX; } }); this.pages.root.addEventListener('pointerdown', (e) => { if (this.scene instanceof Stand && !(e.target as HTMLElement).closest('button, input, .col')) { drag = true; from = e.clientX; } }); addEventListener('pointermove', (e) => { if (drag && this.scene instanceof Stand) { this.scene.rotate(e.clientX - from); from = e.clientX; } }); addEventListener('pointerup', () => { drag = false; });
  }
  private async wake() { if (this.woke) return; this.woke = true; await this.g.wakeSound(); }
  private page(theme: 'clay' | 'dark', cls = '') { const p = el('div', cls), c = el('div', 'col', '', p); return { p, c, theme }; }

  // ---- the title
  title() {
    const g = this.g, { p, c } = this.page('clay', 'title'); if (!(this.scene instanceof Living)) this.scene = new Living(g).start(); g.vase(1); void g.fade(0, 0.6); const S = g.save, h = el('h1', '', '', c); h.append(inscribe('KLEOS', { size: 100, w: 0.12, hand: 0.4, track: 0.2, write: 1.2, label: TITLE.name })); say('p', TITLE.sub, c, 'lead'); const l = el('div', 'list', '', c), M = MODES, about = el('p', 'note', '', c), item = (t: string, note: string, fn: () => void, big = false) => choice(l, t, fn, { big, on: () => { about.textContent = note; } });
    const war = S.war as { day?: number } | null; if (war) item(MENU.go_on.name, `The long war, day ${war.day}. ${MENU.go_on.text}`, () => void this.war(true), true); if (!S.lesson) item(M.lesson.name, M.lesson.text, () => void this.lesson(), !war);
    item(M.song.name, M.song.text, () => void this.song()); item(M.long_war.name, M.long_war.text, () => void this.war(false)); item(M.single_combat.name, M.single_combat.text, () => this.who((w) => this.duel(w), () => this.title(), 'Who are you?')); item(M.ares.name, M.ares.text, () => this.who((w) => void this.ares(w), () => this.title(), 'Who are you?')); item(M.walk.name, M.walk.text, () => void this.walk()); el('div', 'sp', '', c);
    const l2 = el('div', 'row', '', c); if (S.jars.length) choice(l2, MENU.jars.name, () => void this.shelf(), { quiet: true }); if (S.lesson) choice(l2, M.lesson.name, () => void this.lesson(), { quiet: true }); choice(l2, MENU.settings.name, () => this.settings(() => this.title()), { quiet: true }); choice(l2, MENU.credits.name, () => this.thanks(), { quiet: true }); this.pages.show({ el: p, theme: 'clay', first: l.querySelector('button') });
  }
  private thanks() { const { p, c } = this.page('clay'); heading(MENU.credits.name, c); for (const t of CREDITS.split(/(?<=\)\.) /)) say('p', t, c); say('p', 'Letters: GFS Neohellenic, by the Greek Font Society (OFL). Built with three.js.', c); say('p', 'The rest was made for this, by hand and by rule: every stone, coat, face, blade, note and line.', c, 'soft'); choice(el('div', 'list', '', c), MENU.back.name, () => this.title()); this.pages.show({ el: p, theme: 'clay', back: () => this.title() }); }

  // ---- who to be
  who(then: (w: Pick) => void, back: () => void, head: string, o: { side?: number; only?: 'men' | 'great'; button?: string } = {}) {
    const g = this.g, { p, c } = this.page('dark'); let side = o.side ?? 0, cur = '', alt = false, arms: string | undefined; const put = (s: number) => { const spot = s ? SPOTS.wall : SPOTS.ships; if (!(this.scene instanceof Stand) || this.scene.spot !== spot) this.scene = new Stand(g, spot).start(); g.vase(0); }; heading(head, c); if (o.side === undefined) pick(c, 'Side', [[0, SIDES.achaean.name, SIDES.achaean.text], [1, SIDES.trojan.name, SIDES.trojan.text]] as const, side, (v) => { side = v; fill(); }, { note: true });
    const box = el('div', '', '', c); box.style.display = 'grid'; box.style.gap = '16px'; const about = el('div', 'who', '', p), foot = el('div', 'row stick-foot', '', c), go = choice(foot, o.button ?? 'This one', () => { if (cur) then({ id: cur, side: sideOfId(cur), alt, arms }); }); go.classList.add('go'); choice(foot, MENU.back.name, back, { quiet: true });
    let T = 0; const select = (id: string, now = false) => { if (id === cur && !now) return; cur = id; alt = false; arms = undefined; for (const b of box.querySelectorAll<HTMLElement>('.choice')) b.classList.toggle('cur', b.dataset.id === id); describe(); clearTimeout(T); T = setTimeout(show, now ? 0 : 130) as unknown as number; }; const show = () => { (this.scene as Stand).put(cur, alt, arms); };
    const describe = () => { about.replaceChildren(); const hero = cur in HEROKIT; if (hero) { const h = HEROES[cur as HeroId], k = HEROKIT[cur as HeroId]; say('b', `${h.person.name}, ${h.epithets[0]}`, about); say('p', h.motto, about, 'soft'); say('p', `${k.gift.name}. ${k.gift.line}`, about, 'gift'); say('p', cap(sentence(words(`${k.weapon}+${k.shield ?? '-'}+${k.spare ?? '-'}`))) + '.', about, 'soft'); if (k.alt) { const b = pick(about, 'Harness', [[0, 'Black'], [1, 'Gold']] as const, 0, (v) => { alt = !!v; show(); }); b.el.style.justifySelf = 'end'; } } else { const t = TROOPS[cur], sets = [...new Set(t.arms_)]; say('b', t.name, about); say('p', t.line, about, 'soft'); say('p', t.gift, about, 'gift'); if (sets.length > 1) { arms = sets[0]; const b = pick(about, 'Carrying', sets.map((s) => [s, cap(words(s).slice(0, 2).join(', '))] as const), sets[0], (v) => { arms = v; show(); }); b.el.style.justifySelf = 'end'; (b.el.querySelector('.opts') as HTMLElement).style.justifyContent = 'flex-end'; } } };
    const fill = () => { box.replaceChildren(); put(side); const names = (label: string, ids: string[]) => { if (!ids.length) return; const w = el('div', '', '', box); el('h3', '', label, w); const l = el('div', 'names', '', w); for (const id of ids) { const b = choice(l, id in HEROKIT ? HEROES[id as HeroId].person.name : TROOPS[id].name, () => select(id, true)); b.dataset.id = id; } }; const men = Object.values(TROOPS).filter((t) => t.play && (t.side === 'trojan' ? 1 : 0) === side).map((t) => t.id), great = Object.keys(HEROKIT).filter((h) => sideOfId(h) === side); if (o.only !== 'great') names('From the ranks', men); if (o.only !== 'men') names('The names everybody knows', great); cur = ''; select(o.only === 'great' ? great[0] : men[0], true); };
    fill(); this.pages.show({ el: p, theme: 'dark', back, first: box.querySelector('button') });
  }

  // ---- the hour, the ground, how hard
  private hardness(c: HTMLElement) { const g = this.g; return pick(c, 'How hard', DIFFICULTIES.map((d, i) => [i, d.name, `${d.line} ${d.text}`] as const), g.set.difficulty, (v) => { g.set.difficulty = v; g.apply(); }, { note: true }); }
  private hours(c: HTMLElement, v: Hour, on: (h: Hour) => void) { return pick(c, 'Hour', (Object.keys(HOUR_NAMES) as Hour[]).map((h) => [h, HOUR_NAMES[h]] as const), v, on); }
  private async ares(w: Pick) {
    const { GROUNDS } = await import('../game/battle.ts'), { field } = await import('../game/field.ts'); const g = this.g, { p, c } = this.page('dark'); c.classList.add('wide'); heading(MODES.ares.name, c); let ground = 'plain', hour: Hour = 'morning', size = 1, great = 1; const last = memo.ares; if (last) ({ ground, hour, size, great } = last);
    pick(c, 'Ground', Object.values(GROUNDS).map((q) => [q.id, q.name, q.line] as const), ground, (v) => { ground = v; }, { note: true }); this.hours(c, hour, (v) => { hour = v; }); pick(c, 'Hosts', [[0, 'A skirmish'], [1, 'A battle'], [2, 'Everyone']] as const, size, (v) => { size = v; }); pick(c, 'Great names on the field', [[0, 'None'], [1, 'One each'], [2, 'Several']] as const, great, (v) => { great = v; }); this.hardness(c);
    const f = el('div', 'row', '', c), start = () => { memo.ares = { ground, hour, size, great }; const seed = this.rng.int(1, 1e6); const run = () => this.go(GROUNDS[ground].name, () => field(g, { you: w, ground, hour, size, great, seed }).start(), run); void run(); }; const b = choice(f, 'Sound the horn', start); b.classList.add('go'); choice(f, MENU.back.name, () => this.who((q) => void this.ares(q), () => this.title(), 'Who are you?', { side: undefined }), { quiet: true }); this.pages.show({ el: p, theme: 'dark', back: () => this.title(), first: b });
  }
  private duel(w: Pick) { this.who((foe) => void this.bout(w, foe), () => this.title(), 'Who is he?', { side: 1 - w.side, button: 'Call him out' }); }
  private async bout(you: Pick, foe: Pick) {
    const { PLACES, Single } = await import('../game/single.ts'); const g = this.g, { p, c } = this.page('dark'); heading(MODES.single_combat.name, c); let place = memo.duel?.place ?? 'between', hour: Hour = memo.duel?.hour ?? 'gold', rule = memo.duel?.rule ?? 0; pick(c, 'Where', Object.values(PLACES).map((q) => [q.id, q.name, q.line] as const), place, (v) => { place = v; }, { note: true }); this.hours(c, hour, (v) => { hour = v; }); pick(c, 'And then', [[0, 'Only him', 'One of you walks back.'], [1, 'Whoever comes next', 'When he is down another steps out, and a better one after that. You keep your wounds.']] as const, rule, (v) => { rule = v; }, { note: true }); this.hardness(c);
    const f = el('div', 'row', '', c), b = choice(f, 'Walk out', () => { memo.duel = { place, hour, rule }; const run = () => this.go(foe.id in HEROKIT ? HEROES[foe.id as HeroId].person.name : TROOPS[foe.id].name, () => new Single(g, { you, foe, place, hour, ladder: !!rule, seed: this.rng.int(1, 1e6) }).start(), run); void run(); }); b.classList.add('go'); choice(f, MENU.back.name, () => this.duel(you), { quiet: true }); this.pages.show({ el: p, theme: 'dark', back: () => this.duel(you), first: b });
  }

  // ---- crossing over
  /** Behind a dark cloth the stage is changed; then the colours come. */
  async go(title: string, build: () => Mode | void | Promise<Mode | void>, again: (() => void) | null = null, line = '') {
    if (this.busy) return; this.busy = true; const g = this.g; this.again = again; void this.wake(); this.pages.show(null); g.state = 'menu'; await g.fade(1, 0.45); const b = this.between; b.replaceChildren(); const h = el('div', 'big', '', b); h.append(inscribe(title, { size: 54, w: 0.105, hand: 0.35, track: 0.2, write: 0.8 })); say('p', line || this.rng.pick(LOADING), b); b.classList.add('on'); await rest(420); if (this.scene) { this.scene.end?.(); this.scene = null; } g.freeCam = false;
    try { const m = (await build()) as (Mode & { onOver?: unknown }) | void; if (m && 'onOver' in m && !m.onOver) m.onOver = () => void this.told(); } catch (e) { console.error(e); b.classList.remove('on'); this.busy = false; void g.fade(0, 0.3); this.title(); return; } for (let i = 0; i < 3; i++) { g.step(1 / 60, false); await rest(0); } await rest(500); b.classList.remove('on'); g.vase(0, true); g.play(); void g.fade(0, 0.9); this.busy = false;
  }
  /** Out of the fight and back among the jars. */
  async leave() { const g = this.g; this.pages.show(null); await g.fade(1, 0.5); g.hud.show(false); g.begin(null); this.scene = null; g.state = 'menu'; g.snd?.resume(); this.title(); }

  // ---- held
  pause() {
    const g = this.g, { p, c } = this.page('dark'); heading('Held', c); const l = el('div', 'list', '', c), go = () => { this.pages.show(null); g.play(); }; choice(l, MENU.resume.name, go, { note: MENU.resume.text, big: true }); choice(l, 'Look at it', () => void this.photo(), { note: 'The sun stops, and you walk round it.' }); if (this.again) choice(l, MENU.again.name, () => { const a = this.again; a?.(); }, { note: MENU.again.text }); choice(l, MENU.settings.name, () => this.settings(() => this.pause()), { note: MENU.settings.text }); choice(l, MENU.leave.name, () => void this.quit(), { note: MENU.leave.text }); el('h3', '', MENU.controls.name, c).style.marginTop = '14px'; this.hands(c); this.pages.show({ el: p, theme: 'dark', back: go, first: l.querySelector('button') });
  }
  /** Walk away from it: what has been done so far is still told, if there is anything to tell. */
  private async quit() { const g = this.g, k = g.kleos; if (k && k.rec.kills > 0 && !this.quiet) { await this.told(); return; } await this.leave(); }
  /** modes that must not end on a jar */ quiet = false;
  private hands(c: HTMLElement) { const I = this.g.input, w = el('div', 'keys', '', c); for (const a of ['attack', 'thrust', 'over', 'block', 'kick', 'bash', 'dodge', 'sprint', 'crouch', 'use', 'throw', 'swap', 'heal', 'lock', 'cry', 'orders'] as const) { const r = el('div', 'key', '', w); el('kbd', '', I.device === 'pad' ? I.name(a) : keyName(I.binds[a][0] ?? ''), r); el('span', '', CONTROLS[a], r); } }

  // ---- the settings
  settings(back: () => void) {
    const g = this.g, s = g.set, theme = this.scene instanceof Living ? 'clay' : 'dark', { p, c } = this.page(theme, 'full'); c.classList.add('wide'); heading(MENU.settings.name, c); const put = () => g.apply(), num = <K extends keyof Settings>(k: K) => (v: number) => { (s[k] as unknown as number) = v; put(); }, sec = (t: string) => { const w = el('div', '', '', c); w.style.display = 'grid'; w.style.gap = '4px'; const h = heading(t, w); h.style.fontSize = '26px'; h.style.margin = '12px 0 6px'; return w; };
    const a = sec('The fight'); this.hardness(a); slide(a, 'Their wits', -1, 1, 0.1, s.wits, num('wits'), (v) => (Math.abs(v) < 0.05 ? 'as above' : v < 0 ? 'duller' : 'sharper')); slide(a, 'How hard they hit you', 0.25, 2.5, 0.05, s.harm, num('harm'), (v) => `${Math.round(v * 100)}%`); pick(a, 'Blood', [[0, 'None'], [1, 'Blood'], [2, 'Everything']] as const, s.gore, (v) => { s.gore = v; put(); }); toggle(a, 'Time slows at great moments', s.slowmo, (v) => { s.slowmo = v; put(); }); toggle(a, 'Marks on the screen', s.marks, (v) => { s.marks = v; put(); }, 'Where the blow is coming from, and when to strike again.'); toggle(a, 'Advice', s.hints, (v) => { s.hints = v; put(); }); toggle(a, 'Words written out', s.captions, (v) => { s.captions = v; put(); }, 'What people say, at the foot of the picture.');
    const h = sec('Hands'); slide(h, 'Mouse', 0.2, 3, 0.05, s.sens, num('sens'), (v) => v.toFixed(2)); slide(h, 'Pad', 0.3, 2.5, 0.05, s.padSens, num('padSens'), (v) => v.toFixed(2)); toggle(h, 'Up is down', s.invert, (v) => { s.invert = v; put(); }); slide(h, 'Shaking of the picture', 0, 1.5, 0.05, s.shake, num('shake')); this.binds(h);
    const v = sec('Light'); const note = say('p', '', v, 'note'); pick(v, 'Quality', [['auto', 'Choose for me'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']] as const, s.quality, (q) => { s.quality = q; put(); note.replaceChildren('This takes hold when the page is loaded again. '); choice(note, 'Load it now', () => location.reload(), { quiet: true }); }); slide(v, 'Sharpness', 0.5, 1.25, 0.05, s.scale, (k) => { g.view.q.scale *= k / s.scale; s.scale = k; put(); g.fit(); }); toggle(v, 'Give up sharpness to stay smooth', s.dynamic, (k) => { s.dynamic = k; if (!k) g.view.setDyn(1); put(); }); slide(v, 'Width of view', 45, 80, 1, s.fov, num('fov'), (k) => `${k}°`);
    const n = sec('Sound'); for (const [k, t] of [['master', 'Everything'], ['sfx', 'Bronze and wood'], ['voice', 'Voices'], ['music', 'Music'], ['ambience', 'Wind and water']] as const) slide(n, t, 0, 1, 0.05, s[k], num(k)); const f = el('div', 'row', '', c); choice(f, MENU.back.name, back).classList.add('go'); choice(f, 'As it was at first', () => { const d = defaults(); Object.assign(s, d); put(); g.fit(); this.settings(back); }, { quiet: true }); this.pages.show({ el: p, theme, back });
  }
  private binds(into: HTMLElement) {
    const I = this.g.input, s = this.g.set, w = el('div', 'keys', '', into); w.style.marginTop = '10px'; for (const a of ACTIONS) { const r = el('div', 'key', '', w); el('span', '', LABEL[a], r); const b = el('button', '', '', r) as HTMLButtonElement; b.type = 'button'; const name = () => { b.textContent = s.binds[a].map(keyName).join(' / ') || 'nothing'; b.classList.remove('wait'); b.setAttribute('aria-label', `${LABEL[a]}: ${b.textContent}. Change`); }; name();
      b.addEventListener('click', () => { b.classList.add('wait'); b.textContent = 'press'; const set = (code: string) => { stop(); if (code !== 'Escape' || a === 'pause') { for (const o of ACTIONS) if (o !== a) s.binds[o] = s.binds[o].filter((x) => x !== code); s.binds[a] = [code]; this.g.apply(); } this.settingsKeys?.(); }; const down = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); set('Mouse' + e.button); }, wheel = (e: WheelEvent) => { e.preventDefault(); set(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); }, stop = () => { I.capture = null; removeEventListener('mousedown', down, true); removeEventListener('wheel', wheel, true); }; setTimeout(() => { I.capture = set; addEventListener('mousedown', down, { capture: true }); addEventListener('wheel', wheel, { capture: true, passive: false }); }, 60); this.settingsKeys = () => { for (const f of this.names) f(); }; }); this.names.push(name); }
    choice(into, 'Keys as they were', () => { s.binds = structuredClone(DEFAULTS) as Record<Action, string[]>; this.g.apply(); for (const f of this.names) f(); }, { quiet: true });
  }
  private names: (() => void)[] = []; private settingsKeys: (() => void) | null = null;

  // ---- everything else lives in its own house
  async photo() { const { photo } = await import('./photo.ts'); this.pages.show(null); photo(this.g, () => this.pause()); }
  /** The story of it: a jar, and a song about it. */
  async told(then?: () => void) { const { told } = await import('./vase.ts'); await told(this, then ?? (() => void this.leave()), this.again); }
  async shelf() { const { shelf } = await import('./vase.ts'); await shelf(this); }
  async lesson() { const { Lesson } = await import('../game/lesson.ts'); const run = () => this.go(MODES.lesson.name, () => new Lesson(this.g, this).start(), run, MODES.lesson.text); await run(); }
  async song() { const { songPage } = await import('../game/song.ts'); songPage(this); }
  async war(on: boolean) { const { warPage } = await import('../game/longwar.ts'); warPage(this, on); }
  async walk() { const { walkPage } = await import('../game/walk.ts'); walkPage(this); }
}
const rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const memo: { ares?: { ground: string; hour: Hour; size: number; great: number }; duel?: { place: string; hour: Hour; rule: number } } = {};
export { heading, sentence, words, cap, rest };
