// Everything that never stops: wind, water, insects, fires, the murmur of a city, armies. Each bed is a mono loop; the
// engine plays it twice, out of step, once for each ear. Also the rooms that all of it is heard in.
import { clamp, PI, Rng, sat, TAU } from '../core/math.ts';
import { Bench, curve, decay, filt, finish, loopable, loudness, mix, mixWrap, modal, Noise, peak, scale, sec, db, Svf, type F32 } from './dsp.ts';
import { cricket, rasp } from './beasts.ts';
import { blade, plate, timber } from './foley.ts';
import { renderCry, uttering, utter, who, word, type Act } from './voice.ts';
import type { Cry } from './api.ts';

type Bed = (r: Rng, sr: number) => Generator<void, F32, void>;
const seedOf = (r: Rng) => r.int(1, 2e9), XF = 0.8;
/** Slow wandering value in 0..1, smooth, periodic enough for a crossfaded loop. */
const drift = (r: Rng, per: number) => { let a = r.next(), b = r.next(), t0 = 0; return (t: number) => { while (t - t0 > per) { t0 += per; a = b; b = r.next(); } const u = (t - t0) / per; return a + (b - a) * u * u * (3 - 2 * u); }; };

/** Men in a crowd: many short cries thrown round a loop, each at its own distance and size. */
function* throng(r: Rng, sr: number, len: number, kinds: readonly (readonly [Cry, number])[], voices: number, throws: number, female = 0.05): Generator<void, F32, void> {
  const o = sec(len, sr), pool: F32[] = []; for (let i = 0; i < voices; i++) { pool.push(renderCry(r.weighted(kinds), { pitch: r.next(), rough: r.range(0.2, 0.9), seed: r.next() * 100, female: r.next() < female }, seedOf(r), sr)); yield; }
  for (let i = 0; i < throws; i++) { mixWrap(o, r.pick(pool), r.next() * o.length, 0.16 + 0.84 * r.next() ** 3, r.range(0.84, 1.2)); if (i % 40 === 0) yield; }
  return o;
}
/** Talk without words: syllables at the pace of speech from many mouths, too far to make out. */
function* babble(r: Rng, sr: number, len: number, mouths: number, copies: number, female: number): Generator<void, F32, void> {
  const o = sec(len, sr), C = ['m', 'n', 'l', 'r', 't', 'k', 'p', 'd', 'g', 's', 'h', 'b'], A = ['a', 'e', 'E', 'i', 'o', 'u', 'a', 'o'];
  for (let k = 0; k < mouths; k++) {
    const w = who({ pitch: r.next(), rough: 0.2, seed: k, female: r.next() < female }), say: { p: string; d: number }[] = [], f0: number[] = [], amp: number[] = []; let t = 0;
    while (t < len - 0.6) { const n = r.int(4, 11), top = r.range(1.05, 1.4), t0 = t; for (let i = 0; i < n; i++) { const c = r.pick(C), v = r.pick(A), dc = r.range(0.05, 0.075), dv = r.range(0.075, 0.15) * (i === n - 1 ? 1.5 : 1); say.push({ p: c, d: dc }, { p: v, d: dv }); f0.push(t, w.f0 * (top - 0.45 * i / n) * r.range(0.94, 1.08)); t += dc + dv; } amp.push(t0, 0.15, t0 + 0.06, r.range(0.6, 1), t - 0.1, 0.5, t, 0); const g = r.range(0.25, 1.3); say.push({ p: '?', d: g }); amp.push(t + g - 0.01, 0); t += g; }
    const act: Act = { len: Math.min(len, t), say, f0, amp, tense: [0, 0.62, 1, 0.62], air: [0, 0.12, 1, 0.12], rough: [0, 0.12, 1, 0.12], open: 0.25 }, one = sec(len, sr); yield* uttering(one, sr, 0, w, act, seedOf(r)); yield;
    for (let c = 0; c < copies; c++) mixWrap(o, one, r.next() * o.length, 0.2 + 0.8 * r.next() ** 2, r.range(0.86, 1.18)); yield;
  }
  return o;
}

