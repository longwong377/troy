// The band: gut strings over hide, reed pipes, frame drums, bronze, horns and voices. A clip is one player's line for a
// bar or a phrase; it is rendered whole, so every note is played once and never sampled.
import { clamp, lerp, PI, Rng, sat, TAU } from '../core/math.ts';
import { Bench, db, decay, drive, filt, loudness, mix, modal, Noise, peak, scale, sec, Svf, type F32, type Mode } from './dsp.ts';
import { bigDrum, blade, plate, timber } from './foley.ts';
import { uttering, who, word, type Act } from './voice.ts';

export interface Note { /** seconds from the start of the clip */ t: number; /** seconds */ d: number; /** Hz; for drums the stroke */ f: number; /** 0..1 */ v: number; /** 1 grace from above, 2 turn, 3 slide up into it */ o?: number }
export type Inst = 'lyre' | 'kithara' | 'aulos' | 'drone_pipe' | 'frame' | 'wardrum' | 'heart' | 'cymbals' | 'sistrum' | 'claps' | 'shields' | 'men' | 'men_low' | 'women' | 'solo_f' | 'solo_m' | 'gut' | 'metal' | 'horn' | 'shout' | 'swell';
export interface Clip { inst: Inst; /** seconds from the bar line */ at: number; notes: Note[]; /** level, linear */ g: number; pan: number; /** share sent to the hall */ wet: number; /** which intensity layer carries it */ layer: number; seed: number; /** vowels for singers, colour for players */ say?: string; k?: number }
type Play = (r: Rng, sr: number, n: readonly Note[], c: Clip) => Generator<void, F32, void>;
const seedOf = (r: Rng) => r.int(1, 2e9);
const span = (n: readonly Note[], tail: number) => n.reduce((a, x) => Math.max(a, x.t + x.d), 0) + tail;

