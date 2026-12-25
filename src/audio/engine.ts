// KLEOS, the ear. Builds the graph, keeps the clock, and passes each request to whoever knows about it: Voices for what
// happens, Ambient for what is always there, Band for the song. Nothing here touches an AudioContext before start().
import { clamp, damp, sat, smoothstep } from '../core/math.ts';
import { Ambient } from './ambient.ts';
import type { Ambience, AudioApi, Cry, Mood, Sfx, SfxOpt, Voice } from './api.ts';
import { Band } from './band.ts';
import { type Room } from './beds.ts';
import { dazeCut, slowCut, slowRate } from './map.ts';
import { Ear, gain, Knob, lowpass } from './nodes.ts';
import { PLACES, type RoomMix, roomsNode } from './rooms.ts';
import { Stock } from './stock.ts';
import { Voices } from './voices.ts';

type Bus = 'master' | 'sfx' | 'music' | 'voice' | 'ambience';
/** where each bus sits when its slider is full: the field in front, the men over it, the song beneath */
const SEAT: Record<Bus, number> = { master: 1, sfx: 1, voice: 0.95, ambience: 0.85, music: 0.58 };
/** The standard gives every compressor make-up gain; with these numbers it is +3.4 dB, which is wanted: quiet sounds come up, a full-scale peak lands at −2 dB. */
const LIMIT = { threshold: -10, knee: 9, ratio: 9, attack: 0.003, release: 0.13 };
/** Before the ceiling a slower, gentler hand: it leans on the whole field by two or three decibels and lets the front of each blow through, so that army, steel and voices breathe together. Its own make-up is +3.3 dB; all but half a decibel is given back. */
const GLUE = { threshold: -20, knee: 14, ratio: 1.8, attack: 0.014, release: 0.24, trim: 0.72 };
/** a little weight under the blows, less of the box between them, and some air on top */
const TONE: readonly (readonly [BiquadFilterType, number, number, number])[] = [['highpass', 27, 0.6, 0], ['lowshelf', 125, 0.7, 1.6], ['peaking', 360, 0.8, -1.6], ['peaking', 2900, 0.7, 0.9], ['highshelf', 7200, 0.7, 2]];
export interface AudioOptions { /** for tests: an offline context, say */ context?: () => BaseAudioContext; workers?: boolean; seed?: number }

const offline = (c: BaseAudioContext) => 'startRendering' in c;
/** Numbers from the game that are not numbers are left out; `null` for a place that is nowhere. */
function clean(o: SfxOpt): SfxOpt | null { if (!Number.isFinite((o.x ?? 0) + (o.y ?? 0) + (o.z ?? 0))) return null; for (const v of Object.values(o)) if (typeof v === 'number' && !Number.isFinite(v)) return Object.fromEntries(Object.entries(o).filter(([, q]) => typeof q !== 'number' || Number.isFinite(q))); return o; }
function cleanAir(a: Partial<Ambience>): Partial<Ambience> { const o: Partial<Ambience> = {}; for (const [k, v] of Object.entries(a)) if (Array.isArray(v) ? true : Number.isFinite(v)) (o as Record<string, unknown>)[k] = Array.isArray(v) ? v.filter((q) => Object.values(q as object).every((n) => Number.isFinite(n))) : v; return o; }
/** One slider moving several gains. */
class Fader { k: Knob[]; constructor(...n: GainNode[]) { this.k = n.map((g) => new Knob(g.gain)); } to(v: number, now: number, tau: number) { for (const k of this.k) k.to(v, now, tau); } set(v: number, now: number) { for (const k of this.k) k.set(v, now); } }
interface Graph {
  ctx: BaseAudioContext; out: GainNode; /** the fight and the weather, set back while somebody speaks */ stand: GainNode; music: GainNode; bus: Record<Bus, Fader>; world: GainNode; veilK: Knob; worldK: Knob; songK: Knob; ringK: Knob; ring: { osc: OscillatorNode[]; g: GainNode } | null; pre: GainNode; roomIn: GainNode; back: GainNode; hallIn: GainNode; ear: Ear; net: AudioWorkletNode | null; feed: Partial<Record<Room, Knob>>; mixed: number[]; stock: Stock; voices: Voices; ambient: Ambient; band: Band;
}

export class Audio implements AudioApi {
  private g: Graph | null = null; private opt: AudioOptions; private mono = false; private vol: Record<Bus, number> = { master: 1, sfx: 1, music: 1, voice: 1, ambience: 1 }; private slow = 1; private slowNow = 1; private daze_ = 0; private dead = false; private amb: Partial<Ambience> = {}; private mood: Mood = 'silence'; private heat: number | undefined; private ear = new Ear(); private starting: Promise<void> | null = null; private held = false; private faults = 0;
  constructor(opt: AudioOptions = {}) { this.opt = opt; }

