// Drawing in earnest where nobody expected it. Holds a walk’s people from the moment the blade is out: how they run, kneel, fight and are led away; what the player may do with them; and what is told of it.
import { Rng } from '../core/math.ts';
import { Brain } from '../ai/brain.ts';
import type { Mood } from '../audio/api.ts';
import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import type { Mark } from '../world/builder.ts';
import { GATES, SHORE_X } from '../world/layout.ts';
import type { Task } from './battle.ts';
import { type Cry, type End, findOn, type Grade, type Kind, temperOf, toolOf, Watch, witnesses } from './crime.ts';
import type { Person } from './deeds.ts';
import type { Game } from './game.ts';
import type { GateId } from './world.ts';
import { type Act, blame, clean, fade, repute, type Repute, type Tally, WEIGHT } from './ledger.ts';
import { AFTER, BRAVE, CLEAR, DRAWN, EMPTY, type Find, FOUND, FREED, GOAL, HOLD, LED, LED_OUT, MOURN, ofHer, PLEAD, PUT_UP, ROBBED, SEEN, SHUT, TAKEN, USE, WATCH } from './lore/crime.ts';
import { makePerson } from './lore/names.ts';
import type { Folk, Handed } from './people.ts';

/** What came of an hour: handed back to whoever sent him there. */
export interface Tale {
  /** 0 the ships, 1 the city */ side: number; killed: Person[]; robbed: { who: Person; what: Find['id'] }[]; spared: Person[]; /** led out alive with their hands tied */ taken: Person[]; /** soldiers of the watch among the killed */ watch: number; /** people whose name is a trade or a hero’s, see things.ts, among the killed or taken */ roles: string[];
  /** how many got away who could swear to it */ seenBy: number; /** drew, and did nothing else with it */ drew: boolean; /** how it ended with the watch: he laid it down and was walked out, got clean away over the edge, was lost sight of, put it up when he was told to, or died of it; null if they never came */ end: End | 'died' | null;
}
type Way = 'flee' | 'freeze' | 'fight' | 'gone' | 'kneel' | 'mourn' | 'captive' | 'off';
interface Soul { f: Fighter; k: Kind; way: Way; t: number; hp: number; to: { x: number; z: number; door: boolean } | null; hem: number; robbed: boolean; shy: number; from: Handed['guest']; at: { x: number; z: number } | null; said: boolean }
interface Crime { act: Act; seen: Set<Fighter>; paid: boolean }
/** seconds the guard must be held */ const DRAW = 0.85, AWAY = 1.1;

export class Steel {
  /** it is in his hand, and it is meant */ out = false; readonly watch: Watch; readonly tale: Tale; readonly was: Repute; /** he is being walked out, or has got out: seconds till the walk is over */ private leaveT = -1; onOut: (() => void) | null = null;
  private readonly g: Game; private readonly F: Folk; private readonly side: number; private readonly tasks: Task[]; private readonly r = new Rng((Date.now() % 99991) + 7); private readonly souls = new Map<Fighter, Soul>(); private readonly crimes: Crime[] = []; private readonly told = new Set<Fighter>(); private readonly bodies: { x: number; y: number; z: number; f: Fighter; t: number; found: boolean }[] = []; private readonly saw = new Map<Fighter, number>();
  private hold = 0; /** the key must come up before it counts again */ private stale = false; private look = 0; private calm = 0; private holes: { x: number; z: number; door: boolean }[] = []; private holesAt = { x: 1e9, z: 1e9 }; private hintT = 0; private mineT = 0; private pd = 0; private quiet = 0; private memT = 9; private settled = false; private task: Task | null = null; private face = 0; private kept = 0; private readonly shied: { f: Fighter; t: number; act: string }[] = []; private readonly saidOf = new Set<string>(); private struck = -1; private went = false; private readonly native: number; private spoke: Fighter | null = null;
  constructor(g: Game, F: Folk, tasks: Task[]) {
    this.g = g; this.F = F; this.side = F.side; this.tasks = tasks; this.native = g.hand.f.side; const c = (g.save.crimes ??= clean()); this.was = repute(c, F.side); fade(c[F.side ? 1 : 0]); for (const q of F.list) if (q.role && this.was.gone.includes(q.role)) F.empty.add(q);
    this.tale = { side: F.side, killed: [], robbed: [], spared: [], taken: [], watch: 0, roles: [], seenBy: 0, drew: false, end: null }; const at = { y: 0 };
    this.watch = new Watch(g.W, { from: (x, z) => { const q = this.corner(x, z); if (q) at.y = q.y; return q; }, man: (x, z, yaw, captain) => { try { const f = g.man(F.side ? (captain ? 'dardanian' : 'trojan') : captain ? 'mycenaean' : 'argive', F.side, x, z, yaw, { rank: captain ? 2 : 1 }); f.place(x, z, yaw, g.world.sol.floor(x, z, at.y + 0.6)); return f; } catch { return null; } }, beyond: (f) => this.beyond(f), say: (w, f) => this.cry(w, f), stood: (l, how) => this.stood(l, how) }, this.r);
  }
  private get tally(): Tally { return (this.g.save.crimes ??= clean())[this.side ? 1 : 0]; }
  /** The walk has other things to do than chat. */ get busy() { return this.out || this.watch.busy || this.leaveT >= 0; }
  /** Nobody here chats while he goes by. */ get cold() { return this.was.mood === 'hated' || this.was.mood === 'feared'; }
  private pick(l: readonly (readonly string[])[]) { return this.r.pick(l[this.side ? 1 : 0]); }
  private beyond(f: Fighter) { return this.side ? !this.g.world.inCity(f.x, f.z) && Math.hypot(f.x - 474, f.z) > 150 && !this.nigh(f, 7) : f.x > -222 || f.x < SHORE_X - 6 || Math.abs(f.z) > 345; }
  private within(m: Mark) { return this.side ? this.g.world.inCity(m.x, m.z) && m.x > GATES.scaean.x + 3 : m.x < -232; }
  private nigh(f: Fighter, r: number): GateId | null { if (this.side) for (const id of Object.keys(GATES) as GateId[]) { const q = GATES[id]; if (Math.hypot(f.x - q.x, f.z - q.z) < r) return id; } return null; }
  private keys(s: string) { return s.replace(/\{(\w+)\}/g, (_, a: string) => this.g.input.name(a as 'use') || a); }
  private say(f: Fighter, line: string, secs = 0) { const g = this.g; g.hud.say(f.who.name || (f.voice.female ? 'A woman' : 'A man'), line, secs); }
  private yell(f: Fighter, k: 'fear' | 'order' | 'rage' | 'hurt' | 'breath' | 'groan', force = 0.8) { this.g.snd?.cry(k, f.voice, { x: f.x, y: f.y + 1.5, z: f.z, force }); }

