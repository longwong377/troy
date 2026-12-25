// How men were taught to fight. Every arm has its phrases, every hero his own, and a phrase can be learned by the man in front of it.
import type { Fighter } from '../combat/fighter.ts';
import type { BlowKind } from '../combat/path.ts';
import { rnd } from '../core/math.ts';

/** One thing done: a blow (with how long it is held back), or a movement of the feet, the boot or the shield. */
export interface Step { k: BlowKind | 'kick' | 'bash' | 'round' | 'off' | 'in' | 'leap' | 'watch'; dx: number; dy: number; /** height it goes for, 0 when he may choose */ at: number; /** seconds held at the top */ hold: number; fake: boolean }
export interface Phrase { w: number; steps: readonly Step[]; /** only against a raised shield, after turning a blow, on a man who is open, from a run, or when nothing else is on */ when: '' | 'ward' | 'answer' | 'open' | 'far' }
export interface School { line: readonly Phrase[]; /** what he turns to when half his blood is gone */ late?: readonly Phrase[]; /** share of his attacks that are a phrase and not a whim */ keep: number }

/** Blows by where they come from, seen by the man who strikes: r l level, dr dl falling, d straight down, ur ul rising; t stab, t_ low stab, o over the rim. */
const CUT: Record<string, readonly [BlowKind, number, number, number]> = { r: ['slash', 1, -0.1, 0], l: ['slash', -1, -0.1, 0], dr: ['slash', 0.7, -0.7, 0], dl: ['slash', -0.7, -0.7, 0], d: ['slash', 0.08, -1, 1.55], ur: ['slash', 0.6, 0.75, 0], ul: ['slash', -0.6, 0.75, 0], r_: ['slash', 1, 0.05, 0.72], l_: ['slash', -1, 0.05, 0.72], t: ['thrust', 0, -0.01, 1.22], t_: ['thrust', 0, -0.01, 0.78], o: ['over', 0, -1, 1.52] };
const FEET: Record<string, Step['k']> = { K: 'kick', B: 'bash', S: 'round', J: 'off', I: 'in', L: 'leap', W: 'watch' };
/** `3 ward: K dr* l` : weight, when, steps. After a blow: `~` a beat late, `*` drawn back for weight, `?` shown and not given. */
const read = (s: string): readonly Phrase[] => s.trim().split('\n').map((l) => { const [head, body] = l.split(':'), [w, when = ''] = head.trim().split(' '); return { w: +w, when: when as Phrase['when'], steps: body.trim().split(' ').map((q): Step => { const m = /^([a-z_]+|[A-Z])([~*?]?)$/.exec(q); if (!m) throw new Error(`phrase: ${q}`); const c = CUT[m[1]]; if (!c && !FEET[m[1]]) throw new Error(`phrase: ${q}`); return c ? { k: c[0], dx: c[1], dy: c[2], at: c[3], hold: m[2] === '*' ? 0.62 : m[2] === '~' ? 0.26 : 0, fake: m[2] === '?' } : { k: FEET[m[1]], dx: 0, dy: 0, at: 0, hold: 0, fake: false }; }) }; });

