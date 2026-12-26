// Steel among people who haven’t got any: who runs and who doesn’t, what each has on him, who saw it, and the watch. Nothing here needs a screen, or cares whose city it is.
import type { Rng } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import { CARRIES, type Find, FINDS } from './lore/crime.ts';

// ---------------------------------------------------------------- what each of them does
export interface Kind { kid?: boolean; role?: string | null; guard?: boolean; old?: boolean; woman?: boolean }
export type Temper = 'gone' | 'flee' | 'freeze' | 'beg' | 'fight' | 'watch';
/** How likely it is that somebody of this trade stands his ground. */
const BOLD: Partial<Record<string, number>> = { smith: 0.85, wrestler: 0.9, veteran: 0.8, cook: 0.6, shipwright: 0.65, armourer: 0.75, digger: 0.5, horse_tamer: 0.45, groom: 0.25, fishwife: 0.3, widow: 0.25 };
/** Too proud, too old or too tired to run. */ const STILL = /king|seer|priestess|captive|cassandra|beggar|old_man_wall|helen/;
/** what is nearest to his hand; null is his hands */
const TOOL: Partial<Record<string, string | null>> = { smith: 'mace', armourer: 'xiphos', shipwright: 'axe', wrestler: null, veteran: 'xiphos', cook: 'dagger', digger: 'shaft', horse_tamer: 'shaft', groom: 'shaft', fishwife: 'dagger', widow: 'dagger' };
/** Soldiers of the watch, by what they stand there as. */ export const WATCHMEN = /^(gate_guard|wall_guard|sentry|ally_lycian|ally_thracian)$/;
/** The youngest of the recruits is counted with the children. */ export const isChild = (k: Kind) => !!k.kid || k.role === 'recruit';
/** `roll` is 0..1, and the only chance there is in it. */
export function temperOf(k: Kind, roll: number): Temper {
  if (isChild(k)) return 'gone'; if (k.guard || (k.role && WATCHMEN.test(k.role))) return 'watch'; const b = (k.role && BOLD[k.role]) || (k.old ? 0.03 : k.woman ? 0.04 : 0.09); if (roll < b) return 'fight'; const u = (roll - b) / (1 - b);
  if (k.role && STILL.test(k.role)) return u < 0.75 ? 'freeze' : 'beg'; if (k.old) return u < 0.35 ? 'flee' : u < 0.72 ? 'freeze' : 'beg'; return u < 0.70 ? 'flee' : u < 0.87 ? 'freeze' : 'beg';
}
export function toolOf(k: Kind, r: Rng): string | null { const t = k.role ? TOOL[k.role] : undefined; return t !== undefined ? t : r.pick(['club', 'club', 'rock', 'dagger', 'shaft']); }
export function findOn(k: Kind, r: Rng): Find { const l = (k.role && CARRIES[k.role]) || (r.chance(0.18) ? ['nothing'] as const : k.woman ? ['purse', 'ring', 'bread', 'linen', 'charm'] as const : k.old ? ['ring', 'charm', 'bread', 'wine'] as const : ['purse', 'bread', 'wine', 'charm', 'ring'] as const), id = r.pick(l as readonly Find['id'][]); return { id, say: r.pick(FINDS[id]) }; }

// ---------------------------------------------------------------- who saw it
/** Everyone who could swear to it: near enough to hear, or far off with his face that way and nothing in between. */
export function witnesses(W: War, by: Fighter, people: Iterable<Fighter>, range = 24): Fighter[] {
  const o: Fighter[] = [], far = range * Math.max(0.5, Math.min(1, W.light)); for (const f of people) { if (f === by || !f.alive || f.gone || f.out || f.safe > 1e6) continue; const d = f.dist(by); if (d > far || Math.abs(f.y - by.y) > 7 || (f.brain?.act === 'sleep' && d > 4) || (d > 5 && f.facing(by) > 1.75) || !W.sees(f, by)) continue; o.push(f); } return o;
}

