// Things struck, scraped, broken and splashed. Each recipe renders one variation from a seed; bank.ts names and sizes them.
import { clamp, PI, Rng, TAU } from '../core/math.ts';
import { fade, Bench, curve, decay, drive, filt, mix, modal, Noise, peak, push, scale, sec, type F32, type Mode } from './dsp.ts';

// ------------------------------------------------------------------------------------------
// What things ring like
// ------------------------------------------------------------------------------------------
/** Thin metal cannot push air at low frequencies: dipole short circuit under c. */
const rad = (f: number, c: number) => { const x = (f / c) ** 2; return x / (1 + x); };
/** Real castings are never quite symmetric, so each mode is a close pair that beats. */
function pairs(m: Mode[], r: Rng, spread = 0.004, k = 0.6): Mode[] {
  const n = m.length; for (let i = 0; i < n; i++) { const a = m[i]; m.push({ f: a.f * (1 + r.range(0.0008, spread)), t: a.t * r.range(0.7, 1.15), g: a.g * k * r.range(0.4, 1) * r.sign() }); }
  return m;
}
/** Held blade: bending modes climb as (2n+1)², twisting modes evenly; the hand kills the slow ones, bronze itself the fast. */
export function blade(r: Rng, f1: number, t: number, twist: number, low = 1300): Mode[] {
  const m: Mode[] = [], p = r.range(0.08, 0.46), T = (f: number) => t * (1 - Math.exp(-f / 1500)) / (1 + (f / 5200) ** 1.5) * r.range(0.55, 1.4);
  for (let k = 2; k < 24; k++) { const f = f1 * ((2 * k + 1) / 3) ** 2 * r.range(0.97, 1.03); if (f > 13500) break; m.push({ f, t: T(f), g: rad(f, low) * (0.12 + Math.abs(Math.sin(PI * (k + 0.5) * p))) * r.range(0.6, 1.2) * (k & 1 ? 1 : -1) / (1 + (f / 7000) ** 2) }); }
  for (let k = 1; k < 18; k++) { const f = twist * k * r.range(0.98, 1.025); if (f > 12000) break; m.push({ f, t: T(f) * 0.8, g: 0.55 * rad(f, low) * Math.abs(Math.sin(PI * k * p * 1.3 + 0.4)) * r.range(0.4, 1.1) / (1 + (f / 6000) ** 2) }); }
  return pairs(m, r);
}
const PLATE = [1, 1.73, 2.33, 3.91, 4.11, 6.3, 6.71, 7.34, 8.92, 9.44, 11.4, 12.1, 13.9, 15.2, 17.3, 18.6, 20.5, 22.9, 25.1, 27.4, 31.2];
/** Round dished plate with a free edge: shields, breastplates, coins. */
/** The top of beaten bronze: a handful of thin notes that agree with nothing, each sheet its own, over in half a breath. */
export function sheet(r: Rng, f0: number, t: number): Mode[] { const m: Mode[] = []; let f = f0; for (let i = 0; i < 7 && f < 7200; i++) { m.push({ f, t: t * r.range(0.5, 1.2) / (1 + i * 0.16), g: r.range(0.4, 1) / (1 + i * 0.22) * r.sign() }, { f: f * r.range(1.004, 1.012), t: t * r.range(0.4, 0.9) / (1 + i * 0.16), g: 0.4 * r.range(0.3, 1) / (1 + i * 0.22) }); f *= r.range(1.13, 1.37); } return m; }
export function plate(r: Rng, f0: number, t: number, bright = 1, low = 0): Mode[] {
  const m: Mode[] = []; let i = 0;
  for (const k of PLATE) { const f = f0 * k ** r.range(0.97, 1.01) * r.range(0.985, 1.02); if (f > 12000) break; m.push({ f, t: t * r.range(0.6, 1.25) / (1 + (f / (2600 * bright)) ** 1.2), g: (low ? rad(f, low) : 1) * r.range(0.35, 1) / (1 + (i * 0.11 / bright)) * r.sign() }); i++; }
  return pairs(m, r, 0.006, 0.7);
}
/** Open bowl: ring modes m(m²−1)/√(m²+1). Helmets, cauldrons, cups. */
export function shell(r: Rng, f0: number, t: number, bright = 1): Mode[] {
  const m: Mode[] = [];
  for (let k = 2; k < 9; k++) { const f = f0 * (k * (k * k - 1) / Math.sqrt(k * k + 1)) / 2.683 * r.range(0.98, 1.02); if (f > 12000) break; m.push({ f, t: t * r.range(0.75, 1.2) / (1 + (f / (3200 * bright)) ** 1.1), g: r.range(0.55, 1) / (k - 1) ** (0.55 / bright) }); m.push({ f: f * r.range(1.3, 1.46), t: t * 0.55 * r.range(0.6, 1.1) / (1 + f / (2600 * bright)), g: 0.4 * r.range(0.3, 1) / (k - 1) ** (0.5 / bright) * r.sign() }); }
  return pairs(m, r, 0.012, 0.8);
}
/** Timber: stiff bar with a low, even Q. Whatever holds it stops the slowest modes from singing: `cap` seconds. */
export function timber(r: Rng, f0: number, q = 26, n = 9, cap = 0.085): Mode[] {
  const m: Mode[] = []; const B = [1, 2.57, 3.4, 4.95, 6.1, 8.1, 10.4, 12.9, 16.2, 20.1];
  for (let i = 0; i < n; i++) { const f = f0 * B[i] * r.range(0.93, 1.08); if (f > 9000) break; const t = 2.2 * q * r.range(0.7, 1.3) / f; m.push({ f, t: t * cap / (t + cap), g: r.range(0.5, 1) / (1 + i * 0.18) * r.sign() }); }
  return m;
}
/** Dry bone and horn: small, stiff, dead. */
const boneModes = (r: Rng, f0: number): Mode[] => [1, 1.62, 2.41, 3.3, 4.6].map((k, i) => ({ f: f0 * k * r.range(0.92, 1.1), t: r.range(0.012, 0.03) / (1 + i * 0.3), g: r.range(0.5, 1) / (1 + i * 0.25) }));
/** Tight hide over a frame. */
const skinModes = (r: Rng, f0: number, t: number): Mode[] => [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.5, 4.1, 5.2].map((k, i) => ({ f: f0 * k * r.range(0.97, 1.04), t: t * r.range(0.7, 1.2) / (1 + i * 0.35), g: r.range(0.5, 1) / (1 + i * 0.3) }));

// ------------------------------------------------------------------------------------------
// Parts used by many
// ------------------------------------------------------------------------------------------
/** Fibres giving way one after another: tearing cloth, cut flesh, papyrus, grit under a sole. */
function tear(b: Bench, at: number, len: number, f0: number, f1: number, q: number, g: number, snaps: number, shape: readonly number[] = [0, 0, 0.12, 1, 1, 0], floor = 0.18, ring = 0.0028) {
  const { o, sr, n, r } = b, i0 = Math.round(at * sr), N = Math.min(o.length - i0, Math.round(len * sr)), s = new Svf2(f0, q, sr), d = Math.exp(-1 / (ring * sr)), p = snaps / sr, comp = g * Math.sqrt(Math.min(40, sr / (2.6 * f0 / q + 300))) * 0.7;
  let e = 0, a = 0;
  for (let i = 0; i < N; i++) {
    if ((i & 31) === 0) { const u = i / N; a = curve(shape, u); s.set(f0 * (f1 / f0) ** u, q, sr); }
    e *= d; if (r.next() < p) e += r.next() ** 2 * 1.6;
    o[i0 + i] += comp * a * (floor + e) * s.band(n.white());
  }
}
class Svf2 { a = 0; b = 0; k = 1; a1 = 0; a2 = 0; a3 = 0; constructor(f: number, q: number, sr: number) { this.set(f, q, sr); }
  set(f: number, q: number, sr: number) { const g = Math.tan(PI * clamp(f, 5, sr * 0.46) / sr); this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  band(x: number) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v1 * this.k; } }
/** Something snapping: a few cracks tumbling into each other, never one clean click. */
function snap(b: Bench, at: number, n: number, spread: number, make: (r: Rng) => Mode[], g: number, noise = 0.7) {
  const { r } = b; let t = at, a = g;
  for (let i = 0; i < n; i++) { b.hit(t, r.range(0.00008, 0.0003), make(r), a); b.air(t, r.range(0.006, 0.018), r.range(1800, 4200), 0.8, a * noise, { att: 0.0002 }); t += spread * r.range(0.2, 1.3) / Math.max(1, n - 1); a *= r.range(0.45, 0.95); }
}
/** Meat: slow heavy push, skin slap, then the wet. */
function meat(b: Bench, at: number, w: number, wet: number, slap = 0.5) {
  const { r } = b;
  b.thump(at, r.range(74, 96) - w * 16, r.range(1.5, 1.9), r.range(0.09, 0.13) + w * 0.05, 1); b.thump(at, r.range(185, 250) - w * 40, 1.35, r.range(0.045, 0.065), 0.75, 0.0012);
  b.air(at, 0.05, r.range(420, 640), 0.7, 0.8, { att: 0.0012 }); b.air(at + 0.0008, r.range(0.024, 0.042), r.range(1100, 1900), 0.8, slap, { att: 0.0008 });
  if (wet > 0) { tear(b, at + 0.012, 0.11 + 0.1 * wet, r.range(1500, 2300), r.range(420, 700), 1.6, 0.42 * wet, 260, [0, 0, 0.1, 1, 0.45, 0.4, 1, 0], 0.05, 0.005); b.bubbles(at + 0.014, 0.12 + 0.09 * wet, Math.round(20 * wet + 5), 480, 2900, 0.3 * wet, 0.3, 1.3, 4); }
}
/** Loose buckles, scales, strap ends: what armour says whenever a man in it moves. */
function rattle(b: Bench, at: number, len: number, n: number, g: number, f = 2100) {
  const { r } = b; for (let i = 0; i < n; i++) { const m = plate(r, f * r.range(0.6, 1.7), r.range(0.035, 0.1), 1.6); b.hit(at + len * r.next() ** 1.3, r.range(0.00012, 0.0004), m.slice(0, 14), g * r.range(0.25, 1) * 0.5); }
}

