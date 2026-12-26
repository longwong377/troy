// Words with somebody, and the moments when you have to decide. The world goes on behind it.
import type { Game } from '../game/game.ts';
import { ROLE_LORE, type Talk, type TalkState, type TalkTag, repliesFor } from '../game/lore/talk.ts';
import type { Role } from '../world/things.ts';
import { el } from './hud.ts';
import type { Menu } from './menu.ts';
import { choice, say } from './pages.ts';

/** Hands off the sword while people speak. */
export function hush(g: Game) { const i = g.hand?.f?.i; if (i) { i.mx = i.mz = 0; i.sprint = i.block = i.hold = i.aim = false; } g.still = g.mode?.id !== 'walk' && g.mode?.id !== 'lesson'; g.state = 'menu'; g.input.enabled = false; g.input.touch.show(false); g.input.unlock(); g.hud.show(false); }
const box = (cls = '') => { const p = el('div', 'hold'), b = el('div', 'talk ' + cls, '', p); return { p, b }; };
/** One question, a few answers. Resolves with the number of the one taken. */
export function ask(m: Menu, text: string, options: { say: string; note?: string }[], who = ''): Promise<number> {
  return new Promise((r) => { hush(m.g); const { p, b } = box('ask-big'); if (who) say('b', who, b); say('p', text, b); const l = el('div', 'list', '', b); options.forEach((o, i) => choice(l, o.say, () => { m.pages.show(null); m.g.play(); r(i); }, { note: o.note })); const up = () => m.pages.show({ el: p, theme: 'dark', first: l.querySelector('button'), back: () => m.pause(up) }); up(); });
}
/** Something read aloud; one way on. */
export function read(m: Menu, title: string, paras: string[], button = 'Continue', extra: { say: string; id: number }[] = []): Promise<number> {
  return new Promise((r) => { hush(m.g); const { p, b } = box('read'); if (title) say('b', title, b); for (const t of paras) say('p', t, b); const l = el('div', 'row', '', b), go = (i: number) => () => { m.pages.show(null); m.g.play(); r(i); }; choice(l, button, go(0)); for (const e of extra) choice(l, e.say, go(e.id), { quiet: true }); m.pages.show({ el: p, theme: 'dark', back: go(0), first: l.querySelector('button') }); });
}
/** A conversation, all the way down. Resolves with what it left behind. */
export function converse(m: Menu, role: Role, t: Talk, s: TalkState, aloud: (line: string) => void = () => {}): Promise<TalkTag[]> {
  return new Promise((r) => {
    hush(m.g); const L = ROLE_LORE[role], got: TalkTag[] = [], { p, b } = box(), done = () => { aloud(''); m.pages.show(null); m.g.play(); r(got); };
    const at = (id: string) => { const n = t.nodes[id]; if (!n) { done(); return; } got.push(...n.tags); b.replaceChildren(); const h = el('div', 'who-is', '', b); say('b', L.name, h); say('small', L.known, h); for (const line of n.lines) say('p', line.startsWith('(') ? line.slice(1, -1) : line, b, line.startsWith('(') ? 'soft' : ''); const l = el('div', 'list', '', b), re = repliesFor(n, s); if (!re.length) choice(l, 'Continue', done); for (const q of re) choice(l, q.say, () => at(q.to)); b.scrollTop = 0; aloud(n.lines.filter((q) => !q.startsWith('(')).join(' ')); (l.querySelector('button') as HTMLElement).focus({ preventScroll: true }); m.g.snd?.play('ui_page', { gain: 0.3 }); };
    m.pages.show({ el: p, theme: 'dark', back: done }); at('start');
  });
}
