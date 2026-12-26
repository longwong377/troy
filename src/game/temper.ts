// The gods' weather. The sky over the plain is somebody's mood, and it changes while men fight under it: Zeus piles up cloud over Ida and lets it go,
// Poseidon sends the sea in as fog, Ares stirs the dust until the sun is red, Apollo stares. When a host breaks, the light comes down on whoever broke it.
import { clamp, Rng, smooth } from '../core/math.ts';
import { G } from '../render/globals.ts';
import { HOURS, mixHour, type Hour as Air } from '../render/sky.ts';
import type { Hour } from './deeds.ts';
import type { Game } from './game.ts';

export const MOODS = ['fair', 'towers', 'shower', 'tempest', 'after', 'mist', 'dust', 'brass', 'ash', 'eclipse'] as const;
export type Mood = (typeof MOODS)[number];
type V3 = [number, number, number];
const tint = (a: V3, b: V3): V3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

/** One mood laid over one hour of the day. */
export function moodOf(b: Air, m: Mood): Air {
  const n = b.night, day = 1 - n;
  switch (m) {
    case 'fair': return b;
    // cumulus over Ida: hard white heads, dark feet, and the plain in patches of light
    case 'towers': /* at noon they stand round the edge of the plain and leave the middle of it to the sun */ return { ...b, cover: Math.max(b.cover, b.el > 40 ? 0.56 : 0.68), cloud: b.el > 40 ? 1.5 : 1.8, cirrus: 0.35, gloom: Math.max(b.gloom, (b.el > 40 ? 0.05 : 0.16) * day), exposure: b.exposure * (b.el > 40 ? 1.04 : 1.10), haze: b.haze * 1.15, dapple: b.el > 40 ? 0.52 : 0.78, rays: b.rays ? 1.3 : 0, gale: 1.4, shafts: b.shafts * 1.5, contrast: b.contrast * 1.03 };
    case 'shower': return { ...b, cover: 0.84, cloud: 2, cirrus: 0, gloom: Math.max(b.gloom, 0.42 * day), sun: b.sun * 0.85, exposure: b.exposure * 1.30, haze: b.haze * 1.2, fog: b.fog + 0.0026, dapple: 0.55, rays: b.rays * 1.3, rain: 0.5, gale: 1.7, mist: Math.max(b.mist, 0.5), shafts: 1.2, dust: 0.15, sat: b.sat * 0.92, chaff: 0, bow: b.el < 38 ? 0.35 * day : 0 };
    case 'tempest': { const s = HOURS.storm; return n > 0.5 ? { ...b, cover: 0.97, cloud: 2.1, cirrus: 0, sun: b.sun * 0.3, exposure: b.exposure * 1.15, fog: 0.0022, soft: 6, dapple: 0, rain: 1, bolts: 1, gale: 2.4, chaff: 0, sat: b.sat * 0.85 } : { ...s, az: b.az, el: b.el, sun: 0.22, exposure: s.exposure * (b.el < 12 ? 1.3 : 1), name: b.name }; }
    // the back of the storm going over the sea, everything wet, and the sun under it
    case 'after': return { ...b, cover: 0.60, cloud: 1.9, cirrus: 0.5, gloom: 0.12 * day, exposure: b.exposure * 1.04, haze: Math.min(b.haze, 0.8), dapple: 0.72, rays: b.rays ? 1.4 : 0, bow: b.el < 40 ? 1 * day : 0, gale: 1.1, sat: b.sat * 1.07, contrast: b.contrast * 1.05, dust: 0.1, chaff: 0.1 };
    case 'mist': return { ...b, mist: 1.9, fog: 0.011, fogFall: 0.055, fogTint: tint(b.fogTint, [1.12, 1.08, 1.02]), haze: b.haze * 2.2, cover: Math.max(b.cover, 0.6), cirrus: 0, sun: b.sun * 0.8, soft: Math.max(b.soft, 3.5), exposure: b.exposure * 1.04, sat: b.sat * 0.84, shafts: 1.5, dust: 0.5, dapple: 0, rays: b.rays * 0.4, gale: 0.3, chaff: 0 };
    case 'dust': return { ...b, mist: 0, fog: 0.0050, fogFall: 0.040, fogTint: tint(b.fogTint, [1.22, 0.92, 0.66]), haze: b.haze * 2.4, cirrus: 0.2, sun: b.sun * 0.92, dust: 1.5, shafts: b.shafts * 1.5, dapple: 0.3, gale: 2.1, chaff: 1.6, sat: b.sat * 0.98, gain: tint(b.gain, [1.05, 0.985, 0.92]), soft: b.soft * 1.4 };
    case 'brass': return { ...b, mist: b.mist * 0.3, cover: 0.16, cirrus: 0.15, haze: b.haze * 1.9, exposure: b.exposure * 1.12, fog: b.fog * 1.7, fogTint: tint(b.fogTint, [1.10, 1.01, 0.84]), gain: tint(b.gain, [1.04, 1.01, 0.90]), sat: b.sat * 0.86, contrast: b.contrast * 1.08, dapple: 0, rays: 0, gale: 0.3, dust: b.dust * 1.2, chaff: 0.35 };
    // the moon in front of the sun: a night with a sunset all the way round it
    case 'eclipse': return { ...b, night: 0.72 * day + n, sun: b.sun * 0.05, cover: 0.12, cirrus: 0, gloom: 0.2, exposure: b.exposure * 0.95, haze: b.haze * 0.8, fogTint: tint(b.fogTint, [0.62, 0.70, 1.0]), gain: tint(b.gain, [0.86, 0.95, 1.14]), sat: b.sat * 0.6, soft: 5, shafts: 0, dust: 0.1, dapple: 0, rays: 0, gale: 0.25, chaff: 0 };
    case 'ash': return { ...b, cover: n > 0.5 ? 0.62 : 0.86, cloud: 1.6, cirrus: 0, gloom: 0.38 * day, haze: b.haze * 2.6, fog: 0.0050, fogFall: 0.018, fogTint: tint(b.fogTint, [1.36, 0.80, 0.52]), gain: tint(b.gain, [1.08, 0.96, 0.86]), sun: b.sun * (n > 0.5 ? 1 : 0.8), exposure: b.exposure * (n > 0.5 ? 1.55 : 1.30), ash: 1.6, ember: 0.9, chaff: 0, dapple: 0.4, gale: 1.3, sat: b.sat, contrast: b.contrast * 1.04 };
  }
}