// ------------------------------------------------------------------------------------------
// Recipes
// ------------------------------------------------------------------------------------------
type Recipe = (r: Rng, sr: number, i: number) => F32 | Generator<void, F32, void>;
const bench = (len: number, sr: number, r: Rng) => new Bench(len, sr, Math.floor(r.next() * 4294967296));

export const FOLEY = {
  // ---- air ----
  sw_blade(r, sr) { const b = bench(0.34, sr, r), l = r.range(0.24, 0.3); b.whoosh(0, l, r.range(900, 1250), r.range(1.7, 2.5), 1, r.range(0.46, 0.6), 2.8, 0.4); return b.o; },
  sw_heavy(r, sr) { const b = bench(0.5, sr, r), l = r.range(0.36, 0.45); b.whoosh(0, l, r.range(380, 500), r.range(1.3, 1.8), 1, r.range(0.5, 0.62), 2.3, 0.9); b.whoosh(0.02, l * 0.9, r.range(150, 190), 1.6, 0.8, 0.55, 2, 0.5); return b.o; },
  sw_shaft(r, sr) { const b = bench(0.46, sr, r), l = r.range(0.32, 0.4), f = r.range(255, 330); b.whoosh(0, l, f, r.range(2.8, 3.8), 1, r.range(0.48, 0.58), 2.4, 0.3); b.whoosh(0, l, f * 3.4, 1.2, 0.35, 0.5, 3, 0.1); return b.o; },
  sw_jab(r, sr) { const b = bench(0.24, sr, r), l = r.range(0.14, 0.19); b.whoosh(0, l, r.range(560, 760), 1.1, 1, r.range(0.55, 0.68), 1.8, 0.7); tear(b, 0.01, l, 2400, 1100, 0.9, 0.12, 300); return b.o; },

  // ---- bronze on bronze ----
  clang(r, sr) {
    const b = bench(1.25, sr, r), A = blade(r, r.range(34, 48), r.range(0.62, 0.95), r.range(480, 640)), B = blade(r, r.range(46, 68), r.range(0.4, 0.66), r.range(600, 860));
    b.hit(0, 0.00017, A, 0.34, r.int(2, 5), 0.011, 0.4, r.range(0.03, 0.08)); b.hit(0.0004, 0.0002, B, 0.3, r.int(1, 4), 0.016, 0.25, 0.03);
    b.hit(0, 0.0005, plate(r, r.range(330, 460), 0.07), 0.22); b.thump(0, r.range(150, 210), 1.3, 0.06, 0.5); b.air(0, 0.009, 4200, 0.7, 0.75, { kind: 'hp', att: 0.0001 }); b.air(0, 0.03, 1500, 0.7, 0.4);
    return drive(scale(b.o, 0.9 / peak(b.o)), 1.7);
  },
  clang_big(r, sr) {
    const b = bench(1.5, sr, r), A = blade(r, r.range(23, 31), r.range(0.85, 1.2), r.range(330, 450), 850), B = blade(r, r.range(36, 50), r.range(0.55, 0.8), r.range(500, 680));
    b.hit(0, 0.00022, A, 0.36, r.int(2, 4), 0.016, 0.5, r.range(0.05, 0.11)); b.hit(0.0006, 0.00018, B, 0.28, r.int(2, 4), 0.02, 0.3, 0.05);
    b.hit(0, 0.0007, plate(r, r.range(210, 290), 0.1), 0.34); b.thump(0, r.range(92, 125), 1.5, 0.12, 0.95); b.air(0, 0.012, 3600, 0.7, 0.8, { kind: 'hp', att: 0.0001 }); b.air(0, 0.05, 1100, 0.7, 0.5);
    return drive(scale(b.o, 0.9 / peak(b.o)), 2.1);
  },
  tick(r, sr) { const b = bench(0.5, sr, r); b.hit(0, 0.00025, blade(r, r.range(48, 80), r.range(0.22, 0.4), r.range(700, 1000)), 0.4, r.int(0, 2), 0.02, 0.25, 0.02); b.air(0, 0.006, 3500, 0.8, 0.3, { att: 0.0002 }); b.thump(0, 230, 1.1, 0.03, 0.15); return b.o; },
  scrape(r, sr) {
    const b = bench(0.55, sr, r), m = blade(r, r.range(40, 60), 0.3, r.range(560, 800), 1800), len = r.range(0.2, 0.34), n = b.n, f = sec(len, sr); let g = 0, tg = 0;
    for (let i = 0; i < f.length; i++) { const u = i / f.length; if (i % 40 === 0) tg = r.next() ** 2.5; g += (tg - g) * 0.05; f[i] = n.white() * g * Math.sin(PI * u ** 0.6) * 0.1; }
    modal(b.o, sr, 0, f, m, 1); tear(b, 0, len, 5200, 3000, 1.1, 0.35, 900, [0, 0, 0.2, 1, 1, 0]); return b.o;
  },
  clack(r, sr) { const b = bench(0.34, sr, r); b.hit(0, 0.00055, timber(r, r.range(230, 330), 24), 0.6, r.int(0, 2), 0.02); b.hit(0.0003, 0.0003, blade(r, 58, 0.13, 800), 0.12); b.air(0, 0.016, 1900, 0.9, 0.6, { att: 0.0002 }); b.thump(0, 150, 1.3, 0.06, 0.5); return drive(scale(b.o, 0.9 / peak(b.o)), 1.5); },
  /** The perfect parry: a tuned ring over a sub-bass blow. Same voice every time, so the hand learns it. */
  *parry(r, sr) {
    const b = bench(2.6, sr, r), P: Mode[] = [], F = 1174.7;
    const add = (k: number, t: number, g: number) => { const d = 1 + r.range(0.0007, 0.0016); P.push({ f: F * k, t, g }, { f: F * k * d, t: t * 0.9, g: g * 0.8 }); };
add(0.5, 0.55, 0.4); add(1, 1.5, 0.5); add(1.5, 1.1, 0.26); add(2, 1.75, 0.55); add(2.756, 1.6, 0.6); add(3.52, 1.1, 0.24); add(4.01, 1.35, 0.42); add(5.404, 1.25, 0.46); add(6.31, 0.8, 0.22); add(7.2, 0.7, 0.2); add(8.05, 0.75, 0.24); add(8.93, 0.6, 0.22); add(10.4, 0.4, 0.14);
    b.hit(0, 0.00009, P, 0.36); yield;
    b.hit(0, 0.00014, blade(r, r.range(42, 48), 0.34, 620), 0.22, 3, 0.007, 0.5, 0.05);
    // the blades sliding off each other: a bright band running up out of the blow
    const o = b.o, n = b.n, s = new Svf2(3000, 5, sr), N = Math.round(0.13 * sr); for (let i = 0; i < N; i++) { const u = i / N; if ((i & 15) === 0) s.set(2600 + 5600 * u ** 0.7, 4.5, sr); o[i] += 0.8 * s.band(n.white()) * Math.min(1, i / 40) * (1 - u) ** 1.6; }
    b.thump(0, 52, 2.6, 0.34, 1.05, 0.0015); b.thump(0, 118, 1.5, 0.09, 0.6); b.air(0, 0.008, 5200, 0.6, 0.9, { kind: 'hp', att: 0.0001 }); b.air(0, 0.05, 900, 0.7, 0.35); yield;
    return drive(scale(b.o, 0.92 / peak(b.o)), 1.35);
  },

  // ---- shields ----
  block_bronze(r, sr) {
    const b = bench(1.1, sr, r), m = plate(r, r.range(112, 158), r.range(0.42, 0.62), 1.1);
    b.hit(0, r.range(0.0004, 0.0007), m, 0.34, r.int(1, 3), 0.022, 0.2, 0.05); b.hit(0.0002, 0.0002, blade(r, r.range(44, 66), 0.2, 700), 0.12, 2, 0.01);
    b.hit(0, 0.0009, timber(r, r.range(165, 230), 14), 0.55); b.thump(0, r.range(66, 84), 1.6, 0.16, 1); b.air(0, 0.03, 900, 0.7, 0.65, { att: 0.0004 }); b.air(0, 0.007, 3600, 0.8, 0.45, { kind: 'hp', att: 0.0001 });
    b.hit(0, 0.0002, sheet(r, r.range(1900, 2500), r.range(0.4, 0.7)), 0.24, r.int(0, 2), 0.01); rattle(b, 0.03, 0.12, 3, 0.09); return drive(scale(b.o, 0.9 / peak(b.o)), 1.9);
  },
  block_hide(r, sr) {
    const b = bench(0.55, sr, r); b.hit(0, 0.0016, skinModes(r, r.range(84, 118), r.range(0.20, 0.30)), 1.0); b.hit(0.0004, 0.0011, timber(r, r.range(170, 230), 9), 0.14); b.thump(0, r.range(56, 74), 1.9, 0.19, 1.05); // a drum that somebody lives behind
    b.air(0, 0.034, r.range(420, 760), 0.8, 0.7, { att: 0.0007 }); b.air(0.0006, 0.016, r.range(1500, 2100), 0.8, 0.62, { att: 0.0002 }); b.air(0, 0.006, r.range(2800, 3500), 0.9, 0.34, { att: 0.0001 }); b.hit(0.0003, 0.0006, timber(r, r.range(620, 840), 12, 5), 0.24); b.creak(0.03, 0.09, [0, 190, 1, 90], timber(r, 420, 9, 5), 0.18, [0, 1, 1, 0]); return drive(scale(b.o, 0.9 / peak(b.o)), 1.7);
  },
  block_wood(r, sr) {
    const b = bench(0.5, sr, r); b.hit(0, 0.0005, timber(r, r.range(280, 380), 26), 0.9, r.int(0, 2), 0.016); b.hit(0.0002, 0.0003, timber(r, r.range(760, 1080), 22, 6), 0.6); b.thump(0, r.range(96, 120), 1.3, 0.05, 0.4); // a door knocked on with an axe
    b.air(0, 0.011, 2800, 0.8, 0.8, { att: 0.0002 }); if (r.chance(0.6)) snap(b, r.range(0.004, 0.02), 2, 0.02, (q) => timber(q, q.range(700, 1100), 9, 5), 0.25); return drive(scale(b.o, 0.9 / peak(b.o)), 1.7);
  },
  shield_break(r, sr) {
    const b = bench(1.35, sr, r); b.thump(0, 58, 1.8, 0.24, 1); b.hit(0, 0.0008, timber(r, 140, 18), 0.8, 2, 0.02); snap(b, 0.002, 9, 0.24, (q) => timber(q, q.range(260, 900), 11, 7), 0.75, 0.9);
    b.hit(0.004, 0.0004, plate(r, r.range(150, 210), 0.4), 0.3, 3, 0.03, 0.4, 0.12); tear(b, 0.01, 0.3, 2600, 900, 0.8, 0.6, 420, [0, 1, 0.5, 0.7, 1, 0], 0.1, 0.004);
    b.grit(0.16, 0.75, 46, 500, 3600, 0.02, 0.35, 1.5); for (let i = 0; i < 4; i++) b.hit(0.3 + r.next() * 0.6, 0.0012, timber(r, r.range(260, 640), 13, 6), 0.22 * r.range(0.4, 1), 1, 0.05); rattle(b, 0.2, 0.7, 5, 0.12, 1500);
    return drive(scale(b.o, 0.9 / peak(b.o)), 2);
  },
  shaft_break(r, sr) {
    const b = bench(0.75, sr, r); snap(b, 0, 2, 0.02, (q) => timber(q, q.range(310, 430), 15), 1, 1.1); snap(b, 0.012, 5, 0.09, (q) => timber(q, q.range(700, 1700), 9, 5), 0.45, 0.7); b.thump(0, 120, 1.4, 0.07, 0.6);
    tear(b, 0.004, 0.12, 3600, 1500, 0.8, 0.5, 700, [0, 1, 1, 0], 0.08); b.grit(0.05, 0.35, 16, 900, 4200, 0.014, 0.22); b.hit(r.range(0.25, 0.4), 0.0012, timber(r, 340, 16), 0.2, 2, 0.06); return drive(scale(b.o, 0.9 / peak(b.o)), 1.6);
  },

  // ---- armour ----
  dent_plate(r, sr) {
    const b = bench(0.8, sr, r); b.hit(0, r.range(0.0008, 0.0014), plate(r, r.range(190, 260), r.range(0.085, 0.13), 1.2), 0.72, r.int(0, 2), 0.02); b.thump(0, r.range(82, 108), 1.6, 0.12, 1); b.hit(0.0002, 0.0002, blade(r, 60, 0.09, 850), 0.14);
    b.air(0, 0.022, 1000, 0.8, 0.6, { att: 0.0004 }); b.air(0, 0.006, 3600, 0.9, 0.35); rattle(b, 0.02, 0.09, 2, 0.08); b.hit(0, 0.00022, sheet(r, r.range(2050, 2700), r.range(0.28, 0.5)), 0.2, r.int(0, 2), 0.012); return drive(scale(b.o, 0.9 / peak(b.o)), 1.8);
  },
  dent_helm(r, sr) {
    const b = bench(0.6, sr, r); b.hit(0, r.range(0.0004, 0.0008), shell(r, r.range(350, 450), r.range(0.18, 0.27), 1.2), 0.72, r.int(0, 2), 0.018, 0.1, 0.02); b.hit(0, 0.0015, [{ f: r.range(270, 340), t: 0.07, g: 1 }, { f: r.range(690, 820), t: 0.045, g: 0.5 }], 0.7);
    b.thump(0, 132, 1.4, 0.07, 0.6); b.air(0, 0.014, 2100, 0.9, 0.5, { att: 0.0002 }); return drive(scale(b.o, 0.9 / peak(b.o)), 1.6);
  },
  dent_greave(r, sr) { const b = bench(0.3, sr, r); b.hit(0, 0.0009, plate(r, r.range(420, 560), r.range(0.045, 0.07), 0.8), 0.45); b.thump(0, r.range(125, 160), 1.4, 0.07, 0.75); b.hit(0.0005, 0.0009, boneModes(r, 620), 0.25); b.air(0, 0.014, 1500, 0.8, 0.5, { att: 0.0003 }); return drive(scale(b.o, 0.9 / peak(b.o)), 1.5); },
  dent_soft(r, sr) { const b = bench(0.36, sr, r); b.thump(0, r.range(76, 100), 1.7, 0.12, 1); b.air(0, 0.035, r.range(480, 800), 0.8, 0.9, { att: 0.0008 }); b.air(0.001, 0.02, r.range(1500, 2300), 0.8, 0.5, { att: 0.0006 }); tear(b, 0.01, 0.09, 1800, 900, 1, 0.2, 260); return drive(scale(b.o, 0.9 / peak(b.o)), 1.6); },
  glance_bronze(r, sr) {
    const b = bench(0.75, sr, r), m = blade(r, r.range(48, 72), r.range(0.3, 0.46), r.range(640, 900)), len = r.range(0.07, 0.15);
    b.hit(0, 0.00018, m, 0.32, r.int(3, 7), 0.014, 0.9, len); b.hit(0, 0.0005, plate(r, r.range(260, 420), 0.09), 0.22, 3, 0.02); tear(b, 0.002, len, 3400, 6200, 1.4, 0.5, 1100, [0, 1, 0.4, 0.7, 1, 0], 0.1); b.thump(0, 150, 1.4, 0.05, 0.35); return drive(scale(b.o, 0.9 / peak(b.o)), 1.4);
  },
  glance_soft(r, sr) { const b = bench(0.32, sr, r); tear(b, 0, r.range(0.12, 0.18), 2600, 1300, 0.9, 0.9, 620, [0, 0.4, 0.15, 1, 1, 0], 0.12); b.air(0, 0.03, 700, 0.8, 0.6); b.thump(0, 110, 1.5, 0.07, 0.6); return b.o; },

  // ---- flesh and bone ----
  cut(r, sr) { const b = bench(0.5, sr, r); tear(b, 0, r.range(0.07, 0.11), r.range(4800, 6200), r.range(1100, 1600), 0.8, 1, 1300, [0, 0.6, 0.1, 1, 0.6, 0.5, 1, 0], 0.16); meat(b, r.range(0.004, 0.012), 0.25, r.range(0.7, 1.1), 0.5); b.air(0.03, 0.16, 3200, 0.8, 0.12, { f1: 1500, att: 0.02 }); return drive(scale(b.o, 0.9 / peak(b.o)), 1.7); },
  stab(r, sr) { const b = bench(0.42, sr, r); b.hit(0, 0.0016, [{ f: r.range(190, 250), t: 0.05, g: 1 }, { f: r.range(480, 620), t: 0.03, g: 0.7 }, { f: r.range(1050, 1500), t: 0.018, g: 0.5 }], 0.8); tear(b, 0, 0.045, 3800, 1200, 0.8, 0.85, 1000, [0, 0.8, 0.2, 1, 1, 0]); meat(b, 0.006, 0.05, r.range(0.6, 1), 0.3); tear(b, r.range(0.12, 0.17), 0.1, 700, 1500, 2.4, 0.3, 380, [0, 0, 0.5, 1, 1, 0], 0.04, 0.005); return drive(scale(b.o, 0.9 / peak(b.o)), 1.7); },
  chop(r, sr) { const b = bench(0.62, sr, r); meat(b, 0, 0.9, 1.1, 0.8); snap(b, 0.003, r.int(3, 5), 0.04, (q) => boneModes(q, q.range(640, 1200)), 0.65, 0.9); tear(b, 0, 0.07, 3400, 900, 0.8, 0.8, 900); b.thump(0, 48, 1.8, 0.2, 0.8); b.grit(0.04, 0.22, 9, 900, 3000, 0.012, 0.16); return drive(scale(b.o, 0.9 / peak(b.o)), 2.1); },
  punch(r, sr) { const b = bench(0.34, sr, r); meat(b, 0, r.range(0, 0.35), 0, r.range(1.1, 1.5)); b.hit(0.0006, 0.0008, boneModes(r, r.range(520, 760)), 0.6); return drive(scale(b.o, 0.9 / peak(b.o)), 1.8); },
  kick(r, sr) { const b = bench(0.42, sr, r); b.thump(0, r.range(56, 70), 1.8, 0.18, 1.05); b.thump(0, r.range(165, 210), 1.4, 0.06, 0.8, 0.0014); b.air(0, 0.055, r.range(420, 600), 0.7, 1, { att: 0.001 }); b.air(0.001, 0.034, r.range(1200, 1700), 0.8, 0.8); tear(b, 0.01, 0.14, 1700, 700, 0.9, 0.25, 240); return drive(scale(b.o, 0.9 / peak(b.o)), 1.9); },
  bone(r, sr) { const b = bench(0.4, sr, r); snap(b, 0, r.int(4, 7), r.range(0.03, 0.09), (q) => boneModes(q, q.range(820, 1900)), 1, 0.9); b.thump(0, 105, 1.5, 0.07, 0.6); tear(b, 0.006, 0.1, 2600, 1300, 1, 0.3, 420, [0, 1, 1, 0], 0.03, 0.002); b.grit(0.03, 0.18, 12, 1100, 3800, 0.009, 0.2); return drive(scale(b.o, 0.9 / peak(b.o)), 1.6); },
  sever(r, sr) { const b = bench(1.05, sr, r); tear(b, 0, 0.09, 5200, 900, 0.7, 1, 1200, [0, 0.8, 0.15, 1, 1, 0]); meat(b, 0.004, 0.7, 1.3, 0.6); snap(b, 0.008, 5, 0.05, (q) => boneModes(q, q.range(600, 1300)), 0.7, 0.8); spurt(b, 0.1, 0.75, 0.55); return drive(scale(b.o, 0.9 / peak(b.o)), 1.8); },
  gush(r, sr) { const b = bench(1.3, sr, r); spurt(b, 0, r.range(0.8, 1.1), 1); b.bubbles(0.1, 0.9, 22, 380, 1800, 0.28, 0.1, 1); return b.o; },
  gurgle(r, sr) { const b = bench(1.5, sr, r), k = r.int(3, 5); for (let i = 0; i < k; i++) { const t = i * 1.15 / k + r.range(0, 0.08); b.bubbles(t, r.range(0.12, 0.26), r.int(12, 22), r.range(170, 330), r.range(900, 1700), 0.8 * (1 - i / (k + 2)), 0.5, 1, 3); tear(b, t, 0.2, 520, 900, 2.2, 0.4 * (1 - i / k), 90, [0, 0, 0.3, 1, 1, 0], 0.05, 0.008); } return b.o; },

  // ---- what a blow is made of ----
  // A real blow is four things one after the other: the edges touching, the thing struck, what it is made of ringing on, and the man behind it
  // being moved. The recipes above are whole blows; these are the parts, laid under and after them by map.ts, a new choice every time.
  /** the first millisecond: two hard edges finding each other, a small dry bite with no note in it */
  crack(r, sr) { const b = bench(0.12, sr, r), k = r.int(1, 3); let t = 0; for (let i = 0; i < k; i++) { const g = 0.75 ** i; b.air(t, r.range(0.003, 0.007), r.range(3000, 6200), 0.6, g, { kind: 'hp', att: 0.00006 }); b.air(t, r.range(0.007, 0.014), r.range(1500, 3100), 0.9, 0.8 * g, { att: 0.0001 }); b.hit(t, 0.00012, blade(r, r.range(70, 130), 0.022, r.range(900, 1600), 1500), 0.22 * g); t += r.range(0.0015, 0.007); } b.thump(0, r.range(260, 380), 1.3, 0.016, 0.45, 0.0006); return drive(scale(b.o, 0.9 / peak(b.o)), 1.8); },
  /** bronze that goes on speaking after the blow has gone: no attack of its own, so it can lie under any of them */
  *ring_out(r, sr, i) {
    const b = bench(1.9, sr, r), big = i & 1, f = big ? r.range(210, 330) : r.range(520, 900), m = big ? plate(r, f, r.range(0.9, 1.4), 1.5) : [...sheet(r, f * 2, r.range(0.8, 1.3)), ...shell(r, f, r.range(0.7, 1.1), 1.4)]; b.hit(0, big ? 0.0006 : 0.0003, m, 0.4); yield;
    if (r.chance(0.5)) b.hit(r.range(0.02, 0.05), 0.0004, m, 0.12, 2, 0.03); const { o } = b, n = Math.round(0.012 * sr), w = TAU * r.range(3.2, 6.5) / sr, d = r.range(0.06, 0.2), p = r.range(0, 6); for (let j = 0; j < o.length; j++) o[j] *= (j < n ? (j / n) ** 1.5 : 1) * (1 - d + d * Math.sin(w * j + p)); return o; // the sheet turns as it rings
  },
  /** the man behind the shield, or inside the armour, taking it: chest and ground, felt more than heard */
  whump(r, sr) { const b = bench(0.42, sr, r); b.thump(0.001, r.range(58, 74), r.range(1.6, 2.1), r.range(0.13, 0.2), 1, 0.003); b.thump(0.002, r.range(128, 176), 1.4, r.range(0.06, 0.09), 0.85, 0.002); b.air(0, r.range(0.05, 0.08), r.range(300, 460), 0.7, 0.9, { kind: 'lp', att: 0.002 }); b.air(0.001, 0.03, r.range(700, 1100), 0.8, 0.5, { att: 0.0012 }); tear(b, 0.012, 0.1, 1300, 600, 0.8, 0.16, 180); return drive(scale(b.o, 0.9 / peak(b.o)), 2.2); },
  /** everything he wears, settling again: scales, buckles, the cheek-piece against the jaw */
  settle(r, sr) { const b = bench(0.62, sr, r), k = r.int(9, 16), f = r.range(1300, 2300); for (let i = 0; i < k; i++) { const u = r.next() ** 1.5; b.hit(0.004 + 0.36 * u, r.range(0.00014, 0.0006), plate(r, f * r.range(0.5, 1.9), r.range(0.03, 0.12), 1.5).slice(0, 12), 0.42 * r.range(0.3, 1) * (1 - 0.7 * u)); } b.grit(0, 0.3, 26, 2400, 6800, 0.012, 0.16, 1.4); b.creak(0.02, 0.16, [0, 210, 1, 90], timber(r, r.range(480, 700), 8, 5), 0.16, [0, 0, 0.2, 1, 1, 0]); return b.o; },
  /** the blade coming out again */
  wet(r, sr) { const b = bench(0.55, sr, r), l = r.range(0.12, 0.2); tear(b, 0.01, l, r.range(900, 1500), r.range(2300, 3400), 1.4, 0.7, 420, [0, 0, 0.35, 0.6, 0.8, 1, 1, 0], 0.05, 0.004); b.bubbles(0.02, l + 0.1, r.int(14, 26), 380, 2400, 0.42, 0.35, 1.2, 3.4); b.grit(l, 0.26, r.int(6, 16), 1100, 3600, 0.007, 0.26, 1.2); /* drops */ b.thump(0.006, 130, 1.3, 0.05, 0.3, 0.004); return b.o; },
  /** wood and hide complaining under the load: straps, rim, the plies of the board */
  strain(r, sr) { const b = bench(0.5, sr, r), t = r.range(0.015, 0.05); b.creak(t, r.range(0.12, 0.26), [0, r.range(120, 220), 0.5, r.range(60, 110), 1, 40], timber(r, r.range(260, 420), 13, 7), 0.7, [0, 0.6, 0.1, 1, 1, 0], 0.45); b.hit(t * 0.4, 0.0012, timber(r, r.range(170, 260), 12, 6), 0.6, r.int(1, 3), 0.03); if (r.chance(0.5)) snap(b, t, r.int(2, 4), 0.07, (q) => timber(q, q.range(800, 1700), 9, 5), 0.3, 0.6); return b.o; },
  /** a man in arms on the move: the shield knocks on his back, the strap gives, the scabbard taps his thigh */
  gear(r, sr) { const b = bench(0.4, sr, r); b.hit(r.range(0, 0.02), 0.0018, timber(r, r.range(190, 300), 11, 6), 0.55); b.thump(0, r.range(110, 150), 1.2, 0.05, 0.35, 0.004); b.creak(0.02, r.range(0.1, 0.18), [0, 90, 0.5, 150, 1, 70], timber(r, r.range(520, 760), 8, 5), 0.3, [0, 0, 0.4, 1, 1, 0], 0.4); tear(b, 0, 0.18, 1500, 1000, 0.7, 0.3, 240, [0, 0, 0.3, 1, 1, 0]); rattle(b, 0.01, 0.16, r.int(2, 4), 0.4, r.range(1500, 2400)); return b.o; },
  /** a standard cracking in the wind: a bow wave runs down the cloth and snaps at the free edge */
  flap(r, sr) { const b = bench(1.1, sr, r), k = r.int(3, 6); let t = 0.02; for (let i = 0; i < k; i++) { const g = r.range(0.35, 1), l = r.range(0.09, 0.17); tear(b, t, l, r.range(320, 520), r.range(900, 1500), 0.7, 0.6 * g, 300, [0, 0, 0.75, 1, 1, 0], 0.5, 0.004); b.air(t + l * 0.8, r.range(0.018, 0.035), r.range(800, 1700), 0.7, g, { att: 0.0012 }); b.thump(t + l * 0.8, r.range(105, 150), 1.3, 0.04, 0.4 * g, 0.002); t += l + r.range(0.02, 0.09); } return b.o; },
  /** two horses and a car on dry ground, coming past: hooves in fours, the axle's long groan, the tyre finding every stone */
  *gallop(r, sr) {
    const L = 4.6, b = bench(L, sr, r), e = (t: number) => Math.exp(-(((t - L / 2) / 1.25) ** 2)), beat = r.range(0.4, 0.46);
    for (const h of [0, r.range(0.09, 0.2)]) { const f = r.range(88, 108); for (let t = 0.05 + h; t < L - 0.4; t += beat * r.range(0.97, 1.03)) for (const d of [0, 0.1, 0.17, 0.25]) { const a = e(t + d) * r.range(0.6, 1); if (a < 0.03) continue; const q = t + d * beat / 0.43; b.thump(q, f * r.range(0.9, 1.12), 1.5, 0.08, a, 0.0025); b.air(q, 0.03, r.range(600, 1000), 0.8, 0.6 * a, { att: 0.001 }); b.grit(q, 0.09, 6, 1100, 4200, 0.005, 0.13 * a); } yield; }
    const { o, n } = b, A = new Svf2(150, 0.8, sr), B = new Svf2(900, 0.7, sr); let g = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; if (i % 300 === 0) g += (r.next() ** 2 * 2 - g) * 0.35; const x = n.pink() * 3, w = e(t); o[i] += w * (0.55 * A.band(x) + 0.3 * g * B.band(x)); } yield;
    for (let k = 0; k < 26; k++) { const t = r.range(0.3, L - 0.4); b.hit(t, 0.001, timber(r, r.range(220, 480), 13, 6), 0.4 * e(t) * r.next(), 1, 0.03); } b.creak(0.5, L - 1, [0, 34, 0.5, 46, 1, 28], timber(r, r.range(480, 620), 26, 6, 0.12), 0.12, [0, 0, 0.5, 1, 1, 0], 0.15); rattle(b, L * 0.25, L * 0.5, 16, 0.2, 1500); return b.o;
  },
  /** two lines of shields running into each other: it starts at one end and travels, and the shove comes after */
  *wall_crash(r, sr) {
    const b = bench(2.8, sr, r), N = 46; for (let i = 0; i < N; i++) { const u = Math.abs(r.gauss()) * 0.16, t = 0.03 + u, a = r.range(0.25, 1) * Math.exp(-u * 2.4), w = r.next(); if (w < 0.45) { b.hit(t, 0.0008, plate(r, r.range(105, 190), r.range(0.2, 0.45), 0.9), 0.24 * a); b.thump(t, r.range(62, 88), 1.6, 0.17, 0.75 * a); } else if (w < 0.8) { b.hit(t, 0.001, timber(r, r.range(150, 290), 15), 0.6 * a); b.air(t, 0.025, r.range(700, 1500), 0.7, 0.5 * a, { att: 0.0006 }); } else b.hit(t, 0.0002, blade(r, r.range(34, 62), 0.4, r.range(480, 760)), 0.24 * a, 2, 0.014); if (i % 8 === 0) yield; }
    b.thump(0.05, 41, 1.8, 0.7, 1.3, 0.008); b.air(0.03, 0.35, 420, 0.6, 1, { kind: 'lp', att: 0.02 }); yield; rattle(b, 0.12, 1.1, 22, 0.16, 1500); yield;
    for (let k = 0; k < 7; k++) b.creak(r.range(0.2, 1.4), r.range(0.3, 0.7), [0, 130, 0.5, 60, 1, 38], timber(r, r.range(170, 380), 16, 6, 0.12), 0.24, [0, 0, 0.2, 1, 1, 0], 0.4); yield; b.grit(0.1, 1.9, 90, 900, 4200, 0.008, 0.14, 1.2); tear(b, 0.15, 1.8, 900, 500, 0.6, 0.5, 260, [0, 0, 0.15, 1, 0.5, 0.6, 1, 0], 0.4, 0.006); /* a thousand soles sliding back */ return drive(scale(b.o, 0.9 / peak(b.o)), 2);
  },

  // ---- falling ----
  bodyfall(r, sr) {
    const b = bench(1, sr, r), t1 = r.range(0.07, 0.14), t2 = t1 + r.range(0.09, 0.17); b.thump(0, r.range(78, 95), 1.5, 0.12, 0.55); b.air(0, 0.05, 420, 0.7, 0.5, { kind: 'lp', att: 0.004 });
    b.thump(t1, r.range(46, 56), 1.8, 0.24, 1.1, 0.004); b.air(t1, 0.08, 360, 0.7, 1, { kind: 'lp', att: 0.003 }); b.air(t1 + 0.002, 0.045, 950, 0.7, 0.4, { att: 0.002 }); b.thump(t2, r.range(95, 120), 1.4, 0.08, 0.4); b.air(t2, 0.03, 1100, 0.8, 0.3, { att: 0.001 });
    b.air(t1 + 0.001, 0.018, r.range(1500, 2200), 0.8, 0.42, { att: 0.0004 }); b.air(t2, 0.014, 2400, 0.8, 0.22, { att: 0.0004 }); /* cloth and skin slapping the ground: without it a small speaker hears nothing at all */ tear(b, 0.02, 0.36, 1500, 700, 0.7, 0.24, 160, [0, 0, 0.25, 1, 1, 0]); b.grit(t1, 0.45, 40, 900, 5200, 0.006, 0.12, 1.6); return drive(scale(b.o, 0.9 / peak(b.o)), 1.7);
  },
  /** First the thud, then the rattle: the man, his plates, his helmet, and the shield settling on its rim. */
  *armourfall(r, sr, i) {
    const big = i % 2, b = bench(big ? 2.7 : 1.7, sr, r), t1 = r.range(0.05, 0.1); b.thump(0, 86, 1.5, 0.12, 0.5); b.thump(t1, 45, 1.9, 0.28, 1.15, 0.004); b.air(t1, 0.09, 340, 0.7, 0.9, { kind: 'lp', att: 0.003 }); b.grit(t1, 0.5, 36, 900, 5000, 0.006, 0.1);
    const cu = plate(r, r.range(185, 235), 0.16, 0.9), gr = plate(r, r.range(430, 560), 0.09), he = shell(r, r.range(370, 460), big ? 0.55 : 0.36);
    b.hit(t1 + 0.004, 0.0009, cu, 0.4, 3, 0.05, 0.05, 0.08); b.hit(t1 + r.range(0.07, 0.12), 0.0007, gr, 0.3, 2, 0.05); b.hit(t1 + r.range(0.14, 0.24), 0.0007, gr, 0.24, 2, 0.06); b.hit(t1 + r.range(0.18, 0.28), 0.0008, cu, 0.2, 2, 0.05); yield;
    let t = t1 + r.range(0.12, 0.24), a = 0.42, d = r.range(0.17, 0.24); for (let k = 0; k < 5; k++) { b.hit(t, 0.0005, he, a, 1, 0.02, 0.08, 0.02); b.thump(t, 150, 1.2, 0.05, a * 0.5); t += d; d *= r.range(0.52, 0.68); a *= r.range(0.42, 0.6); } yield;
    rattle(b, t1, 0.7, 12, 0.14); tear(b, 0.03, 0.4, 1600, 700, 0.8, 0.2, 180, [0, 0, 0.2, 1, 1, 0]);
    if (big) { // a round shield left to itself rings down on its rim ever faster
      const sh = plate(r, r.range(104, 138), 1.0, 1.1), sh2 = sh.map((m) => ({ f: m.f, t: m.t * 0.6, g: m.g * r.range(0.2, 1.1) * r.sign() })); let s = r.range(0.26, 0.36), dt = r.range(0.17, 0.2), g = 0.36, k = 0; b.hit(s, 0.0006, sh, g, 1, 0.03, 0.06, 0.03); b.thump(s, 72, 1.4, 0.14, 0.5); yield;
      while (dt > 0.021 && s < 2.2) { s += dt; dt *= r.range(0.83, 0.9); g *= 0.865; b.hit(s, 0.0007, k++ & 1 ? sh : sh2, g, 0, 0, 0.05, 0.012); b.air(s, 0.02, 700, 0.8, g * 0.35); if ((k & 3) === 0) yield; }
    }
    return drive(scale(b.o, 0.9 / peak(b.o)), 1.7);
  },
  *helmet_roll(r, sr) {
    const b = bench(2.5, sr, r), m = shell(r, r.range(390, 480), r.range(0.24, 0.34), 1.3), v = () => { const k = r.range(0.985, 1.015); return m.map((x) => ({ f: x.f * k, t: x.t * r.range(0.6, 1.1), g: x.g * r.range(0.05, 1.3) })); };
    let t = 0, a = 1, d = r.range(0.2, 0.27); for (let k = 0; k < 4; k++) { b.hit(t, 0.0006, v(), a * 0.5, 1, 0.015); b.thump(t, 165, 1.2, 0.05, a * 0.5); b.air(t, 0.012, 1900, 0.8, a * 0.3); t += d; d *= r.range(0.55, 0.68); a *= r.range(0.55, 0.72); } yield;
    let rate = r.range(8, 10), k = 0; a = 0.42; while (t < 1.95) { b.hit(t, 0.0011, v(), a * (k++ & 1 ? 0.45 : 1) * 0.5); b.thump(t, 130, 1.1, 0.03, a * 0.2); t += 1 / rate * r.range(0.85, 1.15); rate *= 0.955; a *= 0.88; if ((k & 3) === 0) yield; }
    const f = sec(1.5, sr), n = b.n; let l = 0; for (let i = 0; i < f.length; i++) { l += 0.08 * (n.white() - l); const u = i / f.length; f[i] = l * 0.05 * Math.sin(PI * u ** 0.6) * (0.6 + 0.4 * Math.sin(TAU * 7 * u * 1.5)); } modal(b.o, sr, 0.4, f, m, 0.16); return b.o;
  },

  // ---- feet ----
  st_dirt(r, sr) { const b = bench(0.3, sr, r), g = r.range(0.05, 0.08); b.thump(0, r.range(88, 118), 1.4, 0.07, 0.75, 0.004); b.air(0, 0.045, r.range(420, 700), 0.7, 0.75, { kind: 'lp', att: 0.004 }); b.air(g, 0.04, r.range(600, 950), 0.8, 0.35, { att: 0.006 }); b.grit(0, 0.12, 40, 1300, 6000, 0.004, 0.1, 1.2); tear(b, 0.01, 0.12, 2300, 1500, 0.7, 0.17, 900, [0, 0, 0.3, 1, 1, 0], 0.2, 0.002); return b.o; },
  st_sand(r, sr) { const b = bench(0.34, sr, r), l = r.range(0.17, 0.24); tear(b, 0, l, r.range(2900, 3800), r.range(1700, 2300), 0.6, 0.8, 2600, [0, 0, 0.22, 1, 0.45, 0.45, 0.6, 0.6, 1, 0], 0.25, 0.0012); b.thump(0.006, r.range(72, 95), 1.3, 0.08, 0.6, 0.008); b.air(0, 0.07, 420, 0.7, 0.5, { kind: 'lp', att: 0.012 }); return b.o; },
  st_stone(r, sr) { const b = bench(0.28, sr, r), t = r.range(0.055, 0.085); b.hit(0, 0.0011, [{ f: r.range(620, 900), t: 0.028, g: 1 }, { f: r.range(1500, 2100), t: 0.017, g: 0.8 }, { f: r.range(2900, 3900), t: 0.01, g: 0.5 }], 0.7); b.thump(0, r.range(125, 165), 1.3, 0.05, 0.55); b.air(0, 0.02, 2200, 0.8, 0.6, { att: 0.0007 }); b.air(t, 0.03, r.range(1300, 1900), 0.7, 0.45, { att: 0.002 }); b.hit(t, 0.0016, [{ f: 540, t: 0.02, g: 1 }], 0.25); b.grit(0.01, 0.12, 9, 2200, 6500, 0.005, 0.14); return b.o; },
  st_wood(r, sr) { const b = bench(0.36, sr, r), m = timber(r, r.range(105, 140), 13); b.hit(0, 0.0022, m, 1); b.thump(0, r.range(82, 100), 1.2, 0.12, 0.6); b.air(0, 0.022, 1200, 0.8, 0.45, { att: 0.001 }); b.hit(r.range(0.06, 0.09), 0.003, m, 0.45); if (r.chance(0.35)) b.creak(0.05, 0.16, [0, 70, 1, 120], timber(r, 500, 12, 5), 0.12, [0, 0, 0.4, 1, 1, 0]); return b.o; },
  st_water(r, sr) { const b = bench(0.55, sr, r); b.air(0, 0.11, 900, 0.6, 0.8, { att: 0.006, f1: 2100 }); b.thump(0, 105, 1.4, 0.08, 0.5, 0.004); tear(b, 0.01, 0.28, 3800, 2300, 0.6, 0.4, 700, [0, 0, 0.12, 1, 1, 0], 0.1, 0.003); b.bubbles(0.01, 0.34, 34, 420, 2800, 0.4, 0.12, 1.2); return b.o; },
  st_grass(r, sr) { const b = bench(0.32, sr, r), l = r.range(0.15, 0.22); tear(b, 0, l, r.range(3600, 4800), r.range(2600, 3400), 0.7, 0.55, 420, [0, 0, 0.3, 1, 0.6, 0.6, 1, 0], 0.16, 0.004); b.thump(0.004, r.range(80, 105), 1.3, 0.07, 0.55, 0.006); b.air(0, 0.05, 480, 0.7, 0.45, { kind: 'lp', att: 0.006 }); b.grit(0, 0.12, 8, 2600, 7000, 0.004, 0.12); return b.o; },
  st_mud(r, sr) { const b = bench(0.42, sr, r); b.thump(0, r.range(70, 90), 1.5, 0.1, 0.7, 0.005); b.air(0, 0.06, 520, 0.8, 0.7, { kind: 'lp', att: 0.005 }); b.bubbles(0.01, 0.22, 18, 230, 1300, 0.5, 0.4, 1, 2.6); tear(b, 0.1, 0.18, 480, 1300, 2.4, 0.5, 240, [0, 0, 0.6, 1, 0.85, 0.7, 1, 0], 0.05, 0.005); b.hit(r.range(0.25, 0.3), 0.0012, [{ f: r.range(560, 760), t: 0.018, g: 1 }], 0.3); return b.o; },
  jingle(r, sr) { const b = bench(0.3, sr, r); rattle(b, 0, 0.1, r.int(4, 7), 0.6, r.range(1700, 2900)); b.air(0, 0.03, 1100, 0.8, 0.22, { att: 0.003 }); b.creak(0.01, 0.08, [0, 160, 1, 110], timber(r, 620, 8, 4), 0.07, [0, 0, 0.5, 1, 1, 0]); return b.o; },
  slide(r, sr) { const b = bench(0.75, sr, r), l = r.range(0.45, 0.6); tear(b, 0, l, 2100, 1200, 0.6, 0.9, 1500, [0, 0, 0.1, 1, 0.5, 0.6, 1, 0], 0.22, 0.002); b.air(0, l * 0.8, 380, 0.7, 0.5, { kind: 'lp', att: 0.03 }); b.grit(0, l, 60, 1200, 5500, 0.005, 0.22, 1.1); return b.o; },
  roll(r, sr) { const b = bench(0.85, sr, r); let t = 0; for (let k = 0; k < 4; k++) { b.thump(t, r.range(66, 98), 1.4, 0.11, 0.7 * (k === 1 ? 1.3 : 1), 0.005); b.air(t, 0.05, 500, 0.7, 0.55, { kind: 'lp', att: 0.005 }); t += r.range(0.1, 0.17); } tear(b, 0, 0.55, 1500, 900, 0.6, 0.4, 300, [0, 0, 0.2, 1, 0.7, 0.7, 1, 0], 0.15); b.grit(0.05, 0.5, 34, 1000, 5000, 0.006, 0.16, 1); return b.o; },
  jump(r, sr) { const b = bench(0.36, sr, r); b.thump(0, 92, 1.3, 0.07, 0.6, 0.005); tear(b, 0, 0.2, 1700, 900, 0.7, 0.4, 260, [0, 0, 0.35, 1, 1, 0]); b.grit(0, 0.12, 22, 1200, 5200, 0.005, 0.2); b.whoosh(0.03, 0.26, 420, 0.9, 0.3, 0.4, 1.6, 0.6); return b.o; },
  land(r, sr) { const b = bench(0.55, sr, r); b.thump(0, r.range(58, 72), 1.7, 0.17, 1, 0.003); b.thump(r.range(0.03, 0.05), 85, 1.4, 0.1, 0.5, 0.003); b.air(0, 0.07, 480, 0.7, 0.9, { kind: 'lp', att: 0.002 }); b.air(0.001, 0.03, 1300, 0.8, 0.35); b.grit(0, 0.26, 48, 1100, 5600, 0.006, 0.2, 1.5); tear(b, 0.02, 0.24, 1600, 800, 0.7, 0.25, 260); return drive(scale(b.o, 0.9 / peak(b.o)), 1.5); },
  splash(r, sr) { const b = bench(1.5, sr, r); b.air(0, 0.2, 700, 0.5, 1, { att: 0.004, f1: 1800 }); b.thump(0, 72, 1.7, 0.18, 0.8, 0.004); tear(b, 0.02, 0.9, 3600, 1900, 0.5, 0.6, 900, [0, 0.4, 0.1, 1, 0.4, 0.4, 1, 0], 0.16, 0.003); b.bubbles(0.02, 0.9, 110, 260, 3000, 0.42, 0.12, 1.5); b.grit(0.25, 1, 60, 1500, 6000, 0.004, 0.09, 1.1); return b.o; },

  // ---- bow and spear ----
  bow_draw(r, sr) { const b = bench(1.15, sr, r), m = [...timber(r, r.range(330, 420), 9, 7), ...timber(r, r.range(210, 260), 8, 7)]; b.creak(0, 1, [0, 34, 0.7, 62, 1, 26], m, 0.6, [0, 0, 0.15, 0.5, 0.85, 1, 1, 0], 0.4); b.creak(0.1, 0.85, [0, 180, 1, 330], timber(r, 900, 14, 5), 0.1, [0, 0, 0.7, 1, 1, 0], 0.5); tear(b, 0, 0.9, 1700, 2500, 0.8, 0.1, 200, [0, 0.2, 0.8, 1, 1, 0]); return b.o; },
  bow_loose(r, sr) {
    const b = bench(0.75, sr, r), f = r.range(104, 132); b.hit(0, 0.0012, [1, 2.02, 3.05, 4.1, 5.2, 6.4, 7.9].map((k, i) => ({ f: f * k, t: 0.24 / (1 + i * 0.4), g: 1 / (1 + i * 0.45) })), 0.8); b.thump(0, 74, 1.7, 0.09, 0.7);
    b.hit(0.0008, 0.0004, timber(r, 420, 14), 0.4); b.air(0, 0.014, 2600, 0.8, 0.9, { att: 0.0002 }); b.whoosh(0.004, 0.2, 1500, 1.4, 0.4, 0.2, 1.6, 0.1); b.creak(0.03, 0.12, [0, 90, 1, 60], timber(r, 700, 9, 4), 0.1, [0, 1, 1, 0]); return b.o;
  },
  /** Fletching hiss with its pitch falling as it goes by. */
  arrow_by(r, sr) {
    const b = bench(0.5, sr, r), { o, n } = b, A = new Svf2(2000, 6, sr), B = new Svf2(3000, 3, sr), v = r.range(46, 58), d0 = r.range(0.7, 1.5), f0 = r.range(1500, 2300), fl = r.range(70, 105), N = o.length, tc = 0.2;
    for (let i = 0; i < N; i++) { const t = i / sr - tc, x = v * t, d = Math.sqrt(x * x + d0 * d0); if ((i & 7) === 0) { const dop = 343 / (343 + v * (x / d)); A.set(f0 * dop, 7, sr); B.set(f0 * 2.3 * dop, 2, sr); } const w = n.white(), a = (d0 / d) ** 1.35; o[i] = a * (2.2 * A.band(w) * (1 + 0.5 * Math.sin(TAU * fl * i / sr)) + B.band(w) * 0.8); }
    b.whoosh(tc - 0.07, r.range(0.13, 0.18), r.range(520, 760), 1.3, 0.8, 0.45, 2, 0.8); /* the air it pushes aside, felt on the cheek */ if (r.chance(0.5)) b.hit(tc - 0.03, 0.0014, timber(r, r.range(160, 230), 22, 5), 0.12, 5, 0.018); /* the shaft still bending from the string */ return b.o;
  },
  arrow_wood(r, sr) { const b = bench(0.85, sr, r); b.hit(0, 0.0006, timber(r, r.range(260, 380), 18), 0.9); b.air(0, 0.012, 2300, 0.8, 0.8, { att: 0.0002 }); b.thump(0, 118, 1.4, 0.07, 0.6); quiver(b, 0.004, r.range(46, 62), 0.5, 0.5); return drive(scale(b.o, 0.9 / peak(b.o)), 1.4); },
  arrow_dirt(r, sr) { const b = bench(0.5, sr, r); b.thump(0, 112, 1.5, 0.06, 0.8); b.air(0, 0.03, 700, 0.7, 0.8, { att: 0.0006 }); b.grit(0, 0.16, 26, 1200, 5200, 0.005, 0.22); quiver(b, 0.004, r.range(38, 50), 0.26, 0.35); return b.o; },
  arrow_hard(r, sr) { const b = bench(0.6, sr, r); b.hit(0, 0.00016, blade(r, r.range(85, 120), 0.16, 1500, 1600), 0.5, 3, 0.018); b.hit(0, 0.0005, timber(r, r.range(420, 640), 15), 0.6, 3, 0.05); b.air(0, 0.01, 4200, 0.7, 0.7, { att: 0.0001 }); snap(b, 0.02, 2, 0.05, (q) => timber(q, q.range(700, 1200), 9, 5), 0.25); return b.o; },
  spear_throw(r, sr) { const b = bench(0.6, sr, r); b.whoosh(0, 0.42, 340, 1.5, 1, 0.35, 1.8, 0.9); tear(b, 0, 0.16, 1500, 900, 0.8, 0.25, 240); const { o, sr: s } = b; for (let i = 0; i < o.length; i++) o[i] *= 1 + 0.22 * Math.sin(TAU * 27 * i / s); return o; },
  spear_wood(r, sr) { const b = bench(1.15, sr, r); b.hit(0, 0.0009, timber(r, r.range(150, 210), 20), 1); b.thump(0, 72, 1.7, 0.16, 0.9); b.air(0, 0.016, 1900, 0.8, 0.8, { att: 0.0003 }); snap(b, 0.002, 3, 0.03, (q) => timber(q, q.range(520, 900), 9, 5), 0.35); quiver(b, 0.006, r.range(19, 26), 0.8, 0.7); return drive(scale(b.o, 0.9 / peak(b.o)), 1.7); },
  spear_dirt(r, sr) { const b = bench(0.95, sr, r); b.thump(0, 66, 1.7, 0.14, 1); b.air(0, 0.05, 520, 0.7, 0.9, { kind: 'lp', att: 0.001 }); b.grit(0, 0.26, 44, 900, 4800, 0.006, 0.24); quiver(b, 0.006, r.range(16, 22), 0.6, 0.6); return drive(scale(b.o, 0.9 / peak(b.o)), 1.4); },

  // ---- gear ----
  draw_blade(r, sr) {
    const b = bench(1, sr, r), l = r.range(0.3, 0.42), m = blade(r, r.range(44, 58), r.range(0.45, 0.65), r.range(560, 760), 1700); tear(b, 0, l, 1500, 3400, 0.9, 0.55, 1100, [0, 0, 0.25, 0.5, 0.85, 1, 1, 0], 0.2, 0.0016);
    const f = sec(l, sr), n = b.n; for (let i = 0; i < f.length; i++) { const u = i / f.length; f[i] = n.white() * 0.035 * u * u; } modal(b.o, sr, 0, f, m, 1); b.hit(l, 0.0003, m, 0.2, 1, 0.01, 0.2, 0.02); b.hit(0, 0.0012, timber(r, 420, 14), 0.25); return b.o;
  },
  sheathe(r, sr) { const b = bench(0.7, sr, r), l = r.range(0.28, 0.36); b.hit(0, 0.0004, blade(r, 60, 0.1, 800), 0.12); tear(b, 0.01, l, 3000, 1300, 0.9, 0.5, 900, [0, 0.4, 0.3, 1, 1, 0.4], 0.2, 0.0018); b.hit(l + 0.01, 0.0012, timber(r, r.range(260, 330), 16), 0.7, 1, 0.02); b.thump(l + 0.01, 120, 1.2, 0.06, 0.4); b.hit(l + 0.01, 0.0003, blade(r, 70, 0.08, 900), 0.12); return b.o; },
  pickup(r, sr) { const b = bench(0.42, sr, r); tear(b, 0, 0.16, 1500, 2200, 0.8, 0.4, 260, [0, 0, 0.3, 1, 1, 0]); b.hit(r.range(0.05, 0.09), 0.0008, timber(r, 360, 14), 0.4); rattle(b, 0.04, 0.14, 4, 0.3); b.thump(0.05, 130, 1.2, 0.05, 0.3); return b.o; },
  strap(r, sr) { const b = bench(0.75, sr, r); b.creak(0, 0.34, [0, 60, 0.6, 130, 1, 50], timber(r, r.range(480, 640), 10, 6), 0.5, [0, 0, 0.4, 1, 1, 0], 0.5); tear(b, 0.02, 0.3, 1300, 2100, 0.8, 0.3, 300, [0, 0, 0.5, 1, 1, 0]); const t = r.range(0.36, 0.46); b.hit(t, 0.0005, plate(r, 1500, 0.06), 0.3, 2, 0.02); b.air(t, 0.02, 1500, 0.8, 0.4); return b.o; },
  *whet(r, sr) {
    const b = bench(1.35, sr, r), n = b.n; for (let k = 0; k < 2; k++) { const at = k * r.range(0.56, 0.66), l = r.range(0.34, 0.42), m = blade(r, 50 + k * 4, 0.28, 700, 2300), f = sec(l, sr); let g = 0; for (let i = 0; i < f.length; i++) { const u = i / f.length; if (i % 90 === 0) g = 0.4 + 0.6 * r.next(); f[i] = n.white() * 0.07 * g * Math.sin(PI * u ** 0.7); } modal(b.o, sr, at, f, m, 1); tear(b, at, l, 3400, 5600, 1, 0.5, 2200, [0, 0, 0.2, 0.8, 0.8, 1, 1, 0], 0.4, 0.001); yield; }
    return b.o;
  },
  hammer(r, sr) { const b = bench(1.1, sr, r), m = blade(r, r.range(70, 95), r.range(0.4, 0.7), r.range(1050, 1400), 900); b.hit(0, 0.00025, m, 0.5); b.thump(0, 150, 1.3, 0.09, 0.8); b.hit(0, 0.0009, plate(r, 520, 0.09), 0.4); b.air(0, 0.008, 3800, 0.7, 0.6, { att: 0.0001 }); let t = r.range(0.13, 0.17); for (let k = 0; k < r.int(1, 3); k++) { b.hit(t, 0.0003, m, 0.16 / (k + 1)); t += r.range(0.07, 0.1); } return b.o; },
  coins(r, sr) { const b = bench(0.75, sr, r), k = r.int(6, 10); for (let i = 0; i < k; i++) b.hit(0.42 * r.next() ** 1.4, 0.00012, plate(r, r.range(2300, 3600), r.range(0.1, 0.22), 3).slice(0, 8), 0.5 * r.range(0.3, 1), 1, 0.02); b.air(0, 0.03, 2600, 0.8, 0.2); return b.o; },
  dice(r, sr) { const b = bench(0.85, sr, r); let t = 0; for (let i = 0; i < 9; i++) { b.hit(t, 0.0003, boneModes(r, r.range(1300, 2300)), 0.7 * 0.86 ** i); b.hit(t, 0.0016, timber(r, 210, 12, 5), 0.35 * 0.86 ** i); t += r.range(0.03, 0.11) * (i > 5 ? 0.6 : 1); } return b.o; },
  pour(r, sr) { const b = bench(2.1, sr, r); for (let k = 0; k < 9; k++) { const u = k / 9; b.bubbles(u * 1.6, 0.26, 26, 380 + u * 420, 1500 + u * 1600, 0.4 * Math.min(1, (1 - u) * 4), 0.1, 1); } tear(b, 0, 1.8, 1700, 2900, 0.7, 0.24, 900, [0, 0, 0.08, 1, 0.8, 0.8, 1, 0], 0.4, 0.003); tear(b, 0.05, 1.75, 420, 980, 5, 0.3, 160, [0, 0, 0.1, 1, 0.85, 0.8, 1, 0], 0.4, 0.006); return b.o; },
  *door(r, sr) { const b = bench(1.5, sr, r); b.hit(0, 0.0007, timber(r, 480, 14), 0.4, 2, 0.03); b.creak(0.08, 0.75, [0, 24, 0.4, 52, 0.8, 38, 1, 18], timber(r, r.range(360, 460), 24, 8, 0.2), 0.5, [0, 0, 0.2, 1, 0.8, 0.6, 1, 0], 0.3); yield; b.thump(0.95, 62, 1.5, 0.22, 1); b.hit(0.95, 0.0018, timber(r, 95, 15), 0.9, 1, 0.03); b.air(0.95, 0.04, 700, 0.7, 0.5); b.hit(1.02, 0.0006, timber(r, 520, 13), 0.3); return b.o; },
  drum(r, sr) { const b = bench(1.9, sr, r); bigDrum(b, 0, r.range(50, 56), 1); return drive(scale(b.o, 0.9 / peak(b.o)), 1.6); },

  // ---- great things ----
  *gate_creak(r, sr) {
    const b = bench(3.6, sr, r); b.creak(0, 3.2, [0, 11, 0.3, 26, 0.55, 17, 0.8, 33, 1, 9], timber(r, r.range(118, 150), 30, 9, 0.4), 1, [0, 0, 0.15, 0.8, 0.5, 1, 0.85, 0.9, 1, 0], 0.35); yield;
    b.creak(0.2, 2.8, [0, 55, 0.4, 140, 0.7, 90, 1, 60], timber(r, r.range(560, 760), 34, 7, 0.3), 0.35, [0, 0, 0.3, 1, 0.5, 0.25, 0.8, 0.9, 1, 0], 0.22); yield; b.air(0.1, 3, 90, 0.8, 0.5, { kind: 'lp', att: 0.9 }); for (let k = 0; k < 5; k++) b.hit(r.range(0.2, 3), 0.003, timber(r, 88, 16), 0.4); return b.o;
  },
  *gate_boom(r, sr) {
    const b = bench(3.8, sr, r); b.thump(0, 36, 1.9, 1.25, 1.2, 0.004); b.thump(0.012, 61, 1.6, 0.5, 0.9, 0.003); yield; b.hit(0, 0.003, timber(r, 74, 34, 9, 0.8), 1.2, 2, 0.05); b.hit(0.004, 0.0012, timber(r, 210, 20, 9, 0.3), 0.6, 3, 0.04); b.hit(0.01, 0.0006, plate(r, 128, 0.7), 0.3, 3, 0.05); yield;
    b.air(0, 0.12, 520, 0.6, 1, { kind: 'lp', att: 0.002 }); b.air(0, 0.03, 1600, 0.7, 0.6); rattle(b, 0.05, 0.5, 9, 0.16, 1100); b.hit(r.range(0.3, 0.38), 0.0014, timber(r, 160, 22), 0.55, 2, 0.05); b.thump(0.34, 70, 1.4, 0.2, 0.4); yield;
    b.grit(0.1, 1.2, 50, 700, 3600, 0.01, 0.12); b.air(0.02, 1.9, 95, 0.7, 0.7, { kind: 'lp', att: 0.05 }); return drive(scale(b.o, 0.9 / peak(b.o)), 1.9);
  },
  /** Cast bronze alarm bell: hum, prime, tierce, quint and nominal, not quite in tune with each other. */
  *bell(r, sr) {
    const b = bench(8, sr, r), f = 196 * r.range(0.985, 1.015), P: readonly (readonly [number, number, number])[] = [[0.503, 13, 0.4], [1, 10, 0.75], [1.19, 9.5, 1], [1.52, 6, 0.5], [2, 8, 1.15], [2.51, 5.2, 0.7], [2.66, 5, 0.6], [3.02, 4.8, 0.85], [3.37, 3.6, 0.5], [4.17, 3.4, 0.75], [5.44, 2.4, 0.65], [6.8, 1.6, 0.55], [8.2, 1.1, 0.5], [9.7, 0.65, 0.42], [11.6, 0.5, 0.36], [14.2, 0.36, 0.3], [17.1, 0.26, 0.24], [20.6, 0.18, 0.2]];
    for (const [k, t, g] of P) { b.hit(0, 0.00034, [{ f: f * k, t, g }, { f: f * k + r.range(0.4, 1.3) * Math.sqrt(k), t: t * 0.92, g: g * 0.7 }], 0.3); yield; }
    b.air(0, 0.03, 2400, 0.7, 0.7, { att: 0.0003 }); b.thump(0, 105, 1.3, 0.12, 0.45); b.hit(0, 0.0005, plate(r, 420, 0.16), 0.35); return fade(drive(scale(b.o, 0.9 / peak(b.o)), 1.4), sr, 0, 3);
  },
  *fire_flare(r, sr) {
    const b = bench(2, sr, r), { o, n } = b, L = new Svf2(90, 0.7, sr), M = new Svf2(420, 0.7, sr); let fl = 1; for (let i = 0; i < o.length; i++) { const t = i / sr, e = t < 0.16 ? (t / 0.16) ** 1.5 : Math.exp(-(t - 0.16) * 2.6); if ((i & 63) === 0) { fl += (r.range(0.5, 1.5) - fl) * 0.16; M.set(260 + 700 * e, 0.6, sr); } const w = n.pink() * 3; o[i] = e * fl * (2.4 * L.band(w) + 1.5 * M.band(w)); } yield;
    b.air(0.02, 0.8, 2600, 0.5, 0.2, { att: 0.12 }); for (let k = 0; k < 34; k++) { const t = 0.12 + 1.6 * r.next() ** 1.4; b.hit(t, 0.00012, [{ f: r.range(900, 5200), t: r.range(0.003, 0.012), g: 1 }], 0.35 * r.next() ** 2 + 0.04); } return b.o;
  },
  /** Every bend of the channel sends its own N-wave; limbs that lie square to the ear arrive all at once and clap. */
  *thunder(r, sr, i) {
    const L = 6.8, o = sec(L, sr), far = [380, 1300, 700, 2400][i % 4] * r.range(0.8, 1.25), seg = 1300, D: number[] = [], A: number[] = []; let x = far, y = 0, z = r.range(-300, 300), mx = 0, my = 1, mz = 0, d0 = 1e9, left = 0, w = 1;
    for (let k = 0; k < seg; k++) {
      if (--left <= 0) { left = r.int(12, 75); const c = r.next() ** 0.7, h = r.range(0, TAU), climb = k < 520 ? 1 : 0.25; mx = Math.cos(h) * c * 1.5; mz = Math.sin(h) * c * 1.5; my = climb * r.range(0.25, 1.2); w = r.range(0.35, 1.5); }
      const ux = mx + r.gauss() * 0.45, uy = my + r.gauss() * 0.35, uz = mz + r.gauss() * 0.45, st = 5.2; x += ux * st; y = Math.max(0, y + uy * st); z += uz * st; const d = Math.hypot(x, y, z), n = Math.hypot(ux, uy, uz) || 1, c = (ux * x + uy * y + uz * z) / (d * n);
      D.push(d); A.push(w * (0.12 + (1 - c * c) ** 2) / d); if (d < d0) d0 = d;
    }
    for (let k = 0; k < seg; k++) { const wd = 0.0021 + D[k] * 0.0000046, i0 = Math.round(((D[k] - d0) / 340 + 0.015) * sr), n = Math.round(wd * 2 * sr), g = A[k] * r.range(0.4, 1.5); for (let j = 0; j < n && i0 + j < o.length; j++) { const u = j / n * 2 - 1; o[i0 + j] -= g * u * (1 - Math.abs(u) ** 8); } if (k % 300 === 0) yield; }
    // air and distance have eaten the top; the ground adds its own long murmur
    const cut = clamp(5600 - far * 2, 620, 5000); filt(o, sr, 'lp', cut, 0.6); filt(o, sr, 'lp', cut * 1.6, 0.6); filt(o, sr, 'peak', 230, 0.5, 6); yield;
    const n = new Noise(Math.floor(r.next() * 1e9)), lp = new Svf2(55, 0.6, sr), pk = peak(o); let g = 0, e = 0, env = 0; for (let j = 0; j < o.length; j++) { const t = j / sr, a = Math.abs(o[j]) / pk; env = a > env ? a : env * 0.99994; if ((j & 255) === 0) { g += (r.range(0.1, 1) - g) * 0.14; e += (env - e) * 0.02; } o[j] = (o[j] / pk + 0.16 * lp.band(n.pink() * 4) * g * (0.25 + e) * Math.min(1, t * 4)) * Math.min(1, (L - t) / 2.2); }
    return drive(o, 1.6);
  },

  // ---- hands on clay, wood and papyrus: the interface ----
  ui_move(r, sr) { const b = bench(0.12, sr, r); b.hit(0, 0.0009, [{ f: r.range(880, 960), t: 0.03, g: 1 }, { f: r.range(2300, 2600), t: 0.014, g: 0.4 }], 0.6); b.air(0, 0.008, 2400, 0.8, 0.22, { att: 0.0004 }); return b.o; },
  ui_back(r, sr) { const b = bench(0.3, sr, r); b.hit(0, 0.0018, timber(r, 205, 16, 6), 0.8); b.air(0, 0.014, 900, 0.8, 0.3, { att: 0.0008 }); return b.o; },
  ui_page(r, sr) { const b = bench(0.55, sr, r), l = r.range(0.32, 0.44); tear(b, 0, l, 2500, 4200, 0.6, 0.6, 460, [0, 0, 0.25, 0.7, 0.55, 0.3, 0.75, 1, 1, 0], 0.09, 0.0035); tear(b, 0, l, 900, 1300, 0.8, 0.25, 150, [0, 0, 0.5, 1, 1, 0], 0.1, 0.006); return b.o; },
} satisfies Record<string, Recipe>;

