// Forty-eight throats and hammers. A sound that wants one must be near enough, not too much like what was just heard, and
// louder than the faintest thing sounding now.
import { clamp, Rng, sat } from '../core/math.ts';
import type { Cry, Sfx, SfxOpt, Voice } from './api.ts';
import { BANK, type Name } from './bank.ts';
import { airCut, attenuate, CRIES, SFX, type Layer } from './map.ts';
import { calm, type Ear, gain, head, lowpass, side } from './nodes.ts';
import type { Stock } from './stock.ts';

/** h: through the shape of a head, e: plain left and right, f: in the middle, p: belongs to the poem, not to the field */
type Kind = 'h' | 'e' | 'f' | 'p';
interface Chain { kind: Kind; in: GainNode[]; lp: BiquadFilterNode; g: GainNode; head: PannerNode | null; side: StereoPannerNode | null; send: GainNode; src: AudioBufferSourceNode[]; rate: number[]; left: number; loud: number; t0: number; end: number; leg: Leg; /** where it is, how far it carries, how loud it is, and what share of its top it keeps */ x: number; y: number; z: number; ref: number; k: number; cut: number; still: boolean; turn: number; aimed: number }
/** Each bus has a dry and a wet leg, so that turning one down also empties its echo. */
export type Leg = 'sfx' | 'far' | 'voice' | 'ambience' | 'poem';
export type Outs = Record<Leg, { dry: AudioNode; wet: AudioNode }>;
export const LIMIT = 48;
/** the most parts one sound is put together from: the whole blow, then edge, body, ring and what he wears */
const PARTS = 6;
const POOLS: Record<Kind, number> = { h: 6, e: 46, f: 10, p: 6 }, CLOSE = 9;
interface Bucket { near: number; far: number; t: number }