/** What each arm is for. */
const ARMS: Record<string, School> = {
  // short sword and shield: in behind the rim, under and over
  sword: { keep: 0.5, line: read(`3 : r l\n3 : t_ dl\n2 : l r t\n2 : ur dl~\n2 ward: K d\n2 ward: B t_\n2 answer: t\n2 answer: l dr\n1 : r? t_\n1 open: d*`) },
  spear: { keep: 0.55, line: read(`4 : t\n3 : o t_\n3 : t_ o\n2 : t t~\n2 ward: K o\n2 ward: o o\n2 answer: t t\n1 : t? o\n1 : t J\n1 open: o*`) },
  pole: { keep: 0.55, line: read(`3 : t t_\n3 : t J t\n2 : l_ t\n2 : o~ r\n2 ward: r_ o\n2 answer: t\n1 open: d*`) },
  two: { keep: 0.55, line: read(`3 : dr*\n3 : dr l\n2 : l r\n2 : r_ d~\n2 ward: d*\n2 ward: K dl*\n2 answer: r\n1 : dl? r_\n1 open: d*`) },
  fist: { keep: 0.4, line: read(`3 : r l\n2 : l r l\n2 ward: K r\n1 : t t\n1 open: d`) },
};
/** Some arms are a trade of their own, and a man who carries one has been taught what it is for: read the hand, and you know what is coming. */
const TRADES: Record<string, School> = {
  // nothing to cut with and nothing to stab with: everything is weight, and weight takes its time
  club: { keep: 0.7, line: read(`4 : d*\n3 : dr* l\n2 : r_* W\n3 ward: d* d*\n2 ward: K dr*\n2 answer: r\n2 open: d*`) },
  mace: { keep: 0.7, line: read(`3 : d r\n3 : dr~ dl~\n2 : r_ d*\n4 ward: d* B\n2 ward: B d\n3 answer: d\n2 open: d*`) },
  // hook the rim, drag it down, and come back over the top of it
  axe: { keep: 0.7, line: read(`3 : dr l\n3 : r~ d\n2 : ul dr*\n4 ward: d* r\n3 ward: dr* l\n2 answer: l dr\n2 open: d*`) },
  khopesh: { keep: 0.75, line: read(`4 : r l_\n3 : S r l\n2 : ur dl\n5 ward: dr* l\n3 ward: dl* r_\n3 answer: S r\n2 open: d*`) },
  // swung from the shoulder like a cleaver, in pairs, with the whole arm
  kopis: { keep: 0.7, line: read(`4 : dr dl\n3 : dl~ dr\n2 : r_ d*\n3 ward: d* dl\n2 ward: K dr*\n3 answer: dr\n2 open: d*`) },
  // inside your arms or nowhere
  dagger: { keep: 0.75, line: read(`4 : I t_ t\n3 : S t t_ t\n2 : r? t_\n3 : J I t_\n4 ward: S t_ t\n2 ward: K t t\n4 answer: t t_\n2 open: t t t`) },
  // one long line and the feet behind it
  rapier: { keep: 0.75, line: read(`4 : t J\n3 : t? t_\n3 : J t t\n2 : t* W\n3 ward: t_ o\n3 answer: t t\n2 open: t*`) },
  longsword: { keep: 0.65, line: read(`3 : dr l t\n3 : r~ l\n2 : ur d\n3 ward: K dl*\n2 ward: r_ d\n3 answer: l t\n1 open: d*`) },
};
TRADES.sagaris = TRADES.axe;
/** A people's habits, laid over the arm they carry. */
const PEOPLES: Record<string, readonly Phrase[]> = {
  myrmidon: read(`5 : r l r\n4 : t_ dl r\n3 : S l r\n4 ward: B l r\n4 answer: l r l\n2 far: L r`),
  spartan: read(`5 : I o o t_\n4 : B t o\n3 : W\n5 ward: B B o\n4 answer: o t_`),
  argive: read(`5 : t t\n4 : o t_\n3 : W t\n4 ward: o o\n4 answer: t o\n2 : t J`),
  mycenaean: read(`5 : d* W\n4 : I dr* t\n4 ward: B d*\n4 answer: B dr*\n3 : W`),
  ithacan: read(`5 : S t_ J\n4 : r? t_ J\n4 : J S l_\n5 ward: K t_ J\n4 answer: S t`),
  cretan: read(`4 : J t\n4 : t_ J J\n3 ward: K J`),
  arcadian: read(`6 : d* d*\n4 : I dr* r_\n5 ward: d* K d\n3 answer: r*\n3 far: L d`),
  salaminian: read(`5 : I d* d\n4 : dr* dl*\n6 far: L d\n5 ward: K dr*\n4 answer: dr l_`),
  trojan: read(`5 : B t_ r\n4 : t dr\n3 : W\n5 ward: B t_\n6 answer: t dr\n3 : B l t`),
  dardanian: read(`5 : t W t\n4 : dr l t\n4 : r? l\n4 ward: r_ d\n5 answer: l t`),
  lycian: read(`5 : J J\n4 : S r l_ J\n4 ward: dr* l J\n4 answer: S r`),
  thracian: read(`6 : l_* d\n5 : l_ r_ d*\n4 : J r_*\n5 ward: d* l_\n4 answer: l_ d\n3 far: L l_`),
  amazon: read(`5 : r l r l\n5 : S r l S\n3 far: L l r\n4 ward: S l r\n5 answer: r l r`),
  ethiopian: read(`5 : S r l_ S\n4 : S S r\n6 ward: dr* l r\n5 answer: S l r_`),
  phrygian: read(`5 : dr* l dr\n4 : ul d*\n5 ward: dr* dr\n4 answer: l dr`),
};
const HEROES: Record<string, School> = {
  // nothing wasted: a step to the side, and the point where you were not looking. Hurt, he comes through the air.
  achilles: { keep: 0.93, line: read(`4 : t W o\n3 : B t_ l\n3 : W\n2 : S t dl\n4 ward: B d~ t\n2 ward: K l r\n5 answer: t o\n4 answer: B r l\n3 answer: t dl r\n2 far: L t`), late: read(`4 : B r l t d*\n3 : t W t_ o\n2 far: L t l\n3 ward: K o t\n5 answer: t dr l\n3 answer: S r l t\n2 : dr* l r`) },
  // the shield first and always; he lets you come, and answers. At the last he stops waiting.
  hector: { keep: 0.9, line: read(`3 : t W o\n3 : B t_ o\n3 : W\n4 ward: B d~\n5 answer: t o\n4 answer: B r l\n2 : o t_ J`), late: read(`4 : B r l d*\n3 : o o t_ B\n3 ward: K o t\n4 answer: t dr l\n2 far: L t\n2 : dr* l r`) },
  // a wall that walks
  ajax: { keep: 0.92, line: read(`4 : B d*\n3 : t~ B t\n3 : dr* W\n4 ward: B B d\n3 answer: B dr\n2 : K dl*`), late: read(`4 : B B d* r\n3 : d* d*\n3 ward: K B d*\n3 answer: B t t\n2 : l r_ d*`) },
  // never the blow he shows you
  odysseus: { keep: 0.94, line: read(`4 : r? t_\n4 : t? l_ d\n3 : J t\n3 : S t_ J\n3 ward: K t_\n4 answer: S l_\n2 : W`), late: read(`4 : dl? r? t\n3 : K l_ d~\n3 : S S t_\n3 ward: K d? t_\n4 answer: t? dr\n2 : J J t~`) },
  // does not know how to stop
  diomedes: { keep: 0.9, line: read(`4 : r l dr\n3 : t l r d\n3 : ur dl r~\n3 ward: B l r\n3 answer: r l t\n2 far: L l`), late: read(`5 : r l r l d*\n4 : t dl r l t\n3 ward: K r l d\n3 far: L r l r\n3 answer: dl r l`) },
  menelaus: { keep: 0.88, line: read(`4 : o o\n3 : t_ dl*\n3 : r l~\n3 ward: K o~\n3 answer: o\n2 : B t`), late: read(`4 : o o o\n3 : dr* dl*\n3 ward: K d* t\n3 answer: B o o`) },
  // strikes like a man chopping at a door, from as far off as he can
  agamemnon: { keep: 0.88, line: read(`4 : d* J\n3 : t J\n3 : dr l~ J\n3 ward: K d*\n2 answer: r`), late: read(`4 : d* r l*\n3 : K K d*\n3 ward: B d*\n2 answer: dl r`) },
  patroclus: { keep: 0.88, line: read(`4 : r l\n3 : t t_ l\n3 : S r\n3 ward: K t\n3 answer: l r`), late: read(`4 : r l r d\n4 far: L r\n3 : S t l r\n3 ward: B l d\n3 answer: r l t`) },
  // would rather be elsewhere, and is quick about it
  paris: { keep: 0.9, line: read(`4 : t J\n3 : J l\n3 : S t_ J\n2 ward: K J\n3 answer: r J`), late: read(`4 : J J\n3 : S S l J\n3 : r? J t_\n2 ward: K J J\n3 answer: l r`) },
  aeneas: { keep: 0.88, line: read(`4 : t W t\n3 : o t_\n3 : r dl\n3 ward: B o\n4 answer: B t`), late: read(`4 : B t o r\n3 : t t t~\n3 ward: B B o\n4 answer: t o t_`) },
  // goes for the shield until there is no shield
  sarpedon: { keep: 0.9, line: read(`4 : o t\n3 : dl dr\n2 : t o*\n4 ward: o* o\n3 answer: o l`), late: read(`4 : o l o* t_\n4 far: L o\n3 ward: K o* t\n4 answer: t o dr`) },
  // each stroke pays for the next, and the last is the quickest
  penthesilea: { keep: 0.92, line: read(`4 : r l r\n3 : dl r l d\n3 : S r l\n3 ward: r_ l_ d\n3 answer: l r l`), late: read(`5 : r l r l r d\n4 : S l r l dr\n3 far: L l r l\n3 ward: K r l r l`) },
  memnon: { keep: 0.92, line: read(`4 : S t S t\n3 : t_ o J\n3 : r_ t\n3 ward: K t t\n4 answer: S t o`), late: read(`4 : S t S t S o\n3 : l_ r_ t d\n3 ward: r_ K o t\n3 far: L t t\n4 answer: S o t_ t`) },
};
/** The same phrase with a shaft in the hand: level cuts go straight in, falling ones over the rim. */
const SHAFT = new Map<Step, Step>(); const st = (n: string, q: Step): Step => { const c = CUT[n]; return { ...q, k: c[0], dx: c[1], dy: c[2], at: c[3] }; };
const shaft = (q: Step): Step => { if (q.k !== 'slash') return q; let s = SHAFT.get(q); if (!s) SHAFT.set(q, s = st(q.dy < -0.5 ? 'o' : q.at > 0 && q.at < 0.9 ? 't_' : q.dx > 0 ? 't' : 'o', q)); return s; };
export const schoolOf = (f: Fighter): School => (f.hero && HEROES[f.hero]) || TRADES[f.a.wdef.id] || ARMS[f.a.wdef.guard] || ARMS.sword;
/** Choose what to do next, seeing how the other man stands. */
export function phrase(f: Fighter, t: Fighter, o: { answer?: boolean; far?: boolean; sk: number }): readonly Step[] | null {
  const S = schoolOf(f), hurt = !!S.late && f.hp < f.hpMax * 0.52, own = hurt ? S.late! : S.line, w = f.a.wdef, when = o.far ? 'far' : o.answer ? 'answer' : t.open || t.s >= 13 ? 'open' : t.ward ? 'ward' : ''; if (!o.far && rnd.next() > S.keep * (f.hero ? 1 : PEOPLES[f.gift] ? 1 + 0.4 * o.sk : 0.35 + 0.9 * o.sk)) return null;
  const all = !f.hero && PEOPLES[f.gift] ? [...own, ...PEOPLES[f.gift]] : own, fits = (p: Phrase) => p.steps.every((s) => (s.k !== 'bash' || f.a.shield) && (s.k !== 'thrust' && s.k !== 'over' || w.stab > 0.3)), pick = (k: string) => { const q = all.filter((p) => p.when === k && fits(p) && (o.sk > 0.45 || !p.steps.some((s) => s.fake))); let n = q.reduce((s, p) => s + p.w, 0) * rnd.next(); for (const p of q) { n -= p.w; if (n <= 0) return f.hero && (w.guard === 'spear' || w.guard === 'pole') ? p.steps.map(shaft) : p.steps; } return null; };
  return pick(when) ?? (o.far ? null : pick(''));
}
/** The point where a hero changes how he fights. */
export const turns = (f: Fighter) => (!!f.hero && !!HEROES[f.hero]?.late || !!f.turnedAt) && f.hp > 0 && f.hp < f.hpMax * 0.52;
export { HEROES };