  // ---- the blade
  /** While it is out the whole place is against him, and the war’s own rules do the rest; when it is away he is one of them again. */
  private turnCoat() { const p = this.g.hand.f, foe = this.out || this.watch.state === 'fight', s = foe && this.native === this.side ? 1 - this.side : this.native; if (p.side !== s) (p as { side: number }).side = s; }
  private hands(dt: number, free: boolean) {
    const g = this.g, I = g.input, p = g.hand.f, held = I.held('block') && free && p.alive && p.s === ST.free && Math.hypot(p.vx, p.vz) < 1.2 && !I.held('attack'); if (!I.held('block')) this.stale = false; if (!held || this.stale) { this.hold = 0; return; } const was = this.hold; this.hold += dt; const over = (t: number) => was < t && this.hold >= t;
    if (!this.out) { if (over(0.2)) g.hud.hint(this.keys(p.a.weapon || p.spare ? HOLD.soon : HOLD.fists), 1.2); if (this.hold >= DRAW) { this.stale = true; this.hold = 0; this.draw(); } return; }
    const near = this.threatened(); if (near) { if (over(1.4) && this.watch.state === 'order') g.hud.hint(HOLD.near, 3); return; } if (over(0.35)) g.hud.hint(this.keys(HOLD.back), 1.4); if (this.hold >= AWAY) { this.stale = true; this.hold = 0; this.sheathe(); }
  }
  private threatened() { const p = this.g.hand.f; return this.g.W.men.some((m) => m !== p && m.side === this.side && m.up && !m.out && m.dist(p) < 10 && (this.watch.men.includes(m) || this.souls.get(m)?.way === 'fight')); }
  draw() {
    const g = this.g, p = g.hand.f; if (this.out) return; this.out = true; this.tale.drew = true; g.hand.peace = false; this.F.panic = true; this.calm = 0; this.turnCoat(); g.snd?.play('draw_blade', { x: p.x, y: p.y + 1.1, z: p.z, gain: 0.9 }); this.look = 0; this.children(); const some = this.F.people().some((h) => h.f.dist(p) < 20); if (some) g.hud.verse(this.pick(DRAWN), true); g.hud.hint(this.keys(HOLD.out), 8); this.deed('steel', null);
  }
  private sheathe(quiet = false) { const g = this.g, p = g.hand.f; if (!this.out) return; this.out = false; g.hand.peace = true; g.hand.lock = false; p.i.block = p.i.guard = false; this.turnCoat(); for (const s of this.souls.values()) if (s.way === 'fight' && !s.f.yielded && s.f.brain) { const B = s.f.brain; s.way = 'off'; s.t = 0; s.to = null; B.only = null; B.aware = false; B.duty = 'still'; B.will = (d) => this.live(s, d); s.f.target = null; } g.snd?.play('sheathe', { x: p.x, y: p.y + 1, z: p.z, gain: 0.8 }); if (!quiet) { g.hud.verse(this.pick(PUT_UP)); } }
  /** Laid down in front of them. */
  private layDown() { const g = this.g, p = g.hand.f; this.sheathe(true); if (p.a.weapon) p.a.dropWeapon([0, 0.3, 0]); if (p.a.shield) p.a.dropShield([0, 0.3, 0]); p.spare = null; p.weigh(); g.hand.frozen = true; g.hand.peace = true; this.free(null); this.tale.end = 'yield'; const by = this.watch.men.filter((f) => f.up).sort((a, b) => a.dist(p) - b.dist(p)).slice(0, 2); this.watch.yielded(); this.turnCoat(); for (const f of by) this.walk(f, p.x, p.z, false); g.hud.verse(this.pick(LED), true); this.leaveT = 7; }

