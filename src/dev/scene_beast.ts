// Horses by themselves. lab.html?scene=beast&pose=stand&coat=bay , or &go=11 for one that runs on the spot (lab.at(t) sets how far through its stride), or &row=1 for every pose.
import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { Rng } from '../core/math.ts';
import { spent, type Coat, type HorsePose } from '../world/beast.ts';
import { Builder } from '../world/builder.ts';
import { horse } from '../world/props.ts';
import { Solids } from '../world/solids.ts';
import { Steed } from '../world/steeds.ts';
import { Stage } from '../world/stone.ts';

export default async function (lab: Lab, p: URLSearchParams) {
  ground(lab); const s = new Solids(() => 0), b = new Builder(s, new Rng(3)), coat = (p.get('coat') || 'bay') as Coat, seed = +(p.get('seed') || 3), t0 = performance.now(), st = new Stage(lab.view); let steeds: Steed[] = [];
  if (p.has('go')) { const v = +p.get('go')!, k = new Steed(lab.view, coat, seed, { yoke: true }); steeds.push(k); k.step(0, v); lab.at = (t: number, v2 = v, x = 0) => { k.t = t; k.step(0, v2); k.place(x, 0, 0, 0); lab.step(1, 0); }; k.place(0, 0, 0, 0); }
  else if (p.has('row')) { const R: [HorsePose, Coat][] = [['stand', 'bay'], ['graze', 'chestnut'], ['rest', 'grey'], ['alert', 'black'], ['dead', 'dun'], ['stand', 'white']]; R.forEach(([q, c], i) => b.at(((i % 3) - 1) * 2.6, 0, i > 2 ? -2.4 : 0.6, Math.PI / 2, () => horse(b, c, q, { seed: i + 1, blanket: q === 'alert' ? [0.6, 0.1, 0.07] : undefined }))); }
  else horse(b, coat, (p.get('pose') || 'stand') as HorsePose, { seed, yoke: p.has('yoke'), blanket: p.has('rug') ? [0.6, 0.1, 0.07] : undefined });
  const C = b.build(); if (p.has('far')) st.add(C.filter((c) => c.lod !== 3).map((c) => ({ ...c, lod: 0 }))); else st.add(C.filter((c) => c.lod !== 4).map((c) => ({ ...c, lod: 0 }))); console.log(`made in ${(performance.now() - t0) | 0} ms (clay ${spent.cast | 0}, thinning ${spent.thin | 0}); triangles ${C.map((c) => `${c.lod}:${c.tris}`).join(' ')}`); Object.assign(lab, { steeds, THREE }); lab.look(2.9, 1.5, 0.9, 0, 0.95, 0.1, 40);
}
