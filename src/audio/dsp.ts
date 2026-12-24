// Signal building blocks. Pure functions over Float32Array, so every sound can be rendered in a worker, on the main
// thread in slices, or in Node for inspection.
import { clamp, PI, Rng, TAU } from '../core/math.ts';

export type F32 = Float32Array;
/** Long renders yield now and then so that they can be spread over frames where no worker is available. */
export type Render = Generator<void, F32[], void>;

export const sec = (s: number, sr: number): F32 => new Float32Array(Math.max(1, Math.round(s * sr)));
export const db = (x: number) => 10 ** (x / 20);
export const cents = (c: number) => 2 ** (c / 1200);
/** Per-sample factor that loses 60 dB in t seconds. */
export const decay = (t: number, sr: number) => Math.exp(-6.907755 / (t * sr));
/** Value at t of a line through (t, v) pairs, eased between points. */
export function curve(p: readonly number[], t: number): number {
  const n = p.length;
  if (t <= p[0]) return p[1];
  for (let i = 2; i < n; i += 2) if (t < p[i]) { const k = (t - p[i - 2]) / (p[i] - p[i - 2]), s = k * k * (3 - 2 * k); return p[i - 1] + (p[i + 1] - p[i - 1]) * s; }
  return p[n - 1];
}

export class Noise {
  s: number; p0 = 0; p1 = 0; p2 = 0; br = 0;
  constructor(seed: number) { this.s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995) | 0 || 1; }
  white(): number { let s = this.s; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s = s; return s * 4.656612873077393e-10; }
  /** −3 dB per octave (Kellet) */
  pink(): number {
    const w = this.white();
    this.p0 = 0.99765 * this.p0 + w * 0.099046; this.p1 = 0.963 * this.p1 + w * 0.2965164; this.p2 = 0.57 * this.p2 + w * 1.0526913;
    return (this.p0 + this.p1 + this.p2 + w * 0.1848) * 0.24;
  }
  /** −6 dB per octave, leaky so it never wanders off */
  brown(): number { this.br = this.br * 0.996 + this.white() * 0.09; return this.br; }
}

/** State variable filter (Simper): stays well behaved while it is swept. Band output has unit gain at its centre. */
export class Svf {
  a = 0; b = 0; k = 1; a1 = 0; a2 = 0; a3 = 0; lo = 0; bp = 0; hi = 0;
  constructor(f = 1000, q = 0.707, sr = 48000) { this.set(f, q, sr); }
  set(f: number, q: number, sr: number): this {
    const g = Math.tan(PI * clamp(f, 4, sr * 0.47) / sr);
    this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
    return this;
  }
  tick(x: number): number {
    const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b;
    this.lo = v2; this.bp = v1 * this.k; this.hi = x - this.bp - v2;
    return v2;
  }
}

export type FiltKind = 'lp' | 'hp' | 'bp' | 'notch' | 'peak' | 'loshelf' | 'hishelf';
/** Cookbook biquad run in place. */
export function filt(o: F32, sr: number, kind: FiltKind, f: number, q = 0.707, gain = 0, from = 0, to = o.length): F32 {
  const w = TAU * clamp(f, 2, sr * 0.48) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (gain / 40), rA = 2 * Math.sqrt(A) * al;
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  switch (kind) {
    case 'lp': b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'hp': b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'notch': b0 = b2 = 1; b1 = -2 * c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
    case 'peak': b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break;
    case 'loshelf': b0 = A * (A + 1 - (A - 1) * c + rA); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - rA); a0 = A + 1 + (A - 1) * c + rA; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - rA; break;
    case 'hishelf': b0 = A * (A + 1 + (A - 1) * c + rA); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - rA); a0 = A + 1 - (A - 1) * c + rA; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - rA; break;
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let z1 = 0, z2 = 0;
  for (let i = from; i < to; i++) { const x = o[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; o[i] = y; }
  return o;
}

