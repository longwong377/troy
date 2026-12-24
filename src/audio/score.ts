// The composer. One song is made for the whole game: a question, an answer and a bridge, each a chain of structural tones
// with a fixed set of gestures between them. Every mood sings that same song in its own mode, metre and voices, so the
// tune of the menu comes back broken in defeat and blazing in the aristeia.
// Modes and metres follow the old writers: Dorian for men at war, Phrygian for ecstasy, Mixolydian for dirges; the paean
// goes in fives, the march in anapaests, terror in dochmiacs, and the lyre alone recites in hexameters.
import { clamp, lerp, Rng, sat } from '../core/math.ts';
import type { Clip, Inst, Note } from './instruments.ts';
import type { Mood } from './api.ts';

export interface Bar { /** seconds */ dur: number; /** moments where another mood may cut in, from the bar line */ cuts: number[]; clips: Clip[] }
/** Intensity layers: a clip on layer k is heard once the fight passes LAYER_AT[k]. */
export const LAYER_AT = [0, 0.12, 0.28, 0.42, 0.56, 0.7, 0.84];

// ------------------------------------------------------------------------------------------
// Pitch: seven-note harmoniai in Pythagorean tuning, final on D unless moved
// ------------------------------------------------------------------------------------------
const PYTH = [1, 256 / 243, 9 / 8, 32 / 27, 81 / 64, 4 / 3, 1024 / 729, 3 / 2, 128 / 81, 27 / 16, 16 / 9, 243 / 128];
export const MODES = { dorian: [0, 1, 3, 5, 7, 8, 10], phrygian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 5, 7, 9, 11], mixolydian: [0, 1, 3, 5, 6, 8, 10], hypodorian: [0, 2, 3, 5, 7, 8, 10], iastian: [0, 2, 4, 5, 7, 9, 10], chromatic: [0, 1, 2, 5, 7, 8, 9] };
interface Key { tonic: number; mode: readonly number[] }
export const D3 = 146.832;
const hz = (k: Key, d: number) => { const o = Math.floor(d / 7), i = d - o * 7; return k.tonic * 2 ** o * PYTH[k.mode[i]]; };
/** Where the players have moved the final for this telling of the piece. */
let moved = 1;
const key = (mode: keyof typeof MODES, up = 0): Key => ({ tonic: moved * D3 * (up === 0 ? 1 : up === 5 ? 4 / 3 : up === 7 ? 3 / 2 : up === -2 ? 8 / 9 : 2 ** (up / 12)), mode: MODES[mode] });

// ------------------------------------------------------------------------------------------
// Melody
// ------------------------------------------------------------------------------------------
interface Tone { t: number; d: number; g: number; s: number; o: number }
interface Song { ask: number[]; ask2: number[]; answer: number[]; bridge: number[]; gest: number[][] }
/** Five structural tones: the first of each of four bars, then the goal. 0 final, 3 fourth, 4 fifth, 7 octave. */
const ASK = [[0, 2, 4, 3, 4], [4, 5, 4, 2, 4], [0, 4, 5, 4, 3], [4, 3, 2, 3, 4], [2, 4, 5, 3, 4], [0, 3, 4, 5, 4], [4, 6, 5, 3, 4], [0, 4, 3, 2, 3]];
const ANSWER = [[4, 5, 3, 1, 0], [5, 4, 2, 1, 0], [4, 2, 3, 1, 0], [3, 4, 2, 1, 0], [7, 5, 4, 2, 0], [4, 3, 1, 2, 0], [2, 4, 3, 1, 0], [6, 4, 3, 1, 0]];
const BRIDGE = [[7, 6, 7, 5, 4], [7, 8, 6, 5, 4], [5, 7, 6, 4, 4], [4, 7, 8, 6, 4], [7, 5, 6, 4, 3], [5, 6, 7, 8, 7]];
const GEST = [[1, 1, -1, -1], [-1, 1, 1, -1], [-1, -1, 1, 1], [1, -1, -1, 1], [0, 1, -1, 1], [2, -1, -1, 1], [1, 0, -1, -1], [-1, 0, 1, 1]];
export function writeSong(seed: number): Song { const r = new Rng(seed), a = r.pick(ASK), g = r.pick(GEST), h = r.pick(GEST); return { ask: a, ask2: r.pick(ASK.filter((x) => x !== a && x[0] === a[0])) ?? a, answer: r.pick(ANSWER), bridge: r.pick(BRIDGE), gest: [g, h, g, r.pick(GEST)] }; }
/** Walk from one structural tone to the next through a rhythm cell, following the bar's gesture but never losing the way. */
function walk(cell: readonly number[], from: number, to: number, gest: readonly number[], home: boolean): number[] {
  const n = cell.length, out = [from]; let cur = from; if (home && n === 1) return [to];
  for (let k = 1; k < n; k++) { if (home && k === n - 1) { out.push(to); break; } const left = n - k - (home ? 1 : 0), want = cur + gest[(k - 1) % gest.length]; let nx = want; const D = to - cur; if (Math.abs(to - want) > left + 1) nx = cur + Math.sign(D) * clamp(Math.abs(D) - left, 1, 2); if (nx === out[k - 1] && k > 1 && nx === out[k - 2]) nx += D >= 0 ? 1 : -1; out.push(nx); cur = nx; }
  return out;
}
/** A four-bar line. `cells` are bar rhythms in pulses; the last bar lands on the goal and stays. */
function line(song: Song, skel: readonly number[], cells: readonly (readonly number[])[], r: Rng, orn = 0.3): Tone[] {
  const out: Tone[] = []; let t = 0;
  cells.forEach((c, b) => { const home = b === cells.length - 1, s = skel[Math.min(b, 3)], e = home ? skel[4] : skel[b + 1], g = walk(c, s, e, song.gest[b % 4], home); c.forEach((d, i) => { const long = d >= 3 || (home && i === c.length - 1); out.push({ t, d, g: g[i], s: i === 0 ? 1 : d >= 2 ? 0.75 : 0.5, o: long && r.next() < orn ? r.int(1, 3) : 0 }); t += d; }); });
  return out;
}
const total = (cells: readonly (readonly number[])[]) => cells.reduce((a, c) => a + c.reduce((x, y) => x + y, 0), 0);
/** Tones to playable notes. The line breathes: louder toward its middle and top. */
function notes(T: readonly Tone[], k: Key, pulse: number, oct = 0, gate = 0.96, v = 0.8, plain = false): Note[] {
  const end = T.length ? T[T.length - 1].t + T[T.length - 1].d : 1, hi = Math.max(...T.map((x) => x.g)), lo = Math.min(...T.map((x) => x.g));
  return T.map((x) => ({ t: x.t * pulse, d: x.d * pulse * gate, f: hz(k, x.g + oct * 7), v: clamp(v * (0.62 + 0.2 * x.s + 0.1 * Math.sin(Math.PI * x.t / end) + 0.12 * (x.g - lo) / (hi - lo + 1)), 0.05, 1), o: plain ? 0 : x.o }));
}
/** Drum writing: D d deep, T t rim, s ghost, dots rest. One character is one pulse. */
const beat = (p: string, pulse: number, v = 0.9): Note[] => { const o: Note[] = []; for (let i = 0; i < p.length; i++) { const c = p[i]; if (c === '.' || c === ' ') continue; const up = c === 'D' || c === 'T'; o.push({ t: i * pulse, d: pulse, f: c === 'D' || c === 'd' ? 0 : c === 's' ? 2 : 1, v: v * (up ? 1 : c === 's' ? 0.38 : 0.6) }); } return o; };