export const BEDS = {
  /** air over open ground: weight below, no whistle */
  *wind_low(r, sr) { const n = new Noise(seedOf(r)), a = new Svf(), b = new Svf(), o = sec(11 + XF, sr), d = drift(r, 1.1), e = drift(r, 0.37); let y = 0; for (let i = 0; i < o.length; i++) { if ((i & 63) === 0) { const t = i / sr; a.set(70 + 90 * d(t), 0.6, sr); b.set(240 + 200 * d(t), 0.6, sr); y = 0.55 + 0.45 * e(t); } const x = n.pink(); a.tick(x); b.tick(x); o[i] = (2.4 * a.lo + 0.9 * b.bp) * y; if ((i & 65535) === 0) yield; } return loopable(o, sr, XF); },
  /** wind in ropes, tent edges and stone corners: reeds of noise that slide about */
  *wind_mid(r, sr) { const o = sec(9 + XF, sr), n = new Noise(seedOf(r)), B = [0, 1, 2, 3].map((k) => ({ f: [420, 610, 860, 1240][k], s: new Svf(), s2: new Svf(), d: drift(r, r.range(0.7, 1.5)), e: drift(r, r.range(0.5, 1.2)), g: 0 })); for (let i = 0; i < o.length; i++) { if ((i & 63) === 0) { const t = i / sr; for (const b of B) { const f = b.f * (0.8 + 0.45 * b.d(t)); b.s.set(f, 5, sr); b.s2.set(f * 1.03, 4, sr); b.g = b.e(t) ** 2.2; } } const x = n.white(); let y = 0; for (const b of B) { b.s.tick(x); b.s2.tick(b.s.bp); y += b.s2.bp * b.g; } o[i] = y; if ((i & 65535) === 0) yield; } return loopable(o, sr, XF); },
  /** grass, dust and leaves */
  *wind_high(r, sr) { const o = sec(8 + XF, sr), n = new Noise(seedOf(r)), a = new Svf(3200, 0.5, sr), b = new Svf(5600, 0.7, sr), d = drift(r, 0.45), e = drift(r, 0.13); let g = 0; for (let i = 0; i < o.length; i++) { if ((i & 63) === 0) { const t = i / sr; g = (0.15 + d(t) ** 1.6) * (0.6 + 0.4 * e(t)); } const x = n.white(); a.tick(x); b.tick(x); o[i] = (0.8 * a.bp + 0.35 * b.bp) * g; if ((i & 65535) === 0) yield; } return loopable(o, sr, XF); },
  /** the sea when no single wave is near */
  *sea(r, sr) { const o = sec(12 + XF, sr), n = new Noise(seedOf(r)), a = new Svf(160, 0.6, sr), b = new Svf(520, 0.5, sr), c = new Svf(1900, 0.5, sr), d = drift(r, 1.9), e = drift(r, 1.3); let g = 0, h = 0; for (let i = 0; i < o.length; i++) { if ((i & 63) === 0) { const t = i / sr; g = 0.4 + 0.6 * d(t); h = 0.25 + 0.75 * e(t); } const x = n.pink(); a.tick(x); b.tick(x); c.tick(x); o[i] = 1.6 * a.lo * g + 1.1 * b.bp * (g + h) * 0.6 + 0.7 * c.bp * h * h; if ((i & 65535) === 0) yield; } return loopable(o, sr, XF); },
  *river(r, sr) { const o = sec(9, sr), n = new Noise(seedOf(r)), a = new Svf(420, 0.5, sr), c = new Svf(2300, 0.5, sr), L = o.length, w = sec(9 + XF, sr); for (let i = 0; i < w.length; i++) { const x = n.pink(); a.tick(x); c.tick(x); w[i] = 0.55 * a.bp + 0.22 * c.bp; } mix(o, loopable(w, sr, XF), 0, 1); yield; const one = sec(0.16, sr);
    for (let k = 0; k < 2600; k++) { const f = 300 * 9 ** (r.next() ** 1.25), rad = 3.26 / f, d = 1.6 * (0.13 / rad + 0.0072 * rad ** -1.5), m = Math.min(one.length, Math.ceil(5 / d * sr)), at = (r.next() * L) | 0, g = 0.5 * r.next() ** 2 * Math.sqrt(300 / f), xi = r.next() < 0.5 ? 0.12 * d : 0, e = Math.exp(-d / sr); let ph = 0, a1 = g; for (let j = 0; j < m; j++) { ph += TAU * f * (1 + xi * j / sr) / sr; a1 *= e; o[(at + j) % L] += a1 * Math.sin(ph) * (j < 16 ? j / 16 : 1); } if (k % 200 === 0) yield; } return o; },
  *rain(r, sr) { const o = sec(7, sr), L = o.length, n = new Noise(seedOf(r)), a = new Svf(4200, 0.45, sr), b = new Svf(900, 0.5, sr), w = sec(7 + XF, sr); for (let i = 0; i < w.length; i++) { const x = n.white(); a.tick(x); b.tick(x); w[i] = 0.34 * a.bp + 0.12 * b.bp; } mix(o, loopable(w, sr, XF), 0, 1); yield;
    for (let k = 0; k < 5200; k++) { const near = r.next() ** 5, f = r.range(1400, 7800), m = Math.round(r.range(0.0012, 0.005) * sr), at = (r.next() * L) | 0, g = 0.1 + 0.9 * near, w0 = TAU * f / sr; for (let j = 0; j < m; j++) { const u = j / m; o[(at + j) % L] += g * (1 - u) ** 2 * Math.sin(w0 * j) * (j < 3 ? j / 3 : 1); } if (near > 0.7) { const f2 = r.range(500, 1300), m2 = Math.round(0.02 * sr); for (let j = 0; j < m2; j++) o[(at + 60 + j) % L] += 0.4 * near * Math.exp(-j / m2 * 5) * Math.sin(TAU * f2 * (1 + j / m2 * 0.2) * j / sr); } if (k % 400 === 0) yield; } return o; },
  *night(r, sr) { const o = sec(12, sr); for (let k = 0; k < 7; k++) { cricket(o, sr, r, r.range(4100, 5100), 0.5 * r.next() ** 2 + 0.05, false); yield; } for (let k = 0; k < 4; k++) { cricket(o, sr, r, r.range(2650, 3250), 0.3 * r.next() ** 1.5 + 0.05, true); yield; } return o; },
  *noon(r, sr) { const o = sec(10 + XF, sr); for (let k = 0; k < 9; k++) { const d = drift(r, r.range(2, 4)); rasp(o, sr, r, r.range(4100, 6000), 0.3 + 0.5 * r.next(), (t) => 0.3 + 0.7 * sat(d(t) * 1.7 - 0.25)); yield; } return loopable(o, sr, XF); },
  /** burning wood: tongues of flame low down, sap hissing, knots cracking in flurries */
  *fire(r, sr) {
    const o = sec(9 + XF, sr), n = new Noise(seedOf(r)), a = new Svf(110, 0.7, sr), h = new Svf(3800, 0.5, sr), m = new Svf(520, 0.6, sr), d = drift(r, 0.11), e = drift(r, 0.7); let g = 0, q = 0; for (let i = 0; i < o.length; i++) { if ((i & 63) === 0) { const t = i / sr; g = 0.25 + 0.75 * d(t); q = e(t) ** 2; } const x = n.pink(); a.tick(x); h.tick(x); m.tick(x); o[i] = 0.55 * a.lo * g + 0.5 * m.bp * g + 0.26 * h.bp * q; } filt(o, sr, 'hp', 55, 0.7); yield;
    const b = new Bench(9 + XF, sr, seedOf(r)); let t = 0; while (t < 9.2) { const fl = r.next() < 0.3 ? r.int(3, 11) : 1; for (let k = 0; k < fl && t < 9.6; k++) { const big = r.next() ** 6; b.hit(t, 0.00008 + 0.0003 * big, [{ f: r.range(1100, 6200) * (1 - 0.6 * big), t: r.range(0.002, 0.007) + 0.02 * big, g: 1 }, { f: r.range(500, 1500), t: 0.006 + 0.02 * big, g: 0.5 * big }], 0.35 * r.next() ** 2 + 0.06 + 1.1 * big); t += r.next() ** 2 * 0.05 + 0.003; } t += -Math.log(1 - r.next()) * 0.11; }
    for (let k = 0; k < 7; k++) { const at = r.range(0.2, 8.6), g = r.range(0.4, 1); b.thump(at, r.range(150, 260), 1.6, 0.035, 0.55 * g, 0.0008); b.air(at, 0.012, r.range(1400, 2600), 0.8, 1.1 * g, { att: 0.0002 }); b.grit(at + 0.02, 0.35, 9, 1800, 6400, 0.004, 0.3 * g, 1.5); } /* a knot bursting, and its sparks falling back */ for (let k = 0; k < 4; k++) b.air(r.range(0, 7.6), r.range(0.5, 1.3), r.range(3600, 5600), 2.4, 0.07, { att: 0.25, f1: r.range(4600, 6800), hold: 0.2 }); /* sap */ yield;
    mix(o, b.o, 0, 1.3); return loopable(o, sr, XF);
  },
  *city(r, sr) { const o = yield* babble(r, sr, 11, 9, 7, 0.42); const L = o.length, k = peak(o); for (let q = 0; q < 2; q++) { const f = blade(r, r.range(70, 95), 0.35, 1200, 900), one = sec(0.5, sr), p = sec(0.002, sr); p[0] = 1; modal(one, sr, 0, p, f, 0.12 * k); let t = r.range(0.5, 6); for (let h = 0; h < r.int(4, 6); h++) { mixWrap(o, one, t * sr, r.range(0.2, 0.5)); t += 0.52 * r.range(0.95, 1.06); } } yield;
    // under the talk, the work: jars set down, baskets, a loom beating, soles on packed earth, a car-wheel somewhere, and two who sell by singing it
    for (let i = 0; i < 46; i++) { const b = new Bench(0.4, sr, seedOf(r)), q = r.next(); if (q < 0.3) b.hit(0, 0.0007, timber(r, r.range(240, 620), 13), 0.6, r.int(0, 2), 0.04); else if (q < 0.5) { const f = r.range(620, 1300); b.hit(0, 0.0008, [{ f, t: 0.06, g: 1 }, { f: f * 1.47, t: 0.045, g: 0.7 }, { f: f * 2.2, t: 0.03, g: 0.5 }], 0.5, r.int(0, 2), 0.05); } else { b.thump(0, r.range(90, 130), 1.3, 0.05, 0.6, 0.004); b.air(0, 0.05, r.range(600, 1300), 0.7, 0.6, { att: 0.004 }); b.air(0.07, 0.05, r.range(1200, 2300), 0.7, 0.3, { att: 0.01 }); } scale(b.o, 1 / (peak(b.o) || 1)); const at = r.next() * L, n = q < 0.5 ? 1 : r.int(5, 12), st = r.range(0.42, 0.56), g = k * (0.05 + 0.3 * r.next() ** 2.4); for (let j = 0; j < n; j++) mixWrap(o, b.o, at + j * st * sr * r.range(0.97, 1.03), g * r.range(0.6, 1) * Math.sin(PI * (j + 0.7) / (n + 0.4)), r.range(0.92, 1.08)); } yield;
    { const b = new Bench(0.3, sr, seedOf(r)); b.hit(0, 0.0012, timber(r, 330, 14), 0.7); b.thump(0, 120, 1.3, 0.06, 0.6); scale(b.o, 1 / (peak(b.o) || 1)); const t = r.range(0, 6), s = r.range(0.66, 0.8); for (let j = 0; j < 7; j++) { mixWrap(o, b.o, (t + j * s) * sr, 0.16 * k); mixWrap(o, b.o, (t + j * s + 0.17) * sr, 0.1 * k, 1.2); } }
    for (let i = 0; i < 4; i++) { const c = filt(renderCry(r.pick(['taunt', 'order', 'laugh'] as const), { pitch: r.next(), rough: 0.2, seed: i * 7, female: r.chance(0.4) }, seedOf(r), sr), sr, 'lp', 2200, 0.6), at = r.next() * L; mixWrap(o, c, at, 0.3 * k * r.range(0.5, 1), r.range(0.92, 1.05)); mixWrap(o, c, at + 0.031 * sr, 0.1 * k, r.range(0.92, 1.05)); yield; }
    for (let i = 0; i < L; i++) o[i] /= k; return o; },
  *camp(r, sr) { const o = yield* babble(r, sr, 11, 6, 5, 0.04), k = peak(o); for (let i = 0; i < 3; i++) { mixWrap(o, renderCry('laugh', { pitch: r.next(), rough: 0.5, seed: i }, seedOf(r), sr), r.next() * o.length, 0.5 * k, r.range(0.9, 1.1)); yield; } const b = new Bench(1, sr, seedOf(r)); for (let i = 0; i < 9; i++) { b.o.fill(0); if (i & 1) b.hit(0, 0.0004, plate(r, r.range(700, 1500), 0.12, 1.4), 0.4); else b.hit(0, 0.001, timber(r, r.range(260, 520), 15), 0.6); mixWrap(o, b.o, r.next() * o.length, 0.35 * k * r.range(0.3, 1)); } return o; },
  // ---- armies ----
  /** thousands standing: talk, horses' bits, shields shifting */
  *host_idle(r, sr) { const o = yield* babble(r, sr, 9, 6, 9, 0), k = peak(o); for (let i = 0; i < 26; i++) { const b = new Bench(0.4, sr, seedOf(r)); b.hit(0, 0.0005, plate(r, r.range(500, 1600), 0.09, 1.2), 0.4, 2, 0.03); mixWrap(o, b.o, r.next() * o.length, k * 0.4 * r.next() ** 2); if (i % 8 === 0) yield; } return o; },
  *host_fury(r, sr) {
    const o = yield* throng(r, sr, 9, [['rage', 5], ['effort', 3], ['hurt', 1.5], ['order', 1], ['cheer', 1]], 22, 330, 0), k = peak(o), bag: F32[] = []; for (let i = 0; i < 7; i++) { const b = new Bench(0.6, sr, seedOf(r)); if (i < 4) b.hit(0, 0.0002, blade(r, r.range(36, 60), 0.4, r.range(500, 800)), 0.4, 2, 0.014); else { b.hit(0, 0.0007, plate(r, r.range(120, 170), 0.3), 0.4); b.thump(0, 80, 1.5, 0.12, 0.9); b.air(0, 0.03, 900, 0.7, 0.6); } bag.push(scale(b.o, 1 / peak(b.o))); } yield;
    for (let i = 0; i < 190; i++) { mixWrap(o, r.pick(bag), r.next() * o.length, k * (0.05 + 0.34 * r.next() ** 3), r.range(0.85, 1.2)); if (i % 60 === 0) yield; } return o;
  },
  /** An army heard across the plain: no single man in it any more, only the vowel they all share, breathing in and out, over the weight of so many bodies. */
  *host_far(r, sr) {
    const o = yield* throng(r, sr, 10, [['rage', 4], ['cheer', 3], ['order', 1], ['hurt', 1]], 12, 300, 0); filt(o, sr, 'lp', 1500, 0.6); filt(o, sr, 'lp', 1150, 0.6); yield; const L = o.length;
    for (const [d, g] of [[0.0213, 0.6], [0.0371, 0.6], [0.0587, 0.55], [0.0931, 0.5]] as const) { const D = Math.round(d * sr), b = new Float32Array(D); let j = 0; for (let i = 0; i < L * 2; i++) { const x = i < L ? 0 : o[i - L], z = b[j], y = z - g * (i < L ? o[i] : x); b[j] = (i < L ? o[i] : x) + g * y; if (i >= L) o[i - L] = y; if (++j === D) j = 0; } yield; } // smeared by the hundred ways the sound can come; twice round, so that the seam is smeared too
    const n = new Noise(seedOf(r)), a = new Svf(620, 1.6, sr), c = new Svf(1050, 2, sr), lo = new Svf(95, 0.7, sr), d = drift(r, 0.7), e = drift(r, 1.7), w = sec(10 + XF, sr), k = peak(o) || 1; let g = 0; for (let i = 0; i < w.length; i++) { if ((i & 63) === 0) { const t = i / sr; g = 0.45 + 0.35 * d(t) + 0.35 * e(t); a.set(560 + 140 * d(t), 1.6, sr); } const x = n.pink(); a.tick(x); c.tick(x); lo.tick(x); w[i] = k * g * (0.5 * a.bp + 0.28 * c.bp + 0.7 * lo.lo); } mix(o, loopable(w, sr, XF), 0, 1); return o;
  },
  /** bronze, board and hide only, no voices: how thick it is played says how hard they are fighting. Blows come in flurries, as they do between men. */
  *host_clash(r, sr) {
    const o = sec(9, sr), bag: F32[] = []; for (let i = 0; i < 20; i++) { const b = new Bench(0.8, sr, seedOf(r)), q = i % 5; if (q < 2) { b.hit(0, 0.0002, blade(r, r.range(30, 66), r.range(0.3, 0.6), r.range(440, 860)), 0.4, r.int(1, 4), 0.014, 0.3, 0.04); b.air(0, 0.008, 3800, 0.7, 0.5, { att: 0.0001 }); } else if (q === 2) { b.hit(0, 0.0006, plate(r, r.range(115, 190), r.range(0.25, 0.45), 1.1), 0.4, 1, 0.02); b.thump(0, r.range(66, 90), 1.5, 0.13, 0.9); b.air(0, 0.03, 1000, 0.7, 0.6); } else if (q === 3) { b.hit(0, 0.0007, timber(r, r.range(230, 380), 20), 0.8, r.int(0, 2), 0.02); b.air(0, 0.012, 2400, 0.8, 0.7, { att: 0.0002 }); b.thump(0, 105, 1.4, 0.08, 0.6); } else { b.thump(0, r.range(60, 80), 1.8, 0.18, 1); b.air(0, 0.03, r.range(420, 800), 0.8, 0.8, { att: 0.0006 }); b.hit(0, 0.0014, timber(r, r.range(170, 230), 9), 0.3); } const far = filt(b.o.slice(), sr, 'lp', r.range(1400, 2800), 0.6); bag.push(scale(b.o, 1 / peak(b.o)), scale(far, 0.55 / peak(far))); if (i % 4 === 3) yield; }
    for (let k = 0; k < 130; k++) { let t = r.next() * 9; const n = r.int(1, 5), g = 0.06 + 0.6 * r.next() ** 3.2, near = g > 0.25 ? 0 : 1; for (let j = 0; j < n; j++) { mixWrap(o, bag[r.int(0, 19) * 2 + near], t * sr, g * r.range(0.5, 1), r.range(0.82, 1.22)); t += r.range(0.09, 0.42); } if (k % 30 === 0) yield; } return o;
  },
  /** many feet on dry ground, never in step, with the small bronze they carry */
  *host_feet(r, sr) {
    const o = sec(8, sr), bag: F32[] = []; for (let i = 0; i < 12; i++) { const b = new Bench(0.3, sr, seedOf(r)); b.thump(0, r.range(90, 130), 1.3, 0.06, 0.38, 0.004); b.air(0, 0.05, r.range(600, 1100), 0.7, 0.8, { kind: 'lp', att: 0.004 }); b.air(0.01, 0.07, r.range(1700, 3000), 0.6, 0.3, { att: 0.012 }); b.grit(0.01, 0.12, 18, 1200, 5600, 0.004, 0.3, 1.2); if (i % 3 === 0) b.hit(0.02, 0.0004, plate(r, r.range(900, 1700), 0.06, 1.4), 0.12, 3, 0.03); bag.push(b.o); } yield;
    for (let m = 0; m < 60; m++) { const s = r.range(0.32, 0.5), g = 0.12 + 0.88 * r.next() ** 2.6, n = Math.round(8 / s), one = r.int(0, 11); for (let k = 0; k < n; k++) mixWrap(o, bag[(one + (k & 1)) % 12], (k * 8 / n + r.range(-0.03, 0.03) + m * 0.137) * sr, g * r.range(0.6, 1), r.range(0.88, 1.12)); if (m % 10 === 0) yield; } return o;
  },
  *host_fear(r, sr) { return yield* throng(r, sr, 8, [['fear', 5], ['hurt', 3], ['death', 2], ['groan', 1]], 16, 170, 0.12); },
  *host_cheer(r, sr) { return yield* throng(r, sr, 8, [['cheer', 8], ['rage', 1]], 18, 300, 0.05); },
} satisfies Record<string, Bed>;
export type BedName = keyof typeof BEDS;

