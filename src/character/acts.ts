// Things people do when they are not killing: how each is sat, stood, held and gestured. Metres for a man of 1.78 m; +x to his left, +z ahead.
import { clamp, smooth } from '../core/math.ts';

const N = 47;
/** Hips, trunk, head, feet and hands, as plain numbers so that one way of being can melt into another. */
export class Stance {
  readonly v = new Float32Array(N);
  constructor() { this.reset(); }
  reset() { const v = this.v; v.fill(0); v[0] = 0.967; this.foot(0, 0.12, 0.074, 0.02, 0, 0.18, 0.1, 0.1, 1); this.foot(1, -0.12, 0.074, -0.02, 0, -0.18, -0.1, 0.1, 1); this.hand(0, 0.26, 0.86, 0.10, 0, -0.3, 0.95, -0.2, -0.95, -0.3, 0); this.hand(1, -0.26, 0.86, 0.10, 0, -0.3, 0.95, 0.2, -0.95, -0.3, 0); v[8] = 0; return this; }
  hips(h: number, z = 0, pitch = 0) { const v = this.v; v[0] = h; v[1] = z; v[2] = pitch; v[8] = 1; return this; }
  trunk(bend: number, twist = 0, side = 0) { const v = this.v; v[3] = bend; v[4] = twist; v[5] = side; return this; }
  head(nod: number, turn = 0) { this.v[6] = nod; this.v[7] = turn; return this; }
  /** how far a shaft has slid down through the fist, and how far round to the front the shield is held */
  carry(slide: number, front = 0) { this.v[45] = slide; this.v[46] = front; return this; }
  /** 0 left, 1 right; px.. = where the knee points */
  foot(s: 0 | 1, x: number, y: number, z: number, pitch: number, yaw: number, px: number, py: number, pz: number) { this.v.set([x, y, z, pitch, yaw, px, py, pz], 11 + s * 8); this.v[8] = 1; return this; }
  /** fist at x,y,z; whatever it holds points along a; the knuckles look along b */
  hand(s: 0 | 1, x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, w = 1) { this.v.set([x, y, z, ax, ay, az, bx, by, bz], 27 + s * 9); this.v[9 + s] = w; return this; }
  both(x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, w = 1) { this.hand(0, x, y, z, ax, ay, az, bx, by, bz, w); return this.hand(1, -x, y, z, -ax, ay, az, -bx, by, bz, w); }
  toward(o: Stance, k: number) { const a = this.v, b = o.v; for (let i = 0; i < N; i++) a[i] += (b[i] - a[i]) * k; }
}
/** People do not sway like weed: they hold still, then look somewhere else, quickly, and hold that. -1..1 */
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
export const glance = (t: number, r: number, every = 3.4, turn = 0.42) => { const q = t / every + r * 17, i = Math.floor(q), a = hash(i + r * 53), b = hash(i + 1 + r * 53), at = 1 - turn / every; return a + (b - a) * smooth((q - i - at) / (1 - at)); };
const S = Math.sin, open = (s: Stance, t: number, k = 1) => { const a = S(t * 1.7) + 0.5 * S(t * 3.1 + 1), b = S(t * 1.3 + 2) + 0.5 * S(t * 2.7); s.hand(0, 0.24 + 0.05 * a * k, 1.12 + 0.07 * Math.max(0, a) * k, 0.30 + 0.05 * b * k, 0.5, 0.2, 0.85, 0.5, 0.8, 0.2, 0.9); s.hand(1, -0.24 + 0.05 * b * k, 1.08 + 0.10 * Math.max(0, b) * k, 0.30 + 0.06 * a * k, -0.5, 0.2, 0.85, -0.5, 0.8, 0.2, 0.9); };
const folded = (s: Stance) => { s.hand(0, -0.10, 1.20, 0.23, -0.9, 0.2, -0.25, -0.25, 0.1, -0.9); s.hand(1, 0.09, 1.16, 0.27, 0.9, 0.2, -0.25, 0.25, 0.1, -0.9); };
const knees = (s: Stance) => { s.hips(0.505, -0.02, 0.02); s.foot(0, 0.12, 0.10, -0.46, 1.25, 0.12, 0.25, -0.9, 0.9); s.foot(1, -0.12, 0.10, -0.46, 1.25, -0.12, -0.25, -0.9, 0.9); };
const kneel = (s: Stance) => { s.hips(0.545, 0, 0.04); s.foot(0, 0.14, 0.074, 0.34, 0, 0.1, 0.18, 0.4, 1); s.foot(1, -0.12, 0.13, -0.40, 1.15, -0.05, -0.12, -0.9, 0.8); };
const seat = (s: Stance, h = 0.45) => { s.hips(h + 0.09, -0.06, -0.05); s.foot(0, 0.17, 0.074, 0.40, 0, 0.22, 0.25, 0.7, 1); s.foot(1, -0.16, 0.074, 0.46, 0, -0.2, -0.25, 0.7, 1); };