  // ---- who saw, and what it comes to
  private everybody(): Fighter[] { const o: Fighter[] = []; for (const h of this.F.people()) if (!h.kid) o.push(h.f); for (const s of this.souls.values()) if (s.way !== 'gone' && s.way !== 'captive' && s.f.alive && !s.f.gone) o.push(s.f); for (const f of this.watch.men) if (f.alive && !f.gone) o.push(f); return o; }
  private deed(act: Act, on: Fighter | null) {
    const g = this.g, p = g.hand.f, seen = witnesses(g.W, p, this.everybody()).filter((f) => f !== on), grade: Grade = act === 'steel' ? 'steel' : act === 'harm' || act === 'rob' ? 'harm' : 'blood'; this.crimes.push({ act, seen: new Set(seen), paid: false });
    for (const f of seen) { if (this.watch.men.includes(f)) { this.watch.alarm(grade, true, p.x, p.z); if (act !== 'steel') this.watch.provoked(); continue; } if (f.yielded || this.souls.get(f)?.way === 'fight') continue; this.watch.tell(f, grade, true, act === 'steel' ? this.r.range(13, 19) : this.r.range(5, 9)); } this.store();
  }
  /** He has got away, and will talk. */
  private away(f: Fighter) { for (const c of this.crimes) if (!c.paid && c.seen.has(f)) { c.paid = true; blame(this.tally, WEIGHT[c.act]); } if (!this.told.has(f) && this.crimes.some((c) => c.seen.has(f))) { this.told.add(f); this.tally.seenBy++; this.tale.seenBy++; } }
  private store(now = false) { if (now || this.g.time - this.kept > 6) { this.kept = this.g.time; this.g.keep(); } }

