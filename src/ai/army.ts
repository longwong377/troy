// Two hosts and the line between them. Bands stand in lanes across the field, clash, draw breath, clash again,
// lose heart, break. Near the player their men are real; everywhere else they are the crowd's.
import { clamp, damp, lerp, Rng, sat, wrapAngle } from '../core/math.ts';
import type { AudioApi } from '../audio/api.ts';
import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import { Missiles } from '../combat/missiles.ts';
import type { Person, Side } from '../game/deeds.ts';
import { makePerson, NamePool } from '../game/lore/names.ts';
import { muster, TROOPS, WORD } from '../game/troops.ts';
import { Brain } from './brain.ts';
import { type Crowd, DO } from './crowd.ts';

export interface BandDef { troop: string; n: number; lane: number; /** behind the front bands, waiting */ reserve?: boolean; files?: number }
export interface FieldDef { x: number; z: number; /** direction from the ships towards the city */ yaw: number; lanes: number; /** metres */ width: number; /** ground between the hosts at the start */ gap: number; a: BandDef[]; t: BandDef[]; /** how far each side can be driven before it is lost */ deep?: number; seed?: number }
type State = 'form' | 'march' | 'charge' | 'melee' | 'lull' | 'hold' | 'rout' | 'gone' | 'shoot' | 'ring' | 'cheer' | 'wait';
interface Man { i: number; f: Fighter | null; j: number; k: number; /** place in the band's block */ jx: number; jz: number }
export interface Band { id: number; side: number; lane: number; troop: string; bow: boolean; files: number; cells: (Man | null)[]; n0: number; alive: number; morale: number; state: State; /** front rank along the axis */ s: number; want: number; q: number; t: number; shot: number; depth: number; dx: number; /** what it has been told to do, for how long, and how well it listens */ ord: { k: Order; t: number; w: number } | null; /** worn out by a push */ spent: number; /** seconds spent wavering before it runs */ waver: number; /** has been turned round once already */ rallied?: boolean }
/** wall: shields locked, giving nothing and taking little. push: everyone at once, for a few breaths. back: out of reach, to get their wind. */
export type Order = 'wall' | 'push' | 'back';
export interface Lane { l: number; front: number; phase: 'apart' | 'clash' | 'lull'; t: number; T: number; press: number }
const SPX = 0.88, SPZ = 1.2;

export class Army {
  readonly W: War; readonly C: Crowd; def: FieldDef | null = null; readonly bands: Band[] = []; readonly lanes: Lane[] = []; readonly men = new Map<Fighter, { b: Band; m: Man }>(); readonly rng = new Rng(3); names = new NamePool(); awakeMax = 40; private ax = 1; private az = 0; private tick = 0; private waking: { b: Band; m: Man; d: number }[] = []; /** dead on each side, all told */ readonly lost = [0, 0]; readonly start = [0, 0]; /** 0..1 heart of each host */ readonly heart = [1, 1]; won: number | null = null; /** both sides told to stay where they are */ halt = false; /** a story's battle: nobody wins it by himself, and there are always more of them */ endless = false; /** which way the story wants the line to go, and how much: + toward the city */ tide = 0; readonly named = new Map<number, Person>(); heroes: Fighter[] = []; ring: Ring | null = null; onVolley: ((side: number, secs: number, x: number, z: number) => void) | null = null; onRout: ((b: Band) => void) | null = null; onFlank: ((b: Band, foe: Band) => void) | null = null; /** a line has begun to bend */ onRally: ((b: Band) => void) | null = null; onWaver: ((b: Band) => void) | null = null; onOrder: ((b: Band, k: Order) => void) | null = null; /** which side takes its orders from the player in his own lane */ told = -1; private mind = 9; onFell: ((x: number, y: number, z: number, side: number) => void) | null = null; onPhase: ((l: Lane, p: Lane['phase']) => void) | null = null; /** lanes keep clashing without a pause */ relentless = false; lateSpawns = true; center = { x: 0, z: 0 };
  constructor(W: War, C: Crowd) { this.W = W; this.C = C; C.onLoose = null; W.missiles.onFall = (x, y, z, side) => this.arrowFell(x, y, z, side); }

  // ---- the field's own coordinates: s along the axis from ships to city, l across it
  at(s: number, l: number): [number, number] { const d = this.def!; return [d.x + this.ax * s - this.az * l, d.z + this.az * s + this.ax * l]; }
  along(x: number, z: number) { const d = this.def!; return (x - d.x) * this.ax + (z - d.z) * this.az; }
  across(x: number, z: number) { const d = this.def!; return -(x - d.x) * this.az + (z - d.z) * this.ax; }
  /** which way a side looks */ facing(side: number) { return Math.atan2(this.ax, this.az) + (side ? Math.PI : 0); }