// ------------------------------------------------------------------------------------------
// Strings
// ------------------------------------------------------------------------------------------
/** One plucked string: the bent shape is let go and runs round a loop that eats its top; two planes of motion beat. */
function string(o: F32, sr: number, at: number, f: number, v: number, ring: number, r: Rng, hard: number, stop: number) {
  const N0 = sr / f, buf = new Float32Array(Math.ceil(N0) + 8), L = buf.length, beta = r.range(0.11, 0.24) - 0.05 * hard, t60 = ring * (196 / f) ** 0.42 * r.range(0.9, 1.1), top = lerp(0.16, 0.42, hard) * (0.6 + 0.4 * v), W3 = 1 - Math.cos(TAU * 3000 / sr);
  const i0 = Math.max(0, Math.round(at * sr)), n = Math.min(o.length - i0, Math.round(Math.min(t60 * 1.1, stop + 0.25) * sr)), nz = new Noise(seedOf(r));
  for (let pl = 0; pl < 2; pl++) {
    const K = 6.9 / top / (f * W3), q = 1 + 1 / (2 * K), p = q - Math.sqrt(q * q - 1), rho = 10 ** (-3 / (f * t60 * (pl ? 0.45 : 1))), det = pl ? 1 + r.range(-0.0011, 0.0011) : 1, D0 = N0 * det - p / (1 - p), g = v * (pl ? 0.45 : 1); if (D0 < 6) continue;
    // the shape at release, rounded by finger or plectrum
    const w = Math.max(1, lerp(0.026, 0.006, hard) * N0 * (1.4 - 0.6 * v)); let y = 0, y2 = 0; const c = 1 - Math.exp(-1 / w * 2.2); buf.fill(0);
    for (let k = 0; k < 3; k++) for (let i = 0; i < N0; i++) { const u = i / N0, s = (u < beta ? 1 : -beta / (1 - beta)) + nz.white() * 0.12 * (0.4 + hard); y += c * (s - y); y2 += c * (y - y2); if (k === 2) buf[i] = y2; }
    let wi = Math.ceil(N0), lp = 0, D = D0; const bend = 0.0035 * v * v * (0.6 + hard); const db1 = Math.exp(-1 / (0.07 * sr)); let be = bend, damp = 1; const st = Math.round(stop * sr), dk = decay(0.13, sr) ** N0;
    for (let i = 0; i < n; i++) {
      if ((i & 31) === 0) { D = D0 * (1 - be); be *= db1 ** 32; if (i >= st) damp = dk; }
      let x = wi - D; while (x < 0) x += L; const j = x | 0, fr = x - j, a = buf[j === 0 ? L - 1 : j - 1], b = buf[j], d = buf[(j + 1) % L], e = buf[(j + 2) % L], s = b + 0.5 * fr * (d - a + fr * (2 * a - 5 * b + 4 * d - e + fr * (3 * (b - d) + e - a)));
      lp = s * (1 - p) + lp * p; buf[wi] = lp * rho * damp; if (++wi === L) wi = 0; o[i0 + i] += g * s;
    }
  }
}
/** Tortoiseshell and hide (lyre) or a wooden box (kithara), with the untouched strings humming along. */
function* body(o: F32, sr: number, box: number): Generator<void, void, void> {
  const M = box ? [[118, 9, 0.5], [212, 10, 0.8], [347, 11, 0.7], [560, 12, 0.6], [905, 10, 0.5], [1480, 8, 0.4], [2500, 5, 0.35]] : [[205, 6, 0.8], [322, 7, 0.9], [498, 8, 0.8], [742, 8, 0.75], [1130, 7, 0.6], [1750, 6, 0.45], [2700, 4, 0.3]], d = o.slice(); scale(o, 0.5);
  for (const [f, q, g] of M) { const x = d.slice(); filt(x, sr, 'bp', f, q); mix(o, x, 0, g * 0.9); yield; }
}
function* plucks(r: Rng, sr: number, n: readonly Note[], c: Clip, hard: number, ring: number, box: number): Generator<void, F32, void> {
  const o = sec(span(n, ring * 1.1), sr), h = clamp(hard + (c.k ?? 0), 0, 1);
  for (const x of n) { const t = Math.max(0, x.t + r.gauss() * 0.0035); if (x.o === 1) string(o, sr, Math.max(0, t - 0.055), x.f * 9 / 8, x.v * 0.5, ring, r, h, 0.05); if (x.o === 2) { string(o, sr, t, x.f, x.v * 0.8, ring, r, h, 0.07); string(o, sr, t + 0.075, x.f * 9 / 8, x.v * 0.6, ring, r, h, 0.07); string(o, sr, t + 0.15, x.f, x.v * 0.8, ring, r, h, x.d + 0.6); } else string(o, sr, t, x.f, x.v * r.range(0.9, 1.06), ring, r, h, Math.max(x.d + 0.5, ring * 0.5)); yield; }
  yield* body(o, sr, box);
  const b = new Bench(o.length / sr, sr, seedOf(r)); for (const x of n) { b.air(x.t, 0.012 + 0.01 * hard, 2600 + 2200 * h, 0.8, 0.05 * x.v * (0.3 + h), { att: 0.0004 }); b.hit(x.t, 0.0012, [{ f: 250, t: 0.05, g: 1 }], 0.05 * x.v); } mix(o, b.o, 0, 1); return o;
}