export interface Mode { f: number; t: number; g: number }
/** Drive a bank of decaying resonators with a contact force: the shape of the force decides how bright the blow is. */
export function modal(o: F32, sr: number, at: number, force: F32, modes: readonly Mode[], gain = 1) {
  const s0 = Math.max(0, Math.round(at * sr)), room = o.length - s0;
  for (const m of modes) {
    if (m.f > sr * 0.46 || m.g === 0) continue;
    const w = TAU * m.f / sr, r = decay(m.t, sr), c = 2 * r * Math.cos(w), d = r * r, b = Math.sin(w) * m.g * gain;
    const n = Math.min(room, force.length + Math.ceil(m.t * sr * 1.25)), nf = Math.min(n, force.length);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < nf; i++) { const y = b * force[i] + c * y1 - d * y2; y2 = y1; y1 = y; o[s0 + i] += y; }
    for (let i = nf; i < n; i++) { const y = c * y1 - d * y2; y2 = y1; y1 = y; o[s0 + i] += y; }
  }
}
/** Add one half-sine push of unit area and length tau to a force track. */
export function push(force: F32, sr: number, at: number, tau: number, g: number) {
  const n = Math.max(1, tau * sr), s0 = at * sr, i0 = Math.max(0, Math.ceil(s0)), i1 = Math.min(force.length, Math.ceil(s0 + n)), k = (g * PI) / (2 * n);
  if (n < 2) { if (i0 < force.length) force[i0] += g; return; }
  for (let i = i0; i < i1; i++) force[i] += k * Math.sin(PI * (i - s0 + 0.5) / (n + 0.5));
}

/** Add src into dst from sample position `at`, optionally replayed at another rate (cubic). */
export function mix(dst: F32, src: F32, at: number, gain: number, rate = 1) {
  const s0 = Math.round(at);
  if (rate === 1) { const a = Math.max(0, -s0), n = Math.min(src.length, dst.length - s0); for (let i = a; i < n; i++) dst[s0 + i] += src[i] * gain; return; }
  const n = Math.min(Math.floor((src.length - 3) / rate), dst.length - s0);
  for (let i = Math.max(0, -s0); i < n; i++) {
    const p = i * rate + 1, j = p | 0, f = p - j, a = src[j - 1], b = src[j], c = src[j + 1], d = src[j + 2];
    dst[s0 + i] += gain * (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))));
  }
}
/** Same, wrapping round the end of a loop. */
export function mixWrap(dst: F32, src: F32, at: number, gain: number, rate = 1) {
  const L = dst.length, n = Math.floor((src.length - 3) / rate); let j0 = ((Math.round(at) % L) + L) % L;
  for (let i = 0; i < n; i++) { const p = i * rate, j = p | 0, f = p - j; dst[j0] += gain * (src[j] + (src[j + 1] - src[j]) * f); if (++j0 === L) j0 = 0; }
}
/** Fold the last xf seconds over the head so the buffer loops without a seam (equal power: for noise-like beds). */
export function loopable(x: F32, sr: number, xf: number): F32 {
  const m = Math.round(xf * sr), n = x.length - m, o = x.slice(0, n);
  for (let i = 0; i < m; i++) { const k = (i + 0.5) / m * PI / 2; o[i] = x[i] * Math.sin(k) + x[n + i] * Math.cos(k); }
  return o;
}