  clear() { this.fresh.clear(); for (const f of [...this.men.keys()]) if (!f.player) this.W.remove(f); this.men.clear(); this.doomed.length = 0; this.C.clear(); this.C.runs.length = 0; this.bands.length = 0; this.lanes.length = 0; this.heroes = []; this.lost[0] = this.lost[1] = 0; this.heart[0] = this.heart[1] = 1; this.won = null; this.ring = null; this.def = null; this.halt = false; this.endless = false; this.tide = 0; this.named.clear(); this.relentless = false; this.pending.length = 0; this.brace = 0; }
  deploy(d: FieldDef) {
    this.clear(); this.def = d; this.ax = Math.sin(d.yaw); this.az = Math.cos(d.yaw); this.rng.s = (d.seed ?? 5) >>> 0; this.names = new NamePool(); const lw = d.width / d.lanes; for (let i = 0; i < d.lanes; i++) this.lanes.push({ l: (i - (d.lanes - 1) / 2) * lw, front: 0, phase: 'apart', t: 0, T: 0, press: 0 });
    for (const [side, defs] of [[0, d.a], [1, d.t]] as const) for (const b of defs) this.addBand(side, b); this.start[0] = this.sum(0); this.start[1] = this.sum(1);
  }
  private sum(side: number) { let n = 0; for (const b of this.bands) if (b.side === side) n += b.alive; return n; }
  addBand(side: number, o: BandDef, back = 0): Band {
    if (o.lane >= this.def!.lanes || o.lane < 0) o = { ...o, lane: Math.max(0, Math.min(o.lane, this.def!.lanes - 1)) }; /* a ford has only the one */ const d = this.def!, T = TROOPS[o.troop], bow = o.troop === 'cretan' || o.troop === 'lycian', lw = d.width / d.lanes, files = Math.max(3, Math.min(o.files ?? Math.floor((lw - 1.5) / SPX), o.n)), dir = side ? 1 : -1, first = !this.bands.some((q) => q.side === side && q.lane === o.lane && !q.bow && !o.reserve && q.state !== 'gone'), s = dir * (d.gap / 2 + (o.reserve ? 24 : bow ? 13 : first ? 0 : 9) + back) + (this.lanes[o.lane]?.front ?? 0);
    const b: Band = { id: this.bands.length, side, lane: o.lane, troop: o.troop, bow, files, cells: [], n0: o.n, alive: o.n, morale: 0.75 + 0.25 * (T.traits.nerve ?? 0.5), state: 'form', s, want: s, q: 0.6 + 0.8 * (T.traits.skill ?? 0.4) + 0.3 * ((T.traits.tough ?? 1) - 1), t: this.rng.next() * 2, shot: 3 + this.rng.next() * 4, depth: Math.ceil(o.n / files), dx: SPX, ord: null, spent: 0, waver: 0 }; this.bands.push(b); this.C.runs[b.id] = false; const yaw = this.facing(side), L = this.lanes[o.lane].l;
    for (let n = 0; n < o.n; n++) { const j = n % files, k = Math.floor(n / files), m: Man = { i: -1, f: null, j, k, jx: (this.rng.next() + this.rng.next() - 1) * (bow ? 0.85 : 0.56), jz: (this.rng.next() + this.rng.next() - 1) * (bow ? 1.4 : 0.95) + (bow ? 0 : 0.32 * Math.sin(j * 0.83 + b.id * 2.1) + 0.2 * Math.sin(j * 0.31 + b.id)) }, [x, z] = this.place(b, m, L); m.i = this.C.add(o.troop, side, x, z, yaw, b.id, n); if (m.i < 0) { b.alive--; b.cells.push(null); continue; } this.C.st[m.i] = DO.stand; b.cells.push(m); }
    return b;
  }
  /** No line of men is straight: it bows and sags, both sides alike, and each rank looks through the gaps of the one before. */
  place(b: Band, m: Man, l: number): [number, number] { const w = (b.files - 1) / 2, y = l + (m.j - w + (m.k & 1 ? 0.42 : 0) * (m.j < b.files - 1 ? 1 : 0)) * b.dx + m.jx, mel = b.state === 'melee', T = this.W.time, bow = 0.75 * Math.sin(y * 0.115 + 1.3) + 0.38 * Math.sin(y * 0.31 + 0.4) + 0.16 * Math.sin(y * 0.83) + (mel ? 0.85 * Math.sin(y * 0.47 + T * 0.21) + 0.5 * Math.sin(y * 1.13 - T * 0.33) : 0); /* where they fight, the seam wanders, and the men behind close up on the backs before them */ return this.at(b.s + bow + (b.side ? 1 : -1) * (m.k * SPZ * (mel ? 0.76 : 1) + m.jz), y); }
  /** Give a man a name and keep it. */
  person(side: number, troop: string, weapon?: string): Person { const T = TROOPS[troop], s: Side = side ? 'trojan' : 'achaean'; return makePerson(this.rng, s, T?.people ?? (side ? 'Trojan' : 'Argive'), { pool: this.names, weapon: weapon ? WORD[weapon] ?? weapon : undefined, daughter: T?.woman }); }

  /** A captain or hero who is always a thinking man. */
  champion(f: Fighter, lane = -1) { this.heroes.push(f); if (!f.brain && !f.player) new Brain(f); const b = this.bands.find((q) => q.side === f.side && q.lane === lane); if (b && f.brain) { f.brain.duty = 'march'; } }
  /** Fresh men from the rear. */
  reinforce(side: number, troop: string, n: number, lane: number) { return this.addBand(side, { troop, n, lane, reserve: true }, 26); }
  order(side: number, st: 'march' | 'charge' | 'hold' | 'rout') { for (const b of this.bands) if (b.side === side && b.state !== 'rout' && b.state !== 'gone') { if (st === 'rout') this.rout(b); else if (!b.bow || st === 'hold') { b.state = st; this.C.runs[b.id] = st === 'charge'; } } }