// ------------------------------------------------------------------------------------------
// Reeds
// ------------------------------------------------------------------------------------------
/** A double reed on a narrow cylinder: it snaps shut once a cycle, and the tube answers mostly with odd partials. */
function* reed(o: F32, sr: number, n: readonly Note[], r: Rng, tune: number, bright: number, breathy: number): Generator<void, void, void> {
  const nz = new Noise(seedOf(r)), f1 = new Svf(1020 * r.range(0.96, 1.04), 2.6, sr), f2 = new Svf(2480 * r.range(0.96, 1.04), 3.2, sr), f3 = new Svf(3900, 2.4, sr), lp = new Svf(6200, 0.6, sr), hs = new Svf(2800, 0.8, sr), half = new Float32Array(2048); let ph = r.next(), f = n[0] ? n[0].f * tune : 220, a = 0, wi = 0, j = 0, vib = r.next() * 6, w = 0, fl = 0, chiff = 0, prev = -1, g = 0, tgt = 0, bend = 1; const vr = r.range(4.7, 5.6);
  for (let i = 0; i < o.length; i++) {
    if ((i & 15) === 0) {
      const t = i / sr; while (j < n.length - 1 && t >= n[j + 1].t) j++; const x = n[j], u = t - x.t, on = u >= 0 && u < x.d, joined = j > 0 && x.t - (n[j - 1].t + n[j - 1].d) < 0.02; if (j !== prev && u >= 0) { prev = j; chiff = joined ? 0.25 : 1; }
      let ft = x.f; if (x.o === 1 && u < 0.06) ft *= 9 / 8; else if (x.o === 2 && u > 0.08 && u < 0.15) ft *= 9 / 8; else if (x.o === 3) ft *= 1 - 0.09 * Math.exp(-u * 16); const late = sat((u - 0.35) / 0.5); vib += TAU * vr * 16 / sr; w += (r.gauss() * 0.02 - w) * 0.03; bend += ((on ? 1 : 0.985) - bend) * 0.01;
      f += (ft * tune * (1 + w * 0.3 + 0.007 * late * Math.sin(vib)) * bend - f) * (u < 0 ? 1 : 0.14); tgt = on ? x.v * (0.86 + 0.14 * Math.sin(PI * Math.min(1, u / x.d)) + 0.05 * late * Math.sin(vib + 0.6)) : 0; fl += (r.range(-1, 1) - fl) * 0.2; chiff *= 0.965; f1.set((900 + 260 * a) * (1 + 0.02 * fl), 2.6, sr);
    }
    a += (tgt - a) * (tgt > a ? 0.0022 : 0.0011); g = a * (1 + 0.05 * fl); ph += f / sr; if (ph >= 1) ph -= 1;
    const wd = 0.42 - 0.2 * a * bright, s = ph < wd ? Math.sin(PI * ph / wd) ** 2 : 0, wn = nz.white(), D = Math.min(2040, sr / f / 2), rd = wi - D, ri = Math.floor(rd), fr = rd - ri, back = half[ri & 2047] * (1 - fr) + half[(ri + 1) & 2047] * fr; half[wi & 2047] = s; wi++;
    let y = (s - 0.72 * back - 0.06) * g; hs.tick(wn); y += hs.bp * (breathy * a * (0.35 + 0.65 * s) + chiff * 0.16 * a); f1.tick(y); f2.tick(y); f3.tick(y); lp.tick(0.4 * y + 0.85 * f1.bp + (1.1 + 1.3 * a) * f2.bp + 1.5 * a * f3.bp); o[i] += lp.lo; if ((i & 32767) === 32767) yield;
  }
}

// ------------------------------------------------------------------------------------------
// Voices singing
// ------------------------------------------------------------------------------------------
/** Bind a line of notes into one breath: glide between them, let vibrato bloom late, sing one syllable to a note. */
function* sing(o: F32, sr: number, n: readonly Note[], r: Rng, w: ReturnType<typeof who>, vow: string[], p: { det: number; lag: number; tense: number; air: number; rough: number; vib: number; port: number; sob: number; open: number; cons?: boolean }, g: number): Generator<void, void, void> {
  if (!n.length) return; const f0: number[] = [], amp: number[] = [], vib: number[] = [], say: { p: string; d: number }[] = [], T0 = n[0].t; let cur = 0;
  n.forEach((x, i) => {
    const t = x.t - T0 + (i ? r.gauss() * p.lag * 0.3 : 0), e = t + x.d, f = x.f * p.det * (1 + r.gauss() * 0.0012), nx = n[i + 1], tied = nx && nx.t - (x.t + x.d) < 0.03, pt = Math.min(p.port, x.d * 0.45), v = vow[i % vow.length];
    if (i === 0) f0.push(0, f * (x.o === 3 ? 0.89 : 0.965), 0.13, f); else f0.push(t + pt * 0.5, f);
    if (x.o === 1 || (p.sob && r.next() < p.sob)) f0.push(t + pt + 0.04, f, t + pt + 0.1, f * 1.105, t + pt + 0.17, f); if (x.o === 2) f0.push(t + x.d * 0.45, f, t + x.d * 0.45 + 0.07, f * 1.12, t + x.d * 0.45 + 0.15, f * 0.985, t + x.d * 0.45 + 0.22, f);
    if (!tied) f0.push(e - Math.min(0.14, x.d * 0.25), f); f0.push(tied ? e - pt * 0.5 : e, tied ? f : f * (p.sob ? 0.93 : 0.985)); vib.push(t + 0.05, 0.001, t + Math.min(0.55, x.d * 0.6), x.d > 0.45 ? p.vib : p.vib * 0.3, e, tied ? p.vib * 0.3 : p.vib * 1.1);
    const at = Math.min(0.16, x.d * 0.3); if (i === 0 || amp[amp.length - 1] === 0) amp.push(t, 0); amp.push(t + at, x.v * 0.85, t + x.d * 0.55, x.v, e - Math.min(0.14, x.d * 0.25), x.v * 0.8, e, tied ? x.v * 0.62 : 0);
    if (t > cur + 0.001) { say.push({ p: say.length ? say[say.length - 1].p : v, d: t - cur }); cur = t; } const d = Math.max(0.03, e - cur); if (p.cons && r.next() < 0.5 && d > 0.16) { say.push({ p: r.pick(['m', 'n', 'l', 'h']), d: 0.055 }, { p: v, d: d - 0.055 }); } else say.push({ p: v, d }); cur = e;
  });
  // breakpoints must climb
  for (const a of [f0, amp, vib]) for (let i = 2; i < a.length; i += 2) if (a[i] <= a[i - 2]) a[i] = a[i - 2] + 0.004;
  const len = cur + 0.1; yield* uttering(o, sr, Math.max(0, T0 + p.lag * Math.abs(r.gauss())), w, { len, say, f0, amp, tense: [0, p.tense, len * 0.5, p.tense + 0.06, len, p.tense - 0.1], air: [0, p.air * 1.6, 0.2, p.air, len, p.air * 1.5], rough: [0, p.rough, len, p.rough], open: p.open, vib, vibHz: r.range(4.9, 5.9), jitter: 0.006, chest: 0.6 }, seedOf(r), g);
}
const vowels = (s: string | undefined, d: string) => (s ?? d).split('');
function* choir(r: Rng, sr: number, n: readonly Note[], c: Clip, m: { men: number; pitch: [number, number]; oct: number; tense: number; open: number; female?: boolean; dflt: string }): Generator<void, F32, void> {
  const o = sec(span(n, 0.5), sr), one = sec(span(n, 0.45), sr), V = vowels(c.say, m.dflt), k = c.k ?? 0.5;
  for (let i = 0; i < m.men; i++) { one.fill(0); const w = who({ pitch: r.range(m.pitch[0], m.pitch[1]), rough: 0.2, seed: i, female: m.female }); yield* sing(one, sr, n, r, w, V, { det: 1 + r.gauss() * 0.0035, lag: 0.03, tense: m.tense + 0.25 * (k - 0.5), air: 0.09, rough: 0.05 + 0.1 * k, vib: r.range(0.004, 0.009), port: r.range(0.09, 0.16), sob: 0, open: m.open * (0.5 + k * 0.6), cons: i % 2 === 0 }, 1); yield;
    mix(o, one, r.range(0, 0.012) * sr, r.range(0.75, 1)); mix(o, one, r.range(0.012, 0.04) * sr, r.range(0.35, 0.6), r.range(0.994, 1.006)); yield; }
  return o;
}