/** What each hour tends to turn into. The first of each is how the day begins. */
const DAYS: Record<Hour, readonly (readonly Mood[])[]> = {
  dawn: [['mist', 'fair', 'towers'], ['fair', 'towers', 'shower', 'after'], ['mist', 'dust', 'fair'], ['towers', 'fair']],
  morning: [['towers', 'shower', 'after'], ['fair', 'dust', 'towers'], ['mist', 'fair', 'towers'], ['towers', 'tempest', 'after']],
  noon: [['brass', 'dust', 'towers'], ['towers', 'tempest', 'after'], ['fair', 'dust', 'fair'], ['brass', 'towers', 'shower']],
  gold: [['towers', 'dust', 'fair'], ['fair', 'towers', 'shower', 'after'], ['after', 'fair', 'dust'], ['dust', 'fair', 'towers']],
  dusk: [['towers', 'fair', 'mist'], ['fair', 'ash'], ['shower', 'after', 'fair'], ['ash', 'fair']],
  night: [['fair', 'mist'], ['towers', 'tempest', 'fair'], ['fair', 'towers'], ['mist', 'fair']],
  storm: [['fair', 'after'], ['fair', 'shower', 'after']],
};
const SAYS: Partial<Record<Mood, readonly string[]>> = {
  towers: ['Zeus has begun to pile up cloud over Ida.', 'Something with a flat black foot is standing up behind the mountain.', 'Light and shade go over the plain in turns, like oars.'],
  shower: ['The first drops hit the dust like thrown gravel.', 'Rain. The old men on the wall hold out their hands to it.', 'It begins to rain on both sides equally.'],
  tempest: ['Zeus has made up his mind.', 'The sky comes down as far as the helmets.', 'It gets dark in the middle of the day, and everyone knows whose doing that is.'],
  after: ['The rain has gone out to sea. Everything that is bronze shines.', 'Iris has put her foot down on the plain.', 'The sun looks in under the cloud to see who is left.'],
  mist: ['Poseidon breathes on the shore. The ships go first, then the road.', 'The sea has come ashore as fog.'],
  dust: ['Ares walks. You can tell by the dust.', 'The wind has got up, and the plain has got up with it.', 'The sun turns the colour of a shield.'],
  brass: ['Apollo is looking straight at you.', 'There is no shade between here and the sea.'],
  ash: ['It is snowing. No: it is ash.', 'Something that was a house comes down out of the sky, in flakes.'],
};

