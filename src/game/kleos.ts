// Kleos: what is said of you afterwards. Watches the fight, keeps the record, and knows when a man is more than himself.
import { clamp, Rng, sat } from '../core/math.ts';
import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import type { Deed, DeedKind, Person, RunRecord } from './deeds.ts';
import { epithetFor } from './lore/names.ts';
import { WORD } from './troops.ts';

/** glory for each kind of deed, and how much heart it gives */
const WORTH: Record<DeedKind, [number, number]> = { kill: [10, 0.10], behead: [22, 0.17], sever: [18, 0.15], gut: [18, 0.15], impale: [18, 0.15], execute: [16, 0.15], leap: [26, 0.20], throw: [20, 0.16], shot: [12, 0.08], riposte: [20, 0.17], disarm: [6, 0.05], shieldkill: [20, 0.16], barehands: [30, 0.22], duel_won: [80, 0.5], spared: [30, 0.12], champion: [70, 0.4], aristeia: [40, 0], streak: [30, 0.1], last_stand: [40, 0.2], saved: [18, 0.12], body_won: [90, 0.3], body_lost: [0, 0], stripped: [16, 0.06], gate: [60, 0.2], ship_burned: [60, 0.2], ship_saved: [60, 0.2], wall: [60, 0.2], rout: [40, 0.15], wounded: [0, 0], omen: [0, 0.05], gift: [0, 0], funeral: [20, 0], race_won: [30, 0], contest_won: [30, 0], fell: [0, 0] };
export const KILLING: ReadonlySet<DeedKind> = new Set<DeedKind>(['kill', 'behead', 'sever', 'gut', 'impale', 'execute', 'leap', 'throw', 'shot', 'riposte', 'shieldkill', 'barehands']);

export class Kleos {
  rec: RunRecord; glory = 0; /** 0..1, how near he is to being more than himself */ heart = 0; /** seconds left of it */ blaze = 0; readonly blazeT = 13; private streak: number[] = []; private spoke = 0; readonly rng: Rng; you: Person; epithet = ''; onDeed: ((d: Deed, kill: boolean, big: boolean) => void) | null = null; private hurtAt = -99; /** killers of your own men, for vengeance */ readonly grudges: Person[] = [];
  constructor(o: Partial<RunRecord> & { you: Person }) { this.you = o.you; this.rng = new Rng(o.seed ?? 1); this.rec = { mode: 'ares', day: 1, hour: 'morning', where: 'the plain', battle: 'the battle on the plain', deeds: [], kills: 0, won: null, seconds: 0, difficulty: 'soldier', seed: 1, fates: [], ...o, lives: o.lives ?? [o.you] }; }
  get t() { return this.rec.seconds; }
  deed(kind: DeedKind, o: Partial<Deed> = {}): Deed { const d: Deed = { kind, t: Math.round(this.rec.seconds), ...o }, [g, h] = WORTH[kind]; this.rec.deeds.push(d); this.glory += g * (o.who?.hero ? 4 : 1); if (!this.blaze) this.heart = sat(this.heart + h * (o.who?.hero ? 2 : 1)); if (this.rec.deeds.length > 400) { const i = this.rec.deeds.findIndex((q) => q.kind === 'kill'); if (i >= 0) this.rec.deeds.splice(i, 1); } const kill = KILLING.has(kind); this.onDeed?.(d, kill, g >= 16 || !!o.who?.hero); this.epithet = ''; return d; }
  update(dt: number) { this.rec.seconds += dt; this.blaze = Math.max(0, this.blaze - dt); if (!this.blaze) this.heart = Math.max(0, this.heart - dt * (this.heart >= 1 ? 0.004 : 0.008)); }
  /** The name people give him by now. */
  title(): string { if (!this.epithet) this.epithet = epithetFor(this.you, this.rec.deeds, new Rng(this.rec.seed + this.rec.deeds.length)); return this.epithet; }
  /** A man has died by the player's hand. */
  kill(p: Fighter, f: Fighter, h: Hurt | null, how: string | null, ctx: { leap: boolean; riposte: boolean; thrown: boolean; alone: boolean }) {
    this.rec.kills++; const w = WORD[h?.weapon ?? ''] ?? (h?.weapon === 'arrow' ? 'arrow' : h?.weapon === 'fist' || !h ? 'bare hands' : h.weapon); let k: DeedKind = 'kill';
    if (how) k = how as DeedKind; else if (h) { if (h.weapon === 'arrow') k = 'shot'; else if (ctx.thrown) k = 'throw'; else if (ctx.leap) k = 'leap'; else if (h.severed === 2) k = 'behead'; else if (h.severed >= 0) k = 'sever'; else if (h.weapon === 'fist') k = 'barehands'; else if (ctx.riposte) k = 'riposte'; else if (h.place === 'belly' && h.kind === 'cut' && h.into > 45) k = 'gut'; else if (h.kind === 'stab' && h.into > 95) k = 'impale'; } if (k === 'execute' && h?.severed === 2) k = 'behead';
    const d = this.deed(k, { who: f.who, place: h?.place, weapon: w }); const t = this.rec.seconds; this.streak = this.streak.filter((q) => t - q < 14); this.streak.push(t); const n = this.streak.length; if (n === 4 || n === 7 || n === 11) this.deed('streak', { n }); if (ctx.alone && p.hp < p.hpMax * 0.3 && t - this.spoke > 40) { this.spoke = t; this.deed('last_stand', { n }); } return d;
  }
  hurt(p: Fighter, h: Hurt) { if (h.dmg > p.hpMax * 0.22 && this.rec.seconds - this.hurtAt > 20) { this.hurtAt = this.rec.seconds; this.deed('wounded', { who: h.by?.who, place: h.place, weapon: WORD[h.weapon] ?? h.weapon }); } if (!this.blaze) this.heart = Math.max(0, this.heart - h.dmg / p.hpMax * 0.15); }
  beat(k = 1) { if (!this.blaze) this.heart = sat(this.heart + 0.022 * k); }
  /** He falls; the line closes; somebody else picks up his name or does not. */
  fall(by: Person | undefined, h: Hurt | null) { this.deed('fell', { who: by, place: h?.place, weapon: h ? WORD[h.weapon] ?? h.weapon : undefined }); if (by) this.grudges.push(by); this.heart *= 0.35; this.blaze = 0; }
  next(p: Person) { this.you = p; this.rec.lives.push(p); this.epithet = ''; }
  ready() { return this.heart >= 1 && !this.blaze; }
  ignite() { this.heart = 0; this.blaze = this.blazeT; this.deed('aristeia'); }
  /** How grand this life was, 0..1, for the size of the jar. */
  grandeur() { return clamp(this.glory / 1200, 0, 1); }
}
void ST;
