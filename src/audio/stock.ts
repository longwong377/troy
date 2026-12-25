// The storeroom: asks the workers for sounds, keeps what came back, lends out variations and quietly replaces the worn ones.
import { Rng } from '../core/math.ts';
import type { Cry, Voice } from './api.ts';
import { BANK, RENEW, type Job, type Name, type Sound } from './bank.ts';
import type { BedName, Room } from './beds.ts';
import { Shop, type Order } from './jobs.ts';
import { buffer, bytes } from './nodes.ts';
import MakeWorker from './worker.ts?worker&inline';

type Got = (b: AudioBuffer) => void;
interface Fam { buf: AudioBuffer[]; last: number; used: number; all: boolean }
interface Cried { b: AudioBuffer; pitch: number; female: boolean; used: number }
/** Two hands: 0 answers quickly (blows and cries), 1 does the long work (beds, rooms, music). */
export type Hand = 0 | 1;
const POOL: Partial<Record<Cry, number>> = { effort: 7, hurt: 7, death: 6, rage: 5, cheer: 4 }, COMMON: readonly Cry[] = ['effort', 'hurt', 'death', 'rage', 'effort', 'hurt', 'cheer', 'groan', 'fear', 'effort', 'hurt', 'death'];

export class Stock {
  ctx: BaseAudioContext; r: Rng; ready = false; failed = 0; onReady: (() => void) | null = null;
  fam = new Map<Name, Fam>(); cries = new Map<Cry, Cried[]>(); beds = new Map<BedName, { b: AudioBuffer | null; seen: number }>();
  hands: (Worker | null)[] = [null, null]; shop: Shop | null = null; open = new Map<number, { o: Order; hand: Hand; got: Got; lost?: () => void }>(); seq = 0; crying = 0; idle = 0; t = 0;
  constructor(ctx: BaseAudioContext, seed: number, workers = true) {
    this.ctx = ctx; this.r = new Rng(seed);
    if (workers) for (const h of [0, 1] as const) try {
      const w = new MakeWorker(); this.hands[h] = w; w.onmessage = (e: MessageEvent<{ id: number; ch: Float32Array[] | null; sr: number }>) => this.back(e.data.id, e.data.ch ? { ch: e.data.ch, sr: e.data.sr } : null);
      w.onerror = () => this.lose(h);
    } catch { this.hands[h] = null; }
  }
  /** A worker that would not start: its orders move to the main thread, which works in small slices. */
  private lose(h: Hand) { this.hands[h]?.terminate(); this.hands[h] = null; for (const x of this.open.values()) if (x.hand === h) this.own().add(x.o); }
  private own(): Shop { return (this.shop ??= new Shop((id, s) => this.back(id, s))); }
  private back(id: number, s: Sound | null) { const x = this.open.get(id); if (!x) return; this.open.delete(id); if (!s) { this.failed++; x.lost?.(); return; } x.got(buffer(this.ctx, s)); }
  private send(list: Order[], hand: Hand) { const w = this.hands[hand] ?? this.hands[1 - hand]; if (w) w.postMessage(list); else for (const o of list) this.own().add(o); }
  order(job: Job, pri: number, hand: Hand, got: Got, lost?: () => void): number { const o = { id: ++this.seq, pri, job }; this.open.set(o.id, { o, hand, got, lost }); this.send([o], hand); return o.id; }
  cancel(ids: number[]) { if (!ids.length) return; for (const id of ids) this.open.delete(id); for (const w of this.hands) w?.postMessage({ drop: ids }); this.shop?.drop(ids); }