  get ready() { return !!this.g?.stock.ready; }
  /** Numbers for the bench page and the tests. */
  get stats() { const g = this.g; if (!g) return null; const s = g.stock.size(); return { state: g.ctx.state, time: g.ctx.currentTime, voices: g.voices.live.size, peakVoices: g.voices.peakLive, played: g.voices.played, stolen: g.voices.stolen, orders: g.stock.open.size, failed: g.stock.failed, faults: this.faults, late: g.band.late, dropped: g.band.dropped, clips: g.band.clips, mb: { sfx: s.one / 1e6, beds: s.bed / 1e6, cries: s.cry / 1e6, music: g.band.size / 1e6 }, mood: g.band.mood, intensity: g.band.x, workers: g.stock.hands.filter(Boolean).length }; }

  start(): Promise<void> {
    if (this.dead) return Promise.resolve();
    if (!this.g) try { this.g = this.build(); } catch { this.dead = true; this.g = null; return Promise.resolve(); }
    this.held = false; return (this.starting ??= this.wake().finally(() => { this.starting = null; }));
  }
  /** resume() may never settle when the browser wants a gesture first, so it is not waited for long. */
  private async wake() { const c = this.g?.ctx as AudioContext | undefined; if (!c || typeof c.resume !== 'function' || c.state === 'running' || offline(c)) return; await Promise.race([c.resume().catch(() => {}), new Promise<void>((r) => setTimeout(r, 500))]); }