// ------------------------------------------------------------------------------------------
// Drones and swells
// ------------------------------------------------------------------------------------------
let SAW: F32 | null = null; const saw = () => { if (!SAW) { SAW = new Float32Array(2049); for (let k = 1; k <= 48; k++) { const g = 1 / k * Math.sin(PI * k / 49) / (PI * k / 49); for (let i = 0; i <= 2048; i++) SAW[i] += g * Math.sin(TAU * k * i / 2048); } } return SAW; };
/** Two or three men sawing at low gut strings, never together, the bow catching and letting go. */
function* gut(r: Rng, sr: number, n: readonly Note[], c: Clip): Generator<void, F32, void> {
  const o = sec(span(n, 0.9), sr), T = saw(), k = c.k ?? 0.5;
  for (const x of n) for (let q = 0; q < 3; q++) {
    const L = x.d + 0.7, N = Math.min(o.length - Math.round(x.t * sr), Math.round(L * sr)), i0 = Math.round(x.t * sr), nz = new Noise(seedOf(r)), s = new Svf(), s2 = new Svf(), h = new Svf(1900, 1.2, sr), a = Math.min(0.7, x.d * 0.35), d1 = r.range(0.2, 0.6), d2 = r.range(3.1, 6.3), p1 = r.range(0, 6), p2 = r.range(0, 6); let ph = r.next(), f = x.f, g = 0, w = 0, pr = 0;
    for (let i = 0; i < N; i++) {
      if ((i & 31) === 0) { const t = i / sr; w += (r.gauss() * 0.05 - w) * 0.04; f = x.f * (1 + (q - 1) * 0.0028 + 0.0018 * Math.sin(TAU * d1 * t + p1) + w * 0.03 + (x.o === 3 ? -0.056 * (1 - sat(t / x.d)) : 0)); pr = 0.72 + 0.2 * Math.sin(TAU * d1 * 1.7 * t + p2) + 0.12 * Math.sin(TAU * d2 * t + p1) * k + w; g = x.v * pr * sat(t / a) * sat((L - t) / 0.7); s.set((230 + 1300 * k * pr * x.v) * (1 + q * 0.1), 0.9, sr); s2.set(x.f * 3.1, 2, sr); }
      ph += f / sr; if (ph >= 1) ph -= 1; const u = ph * 2048, j = u | 0, y = T[j] + (T[j + 1] - T[j]) * (u - j), wn = nz.white(); h.tick(wn * (0.35 + 0.65 * ph)); s.tick(y * g + h.bp * g * 0.1 * (0.4 + k)); s2.tick(y * g); o[i0 + i] += s.lo + 0.35 * s2.bp; if ((i & 32767) === 32767) yield;
    } yield;
  }
  filt(o, sr, 'peak', 290, 1.1, 3); filt(o, sr, 'peak', 520, 1.4, 3); return o;
}
const BOWED = [1, 1.483, 2.094, 2.756, 3.43, 4.21, 5.404, 6.63, 8.2];
/** Bronze bowed at its edge: friction feeds a few stubborn partials that swell and fade by themselves. */
function* metal(r: Rng, sr: number, n: readonly Note[], c: Clip): Generator<void, F32, void> {
  const o = sec(span(n, 2.2), sr);
  for (const x of n) { const L = x.d + 0.1, f = sec(L, sr), nz = new Noise(seedOf(r)); let e = 0; for (let i = 0; i < f.length; i++) { if ((i & 31) === 0) e = Math.sin(PI * (i / f.length) ** (0.8 + (c.k ?? 0.3))) ** 1.5 * 0.02 * x.v; f[i] = nz.white() * e; }
    const M: Mode[] = []; for (let i = 0; i < BOWED.length; i++) { const k = BOWED[i] * r.range(0.985, 1.015); if (x.f * k > 7000) break; const g = r.range(0.3, 1) / (1 + i * 0.3); M.push({ f: x.f * k, t: r.range(1.6, 2.8) / (1 + i * 0.12), g }, { f: x.f * k * (1 + r.range(0.001, 0.004)), t: r.range(1.4, 2.4), g: g * 0.8 }); } yield; for (let i = 0; i < M.length; i++) { modal(o, sr, x.t, f, M.slice(i, i + 1), 1); if (i & 1) yield; } }
  return o;
}
/** War trumpet: lips buzzing into bronze. Loud means bright: the wave steepens in the tube. */
function* horn(r: Rng, sr: number, n: readonly Note[], c: Clip): Generator<void, F32, void> {
  const o = sec(span(n, 0.6), sr), conch = c.k ?? 0, NT = 9, TB: F32[] = []; for (let q = 0; q < NT; q++) { const t = new Float32Array(1025), a = q / (NT - 1); for (let k = 1; k <= 26; k++) { const g = Math.exp(-(k - 1) * lerp(1.5, conch ? 0.55 : 0.15, a)) * (k === 1 ? lerp(1, 0.55, a) : 1); for (let i = 0; i <= 1024; i++) t[i] += g * Math.sin(TAU * k * i / 1024 + k * k * 0.21); } const p = peak(t); scale(t, 1 / p); TB.push(t); }
  const men = conch ? 1 : 2; for (let m = 0; m < men; m++) {
    const nz = new Noise(seedOf(r)), bp = new Svf(1500, 1.4, sr), dt = 1 + (m ? r.range(-0.006, 0.006) : 0), lag = m ? r.range(0.01, 0.04) : 0; let ph = 0, f = n[0].f * 0.9, a = 0, j = 0, w = 0, fl = 0, tg = 0, br = 0;
    for (let i = 0; i < o.length; i++) {
      if ((i & 15) === 0) { const t = i / sr - lag; while (j < n.length - 1 && t >= n[j + 1].t) j++; const x = n[j], u = t - x.t, on = u >= 0 && u < x.d, e = sat(u / (conch ? 0.3 : 0.14)); w += (r.gauss() * 0.03 - w) * 0.03; fl += (r.range(-1, 1) - fl) * 0.25; const wob = (1 - sat(u / 0.18)) * 0.02 * Math.sin(TAU * 27 * t); f += (x.f * dt * (1 - 0.05 * Math.exp(-Math.max(0, u) * 14) + wob + w * 0.12 + 0.004 * Math.sin(TAU * 4.7 * t) * sat((u - 0.5) * 2) - (on ? 0 : 0.04)) - f) * 0.09; tg = on ? x.v * (0.55 + 0.45 * e) * (1 - 0.18 * sat((u - x.d * 0.7) / (x.d * 0.3))) * (1 + 0.05 * fl) : 0; br = clamp(a, 0, 0.999) * (NT - 1); }
      a += (tg - a) * (tg > a ? 0.0014 : 0.0006); ph += f / sr; if (ph >= 1) ph -= 1; const u = ph * 1024, k = u | 0, z = u - k, q = br | 0, A = TB[q], B = TB[q + 1], y0 = A[k] + (A[k + 1] - A[k]) * z, y1 = B[k] + (B[k + 1] - B[k]) * z; bp.tick(nz.white()); o[i] += a * (y0 + (y1 - y0) * (br - q)) + bp.bp * a * (conch ? 0.12 : 0.05) * (0.4 + ph); if ((i & 32767) === 32767) yield;
    } yield;
  }
  filt(o, sr, 'peak', conch ? 430 : 780, 0.9, 5); filt(o, sr, 'hp', conch ? 130 : 190, 0.7); if (!conch) filt(o, sr, 'peak', 2100, 1, 4); return o;
}