// ------------------------------------------------------------------------------------------
// Pieces: one per mood
// ------------------------------------------------------------------------------------------
interface Put { g?: number; pan?: number; wet?: number; layer?: number; at?: number; say?: string; k?: number; /** how many different performances to keep */ takes?: number }
const LONG: Partial<Record<Inst, number>> = { men: 2, women: 2, men_low: 2, solo_f: 2, solo_m: 2, horn: 2, gut: 2, lyre: 2, kithara: 2 };
class Page {
  clips: Clip[] = []; dur: number; cuts: number[]; r: Rng;
  constructor(dur: number, cuts: number[], r: Rng) { this.dur = dur; this.cuts = cuts; this.r = r; }
  put(inst: Inst, n: Note[], p: Put = {}) { if (n.length) this.clips.push({ inst, notes: n, at: p.at ?? 0, g: p.g ?? 1, pan: p.pan ?? 0, wet: p.wet ?? 0.25, layer: p.layer ?? 0, seed: 1 + this.r.int(0, (p.takes ?? LONG[inst] ?? 3) - 1), say: p.say, k: p.k }); }
}
type Piece = (i: number, x: number) => Bar;
const every = (dur: number, n: number) => Array.from({ length: n }, (_, i) => dur * i / n);
const one = (f: number, d: number, v = 0.8, t = 0, o = 0): Note => ({ t, d, f, v, o });