export class Voices {
  ctx: BaseAudioContext; stock: Stock; r: Rng; free: Record<Kind, Chain[]> = { h: [], e: [], f: [], p: [] }; live = new Set<Chain>(); outs: Outs; ear: Ear; slow = 1; headReady: number;
  bucket = new Map<string, Bucket>(); heads = 0; crowd = 8; crowdT = 0; ring = 0; ringT = -9; peakLive = 0; stolen = 0; played = 0; onDuck: (k: number) => void = () => {};
  constructor(ctx: BaseAudioContext, stock: Stock, outs: Outs, ear: Ear, seed: number) {
    this.ctx = ctx; this.ear = ear; this.stock = stock; this.outs = outs; this.r = new Rng(seed); this.headReady = ctx.currentTime + 0.8;
    for (const k of Object.keys(POOLS) as Kind[]) for (let i = 0; i < POOLS[k]; i++) this.free[k].push(this.chain(k));
  }
  private chain(kind: Kind): Chain {
    const c = this.ctx, g = gain(c), lp = lowpass(c, 21000, g), send = gain(c, 0), sd = kind === 'e' ? side(c) : null; g.connect(send); if (sd) g.connect(sd);
    return { kind, in: Array.from({ length: PARTS }, () => gain(c, 0)), lp, g, head: null, side: sd, send, src: [], rate: [], left: 0, loud: 0, t0: 0, end: 0, leg: 'sfx', x: 0, y: 0, z: 0, ref: 1, k: 1, cut: 1, still: true, turn: -1, aimed: 0 };
  }
  /** A chain is wired to its bus only while it sounds: silent nodes are not free. The head is a new one every time, because a used one glides from its last bearing to the next for some 45 ms, which is all there is of a blow. */
  private join(c: Chain, leg: Leg) { c.leg = leg; const o = this.outs[leg]; if (c.kind === 'h') { c.head = head(this.ctx); c.g.connect(c.head); } (c.head ?? c.side ?? c.g).connect(o.dry); c.send.connect(o.wet); }
  private part(c: Chain) { const o = this.outs[c.leg]; (c.head ?? c.side ?? c.g).disconnect(o.dry); c.send.disconnect(o.wet); for (const g of c.in) g.disconnect(); if (c.head) { c.g.disconnect(c.head); c.head = null; this.heads--; } }
  /** Point a chain at its place as seen from the head now. */
  private aim(c: Chain, now: number, glide: number) {
    const { ear } = this, d = ear.far(c.x, c.y, c.z), a = c.k * attenuate(d, c.ref) * (c.head ? 0.82 : 1), cut = Math.min(c.cut * airCut(d) * (c.side ? 1 - 0.4 * ear.behind(c.x, c.y, c.z) : 1), this.ctx.sampleRate * 0.49); c.turn = ear.turn; c.aimed = now; if (c.head) ear.place(c.head, c.x, c.y, c.z);
    if (glide) { c.g.gain.setTargetAtTime(a, now, glide); c.lp.frequency.setTargetAtTime(cut, now, glide); c.side?.pan.setTargetAtTime(ear.pan(c.x, c.z), now, glide); } else for (const [p, v] of [[c.g.gain, a], [c.lp.frequency, cut], [c.side?.pan, ear.pan(c.x, c.z)]] as const) if (p) { p.cancelScheduledValues(now); p.setValueAtTime(v, now); }
  }
  /** Follow the listener: sounds in front of him do not turn with his head. */
  tick(now: number) { const t = this.ear.turn; for (const c of this.live) if (!c.still && c.turn !== t && now - c.aimed > (c.head ? 0.045 : 0.03)) this.aim(c, now, 0.02); }
  private worth(c: Chain, now: number) { return c.loud * (now < c.t0 ? 1 : clamp(1 - (now - c.t0) / Math.max(0.05, c.end - c.t0), 0.02, 1)); }
  /** Hush a chain without a click; it goes back to its shelf when its sources have ended. */
  private hush(c: Chain, now: number) { this.live.delete(c); c.g.gain.cancelScheduledValues(now); c.g.gain.setTargetAtTime(0, now, 0.006); for (const s of c.src) try { s.stop(now + 0.035); } catch { /* not started */ } this.stolen++; }
  private grab(kind: Kind, loud: number, now: number): Chain | null {
    if (this.live.size >= LIMIT) { let w: Chain | null = null, v = loud; for (const c of this.live) { const q = this.worth(c, now); if (q < v) { v = q; w = c; } } if (!w) return null; this.hush(w, now); }
    let c = this.free[kind].pop() ?? (kind === 'h' ? this.free.e.pop() : undefined); if (c) return c;
    let w: Chain | null = null, v = loud; for (const q of this.live) if (q.kind === kind) { const k = this.worth(q, now); if (k < v) { v = k; w = q; } } if (w) this.hush(w, now); c = this.free[kind === 'f' ? 'e' : kind].pop(); return c ?? null;
  }
  /** Each kind of event has so many turns a second, close by and far off separately, so a distant mêlée cannot drown the man in front. */
  may(k: string, near: number, far: number, close: boolean, now: number): boolean {
    let b = this.bucket.get(k); if (!b) this.bucket.set(k, (b = { near: Math.max(2, near * 0.4), far: Math.max(1, far * 0.4), t: now })); const dt = now - b.t; b.t = now; b.near = Math.min(Math.max(2, near * 0.4), b.near + dt * near); b.far = Math.min(Math.max(1, far * 0.4), b.far + dt * far);
    if (close) { if (b.near < 1) return false; b.near--; return true; }
    this.crowd = Math.min(8, this.crowd + (now - this.crowdT) * 15); this.crowdT = now; if (b.far < 1 || this.crowd < 1) return false; b.far--; this.crowd--; return true;
  }
  distance(o: SfxOpt) { return o.x === undefined ? 0 : this.ear.far(o.x, o.y ?? this.ear.y, o.z ?? this.ear.z); }