/** Men shouting one thing together, never quite together. */
export function* chant(r: Rng, sr: number, what: string, beats: readonly number[], len: number, men: number): Generator<void, F32, void> {
  const o = sec(len, sr); for (let i = 0; i < men; i++) { const w = who({ pitch: r.next() ** 1.3, rough: r.range(0.2, 0.8), seed: i }), say = word(what, r.range(0.95, 1.1)), L = say.reduce((a, s) => a + s.d, 0) + 0.12, f = w.f0 * r.range(1.7, 2.1), a: Act = { len: L, say, f0: [0, f * 0.94, L * 0.3, f * 1.05, L * 0.8, f, L, f * 0.7], amp: [0, 0.2, 0.05, 1, L * 0.75, 0.9, L, 0], tense: [0, 0.8, L, 0.8], air: [0, 0.2, L, 0.25], rough: [0, 0.1, L * 0.5, 0.35, L, 0.5], open: 0.9 }, one = sec(L + 0.02, sr); utter(one, sr, 0, w, a, seedOf(r)); for (const b of beats) mix(o, one, (b + Math.abs(r.gauss()) * 0.035) * sr, 0.3 + 0.7 * r.next(), r.range(0.97, 1.03)); if (i % 3 === 0) yield; } return o;
}
/** Two dozen shields struck with spear butts at once. */
export function* shieldBeat(r: Rng, sr: number, n = 26): Generator<void, F32, void> {
  const o = sec(0.9, sr); for (let i = 0; i < n; i++) { const b = new Bench(0.6, sr, seedOf(r)); b.hit(0, 0.0008, plate(r, r.range(105, 190), r.range(0.14, 0.3)), 0.35); b.hit(0, 0.0009, timber(r, r.range(150, 260), 14), 0.7); b.thump(0, r.range(66, 90), 1.5, 0.13, 0.9); b.air(0, 0.02, 1500, 0.7, 0.6); mix(o, b.o, Math.abs(r.gauss()) * 0.016 * sr, 0.3 + 0.7 * r.next()); if (i % 6 === 0) yield; } return o;
}
/** One wave: the swell lifts, the lip falls, the sheet runs up hissing and drags the shingle back. */
export function* wave(r: Rng, sr: number): Generator<void, F32, void> {
  const L = r.range(7, 8.5), o = sec(L, sr), n = new Noise(seedOf(r)), a = new Svf(), b = new Svf(), c = new Svf(), d = new Svf(), tb = r.range(1.7, 2.3), big = r.range(0.75, 1), roll = drift(r, 0.09), roll2 = drift(r, 0.31), roll3 = drift(r, 0.19); let e1 = 0, e2 = 0, e3 = 0;
  for (let i = 0; i < o.length; i++) {
    if ((i & 31) === 0) { const t = i / sr, k = t - tb, w = roll(t) * 0.5 + 0.5; e1 = curve([0, 0, tb * 0.8, 0.5, tb + 0.25, 1, tb + 1.4, 0.35, L, 0], t) * (0.5 + 0.5 * roll2(t)); e2 = k < -0.15 ? 0 : (k < 0.12 ? sat((k + 0.15) / 0.27) : Math.exp(-(k - 0.12) * 1.5)) * w; e3 = curve([0, 0, tb + 0.1, 0, tb + 1.1, 0.8, tb + 2.4, 0.42, L - 1.5, 0.16, L, 0], t) * (0.7 + 0.3 * roll3(t)); a.set(130 + 130 * e1, 0.7, sr); b.set(500 + 900 * e2, 0.55, sr); c.set(curve([0, 2500, tb + 0.4, 2300, tb + 2, 3900, L, 5200], t), 0.6, sr); d.set(1500, 0.5, sr); }
    const p = n.pink(), x = n.white(); a.tick(p); b.tick(p); c.tick(x); d.tick(x); o[i] = big * (2.2 * a.lo * e1 + 2.1 * b.bp * e2 + 0.95 * d.bp * e2 + 0.5 * c.bp * e3 + 0.4 * c.bp * e2); if ((i & 65535) === 0) yield;
  }
  const q = new Bench(L, sr, seedOf(r)); q.bubbles(tb, 2.6, 260, 420, 3600, 0.1, 0.12, 1.2); yield; q.grit(tb + 1.8, L - tb - 2.4, 380, 1100, 5200, 0.005, 0.045, 1); mix(o, q.o, 0, 1); return o;
}

