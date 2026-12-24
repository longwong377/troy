// People who are not in the line: how a baker or a king is dressed, how each stands, and who is about when you come by.
import { Rng } from '../core/math.ts';
import type { ActName } from '../character/acts.ts';
import type { Kit } from '../character/actor.ts';
import type { Look } from '../character/cast.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Mark } from '../world/builder.ts';
import type { Role } from '../world/things.ts';
import type { Person } from './deeds.ts';
import type { Game } from './game.ts';
import { ROLE_LORE } from './lore/talk.ts';
import { TROOPS } from './troops.ts';

type C3 = [number, number, number];
const undyed: C3 = [0.62, 0.55, 0.42], bone: C3 = [0.78, 0.72, 0.6], madder: C3 = [0.48, 0.13, 0.09], sea: C3 = [0.12, 0.24, 0.34], saffron: C3 = [0.7, 0.44, 0.1], purple: C3 = [0.25, 0.07, 0.2], olive: C3 = [0.27, 0.28, 0.13], black: C3 = [0.06, 0.055, 0.06], ochre: C3 = [0.55, 0.36, 0.16], blue: C3 = [0.13, 0.22, 0.45], ash: C3 = [0.36, 0.34, 0.32];
const M = 0, G = 2, OLD = 3, W = 4, grey: C3 = [0.52, 0.5, 0.47], white: C3 = [0.8, 0.79, 0.76], dark: C3 = [0.05, 0.035, 0.025], brown: C3 = [0.16, 0.09, 0.045], fair: C3 = [0.42, 0.28, 0.13];
interface Way { b: number; g: string; a?: C3; s?: C3; h?: C3; beard?: number; act: ActName | ''; w?: string; sh?: string; skin?: C3; scale?: number; pat?: number }
const armed = (id: string, act: ActName | '' = 'stand'): Way => ({ b: -1, g: id, act });
/** act is what each does when nobody is speaking to him */
const WAYS: Record<Role, Way> = {
  singer: { b: OLD, g: 'chitonLong cloak fillet sandals beardLong', a: bone, s: saffron, h: white, act: 'lyre' }, smith: { b: G, g: 'kilt beltWide boots hairTied bracers', a: ash, s: madder, h: dark, beard: 0.9, act: 'hammer', w: 'mace' }, healer: { b: OLD, g: 'chiton sash sandals fillet', a: undyed, s: olive, h: grey, beard: 0.6, act: 'wash' }, seer: { b: OLD, g: 'robe sandals wreath beardLong', a: white, s: madder, h: white, act: 'pray' }, cook: { b: M, g: 'exomis sash sandals hairCurly', a: ochre, h: dark, beard: 0.7, act: 'stir' },
  shipwright: { b: G, g: 'kilt belt boots hairTied', a: undyed, s: sea, h: brown, beard: 0.8, act: 'hammer', w: 'axe' }, groom: { b: M, g: 'exomis belt boots hairLong', a: olive, h: brown, act: 'wash' }, captive: { b: W, g: 'peplos girdle sandals hairWoman', a: ash, s: madder, h: dark, act: 'weave' }, veteran: { b: OLD, g: 'chiton leather belt sandals greavesLeather', a: madder, h: grey, beard: 0.9, act: 'sit' }, recruit: { b: M, g: 'chiton lino belt sandals hairCurly', a: bone, h: fair, beard: 0, act: 'whet', w: 'dory' }, dicer: { b: M, g: 'exomis belt sandals hairLong', a: sea, h: dark, beard: 0.5, act: 'dice' }, wrestler: { b: G, g: 'kilt sandals hairTied', a: undyed, h: dark, beard: 0.4, act: 'stand' }, sentry: armed('argive', 'lean'),
  high_king: { b: G, g: 'chitonLong girdle cloak crown sandals armRing beardLong', a: purple, s: saffron, h: brown, act: 'throne' }, old_king: { b: OLD, g: 'robe cloak diadem sandals beardLong', a: bone, s: madder, h: white, act: 'sit' }, quartermaster: { b: M, g: 'tunicWool sash sandals felt', a: ochre, s: sea, h: brown, beard: 0.6, act: 'stand' }, digger: { b: M, g: 'exomis boots hairTied', a: ash, h: dark, beard: 0.8, act: 'dig', w: 'shaft' },
  gate_guard: armed('trojan', 'lean'), wall_guard: armed('trojan', 'look'), old_man_wall: { b: OLD, g: 'robe sandals beardLong', a: blue, s: bone, h: white, act: 'sit' }, cloth_seller: { b: W, g: 'robe girdle hairWoman armRing sandals', a: purple, s: saffron, h: dark, act: 'talk' }, fishwife: { b: W, g: 'peplos sash hairTied', a: sea, s: undyed, h: brown, act: 'wash' }, potter: { b: M, g: 'exomis sash hairCurly', a: undyed, s: madder, h: dark, beard: 0.7, act: 'wash' }, baker: { b: G, g: 'exomis sash sandals', a: bone, h: grey, beard: 0.8, act: 'stir' }, washerwoman: { b: W, g: 'peplos hairTied', a: undyed, s: blue, h: dark, act: 'wash' }, weaver: { b: W, g: 'peplos girdle hairWoman sandals', a: saffron, s: blue, h: brown, act: 'weave' },
  priestess: { b: W, g: 'robe girdle diadem hairWoman sandals', a: white, s: purple, h: dark, act: 'pray' }, beggar: { b: OLD, g: 'exomis beardLong', a: ash, h: grey, act: 'ground' }, horse_tamer: { b: M, g: 'tunicWool belt boots hairLong', a: madder, s: ochre, h: fair, beard: 0.4, act: 'stand' }, ally_lycian: armed('lycian', 'sit'), ally_thracian: armed('thracian', 'drink'), piper: { b: M, g: 'chiton sash wreath sandals', a: saffron, h: dark, beard: 0, act: 'talk' }, widow: { b: W, g: 'robe cloak hairWoman', a: black, s: black, h: grey, act: 'mourn' },
  king_priam: { b: OLD, g: 'chitonLong girdle cloak crown sandals beardLong', a: blue, s: saffron, h: white, act: 'throne' }, helen: { b: W, g: 'peplos girdle cloak diadem hairWoman sandals armRing', a: bone, s: saffron, h: fair, act: 'weave' }, andromache: { b: W, g: 'peplos girdle hairWoman sandals', a: blue, s: bone, h: dark, act: 'stand' }, cassandra: { b: W, g: 'robe sash hairWoman fillet', a: white, s: madder, h: dark, act: 'ground' }, armourer: { b: G, g: 'kilt beltWide leather boots', a: ash, s: blue, h: dark, beard: 0.7, act: 'hammer', w: 'mace' },
};
const SKIN: C3[] = [[0.62, 0.42, 0.3], [0.55, 0.36, 0.25], [0.48, 0.31, 0.21], [0.68, 0.47, 0.35]];
const kitOf = (w: Way, r: Rng): Kit => { const look: Partial<Look> = { dyeA: w.a ?? undyed, dyeB: w.s ?? bone, hair: w.h ?? r.pick([dark, brown, grey]), beard: w.beard ?? 0, skin: w.skin ?? r.pick(SKIN), pattern: w.pat ?? r.int(0, 4), sweat: 0.2, dirt: 0.15 }; return { body: w.b, face: r.int(0, 7), gear: w.g.split(' ').filter(Boolean), weapon: w.w ?? null, shield: null, look, scale: (w.scale ?? 1) * r.range(0.97, 1.03) }; };
/** Somebody with no name worth asking for. */
export function anyone(side: number, r: Rng, pose = 'stand', old = false): Way {
  const woman = side === 1 && !old && pose !== 'sleep' && r.chance(0.5), a = r.pick([undyed, bone, ochre, madder, sea, olive, ash, blue, saffron]); if (woman) return { b: W, g: `${r.pick(['peplos', 'peplos', 'robe'])} ${r.pick(['girdle', 'sash'])} ${r.pick(['hairWoman', 'hairWoman', 'hairTied'])} sandals`, a, s: r.pick([bone, saffron, blue, madder]), h: r.pick([dark, dark, brown, fair]), act: 'stand' }; if (old) return { b: OLD, g: `robe sandals ${r.pick(['beardLong', 'fillet beardLong', ''])}`, a, h: r.pick([white, grey]), beard: 0.8, act: 'sit' };
  return { b: r.pick([M, M, G, OLD]), g: `${r.pick(side ? ['chiton', 'tunicWool', 'exomis', 'chitonLong'] : ['exomis', 'chiton', 'kilt', 'tunicWool'])} ${r.pick(['belt', 'sash', ''])} ${r.pick(['sandals', 'boots', ''])} ${r.pick(['hairLong', 'hairCurly', 'hairTied', 'felt', 'fillet', ''])}`, a, s: r.pick([bone, madder, sea]), h: r.pick([dark, dark, brown, grey]), beard: r.chance(0.7) ? r.range(0.4, 1) : 0, act: 'stand' };
}
const NAMELESS: Person = { name: '', parent: '', town: '', side: 'achaean', people: '', weapon: '' };
/** Stand someone there who will not fight. */
export function bystander(g: Game, w: Way | Role, side: number, x: number, z: number, yaw: number, r: Rng, y?: number): Fighter | null {
  const role = typeof w === 'string' ? w : null, way = role ? WAYS[role] : (w as Way), who: Person = role ? { ...NAMELESS, name: ROLE_LORE[role].name, side: side ? 'trojan' : 'achaean' } : { ...NAMELESS, side: side ? 'trojan' : 'achaean' }; let f: Fighter; try { f = way.b < 0 ? g.man(way.g, side, x, z, yaw, { person: who }) : g.man(side ? 'levyT' : 'levyA', side, x, z, yaw, { person: who, kit: { spare: null, ...kitOf(way, r) }, voice: { pitch: way.b === W ? 0.9 : way.b === OLD ? 0.35 : r.range(0.3, 0.7), female: way.b === W } }); } catch { return null; }
  if (y !== undefined) f.place(x, z, yaw, y); const B = f.brain!; B.duty = 'still'; B.aware = false; B.act = way.act; f.i.guard = false; f.a.c.act = way.act; f.a.c.actT = r.next() * 9; f.floor = 1; return f;
}
const POSE: Record<string, ActName | ''> = { stand: 'stand', talk: 'talk', sit: 'sit', ground: 'ground', lean: 'lean', squat: 'squat', work: 'hammer', carry: 'carry', sleep: 'sleep', warm: 'warm' };
interface Guest { m: Mark; f: Fighter | null; role: Role | null; way: Way | null }
/** Everyone the builders gave a place to, woken when you come near and forgotten when you go. */
export class Folk {
  readonly g: Game; readonly list: Guest[] = []; private r = new Rng(77); private t = 0; max: number; side: number; ok: (m: Mark) => boolean = () => true; /** they look up when he comes close */ mind = true;
  constructor(g: Game, side: number) { this.g = g; this.side = side; this.max = [15, 22, 32, 44][g.view.q.tier]; for (const m of g.world.marks) if (m.kind === 'npc' || m.kind === 'idle') this.list.push({ m, f: null, role: m.kind === 'npc' ? (m.data?.role as Role) : null, way: null }); }
  private bear(q: Guest) { const m = q.m, d = (m.data ?? {}) as { guard?: boolean; pose?: string; old?: boolean; side?: string }, side = m.x > 230 ? 1 : 0; if (q.role) q.f = bystander(this.g, q.role, side, m.x, m.z, m.yaw, this.r, m.y); else { q.way ??= d.guard ? armed(side ? this.r.pick(['trojan', 'trojan', 'dardanian']) : this.r.pick(['argive', 'mycenaean', 'myrmidon', 'argive'])) : anyone(side, this.r, d.pose, d.old); q.way.act = POSE[d.pose ?? 'stand'] ?? 'stand'; if (d.pose === 'work') q.way.act = this.r.pick(['whet', 'hammer', 'stir', 'wash']); if (d.guard && q.way.act === 'stand') q.way.act = ''; q.f = bystander(this.g, q.way, side, m.x, m.z, m.yaw, this.r, m.y); } if (q.f && q.role) q.f.gift = ''; }
  update(dt: number) {
    const p = this.g.hand.f; this.t -= dt; for (const q of this.list) { const f = q.f; if (!f) continue; if (!f.alive || f.gone) { q.f = null; continue; } f.kx = f.kz = 0; if (this.mind && q.role && f.dist(p) < 2.6 && f.s === ST.free) { const c = f.a.c; c.look = 1; c.lookX = p.x; c.lookY = p.y + 1.55; c.lookZ = p.z; } else f.a.c.look = 0; }
    if (this.t > 0) return; this.t = 0.35; const near = this.list.filter((q) => this.ok(q.m)).map((q) => ({ q, d: Math.hypot(q.m.x - p.x, q.m.z - p.z) + Math.abs(q.m.y - p.y) * 2 })).sort((a, b) => a.d - b.d), keep = new Set(near.slice(0, this.max).filter((n) => n.d < 46).map((n) => n.q)); let made = 0; for (const q of this.list) if (q.f && !keep.has(q)) { const d = Math.hypot(q.m.x - p.x, q.m.z - p.z); if (d > 30 || !this.ok(q.m)) { this.g.W.remove(q.f); q.f = null; } } const up = this.list.filter((q) => q.f).length; for (const n of near) if (!n.q.f && keep.has(n.q) && made < 2 && up + made < this.max) { this.bear(n.q); made++; }
  }
  /** Whoever with something to say is in front of him. */
  before(r = 2.3): Guest | null { const p = this.g.hand.f; let b: Guest | null = null, bd = r; for (const q of this.list) if (q.f && q.role) { const d = q.f.dist(p); if (d < bd && p.facing(q.f) < 1.1 && Math.abs(q.f.y - p.y) < 1.6) { bd = d; b = q; } } return b; }
  near(r = 5): Role[] { const p = this.g.hand.f; return this.list.filter((q) => q.f && q.role && q.f.dist(p) < r).map((q) => q.role!); }
  clear() { for (const q of this.list) { if (q.f && !q.f.gone) this.g.W.remove(q.f); q.f = null; } }
}
void TROOPS;