const PIECES: Record<Exclude<Mood, 'silence'>, (song: Song, r: Rng) => Piece> = {
  /** Lyre reciting hexameters by the sea; now and then a voice too far off to be sure of. */
  menu(song, r) {
    const k = key('phrygian'), p = 0.262, foot = p * 4, F: number[][] = [[2, 1, 1], [2, 2]], pick = () => r.pick([F[0], F[0], F[1]]), A = [[2, 1, 1], pick(), [2, 1, 1], [2, 1, 1], [2, 1, 1], [4]], B = [[2, 1, 1], [2, 2], [2, 1, 1], [2, 2], [2, 1, 1], [4]];
    const hex = (sk: number[], C: number[][]) => { const s6 = [sk[0], sk[1], sk[1] + 1, sk[2], sk[3], sk[4]]; const out: Tone[] = []; let t = 0; C.forEach((c, b) => { const g = walk(c, s6[b], b === 5 ? sk[4] : s6[b + 1], song.gest[b % 4], b === 5); c.forEach((d, i) => { out.push({ t, d, g: g[i], s: i === 0 ? 1 : 0.55, o: i === 0 && b === 2 ? 1 : 0 }); t += d; }); }); return out; };
    const L = [hex(song.ask, A), hex(song.answer, B), hex(song.bridge, A), hex(song.answer, A)], voice = line(song, song.ask, [[3, 1], [2, 2], [3, 1], [4]], r, 0.7), voice2 = line(song, song.answer, [[3, 1], [2, 2], [3, 1], [4]], r, 0.7);
    return (i) => {
      const c = i % 22, q = new Page(foot * 3, every(foot * 3, 3), r), cyc = Math.floor(i / 22), ly = (T: Tone[], v: number) => { q.put('lyre', notes(T, k, p, 0, 0.98, v), { g: 1, wet: 0.42, pan: -0.12 }); };
      const bass = (d: number, v = 0.55) => q.put('lyre', [one(hz(k, d - 7), foot * 3, v)], { g: 0.75, wet: 0.45, pan: 0.1 });
      if (c === 0) { ly(L[0], 0.8); bass(0); } if (c === 1) bass(-1 + 1); if (c === 3) { ly(L[1], 0.82); bass(0); } if (c === 4) bass(3, 0.45); if (c === 5) q.put('lyre', [one(hz(k, -7), 2, 0.5), one(hz(k, 0), 2, 0.4, foot)], { wet: 0.5, g: 0.7 });
      if (c === 6) q.put('men_low', [one(hz(k, -7), foot * 11, 0.5)], { g: 0.34, wet: 0.7, say: 'u', k: 0.2 });
      if (c === 7) q.put('solo_f', notes(voice, k, p * 2.1, 1, 1, 0.8), { g: 0.34, wet: 0.92, pan: 0.45, say: 'aoeia', k: 0.35 }); if (c === 10) { q.put('solo_f', notes(voice2, k, p * 2.1, 1, 1, 0.75), { g: 0.32, wet: 0.92, pan: 0.45, say: 'oaieo', k: 0.35 }); q.put('men_low', [one(hz(k, -7), foot * 10, 0.5)], { g: 0.3, wet: 0.7, say: 'u', k: 0.2 }); }
      if (c === 14) { ly(L[2], 0.85); bass(0); } if (c === 15) bass(4 - 7 + 7, 0.4); if (c === 17) { ly(L[3], 0.78); bass(0); q.put('men_low', [one(hz(k, -7), foot * 6, 0.45), ], { g: 0.28, wet: 0.7, say: 'o', k: 0.2 }); } if (c === 18) bass(0, 0.4);
      if (c === 20 && cyc % 2 === 0) q.put('horn', [one(hz(k, 0), 1.5, 0.5), one(hz(k, 4), 2.6, 0.6, 1.5)], { g: 0.12, wet: 0.97, pan: -0.6, k: 1 });
      if (c === 21) q.put('metal', [one(hz(k, 0), foot * 2.4, 0.5)], { g: 0.4, wet: 0.7, k: 0.8 }); return q;
    };
  },
  /** Evening by the fires: a rocking six, a tune passed round. */
  camp(song, r) {
    const k = key('hypodorian'), p = 0.212, bar = p * 6, a = r.pick([[2, 1, 2, 1], [2, 1, 3]]), b = r.pick([[3, 2, 1], [1, 1, 1, 2, 1]]), C = [a, b, a, [2, 1, 3]], E = [a, b, a, [3, 3]];
    const T = [line(song, song.ask, C, r, 0.25), line(song, song.answer, E, r, 0.25), line(song, song.bridge, C, r, 0.3), line(song, song.answer, E, r, 0.35)], roots = [0, 0, -1, 0, 3, -1, -3, 0], fig = r.pick([[0, 4, 7, 9, 7, 4], [0, 4, 7, 4, 8, 4]]);
    return (i, x) => {
      const q = new Page(bar, every(bar, 2), r), c = i % 40, ph = Math.floor(c / 4) % 4, rest = c >= 32, rt = roots[c % 8];
      if (c % 4 === 0 && !(rest && c >= 36)) { const lead = Math.floor(c / 16) % 2; if (!rest) { if (lead === 0) q.put('lyre', notes(T[ph], k, p, 1, 0.98, 0.82), { g: 0.95, pan: 0.18, wet: 0.24, k: 0.08 }); else q.put('aulos', notes(T[ph], k, p, 0, 0.97, 0.7), { g: 0.5, pan: 0.32, wet: 0.35 }); if (x > 0.55 && ph !== 2) q.put('men', notes(T[ph], k, p, -1, 1, 0.6, true), { g: 0.4, pan: -0.2, wet: 0.35, say: 'ao', k: 0.35 }); } }
      q.put('lyre', fig.map((d, j) => one(hz(k, rt + d - 7), p * 1.6, j === 0 ? 0.62 : j === 3 ? 0.46 : 0.34, j * p)), { g: 0.62, pan: -0.25, wet: 0.2 });
      const soft = 0.42 + 0.3 * x; if (i >= 4) q.put('frame', beat(c % 8 === 7 ? 'D.td.t' : r.pick(['D..t.s', 'D..t..', 'D.st.s']), p, soft), { g: 0.5, pan: 0.05, wet: 0.16 }); if (x > 0.35) q.put('sistrum', beat('t..t.t', p, 0.35), { g: 0.3, pan: 0.45, wet: 0.2 });
      if (rest && c % 4 === 0) q.put('men_low', [one(hz(k, -7), bar * 3.8, 0.55)], { g: 0.35, wet: 0.4, say: 'o', k: 0.2 }); return q;
    };
  },
  /** Market street: pipes in sevens over hand drums and clapping. */
  city(song, r) {
    const k = key('iastian'), p = 0.168, bar = p * 7, a = r.pick([[2, 1, 2, 2], [1, 1, 1, 2, 2], [3, 1, 1, 2]]), b = r.pick([[3, 2, 2], [2, 1, 2, 1, 1]]), C = [a, b, a, [1, 1, 1, 4]], E = [a, b, a, [2, 1, 4]];
    const T = [line(song, song.ask, C, r, 0.4), line(song, song.ask2, C, r, 0.4), line(song, song.answer, E, r, 0.4), line(song, song.bridge, C, r, 0.4), line(song, song.answer, E, r, 0.5)], F = [0, 1, 0, 2, 3, 4, 3, 4], rt = [0, 0, -1, 0, 0, 3, -1, 0];
    return (i, x) => {
      const q = new Page(bar, [0, p * 3], r), c = i % 48, ph = F[Math.floor(c / 4) % 8], solo = c >= 32 && c < 40;
      if (c % 4 === 0 && c < 44) { if (solo) q.put('kithara', notes(T[ph], k, p, 1, 0.95, 0.85), { g: 0.75, pan: -0.2, wet: 0.2 }); else { q.put('aulos', notes(T[ph], k, p, 1, 0.92, 0.8), { g: 0.55, pan: 0.22, wet: 0.24, k: 0.75 }); if (c >= 16) q.put('drone_pipe', [one(hz(k, 0), bar * 3.9, 0.6)], { g: 0.24, pan: 0.3, wet: 0.24 }); } if (x > 0.6 && ph === 4) q.put('women', notes(T[ph], k, p, 1, 1, 0.6, true), { g: 0.32, pan: -0.35, wet: 0.35, say: 'a' }); }
      const s = rt[c % 8]; q.put('kithara', [one(hz(k, s - 7), p * 3, 0.55), one(hz(k, s + 4 - 7), p * 2, 0.4, p * 3), one(hz(k, s), p * 2, 0.42, p * 5), one(hz(k, s + 4), p, 0.3, p * 5.03)], { g: 0.52, pan: -0.3, wet: 0.16 });
      q.put('frame', beat(c % 8 === 7 ? 'D.tTsts' : r.pick(['D.tT.t.', 'D.tT.ts', 'DstT.t.']), p, 0.75), { g: 0.62, pan: 0.08, wet: 0.14, k: 0.7 }); if (c >= 8) q.put('cymbals', beat('T.....t', p, 0.4), { g: 0.42, pan: 0.5, wet: 0.2 }); if (c >= 16 || x > 0.5) q.put('claps', beat('...t.t.', p, 0.6), { g: 0.32, pan: -0.5, wet: 0.24 }); return q;
    };
  },
  /** The night before. A held fifth, one voice, long gaps. */
  eve(song, r) {
    const k = key('dorian'), p = 0.62, bar = p * 8, C = [[3, 1], [2, 2], [3, 1], [4]], V = [line(song, song.ask, C, r, 0.8), line(song, song.answer, C, r, 0.8), line(song, song.bridge, C, r, 0.8), line(song, song.answer, C, r, 0.9)];
    return (i, x) => {
      const q = new Page(bar, every(bar, 4), r), c = i % 12; if (i % 2 === 0) { q.put('gut', [one(hz(k, -7), bar * 2.05, 0.6), one(hz(k, -3), bar * 2.05, 0.35, 0.8)], { g: 0.5, wet: 0.35, k: 0.18 }); q.put('men_low', [one(hz(k, -7), bar * 0.95, 0.5, 0.4), one(hz(k, c % 4 === 2 ? -8 : -7), bar * 0.95, 0.55, bar)], { g: 0.3, wet: 0.6, say: 'u', k: 0.15 }); }
      const v = [1, 3, 6, 8].indexOf(c); if (v >= 0) q.put(Math.floor(i / 12) % 2 ? 'solo_f' : 'solo_m', notes(V[v], k, p, Math.floor(i / 12) % 2 ? 1 : 0, 1, 0.75), { g: 0.5, wet: 0.62, pan: 0.12, say: r.pick(['aoiea', 'oaeio', 'ieaou']), k: 0.4 });
      if ([0, 5, 10].includes(c)) q.put('lyre', [one(hz(k, 0), 3, 0.5, 0), one(hz(k, 4), 3, 0.42, p * 2), one(hz(k, c === 5 ? 5 : 1), 3, 0.4, p * 4)], { g: 0.7, wet: 0.5, pan: -0.25 });
      if (c === 11) q.put('metal', [one(hz(k, 1) / 1, bar * 0.7, 0.6)], { g: 0.5, wet: 0.6 }); q.put('wardrum', [one(0, 1, 0.3 + 0.25 * x)], { g: 0.34, wet: 0.5, k: 0 }); return q;
    };
  },
  /** Anapaests, short short long: the step of a line walking to war. Players join as it goes. */
  march(song, r) {
    const k = key('dorian'), p = 0.277, bar = p * 8, a = r.pick([[1, 1, 2, 1, 1, 2], [1, 1, 2, 2, 2]]), b = r.pick([[2, 2, 2, 1, 1], [3, 1, 2, 2]]), C = [a, b, a, [1, 1, 2, 4]], T = [line(song, song.ask, C, r, 0.2), line(song, song.answer, C, r, 0.2), line(song, song.bridge, C, r, 0.2), line(song, song.answer, C, r, 0.2)], riff = r.pick([[0, 0, 0, 1, 0, 0, -1, -1], [0, 0, 2, 1, 0, 0, -1, 0], [0, 0, 0, 0, 1, 1, 0, -1]]);
    return (i, x) => {
      const q = new Page(bar, every(bar, 2), r), c = i % 32, up = i / 14 + x * 1.6, end = i % 8 === 7; q.put('wardrum', beat(end ? 'D...D.dd' : 'D...d...', p, 0.85), { g: 0.85, wet: 0.24 });
      if (up > 0.35) q.put('frame', beat(end ? 'tsTstsTT' : r.pick(['ssT.ssT.', 'stT.stT.', 'ssT.ssTt']), p, 0.55 + 0.3 * sat(up - 0.5)), { g: 0.6, wet: 0.18, pan: 0.2 }); if (up > 0.7) q.put('shields', beat('T...T...', p, 0.55 + 0.2 * x), { g: 0.42, wet: 0.25, pan: -0.2 });
      if (up > 0.55 && i % 2 === 0) q.put('gut', [...riff, ...riff].map((d, j) => one(hz(k, d - 7), p * 1.9, j % 4 === 0 ? 0.8 : 0.6, j * p * 2)).filter((_, j) => j < 8), { g: 0.5, wet: 0.2, k: 0.55 });
      const ph = Math.floor(c / 4) % 4; if (c % 4 === 0) { if (up > 0.9) q.put('aulos', notes(T[ph], k, p, 1, 0.85, 0.8), { g: 0.42, wet: 0.3, pan: 0.3, k: 0.8 }); if (up > 1.35) q.put('men', notes(T[ph], k, p, -1, 0.92, 0.85, true), { g: 0.62, wet: 0.3, pan: -0.15, say: 'aeao', k: 0.7 }); }
      if (up > 1.1 && i % 16 === 14) q.put('horn', [one(hz(k, 0), p * 3.6, 0.8), one(hz(k, 4), p * 10, 0.95, p * 4)], { g: 0.42, wet: 0.5, pan: -0.45 }); return q;
    };
  },
  /** Sevens in two shapes, tens, then a bar where everything stops to breathe. */
  battle(song, r) {
    const k = key('dorian'), p = 0.153, riffs = [r.pick([[0, 0, 1, 0, 0, 3, 1], [0, 0, 0, 1, 0, -1, 0], [0, 1, 0, 0, 3, 2, 1]]), r.pick([[0, 0, 0, 3, 2, 1, 1], [0, 0, 0, 1, 1, -1, -1]]), r.pick([[0, 0, 0, 1, 1, 1, 3, 3, 1, 1], [0, 0, 0, 3, 3, 3, 4, 3, 1, 1]])];
    const C7 = [[2, 2, 3], [2, 2, 1, 1, 1], [2, 2, 3], [2, 5]], M7 = [line(song, song.ask, C7, r, 0.1), line(song, song.answer, C7, r, 0.1)], C7b = [[3, 2, 2], [1, 1, 1, 2, 2], [3, 2, 2], [3, 4]], M7b = [line(song, song.bridge, C7b, r, 0.1), line(song, song.answer, C7b, r, 0.1)];
    const W = [['D...D..', 'D...d..', 'D.d.D..'], ['D..D.D.', 'D..d.D.', 'D..D.d.'], ['D..D..D.D.', 'D..d..D.d.']], W2 = [['D.d.DdD', 'D.dDD.d'], ['D.dDdDd', 'DdDD.D.'], ['D.dD.dDdDd', 'DdDDdDD.DD']], F1 = [['s.t.s.t', 't.s.t.s'], ['s.tt.t.', 't.st.s.'], ['s.ts.tt.t.', 't.st.st.s.']], F2 = [['tsTsTst', 'TstsTts'], ['TstTsTs', 'tsTTsTs'], ['TstTstTsTs', 'tsTtsTTsTs']];
    const plan = [0, 0, 1, 1, 2, 0, 1, 3]; // four-bar blocks: shape a, b, tens, break
    return (i, x) => {
      const blk = plan[Math.floor(i / 4) % plan.length], j = i % 4, brk = blk === 3 && j === 3, m = blk === 3 ? 0 : blk, n = m === 2 ? 10 : 7, bar = p * n, q = new Page(bar, m === 2 ? [0, p * 6] : [0], r), last = j === 3, v = 0.62 + 0.33 * x;
      if (brk) { q.put('wardrum', beat('D......', p, 1), { g: 1, wet: 0.45 }); q.put('shout', [one(D3 * 1.5, 0.3, 0.9)], { g: 0.5, wet: 0.4, layer: 2 }); q.put('frame', beat('.....tT', p, 0.8), { g: 0.6, layer: 1, wet: 0.2 }); return q; }
      q.put('wardrum', beat(r.pick(x > 0.45 ? W2[m] : W[m]), p, v), { g: 0.95, wet: 0.2 }); if (x > 0.62) q.put('wardrum', beat(r.pick(W[m]).replace(/D/g, 'd'), p, v * 0.9), { g: 0.6, wet: 0.24, pan: 0.45, k: 1.4, layer: 4 });
      q.put('frame', beat(last && x > 0.25 ? (n === 7 ? 'tTtTTTT' : 'tstTtTTTTT') : r.pick(x > 0.4 ? F2[m] : F1[m]), p, 0.55 + 0.35 * x), { g: 0.7, wet: 0.14, pan: -0.25, layer: 1, k: 0.6 });
      q.put('gut', riffs[m].map((d, t) => one(hz(k, d - 7), p * 0.95, t === 0 ? 0.95 : 0.7, t * p)).reduce<Note[]>((a, b) => { const l = a[a.length - 1]; if (l && Math.abs(l.f - b.f) < 0.01) l.d = b.t + b.d - l.t; else a.push(b); return a; }, []), { g: 0.6, wet: 0.14, layer: 2, k: 0.55 + 0.35 * x });
      if (x > 0.2) q.put('shields', beat(m === 2 ? 'T.....T.T.' : m === 1 ? 'T..T.T.' : 'T...T..', p, 0.6 + 0.3 * x), { g: 0.46, wet: 0.2, pan: 0.3, layer: 3 });
      if (x > 0.5) q.put('kithara', Array.from({ length: n * (x > 0.8 ? 2 : 1) }, (_, t) => { const z = x > 0.8 ? 2 : 1, d = [0, 4, 7, 4, 8, 7, 4][t % 7]; return one(hz(k, d), p / z, t % (z * 2) === 0 ? 0.7 : 0.45, t * p / z); }), { g: 0.42, wet: 0.14, pan: 0.38, layer: 4 });
      if (j === 0 && m < 2) { const mel = (m ? M7b : M7)[Math.floor(i / 4) % 2]; if (x > 0.45) q.put('aulos', notes(mel, k, p, 1, 0.9, 0.85), { g: 0.44, wet: 0.24, pan: 0.2, k: 0.8, layer: 4 }); if (x > 0.68) q.put('men', notes(mel, k, p, 0, 0.94, 0.95, true), { g: 0.75, wet: 0.32, pan: -0.12, say: 'aoae', k: 0.9, layer: 5 }); }
      if (x > 0.35 && (i % 8 === 4 || (x > 0.75 && i % 4 === 0))) q.put('horn', [one(hz(k, i % 16 < 8 ? 0 : 4), p * 6.5, 0.9, 0, 3)], { g: 0.4, wet: 0.4, pan: -0.5, layer: 3 }); if (x > 0.6 && last) q.put('shout', [one(D3 * 1.35, 0.25, 0.9, p * (n - 3)), one(D3 * 1.5, 0.25, 1, p * (n - 1))], { g: 0.42, wet: 0.3, pan: 0.15, layer: 5 });
      if (x > 0.8) q.put('cymbals', beat(n === 7 ? 'T.T.T..' : 'T..T..T.T.', p, 0.6), { g: 0.4, wet: 0.2, pan: 0.6, layer: 6 }); return q;
    };
  },
  /** Two men and no one else. A heart, bronze that will not settle, one voice; whole bars of nothing. */
  duel(song, r) {
    const k = key('chromatic'), V = [[0, 1, 2, 1, 0], [4, 5, 4, 3], [3, 2, 1, 0], [7, 6, 4, 5, 4]], state = { hush: 0 };
    return (i, x) => {
      const h = lerp(0.94, 0.56, x), bar = h * 4, q = new Page(bar, every(bar, 4), r), c = i % 8; if (state.hush > 0) state.hush--; else if (i > 3 && r.next() < 0.22 - 0.12 * x) state.hush = 1; const hush = state.hush > 0;
      if (!hush) q.put('heart', [0, 1, 2, 3].flatMap((b) => [one(0, 0.2, 0.9 - 0.12 * (b & 1), b * h), one(1, 0.2, 0.58, b * h + Math.min(0.3, h * 0.36))]), { g: 0.62 + 0.25 * x, wet: 0.12 });
      if (c === 0) q.put('metal', [one(hz(k, -7) * 2, bar * 2.2, 0.8)], { g: 0.6, wet: 0.55, pan: -0.4, k: 0.4 }); if (c === 3) q.put('metal', [one(hz(k, 1), bar * 1.8, 0.75)], { g: 0.5, wet: 0.55, pan: 0.45, k: 0.5 }); if (c % 4 === 1) q.put('gut', [one(hz(k, -7), bar * 3, 0.6), one(hz(k, -6), bar * 1.4, 0.4 + 0.3 * x, bar * 1.2)], { g: 0.42 + 0.2 * x, wet: 0.35, k: 0.2 + 0.4 * x });
      if (c === 5 || (x > 0.6 && c === 1)) { const m = r.pick(V), d = 0.62; let t = 0; q.put('solo_f', m.map((g, j) => { const L = j === m.length - 1 ? d * 3.4 : d * r.pick([1, 1.5, 2]), n = one(hz(k, g) * 2, L, 0.6 + 0.3 * Math.sin(Math.PI * j / m.length), t, j === 0 ? 3 : 0); t += L; return n; }), { g: 0.4, wet: 0.75, pan: 0.2, say: r.pick(['a', 'ao', 'oia']), k: 0.5 }); }
      if (!hush && x > 0.4) { const dp = h / 2; q.put('frame', beat('.T.T.sT.'.slice(0, 8), dp, 0.45 + 0.3 * x), { g: 0.5, wet: 0.25, pan: -0.3, layer: 2 }); } // u — — u —
      if (c === 7 || (x > 0.7 && c === 3)) q.put('swell', [one(0, bar * 0.98, 0.8)], { g: 0.6, wet: 0.4 }); if (c === 0 && i > 0) q.put('wardrum', [one(0, 1, 0.9)], { g: 0.7, wet: 0.5 }); if (r.next() < 0.2) q.put('sistrum', [one(0, 0.2, 0.4, bar * r.next())], { g: 0.35, wet: 0.6, pan: r.range(-0.7, 0.7) }); return q;
    };
  },
  /** The god is in him: everything at once, up a fourth, in threes. */
  aristeia(song, r) {
    const k = key('phrygian', 5), p = 0.141, bar = p * 12, C = [[3, 3, 3, 3], [6, 3, 3], [3, 3, 3, 3], [6, 6]], E = [[6, 3, 3], [3, 3, 3, 3], [6, 3, 3], [12]], T = [line(song, song.ask, C, r, 0), line(song, song.answer, E, r, 0), line(song, song.bridge, C, r, 0), line(song, song.answer, E, r, 0)], rt = [0, -1, 3, 0, 0, -1, -2, 0, 2, 3, -1, 0, 0, 3, -1, 0], fig = r.pick([[0, 4, 7, 9, 7, 4, 0, 4, 7, 11, 9, 7], [0, 4, 7, 4, 9, 7, 11, 7, 9, 7, 4, 7]]);
    return (i, x) => {
      const q = new Page(bar, every(bar, 2), r), c = i % 16, ph = Math.floor(c / 4), s = rt[c]; if (i === 0) q.put('swell', [one(0, bar * 0.5, 0.6)], { g: 0.4 });
      q.put('kithara', fig.map((d, j) => one(hz(k, s + d - 7), p * 1.4, j % 3 === 0 ? 0.78 : 0.5, j * p)), { g: 0.62, pan: 0.35, wet: 0.24, k: 0.1, takes: 1 }); q.put('lyre', fig.map((_, j) => one(hz(k, s + fig[(j + 5) % 12]), p * 1.2, j % 3 === 1 ? 0.62 : 0.42, j * p)), { g: 0.55, pan: -0.4, wet: 0.3, k: 0.3, takes: 1 });
      q.put('wardrum', beat(c % 4 === 3 ? 'D..d..D.dDdD' : 'D..d..D..d.d', p, 0.88), { g: 0.85, wet: 0.28 }); q.put('frame', beat(r.pick(['tstTsttstTst', 'TsttstTsttst']), p, 0.7), { g: 0.6, wet: 0.2, pan: -0.2, k: 0.8 }); q.put('cymbals', beat('T.....T..t..', p, 0.6), { g: 0.5, wet: 0.3, pan: 0.55 });
      if (c % 4 === 0) { q.put('men', notes(T[ph], k, p, -1, 1, 0.95, true), { g: 0.95, wet: 0.45, pan: -0.28, say: 'aoae', k: 0.85, takes: 1 }); q.put('women', notes(T[ph], k, p, 0, 1, 0.9, true), { g: 0.62, wet: 0.5, pan: 0.3, say: 'aoae', k: 0.7, takes: 1 }); if (i >= 8) q.put('horn', notes(T[ph], k, p, 0, 0.95, 0.8, true), { g: 0.3, wet: 0.45, pan: 0.05, takes: 1 }); }
      if (c % 2 === 0) q.put('men_low', [one(hz(k, s - 7), bar * 0.98, 0.8), one(hz(k, rt[(c + 1) % 16] - 7), bar * 0.98, 0.8, bar)], { g: 0.5, wet: 0.35, say: 'o', k: 0.6, takes: 1 }); return q;
    };
  },
  /** For the dead: a woman's voice falling, two pipes answering, a drum like earth on wood. */
  mourning(song, r) {
    const k = key('mixolydian'), p = 0.58, bar = p * 10, C = [[1, 1, 3], [2, 3], [1, 1, 3], [5]], fall = (s: number[]) => line(song, s.map((g, i) => (i === 0 ? Math.max(g, 4) : g)), C, r, 0.9), V = [fall(song.answer), fall(song.ask), fall(song.answer)], A = line(song, song.answer, [[2, 1, 2], [1, 1, 3], [2, 1, 2], [5]], r, 0.7), low = [0, -1, -2, -3];
    return (i, x) => {
      const q = new Page(bar, every(bar, 5), r), c = i % 8; q.put('wardrum', [one(0, 1, 0.55), ...(c % 2 ? [one(0, 1, 0.3, p * 5)] : [])], { g: 0.45, wet: 0.55, k: 0 }); q.put('gut', [one(hz(k, low[c % 4] - 7), bar * 1.02, 0.6)], { g: 0.42, wet: 0.4, k: 0.16 });
      if (c === 0 || c === 4) q.put('solo_f', notes(V[c / 4], k, p, 1, 1, 0.85), { g: 0.72, wet: 0.55, pan: 0.05, say: r.pick(['aio', 'oiaei', 'aiaio']), k: 0.7 }); if (c === 2 || c === 6) q.put('aulos', notes(A, k, p, 0, 1, 0.62), { g: 0.4, wet: 0.5, pan: 0.35, k: 0.8 }); if (c === 6 || x > 0.6) q.put('women', [one(hz(k, 7), p * 4, 0.6, p, 3), one(hz(k, 6), p * 4, 0.55, p * 5)], { g: 0.34, wet: 0.7, pan: -0.4, say: 'ao', k: 0.4 }); return q;
    };
  },
  /** Paean, in fives as it was sung to Apollo. */
  victory(song, r) {
    const k = key('iastian'), p = 0.205, bar = p * 5, a = [2, 1, 2], C = [a, r.pick([[2, 1, 1, 1], [1, 1, 1, 2]]), a, [2, 3]], E = [a, a, r.pick([[2, 1, 1, 1], [1, 1, 1, 2]]), [5]], T = [line(song, song.ask, C, r, 0), line(song, song.answer, E, r, 0), line(song, song.bridge, C, r, 0), line(song, song.answer, E, r, 0)], rt = [0, 0, -1, 0, 3, 3, -1, 0];
    return (i) => {
      const q = new Page(bar, [0], r), c = i % 32, ph = Math.floor(c / 4) % 4, s = rt[c % 8], full = i >= 16; if (c % 4 === 0) { q.put('men', notes(T[ph], k, p, 0, 0.96, 0.9, true), { g: 0.85, wet: 0.38, pan: -0.15, say: 'aeao', k: 0.75 }); if (full) q.put('women', notes(T[ph], k, p, 1, 0.96, 0.8, true), { g: 0.5, wet: 0.42, pan: 0.32, say: 'aeao', k: 0.6 }); q.put('aulos', notes(T[ph], k, p, 1, 0.92, 0.75), { g: 0.3, wet: 0.3, pan: 0.4, k: 0.7 }); }
      q.put('kithara', [0, 4, 7, 9, 7].map((d, j) => one(hz(k, s + d - 7), p * 1.7, j === 0 || j === 3 ? 0.75 : 0.5, j * p)), { g: 0.62, pan: -0.35, wet: 0.2 }); q.put('wardrum', beat(c % 4 === 3 ? 'D.dDd' : 'D..d.', p, 0.75), { g: 0.62, wet: 0.25 }); q.put('frame', beat(r.pick(['D.tT.', 'DstTs']), p, 0.75), { g: 0.55, wet: 0.16, pan: 0.15, k: 0.8 }); q.put('claps', beat('...T.', p, 0.7), { g: 0.32, wet: 0.3, pan: -0.4 }); if (c % 2 === 0) q.put('cymbals', beat('T....', p, 0.6), { g: 0.42, wet: 0.3, pan: 0.5 });
      if (i % 16 === 0) q.put('horn', [one(hz(k, 0), p * 4.6, 0.8), one(hz(k, 4), p * 5, 0.9, p * 5), one(hz(k, 7), p * 9, 1, p * 10)], { g: 0.36, wet: 0.5, pan: -0.5 }); return q;
    };
  },
  /** The same song with its back broken; it thins until only the string is left. */
  defeat(song, r) {
    const k = key('dorian', -2), p = 0.5, bar = p * 8, C = [[3, 1], [4], [3, 1], [4]], A = line(song, song.answer, C, r, 0.3), B = line(song, song.ask, C, r, 0.2);
    return (i) => {
      const q = new Page(bar, every(bar, 4), r), c = i % 8, thin = sat(1 - i / 14); if (i % 2 === 0) q.put('gut', [one(hz(k, i % 4 === 0 ? -7 : -9), bar * 2, 0.7)], { g: 0.5 * (0.35 + 0.65 * thin), wet: 0.4, k: 0.15 }); if (c === 0) q.put('lyre', notes(A, k, p, 0, 1, 0.7).filter((_, j) => i < 8 || j % 3 !== 2), { g: 0.85, wet: 0.5, pan: -0.1 }); if (c === 4) q.put('lyre', notes(B, k, p, 0, 1, 0.55).filter((_, j) => i < 8 || j % 2 === 0), { g: 0.75, wet: 0.55, pan: 0.1 });
      if (c === 2 && thin > 0.2) q.put('men_low', [one(hz(k, -7), bar * 0.9, 0.7), one(hz(k, -8), bar * 0.9, 0.6, bar), one(hz(k, -10), bar * 1.6, 0.6, bar * 2)], { g: 0.5 * thin, wet: 0.6, say: 'ou', k: 0.2 }); if (c === 6 && i < 10) q.put('solo_f', [one(hz(k, 8), p * 3, 0.6, 0, 3), one(hz(k, 7), p * 3, 0.7, p * 3), one(hz(k, 5), p * 6, 0.6, p * 6)], { g: 0.36, wet: 0.8, pan: 0.3, say: 'ao', k: 0.6 }); if (i % 2 === 0) q.put('wardrum', [one(0, 1, 0.5 * (0.3 + 0.7 * thin))], { g: 0.5, wet: 0.6, k: 0 }); return q;
    };
  },
  /** Troy burning: drums that trip over themselves, strings grinding a semitone, wailing from the roofs. */
  sack(song, r) {
    const k = key('mixolydian'), p = 0.139, metres = [7, 5, 7, 6, 5, 7, 8, 5], fr = r.pick([[7, 8, 6, 4], [8, 7, 5, 6], [7, 6, 7, 4]]);
    return (i, x) => {
      const n = metres[i % 8], bar = p * n, q = new Page(bar, [0], r), c = i % 16, d = Array.from({ length: n }, (_, t) => (t === 0 ? 'D' : r.next() < 0.3 + 0.2 * x ? (r.next() < 0.5 ? 'D' : 'd') : '.')).join(''); q.put('wardrum', beat(d, p, 0.85), { g: 0.85, wet: 0.3 }); q.put('frame', beat(Array.from({ length: n }, () => r.pick(['t', 's', 'T', '.', 's'])).join(''), p, 0.7), { g: 0.5, wet: 0.24, pan: 0.3 });
      if (i % 4 === 0) { const L = p * 25; q.put('gut', [one(hz(k, -7), L * 1.05, 0.9)], { g: 0.6, wet: 0.3, pan: -0.25, k: 0.75 }); q.put('gut', [one(hz(k, i % 8 ? -6 : -3), L, 0.8, 0.2, i % 8 ? 0 : 3)], { g: 0.5, wet: 0.3, pan: 0.3, k: 0.8 }); }
      if (c % 6 === 2) q.put('solo_f', fr.map((g, j) => one(hz(k, g + (r.next() < 0.3 ? 1 : 0)) * (c === 8 ? 1.5 : 1), p * r.range(3.5, 7), 0.9, j * p * 6.5, 3)), { g: 0.46, wet: 0.72, pan: r.range(-0.7, 0.7), say: r.pick(['a', 'aio', 'ia']), k: 0.8 }); if (c === 7) q.put('women', [one(hz(k, 8), p * 9, 0.9, 0, 3), one(hz(k, 7), p * 12, 0.8, p * 9)], { g: 0.4, wet: 0.7, pan: -0.5, say: 'a', k: 0.8 });
      if (c === 4 || c === 13) q.put('horn', [one(hz(k, c === 4 ? 0 : 4), p * 9, 0.9, 0, 3)], { g: 0.36, wet: 0.55, pan: 0.5 }); if (c === 10) q.put('metal', [one(hz(k, 1), p * 18, 0.9)], { g: 0.6, wet: 0.5, k: 0.6 }); if (x > 0.5 && c % 4 === 3) q.put('shout', [one(D3 * 1.7, 0.3, 0.9, p * r.int(0, 3))], { g: 0.3, wet: 0.5, pan: r.range(-0.6, 0.6) }); return q;
    };
  },
};

