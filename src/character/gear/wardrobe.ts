// Names every piece of equipment, builds it on demand, and dresses people.
import * as THREE from 'three';
import type { BodyGPU } from '../bodygpu.ts';
import type { GearGeo } from '../cast.ts';
import { Fit, gear, Geo, MAT, mergeGeos } from './kit.ts';
import * as A from './armour.ts';
import { simplify } from './simplify.ts';
import * as H from './helmets.ts';
import * as W from './weapons.ts';

const Z = { torso: 1 << 4, hips: 1 << 5, uarmL: 1 << 6, uarmR: 1 << 7, farmL: 1 << 8, farmR: 1 << 9, thighL: 1 << 12, thighR: 1 << 13, shinL: 1 << 14, shinR: 1 << 15, footL: 1 << 16, footR: 1 << 17, scalp: 2, face: 4, neck: 8 };
const arms = Z.uarmL | Z.uarmR, farms = Z.farmL | Z.farmR, shins = Z.shinL | Z.shinR;
export type Slot = 'under' | 'body' | 'skirt' | 'belt' | 'legs' | 'arms' | 'feet' | 'head' | 'crest' | 'back' | 'cloak' | 'side' | 'extra' | 'hair' | 'hand' | 'shield';
export interface PieceDef { slot: Slot; make: (f: Fit, d: number) => Geo; hide?: number; crease?: number; pivot?: [number, number, number]; /** no hair shells under it */ covers?: boolean }
const P = (slot: Slot, make: (f: Fit, d: number) => Geo, o: Partial<PieceDef> = {}): PieceDef => ({ slot, make, ...o });
const paint = (g: Geo, dye: number) => { for (let i = 0; i < g.count; i++) g.c[i * 4 + 3] = dye; return g; };
const O: [number, number, number] = [0, 0, 0];

