// From what happened to what is heard: each event of the contract becomes up to three layers from the bank, with a
// distance at which it is at full strength, a distance past which nobody hears it, and a limit on how often it may speak.
import { clamp, type Rng, sat } from '../core/math.ts';
import type { Cry, Mat, Sfx, SfxOpt } from './api.ts';
import { BANK, type Name } from './bank.ts';

export interface Layer { n: Name; g: number; /** playback rate */ p?: number; /** seconds late */ t?: number; /** choose this variation */ i?: number }
export interface Spec {
  /** metres at full level */ ref: number; /** metres at which it is gone */ reach: number; /** events per second, close by and far off */ near: number; far: number;
  /** share sent to the room */ wet: number; /** below-hearing weight for blows close to the listener */ sub?: number; /** poem: untouched by slow motion, daze and distance */ poem?: boolean; /** how much it matters when voices run out */ rank?: number; /** random pitch, ± share */ vary?: number; /** pushes the music back */ duck?: number;
  plan: (o: SfxOpt, f: number, r: Rng) => Layer[];
}
const HARD: readonly (Mat | undefined)[] = ['bronze', 'stone', 'bone'], SOFT: readonly (Mat | undefined)[] = ['dirt', 'sand', 'grass', 'mud'];
const STEP: Partial<Record<Mat, Name>> = { dirt: 'st_dirt', sand: 'st_sand', stone: 'st_stone', wood: 'st_wood', water: 'st_water', grass: 'st_grass', mud: 'st_mud', flesh: 'st_mud', cloth: 'st_dirt', bronze: 'st_stone', bone: 'st_wood', leather: 'st_wood', hide: 'st_wood', linen: 'st_dirt' };
const step = (m: Mat | undefined): Name => STEP[m ?? 'dirt'] ?? 'st_dirt';
/** harder is louder, and a little lower: more of the thing moves */
const lv = (f: number, lo = 0.3) => lo + (1 - lo) * f ** 1.3, low = (f: number, d = 0.12) => 1 + d * (0.55 - f);
const one = (n: Name, g = 1, p = 1, t = 0): Layer => ({ n, g, p, t }), oddOr = (n: Name, odd: boolean, r: Rng): number => { const k = BANK[n].n, i = r.int(0, k - 1); return (i & 1) === (odd ? 1 : 0) ? i : (i + 1) % k; };
const spec = (ref: number, reach: number, near: number, far: number, wet: number, plan: Spec['plan'], x: Partial<Spec> = {}): Spec => ({ ref, reach, near, far, wet, plan, ...x });
const just = (n: Name, lo = 0.4): Spec['plan'] => (_o, f) => [one(n, lv(f, lo), low(f))];

