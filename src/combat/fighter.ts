// One man in the fight: what he wants to do, what his body allows, what has been done to him.
import { clamp, damp, lerp, moveTo, qRot, rnd, sat, wrapAngle } from '../core/math.ts';
import { type Actor } from '../character/actor.ts';
import { B } from '../character/skeleton.ts';
import type { HitPlace, Person } from '../game/deeds.ts';
import type { Voice } from '../audio/api.ts';
import { ARMOUR, massOf, WEAPONS } from './arms.ts';
import type { Blow, BlowKind } from './path.ts';
import type { War } from './war.ts';
import type { Brain } from '../ai/brain.ts';

const LEAP = 0.72; /* how much of his reach is left between them when the edge comes down */
export const ST = { free: 0, wind: 1, strike: 2, recover: 3, flinch: 4, reel: 5, dodge: 6, roll: 7, kick: 8, bash: 9, aim: 10, throw: 11, leap: 12, down: 13, rise: 14, bound: 15, dead: 16 } as const;
export type Stage = (typeof ST)[keyof typeof ST];
/** Wishes, from a hand on the mouse or from a mind made of code: the body treats both alike. */
export class Intent {
  /** wanted travel in the world, length 0..1 */ mx = 0; mz = 0; sprint = false; /** wanted facing */ yaw = 0; pitch = 0; block = false; /** where the guard leans, -1..1 */ wx = 0; wy = 0; crouch = false; guard = true;
  /** a blow asked for this frame */ atk: BlowKind | null = null; dx = 1; dy = 0; /** still holding it back */ hold = false; /** turn the blow that is being held into this one */ turn: BlowKind | null = null; dodge = false; kick = false; bash = false; jump = false; /** aim a throw or draw the bow while true, let go when false */ aim = false; finish = false; swap = false; heal = false;
  clear() { this.atk = this.turn = null; this.dodge = this.kick = this.bash = this.jump = this.finish = this.swap = this.heal = false; }
}
export interface Traits { /** 1 = a grown farmer with a spear */ power: number; speed: number; tough: number; wind: number; poise: number; /** 0..1 */ skill: number; /** 0..1 */ nerve: number }
export const PLAIN: Traits = { power: 1, speed: 1, tough: 1, wind: 1, poise: 1, skill: 0.4, nerve: 0.5 };
/** limb index */ export const LIMB = { head: 0, torso: 1, armR: 2, armL: 3, legR: 4, legL: 5 } as const;
export interface Hurt { by: Fighter | null; place: HitPlace; seg: number; bone: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; /** joules that came, joules that got in */ E: number; into: number; /** what the armour did with it: slid off, stopped it dead, or let it through */ met?: 'glance' | 'dent' | 'through'; kind: 'cut' | 'stab' | 'blunt'; weapon: string; severed: number; dmg: number }

export class Fighter {
  /** tied, or given his life: no longer anybody's enemy */ out = false;
  /** who has just let his blow go by, and until when he pays for it */ past: Fighter | null = null; pastT = 0; /** whoever he is speaking with */ gaze: Fighter | null = null; static count = 0; readonly id = Fighter.count++; readonly a: Actor; readonly side: number; who: Person; tr: Traits; hero: string | null = null; /** whose peculiar strength he has: a hero's name or a people's */ gift = ''; /** his own clock against the world's, and how much more than himself he is */ haste = 1; might = 1; saved = false; /** cannot be brought below this: the story still needs him */ floor = 0; brain: Brain | null = null; voice: Voice; player = false;
  x = 0; y = 0; z = 0; yaw = 0; vx = 0; vy = 0; vz = 0; air = 0; r = 0.33; /** pushes that fade: knockback, lunges */ kx = 0; kz = 0;
  hp: number; hpMax: number; st = 100; stMax = 100; private stWait = 0; bal = 100; balMax = 100; readonly limb = new Float32Array(6).fill(1); bleed = 0; daze = 0; bound = 0;
  s: Stage = ST.free; t = 0; T = 0; readonly i = new Intent(); readonly blow: Blow = { kind: 'slash', dx: 1, dy: 0, power: 0, guard: 'sword', hands: 1, tip: 0.6, pitch: 0, yaw: 0 }; u = 0; u0 = 0; /** peak speed of the point in this blow */ vpk = 1; readonly struck: number[] = []; stopped = 0; swungAt = 0; windT = 0.3; /** blows begun so far */ swings = 0; private released = false; private rate = 1;
  /** peculiar things he can do, by the name of the fate that taught him */ readonly arts = new Set<string>(); /** slipped a blow by a hair: the next one tells */ ghost = 0;
  /** seconds for which he is leaning after a blow that never came: nothing goes up in that time, neither shield nor blade */ fooled = 0; /** somebody has moved for a blow he only showed them: his arm is half-way there already, and the next one comes sooner */ sly = 0; /** which of his blows was the last that he kept back */ kept = -1; /** this blow comes at the top of the rhythm, and nobody can turn it at the last moment: it must be stopped with the whole shield, or not be there for */ full = false;
  /** rhythm: blows chained on the beat */ flow = 0; beat = false; /** last chain: 0 none 1 early 2 perfect */ chained = 0; private queued: { k: BlowKind; dx: number; dy: number; t: number } | null = null; /** seconds left in which a counterblow comes fast */ riposte = 0;
  /** how long the hand has been asking for the guard */ pressed = 0; ward = false; /** seconds his shield is knocked out of line */ loose = 0; wardT = 9; private wardCool = 0; shieldHp: number; shieldMax: number; readonly plate = new Map<string, number>(); spare: string | null; missiles = 0; draw = 0; linen = 0;
  target: Fighter | null = null; /** a body somebody still wants: never cleared away */ keep = false; /** how quickly he ties himself up */ binds = 1; lastHit: Hurt | null = null; lastBy: Fighter | null = null; lastByT = -99; /** local clock: 0 freezes him for an instant of contact */ freeze = 0; safe = 0; fear = 0; kills = 0; downT = 0; /** in the hands of a paired move */ held: { by: Fighter } | null = null; gone = false; surf = 0; weight: number; stepPhase = 0; shout = 0; cheer = 0; mark = 0; /** crowd soldier this body came from */ grunt = -1; wantsAct = ''; bornT = 0; diedT = 0; standing = true; leapT: Fighter | null = null; /** where the blade was a moment ago, while he's in the air */ edge: Float32Array | null = null; /** what he aims at in the world */ aimAt: [number, number, number] | null = null;

