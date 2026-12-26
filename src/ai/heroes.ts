// The thirteen, and how each of them fights: three ways apiece, what he does with his hands between one and the next, and what answers him.
import type { Fighter } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import { ST } from '../combat/fighter.ts';
import type { Phrase } from './school.ts';

/** What undoes a phrase of his: a blow turned late, a blow let by, a stab into the arm while it's drawn back (or a step inside a long shaft), a boot, standing still for a lie, a guard simply held, a heavy blow on his shield. */
export type Answer = 'parry' | 'slip' | 'in' | 'kick' | 'wait' | 'guard' | 'shield';
/** The phrase he has begun, as whoever stands in front of him has to read it. */
export interface Sig { id: string; ans: Answer; /** something has come of it already */ paid: boolean; /** a blow of it has been given */ out: boolean; /** and has gone by */ by: boolean }
export interface Stance {
  line: readonly Phrase[]; /** what of a blow gets to him while he has his feet: the rest he goes with, and it costs him his balance */ ride: number; /** the pause he leaves between his attacks, 1 being any man's */ gap: number; /** 0..1 how much he comes on */ bold: number;
  /** what he does with his hands as he begins to fight this way: `swap` arms, `draw` (lets the one fall and takes the other), `cast` (throws it at you, and takes the other), `break` (it snaps, and he has the stump), `shield`, `helm`, `harness` (thrown off) */ do: readonly string[]; /** how he stands while he does it, from character/acts.ts */ act: string;
}
/** How much of him there is when it's only the two of you and nobody is in a hurry, against what there is of him in a crowd: a duel is meant to be long enough to learn something in. The bar over his head is this long; it isn't a trick of any one blow. */
export const GRIT: Record<string, number> = { achilles: 4.1, hector: 4.1, ajax: 2.6, odysseus: 12, diomedes: 7.2, menelaus: 4.1, agamemnon: 3.9, patroclus: 7.2, paris: 11, aeneas: 5.8, sarpedon: 4.4, penthesilea: 5.4, memnon: 5.2 };
/** and of whoever has stood up to him, for the same reason */ const MARROW: Record<string, number> = { achilles: 3.8, hector: 3.3, ajax: 3.9, odysseus: 2.1, diomedes: 3.7, menelaus: 2.8, agamemnon: 2.6, patroclus: 3.3, paris: 3.2, aeneas: 3, sarpedon: 3.9, penthesilea: 3.8, memnon: 3.5 };
export const marrow = (f: Fighter) => (f.hero ? MARROW[f.hero] ?? 1 : 1);
export const gritOf = (f: Fighter) => (f.player ? (f.target?.ring ? marrow(f.target) : 1) : f.ring && f.hero ? (GRIT[f.hero] ?? 1) * WANE[f.phase] : 1);
/** by then you know him, and he's open more often: there's more of the last of him, so that it takes as long */ const WANE = [0.8, 1.15, 1.35];
export const EDGES = [0.66, 0.33] as const;
/** weapon-hand work and the rest for three phases: `ride gap bold act do,do` and then his phrases, up to a blank line. A phrase with a name has a tell and an answer: `weight when !name answer : steps`, the steps as in school.ts. */
const ROWS = `
# achilles
0.42 0.6 0.5 -
4 : t W o
3 : B t_ l
2 : W
5 !long_step slip : S t*
4 !twice parry : t t o~
4 ward : B d~ t
5 answer : t o
2 far !out_of_the_sun slip : L t

0.42 0.5 0.75 regard cast
3 : dr l t
5 !five_fingers parry : r l r l t~
4 !round_the_rim in : S P d*
4 ward : K l r
4 answer : B r l
4 answer : t dl r
3 far !out_of_the_sun slip : L l

0.5 0.4 1 shout shield
3 : r l t
3 : S l r l
5 !no_shore slip : l r l r d*
4 !wrong_foot kick : S dr* W
4 ward : K r l t
4 answer : r l r
4 far !lion slip : L l r d

# hector
0.42 1.1 0.3 -
3 : t W o
3 : W
2 : d t_ J
5 !the_door parry : B d~
4 !come_to_me wait : W r? t
4 ward : B d~
6 answer !turned_back slip : t dr
4 answer : B r l

0.45 1 0.45 post swap
3 : t t_ J
3 : o W t
5 !keep_off in : t J t*
4 !over_the_gate guard : o o~ o~
4 ward : K o t
5 answer : o t
2 far !breaker_of_horses slip : L t

0.5 0.85 0.8 regard helm,swap
3 : r l d~
2 : dr* l
5 !for_the_boy slip : B r l d*
4 !last_gate parry : P d* l
4 ward : K d~ t
5 answer !turned_back slip : t dr l

# ajax
0.55 1.45 0.25 -
3 : t~ W t
3 : B t
4 !ox_hide shield : B B d*
4 !long_ash in : P t*
3 ward : B B d
3 answer : B t

0.55 1.35 0.4 beat draw
3 : d* W
3 : dr l
5 !comes_down parry : P d*
4 !gate_swings kick : B dr* dl*
3 ward : B d*
3 answer : B dr

0.6 1.25 0.6 spent shield
3 : dr l~
2 : l r_ W
5 !felled_oak slip : dr* dl* d*
4 !lifted parry : P r* W
4 far !boundary_stone slip : R
2 : J J R
3 ward : K d*

# odysseus
0.34 0.45 0.65 -
4 !left_shoulder wait : r? t_ l
4 !two_lies wait : t? l_? d t
3 : S t_ l J
3 : J t r
3 ward : K t_ r
5 answer : S l_ t

0.32 0.4 0.75 gather
3 : S t_ t J
3 : r l_ t
5 !sand guard : G t_ l
4 !the_rope kick : K l_ d~
4 !left_shoulder wait : dl? r? t l
4 ward : K t_ l
5 answer : S l_ r

0.36 0.35 0.9 spent
3 : l t_ r
2 : S S t_ l
5 !enough kick : Y t_ dr t
4 !left_shoulder wait : S d? t_ r
3 !sand guard : J G t l
4 ward : K d~ t_
5 answer : t? dr l

# diomedes
0.5 0.8 0.75 -
3 : t o
3 : t_ t
5 !forward slip : t I t t*
4 !not_told_no parry : o t o~
3 ward : B o t
4 answer : t t

0.5 0.7 0.85 regard draw
3 : r l dr
3 : ur dl r~
5 !through slip : I r l dr*
4 !shoulder kick : B r l
3 ward : B l r
4 answer : r l t
2 far : L l

0.58 0.55 1 shout shield
3 : r l t
2 : t dl r l
5 !god_in_it slip : r l r l d*
4 !cut_a_god in : P d* r
4 ward : K r l d
4 answer : dl r l
3 far !through slip : L r l

# menelaus
0.52 1.05 0.4 -
3 : t W o
3 : t_ o
5 !said_and_done parry : P o*
4 !plain_dealing slip : t t*
3 ward : K o~
4 answer : o

0.52 0.95 0.6 beat cast
3 : r l~
3 : dr t
5 !helmet_blow in : P d* W
4 !red_rage parry : dr l dr*
3 ward : K d* t
4 answer : B r

0.6 0.8 0.9 shout break
3 : r l
3 : l r d~
5 !by_the_crest kick : B B r
4 !ten_years slip : l r l d*
4 ward : K r l
4 answer : B l

# agamemnon
0.52 1.3 0.25 -
3 : t J
3 : t~ W
5 !where_he_stands in : t J t*
4 !royal_foot slip : K t
3 ward : K t_
3 answer : t

0.5 1.05 0.5 point shield
3 : dr l~ J
3 : t t_
5 !who_i_am wait : P t? t_
4 !chopping parry : dr* dl*
3 ward : K d*
3 answer : dl r

0.55 0.9 0.8 regard swap
3 : t t_ J
2 : r t
5 !the_knife kick : I t_ t t_
4 !look_behind_you wait : W t? t
3 ward : K t t
3 answer : t r

# patroclus
0.5 0.9 0.5 -
3 : t W o
3 : t_ t
5 !like_him parry : t t o~
4 !nearly_him slip : S t*
3 ward : K t
4 answer : t o
2 far : L t

0.5 0.8 0.65 regard helm,draw
3 : r l
3 : S r t
5 !his_own_way parry : r l r~
4 !physician in : P t_*
3 ward : K t l
4 answer : l r

0.6 0.7 0.9 spent harness
3 : r l r
2 : S t l
5 !fourth_time slip : B r l d*
4 !close_work kick : I l r l
3 ward : B l d
4 answer : r l t

# paris
0.55 1 0.3 -
4 : A
3 : S A
5 !one_to_look_at guard : Q A
5 !over_the_shoulder in : D A

0.5 0.9 0.45 regard swap
3 : t J
3 : S t_ J
5 !not_the_face wait : J r? t_
4 !in_and_out slip : t* J J
3 ward : K J
4 answer : r J

0.6 0.8 0.5 spent swap
3 : A
2 : S S A
5 !the_heel guard : D A
5 !all_of_them in : Q Q A

# aeneas
0.48 1 0.4 -
3 : t W t
3 : r dl
5 !the_weight parry : B dr*
4 !not_today slip : t W t*
3 ward : B d
4 answer : B t

0.48 0.95 0.5 post swap
3 : o t_
3 : t t~
5 !long_road in : t J t*
4 !two_steps guard : t_ o t~
3 far !nobodys_stone slip : R
3 ward : B o
4 answer : t o

0.55 0.8 0.85 pray swap,shield
3 : r l t
2 : dr l W
5 !wanted_alive kick : P dr l d*
4 !who_is_left parry : t dl r~
3 ward : K dl t
4 answer : t r l

# sarpedon
0.5 1 0.5 -
3 : dl dr
3 : r W l
5 !vineyard slip : dr* dl*
4 !the_ladder in : P d*
4 ward : d* d
4 answer : dr l

0.5 0.95 0.6 beat swap
3 : o t
3 : t t_
5 !over_the_wall parry : B o o~
4 !the_beam slip : t* t J
4 ward : K o* t
4 answer : t o
3 far : L o

0.58 0.8 0.9 shout swap,shield
3 : dr dl
3 : r l_ d~
5 !live_forever slip : dr dl dr dl*
4 !river_weed kick : I r l_ W
4 ward : K d* l
4 answer : dr l
3 far : L d

# penthesilea
0.45 0.85 0.55 -
3 : r l
3 : S r l
5 !three parry : r l r~
4 !off_the_ground slip : J J L l
4 ward : S l r
4 answer : l r l

0.45 0.75 0.7 beat
3 : dl r l
2 : S r l S
5 !four_and_a_breath parry : l r l r~
4 !twelve_of_us in : P d*
4 ward : r_ l_ d
4 answer : l r l
3 far : L l r

0.55 0.6 1 shout shield
3 : r l r
2 : S l r l
5 !it_sings slip : r l r l r d
4 !round_and_round kick : S r l S r
4 ward : K r l r
4 answer : l r l r
3 far !off_the_ground slip : L l r

# memnon
0.48 1 0.45 -
3 : S r l_
3 : r_ l
5 !asks_the_shield slip : dr* l
4 !sunwise parry : S r S l~
4 ward : dr* l
4 answer : S l r_

0.48 0.95 0.5 point swap
3 : t W t
3 : t_ o J
5 !dawn_side in : S t*
4 !nine_thousand guard : t_ o t~
4 ward : r_ K o
4 answer : S t o

0.55 0.75 0.9 pray swap,shield
3 : l_ r d~
2 : S r l S r
5 !she_is_watching slip : l_ r_ l d*
4 !brothers_notch parry : S dr* l r~
4 ward : K r l
4 answer : S l r
3 far : L l r
`;
export const build = (read: (s: string) => readonly Phrase[]): Record<string, readonly Stance[]> => Object.fromEntries(ROWS.trim().split('# ').filter(Boolean).map((h) => { const nl = h.indexOf('\n'), id = h.slice(0, nl).trim(); return [id, h.slice(nl + 1).trim().split('\n\n').map((b): Stance => { const [top, ...l] = b.trim().split('\n'), [ride, gap, bold, act = '-', does = ''] = top.split(' '); return { ride: +ride, gap: +gap, bold: +bold, act: act === '-' ? '' : act, do: does ? does.split(',') : [], line: read(l.join('\n')) }; })]; }));
/** What is left to him when he has to change, as a share of his blood. Among many men he changes once; alone with somebody, twice. */
export const edge = (f: Fighter) => (f.phase > 1 ? 0 : f.ring ? EDGES[f.phase] : f.phase ? 0 : 0.5);
/** And until he has had his moment to change, he doesn't go much below it, whatever is done to him on his back. */
export const least = (f: Fighter) => (f.ring && f.brain ? (f.phase < 2 ? (edge(f) - 0.08) * f.hpMax : f.brain.owes ? 0.07 * f.hpMax : 0) : 0);
/** Is it between the two of them? Those who stand in a ring and shout don't count. */
export function alone(f: Fighter, t: Fighter | null, W: War): boolean { if (W.sport || !t || !(t.player || f.brain?.duty === 'duel')) return false; let n = 0; for (const m of W.men) if (m !== f && m !== t && m.up && !m.out && m.brain && m.brain.duty !== 'ring' && m.brain.duty !== 'still' && m.dist(f) < 9) n++; return n <= (f.brain?.only === t ? 2 : 0); }
/** He has his feet, his wits and something in front of him: whatever arrives, he goes with it. */
export const poised = (t: Fighter, by: Fighter | null) => t.s !== ST.reel && t.s < ST.down && t.s !== ST.recover && !(t.s === ST.flinch && t.beaten) && t.fooled <= 0 && t.loose <= 0 && t.daze < 0.7 && t.bal > t.balMax * 0.12 && !t.bare && !(by && t.facing(by) > 1.5);