export const SFX: Record<Sfx, Spec> = {
  // the loudness of a whoosh climbs steeply with speed, its colour with speed over size
  swing: spec(3.2, 22, 12, 4, 0.1, (o) => { const v = clamp(o.speed ?? 6 + 9 * (o.force ?? 0.6), 1, 32), z = clamp(o.size ?? 0.8, 0.2, 3), g = clamp((v / 11) ** 1.7, 0.12, 1.7), wood = o.a === 'wood' || z > 1.5; const n: Name = wood ? 'sw_shaft' : z < 0.42 ? 'sw_jab' : z > 1.05 || (v < 7 && z > 0.7) ? 'sw_heavy' : 'sw_blade', own = { sw_shaft: 2, sw_jab: 0.35, sw_heavy: 1.2, sw_blade: 0.75 }[n]; return [one(n, g, clamp((v / 11) ** 0.42 * (own / z) ** 0.3, 0.6, 1.75))]; }, { vary: 0.07 }),
  clang: spec(4.5, 130, 12, 7, 0.3, (o, f) => {
    const wood = o.a === 'wood' || o.b === 'wood' || o.a === 'leather' || o.b === 'leather', p = low(f, 0.16); if (wood) return [one('clack', lv(f), p), ...(o.a === 'bronze' || o.b === 'bronze' ? [one('tick', 0.45 * lv(f), p)] : [])];
    if (o.b === 'stone' || o.a === 'stone') return [one('arrow_hard', 2.2 * lv(f, 0.5), p * 0.84), one('clang', lv(f), p * 1.05, 0.001)];
    return f < 0.28 ? [one('tick', 0.5 + f * 1.6, p)] : f < 0.72 ? [one('clang', lv(f, 0.4), p)] : [one('clang_big', lv(f, 0.5), p), one('clang', 0.4 * f, p * 1.12, 0.004)]; }, { sub: 0.35, duck: 0.4, rank: 1.3 }),
  block: spec(4.5, 120, 10, 6, 0.26, (o, f) => { const p = low(f, 0.18); if (o.b === 'bone' || o.b === 'flesh') return [one('bone', lv(f, 0.5), low(f, 0.2)), one('punch', lv(f), 0.92)]; const b = o.b === 'hide' || o.b === 'leather' || o.b === 'linen' ? 'block_hide' : o.b === 'wood' ? 'block_wood' : 'block_bronze'; const L = [one(b, lv(f, 0.35), p)]; if (o.a === 'bronze' && f > 0.35) L.push(b === 'block_bronze' ? one('clang', 0.34 * f, p * 0.94, 0.001) : one('tick', 0.5 * f, p)); else if (o.a === 'wood') L.push(one('clack', 0.32 * f, p)); return L; }, { sub: 0.7, duck: 0.5, rank: 1.4 }),
  parry: spec(6, 90, 8, 2, 0.34, (_o, f) => [one('parry', lv(f, 0.7))], { sub: 0.8, duck: 1, rank: 4, vary: 0 }),
  cut: spec(3.5, 40, 9, 3, 0.12, (o, f) => [one('cut', lv(f), low(f, 0.2)), ...(o.b === 'bone' ? [one('bone', 0.6 * f, 1, 0.012)] : [])], { sub: 0.55, duck: 0.4, rank: 1.5 }),
  stab: spec(3.5, 40, 9, 3, 0.12, (o, f) => [one('stab', lv(f), low(f, 0.2)), ...(o.b === 'bone' ? [one('bone', 0.6 * f, 1, 0.015)] : [])], { sub: 0.55, duck: 0.4, rank: 1.5 }),
  chop: spec(3.8, 50, 8, 3, 0.14, (_o, f) => [one('chop', lv(f), low(f, 0.2)), ...(f > 0.6 ? [one('bone', 0.7 * (f - 0.4), 0.94, 0.01)] : [])], { sub: 0.85, duck: 0.6, rank: 1.6 }),
  glance: spec(4, 80, 9, 4, 0.24, (o, f) => [HARD.includes(o.b ?? 'bronze') ? one('glance_bronze', lv(f), low(f, 0.15)) : one('glance_soft', lv(f), low(f, 0.15))], { sub: 0.2, duck: 0.2 }),
  // size of the piece struck tells greave (0.15 m) from helmet (0.3) from corslet (0.5)
  dent: spec(4, 80, 9, 4, 0.2, (o, f) => { const z = o.size ?? 0.5, n: Name = HARD.includes(o.b ?? 'bronze') ? (z < 0.22 ? 'dent_greave' : z < 0.4 ? 'dent_helm' : 'dent_plate') : 'dent_soft'; return [one(n, lv(f), low(f, 0.16)), ...(f > 0.55 ? [one('punch', 0.5 * f, 0.9)] : [])]; }, { sub: 0.75, duck: 0.5, rank: 1.4 }),
  bone: spec(3, 28, 6, 2, 0.12, just('bone'), { sub: 0.3, rank: 1.4 }),
  sever: spec(4, 45, 4, 2, 0.15, (_o, f) => [one('sever', lv(f, 0.6)), one('bone', 0.5, 0.9, 0.02)], { sub: 0.8, duck: 0.7, rank: 2 }),
  gush: spec(2.5, 18, 4, 1, 0.08, just('gush')), gurgle: spec(2.2, 16, 2, 1, 0.08, just('gurgle', 0.6), { rank: 1.3 }),
  shield_break: spec(5, 110, 3, 2, 0.28, just('shield_break', 0.6), { sub: 1, duck: 1, rank: 2 }), shaft_break: spec(5, 100, 4, 2, 0.26, just('shaft_break', 0.6), { sub: 0.4, duck: 0.6, rank: 1.8 }), helmet_roll: spec(3.5, 45, 2, 1, 0.24, just('helmet_roll', 0.5), { rank: 1.2 }),
  kick: spec(3.5, 40, 6, 3, 0.14, (o, f) => [one('kick', lv(f), low(f, 0.2)), ...(o.b === 'bronze' || o.b === 'hide' || o.b === 'wood' ? [one(o.b === 'bronze' ? 'dent_plate' : 'block_hide', 0.4 * f, 0.9)] : [])], { sub: 0.7, duck: 0.4 }),
  punch: spec(3, 30, 6, 2, 0.12, (o, f) => [one('punch', lv(f), low(f, 0.2)), ...(o.b === 'bronze' ? [one('dent_soft', 0.5 * f, 1.1)] : [])], { sub: 0.45, duck: 0.3 }),
  bodyfall: spec(4, 60, 5, 3, 0.16, (o, f, r) => { const w = o.weight ?? f, m = o.armour ?? 0, L = [one('bodyfall', lv(w, 0.5), 1.08 - 0.2 * w)]; if (m > 0.15) L.push({ n: 'armourfall', g: 0.25 + 0.65 * m, p: 1.05 - 0.08 * m, t: 0.03, i: oddOr('armourfall', m > 0.62, r) }); else L.push(one(step(o.b), 1.3, 0.8)); return L; }, { sub: 0.55, rank: 1.3 }),
  armourfall: spec(5, 90, 3, 2, 0.24, (o, f, r) => { const w = o.weight ?? f; return [{ n: 'armourfall', g: lv(w, 0.5), p: 1.07 - 0.13 * w, i: oddOr('armourfall', w > 0.5, r) }, one('bodyfall', 0.55 * lv(w, 0.4), 0.94, 0)]; }, { sub: 0.7, duck: 0.4, rank: 2 }),
  step: spec(3, 26, 9, 9, 0.12, (o, f, r) => { const L = [one(step(o.b), 0.25 + 0.95 * f, 1.06 - 0.12 * f)]; if ((o.armour ?? 0) > 0.05) L.push(one('jingle', (0.2 + 0.7 * f) * o.armour!, r.range(0.92, 1.1), 0.01)); return L; }, { rank: 0.6, vary: 0.06 }),
  slide: spec(3, 24, 4, 2, 0.12, (o, f) => [one('slide', lv(f), low(f)), ...(o.armour ? [one('jingle', 0.5 * o.armour)] : [])]),
  roll: spec(3, 24, 4, 2, 0.12, (o, f) => [one('roll', lv(f, 0.5)), ...(o.armour ? [one('jingle', 0.8 * o.armour, 0.92, 0.06), one('jingle', 0.6 * o.armour, 1.05, 0.28)] : [])]),
  jump: spec(3, 22, 4, 2, 0.1, (o, f) => [one('jump', lv(f, 0.5)), ...(o.armour ? [one('jingle', 0.6 * o.armour, 1.06)] : [])]),
  land: spec(3.2, 30, 5, 3, 0.14, (o, f) => [one('land', lv(f, 0.4), 1.06 - 0.16 * f), one(step(o.b), 0.5 + 0.9 * f, 0.86), ...(o.armour ? [one('jingle', (0.5 + 0.6 * f) * o.armour, 0.95, 0.012)] : [])], { sub: 0.45 }),
  splash: spec(4, 45, 5, 3, 0.2, (_o, f) => [one('splash', lv(f), 1.18 - 0.32 * f)]),
  bow_draw: spec(2.5, 12, 3, 1, 0.08, just('bow_draw', 0.6)), bow_loose: spec(3.5, 60, 8, 5, 0.2, just('bow_loose', 0.5), { sub: 0.12 }), arrow_by: spec(3, 22, 8, 3, 0.1, (o) => { const v = clamp(o.speed ?? 45, 15, 80); return [one('arrow_by', clamp(v / 45, 0.5, 1.4), (v / 45) ** 0.35)]; }, { rank: 1.2 }),
  arrow_hit: spec(3.8, 60, 8, 5, 0.2, (o, f) => { const b = o.b ?? 'dirt', g = lv(f, 0.5), p = low(f, 0.15); if (b === 'flesh') return [one('stab', 0.7 * g, 1.22), one('arrow_wood', 0.3 * g, 1.2)]; if (b === 'water') return [one('splash', 0.35, 1.6)]; if (HARD.includes(b)) return [one('arrow_hard', g, p)]; if (SOFT.includes(b) || b === 'cloth' || b === 'linen') return [one('arrow_dirt', g, p)]; return [one('arrow_wood', g, p)]; }, { sub: 0.15 }),
  spear_throw: spec(3.2, 25, 4, 2, 0.1, just('spear_throw', 0.6)),
  spear_hit: spec(4.5, 90, 6, 4, 0.24, (o, f) => { const b = o.b ?? 'dirt', g = lv(f, 0.5), p = low(f, 0.15); if (b === 'flesh') return [one('stab', g, 0.86), one('spear_wood', 0.4 * g, 1.05)]; if (b === 'water') return [one('splash', 0.7, 1.15)]; if (b === 'bronze') return [one('spear_wood', 0.8 * g, p), one('block_bronze', 0.8 * g, p)]; if (b === 'stone' || b === 'bone') return [one('spear_wood', 0.6 * g, 1.1), one('arrow_hard', g, 0.8)]; if (SOFT.includes(b)) return [one('spear_dirt', g, p)]; return [one('spear_wood', g, p)]; }, { sub: 0.6, duck: 0.4, rank: 1.5 }),
  draw_blade: spec(3, 18, 3, 1, 0.16, just('draw_blade', 0.6)), sheathe: spec(2.6, 14, 3, 1, 0.12, just('sheathe', 0.6)), pickup: spec(2.6, 14, 4, 1, 0.1, just('pickup', 0.6)), strap: spec(2.4, 12, 4, 1, 0.08, just('strap', 0.6)),
  whet: spec(2.6, 28, 2, 1, 0.14, just('whet', 0.6)), hammer: spec(4.5, 160, 5, 3, 0.34, just('hammer', 0.4), { vary: 0.02 }), fire_flare: spec(5, 80, 2, 2, 0.14, just('fire_flare', 0.5)),
  // the bank's thunder comes from four distances; a strong one is close
  thunder: spec(400, 1e5, 1, 1, 0.1, (_o, f, r) => [{ n: 'thunder', g: 0.5 + 0.6 * f, i: f > 0.7 ? 0 : f > 0.45 ? 1 : 2 + r.int(0, 1) }], { sub: 0, duck: 0.5, rank: 3 }),
  horn: spec(26, 900, 2, 2, 0.42, (o, f, r) => [{ n: 'horn', g: lv(f, 0.5), i: oddOr('horn', (o.size ?? 0) > 1 || o.b === 'bone' || o.a === 'bone', r) }], { rank: 3, vary: 0.012 }), drum: spec(14, 500, 6, 4, 0.3, just('drum', 0.35), { sub: 0.4, rank: 1.6 }),
  gate_creak: spec(9, 160, 1, 1, 0.36, just('gate_creak', 0.6), { rank: 2 }), gate_boom: spec(12, 400, 2, 1, 0.5, just('gate_boom', 0.6), { sub: 1, duck: 0.8, rank: 3 }), bell: spec(35, 900, 2, 2, 0.4, just('bell', 0.6), { rank: 3, vary: 0 }),
  horse: spec(5, 140, 2, 2, 0.24, (_o, f, r) => [{ n: 'horse', g: lv(f, 0.5), i: oddOr('horse', f < 0.35, r) }]), dog: spec(5, 160, 3, 2, 0.3, just('dog', 0.5)), gull: spec(8, 160, 2, 1, 0.22, just('gull', 0.5)), wings: spec(4, 60, 1, 0.6, 0.12, just('wings', 0.6)), cicada: spec(6, 50, 0.4, 0.3, 0.1, just('cicada', 0.6)), owl: spec(8, 160, 1, 0.5, 0.4, just('owl', 0.6)),
  coins: spec(2.6, 16, 4, 1, 0.12, just('coins', 0.6)), pour: spec(2.4, 12, 2, 1, 0.1, just('pour', 0.6)), door: spec(3.6, 40, 2, 1, 0.3, just('door', 0.6), { sub: 0.2 }), dice: spec(2.2, 12, 4, 1, 0.14, just('dice', 0.6)),
  ui_move: spec(1, 9, 14, 9, 0.05, () => [one('ui_move')], { poem: true, vary: 0.02 }), ui_ok: spec(1, 9, 8, 8, 0.2, () => [one('ui_ok')], { poem: true, vary: 0 }), ui_back: spec(1, 9, 8, 8, 0.08, () => [one('ui_back')], { poem: true, vary: 0.02 }), ui_page: spec(1, 9, 6, 6, 0.08, () => [one('ui_page')], { poem: true }),
  verse: spec(1, 9, 1, 1, 0.55, () => [one('verse')], { poem: true, rank: 9, vary: 0 }), glory: spec(1, 9, 1, 1, 0.5, () => [one('glory')], { poem: true, rank: 9, vary: 0, duck: 1.6 }), omen: spec(1, 9, 1, 1, 0.5, () => [one('omen')], { poem: true, rank: 9, vary: 0, duck: 1.4 }),
  // for whoever fights by ear: a knock as the arm goes back, a clear tick when it is time to turn it
  cue_low: spec(9, 60, 6, 2, 0, () => [one('clack', 1.3, 0.55)], { rank: 8, vary: 0 }), cue_high: spec(9, 60, 6, 2, 0, () => [one('tick', 1.7, 1.7)], { rank: 9, vary: 0 }),
  heartbeat: spec(1, 9, 4, 4, 0, (_o, f) => [one('heartbeat', 0.35 + 0.65 * f, 1.06 - 0.12 * f)], { poem: true, rank: 9, vary: 0.01 }), darkness: spec(1, 9, 1, 1, 0.4, () => [one('darkness')], { poem: true, rank: 9, vary: 0, duck: 2 }),
};