  update(dt: number) {
    const d = this.def, W = this.W, p = W.player; if (!d) return; this.tick++; this.arrows(dt); this.doom(dt);
    if (this.ring) this.ring.update(dt, this); for (const l of this.lanes) this.runLane(l, dt); for (const b of this.bands) this.runBand(b, dt);
    if (this.tick % 5 === 0) for (const b of this.bands) this.drill(b); if (p) { this.wakeNear(p); if (this.tick % 20 === 0) { this.sleepFar(p); this.letGo(p); } }
    if (this.tick % 30 === 0) { for (const s of [0, 1]) { let m = 0, n = 0; for (const b of this.bands) if (b.side === s && b.state !== 'rout' && b.state !== 'gone') { m += b.morale * b.alive; n += b.alive; } const h = n / Math.max(1, this.start[s]) * 0.55 + 0.45 * (n ? m / n : 0); this.heart[s] += (h - this.heart[s]) * 0.35; } if (this.endless && this.won === null) this.feed(); else if (this.won === null && !this.halt) { const lineless = [0, 1].map((s) => !this.bands.some((b) => b.side === s && !b.bow && b.state !== 'rout' && b.state !== 'gone')); if (lineless[0] !== lineless[1]) this.finish(lineless[0] ? 1 : 0); } }
    W.heat = Math.max(0, W.heat - dt * 0.12); if (this.won === null && !this.halt && (this.mind -= dt) <= 0) { this.mind = 5 + this.rng.next() * 6; this.think(); }
  }
  /** Tell the foremost band of a side in a lane what to do. */
  command(lane: number, side: number, k: Order, w = 1): Band | null {
    const b = this.lead(lane, side), L = this.lanes[lane]; if (!b || b.state === 'rout' || b.state === 'ring') return null; this.answer(b, L, k, w); b.ord = { k, t: k === 'wall' ? 22 : k === 'push' ? 9 : 7, w }; const dir = side ? -1 : 1;
    if (k === 'push') { if (L.phase === 'lull') { L.phase = 'clash'; L.t = 0; L.T = 18 + this.rng.next() * 10; b.state = 'melee'; const f = this.lead(lane, 1 - side); if (f) f.state = 'melee'; this.onPhase?.(L, 'clash'); } else if (b.state === 'march') { b.state = 'charge'; this.C.runs[b.id] = true; } }
    else if (k === 'back' && L.phase === 'clash') { L.phase = 'lull'; L.t = 0; L.T = 9 + this.rng.next() * 4; L.front -= dir * 3.2 * w; b.state = 'lull'; const f = this.lead(lane, 1 - side); if (f) { f.state = 'lull'; f.morale = Math.min(1.1, f.morale + 0.03); } this.onPhase?.(L, 'lull'); }
    this.onOrder?.(b, k); return b;
  }
  /** What an order is worth depends on what the other side has just been told to do. */
  onTurn: ((b: Band, foe: Band, how: 'broken' | 'overrun' | 'caught' | 'blown' | 'cracked' | 'spiked') => void) | null = null;
  private answer(b: Band, L: Lane, k: Order, w: number) {
    const foe = this.lead(b.lane, 1 - b.side); if (!foe || L.phase === 'apart') return; const o = foe.ord, dir = b.side ? -1 : 1, lose = (q: Band, m: number, men: number) => { q.morale -= m * w; for (let i = 0; i < men * w + this.rng.next() - 0.5; i++) this.fallOne(q); };
    if (k === 'wall' && o?.k === 'push' && o.t > 4.5) { foe.ord = null; foe.spent = 16; lose(foe, 0.10, 2); b.morale = Math.min(1.1, b.morale + 0.06); this.onTurn?.(b, foe, 'broken'); }
    else if (k === 'back' && o?.k === 'push') { foe.ord = null; foe.spent = 20; lose(foe, 0.06, 0); this.onTurn?.(b, foe, 'overrun'); }
    else if (k === 'push' && foe.waver > 0) { lose(foe, 0.12, 2); L.front += dir * 2.4 * w; this.onTurn?.(b, foe, 'cracked'); }
    else if (k === 'push' && o?.k === 'back') { lose(foe, 0.09, 2); L.front += dir * 2 * w; this.onTurn?.(b, foe, 'caught'); }
    else if (k === 'push' && foe.spent > 0) { lose(foe, 0.06, 1); L.front += dir * 1.4 * w; foe.spent = 0; this.onTurn?.(b, foe, 'blown'); }
    else if (k === 'push' && o?.k === 'wall') { lose(b, 0.06, 1); this.onTurn?.(b, foe, 'spiked'); }
  }
  /** how quick the captains against you are to answer what you shout: 0..1 */ wits = 0.3;
  /** The captains on both sides look at their own piece of the line and do what seems best to them. */
  private think() {
    for (let i = 0; i < this.lanes.length; i++) for (const s of [0, 1]) { const L = this.lanes[i], b = this.lead(i, s), f = this.lead(i, 1 - s); if (!b || !f || b.ord || L.phase === 'apart' || (this.told === s && this.W.player && this.laneAt(this.W.player.x, this.W.player.z) === i)) continue; const up = (s ? -1 : 1) * L.press, r = this.rng.next();
      if (f.ord?.k === 'push' && f.ord.t > 5 && r < this.wits * (s === this.told ? 0.4 : 1)) { this.command(i, s, b.morale > 0.45 ? 'wall' : 'back', 0.7); continue; } if (f.waver > 0 && b.spent <= 0 && r < this.wits * (s === this.told ? 0.4 : 1)) { this.command(i, s, 'push', 0.7); continue; }
      if (b.morale < 0.42 && L.phase === 'clash' && r < 0.45) this.command(i, s, 'back', 0.7); else if ((up < -0.12 || (this.brace > 0 && this.braceSide === s)) && r < 0.45) this.command(i, s, 'wall', 0.7); else if (up > 0.06 && b.spent <= 0 && b.morale > 0.5 && r < 0.4) this.command(i, s, 'push', 0.7); }
  }
  /** Fresh men from behind, wherever a line has worn thin. */
  private feed() { for (let i = 0; i < this.lanes.length; i++) for (const s of [0, 1]) { const l = this.bands.filter((b) => b.lane === i && b.side === s && !b.bow && b.state !== 'rout' && b.state !== 'gone'), n = l.reduce((m, b) => m + b.alive, 0); for (const b of l) b.morale = Math.max(b.morale, 0.34); let r = this.fresh.get(i * 2 + s); if (!r) { const o = l[0] ?? this.bands.find((b) => b.side === s && !b.bow); if (!o) continue; r = { troop: o.troop, n: Math.max(8, n), size: clamp(o.n0, 8, 30) }; this.fresh.set(i * 2 + s, r); } if (n < r.n * 0.5 && this.bands.filter((b) => b.state !== 'gone').length < 40) this.reinforce(s, r.troop, r.size, i); } }
  private fresh = new Map<number, { troop: string; n: number; size: number }>();
  finish(side: number) { if (this.won !== null) return; this.won = side; for (const b of this.bands) if (b.side !== side && b.state !== 'gone') this.rout(b); else if (b.side === side && b.state !== 'gone' && b.state !== 'rout') { b.state = 'cheer'; } for (const [f] of this.men) if (f.side === side) f.cheer = 5; W_cry(this.W.snd, this.center); this.W.heat = 1; }