// ------------------------------------------------------------------------------------------
// Rooms: two-channel impulse responses
// ------------------------------------------------------------------------------------------
export const ROOMS = ['plain', 'street', 'hall', 'temple'] as const;
export type Room = (typeof ROOMS)[number];
export function* room(k: Room, sr: number, seed = 5): Generator<void, F32[], void> {
  const r = new Rng(seed), P = { plain: { len: 1.5, t: 1.15, lp: 2400, hp: 120, pre: 0.012 }, street: { len: 1.1, t: 0.85, lp: 4600, hp: 150, pre: 0.004 }, hall: { len: 2, t: 1.7, lp: 2600, hp: 90, pre: 0.012 }, temple: { len: 3, t: 2.7, lp: 3000, hp: 110, pre: 0.022 } }[k], ch: F32[] = [];
  for (let c = 0; c < 2; c++) {
    const o = sec(P.len, sr), n = new Noise(seed * 31 + c * 977 + 3), N = o.length, d = decay(P.t, sr); let lp = 0, cut = 0, e = 1;
    // late field: dense noise that darkens as it dies
    const den = k === 'plain' ? 0.02 : 1, up = k === 'plain' ? 0.09 : 0.02; for (let i = Math.round(P.pre * sr); i < N; i++) { const t = i / sr - P.pre; if ((i & 63) === 0) cut = 1 - Math.exp(-TAU * (300 + P.lp * Math.exp(-t * 2.6 / P.t)) / sr); e *= d; const x = r.next() < den ? n.white() / Math.sqrt(den) : 0; lp += cut * (x - lp); o[i] = lp * e * Math.min(1, t / up) * (k === 'plain' ? 0.05 : 0.11); } yield;
    const tap = (t: number, g: number, f: number) => { const i0 = Math.round(t * sr), a = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let j = 0; j < 160 && i0 + j < N; j++) { y += a * ((j === 0 ? 1 : 0) - y); o[i0 + j] += g * y / a * 0.5; } };
    if (k === 'plain') { tap(0.0045 + c * 0.0004, 0.35, 3000); for (let j = 0; j < 7; j++) tap(r.range(0.13, 0.62), 0.05 * r.range(0.4, 1) * r.sign(), 900); } // ground, then a few far things
    else if (k === 'street') { const w = 0.0137 + c * 0.0009; for (let j = 1; j < 13; j++) tap(w * j + r.range(-0.0006, 0.0006), 0.55 * 0.74 ** j * (j & 1 ? 1 : -1), 5200 * 0.88 ** j + 700); for (let j = 0; j < 16; j++) tap(r.range(0.006, 0.09), 0.2 * r.next() * r.sign(), 4000); }
    else { const D = k === 'hall' ? [11, 9, 6] : [24, 12, 11]; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -1; z <= 1; z++) { if (!x && !y && !z) continue; const q = Math.hypot(x * D[0] + 1.7 + c * 0.17, y * D[1] + 1.2 - c * 0.1, z * D[2] * 0.9 + 0.4), b = Math.abs(x) + Math.abs(y) + Math.abs(z); tap(q / 343, 1.9 * 0.72 ** b / q * r.sign(), 6200 * 0.7 ** b); } }
    filt(o, sr, 'hp', P.hp, 0.6); filt(o, sr, 'lp', k === 'street' ? 7500 : 5200, 0.6); for (let i = 0; i < N * 0.25; i++) o[N - 1 - i] *= i / (N * 0.25); ch.push(o); yield;
  }
  let e = 0; for (const o of ch) for (let i = 0; i < o.length; i++) e += o[i] * o[i]; const g = 1 / Math.sqrt(e / 2); for (const o of ch) scale(o, g); return ch;
}
/** Beds sit at one loudness so that the engine's levels mean the same thing for all of them. */
export function* seat(o: F32, sr: number, target = -26): Generator<void, void, void> { filt(o, sr, 'hp', 24, 0.6); yield; scale(o, db(target - loudness(o, sr, 0.8))); yield; const p = peak(o); if (p > 0.95) for (let i = 0; i < o.length; i++) { const a = Math.abs(o[i]); if (a > 0.5) o[i] = Math.sign(o[i]) * (0.5 + 0.45 * Math.tanh((a - 0.5) / 0.45)); } }
export { clamp, finish, PI };