// ---------------------------------------------------------------- the watch
export type Grade = 'steel' | 'harm' | 'blood';
const RANK: Record<Grade, number> = { steel: 1, harm: 2, blood: 3 };
export type End = 'up' | 'yield' | 'lost' | 'away';
export type Cry = 'coming' | 'order' | 'plain' | 'charge' | 'look' | 'lost' | 'up' | 'known';
/** What the watch needs of the place it keeps. */
export interface Post { /** somewhere they could come from: walkable, near, and not looked at */ from(x: number, z: number, n: number): { x: number; z: number } | null; /** a soldier with his arms */ man(x: number, z: number, yaw: number, captain: boolean): Fighter | null; /** beyond this nobody follows */ beyond(f: Fighter): boolean; say(what: Cry, f: Fighter | null): void; /** they have done with it, and go back to where they came from */ stood(l: Fighter[], how: End): void }
/** men in each wave, and seconds from one to the next */ export const WAVES = [2, 3, 4, 6, 6] as const; const GAP = [26, 24, 22, 20, 18] as const;
/** how many may be on their feet at once */ const MOST = 8;
export class Watch {
  state: 'quiet' | 'told' | 'order' | 'fight' | 'search' = 'quiet'; /** the worst they have heard */ grade: Grade = 'steel'; /** somebody has told them whose face it was */ known = false; wave = 0; men: Fighter[] = []; /** how it ended, last time */ end: End | null = null;
  /** word on its way, and in whose mouth */ readonly words: { f: Fighter; t: number; grade: Grade; known: boolean; x: number; z: number }[] = []; readonly last = { x: 0, z: 0 }; /** seconds since any of them saw him */ unseen = 0; private t = 0; private next = 0; private eyes = 0; private readonly W: War; private readonly post: Post; private readonly r: Rng; private closed = 0; private spots = new Map<Fighter, { x: number; z: number; t: number }>(); private who: Fighter | null = null; private near = false;
  constructor(W: War, post: Post, r: Rng) { this.W = W; this.post = post; this.r = r; }
  get busy() { return this.state !== 'quiet'; }
  /** They mean to have him, with or without a word first. */ get hot() { return this.state === 'order' || this.state === 'fight'; }
  /** Whoever saw it has to get away with it first. Stop him, and nobody hears. */
  tell(f: Fighter, grade: Grade, known: boolean, secs: number) { const q = this.words.find((w) => w.f === f); if (q) { if (RANK[grade] > RANK[q.grade]) { q.grade = grade; q.t = Math.min(q.t, secs); } q.known ||= known; q.x = f.x; q.z = f.z; return; } this.words.push({ f, t: secs, grade, known, x: f.x, z: f.z }); }
  /** The word has got there. */
  alarm(grade: Grade, known: boolean, x: number, z: number) {
    if (RANK[grade] > RANK[this.grade] || !this.busy) this.grade = grade; this.known ||= known; this.end = null; if (!this.busy) { this.last.x = x; this.last.z = z; this.state = 'told'; this.t = 0; this.unseen = 0; this.wave = 0; this.next = 0; } else if (this.state === 'told' || this.state === 'search') { this.last.x = x; this.last.z = z; this.unseen = 0; }
  }
  /** One of them who was standing here already. */
  join(f: Fighter) { if (this.men.includes(f)) return; this.men.push(f); f.floor = 0; if (f.brain) { f.brain.act = ''; f.brain.goal = null; } f.a.c.act = ''; this.lead(f); }
  /** He has struck at one of them, or at somebody else in front of them. */
  provoked() { if (this.state === 'order') this.charge(); }
  /** He has put it down, and goes with them. */
  yielded() { this.close('yield'); }
  private lead(f: Fighter) { const B = f.brain; if (B) { B.duty = 'still'; B.aware = false; B.will = (dt) => this.drill(f, dt); } }
  private charge() { this.state = 'fight'; this.t = 0; this.unseen = 0; this.next = GAP[0]; this.post.say('charge', this.men.find((m) => m.up) ?? null); for (const f of this.men) this.loose(f); }
  private loose(f: Fighter) { const B = f.brain; if (!B || f.yielded) return; B.will = null; B.aware = true; B.duty = 'fight'; B.only = this.who; f.a.c.act = ''; }
  private close(how: End) { const l = this.men.filter((f) => f.alive && !f.gone); for (const f of l) if (f.brain) { f.brain.will = null; f.brain.only = null; f.brain.duty = 'still'; f.brain.aware = false; f.target = null; f.i.guard = false; } this.men = []; this.words.length = 0; this.state = 'quiet'; this.end = how; this.grade = 'steel'; this.spots.clear(); if (how === 'yield') this.known = false; this.post.say(how === 'up' ? 'up' : 'lost', how === 'up' || how === 'lost' ? l[0] ?? null : null); this.post.stood(l, how); }
  private muster() { const n = Math.min(WAVES[Math.min(this.wave, WAVES.length - 1)], MOST - this.men.length); for (let i = 0; i < n; i++) { const q = this.post.from(this.last.x, this.last.z, this.wave); if (!q) return; const a = this.r.next() * 6.28, x = q.x + Math.sin(a) * 1.1 * i * 0.5, z = q.z + Math.cos(a) * 1.1 * i * 0.5, f = this.post.man(x, z, Math.atan2(this.last.x - x, this.last.z - z), i === 0); if (!f) break; this.men.push(f); f.floor = 0; if (this.state === 'fight') this.loose(f); else this.lead(f); } this.wave++; this.post.say('coming', null); }
  /** Until it comes to blows: run up, stand round him, and wait to see. Or look for him, two by two. */
  private drill(f: Fighter, dt: number) {
    const B = f.brain!, W = this.W, p = this.who, i = f.i; f.target = null; i.guard = false; if (this.state === 'order' && p) {
      const n = this.men.length || 1, k = this.men.indexOf(f), a = (k / n) * 6.283 + 0.6, r = 3.5, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, d = f.dist(p), e = Math.hypot(x - f.x, z - f.z); if (d < 9) i.guard = true; if (f.a.c.act) f.a.c.act = ''; if (d > 5.5 || e > 1.1) { i.sprint = d > 9; B.steer(W, x, z, d > 6 ? 1 : 0.5, d > 6); if (d < 2.4) { i.mx = (f.x - p.x) / d; i.mz = (f.z - p.z) / d; } } if (d <= 6) i.yaw = Math.atan2(p.x - f.x, p.z - f.z); return;
    }
    let q = this.spots.get(f); if (!q || (q.t -= dt) <= 0) { const wide = this.state === 'search' ? 5 + Math.min(16, this.t * 0.5) : 1.5, a = this.r.next() * 6.283; q = { x: this.last.x + Math.sin(a) * wide * this.r.next(), z: this.last.z + Math.cos(a) * wide * this.r.next(), t: this.state === 'search' ? 5 + this.r.next() * 4 : 9 }; this.spots.set(f, q); }
    const d = Math.hypot(q.x - f.x, q.z - f.z); if (d > 1.3) { if (f.a.c.act) f.a.c.act = ''; i.sprint = this.state === 'told' && d > 6; B.steer(W, q.x, q.z, this.state === 'told' ? 1 : 0.55); } else if (f.a.c.act !== 'look') { f.a.c.act = 'look'; f.a.c.actT = 0; }
  }
  /** Can any of them see him now? */
  private sight(p: Fighter) { for (const f of this.men) { if (!f.up) continue; const d = f.dist(p); if (d < 2.5 || (d < (this.state === 'search' ? 17 : 34) * Math.max(0.5, Math.min(1, this.W.light)) * (p.i.crouch ? 0.6 : 1) && f.facing(p) < (this.state === 'search' ? 1.15 : 1.9) && this.W.sees(f, p))) return true; } return false; }
  /** @param p whoever it is about @param steel has he anything in his hand? */
  update(dt: number, p: Fighter, steel: boolean) {
    this.who = p; for (let k = this.words.length - 1; k >= 0; k--) { const w = this.words[k], f = w.f; if (!f.alive || f.gone || f.yielded || f.out) { this.words.splice(k, 1); continue; } if (f.up && (f.dist(p) > 6 || w.known === false)) w.t -= dt; if (w.t <= 0) { this.words.splice(k, 1); this.alarm(w.grade, w.known, w.x, w.z); } }
    if (this.state === 'quiet') return; this.t += dt; this.men = this.men.filter((f) => f.alive && !f.gone && !f.out); if (this.post.beyond(p) && this.state !== 'told') { this.close('away'); return; }
    if ((this.eyes -= dt) <= 0) { this.eyes = 0.22; this.near = this.sight(p); if (this.near) { this.unseen = 0; this.last.x = p.x; this.last.z = p.z; } else this.unseen += 0.22; }
    const seen = this.near, close = this.men.reduce((b, f) => (f.up ? Math.min(b, f.dist(p)) : b), 99); switch (this.state) {
      case 'told': if (!this.wave && this.t > 2.5 + this.men.length) this.muster(); if (seen && close < 15 && (steel || this.known)) { this.state = 'order'; this.t = 0; this.closed = 0; this.post.say(steel ? 'order' : 'plain', this.men.reduce((b, f) => (f.up && f.dist(p) < b.dist(p) ? f : b))); } else if ((this.men.length && this.men.some((f) => Math.hypot(f.x - this.last.x, f.z - this.last.z) < 5)) || this.t > 45) { this.state = 'search'; this.t = 0; this.unseen = 0; this.post.say('look', this.men[0] ?? null); } break;
      case 'order': if (!this.men.length) { this.charge(); break; } if (this.grade === 'steel' && !steel) { this.close('up'); break; } if (close < 7) this.closed += dt; if (this.closed > 9 || (this.closed > 0.5 && close > 14) || this.t > 30) this.charge(); else if (!seen && this.unseen > 5) { this.state = 'search'; this.t = 0; } break;
      case 'fight': if (!this.men.length) this.next = Math.min(this.next, 9); if ((this.next -= dt) <= 0 && this.wave < WAVES.length) { this.next = GAP[Math.min(this.wave, GAP.length - 1)]; this.muster(); } if (this.unseen > 6 && close > 7 && (this.men.length || this.wave >= WAVES.length || this.unseen > 24)) { this.state = 'search'; this.t = 0; this.spots.clear(); for (const f of this.men) if (!f.yielded) this.lead(f); this.post.say('look', this.men.find((f) => f.up) ?? null); } break;
      case 'search': if (seen && (steel || this.known) && close < 17) { if (RANK[this.grade] > 1 && this.known) { this.post.say('known', this.men.find((f) => f.up) ?? null); this.state = 'order'; this.closed = 6; this.t = 0; } else { this.state = 'order'; this.closed = 0; this.t = 0; this.post.say(steel ? 'order' : 'plain', this.men.find((f) => f.up) ?? null); } } else if (this.unseen > 32 || this.t > 75) this.close('lost'); break;
    }
  }
}
export const able = (f: Fighter) => f.alive && !f.gone && f.up && f.s !== ST.down;
