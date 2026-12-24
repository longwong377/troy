// What is said and seen at the great moments of the twelve parts.
import type { Fighter } from '../combat/fighter.ts';
import { at3, close, over, type Take, two, wide } from './film.ts';
import type { Telling } from './song.ts';

/** Hearth, stool and door of the lodge of Achilles, inside. */
export const LODGE = { hearth: [-345, -309.6], stool: [-343.4, -309.8, -Math.PI / 2], kneel: [-344.35, -309.75, Math.PI / 2], door: [-345, -304.6, Math.PI] } as const;

/** Eyes on top of the wall near here, just past the edge of it: x, y, z. */
const top = (t: Telling, z: number): [number, number, number] => { let b: { x: number; y: number; z: number } | null = null, d = 1e9; for (const m of t.g.world.marks) if (m.kind === 'rampart' && m.x < 322 && m.x > 270) { const q = Math.abs(m.z - z) + Math.abs(m.x - 300) * 0.3; if (q < d) { d = q; b = m; } } return b ? [b.x - 1.5, b.y + 1.9, b.z] : [296, 13, z]; };

export const TAKES = {
  landing: (_t: Telling, m: Fighter, p: Fighter): Take[] => [
    { cam: wide([p.x - 30, 5, p.z + 22], [p.x + 26, 5, p.z], { by: [9, -1.4, -6], fov: 40, high: true }), T: 5.5, blur: 0 },
    { cam: close(m, { a: -0.7, d: 1.15 }), say: ['Protesilaus', 'The priest says that the first man on that sand stays there. You all heard him. You needn’t look at your feet.'] },
    { cam: close(p, { a: 0.6, d: 1.1 }), say: ['You', 'Perhaps he meant some other sand.'] },
    { cam: over(p, m, { s: 1, d: 1.0 }), say: ['Protesilaus', 'Perhaps he did. Hold my cloak.'] },
  ],
  until_dark: (t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: over(p, f, { s: -1, d: 2.1, h: 0.35, fov: 44 }), blur: 0.1, say: ['The heralds', 'That is all the light there is. Nobody fights by ear.'] },
    { cam: close(f, { a: 0.6, d: 1.2 }), say: ['Ajax', 'They told me that you were taller.'] },
    { cam: over(f, p, { s: -1 }), say: ['You', 'They told me the same about you. They were right.'] },
    { cam: close(f, { a: 0.35, d: 1.05 }), T: 3, say: ['Ajax', 'Hah!'] },
  ],
  /** Going home, each with something that belongs to the other. */
  parted: (_t: Telling, f: Fighter, p: Fighter): Take[] => { const x = (f.x + p.x) / 2, z = (f.z + p.z) / 2; return [{ cam: wide([x - 2, 9, z - 15], [x, 1, z], { by: [0, 5, -5], fov: 36 }), T: 5.5, blur: 0 }]; },
  two_husbands: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: wide([p.x + (f.x - p.x) * 0.5 + 9, 6.5, p.z - 13], [(p.x + f.x) / 2, 1, (p.z + f.z) / 2], { by: [-5, -3, 3], fov: 38 }), T: 4.5, blur: 0 },
    { cam: close(f, { a: 0.6 }), say: ['Paris', 'Menelaus. You’re looking well.'] },
    { cam: close(p, { a: -0.6 }), say: ['You', 'That is my cup-bearer’s belt.'] },
    { cam: close(f, { a: 0.6, d: 0.95 }), say: ['Paris', 'Is it? I’m sorry. There was so much to carry.'] },
    { cam: over(p, f, { s: 1 }), T: 2.4 },
  ],
  hector_gate: (_t: Telling, h: Fighter): Take[] => [{ cam: close(h, { a: 0.8, d: 1.3 }), say: ['Hector', 'It’s a door. Men made it.'] }],
  gate_down: (t: Telling, h: Fighter): Take[] => [
    { cam: wide([h.x + 5.5, 1.0, h.z + 3.2], [h.x, 1.6, h.z], { by: [-1.4, -0.2, -0.6], fov: 46 }), T: 2.4, blur: 0.1, on: () => { h.a.c.act = 'haul'; h.a.c.actT = 0; } },
    { cam: wide([-240, 1.5, h.z - 1], [h.x, 1.8, h.z], { by: [1.5, 0, 0], fov: 44 }), T: 3.2, blur: 0, on: () => { h.a.c.act = 'shout'; h.a.c.actT = 0; t.g.snd?.play('gate_boom', { gain: 1 }); t.g.eye.shake(1); for (let i = 0; i < 7; i++) t.g.W.h.dust?.(-231.5 + i * 0.2, h.y + 0.3 + (i % 3), h.z - 2.5 + i * 0.8, 3, 0); t.g.snd?.cry('effort', h.voice, { x: h.x, y: h.y + 1.6, z: h.z, force: 1 }); } },
  ],
  ship_lit: (t: Telling): Take[] => [
    { cam: wide([-379, 1.2, -2], [-391, 4, -12], { by: [2.2, 0.8, 1.5], fov: 50 }), T: 4.5, blur: 0, on: () => { t.g.snd?.play('fire_flare', { x: -390, y: 2, z: -12, gain: 1 }); } },
    { cam: close(t.p, { a: 0.6, d: 1.05 }), say: ['Ajax, from the deck above', 'Not her! You’ll not have this one!'] },
  ],
  patroclus: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: two(f, p, { s: 1, d: 2.4, h: 0.9 }), T: 2.6 },
    { cam: close(f, { a: 0.6, d: 1.05 }), say: ['Hector', 'Let me see your face.'] },
    { cam: close(p, { a: -0.5, d: 0.95 }), T: 3 },
    { cam: close(f, { a: 0.6, d: 0.95 }), say: ['Hector', 'You’re nobody I know.'] },
    { cam: close(p, { a: -0.5, d: 0.9 }), say: ['You', 'No. I should have liked that better, too.'] },
  ],
  patroclus_end: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: two(p, f, { s: -1, d: 1.9, h: 0.75, look: 0.9 }), say: ['You', 'He’ll come for you, you know. You ought to be going.'] },
    { cam: close(f, { a: -0.55, d: 1.0 }), say: ['Hector', 'I live here.'] },
    { cam: wide([p.x - 7, 5, p.z - 9], [p.x, 0.6, p.z], { by: [-3, 5, -4], fov: 38 }), T: 4.5, blur: 0 },
  ],
  river: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: over(p, f, { d: 1.6, h: 0.25, fov: 32 }), T: 3.4, blur: 0.15 },
    { cam: close(f, { a: 0.5, d: 1.15 }), say: ['Achilles', 'You’re the first today who hasn’t asked me for anything.'] },
    { cam: close(p, { a: -0.6 }), say: ['You', 'Would it help?'] },
    { cam: close(f, { a: 0.35, d: 0.95 }), say: ['Achilles', 'No.'] },
  ],
  river_up: (_t: Telling, f: Fighter): Take[] => [
    { cam: wide([-60, 2.2, 7], [f.x, 1.6, f.z], { by: [-3, 1.4, -2], fov: 44 }), T: 4.2, blur: 0, say: ['A man on the bank', 'It’s standing up. Look at it. The river’s standing up!'] },
    { cam: close(f, { a: 0.7, d: 1.7 }), T: 3, blur: 0.2 },
  ],
  at_gate: (t: Telling, p: Fighter): Take[] => [
    { cam: wide(top(t, 18), [p.x, p.y + 1, p.z], { high: true, by: [-1.5, -1, -2], fov: 30 }), T: 5, blur: 0, verse: 'From up here he is quite small. The whole city has come to look at how small he is.' },
    { cam: close(p, { a: 0.5, d: 1.05 }), T: 3 },
  ],
  hector_out: (t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: wide([286, 1.3, -5], [305, 3.2, 0], { by: [-2, 0.3, 1], fov: 40 }), T: 5, blur: 0 },
    { cam: close(f, { a: -0.6, d: 1.5 }), T: 2.6, blur: 0.25 },
    { cam: wide(top(t, -20), [290, t.g.world.y(290, 0) + 1, 0], { high: true, by: [-1, 0, 3], fov: 34 }), T: 3.4, blur: 0, on: () => { t.g.world.gate('scaean', false); f.place(289, 1, -Math.PI / 2, t.g.world.y(289, 1)); } },
    { cam: over(p, f, { s: 1 }), say: ['Hector', 'I’ll make a bargain. Whoever wins, he gives the other one back.'] },
    { cam: close(p, { a: -0.5, d: 0.95 }), say: ['You', 'You had the other one. You took his armour off him in the road.'] },
  ],
  hector_turns: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: close(f, { a: 0.6, d: 1.15 }), say: ['Hector', 'That’s enough running. Let us see what there is.'] },
    { cam: two(p, f, { s: 1, d: 3.4, h: 0.8, look: 1.3 }), T: 2.6, blur: 0.1 },
  ],
  hector_dead: (t: Telling, f: Fighter, p: Fighter): Take[] => { const d = f.a.doll, x = d?.cx ?? f.x, z = d?.cz ?? f.z; return [
    { cam: wide(top(t, 14), [x, f.y + 0.4, z], { high: true, by: [-1, -0.6, -2], fov: 32 }), T: 4.6, blur: 0, verse: 'Nobody on the wall says anything. Then somebody does; and it isn’t a word.' },
    { cam: close(p, { a: 0.55, d: 1.0 }), T: 3.6 },
  ]; },
  king_in: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: over(f, p, { s: -1, d: 1.2, h: 0.2, fov: 40 }), T: 3.6, blur: 0.2 },
    { cam: close(f, { a: -0.5, d: 1.05 }), say: ['Achilles', 'How did you get in here?'] },
    { cam: close(p, { a: 0.5, d: 1.0 }), say: ['You', 'I walked. Nobody stops an old man. They think that somebody else must have sent him.'] },
    { cam: close(f, { a: -0.35, d: 0.95 }), say: ['Achilles', 'Do you know who I am?'] },
    { cam: close(p, { a: 0.4, d: 0.9 }), T: 3.4, say: ['You', 'Yes.'] },
  ],
  king_kneels: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: two(p, f, { s: 1, d: 1.7, h: 0.95, look: 0.85, fov: 36 }), T: 4, blur: 0.25, glide: 1.2 },
    { cam: close(p, { a: 0.7, d: 0.95 }), T: 3 },
    { cam: close(f, { a: -0.4, d: 0.95 }), say: ['Achilles', 'Get up. Please. You’ll be cold on that floor.'] },
  ],
  king_answered: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: wide([-346.6, 1.1, -312.8], [-343.9, 0.85, -309.8], { by: [-0.4, 0.25, -0.7], fov: 44, over: 12 }), T: 5, blur: 0.1 },
    { cam: close(f, { a: -0.45, d: 0.95 }), say: ['Achilles', 'How many days will you want, for it?'] },
    { cam: close(p, { a: 0.5, d: 0.9 }), say: ['You', 'Nine to weep in. One to burn him. One for the mound. On the twelfth we can fight again, if we have to.'] },
    { cam: close(f, { a: -0.3, d: 0.9 }), say: ['Achilles', 'Twelve, then. I’ll hold them for twelve. Eat something. They’ll be a while washing him.'] },
    { cam: wide([-346.6, 1.35, -313.4], [-343.9, 0.8, -309.8], { by: [-0.3, 0.5, -0.5], fov: 46, over: 9 }), T: 4.6, blur: 0 },
  ],
  quarrel: (_t: Telling, a: Fighter, b: Fighter): Take[] => [
    { cam: two(a, b, { s: 1, d: 2.2 }), say: ['Menelaus', 'He cut in at the turn! Everyone saw it!'], blur: 0.2 },
    { cam: close(b, { a: 0.6 }), say: ['Antilochus', 'I’m younger than you are. It gets away from one.'] },
    { cam: close(a, { a: -0.6 }), say: ['Menelaus', 'Put your hand on the horse, and swear that you didn’t!'] },
    { cam: close(b, { a: 0.5, d: 0.95 }), say: ['Antilochus', 'Have the mare. Have any of them. I only wanted to have won something.'] },
  ],
  queen_meets: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: over(p, f, { d: 1.7, h: 0.2, fov: 34 }), T: 3.6, blur: 0.15 },
    { cam: close(f, { a: 0.55, d: 1.15 }), say: ['Achilles', 'Go home. I don’t want to.'] },
    { cam: close(p, { a: -0.55 }), say: ['You', 'Nor did your friend, I expect.'] },
    { cam: close(f, { a: 0.4, d: 0.95 }), T: 2.6 },
  ],
  queen_seen: (_t: Telling, f: Fighter, p: Fighter): Take[] => [
    { cam: close(p, { a: -0.5, d: 1.0 }), T: 4 },
    { cam: close(f, { a: 0.45, d: 0.95 }), say: ['Achilles', 'Oh.'], T: 3.4 },
    { cam: two(p, f, { s: 1, d: 3.0, h: 1.2 }), T: 4.5, blur: 0.12 },
  ],
  down_rope: (_t: Telling, x: number, z: number): Take[] => [
    { cam: at3(x, 5, z, { d: 13, h: 1.2, fov: 56, from: -Math.PI / 2 }), T: 5, blur: 0, verse: 'They have hung flowers round its neck. Every one of them has gone home to bed.' },
  ],
  light: (t: Telling, p: Fighter): Take[] => [
    { cam: close(p, { a: 0.6, d: 1.15 }), T: 3 },
    { cam: wide(top(t, 16), [30, 6, 0], { high: true, by: [-1.5, 0.5, -1], fov: 36 }), T: 6.5, blur: 0, verse: 'Nothing. Nothing. And then, a long way off, where there should only have been sea: a light.' },
    { cam: wide([318, 2.2, 6.5], [296, 2.4, 0], { by: [2, 0.8, -1.5], fov: 48 }), blur: 0, T: 5, say: ['Odysseus', 'There. It’s out of our hands.'] },
  ],
  altar: (_t: Telling, k: Fighter, n: Fighter): Take[] => [
    { cam: two(k, n, { s: 1, d: 1.6, h: 1.0, look: 0.95 }), T: 3.4, blur: 0.2, verse: 'He had put his armour on. It was forty years old, and somebody had had to help him with the straps.' },
    { cam: close(k, { a: 0.6, d: 1.05 }), say: ['Priam', 'You will be somebody’s son. I expect that he’s proud of you.'] },
    { cam: close(n, { a: -0.5, d: 1.0 }), say: ['Neoptolemus', 'I never met him.'] },
    { cam: close(k, { a: 0.45, d: 0.92 }), say: ['Priam', 'I did. He gave me something to eat.'] },
  ],
  altar_after: (t: Telling): Take[] => [{ cam: close(t.p, { a: 0.5, d: 1.0 }), T: 4.5 }],
  reeds: (_t: Telling, p: Fighter): Take[] => [
    { cam: wide([p.x - 13, 1.5, p.z - 1], [300, 34, -10], { by: [-3, 0.6, -1.5], fov: 40, over: 11 }), T: 6.5, blur: 0, verse: 'Nobody had told them not to look back. They all do.' },
    { cam: close(p, { a: 0.6, d: 1.05 }), T: 3.2 },
    { cam: wide([p.x - 9, 1.2, p.z + 4], [p.x, 1.3, p.z], { by: [-2, 0.3, 0.8], fov: 40 }), T: 5, blur: 0, say: ['The old man', 'Mind the step.'] },
  ],
} as const;