  // ---- the line
  private runLane(L: Lane, dt: number) {
    const i = this.lanes.indexOf(L), line = [0, 1].map((s) => this.bands.filter((b) => b.lane === i && b.side === s && !b.bow && b.state !== 'rout' && b.state !== 'gone' && b.state !== 'wait').sort((a, b) => (s ? a.s - b.s : b.s - a.s))); L.t += dt; const A = line[0][0], T = line[1][0]; if (this.won !== null) return;
    if (L.phase === 'apart') {
      if (!A || !T) { const only = A ?? T; if (only && L.t > 6 && !this.halt && this.wheel(only)) return; if (only && !this.halt && (only.state === 'march' || only.state === 'charge' || only.state === 'melee')) { only.state = 'march'; only.want = (only.side ? -1 : 1) * 200; } return; }
      const gap = T.s - A.s; if (gap < 2.6 && (A.state !== 'hold' || T.state !== 'hold')) { L.phase = 'clash'; L.t = 0; L.T = 26 + this.rng.next() * 22; L.front = (A.s + T.s) / 2; A.state = T.state = 'melee'; this.onPhase?.(L, 'clash'); const [x, z] = this.at(L.front, L.l); this.W.snd?.play('clang', { x, y: 1.4, z, force: 1, size: 3, a: 'hide', b: 'bronze' }); this.W.snd?.play('block', { x, y: 1.4, z, force: 1, size: 3, b: 'hide' }); }
      else if (gap < 34 && A.state !== 'hold' && T.state !== 'hold' && A.state !== 'ring') { for (const b of [A, T]) if (b.state === 'march') { b.state = 'charge'; this.C.runs[b.id] = true; } } return;
    }
    if (!A || !T) { L.phase = 'apart'; L.t = 0; const q = A ?? T; if (q && this.wheel(q)) return; if (q) { q.state = 'march'; q.want = (q.side ? -1 : 1) * 200; } return; }
    const how = (b: Band) => (b.ord ? { wall: 1 + 0.25 * b.ord.w, push: 1 + 0.75 * b.ord.w, back: 0.9 }[b.ord.k] : b.spent > 0 ? 0.82 : 1);
    const str = [0, 1].map((s) => how(line[s][0]) * line[s].reduce((m, b, k) => m + Math.min(b.alive / b.files, 4) * b.files * b.q * (0.35 + 0.65 * b.morale) * (k ? 0.35 : 1), 0)), bal = (str[0] - str[1]) / Math.max(1, str[0] + str[1]); L.press = bal;
    if (L.phase === 'clash') {
      const locked = A.ord?.k === 'wall' && bal < 0 ? 1 - 0.7 * A.ord.w : T.ord?.k === 'wall' && bal > 0 ? 1 - 0.7 * T.ord.w : 1; L.front += (clamp(bal * 1.7, -1.1, 1.1) * locked + this.tide) * dt; A.s = L.front - 0.62; T.s = L.front + 0.62; A.state = T.state = 'melee'; for (const [w, l, k] of [[A, T, str[0] / Math.max(1, str[1])], [T, A, str[1] / Math.max(1, str[0])]] as const) { void w; const rate = 0.0085 * Math.min(A.files, T.files) * clamp(l.n0 / l.files / 2.4, 1, 2.6) * clamp(k, 0.5, 2) * (l.ord?.k === 'wall' ? 1 - 0.55 * l.ord.w : 1) * (w.ord?.k === 'push' ? 1 + 0.5 * w.ord.w : 1); if (this.rng.next() < rate * dt) this.fallOne(l); l.morale -= dt * 0.0009 * clamp(k, 0.5, 2.2) * (l.ord?.k === 'wall' ? 0.5 : w.ord?.k === 'push' ? 1.8 : 1); }
      const d = this.def!; if (Math.abs(L.front) > (d.deep ?? 70)) { const b = L.front > 0 ? T : A; b.morale -= dt * 0.12; }
      if (L.t > L.T && !this.relentless) { L.phase = 'lull'; L.t = 0; L.T = 7 + this.rng.next() * 8; A.state = T.state = 'lull'; this.onPhase?.(L, 'lull'); }
    } else { A.s += (L.front - 3.4 - A.s) * damp(0.9, dt); T.s += (L.front + 3.4 - T.s) * damp(0.9, dt); for (const b of [A, T]) b.morale = Math.min(1, b.morale + dt * (b.ord?.k === 'back' ? 0.03 : 0.017)); if (L.t > L.T && !this.halt && !(this.ring && !this.ring.over)) { L.phase = 'clash'; L.t = 0; L.T = 24 + this.rng.next() * 24; A.state = T.state = 'melee'; this.onPhase?.(L, 'clash'); } }
  }
  /** With nobody left in front of them, men turn on the nearest fight still going, and come into it from the side. */
  private wheel(b: Band): boolean {
    if (b.morale < 0.4 || b.state === 'ring') return false; for (const j of [b.lane - 1, b.lane + 1]) { const L = this.lanes[j], foe = L && this.lead(j, 1 - b.side), own = L && this.lead(j, b.side); if (!foe || !own || L.phase !== 'clash') continue;
      b.lane = j; b.state = 'march'; b.want = b.s; foe.morale -= 0.10; own.morale = Math.min(1.1, own.morale + 0.08); this.C.runs[b.id] = true; this.onFlank?.(b, foe); return true; } return false;
  }
  private runBand(b: Band, dt: number) {
    b.t += dt; const dir = b.side ? -1 : 1, C = this.C; if (b.state === 'gone') return;
    b.spent = Math.max(0, b.spent - dt); if (b.ord && (b.ord.t -= dt) <= 0) { if (b.ord.k === 'push') b.spent = 14; b.ord = null; }
    if (b.alive <= 0) { b.state = 'gone'; return; }
    if (b.state === 'rout') { b.s -= dir * 4.6 * dt; b.morale = Math.min(0.5, b.morale + dt * 0.02); if (b.t > 14) { for (const m of b.cells) if (m && m.i >= 0) { C.drop(m.i); m.i = -1; } for (let i = 0; i < b.cells.length; i++) if (b.cells[i] && !b.cells[i]!.f) b.cells[i] = null; if (!b.cells.some(Boolean)) b.state = 'gone'; } return; }
    // a line bends before it breaks, and everyone can see it
    if (b.morale < 0.27 && !this.endless && !b.bow) { if (!b.waver) this.onWaver?.(b); b.waver += dt; if (!b.rallied && b.waver > 3.5 && b.alive > b.n0 * 0.4 && !this.ring) { /* once, somebody turns them round */ b.rallied = true; if (this.rng.next() < 0.75) { b.waver = 0; b.morale = 0.52; b.ord = null; const L = this.lanes[b.lane]; if (L.phase === 'clash') { L.phase = 'lull'; L.t = 0; L.T = 8 + this.rng.next() * 5; L.front -= dir * 3; for (const s of [0, 1]) { const q = this.lead(b.lane, s); if (q) q.state = 'lull'; } this.onPhase?.(L, 'lull'); } this.onRally?.(b); } } } else if (b.morale > 0.36) b.waver = 0;
    if ((b.morale < (b.bow || b.waver > 10 ? 0.16 : -0.1) && !this.endless) || b.alive < b.n0 * 0.16) { this.rout(b); return; }
    if (this.halt || b.state === 'form' || b.state === 'hold' || b.state === 'wait' || b.state === 'ring' || b.state === 'cheer') return;
    const L = this.lanes[b.lane], foe = this.lead(b.lane, 1 - b.side), mate = this.lead(b.lane, b.side);
    if (b.bow) { const line = mate ? mate.s : L.front - dir * 6; b.want = line - dir * 11; b.s += clamp(b.want - b.s, -1.5 * dt, 1.5 * dt); b.state = Math.abs(b.want - b.s) < 4 ? 'shoot' : 'march'; this.volley(b, foe, dt); return; }
    if (b !== mate && mate) { b.want = mate.s - dir * (mate.depth * SPZ + 2.5); b.s += clamp(b.want - b.s, -1.7 * dt, 1.7 * dt); if (b.state !== 'march') b.state = 'march'; return; }
    if (b.state === 'march') { const to = foe ? foe.s : b.want; b.s += clamp(to - b.s, -2.05 * dt, 2.05 * dt); if (!foe && Math.abs(b.s) > (this.def!.deep ?? 70) + 26) this.finish(b.side); } else if (b.state === 'charge') { const to = foe ? foe.s : b.want; b.s += clamp(to - b.s, -4.3 * dt, 4.3 * dt); if (!foe) { b.state = 'march'; C.runs[b.id] = false; } }
  }
  /** Foremost fighting band of a side in a lane. */
  lead(lane: number, side: number): Band | null { let r: Band | null = null; for (const b of this.bands) { if (b.lane !== lane || b.side !== side || b.bow || b.state === 'rout' || b.state === 'gone' || b.state === 'wait') continue; if (!r || (side ? b.s < r.s : b.s > r.s)) r = b; } return r; }
  rout(b: Band) { if (b.state === 'rout' || b.state === 'gone') return; b.state = 'rout'; b.t = 0; this.C.runs[b.id] = true; this.onRout?.(b); for (const q of this.bands) if (q !== b && q.state !== 'rout' && Math.abs(q.lane - b.lane) <= 1) q.morale += q.side === b.side ? -0.022 : 0.02; for (const m of b.cells) if (m?.f && !m.f.hero && !m.f.player) { m.f.fear = 1.3; if (m.f.brain) { const [x, z] = this.at(b.s - (b.side ? -1 : 1) * 60, this.lanes[b.lane].l); m.f.brain.home = { x, z }; } } const [x, z] = this.at(b.s, this.lanes[b.lane].l); this.W.snd?.cry('fear', { pitch: 0.5, rough: 0.5, seed: b.id }, { x, y: 1.6, z, force: 1 }); }