export function fade(o: F32, sr: number, tin: number, tout: number): F32 {
  const a = Math.min(o.length, Math.round(tin * sr)), b = Math.min(o.length, Math.round(tout * sr)), n = o.length;
  for (let i = 0; i < a; i++) o[i] *= 0.5 - 0.5 * Math.cos(PI * i / a);
  for (let i = 0; i < b; i++) o[n - 1 - i] *= 0.5 - 0.5 * Math.cos(PI * i / b);
  return o;
}
export function scale(o: F32, g: number): F32 { for (let i = 0; i < o.length; i++) o[i] *= g; return o; }
export function peak(o: F32): number { let p = 0; for (let i = 0; i < o.length; i++) { const a = o[i] < 0 ? -o[i] : o[i]; if (a > p) p = a; } return p; }
/** Soft saturation: thickens a blow and shaves its crest. Unity gain for small signals is lost on purpose, use after scaling to about ±1. */
export function drive(o: F32, k: number): F32 { const m = 1 / Math.tanh(k); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) * m; return o; }

/** Loudest 50 ms after rough ear weighting, in dB: what sits every variation of a family at one level. */
export function loudness(x: F32, sr: number, win = 0.05): number {
  const a = 1 - Math.exp(-TAU * 130 / sr), b = 1 - Math.exp(-TAU * 1600 / sr), w = Math.max(1, Math.round(win * sr)), k = 1 / w;
  let l1 = 0, l2 = 0, sum = 0, best = 0; const q = new Float32Array(w); let j = 0;
  for (let i = 0; i < x.length; i++) {
    l1 += a * (x[i] - l1); const h = x[i] - l1; l2 += b * (h - l2);
    const y = h + 0.55 * (h - l2), e = y * y; sum += e - q[j]; q[j] = e; if (++j === w) j = 0;
    if (sum > best) best = sum;
  }
  return 10 * Math.log10(best * k + 1e-20);
}
/** Finish a one-shot: no DC, no clicks, no dead tail, at `target` dB loudness with peaks held under `ceil`. */
export function* finishing(o: F32, sr: number, target: number, ceil = 0.94, tin = 0.0004, tail = 0.012): Generator<void, F32, void> {
  filt(o, sr, 'hp', 22, 0.6); if (o.length > 60000) yield;
  const p = peak(o) || 1, floor = p * 0.0011; let e = o.length - 1;
  while (e > 256 && Math.abs(o[e]) < floor) e--;
  const n = Math.min(o.length, e + Math.round(tail * sr)); if (n < o.length) o = o.slice(0, n);
  const l = loudness(o, sr); if (n > 60000) yield; scale(o, db(target - l));
  if (peak(o) > ceil) { // round the tallest crests instead of turning the whole sound down
    const t = ceil * 0.6; for (let i = 0; i < o.length; i++) { const x = o[i], a = Math.abs(x); if (a > t) o[i] = Math.sign(x) * (t + (ceil - t) * Math.tanh((a - t) / (ceil - t))); }
  }
  return fade(o, sr, tin, tail);
}
/** Run a stepwise render to its end at once. */
export function whole<T>(g: Generator<void, T, void>): T { let q; do q = g.next(); while (!q.done); return q.value; }
export const finish = (o: F32, sr: number, target: number, ceil = 0.94, tin = 0.0004, tail = 0.012): F32 => whole(finishing(o, sr, target, ceil, tin, tail));

/** A workbench for one struck, scraped or splashed sound: every tool adds into `o`. Times in seconds, pitches in Hz. */
export class Bench {
  o: F32; sr: number; r: Rng; n: Noise;
  constructor(len: number, sr: number, seed: number) { this.o = sec(len, sr); this.sr = sr; this.r = new Rng(seed); this.n = new Noise(seed ^ 0x3c6ef372); }