/** The sky each story is told under, and where in it the sky changes its mind. A number is how many seconds that takes. */
export const SKIES: Record<string, Record<string, readonly [Mood, number]>> = {
  landing: { jump: ['mist', 0], sand: ['mist', 0], tide: ['towers', 50], body: ['fair', 40] },
  until_dark: { ring: ['towers', 0], stone: ['dust', 40], dark: ['fair', 30] },
  two_husbands: { paris: ['brass', 0], gone: ['dust', 22], truce: ['towers', 18], ladder: ['dust', 40] },
  fire: { ditch: ['towers', 0], ships: ['ash', 45], out: ['fair', 60] },
  borrowed_armour: { ships: ['ash', 0], ditch: ['dust', 50], sarpedon: ['tempest', 34], back: ['ash', 30] }, // Zeus lets it rain on the day his son dies
  river: { run: ['shower', 0], rope: ['fair', 40] },
  gate: { call: ['brass', 0], stand: ['dust', 40], throat: ['fair', 30] },
  old_king: { load: ['fair', 0], camp: ['mist', 50] },
  games: { race: ['fair', 0], bow: ['towers', 60] },
  queen: { out: ['mist', 0], break: ['towers', 40], riders: ['dust', 30] },
  wolfskin: { skin: ['fair', 0], count: ['mist', 40], home: ['mist', 0] }, dawns_son: { father: ['mist', 0], between: ['fair', 60] }, one_arrow: { ladders: ['dust', 0], heel: ['fair', 30] }, sheep: { vote: ['fair', 0], fog: ['mist', 0], morning: ['mist', 0], sea: ['fair', 60] }, bad_foot: { trail: ['mist', 0], foot: ['fair', 60] }, wooden_goddess: { round: ['fair', 0], chase: ['mist', 30] },
  horse: { still: ['fair', 0], street: ['mist', 40] },
  sack_in: { street: ['ash', 0] }, sack_out: { arms: ['ash', 0] }, last_sack: { breach: ['ash', 0] }, last_ships: { through: ['ash', 0] }, last_buckets: { wake: ['ash', 0] }, last_bread: { grass: ['fair', 0] }, last_doors: { walk: ['mist', 0], line: ['fair', 60] }, last_oars: { shoulder: ['mist', 0], rear: ['towers', 60] }, last_quiet: { down: ['mist', 0], things: ['fair', 70] }, last_oak: { oak: ['towers', 0] },
};

export class Temper {
  private g: Game; private from: Air = HOURS.morning; private to_: Air = HOURS.morning; private k = 1; private secs = 40; private base: Hour = 'morning'; private plan: Mood[] = []; private t = 0; private r = new Rng(1); private boltT = 9; private boltK = 0; private boltAz = 0; private boltS = 0; private late: { t: number; gain: number } | null = null; private won = false; private cast = 0; mood: Mood = 'fair'; /** as it is this moment */ air: Air = HOURS.morning;
  constructor(g: Game) { this.g = g; }

