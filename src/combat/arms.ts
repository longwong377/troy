// What the smiths know: weight, balance and edge of every weapon, and what each shield and plate will stop.
export type Guard = 'sword' | 'spear' | 'two' | 'pole' | 'bow' | 'fist';
export interface WeaponDef {
  id: string; /** plain name for poems and menus */ name: string; guard: Guard; hands: 1 | 2; /** kg */ mass: number;
  /** metres from grip along +y: where the edge starts, the point, and the butt */ edge0: number; tip: number; butt: number;
  /** how well it cuts, pierces and breaks, 1 = a good sword cut / spear point / heavy club */ cut: number; stab: number; blunt: number;
  /** seconds: full wind-up, strike, recovery */ wind: number; strike: number; recover: number;
  /** stamina per blow */ cost: number; /** second hand along the haft */ left?: number; /** width of the head for contact, m */ thick?: number;
  /** damage to shields and hafts */ wreck: number; /** can be thrown, muzzle speed */ throw?: number; /** arc weapons only stab well when false */ thrusty: number; /** hooks shields down */ hook?: boolean; /** straight edge only at the head */ head?: number; twohandable?: boolean;
}
const W = (id: string, name: string, guard: Guard, hands: 1 | 2, mass: number, edge0: number, tip: number, butt: number, cut: number, stab: number, blunt: number, wind: number, strike: number, recover: number, cost: number, wreck: number, thrusty: number, o: Partial<WeaponDef> = {}): WeaponDef => ({ id, name, guard, hands, mass, edge0, tip, butt, cut, stab, blunt, wind, strike, recover, cost, wreck, thrusty, ...o });
export const WEAPONS: Record<string, WeaponDef> = {
  xiphos: W('xiphos', 'short sword', 'sword', 1, 0.75, 0.08, 0.61, -0.08, 1.08, 1.22, 0.3, 0.25, 0.165, 0.22, 7, 0.6, 1.1),
  longsword: W('longsword', 'long sword', 'sword', 1, 1.0, 0.08, 0.76, -0.08, 1.12, 1.0, 0.35, 0.33, 0.21, 0.32, 10, 0.65, 0.95, { twohandable: true }),
  kopis: W('kopis', 'curved sword', 'sword', 1, 1.0, 0.10, 0.61, -0.07, 1.35, 0.55, 0.45, 0.34, 0.20, 0.34, 10.5, 0.85, 0.5),
  khopesh: W('khopesh', 'sickle sword', 'sword', 1, 1.1, 0.24, 0.56, -0.07, 1.3, 0.3, 0.5, 0.36, 0.21, 0.35, 11, 0.8, 0.2, { hook: true }),
  rapier: W('rapier', 'thrusting sword', 'sword', 1, 0.9, 0.08, 0.94, -0.09, 0.80, 1.60, 0.25, 0.28, 0.17, 0.25, 7.5, 0.45, 1.3),
  dagger: W('dagger', 'dagger', 'sword', 1, 0.35, 0.05, 0.31, -0.06, 0.85, 1.55, 0.2, 0.16, 0.135, 0.16, 4, 0.2, 1.2),
  dory: W('dory', 'spear', 'spear', 1, 1.6, 1.24, 1.455, -0.92, 0.55, 1.12, 0.55, 0.36, 0.19, 0.35, 9.5, 0.7, 1.4, { throw: 17 }),
  enchos: W('enchos', 'great spear', 'pole', 2, 2.4, 1.64, 1.95, -1.04, 0.75, 1.2, 0.8, 0.43, 0.21, 0.48, 13.5, 1.0, 1.4, { left: 0.62, throw: 15 }),
  javelin: W('javelin', 'javelin', 'spear', 1, 0.7, 0.70, 0.815, -0.62, 0.4, 1.3, 0.35, 0.26, 0.165, 0.24, 6.5, 0.6, 1.2, { throw: 23 }),
  pike: W('pike', 'ship’s pike', 'pole', 2, 4.2, 2.6, 2.84, -1.5, 0.45, 1.1, 1.1, 0.64, 0.26, 0.74, 20, 1.3, 1.4, { left: 0.75 }),
  shaft: W('shaft', 'broken spear', 'spear', 1, 0.8, -0.20, 0.45, -0.46, 0.2, 0.9, 0.7, 0.24, 0.17, 0.25, 6.5, 0.45, 1),
  labrys: W('labrys', 'double axe', 'two', 2, 2.6, 0.42, 0.66, -0.44, 1.5, 0.2, 1.1, 0.50, 0.24, 0.54, 16, 1.9, 0.2, { left: -0.30, thick: 0.05, head: 0.16 }),
  axe: W('axe', 'axe', 'sword', 1, 1.3, 0.38, 0.50, -0.16, 1.2, 0.25, 0.75, 0.38, 0.20, 0.42, 12, 1.2, 0.2, { hook: true, head: 0.11, thick: 0.03 }),
  sagaris: W('sagaris', 'battle-axe', 'sword', 1, 1.15, 0.45, 0.53, -0.18, 1.15, 1.0, 1.0, 0.32, 0.19, 0.30, 9.5, 1.3, 0.6, { hook: true, head: 0.1, thick: 0.03 }),
  maul: W('maul', 'war hammer', 'two', 2, 4.2, 0.48, 0.62, -0.46, 0.1, 0.2, 2.1, 0.64, 0.27, 0.66, 22, 2.6, 0.3, { left: -0.32, thick: 0.07, head: 0.12 }),
  club: W('club', 'club', 'sword', 1, 2.0, 0.24, 0.62, -0.1, 0.1, 0.15, 1.4, 0.44, 0.22, 0.54, 14.5, 1.4, 0.3, { thick: 0.05 }),
  mace: W('mace', 'mace', 'sword', 1, 1.5, 0.40, 0.505, -0.14, 0.15, 0.15, 1.2, 0.37, 0.20, 0.42, 12, 1.3, 0.3, { thick: 0.045 }),
  falx: W('falx', 'long scythe-sword', 'two', 2, 2.2, 0.22, 0.86, -0.39, 1.6, 0.7, 0.6, 0.48, 0.24, 0.56, 18, 0.9, 0.5, { left: -0.24, hook: true }),
  torch: W('torch', 'torch', 'sword', 1, 0.8, 0.30, 0.47, -0.2, 0.05, 0.1, 0.88, 0.28, 0.18, 0.28, 6.5, 1.35, 0.5, { thick: 0.035 }),
  bow: W('bow', 'bow', 'bow', 2, 0.9, 0, 0.1, -0.1, 0, 0, 0.3, 0.35, 0.18, 0.35, 6, 0.1, 0),
  rock: W('rock', 'stone', 'fist', 1, 2.0, -0.08, 0.08, -0.08, 0, 0, 1.3, 0.34, 0.20, 0.34, 9, 0.9, 0.4, { throw: 12, thick: 0.08 }),
  fist: W('fist', 'bare hands', 'fist', 1, 0.6, -0.04, 0.05, -0.05, 0, 0, 0.42, 0.20, 0.14, 0.22, 5, 0.1, 1, { thick: 0.05 }),
};
export interface ShieldDef { id: string; name: string; /** half width, half height */ hx: number; hy: number; round: boolean; mass: number; /** joules of punishment */ hp: number; /** slows the bearer */ drag: number }
const S = (id: string, name: string, hx: number, hy: number, round: boolean, mass: number, hp: number, drag: number): ShieldDef => ({ id, name, hx, hy, round, mass, hp, drag });
export const SHIELDS: Record<string, ShieldDef> = {
  aspis: S('aspis', 'round shield', 0.42, 0.42, true, 6.5, 1500, 0.08), tower: S('tower', 'tower shield', 0.36, 0.62, false, 9.5, 2300, 0.17), eight: S('eight', 'figure-eight shield', 0.36, 0.58, false, 7, 1500, 0.11),
  pelta: S('pelta', 'crescent shield', 0.29, 0.28, true, 2.6, 650, 0.02), dipylon: S('dipylon', 'waisted shield', 0.35, 0.48, false, 5.5, 1250, 0.07), buckler: S('buckler', 'small shield', 0.27, 0.27, true, 2.4, 800, 0.02),
};
/** Joules a sheet of each stuff takes from a cut, a point and a crushing blow before it lets them through. */
export type Stuff = 'none' | 'cloth' | 'leather' | 'linen' | 'scale' | 'tusk' | 'bronze';
export const STOPS: Record<Stuff, { cut: number; stab: number; blunt: number; /** share of the shock that still arrives */ pass: number }> = {
  none: { cut: 0, stab: 0, blunt: 0, pass: 1 }, cloth: { cut: 5, stab: 2, blunt: 3, pass: 0.95 }, leather: { cut: 42, stab: 22, blunt: 25, pass: 0.75 }, linen: { cut: 78, stab: 42, blunt: 34, pass: 0.62 },
  scale: { cut: 120, stab: 58, blunt: 38, pass: 0.68 }, tusk: { cut: 105, stab: 56, blunt: 42, pass: 0.62 }, bronze: { cut: 190, stab: 88, blunt: 46, pass: 0.62 },
};
/** Every wearable: what it is made of, weight, and which zones it can cover at all (coverage itself is measured on the mesh). */
export const ARMOUR: Record<string, { stuff: Stuff; mass: number; hp: number; name: string }> = {
  muscle: { stuff: 'bronze', mass: 9, hp: 900, name: 'bronze cuirass' }, muscleDark: { stuff: 'bronze', mass: 9, hp: 1000, name: 'black cuirass' }, muscleGold: { stuff: 'bronze', mass: 9.5, hp: 1100, name: 'golden cuirass' }, lino: { stuff: 'linen', mass: 4.5, hp: 700, name: 'linen corslet' }, linoScale: { stuff: 'scale', mass: 6, hp: 800, name: 'scaled corslet' }, panoply: { stuff: 'bronze', mass: 17, hp: 1500, name: 'plate panoply' }, scale: { stuff: 'scale', mass: 12, hp: 1000, name: 'coat of scales' }, leather: { stuff: 'leather', mass: 3.5, hp: 500, name: 'leather corslet' }, disc: { stuff: 'leather', mass: 4.2, hp: 560, name: 'corslet with disc' },
  pteruges: { stuff: 'leather', mass: 1.4, hp: 300, name: 'leather strips' }, pterugesLino: { stuff: 'linen', mass: 1.0, hp: 260, name: 'linen strips' }, shoulderStrips: { stuff: 'leather', mass: 0.5, hp: 160, name: 'shoulder strips' }, belt: { stuff: 'leather', mass: 0.5, hp: 200, name: 'belt' }, beltBronze: { stuff: 'bronze', mass: 1, hp: 400, name: 'bronze belt' },
  greaves: { stuff: 'bronze', mass: 2.2, hp: 600, name: 'greaves' }, greavesDark: { stuff: 'bronze', mass: 2.2, hp: 640, name: 'greaves' }, greavesGold: { stuff: 'bronze', mass: 2.3, hp: 680, name: 'greaves' }, greavesLeather: { stuff: 'leather', mass: 0.9, hp: 300, name: 'leather greaves' },
  bracers: { stuff: 'leather', mass: 0.5, hp: 260, name: 'bracers' }, bracersBronze: { stuff: 'bronze', mass: 1.1, hp: 450, name: 'bronze bracers' }, bracersGold: { stuff: 'bronze', mass: 1.2, hp: 480, name: 'golden bracers' }, boots: { stuff: 'leather', mass: 1, hp: 260, name: 'boots' }, pelt: { stuff: 'leather', mass: 1.6, hp: 260, name: 'pelt' },
  corinthian: { stuff: 'bronze', mass: 1.9, hp: 620, name: 'closed helmet' }, corinthianDark: { stuff: 'bronze', mass: 1.9, hp: 680, name: 'black helmet' }, corinthianGold: { stuff: 'bronze', mass: 2, hp: 720, name: 'golden helmet' }, open: { stuff: 'bronze', mass: 1.5, hp: 540, name: 'crested helmet' }, openBrim: { stuff: 'bronze', mass: 1.5, hp: 540, name: 'brimmed helmet' }, openPlain: { stuff: 'bronze', mass: 1.2, hp: 460, name: 'bronze cap' }, openTall: { stuff: 'bronze', mass: 1.7, hp: 560, name: 'tall helmet' },
  conical: { stuff: 'bronze', mass: 1.4, hp: 520, name: 'pointed helmet' }, conicalPlain: { stuff: 'bronze', mass: 1.1, hp: 440, name: 'pointed cap' }, kegel: { stuff: 'bronze', mass: 1.6, hp: 560, name: 'high helmet' }, tusk: { stuff: 'tusk', mass: 1.0, hp: 420, name: 'boar’s-tusk helmet' }, phrygian: { stuff: 'leather', mass: 0.5, hp: 220, name: 'soft cap' }, felt: { stuff: 'cloth', mass: 0.2, hp: 90, name: 'felt cap' },
};
export const massOf = (g: readonly string[]) => g.reduce((m, k) => m + (ARMOUR[k]?.mass ?? 0) + (SHIELDS[k]?.mass ?? 0) + (WEAPONS[k]?.mass ?? 0), 0);

