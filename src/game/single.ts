// Two people and a circle. Everyone else has been told to sit down, and nobody is sitting.
import { clamp, Rng } from '../core/math.ts';
import type { Mood } from '../audio/api.ts';
import type { Ring } from '../ai/army.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Hour } from './deeds.ts';
import type { Game, Mode } from './game.ts';
import { Kleos } from './kleos.ts';
import { HEROES, type HeroId } from './lore/names.ts';
import { challenge } from './lore/barks.ts';
import { HEROKIT, TROOPS, WORD } from './troops.ts';
import type { Pick } from '../ui/menu.ts';
import { ACH, TRO } from './field.ts';

export interface Place { id: string; name: string; line: string; where: string; x: number; z: number; yaw: number; crowd: number }
const E = Math.PI / 2;
export const PLACES: Record<string, Place> = {
  between: { id: 'between', name: 'Between the armies', line: 'The open plain, with both armies watching.', where: 'the open ground between the armies', x: 96, z: 48, yaw: E, crowd: 54 },
  gate: { id: 'gate', name: 'Under the wall', line: 'In front of the gate of Troy. The city is watching from the wall.', where: 'the Scaean Gate', x: 262, z: 2, yaw: E, crowd: 30 },
  beach: { id: 'beach', name: 'By the ships', line: 'On the beach, beside the Greek fleet.', where: 'the beach', x: -404, z: -14, yaw: 0, crowd: 34 },
  river: { id: 'river', name: 'In the river', line: 'In shallow water. You both move more slowly.', where: 'the shallows of Scamander', x: -88, z: 0, yaw: E, crowd: 30 },
};
export interface Bout { you: Pick; foe: Pick; place: string; hour: Hour; ladder: boolean; seed: number; crowd?: number; onOver?: (s: Single) => void; title?: string; sub?: string; rec?: object }
/** The heroes a man meets, roughly in the order they are hard to beat. */
const LADDER_A = ['patroclus', 'agamemnon', 'diomedes', 'menelaus', 'odysseus', 'ajax', 'achilles'] as const, LADDER_T = ['aeneas', 'sarpedon', 'penthesilea', 'memnon', 'hector'] as const;
export class Single implements Mode {
  forfeit?: { text: string; go: () => void }; readonly id: string = 'single'; readonly g: Game; readonly o: Bout; readonly place: Place; readonly rng: Rng; foe!: Fighter; you!: Fighter; down = 0; result: 'won' | 'lost' | null = null; ring: Ring | null = null; private t = 0; private endT = 0; private nextT = -1; private closed = false; quiet = 4.6; /** no goals of its own on the screen */ plain = false; onOver: ((s: Single) => void) | null = null; private said = false;
  constructor(g: Game, o: Bout) { this.g = g; this.o = o; this.place = PLACES[o.place] ?? PLACES.between; this.rng = new Rng(o.seed); }
  start() {
    const g = this.g, o = this.o, P = this.place, A = g.army; g.clear(); g.setHour(o.hour, o.seed, true); const n = Math.round((o.crowd ?? P.crowd) * [0.7, 1, 1.4, 1.8][g.view.q.tier]), near = (id: string, s: number) => (id in HEROKIT ? (s ? 'trojan' : id === 'achilles' || id === 'patroclus' ? 'myrmidon' : 'argive') : id), a = o.you.side ? o.foe : o.you, t = o.you.side ? o.you : o.foe; A.awakeMax = [14, 20, 26, 34][g.view.q.tier]; A.deploy({ x: P.x, z: P.z, yaw: P.yaw, lanes: 1, width: 22, gap: 20, deep: 90, a: [{ troop: near(a.id, 0), n, lane: 0 }], t: [{ troop: near(t.id, 1), n, lane: 0 }], seed: o.seed }); A.halt = true; for (const b of A.bands) b.state = 'ring';
    this.you = this.put(o.you, o.you.side); const k = new Kleos({ you: this.you.who, mode: 'single_combat', seed: o.seed, hour: o.hour, where: P.where, battle: 'the duel', ...(o.rec as object) }); g.begin(this, k); g.become(this.you, { kleos: false, yaw: A.facing(o.you.side) }); this.call(o.foe); g.hud.title(o.title ?? this.foe.who.name, o.sub ?? this.label(this.foe), 4); return this;
  }
  private put(p: Pick, side: number) { const A = this.g.army, [x, z] = A.at(side ? 4.4 : -4.4, 0); return this.g.man(p.id, side, x, z, A.facing(side), { alt: p.alt, arms: p.arms, person: p.person, brain: false, rank: 1.8 }); }
  private label(f: Fighter) { return f.hero ? HEROES[f.hero as HeroId].epithets[0] : `${f.who.daughter ? 'daughter' : 'son'} of ${f.who.parent}, of ${f.who.town}`; }
  private call(p: Pick) {
    const g = this.g, A = g.army, side = 1 - this.o.you.side, [x, z] = A.at(side ? 6.4 : -6.4, 0), hard = this.down * 0.07; this.foe = g.man(p.id, side, x, z, A.facing(side), { alt: p.alt, arms: p.arms, person: p.person, rank: 1.6 + this.down * 0.35 }); this.foe.tr.skill = clamp(this.foe.tr.skill + hard, 0, 1); this.ring = A.challenge(this.you, this.foe, 6.4); this.ring.onEnd = (l) => this.settled(l); this.said = false; this.foe.brain!.aware = true; this.hold();
  }
  /** He stands there till he has said it. So may you; or you may not wait, and then he won't either. */
  private hold() { const f = this.foe, p = this.you, B = f.brain!, W = this.g.W; let t = 0; const n = p.swings; B.will = (dt) => { t += dt; const i = f.i; i.mx = i.mz = 0; i.yaw = Math.atan2(p.x - f.x, p.z - f.z); i.block = false; if (t > 3.1 || p.swings !== n || f.dist(p) < 3.6 || f.hp < f.hpMax) { B.will = null; W.cue = Math.max(W.cue, W.time + 0.7); } }; }
  private nextFoe(): Pick { const side = 1 - this.o.you.side, l = side ? LADDER_T : LADDER_A, men = Object.values(TROOPS).filter((t) => t.play && (t.side === 'trojan' ? 1 : 0) === side && !['cretan', 'lycian'].includes(t.id)); const hero = this.down >= 2 && (this.down % 3 === 2 || this.down > 7); return { id: hero ? l[Math.min(l.length - 1, Math.floor(this.down / 3))] : this.rng.pick(men).id, side, alt: false }; }
  update(dt: number) {
    const g = this.g, A = g.army, p = this.you; this.t += dt; for (const b of A.bands) if (this.result === null && b.state !== 'ring') b.state = 'ring'; A.halt = true;
    if (!this.said && this.t > 0.5 && this.foe.alive && this.nextT < 0) { this.said = true; const h = this.foe.hero as HeroId | undefined, c = challenge(this.foe.side ? 'trojan' : 'achaean', this.rng); g.hud.say(this.foe.who.name, h ? this.rng.pick(HEROES[h].challenge) : c.say, 5); g.snd?.cry('order', this.foe.voice, { x: this.foe.x, y: this.foe.y + 1.6, z: this.foe.z, force: 0.8 }); }
    if (this.nextT > 0 && p.alive) { this.nextT -= dt; if (this.nextT <= 0) { p.hp = Math.min(p.hpMax, p.hp + p.hpMax * 0.4); p.linen = Math.max(1, p.linen); if (p.a.shield && p.shieldHp < p.shieldMax * 0.4) p.shieldHp = p.shieldMax * 0.6; const [bx, bz] = A.at(p.side ? 3 : -3, 0); void bx; void bz; this.call(this.nextFoe()); g.hud.title(this.foe.who.name, this.label(this.foe), 3); this.t = 0; } }
    if (this.result) { this.endT += dt; if (this.endT > 6 && !this.closed && !g.dying) this.close(); }
    if (!this.plain) g.hud.setGoals(this.o.ladder ? [{ text: 'Defeat every challenger', note: this.down ? `Defeated: ${this.down}` : '' }] : []);
  }
  private settled(l: Fighter | null) {
    if (!l) return; const g = this.g, k = g.kleos; if (l === this.you) return; this.down++; k?.deed('duel_won', { who: l.who, weapon: WORD[this.you.a.weapon ?? 'fist'] ?? 'hands' }); if (l.hero) g.hud.say(l.who.name, this.rng.pick(HEROES[l.hero as HeroId].last), 5); else if (this.you.hero) g.hud.say(this.you.who.name, this.rng.pick(HEROES[this.you.hero as HeroId].victory), 5); g.save.best.duels = Math.max(g.save.best.duels, this.down); for (const b of g.army.bands) if (b.side === l.side) b.morale = Math.max(0.3, b.morale - 0.1);
    if (this.o.ladder) this.nextT = 7; else { this.result = 'won'; if (k) k.rec.won = true; }
  }
  heir() { return null; }
  over() { this.result = 'lost'; const k = this.g.kleos; if (k) k.rec.won = this.o.ladder && this.down > 0; this.close(); }
  close() { if (this.closed) return; this.closed = true; (this.onOver ?? this.o.onOver)?.(this); }
  music(): [Mood, number?] { const p = this.you; if (this.result) return [this.result === 'won' ? 'victory' : 'defeat']; if (this.nextT > 0) return ['march', 0.3]; return ['duel', clamp(0.35 + 0.65 * (1 - Math.min(p.hp / p.hpMax, this.foe.hp / this.foe.hpMax)), 0, 1)]; }
  end() { this.g.army.halt = false; }
}
void ST;
