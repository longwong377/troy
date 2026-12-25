// Human voices. A glottal pulse that is never twice the same, breath that leaks while the folds are open, false folds
// that growl, and a throat whose formants travel between real vowels. Cries are built from phonemes: the men shout Greek.
import { clamp, lerp, PI, Rng, sat, TAU } from '../core/math.ts';
import { Bench, curve, decay, drive, filt, fade, mix, Noise, peak, scale, sec, Svf, type F32, finishing, whole } from './dsp.ts';
import type { Cry, Voice } from './api.ts';

// ------------------------------------------------------------------------------------------
// Glottis: Liljencrants–Fant flow derivative, tabulated over Fant's Rd (0.3 pressed shout … 2.7 sigh)
// ------------------------------------------------------------------------------------------
const TN = 1024, RD0 = 0.3, RD1 = 2.7, RDN = 13; let GL: F32[] | null = null; const OPEN = new Float32Array(RDN);
function glottis(): F32[] {
  if (GL) return GL; GL = [];
  for (let j = 0; j < RDN; j++) {
    const Rd = lerp(RD0, RD1, j / (RDN - 1)), Ra = -0.01 + 0.048 * Rd, Rk = 0.224 + 0.118 * Rd, Rg = (Rk / 4) * (0.5 + 1.2 * Rk) / (0.11 * Rd - Ra * (0.5 + 1.2 * Rk)), Tp = 1 / (2 * Rg), Te = Tp * (1 + Rk);
    const eps = 1 / Ra, shift = Math.exp(-eps * (1 - Te)), dl = 1 - shift, rhs = ((shift - 1) / eps + (1 - Te) * shift) / dl, up = (Te - Tp) / 2 - rhs, om = PI / Tp, s = Math.sin(om * Te), al = Math.log(-PI * s * up / (Tp * 2)) / (Tp / 2 - Te), E0 = -1 / (s * Math.exp(al * Te)), t = new Float32Array(TN + 1);
    for (let i = 0; i <= TN; i++) { const x = i / TN; t[i] = x > Te ? (-Math.exp(-eps * (x - Te)) + shift) / dl : E0 * Math.exp(al * x) * Math.sin(om * x); }
    OPEN[j] = Te; GL.push(t);
  }
  return GL;
}

// ------------------------------------------------------------------------------------------
// Sounds of speech: formants of a grown man, voicing, breath, hiss
// ------------------------------------------------------------------------------------------
interface Ph { F: readonly [number, number, number, number]; /** voicing */ v: number; /** breath */ h: number; /** hiss level, centre, width */ s?: number; sf?: number; sq?: number; /** seconds */ d: number; /** how fast the mouth gets there */ tau: number; nas?: number; trill?: number }
const V = (a: number, b: number, c: number, d: number, dur = 0.16): Ph => ({ F: [a, b, c, d], v: 1, h: 0, d: dur, tau: 0.02 });
const PH: Record<string, Ph> = {
  a: V(790, 1230, 2560, 3500), A: V(720, 1080, 2480, 3450), E: V(590, 1760, 2520, 3500), e: V(430, 1980, 2580, 3550), i: V(300, 2230, 2950, 3600), o: V(480, 860, 2480, 3350), O: V(620, 960, 2480, 3400), u: V(340, 800, 2350, 3300), y: V(310, 1680, 2200, 3300), '@': V(520, 1420, 2480, 3450), '^': V(650, 1210, 2450, 3450),
  /** '^' with the voice left out: panting */ '~': { ...V(650, 1210, 2450, 3450), v: 0 },
  h: { F: [600, 1350, 2500, 3500], v: 0.08, h: 1, d: 0.07, tau: 0.03 }, '?': { F: [600, 1300, 2500, 3500], v: 0, h: 0, d: 0.03, tau: 0.03 },
  m: { F: [265, 1050, 2150, 3200], v: 0.55, h: 0, d: 0.075, tau: 0.012, nas: 1 }, n: { F: [275, 1520, 2450, 3300], v: 0.55, h: 0, d: 0.065, tau: 0.012, nas: 1 }, N: { F: [285, 1950, 2500, 3300], v: 0.5, h: 0, d: 0.08, tau: 0.014, nas: 1 },
  l: { F: [370, 1180, 2700, 3400], v: 0.62, h: 0, d: 0.06, tau: 0.012 }, r: { F: [440, 1320, 1950, 3200], v: 0.72, h: 0.05, d: 0.085, tau: 0.014, trill: 27 }, j: { F: [300, 2200, 2900, 3500], v: 0.8, h: 0, d: 0.05, tau: 0.02 }, w: { F: [320, 720, 2200, 3200], v: 0.8, h: 0, d: 0.05, tau: 0.02 },
  s: { F: [350, 1600, 2600, 3600], v: 0, h: 0.1, s: 0.5, sf: 6200, sq: 1.4, d: 0.095, tau: 0.012 }, f: { F: [350, 1000, 2300, 3300], v: 0, h: 0.15, s: 0.16, sf: 5200, sq: 0.5, d: 0.08, tau: 0.012 }, x: { F: [500, 1300, 2400, 3400], v: 0, h: 0.5, s: 0.35, sf: 1500, sq: 1.6, d: 0.08, tau: 0.014 },
};
/** Stops: a held closure, then the burst; the formants start from where the tongue or lips let go. */
const STOP: Record<string, { F: readonly [number, number, number, number]; v: number; sf: number; sq: number; s: number }> = {
  p: { F: [260, 780, 2200, 3200], v: 0, sf: 900, sq: 0.7, s: 0.45 }, t: { F: [260, 1720, 2620, 3500], v: 0, sf: 4200, sq: 1.1, s: 0.6 }, k: { F: [270, 1700, 2300, 3300], v: 0, sf: 1900, sq: 1.8, s: 0.7 },
  b: { F: [250, 780, 2200, 3200], v: 0.22, sf: 700, sq: 0.7, s: 0.3 }, d: { F: [250, 1680, 2600, 3500], v: 0.22, sf: 3600, sq: 1, s: 0.35 }, g: { F: [260, 1600, 2250, 3300], v: 0.22, sf: 1600, sq: 1.6, s: 0.4 },
};