/** After so many bars the players come back to the same tune with other rhythms and other ornaments. */
const VARY: Record<Exclude<Mood, 'silence'>, number> = { menu: 44, camp: 40, city: 48, eve: 24, march: 32, battle: 32, duel: 24, aristeia: 32, mourning: 16, victory: 32, defeat: 16, sack: 32 };
/** Hands out bars. Asking for a new mood starts its piece from the top. */
// ------------------------------------------------------------------------------------------
// Names: a tune for each of the great ones, two bars long, [degree, length] in sixteenths of the whole
// ------------------------------------------------------------------------------------------
interface Theme { t: readonly (readonly [number, number])[]; by: Inst; oct: number; say?: string; g?: number }
export const THEMES: Record<string, Theme> = {
  /* goes up at once to where nobody else is, and stays there */ achilles: { t: [[0, 2], [4, 3], [7, 1], [9, 4], [8, 1], [7, 1], [4, 4]], by: 'solo_m', oct: 0, say: 'aoa' },
  /* walks; comes back to the same place; walks */ hector: { t: [[0, 3], [1, 1], [2, 3], [1, 1], [0, 2], [3, 2], [4, 4]], by: 'horn', oct: 0 },
  /* does not move */ ajax: { t: [[0, 4], [0, 2], [0, 2], [3, 3], [2, 1], [0, 4]], by: 'horn', oct: 0 },
  /* never goes there the short way */ odysseus: { t: [[4, 1], [5, 1], [4, 1], [2, 1], [3, 2], [6, 2], [5, 1], [3, 1], [1, 2], [0, 4]], by: 'lyre', oct: 1, g: 1.5 },
  paris: { t: [[7, 3], [8, 1], [7, 1], [6, 1], [4, 2], [5, 4], [4, 4]], by: 'kithara', oct: 0, g: 1.5 },
  diomedes: { t: [[0, 1], [0, 1], [4, 2], [0, 1], [0, 1], [5, 2], [7, 4], [4, 4]], by: 'aulos', oct: 0 },
  patroclus: { t: [[4, 3], [5, 1], [4, 3], [3, 1], [2, 2], [1, 2], [0, 4]], by: 'solo_m', oct: 0, say: 'oia' },
  agamemnon: { t: [[7, 4], [4, 2], [4, 2], [3, 2], [1, 2], [0, 4]], by: 'horn', oct: 0 },
  menelaus: { t: [[2, 2], [4, 2], [3, 3], [2, 1], [4, 2], [1, 2], [0, 4]], by: 'aulos', oct: 0 },
  aeneas: { t: [[0, 2], [2, 2], [4, 3], [2, 1], [5, 2], [6, 2], [4, 4]], by: 'aulos', oct: 0 },
  sarpedon: { t: [[4, 2], [7, 4], [6, 2], [7, 2], [5, 2], [4, 4]], by: 'horn', oct: 0 },
  penthesilea: { t: [[7, 1], [9, 1], [8, 2], [7, 1], [9, 1], [10, 2], [9, 2], [7, 2], [8, 4]], by: 'solo_f', oct: 0, say: 'aia' },
  memnon: { t: [[0, 3], [5, 1], [4, 4], [2, 3], [5, 1], [4, 4]], by: 'aulos', oct: 0 },
  priam: { t: [[2, 4], [1, 3], [2, 1], [0, 2], [-1, 2], [0, 4]], by: 'lyre', oct: 0, g: 1.4 },
  nestor: { t: [[4, 2], [3, 2], [4, 2], [2, 2], [3, 2], [1, 2], [0, 4]], by: 'lyre', oct: 0, g: 1.4 },
};
/** the key each mood stands in, so that a quotation is never foreign to it */
const HOME: Record<Exclude<Mood, 'silence'>, [keyof typeof MODES, number]> = { menu: ['phrygian', 0], camp: ['hypodorian', 0], city: ['iastian', 0], eve: ['dorian', 0], march: ['dorian', 0], battle: ['dorian', 0], duel: ['chromatic', 0], aristeia: ['phrygian', 5], mourning: ['mixolydian', 0], victory: ['iastian', 0], defeat: ['dorian', -2], sack: ['mixolydian', 0] };
/** Who takes over whose part. */
const HANDS: Partial<Record<Inst, Inst>> = { lyre: 'kithara', kithara: 'lyre', solo_f: 'solo_m', solo_m: 'solo_f' };
/** those who carry a tune, and are silent while a name is being said */ const TUNES = new Set<Inst>(['aulos', 'solo_f', 'solo_m', 'men', 'women', 'horn']);
export class Score {
  song: Song; r: Rng; mood: Mood = 'silence'; piece: Piece | null = null; i = 0; private others: Song[]; private told = 0; private pace = 1; private swap = false;
  /** `song` 1148 was chosen among 1500: it climbs from the final to the octave, rests on the fourth, and comes home by step. */
  constructor(song = 1148, evening = 1) { this.song = writeSong(song); this.r = new Rng(evening ^ 0x7f4a7c15); this.others = [311, 1720, 2057, 904, 2666].map(writeSong); }
  /** The great tune comes first and every second time; between, the players go to another, move the final, take it faster or slower, change hands. */
  private write(m: Exclude<Mood, 'silence'>, salt: number) { const n = this.told++, r = this.r.fork(salt); moved = n === 0 ? 1 : r.pick([1, 9 / 8, 8 / 9, 1, 3 / 4, 256 / 243]); this.pace = n === 0 ? 1 : r.range(0.94, 1.07); this.swap = n > 0 && r.chance(0.45); this.shift = moved; this.piece = PIECES[m](n % 2 === 0 ? this.song : r.pick(this.others), r); moved = 1; }
  /** the one this fight or this grief is about */ about = ''; private asked = ''; private shift = 1; private since = 0;
  /** Somebody has come: say his name at the next bar line. */
  quote(id: string) { if (THEMES[id]) this.asked = id; }
  /** `n` bars of `dur` seconds, with his tune laid over them so that it fits exactly. */
  private name(id: string, bar: Bar, soft: boolean): Clip { const h = THEMES[id], m = HOME[this.mood as Exclude<Mood, 'silence'>], was = moved; moved = this.shift; const k = key(...m); moved = was; const n = Math.max(1, Math.round(4.6 / bar.dur)), u = bar.dur * n / 16, notes: Note[] = []; let t = 0; for (const [g, d] of h.t) { notes.push({ t: t * u, d: d * u * 0.97, f: hz(k, g + h.oct * 7), v: clamp((soft ? 0.6 : 0.86) + 0.012 * g, 0.1, 1), o: d >= 4 && !soft ? 1 : 0 }); t += d; } return { inst: soft && h.by === 'horn' ? 'aulos' : h.by, notes, at: 0, g: (h.g ?? 1) * (soft ? 0.5 : 0.72), pan: 0.06, wet: soft ? 0.6 : 0.42, layer: 0, seed: 1, say: h.say, k: soft ? 0.5 : 0.85 }; }
  begin(m: Mood) { this.since = 2; this.mood = m; this.i = 0; this.piece = null; if (m !== 'silence') this.write(m, m.length + 31 * this.told); }
  next(x: number): Bar {
    const m = this.mood; if (!this.piece || m === 'silence') return { dur: 0.5, cuts: [0], clips: [] };
    if (this.i && this.i % VARY[m] === 0) this.write(m, this.i + 97 * this.told); const b = this.piece!(this.i++, Math.round(sat(x) * 8) / 8), q = this.pace; this.since += b.dur;
    if (this.asked && m !== 'menu') { b.clips = b.clips.filter((c) => !TUNES.has(c.inst)); b.clips.push(this.name(this.asked, b, false)); this.asked = ''; this.since = 0; }
    else if (this.about && THEMES[this.about] && this.since > (m === 'duel' ? 13 : 17) && (m === 'duel' || m === 'mourning')) { b.clips = b.clips.filter((c) => !TUNES.has(c.inst)); b.clips.push(this.name(this.about, b, true)); this.since = 0; } if (q === 1 && !this.swap) return b;
    return { dur: b.dur * q, cuts: b.cuts.map((t) => t * q), clips: b.clips.map((c) => ({ ...c, inst: this.swap ? HANDS[c.inst] ?? c.inst : c.inst, at: c.at * q, notes: c.notes.map((n) => ({ ...n, t: n.t * q, d: n.d * q })) })) };
  }
}
export { hz as pitch, key as keyOf, notes as perform, line as compose, total };
