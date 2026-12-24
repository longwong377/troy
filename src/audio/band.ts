// Plays the score. Bars are composed a little ahead of time, their clips rendered by the second worker (or found in
// memory) and laid on the audio clock. Intensity opens and closes layers; a new mood waits for the next beat that suits.
import { sat, smoothstep } from '../core/math.ts';
import type { Mood } from './api.ts';
import type { Clip } from './instruments.ts';
import { bytes, gain, Knob, side } from './nodes.ts';
import { LAYER_AT, Score } from './score.ts';
import type { Stock } from './stock.ts';

/** seconds composed in advance: more when the machine is too busy to keep up */
const AHEAD = [1.8, 4], KEEP = 13e6;
/** dB: moods are balanced against each other here, by measured loudness */
const TRIM: Record<Mood, number> = { silence: 0, menu: 3, camp: 0.5, city: 1.5, eve: 1.5, march: -1.5, battle: -7, duel: 0, aristeia: -4, mourning: 1.5, victory: -1.5, defeat: 3, sack: -5.5 };
/** seconds for the old music to leave, by what comes next */
const LEAVE: Partial<Record<Mood, number>> = { battle: 0.14, aristeia: 0.16, duel: 0.3, sack: 0.2, march: 0.35, silence: 1.1 };
const DRUMS = new Set(['frame', 'wardrum', 'heart', 'cymbals', 'sistrum', 'claps', 'shields', 'shout']);

class Stage {
  mood: Mood; g: GainNode; w: GainNode; dry: Knob[] = []; wet: Knob[] = []; dn: GainNode[] = []; wn: GainNode[] = []; next: number; bars: { t: number; end: number; cuts: number[] }[] = []; live = new Set<{ s: AudioBufferSourceNode; at: number }>(); orders = new Set<number>(); gone = Infinity; seats = new Map<string, GainNode>(); ctx: BaseAudioContext;
  constructor(c: BaseAudioContext, mood: Mood, at: number, out: AudioNode, hall: AudioNode) { this.ctx = c; this.mood = mood; this.next = at; const k = 10 ** (TRIM[mood] / 20); this.g = gain(c, k, out); this.w = gain(c, k, hall); for (let i = 0; i < LAYER_AT.length; i++) { this.dn.push(gain(c, i ? 0 : 1, this.g)); this.wn.push(gain(c, i ? 0 : 1, this.w)); this.dry.push(new Knob(this.dn[i].gain, i ? 0 : 1)); this.wet.push(new Knob(this.wn[i].gain, i ? 0 : 1)); } }
  /** Players who stand in the same place share one panner and one echo. */
  seat(c: Clip): GainNode { const k = `${c.pan},${c.wet},${c.layer},${c.g}`; let s = this.seats.get(k); if (!s) { s = gain(this.ctx, c.g * (1 - 0.5 * c.wet)); const p = side(this.ctx, c.pan); s.connect(p); p.connect(this.dn[c.layer]); if (c.wet > 0.02) p.connect(gain(this.ctx, c.wet / (1 - 0.5 * c.wet), this.wn[c.layer])); this.seats.set(k, s); } return s; }
  /** first moment after `t` where the metre lets go */
  cut(t: number): number { for (const b of this.bars) for (const c of b.cuts) if (b.t + c >= t) return b.t + c; return Math.max(t, this.next); }
}