  constructor(a: Actor, side: number, who: Person, tr: Traits, voice: Voice) {
    this.a = a; this.side = side; this.who = who; this.tr = tr; this.voice = voice; this.hpMax = this.hp = 62 * tr.tough; this.stMax = this.st = 100 * tr.wind; this.balMax = this.bal = 100 * tr.poise; this.shieldMax = this.shieldHp = a.sdef?.hp ?? 0; this.spare = a.kit.spare ?? null; for (const n of a.worn) if (ARMOUR[n]) this.plate.set(n, ARMOUR[n].hp); this.weight = 0; this.weigh();
  }
  /** no edge goes into him, and no point */ proof = false;
  /** when a hero was brought to half his strength: no single blow carries him past it */ turnedAt = 0;
  /** he has no hand there any more: 1 the right, 2 the left */ maimed = 0;
  lose(seg: number) { const r = seg >= 5; this.maimed |= r ? 1 : 2; this.limb[r ? LIMB.armR : LIMB.armL] = 0.05; if (r) this.spare = null; this.hp = Math.min(this.hp, this.hpMax * 0.4); this.fear = Math.max(this.fear, 1.3); this.a.anim.pain = 1; this.a.anim.shout = 1; this.weigh(); }
  weigh() { const a = this.a; this.weight = massOf(a.worn) + (a.sdef?.mass ?? 0) + a.wdef.mass; }
  get alive() { return this.s !== ST.dead; }
  get busy() { return this.s !== ST.free; }
  /** Can do something about what is coming. */
  get able() { return this.s < ST.down && this.s !== ST.reel && !this.held; }
  get up() { return !this.yielded && (this.s < ST.down || this.s === ST.bound); }
  /** his guard is broken for good reason: out of breath or off his feet, not just jostled */ beaten = false; /** how lately and how often he has been knocked about: he sets his feet, and each shock tells less */ jar = 0; /** kicks and shield-blows begun so far */ shoves = 0; /** he has a dead man by the wrists */ haul = false; /** on his knees, with nothing in his hands */ yielded = false; /** something asked for while he was busy, done as soon as he can */ private want: { a: 'kick' | 'bash' | 'dodge' | 'jump' | 'finish'; mx: number; mz: number; sprint: boolean; t: number } | null = null;
  /** there are some who have been doing this for nine years and are not dead: grey, clean bronze, nothing wasted */ veteran = false;
  harden() { if (this.veteran || this.hero || this.player) return; this.veteran = true; const t = this.tr; t.skill = Math.min(0.95, t.skill + 0.25); t.nerve = Math.min(1, t.nerve + 0.4); t.poise *= 1.25; this.hpMax *= 1.35; this.hp = this.hpMax; this.st = this.stMax; const k = this.a.look; k.hair = [0.40, 0.37, 0.33]; k.age = 0.72; k.polish = 0.95; k.dirt = 0.12; this.a.touch(); }
  get open() { return this.s === ST.reel || (this.s === ST.flinch && this.hp < this.hpMax * 0.3); }
  place(x: number, z: number, yaw: number, y: number) { this.x = x; this.y = y; this.z = z; this.yaw = this.i.yaw = yaw; const c = this.a.c; c.x = x; c.y = y; c.z = z; c.yaw = yaw; }
  /** Metres from his own axis to the point of his weapon at full stretch. */
  get reach() { const w = this.a.wdef; return (w.guard === 'pole' ? 0.62 : 0.66) * this.a.rig.uarm / 0.262 + w.tip * (w.guard === 'pole' || w.guard === 'spear' ? 0.97 : 0.92) + 0.08; }
  facing(o: Fighter) { return Math.abs(wrapAngle(Math.atan2(o.x - this.x, o.z - this.z) - this.yaw)); }
  dist(o: Fighter) { return Math.hypot(o.x - this.x, o.z - this.z); }
  set(s: Stage, T = 0) { this.s = s; this.t = 0; this.T = T; }

