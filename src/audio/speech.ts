// People speaking. The words on the screen are English; what is heard is the old language, put together from the words Homer
// has for what is being said, in his pronunciation: pitch accents instead of stress, long vowels twice as long, h's and all.
import { Rng } from '../core/math.ts';
import type { Voice } from './api.ts';
import { filt, finishing, peak, scale, sec, type F32 } from './dsp.ts';
import { type Act, uttering, who, word } from './voice.ts';

/** English word → Homer's, in the mouth's own spelling (see voice.ts). An apostrophe goes before the vowel that carries the accent. */
const LEX: Record<string, string> = {
  achilles: "a k h i l l 'e u s", hector: "h 'e k t O: r", menelaus: "m e n 'e l a: o s", patroclus: "p 'a t r o k l o s", ajax: "'a i a: s", paris: "p 'a r i s", helen: "h e l 'e n E:", priam: "p r 'i a m o s", troy: "'i: l i o s", odysseus: "o d y s s 'e u s", zeus: "z d 'e u s", agamemnon: "a g a m 'e m n O: n", anticlus: "'a n t i k l o s",
  father: "p a t 'E: r", fathers: "p a t 'e r e s", mother: "m 'E: t E: r", son: "h y i 'o s", child: "t 'e k n o n", baby: "n 'E: p i o s", brother: "k a s 'i g n E: t o s", friend: "ph 'i l o s", friends: "h e t a 'i r o i", man: "a n 'E: r", men: "'a n d r e s", woman: "g y n 'E:", wife: "'a l o k h o s", king: "'a n a k s", old: "g 'e r O: n", boy: "p 'a i s", god: "th e 'o s", gods: "th e 'o i", goddess: "th e 'a:", everyone: "p 'a n t e s", all: "p 'a n t a", nobody: "u: t 'i s", nothing: "u: d 'e n", somebody: "t 'i s", you: "s 'y", i: "e g 'O:", me: "e m 'e", my: "e m 'o s", us: "h E: m 'a s", we: "h E: m 'e: s", he: "h 'o g e", him: "'a u t o n", she: "h 'E: g e", they: "h 'o i g e", who: "t 'i s",
  ship: "n 'E: u s", ships: "n 'E: e s", sea: "th 'a l a s s a", water: "h 'y d O: r", river: "p o t a m 'o s", sand: "ps 'a m a th o s", wall: "t 'e: k h o s", walls: "t 'e: k h e a", gate: "p 'y l a i", door: "th 'y r E:", house: "d 'o m o s", home: "'o i k a d e", city: "p 't o l i s", road: "h o d 'o s", fire: "p 'y: r", sun: "E: 'e l i o s", night: "n 'y k s", day: "'E: m a r", days: "'E: m a t a", light: "ph 'a o s", dark: "s k 'o t o s", earth: "g 'a i a", horse: "h 'i p p o s", horses: "h 'i p p o i", dog: "k 'y O: n", wood: "k s 'y l o n", gold: "k h r y: s 'o s", wine: "'o i n o s", bread: "s 'i: t o s", lamp: "l 'a m p t E: r",
  war: "p 'o l e m o s", fight: "m 'a k h e s th a i", shield: "a s p 'i s", shields: "a s p 'i d e s", spear: "'e n k h o s", spears: "'e n k h e a", sword: "k s 'i ph o s", armour: "t 'e u k h e a", helmet: "k 'o r y s", blood: "h 'a i m a", dead: "n e k r 'o s", death: "th 'a n a t o s", die: "th a n 'e: n", kill: "k t 'a n e", name: "'o n o m a", face: "p r 'o s O: p o n", eyes: "'o m m a t a", hand: "k h 'e: r", hands: "k h 'e: r e s", foot: "p 'u: s", feet: "p 'o d e s", head: "k 'a r E:", heart: "th y: m 'o s", tears: "d 'a k r y a", word: "'e p o s", song: "a o i d 'E:", sleep: "h 'y p n o s", weep: "k l 'a i e: n",
  yes: "n 'a i", no: "'u:", not: "'u:", never: "'u: p o t e", go: "'i th i", come: "'e l th e", run: "th 'e e", stand: "s t 'E: t e", stop: "p 'a u s a i", get: "l a b 'e", up: "'a n a", down: "k 'a t O:", home_: "", look: "i d 'u:", see: "'o r a:", hear: "'a k u: e", say: "'e: p e", said: "'e: p e n", tell: "'e n n e p e", know: "'o i d a", give: "d 'o s", take: "l a b 'e", bring: "ph 'e r e", hold: "'e k h e", leave: "l 'i p e", wait: "m 'e n e", eat: "ph 'a g e", please: "l 'i s s o m a i", sorry: "'O: m o i", oh: "'O:", well: "'E: t o i", now: "n 'y: n", here: "'e n th a", there: "e k 'e: th i", again: "'a u t i s", then: "'e p e: t a", why: "t 'i:", what: "t 'i", where: "p 'u:", how: "p 'O: s", when: "h 'o t e", if: "'e: k e", and: "k a i", but: "a l l 'a", or: "'E: e", one: "h 'e: s", two: "d 'y O:", three: "t r 'e: s", nine: "e n n 'e a", ten: "d 'e k a", twelve: "d O: d 'e k a", first: "p r 'O: t o s", good: "e s th l 'o s", bad: "k a k 'o s", great: "m 'e g a s", big: "m 'e g a s", long: "d E: r 'o n", young: "n 'e o s", cold: "ps y k h r 'o s", warm: "th e r m 'o s", best: "'a r i s t o s", love: "ph i l 'e O:", want: "e th 'e l O:", must: "k h r 'E:",
};
/** What holds a line together where no word has been found for it. */
const SMALL = ["d 'e", "g 'a r", "m 'e n", "t 'e", "n y", "p e r", "a r a", "k e n", "t o i", "d 'E:"], FILL = ["'a u t a: r", "e p 'e i", "'a i e i", "m 'a l a", "p e r 'i", "t 'o i o s", "'e n th a", "'E: d E:", "m 'e g a", "h 'O: s", "p 'o l l a", "t 'a u t a", "k r a d 'i E:", "k 'e i t a i", "'e s t i", "t 'e t l a th i", "ph r e s 'i", "th y: m 'O: i", "'a l g e a", "p 'a s kh o n"];
const TWO: Record<string, string> = { ph: 'p h', th: 't h', kh: 'k h', ps: 'p s', z: 's' };
const FEM = /^(helen|hecuba|cassandra|andromache|clonie|bremusa|briseis|an old woman|a woman|the weaver|a girl|a nurse)/i;
/** The throat of somebody who is not standing there to be asked. */
export function voiceOf(name: string): Voice { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973; const child = /^(a child|the boy|a boy)/i.test(name), old = /old|priam|nestor/i.test(name), female = FEM.test(name) || child; return { pitch: child ? 1 : old ? 0.3 : 0.25 + (h % 50) / 100, rough: old ? 0.5 : 0.12 + (h % 23) / 100, female, seed: (h % 100) / 10 }; }