  /** Low body of a blow: a soft membrane that sags in pitch as it dies. `sag` 1.5 starts a fifth high. */
  thump(at: number, f: number, sag: number, t60: number, g: number, att = 0.002) {
    const { o, sr } = this, i0 = Math.round(at * sr), n = Math.min(o.length - i0, Math.ceil(t60 * 1.2 * sr)), d = decay(t60, sr), ds = Math.exp(-1 / (0.022 * sr)), na = Math.max(1, att * sr);
    let ph = this.r.range(-0.15, 0.15), e = g, s = sag - 1, ph2 = 0; const r2 = this.r.range(1.52, 1.68), d2 = decay(t60 * 0.55, sr); let e2 = g * 0.35;
    for (let i = 0; i < n; i++) {
      const w = TAU * f * (1 + s) / sr; ph += w; ph2 += w * r2; s *= ds; e *= d; e2 *= d2;
      const a = i < na ? 0.5 - 0.5 * Math.cos(PI * i / na) : 1;
      o[i0 + i] += a * (e * Math.sin(ph) + e2 * Math.sin(ph2));
    }
  }
  /** Filtered noise: quick swell over `att`, then −60 dB after `t60`. The centre may glide to f1 with the decay. */
  air(at: number, t60: number, f: number, q: number, g: number, p: { f1?: number; att?: number; kind?: 'bp' | 'lp' | 'hp'; hold?: number; pink?: boolean } = {}) {
    const { o, sr, n } = this, i0 = Math.round(at * sr), att = Math.max(1, (p.att ?? 0.0006) * sr), hold = (p.hold ?? 0) * sr, N = Math.min(o.length - i0, Math.ceil(att + hold + t60 * 1.15 * sr)), d = decay(t60, sr), k = p.kind ?? 'bp', f1 = p.f1 ?? f, s = new Svf(f, q, sr);
    const comp = g * (k === 'bp' ? Math.sqrt(Math.min(40, sr / (2.6 * f / q + 300))) * 0.6 : 1); let e = 1;
    for (let i = 0; i < N; i++) {
      if (f1 !== f && (i & 15) === 0) s.set(f1 + (f - f1) * (i < att + hold ? 1 : Math.sqrt(e)), q, sr);
      s.tick(p.pink ? n.pink() * 2 : n.white());
      const a = i < att ? (i / att) * (2 - i / att) : i < att + hold ? 1 : (e *= d);
      o[i0 + i] += comp * a * (k === 'bp' ? s.bp : k === 'lp' ? s.lo : s.hi);
    }
  }
  /** Strike a set of modes with a push of `tau` seconds, optionally bouncing. */
  hit(at: number, tau: number, modes: readonly Mode[], g: number, bounce = 0, gap = 0.012, scrape = 0, slen = 0.03) {
    const { sr, r, n } = this, L = tau + 0.002 + bounce * gap * 2 + (scrape ? slen : 0), f = sec(L, sr);
    push(f, sr, 0, tau, 1);
    let t = 0, a = 1; for (let i = 0; i < bounce; i++) { t += gap * r.range(0.35, 1.5) * (1 - i / (bounce + 2)); a *= r.range(0.35, 0.8); push(f, sr, t, tau * r.range(0.8, 1.6), a * (r.next() < 0.5 ? -1 : 1)); }
    // `scrape` is the blade dragging on after the blow, as a share of the blow's own momentum
    if (scrape) { const m = Math.min(f.length, Math.round(slen * sr)), k = scrape * 4.5 / Math.sqrt(m); let gr = 0; for (let i = 0; i < m; i++) { const u = i / m; if ((i & 31) === 0) gr = r.next() ** 2; f[i] += n.white() * k * gr * (1 - u) * Math.min(1, u * 12); } }
    modal(this.o, sr, at, f, modes, g);
  }
  /** Scatter of tiny resonant ticks (grit, splinters, scale armour), thinning out over `len`. */
  grit(at: number, len: number, count: number, lo: number, hi: number, t60: number, g: number, skew = 1.8) {
    const { sr, r } = this, one = new Float32Array(1); one[0] = 1;
    for (let i = 0; i < count; i++) { const f = lo * (hi / lo) ** r.next(), u = r.next() ** skew; modal(this.o, sr, at + u * len, one, [{ f, t: t60 * r.range(0.5, 1.5), g: g * (0.15 + r.next() ** 3) * (1 - 0.6 * u) * r.sign() }]); }
  }
  /** Minnaert bubbles: each rings and rises as it nears the surface. Water is thin, blood and mud are `thick`. */
  bubbles(at: number, len: number, count: number, lo: number, hi: number, g: number, rise = 0.1, skew = 1.4, thick = 1.3) {
    const { o, sr, r } = this;
    for (let i = 0; i < count; i++) {
      const f = lo * (hi / lo) ** (r.next() ** 1.3), rad = 3.26 / f, d = thick * (0.13 / rad + 0.0072 * rad ** -1.5) * r.range(0.8, 1.5), N = Math.min(o.length, Math.ceil(5.5 / d * sr)), i0 = Math.round((at + r.next() ** skew * len) * sr), a = g * r.range(0.2, 1) * Math.sqrt(lo / f), xi = r.next() < 0.4 ? rise * d * r.range(0.3, 1.4) : 0, k = Math.exp(-d / sr); let ph = 0, e = a;
      for (let j = 0; j < N && i0 + j < o.length; j++) { ph += TAU * f * (1 + xi * j / sr) / sr; e *= k; o[i0 + j] += e * Math.sin(ph) * (j < 24 ? j / 24 : 1); }
    }
  }
  /** Stick-slip friction (wood, leather, rope): slips come faster or slower along `rate`, each knocks the modes. */
  creak(at: number, len: number, rate: readonly number[], modes: readonly Mode[], g: number, env: readonly number[], jitter = 0.25) {
    const { sr, r } = this, f = sec(len + 0.01, sr); let t = 0;
    while (t < len) { const u = t / len, a = curve(env, u); push(f, sr, t, r.range(0.0003, 0.0011), a * r.range(0.5, 1) * (r.next() < 0.15 ? 0.2 : 1)); t += (1 / curve(rate, u)) * (1 + (r.next() - 0.5) * 2 * jitter); }
    modal(this.o, sr, at, f, modes, g);
  }
  /** Blade or shaft through air: formant-like bands of noise whose centre and strength ride on the speed of the arc. */
  whoosh(at: number, len: number, f: number, q: number, g: number, peakAt = 0.5, sharp = 2.6, body = 0.3) {
    const { o, sr, n, r } = this, i0 = Math.round(at * sr), N = Math.min(o.length - i0, Math.round(len * sr)), A = new Svf(), A2 = new Svf(), B = new Svf(), B2 = new Svf(), C = new Svf(), L = new Svf(), L2 = new Svf();
    const r2 = r.range(1.9, 2.25), r3 = r.range(3.3, 4.1), fl = r.range(17, 34), fp = r.range(0, 6), norm = Math.sqrt(sr / (2.6 * f / q + 300)) * 0.8; let v = 0, amp = 0, w = 1;
    for (let i = 0; i < N; i++) {
      if ((i & 15) === 0) {
        const u = i / N, x = u < peakAt ? u / peakAt : (1 - u) / (1 - peakAt), s = Math.sin(PI / 2 * x); v = s * s * (0.35 + 0.65 * s);
        w += (r.range(0.7, 1.3) - w) * 0.1; amp = norm * v ** sharp * w * (1 + 0.16 * Math.sin(TAU * fl * i / sr + fp));
        const fc = f * (0.28 + 0.72 * v); A.set(fc, q, sr); A2.set(fc * 1.05, q, sr); B.set(fc * r2, q, sr); B2.set(fc * r2, q, sr); C.set(fc * r3, q * 0.6, sr); L.set(fc * 0.36, 1, sr); L2.set(fc * 0.36, 1, sr);
      }
      const x = n.white(); A.tick(x); A2.tick(A.bp); B.tick(x); B2.tick(B.bp); C.tick(x); L.tick(x); L2.tick(L.bp);
      o[i0 + i] += g * amp * (A2.bp + 0.34 * B2.bp * v + 0.1 * C.bp * v * v + body * L2.bp);
    }
  }
}
