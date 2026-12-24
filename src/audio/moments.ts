// The few sounds that belong to the poem and not to the field: calls, omens, glory and the dark. Same shape as the foley
// recipes; built from the band and the throat so that they share a key (D) with the score.
import { type Rng, TAU } from '../core/math.ts';
import { Bench, curve, db, drive, fade, filt, mix, Noise, peak, scale, sec, Svf, type F32 } from './dsp.ts';
import { bigDrum, plate, timber } from './foley.ts';
import { playClip, type Inst, type Note } from './instruments.ts';
import { D3, keyOf, pitch } from './score.ts';

const seedOf = (r: Rng) => r.int(1, 2e9);
const n = (f: number, t: number, d: number, v = 0.8, o = 0): Note => ({ f, t, d, v, o });
/** One player's part added into the sheet; `bend` replays it along a falling or rising speed. */
function* part(o: F32, sr: number, r: Rng, inst: Inst, notes: Note[], g: number, p: { at?: number; say?: string; k?: number; bend?: readonly number[]; lp?: number } = {}): Generator<void, void, void> {
  const x = yield* playClip({ inst, notes, at: 0, g: 1, pan: 0, wet: 0, layer: 0, seed: seedOf(r), say: p.say, k: p.k }, sr); if (p.lp) filt(x, sr, 'lp', p.lp, 0.6);
  const i0 = Math.round((p.at ?? 0) * sr); if (!p.bend) { mix(o, x, i0, g); return; }
  let q = 0, v = 1;
  for (let i = i0; i < o.length && q < x.length - 1; i++) { const j = q | 0; o[i] += g * (x[j] + (x[j + 1] - x[j]) * (q - j)); if ((i & 63) === 0) v = curve(p.bend, (i - i0) / sr); q += v; }
}
/** Hills answering across the plain. */
function hills(o: F32, sr: number, taps: readonly (readonly [number, number, number])[]) { const d = o.slice(); for (const [t, g, f] of taps) { const x = d.slice(0, Math.max(1, o.length - Math.round(t * sr))); filt(x, sr, 'lp', f, 0.6); filt(x, sr, 'lp', f * 1.3, 0.6); mix(o, x, t * sr, db(g)); } }