export interface Who { /** Hz of quiet speech */ f0: number; /** size of the throat: 1 = average man, less = bigger */ tract: number; rough: number; /** how far a shout climbs above speech */ lift: number }
export const who = (v: Voice): Who => { const p = sat(v.pitch); return v.female ? { f0: lerp(172, 255, p), tract: lerp(1.11, 1.2, p), rough: v.rough, lift: 0.62 } : { f0: lerp(82, 152, p), tract: lerp(0.9, 1.06, p), rough: v.rough, lift: lerp(1.1, 0.88, p) }; };
const shout = (r: Rng, w: Who, a: number, b: number) => w.f0 * (1 + (r.range(a, b) - 1) * w.lift);

/** What the body does over the length of a cry. Every track is (seconds, value) pairs. */
export interface Act {
  len: number; say: readonly { p: string; d: number }[];
  /** Hz */ f0: readonly number[]; /** push of the lungs */ amp: readonly number[]; /** 0 sigh … 1 pressed */ tense: readonly number[]; /** leaking breath */ air: readonly number[]; /** growl and broken pulses */ rough: readonly number[];
  /** jaw wider than speech: shouting raises F1 */ open?: number; vib?: readonly number[]; vibHz?: number; jitter?: number; nasal?: number; chest?: number;
}
const NF = 11, SPACE = 1080;
/** Perform an act into `o` from `at` seconds. */
export function utter(o: F32, sr: number, at: number, w: Who, a: Act, seed: number, gain = 1) { const g = uttering(o, sr, at, w, a, seed, gain); while (!g.next().done); }
/** The same, pausing every few milliseconds of work: long sung lines need not hold up a frame. */
export function* uttering(o: F32, sr: number, at: number, w: Who, a: Act, seed: number, gain = 1): Generator<void, void, void> {
  const tab = glottis(), r = new Rng(seed), n = new Noise(seed ^ 0x51ab3d), i0 = Math.round(at * sr), N = Math.min(o.length - i0, Math.round(a.len * sr)), CT = 32, dt = CT / sr;
  // lay the phonemes out in time
  const seg: { p: Ph; t: number; e: number }[] = []; let t = 0;
  for (const s of a.say) {
    const st = STOP[s.p]; if (st) { const c = s.d * 0.7; seg.push({ p: { F: st.F, v: st.v, h: 0, d: c, tau: 0.007 }, t, e: t + c }); t += c; seg.push({ p: { F: st.F, v: st.v, h: 0.25, s: st.s, sf: st.sf, sq: st.sq, d: s.d * 0.3, tau: 0.004 }, t, e: t + s.d * 0.3 }); t += s.d * 0.3; }
    else { seg.push({ p: PH[s.p], t, e: t + s.d }); t += s.d; }
  }
  const F = new Float64Array(NF), Bw = new Float64Array(NF), A = new Float64Array(NF), B = new Float64Array(NF), C = new Float64Array(NF), y1 = new Float64Array(NF), y2 = new Float64Array(NF), cur = Float64Array.from([...seg[0].p.F, seg[0].p.v, seg[0].p.h, 0, seg[0].p.nas ?? 0]);
  const open = a.open ?? 0, tr = w.tract, jit0 = a.jitter ?? 0.009, chest = a.chest ?? 0.5; const hp = [r.range(0.95, 1.05), r.range(0.95, 1.05), r.range(0.96, 1.04), r.range(0.95, 1.06)];
  let ph = r.next(), inc = 0, cyc = 0, cAmp = 1, cRd = 0, si = 0, k0 = 0, ca = 0, cb = 0, brk = 0, wander = 0, growl = r.next(), gInc = 0, sub = 0, ro = 0, g0 = 0, g1 = 0, h0 = 0, h1 = 0, s0 = 0, s1 = 0, te = 0.5, open1 = 0, fa = 0, fb = 0, fg1 = 0, fg2 = 0, fg3 = 0, fk = 1, cl = 0, hl = 0, tz = 0, Dm = 1;
  const fbz = { a: 0, b: 0 }, p1 = r.range(0, 6), p2 = r.range(0, 6), p3 = r.range(0, 6), w1 = r.range(2.1, 3.4), w2 = r.range(3.8, 6.1), w3 = r.range(2.6, 4.7), w4 = r.range(6.5, 9), clp = 1 - Math.exp(-TAU * 260 / sr);
  const cycle = (f: number, tn: number, rg: number) => { // each closing of the folds is its own event
    cyc++; const j = jit0 * (0.55 + 3.6 * rg); sub = rg * rg * 0.75 * (0.6 + 0.4 * Math.sin(cyc * 0.37)); cAmp = clamp(1 + r.gauss() * (0.035 + 0.17 * rg) - (cyc & 1 ? sub : 0), 0.05, 1.7);
    const rd = clamp(lerp(2.6, 0.32, tn) + r.gauss() * (0.018 + 0.15 * rg), RD0, RD1 - 1e-3); cRd = (rd - RD0) / (RD1 - RD0) * (RDN - 1); const q = cRd | 0; te = OPEN[q];
    inc = f * (1 + clamp(r.gauss(), -2.5, 2.5) * j + (cyc & 1 ? sub : -sub) * 0.05) / sr;
  };
  let f0 = curve(a.f0, 0); cycle(f0, curve(a.tense, 0), 0);
  for (let i = 0; i < N; i++) {
    if (i % CT === 0) {
      const T = i / sr; while (si < seg.length - 1 && T >= seg[si].e) si++;
      const s = seg[si], p = s.p, last = T >= s.e, kf = 1 - Math.exp(-dt / Math.max(p.tau, 0.004)), kv = 1 - Math.exp(-dt / Math.min(0.011, p.tau)); for (let k = 0; k < 4; k++) cur[k] += (p.F[k] - cur[k]) * kf;
      let v = p.v; if (p.trill) v *= 0.55 + 0.45 * Math.cos(TAU * p.trill * (T - s.t)); cur[4] += (v - cur[4]) * kv; cur[5] += (p.h - cur[5]) * kv; cur[6] += ((last ? 0 : p.s ?? 0) - cur[6]) * (p.s ? 0.5 : 0.2); cur[7] += ((p.nas ?? 0) + (a.nasal ?? 0) - cur[7]) * kv;
      if (p.sf && fa !== p.sf) { fa = p.sf; fb = p.sq ?? 1; const g = Math.tan(PI * Math.min(fa * tr, sr * 0.45) / sr); fk = 1 / fb; fg1 = 1 / (1 + g * (g + fk)); fg2 = g * fg1; fg3 = g * fg2; }
      const amp = curve(a.amp, T) * (1 + 0.09 * Math.sin(TAU * w2 * T + p1) + 0.07 * Math.sin(TAU * w4 * T + p3)), op = open * Math.sqrt(sat(amp)), tn = curve(a.tense, T), air = curve(a.air, T); ro = sat(curve(a.rough, T)); wander += (r.gauss() * 0.02 - wander) * 0.02;
      f0 = curve(a.f0, T) * (1 + wander + 0.006 * Math.sin(TAU * 5.1 * T + p1) + 0.005 * Math.sin(TAU * 8.3 * T + p2)); if (a.vib) f0 *= 1 + curve(a.vib, T) * Math.sin(TAU * (a.vibHz ?? 5.4) * T + p3);
      gInc = clamp(f0 * 0.31, 38, 92) / sr;
      // mouth: a shout opens the jaw, a high note drags F1 above itself
      const q1 = Math.sin(TAU * w1 * T + p2), q2 = Math.sin(TAU * w3 * T + p1), f1 = Math.max(cur[0] * tr * hp[0] * (0.95 + op * (cur[4] > 0.7 ? 0.3 : 0.08) + 0.035 * q1), f0 * 1.04), nas = cur[7];
      F[0] = f1; F[1] = Math.max(cur[1] * tr * hp[1] * (1 + op * 0.06 + 0.03 * q2), f1 + 230); F[2] = cur[2] * tr * hp[2] * (1 + 0.02 * q1); F[3] = cur[3] * tr * hp[3] * (1 - 0.015 * q2); for (let k = 4; k < NF; k++) F[k] = (4450 + (k - 4) * SPACE) * tr * (0.985 + 0.03 * hp[k & 3] - 0.015);
      Bw[0] = 66 + 150 * op + 55 * nas + f1 * 0.03; Bw[1] = 88 + 130 * op + 130 * nas; Bw[2] = 125 + 20 * op + 150 * nas; Bw[3] = 180 + 200 * nas; for (let k = 4; k < NF; k++) Bw[k] = 300 + (k - 4) * 90;
      for (let k = 0; k < NF; k++) { if (F[k] > sr * 0.47) { A[k] = 1; B[k] = C[k] = 0; continue; } const e = Math.exp(-PI * Bw[k] / sr); C[k] = -e * e; B[k] = 2 * e * Math.cos(TAU * F[k] / sr); A[k] = 1 - B[k] - C[k]; }
      Dm = Math.exp(-PI * 170 * (0.5 + open) / sr); g0 = g1; g1 = amp * cur[4] * gain; h0 = h1; h1 = amp * (air + cur[5] * 0.75) * gain; s0 = s1; s1 = cur[6] * Math.sqrt(amp) * gain; k0 = tn; if (i === 0) { g0 = 0; h0 = 0; s0 = 0; }
    }
    ph += inc; if (ph >= 1) { ph -= 1; if (ph > 1) ph = 0; cycle(f0, k0, ro); }
    const u = (i % CT) / CT, q = cRd | 0, x = ph * TN, xi = x | 0, xf = x - xi, T0 = tab[q], T1 = tab[q + 1], m = cRd - q; ca = T0[xi] + (T0[xi + 1] - T0[xi]) * xf; cb = T1[xi] + (T1[xi + 1] - T1[xi]) * xf;
    let gl = (ca + (cb - ca) * m) * cAmp; growl += gInc * (1 + n.s * 4.6e-11); if (growl > 1) growl--;
    if (ro > 0.02) { const z = 0.5 - 0.5 * Math.cos(TAU * growl); gl *= 1 - ro * 0.72 * z * z; }
    open1 = ph < te ? 0.5 - 0.5 * Math.cos(TAU * ph / te) : 0; const wn = n.white();
    hl += 0.42 * (wn - hl); const nz = (wn * 0.6 + hl * 0.6) * (h0 + (h1 - h0) * u) * (0.26 + 0.74 * open1 + 0.35 * ro * r1(n));
    let v = gl * (g0 + (g1 - g0) * u) + nz * 0.42; const src = v; cl += clp * (src - cl);
    for (let k = 0; k < NF; k++) { const y = A[k] * v + B[k] * y1[k] + C[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; v = y; }
    if (open1 > 0.35) { y1[0] *= Dm; y2[0] *= Dm; } // open folds leak F1 into the chest
    const sv = s0 + (s1 - s0) * u; if (sv > 1e-4) { const v3 = wn - fbz.b, b1 = fg1 * fbz.a + fg2 * v3, b2 = fbz.b + fg2 * fbz.a + fg3 * v3; fbz.a = 2 * b1 - fbz.a; fbz.b = 2 * b2 - fbz.b; tz = b1 * fk * sv; } else tz = 0;
    o[i0 + i] += v + cl * chest * 0.35 + tz * 1.1; if ((i & 16383) === 16383) yield;
  }
}
const r1 = (n: Noise) => (n.s & 255) / 255;

// ------------------------------------------------------------------------------------------
// Cries
// ------------------------------------------------------------------------------------------
/** "a l a l a:" → phonemes; a colon or two holds the sound. `k` stretches the whole word. */
export function word(s: string, k = 1): { p: string; d: number }[] {
  return s.trim().split(/\s+/).map((c) => { const p = c[0], hold = c.length - 1, d = STOP[p] ? 0.07 : PH[p].d; return { p, d: d * (1 + hold * 1.1) * (PH[p]?.v === 1 ? k : lerp(1, k, 0.4)) }; });
}
const total = (s: readonly { d: number }[]) => s.reduce((a, x) => a + x.d, 0);
type Plan = (r: Rng, w: Who) => { act: Act; after?: (b: F32, sr: number, r: Rng) => void };
const last = (a: number[], t: number) => a.map((x, i) => (i & 1 ? x : x * t));

const PLANS: Record<Cry, Plan> = {
  effort(r, w) {
    const say = word(r.pick(['h ^: h', 'h a h', '? ^: h', 'h E: h', '? O h', 'h y p h', 'n ^: h', 'h a: h', 'N ^ h', 'm ^: h', 'r a h', '? E h', 'h ^ ^: h', 'j a h']), r.range(0.7, 1.05)), L = total(say) + 0.1, f = shout(r, w, 1.45, 2.05), pk = r.range(0.12, 0.3);
    return { act: { len: L, say, f0: last([0, f * 0.86, pk, f, 0.6, f * 0.86, 1, f * 0.62], L), amp: last([0, 0.1, 0.06, 1, 0.35, 0.95, 0.62, 0.5, 1, 0], L), tense: last([0, 0.6, 0.12, 0.9, 0.5, 0.82, 0.8, 0.45, 1, 0.2], L), air: last([0, 0.55, 0.15, 0.12, 0.5, 0.2, 0.75, 0.55, 1, 0.25], L), rough: last([0, 0.2, 0.2, 0.25 + w.rough * 0.5, 0.7, 0.2 + w.rough * 0.4, 1, 0.5], L), open: 0.5 } };
  },
  hurt(r, w) {
    const say = word(r.pick(['? a: h', '? a:: h', '? ^: h', 'a: i', 'h a: @ h', '? O: h', 'a: h', 'E: a h', 'N a: h', '? a h', '? ^ h', 's a: h', 'a: u h', 'N: h', 'm a:: h', '? E: i h', 'o: u h', 'a: ^ a: h']), r.range(0.75, 1.3)), L = total(say) + 0.14, f = shout(r, w, 2.1, 3.1), pk = r.range(0.14, 0.34), crack = r.chance(0.35) ? r.range(1.2, 1.5) : 1;
    return { act: { len: L, say, f0: last([0, f * 0.74, pk * 0.5, f * 0.96, pk, f * crack, pk + 0.08, f, 0.7, f * 0.8, 1, f * 0.46], L), amp: last([0, 0.15, 0.05, 1, 0.4, 0.9, 0.7, 0.55, 1, 0], L), tense: last([0, 0.8, 0.1, 0.96, 0.5, 0.88, 0.8, 0.5, 1, 0.15], L), air: last([0, 0.2, 0.2, 0.12, 0.55, 0.2, 0.8, 0.5, 1, 0.3], L), rough: last([0, 0.45, 0.15, 0.08 + w.rough * 0.38, 0.5, 0.14 + w.rough * 0.45, 1, 0.7], L), open: 0.95, jitter: 0.014 } };
  },
  death(r, w) {
    const say = word(r.pick(['? a:: O: @: h', 'a:: ^: @: h', 'h a:: O: ^ h', 'a:: i: @: h', 'O:: a: @: m', 'E: a:: O @: h', 'o i m o: i @: h', '? a: k', 'a::: a: @:: h', 'h ^: h a:: @: h', 'N a:: ^: @: h', 'a: O: ^: m:: h', 'E:: a: @ h ^: h']), r.range(1.1, 1.75)), L = total(say) + 0.35, f = shout(r, w, 2.3, 3.3), pk = r.range(0.07, 0.16);
    return { act: { len: L, say, f0: last([0, f * 0.7, pk, f, pk + 0.12, f * r.range(0.9, 1.06), 0.5, f * 0.7, 0.75, f * 0.42, 1, f * 0.27], L), amp: last([0, 0.1, 0.03, 1, 0.3, 0.86, 0.6, 0.45, 0.82, 0.2, 1, 0], L), tense: last([0, 0.8, 0.06, 0.95, 0.35, 0.86, 0.65, 0.5, 1, 0.1], L), air: last([0, 0.2, 0.2, 0.14, 0.5, 0.3, 0.75, 0.65, 1, 0.35], L), rough: last([0, 0.4, 0.1, 0.2 + w.rough * 0.4, 0.45, 0.45, 0.8, 0.85, 1, 1], L), open: 0.9, jitter: 0.02 } };
  },
  choke(r, w) {
    const say = word(r.pick(['k @: k ^: h', '? ^: h @: h', 'k E: h ^: k @ h', '@: k @: h']), r.range(1.1, 1.6)), L = total(say) + 0.3, f = shout(r, w, 0.75, 1.15);
    return { act: { len: L, say, f0: last([0, f, 0.2, f * 1.5, 0.45, f * 0.8, 0.7, f * 1.1, 1, f * 0.5], L), amp: last([0, 0.2, 0.08, 0.8, 0.28, 0.35, 0.4, 0.75, 0.6, 0.25, 0.72, 0.5, 1, 0], L), tense: last([0, 0.9, 0.5, 0.95, 1, 0.5], L), air: last([0, 0.3, 0.4, 0.45, 1, 0.5], L), rough: last([0, 0.95, 1, 1], L), open: 0.15, jitter: 0.07 },
      after: (o, sr, q) => { const b = new Bench(o.length / sr, sr, q.int(1, 1e9)); for (let i = 0; i < 3; i++) b.bubbles(o.length / sr * (0.1 + 0.27 * i), 0.24, q.int(12, 20), 210, 1500, 0.5, 0.5, 1, 3.4); // blood where the air should go
        const g = new Rng(q.int(1, 1e9)); let e = 1; const p = peak(o) || 1; for (let i = 0; i < o.length; i++) { if (i % 700 === 0) e = g.next() < 0.3 ? 0.25 : 1; o[i] = o[i] / p * (0.6 + 0.4 * e) * 0.7 + b.o[i] * 0.5; } } };
  },
  rage(r, w) {
    const say = word(r.pick(['h a:: ^: a:: h', 'r a:: A:: O: h', 'j a:: E: a:: h', 'h O: a::: ^: h', 'E: a::: A: h', 'a: r a:: ^: h', 'h A: a:: E:: h']), r.range(1.15, 1.7)), L = total(say) + 0.2, f = shout(r, w, 1.8, 2.5), R = 0.27 + w.rough * 0.5;
    return { act: { len: L, say, f0: last([0, f * 0.7, 0.14, f * 0.97, 0.4, f * r.range(1, 1.14), 0.75, f * 0.96, 0.9, f * 0.78, 1, f * 0.55], L), amp: last([0, 0.15, 0.08, 0.9, 0.35, 1, 0.78, 0.92, 0.92, 0.45, 1, 0], L), tense: last([0, 0.7, 0.1, 0.94, 0.8, 0.92, 1, 0.4], L), air: last([0, 0.4, 0.1, 0.2, 0.8, 0.24, 0.94, 0.5, 1, 0.2], L), rough: last([0, 0.3, 0.12, R, 0.5, R * 0.75, 0.8, R * 1.1, 1, 0.9], L), open: 1, jitter: 0.014 } };
  },
  taunt(r, w) { // coward! dog! be gone! come on!
    const say = word(r.pick(['k a k E:', 'd e: i l E:', 'k y: O n', 'E: r r E', 'e i: a::', 'd e: u r o:', 'p u: g e:', 't r E: s a:']), r.range(1.1, 1.5)), L = total(say) + 0.12, f = shout(r, w, 1.45, 2), hi = r.range(1.15, 1.4), up = r.chance(0.4);
    return { act: { len: L, say, f0: last([0, f * 0.9, 0.28, f * hi, 0.5, f * 0.95, 0.72, f * (up ? 1.05 : 1.12), 1, f * (up ? 1.45 : 0.6)], L), amp: last([0, 0.3, 0.07, 0.9, 0.35, 1, 0.55, 0.8, 0.75, 0.95, 0.92, 0.5, 1, 0], L), tense: last([0, 0.75, 0.3, 0.86, 0.8, 0.8, 1, 0.5], L), air: last([0, 0.14, 0.85, 0.16, 1, 0.3], L), rough: last([0, 0.05 + w.rough * 0.3, 0.8, 0.08 + w.rough * 0.45, 1, 0.4], L), open: 0.6 } };
  },
  fear(r, w) {
    const say = word(r.pick(['o i m o: i', 'a i a: i', 'm E: m E:', 'O: m o i', 'f E: u:', 'a:: i', '? a: a: h']), r.range(1, 1.45)), L = total(say) + 0.2, f = shout(r, w, 2.5, 3.4);
    return { act: { len: L, say, f0: last([0, f * 0.8, 0.15, f, 0.4, f * 0.9, 0.6, f * 1.06, 1, f * 0.62], L), amp: last([0, 0.2, 0.08, 0.9, 0.5, 0.8, 0.8, 0.7, 1, 0], L), tense: last([0, 0.6, 0.2, 0.82, 0.8, 0.7, 1, 0.2], L), air: last([0, 0.4, 0.3, 0.26, 0.8, 0.4, 1, 0.5], L), rough: last([0, 0.15, 0.6, 0.06 + w.rough * 0.2, 1, 0.45], L), open: 0.6, jitter: 0.014, vib: [0, 0.02, L * 0.5, 0.045, L, 0.06], vibHz: r.range(7, 9) } };
  },
  cheer(r, w) { // alala, the war cry; eleleu; victory; paian
    const say = word(r.pick(['a l a l a:::', 'a l a l a l a::', 'E l E l E: u:', 'n i: k a:::', 'i E: p a i a: n', 'e i: a:::', 'a::: h', 'o:::: h', 'E::: a:: h']), r.range(1.05, 1.45)), L = total(say) + 0.2, f = shout(r, w, 2.1, 2.9), k = r.range(1.06, 1.2);
    return { act: { len: L, say, f0: last([0, f * 0.84, 0.2, f, 0.45, f * k * 0.96, 0.65, f * k, 0.88, f * 0.92, 1, f * 0.66], L), amp: last([0, 0.2, 0.06, 0.9, 0.6, 1, 0.85, 0.75, 1, 0], L), tense: last([0, 0.75, 0.2, 0.92, 0.8, 0.86, 1, 0.3], L), air: last([0, 0.2, 0.3, 0.12, 0.85, 0.22, 1, 0.4], L), rough: last([0, 0.15, 0.3, 0.04 + w.rough * 0.4, 1, 0.4], L), open: 0.9 } };
  },
  order(r, w) { // go! stand! strike! throw! on!
    const say = word(r.pick(['i: t E', 's t E: t E', 'b a: l l E', 'p a: i E', 'a: g E', 'E m b a:', 'h a: l t o', 'p r o: s O']), r.range(0.85, 1.1)), L = total(say) + 0.07, f = shout(r, w, 2.1, 2.7);
    return { act: { len: L, say, f0: last([0, f * 0.92, 0.22, f * 1.08, 0.5, f, 0.78, f * 1.02, 1, f * 0.6], L), amp: last([0, 0.4, 0.05, 1, 0.45, 0.95, 0.85, 0.9, 1, 0], L), tense: last([0, 0.9, 0.5, 0.94, 1, 0.7], L), air: last([0, 0.12, 0.85, 0.1, 1, 0.3], L), rough: last([0, 0.06 + w.rough * 0.4, 1, 0.15 + w.rough * 0.4], L), open: 0.85 } };
  },
  laugh(r, w) {
    const k = r.int(4, 7), v = r.pick(['a', '^', 'a', 'O', 'E']), say: { p: string; d: number }[] = [], f = shout(r, w, 1.35, 2), f0: number[] = [], amp: number[] = [], air: number[] = []; let t = 0;
    for (let i = 0; i < k; i++) { const d = r.range(0.17, 0.215) * (1 + i * 0.03), g = f * (1.12 - i * 0.075) * r.range(0.95, 1.08), e = (1 - i / (k + 1.5)) * r.range(0.8, 1); say.push({ p: 'h', d: d * 0.42 }, { p: v, d: d * 0.58 }); f0.push(t, g * 0.92, t + d * 0.55, g * 1.1, t + d * 0.95, g * 0.85); amp.push(t, e * 0.45, t + d * 0.5, e, t + d * 0.93, e * 0.3); air.push(t, 0.55, t + d * 0.55, 0.16, t + d * 0.95, 0.5); t += d; }
    say.push({ p: 'h', d: 0.16 }); amp.push(t + 0.05, 0.2, t + 0.2, 0); air.push(t + 0.2, 0.3); const L = t + 0.22; return { act: { len: L, say, f0, amp, tense: [0, 0.7, L, 0.45], air, rough: [0, 0.1 + w.rough * 0.45, L, 0.3 + w.rough * 0.4], open: 0.35 } };
  },
  groan(r, w) {
    const say = word(r.pick(['@:: m::', 'O::: @: h', '^::: h', 'o:: m:', '@: ^:: n:']), r.range(1.4, 1.9)), L = total(say) + 0.2, f = shout(r, w, 0.95, 1.3);
    return { act: { len: L, say, f0: last([0, f * 0.9, 0.25, f * 1.15, 0.6, f, 1, f * 0.66], L), amp: last([0, 0, 0.18, 0.7, 0.45, 0.8, 0.75, 0.45, 1, 0], L), tense: last([0, 0.45, 0.3, 0.66, 1, 0.35], L), air: last([0, 0.45, 0.3, 0.26, 0.8, 0.4, 1, 0.5], L), rough: last([0, 0.6, 0.25, 0.35 + w.rough * 0.3, 1, 0.9], L), open: 0.05, jitter: 0.025 } };
  },
  breath(r) { // hard breathing: in through a dry mouth, out in a push
    const k = r.int(2, 3), say: { p: string; d: number }[] = [], amp: number[] = [], air: number[] = []; let t = 0;
    for (let i = 0; i < k; i++) { const a = r.range(0.28, 0.38), b = r.range(0.36, 0.5); say.push({ p: 'h', d: a }, { p: '~', d: b }); amp.push(t, 0, t + a * 0.45, 0.5, t + a * 0.95, 0.02, t + a + b * 0.22, 1, t + a + b * 0.98, 0); t += a + b; }
    air.push(0, 1, t, 1); return { act: { len: t + 0.05, say, f0: [0, 90, 1, 90], amp, tense: [0, 0.05, 1, 0.05], air, rough: [0, 0, 1, 0], open: 0.3, chest: 0.2 }, after: (o, sr) => { filt(o, sr, 'hp', 190, 0.7); } };
  },
};
/** Two men hit alike do not cry alike. What happens to a voice under load: it breaks and leaps, it is cut short by the next breath, it is squeezed through shut teeth, it shakes. */
function strainIt(k: Cry, act: Act, r: Rng) {
  if (k !== 'effort' && k !== 'hurt' && k !== 'death' && k !== 'rage' && k !== 'fear' && k !== 'cheer') return;
  const L = act.len, bend = (p: readonly number[], f: (v: number, t: number) => number) => { const o: number[] = []; for (let i = 0; i <= 48; i++) { const t = L * i / 48; o.push(t, f(curve(p, t), t)); } return o; };
  if (k !== 'effort' && r.chance(0.45)) { const at = L * r.range(0.2, 0.6), w = r.range(0.04, 0.1), up = r.chance(0.7) ? r.range(1.18, 1.42) : r.range(0.62, 0.8), b = (t: number) => Math.exp(-(((t - at) / w) ** 2)); act.f0 = bend(act.f0, (v, t) => v * (1 + (up - 1) * b(t))); act.rough = bend(act.rough, (v, t) => Math.min(1, v + 0.55 * b(t - w * 0.7))); }
  if (r.chance(k === 'hurt' || k === 'effort' ? 0.35 : 0.15)) { const at = L * r.range(0.42, 0.66); act.amp = bend(act.amp, (v, t) => v * (t < at ? 1 : Math.exp(-(t - at) / 0.035))); } // the wind knocked out of it
  if (r.chance(0.3)) { const hz = r.range(7, 13), d = r.range(0.12, 0.3), p = r.range(0, 6); act.amp = bend(act.amp, (v, t) => v * (1 - d * 0.5 + d * 0.5 * Math.sin(TAU * hz * t + p))); }
  if (k !== 'cheer' && r.chance(0.25)) { act.open = (act.open ?? 0) * 0.3; act.nasal = 0.5; act.rough = bend(act.rough, (v) => Math.min(1, v + 0.2)); } // teeth shut
}
/** What a hard-driven throat and a body add to the bare vowel: the level held up as a man holds it, the chest, the ring in the upper throat that lets one voice carry over a thousand, and a rasp that comes only with the loudest of it. */
function flesh(o: F32, sr: number, r: Rng, rough: number, deep: number) {
  let e = 0; const p = peak(o) || 1, up = 1 - Math.exp(-1 / (0.004 * sr)), dn = 1 - Math.exp(-1 / (0.07 * sr)); for (let i = 0; i < o.length; i++) { const x = o[i] / p, a = Math.abs(x); e += (a > e ? up : dn) * (a - e); o[i] = x * (0.2 / (0.2 + e)) ** 0.42; }
  const q = peak(o) || 1, n = new Noise(r.int(1, 2e9)), w = new Float32Array(o.length), s = new Svf(2100 * r.range(0.85, 1.15), 0.8, sr); let m = 0; for (let i = 0; i < o.length; i++) { const x = o[i] / q; m += 0.02 * (Math.max(0, x) - m); s.tick(n.white() * Math.max(0, x) * (0.25 + 0.75 * m)); /* breath torn off by each opening of the folds */ const g = 1.5 + 2.2 * rough; w[i] = Math.tanh(g * x + 0.22 * rough) - Math.tanh(0.22 * rough); o[i] = 0.55 * x + 0.5 * w[i] + (0.25 + 0.7 * rough) * s.bp; }
  filt(o, sr, 'peak', r.range(170, 230) * (1.12 - 0.24 * deep), 0.9, 3 + 3 * deep); filt(o, sr, 'peak', r.range(560, 700), 1.1, -2.5); filt(o, sr, 'peak', r.range(2500, 3200), 1, r.range(4, 7)); filt(o, sr, 'hp', 85, 0.7);
}
/** One cry, never the same twice. */
export const renderCry = (k: Cry, v: Voice, seed: number, sr: number): F32 => whole(crying(k, v, seed, sr));
export function* crying(k: Cry, v: Voice, seed: number, sr: number): Generator<void, F32, void> {
  const r = new Rng((Math.imul(seed | 0, 2654435761) ^ Math.imul(v.seed * 65537 | 0, 40503) ^ 0x2f6e2b1) >>> 0), w = who(v); w.tract *= 1 + 0.03 * Math.sin(v.seed * 12.9898); w.f0 *= 1 + 0.05 * Math.sin(v.seed * 78.233);
  const { act, after } = PLANS[k](r, w); strainIt(k, act, r); const o = sec(act.len + 0.03, sr); yield* uttering(o, sr, 0.004, w, act, r.int(1, 2e9)); if (after) after(o, sr, r);
  // a mouth close by: the head and chest give it weight, the ear gives up a little
  const loud = act.open ?? 0; filt(o, sr, 'loshelf', 210, 0.7, 2.5); filt(o, sr, 'hishelf', 1750, 0.6, 2 + 7 * loud); filt(o, sr, 'hishelf', 5600, 0.6, 6 + 7 * loud); const p = peak(o) || 1; scale(o, 0.9 / p); if (k !== 'breath') { flesh(o, sr, r, k === 'laugh' || k === 'cheer' ? w.rough * 0.5 : 0.2 + w.rough * 0.8, 1 - sat(v.pitch)); scale(o, 0.9 / (peak(o) || 1)); if (k !== 'groan') drive(o, 1.3); }
  yield; return yield* finishing(o, sr, k === 'breath' ? -25 : k === 'groan' ? -21 : -16, 0.94, 0.002, 0.03);
}
export { drive, fade, mix, decay };