// ------------------------------------------------------------------------------------------
// Skins and bronze. In drum lines `f` names the stroke: 0 deep, 1 rim, 2 slap/ghost
// ------------------------------------------------------------------------------------------
function frame(b: Bench, t: number, kind: number, v: number, f: number) {
  const { r } = b, K = [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.5, 4.06, 4.6, 5.3, 6.2];
  if (kind === 0) { b.thump(t, f, 1.16 + 0.1 * v, 0.42, 0.9 * v, 0.002); b.hit(t, 0.0019, K.map((k, i) => ({ f: f * k * r.range(0.99, 1.01), t: 0.4 / (1 + i * 0.3), g: r.range(0.6, 1) / (1 + i * 0.22) })), 0.55 * v); b.air(t, 0.022, 900, 0.8, 0.3 * v, { att: 0.0008 }); }
  else if (kind === 1) { b.hit(t, 0.0005, K.map((k, i) => ({ f: f * k * 1.02, t: 0.17 / (1 + i * 0.08), g: r.range(0.4, 1) * (i < 2 ? 0.25 : 1) })), 0.4 * v); b.air(t, 0.018, 3100, 0.8, 0.5 * v, { att: 0.0002 }); b.hit(t, 0.0004, timber(r, 620, 14, 5), 0.18 * v); }
  else { b.air(t, 0.035, 1500, 0.8, 0.55 * v, { att: 0.0005 }); b.hit(t, 0.0012, K.map((k, i) => ({ f: f * k, t: 0.09, g: r.range(0.4, 1) / (1 + i * 0.1) })), 0.3 * v); }
}
function* drums(r: Rng, sr: number, n: readonly Note[], tail: number, hit: (b: Bench, x: Note, t: number) => void): Generator<void, F32, void> {
  const b = new Bench(span(n, tail), sr, seedOf(r)); let k = 0; for (const x of n) { hit(b, { ...x, v: x.v * r.range(0.86, 1.05) }, Math.max(0, x.t + r.gauss() * 0.004)); if ((++k & 3) === 0) yield; } return b.o;
}