  private build(): Graph {
    const W = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }, C = W.AudioContext ?? W.webkitAudioContext, ctx: BaseAudioContext = this.opt.context ? this.opt.context() : new C!({ latencyHint: 0.02 }), seed = this.opt.seed ?? (Math.random() * 2e9) | 0;
    // out: everything → compressor → ceiling → master volume
    const master = gain(ctx, 1, ctx.destination),  clip = ctx.createWaveShaper(), trim = gain(ctx, 0.5, clip), comp = ctx.createDynamicsCompressor(), glued = gain(ctx, GLUE.trim, comp), glue = ctx.createDynamicsCompressor(), pre = gain(ctx, 1); glue.threshold.value = GLUE.threshold; glue.knee.value = GLUE.knee; glue.ratio.value = GLUE.ratio; glue.attack.value = GLUE.attack; glue.release.value = GLUE.release; glue.connect(glued); let tone: AudioNode = pre; for (const [type, f, q, db] of TONE) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; tone.connect(b); tone = b; } tone.connect(glue); clip.curve = ceiling(); clip.connect(master); comp.connect(trim); comp.threshold.value = LIMIT.threshold; comp.knee.value = LIMIT.knee; comp.ratio.value = LIMIT.ratio; comp.attack.value = LIMIT.attack; comp.release.value = LIMIT.release;
    // the world is heard through slow time and through a ringing head; the poem is not
    const worldOut = gain(ctx, 1, pre), veil = lowpass(ctx, 21000, worldOut), world = gain(ctx, 1, veil), roomIn = gain(ctx, 1), back = gain(ctx, 1, world), song = lowpass(ctx, 21000, pre), hallIn = gain(ctx, 1), stand = gain(ctx, 1, world), backed = gain(ctx, 1, song), field = (to: GainNode = stand) => ({ dry: gain(ctx, 1, to), wet: gain(ctx, 1, roomIn) }), under = gain(ctx, 1, stand), /* what lies behind the man himself: the armies, the weather and every blow that is not his; it gives way for a moment when something lands close by */ sfx = field(), far = field(under), voice = field(world), ambience = field(under), poem = { dry: gain(ctx, 1, pre), wet: gain(ctx, 1, hallIn) }, music = { dry: gain(ctx, 1, backed), wet: gain(ctx, 1, hallIn) };
    const stock = new Stock(ctx, seed, this.opt.workers !== false), voices = new Voices(ctx, stock, { sfx, far, voice, ambience, poem }, this.ear, seed + 1), ambient = new Ambient(ctx, stock, voices, ambience.dry, seed + 2), band = new Band(ctx, stock, music.dry, music.wet, seed + 3); voices.onDuck = (k) => { band.duck(k); if (k < 0.08) return; const t = ctx.currentTime, to = 1 - 0.6 * Math.min(1, k * 1.3); under.gain.cancelScheduledValues(t); under.gain.setTargetAtTime(to, t, 0.007); under.gain.setTargetAtTime(1, t + 0.07 + 0.08 * Math.min(1, k), 0.2); };
    const g: Graph = { ctx, out: master, stand, music: backed, bus: { master: new Fader(master), sfx: new Fader(sfx.dry, sfx.wet, far.dry, far.wet, poem.dry, poem.wet), music: new Fader(music.dry, music.wet), voice: new Fader(voice.dry, voice.wet), ambience: new Fader(ambience.dry, ambience.wet) }, world, veilK: new Knob(veil.frequency), worldK: new Knob(worldOut.gain), songK: new Knob(song.frequency), ringK: new Knob(gain(ctx, 0).gain), ring: null, pre, roomIn, back, hallIn, ear: this.ear, net: null, feed: {}, mixed: [], stock, voices, ambient, band };
    for (const b of Object.keys(SEAT) as Bus[]) g.bus[b].set(this.level(b), ctx.currentTime);
    this.g = g; this.setMono(this.mono); stock.open_shop(); void this.rooms(g); Object.assign(ambient.a, this.amb); ambient.told = Object.keys(this.amb).length > 0; if (this.mood !== 'silence') { ambient.menu = this.mood === 'menu'; band.play(this.mood, this.heat); } return g;
  }
  /** The rooms run as one small processor on the audio thread; a browser without worklets gets plain convolvers. */
  private async rooms(g: Graph) {
    try { const n = await roomsNode(g.ctx); g.roomIn.connect(n, 0, 0); g.hallIn.connect(n, 0, 1); n.connect(g.back, 0); n.connect(gain(g.ctx, 0.85, g.pre), 1); g.net = n; g.mixed = []; }
    catch { for (const r of ['plain', 'street', 'hall', 'temple'] as const) g.stock.room(r, (ir) => { const c = g.ctx.createConvolver(); c.normalize = false; c.buffer = ir; if (r === 'temple') { g.hallIn.connect(c); c.connect(gain(g.ctx, 0.85, g.pre)); return; } const f = gain(g.ctx, 0); g.roomIn.connect(f); f.connect(c); c.connect(g.back); g.feed[r] = new Knob(f.gain, 0); }); }
  }
  /** Shares of plain, street and hall round the listener. */
  private surround(g: Graph, w: [number, number, number], now: number) {
    if (g.net) { if (g.mixed.length && w.every((v, i) => Math.abs(v - g.mixed[i]) < 0.02)) return; g.mixed = w; const m: RoomMix = { walls: [0, 0, 0, 0], t60: 0, cut: 0, wash: 0 }, s = w[0] + w[1] + w[2] || 1; for (let i = 0; i < 3; i++) { const p = PLACES[i]; m.walls[i] = p.walls[i] * w[i]; m.wash += p.wash * w[i]; m.t60 += p.t60 * w[i] / s; m.cut += p.cut * w[i] / s; } g.net.port.postMessage({ i: 0, m }); return; }
    (['plain', 'street', 'hall'] as const).forEach((r, i) => g.feed[r]?.to(w[i] < 0.02 ? 0 : w[i], now, 0.3));
  }
  private level(b: Bus) { return SEAT[b] * this.vol[b] ** 1.7; }

  setMono(on: boolean) { this.mono = on; const m = this.g?.out; if (m) { m.channelCountMode = on ? 'explicit' : 'max'; m.channelCount = on ? 1 : 2; } }
  hush(on: boolean) { const g = this.g; if (!g) return; const t = g.ctx.currentTime; g.stand.gain.setTargetAtTime(on ? 0.62 : 1, t, on ? 0.18 : 0.7); g.music.gain.setTargetAtTime(on ? 0.5 : 1, t, on ? 0.18 : 0.9); }
  setVolume(bus: Bus, v: number) { if (!Number.isFinite(v) || !(bus in SEAT)) return; this.vol[bus] = clamp(v, 0, 1); const g = this.g; if (g) g.bus[bus].to(this.level(bus), g.ctx.currentTime, 0.03); }
  listener(x: number, y: number, z: number, fx: number, fy: number, fz: number) { if (Number.isFinite(x + y + z + fx + fy + fz)) this.ear.set(x, y, z, fx, fy, fz); }
  play(k: Sfx, o: SfxOpt = {}) { const g = this.g, q = g && !this.held ? clean(o) : null; if (q) this.guard(() => g!.voices.play(k, q, g!.ctx.currentTime)); }
  cry(k: Cry, v: Voice, o: SfxOpt = {}) { const g = this.g, q = g && !this.held ? clean(o) : null; if (q) this.guard(() => g!.voices.cry(k, { female: v.female, seed: v.seed || 0, pitch: sat(v.pitch) || 0, rough: sat(v.rough) || 0 }, q, g!.ctx.currentTime)); }
  say(line: string, v: Voice, o: SfxOpt = {}) { const g = this.g, q = g && !this.held ? clean(o) : null; if (q) this.guard(() => g!.voices.say(line, { female: v.female, seed: v.seed || 0, pitch: sat(v.pitch) || 0, rough: sat(v.rough) || 0 }, q, g!.ctx.currentTime)); }
  quiet() { const g = this.g; if (g) this.guard(() => g.voices.quiet(g.ctx.currentTime)); }
  ambience(a: Partial<Ambience>) { const q = cleanAir(a); Object.assign(this.amb, q); this.g?.ambient.set(q); }
  private whom = '';
  name(id: string) { const g = this.g; if (g) g.band.score.quote(id); } about(id: string) { this.whom = id; const g = this.g; if (g) g.band.score.about = id; }
  music(m: Mood, intensity?: number) { const x = Number.isFinite(intensity) ? sat(intensity!) : undefined; this.mood = m; if (x !== undefined) this.heat = x; const g = this.g; if (g) this.guard(() => { g.ambient.menu = m === 'menu'; g.band.play(m, x); }); }
  timeScale(k: number) { if (Number.isFinite(k)) this.slow = clamp(k, 0.02, 2); }
  daze(k: number) { this.daze_ = sat(k) || 0; }
  /** Sound must never stop the game: the first fault is reported, the frame goes on. */
  private guard(f: () => void) { try { f(); } catch (e) { if (!this.faults++) console.warn('audio', e); } }

  update(dt: number) { const g = this.g; if (g && !this.held) this.guard(() => this.step(g, dt || 0)); }
  private step(g: Graph, dt: number) {
    const now = g.ctx.currentTime, step = clamp(dt, 0, 0.1), { voices, ambient } = g; g.stock.tick(step);
    if (this.slowNow !== this.slow) { this.slowNow = Math.abs(this.slowNow - this.slow) < 0.004 ? this.slow : this.slowNow + (this.slow - this.slowNow) * damp(14, step); const r = slowRate(this.slowNow); voices.setSlow(r, now); ambient.bend(r, now); }
    const nyq = g.ctx.sampleRate * 0.49, d = this.daze_, inn = sat(ambient.a.indoors); g.veilK.to(Math.min(slowCut(this.slowNow), dazeCut(d), nyq), now, d > 0.5 || this.slowNow < 1 ? 0.03 : 0.2); g.songK.to(Math.min(dazeCut(d * 0.55), nyq), now, 0.15); g.worldK.to(1 - 0.35 * d, now, 0.08); this.tinnitus(g, d, now);
    // open plain, walls of a street, then a roof: the rooms share one send
    const hall = smoothstep(0.35, 0.9, inn), street = Math.max(sat(ambient.a.city * 1.3), 1 - Math.abs(inn - 0.4) * 3) * (1 - hall); this.surround(g, [0.7 * (1 - hall) * (1 - 0.8 * sat(street)), 0.8 * sat(street), 0.95 * hall], now);
    ambient.update(step, now); voices.tick(now); g.band.tick(step, now);
  }
  /** The whine after a blow to the skull: two close tones and nothing else, only while it lasts. */
  private tinnitus(g: Graph, d: number, now: number) {
    if (d > 0.03 && !g.ring) { const k = gain(g.ctx, 0, g.pre), osc = [3480, 3533, 6120].map((f, i) => { const o = g.ctx.createOscillator(), a = gain(g.ctx, [1, 0.7, 0.25][i], k); o.frequency.value = f; o.connect(a); o.start(); return o; }); g.ring = { osc, g: k }; g.ringK = new Knob(k.gain, 0); }
    if (g.ring) { g.ringK.to(0.02 * d * d, now, 0.12); if (d <= 0.001 && g.ringK.v < 0.0009) { const r = g.ring; g.ring = null; for (const o of r.osc) o.stop(now + 1.2); r.osc[0].onended = () => r.g.disconnect(); } }
  }
  suspend() { const c = this.g?.ctx as AudioContext | undefined; this.held = true; if (c && !offline(c) && c.state === 'running') void c.suspend().catch(() => {}); }
  resume() { this.held = false; const c = this.g?.ctx as AudioContext | undefined; if (c && !offline(c) && c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => {}); }
}

/** Transparent up to two thirds, then bends; nothing leaves above 0.97. The input is halved so that a whole octave of excess fits the table. */
function ceiling(): Float32Array<ArrayBuffer> { const n = 4097, c = new Float32Array(n), k = 0.66, top = 0.97; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < k ? a : k + (top - k) * Math.tanh((a - k) / (top - k))); } return c; }
export default Audio;