/** What each arm does, and no other, when the blow is held back a moment and then let go. */
export const HELD: Record<string, string> = {
  xiphos: 'Held back and thrust from close in, it goes round the rim of a shield; a held cut beats the shield aside.', dagger: 'Held back and thrust from close in, it goes round the rim of a shield.', longsword: 'A held cut doesn’t stop at the first man.',
  kopis: 'A held cut bites the shield itself, and takes a piece away.', khopesh: 'A held cut hooks the rim and pulls the shield down.', axe: 'A held cut hooks the rim and pulls the shield down.',
  labrys: 'Held back, it goes through a guard as if nobody had raised one, and on.', club: 'Held back, it breaks a guard open and staggers whoever is near.', mace: 'Held back, it breaks a guard open and staggers whoever is near.',
  rapier: 'A held thrust feels for the join in the plates, and bronze stops only half of it.', sagaris: 'A held blow comes down beak first, and the beak goes through bronze.', maul: 'Held back, it knocks a man off his feet through anything he holds up.', falx: 'A held cut reaches past the guard for an arm or a leg, and keeps it.', pike: 'A held thrust drives a man off his ground, and the man behind him.', torch: 'It goes on burning where it has touched him, and hides burn off a shield. Pushed into a face, it blinds.',
  dory: 'A held thrust drives a man off his ground.', enchos: 'A held thrust drives a man off his ground, and the man behind him.', shaft: 'A held blow of the stump knocks the wind out of him.', javelin: 'Light enough to throw, and to be back on guard before it lands.', bow: 'Drawn to the ear it goes through leather. Drawn halfway it goes nowhere.',
};