  /** Everything the fight needs first, one variation of each before the second of any; the rare things last and singly. */
  open_shop() {
    const jobs: { name: Name; i: number; pri: number }[] = [];
    for (const [name, b] of Object.entries(BANK) as [Name, (typeof BANK)[Name]][]) { this.fam.set(name, { buf: [], last: -1, used: 0, all: b.pri < 2 }); for (let i = 0; i < (b.pri < 2 ? b.n : 1); i++) jobs.push({ name, i, pri: b.pri * 10 + i }); }
    jobs.sort((a, b) => a.pri - b.pri); const lists: Order[][] = [[], []]; let need = jobs.filter((j) => j.pri < 2).length; // two of each: enough never to hear the same blow twice running
    jobs.forEach((j, k) => { const hand: Hand = j.pri < 10 ? ((k & 1) as Hand) : 0, o: Order = { id: ++this.seq, pri: j.pri, job: { k: 'one', name: j.name, i: j.i, seed: this.r.int(1, 2e9) } }; const lost = () => { if (j.pri < 2 && --need === 0) { this.ready = true; this.onReady?.(); } }; this.open.set(o.id, { o, hand, got: (b) => { this.fam.get(j.name)!.buf[j.i] = b; lost(); }, lost }); lists[hand].push(o); });
    this.send(lists[0], 0); this.send(lists[1], 1);
    COMMON.forEach((k, i) => this.newCry(k, { pitch: this.r.next(), rough: this.r.range(0.2, 0.7), seed: i, female: false }, 9 + i * 0.2, null));
  }
  /** Lend a variation, not the one lent last. */
  take(name: Name, i?: number): AudioBuffer | null {
    const f = this.fam.get(name); if (!f) return null; const n = BANK[name].n;
    if (!f.all) { f.all = true; for (let k = 0; k < n; k++) if (!f.buf[k]) this.order({ k: 'one', name, i: k, seed: this.r.int(1, 2e9) }, 12 + k, 0, (b) => { f.buf[k] = b; }); }
    f.used++; if (i !== undefined && f.buf[i]) { f.last = i; return f.buf[i]; }
    const start = this.r.int(0, n - 1); for (let k = 0; k < n; k++) { const j = (start + k) % n; if (f.buf[j] && (j !== f.last || k === n - 1)) { f.last = j; return f.buf[j]; } } return f.buf[f.last] ?? null;
  }
  private newCry(k: Cry, v: Voice, pri: number, got: Got | null) {
    this.crying++; this.order({ k: 'cry', cry: k, v, seed: this.r.int(1, 2e9) }, pri, 0, (b) => { this.crying--; const p = this.cries.get(k) ?? []; this.cries.set(k, p); p.push({ b, pitch: v.pitch, female: !!v.female, used: got ? 1 : 0 }); const cap = POOL[k] ?? 3; if (p.length > cap) { let w = 0; for (let i = 1; i < p.length - 1; i++) if (p[i].used > p[w].used) w = i; p.splice(w, 1); } got?.(b); }, () => { this.crying--; });
  }
  /** Close by, a throat of its own, made on the spot; in the distance, one of the throats already heard, a little changed. */
  cry(k: Cry, v: Voice, near: boolean, got: (b: AudioBuffer, rate: number) => void) {
    if (near && this.crying < 4) { this.newCry(k, v, -1, (b) => got(b, 1)); return; }
    const p = this.cries.get(k)?.filter((c) => c.female === !!v.female); if (!p?.length || (p.length < (POOL[k] ?? 3) && this.crying < 3)) { if (this.crying < 5) this.newCry(k, v, 1, (b) => got(b, 1)); return; }
    let best = p[0], s = 9; for (const c of p) { const d = Math.abs(c.pitch - v.pitch) + c.used * 0.06 + this.r.next() * 0.25; if (d < s) { s = d; best = c; } } best.used++; got(best.b, 1 + (v.pitch - best.pitch) * 0.16);
    if (best.used > 5 && this.crying < 1) this.newCry(k, { ...v, pitch: this.r.next() }, 6, null);
  }
  bed(name: BedName): AudioBuffer | null { const x = this.beds.get(name); if (x) { x.seen = this.t; return x.b; } const e: { b: AudioBuffer | null; seen: number } = { b: null, seen: this.t }; this.beds.set(name, e); this.order({ k: 'bed', name, seed: this.r.int(1, 2e9) }, this.ctx.currentTime + 5, 1, /* behind any music that is due */ (b) => { e.b = b; this.trim(); }); return null; }
  /** No more than sixteen megabytes of beds at once: the one unheard for longest goes first. */
  private trim() { let n = 0; const L = [...this.beds].filter(([, x]) => x.b).sort((p, q) => p[1].seen - q[1].seen); for (const [, x] of L) n += bytes(x.b); for (const [k, x] of L) { if (n < 16e6 || this.t - x.seen < 3) break; n -= bytes(x.b); this.beds.delete(k); } }
  room(room: Room, got: Got) { this.order({ k: 'room', room, sr: this.ctx.sampleRate }, 0.9, 1, got); }
  tick(dt: number) {
    this.t += dt; this.shop?.run(3);
    // beds not heard for two minutes are let go
    for (const [k, x] of this.beds) if (x.b && this.t - x.seen > 120) this.beds.delete(k);
    this.idle += dt; if (this.idle < 0.75 || this.open.size || this.shop) return; this.idle = 0;
    const n = RENEW[this.r.int(0, RENEW.length - 1)], f = this.fam.get(n)!, k = BANK[n].n; if (f.used < k) return; f.used = 0; const i = this.r.int(0, k - 1); this.order({ k: 'one', name: n, i, seed: this.r.int(1, 2e9) }, 20, 0, (b) => { f.buf[i] = b; });
  }
  size() { let one = 0, bed = 0, cry = 0; for (const f of this.fam.values()) for (const b of f.buf) one += bytes(b); for (const x of this.beds.values()) bed += bytes(x.b); for (const p of this.cries.values()) for (const c of p) cry += bytes(c.b); return { one, bed, cry }; }
  close() { for (const w of this.hands) w?.terminate(); this.hands = [null, null]; this.open.clear(); }
}