export class Band {
  ctx: BaseAudioContext; stock: Stock; out: GainNode; outK: Knob; hall: GainNode; hallK: Knob; score: Score; now: Stage | null = null; old: Stage[] = []; mood: Mood = 'silence'; want = 0.5; x = 0.5; push = 0; kept = new Map<string, AudioBuffer>(); size = 0; waiting = new Map<string, ((b: AudioBuffer) => void)[]>(); late = 0; dropped = 0; clips = 0; ahead = AHEAD[0];
  constructor(ctx: BaseAudioContext, stock: Stock, out: AudioNode, hall: AudioNode, evening: number) { this.ctx = ctx; this.stock = stock; this.out = gain(ctx, 1, out); this.outK = new Knob(this.out.gain); this.hall = gain(ctx, 1, hall); this.hallK = new Knob(this.hall.gain); this.score = new Score(1148, evening); }
  play(m: Mood, x?: number) {
    if (x !== undefined) this.want = sat(x); if (m === this.mood) return; this.mood = m; const t = this.ctx.currentTime, s = this.now, at = s ? Math.min(s.cut(t + 0.3), t + 2.6) : Math.max(t + 0.4, 1.3); // at the very start the blades are made first
    if (s) { const tau = LEAVE[m] ?? 0.6; for (const g of [s.g, s.w]) g.gain.setTargetAtTime(0, at, tau); s.gone = at + tau * 7; for (const q of s.live) if (q.at >= at - 0.012) try { q.s.stop(); } catch { /* already over */ } this.stock.cancel([...s.orders]); s.orders.clear(); this.waiting.clear(); this.old.push(s); this.now = null; }
    if (m === 'silence') return; this.x = this.want; this.score.begin(m); this.now = new Stage(this.ctx, m, at, this.out, this.hall); this.levels(t, 0.01);
  }
  duck(k: number) { this.push = Math.max(this.push, Math.min(0.55, k * 0.42)); }
  private levels(now: number, tau: number) { const s = this.now; if (s) for (let i = 1; i < LAYER_AT.length; i++) { const v = smoothstep(LAYER_AT[i] - 0.07, LAYER_AT[i] + 0.07, this.x); s.dry[i].to(v, now, tau); s.wet[i].to(v, now, tau); } }
  tick(dt: number, now: number) {
    // the band takes up a fight at once and is slow to believe it is over
    this.x += (this.want - this.x) * Math.min(1, dt * (this.want > this.x ? 1.3 : 0.28)); this.levels(now, 0.12); this.push *= Math.exp(-dt / 0.3); for (const k of [this.outK, this.hallK]) k.to(1 - this.push, now, this.push > 0.12 ? 0.02 : 0.12);
    for (let i = this.old.length - 1; i >= 0; i--) if (now > this.old[i].gone) { const s = this.old[i]; for (const q of s.live) try { q.s.stop(); } catch { /* over */ } s.g.disconnect(); s.w.disconnect(); for (const q of s.seats.values()) q.disconnect(); this.old.splice(i, 1); }
    this.ahead += (AHEAD[0] - this.ahead) * dt * 0.02; const s = this.now; if (!s) return; if (s.next < now - 0.05) s.next = now + 0.1; while (s.next < now + this.ahead) { const b = this.score.next(this.x), t = s.next; s.bars.push({ t, end: t + b.dur, cuts: b.cuts }); for (const c of b.clips) this.lay(s, c, t + c.at); s.next += b.dur; } while (s.bars.length && s.bars[0].end < now - 1) s.bars.shift();
  }
  private lay(s: Stage, c: Clip, at: number) {
    if (c.layer && this.x < LAYER_AT[c.layer] - 0.2 && this.want < LAYER_AT[c.layer] - 0.07) return; // nobody would hear it
    this.clips++; const key = JSON.stringify([c.inst, c.notes, c.seed, c.say, c.k]), hit = this.kept.get(key); if (hit) { this.kept.delete(key); this.kept.set(key, hit); this.sound(s, c, at, hit); return; }
    const put = (b: AudioBuffer) => this.sound(s, c, at, b), w = this.waiting.get(key); if (w) { w.push(put); return; } const L = [put]; this.waiting.set(key, L);
    const id = this.stock.order({ k: 'clip', clip: c }, at, 1, (b) => { this.waiting.delete(key); s.orders.delete(id); this.kept.set(key, b); this.size += bytes(b); for (const [k, x] of this.kept) { if (this.size <= KEEP) break; this.kept.delete(k); this.size -= bytes(x); } for (const f of L) f(b); }, () => { this.waiting.delete(key); s.orders.delete(id); }); s.orders.add(id);
  }
  private sound(s: Stage, c: Clip, at: number, b: AudioBuffer) {
    const n = this.ctx.currentTime; if (s !== this.now) return; let off = 0, t = at; if (at < n + 0.005) { off = n + 0.012 - at; t = n + 0.012; this.late++; this.ahead = Math.min(AHEAD[1], this.ahead + 0.25); if (off > b.duration - 0.3 || (DRUMS.has(c.inst) && off > b.duration * 0.6)) { this.dropped++; return; } }
    const x = this.ctx.createBufferSource(), q = { s: x, at }; let g: GainNode | null = null; x.buffer = b; if (off) { g = gain(this.ctx, 0, s.seat(c)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.05); } x.connect(g ?? s.seat(c));
    s.live.add(q); x.onended = () => { s.live.delete(q); x.disconnect(); g?.disconnect(); }; x.start(t, off);
  }
}
