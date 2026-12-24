// Dogs, horses, gulls, the little owl of Athena, cicadas and crickets.
import { PI, Rng, TAU } from '../core/math.ts';
import { Bench, curve, drive, filt, Noise, peak, scale, sec, Svf, type F32 } from './dsp.ts';
import { utter, type Act, type Who } from './voice.ts';

const seedOf = (r: Rng) => r.int(1, 2e9);
/** Reedy call: a few harmonics whose balance follows loudness, over breath. For birds and horses, whose source is nearly a whistle. */
function call(o: F32, sr: number, at: number, len: number, f0: readonly number[], amp: readonly number[], harm: readonly number[], g: number, r: Rng, p: { noise?: number; am?: number; amd?: number; fmd?: number; jit?: number } = {}) {
  const i0 = Math.round(at * sr), N = Math.min(o.length - i0, Math.round(len * sr)), n = new Noise(seedOf(r)), s = new Svf(2000, 2, sr), H = harm.length; let ph = r.next(), f = f0[1], a = 0, a0 = 0, w = 0; const p0 = r.range(0, 6);
  for (let i = 0; i < N; i++) {
    if ((i & 15) === 0) { const t = i / sr, m = p.am ? Math.sin(TAU * p.am * t + p0) : 0; w += (r.gauss() * (p.jit ?? 0.012) - w) * 0.12; f = curve(f0, t) * (1 + w + m * (p.fmd ?? 0)); a0 = a; a = curve(amp, t) * (1 - (p.amd ?? 0) * (0.5 - 0.5 * m)); s.set(f * 1.6, 1.4, sr); if (i === 0) a0 = 0; }
    const u = (i & 15) / 16, e = a0 + (a - a0) * u; ph += f / sr; if (ph > 1) ph -= 1; let y = 0, k = e; for (let h = 0; h < H; h++) { if (f * (h + 1) > sr * 0.45) break; y += harm[h] * k * Math.sin(TAU * ph * (h + 1)); k *= 0.35 + 0.65 * e; }
    s.tick(n.white()); o[i0 + i] += g * (y + (p.noise ?? 0.1) * e * s.bp);
  }
}