  // ---- people
  private children() { for (const h of this.F.people()) if (h.kid || h.role === 'recruit') this.adopt(h); }
  /** They are his no longer to talk to: from here each does what he is made of. */
  private adopt(h: Handed) {
    const g = this.g, f = h.f, p = g.hand.f, k: Kind = { kid: h.kid, role: h.role, guard: h.guard, old: h.old, woman: h.woman }, t = temperOf(k, this.r.next()); if (t === 'watch') { this.F.release(h); this.name(f, h); f.tr = { ...f.tr, skill: Math.max(f.tr.skill, 0.45) }; this.watch.join(f); this.watch.alarm('steel', true, p.x, p.z); return; }
    this.F.release(h); this.name(f, h); f.gaze = null; const B = f.brain ?? new Brain(f), s: Soul = { f, k, way: t === 'gone' ? 'gone' : t === 'fight' ? 'fight' : t === 'flee' ? 'flee' : 'freeze', t: 0, hp: f.hp, to: null, hem: 0, robbed: false, shy: t === 'beg' ? 1 : this.r.next() * 0.5, from: h.guest, at: null, said: false }; this.souls.set(f, s); B.act = ''; B.goal = null; B.leader = null; B.aware = false; B.duty = 'still'; B.will = (d) => this.live(s, d); B.stunned = t === 'gone' ? 0 : 0.1 + this.r.next() * 0.45; f.a.c.act = ''; f.a.c.look = 0;
    if (t === 'gone') { /* and nothing on this earth can touch him */ f.out = true; f.safe = 1e9; f.floor = 1; this.yell(f, 'fear', 0.6); return; }
    f.floor = 0; if (h.load) { const l = f.a.worn.find((n) => n.startsWith('load')); if (l) { f.a.shed(l, [this.r.range(-0.8, 0.8), 1, this.r.range(-0.8, 0.8)], 3); g.snd?.play('land', { x: f.x, y: f.y, z: f.z, gain: 0.8 }); } }
    if (t === 'fight') { const w = f.a.weapon ?? toolOf(k, this.r); if (w && w !== f.a.weapon) f.a.arm(w); f.weigh(); f.tr = { ...f.tr, nerve: 0.95, skill: Math.max(f.tr.skill, k.role === 'veteran' ? 0.7 : 0.42) }; f.hpMax = Math.max(f.hpMax, 100); this.stand(s); this.speak(f, this.pick(BRAVE), 'rage'); return; }
    if (f.a.weapon) { f.a.dropWeapon([0, 0.6, 0]); f.weigh(); } if (f.dist(p) < 16 && this.r.chance(0.7)) this.yell(f, 'fear', 0.9); if (t === 'flee') this.speak(f, this.pick(SEEN), null);
  }
  /** Everybody here is called something. */
  private name(f: Fighter, h: Handed) { if (f.who.name && f.who.parent) return; const w = makePerson(this.r, this.side ? 'trojan' : 'achaean', this.side ? 'Trojan' : 'Argive', { daughter: h.woman, name: f.who.name || undefined }); f.who = { ...w, weapon: f.who.weapon || w.weapon }; }
  private speak(f: Fighter, line: string, k: 'fear' | 'rage' | null) { if (k) this.yell(f, k); if (this.quiet > 0) return; this.quiet = 3; this.say(f, line); }
  private stand(s: Soul) { const B = s.f.brain!; s.way = 'fight'; B.will = null; B.aware = true; B.duty = 'fight'; B.only = this.g.hand.f; s.f.a.c.act = ''; }
  private act(f: Fighter, a: string) { const c = f.a.c; if (c.act !== a) { c.act = a; c.actT = 0; } }
  /** Down on his knees, with nothing in his hands. */
  private kneel(s: Soul) { const f = s.f; if (f.yielded || !f.up) return; s.way = 'kneel'; f.yielded = true; f.ward = false; f.i.guard = false; if (f.a.weapon) f.a.dropWeapon([0, 0.6, 0]); if (f.a.shield) f.a.dropShield([0, 0.4, 0]); f.weigh(); this.act(f, 'beg'); f.brain!.aware = false; f.brain!.only = null; this.yell(f, 'fear', 0.8); this.speak(f, this.pick(PLEAD), null); }
  private hole(f: Fighter): Soul['to'] {
    const p = this.g.hand.f, w = this.g.world; if (Math.hypot(p.x - this.holesAt.x, p.z - this.holesAt.z) > 26) { /* a handful of places for all of them: they follow one another */ this.holesAt = { x: p.x, z: p.z }; const l = w.marks.filter((m) => /^(spawn|idle|npc)$/.test(m.kind) && this.within(m) && Math.abs(m.y - p.y) < 5).map((m) => ({ m, d: Math.hypot(m.x - p.x, m.z - p.z), door: m.kind === 'spawn' && /house/.test(String(m.data?.name)) })).filter((q) => q.d > 17 && q.d < 46).sort((a, b) => (a.door ? 0 : 14) + a.d - (b.door ? 0 : 14) - b.d), o: Steel['holes'] = []; for (const q of l) if (o.length < 6 && o.every((h) => Math.hypot(h.x - q.m.x, h.z - q.m.z) > 13)) o.push({ x: q.m.x, z: q.m.z, door: q.door }); this.holes = o; }
    let b: Soul['to'] = null, bs = 1e9; for (const h of this.holes) { const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz), e = Math.hypot(h.x - p.x, h.z - p.z), toward = (dx * (p.x - f.x) + dz * (p.z - f.z)) / (d * f.dist(p) || 1), s = d - 1.1 * e + (toward > 0.5 && f.dist(p) < d ? 30 : 0) + this.r.next() * 5; if (d > 3 && s < bs) { bs = s; b = h; } } return b;
  }
  /** One of them, for one frame. */
  private live(s: Soul, dt: number) {
    const g = this.g, W = g.W, f = s.f, B = f.brain!, i = f.i, p = g.hand.f, d = f.dist(p), v = Math.hypot(f.vx, f.vz); s.t += dt; i.guard = false; f.target = null; switch (s.way) {
      case 'gone': case 'flee': case 'off': {
        const child = s.way === 'gone', calm = s.way === 'off'; if (!calm && !child && d < 2.4 && s.t > 1.2) { s.hem += v < 1.4 ? dt : dt * 0.25; if (s.hem > 0.8) { this.kneel(s); return; } } this.act(f, ''); if (!s.to || Math.hypot(s.to.x - f.x, s.to.z - f.z) < 2) s.to = this.hole(f); const t = s.to, x = t ? t.x : f.x + (f.x - p.x) / (d || 1) * 9, z = t ? t.z : f.z + (f.z - p.z) / (d || 1) * 9; i.sprint = !calm && (child || f.st > 12); B.steer(W, x, z, calm ? 0.45 : 1); if (child) f.st = f.stMax; if (!calm && this.r.next() < dt * 0.12 && d < 26) this.yell(f, 'fear', 0.7); if (v < 0.3 && (s.shy += dt) > 1.6) { s.shy = 0; s.to = null; } return; }
      case 'freeze': i.yaw = Math.atan2(p.x - f.x, p.z - f.z); this.act(f, s.shy >= 1 ? 'plead' : 'cower'); if (this.out && d < 3.3 && s.t > 0.4) this.kneel(s); else if (s.t > 7 + s.shy * 6 && (d > 5 || !this.out)) { s.way = this.out ? 'flee' : 'off'; s.t = 0; } return;
      case 'mourn': { const a = s.at; if (!a || (this.out && d < 6)) { s.way = 'flee'; s.t = 0; return; } if (Math.hypot(a.x - f.x, a.z - f.z) > 1.15) { this.act(f, ''); i.sprint = false; B.steer(W, a.x, a.z, 0.8); return; } i.yaw = Math.atan2(a.x - f.x, a.z - f.z); this.act(f, f.voice.female && s.t < 20 ? 'wail' : 'mourn'); if (this.r.next() < dt * 0.09) this.yell(f, 'groan', 0.5); if (d < 9 && this.r.next() < dt * 0.07) { const b = this.bodies.find((q) => q.x === a.x && q.z === a.z); this.speak(f, b?.f.voice.female ? ofHer(this.pick(MOURN)) : this.pick(MOURN), null); } return; }
      case 'captive': { this.act(f, 'bound'); const y = Math.hypot(p.vx, p.vz) > 0.6 ? Math.atan2(p.vx, p.vz) : p.yaw, n = [...this.souls.values()].filter((q) => q.way === 'captive').indexOf(s), x = p.x + Math.sin(y) * 3.2 + Math.cos(y) * n * 1.1, z = p.z + Math.cos(y) * 3.2 - Math.sin(y) * n * 1.1, e = Math.hypot(x - f.x, z - f.z); if (e > 0.8) B.steer(W, x, z, Math.min(1, 0.35 + e * 0.45)); else i.yaw = y; i.sprint = e > 2.2; f.st = Math.max(f.st, 30); s.hem = d > 15 ? s.hem + dt : 0; if (s.hem > 4) this.letLoose(s, false); return; }
      default: return;
    }
  }
  private letLoose(s: Soul, given: boolean) { const f = s.f; f.out = false; s.way = 'flee'; s.t = 0; s.hem = 0; s.to = null; this.act(f, ''); if (given) { this.mercy(s); this.speak(f, this.pick(FREED), null); } else if (!this.told.has(f)) { this.crimes.push({ act: 'take', seen: new Set([f]), paid: false }); this.watch.tell(f, 'harm', true, 6); } }
  private mercy(s: Soul) { if (s.robbed || this.tale.spared.includes(s.f.who)) return; this.tale.spared.push(s.f.who); this.tally.spared++; this.tally.thanks = Math.min(30, this.tally.thanks + 1); this.store(); }
  /** Lets go of everybody who is led. */ private free(but: Fighter | null) { for (const s of this.souls.values()) if (s.way === 'captive' && s.f !== but) { this.letLoose(s, false); } }
  private kneeling(): Soul | null { const p = this.g.hand.f; let b: Fighter | null = null, bd = 2.7; if (this.out) for (const m of this.g.W.men) if (m !== p && m.yielded && m.alive && !m.held && !m.out && m.side === this.side && Math.abs(m.y - p.y) < 1.2 && p.facing(m) < 1.15) { const d = m.dist(p); if (d < bd) { bd = d; b = m; } } return b ? this.soulOf(b) : null; }
  private soulOf(f: Fighter): Soul { let s = this.souls.get(f); if (!s) { s = { f, k: { guard: true }, way: 'kneel', t: 0, hp: f.hp, to: null, hem: 0, robbed: false, shy: 0, from: null, at: null, said: true }; this.souls.set(f, s); const q = s; if (f.brain) f.brain.will = (d) => this.live(q, d); this.watch.men = this.watch.men.filter((m) => m !== f); } return s; }
  private rob(s: Soul) {
    if (s.robbed) return; s.robbed = true; const g = this.g, f = s.f, p = g.hand.f, x = findOn(s.k, this.r); p.a.c.act = 'gather'; p.a.c.actT = 0; this.mineT = 0.9; g.snd?.play(x.id === 'purse' || x.id === 'ring' ? 'coins' : 'strap', { x: p.x, y: p.y + 1, z: p.z, gain: 0.7 }); g.hud.verse(f.voice.female ? ofHer(x.say) : x.say); if (x.id === 'linen') p.linen++; else if (x.id === 'bread') p.hp = Math.min(p.hpMax, p.hp + p.hpMax * 0.12); else if (x.id === 'wine') p.st = p.stMax;
    this.tale.robbed.push({ who: f.who, what: x.id }); this.tally.robbed++; this.deed('rob', f); this.crimes[this.crimes.length - 1].seen.add(f); this.quiet = 0; this.speak(f, this.pick(ROBBED), null);
  }
  private take(s: Soul) {
    if ([...this.souls.values()].filter((q) => q.way === 'captive').length > 1) { this.g.hud.hint(HOLD.full, 3); return; } const g = this.g, f = s.f; f.yielded = false; f.out = true; f.bleed = 0; f.target = null; s.way = 'captive'; s.t = 0; s.hem = 0; const B = f.brain!; B.duty = 'still'; B.aware = false; B.only = null; B.will = (d) => this.live(s, d); if (f.a.weapon) f.a.dropWeapon([0, 0.3, 0]); f.spare = null; f.weigh(); this.act(f, 'bound'); g.snd?.play('strap', { x: f.x, y: f.y + 1, z: f.z, gain: 0.9 }); this.deed('take', f); this.quiet = 0; this.speak(f, this.pick(TAKEN), null); g.hud.hint(HOLD.drive, 6);
  }

  // ---- what the use key does while it is out
  private hot: (() => void) | null = null;
  prompt(): string | null {
    this.hot = null; if (this.leaveT >= 0) return null; const g = this.g, p = g.hand.f, w = this.watch; if (w.hot && w.men.some((f) => f.up && f.dist(p) < 9) && (w.state === 'order' || p.hp < p.hpMax * 0.5)) { this.hot = () => this.layDown(); return this.out ? USE.lay : USE.go; } if (!this.busy) return null;
    const id = this.nigh(p, 6.5); if (id && g.world.gates.get(id)?.want === 0) { this.hot = () => { g.world.gate(id, true); g.snd?.play('gate_creak', { x: p.x, y: p.y + 2, z: p.z, gain: 1 }); }; return USE.bar; }
    for (const s of this.souls.values()) if (s.way === 'captive' && s.f.dist(p) < 1.9 && p.facing(s.f) < 0.6 && Math.hypot(p.vx, p.vz) < 0.4) { this.hot = () => this.letLoose(s, true); return s.f.voice.female ? USE.freeW : USE.free; } return null;
  }
  use() { this.hot?.(); return !!this.hot; }

  // ---- the watch
  private cry(w: Cry, f: Fighter | null) { const g = this.g, line = this.pick(WATCH[w]); if (w === 'coming') { g.hud.verse(line, true); const p = g.hand.f; g.snd?.play(this.side ? 'bell' : 'horn', { x: p.x + 40, y: p.y + 6, z: p.z + 20, gain: 0.5 }); return; } if (!f) return; this.yell(f, 'order', 1); this.quiet = 3; this.say(f, line, 4); }
  /** They go back to where they came from; two or three stay, and look at you. */
  private stood(l: Fighter[], how: End) { if (this.tale.end !== 'yield' && this.tale.end !== 'away') this.tale.end = how; if (how === 'away') { this.leave(); } for (const f of l) { if (f.yielded) continue; const h = this.corner(f.x, f.z, true); this.walk(f, h?.x ?? f.x + 20, h?.z ?? f.z, false); } }
  private walk(f: Fighter, x: number, z: number, run: boolean) { const B = f.brain; if (!B) return; B.will = null; B.only = null; B.aware = false; B.duty = 'march'; B.goal = { x, z, r: 1.4, run, pace: run ? undefined : 0.5 }; B.act = ''; f.a.c.act = ''; this.off.push({ f, t: 0 }); } private off: { f: Fighter; t: number }[] = [];
  private corner(x: number, z: number, any = false): { x: number; y: number; z: number } | null { const W = this.g.W, p = this.g.hand.f, l: Mark[] = this.g.world.marks.filter((m) => /^(idle|npc|spawn|inspect)$/.test(m.kind) && this.within(m) && Math.abs(m.y - p.y) < 7 && !this.nigh({ x: m.x, z: m.z } as Fighter, 4)).filter((m) => { const d = Math.hypot(m.x - x, m.z - z); return d > 22 && d < 58 && Math.hypot(m.x - p.x, m.z - p.z) > 20; }), un = any ? l : l.filter((m) => !W.seen({ x: m.x, y: m.y, z: m.z } as Fighter)), m = un.length ? this.r.pick(un) : null; if (!m) return null; const y = W.sol.floor(m.x, m.z, m.y + 0.4), S = W.sol; return S.push(m.x, m.z, 0.4, y + 0.4, y + 1.6) ? { x: S.px, y, z: S.pz } : { x: m.x, y, z: m.z }; }
  private leave() { if (this.leaveT >= 0) return; const g = this.g, p = g.hand.f; for (const s of [...this.souls.values()]) if (s.way === 'captive' && s.f.dist(p) < 16) { const w = s.f.who; this.tale.taken.push(w); this.tally.taken++; if (s.k.role) this.lose(s.k.role); g.hud.hint((s.f.voice.female ? ofHer(this.pick(LED_OUT)) : this.pick(LED_OUT)).replaceAll('{n}', w.name), 7); this.souls.delete(s.f); s.f.brain!.will = null; s.f.brain!.duty = 'still'; } this.tale.end ??= 'away'; g.hud.verse(this.pick(CLEAR), true); this.leaveT = 6; }
  private lose(role: string) { if (!this.tale.roles.includes(role)) this.tale.roles.push(role); this.tally.gone[role] = 4; }

  // ---- the dead
  killed(f: Fighter, h: Hurt | null, by: Fighter | null) {
    void h; const p = this.g.hand.f; if (f === p) { this.tale.end = 'died'; return; } if (f.side !== this.side) return; const s = this.souls.get(f), mine = by === p || (!by && f.lastBy === p), guard = this.watch.men.includes(f) || !!s?.k.guard; this.souls.delete(f); f.out = false; if (!mine) return; this.name(f, { woman: !!f.voice.female } as Handed); this.tale.killed.push(f.who); if (guard) this.tale.watch++; this.tally.killed++; const role = s?.k.role ?? s?.from?.role ?? this.F.list.find((q) => q.f === f)?.role; if (role) this.lose(role); if (s?.from) this.dead.add(s.from); this.bodies.push({ x: f.x, y: f.y, z: f.z, f, t: 0, found: false }); f.keep = true; this.deed('kill', f); this.store(true);
  }
  private dead = new Set<NonNullable<Handed['guest']>>();
  /** Somebody comes round the corner, and there it is. */
  private finding(dt: number) {
    const W = this.g.W, all = [...this.F.people().filter((h) => !h.kid && !h.guard), ...[...this.souls.values()].filter((s) => s.way === 'off' || (s.way === 'freeze' && !this.out)).map((s) => ({ f: s.f, soul: s }) as unknown as Handed)]; for (const b of this.bodies) { b.t += dt; if (b.found || b.t < 3) continue; if (b.f.gone) { b.found = true; continue; } const D = b.f.a.doll; if (D) { b.x = D.wP[9]; b.z = D.wP[11]; }
      const at = { x: b.x, y: b.y - 1, z: b.z } as Fighter, h = all.find((q) => q.f.up && Math.hypot(q.f.x - b.x, q.f.z - b.z) < 9 && Math.abs(q.f.y - b.y) < 2 && q.f.brain?.act !== 'sleep' && W.sees(q.f, at)); if (!h) continue; b.found = true; const f = h.f, knew = this.crimes.some((c) => c.seen.has(f)); let s = this.souls.get(f); if (!s) { this.F.release(h); this.name(f, h); f.floor = 0; s = { f, k: { role: h.role, old: h.old, woman: h.woman }, way: 'mourn', t: 0, hp: f.hp, to: null, hem: 0, robbed: false, shy: 0, from: h.guest, at: null, said: false }; this.souls.set(f, s); const q = s, B = f.brain!; B.act = ''; B.goal = null; B.leader = null; B.duty = 'still'; B.aware = false; B.will = (d) => this.live(q, d); } s.way = 'mourn'; s.t = 0; s.at = { x: b.x, z: b.z }; this.F.panic = true; this.calm = 0;
      this.quiet = 0; this.speak(f, b.f.voice.female ? ofHer(this.pick(FOUND)) : this.pick(FOUND), 'fear'); this.watch.tell(f, 'blood', knew, 7); if (!knew) blame(this.tally, 0.5); return; }
  }

  // ---- every frame
  update(dt: number, free: boolean) {
    const g = this.g, p = g.hand.f, I = g.input, W = g.W, w = this.watch; this.quiet -= dt; if (this.leaveT >= 0) { this.leaveT -= dt; this.sweep(dt); if (this.leaveT < 0) { this.leaveT = 0; if (!this.went) { this.went = true; this.onOut?.(); } } return; }
    this.hands(dt, free); if (this.mineT > 0 && (this.mineT -= dt) <= 0 && p.a.c.act === 'gather') p.a.c.act = ''; if (w.state === 'fight' && !this.out && p.alive) { /* they are not asking any more */ this.out = true; this.tale.drew = true; this.F.panic = true; g.hand.peace = false; this.children(); g.snd?.play('draw_blade', { x: p.x, y: p.y + 1.1, z: p.z, gain: 0.9 }); }
    this.turnCoat(); if (this.out) {
      if ((this.look -= dt) <= 0) { this.look = 0.15; const loud = [...this.souls.values()].filter((s) => s.way === 'flee' && s.t < 3); for (const h of this.F.people()) { const f = h.f; if (h.kid || h.role === 'recruit') { this.adopt(h); continue; } f.floor = 0; const d = f.dist(p); if (d > 26) continue; if (f.brain?.act === 'sleep' ? f.hp < f.hpMax || (d < 2.6 && Math.hypot(p.vx, p.vz) > 2.4) : (d < 7 && f.facing(p) < 2.1) || d < 1.6 || f.hp < f.hpMax * 0.98 || (f.facing(p) < 1.7 && W.sees(f, p)) || loud.some((s) => s.f.dist(f) < 7)) this.adopt(h); } }
      const k = this.kneeling(); if (k) { if ((this.hintT -= dt) <= 0) { this.hintT = 0.4; g.hud.hint(this.keys(k.robbed ? HOLD.knees_robbed : HOLD.knees), 0.9); } if (I.hit('heal')) this.rob(k); else if (I.hit('lock')) { g.hand.lock = false; this.take(k); } } else this.hintT = 0; if (this.struck !== p.swings) { if (this.struck >= 0 && w.state === 'order' && w.men.some((f) => f.dist(p) < p.reach + 1.6)) w.provoked(); this.struck = p.swings; }
    }
    for (const s of this.souls.values()) { const f = s.f; if (!f.alive) continue; if (s.way === 'kneel' && f.yielded && !f.held) { /* left alone: you have walked off, or put it away */ const d = f.dist(p); if (d < 3.4) s.said = true; s.hem = d > 6 || !this.out ? Math.max(0, s.hem) + dt : 0; if (s.hem > (s.said ? 1.8 : 6)) { f.yielded = false; if (s.said && !s.robbed) { this.mercy(s); W.h.letGo?.(f); } this.watch.men = this.watch.men.filter((m) => m !== f); s.way = 'flee'; s.t = 0; s.hem = -6; s.to = null; f.brain!.will = (q) => this.live(s, q); } } if (f.yielded && s.way !== 'kneel') s.way = 'kneel'; if (f.hp < s.hp - 2) { const first = s.hp >= f.hpMax * 0.97; s.hp = f.hp; if (f.lastBy === p) { if (first) this.deed('harm', f); if (s.way !== 'fight' && s.way !== 'gone' && s.way !== 'kneel' && f.up) { if (f.hp < f.hpMax * 0.5 && this.r.chance(0.6)) this.kneel(s); else if (s.way !== 'captive') { s.way = 'flee'; s.t = 0; } } } } else s.hp = Math.max(s.hp, f.hp); }
    if ((this.pd -= dt) <= 0) { this.pd = 0.5; this.finding(0.5); } w.update(dt, p, this.out); this.turnCoat(); this.sweep(dt); this.goal(); if (!w.busy && this.leaveT < 0 && this.out && this.beyond(p) && !this.F.people().some((h) => h.f.dist(p) < 14)) { if ([...this.souls.values()].some((s) => s.way === 'captive') || this.tale.killed.length) this.leave(); }
    if (this.out || w.busy) this.calm = 0; else { if (this.F.panic && (this.calm += dt) > 22) { this.F.panic = false; for (const q of [...this.F.empty]) if (!this.dead.has(q) && !(q.role && this.was.gone.includes(q.role))) this.F.empty.delete(q); } this.known(dt); if (free && !this.F.panic) this.remember(dt); }
  }
  /** Whoever has got where he was going isn’t there any more. */
  private sweep(dt: number) {
    const g = this.g, W = g.W, p = g.hand.f; for (const s of [...this.souls.values()]) { const f = s.f; if (f.gone || !f.alive) { this.souls.delete(f); continue; } if (s.way !== 'gone' && s.way !== 'flee' && s.way !== 'off') continue; const d = f.dist(p), in_ = !!s.to && Math.hypot(s.to.x - f.x, s.to.z - f.z) < 2.2, dark = !W.seen(f) || !W.sees(p, f); if ((s.way === 'gone' && (s.t > 5 || (dark && s.t > 0.8))) || (d > 14 && dark && s.t > 3) || (in_ && s.to!.door && d > 7) || d > 48) { if (in_ && s.to!.door && d < 24) g.snd?.play('door', { x: f.x, y: f.y + 1, z: f.z, gain: 0.5 }); if (s.way !== 'gone') { this.away(f); const q = this.watch.words.find((o) => o.f === f); if (q) { this.watch.words.splice(this.watch.words.indexOf(q), 1); this.late.push({ t: Math.min(q.t, 5), grade: q.grade, known: q.known, x: q.x, z: q.z }); } } this.souls.delete(f); W.remove(f); } }
    for (let i = this.late.length - 1; i >= 0; i--) { const q = this.late[i]; if ((q.t -= dt) <= 0) { this.late.splice(i, 1); if (this.leaveT < 0) this.watch.alarm(q.grade, q.known, q.x, q.z); } }
    this.off = this.off.filter((q) => { q.t += dt; const f = q.f; if (f.gone || !f.alive) return false; if (this.watch.men.includes(f)) return false; if (q.t > 5 && f.dist(p) > 12 && (!W.seen(f) || f.dist(p) > 45)) { this.away(f); W.remove(f); return false; } return true; });
  } /** word whose bearer is already round the corner */ private late: { t: number; grade: Grade; known: boolean; x: number; z: number }[] = [];
  /** A soldier who stands about here, and has been told what to look for. */
  private known(dt: number) { const p = this.g.hand.f, W = this.g.W; if (!this.watch.known || this.watch.busy || (this.face -= dt) > 0) return; this.face = 0.3; for (const h of this.F.people()) { if (!h.guard) continue; const f = h.f, d = f.dist(p), n = d < 7 && f.facing(p) < 1.15 && W.sees(f, p) ? (this.saw.get(f) ?? 0) + 0.3 : 0; this.saw.set(f, n); if (n > 1.4 && this.crimes.some((c) => c.act !== 'steel')) { this.F.release(h); this.name(f, h); this.watch.alarm('harm', true, p.x, p.z); this.watch.join(f); this.cry('known', f); return; } } }
  private goal() { const s = this.watch.state, T = this.tasks; if (s === 'quiet' || this.leaveT >= 0) { if (this.task) { this.task.state = 'later'; const i = T.indexOf(this.task); if (i >= 0) T.splice(i, 1); this.task = null; this.g.hud.unpoint('watch'); } return; } if (!this.task) { this.task = { id: 'watch', text: '', state: 'on', mark: () => { const p = this.g.hand.f, x = this.side ? GATES.scaean.x + 4 : -226, z = this.side ? 0 : Math.max(-20, Math.min(20, p.z)); return this.watch.state === 'fight' || this.watch.state === 'search' ? [x, this.g.world.y(x, z) + 2.2, z, GOAL.out[this.side ? 1 : 0]] : null; } }; T.push(this.task); } this.task.text = GOAL[s]; this.task.note = GOAL.note[s]; }

  // ---- what they remember
  /** Has he the face to ask? What is said instead of what he came for, or null if they’ll still talk to him. */
  refuse(role: string): string | null { let h = 7; for (const c of role) h = (h * 31 + c.charCodeAt(0)) % 997; return h / 997 < this.was.shut ? this.pick(SHUT) : null; }
  private remember(dt: number) {
    for (let i = this.shied.length - 1; i >= 0; i--) { const q = this.shied[i], B = q.f.brain; if (q.f.gone || !q.f.alive || !B || B.will) { this.shied.splice(i, 1); continue; } if ((q.t -= dt) <= 0) { B.duty = 'still'; B.act = q.act; B.goal = null; this.shied.splice(i, 1); } }
    const p = this.g.hand.f, m = this.was.mood; if (m === 'plain' && !this.was.gone.length) return; if ((this.memT -= dt) > 0 || this.g.hud.speaking) return; this.memT = 1.5; const l = this.F.people().filter((h) => !h.kid && h.f.dist(p) < 6 && Math.abs(h.f.y - p.y) < 1.6 && h.f.brain && !/sleep/.test(h.f.brain.act) && h.f !== this.spoke); if (!l.length) return; this.memT = this.cold ? this.r.range(8, 15) : this.r.range(13, 24);
    if (this.was.gone.length && this.r.chance(m === 'plain' ? 0.5 : 0.15)) { this.g.hud.verse(this.pick(EMPTY)); this.memT += 40; return; } if (m === 'plain') return; const h = this.r.pick(l), f = h.f, own = AFTER[m][this.side ? 1 : 0].filter((q) => !this.saidOf.has(q)); if (!own.length) { this.saidOf.clear(); return; } const line = this.r.pick(own); this.saidOf.add(line); this.spoke = f; f.gaze = p; const done = /^\((.*)\)$/.exec(line); if (done) this.g.hud.verse(done[1]); else this.say(f, line);
    if (m !== 'thanked' && !h.role && !h.guard && f.brain!.duty === 'still' && this.shied.length < 3 && !/sit|ground|sleep/.test(f.brain!.act) && (m !== 'hated' || this.r.chance(0.3))) { /* a step or two out of the way */ const d = f.dist(p) || 1; this.shied.push({ f, t: 3.5, act: f.brain!.act }); f.brain!.duty = 'march'; f.brain!.act = ''; f.a.c.act = ''; f.brain!.goal = { x: f.x + (f.x - p.x) / d * 2.6, z: f.z + (f.z - p.z) / d * 2.6, r: 0.6, pace: 0.5, yaw: Math.atan2(p.x - f.x, p.z - f.z) }; }
  }
  music(): [Mood, number?] | null { if (this.watch.state === 'fight') return ['battle', 0.7]; if (this.watch.state === 'order' || this.watch.state === 'search') return ['duel', 0.5]; if (this.out) return ['duel', 0.35]; if (this.bodies.some((b) => b.found && Math.hypot(b.x - this.g.hand.f.x, b.z - this.g.hand.f.z) < 25)) return ['mourning', 0.4]; return null; }

  /** The account is made up, once: whoever saw it and is still alive will talk. Returns null if it was an ordinary hour. */
  settle(): Tale | null {
    if (this.settled) return null; this.settled = true; for (const c of this.crimes) for (const f of c.seen) if (f.alive && !f.out) this.away(f); this.store(true); const t = this.tale; return t.drew || t.end ? t : null;
  }
  /** He is himself again, whatever he has done. */
  end() { const p = this.g.hand.f; (p as { side: number }).side = this.native; this.out = false; this.goalOff(); for (const f of this.souls.keys()) if (!f.gone) this.g.W.remove(f); this.souls.clear(); }
  private goalOff() { this.leaveT = this.leaveT < 0 ? 0 : this.leaveT; this.goal(); }
}