export interface CrySpec { ref: number; reach: number; near: number; far: number; rank: number; db: number }
const c = (ref: number, reach: number, near: number, far: number, rank: number, db: number): CrySpec => ({ ref, reach, near, far, rank, db });
export const CRIES: Record<Cry, CrySpec> = { effort: c(3.2, 26, 5, 1.5, 0.9, -5), hurt: c(4, 60, 5, 2, 1.4, -3), death: c(5, 90, 4, 2, 2, -1), choke: c(2.6, 18, 2, 0.5, 1.5, -8), rage: c(6, 130, 3, 2, 1.6, 0), taunt: c(5, 80, 2, 1, 1.3, -3), fear: c(5, 90, 3, 1.5, 1.4, -2), cheer: c(6, 130, 4, 2, 1.2, -1), order: c(7, 150, 2, 1, 1.8, -1), laugh: c(4, 50, 2, 0.6, 1, -7), groan: c(3, 30, 3, 1, 1, -7), breath: c(2.8, 14, 3, 0.4, 0.9, -2) };

/** What air does to a far sound: loudness by distance, then the top end going first. */
export const attenuate = (d: number, ref: number) => (d <= ref ? 1 : ref / d);
export const airCut = (d: number) => clamp(21000 / (1 + d / 26) ** 1.35, 500, 21000);
/** Slow motion: sounds fall by less than their speed would say, but lose their edge. */
export const slowRate = (k: number) => clamp(k, 0.05, 2) ** 0.62, slowCut = (k: number) => (k >= 0.98 ? 21000 : clamp(20000 * k ** 1.9, 750, 21000));
export const dazeCut = (k: number) => 21000 * 0.02 ** sat(k);