  /** blows in a row asked for off the beat: each is a little slower, weaker and dearer than the last */ ragged = 0; /** he has already asked during this blow: hammering at it isn't keeping time */ private spoilt = false; /** he asked once, towards the end of the last one: it comes when that's done, and nobody minds */ private early = false;
  // ---- asking for blows
  private swift() { return this.tr.speed * (this.gift === 'penthesilea' ? 1 + 0.045 * this.flow : this.gift === 'amazon' ? 1 + 0.02 * this.flow : 1) * (1 - 0.0055 * Math.max(0, this.weight - 12)) * (0.72 + 0.28 * this.limb[LIMB.armR]) * (this.st < 12 ? 0.8 : 1); }
  begin(W: War, k: BlowKind, dx: number, dy: number) {
    const w = this.a.wdef, l = Math.hypot(dx, dy) || 1, b = this.blow; dx /= l; dy /= l; if (w.thrusty < 0.25 && k === 'thrust') k = 'over'; if (k === 'over' && !(w.guard === 'spear' || w.guard === 'pole' || w.thrusty >= 0.6)) { k = 'slash'; dx = 0.25 * Math.sign(dx || 1); dy = -1; } const n = Math.hypot(dx, dy); b.kind = k; b.dx = dx / n; b.dy = dy / n; b.guard = w.guard; b.hands = w.hands; b.tip = w.tip; b.left = w.left; b.power = 0; b.pitch = clamp(this.i.pitch, -0.7, 0.8); b.yaw = 0; b.choke = 0;
    // the blade starts best from where the last blow left it
    if (this.player) { if (this.chained === 1) { if (!this.early) this.ragged = Math.min(5, this.ragged + 1); } else this.ragged = this.chained === 2 ? 0 : Math.max(0, this.ragged - 1); } this.spoilt = false; let m = 1; if (this.chained) { const flows = b.kind !== 'slash' || this.lastKind !== 'slash' ? 0.9 : 0.80 + 0.22 * (this.lx * b.dx + this.ly * b.dy); m = (this.chained === 2 ? 0.62 : 0.86) * flows; } if (this.sly > 0 && !this.chained) m *= 0.74; this.sly = 0; this.full = this.flow >= 5; if (this.riposte > 0) m *= w.guard === 'sword' && w.mass < 0.95 && this.a.shield ? 0.42 : 0.55; m *= 1 + 0.11 * this.ragged; this.windT = Math.max(0.07, w.wind * m / this.swift()) * (this.player ? 0.92 : W.diff.wind); if (!this.player && this.target?.player) this.windT = Math.max(this.windT, Math.max(W.diff.floor * (this.hero ? 0.93 : 1) * (this.chained ? 0.62 : this.riposte > 0 ? 0.72 : 1), W.diff.bare ? 0 : this.chained ? 0.29 : 0.36) / 0.72); // a blow nobody could see coming is not a hard one, only an unfair one
    this.released = false; this.swings++; if (this.player) { if (this.ragged > 1) { const q = 0.5 + 0.35 * this.ragged; this.a.anim.jolt((rnd.next() - 0.5) * 2, 1.3, 0.5, q); this.a.anim.pain = Math.max(this.a.anim.pain, 0.12 * this.ragged); } } this.set(ST.wind, this.windT); this.a.c.wind = this.windT; this.ward = false; this.chained = 0; if (this.full) W.sing(this);
  }
  /** The blow is shown, and not given. What it was worth depends on who was looking: see Brain. */
  private withhold() { this.spend(3); this.kept = this.swings; }
  /** A flick while the blow is held back sends it another way, for a little breath and a little time. */
  private redirect(k: BlowKind, dx: number, dy: number) { const w = this.a.wdef, b = this.blow, l = Math.hypot(dx, dy) || 1; if (k === 'thrust' && w.thrusty < 0.25) return; if (k === 'over' && w.guard !== 'spear' && w.guard !== 'pole' && w.thrusty < 0.6) { k = 'slash'; dx = 0.2; dy = -1; } else { dx /= l; dy /= l; } const far = k !== b.kind ? 1 : (1 - (b.dx * dx + b.dy * dy)) / 2; b.kind = k; b.dx = dx; b.dy = dy; const q = Math.min(this.t, this.windT * (1 - 0.45 * far)); this.t = q; this.st = Math.max(0, this.st - 2.5 * far); }
  lastKind: BlowKind = 'slash'; lx = 0; ly = 0; /** 0..1 how far the wound is bound */ mendT = 0;
  private strike(W: War) {
    const w = this.a.wdef, b = this.blow; this.rate = 1 / (w.strike / this.swift()) * (1 + 0.03 * this.flow); this.set(ST.strike, 1 / this.rate); this.u = this.u0 = 0; this.struck.length = 0; this.stopped = 0; this.spend(w.cost * (this.arts.has('wrestlers_son') ? 1.33 : 1) * (0.75 + 0.6 * b.power) * (1 - 0.05 * this.flow) * (1 + 0.16 * this.ragged)); this.lastKind = b.kind; this.lx = b.dx; this.ly = b.dy; if (this.player) W.note(b); /* what he gave, not what he first thought of */ W.swing(this); this.shorten();
    // step in to close the last of the distance
    const t = this.target; let go = 1.5 + 0.8 * b.power; if (t && t.up) { const gap = this.dist(t) - this.reach + 0.28; go = clamp(gap * 5.2, 0.3, this.gift === 'achilles' ? 8 : this.player ? 5.4 : 4.2); } if (this.i.mx * Math.sin(this.yaw) + this.i.mz * Math.cos(this.yaw) < -0.3) go = Math.min(go, 0.2); this.kx += Math.sin(this.yaw) * go; this.kz += Math.cos(this.yaw) * go;
  }
  /** With a man close in, the shaft is let run back through the hand. */
  private shorten() { const w = this.a.wdef, b = this.blow, t = this.target; if (b.kind === 'slash' || w.tip < 0.6) { b.choke = 0; return; } const c = t?.up ? clamp(this.reach - 0.12 - this.dist(t), 0, w.tip - 0.3) : 0; b.choke = this.s === ST.strike ? c : (b.choke ?? 0) + (c - (b.choke ?? 0)) * 0.35; }
  spend(v: number) { this.st = Math.max(0, this.st - v / this.tr.wind * 1); this.stWait = this.st <= 0 ? 1.1 : 0.55; }
  recoverIn(T: number) { this.set(ST.recover, T); if (this.player) this.a.c.style = this.flow >= 4 ? 1 : this.flow >= 2 ? 3 : 0; else if (this.brain && rnd.next() < 0.45) this.a.c.style = Math.floor(rnd.next() * 4); }
  /** Blade stopped by something hard. */
  rebound(k: number, T: number) { this.a.anim.rebound(k); this.a.c.phase = 3; this.recoverIn(T); this.stopped = 1; }
  flinch(T: number) { this.mendT = 0; if (this.s >= ST.down) return; this.set(ST.flinch, T / (1 + this.jar * 0.55)); this.jar = Math.min(3, this.jar + 1); this.queued = null; this.ward = false; this.draw = 0; }
  private reelAt = -9; private age = 0;
  /** Thrown off his feet's rhythm. The player is not thrown twice in two seconds, and may drag himself out of the end of it. */
  reel(T: number, beaten = false) { if (this.s >= ST.down) return; if (this.player && this.age - this.reelAt < 2) { this.flinch(Math.min(T, 0.34)); return; } this.reelAt = this.age; this.beaten = beaten; this.set(ST.reel, T); this.queued = null; this.ward = false; this.draw = 0; this.bal = Math.max(this.bal, this.balMax * 0.25); }