/** Nobody stands to attention in the tenth year. What the armed hand does while the rest of him waits: each man has his own way of it, and keeps to it. */
export const PORT = {
  spear(s: Stance, r: number, b = 0) { const q = (Math.abs(r) * 5.17 + 0.11) % 1;
    if (q < 0.30) s.carry(0).hand(1, -0.30, 1.13 + b, 0.17, 0.04, 1, 0.10, -0.15, -0.1, 1); /* upright beside him */
    else if (q < 0.52) { s.carry(0.30, 0.25).hand(1, -0.23, 1.43 + b, 0.27, 0.05, 1, -0.10, -0.1, 0.1, 1); s.v[3] += 0.07; s.v[5] -= 0.05; s.v[6] -= 0.04; } /* hanging on it */
    else if (q < 0.72) s.carry(0.08).hand(1, -0.235, 1.10 + b, 0.27, -0.06, 0.80, -0.62, 0.1, 0.62, 0.8); /* sloped over the shoulder */
    else if (q < 0.88) s.carry(0.06).hand(1, -0.44, 1.19 + b, 0.20, -0.10, 1, 0.06, -0.3, 0.05, 1); /* out at arm's length */
    else s.carry(-0.18, 0.55).hand(1, -0.27, 0.93 + b, 0.16, 0.10, 1, 0.24, -0.1, -0.24, 1); /* low on the shaft, the point leaning toward them */ },
  sword(s: Stance, r: number, b = 0) { const q = (Math.abs(r) * 5.17 + 0.11) % 1;
    if (q < 0.42) s.carry(0).hand(1, -0.29, 0.84, 0.14 + b, 0.10, -0.42, 0.90, -0.2, 0.9, 0.42); /* point down before him */
    else if (q < 0.72) s.carry(0, 0.2).hand(1, -0.245, 1.12, 0.26 + b, -0.05, 0.80, -0.60, 0, 0.60, 0.80); /* flat on his shoulder */
    else if (q < 0.88) s.carry(0).hand(1, -0.32, 0.80, 0.03 + b, -0.10, -0.90, 0.30, -0.2, 0.3, 0.92); /* let hang */
    else s.carry(0, 0.6).hand(1, -0.20, 1.02, 0.30 + b, 0.30, 0.62, 0.72, 0, -0.72, 0.62); /* half ready */ },
};
/** what a man with empty hands does with them, and one who is holding a spear can't */
const HANDS = new Set(['talk', 'listen', 'lean', 'warm', 'look', 'point']);
/** The same, for somebody armed: whatever he is about, the weapon stays in his hand and the shield on his arm, and neither goes through the other. */
export function bearing(s: Stance, act: string, r: number, haft: boolean, bow: boolean, shield: boolean) {
  if (bow && act === 'stand') s.v[9] = s.v[10] = 0; if (!HANDS.has(act)) return; if (bow) { s.v[9] = 0; return; } if (shield) s.v[9] = 0; if (haft) PORT.spear(s, act === 'lean' ? 0.3 : r); else PORT.sword(s, r);
}