export const BEASTS = {
  dog(r: Rng, sr: number): F32 {
    const k = r.int(1, 3), o = sec(0.36 * k + 0.35, sr), big = r.next(), w: Who = { f0: 1, tract: 1.22 - 0.3 * big, rough: 0.6, lift: 1 }, f = 560 - 270 * big; let t = 0;
    for (let i = 0; i < k; i++) { const L = r.range(0.15, 0.21), g = f * r.range(0.92, 1.1), a: Act = { len: L, say: [{ p: 'w', d: 0.02 }, { p: 'a', d: 0.07 }, { p: 'O', d: 0.05 }, { p: 'h', d: 0.06 }], f0: [0, g * 0.75, L * 0.28, g * 1.35, L * 0.6, g, L, g * 0.6], amp: [0, 0.3, 0.012, 1, L * 0.45, 0.8, L, 0], tense: [0, 0.95, L * 0.6, 0.85, L, 0.3], air: [0, 0.35, L, 0.5], rough: [0, 0.3, L * 0.4, 0.55, L, 0.8], open: 0.8, jitter: 0.03 }; utter(o, sr, t, w, a, seedOf(r)); t += r.range(0.24, 0.42); }
    filt(o, sr, 'hishelf', 2200, 0.7, 8); return drive(scale(o, 0.9 / peak(o)), 1.8);
  },
  horse(r: Rng, sr: number, i: number): F32 {
    if (i % 2) { // snort: breath through loose lips
      const L = r.range(0.55, 0.85), o = sec(L + 0.05, sr), n = new Noise(seedOf(r)), a = new Svf(900, 0.8, sr), b = new Svf(2600, 0.9, sr), fl = r.range(21, 28); let ph = 0;
      for (let j = 0; j < o.length; j++) { const u = j / sr / L; if (u > 1) break; ph += fl * (1.15 - 0.4 * u) / sr; const q = ph % 1, lip = q < 0.45 ? Math.sin(PI * q / 0.45) ** 0.5 : 0.12, e = Math.min(1, u * 9) * (1 - u) ** 1.2, x = n.white(); a.tick(x); b.tick(x); o[j] = e * lip * (1.3 * a.bp + 0.9 * b.bp) + 0.5 * e * Math.sin(TAU * fl * 3 * j / sr) * lip * 0.4; } return o;
    }
    const L = r.range(1.35, 1.8), o = sec(L + 0.5, sr), f = r.range(900, 1250); call(o, sr, 0, L, [0, f * 0.55, 0.09, f, 0.3, f * 0.95, L * 0.7, f * 0.55, L, f * 0.3], [0, 0, 0.05, 0.9, 0.35, 1, L * 0.7, 0.75, L, 0], [1, 0.75, 0.55, 0.4, 0.3, 0.2, 0.14], 0.5, r, { noise: 0.5, am: r.range(9.5, 12.5), amd: 0.75, fmd: 0.045, jit: 0.02 });
    const g: Act = { len: 0.45, say: [{ p: 'm', d: 0.1 }, { p: '@', d: 0.3 }], f0: [0, 120, 0.45, 70], amp: [0, 0, 0.1, 1, 0.45, 0], tense: [0, 0.6, 0.45, 0.4], air: [0, 0.4, 0.45, 0.6], rough: [0, 0.9, 0.45, 1], jitter: 0.05 }; utter(o, sr, L - 0.06, { f0: 1, tract: 0.72, rough: 1, lift: 1 }, g, seedOf(r), 0.6);
    filt(o, sr, 'peak', 1500, 0.8, 5); return drive(scale(o, 0.9 / peak(o)), 1.5);
  },
  gull(r: Rng, sr: number): F32 {
    const k = r.int(2, 6), o = sec(0.4 * k + 0.6, sr), f = r.range(820, 1050); let t = 0, gap = r.range(0.34, 0.5);
    for (let i = 0; i < k; i++) { const L = i === 0 ? r.range(0.4, 0.6) : r.range(0.2, 0.3), g = f * r.range(0.94, 1.06) * (1 + 0.05 * Math.sin(i)); call(o, sr, t, L, [0, g * 0.72, L * 0.18, g * 1.42, L * 0.5, g * 1.3, L, g * 0.78], [0, 0, L * 0.12, 0.9, L * 0.55, 1, L, 0], [1, 0.9, 0.7, 0.5, 0.32, 0.2, 0.12], 0.4 * (1 - i / (k + 4)), r, { noise: 0.22, am: 48, amd: 0.25, jit: 0.02 }); t += Math.max(L + 0.03, gap); gap *= 0.88; }
    filt(o, sr, 'peak', 2300, 1, 5); return o;
  },
  /** A flock going up: a dozen pairs of wings, each clapping at its own rate and slowing as it finds the air. */
  wings(r: Rng, sr: number): F32 {
    const o = sec(1.7, sr), n = new Noise(seedOf(r)), s = new Svf(1000, 1.2, sr); for (let k = 0; k < 11; k++) { let t = r.range(0, 0.28), g = r.range(0.4, 1), T = 1 / r.range(9, 13); const f = r.range(520, 1500); while (t < 1.55) { const i0 = Math.round(t * sr), N = Math.round(r.range(0.018, 0.034) * sr); s.set(f * r.range(0.9, 1.15), 1.3, sr); for (let i = 0; i < N && i0 + i < o.length; i++) { s.tick(n.white()); o[i0 + i] += g * s.bp * Math.sin(PI * i / N) ** 1.6; } t += T * r.range(0.93, 1.08); T *= 1.02; g *= 0.87; } }
    return scale(o, 0.9 / peak(o));
  },
  /** Athene noctua: one mellow note bending up. */
  owl(r: Rng, sr: number): F32 {
    const o = sec(1.6, sr), k = r.int(1, 2), f = r.range(760, 900); for (let i = 0; i < k; i++) { const L = r.range(0.42, 0.55); call(o, sr, i * r.range(0.85, 1), L, [0, f, L * 0.6, f * 1.1, L * 0.9, f * 1.42, L, f * 1.3], [0, 0, L * 0.25, 0.6, L * 0.75, 1, L, 0], [1, 0.16, 0.06, 0.02], 0.7, r, { noise: 0.08, jit: 0.004 }); } return o;
  },
  *cicada(r: Rng, sr: number): Generator<void, F32, void> {
    const L = 6.5, o = sec(L, sr); for (let k = 0; k < 3; k++) { rasp(o, sr, r, r.range(4300, 5600), k ? r.range(0.25, 0.5) : 1, (t) => { const u = t / L; return Math.min(1, u * 3.2) * Math.min(1, (1 - u) * 4); }); yield; } return o;
  },
};
/** Cicada: ribs buckling a hundred times a second behind a hollow belly, in bursts four or five a second. */
export function rasp(o: F32, sr: number, r: Rng, f: number, g: number, env: (t: number) => number) {
  const n = new Noise(seedOf(r)), a = new Svf(f, 9, sr), b = new Svf(f * 1.32, 6, sr), rib = r.range(82, 118), beat = r.range(3.9, 5.2), d = Math.exp(-1 / (0.0016 * sr)); let ph = r.next(), bp = r.next(), e = 0, m = 0, E = 0, duty = r.range(0.55, 0.7);
  for (let i = 0; i < o.length; i++) {
    if ((i & 31) === 0) { bp += beat * 32 / sr; if (bp > 1) { bp -= 1; duty = r.range(0.5, 0.72); } E = env(i / sr); const on = bp < duty ? Math.sin(PI * bp / duty) ** 0.6 : 0.04; m += (on - m) * 0.12; }
    ph += rib / sr; if (ph > 1) { ph -= 1; e = 0.7 + 0.3 * r.next(); } e *= d; const x = n.white() * e; a.tick(x); b.tick(x); o[i] += g * E * m * (a.bp + 0.5 * b.bp) * 2.2;
  }
}
/** Field cricket: three or four wing strokes, a pause; or the tree cricket's long soft trill. */
export function cricket(o: F32, sr: number, r: Rng, f: number, g: number, trill: boolean) {
  const L = o.length / sr, stroke = trill ? r.range(36, 44) : r.range(27, 32), k = r.int(3, 4), every = r.range(0.34, 0.5); let t = r.range(0, every);
  const one = (at: number, a: number) => { const n = Math.round(0.7 / stroke * sr), i0 = Math.round(at * sr); let ph = 0; for (let i = 0; i < n; i++) { const j = (i0 + i) % o.length, u = i / n; ph += f * (1 - 0.018 * u) / sr; o[j] += g * a * Math.sin(PI * u) ** 1.3 * (Math.sin(TAU * ph) + 0.12 * Math.sin(TAU * ph * 2)); } };
  if (trill) { while (t < L) { const len = r.range(1.2, 2.6); for (let q = 0; q < len * stroke && t + q / stroke < L; q++) { const u = q / (len * stroke); one(t + q / stroke, Math.min(1, u * 5, (1 - u) * 5) * r.range(0.8, 1)); } t += len + r.range(0.5, 1.4); } }
  else while (t < L - 0.02) { for (let q = 0; q < k; q++) one(t + q / stroke, 0.6 + 0.4 * q / k); t += every * r.range(0.94, 1.07); }
}
/** A bench of drips or ticks shared by beds. */
export const benchOf = (len: number, sr: number, r: Rng) => new Bench(len, sr, seedOf(r));
export { PI };