  /** Tell every man where to stand and what to do there. */
  private drill(b: Band) {
    if (b.state === 'gone') return; const C = this.C, L = this.lanes[b.lane].l, yaw = this.facing(b.side), run = b.state === 'charge', flee = b.state === 'rout'; const st = this.brace > 0 && !run && b.state !== 'melee' && this.braceSide === b.side ? DO.brace : b.state === 'form' || b.state === 'wait' ? DO.stand : b.state === 'lull' || b.state === 'cheer' || b.state === 'ring' ? DO.cheer : b.state === 'shoot' ? DO.shoot : DO.go;
    for (let c = 0; c < b.cells.length; c++) {
      const m = b.cells[c]; if (!m) { this.stepUp(b, c); continue; } const [x, z] = this.place(b, m, L);
      if (m.f) { this.duty(b, m, m.f, x, z, yaw, run); continue; } if (m.i < 0 || C.st[m.i] >= DO.dying) continue; const i = m.i; C.rank[i] = b.bow ? 0 : Math.min(9, m.k);
      if (flee) { C.gx[i] = x + Math.sin(i * 7.7) * 9 - (b.side ? -1 : 1) * this.ax * 26; C.gz[i] = z + Math.cos(i * 5.1) * 9 - (b.side ? -1 : 1) * this.az * 26; C.st[i] = DO.flee; continue; }
      const mel = b.state === 'melee'; /* the line heaves: stretches of it lean in together and are pushed back, and single men dart out and in */ const T = this.W.time, dir = b.side ? -1 : 1, sg = mel ? 0.42 * Math.sin(m.j * 0.42 + T * 0.55 + b.id) + (m.k === 0 ? 0.55 * Math.max(0, Math.sin(T * 0.9 + i * 2.4) - 0.55) / 0.45 : 0) : 0, sd = mel && m.k === 0 ? Math.sin(T * 0.7 + i) * 0.2 : 0; C.gx[i] = x + this.ax * dir * sg - this.az * sd; C.gz[i] = z + this.az * dir * sg + this.ax * sd; C.gyaw[i] = yaw + (mel ? Math.sin(i * 3.1) * 0.42 : Math.sin(i * 3.1) * (b.state === 'form' || b.state === 'rout' || !C.v[i] || C.v[i] < 0.3 ? 0.34 : 0.08)); C.st[i] = mel ? (m.k === 0 || (m.k === 1 && i % 5 < 3) /* the second rank strikes over the first */ ? DO.melee : DO.go) : st;
    }
  }
  /** The man behind takes the place of the man who fell. */
  private stepUp(b: Band, c: number) { const n = c + b.files; if (n < b.cells.length) { const m = b.cells[n]; if (m) { b.cells[c] = m; b.cells[n] = null; m.k = Math.floor(c / b.files); m.j = c % b.files; } } }
  private duty(b: Band, m: Man, f: Fighter, x: number, z: number, yaw: number, run: boolean) {
    const B = f.brain; if (!B || f.player || f.hero) return; if (this.ring && !this.ring.over && this.ring.holds(f)) return; if (B.duty === 'flee') return; if (b.state === 'rout') { f.fear = Math.max(f.fear, 1.1); return; } const g = (B.goal ??= { x, z, r: 0.7 }); g.x = x; g.z = z; g.yaw = yaw; g.run = run;
    B.wall = b.ord?.k === 'wall' ? b.ord.w : 0; B.push = b.ord?.k === 'push' ? b.ord.w : 0; switch (b.state) { case 'melee': B.duty = B.wall ? 'hold' : 'fight'; B.leash = B.wall ? 2.6 : 10; g.r = B.wall ? 0.5 : 1.2; break; case 'lull': case 'hold': case 'cheer': B.duty = b.state === 'cheer' ? 'ring' : 'hold'; B.leash = 6; g.r = 0.6; break; case 'form': case 'wait': B.duty = 'hold'; B.leash = 5; g.r = 0.5; break; case 'ring': B.duty = 'ring'; g.r = 0.5; break; case 'shoot': B.duty = 'shoot'; B.leash = 1e9; g.r = 1.5; break; default: B.duty = 'march'; B.leash = 14; g.r = 0.7; } if (f.a.wdef.guard === 'bow' && b.state !== 'form') B.duty = 'shoot'; /* until something happens they stand as they like, all but a few; and nobody levels a spear at the back of the man before him */ const idle = b.state === 'form' || b.state === 'wait'; B.easy = idle ? f.id % 9 > 1 || m.k > 0 : m.k > 1 && (b.state === 'hold' || b.state === 'lull') && f.id % 3 > 0; if (m.k > 0 && !f.target && b.state !== 'melee' && f.s === ST.free) f.a.c.style = 2;
  }
  private fallOne(b: Band) { for (let t = 0; t < 6; t++) { const j = this.rng.int(0, b.files - 1); for (let k = 0; k < 3; k++) { const c = k * b.files + j, m = b.cells[c]; if (!m) continue; if (m.f) break; this.slay(b, c, m); return; } } }
  /** Nobody falls over by himself: the nearest man across from him steps in and strikes, and then he goes down. */
  private slay(b: Band, c: number, m: Man) {
    const C = this.C, L = this.lanes[b.lane], foe = this.lead(b.lane, 1 - b.side); let best = -1, bd = 3.4; if (foe && L.phase === 'clash') for (let q = 0; q < Math.min(foe.cells.length, foe.files * 2); q++) { const o = foe.cells[q]; if (!o || o.i < 0 || C.st[o.i] >= DO.dying) continue; const d = Math.hypot(C.x[o.i] - C.x[m.i], C.z[o.i] - C.z[m.i]); if (d < bd) { bd = d; best = o.i; } }
    if (best < 0) { this.crowdDies(b, c); return; } C.strike(best, C.x[m.i], C.z[m.i]); this.doomed.push({ b, m, t: 0.36 });
  }
  private doomed: { b: Band; m: Man; t: number }[] = [];
  private doom(dt: number) { for (let k = this.doomed.length - 1; k >= 0; k--) { const d = this.doomed[k]; if ((d.t -= dt) > 0) continue; this.doomed.splice(k, 1); const c = d.b.cells.indexOf(d.m); if (c >= 0) this.crowdDies(d.b, c); } }
  private crowdDies(b: Band, c: number) { const m = b.cells[c]; if (!m || m.i < 0) return; const C = this.C, i = m.i; C.fell(i); C.band[i] = -1; b.cells[c] = null; b.alive--; this.lost[b.side]++; b.morale -= 0.22 / b.n0; this.onFell?.(C.x[i], C.y[i], C.z[i], b.side); }