  /** A new day. Left alone it stays as it is; `plan` lets it turn. */
  begin(h: Hour, seed: number, plan = false): Air {
    this.base = h; this.r = new Rng(seed * 31 + 7); this.k = 1; this.won = false; this.late = null; this.boltK = 0; this.boltT = 5 + this.r.next() * 6; this.g.view.sky.bolt(0, 0, 0); this.plan = plan ? [...this.r.pick(DAYS[h] as Mood[][])] : []; this.mood = this.plan.shift() ?? 'fair'; this.t = 45 + this.r.next() * 35; this.passing = null; this.sunk = false; this.air = this.from = this.to_ = moodOf(HOURS[h], this.mood); return this.air;
  }
  /** At once, for a scene that needs it so. */
  now(m: Mood) { this.mood = m; this.plan.length = 0; this.k = 1; this.from = this.to_ = this.air = moodOf(HOURS[this.base], m); this.g.view.setHour(this.air, 3); this.g.world.air(this.air, this.g.fx, 0, true); }
  /** What the teller of a story wants overhead when this part of it begins; `again` when the ground has been changed under him. */
  tell(id: string, beats: readonly string[], at: number, again = false) { const S = SKIES[id]; if (!S) return; const here = S[beats[at]]; if (!again && here && here[1]) { this.plan.length = 0; this.turn(here[0], here[1], false); return; } for (let i = at; i >= 0; i--) { const s = S[beats[i]]; if (s) { if (s[0] !== this.mood) this.now(s[0]); return; } } }
  /** The day goes on: from this hour into the next, over so many seconds. The sun is seen to move; into the night and out of it, it goes down first and something else comes up. */
  pass(h: Hour, secs = 80, seed = 1) {
    this.strike(); this.r = new Rng(seed * 31 + 7); const plan = [...this.r.pick(DAYS[h] as Mood[][])], m = plan.shift() ?? 'fair'; this.passing = { h, set: h === 'night' || this.base === 'night' }; this.from = { ...this.air }; this.base = h; this.mood = m; this.to_ = moodOf(HOURS[h], m); this.k = 0; this.secs = secs; this.plan = plan; this.t = 45 + this.r.next() * 35;
  }
  private passing: { h: Hour; set: boolean } | null = null; onHour: ((h: Hour) => void) | null = null;
  /** It is that hour now, as far as lamps and people are concerned. */
  private strike() { const q = this.passing; if (!q) return; this.passing = null; const g = this.g; g.strike(q.h); this.onHour?.(q.h); }
  /** Turn to this, and stay there. */
  hold(m: Mood, secs = 30) { this.plan.length = 0; this.turn(m, secs, false); this.plan.length = 0; }
  /** Turn to another mood over so many seconds. */
  turn(m: Mood, secs = 42, say = true) {
    if (m === this.mood) return; this.strike(); const under = this.air.cover > 0.93; /* while nobody can see the sun it may go where it likes: a storm that began at noon breaks on a low gold light */ if (this.base === 'storm') this.base = 'gold'; else if (under && m === 'after' && this.base === 'noon') this.base = 'gold';
    this.from = { ...this.air }; this.to_ = moodOf(HOURS[this.base], m); this.mood = m; this.k = 0; this.secs = secs; const l = SAYS[m]; if (say && l) this.g.hud.verse(this.r.pick(l as string[]), true);
  }

