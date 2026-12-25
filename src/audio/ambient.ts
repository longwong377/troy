// What is always there. Beds run as pairs of the same loop out of step, one for each ear; gusts, waves, chants, dogs and
// owls are thrown in by chance.
import { lerp, Rng, sat, smoothstep } from '../core/math.ts';
import type { Ambience } from './api.ts';
import type { BedName } from './beds.ts';
import { airCut, attenuate } from './map.ts';
import { gain, Knob, lowpass, side } from './nodes.ts';
import type { Stock } from './stock.ts';
import type { Voices } from './voices.ts';

/** One bed, started when wanted and stopped when it has been silent for a while. */
class Twin {
  ctx: BaseAudioContext; stock: Stock; name: BedName; k: [Knob, Knob]; g: [GainNode, GainNode]; src: AudioBufferSourceNode[] = []; still = 0; phase: number; rate: number;
  constructor(ctx: BaseAudioContext, stock: Stock, name: BedName, a: AudioNode, b: AudioNode, r: Rng) { this.ctx = ctx; this.stock = stock; this.name = name; this.g = [gain(ctx, 0, a), gain(ctx, 0, b)]; this.k = [new Knob(this.g[0].gain, 0), new Knob(this.g[1].gain, 0)]; this.phase = r.next(); this.rate = r.range(0.97, 1.03); }
  set(v: number, now: number, dt: number, slow: number, tau = 0.3) {
    if (v > (this.src.length ? 0.008 : 0.014)) { this.still = 0; if (!this.src.length) { const b = this.stock.bed(this.name); if (!b) return; for (let i = 0; i < 2; i++) { const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = this.rate * (i ? 1.013 : 1) * slow; s.connect(this.g[i]); s.start(now, ((this.phase + i * 0.47) % 1) * b.duration); this.src.push(s); } } else this.stock.bed(this.name); this.k[0].to(v, now, tau); this.k[1].to(v, now, tau); }
    else if (this.src.length) { this.k[0].to(0, now, tau); this.k[1].to(0, now, tau); this.still += dt; if (this.still > 0.5 + tau * 4) { for (const s of this.src) { s.stop(); s.disconnect(); } this.src = []; } }
  }
  bend(slow: number, now: number) { this.src.forEach((s, i) => s.playbackRate.setTargetAtTime(this.rate * (i ? 1.013 : 1) * slow, now, 0.06)); }
}
const HOST = ['host_idle', 'host_fury', 'host_fear', 'host_cheer', 'host_far', 'host_clash', 'host_feet'] as const, FIELD = ['wind_low', 'wind_mid', 'wind_high', 'rain', 'night', 'noon', 'city', 'camp'] as const;
/** A body of men: two sides of it, each behind its own share of air. */
class Host {
  lp: [BiquadFilterNode, BiquadFilterNode]; cut: [Knob, Knob]; pan: [Knob, Knob]; bed: Twin[]; clash = 0; chant = 0; shout = 0; flap = 0; /** how hot it was a moment ago, and when the lines last met */ was = -1; met = -99; swell = 0.7; on = false;
  constructor(ctx: BaseAudioContext, stock: Stock, out: AudioNode, r: Rng) { const p = [side(ctx, 0, out), side(ctx, 0, out)]; this.pan = [new Knob(p[0].pan), new Knob(p[1].pan)]; this.lp = [lowpass(ctx, 8000, p[0]), lowpass(ctx, 8000, p[1])]; this.cut = [new Knob(this.lp[0].frequency), new Knob(this.lp[1].frequency)]; this.bed = HOST.map((n) => new Twin(ctx, stock, n, this.lp[0], this.lp[1], r)); this.chant = ctx.currentTime + r.range(3, 9); }
}
interface Fire { pan: Knob; bed: Twin }
const none = (): Ambience => ({ wind: 0, sea: 0, river: 0, rain: 0, night: 0, city: 0, camp: 0, fires: [], hosts: [], indoors: 0 });