  // ---- arrows by the hundred
  private brace = 0; private braceSide = 0;
  private volley(b: Band, foe: Band | null, dt: number) {
    if (b.state !== 'shoot' || (this.ring && !this.ring.over)) return; b.shot -= dt; if (b.shot > 0) return; const T = this.target(b, foe); if (!T) { b.shot = 1; return; } b.shot = 6.5 + this.rng.next() * 4; const L = this.lanes[b.lane].l, up = 1.6; let n = 0; const n1 = Math.min(b.alive, 34), [mx, mz] = this.at(b.s, L), D = Math.hypot(T.x - mx, T.z - mz), /* at a short mark they draw less, sooner than shoot straight up */ v = Math.min(44, Math.max(25, Math.sqrt(10.6 * D) * 1.04)), aim = Missiles.solve(T.x - mx, 0, T.z - mz, v, D < 90), fly = aim ? D / Math.max(4, v * Math.hypot(aim[0], aim[2])) : 3;
    for (const m of b.cells) { if (!m || n >= n1) continue; const x = m.f ? m.f.x : this.C.x[m.i], z = m.f ? m.f.z : this.C.z[m.i], y = (m.f ? m.f.y : this.C.y[m.i]) + up, tx = T.x + (this.rng.next() + this.rng.next() - 1) * T.r, tz = T.z + (this.rng.next() + this.rng.next() - 1) * T.r, g = Missiles.solve(tx - x, -up, tz - z, v, D < 90); if (!g || m.f) continue; const s = this.W.missiles.shoot('arrow', x, y, z, g[0] * v, g[1] * v, g[2] * v, null, b.side, -1, 1, true); s.t = -this.rng.next() * 0.0; n++; } if (!n) return;
    const [bx, bz] = [mx, mz]; for (let i = 0; i < 3; i++) this.W.snd?.play('bow_loose', { x: bx + i, y: 1.5, z: bz, force: 1, size: 3 }); this.pending.push({ t: fly, side: b.side, x: T.x, z: T.z, r: T.r }); this.onVolley?.(b.side, fly, T.x, T.z);
  }
  private pending: { t: number; side: number; x: number; z: number; r: number }[] = [];
  private arrows(dt: number) { this.brace = Math.max(0, this.brace - dt); for (let i = this.pending.length - 1; i >= 0; i--) { const v = this.pending[i]; v.t -= dt; if (v.t < 1.3 && this.brace <= 0.2) { this.brace = 1.8; this.braceSide = 1 - v.side; for (const f of this.W.men) if (f.brain && f.side !== v.side && f.a.shield && Math.hypot(f.x - v.x, f.z - v.z) < v.r + 4 && !f.target) { f.brain.duck = 1.6; } } if (v.t < -0.6) this.pending.splice(i, 1); } }
  private target(b: Band, foe: Band | null): { x: number; z: number; r: number } | null { const p = this.W.player; if (p && p.side !== b.side && p.alive && this.rng.chance(0.45) && Math.abs(this.across(p.x, p.z) - this.lanes[b.lane].l) < 40) return { x: p.x + this.rng.range(-3, 3), z: p.z + this.rng.range(-3, 3), r: 7 }; const c = this.bands.filter((q) => q.side !== b.side && q.state !== 'gone' && q.state !== 'rout' && Math.abs(q.lane - b.lane) < 2 && Math.abs(q.s - b.s) > 16); const q = c.length ? this.rng.pick(c) : foe; if (!q) return null; const [x, z] = this.at(q.s + (q.side ? 1 : -1) * (2 + q.depth * 0.5), this.lanes[q.lane].l + this.rng.range(-0.4, 0.4) * q.files); return { x, z, r: 8 }; }
  private arrowFell(x: number, y: number, z: number, side: number) { void y; if (!this.rng.chance(0.30)) return; const C = this.C; for (const b of this.bands) { if (b.side === side || b.state === 'gone' || Math.abs(this.along(x, z) - b.s) > 14) continue; for (let c = 0; c < b.cells.length; c++) { const m = b.cells[c]; if (!m || m.i < 0) continue; const dx = C.x[m.i] - x, dz = C.z[m.i] - z; if (dx * dx + dz * dz < 0.36) { if (this.rng.chance(this.brace > 0 && this.braceSide === b.side ? 0.18 : 0.5)) this.crowdDies(b, c); return; } } } }