  update(dt: number) {
    const g = this.g, v = g.view; if (dt <= 0) return;
    if (this.plan.length && this.k >= 1 && (this.t -= dt) <= 0) { this.t = 50 + this.r.next() * 45; this.turn(this.plan.shift()!); }
    // the day is decided, and the light has an opinion about it
    const A = g.army; if (A.def && A.won !== null && !this.won) { this.won = true; if (this.r.next() < 0.8) { this.plan.length = 0; const mine = A.won === g.hand.f.side; if (mine) { if (this.mood !== 'fair') this.turn(this.air.rain > 0.1 || this.mood === 'towers' ? 'after' : 'fair', 16, false); } else if (this.mood !== 'tempest') this.turn('towers', 14, false); } }
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / this.secs); const k = smooth(this.k), a = this.air = mixHour(this.from, this.to_, k), s = smooth(clamp(this.k * 2.4, 0, 1)); a.az = this.from.az + (this.to_.az - this.from.az) * s; a.el = this.from.el + (this.to_.el - this.from.el) * s; /* the sun has moved before anybody can see it again */ { const d = this.to_.exposure > this.from.exposure, e = d ? smooth(clamp((this.k - 0.4) / 0.6, 0, 1)) : smooth(clamp(this.k / 0.6, 0, 1)); a.exposure = this.from.exposure + (this.to_.exposure - this.from.exposure) * e; } /* it gets dark first, and the eye gets used to it afterwards */
      if (this.passing) { this.sunk = this.passing.set; this.slow = true; } else if (this.k >= 1) { this.slow = false; }
      if (this.slow) { if (this.sunk) { const up = this.k > 0.5, e = up ? this.to_ : this.from, low = Math.abs(this.k * 2 - 1); a.az = e.az; a.el = -1.5 + (e.el + 1.5) * smooth(low); a.sun = e.sun * smooth(clamp(low * 1.6 - 0.15, 0, 1)); } else { a.az = this.from.az + (this.to_.az - this.from.az) * k; a.el = this.from.el + (this.to_.el - this.from.el) * k; } if (this.k > 0.5) this.strike(); if (this.k >= 1) this.slow = this.sunk = false; }
      const moved = this.from.az !== this.to_.az || this.from.el !== this.to_.el; v.sky.apply(a); v.post.setGrade(a); if (this.slow && (this.cast += dt) > 1.6) { this.cast = 0; v.shadows.invalidate(); } else if (moved && !this.slow && this.k * 2.4 < 1.1 && (this.cast += dt) > 0.5) { this.cast = 0; v.shadows.invalidate(); }
    }
    g.world.air(this.air, g.fx, dt); this.fight(); this.thunder(dt);
  }

  /** What the weather does to men with weapons in their hands. */
  private fight() {
    const a = this.air, A = this.g.W.air, S = G.uSunDir.value, h = Math.hypot(S.x, S.z) || 1, w = 2.2 * a.gale ** 1.9; A.wx = w * 0.93; A.wz = w * 0.37; A.wet = G.uWet.value; A.see = clamp(1.12 - a.fog * 26, 0.62, 1); A.sx = S.x / h; A.sz = S.z / h;
    A.glare = a.night > 0.5 ? 0 : clamp(Math.min((S.y - 0.02) / 0.06, (0.5 - S.y) / 0.3), 0, 1) * clamp((a.sun - 0.3) * 2, 0, 1) * (1 - clamp(a.gloom * 2.2, 0, 1)) * (1 - 0.5 * a.rain) * (1 - 0.35 * a.cover) * (this.g.world.sky.here > 0.4 ? 1 : 0);
  }
  /** One bolt at a time, seconds apart; with flashes off there is only the sound of it. */
  private thunder(dt: number) {
    const g = this.g, v = g.view; if (this.late && (this.late.t -= dt) <= 0) { g.snd?.play('thunder', { gain: this.late.gain }); this.late = null; }
    if (this.air.bolts > 0.5 && (this.boltT -= dt) <= 0) { this.boltT = 8 + this.r.next() * 15; const far = 1 + this.r.next() * 2.2, d = v.cam.matrixWorld.elements, ahead = Math.atan2(-d[8], -d[10]); this.boltAz = this.r.next() < 0.6 ? ahead + (this.r.next() - 0.5) * 1.3 : this.r.next() * 6.283; this.boltS = this.r.next() * 50; this.boltK = g.set.calm ? 0 : 1; this.near = far; this.late = { t: 0.5 + far * 1.1, gain: 1.25 / far }; }
    if (this.boltK > 0) { this.boltK = Math.max(0, this.boltK - dt * 2.1); const b = this.boltK ** 2; v.sky.bolt(this.boltAz, this.boltS, b * 1.6, this.near); v.sky.flash = b * 0.10 / this.near; v.post.s.exposure = this.air.exposure * (1 + b * 0.85 / this.near); }
  }
  private near = 1; private slow = false; private sunk = false;
}
