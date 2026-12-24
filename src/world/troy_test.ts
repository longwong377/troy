// temporary bench, removed before delivery
import type { Builder } from './builder.ts';
import { C } from './troy_kit.ts';
import * as K from './troy_kit.ts';
import * as P from './troy_props.ts';
export function props(b: Builder) {
  const r = b.rng, S = 2.6, L: (() => void)[] = [
    () => P.pot(b, 'pithos', 1.3, C.clay, 0, 0, 0, { band: C.bone }), () => { P.pot(b, 'amphora', 0.8, C.paleClay, -0.4); P.pot(b, 'jar', 0.5, C.clay, 0.2); P.pot(b, 'krater', 0.6, C.clay, 0.8); }, () => P.pots(b, r, 4), () => { P.basket(b, 0.3, 0.35, C.saffron); P.sack(b, r, 0.7, 0); P.sack(b, r, 1.1, 0.3); },
    () => P.awning(b, 2.2, 1.8, 2.8, 2.3, P.striped(C.redCloth, C.linen, 7)), () => P.table(b, 1.4, 0.7), () => P.stool(b), () => P.bench(b, 1.6), () => P.bed(b, r), () => P.chest(b, C.lapis), () => P.loom(b, 1.5, 1.9, [C.purple, C.goldCloth, C.purple, C.lapisCloth, C.purple], 0.6), () => P.shelves(b, r, 1.6, 4), () => P.quern(b), () => P.oven(b),
    () => P.brazier(b), () => { K.lay(b, C.cream); b.box(-1, 0, -0.3, 1, 3, 0); P.torch(b); }, () => P.lampStand(b), () => P.hearth(b, 0.7, 0.22, { band: C.oxide, pot: true }), () => P.rack(b, r, 2), () => P.armourStand(b), () => P.cart(b, r), () => P.chariot(b), () => P.woodpile(b, r), () => P.trough(b),
    () => P.tree(b, r, 4), () => P.cypress(b, r, 6), () => P.plant(b, r), () => P.pergola(b, r, 2.2, 2, 2.4), () => b.at(0, 2.9, 0, 0, () => P.banner(b, 1.3, 2.6, C.lapisCloth, C.goldCloth, 'sun')), () => b.at(0, 2.9, 0, 0, () => P.banner(b, 1.3, 2.6, C.lapisCloth, C.goldCloth, 'horse')), () => P.washing(b, r, [-1.2, 2, 0], [1.2, 2.1, 0], 3), () => P.mat(b, r, 0.8, 1.8),
    () => b.at(0, 0.8, 0, 0, () => { P.shield(b, 'round', C.lapis); b.at(1.2, 0.2, 0, 0, () => P.shield(b, 'eight', C.oxide)); }), () => b.at(0, 0.8, 0, 0, () => P.shield(b, 'tower', C.ochre)), () => K.stairs(b, C.cream, 1.4, 1.6, 2), () => K.ladder(b, 2.6, 0.9), () => { b.use('rock'); K.rock(b, r, 0, 0.3, 0, 0.6, 0.4, 0.5); K.rock(b, r, 0.8, 0.2, 0, 0.3, 0.25, 0.3); }, () => P.rug(b, 1.6, 2.2, C.oxide, C.saffron),
    () => { K.wall(b, C.lime, C.cream, 2.2, 0, 2.8, 0.4, [{ x0: 0.3, x1: 1.3, y0: 0, y1: 2.1 }, { x0: 1.5, x1: 2, y0: 1, y1: 1.6, back: C.dark, d: 0.25 }], { dado: [0.9, C.oxide], top: true, ends: true }); }, () => { K.lay(b, C.cream); K.relief(b, P.HORSE.map(([x, y]) => [x * 2 - 1, y * 2] as const), 0, 0.15); },
  ];
  L.forEach((f, i) => b.at(((i % 8) - 3.5) * S, 0, -Math.floor(i / 8) * 3.4, 0, f));
}
import { settle } from './troy_town.ts';
import { house } from './troy_houses.ts';
export function homes(b: Builder, q?: URLSearchParams) {
  const t0 = performance.now(), { plots } = settle(b.rng), t1 = performance.now(); const open = ['home', 'smith', 'bakery', 'weaver', 'merchant', 'tavern', 'store', 'potter', 'rich', 'soldiers', 'widow', 'dyer'] as const; let k = 0;
  if (q?.get('open')) for (const p of plots) if (p.on === 'main' || (p.on === 'ring' && p.w > 10 && k < 24)) p.open = open[k++ % 12];
  for (const p of plots) house(b, p); console.log('settle', (t1 - t0).toFixed(0), 'houses', (performance.now() - t1).toFixed(0), 'open', k);
}