  think(dt: number, W: War) {
    const i = this.i, a = this.a, w = a.wdef; this.t += dt; this.age += dt; const s = this.s; this.jar = Math.max(0, this.jar - dt * 0.55); this.wardT += dt; this.wardCool -= dt; this.loose = Math.max(0, this.loose - dt); this.fooled = Math.max(0, this.fooled - dt); this.sly = Math.max(0, this.sly - dt); this.riposte = Math.max(0, this.riposte - dt); this.ghost = Math.max(0, this.ghost - dt); this.safe = Math.max(0, this.safe - dt); this.daze = Math.max(0, this.daze - dt * 0.5); this.shout = Math.max(0, this.shout - dt * 1.8); this.cheer = Math.max(0, this.cheer - dt);
    if (this.bleed > 0 && !this.held) { this.hp = Math.max(this.floor || -9, this.hp - this.bleed * dt * W.diff.bleed); this.bleed = Math.max(0, this.bleed - dt * 0.12 * (1 + this.bleed * 0.2)); if (this.hp <= 0 && s < ST.dead) { W.kill(this, this.lastHit); return; } }
    this.stWait -= dt; if (this.stWait <= 0) this.st = Math.min(this.stMax, this.st + dt * (this.ward ? 9 : i.sprint && s === ST.free ? 0 : 27) * this.tr.wind * (0.6 + 0.4 * sat(this.hp / this.hpMax * 2))); this.bal = Math.min(this.balMax, this.bal + dt * (s === ST.free || s === ST.recover ? 24 : 10) * this.tr.poise);
    this.pressed = i.block ? this.pressed + dt : 0; /* a parry is a thing done, not a thing held */
    // ---- the shield or the blade comes up
    const can = (s === ST.free || (s === ST.recover && this.t > this.T * 0.35) || s === ST.wind || (s === ST.flinch && this.t > this.T * 0.55) || this.late) && !a.c.air && w.guard !== 'bow' && this.fooled <= 0; if (i.block && can && this.st > 0.5) { if (s === ST.wind) { this.withhold(); this.set(ST.free); } if (s === ST.reel) { this.set(ST.free); this.spend(10); this.wardCool = 0.5; } if (!this.ward) { this.ward = true; if (this.wardCool <= 0 && (!this.player || this.pressed < 0.22)) this.wardT = 0; else this.wardT = 0.5; this.wardCool = 0.5; } if (s === ST.recover || s === ST.flinch) this.set(ST.free); } else if (this.ward && (!i.block || !can)) this.ward = false;
    if (this.queued) { this.queued.t -= dt; if (this.queued.t <= 0) this.queued = null; } if (this.player) this.remember(dt);
    switch (this.s) {
      case ST.free: this.free(dt, W); break;
      case ST.wind: {
        if (!this.player && i.dodge && this.st > 15) { this.withhold(); this.dodgeStart(W); break; }
        if (this.want && !this.held && (this.want.a === 'dodge' || this.want.a === 'jump' || this.blow.power < 0.2) && this.want.a !== 'finish') { this.withhold(); this.set(ST.free); this.free(dt, W); break; } // think better of it
        const b = this.blow; if (i.turn && !(b.kind === 'slash' && i.turn === 'slash' && b.dx * i.dx + b.dy * i.dy > 0.96)) this.redirect(i.turn, i.dx, i.dy); const k = this.t / this.windT; /* after the turn, which has cost him some of it */ b.pitch += (clamp(i.pitch, -0.7, 0.8) - b.pitch) * damp(16, dt); b.power = sat((k - 0.72) / 1.25); this.shorten(); if (!i.hold) this.released = true; if (b.power > 0.2 && i.hold) this.st = Math.max(0, this.st - dt * 7); if ((this.released && k >= 0.72) || this.t > this.windT + 1.25 || (i.hold && this.st <= 0)) this.strike(W); break;
      }
      case ST.strike: { this.u0 = this.u; const slow = this.stopped > 0 ? 0.25 : 1; this.u = Math.min(1, this.u + this.rate * dt * slow); if (i.atk) { this.queued = { k: i.atk, dx: i.dx, dy: i.dy, t: 0.5 + w.recover * 1.5 }; this.early = this.u > 0.55 && !this.spoilt; if (this.player && !this.spoilt && !this.early) W.h.spoiled?.(this); this.spoilt = this.player; } if (this.u >= 1) { const wide = this.gift === 'ajax' && !this.player && this.blow.power > 0.35 && !this.struck.length; if (wide) this.loose = 1.1; /* a blow like that has to land somewhere, and it has taken him with it */ this.recoverIn((wide ? 1.7 : 1) * (this.player && W.habit.n >= 3 ? 1.18 : 1) * (this.blow.kind === 'over' ? 1.18 : 1) * w.recover / this.swift() * (this.struck.length ? 0.95 : 1.12)); this.beat = false; } break; }
      case ST.recover: {
        // the beat: ask for the next blow just as the last one runs out. A heavy head swings on past, and only the beat turns it round early
        if (i.atk) { const e = this.t - W.diff.beat; if (!this.spoilt && Math.abs(e) < W.diff.beatW * (this.gift === 'myrmidon' ? 1.4 : 1)) { this.flow = Math.min(this.player ? 7 : Math.floor(1.4 + 5.6 * this.tr.skill), this.flow + (this.gift === 'penthesilea' ? 2 : 1)); this.chained = 2; this.beat = true; W.beat(this); this.begin(W, i.atk, i.dx, i.dy); break; } this.queued = { k: i.atk, dx: i.dx, dy: i.dy, t: 0.6 + w.recover }; this.early = false; if (this.player && !this.spoilt) W.h.spoiled?.(this); this.spoilt = this.player; if (this.flow > 0 && this.player) this.flow = Math.max(0, this.flow - 2); }
        if (this.queued && this.t > (w.recover > 0.4 ? this.T * 0.92 : Math.min(0.16, this.T * 0.45)) && this.st > 2) { const q = this.queued; this.queued = null; this.chained = 1; this.begin(W, q.k, q.dx, q.dy); break; }
        if (i.dodge && this.t > 0.08) { this.dodgeStart(W); break; } if (this.want && this.t > (this.want.a === 'dodge' ? 0.08 : Math.min(0.2, this.T * 0.45))) { this.set(ST.free); this.free(dt, W); break; } if (this.t >= this.T) this.set(ST.free); break;
      }
      case ST.flinch: if (this.t >= this.T) this.set(ST.free); else if ((i.dodge || this.want?.a === 'dodge') && this.t > this.T * 0.6 && this.st > 15) { this.recall(); this.dodgeStart(W); } break;
      case ST.reel: if (this.t >= this.T) this.set(ST.free); else if (this.late && (i.dodge || this.want?.a === 'dodge')) { this.recall(); this.spend(8); this.dodgeStart(W); } break;
      case ST.dodge: if (this.t >= this.T) this.set(ST.free); else if ((i.atk || this.queued) && this.t > 0.12) { const q = this.queued, k = i.atk ?? q!.k; this.chained = 1; this.queued = null; if (i.atk) this.begin(W, k, i.dx, i.dy); else this.begin(W, k, q!.dx, q!.dy); } break;
      case ST.roll: if (this.t >= this.T) this.set(ST.free); break;
      case ST.kick: case ST.bash: { const u = this.t / this.T, hit = this.s === ST.kick ? 0.46 : 0.42; if (this.u0 < hit && u >= hit) W.shoveHit(this, this.s === ST.kick); this.u0 = u; if (u >= 1) this.set(ST.free); break; }
      case ST.aim: { if (this.draw < 1) this.draw = Math.min(1, this.draw + dt / (w.guard === 'bow' ? (this.gift === 'paris' ? 0.36 : 0.62) : 0.42) * this.tr.speed); if (w.guard === 'bow') this.st = Math.max(0, this.st - dt * 5); if (i.block || i.dodge) { this.draw = 0; this.set(ST.free); break; } if (!i.aim || (w.guard === 'bow' && this.st <= 0)) { if (this.draw > 0.35) { this.set(ST.throw, 0.34); W.loose(this, this.draw); } else this.set(ST.free); this.draw = 0; } break; }
      case ST.throw: if (this.t >= this.T) this.set(ST.free); break;
      case ST.leap: if (this.air === 0 && this.t > 0.15) { this.recoverIn(0.42); W.landLeap(this); } break;
      case ST.down: this.lying(W); break;
      case ST.rise: if (!a.anim.over || this.t > this.T) { this.set(ST.free); this.bal = this.balMax * 0.7; } break;
      default:
    }
    if (this.s === ST.free && this.t > 1.1 && !this.queued && this.gift !== 'achilles') this.flow = Math.max(0, this.flow - (this.t > 1.1 + 1 / 30 ? dt * 2.2 : 0)); if (this.s === ST.free && this.flow < 1) this.flow = Math.floor(this.flow); if (this.s === ST.free && this.ragged && this.t > 0.5) this.ragged = 0; i.clear();
  }
  /** far enough through a stagger to do something about it, at a price */
  private get late() { return this.player && this.s === ST.reel && this.t > this.T * 0.45 && this.st > 8; }
  /** A hand that asks a moment too soon still gets what it asked for. */
  private remember(dt: number) {
    const i = this.i, s = this.s; if (this.want) { this.want.t -= dt; if (this.want.t <= 0) this.want = null; } if (s === ST.free || s === ST.aim || s >= ST.down && s !== ST.rise) return;
    const a = i.jump ? 'jump' : i.dodge ? 'dodge' : i.finish ? 'finish' : i.kick ? 'kick' : i.bash ? 'bash' : null; if (a) { this.want = { a, mx: i.mx, mz: i.mz, sprint: i.sprint, t: 0.32 }; if (a !== 'finish') this.queued = null; }
    if (i.atk && s !== ST.strike && s !== ST.recover && !(s === ST.dodge && this.t > 0.12)) { this.queued = { k: i.atk, dx: i.dx, dy: i.dy, t: s === ST.wind ? 1.25 + this.a.wdef.strike + this.a.wdef.recover : 0.6 }; if (this.want && this.want.a !== 'finish') this.want = null; }
  }
  private recall() { const q = this.want, i = this.i; if (!q) return; this.want = null; i[q.a] = true; if (Math.hypot(i.mx, i.mz) < 0.2) { i.mx = q.mx; i.mz = q.mz; } if (q.sprint && q.a === 'jump') i.sprint = true; }
  private free(dt: number, W: War) {
    const i = this.i, w = this.a.wdef; if (this.air) return; this.recall();
    if (i.heal && this.linen > 0 && Math.hypot(this.vx, this.vz) < 0.8 && (this.bleed > 0.2 || this.hp < this.hpMax * 0.97)) { const c = this.a.c; if (c.act !== 'bind') { c.act = 'bind'; c.actT = 0; c.actRate = 6; if (this.mendT <= 0) W.sound('strap', this, 0.4); } this.mendT += dt * this.binds / 2.1; if (this.mendT >= 1) { this.mendT = 0; this.linen--; this.bleed = 0; this.hp = Math.min(this.hpMax, this.hp + this.hpMax * 0.42 * Math.max(0.35, W.diff.mend)); for (let k = 0; k < 6; k++) this.limb[k] = Math.min(1, this.limb[k] + 0.30); c.act = ''; W.h.mended?.(this); } return; } if (this.mendT > 0) { this.mendT = Math.max(0, this.mendT - dt * 2); if (this.a.c.act === 'bind') this.a.c.act = ''; }
    if (i.finish && W.finisher(this)) return; if (i.jump) { if (i.sprint && Math.hypot(this.vx, this.vz) > 3.2 && this.st > 12) { this.leap(W); return; } this.dodgeStart(W); return; }
    if ((i.dodge || i.kick || (i.bash && this.a.shield)) && this.st <= 6) { W.h.spent?.(this); if (this.player && i.dodge) { this.dodgeStart(W); this.kx *= 0.5; this.kz *= 0.5; this.safe = 0; } return; } if (i.dodge) { this.dodgeStart(W); return; } if (i.kick) { this.shoves++; this.spend(11); this.u0 = 0; this.set(ST.kick, 0.60 / this.tr.speed); W.effort(this, 0.4); return; } if (i.bash && this.a.shield) { this.shoves++; this.spend(12); this.u0 = 0; this.set(ST.bash, 0.52 / this.tr.speed); W.effort(this, 0.4); const g = 2.6; this.kx += Math.sin(this.yaw) * g; this.kz += Math.cos(this.yaw) * g; return; }
    if (i.aim && (w.guard === 'bow' ? this.missiles > 0 : !!w.throw)) { this.set(ST.aim); this.draw = 0; if (w.guard === 'bow') W.sound('bow_draw', this, 0.6); return; } const q = this.queued; if (i.atk || q) { const k = i.atk ?? q!.k, dx = i.atk ? i.dx : q!.dx, dy = i.atk ? i.dy : q!.dy; this.queued = null; if (this.st <= 6) W.h.spent?.(this); if (this.st > 1.5 && w.guard !== 'bow') this.begin(W, k, dx, dy); else if (w.guard === 'bow') { this.u0 = 0; this.spend(8); this.set(ST.kick, 0.6); } return; } if (i.swap && this.spare) W.swap(this);
  }
  private dodgeStart(W: War) {
    const i = this.i; let x = i.mx, z = i.mz; const m = Math.hypot(x, z), f = Math.sin(this.yaw), g = Math.cos(this.yaw); if (m < 0.2) { x = -f; z = -g; } else { x /= m; z /= m; } const back = x * f + z * g, heavy = clamp((this.weight - 14) / 22, 0, 0.5); this.ward = false; this.queued = null; this.spend(15 + 12 * heavy);
    if (i.sprint || back > 0.8) { this.set(ST.roll, 0.78 + 0.16 * heavy); this.kx = x * 1; this.kz = z * 1; this.yaw = this.i.yaw = Math.atan2(x, z); this.a.anim.play('roll', 6, 1.62 / (0.92 + 0.2 * heavy), true); this.safe = Math.max(this.safe, W.diff.iframes * 1.3); W.sound('roll', this, 0.6); } else { const v = 6.0 * (1 - 0.4 * heavy) * (0.6 + 0.4 * Math.min(this.limb[4], this.limb[5])); this.set(ST.dodge, 0.30 + 0.08 * heavy); this.kx = x * v; this.kz = z * v; this.safe = Math.max(this.safe, W.diff.iframes); W.sound('slide', this, 0.4); }
  }
  private leap(W: War) { this.spend(18); this.set(ST.leap, 0.9); this.air = 1; const t = this.target, v = Math.hypot(this.vx, this.vz); this.vy = 4.3; let go = Math.max(v, 5.2); this.leapT = null; if (t && t.up && this.facing(t) < 0.7) { const d = this.dist(t); const far = (this.gift === 'achilles' ? 8.6 : 6.5) * (this.arts.has('grasshopper') ? 1.5 : 1); if (d < far) { go = clamp((d - Math.max(0.8, this.reach * LEAP)) / 0.57, 1.0, far * 1.42); /* so that the edge gets there when he does */ this.leapT = t; this.yaw = this.i.yaw = Math.atan2(t.x - this.x, t.z - this.z); } } this.vx = Math.sin(this.yaw) * go; this.vz = Math.cos(this.yaw) * go; const b = this.blow, w = this.a.wdef; b.kind = w.thrusty >= 0.5 ? 'over' : 'slash'; b.dx = 0.15; b.dy = -1; b.power = 1; b.guard = w.guard; b.hands = w.hands; b.tip = w.tip; b.left = w.left; b.pitch = w.guard === 'spear' || w.guard === 'pole' ? 0.35 : b.kind === 'over' ? 0.75 : 0.55; b.yaw = 0; W.effort(this, 1); W.sound('jump', this, 0.7); W.leapStart(this); }
  /** On the ground, alive: get the bones back when they have come to rest. */
  private lying(W: War) { const d = this.a.doll; this.downT += 0; if (!d) { this.set(ST.free); return; } const settled = d.still > 0.12 || d.asleep; if (this.t > 0.55 && (settled || this.t > 2.2) && this.t > this.T && !this.held) W.stand(this); }

