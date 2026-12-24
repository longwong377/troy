// The fight itself: who touches whom, with what, how hard, and what becomes of it.
import { clamp, damp, lerp, qRot, qRotInv, rnd, sat, segSeg, wrapAngle } from '../core/math.ts';
import { Actor, type Kit, type Stagehand } from '../character/actor.ts';
import { B, SEG } from '../character/skeleton.ts';
import type { AudioApi, Mat, Sfx, SfxOpt, Voice } from '../audio/api.ts';
import type { HitPlace, Person } from '../game/deeds.ts';
import type { Phys } from '../physics/phys.ts';
import { type Solid, Solids, SURF } from '../world/solids.ts';
import { PIECES } from '../character/gear/wardrobe.ts';
import { ARMOUR, STOPS, type Stuff } from './arms.ts';
import { Fighter, type Hurt, LIMB, ST, type Traits } from './fighter.ts';
import { Litter } from './litter.ts';
import { Missiles } from './missiles.ts';
import { Pairs } from './pairs.ts';

export interface Difficulty { id: string; name: string; /** added to every enemy's skill */ skill: number; /** enemy wind-ups are this much longer */ wind: number; /** damage multipliers */ toPlayer: number; toFoe: number; bleed: number; /** seconds nothing can touch you in a dodge */ iframes: number; /** the beat: seconds after a blow, and half its width */ beat: number; beatW: number; /** perfect block window */ parry: number; /** men who may press you at once */ press: number; /** help with aim 0..1 */ assist: number; /** no marks on the screen */ bare: boolean; mend: number }
export const DIFFS: Difficulty[] = [
  { id: 'rhapsode', name: 'Rhapsode', skill: -0.25, wind: 1.45, toPlayer: 0.45, toFoe: 1.35, bleed: 0.5, iframes: 0.30, beat: 0.12, beatW: 0.10, parry: 0.26, press: 1, assist: 1, bare: false, mend: 1.6 },
  { id: 'soldier', name: 'Soldier', skill: 0, wind: 1.22, toPlayer: 0.75, toFoe: 1.1, bleed: 0.8, iframes: 0.22, beat: 0.12, beatW: 0.075, parry: 0.20, press: 2, assist: 0.7, bare: false, mend: 1 },
  { id: 'hero', name: 'Hero', skill: 0.2, wind: 1.05, toPlayer: 1.05, toFoe: 1, bleed: 1, iframes: 0.15, beat: 0.12, beatW: 0.055, parry: 0.145, press: 3, assist: 0.4, bare: false, mend: 0.6 },
  { id: 'gods', name: 'The gods are against you', skill: 0.45, wind: 0.92, toPlayer: 1.6, toFoe: 1, bleed: 1.3, iframes: 0.08, beat: 0.12, beatW: 0.04, parry: 0.105, press: 5, assist: 0.1, bare: true, mend: 0 },
];
/** Things the fight throws off for eyes and ears. All optional so the fight can run in silence and darkness. */
export interface Hooks {
  blood?(x: number, y: number, z: number, dx: number, dy: number, dz: number, k: number, mist: number): void; spurt?(f: Fighter, bone: number, bx: number, by: number, bz: number, nx: number, ny: number, nz: number, k: number, secs: number): void; sparks?(x: number, y: number, z: number, nx: number, ny: number, nz: number, n: number): void; dust?(x: number, y: number, z: number, k: number, surf: number): void; splinters?(x: number, y: number, z: number, n: number, dx: number, dy: number, dz: number): void; gut?(f: Fighter, x: number, y: number, z: number, dx: number, dy: number, dz: number): void;
  shake?(k: number, x: number, y: number, z: number): void; slow?(k: number, secs: number): void; hit?(h: Hurt, f: Fighter): void; blocked?(by: Fighter, att: Fighter, perfect: boolean): void; killed?(f: Fighter, h: Hurt | null, by: Fighter | null): void; beat?(f: Fighter): void; swung?(f: Fighter): void; stepped?(f: Fighter, foot: number, surf: number): void; leapt?(f: Fighter): void; finishing?(p: import('./pairs.ts').Pair): void; finished?(by: Fighter, on: Fighter, how: string): void; broke?(f: Fighter, what: string): void; mended?(f: Fighter): void; cried?(f: Fighter): void; /** a god looked down */ spared?(f: Fighter): void;
}
const PLACE: { a: number; b: number; r: number; seg: number; bone: number; place: HitPlace; limb: number; /** hit points per joule */ k: number }[] = [
  { a: -1, b: -1, r: 0.100, seg: 2, bone: B.head, place: 'head', limb: 0, k: 1.35 }, { a: B.neck, b: B.head, r: 0.074, seg: 2, bone: B.neck, place: 'neck', limb: 0, k: 1.9 }, { a: B.uarmL, b: B.uarmR, r: 0.092, seg: 0, bone: B.spine3, place: 'shoulder', limb: 1, k: 0.75 }, { a: B.spine2, b: -2, r: 0.148, seg: 0, bone: B.spine3, place: 'chest', limb: 1, k: 0.85 }, { a: B.spine1, b: B.spine2, r: 0.138, seg: 1, bone: B.spine1, place: 'belly', limb: 1, k: 0.95 }, { a: B.thighL, b: B.thighR, r: 0.122, seg: 1, bone: B.pelvis, place: 'groin', limb: 1, k: 0.8 },
  { a: B.uarmL, b: B.farmL, r: 0.052, seg: 3, bone: B.uarmL, place: 'arm', limb: 3, k: 0.45 }, { a: B.farmL, b: B.handL, r: 0.042, seg: 4, bone: B.farmL, place: 'arm', limb: 3, k: 0.4 }, { a: B.uarmR, b: B.farmR, r: 0.052, seg: 5, bone: B.uarmR, place: 'arm', limb: 2, k: 0.45 }, { a: B.farmR, b: B.handR, r: 0.046, seg: 6, bone: B.farmR, place: 'arm', limb: 2, k: 0.4 },
  { a: B.thighL, b: B.calfL, r: 0.084, seg: 7, bone: B.thighL, place: 'thigh', limb: 5, k: 0.55 }, { a: B.calfL, b: B.footL, r: 0.054, seg: 8, bone: B.calfL, place: 'shin', limb: 5, k: 0.4 }, { a: B.thighR, b: B.calfR, r: 0.084, seg: 9, bone: B.thighR, place: 'thigh', limb: 4, k: 0.55 }, { a: B.calfR, b: B.footR, r: 0.054, seg: 10, bone: B.calfR, place: 'shin', limb: 4, k: 0.4 },
];
/** joules of clean cut to take each segment off (by segment) */ const PART = [999, 175, 46, 60, 46, 60, 46, 105, 72, 105, 72];
const NCAP = PLACE.length, pA = new Float32Array(3), qA = new Float32Array(4), pB = new Float32Array(3), qB = new Float32Array(4), v = new Float32Array(3), w3 = new Float32Array(3), blade = new Float32Array(6), prev = new Float32Array(6);
const MATOF: Record<Stuff, Mat> = { none: 'flesh', cloth: 'cloth', leather: 'leather', linen: 'linen', scale: 'bronze', tusk: 'bone', bronze: 'bronze' };