export const MOMENTS = {
  /** Even: the straight bronze trumpet, short short long. Odd: a conch, one breath, answered by the hills. */
  *horn(r: Rng, sr: number, i: number): Generator<void, F32, void> {
    const o = sec(4.6, sr);
    if (i % 2) yield* part(o, sr, r, 'horn', [n(D3 * r.pick([1, 9 / 8, 4 / 3]), 0, r.range(2, 2.5), 1, 3)], 1, { k: 1 });
    else { const f = D3 * r.pick([4 / 3, 3 / 2]), a = r.range(0.2, 0.26); yield* part(o, sr, r, 'horn', i % 4 ? [n(f, 0, a, 0.85), n(f, a + 0.05, a, 0.85), n(f * 1.5, 2 * a + 0.1, r.range(1.7, 2.1), 1)] : [n(f, 0, 0.55, 0.85, 3), n(f * 1.5, 0.6, r.range(1.6, 2), 1), n(f * 4 / 3, 2.55, 0.35, 0.7)], 1); }
    hills(o, sr, [[0.37, -15, 1500], [0.81, -20, 1000], [1.4, -25, 750]]); return o;
  },
  *ui_ok(r: Rng, sr: number): Generator<void, F32, void> { const o = sec(1.1, sr); yield* part(o, sr, r, 'lyre', [n(D3 * 2, 0, 0.5, 0.7), n(D3 * 3, 0.055, 0.6, 0.85)], 1, { k: 0.15 }); const b = new Bench(0.2, sr, seedOf(r)); b.hit(0, 0.0006, timber(r, 420, 14, 6), 0.1); mix(o, b.o, 0, 1); return fade(o, sr, 0, 0.4); },
  /** A line of the poem appears: a hand across seven strings and, under it, men humming. */
  *verse(r: Rng, sr: number, i: number): Generator<void, F32, void> {
    const o = sec(5.2, sr), k = keyOf(i % 2 ? 'dorian' : 'phrygian'), ch = i % 2 ? [-7, -3, 0, 1, 4, 7, 8] : [-7, -3, 0, 3, 4, 7, 9]; let t = 0;
    const roll = ch.map((d, j) => { const x = n(pitch(k, d), t, 3.2 - t, 0.55 + 0.35 * (j / 6)); t += 0.075 + 0.011 * j * r.range(0.8, 1.2); return x; }); yield* part(o, sr, r, 'lyre', [...roll, n(pitch(k, 4), 1.55, 1.2, 0.42), n(pitch(k, 7), 2.05, 2.2, 0.5)], 1, { k: 0.05 });
    yield* part(o, sr, r, 'men_low', [n(pitch(k, -7), 0, 2.2, 0.6), n(pitch(k, -3), 2.2, 2.6, 0.5)], 0.45, { at: 0.25, say: 'uo', k: 0.15 }); for (let i = Math.round(2.6 * sr); i < o.length; i++) o[i] *= Math.exp(-(i / sr - 2.6) * 1.3); return fade(o, sr, 0, 0.8);
  },
  /** Kleos. The drum, the trumpets, and everyone who ever sang of him, a tone below and then home. */
  *glory(r: Rng, sr: number): Generator<void, F32, void> {
    const o = sec(5, sr), b = new Bench(2.2, sr, seedOf(r)), k = keyOf('phrygian'), T = 0.62; bigDrum(b, 0, 52, 0.8); bigDrum(b, T, 49, 1); b.hit(T, 0.0003, plate(r, 392, 1.9, 2.4), 0.16); b.hit(T, 0.0002, plate(r, 1174.7, 1.6, 3), 0.1); yield;
    const up = (a: number, z: number) => [n(pitch(k, a), 0, T, 0.72), n(pitch(k, z), T, 3.3, 1)]; yield* part(o, sr, r, 'men', up(-1, 0), 0.95, { say: 'oa', k: 0.8 }); yield* part(o, sr, r, 'men', up(3, 4), 0.8, { say: 'oa', k: 0.8 }); yield* part(o, sr, r, 'women', up(6, 7), 0.62, { say: 'oa', k: 0.7 }); yield* part(o, sr, r, 'women', up(10, 11), 0.42, { say: 'oa', k: 0.7 });
    yield* part(o, sr, r, 'horn', up(-1, 0), 0.5); yield* part(o, sr, r, 'horn', up(3, 4), 0.42); yield* part(o, sr, r, 'kithara', [0, 4, 7, 11, 14].map((d, j) => n(pitch(k, d), T + j * 0.045, 1.5, 0.8)), 0.55); yield* part(o, sr, r, 'cymbals', [n(0, T, 1, 0.8), n(0, T + 0.05, 1, 0.5)], 0.6); mix(o, b.o, 0, 0.75);
    yield; drive(scale(o, 1 / peak(o)), 1.15); for (let i = Math.round(1.7 * sr); i < o.length; i++) o[i] *= Math.exp(-((i / sr - 1.7) ** 1.3) * 0.85); return fade(o, sr, 0, 0.9);
  },
  /** Something has been decided on Ida. */
  *omen(r: Rng, sr: number, i: number): Generator<void, F32, void> {
    const o = sec(5.6, sr), sink = [0, 1, 1.4, 1, 5, 0.84], T = 1.5;
    yield* part(o, sr, r, 'swell', [n(0, 0, T, 1)], 1.1); yield* part(o, sr, r, 'metal', [n(D3, 0, 3.2, 1), n(D3 * 256 / 243 * 2, 0.4, 2.8, 0.8), n(D3 * 1.424, 0.9, 2.6, 0.8)], 1.5, { at: 0.2, bend: sink, k: 0.4 }); yield* part(o, sr, r, 'gut', [n(D3 / 2, 0, 2.7, 0.9), n(D3 / 2 * 256 / 243, 0.2, 2.6, 0.7)], 0.9, { at: T - 0.05, bend: sink, k: 0.45 });
    yield* part(o, sr, r, i % 2 ? 'women' : 'men_low', [n(i % 2 ? D3 * 2 : D3 / 2, 0, 2.6, 0.7)], 0.42, { at: T, say: i % 2 ? 'u' : 'o', k: 0.2, bend: sink, lp: 1500 }); const b = new Bench(2.6, sr, seedOf(r)); bigDrum(b, 0, 38, 1); b.air(0, 1.8, 95, 0.7, 0.9, { kind: 'lp', att: 0.02, pink: true }); mix(o, b.o, T * sr, 0.55); return fade(o, sr, 0.01, 0.9);
  },
  /** Weight under a blow that lands on or from the listener himself: felt more than heard. */
  sub(r: Rng, sr: number): F32 { const b = new Bench(0.5, sr, seedOf(r)); b.thump(0.001, r.range(44, 52), 1.7, r.range(0.24, 0.32), 1, 0.003); b.thump(0.001, r.range(84, 96), 1.5, 0.11, 0.4, 0.002); return drive(b.o, 1.5); },
  /** Lub, dub, from inside. */
  heartbeat(r: Rng, sr: number): F32 {
    const b = new Bench(0.75, sr, seedOf(r)), g = r.range(0.25, 0.29); for (const [t, f, v, d] of [[0.004, 44, 1, 0.26], [g, 56, 0.62, 0.17]]) { b.thump(t, f, 1.4, d, v, 0.008); b.hit(t, 0.0045, [{ f: 104, t: 0.1, g: 1 }, { f: 171, t: 0.08, g: 0.9 }, { f: 236, t: 0.05, g: 0.5 }], 1.1 * v); b.air(t, 0.07, 300, 0.8, 0.45 * v, { kind: 'lp', att: 0.01 }); } return drive(scale(b.o, 0.9 / peak(b.o)), 2.8);
  },
  /** "And darkness covered his eyes": the blow, the ring in the skull, the field going under, one breath let out. */
  *darkness(r: Rng, sr: number): Generator<void, F32, void> {
    const o = sec(6.2, sr), sink = [0, 1, 0.8, 0.98, 5.5, 0.62], b = new Bench(3, sr, seedOf(r)); b.thump(0.004, 41, 2.1, 1.7, 1, 0.006); b.thump(0.004, 82, 1.7, 0.6, 0.35, 0.004); b.air(0, 1.5, 130, 0.7, 0.9, { kind: 'lp', att: 0.004, pink: true }); yield;
    yield* part(o, sr, r, 'men_low', [n(D3 / 2, 0, 3.4, 0.9), n(D3 * 0.445, 3.4, 1.6, 0.6)], 0.75, { at: 0.1, say: 'ou', k: 0.3, bend: sink, lp: 1300 }); yield* part(o, sr, r, 'men_low', [n(D3 * 256 / 243, 0, 3, 0.8)], 0.5, { at: 0.35, say: 'ou', k: 0.3, bend: sink, lp: 1100 }); yield* part(o, sr, r, 'metal', [n(D3 * 2, 0, 3, 0.8)], 0.8, { bend: sink });
    let p1 = 0, p2 = 0, w = 0; const nz = new Noise(seedOf(r)), a = new Svf(700, 0.8, sr), lp = new Svf(), lp2 = new Svf();
    for (let i = 0; i < o.length; i++) {
      const t = i / sr; if ((i & 31) === 0) { w += (r.gauss() * 0.02 - w) * 0.02; const f = curve([0, 9000, 0.5, 5000, 2, 1500, 4, 420, 6.2, 160], t); lp.set(f, 0.6, sr); lp2.set(f, 0.6, sr); }
      p1 += 3520 * (1 + w * 0.02) / sr; p2 += 3581 / sr; const ring = 0.055 * Math.min(1, t * 30) * Math.exp(-t * 1.25) * (Math.sin(TAU * p1) + 0.6 * Math.sin(TAU * p2)), out = curve([0, 0, 2.6, 0, 3.1, 1, 3.9, 0.4, 4.9, 0], t); a.tick(nz.white()); lp.tick(o[i] + ring + a.bp * out * 0.12); lp2.tick(lp.lo); o[i] = lp2.lo; if ((i & 32767) === 32767) yield;
    } yield; mix(o, b.o, 0, 0.5); return fade(o, sr, 0, 1.4);
  },
};