/** The line in the old tongue, a breath at a time. */
export function greek(line: string): { say: string[]; end: '.' | '?' | '!' | ',' }[] {
  let seed = 3; for (const c of line) seed = (seed * 33 + c.charCodeAt(0)) >>> 0; const r = new Rng(seed || 1), out: ReturnType<typeof greek> = [];
  for (const m of line.replace(/[’‘]/g, "'").matchAll(/([^.,;:?!…—]+)([.,;:?!…—]*)/g)) {
    const w = (m[1].toLowerCase().match(/[a-z']+/g) ?? []).map((x) => x.replace(/'(s|re|ll|ve|d|m|t)$/, '').replace(/n$/, (n) => (x.endsWith("n't") ? '' : n))); if (!w.length) continue;
    const say: string[] = []; let skipped = 0; for (const x of w) { const g = LEX[x]; if (g && (say.at(-1) !== g)) { say.push(g); skipped = 0; } else if (++skipped > 2) { say.push(r.pick(FILL)); skipped = 0; } } if (!say.length) say.push(r.pick(FILL)); if (say.length > 1 && r.chance(0.7)) say.splice(1, 0, r.pick(SMALL)); if (say.length === 1 && w.length > 2) say.push(r.pick(FILL));
    out.push({ say: say.slice(0, 7), end: /\?/.test(m[2]) ? '?' : /!/.test(m[2]) ? '!' : /[.…—]/.test(m[2]) ? '.' : ',' });
  }
  return out.slice(0, 7);
}
/** Say it. */
export function* speaking(line: string, v: Voice, seed: number, sr: number): Generator<void, F32, void> {
  const r = new Rng((seed ^ 0x5bd1) >>> 0 || 1), w = who(v); w.tract *= 1 + 0.03 * Math.sin(v.seed * 12.9898); w.f0 *= 1 + 0.05 * Math.sin(v.seed * 78.233);
  const parts: { act: Act; at: number }[] = [], C = greek(line); let t = 0.02;
  C.forEach((c, ci) => {
    const loud = c.end === '!' ? 1 : 0, pace = r.range(0.80, 0.94) * (loud ? 0.92 : 1), say: Act['say'][number][] = [], f0: number[] = [], amp: number[] = [0, 0], base = w.f0 * (loud ? 1.42 : 1.04) * r.range(0.97, 1.04); let T = 0; const n = c.say.length;
    c.say.forEach((g, i) => {
      const fall = 1 - 0.20 * (i / Math.max(1, n - 1)) * (c.end === '?' ? 0.4 : 1), last = i === n - 1; let accent = false; const toks = g.split(/\s+/).filter(Boolean).flatMap((q) => { const a = q.startsWith("'"), k = a ? q.slice(1) : q, b = TWO[k] ? TWO[k].split(' ') : [k]; return b.map((z, j) => ({ z, a: a && j === b.length - 1 })); });
      toks.forEach(({ z, a }, k) => {
        const e = word(z, pace)[0], vowel = /^[aAeEiouOy@^]/.test(z), end = last && k >= toks.length - 2 && vowel; e.d *= (vowel ? 0.62 : 0.80) * (end ? (c.end === ',' ? 1.35 : 1.7) : 1) * r.range(0.9, 1.12); say.push(e); if (a) accent = true;
        if (vowel) { const hi = a ? 1.24 + 0.12 * loud : accent ? 0.97 : 1.06; f0.push(T + e.d * 0.25, base * fall * hi * r.range(0.98, 1.02)); if (a) f0.push(T + e.d * 0.9, base * fall * (last ? 0.98 : 1.10)); amp.push(T + e.d * 0.4, (a ? 1 : 0.74) * (last ? 0.86 : 1)); } T += e.d;
      });
    });
    const L = T + 0.09; if (c.end === '?') f0.push(T * 0.985, base * 1.34, L, base * 1.40); else if (c.end === ',') f0.push(L, base * 0.98); else f0.push(T * 0.99, base * 0.80, L, base * 0.70); amp.push(T, c.end === '?' ? 0.7 : 0.42, L, 0);
    const q = loud ? 0.80 : 0.52; parts.push({ at: t, act: { len: L, say, f0, amp, tense: [0, q - 0.05, 0.08, q, L * 0.8, q - 0.06, L, 0.2], air: [0, 0.24, 0.1, 0.13, L * 0.8, 0.17, L, 0.4], rough: [0, 0.10 + w.rough * 0.18, 0.12, w.rough * 0.14, L * 0.75, w.rough * 0.16, L, 0.25 + w.rough * 0.4], open: loud ? 0.42 : 0.07, chest: 0.65, jitter: 0.008 } });
    t += L + (c.end === ',' ? r.range(0.10, 0.18) : r.range(0.24, 0.40)) * (ci === C.length - 1 ? 0 : 1);
  });
  const o = sec(t + 0.05, sr); for (const p of parts) yield* uttering(o, sr, p.at, w, p.act, r.int(1, 2e9), 1);
  filt(o, sr, 'hp', 75, 0.7); filt(o, sr, 'loshelf', 210, 0.7, 0.5); filt(o, sr, 'hishelf', 1900, 0.6, 3); filt(o, sr, 'hishelf', 3600, 0.6, 4); /* what is lost first in the noise of a camp is the edge of the consonants */ scale(o, 0.85 / (peak(o) || 1)); yield; return yield* finishing(o, sr, -18, 0.94, 0.004, 0.05);
}