export class War {
  readonly S: Stagehand; readonly phys: Phys; readonly sol: Solids; readonly men: Fighter[] = []; readonly fallen: Fighter[] = []; readonly missiles: Missiles; readonly litter: Litter; readonly pairs: Pairs; diff: Difficulty = DIFFS[1]; h: Hooks = {}; snd: AudioApi | null = null; player: Fighter | null = null; time = 0; dt = 1 / 60; frame = 0; /** depth of water over the ground */ water: (x: number, z: number) => number = () => 0; private caps = new Map<Fighter, { f: number; c: Float32Array }>(); /** friendly blows hurt */ feud = false; maxFallen = 70;
  constructor(S: Stagehand, sol: Solids) { this.S = S; this.phys = S.phys; this.sol = sol; this.missiles = new Missiles(this); this.litter = new Litter(S); this.pairs = new Pairs(this); }
  add(kit: Kit, side: number, who: Person, tr: Traits, voice: Voice, x: number, z: number, yaw: number): Fighter | null { const a = new Actor(this.S, kit); if (!a.ok) { a.dispose(); return null; } const f = new Fighter(a, side, who, tr, voice); f.place(x, z, yaw, this.sol.floor(x, z, 60)); f.bornT = this.time; if (a.wdef.guard === 'bow') f.missiles = 24; this.men.push(f); return f; }
  remove(f: Fighter) { let i = this.men.indexOf(f); if (i >= 0) this.men.splice(i, 1); i = this.fallen.indexOf(f); if (i >= 0) this.fallen.splice(i, 1); f.gone = true; f.a.dispose(); this.caps.delete(f); for (const m of this.men) if (m.target === f) m.target = null; }
  sound(k: Sfx, f: { x: number; y: number; z: number }, force: number, o: SfxOpt = {}) { this.snd?.play(k, { x: f.x, y: f.y + 1.1, z: f.z, force, ...o }); }
  effort(f: Fighter, k: number) { f.shout = Math.max(f.shout, k); if (rnd.next() < 0.35 + 0.5 * k) this.snd?.cry('effort', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: k }); }
  foes(a: Fighter, b: Fighter) { return a.side !== b.side || (this.feud && (a.player || b.player)); }

  update(dt: number) {
    if (dt <= 0) return; this.dt = dt; this.time += dt; this.frame++; const men = this.men;
    for (const f of men) { f.brain?.think(dt, this); }
    this.pairs.update(dt);
    for (let i = men.length - 1; i >= 0; i--) { const f = men[i]; let d = dt * f.haste; if (f.freeze > 0) { f.freeze -= dt; d = dt * 0.06; } f.think(d, this); }
    for (const f of men) f.move(f.freeze > 0 ? dt * 0.06 : dt * f.haste, this); this.crowdOut(dt);
    for (const f of men) { const near = f.y; f.a.update(f.freeze > 0 ? dt * 0.06 : dt * f.haste, (x, z) => this.footing(f, x, z, near)); if (f.a.anim.stepped) { f.surf = this.sol.surf; this.h.stepped?.(f, f.a.anim.stepped, this.surfAt(f)); } f.a.age(dt); }
    for (const f of men) if ((f.s === ST.strike && f.u > f.u0 && f.freeze <= 0) || (f.s === ST.leap && f.t > 0.42)) this.sweep(f);
    this.missiles.update(dt); this.phys.step(dt); this.litter.update(dt); for (const f of men) if (f.a.doll) f.a.sync();
    for (const f of this.fallen) { if (f.a.doll) { if (!f.a.doll.asleep) f.a.sync(); f.x = f.a.doll.cx; f.y = f.a.doll.cy; f.z = f.a.doll.cz; } f.a.age(dt); const n = f.a.anim; n.dead = Math.min(1, n.dead + dt * 2.5); n.pain += (0.12 - n.pain) * damp(1.2, dt); n.shout += (0.25 - n.shout) * damp(2.5, dt); n.swayX *= 0.9; n.swayY *= 0.9; n.swayZ *= 0.9; this.writhe(f, dt); }
    while (this.fallen.length > this.maxFallen) { let far = 0, bd = -1; const p = this.player; for (let i = 0; i < Math.min(this.fallen.length, 30); i++) { const f = this.fallen[i], d = p ? Math.hypot(f.x - p.x, f.z - p.z) : -i; if (!f.held && d > bd) { bd = d; far = i; } } this.remove(this.fallen[far]); }
  }
  private footing(f: Fighter, x: number, z: number, y: number) { const g = this.sol.floor(x, z, y + 0.5), m = this.phys.dolls.length ? this.phys.mound(x, y, z) : -1e9; return m > g && m < g + 0.34 ? g + (m - g) * 0.8 : g; void f; }
  surfAt(f: { x: number; y: number; z: number }) { this.sol.floor(f.x, f.z, f.y + 0.3); return this.sol.surf; }
  /** 1 on dry land, slower in water. */
  wade(f: Fighter) { const d = this.water(f.x, f.z); return d <= 0.05 ? 1 : lerp(0.92, 0.42, sat(d / 0.9)); }

  // ---- getting about
  travel(f: Fighter, dt: number) {
    const s = this.sol; let x = f.x + (f.vx + f.kx) * dt, z = f.z + (f.vz + f.kz) * dt; if (s.push(x, z, f.r, f.y + 0.48, f.y + 1.6)) { const nx = s.px - x, nz = s.pz - z, l = Math.hypot(nx, nz) || 1, vn = ((f.vx + f.kx) * nx + (f.vz + f.kz) * nz) / l; if (vn < 0) { f.vx -= (nx / l) * vn * 0.9; f.vz -= (nz / l) * vn * 0.9; f.kx *= 0.7; f.kz *= 0.7; } x = s.px; z = s.pz; }
    const g = s.floor(x, z, f.y + (f.air ? 0.15 : 0.5)); f.surf = s.surf; if (!f.air) { if (g < f.y - 0.7) { f.air = 1; f.vy = 0; f.vx += f.kx * 0.5; f.vz += f.kz * 0.5; } else { const up = g - f.y, run = Math.hypot(x - f.x, z - f.z); if (up > run * 1.5 + 0.16 && s.surf < 0) { x = f.x; z = f.z; } else f.y += up * damp(up > 0 ? 16 : 13, dt); } }
    else { f.vy -= 13 * dt; f.y += f.vy * dt; if (f.vy <= 0 && f.y <= g) { const v = -f.vy; f.y = g; f.air = 0; f.vy = 0; this.sound('land', f, sat(v / 9)); this.h.dust?.(x, g, z, sat(v / 8), this.surfAt(f)); if (v > 10.5) { f.hp -= (v - 10.5) * 11; f.lastHit = null; this.knock(f, 0, -1, 0, 60); if (f.hp <= 0) this.kill(f, null); } } }
    f.x = x; f.z = z;
  }
  private crowdOut(dt: number) {
    const m = this.men; for (let i = 0; i < m.length; i++) { const a = m[i]; if (!a.up || a.held || a.air) continue; for (let j = i + 1; j < m.length; j++) { const b = m[j]; if (!b.up || b.held || b.air) continue; const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 1.1 || Math.abs(dz) > 1.1 || Math.abs(a.y - b.y) > 1.2) continue; const near = this.foes(a, b) ? (a.a.sdef || b.a.sdef ? 1.10 : 1.0) : 0.74, d = Math.hypot(dx, dz); if (d >= near || d < 1e-4) continue; const p = (near - d) * damp(14, dt), wa = b.weight + 75, wb = a.weight + 75, k = p / (wa + wb) / d; if (a.s !== ST.bound) { a.x -= dx * k * wa; a.z -= dz * k * wa; } if (b.s !== ST.bound) { b.x += dx * k * wb; b.z += dz * k * wb; } } }
  }

  // ---- shapes of men
  capsules(f: Fighter): Float32Array {
    let e = this.caps.get(f); if (!e) this.caps.set(f, (e = { f: -1, c: new Float32Array(NCAP * 7) })); if (e.f === this.frame) return e.c; e.f = this.frame; const P = f.a.bonesP, G = f.a.bonesG, c = e.c, S = f.a.c.scale * f.a.anim.k; for (let i = 0; i < NCAP; i++) { const p = PLACE[i], o = i * 7; if (p.a < 0) { qRot(c, o, G, B.head * 4, 0, 0.055 * S, 0.004); qRot(c, o + 3, G, B.head * 4, 0, 0.115 * S, 0); for (let k = 0; k < 3; k++) { c[o + k] += P[B.head * 3 + k]; c[o + 3 + k] += P[B.head * 3 + k]; } } else { for (let k = 0; k < 3; k++) c[o + k] = P[p.a * 3 + k]; if (p.b >= 0) for (let k = 0; k < 3; k++) c[o + 3 + k] = P[p.b * 3 + k]; else { qRot(c, o + 3, G, B.spine3 * 4, 0, 0.15 * S, 0.01); for (let k = 0; k < 3; k++) c[o + 3 + k] += P[9 + k]; } } c[o + 6] = p.r * S; } return c;
  }
  /** First part of a man touched by a segment with some thickness. Returns capsule index or -1; the point lands in `v`, position along the segment in `at`. */
  at = 0; hx = 0; hy = 0; hz = 0; touch(f: Fighter, ax: number, ay: number, az: number, bx: number, by: number, bz: number, thick: number): number {
    const c = this.capsules(f); let best = -1, bd = 0; for (let i = 0; i < NCAP; i++) { const o = i * 7; if (!(f.a.pieces[0].mask >> PLACE[i].seg & 1)) continue; const h = segSeg(ax, ay, az, bx, by, bz, c[o], c[o + 1], c[o + 2], c[o + 3], c[o + 4], c[o + 5]), r = c[o + 6] + thick; if (h.d2 >= r * r) continue; const d = Math.sqrt(h.d2) - r; if (d < bd) { bd = d; best = i; this.at = h.s; const qx = c[o] + (c[o + 3] - c[o]) * h.t, qy = c[o + 1] + (c[o + 4] - c[o + 1]) * h.t, qz = c[o + 2] + (c[o + 5] - c[o + 2]) * h.t, wx = ax + (bx - ax) * h.s - qx, wy = ay + (by - ay) * h.s - qy, wz = az + (bz - az) * h.s - qz, l = Math.hypot(wx, wy, wz) || 1, k = c[o + 6] / l; v[0] = qx + wx * k; v[1] = qy + wy * k; v[2] = qz + wz * k; } } if (best >= 0) { this.hx = v[0]; this.hy = v[1]; this.hz = v[2]; } return best;
  }
  /** Does a point lie within reach of a man's shield face? */
  onShield(f: Fighter, x: number, y: number, z: number, t = 0.075): boolean { const s = f.a.sdef; if (!s) return false; const n = f.a.anim, q = n.sq, dx = x - n.sp[0], dy = y - n.sp[1], dz = z - n.sp[2]; qRotInv(w3, 0, q, 0, dx, dy, dz); const k = f.a.c.scale * n.k; if (Math.abs(w3[2] - 0.03) > t) return false; const a = w3[0] / (s.hx * k), b = w3[1] / (s.hy * k); return s.round ? a * a + b * b < 1.04 : Math.abs(a) < 1 && Math.abs(b) < 1 && a * a * a * a + b * b * b * b < 1.4; }

  // ---- the blow
  swing(f: Fighter) {
    const a = f.a, b = f.blow; let m = 0; for (let k = 0; k <= 8; k++) { a.anim.strikeAt(b, k / 8, a.c, pA, qA); qRot(v, 0, qA, 0, 0, b.tip * a.anim.k, 0); const x = pA[0] + v[0], y = pA[1] + v[1], z = pA[2] + v[2]; if (k) m = Math.max(m, Math.hypot(x - pB[0], y - pB[1], z - pB[2])); pB[0] = x; pB[1] = y; pB[2] = z; } f.vpk = Math.max(3, (m * 8) / Math.max(0.05, f.T)); f.swungAt = this.time; this.sound('swing', f, 0.35 + 0.5 * b.power, { speed: f.vpk, size: b.tip, weight: a.wdef.mass }); this.effort(f, 0.35 + 0.6 * b.power); this.h.swung?.(f);
  }
  beat(f: Fighter) { this.h.beat?.(f); }
  leapStart(f: Fighter) { f.struck.length = 0; f.vpk = 9; this.h.leapt?.(f); }
  landLeap(f: Fighter) { this.h.dust?.(f.x, f.y, f.z, 0.7, f.surf); }
  private bladeAt(f: Fighter, u: number, o: Float32Array) { const a = f.a, w = a.wdef, k = a.anim.k * a.c.scale, b = f.blow; if (f.s === ST.strike) a.anim.strikeAt(b, u, a.c, pA, qA); else { pA.set(a.anim.wp); qA.set(a.anim.wq); } const e = b.kind === 'slash' ? Math.max(0.05, w.guard === 'spear' || w.guard === 'pole' ? 0.35 : w.head ? w.edge0 - 0.12 : w.edge0) : Math.max(w.edge0, w.tip - 0.45); qRot(v, 0, qA, 0, 0, e * k, 0); for (let i = 0; i < 3; i++) o[i] = pA[i] + v[i]; qRot(v, 0, qA, 0, 0, w.tip * k, (w.head ?? 0) * k * 0.7); for (let i = 0; i < 3; i++) o[3 + i] = pA[i] + v[i]; }
  private sweep(f: Fighter) {
    const w = f.a.wdef, b = f.blow, leap = f.s === ST.leap, thick = w.thick ?? 0.012, R = f.reach + 1.1; const near = this.men.filter((t) => t !== f && !t.held && this.foes(f, t) && Math.abs(t.x - f.x) < R && Math.abs(t.z - f.z) < R && Math.abs(t.y - f.y) < 2.4 && !f.struck.includes(t.id)); let u0 = leap ? 0 : Math.max(0.10, f.u0); const u1 = leap ? 1 : Math.min(0.94, f.u); if (u1 <= u0) return;
    if (leap) { blade.set(prev); this.bladeAt(f, 1, blade); } else this.bladeAt(f, u0, prev); const n = leap ? 1 : clamp(Math.ceil((f.vpk * this.dt) / 0.075), 2, 14), h = leap ? this.dt : (u1 - u0) / n / (1 / f.T);
    for (let k = 1; k <= n; k++) {
      const u = u0 + ((u1 - u0) * k) / n; this.bladeAt(f, u, blade); if (leap) prev.set(blade);
      for (const t of near) {
        if (f.struck.includes(t.id)) continue; let L = 0;
        // ---- shield first: sample along the blade
        const facing = t.up && t.a.sdef && t.s !== ST.reel && t.s !== ST.rise; let bx = 0, by = 0, bz = 0, on = false; if (facing) for (let j = 0; j <= 5; j++) { const q = 1 - j / 5, x = lerp(blade[0], blade[3], q), y = lerp(blade[1], blade[4], q), z = lerp(blade[2], blade[5], q); if (this.onShield(t, x, y, z)) { on = true; bx = x; by = y; bz = z; L = q; break; } }
        const c = this.touch(t, blade[0], blade[1], blade[2], blade[3], blade[4], blade[5], thick), hx = this.hx, hy = this.hy, hz = this.hz, at = this.at; if (!on && c < 0) continue;
        if (on && c >= 0) { const ds = Math.hypot(bx - f.x, bz - f.z), dh = Math.hypot(hx - f.x, hz - f.z); if (dh < ds - 0.12) on = false; }
        // ---- a weapon held up in the way
        if (!on && !t.a.sdef && t.ward && t.wardT > 0.02 && f.facing(t) < 1.6 && t.facing(f) < 1.25) { on = true; bx = hx; by = hy; bz = hz; L = at; }
        const q = on ? L : at, vx = (lerp(blade[0], blade[3], q) - lerp(prev[0], prev[3], q)) / h, vy = (lerp(blade[1], blade[4], q) - lerp(prev[1], prev[4], q)) / h, vz = (lerp(blade[2], blade[5], q) - lerp(prev[2], prev[5], q)) / h; f.struck.push(t.id);
        if (t.safe > 0) { this.slipped(t, f); continue; }
        this.contact(f, t, on ? -1 : c, on ? bx : hx, on ? by : hy, on ? bz : hz, vx, vy, vz, q); if (f.s !== ST.strike && f.s !== ST.leap) return; if (f.stopped) return;
      }
      prev.set(blade);
      // steel on stone
      if (!leap && k === n && b.kind === 'slash' && u > 0.25 && u < 0.8) { this.sol.near(blade[3], blade[5], 0.05, (s: Solid) => { if (f.stopped || s.surf === SURF.cloth) return; if (Solids.inside(s, blade[3], blade[5]) && blade[4] > s.y0 && blade[4] < Solids.top(s, blade[3], blade[5]) && !Solids.inside(s, f.x, f.z)) { const wood = s.surf === SURF.wood; this.sound(wood ? 'block' : 'clang', { x: blade[3], y: blade[4] - 1.1, z: blade[5] }, 0.6, { a: 'bronze', b: wood ? 'wood' : 'stone' }); if (wood) this.h.splinters?.(blade[3], blade[4], blade[5], 5, 0, 1, 0); else this.h.sparks?.(blade[3], blade[4], blade[5], f.x - blade[3], 1, f.z - blade[5], 10); f.rebound(0.4, 0.36); } }); }
    }
  }
  /** A dodge that slipped the blade by a hair. */
  private slipped(t: Fighter, f: Fighter) { if (t.player) { this.h.slow?.(0.28, 0.45); t.riposte = Math.max(t.riposte, 0.9); t.flow = Math.min(7, t.flow + 1); this.h.beat?.(t); } this.sound('swing', f, 0.9, { speed: 30, size: 0.5 }); }
  /** joules a man puts into this blow at this moment */
  private energy(f: Fighter, vx: number, vy: number, vz: number, t: Fighter, along: number, kind: 'cut' | 'stab' | 'blunt') { const w = f.a.wdef, sp = Math.hypot(vx, vy, vz) || 1, sf = clamp(sp / f.vpk, 0.30, 1), close = ((f.vx + f.kx - t.vx - t.kx) * vx + (f.vy - t.vy) * vy + (f.vz + f.kz - t.vz - t.kz) * vz) / sp, m = Math.sqrt(w.mass + 0.15), q = kind === 'cut' ? 64 * m * w.cut : kind === 'stab' ? 60 * m * w.stab : 62 * m * Math.max(w.blunt, 0.25); return q * (0.35 + 0.65 * sf * sf) * (0.78 + 0.62 * f.blow.power) * clamp(1 + close * 0.085, 0.75, 1.75) * f.tr.power * f.might * (f.gift === 'menelaus' ? 1 + 0.65 * (1 - sat(f.hp / f.hpMax)) : 1) * (0.55 + 0.45 * f.limb[LIMB.armR]) * (1 + 0.07 * f.flow) * (f.riposte > 0 ? 1.3 : 1) * (kind === 'cut' ? 0.62 + 0.5 * along : 1) * (f.s === ST.leap ? 1.7 : 1) * (0.94 + rnd.next() * 0.12); }
  private contact(f: Fighter, t: Fighter, cap: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, along: number) {
    const w = f.a.wdef, sp = Math.hypot(vx, vy, vz) || 1, dx = vx / sp, dy = vy / sp, dz = vz / sp, thrust = f.blow.kind !== 'slash', shaft = f.blow.kind === 'slash' && (w.guard === 'spear' || w.guard === 'pole') && along < 0.72; const kind = shaft ? 'blunt' : thrust && w.stab > 0.3 ? 'stab' : w.cut > 0.3 ? 'cut' : 'blunt'; let E = this.energy(f, vx, vy, vz, t, along, kind); if (shaft) E *= 0.45;
    if (cap < 0) { this.warded(f, t, E, x, y, z, dx, dy, dz, kind); return; }
    const h = this.wound(t, cap, x, y, z, dx, dy, dz, E, kind, f, w.id); f.a.look.blood = Math.min(0.5, f.a.look.blood + (h.into > 5 ? 0.02 : 0)); f.a.touch();
    // ---- what it does to the man swinging
    if (h.into <= 1 && kind !== 'blunt') { f.rebound(0.45, w.recover * 1.35); } else if (h.severed >= 0 || (kind === 'cut' && h.into > 40) || w.mass > 2) f.stopped = 0; else if (kind === 'stab') f.stopped = 0.5; const z0 = 0.045 + 0.05 * f.blow.power + (h.severed >= 0 ? 0.05 : 0); if (f.player || t.player) { f.freeze = z0; t.freeze = z0 * 0.8; } else f.freeze = 0.03;
    if (f.player) this.h.shake?.(0.25 + 0.35 * sat(E / 160), x, y, z); else if (t.player) this.h.shake?.(0.5 + 0.5 * sat(E / 120), x, y, z);
  }
  private warded(f: Fighter, t: Fighter, E: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, kind: 'cut' | 'stab' | 'blunt') {
    const s = t.a.sdef, w = f.a.wdef, win = t.player ? this.diff.parry : 0.16, perfect = t.ward && (t.wardT < win || (!t.player && !!t.brain?.parrying)) && t.st > 4, k = s ? 1 : 1.35; f.lastBy = t; f.lastByT = this.time; t.lastBy = f; t.lastByT = this.time;
    if (perfect) {
      this.sound('parry', { x, y: y - 1.1, z }, 0.9, { a: 'bronze', b: s ? 'bronze' : 'bronze' }); this.h.sparks?.(x, y, z, -dx, 0.6, -dz, 26); f.rebound(1.0, 0.3); f.bal -= 46 + 20 * f.blow.power; f.reel((f.bal <= 0 ? 1.25 : 0.72) * (t.gift === 'hector' ? 1.55 : 1)); f.kx -= dx * 1.4; f.kz -= dz * 1.4; t.riposte = 1.15; t.wardT = 0.5; t.st = Math.min(t.stMax, t.st + 9); t.flow = Math.min(7, t.flow + 1); if (t.player) { this.h.slow?.(0.22, 0.32); this.h.shake?.(0.35, x, y, z); f.freeze = 0.10; t.freeze = 0.05; } this.h.blocked?.(t, f, true); return;
    }
    const hard = E * (t.ward ? 1 : 0.8) * k * (t.gift === 'ajax' ? 0.22 : t.gift === 'trojan' && t.ward ? 0.8 : 1); if (f.gift === 'sarpedon' && f.blow.power > 0.5) t.shieldHp = 0; t.spend(hard * 0.17 * (this.player === t ? 0.85 : 1)); t.bal -= hard * 0.17; if (s) { t.shieldHp -= E * w.wreck * 0.9; } const push = clamp(E * 0.012, 0.2, 3.2); t.kx += dx * push; t.kz += dz * push; jolt(t, dx, dz, 1.1, push * 1.1); this.sound('block', { x, y: y - 1.1, z }, sat(E / 170), { a: w.id === 'club' || w.guard === 'pole' || w.guard === 'spear' ? 'wood' : 'bronze', b: s ? 'hide' : 'bronze' }); if (s && kind !== 'blunt') this.h.splinters?.(x, y, z, 2 + Math.round(E / 40), -dx, 0.5, -dz); if (!s) this.h.sparks?.(x, y, z, -dx, 0.6, -dz, 9);
    const heavy = w.mass > 2 || f.blow.power > 0.7; if (f.player || t.player) { f.freeze = 0.05; t.freeze = 0.03; this.h.shake?.(t.player ? 0.35 + 0.4 * sat(E / 200) : 0.2, x, y, z); }
    if (s && t.shieldHp <= 0) { this.sound('shield_break', { x, y: y - 1.1, z }, 1); this.h.splinters?.(x, y, z, 26, dx, 0.6, dz); t.a.dropShield([dx * 2, 2, dz * 2]); t.weigh(); t.flinch(0.5); this.h.broke?.(t, 'shield'); }
    else if (t.st <= 0 || t.bal <= 0) { t.reel(1.15); this.h.broke?.(t, 'guard'); this.snd?.cry('hurt', t.voice, { x: t.x, y: t.y + 1.6, z: t.z, force: 0.5 }); }
    else if (w.hook && s && f.blow.power > 0.45) { t.ward = false; t.reel(0.55); } else if (heavy && t.ward) t.flinch(0.2);
    f.rebound(heavy ? 0.3 : 0.5, w.recover * (heavy ? 1.15 : 1.3)); this.h.blocked?.(t, f, false);
  }

  /** Everything between a blow arriving at the skin line and its consequences. */
  wound(t: Fighter, cap: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, E: number, kind: 'cut' | 'stab' | 'blunt', by: Fighter | null, weapon: string): Hurt {
    const P = PLACE[cap], a = t.a, S = this.S, body = a.kit.body, bind = a.toBind(P.bone, x, y, z, new Float32Array(3)), vert = S.nearest(body, P.seg === 2 && P.place === 'neck' ? 0 : P.seg, bind[0], bind[1], bind[2]), N = S.cast.gpu.nrm[body]; qRot(w3, 0, a.bonesG, P.bone * 4, N[vert * 3], N[vert * 3 + 1], N[vert * 3 + 2]); const nx = w3[0], ny = w3[1], nz = w3[2], cos = clamp(-(dx * nx + dy * ny + dz * nz), 0, 1);
    let place = P.place; if (place === 'head' && bind[1] < a.rig.eye[0][1] - 0.085) place = 'neck'; else if (place === 'head' && bind[1] < a.rig.eye[0][1] + 0.02 && bind[2] > a.rig.eye[0][2] - 0.04) place = 'face'; const back = Math.sin(t.yaw) * nx + Math.cos(t.yaw) * nz < -0.35; if (back && (place === 'chest' || place === 'belly' || place === 'shoulder')) place = 'back';
    if (by && !t.player && by.player) E *= this.diff.toFoe; if (t.player) E *= this.diff.toPlayer; const E0 = E;
    // ---- through whatever he is wearing there
    let shock = 0, hardest: Stuff = 'none', worst = 0, hitPiece = ''; const layers = a.worn.filter((n) => ARMOUR[n] && S.cover(n)[vert]).sort((p, q) => STOPS[ARMOUR[q].stuff][kind] - STOPS[ARMOUR[p].stuff][kind]);
    for (const n of layers) { const ar = ARMOUR[n], st = STOPS[ar.stuff], left = t.plate.get(n) ?? ar.hp, sound = 0.45 + 0.55 * sat(left / ar.hp), obl = kind === 'blunt' ? 1 : 1 / Math.max(0.42, cos), stop = st[kind] * sound * obl, took = Math.min(E, stop); if (st[kind] > worst) { worst = st[kind]; hardest = ar.stuff; hitPiece = n; } E -= took; shock += took * st.pass; t.plate.set(n, left - took * (kind === 'blunt' ? 1.1 : 0.55) - E * 0.4); if (E <= 0) break; }
    const into = Math.max(0, E), armoured = worst > 30, limb = P.limb, tough = 1; let dmg = into * P.k * (kind === 'stab' ? 1.05 : 1) / tough + shock * (place === 'head' || place === 'face' ? 0.20 : 0.105) * (kind === 'blunt' ? 1.6 : 1); if (place === 'face') dmg *= 1.2; if (t.gift === 'achilles' && place === 'shin') dmg *= 2.6; if (t.might > 1 && t.player) dmg *= 0.55; if (t.s === ST.down || t.s === ST.reel) dmg *= 1.35; if (back && by && t.facing(by) > 2.1) dmg *= 1.35;
    // a man lives through the loss of a hand's use; he falls, he bleeds, and he is there for the taking
    if (limb >= 2) { const cap = t.hpMax * (t.player ? 0.45 : 0.40); if (dmg > cap && t.hp > t.hpMax * 0.12) dmg = Math.min(dmg, Math.max(cap, t.hp > cap + 2 ? cap : t.hp - 2)); }
    if (t.gift === 'aeneas' && !t.saved && t.hp - dmg <= 0) { t.saved = true; dmg = Math.max(0, t.hp - t.hpMax * 0.3); t.safe = 2.2; t.bleed = 0; if (t.player) this.h.slow?.(0.18, 0.8); this.h.spared?.(t); } const H: Hurt = { by, place, seg: P.seg, bone: P.bone, x, y, z, dx, dy, dz, E: E0, into, kind, weapon, severed: -1, dmg }; t.hp -= dmg; t.lastHit = H; if (by) { t.lastBy = by; t.lastByT = this.time; } if (limb !== 1) t.limb[limb] = Math.max(0, t.limb[limb] - dmg / (t.hpMax * (limb === 0 ? 0.8 : 0.42))); if (into > 4 && kind !== 'blunt') t.bleed += into * (place === 'neck' ? 0.09 : place === 'groin' || place === 'thigh' ? 0.045 : 0.028); if (place === 'head' || place === 'face') t.daze = Math.min(1, t.daze + shock * 0.012 + dmg * 0.012);
    // ---- marks
    const slash = kind === 'cut', L = slash ? 0.045 + Math.min(0.09, into * 0.0012) : 0, half = slash ? 0.0035 + Math.min(0.009, into * 0.0001) : 0.007 + Math.min(0.012, into * 0.00012); if (into > 3) { const pa = [x - dx * L, y - dy * L, z - dz * L], pb = [x + dx * L, y + dy * L, z + dz * L]; a.mark(P.bone, pa, pb, kind === 'blunt' ? 0.02 : half, slash ? 0 : 1); a.look.blood = Math.min(0.85, a.look.blood + into * 0.0022); } else if (armoured) a.mark(P.bone, [x - dx * 0.05, y - dy * 0.05, z - dz * 0.05], [x + dx * 0.05, y + dy * 0.05, z + dz * 0.05], 0.0022, 2);
    // ---- sound and spray
    const bt: Mat = MATOF[hardest], at = { x, y: y - 1.1, z }; if (into > 3) { this.sound(kind === 'stab' ? 'stab' : kind === 'cut' ? (into > 60 ? 'chop' : 'cut') : 'bone', at, sat(into / 90)); this.h.blood?.(x, y, z, slash ? dx * 0.8 + nx * 0.5 : nx - dx * 0.25, (slash ? dy * 0.8 + ny * 0.5 : ny) + 0.25, slash ? dz * 0.8 + nz * 0.5 : nz - dz * 0.25, sat(into / 75), kind === 'blunt' ? 0.2 : 0.6); }
    if (armoured) { this.sound(cos < 0.45 && into <= 3 ? 'glance' : 'dent', at, sat(E0 / 150), { a: 'bronze', b: bt, armour: 1 }); if (hardest === 'bronze' || hardest === 'scale') this.h.sparks?.(x, y, z, nx - dx, ny + 0.3, nz - dz, into > 3 ? 7 : 14); }
    // ---- straps burst, helmets fly
    if (hitPiece && (t.plate.get(hitPiece) ?? 1) <= 0 && a.worn.includes(hitPiece)) { a.shed(hitPiece, [dx * 2 + nx, 1.6, dz * 2 + nz]); t.weigh(); this.h.broke?.(t, hitPiece); this.sound('helmet_roll', at, 0.6); } else if (place === 'head' && shock > 42 && rnd.next() < 0.28 + shock * 0.0022) { const hm = a.worn.find((n) => ARMOUR[n]?.stuff !== 'cloth' && layers.includes(n)); if (hm) { a.shed(hm, [dx * 3.5, 2.2, dz * 3.5], 9); t.weigh(); this.h.broke?.(t, hm); this.sound('helmet_roll', at, 0.9); } }
    // ---- the body answers
    const push = clamp((E0 * 0.0085) * (kind === 'blunt' ? 1.7 : kind === 'stab' ? 0.8 : 1), 0, 4.5); if (!t.a.doll) { t.kx += dx * push; t.kz += dz * push; jolt(t, dx, dz, (y - t.y) / a.anim.k, push * 1.8 + dmg * 0.05); } t.bal -= (E0 * 0.16 + dmg * 0.7) * (kind === 'blunt' ? 1.6 : 1); this.h.hit?.(H, t);
    // ---- parting
    const mask = a.pieces[0].mask, need = PART[P.seg] * (t.player ? 1.5 : 1), clean = kind === 'cut' && into > need && (t.hp <= 0 || into > need * 1.9 || limb >= 2 && t.limb[limb] <= 0) && P.seg !== 0 && (P.place !== 'belly' && P.place !== 'groin' ? true : t.hp <= 0) && mask >> P.seg & 1; if (clean && !(t.player && t.hp > 0) && !(t.hero && t.hp > 0) && (P.seg !== 2 || place === 'neck' || into > 80)) { H.severed = P.seg; }
    if (H.severed >= 0 && (P.seg === SEG.head || P.seg === SEG.hips)) t.hp = Math.min(t.hp, 0); if (H.severed >= 7 && t.hp > 0) t.hp = Math.min(t.hp, 1);
    if (t.hp <= 0) { this.kill(t, H); return H; }
    if (H.severed >= 0) { this.part(t, H); if (H.severed >= 7) { this.knock(t, dx, 0.2, dz, 60); t.bleed += 9; } else { t.bleed += 5; t.reel(1.8); } this.snd?.cry('hurt', t.voice, { x, y: y + 0.4, z, force: 1 }); return H; }
    // disarmed by a cut hand
    if (P.place === 'arm' && limb === 2 && t.limb[2] < 0.35 && a.weapon && rnd.next() < 0.5) { a.dropWeapon([dx, 1.5, dz]); this.h.broke?.(t, 'weapon'); if (t.spare) this.swap(t); }
    if (t.s !== ST.down) { const legCut = limb >= 4 && t.limb[limb] <= 0.05; if (t.bal <= -28 || legCut || (E0 > 230 && kind === 'blunt')) this.knock(t, dx, 0.25, dz, 40 + E0 * 0.35); else if (t.bal <= 0) t.reel(1.05); else if (dmg > 7 || push > 1.3) { const steel = (t.s === ST.strike && t.u > 0.3 && a.wdef.mass > 1.9) || (t.hero !== null && dmg < 22 && t.s !== ST.free); if (!steel) t.flinch(clamp(0.20 + dmg * 0.012, 0.2, 0.55)); } } else if (t.a.doll) this.phys.impulse(t.a.doll.b[P.seg], x, y, z, dx * 60, dy * 40, dz * 60);
    if (dmg > 4 && rnd.next() < 0.75) { t.shout = 1; this.snd?.cry('hurt', t.voice, { x: t.x, y: t.y + 1.6, z: t.z, force: sat(dmg / 40) }); } return H;
  }
  /** A blow in a finishing move: it lands where it is meant to. */
  smite(t: Fighter, by: Fighter, cap: number, dx: number, dy: number, dz: number, J: number, kind: 'cut' | 'stab' | 'blunt', weapon: string, kill: boolean, sever = -1): Hurt {
    const P = PLACE[cap], c = this.capsules(t), o = cap * 7, l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const r = c[o + 6], cut = kind === 'cut', n = by.held || by.s === ST.bound ? 1 : 0; let x = (c[o] + c[o + 3]) / 2, y = (c[o + 1] + c[o + 4]) / 2, z = (c[o + 2] + c[o + 5]) / 2; const qx = by.x - x, qz = by.z - z, ql = Math.hypot(qx, qz) || 1; if (cut && n) { x += (qx / ql) * r; z += (qz / ql) * r; } else { x -= dx * r; y -= dy * r; z -= dz * r; } this.hx = x; this.hy = y; this.hz = z;
    const h: Hurt = { by, place: P.place, seg: P.seg, bone: P.bone, x, y, z, dx, dy, dz, E: J, into: J, kind, weapon, severed: sever, dmg: J }; const L = cut ? 0.13 : 0; if (kind !== 'blunt') { t.a.mark(P.bone, [x - dx * L, y - dy * L, z - dz * L], [x + dx * L, y + dy * L, z + dz * L], cut ? 0.013 : 0.018, cut ? 0 : 1); t.a.look.blood = Math.min(0.9, t.a.look.blood + 0.25); by.a.look.blood = Math.min(0.7, by.a.look.blood + 0.12); by.a.touch(); this.sound(cut ? 'chop' : 'stab', { x, y: y - 1.1, z }, 1); this.h.blood?.(x, y, z, cut ? dx : qx / ql, 0.35, cut ? dz : qz / ql, 1, 0.7); } else this.sound('bone', { x, y: y - 1.1, z }, 0.8);
    t.lastHit = h; t.lastBy = by; t.lastByT = this.time; this.h.hit?.(h, t); if (by.player || t.player) this.h.shake?.(0.6, x, y, z); if (kill) { t.held = null; this.kill(t, h); } else t.bleed += 4; return h;
  }
  /** The head does not survive a great hammer. */
  crush(t: Fighter) { const a = t.a, hm = a.worn.find((n) => ARMOUR[n] && (n.startsWith('cor') || n.startsWith('open') || n.startsWith('con') || n === 'kegel' || n === 'tusk' || n === 'phrygian' || n === 'felt')); if (hm) a.shed(hm, [rnd.next() * 3 - 1.5, 2.5, rnd.next() * 3 - 1.5], 8); const P = a.bonesP, x = P[15], y = P[16] + 0.1, z = P[17]; for (let k = 0; k < 5; k++) this.h.blood?.(x, y, z, rnd.next() * 2 - 1, 0.5 + rnd.next(), rnd.next() * 2 - 1, 1, 0.8); this.h.splinters?.(x, y, z, 5, 0, 1, 0); const p = a.pieces[0].mask >> SEG.head & 1 ? a.sever(SEG.head) : null; if (p) p.mask = 0; }
  /** Blood under pressure from a named place. */
  spurtAt(t: Fighter, cap: number, k: number, secs: number) { const P = PLACE[cap], J = t.a.rig.joint, b = P.bone; this.h.spurt?.(t, b, J[b * 3], J[b * 3 + 1] + 0.05, J[b * 3 + 2] + 0.05, 0.3, 0.4, 1, 0.5 + k, secs); }
  /** The point comes out on the far side. */
  exitWound(t: Fighter, dx: number, dz: number) { const c = this.capsules(t), o = 3 * 7, r = c[o + 6], x = (c[o] + c[o + 3]) / 2 + dx * r, y = (c[o + 1] + c[o + 4]) / 2, z = (c[o + 2] + c[o + 5]) / 2 + dz * r; t.a.mark(PLACE[3].bone, [x, y, z], [x, y, z], 0.016, 1); this.h.blood?.(x, y, z, dx, 0.2, dz, 0.9, 0.6); }
  /** Take a limb off, with what follows. */
  part(t: Fighter, h: Hurt) {
    const a = t.a, s = h.severed; if (!a.doll) { if (!(s >= 3 && s <= 6 && t.alive)) a.fall(0.55, 1.3, 0.3); } if (s >= 3 && s <= 6 && t.alive) { if (s >= 5) { if (a.weapon) a.dropWeapon([h.dx, 1, h.dz]); } else if (a.shield) a.dropShield([h.dx, 1, h.dz]); a.look.vis &= ~0; }
    this.sound('sever', { x: h.x, y: h.y - 1.1, z: h.z }, 1); this.h.blood?.(h.x, h.y, h.z, h.dx, 0.7, h.dz, 1, 1); this.h.slow?.(0.3, t.lastBy?.player ? 0.5 : 0); if (!a.doll) { t.hp = Math.min(t.hp, t.hpMax * 0.35); return; } const p = a.sever(s); if (!p || !a.doll) return; const d = a.doll, b = d.b[s], up = s === 2 ? 5.5 : 3; this.phys.impulse(b, this.phys.X[b * 3], this.phys.X[b * 3 + 1] + 0.04, this.phys.X[b * 3 + 2], h.dx * 1.6 * up, up * (0.8 + rnd.next() * 0.5), h.dz * 1.6 * up); for (let k = 0; k < 3; k++) this.phys.W[b * 3 + k] += (rnd.next() - 0.5) * 16; const J = a.rig.joint, at = [0, B.spine1, B.neck, B.uarmL, B.farmL, B.uarmR, B.farmR, B.thighL, B.calfL, B.thighR, B.calfR][s], host = [0, 3, 3, 3, B.uarmL, 3, B.uarmR, 0, B.thighL, 0, B.thighR][s]; this.h.spurt?.(t, host, J[at * 3], J[at * 3 + 1] + (s === 2 ? 0.05 : 0), J[at * 3 + 2], J[at * 3] - J[host * 3], J[at * 3 + 1] - J[host * 3 + 1] + (s === 2 ? 0.3 : 0), J[at * 3 + 2] - J[host * 3 + 2], 1, s === 2 ? 2.6 : 1.8);
  }
  knock(t: Fighter, dx: number, dy: number, dz: number, J: number, secs = 0) {
    if (t.s === ST.dead) return; if (t.a.doll) { this.phys.impulse(t.a.doll.b[0], t.x, t.y + 0.3, t.z, dx * J, dy * J, dz * J); return; } t.set(ST.down, secs); t.ward = false; t.draw = 0; const d = t.a.fall(0.75, 1.3, 0.05); if (!d) { t.reel(1); return; } for (const s of [0, 1]) { const b = d.b[s]; this.phys.impulse(b, this.phys.X[b * 3], this.phys.X[b * 3 + 1] + 0.12, this.phys.X[b * 3 + 2], dx * J * (s ? 0.35 : 0.65), dy * J * 0.5 + 6, dz * J * (s ? 0.35 : 0.65)); } this.sound('bodyfall', t, 0.6, { armour: sat(t.weight / 30) }); if (!t.player && rnd.next() < 0.25 && t.a.weapon) { t.a.dropWeapon([dx, 1, dz]); } this.h.dust?.(t.x, t.y, t.z, 0.6, t.surf);
  }
  /** Up from the ground: borrow the pose the physics left and play the rise from there. */
  stand(t: Fighter) {
    const a = t.a, d = a.doll; if (!d) return; const face = new Float32Array(3); qRot(face, 0, d.wG, B.spine3 * 4, 0, 0, 1); const up = face[1] > 0, name = up ? (rnd.next() < 0.5 ? 'riseBack' : 'riseBack2') : rnd.next() < 0.5 ? 'riseFront' : 'riseFront2', c = this.S.clips[name], f0 = Math.round(c.frames * (up ? 0.14 : 0.10)); this.phys.pose(d, a.pieces[0].mask, d.wG, d.wP, d.rot);
    const gy = this.sol.floor(d.wP[0], d.wP[2], d.cy + 0.3); a.anim.riseFrom(name, f0, d.wG, d.wP, gy, a.c.scale, t.player ? 2.3 : 1.7 + 0.4 * t.tr.speed); t.yaw = t.i.yaw = a.anim.riseYaw; t.x = d.wP[0] - a.anim.riseX; t.z = d.wP[2] - a.anim.riseZ; t.y = this.sol.floor(t.x, t.z, gy + 0.5); t.vx = t.vz = t.kx = t.kz = 0; a.recover(); t.set(ST.rise, 2.4); t.bal = t.balMax; t.air = 0; const c2 = a.c; c2.x = t.x; c2.y = t.y; c2.z = t.z; c2.yaw = t.yaw;
  }
  kill(t: Fighter, h: Hurt | null) {
    if (t.s === ST.dead) return; const a = t.a, by = h?.by ?? (this.time - t.lastByT < 7 ? t.lastBy : null), was = t.s; t.set(ST.dead); t.hp = 0; t.diedT = this.time; t.ward = false; t.held = null; const quiet = h && (h.severed === 2 || h.place === 'neck'); const tone = !h ? 0.3 : h.severed >= 0 ? 0.5 : h.kind === 'stab' ? 0.85 : h.kind === 'blunt' ? 0.35 : 0.65;
    if (!a.doll) a.fall(tone, h?.kind === 'stab' ? 1.5 : 1.9, h?.kind === 'stab' ? 0.4 : 0.22); const d = a.doll; if (d && h) { if (h.severed >= 0) this.part(t, h); const J = clamp(h.E * (h.kind === 'blunt' ? 0.75 : 0.42), 25, 210), s = h.severed >= 0 ? 0 : h.seg, b = d.b[s], b0 = d.b[0]; this.phys.impulse(b, h.x, h.y, h.z, h.dx * J * 0.45, h.dy * J * 0.3, h.dz * J * 0.45); this.phys.impulse(b0, this.phys.X[b0 * 3], this.phys.X[b0 * 3 + 1] + 0.06, this.phys.X[b0 * 3 + 2], h.dx * J * 0.55, h.dy * J * 0.2, h.dz * J * 0.55); if (h.kind === 'stab' && (h.place === 'belly' || h.place === 'chest')) this.clutch(t); }
    if (a.weapon && rnd.next() < 0.86) a.dropWeapon([(rnd.next() - 0.5) * 2, 0.8, (rnd.next() - 0.5) * 2]); if (a.shield && rnd.next() < 0.35) a.dropShield([0, 0.5, 0]); a.anim.pain = 1; a.anim.shout = 0.8; if (!quiet) this.snd?.cry('death', t.voice, { x: t.x, y: t.y + 1.5, z: t.z, force: 0.9 }); else this.sound('gurgle', t, 0.8); this.sound('bodyfall', t, 0.8, { armour: sat(t.weight / 30) });
    if (h && h.into > 10 && h.severed < 0 && h.kind !== 'blunt') { const b = a.toBind(h.bone, h.x, h.y, h.z, new Float32Array(3)); this.h.spurt?.(t, h.bone, b[0], b[1], b[2], -h.dx, 0.3, -h.dz, h.place === 'neck' ? 1 : 0.45, h.place === 'neck' ? 2.4 : 1.1); } if (h && h.place === 'belly' && h.kind === 'cut' && h.into > 45) this.h.gut?.(t, h.x, h.y, h.z, h.dx, h.dy, h.dz);
    const i = this.men.indexOf(t); if (i >= 0) this.men.splice(i, 1); this.fallen.push(t); t.standing = false; if (h && h.severed < 0 && was !== ST.down && !t.hero && !t.player && h.place !== 'head' && h.place !== 'neck' && h.place !== 'face' && rnd.next() < 0.24) t.downT = 6 + rnd.next() * 14; else t.downT = 0; if (by && by !== t) { by.kills++; if (by.gift === 'diomedes') { by.st = by.stMax; by.hp = Math.min(by.hpMax, by.hp + by.hpMax * 0.07); by.bleed *= 0.4; } } for (const m of this.men) if (m.target === t) m.target = null; this.h.killed?.(t, h, by);
  }
  /** Hands go to the wound. */
  private clutch(t: Fighter) { const d = t.a.doll; if (!d) return; for (const s of [3, 5]) { d.hold[s * 3] = -0.55; d.hold[s * 3 + 2] = s === 3 ? -0.75 : 0.75; d.hold[(s + 1) * 3] = 1.0; d.grip[s] = d.grip[s + 1] = 1.3; } d.grip[8] = d.grip[10] = 0.4; }
  /** Some do not die at once. */
  private writhe(f: Fighter, dt: number) { if (f.downT <= 0 || !f.a.doll) return; f.downT -= dt; const d = f.a.doll; f.a.anim.dead = Math.min(f.a.anim.dead, 0.15); f.a.anim.pain = 0.8 + 0.2 * Math.sin(this.time * 3 + f.id); if (rnd.next() < dt * 1.1) { this.phys.wake(d); d.tone = 0.5; const s = rnd.pick([0, 4, 6, 8, 10]), b = d.b[s]; this.phys.impulse(b, this.phys.X[b * 3], this.phys.X[b * 3 + 1], this.phys.X[b * 3 + 2], (rnd.next() - 0.5) * 9, 3 + rnd.next() * 3, (rnd.next() - 0.5) * 9); if (rnd.next() < 0.4) this.snd?.cry('groan', f.voice, { x: f.x, y: f.y + 0.2, z: f.z, force: 0.4 }); } if (f.downT <= 0) { f.a.anim.dead = 0.2; } }

  // ---- hands, feet and shields used as weapons
  shoveHit(f: Fighter, kick: boolean) {
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw); let best: Fighter | null = null, bd = kick ? 1.55 : 1.5; for (const t of this.men) { if (t === f || !this.foes(f, t) || t.held || t.s === ST.down || t.safe > 0) continue; const d = f.dist(t); if (d < bd && f.facing(t) < 0.75 && Math.abs(t.y - f.y) < 1) { bd = d; best = t; } }
    if (!best) { if (kick) this.sound('swing', f, 0.3, { speed: 7, size: 0.4 }); return; } const t = best, dx = (t.x - f.x) / bd, dz = (t.z - f.z) / bd, pw = f.tr.power * (kick ? 1 : 1.15) * (0.8 + 0.2 * f.weight / 20), px = t.x - dx * 0.2, py = t.y + (kick ? 1.0 : 1.25), pz = t.z - dz * 0.2, close = Math.max(0, f.vx * dx + f.vz * dz); t.lastBy = f; t.lastByT = this.time; this.sound(kick ? 'kick' : 'block', { x: px, y: py - 1.1, z: pz }, 0.8, { a: 'hide', b: t.a.sdef ? 'hide' : 'flesh' }); this.h.dust?.(t.x, t.y, t.z, 0.25, t.surf); const force = (42 + close * 9) * pw; t.bal -= force * (t.ward && t.a.sdef ? 0.8 : 1.15); t.kx += dx * (3.4 + close * 0.4) * pw; t.kz += dz * (3.4 + close * 0.4) * pw; jolt(t, dx, dz, kick ? 1.0 : 1.4, 5); if (!kick) { t.daze = Math.min(1, t.daze + 0.35); t.hp -= 3 * pw; } if (f.player || t.player) { f.freeze = 0.04; t.freeze = 0.03; this.h.shake?.(0.3, px, py, pz); }
    const wall = this.sol.push(t.x + dx * 0.9, t.z + dz * 0.9, 0.3, t.y + 0.5, t.y + 1.6), edge = this.sol.floor(t.x + dx * 1.3, t.z + dz * 1.3, t.y + 0.5) < t.y - 1.4; if (t.bal <= 0 || edge || (Math.hypot(t.vx, t.vz) > 3.6 && t.facing(f) < 1)) this.knock(t, dx, edge ? 0.35 : 0.18, dz, (edge ? 330 : 170) * pw); else if (t.ward || f.gift === 'odysseus') { t.ward = false; t.wardT = 9; t.reel(f.gift === 'odysseus' ? 1.15 : 0.78); this.h.broke?.(t, 'guard'); } else t.flinch(wall ? 0.8 : 0.45); if (t.hp <= 0) this.kill(t, null);
  }
  loose(f: Fighter, draw: number) { this.missiles.launch(f, draw); }
  swap(f: Fighter) { const o = f.a.weapon, s = f.spare; if (!s) return; f.a.arm(s); f.spare = o; f.weigh(); f.set(ST.free); this.sound('draw_blade', f, 0.7); }
  finisher(f: Fighter): boolean { return this.pairs.tryStart(f); }
  // ---- whose turn it is: a man is pressed by a few at a time, the rest wait their chance
  private turns = new Map<Fighter, Fighter[]>(); /** the player's last habit, for enemies who watch */ readonly habit = { dx: 0, dy: 0, kind: '', n: 0 }; /** 0..1 how loud the crowd is */ heat = 0; /** 1 in daylight, less at night: how well men see */ light = 1; /** way round walls */ nav: ((f: Fighter, x: number, z: number) => [number, number] | null) | null = null;
  askTurn(f: Fighter, t: Fighter) { let l = this.turns.get(t); if (!l) this.turns.set(t, (l = [])); for (let i = l.length - 1; i >= 0; i--) if (!l[i].able || l[i].target !== t || l[i].gone) l.splice(i, 1); if (l.includes(f)) return true; const max = t.player ? this.diff.press : t.hero ? 3 : 2; if (l.length >= max) return false; l.push(f); return true; }
  endTurn(f: Fighter) { for (const l of this.turns.values()) { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); } }
  crowdOn(t: Fighter) { return this.turns.get(t)?.length ?? 0; }
  note(b: { dx: number; dy: number; kind: string }) { const h = this.habit; if (h.kind === b.kind && h.dx * b.dx + h.dy * b.dy > 0.75) h.n = Math.min(5, h.n + 1); else h.n = Math.max(0, h.n - 1); h.dx = b.dx; h.dy = b.dy; h.kind = b.kind; }
  /** Take something from the ground: what he held goes down in its place. */
  pickUp(f: Fighter, it: import('./litter.ts').Item): boolean {
    const a = f.a, n = it.name.split('+')[0]; if (it.kind === 'weapon') { if (a.weapon) { if (!f.spare) f.spare = a.weapon; else a.dropWeapon([0, 0.5, 0]); } this.litter.take(it); a.arm(n); } else if (it.kind === 'shield') { if (a.wdef.hands === 2 && a.wdef.guard !== 'pole') return false; if (a.shield) a.dropShield([0, 0.5, 0]); this.litter.take(it); a.carry(n); f.shieldMax = f.a.sdef!.hp; f.shieldHp = Math.max(it.hp, f.shieldMax * 0.3); } else return this.wear(f, it); f.weigh(); this.sound('pickup', f, 0.6); return true;
  }
  /** Put on a dead man's bronze. */
  wear(f: Fighter, it: import('./litter.ts').Item): boolean { const l = it.name.split('+'), slot = PIECES[l[0]]?.slot; if (!slot) return false; for (const n of [...f.a.worn]) if (PIECES[n]?.slot === slot || (slot === 'head' && PIECES[n]?.slot === 'crest')) { f.a.shed(n, [0, 0.6, 0], 1); f.plate.delete(n); } this.litter.take(it); f.a.worn.push(...l); f.a.dress(); for (const n of l) if (ARMOUR[n]) f.plate.set(n, Math.max(ARMOUR[n].hp * 0.4, it.hp)); f.weigh(); this.sound('strap', f, 0.7); return true; }
  /** Some men are walls: nobody runs while they stand. */
  steady(f: Fighter) { for (const m of this.men) if (m.side === f.side && (m.gift === 'ajax' || m.gift === 'hector') && m !== f && f.dist(m) < 15) return true; return false; }
  /** Best man to deal with in a direction. */
  pick(f: Fighter, yaw: number, reach: number, cone: number): Fighter | null { let best: Fighter | null = null, bs = 1e9; for (const t of this.men) { if (t === f || !this.foes(f, t) || t.held || t.gone) continue; const d = f.dist(t); if (d > reach || Math.abs(t.y - f.y) > 2.5) continue; const a = Math.abs(wrapAngle(Math.atan2(t.x - f.x, t.z - f.z) - yaw)); if (a > cone) continue; const s = d * (1 + a * 1.6) + (t.s === ST.down ? 2.5 : 0); if (s < bs) { bs = s; best = t; } } return best; }
  /** Is there a clear line between two men? */
  sees(a: Fighter, b: Fighter) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1; return !this.sol.ray(a.x, a.y + 1.6, a.z, dx / d, dy / d, dz / d, d - 0.3, true); }
}
/** Shake a man with a push given in the world, at a height above his feet. */
export function jolt(t: Fighter, dx: number, dz: number, h: number, k: number) { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); t.a.anim.jolt(dx * c - dz * s, h, dx * s + dz * c, k); }