  play(k: Sfx, o: SfxOpt, now: number) {
    const s = SFX[k]; if (!s) return; const flat = s.poem || o.x === undefined, d = flat ? 0 : this.distance(o); if (d > s.reach) return; const close = d < CLOSE; if (!this.may(k, s.near, s.far, close, now)) return;
    const f = sat(o.force ?? 0.6), r = o.seed !== undefined ? new Rng(o.seed | 0) : this.r, L = s.plan(o, f, r), near = sat(1.25 - d / 8); if (s.parts && !flat && close) for (const l of s.parts(o, f, this.r)) if (l.g > 0.05) L.push({ ...l, g: l.g * (0.35 + 0.65 * near) }); /* what only a man standing there would hear */ if (o.seed !== undefined) for (const l of L) l.i ??= Math.abs(o.seed | 0) % BANK[l.n].n;
    if (s.sub && near > 0 && f > 0.3) L.splice(1, 0, { n: 'sub', g: s.sub * near * (f - 0.2) * 1.5, p: 1.12 - 0.25 * f }); let pitch = clamp(o.pitch ?? 1, 0.3, 3) * (1 + (s.vary ?? 0.045) * (this.r.next() * 2 - 1));
    if (k === 'parry') { this.ring = now - this.ringT < 4 ? Math.min(4, this.ring + 1) : 0; this.ringT = now; pitch *= [1, 9 / 8, 4 / 3, 3 / 2, 16 / 9][this.ring]; } // a run of parries climbs
    const ok = this.sound(L, { flat, poem: !!s.poem, d, x: o.x ?? 0, y: o.y ?? this.ear.y, z: o.z ?? this.ear.z, ref: s.ref, wet: s.wet, g: Math.max(0, o.gain ?? 1), pitch, rank: s.rank ?? 1, dull: close ? 0.35 + 0.65 * Math.sqrt(f) : 1, now, leg: s.poem ? 'poem' : close ? 'sfx' : 'far' }); if (ok && s.duck && near > 0) this.onDuck(s.duck * f * near);
  }
  private sound(L: readonly Layer[], q: { flat: boolean; poem: boolean; d: number; x: number; y: number; z: number; ref: number; wet: number; g: number; pitch: number; rank: number; dull: number; now: number; leg: Leg; at?: number }, given?: AudioBuffer): boolean {
    const { now, d } = q, at = attenuate(d, q.ref); let loud = 0; const B: { b: AudioBuffer; l: Layer }[] = []; for (const l of L) { const b = given ?? this.stock.take(l.n, l.i); if (b && B.length < PARTS) { B.push({ b, l }); loud = Math.max(loud, l.g * 10 ** ((given ? -16 : BANK[l.n].db) / 20)); } } if (!B.length) return false; loud *= q.g * at * q.rank; if (loud < 0.0006) return false;
    const c = this.grab(q.poem ? 'p' : q.flat ? 'f' : d > 1.8 && d < 14 && now > this.headReady && this.live.size < 26 && this.heads < 3 ? 'h' : 'e', loud, now); if (!c) return false; if (c.kind === 'h') this.heads++; this.join(c, q.leg);
    const t = Math.max(now + 0.002, q.at ?? 0) + (d > 18 ? Math.min(d, 420) / 343 + this.r.next() * 0.012 : 0), slow = q.poem ? 1 : this.slow; c.x = q.flat ? this.ear.x : q.x; c.y = q.flat ? this.ear.y : q.y; c.z = q.flat ? this.ear.z : q.z; c.ref = q.ref; c.cut = q.dull; c.still = q.flat;
    // a lone layer needs no gain of its own, and a sound at arm's length no filter: every node spared counts
    const lone = B.length === 1, into = q.dull * airCut(d) > 14000 ? c.g : c.lp; c.k = lone ? B[0].l.g * q.g : 1; this.aim(c, now, 0);
    c.send.gain.cancelScheduledValues(now); c.send.gain.setValueAtTime(q.wet / at * (d <= q.ref ? 1 : q.ref / (q.ref + 0.5 * (d - q.ref))), now); // an echo falls off more slowly than what made it
    c.src = []; c.rate = []; c.left = B.length; c.loud = loud; c.t0 = t; c.end = t; this.live.add(c); this.played++; this.peakLive = Math.max(this.peakLive, this.live.size);
    B.forEach(({ b, l }, i) => {
      const s = this.ctx.createBufferSource(), rate = clamp((l.p ?? 1) * q.pitch, 0.25, 4), t1 = t + (l.t ?? 0); s.buffer = b; calm(s.playbackRate); s.playbackRate.value = rate * slow; if (lone) s.connect(into); else { const g = c.in[i]; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(l.g * q.g, now); g.connect(into); s.connect(g); }
      s.onended = () => { s.disconnect(); if (--c.left === 0) { this.live.delete(c); this.part(c); this.free[c.kind].push(c); } }; s.start(t1); c.src.push(s); c.rate.push(rate); c.end = Math.max(c.end, t1 + b.duration / (rate * slow));
    }); return true;
  }
  /** One named buffer at a place and time: waves, chants and the like, which nobody asked for by contract. */
  raw(n: Name, x: number, z: number, ref: number, g: number, o: { at?: number; pitch?: number; i?: number; wet?: number; y?: number; rank?: number } = {}): boolean { const d = Math.hypot(x - this.ear.x, z - this.ear.z), now = this.ctx.currentTime; return this.sound([{ n, g: 1, i: o.i }], { flat: false, poem: false, d, x, y: o.y ?? this.ear.y, z, ref, wet: o.wet ?? 0.25, g, pitch: o.pitch ?? 1, rank: o.rank ?? 0.7, dull: 1, now, leg: 'ambience', at: o.at }); }
  cry(k: Cry, v: Voice, o: SfxOpt, now: number) {
    const s = CRIES[k]; if (!s) return; const flat = o.x === undefined, d = flat ? 0 : this.distance(o); if (d > s.reach) return; const close = d < CLOSE * 1.3; if (!this.may('cry_' + k, s.near, s.far, close, now) || !this.may('cry', 9, 5, close, now)) return;
    this.stock.cry(k, v, close, (b, rate) => { const t = this.ctx.currentTime; if (t - now > (k === 'effort' || k === 'hurt' ? 0.3 : 0.9)) return; /* a grunt belongs to its blow; other cries may come a little late */ this.sound([{ n: 'horn', g: 10 ** (s.db / 20) * (0.45 + 0.55 * sat(o.force ?? 0.8)) }], { flat, poem: false, d, x: o.x ?? 0, y: o.y ?? this.ear.y, z: o.z ?? this.ear.z, ref: s.ref, wet: 0.2, g: o.gain ?? 1, pitch: rate * clamp(o.pitch ?? 1, 0.4, 2.5) * (1 + 0.02 * (this.r.next() * 2 - 1)), rank: s.rank, dull: 1, now: t, leg: 'voice' }, b); });
  }
  private talking: Chain | null = null; private lineN = 0;
  /** One person speaks at a time; a new line cuts off the last. */
  say(line: string, v: Voice, o: SfxOpt, now: number) {
    this.quiet(now); if (!line) return; const n = this.lineN; this.stock.order({ k: 'say', line, v, seed: Math.round(v.seed * 977) + line.length }, -2, 0, (b) => {
      const t = this.ctx.currentTime; if (n !== this.lineN || t - now > 1.6) return; const flat = o.x === undefined, d = flat ? 0 : this.distance(o), was = new Set(this.live);
      if (this.sound([{ n: 'horn', g: 0.95 }], { flat, poem: false, d, x: o.x ?? 0, y: o.y ?? this.ear.y, z: o.z ?? this.ear.z, ref: 3.4, wet: flat ? 0.05 : 0.13, g: o.gain ?? 1, pitch: 1, rank: 9, dull: 1, now: t, leg: 'voice' }, b)) for (const c of this.live) if (!was.has(c)) this.talking = c;
    });
  }
  quiet(now: number) { this.lineN++; const c = this.talking; this.talking = null; if (c && this.live.has(c) && c.leg === 'voice' && c.loud) { c.g.gain.cancelScheduledValues(now); c.g.gain.setTargetAtTime(0, now, 0.05); for (const s of c.src) try { s.stop(now + 0.25); } catch { /* already done */ } } }
  /** Bend everything sounding now to a new speed of the world. */
  setSlow(k: number, now: number) { if (Math.abs(k - this.slow) < 0.004) return; this.slow = k; for (const c of this.live) if (c.leg !== 'poem') c.src.forEach((s, i) => { s.playbackRate.cancelScheduledValues(now); s.playbackRate.setTargetAtTime(c.rate[i] * k, now, 0.05); }); }
}