export const PIECES: Record<string, PieceDef> = {
  chiton: P('under', (f, d) => A.chiton(f, d), { hide: Z.torso | Z.hips }),
  chitonLong: P('under', (f, d) => A.chiton(f, d, { hem: 0.50, sleeve: 0.5 }), { hide: Z.torso | Z.hips }),
  exomis: P('under', (f, d) => A.chiton(f, d, { oneShoulder: true, sleeve: 0.2, hem: 0.62 }), { hide: Z.hips }),
  tunicWool: P('under', (f, d) => A.chiton(f, d, { mat: MAT.wool, sleeve: 0.55, hem: 0.56 }), { hide: Z.torso | Z.hips }),
  robe: P('under', (f, d) => A.robe(f, d), { hide: Z.torso | Z.hips }),
  peplos: P('under', (f, d) => A.robe(f, d, { sleeve: 0.22, mat: MAT.linen }), { hide: Z.torso | Z.hips }),
  kilt: P('under', (f, d) => A.kilt(f, d), { hide: Z.hips }),
  muscle: P('body', (f, d) => A.muscleCuirass(f, d), { hide: Z.torso }),
  muscleDark: P('body', (f, d) => A.muscleCuirass(f, d, { mat: MAT.dark, rim: MAT.bronze }), { hide: Z.torso }),
  muscleGold: P('body', (f, d) => A.muscleCuirass(f, d, { mat: MAT.gold }), { hide: Z.torso }),
  lino: P('body', (f, d) => A.linothorax(f, d), { hide: Z.torso }),
  linoScale: P('body', (f, d) => A.linothorax(f, d, { scales: true }), { hide: Z.torso }),
  panoply: P('body', A.panoply, { hide: Z.torso | arms }),
  scale: P('body', A.scaleCoat, { hide: Z.torso | arms | Z.hips }),
  leather: P('body', (f, d) => A.leatherCuirass(f, d, { disc: false }), { hide: Z.torso }),
  disc: P('body', (f, d) => A.leatherCuirass(f, d), { hide: Z.torso }),
  pteruges: P('skirt', (f, d) => { const g = A.pteruges(f, d, { len: 0.19, layer: 1, dye: 0 }); return d > 0.3 ? g.add(A.pteruges(f, d, { len: 0.23, dye: 0 })) : g; }),
  pterugesLino: P('skirt', (f, d) => { const g = A.pteruges(f, d, { len: 0.17, layer: 1, mat: MAT.lino, stud: false, n: 22 }); return d > 0.3 ? g.add(A.pteruges(f, d, { len: 0.22, mat: MAT.lino, stud: false, n: 22, dye: 1 })) : g; }),
  shoulderStrips: P('arms', (f, d) => A.shoulderPteruges(f, d)),
  /* the same belts drawn in on a bare waist, with no wool under them */ beltBare: P('belt', (f, d) => A.belt(f, d, { off: 0.012 })), beltBronzeBare: P('belt', (f, d) => A.belt(f, d, { mat: MAT.bronze, w: 0.075, off: 0.012 })), beltWideBare: P('belt', (f, d) => A.belt(f, d, { off: 0.012, w: 0.05, y: 1.03 })), sashBare: P('belt', (f, d) => A.belt(f, d, { mat: MAT.linen, w: 0.075, plate: false, dye: 1, off: 0.013 })), belt: P('belt', (f, d) => A.belt(f, d)), beltBronze: P('belt', (f, d) => A.belt(f, d, { mat: MAT.bronze, w: 0.075 })), girdle: P('belt', (f, d) => A.belt(f, d, { mat: MAT.gold, w: 0.032, y: 1.046, off: 0.0175 })), sash: P('belt', (f, d) => A.belt(f, d, { mat: MAT.linen, w: 0.075, plate: false, dye: 1 })), beltWide: P('belt', (f, d) => A.belt(f, d, { off: 0.026, w: 0.05, y: 1.03 })),
  greaves: P('legs', (f, d) => A.greaves(f, d), { hide: shins }), greavesDark: P('legs', (f, d) => A.greaves(f, d, { mat: MAT.dark }), { hide: shins }), greavesGold: P('legs', (f, d) => A.greaves(f, d, { mat: MAT.gold }), { hide: shins }), greavesLeather: P('legs', (f, d) => A.greaves(f, d, { mat: MAT.leather, short: true }), { hide: shins }),
  bracers: P('arms', (f, d) => A.bracers(f, d), { hide: farms }), bracersBronze: P('arms', (f, d) => A.bracers(f, d, { mat: MAT.bronze }), { hide: farms }), bracersGold: P('arms', (f, d) => A.bracers(f, d, { mat: MAT.gold }), { hide: farms }),
  armRing: P('extra', (f) => A.armRing(f)), armRingR: P('extra', (f) => A.armRing(f, { side: 1 })),
  sandals: P('feet', (f, d) => A.sandals(f, d)), boots: P('feet', (f, d) => A.sandals(f, d, { boot: true }), { hide: Z.footL | Z.footR }),
  baldric: P('extra', (f, d) => A.baldric(f, d)), baldricWide: P('extra', (f, d) => A.baldric(f, d, { w: 0.06 })), scabbard: P('side', (f, d) => A.scabbard(f, d)), quiver: P('back', (f, d) => A.quiver(f, d).add(A.baldric(f, d, { w: 0.022 }))),
  cloak: P('cloak', (f, d) => A.cloak(f, d)), cape: P('cloak', (f, d) => A.cloak(f, d, { len: 0.74, width: 0.27 })), /** what the player's man wears, so that he can be found in a crowd */ favour: P('cloak', (f, d) => A.cloak(f, d, { len: 0.86, width: 0.28, dye: 1 })), pelt: P('cloak', A.pelt),
  corinthian: P('head', (_, d) => H.corinthian(d), { covers: true, hide: Z.scalp }), corinthianDark: P('head', (_, d) => H.corinthian(d, { mat: MAT.dark }), { covers: true, hide: Z.scalp }), corinthianGold: P('head', (_, d) => H.corinthian(d, { mat: MAT.gold }), { covers: true, hide: Z.scalp }),
  open: P('head', (_, d) => H.openHelm(d), { covers: true, hide: Z.scalp }), openBrim: P('head', (_, d) => H.openHelm(d, { brim: true }), { covers: true, hide: Z.scalp }), openPlain: P('head', (_, d) => H.openHelm(d, { cheek: false }), { covers: true, hide: Z.scalp }), openTall: P('head', (_, d) => H.openHelm(d, { tall: 0.09 }), { covers: true, hide: Z.scalp }),
  conical: P('head', (_, d) => H.conical(d), { covers: true, hide: Z.scalp }), conicalPlain: P('head', (_, d) => H.conical(d, { cheek: false, h: 0.075 }), { covers: true, hide: Z.scalp }), kegel: P('head', (_, d) => H.conical(d, { h: 0.13, bands: true }), { covers: true, hide: Z.scalp }),
  tusk: P('head', (_, d) => H.boarsTusk(d), { covers: true, hide: Z.scalp }), phrygian: P('head', (_, d) => H.phrygian(d, { dye: 1 }), { covers: true, hide: Z.scalp }), felt: P('head', (_, d) => H.feltCap(d, { mat: MAT.wool, dye: 0.75 }), { covers: true, hide: Z.scalp }),
  diadem: P('head', (f, d) => f.ride(H.diadem(f, d))), wreath: P('head', (f, d) => f.ride(H.diadem(f, d, { leaves: true }))), crown: P('head', (f, d) => f.ride(H.diadem(f, d, { tall: 0.05 }))), fillet: P('head', (f, d) => f.ride(H.diadem(f, d, { band: true, mat: MAT.linen }))),
  crest: P('crest', (_, d) => H.crest(d, { dye: 1 })), crestHigh: P('crest', (_, d) => H.crest(d, { stem: 0.045, h: 0.10, dye: 1, tail: 0.10, w: 0.026 })), crestFull: P('crest', (_, d) => H.crest(d, { h: 0.105, tail: 0.13, to: 2.7, w: 0.026, dye: 1 })), crestCross: P('crest', (_, d) => H.crest(d, { along: 1, from: -1.45, to: 1.45, h: 0.10, dye: 1 })), tail: P('crest', (_, d) => H.horsetail(d, [0, 1.918, 0.056], { dye: 1 })), tailLow: P('crest', (_, d) => H.horsetail(d, [0, 1.822, 0.050], { dye: 1, len: 0.36 })),
  hairWarrior: P('hair', (f, d) => H.locks(f, d, { len: 0.21, n: 210, curl: 1.1, r: 0.0085 })), hairLong: P('hair', (f, d) => H.locks(f, d, { len: 0.27, n: 230, curl: 0.9, r: 0.0085 })), hairKouros: P('hair', (f, d) => H.locks(f, d, { len: 0.28, n: 240, curl: 0.55, r: 0.0078 })), hairWoman: P('hair', (f, d) => f.ride(H.coif(f, d))), hairFall: P('hair', (f, d) => f.ride(H.coif(f, d, { tail: 0.34, loose: 3 }))), hairTied: P('hair', (f, d) => H.locks(f, d, { len: 0.36, n: 220, tie: true, curl: 0.4, fringe: true })), hairKnot: P('hair', (f, d) => H.coif(f, d, { tail: 0.28, loose: 1 })), hairCurly: P('hair', (f, d) => H.locks(f, d, { len: 0.085, n: 300, curl: 1.8, r: 0.0105, fringe: true })),
  loadJar: P('extra', (_, d) => H.load(d, 'jar')), loadSack: P('extra', (_, d) => H.load(d, 'sack')), loadWood: P('extra', (_, d) => H.load(d, 'wood')),
  beardLong: P('extra', (f, d) => H.longBeard(f, d)),
  xiphos: P('hand', (_, d) => W.xiphos(d), { pivot: O }), longsword: P('hand', (_, d) => W.longsword(d), { pivot: O }), kopis: P('hand', (_, d) => W.kopis(d), { pivot: O }), khopesh: P('hand', (_, d) => W.khopesh(d), { pivot: O }), rapier: P('hand', (_, d) => W.rapier(d), { pivot: O }), dagger: P('hand', (_, d) => W.dagger(d), { pivot: O }),
  coloursA: P('hand', (_, d) => W.colours(d), { pivot: O }), coloursT: P('hand', (_, d) => W.colours(d, true), { pivot: O }),
  dory: P('hand', (_, d) => W.dory(d), { pivot: O }), enchos: P('hand', (_, d) => W.enchos(d), { pivot: O }), javelin: P('hand', (_, d) => W.javelin(d), { pivot: O }), pike: P('hand', (_, d) => W.pike(d), { pivot: O }), shaft: P('hand', (_, d) => W.shaft(d), { pivot: O }),
  labrys: P('hand', (_, d) => W.labrys(d), { pivot: O }), axe: P('hand', (_, d) => W.axe(d), { pivot: O }), sagaris: P('hand', (_, d) => W.sagaris(d), { pivot: O }), maul: P('hand', (_, d) => W.maul(d), { pivot: O }), club: P('hand', (_, d) => W.club(d), { pivot: O }), mace: P('hand', (_, d) => W.mace(d), { pivot: O }), falx: P('hand', (_, d) => W.falx(d), { pivot: O }), torch: P('hand', (_, d) => W.torch(d), { pivot: O }), bow: P('hand', (_, d) => W.bow(d), { pivot: O }), arrow: P('hand', (_, d) => W.arrow(d), { pivot: O }), rock: P('hand', (_, d) => W.rock(d), { pivot: O }), boulder: P('hand', (_, d) => W.rock(d, 2.2), { pivot: O }),
  aspis: P('shield', (_, d) => W.aspis(d), { pivot: O }), tower: P('shield', (_, d) => W.tower(d), { pivot: O }), eight: P('shield', (_, d) => W.figureEight(d), { pivot: O }), pelta: P('shield', (_, d) => W.pelta(d), { pivot: O }), dipylon: P('shield', (_, d) => W.dipylon(d), { pivot: O }), buckler: P('shield', (_, d) => W.buckler(d), { pivot: O }),
};
void paint;

