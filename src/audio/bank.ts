// What has to be rendered, in which order, at which rate and level. Everything here is a plain description: the worker
// (or, without one, the main thread in small slices) turns a job into samples.
import { Rng } from '../core/math.ts';
import type { Cry, Voice } from './api.ts';
import { BEASTS } from './beasts.ts';
import { BEDS, chant, room, seat, shieldBeat, wave, type BedName, type Room } from './beds.ts';
import { finishing, type F32 } from './dsp.ts';
import { FOLEY, type FoleyName } from './foley.ts';
import { musicRate, playClip, type Clip } from './instruments.ts';
import { MOMENTS } from './moments.ts';
import { crying } from './voice.ts';
import { speaking } from './speech.ts';

export type Crowd = 'chant_a' | 'chant_e' | 'chant_h' | 'beat' | 'wave';
export type Name = FoleyName | keyof typeof BEASTS | keyof typeof MOMENTS | Crowd;
/** `n` variations, `sr` rate, `pri` 0 fight, 1 field, 2 colour, 3 rare; `db` loudness of the loudest 50 ms at one reference distance. */
export interface Family { n: number; sr: number; pri: number; db: number }
const f = (n: number, sr: number, pri: number, db: number): Family => ({ n, sr, pri, db });
const HI = 44100, MID = 32000, LO = 24000;
export const BANK: Record<Name, Family> = {
  // the click that wakes the engine wants its own sound
  ui_ok: f(2, MID, 0, -25), ui_move: f(3, MID, 0, -31), ui_back: f(2, MID, 0, -29), ui_page: f(3, MID, 0, -29),
  // the blade, the shield, the body: these must be there first
  sw_blade: f(6, MID, 0, -25), sw_heavy: f(4, LO, 0, -23), sw_shaft: f(4, LO, 0, -25), sw_jab: f(4, MID, 0, -25), clang: f(7, HI, 0, -15), clang_big: f(4, HI, 0, -13), tick: f(4, HI, 0, -21), clack: f(4, MID, 0, -17),
  parry: f(3, HI, 0, -11), block_bronze: f(6, MID, 0, -13), block_hide: f(6, LO, 0, -13), block_wood: f(4, MID, 0, -14), cut: f(6, MID, 0, -14), stab: f(6, MID, 0, -14), chop: f(5, MID, 0, -12.5), punch: f(4, LO, 0, -15), kick: f(4, LO, 0, -14),
  glance_bronze: f(4, HI, 0, -18), glance_soft: f(3, MID, 0, -21), dent_plate: f(5, MID, 0, -14), dent_helm: f(4, HI, 0, -14), dent_greave: f(3, HI, 0, -17), dent_soft: f(4, LO, 0, -17), bone: f(4, MID, 0, -15),
  st_dirt: f(8, LO, 0, -29), st_sand: f(6, MID, 0, -30), st_stone: f(8, MID, 0, -28), st_wood: f(5, LO, 1, -27), st_grass: f(6, MID, 0, -30), jingle: f(7, MID, 0, -31), gear: f(6, LO, 0, -32), crack: f(8, HI, 0, -19), ring_out: f(8, HI, 0, -25), whump: f(6, LO, 0, -17), settle: f(6, MID, 0, -27), wet: f(6, MID, 0, -23), strain: f(6, LO, 0, -24), bodyfall: f(4, LO, 0, -17), armourfall: f(4, MID, 0, -14), sub: f(3, LO, 0, -20),
  // the rest of the field
  sever: f(3, MID, 1, -13), gush: f(4, MID, 1, -20), gurgle: f(3, MID, 1, -22), shield_break: f(3, MID, 1, -12), shaft_break: f(3, MID, 1, -14), helmet_roll: f(3, MID, 1, -21), scrape: f(3, HI, 1, -23), slide: f(3, MID, 1, -27), roll: f(3, MID, 1, -24), jump: f(3, LO, 1, -29), land: f(4, LO, 1, -23),
  bow_draw: f(2, MID, 1, -28), bow_loose: f(5, MID, 1, -19), arrow_by: f(5, MID, 1, -21), arrow_wood: f(5, MID, 1, -17), arrow_dirt: f(4, MID, 1, -22), arrow_hard: f(4, MID, 1, -19), spear_throw: f(3, LO, 1, -23), spear_wood: f(4, MID, 1, -14), spear_dirt: f(3, MID, 1, -19), draw_blade: f(3, HI, 1, -23), sheathe: f(2, MID, 1, -25),
  st_water: f(5, MID, 1, -26), st_mud: f(5, MID, 1, -28), splash: f(4, MID, 1, -18), drum: f(4, LO, 1, -13), heartbeat: f(3, LO, 1, -17), darkness: f(1, LO, 1, -17), glory: f(1, MID, 1, -14), horn: f(4, LO, 1, -14),
  // colour
  pickup: f(3, MID, 2, -26), strap: f(3, MID, 2, -27), verse: f(2, LO, 2, -20), omen: f(2, LO, 2, -15), beat: f(3, LO, 2, -13), chant_a: f(2, LO, 2, -15), chant_e: f(2, LO, 2, -15), chant_h: f(2, LO, 2, -15),
  whet: f(2, MID, 2, -25), hammer: f(4, HI, 2, -17), coins: f(3, HI, 2, -26), dice: f(3, MID, 2, -25), pour: f(2, MID, 2, -28), door: f(3, LO, 2, -22), fire_flare: f(2, LO, 2, -18), dog: f(5, MID, 2, -17), horse: f(4, MID, 2, -17), gull: f(4, LO, 2, -22), wings: f(4, MID, 2, -23), owl: f(2, LO, 2, -23), cicada: f(1, LO, 2, -21), wave: f(3, LO, 2, -21),
  flap: f(6, LO, 2, -24), gallop: f(3, LO, 2, -19), wall_crash: f(3, LO, 1, -10),
  gate_creak: f(2, LO, 3, -15), gate_boom: f(2, 16000, 3, -9), bell: f(1, MID, 3, -14), thunder: f(4, 16000, 3, -11),
};
/** Ground that rings on is worth a new roll of the dice each time it was used: these are re-rendered with fresh seeds while the worker idles. */
export const RENEW: readonly Name[] = ['clang', 'clang_big', 'block_bronze', 'block_hide', 'cut', 'stab', 'chop', 'dent_plate', 'dent_helm', 'st_dirt', 'st_stone', 'armourfall', 'bodyfall', 'sw_blade', 'glance_bronze', 'bone', 'arrow_wood', 'parry', 'ring_out', 'crack', 'wall_crash'];