  private good: [number, number, number] = [0, 0, 0];
  /** Travel, footing and the body's instructions for this frame. */
  move(dt: number, W: War) {
    const i = this.i, a = this.a, c = a.c, s = this.s; if (s === ST.bound) { this.vx = this.vz = this.kx = this.kz = 0; return; } if (s === ST.down || s === ST.dead) { const d = a.doll; if (d) { this.x = d.cx; this.z = d.cz; this.y = d.cy; } return; }
    const legs = Math.min(this.limb[LIMB.legL], this.limb[LIMB.legR]), load = 1 - 0.0085 * Math.max(0, this.weight - 10), f = Math.sin(this.yaw), g = Math.cos(this.yaw); let mx = i.mx, mz = i.mz, m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; m = 1; }
    let top = 0; const run = i.sprint && !this.haul && m > 0.5 && (mx * f + mz * g > 0.5 || !i.guard) && this.st > 1 && !this.ward;
    switch (s) { case ST.free: top = run ? (this.gift === 'achilles' ? 7.3 : 6.0) : i.guard ? 3.35 : 3.9; if (this.ward) top = 1.9; if (i.crouch) top = 1.5; if (this.haul) top = 2.05; break; case ST.wind: top = 2.2; break; case ST.strike: top = 1.2; break; case ST.recover: top = 1.9; break; case ST.aim: top = 1.7; break; case ST.flinch: top = 0.8; break; case ST.reel: top = 0.5; break; case ST.dodge: case ST.kick: case ST.bash: top = 0.6; break; case ST.roll: top = 0; break; default: top = 0; }
    top *= load * (0.45 + 0.55 * legs) * (0.92 + 0.08 * this.tr.speed) * (this.st < 8 ? 0.8 : 1) * W.wade(this); if (run && s === ST.free) { this.st = Math.max(0, this.st - dt * 9 / this.tr.wind); this.stWait = Math.max(this.stWait, 0.3); }
    if (i.guard && s <= ST.recover && !run) { const along = mx * f + mz * g; if (along < 0) top *= 0.72; else if (along < 0.6) top *= 0.86; }
    if (!this.air) { const acc = (s === ST.free ? (run ? 11 : 19) : 13) * dt; let dx = mx * top - this.vx, dz = mz * top - this.vz; const l = Math.hypot(dx, dz); if (l > acc) { dx *= acc / l; dz *= acc / l; } this.vx += dx; this.vz += dz; }
    if (s === ST.roll) { const k = clamp(a.anim.rootZ, 0, 7) * load; this.kx = f * k; this.kz = g * k; } else { const q = Math.exp(-(s === ST.dodge ? 5.0 : this.air ? 0.2 : 7.5) * dt); this.kx *= q; this.kz *= q; }
    // ---- turning
    let rate = s === ST.free ? (run ? 8 : 13) : s === ST.wind ? 7 : s === ST.recover || s === ST.aim ? 8 : s === ST.strike ? 2.2 : s === ST.reel || s === ST.flinch ? 1 : 0; if (this.player && s !== ST.strike) rate *= 1.5; if (rate) { const d = wrapAngle(i.yaw - this.yaw); this.yaw = wrapAngle(this.yaw + clamp(d * damp(rate, dt), -rate * dt * 1.1, rate * dt * 1.1)); }
    W.travel(this, dt); /* a sum that has gone wrong puts one man back where he last stood, and nothing worse */ if (Number.isFinite(this.x + this.y + this.z + this.vx + this.vz + this.vy + this.yaw)) { const g_ = this.good; g_[0] = this.x; g_[1] = this.y; g_[2] = this.z; } else { [this.x, this.y, this.z] = this.good; this.vx = this.vy = this.vz = this.kx = this.kz = 0; if (!Number.isFinite(this.yaw)) this.yaw = 0; }
    this.instruct(dt, W);
  }
  /** seconds until he notices that it is over */ calmT = 0; private wardW = 0; private guardW = 0; private crouchW = 0;
  private instruct(dt: number, W: War) {
    const i = this.i, a = this.a, c = a.c, s = this.s, w = a.wdef; c.x = this.x; c.y = this.y; c.z = this.z; c.yaw = this.yaw; c.vx = this.vx + this.kx; c.vz = this.vz + this.kz; if (s === ST.kick || s === ST.bash) { c.vx *= 0.3; c.vz *= 0.3; } c.vy = this.vy; c.air = this.air; const sprint = i.sprint && Math.hypot(c.vx, c.vz) > 4 && s === ST.free;
    this.guardW = moveTo(this.guardW, i.guard || s !== ST.free ? (sprint ? 0.35 : 1) : 0, dt * 4.5); this.wardW = moveTo(this.wardW, this.ward ? 1 : 0, dt * (this.ward ? 12 : 7)); const deep = this.full && s === ST.wind; /* the blow that can't be turned comes from lower down, and his whole back is in it */ this.crouchW = moveTo(this.crouchW, deep ? 0.30 : i.crouch && s === ST.free ? 0.55 : 0, dt * (deep ? 3 : 4)); c.guard = this.guardW; c.ward = this.wardW; c.crouch = this.crouchW; c.loose = this.loose > 0 && !this.ward ? 1 : 0; c.wardX += (clamp(i.wx, -1, 1) - c.wardX) * damp(18, dt); c.wardY += (clamp(i.wy, -1, 1) - c.wardY) * damp(18, dt); c.aimPitch += (clamp(i.pitch, -0.9, 0.9) - c.aimPitch) * damp(18, dt);
    c.blow = this.blow; c.phase = s === ST.wind ? 1 : s === ST.strike ? 2 : s === ST.recover ? 3 : 0; c.u = s === ST.wind ? this.t / this.windT : s === ST.strike ? this.u : s === ST.recover ? sat(this.t / Math.max(0.05, this.T)) : 0; if (s === ST.leap) { c.phase = this.t < 0.42 ? 1 : 2; c.u = sat((this.t - 0.42) / 0.26); c.wind = 0.24; } c.kick = s === ST.kick ? this.t / this.T : -1; c.bash = s === ST.bash ? this.t / this.T : -1; c.draw = w.guard === 'bow' ? this.draw : 0;
    if (s === ST.aim && w.guard !== 'bow') { c.phase = 1; const b = this.blow; b.kind = 'over'; b.power = this.draw; b.pitch = i.pitch; b.guard = w.guard; b.tip = w.tip; b.hands = 1; c.wind = 0.3; } if (s === ST.throw && w.guard !== 'bow') { c.phase = this.t < 0.2 ? 2 : 3; c.u = sat(this.t / 0.18); } c.limp[0] = 1 - this.limb[LIMB.legL]; c.limp[1] = 1 - this.limb[LIMB.legR]; c.tired = lerp(c.tired, 1 - sat(this.st / 45), damp(3, dt)); c.lean = s === ST.reel ? 0.35 * Math.sin(this.t * 7) * Math.exp(-this.t * 1.5) + 0.1 : 0; c.armR = 1; c.armL = lerp(0.45, 1, this.limb[LIMB.armL]);
    { const go = !this.player && sprint && !this.haul && w.guard !== 'bow' && w.guard !== 'fist' && !c.act.startsWith('load') && (this.brain?.duty === 'fight' || this.brain?.duty === 'march' || this.brain?.duty === 'follow') && this.id % 3 > 0 ? (this.id % 3 === 1 ? 'charge' : 'bear') : ''; if (go) { if (!c.act) { c.act = go; c.actT = this.id * 0.37 % 3; c.actRate = 5; } } else if (this.brain && (c.act === 'charge' || c.act === 'bear')) c.act = ''; }
    // the man in front of him is dead and there is nobody else: he may breathe
    if (this.calmT > 0 && (this.calmT -= dt) <= 0 && s === ST.free && !c.act && !(i.guard && this.player) && !i.sprint && !i.crouch && w.guard !== 'bow' && c.vx * c.vx + c.vz * c.vz < 1.6 && !W.men.some((m) => m.side !== this.side && !m.yielded && m.dist(this) < 6.5)) { c.act = c.tired > 0.45 ? 'spent' : w.guard === 'fist' || rnd.next() < 0.4 ? 'regard' : 'flick'; c.actT = 0; c.actRate = 7; }
    if ((c.act === 'flick' || c.act === 'spent' || c.act === 'regard') && (c.actT > (c.act === 'spent' ? 3.4 : 2) || c.vx * c.vx + c.vz * c.vz > 2.4 || this.target?.brain?.aware)) c.act = '';
    if (c.act) { if (s !== ST.free || (i.guard && this.player)) c.act = ''; else c.actT += dt; } const t = this.target; if (this.gaze) { const g = this.gaze; c.look = moveTo(c.look, 1, dt * 3); c.lookX = g.x; c.lookZ = g.z; { const H = B.head * 3 + 1, me = this.a.bonesP[H], d = Math.hypot(g.x - this.x, g.z - this.z); c.lookY = c.y + 1.62 * c.scale + (g.a.bonesP[H] - me) + 0.30 * d; } } else if (t && !t.gone && i.guard) { c.look = moveTo(c.look, 1, dt * 5); c.lookX = t.x; c.lookZ = t.z; c.lookY = t.up ? t.y + 1.45 : t.y + 0.3; } else c.look = moveTo(c.look, 0, dt * 3);
    // ---- the face
    const n = a.anim, hurt = 1 - sat(this.hp / this.hpMax * 1.6), eff = s === ST.strike || s === ST.leap ? 0.7 : s === ST.wind ? 0.25 : 0; n.shout += (Math.max(this.shout, eff, this.cheer > 0 ? 0.6 + 0.4 * Math.sin(W.time * 9 + this.id) : 0) - n.shout) * damp(14, dt); n.pain += (Math.max(s === ST.flinch || s === ST.reel ? 0.9 : 0, hurt * 0.4) - n.pain) * damp(12, dt); const bl = (W.time * 0.27 + this.id * 0.37) % 1; n.blink = bl < 0.035 ? Math.sin(bl / 0.035 * Math.PI) : 0; if (c.look > 0.3) { n.gazeX += (clamp(wrapAngle(Math.atan2(c.lookX - this.x, c.lookZ - this.z) - this.yaw), -0.3, 0.3) * 0.5 - n.gazeX) * damp(10, dt); } else n.gazeX += ((Math.sin(W.time * 0.7 + this.id * 3) > 0.6 ? 0.25 : 0) - n.gazeX) * damp(8, dt);
    const k = damp(9, dt); n.swayX += (c.vx - n.swayX) * k; n.swayY += (this.vy - n.swayY) * k; n.swayZ += (c.vz - n.swayZ) * k; n.drape(c.vx, this.vy, c.vz, c.yaw, dt);
  }
  /** Any random soldier's small differences. */
  static vary(t: Traits, k = 0.12): Traits { const r = () => 1 + (rnd.next() - 0.5) * 2 * k; return { power: t.power * r(), speed: t.speed * (1 + (rnd.next() - 0.5) * k), tough: t.tough * r(), wind: t.wind * r(), poise: t.poise * r(), skill: sat(t.skill + (rnd.next() - 0.5) * 0.2), nerve: sat(t.nerve + (rnd.next() - 0.5) * 0.3) }; }
  chest(o: Float32Array) { const P = this.a.bonesP; qRot(o, 0, this.a.bonesG, B.spine3 * 4, 0, 0.12, 0.05); o[0] += P[9]; o[1] += P[10]; o[2] += P[11]; return o; }
}
void WEAPONS;