/** t seconds since it began; r a number that differs from one person to the next */
export const ACTS: Record<string, (t: number, s: Stance, r: number) => void> = {
  stand: (t, s, r) => { { const g = glance(t, r), l = glance(t - 0.18, r, 3.4, 0.9); s.trunk(0.02 + 0.03 * glance(t, r + 3, 6.1, 1.4), 0.16 * l, 0.03 * S(t * 0.3 + r)); s.head(0.03 + 0.10 * glance(t, r + 1, 4.3), 0.55 * g); } const q = (r * 7.31) % 1; if (q < 0.26) s.both(0.055, 0.93 + 0.004 * S(t * 1.4), 0.262, -0.6, -0.72, 0.1, 0, 0.15, -1); else if (q < 0.44) s.both(0.06, 0.95, -0.262, -0.6, -0.7, 0, 0, 0, -1); else if (q < 0.62) folded(s); else if (q < 0.86) { const a = 0.012 * S(t * 0.9 + r * 5); s.both(0.262, 0.83, 0.06 + a, -0.18, -0.12, 1, -0.1, -1, 0.05); } },
  /** a soldier waiting: his weapon at rest, his weight on one leg, his eyes on the other side */
  post: (t, s, r) => { const w = 0.03 * S(t * 0.31 + r * 5); s.trunk(0.03, 0.14 * glance(t - 0.18, r, 4.2, 0.9), w); s.head(-0.05 + 0.06 * glance(t, r + 1, 5.3), 0.42 * glance(t, r, 4.2)); s.hips(0.955, 0, 0.02); PORT.spear(s, r, 0.004 * S(t * 1.5)); },
  /** down on one knee behind it, because it's going to be a while */
  hunker: (t, s, r) => { kneel(s); s.trunk(0.13 + 0.02 * S(t * 0.6 + r), 0.10 * glance(t - 0.18, r, 4.4, 0.9)); s.head(0.02 + 0.10 * glance(t, r + 1, 5.3), 0.46 * glance(t, r, 4.4)); s.carry(0.22, 0.35).hand(1, -0.27, 1.02, 0.30, 0.04, 1, -0.06, -0.1, 0.1, 1); },
  /** his whole weight on the shaft, and his forehead not far off it */
  slump: (t, s, r) => { const b = S(t * 1.1 + r); s.hips(0.945, -0.06, 0.05); s.foot(0, 0.15, 0.074, 0.14, 0, 0.22, 0.12, 0.1, 1); s.foot(1, -0.13, 0.074, -0.08, 0, -0.2, -0.1, 0.1, 1); s.trunk(0.20 + 0.015 * b, 0.05, -0.05); s.head(0.20 + 0.16 * Math.max(0, glance(t, r, 5.9, 0.8)), 0.24 * glance(t, r + 2, 5.1)); s.carry(0.32, 0.2).hand(1, -0.15, 1.34 + 0.004 * b, 0.36, 0.03, 1, -0.16, -0.1, 0.16, 1); },
  /** turned half round to whoever's next to him */
  turned: (t, s, r) => { const w = r > 0.5 ? 1 : -1; s.hips(0.957, 0, 0.02); s.trunk(0.03, 0.30 * w + 0.05 * S(t * 0.4 + r), 0.04 * w); s.head(0.03 * S(t * 1.9 + r), (0.55 + 0.14 * glance(t, r, 2.9, 0.35)) * w); PORT.spear(s, r, 0.004 * S(t * 1.5)); },
  /** the same with a sword: point down and forward, arm hanging */
  low: (t, s, r) => { ACTS.post(t, s, r); PORT.sword(s, r, 0.01 * S(t * 0.8 + r)); },
  talk: (t, s, r) => { open(s, t + r * 20); s.trunk(0.04 + 0.03 * S(t * 0.9), 0.08 * S(t * 0.6 + r)); s.head(0.05 * S(t * 2.1) + 0.05 * glance(t, r, 1.7, 0.3), 0.14 * glance(t, r + 2, 2.9, 0.35)); },
  listen: (t, s, r) => { folded(s); s.trunk(-0.02, 0.04 * S(t * 0.5 + r)); s.head(0.07 * Math.max(0, S(t * 1.6 + r * 5)) * (glance(t, r, 2.7) > 0 ? 1 : 0.2), 0.16 * glance(t, r + 2, 4.7)); },
  sit: (t, s, r) => { seat(s); s.trunk(0.24 + 0.03 * S(t * 0.7 + r), 0.06 * S(t * 0.33 + r)); s.head(0.05 + 0.08 * glance(t, r + 1, 5.1), 0.42 * glance(t, r, 3.9)); s.both(0.17, 0.665, 0.33, 1, 0, 0.2, 0.1, 1, 0.25); },
  throne: (t, s, r) => { seat(s, 0.5); s.trunk(0.02, 0, 0.03); s.head(0.03, 0.18 * S(t * 0.2 + r)); s.both(0.19, 0.70, 0.36, 1, 0, 0, 0, 1, 0.45); },
  ground: (t, s, r) => { s.hips(0.14, -0.12, -0.18); s.foot(0, 0.15, 0.074, 0.38, 0, 0.1, 0.25, 1, 0.1); s.foot(1, -0.17, 0.074, 0.30, 0, -0.1, -0.35, 1, 0.1); s.trunk(0.32 + 0.02 * S(t * 0.6 + r), 0); s.head(0.12 + 0.08 * glance(t, r + 1, 4.9), 0.42 * glance(t, r, 4.1)); s.hand(0, -0.02, 0.46, 0.36, -0.9, 0.1, 0.1, 0, 0, 1); s.hand(1, 0.02, 0.43, 0.40, 0.9, 0.1, 0.1, 0, 0, 1); },
  squat: (t, s, r) => { s.hips(0.36, -0.10, 0.5); s.foot(0, 0.18, 0.074, 0.06, 0.12, 0.45, 0.6, 0.5, 1); s.foot(1, -0.18, 0.074, 0.03, 0.12, -0.45, -0.6, 0.5, 1); s.trunk(0.55, 0.05 * S(t * 0.5)); s.head(-0.2, 0.2 * S(t * 0.3 + r * 3)); s.both(0.12, 0.42, 0.44, -0.5, -0.1, 0.8, 0.1, -0.8, 0.3); },
  lean: (t, s, r) => { s.hips(0.945, -0.10, -0.03); s.foot(0, 0.12, 0.074, 0.14, 0, 0.2, 0.1, 0.1, 1); s.foot(1, -0.06, 0.074, 0.24, 0, -0.1, -0.2, 0.1, 1); s.trunk(-0.13, 0.03 * S(t * 0.4)); s.head(0.12, 0.5 * glance(t, r, 3.7)); folded(s); },
  warm: (t, s, r) => { s.trunk(0.16 + 0.02 * S(t * 0.8 + r), 0.04 * S(t * 0.5)); s.head(0.22, 0.1 * S(t * 0.3 + r)); const a = 0.02 * S(t * 2.1 + r); s.hand(0, 0.13, 1.00 + a, 0.42, 0.1, 1, 0.2, 0.2, 0, 1); s.hand(1, -0.13, 1.00 - a, 0.42, -0.1, 1, 0.2, -0.2, 0, 1); },
  hammer: (t, s) => { const c = (t * 0.95) % 1, u = c < 0.55 ? smooth(c / 0.55) : 1 - smooth((c - 0.55) / 0.14); s.trunk(0.34 - 0.10 * u, -0.22 * u); s.head(0.2); s.hand(0, 0.10, 0.93, 0.44, 0.4, 0, 0.9, 0, -1, 0); s.hand(1, -0.19 - 0.13 * u, 1.00 + 0.46 * u, 0.42 - 0.16 * u, 0.12 - 0.35 * u, 0.25 + 0.75 * u, 0.95 - 1.15 * u, 0, -0.95 + u, 0.25 + 0.6 * u); },
  whet: (t, s) => { const a = S(t * 4.2); seat(s, 0.36); s.trunk(0.42); s.head(0.2); s.hand(0, 0.14, 0.70, 0.40, -0.9, 0.1, 0.2, 0, 0, 1); s.hand(1, -0.02 - 0.10 * a, 0.74, 0.40, 0.95, 0.12, 0, 0, -1, 0.2); },
  dig: (t, s) => { const c = (t * 0.5) % 1, u = smooth(c / 0.4) * (1 - smooth((c - 0.55) / 0.3)); s.trunk(0.62 - 0.30 * u, 0.3 * u); s.head(0.1); s.hips(0.88, -0.05, 0.25); s.hand(0, 0.10, 0.72 + 0.3 * u, 0.46, 0.1, 0.9, -0.5, 0, 0.5, 0.9); s.hand(1, -0.08, 1.02 + 0.25 * u, 0.26, 0.1, 0.9, -0.5, 0, 0.5, 0.9); },
  stir: (t, s) => { const a = t * 2.4; s.trunk(0.28, 0.06 * S(a)); s.head(0.25); s.hand(1, -0.10 + 0.07 * S(a), 0.96, 0.44 + 0.06 * Math.cos(a), 0, 0.98, -0.2, 0, 0.2, 1); s.hand(0, 0.26, 0.98, 0.14, 0, 0, 1, 0, -1, 0, 0.8); },
  weave: (t, s) => { const a = S(t * 1.5); s.head(-0.05, 0.15 * a); s.trunk(0.03, 0.1 * a); s.hand(0, 0.19 + 0.05 * a, 1.20, 0.40, 1, 0.25, 0, 0, 0.6, -0.8); s.hand(1, -0.15 + 0.09 * a, 1.27 + 0.05 * S(t * 3), 0.42, -1, 0.25, 0, 0, 0.6, -0.8); },
  wash: (t, s) => { const a = S(t * 5); s.trunk(0.70, 0.05 * a); s.head(0.1); s.hips(0.86, -0.08, 0.28); s.both(0.12 + 0.05 * a, 0.70 + 0.04 * a, 0.48, 0.5, 0.2, 0.8, 0, -1, 0.2); },
  carry: (t, s) => { s.trunk(0.03, 0, -0.07 + 0.01 * S(t * 0.8)); s.head(0.02, -0.20); s.hand(0, 0.375, 1.585, 0.03, 0.28, 0.10, 1, -0.30, 1, 0); },
  burden: (t, s) => { s.trunk(-0.08 + 0.01 * S(t)); s.both(0.17, 1.06, 0.36, -0.6, 0.1, 0.8, 0.3, 0.1, 0.9); },
  sleep: (t, s, r) => { const b = 0.02 * S(t * 1.3 + r); s.hips(0.12, 0, -1.48); s.foot(0, 0.13, 0.10, 0.84, -1.2, 0.3, 0.3, 1, 0); s.foot(1, -0.12, 0.10, 0.80, -1.2, -0.4, -0.5, 1, 0); s.trunk(-1.50 + b); s.head(0.12, 0.3 * (r - 0.5)); s.hand(0, 0.10, 0.27, -0.20, -0.9, 0, -0.3, 0, -1, 0); s.hand(1, -0.36, 0.08, -0.05, 0.2, 0.1, 0.9, 0, -1, 0); },
  kneel: (_, s) => { kneel(s); s.trunk(0.10); s.head(0.12); s.hand(0, 0.15, 0.62, 0.30, -0.5, 0.1, 0.8, 0, -1, 0.1); },
  knees: (_, s) => { knees(s); s.trunk(0.14); s.head(0.22); },
  kneesB: (t, s) => { kneel(s); s.trunk(0.46 + 0.03 * S(t * 3)); s.head(0.30); s.hand(1, -0.26, 0.07, 0.46, 0.1, -0.2, 1, 0, -1, 0.1); s.hand(0, 0.12, 0.60, 0.30, -0.6, 0, 0.6, 0, -0.8, -0.3); }, // one knee, and a hand on the ground to keep the ground where it is
  kneesC: (t, s) => { knees(s); s.trunk(-0.10 + 0.03 * S(t * 4)); s.head(-0.18, 0.2); s.hand(0, 0.12, 1.30, 0.36, -0.2, 0.9, 0.2, 0, 0.1, 1); s.hand(1, -0.30, 0.52, 0.10, 0, -0.9, 0.3, 0.6, 0, 0.2); }, // sat back on his heels with a hand up, as though it could be discussed
  beg: (t, s) => { knees(s); s.trunk(0.20 + 0.03 * S(t * 2)); s.head(-0.32); s.both(0.13, 1.03, 0.45, 0.2, 0.5, 0.8, 0, 0.8, -0.5); },
  plead: (t, s) => { knees(s); s.trunk(0.42); s.head(-0.5); s.hand(1, -0.06, 0.98, 0.55, 0.1, 0.8, 0.5, 0, 0.5, -0.8); s.hand(0, 0.12, 0.62, 0.48, 0, 0.1, 1, 0, -1, 0.1); void t; },
  mourn: (t, s, r) => { knees(s); s.trunk(0.55 + 0.06 * S(t * 1.6 + r)); s.head(0.45 + 0.05 * S(t * 3.1)); s.hand(1, -0.07, 0.985, 0.575, 0.3, 0.9, 0.1, 0.2, 0.1, -1); s.hand(0, 0.14, 0.58, 0.36, -0.4, 0, 0.9, 0, -1, 0); },
  wail: (t, s, r) => { const a = 0.5 + 0.5 * S(t * 1.9 + r * 5); s.trunk(-0.10 + 0.22 * a); s.head(-0.35 + 0.5 * a); s.both(0.13 + 0.14 * a, 1.62 + 0.22 * (1 - a), 0.10 + 0.1 * a, 0, 1, 0.1, -0.8, 0, -0.5); },
  cower: (t, s, r) => { s.hips(0.42, -0.08, 0.45); s.foot(0, 0.13, 0.074, 0.10, 0.1, 0.2, 0.3, 0.4, 1); s.foot(1, -0.14, 0.12, -0.16, 0.6, -0.2, -0.3, -0.2, 1); s.trunk(0.75 + 0.02 * S(t * 11 + r)); s.head(0.5); s.both(0.10, 1.02, 0.24, -0.5, 0.8, 0, -0.5, 0.2, -0.6); },
  pray: (t, s, r) => { s.trunk(-0.12 + 0.02 * S(t * 0.7 + r)); s.head(-0.40); s.both(0.46, 1.84 + 0.02 * S(t * 0.9), 0.24, 0.25, 0.95, 0.1, -0.3, 0.2, 0.9); },
  hail: (_, s) => { s.hand(1, 0.03, 1.29, 0.20, 0.9, 0.35, 0, 0.1, 0.1, -1); s.head(0.10); s.trunk(0.03); },
  /** running at them with the weapon up and the shield before the face, yelling */
  charge: (t, s, r) => { const a = S(t * 9.4 + r * 6); s.trunk(0.20, 0.12 * S(t * 9.4), 0); s.head(-0.20, 0); s.hand(1, -0.32, 1.66 + 0.06 * a, 0.06 + 0.05 * a, 0.05, 0.62, 0.78, 0, -0.1, 1); },
  /** running bent low behind it, point first */
  bear: (t, s, r) => { const a = S(t * 9.4 + r * 6); s.trunk(0.34, -0.10, 0.03 * a); s.head(-0.30, 0.08); s.hand(1, -0.30, 1.04 + 0.03 * a, 0.12 + 0.04 * a, 0.1, 0.16, 0.98, 0.2, 0.9, 0); },
  cheer: (t, s, r) => { const a = Math.abs(S(t * 4.6 + r * 6)); s.trunk(-0.06, 0.1 * S(t * 2.3 + r)); s.head(-0.22); s.hand(1, -0.27, 1.76 + 0.17 * a, 0.13, 0.03, 1, 0.12, 0, -0.1, 1); s.hand(0, 0.36, 1.32 + 0.10 * a, 0.22, 0.2, 0.9, 0.2, 0, 0, 1, 0.8); },
  // the first breath after killing a man
  flick: (t, s) => { const up = smooth(clamp(t / 0.34, 0, 1)), go = smooth(clamp((t - 0.36) / 0.16, 0, 1)), rest = smooth(clamp((t - 0.8) / 0.9, 0, 1)), g = go * (1 - rest * 0.5); s.trunk(0.05 + 0.10 * g, 0.26 * up - 0.52 * go + 0.18 * rest, -0.05 * g); s.head(0.10 + 0.24 * rest, 0.10 * up - 0.2 * go); s.hand(1, -0.24 + 0.08 * up - 0.38 * go + 0.12 * rest, 1.02 + 0.22 * up - 0.38 * go, 0.26 + 0.08 * up - 0.10 * go, -0.2 - 0.6 * go, 0.75 * (1 - go) - 0.85 * go, 0.6 - 0.25 * go, 0.3, -0.5, 0.8); },
  spent: (t, s, r) => { const k = smooth(clamp(t / 0.7, 0, 1)), b = S(t * 5.2 + r); s.trunk((0.34 + 0.045 * b) * k, 0.05 * S(t * 0.8 + r)); s.head((0.05 - 0.05 * b) * k, 0.16 * S(t * 0.7 + r * 3) * k); s.hand(1, -0.30, 0.80 + 0.015 * b, 0.26, -0.1, -0.75, 0.62, 0.3, -0.6, 0.6, 0.9 * k); s.hand(0, 0.28, 0.74 + 0.015 * b, 0.28, 0, -0.5, 0.85, -0.6, -0.6, 0.4, 0.7 * k); },
  regard: (t, s, r) => { const k = smooth(clamp(t / 0.6, 0, 1)); s.trunk(0.13 * k, 0.04 * S(t * 0.9 + r)); s.head(0.44 * k, 0.05 * S(t * 1.1)); s.hand(1, -0.29, 0.82, 0.16, -0.12, -0.92, 0.36, 0.3, -0.4, 0.8, 0.85 * k); },
  beat: (t, s, r) => { const c = (t * 1.55 + r * 0.06) % 1, u = c < 0.5 ? smooth(c / 0.5) : 1 - smooth((c - 0.5) / 0.18); s.trunk(0.06, -0.24 * u + 0.05); s.hand(1, -0.20 - 0.12 * u, 1.17 + 0.05 * u, 0.42 - 0.14 * u, 0.45, 0.88, 0.15, 0.4, 0, 0.9); },
  shout: (t, s, r) => { s.trunk(0.16 + 0.04 * S(t * 7 + r)); s.head(-0.12); s.both(0.40, 1.02, 0.12, 0.2, 0.4, 0.9, 0.6, -0.6, 0.2, 0.8); },
  point: (t, s) => { s.trunk(0.03, 0.30); s.hand(1, -0.20, 1.44 + 0.01 * S(t * 2), 0.60, 0.02, 0.08, 1, -0.1, -1, 0); },
  look: (t, s, r) => { s.trunk(0.03, 0.12 * S(t * 0.3 + r)); s.head(-0.04, 0.25 * S(t * 0.3 + r)); s.hand(1, -0.05, 1.70, 0.155, 0.95, 0.1, -0.1, 0, 0.9, 0.3); },
  drink: (t, s) => { const c = (t * 0.22) % 1, u = smooth(c / 0.12) * (1 - smooth((c - 0.30) / 0.12)); s.trunk(-0.10 * u + 0.05); s.head(-0.30 * u + 0.05); s.hand(1, -0.16 + 0.12 * u, 1.06 + 0.42 * u, 0.32 - 0.12 * u, 0.1, 1 - 0.5 * u, -0.7 * u, 0.9, 0, 0.2); },
  lyre: (t, s, r) => { seat(s); s.trunk(0.10 + 0.03 * S(t * 1.1), 0.12, 0.05); s.head(0.10 + 0.05 * S(t * 1.1 + r), 0.1); s.hand(0, 0.20, 1.02, 0.24, 0, 1, 0.1, -0.9, 0, 0.3); s.hand(1, -0.02 + 0.06 * S(t * 5.3), 0.98 + 0.02 * S(t * 10.6), 0.30, 0.6, 0.6, 0.4, 0.4, 0, 0.9); },
  /** taking something up from the ground */
  gather: (t, s, r) => { ACTS.squat(t, s, r); const u = 0.5 + 0.5 * S(t * 1.9 + r); s.hand(1, -0.10, 0.16 + 0.22 * u, 0.46 - 0.06 * u, 0, -0.4, 1, 0, -0.9, 0.3); s.hand(0, 0.12, 0.20 + 0.20 * u, 0.44, 0, -0.4, 1, 0, -0.9, 0.3); },
  dice: (t, s, r) => { ACTS.squat(t, s, r); const c = (t * 0.17 + r) % 1; if (c < 0.2) { const u = S(clamp(c / 0.2, 0, 1) * 3.14); s.hand(1, -0.08, 0.46 + 0.18 * u + 0.03 * S(t * 26) * u, 0.44 + 0.12 * u, 0, 0.3, 1, 0, -0.9, 0.3); } },
  bound: (t, s) => { s.trunk(0.10); s.head(0.25, 0.1 * S(t * 0.6)); s.both(0.05, 0.98, -0.20, 0.3, -0.9, 0, 0, 0, -1); },
  gut: (t, s) => { s.trunk(0.52 + 0.04 * S(t * 9), 0.05); s.head(0.15); s.hand(0, 0.06, 1.00, 0.19, -0.95, 0.1, 0.1, 0, 0, -1); s.hand(1, -0.07, 1.03, 0.20, 0.95, 0.1, 0.1, 0, 0, -1); },
  chest: (t, s) => { s.trunk(-0.06 + 0.04 * S(t * 8)); s.head(-0.18); s.hand(0, 0.03, 1.26, 0.21, -0.9, 0.4, 0.1, 0, 0, -1); s.hand(1, -0.08, 1.22, 0.22, 0.9, 0.4, 0.1, 0, 0, -1); },
  throat: (t, s) => { s.trunk(0.04 + 0.05 * S(t * 7), 0, 0.05 * S(t * 5)); s.head(-0.22); s.hand(0, 0.045, 1.47, 0.12, -0.5, 0.8, 0, 0.3, 0, -1); s.hand(1, -0.045, 1.45, 0.125, 0.5, 0.8, 0, -0.3, 0, -1); },
  dazed: (t, s, r) => { s.trunk(0.12 + 0.10 * S(t * 2.6 + r), 0.14 * S(t * 1.9), 0.10 * S(t * 2.2 + 1)); s.head(0.25 * S(t * 1.7), 0.2 * S(t * 1.3)); s.hand(0, 0.32, 1.00 + 0.06 * S(t * 3), 0.20, 0, -0.2, 1, 0, -1, -0.2, 0.8); s.hand(1, -0.32, 0.96 + 0.06 * S(t * 2.7), 0.18, 0, -0.5, 0.9, 0, -0.9, -0.5, 0.8); },
  hold: (_, s) => { s.hand(0, 0.10, 1.44, 0.50, 0.2, 0.9, 0.2, -0.3, 0, 1); }, // a hand on another man's shoulder
  hook: (_, s) => { s.hand(0, -0.08, 1.53, 0.44, -0.95, 0.05, -0.25, 0.1, 0.1, -1); s.trunk(0.02, -0.22); }, // left arm round a head from behind
  bar: (t, s) => { const u = smooth(t / 0.22), k = 0.012 * S(t * 11), y = 1.64 - 0.19 * u, z = 0.52 - 0.08 * u + k; s.hand(1, -0.22, y, z, 1, 0, 0, 0, -1, -0.1); s.hand(0, 0.24, y, z, 0, -0.1, 1, 0, -1, -0.1); s.trunk(-0.10); s.head(0.1); }, // a haft held in both hands across a throat, from behind
  slitR: (t, s) => { const u = smooth(t / 0.24); s.hand(0, -0.06, 1.60, 0.45, -0.95, 0.1, -0.25, 0.1, 0.2, -1); s.hand(1, 0.16 - 0.44 * u, 1.45 + 0.02 * u, 0.50 - 0.05 * u, 0.95 - 0.5 * u, 0.12, -0.1 + 0.6 * u, 0.1, 0, -1); s.trunk(-0.06, 0.18 - 0.5 * u); }, // the blade drawn across
  rim: (t, s) => { const u = smooth(t / 0.45), d = smooth((t - 0.55) / 0.12); kneel(s); s.hips(0.60 - 0.06 * d, 0.05, 0.1); s.trunk(-0.05 + 0.60 * d, 0); s.head(0.3); s.hand(0, 0.10, 0.95 + 0.75 * u - 1.05 * d, 0.36 + 0.10 * d, 0.95, 0, 0, 0, 0.1, 1); }, // the shield's edge brought down
  plunge: (t, s) => { const u = smooth(t / 0.40), d = smooth((t - 0.50) / 0.13); s.hips(0.90 - 0.34 * d, 0.04, 0.12 + 0.2 * d); s.foot(0, 0.18, 0.074, 0.26, 0, 0.2, 0.3, 0.2, 1); s.foot(1, -0.17, 0.09, -0.24, 0.35, -0.2, -0.2, 0, 1); s.trunk(-0.08 + 0.55 * d, -0.1); s.head(0.45); s.hand(1, -0.10, 1.15 + 0.62 * u - 1.08 * d, 0.30 + 0.12 * d, 0.02, -1, 0.12, 0.1, 0.1, 1); s.hand(0, 0.02, 1.24 + 0.62 * u - 1.08 * d, 0.31 + 0.12 * d, 0.02, -1, 0.12, -0.1, 0.1, 1); }, // both hands on the pommel, straight down
  stomp: (t, s) => { const u = smooth(t / 0.35) * (1 - smooth((t - 0.45) / 0.10)); s.hips(0.95 - 0.04 * u, -0.02, -0.1 * u); s.foot(0, 0.13, 0.074, -0.06, 0, 0.2, 0.1, 0.1, 1); s.foot(1, -0.06, 0.09 + 0.52 * u, 0.40 - 0.05 * u, -0.2 * u, 0, -0.1, 0.8, 1); s.trunk(0.08 + 0.10 * u); s.head(0.45); },
  haul: (t, s) => { s.hips(0.84, -0.12, -0.05); s.trunk(-0.20 + 0.05 * S(t * 3)); s.both(0.09, 0.98, 0.42, 0.9, 0, 0, 0, -0.9, 0.4); },
};
export type ActName = keyof typeof ACTS;