/** Arterial: noise that pulses, breaks into drops and patters down. */
function spurt(b: Bench, at: number, len: number, g: number) {
  const { r } = b, k = Math.max(2, Math.round(len / 0.24)); for (let i = 0; i < k; i++) { const t = at + i * len / k, a = g * (1 - i / (k + 1)); tear(b, t, len / k * 1.35, r.range(2500, 3300), 1100, 0.7, 0.7 * a, 900, [0, 0.05, 0.12, 1, 0.45, 0.3, 1, 0], 0.22, 0.003); b.bubbles(t, len / k, 12, 500, 2600, 0.34 * a, 0.12, 1); }
  b.grit(at + 0.12, len, Math.round(38 * len), 900, 3800, 0.006, 0.17 * g, 1);
}
/** A shaft left standing shivers: slow bending vibration heard as a flutter of its own knock. */
function quiver(b: Bench, at: number, f: number, t60: number, g: number) {
  const { o, sr, r, n } = b, i0 = Math.round(at * sr), N = Math.min(o.length - i0, Math.round(t60 * 1.2 * sr)), d = decay(t60, sr), A = new Svf2(f * 7.3, 5, sr), B = new Svf2(f * 13, 4, sr); let e = g, ph = r.next() * 6; const w = TAU * f / sr;
  for (let i = 0; i < N; i++) { e *= d; ph += w * (1 - 0.06 * e / g); const s = Math.sin(ph), q = s * s; o[i0 + i] += e * (0.3 * s + 0.55 * Math.sin(ph * 2.76) * q + 1.5 * (A.band(n.white()) + 0.6 * B.band(n.white())) * q); }
}
/** War drum: a cowhide the width of a man over a hollow trunk. Shared with the music. */
export function bigDrum(b: Bench, at: number, f: number, v: number) {
  const { r } = b, K = [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5, 3.6, 4.06, 4.6, 5.2, 6.1]; b.thump(at, f, 1.28 + 0.2 * v, 1.15, 1.05 * v, 0.003);
  b.hit(at, 0.0019 - 0.001 * v, K.map((k, i) => ({ f: f * k * r.range(0.985, 1.015), t: 0.8 / (1 + i * 0.26), g: r.range(0.6, 1) / (1 + i * 0.1) })), 0.95 * v);
  b.hit(at, 0.0022, [{ f: f * 3.4, t: 0.15, g: 1 }, { f: f * 5.6, t: 0.09, g: 0.8 }, { f: f * 9.1, t: 0.05, g: 0.5 }], 0.75 * v); b.air(at, 0.06, 520, 0.7, 0.85 * v, { att: 0.001 }); b.air(at, 0.022, 1500 + 900 * v, 0.7, 0.6 * v * v, { att: 0.0004 });
}
/** Used by the mixer when a take must be laid over another. */
export const overlay = (a: F32, c: F32, at: number, g: number) => mix(a, c, at, g);
export type FoleyName = keyof typeof FOLEY;