export function groundTiles(b: Builder) { b.use('dirt'); const S = 48, n = 24; for (let i = 0; i < 10; i++) for (let j = 0; j < 11; j++) { const X = 216 + i * S, Z = -264 + j * S; b.at(X + 24, 0, Z + 24, 0, () => b.sheet(n, n, (u, v) => { const x = u * S - 24, z = 24 - v * S; return { p: [x, b.ground(X + 24 + x, Z + 24 + z) - 0.02, z], uv: [X + x, -Z - z] }; })); } }
export function homes2(b: Builder, q?: URLSearchParams) { homes(b, q); groundTiles(b); }

import { town } from './troy_town.ts';
export function lower(b: Builder) { const t = performance.now(); town(b); console.log('town', (performance.now() - t).toFixed(0)); groundTiles(b); }
import { ring } from './troy_walls.ts';
export const GP = { dardanian: { seg: 6, x: 28.74 }, thymbra: { seg: 9, x: 28.02 }, tunnel: { seg: 4, x: 26.9, w: 1.5, h: 2.4 } };
export function walls(b: Builder) { const t = performance.now(); ring(b, b.rng.fork(5), GP); console.log('walls', (performance.now() - t).toFixed(0)); groundTiles(b); }
import { layGateLeaf, lesser, scaean } from './troy_gates.ts';
export function gates(b: Builder) { const t = performance.now(); ring(b, b.rng.fork(5), GP); scaean(b, b.rng.fork(6)); lesser(b, b.rng.fork(8), 'dardanian'); lesser(b, b.rng.fork(9), 'thymbra'); console.log('walls+gates', (performance.now() - t).toFixed(0)); const G = GP; void G; b.at(304, 0, 0, -Math.PI / 2, () => { b.at(-3.2, 10.31, 0, 0, () => layGateLeaf(b, 'scaean')); b.at(3.2, 10.31, 0, Math.PI - 1.45, () => layGateLeaf(b, 'scaean')); }); groundTiles(b); }
import { citadel } from './troy_citadel.ts';
export function hill(b: Builder) { const t = performance.now(); citadel(b, b.rng.fork(12)); console.log('citadel', (performance.now() - t).toFixed(0)); groundTiles(b); }
export function hillOnly(b: Builder) { const t = performance.now(); citadel(b, b.rng.fork(12)); console.log('citadel', (performance.now() - t).toFixed(0)); }
import { buildTroy } from './troy.ts';
import { civic } from './troy_civic.ts';
export function city(b: Builder) { const t = performance.now(); buildTroy(b); console.log('troy', (performance.now() - t).toFixed(0)); groundTiles(b); }
export function civicOnly(b: Builder) { civic(b, b.rng.fork(10), GP.tunnel); }
export function places(b: Builder) { civic(b, b.rng.fork(10), GP.tunnel); scaean(b, b.rng.fork(6)); citadel(b, b.rng.fork(12)); groundTiles(b); }
export function whole(b: Builder) { const t = performance.now(); buildTroy(b); console.log('troy', (performance.now() - t).toFixed(0)); }
