// The same morning for everybody. A day has a number, the number has a name one can say aloud, and out of it comes a man, a field, two fates and a gift: one life, and then it's somebody else's turn to try it.
import { Rng } from '../core/math.ts';
import { el } from '../ui/hud.ts';
import { heading, type Menu } from '../ui/menu.ts';
import { choice, say } from '../ui/pages.ts';
import type { Hour, Person } from './deeds.ts';
import { ERRANDS, errandsOn } from './errands.ts';
import { field } from './field.ts';
import { GREAT } from './greatdays.ts';
import { GREAT_DAYS } from './lore/war.ts';
import { GROUNDS } from './battle.ts';
import { fateOf, giftOf } from './lore/fates.ts';
import { DIFFICULTIES as DIFFICULTY, HOUR_NAMES } from './lore/ui.ts';
import { gifts, Luck, threads } from './luck.ts';
import { TROOPS, WORD } from './troops.ts';
import { fullName, makePerson } from './lore/names.ts';

const C = 'klmnprstdg', V = 'aeiou', SYL = 50, MOST = SYL ** 4;
/** A number as a name of four beats, and back. No two are alike, and every one of them can be shouted across a room. */
export const nameOf = (n: number) => { let s = '', k = ((Math.floor(n) % MOST) + MOST) % MOST; for (let i = 0; i < 4; i++) { const q = k % SYL; s = C[Math.floor(q / 5)] + V[q % 5] + s; k = Math.floor(k / SYL); } return s[0].toUpperCase() + s.slice(1); };
export const numberOf = (s: string): number | null => { const t = s.trim().toLowerCase().replace(/[^a-z]/g, ''); if (t.length !== 8) return null; let n = 0; for (let i = 0; i < 8; i += 2) { const c = C.indexOf(t[i]), v = V.indexOf(t[i + 1]); if (c < 0 || v < 0) return null; n = n * SYL + c * 5 + v; } return n; };
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The day's number: scattered, so that tomorrow's name says nothing about today's. */
export const seedOf = (day: string) => { let h = 2166136261; for (const c of day) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) % MOST; };
export interface Morning { seed: number; name: string; side: number; id: string; arms: string; who: Person; ground: string; hour: Hour; job: string; great: number; fates: string[]; gift: string }
export function morning(seed: number): Morning {
  const r = new Rng(seed + 17), side = r.int(0, 1), men = Object.values(TROOPS).filter((t) => t.play && (t.side === 'trojan' ? 1 : 0) === side && !['cretan', 'lycian'].includes(t.id)), T = r.pick(men), arms = r.pick(T.arms_), ground = r.pick(Object.keys(GROUNDS)), hour = r.pick(['dawn', 'morning', 'noon', 'gold', 'dusk', 'storm', 'night'] as Hour[]), jobs = errandsOn(ground), job = jobs.length && r.chance(0.6) ? r.pick(jobs).id : '', F = threads(r, []).slice(0, 2).map((f) => f.id), gift = gifts(r, [], 1)[0].id, once = r.chance(0.15) ? r.pick(GREAT_DAYS) : null; if (once) return { seed, name: nameOf(seed), side, id: T.id, arms, who: makePerson(r, T.side, T.people, { weapon: WORD[arms.split('+')[0]] ?? 'spear', daughter: T.woman }), ground, hour: r.pick(once.hours), job: once.id, great: r.int(0, 1), fates: F, gift };
  return { seed, name: nameOf(seed), side, id: T.id, arms, who: makePerson(r, T.side, T.people, { weapon: WORD[arms.split('+')[0]] ?? 'spear', daughter: T.woman }), ground, hour, job, great: r.int(0, 2), fates: F, gift };
}
const jobOf = (id: string) => GREAT[id] ?? ERRANDS[id];
/** What a try is worth, whoever made it: held days count for more, and so do harder ones. */
export const tally = (glory: number, won: boolean, alive: boolean, hard: number) => Math.round(glory * (won ? 1.4 : 1) * (alive ? 1.15 : 1) * [0.6, 1, 1.35, 1.75, 2.2][hard]);
export function said(q: Morning, o: { score: number; kills: number; won: boolean; alive: boolean; hard: string; day?: string }) { return [`Kleos. The morning of ${q.name}${o.day ? `, ${o.day}` : ''}`, `${fullName(q.who)}, with ${WORD[q.arms.split('+')[0]] ?? 'bare hands'}. ${q.job ? jobOf(q.job).name : GROUNDS[q.ground].name}.`, `Glory ${o.score}. ${o.kills} killed. ${o.won ? 'Held' : 'Lost'}, and ${o.alive ? 'walked home' : 'didn’t'}. (${o.hard})`].join('\n'); }