  // ---- from the crowd and back to it
  private wakeNear(p: Fighter) {
    const C = this.C, R = 19, near = 8, list = this.waking; list.length = 0; const n = this.men.size; for (const b of this.bands) { if (b.state === 'gone') continue; const L = this.lanes[b.lane].l, w = b.files * 0.5 + R + 3, ps = this.along(p.x, p.z), pl = this.across(p.x, p.z); if (b.state !== 'rout' && (Math.abs(pl - L) > w || Math.abs(ps - b.s) > b.depth * SPZ + R + 4)) continue; for (const m of b.cells) { if (!m || m.i < 0 || C.st[m.i] >= DO.dying) continue; const d = Math.hypot(C.x[m.i] - p.x, C.z[m.i] - p.z); if (d < R) list.push({ b, m, d: d - (b.side !== p.side ? 2.5 : 0) }); } }
    if (!list.length) return; list.sort((a, b) => a.d - b.d); let k = 0; for (const c of list) { if (k >= 2 || (n + k >= this.awakeMax && c.d > near) || n + k > this.awakeMax + 14) break; if (this.wake(c.b, c.m)) k++; else break; }
  }
  /** how many more of them than usual have been at it for years */ old = 0;
  wake(b: Band, m: Man): Fighter | null { const i = m.i, f = this.C.wake(i, this.W, (side, troop, tag) => (tag >= 0 && this.named.get(tag)) || this.person(side, troop, undefined)); if (!f) return null; f.who.weapon = WORD[f.a.weapon ?? 'fist'] ?? f.who.weapon; f.fear = (1 - b.morale) * 0.35; new Brain(f); if (this.W.player && this.W.player.side !== b.side && this.rng.next() < ({ soldier: 0.05, veteran: 0.12, hero: 0.20, gods: 0.26 } as Record<string, number>)[this.W.diff.id] + this.old) f.harden(); m.f = f; m.i = -1; this.C.drop(i); this.men.set(f, { b, m }); const [x, z] = this.place(b, m, this.lanes[b.lane].l); this.duty(b, m, f, x, z, this.facing(b.side), b.state === 'charge'); return f; }
  /** Those who have run as far as they can are let go, as soon as nobody is looking. */
  private letGo(p: Fighter) { for (const [f, { b, m }] of this.men) if (f.brain?.spent && f.brain.duty === 'flee' && !f.held && !f.keep && f.s === ST.free && (f.dist(p) > 34 || (f.dist(p) > 9 && !this.W.seen(f)))) { const c = b.cells.indexOf(m); if (c >= 0) b.cells[c] = null; this.men.delete(f); this.W.remove(f); } }
  private sleepFar(p: Fighter) { for (const [f, { b, m }] of this.men) { if (f.player || f.hero || f.keep || f.s !== ST.free || f.held || f.target === p || this.ring?.holds(f)) continue; const d = f.dist(p); if (d < (this.men.size > this.awakeMax ? 19 : 25) || f.a.stuck.length > 3) continue; if (f.a.weapon !== f.a.kit.weapon || !!f.a.shield !== !!f.a.kit.shield) { if (d < 60) continue; } const i = this.C.sleep(f, b.id, 0); if (i < 0) continue; m.f = null; m.i = i; this.men.delete(f); this.W.remove(f); if (b.state === 'gone') { this.C.drop(i); m.i = -1; } } }
  /** Someone real has died. Call from the war's `killed`. */
  killed(f: Fighter, h: Hurt | null, by: Fighter | null) { if (!this.def) return;
    void h; const e = this.men.get(f); this.lost[f.side]++; const lane = e ? e.b.lane : this.laneAt(f.x, f.z); if (e) { const c = e.b.cells.indexOf(e.m); if (c >= 0) e.b.cells[c] = null; e.b.alive--; e.b.morale -= 0.28 / e.b.n0; this.men.delete(f); } const i = this.heroes.indexOf(f); if (i >= 0) this.heroes.splice(i, 1); const big = f.hero ? 0.22 : i >= 0 ? 0.09 : 0, hot = by?.player ? 0.012 + 0.002 * Math.min(by.kills, 12) : 0.004; if (by?.player && this.lanes[lane]?.phase === 'clash') this.lanes[lane].front += (f.side ? 1 : -1) * 0.45;
    for (const b of this.bands) { const near = Math.abs(b.lane - lane), k = near === 0 ? 1 : near === 1 ? 0.4 : 0.15; b.morale = clamp(b.morale + (b.side === f.side ? -1 : 0.5) * (hot + big) * k, 0, 1.15); } for (const m of this.W.men) if (m.side === f.side && m !== f && !m.player && !m.hero && m.dist(f) < 9) m.fear = Math.min(1.2, m.fear + (0.05 + (h && h.severed >= 0 ? 0.10 : 0) + (by?.player ? 0.05 : 0) + big * 1.6) * (1.25 - m.tr.nerve)); else if (m.side !== f.side && m.dist(f) < 9) m.fear = Math.max(0, m.fear - 0.05 - big * 0.6); this.W.heat = Math.min(1, this.W.heat + 0.08 + big);
    if (this.ring && !this.ring.over && (this.ring.a === f || this.ring.b === f)) this.ring.end(this, f);
  }
  laneAt(x: number, z: number) { let b = 0, bd = 1e9; const l = this.across(x, z); this.lanes.forEach((q, i) => { const d = Math.abs(q.l - l); if (d < bd) { bd = d; b = i; } }); return b; }
  /** Is this a place where men are fighting? 0..1 */
  fury(x: number, z: number) { let k = 0; for (const L of this.lanes) if (L.phase === 'clash') { const [a, b] = this.at(L.front, L.l); k = Math.max(k, sat(1.2 - Math.hypot(a - x, b - z) / 60)); } return k; }
  /** For the ears: where the masses are and what mood they are in. */
  hosts() { const o: { x: number; z: number; n: number; fury: number; fear: number; cheer: number }[] = []; for (const L of this.lanes) { const i = this.lanes.indexOf(L), a = this.lead(i, 0), t = this.lead(i, 1), n = (a?.alive ?? 0) + (t?.alive ?? 0); if (!n) continue; const [x, z] = this.at(L.phase === 'apart' ? ((a?.s ?? 0) + (t?.s ?? 0)) / 2 : L.front, L.l); o.push({ x, z, n, fury: L.phase === 'clash' ? 1 : L.phase === 'lull' ? 0.2 : a?.state === 'charge' ? 0.6 : 0.12, fear: 0, cheer: this.ring && !this.ring.over ? 0.5 + 0.5 * this.W.heat : L.phase === 'lull' ? 0.45 : this.won !== null ? 1 : 0.1 }); } return o; }

