// Troy: the wall and its gates, the streets and houses of the lower town, the public places, the citadel.
import type { Builder } from './builder.ts';
import { citadel } from './troy_citadel.ts';
import { civic } from './troy_civic.ts';
import { settle } from './troy_folk.ts';
import { lesser, scaean } from './troy_gates.ts';
import { STREET_PLAN } from './troy_plan.ts';
import { town } from './troy_town.ts';
import { ring } from './troy_walls.ts';
export { layGateLeaf } from './troy_gates.ts';

/** Centre lines and widths of everything that can be walked as a street. */
export const STREETS: { pts: [number, number][]; w: number; kind: 'main' | 'ring' | 'climb' | 'wall' | 'lane' }[] = STREET_PLAN.map((s) => ({ pts: s.pts, w: s.w, kind: s.kind }));

/** Where the smaller gates and the tunnel break the wall: segment number and distance along it. */
const BREAKS = { dardanian: { seg: 6, x: 28.74 }, thymbra: { seg: 9, x: 28.02 }, tunnel: { seg: 4, x: 26.9, w: 1.5, h: 2.85 } };

export function buildTroy(b: Builder): void {
  const r = b.rng, n = b.marks.length; town(b); ring(b, r.fork(5), BREAKS); scaean(b, r.fork(6)); lesser(b, r.fork(8), 'dardanian'); lesser(b, r.fork(9), 'thymbra'); civic(b, r.fork(10), BREAKS.tunnel); citadel(b, r.fork(12)); settle(b, n);
}