/** How far down the arm the sleeves come: 1 a short tunic, 2 to the elbow, 3 to the wrist. */
const SLEEVE: Record<string, number> = { chiton: 1, chitonLong: 2, tunicWool: 2, robe: 3 };
/** how much lower the tall shields hang than the round one the ranks were drilled with, m */ const TALL: Record<string, number> = { tower: 0.17, eight: 0.14, dipylon: 0.05 };
export class Wardrobe {
  readonly fit: Fit; private far: Fit; private made = new Map<string, GearGeo>(); private hair = new Map<string, THREE.BufferGeometry>();
  constructor(gpu: BodyGPU) { this.fit = new Fit(gpu, 1); this.far = new Fit(gpu, 2); }
  get(name: string): GearGeo {
    let g = this.made.get(name); if (g) return g;
    if (name.includes('+')) { const l = name.split('+').map((n) => this.get(n)); g = { name, pivot: l[0].pivot, double: true, lods: [0, 1, 2].map((k) => mergeGeos(l.map((x) => x.lods[Math.min(k, x.lods.length - 1)]))) }; this.made.set(name, g); return g; } // a helmet and its crest leave the head together
    const p = PIECES[name]; if (!p) throw new Error(`no such gear: ${name}`);
    const zone = p.slot === 'head' || p.slot === 'crest' || p.slot === 'hair' ? 'head' : p.slot === 'skirt' || p.slot === 'under' || p.slot === 'body' || p.slot === 'side' || p.slot === 'belt' ? 'legs' : 'all', on = (f: Fit, d: number) => { const q = p.make(f, d); return p.pivot ? q : f.attach(q, zone); };
    g = gear(name, [on(this.fit, 1), on(this.fit, 0.45), on(this.far, 0.2)], { crease: p.crease ?? 48, pivot: p.pivot }); this.made.set(name, g); return g;
  }
  has(name: string) { return this.made.has(name); }
  shells(which: 'scalp' | 'beard', lod: 0 | 1) { const k = `${which}${lod}`; let g = this.hair.get(k); if (!g) { g = H.hairShells(this.fit, which, lod ? 7 : 14, lod); this.hair.set(k, g); } return g; }
  hidden(names: readonly string[]) { let h = 0; for (const n of names) { h |= PIECES[n]?.hide ?? 0; if (PIECES[n]?.slot === 'body') h |= 1 << 20; if (PIECES[n]?.slot === 'skirt' || n === 'scale' || n === 'panoply') h |= 1; if (SLEEVE[n]) h |= SLEEVE[n] << 18; if (PIECES[n]?.slot === 'under') h |= 1 << 21 | (n === 'robe' || n === 'peplos' ? 1 << 23 : n === 'chitonLong' || n === 'tunicWool' ? 1 << 22 : 0); } return h; }
  covers(names: readonly string[]) { return names.some((n) => PIECES[n]?.covers); }
  private thin = new Map<string, THREE.BufferGeometry>();
  /** Lighter cuts for the crowd: 0 near, 1 middle, 2 far. Made once per piece. */
  light(name: string, l: number): THREE.BufferGeometry { const k = `${name}${l}`; let g = this.thin.get(k); if (g) return g; const s = this.get(name).lods, a = s[Math.min(l === 0 ? 1 : 2, s.length - 1)], n = a.index!.count / 3, slim = PIECES[name].slot === 'hand'; g = simplify(a, l === 0 ? Math.min(n, 1100) : l === 1 ? Math.max(slim ? 90 : 60, n * 0.5) : Math.max(slim ? 26 : 18, n * (slim ? 0.10 : 0.16))); this.thin.set(k, g); return g; }
  suit(names: readonly string[], l: number) {
    const plate = names.some((n) => PIECES[n].slot === 'body' && n !== 'disc'); return mergeGeos(names.map((n) => { const g = this.light(n, l); if (TALL[n]) { /* carried low: see `hung` in the animator */ const k = `${n}${l}|hung`; let c = this.thin.get(k); if (!c) { c = g.clone(); const P = c.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - TALL[n]); this.thin.set(k, c); } return c; } if (!plate || PIECES[n].slot !== 'under') return g;
      // cloth under a cuirass is not worth drawing, and from afar it would fight with it
      const k = `${n}${l}|cut`; let c = this.thin.get(k); if (c) return c; const P = g.attributes.position, I = g.index!.array, o: number[] = []; for (let i = 0; i < I.length; i += 3) { let y = 0, x = 0; for (let q = 0; q < 3; q++) { y += P.getY(I[i + q]) / 3; x += P.getX(I[i + q]) / 3; } if (y > 1.02 && Math.abs(x) < 0.13) continue; /* the sleeve and what it hangs from stay, or his shoulder looks out through the hole */ o.push(I[i], I[i + 1], I[i + 2]); } c = new THREE.BufferGeometry(); for (const q in g.attributes) c.setAttribute(q, g.attributes[q]); c.setIndex(o); this.thin.set(k, c); return c; }));
  }
  merged(names: readonly string[], lod: number) { return mergeGeos(names.map((n) => { const g = this.get(n); return g.lods[Math.min(lod, g.lods.length - 1)]; })); }
}