const PLAY: Record<Inst, Play> = {
  lyre: (r, sr, n, c) => plucks(r, sr, n, c, 0.25, 1.9, 0),
  kithara: (r, sr, n, c) => plucks(r, sr, n, c, 0.72, 2.3, 1),
  *aulos(r, sr, n, c) { const o = sec(span(n, 0.25), sr); yield* reed(o, sr, n, r, cts(r.range(-5, 0)), 1, 0.05); yield; if ((c.k ?? 0) > 0) { const o2 = sec(span(n, 0.25), sr); yield* reed(o2, sr, n, r, cts(r.range(6, 13)), 0.9, 0.05); mix(o, o2, 0.006 * sr, c.k!); } return o; }, // both pipes on one line, never quite in tune
  *drone_pipe(r, sr, n) { const o = sec(span(n, 0.3), sr); yield* reed(o, sr, n, r, cts(r.range(-7, 7)), 0.75, 0.045); return o; },
  frame: (r, sr, n, c) => { const f = 88 + 30 * (c.k ?? 0.3); return drums(r, sr, n, 0.5, (b, x, t) => frame(b, t, x.f, x.v, f)); },
  wardrum: (r, sr, n, c) => { const f = 49 + 14 * (c.k ?? 0.3); return drums(r, sr, n, 1.3, (b, x, t) => { if (x.f === 0) bigDrum(b, t, f * r.range(0.985, 1.015), x.v); else if (x.f === 1) { b.hit(t, 0.0007, timber(r, 330, 16, 7), 0.55 * x.v); b.air(t, 0.02, 2100, 0.8, 0.4 * x.v, { att: 0.0002 }); } else bigDrum(b, t, f * 1.5, x.v * 0.7); }); },
  *heart(r, sr, n) { const o = yield* drums(r, sr, n, 0.6, (b, x, t) => { b.thump(t, x.f === 0 ? 47 : 58, 1.35, x.f === 0 ? 0.24 : 0.17, x.v, 0.007); b.air(t, 0.08, 170, 0.8, 0.5 * x.v, { kind: 'lp', att: 0.008 }); b.hit(t, 0.004, [{ f: 118, t: 0.09, g: 1 }, { f: 187, t: 0.06, g: 0.7 }], 0.4 * x.v); b.air(t, 0.03, 420, 0.9, 0.22 * x.v, { att: 0.004 }); }); return drive(o, 2.4); }, // saturation gives the chest overtones that small speakers can carry
  cymbals: (r, sr, n) => { const m = [1, 1.004, 1.51, 2.02, 2.33, 2.98, 3.41, 4.2].map((k, i) => ({ f: 2050 * k, t: 1.3 / (1 + i * 0.22), g: 1 / (1 + i * 0.25) })); return drums(r, sr, n, 1.3, (b, x, t) => { b.hit(t, 0.00012, x.f === 2 ? m.map((q) => ({ ...q, t: 0.05 })) : m, 0.3 * x.v, 1, 0.006); b.air(t, 0.008, 6000, 0.7, 0.25 * x.v, { att: 0.0002 }); }); },
  sistrum: (r, sr, n) => drums(r, sr, n, 0.3, (b, x, t) => { const k = 5 + Math.round(6 * x.v); for (let i = 0; i < k; i++) b.hit(t + 0.05 * r.next() ** 1.6, 0.0001, [1, 1.47, 2.09, 2.6].map((q) => ({ f: r.range(3000, 4300) * q, t: r.range(0.03, 0.09), g: r.range(0.3, 1) })), 0.16 * x.v * r.range(0.4, 1)); b.air(t, 0.035, 7000, 0.6, 0.12 * x.v, { att: 0.004 }); }),
  claps: (r, sr, n) => drums(r, sr, n, 0.25, (b, x, t) => { for (let i = 0; i < 7; i++) b.air(Math.max(0, t + r.gauss() * 0.009), r.range(0.012, 0.03), r.range(900, 2100), 1.3, 0.3 * x.v * r.range(0.4, 1), { att: 0.0003 }); }),
  shields: (r, sr, n) => drums(r, sr, n, 0.6, (b, x, t) => { for (let i = 0; i < 5; i++) { const q = Math.max(0, t + r.gauss() * 0.007); b.hit(q, 0.0006, plate(r, r.range(130, 210), 0.22), 0.15 * x.v); b.hit(q, 0.0008, timber(r, r.range(170, 280), 14), 0.3 * x.v); } b.thump(t, 76, 1.5, 0.12, 0.6 * x.v); b.air(t, 0.02, 1700, 0.7, 0.35 * x.v); if (x.f === 1) b.hit(t, 0.0002, blade(r, 50, 0.4, 640), 0.16 * x.v); }),
  men: (r, sr, n, c) => choir(r, sr, n, c, { men: 6, pitch: [0.25, 0.85], oct: 1, tense: 0.66, open: 0.7, dflt: 'aoao' }),
  men_low: (r, sr, n, c) => choir(r, sr, n, c, { men: 5, pitch: [0, 0.35], oct: 1, tense: 0.52, open: 0.25, dflt: 'oouo' }),
  women: (r, sr, n, c) => choir(r, sr, n, c, { men: 4, pitch: [0.1, 0.8], oct: 1, tense: 0.52, open: 0.4, female: true, dflt: 'aoea' }),
  *solo_f(r, sr, n, c) { const o = sec(span(n, 0.5), sr), w = who({ pitch: 0.35, rough: 0.1, seed: 4, female: true }); w.tract = 1.12; yield* sing(o, sr, n, r, w, vowels(c.say, 'aoiea'), { det: 1, lag: 0.01, tense: 0.6, air: 0.13, rough: 0.03, vib: 0.017, port: 0.17, sob: c.k ?? 0.2, open: 0.45 }, 1); return o; },
  *solo_m(r, sr, n, c) { const o = sec(span(n, 0.5), sr), w = who({ pitch: 0.5, rough: 0.2, seed: 9 }); yield* sing(o, sr, n, r, w, vowels(c.say, 'aoea'), { det: 1, lag: 0.01, tense: 0.68, air: 0.1, rough: 0.07, vib: 0.013, port: 0.14, sob: c.k ?? 0.15, open: 0.45 }, 1); return o; },
  gut, metal, horn,
  *shout(r, sr, n, c) { // a line of men barking on the beat
    const o = sec(span(n, 0.5), sr); for (let i = 0; i < 8; i++) { const w = who({ pitch: r.next(), rough: r.range(0.3, 0.8), seed: i }); for (const x of n) { const say = word(c.say ?? 'h a:', r.range(0.9, 1.1)), L = say.reduce((a, s) => a + s.d, 0) + 0.06, f = x.f * r.range(0.97, 1.03), a: Act = { len: L, say, f0: [0, f * 0.95, L * 0.3, f * 1.03, L, f * 0.72], amp: [0, 0.3, 0.03, x.v, L * 0.6, x.v * 0.85, L, 0], tense: [0, 0.86, L, 0.7], air: [0, 0.2, L, 0.3], rough: [0, 0.2, L, 0.55], open: 0.85 }; yield* uttering(o, sr, Math.max(0, x.t + r.gauss() * 0.012), w, a, seedOf(r), r.range(0.6, 1)); } yield; } return o;
  },
  *swell(r, sr, n) { // breath of a great space: air drawn in to a bar line
    const o = sec(span(n, 0.15), sr), nz = new Noise(seedOf(r)), a = new Svf(), b = new Svf(); for (const x of n) { const N = Math.round(x.d * sr), i0 = Math.round(x.t * sr); for (let i = 0; i < N && i0 + i < o.length; i++) { const u = i / N; if ((i & 31) === 0) { a.set(200 + 1900 * u * u, 0.8, sr); b.set(90 + 60 * u, 0.7, sr); } const w = nz.pink(); a.tick(w); b.tick(w); o[i0 + i] += x.v * u ** 3 * (a.bp + 1.4 * b.lo) * Math.min(1, (1 - u) * 40); } } return o;
  },
};
const cts = (c: number) => 2 ** (c / 1200);
/** Loudness each instrument is seated at before its clip gain, so that a score can think in musical dynamics. */
const SEAT: Partial<Record<Inst, number>> = { lyre: -20, kithara: -19, aulos: -22, drone_pipe: -25, frame: -19, wardrum: -17, heart: -20, cymbals: -27, sistrum: -29, claps: -24, shields: -21, men: -20, men_low: -22, women: -22, solo_f: -20, solo_m: -20, gut: -23, metal: -27, horn: -19, shout: -21, swell: -26 };
/** no more bandwidth than the player has */
const RATE: Partial<Record<Inst, number>> = { gut: 16000, wardrum: 16000, heart: 16000, men: 24000, men_low: 16000, women: 24000, solo_f: 24000, solo_m: 24000, shout: 24000, horn: 24000, swell: 24000 };
export const musicRate = (i: Inst) => RATE[i] ?? 32000;
/** Render a clip. The level follows the loudest note's velocity: soft phrases stay soft. */
export function* playClip(c: Clip, sr: number): Generator<void, F32, void> {
  const r = new Rng(c.seed), o = yield* PLAY[c.inst](r, sr, c.notes, c), v = c.notes.reduce((a, x) => Math.max(a, x.v), 0.05); yield; filt(o, sr, 'hp', c.inst === 'heart' || c.inst === 'wardrum' ? 26 : 45, 0.7);
  if (c.inst === 'solo_f' || c.inst === 'solo_m') { filt(o, sr, 'hishelf', 2600, 0.7, 4); filt(o, sr, 'loshelf', 230, 0.7, -2); } else if (c.inst === 'men' || c.inst === 'men_low') filt(o, sr, 'hishelf', 2200, 0.7, 5);
  scale(o, db((SEAT[c.inst] ?? -21) - loudness(o, sr, 0.12)) * v ** 1.2); const p = peak(o); if (p > 0.9) { scale(o, 1 / p); drive(o, 1.2); scale(o, 0.9); }
  // no dead air: the tail ends where nobody would hear it
  let n = o.length; const q = peak(o) * 4e-4; while (n > sr * 0.1 && Math.abs(o[n - 1]) < q) n--; const y = o.slice(0, n), e = Math.min(n, Math.round(0.04 * sr)); for (let i = 0; i < e; i++) y[n - 1 - i] *= i / e; return y;
}