export class Ambient {
  ctx: BaseAudioContext; stock: Stock; v: Voices; r: Rng; a: Ambience = none(); told = false; field: Record<(typeof FIELD)[number], Twin>; sea: Twin; river: Twin; seaPan: [Knob, Knob]; riverPan: Knob; hosts: Host[] = []; fires: Fire[] = []; open: BiquadFilterNode; openK: Knob; out: AudioNode;
  gust = 0.3; gustTo = 0.5; gustAt = 0; wave = 0; dog = 0; owl = 0; hammer = 0; gull = 0; horse = 0; car = 0; street = 0; slow = 1; menu = false; top = 0; drowned = 0;
  constructor(ctx: BaseAudioContext, stock: Stock, v: Voices, out: AudioNode, seed: number) {
    this.ctx = ctx; this.stock = stock; this.v = v; this.r = new Rng(seed); this.out = out; this.open = lowpass(ctx, 21000, out); this.openK = new Knob(this.open.frequency); const L = side(ctx, -0.85, this.open), R = side(ctx, 0.85, this.open);
    this.field = Object.fromEntries(FIELD.map((n) => [n, new Twin(ctx, stock, n, L, R, this.r)])) as Ambient['field']; const pan = () => side(ctx, 0, this.open), s0 = pan(), s1 = pan(), rv = pan(); this.seaPan = [new Knob(s0.pan), new Knob(s1.pan)]; this.riverPan = new Knob(rv.pan); this.sea = new Twin(ctx, stock, 'sea', s0, s1, this.r); this.river = new Twin(ctx, stock, 'river', rv, rv, this.r); const t = ctx.currentTime; this.wave = t + 1; this.dog = t + 6; this.owl = t + 8; this.hammer = t + 4; this.gull = t + 5; this.horse = t + 9; this.car = t + 11; this.street = t + 3;
  }
  set(a: Partial<Ambience>) { Object.assign(this.a, a); this.told = true; }
  bend(slow: number, now: number) { this.slow = slow; for (const t of Object.values(this.field)) t.bend(slow, now); this.sea.bend(slow, now); this.river.bend(slow, now); for (const h of this.hosts) for (const b of h.bed) b.bend(slow, now); for (const f of this.fires) f.bed.bend(slow, now); }
  /** Somewhere out there: a bearing and a distance from the listener. */
  private off(lo: number, hi: number): [number, number] { const a = this.r.next() * 6.2832, d = this.r.range(lo, hi); return [this.v.ear.x + Math.cos(a) * d, this.v.ear.z + Math.sin(a) * d]; }
  /** Beds are all seated at one loudness, so their gains can be compared: under the roar of a battle whatever lies fifteen decibels lower is not heard, and not played; a quiet night keeps its breath of wind. */
  private bed(t: Twin, v: number, now: number, dt: number, tau = 0.3) { this.top = Math.max(this.top, v); t.set(v < this.drowned * (t.src.length ? 0.8 : 1.15) ? 0 : v, now, dt, this.slow, tau); }
  update(dt: number, now: number) {
    this.drowned = this.top * (0.05 + 0.13 * smoothstep(0.5, 0.7, this.top)); this.top = 0;
    const { a, r, v } = this, e = v.ear, inn = sat(a.indoors), out = 1 - 0.72 * inn, s = this.slow, wind0 = this.menu && !this.told ? 0.3 : sat(a.wind), sea = this.menu && !this.told ? 0.35 : sat(a.sea); this.openK.to(Math.min(21000 * 0.045 ** inn, this.ctx.sampleRate * 0.49), now, 0.25);
    // gusts climb in a second or two and take their time to die
    if (now > this.gustAt) { this.gustTo = r.next() ** 1.4; this.gustAt = now + r.range(1.5, 6); } this.gust += (this.gustTo - this.gust) * Math.min(1, dt * (this.gustTo > this.gust ? 0.9 : 0.4)); const w = wind0 * (0.5 + 0.8 * this.gust), F = this.field;
    this.bed(F.wind_low, 0.62 * w * out, now, dt); this.bed(F.wind_mid, 0.85 * w ** 1.35 * out, now, dt); this.bed(F.wind_high, 0.62 * w ** 1.9 * out, now, dt); /* the grass goes with every breath, not only in a gale */ this.bed(F.rain, 1.2 * sat(a.rain) ** 1.3 * (1 - 0.5 * inn), now, dt);
    let heat = 0; for (const h of a.hosts) heat = Math.max(heat, h.fury); this.bed(F.night, 0.5 * sat(a.night) * out * (1 - 0.8 * sat(a.rain * 2)) * (1 - 0.6 * sat(a.city)), now, dt, 1.5); this.bed(F.noon, this.told ? 0.3 * sat(1 - 4 * a.night) * sat(1 - 3 * a.rain) * out * (1 - 0.6 * sat(a.city)) * (1 - 0.8 * sat(heat * 1.5)) : 0, now, dt, 1.5);
    this.bed(F.city, 1.05 * sat(a.city) * lerp(1, 0.45, sat(a.night)) * out, now, dt, 0.6); this.bed(F.camp, 0.9 * sat(a.camp) * lerp(1, 0.6, sat(a.night)) * out, now, dt, 0.6);
    // the sea lies west, the river between it and the city
    for (const i of [0, 1] as const) this.seaPan[i].to(e.pan(e.x - 30, e.z + (i ? 30 : -30)), now, 0.05); this.bed(this.sea, 0.95 * sea * out, now, dt, 0.6); this.riverPan.to(0.8 * e.pan(e.x > -90 ? e.x - 14 : e.x + 14, e.z + 5), now, 0.08); this.bed(this.river, 0.9 * sat(a.river) * out, now, dt, 0.6);
    if (sea > 0.04 && now > this.wave) { this.wave = now + r.range(5, 9) / Math.max(0.4, s); v.raw('wave', e.x - 40, e.z + r.range(-34, 34), 46, 1.25 * sea * out * r.range(0.6, 1.1), { pitch: r.range(0.88, 1.12), wet: 0.05, rank: 2 }); }
    this.updateFires(dt, now); this.updateHosts(dt, now); this.byChance(now, out, sea);
  }
  private updateFires(dt: number, now: number) {
    const list = this.a.fires; for (let i = 0; i < Math.min(5, Math.max(list.length, this.fires.length)); i++) {
      if (!this.fires[i]) { const p = side(this.ctx, 0, this.out); this.fires[i] = { pan: new Knob(p.pan), bed: new Twin(this.ctx, this.stock, 'fire', p, p, this.r) }; } const f = this.fires[i], q = list[i], e = this.v.ear; if (q) f.pan.to(e.pan(q.x, q.z), now, 0.03); this.bed(f.bed, q ? 0.9 * Math.sqrt(sat(q.k)) * attenuate(e.far(q.x, q.y, q.z), 2.6) : 0, now, dt, 0.12);
    }
  }
  private updateHosts(dt: number, now: number) {
    const { a, v, r } = this, E = v.ear; for (let i = 0; i < Math.min(5, Math.max(a.hosts.length, this.hosts.length)); i++) {
      const H = (this.hosts[i] ??= new Host(this.ctx, this.stock, this.open, r)), q = a.hosts[i]; if (!q || q.n < 1) { for (const b of H.bed) this.bed(b, 0, now, dt, 0.8); continue; }
      const dx = q.x - E.x, dz = q.z - E.z, D = Math.hypot(dx, dz), R = 1.3 * Math.sqrt(q.n), gap = Math.max(0, D - R * 0.8), g = 1.5 * (q.n / 200) ** 0.45 / (1 + gap / 26), fu = sat(q.fury), fe = sat(q.fear), ch = sat(q.cheer), cut = airCut(gap * 1.25), len = Math.max(D, 1), px = -dz / len, pz = dx / len, half = Math.max(3, R * 0.75), fx = D < 2 ? E.x : q.x, fz = D < 2 ? E.z : q.z;
      for (const j of [0, 1] as const) { const e = j ? half : -half; H.pan[j].to(E.pan(fx + px * e, fz + pz * e), now, 0.05); H.cut[j].to(Math.min(cut, this.ctx.sampleRate * 0.49), now, 0.15); }
      this.bed(H.bed[0], g * 0.62 * (1 - 0.7 * Math.max(fu, ch, fe)), now, dt, 0.7); 
      // three distances at once: single men where the listener stands, the murmur of the ranks, and the roar that carries over the plain and swells and sinks by itself
      H.swell += (0.72 + 0.28 * Math.sin(now * 0.37 + i * 2.1) * Math.sin(now * 0.153 + i) - H.swell) * Math.min(1, dt * 0.8); const big = (q.n / 200) ** 0.45, loud = Math.max(fu, ch, fe * 0.7);
      this.bed(H.bed[1], g * 0.95 * fu ** 0.8, now, dt, 0.5); this.bed(H.bed[2], g * 0.95 * fe ** 0.9, now, dt, 0.5); this.bed(H.bed[3], g * 1.35 * ch ** 0.8, now, dt, 0.35);
      this.bed(H.bed[4], 1.0 * big / (1 + gap / 95) * loud ** 1.15 * H.swell, now, dt, 0.9); this.bed(H.bed[5], g * 0.8 * fu ** 1.5 * (0.7 + 0.45 * this.gust), now, dt, 0.4); this.bed(H.bed[6], g * 0.5 * sat(0.25 + fu + fe) * (1 - 0.6 * sat(gap / 40)), now, dt, 0.8);
      // the lines meet: it was quiet, and now it is not
      if (H.was < 0) H.was = fu; if (fu > 0.3 && H.was < 0.22 && q.n >= 24 && now - H.met > 25) { H.met = now; v.raw('wall_crash', fx, fz, 9 + R * 0.6, Math.min(1.3, 0.55 + 0.5 * big), { rank: 3, wet: 0.45, pitch: r.range(0.92, 1.08), at: now + r.range(0, 0.22) }); } H.was += (fu - H.was) * Math.min(1, dt * 0.7);
      // men one can almost make out, at the near edge of it: a shout, a scream, somebody giving an order
      if (loud > 0.15 && gap < 45 && now > H.shout) { H.shout = now + r.range(0.5, 1.9) / (0.35 + loud * Math.min(1.6, big + 0.4)); const w = 9 + r.next() * 22, an = Math.atan2(dz, dx) + r.gauss() * 0.9, far = D < R ? w : Math.max(w, gap + 4); v.cry(fe > fu && fe > ch ? r.weighted([['fear', 5], ['hurt', 2], ['death', 2], ['order', 1]] as const) : ch > fu ? r.weighted([['cheer', 6], ['rage', 1], ['laugh', 0.5]] as const) : r.weighted([['rage', 4], ['hurt', 3], ['effort', 3], ['order', 1.5], ['death', 1.5], ['taunt', 0.7]] as const), { pitch: r.next(), rough: r.range(0.2, 0.8), seed: r.next() * 50 }, { x: E.x + Math.cos(an) * far, y: E.y, z: E.z + Math.sin(an) * far, force: r.range(0.4, 1), gain: r.range(0.4, 0.75), pitch: r.range(0.94, 1.06) }, now); }
      // standards over every company, and now and then a car going by behind the lines
      if (now > H.flap) { const w = sat(a.wind) * (0.5 + 0.8 * this.gust); H.flap = now + r.range(1.2, 6) / (0.4 + w); if (w > 0.12 && gap < 30 && q.n >= 12) { const [x, z] = [q.x + r.gauss() * R * 0.4, q.z + r.gauss() * R * 0.4]; v.raw('flap', x, z, 5, Math.min(1, 0.35 + w) * (1 - 0.72 * sat(a.indoors)), { pitch: r.range(0.85, 1.2), wet: 0.1, rank: 0.5 }); } }
      const any = () => [q.x + r.gauss() * R * 0.5, q.z + r.gauss() * R * 0.5] as const, ref = 5 + R * 0.35;
      if (fu > 0.08 && now > H.clash) { H.clash = now + r.range(0.4, 1.7) / (0.4 + fu * Math.min(3, Math.sqrt(q.n) / 9)); const [x, z] = any(); if (Math.hypot(x - E.x, z - E.z) > 8) v.raw(r.weighted([['clang', 4], ['block_bronze', 3], ['block_hide', 2], ['dent_plate', 1], ['clack', 2]] as const), x, z, ref, r.range(0.35, 0.9) * (0.4 + 0.6 * fu), { pitch: r.range(0.9, 1.1), rank: 0.5, wet: 0.35 }); }
      // before the lines meet, or after they have won: spears on shields, and a shout on the last beat
      if (now > H.chant) { const steady = (1 - 0.8 * fu) * (1 - fe); H.chant = now + r.range(9, 22) / (0.6 + ch); if (q.n >= 25 && steady > 0.35 && (ch > 0.15 || fu > 0.12 || r.next() < 0.35)) { const beat = r.range(0.52, 0.66), bars = r.int(2, 4), cry = r.pick(['chant_h', 'chant_h', 'chant_a', 'chant_e'] as const), lv = Math.min(1.5, (q.n / 160) ** 0.4) * steady * (0.6 + 0.5 * Math.max(ch, fu)), p = r.range(0.95, 1.05); for (let b = 0; b < bars; b++) for (let k = 0; k < 4; k++) { const at = now + 0.3 + (b * 4 + k) * beat; if (k < 3) v.raw('beat', q.x, q.z, 8 + R * 0.5, 0.8 * lv * (k ? 0.85 : 1), { at, rank: 1 }); else v.raw(cry, q.x, q.z, 8 + R * 0.5, 0.95 * lv, { at: at - 0.05, pitch: p, rank: 1.2 }); } } }
    }
  }
  private byChance(now: number, out: number, sea: number) {
    const { a, r, v } = this, E = v.ear, town = sat(a.city), camp = sat(a.camp), day = 1 - sat(a.night); let busy = 0; for (const h of a.hosts) busy = Math.max(busy, h.fury);
    if (now > this.dog) { this.dog = now + r.range(9, 28); const k = Math.max(town, camp * 0.7) * out; if (k > 0.08 && busy < 0.5) { const [x, z] = this.off(45, 120), n = r.int(1, 4); let t = now; for (let i = 0; i < n; i++) { v.raw('dog', x, z, 9, 0.8 * k, { at: t, pitch: r.range(0.96, 1.04), wet: 0.4 }); t += r.range(0.35, 0.8); } } }
    if (now > this.hammer) { this.hammer = now + r.range(8, 24); const k = Math.max(town, camp * 0.8) * day * out; if (k > 0.08 && busy < 0.5) { const [x, z] = this.off(28, 80), n = r.int(5, 13), b = r.range(0.42, 0.6), p = r.range(0.9, 1.12), i = r.int(0, 3); for (let j = 0; j < n; j++) v.raw('hammer', x, z, 6, 0.75 * k * r.range(0.6, 1) * (j % 4 === 3 ? 0.4 : 1), { at: now + j * b + r.range(-0.015, 0.015), pitch: p * r.range(0.995, 1.005), i, wet: 0.45 }); } }
    if (now > this.owl) { this.owl = now + r.range(16, 44); const k = sat(a.night) * out * (1 - town * 0.5) * (1 - sat(a.rain * 2)); if (k > 0.3 && busy < 0.2) { const [x, z] = this.off(30, 80); v.raw('owl', x, z, 10, 0.8 * k, { wet: 0.4, y: E.y + 6 }); } }
    if (now > this.gull) { this.gull = now + r.range(5, 17); if (sea > 0.12 && day > 0.3) v.raw('gull', E.x - r.range(8, 50), E.z + r.range(-40, 40), 12, 0.8 * sea * day * out, { pitch: r.range(0.92, 1.1), y: E.y + r.range(8, 22), wet: 0.12 }); }
    if (now > this.horse) { this.horse = now + r.range(18, 50); const k = Math.max(camp, town * 0.4, a.hosts.length ? 0.5 : 0) * out; if (k > 0.15) { const [x, z] = this.off(25, 80); v.raw('horse', x, z, 8, 0.75 * k, { pitch: r.range(0.94, 1.06), wet: 0.3 }); } }
    // a street is people: somebody laughs, somebody calls his wares, a door, a jar set down, bronze counted out
    if (now > this.street) { this.street = now + r.range(2.5, 9); const k = Math.max(town, camp * 0.8) * lerp(0.45, 1, day) * out; if (k > 0.12 && busy < 0.35) { const [x, z] = this.off(9, 32), q = r.next(), o = { x, y: E.y, z, gain: r.range(0.35, 0.8) * Math.sqrt(k), force: r.range(0.3, 0.8) }, who = { pitch: r.next(), rough: r.range(0.1, 0.5), seed: r.next() * 50, female: town > camp && r.chance(0.4) }; if (q < 0.2) v.cry('laugh', who, o, now); else if (q < 0.34 && day > 0.4) v.cry(town > camp ? 'taunt' : 'order', who, o, now); else v.raw(q < 0.46 ? 'door' : q < 0.6 ? 'coins' : q < 0.72 ? 'pour' : q < 0.86 ? 'pickup' : 'sheathe', x, z, 6, 0.9 * k, { pitch: r.range(0.88, 1.12), wet: 0.35, rank: 0.4 }); } }
    if (now > this.car) { this.car = now + r.range(14, 38); if (busy > 0.15) { const [x, z] = this.off(28, 70); v.raw('gallop', x, z, 12, 0.9 * out, { pitch: r.range(0.92, 1.1), wet: 0.25, rank: 0.9 }); } }
  }
}