export function morningPage(m: Menu, seed?: number) {
  const g = m.g, S = g.save, day = today(), mine = seedOf(day), s = seed ?? mine, own = s === mine, q = morning(s), p = el('div'), c = el('div', 'col', '', p), back = () => m.title(), had = own && S.morning?.day === day ? S.morning : null, D = DIFFICULTY[g.set.difficulty], fates = q.fates.map((f) => fateOf(f)!), gift = giftOf(q.gift)!, w = q.arms.split('+'), hold = [WORD[w[0]] ?? 'bare hands', w[1] && w[1] !== '-' ? 'shield' : '', w[2] && w[2] !== '-' ? WORD[w[2]] ?? '' : ''].filter(Boolean).join(', ');
  heading(own ? 'The Same Morning' : `The Morning of ${q.name}`, c); say('p', own ? `Everyone who plays today wakes up as this man, on this field. Its name is ${q.name}. He’s only got the one life; you may have as many goes at it as you like.` : 'Somebody has had this one before you. He’s only got the one life.', c);
  const v = el('div', 'telling', '', c); say('p', `${fullName(q.who)}, ${TROOPS[q.id].name.toLowerCase()}. ${hold[0].toUpperCase() + hold.slice(1)}.`, v); say('p', `${q.job ? `${jobOf(q.job).name}. ${jobOf(q.job).line}` : `${GROUNDS[q.ground].name}. ${GROUNDS[q.ground].line}`} ${HOUR_NAMES[q.hour]}.`, v); for (const f of fates) say('p', `${f.name}. ${f.plain}`, v); say('p', `${gift.name}. ${gift.plain}`, v);
  if (had) say('p', `Best today: ${had.glory}, in ${had.tries} ${had.tries === 1 ? 'go' : 'goes'}.`, c); say('p', `Difficulty: ${D.name}. It can be changed in the settings; the harder, the more it counts.`, c, 'soft');
  const f = el('div', 'row', '', c), b = choice(f, had ? 'Again' : 'Get up', () => void wake(m, q, own ? day : '')); b.classList.add('go'); choice(f, 'Back', back, { quiet: true });
  const d = el('details', '', '', c), h = el('summary', '', 'Somebody else’s morning', d); h.style.cssText = 'min-height:44px;cursor:pointer;padding-top:10px'; const row = el('div', 'row', '', d), i = el('input', 'code', '', row) as HTMLInputElement; i.type = 'text'; i.maxLength = 16; i.placeholder = 'Its name'; i.setAttribute('aria-label', 'The name of a morning'); i.spellcheck = false; i.autocomplete = 'off'; const told = el('p', 'soft', '', d); told.setAttribute('role', 'status'); const go = () => { const n = numberOf(i.value); if (n === null) told.textContent = 'There’s no morning of that name. They have eight letters, like Karelodu.'; else morningPage(m, n); }; i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); }); choice(row, 'Go to it', go); choice(row, 'Any at all', () => morningPage(m, Math.floor(Math.random() * MOST)), { quiet: true });
  m.pages.show({ el: p, theme: 'clay', back, first: b });
}
async function wake(m: Menu, q: Morning, day: string) {
  const g = m.g, run = () => m.go(`The Morning of ${q.name}`, () => {
    const L = new Luck(g, q.fates, [q.gift]), b0 = field(g, { you: { id: q.id, side: q.side, alt: false, person: q.who, arms: q.arms }, ground: q.ground, hour: q.hour, size: 1, great: q.great, seed: q.seed % 1e6, job: q.job || undefined, title: q.name }), b = b0; b.level = true; L.setup(b.o, new Rng(q.seed + 5)); b.heirs = 0; b.o.rec.fates = q.fates.map((f) => fateOf(f)!.name); b.start(); L.begin(b); b.heir = () => null; b.onOver = () => void dusk(m, q, day, b.result === 'won'); return b;
  }, run, `${fullName(q.who)}. ${HOUR_NAMES[q.hour]}.`); await run();
}
async function dusk(m: Menu, q: Morning, day: string, won: boolean) {
  const g = m.g, K = g.kleos!, S = g.save, alive = g.hand.f.alive, hard = g.set.difficulty, D = DIFFICULTY[hard], score = tally(K.glory, won, alive, hard); let best = score, tries = 1; if (day) { const o = S.morning?.day === day ? S.morning : { day, glory: 0, tries: 0 }; tries = o.tries + 1; best = Math.max(o.glory, score); S.morning = { day, glory: best, tries }; g.keep(); }
  g.input.enabled = false; g.input.touch.show(false); g.input.unlock(); await g.fade(1, 0.8); g.hud.show(false); g.state = 'menu'; const p = el('div'), c = el('div', 'col', '', p), text = said(q, { score, kills: K.rec.kills, won, alive, hard: D.name, day }); heading(`${score}`, c); say('p', alive ? (won ? `${q.who.name} walked home, and was asked about it, and said that it had been all right.` : `${q.who.name} walked home with the rest of them, not talking.`) : won ? `They held it. ${q.who.name} wasn’t told.` : `That was the morning of ${q.name}, and that was ${q.who.name}.`, c);
  say('p', `Glory ${Math.round(K.glory)}, ${K.rec.kills} killed, ${won ? 'and the day won' : 'and the day lost'}${alive ? ', and alive at the end of it' : ''}. Difficulty: ${D.name}.${day ? ` Best today: ${best}, in ${tries} ${tries === 1 ? 'go' : 'goes'}.` : ''}`, c, 'soft'); const t = el('pre', 'soft', text, c); t.style.cssText = 'white-space:pre-wrap;font:inherit;user-select:text'; t.tabIndex = 0;
  const f = el('div', 'list', '', c), again = choice(f, 'The same morning', () => void wake(m, q, day), { big: true }), cp = choice(f, 'Copy that, to send to somebody', () => { const put = (s: string) => { cp.querySelector('.txt')!.textContent = s; }; void (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('none'))).then(() => put('Copied'), () => put('It can’t be copied here. The words are above.')); }); choice(f, 'See it on a jar', () => { void m.told(() => { morningPage(m, day ? undefined : q.seed); void m.leave(); }); }); choice(f, 'Leave it there', () => void m.leave(), { quiet: true }); m.pages.show({ el: p, theme: 'clay', back: () => void m.leave(), first: again }); void g.fade(0, 0.6);
}
