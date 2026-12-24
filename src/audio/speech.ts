// People speaking. The words on the screen are English. What is heard is Homer: whole phrases out of the Iliad, as they stand
// there, picked by what is being talked about. It is not a translation of the line, and the settings say so.
import { Rng } from '../core/math.ts';
import type { Voice } from './api.ts';
import { filt, finishing, peak, scale, sec, type F32 } from './dsp.ts';
import { type Act, uttering, who, word } from './voice.ts';

/** What is being talked about → what Homer has for it, in the mouth's own spelling (see voice.ts): words parted by bars, an apostrophe before the vowel that carries the accent. */
const HOMER: readonly (readonly [RegExp, string])[] = ([
  ['friends? men stand brave courage hold together shields line', "a: n 'e r e s | 'e s t e | ph 'i l o i"], // ἀνέρες ἔστε, φίλοι
  ['fight fighting strength attack forward charge strong', "m n 'E: s a s th e | d e | th 'u: r i d o s | a l k 'E: s"], // μνήσασθε δὲ θούριδος ἀλκῆς
  ['oh alas gods sorry shame terrible', "'O: | p 'o p o i"], // ὦ πόποι
  ['troy city fall falls burn end hill', "'e s s e t a i | 'E: m a r | h 'o t | a n | p o t | o l 'O: l E: i | 'i: l i o s | h i: r 'E:"], // ἔσσεται ἦμαρ ὅτ᾽ ἄν ποτ᾽ ὀλώλῃ Ἴλιος ἱρή
  ['song sing singer anger angry rage story tell', "m 'E: n i n | 'a e: d e | th e 'a:"], // μῆνιν ἄειδε, θεά
  ['best better first always proud win won', "a i 'e n | a r i s t 'e u e: n"], // αἰὲν ἀριστεύειν
  ['leaves live lives years people born everybody', "h 'o i E: | p e r | ph 'y l l O: n | g e n e 'E:"], // οἵη περ φύλλων γενεή
  ['bird birds omen country seer sign', "h 'e: s | o i O: n 'o s | 'a r i s t o s"], // εἷς οἰωνὸς ἄριστος
  ['defend protect wall children save', "a m 'y: n e s th a i | p e r 'i | p 'a t r E: s"], // ἀμύνεσθαι περὶ πάτρης
  ['achilles myrmidon myrmidons fast quick', "p 'o d a s | O: k 'y s | a kh i l l 'e u s"], // πόδας ὠκὺς Ἀχιλλεύς
  ['hector', "k o r y th a 'i o l o s | h 'e k t O: r"], // κορυθαίολος Ἕκτωρ
  ['agamemnon king kings chief', "'a n a k s | a n d r 'O: n | a g a m 'e m n O: n"], // ἄναξ ἀνδρῶν Ἀγαμέμνων
  ['menelaus brother shout', "b o 'E: n | a g a th 'o s | m e n 'e l a: o s"], // βοὴν ἀγαθὸς Μενέλαος
  ['odysseus clever trick horse idea', "p o l 'y m E: t i s | o d y s s 'e u s"], // πολύμητις Ὀδυσσεύς
  ['ajax big tall', "m 'e g a s | t e l a m 'O: n i o s | 'a i a: s"], // μέγας Τελαμώνιος Αἴας
  ['priam', "p r 'i a m o s | k a i | l a: 'o s"], // Πρίαμος καὶ λαός
  ['morning dawn light tomorrow day early', "r o d o d 'a k t y l o s | E: 'O: s"], // ῥοδοδάκτυλος Ἠώς
  ['sea water sail wind swim', "p o l y ph l 'o i s b o i o | th a l 'a s s E: s"], // πολυφλοίσβοιο θαλάσσης
  ['ship ships oar oars boat beach hull', "th o 'a: s | e p 'i | n 'E: a s | a kh a i 'O: n"], // θοὰς ἐπὶ νῆας Ἀχαιῶν
  ['home house leave wife back', "'o i k a d e | p e r | s 'y n | n E: y s 'i | n e 'O: m e th a"], // οἴκαδέ περ σὺν νηυσὶ νεώμεθα
  ['father fathers remember son sons old', "m n 'E: s a i | p a t r 'o s | s 'o i o"], // μνῆσαι πατρὸς σοῖο
  ['please pity mercy god', "a l l | a i d 'e i o | th e 'u: s"], // ἀλλ᾽ αἰδεῖο θεούς
  ['beg knees kneel spare kill', "g u: n 'u: m a i | s | a kh i l 'e u"], // γουνοῦμαί σ᾽, Ἀχιλεῦ
  ['ransom alive prisoner gold pay price sell buy', "'a k s i a | d 'e k s a i | 'a p o i n a"], // ἄξια δέξαι ἄποινα
  ['weep weeps tears cry cried crying', "d 'a k r y | kh 'e O: n"], // δάκρυ χέων
  ['sir grandfather age', "'O: | g 'e r o n"], // ὦ γέρον
  ['child boy girl baby daughter little small', "t 'e k n o n | t 'i | k l 'a i e: s"], // τέκνον, τί κλαίεις
  ['who whose stranger name', "t 'i s | p 'o th e n | e: s | a n d r 'O: n"], // τίς πόθεν εἰς ἀνδρῶν
  ['what said say says mean word words', "p 'o i o n | t 'o n | m 'y: th o n | 'e e: p e s"], // ποῖον τὸν μῦθον ἔειπες
  ['achaeans achaean greeks argives mycenae hair', "k 'a r E: | k o m 'o O: n t e s | a kh a i 'o i"], // κάρη κομόωντες Ἀχαιοί
  ['trojan trojans horses stable mare foal', "t r 'O: e s | h i p p 'o d a m o i"], // Τρῶες ἱππόδαμοι
  ['allies lycian lycians neighbours', "t r 'O: e s | k a i | l 'y k i o i | k a i | d 'a r d a n o i"], // Τρῶες καὶ Λύκιοι καὶ Δάρδανοι
  ['night dark sleep asleep bed tired rest', "n 'y k s | d | 'E: d E: | t e l 'e th e:"], // νὺξ δ᾽ ἤδη τελέθει
  ['bread wine eat drink hungry food cook fish figs barley', "s 'i: t u: | k a i | 'o i n o i o"], // σίτου καὶ οἴνοιο
  ['blood bleed bleeding earth ground field', "r 'e e | d | h 'a i m a t i | g 'a i a"], // ῥέε δ᾽ αἵματι γαῖα
  ['dead patroclus lies lie body grave bury', "k 'e i t a i | p 'a t r o k l o s"], // κεῖται Πάτροκλος
  ['bear patience wait mother endure enough', "t 'e t l a th i | m 'E: t e r | e m 'E:"], // τέτλαθι, μῆτερ ἐμή
  ["perhaps know knows hope maybe god's", "th e 'O: n | e n | g 'u: n a s i | k 'e i t a i"], // θεῶν ἐν γούνασι κεῖται
  ['welcome hello friend greetings good', "kh 'a i r e t e"], // χαίρετε
  ['yes swear promise oath', "n 'a i | m 'a | t 'o d e | s k 'E: p t r o n"], // ναὶ μὰ τόδε σκῆπτρον
  ['fate die dying death thread now last', "n 'y: n | 'a u t e | m e | m 'o i r a | k i kh 'a: n e:"], // νῦν αὖτέ με μοῖρα κιχάνει
  ['go come hurry walk run bring', "b 'a s k | 'i th i"], // βάσκ᾽ ἴθι
  ['helen woman women queen', "d 'i: a | g y n a i k 'O: n"], // δῖα γυναικῶν
  ['beautiful face blame fault worth', "u: | n 'e m e s i s"], // οὐ νέμεσις
  ['zeus thunder rain pray prayer', "z d 'e u | p 'a t e r | 'i: d E: th e n | m e d 'e O: n"], // Ζεῦ πάτερ, Ἴδηθεν μεδέων
  ['apollo bow arrow arrows listen hear plague', "k l 'y: th i | m e u | a r g y r 'o t o ks"], // κλῦθί μευ, ἀργυρότοξ᾽
  ['glory famous fame poem', "k l 'e o s | 'a ph th i t o n | 'e s t a i"], // κλέος ἄφθιτον ἔσται
  ['fire flame torch hearth smoke', "'o i s e t e | p 'y: r"], // οἴσετε πῦρ
  ['spear spears bronze javelin', "d o l i kh 'o s k i o n | 'e n kh o s"], // δολιχόσκιον ἔγχος
  ['sword swords blade knife smith', "k s 'i ph o s | a r g y r 'o E: l o n"], // ξίφος ἀργυρόηλον
  ['shield tower leather hide', "s 'a k o s | E: 'y t e | p 'y r g o n"], // σάκος ἠΰτε πύργον
  ['order orders command council master', "u: k | a g a th 'o n | p o l y k o i r a n 'i E:"], // οὐκ ἀγαθὸν πολυκοιρανίη
  ['two both pair us', "s 'y n | t e | d 'y | e r kh o m 'e n O:"], // σύν τε δύ᾽ ἐρχομένω
  ['fool stupid learn learnt mistake wrong', "r e kh th 'e n | d e | t e | n 'E: p i o s | 'e g n O:"], // ῥεχθὲν δέ τε νήπιος ἔγνω
  ['away flee gone lost', "ph 'e u g e | m 'a l"], // φεῦγε μάλ᾽
  ['why heart think thinking thought mind afraid', "t 'i E: | m o i | t 'a u t a | ph 'i l o s | d i e l 'e k s a t o | th y: m 'o s"], // τίη μοι ταῦτα φίλος διελέξατο θυμός
] as const).map(([k, g]) => [new RegExp(`\\b(${k.replace(/\?/g, '').replace(/ /g, '|')})\\b`, 'g'), g]);
/** …and for talk of nothing in particular. */
const PLAIN = ["a l l | 'a g e | d 'E:" /* ἀλλ᾽ ἄγε δή */, "k a t 'a | m 'o i r a n | 'e e: p e s" /* κατὰ μοῖραν ἔειπες */, "h 'O: s | 'e s s e t a i | h O: s | a g o r 'e u e: s" /* ὣς ἔσσεται ὡς ἀγορεύεις */, "n 'a i | d 'E: | t 'a u t a | g e | p 'a n t a" /* ναὶ δὴ ταῦτά γε πάντα */];
const TWO: Record<string, string> = { ph: 'p h', th: 't h', kh: 'k h', ps: 'p s', z: 's' };
const FEM = /^(helen|hecuba|cassandra|andromache|clonie|bremusa|briseis|an old woman|a woman|the weaver|a girl|a nurse)/i;
/** The throat of somebody who is not standing there to be asked. */
export function voiceOf(name: string): Voice { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973; const child = /^(a child|the boy|a boy)/i.test(name), old = /old|priam|nestor/i.test(name), female = FEM.test(name) || child; return { pitch: child ? 1 : old ? 0.3 : 0.25 + (h % 50) / 100, rough: old ? 0.5 : 0.12 + (h % 23) / 100, female, seed: (h % 100) / 10 }; }

/** What is heard for a line, a breath at a time: about as long as the line is, and never the same phrase twice running. */
export function greek(line: string): { say: string[]; end: '.' | '?' | '!' | ',' }[] {
  let seed = 3; for (const c of line) seed = (seed * 33 + c.charCodeAt(0)) >>> 0; const r = new Rng(seed || 1), low = line.toLowerCase().replace(/[’‘]/g, "'"), said = line.trim(), end = (/[?!]/.exec(said.slice(-3))?.[0] ?? '.') as '?' | '!' | '.', n = Math.min(4, Math.max(1, Math.round(said.length / 42)));
  const hits = HOMER.map(([k, g]) => { const m = [...low.matchAll(k)]; return { g, at: m[0]?.index ?? -1, w: m.length }; }).filter((h) => h.w).sort((a, b) => b.w - a.w || a.at - b.at).slice(0, n).sort((a, b) => a.at - b.at).map((h) => h.g);
  if (!hits.length) hits.push(r.pick(PLAIN)); else if (hits.length < n && r.chance(0.5)) hits.unshift(r.pick(PLAIN));
  return hits.map((g, i) => ({ say: g.split(' | '), end: i === hits.length - 1 ? end : i % 2 ? '.' : ',' }));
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