export const BED_RATE: Record<BedName, number> = { wind_low: 24000, wind_mid: 24000, wind_high: 32000, sea: 24000, river: 24000, rain: 32000, night: 32000, noon: 32000, fire: 32000, city: 24000, camp: 24000, host_idle: 24000, host_fury: 24000, host_fear: 24000, host_cheer: 24000, host_far: 16000, host_clash: 32000, host_feet: 16000 };
export const CRY_RATE = 24000;

export type Job = { k: 'one'; name: Name; i: number; seed: number } | { k: 'cry'; cry: Cry; v: Voice; seed: number } | { k: 'say'; line: string; v: Voice; seed: number } | { k: 'bed'; name: BedName; seed: number } | { k: 'room'; room: Room; sr: number } | { k: 'clip'; clip: Clip };
export interface Sound { ch: F32[]; sr: number }
type Recipe = (r: Rng, sr: number, i: number) => F32 | Generator<void, F32, void>;
const own = (x: F32): F32 => (x.length * 4 === x.buffer.byteLength ? x : x.slice());

/** Yields often enough that a caller without a worker can spread the work over frames. */
export function* render(j: Job): Generator<void, Sound, void> {
  if (j.k === 'cry') return { ch: [own(yield* crying(j.cry, j.v, j.seed, CRY_RATE))], sr: CRY_RATE };
  if (j.k === 'say') return { ch: [own(yield* speaking(j.line, j.v, j.seed, CRY_RATE))], sr: CRY_RATE };
  if (j.k === 'room') return { ch: yield* room(j.room, j.sr), sr: j.sr };
  if (j.k === 'clip') { const sr = musicRate(j.clip.inst); return { ch: [own(yield* playClip(j.clip, sr))], sr }; }
  if (j.k === 'bed') { const sr = BED_RATE[j.name], o = yield* BEDS[j.name](new Rng(j.seed), sr); yield; yield* seat(o, sr); return { ch: [own(o)], sr }; }
  const b = BANK[j.name], r = new Rng(j.seed); let o: F32;
  switch (j.name) {
    case 'wave': o = yield* wave(r, b.sr); break;
    case 'beat': o = yield* shieldBeat(r, b.sr); break;
    case 'chant_a': o = yield* chant(r, b.sr, 'a l a l a:', [0], 1.7, 18); break;
    case 'chant_e': o = yield* chant(r, b.sr, 'e l e l e u:', [0], 1.8, 18); break;
    case 'chant_h': o = yield* chant(r, b.sr, 'h u:', [0], 0.9, 20); break;
    default: { const g = (j.name in FOLEY ? FOLEY[j.name as FoleyName] : j.name in BEASTS ? BEASTS[j.name as keyof typeof BEASTS] : MOMENTS[j.name as keyof typeof MOMENTS]) as Recipe, x = g(r, b.sr, j.i); o = x instanceof Float32Array ? x : yield* x; }
  }
  yield; return { ch: [own(yield* finishing(o, b.sr, b.db))], sr: b.sr };
}