  /** Everything stops for two people. */
  challenge(a: Fighter, b: Fighter, r = 6.2): Ring { this.ring = new Ring(a, b, r, this); return this.ring; }
}
const W_cry = (s: AudioApi | null, c: { x: number; z: number }) => { for (let i = 0; i < 4; i++) s?.cry('cheer', { pitch: 0.3 + i * 0.12, rough: 0.5, seed: i }, { x: c.x + i * 4 - 8, y: 1.6, z: c.z, force: 1 }); };

/** Both armies stop fighting to watch: friends behind you, enemies behind him, and a floor of trodden earth between. */
export class Ring {
  readonly a: Fighter; readonly b: Fighter; x: number; z: number; r: number; over = false; loser: Fighter | null = null; t = 0; private places = new Map<Fighter, number>(); /** what each onlooker was about before, to go back to */ private before = new Map<Fighter, { duty: Brain['duty']; goal: Brain['goal'] }>(); /** seconds the player has been outside */ out = 0; private from: [number, number] | null = null; onEnd: ((loser: Fighter | null) => void) | null = null;
  constructor(a: Fighter, b: Fighter, r: number, A: Army) { this.a = a; this.b = b; this.r = r; this.x = (a.x + b.x) / 2; this.z = (a.z + b.z) / 2; for (const f of [a, b]) if (f.brain) { f.brain.duty = 'duel'; f.brain.only = f === a ? b : a; f.brain.leash = 1e9; f.brain.stunned = 0; f.brain.aware = true; f.fear = 0; } a.target = b; b.target = a; for (const L of A.lanes) { const [x, z] = A.def ? A.at(L.front, L.l) : [0, 0]; if (Math.hypot(x - this.x, z - this.z) < 40 && L.phase === 'clash') { L.phase = 'lull'; L.t = 0; L.T = 99999; for (const s of [0, 1]) { const q = A.lead(A.lanes.indexOf(L), s); if (q) q.state = 'lull'; } } } }
  /** His place in the ring: a goal of his own, never the one he came with, which may belong to somebody he follows. */
  private stand(f: Fighter) { const B = f.brain!; if (!this.before.has(f)) { this.before.set(f, { duty: B.duty, goal: B.goal }); B.goal = { x: 0, z: 0, r: 0.5 }; } return (B.goal ??= { x: 0, z: 0, r: 0.5 }); }
  holds(f: Fighter) { return f === this.a || f === this.b || this.places.has(f); }
  update(dt: number, A: Army) {
    this.t += dt; const W = A.W; if (!this.over) { /* the ground they've cleared goes with the two of them; whoever's standing in the way of it gives back */ const x = (this.a.x + this.b.x) / 2, z = (this.a.z + this.b.z) / 2, d = Math.hypot(x - this.x, z - this.z); this.from ??= [this.x, this.z]; if (d > 1) { const k = Math.min(1, dt * Math.min(2.2, d - 1) / d), nx = this.x + (x - this.x) * k, nz = this.z + (z - this.z) * k; if (Math.hypot(nx - this.from[0], nz - this.from[1]) < 9) { this.x = nx; this.z = nz; } } for (const f of [this.a, this.b]) if (f.brain?.mid) { f.brain.mid.x = this.x; f.brain.mid.z = this.z; } } if (this.over) { if (this.t > 5) { A.ring = null; for (const L of A.lanes) if (L.phase === 'lull') { L.t = 0; L.T = 2 + A.rng.next() * 3; } for (const f of this.places.keys()) if (f.brain && !f.gone && f.alive) { const w = this.before.get(f); f.brain.duty = w && w.duty !== 'ring' ? w.duty : 'fight'; f.brain.goal = w?.goal ?? null; f.brain.idleOff(); } } return; }
    W.heat = Math.max(W.heat, 0.35); const yawA = Math.atan2(this.a.x - this.b.x, this.a.z - this.b.z); for (const f of W.men) { if (f === this.a || f === this.b || !f.brain || f.brain.duty === 'flee' || f.brain.duty === 'duel') continue; if (Math.hypot(f.x - this.x, f.z - this.z) > 24) { this.places.delete(f); continue; } let p = this.places.get(f); if (p === undefined) { p = Math.atan2(f.x - this.x, f.z - this.z); const c = f.side === this.a.side ? yawA : yawA + Math.PI; p = c + clamp(wrapAngle(p - c), -1.35, 1.35); this.places.set(f, p); }
      const r = this.r + 0.9 + (f.id % 3) * 1.15 + (f.a.wdef.guard === 'spear' ? 0.3 : 0), g = this.stand(f); g.x = this.x + Math.sin(p) * r; g.z = this.z + Math.cos(p) * r; g.yaw = Math.atan2(this.x - g.x, this.z - g.z); g.r = 0.5; f.brain.duty = 'ring'; f.target = null; for (const [o, q] of this.places) if (o !== f && Math.abs(wrapAngle(q - p)) < 0.13 && o.id % 3 === f.id % 3) { this.places.set(f, p + (wrapAngle(p - q) >= 0 ? 0.05 : -0.05)); break; } }
    for (const f of [this.a, this.b]) { const d = Math.hypot(f.x - this.x, f.z - this.z); if (d > this.r - 0.3 && !f.held && f.s < ST.down) { const k = (d - this.r + 0.3) * 3; if (f.brain) { f.kx -= ((f.x - this.x) / d) * k * dt * 4; f.kz -= ((f.z - this.z) / d) * k * dt * 4; } } if (f.player) { if (d > this.r + 2.6) this.out += dt; else this.out = 0; } }
  }
  end(A: Army, loser: Fighter | null) { if (this.over) return; this.over = true; this.loser = loser; this.t = 0; A.W.heat = 1; for (const f of [this.a, this.b]) if (f.brain && f.alive) { f.brain.only = null; f.brain.duty = 'hold'; } if (loser) { for (const m of A.W.men) if (m.side !== loser.side) m.cheer = 4; W_cry(A.W.snd, this); } this.onEnd?.(loser); }
}
void lerp; void muster;
