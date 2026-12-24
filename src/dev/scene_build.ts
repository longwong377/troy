// Shows anything laid by a Builder: lab.html?scene=build&mod=troy&fn=buildTroy  (modules live in src/world)
import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { Rng } from '../core/math.ts';
import { Builder } from '../world/builder.ts';
import { landY } from '../world/layout.ts';
import { Solids } from '../world/solids.ts';
import { Stage } from '../world/stone.ts';

const mods = import.meta.glob('../world/*.ts');
function yard(b: Builder) {
  b.use('ashlar').box(-3, 0, -1, -1, 2.4, 1, { batter: 0.12, foot: 0.55, solid: true }); b.use('marble').at(1.5, 0, 0, 0.6, () => { b.lathe([[0.42, 0], [0.42, 0.1], [0.34, 0.16], [0.30, 0.3], [0.24, 2.6], [0.36, 2.75], [0.36, 2.9]], 20, { flute: 0.05 }); b.post(0, 0, 0.3, 0, 2.9); });
  b.use('timber').tube([[3, 0, 0], [3.2, 1.2, 0.3], [4.2, 2.0, 0.3]], 0.1, 8); b.use('plank').box(4, 0, -1, 5.4, 0.9, 0.2, { bevel: 0.05 }); b.use('canvas', [1.4, 0.5, 0.4], 1); b.sheet(8, 6, (u, v) => ({ p: [5.6 + u * 2, 0.4 + v * 1.8, 0.2 * Math.sin(u * 6)], uv: [u * 2, v * 1.8] }));
  b.use('mudbrick').prism([[-6, -1], [-6, 1], [-5, 1.6], [-4, 1], [-4, -1]], 0, 1.5, { top: 'thatch' });
}
export default async function (lab: Lab, p: URLSearchParams) {
  const land = p.get('land') !== '0' && p.has('mod'), H = land ? landY : () => 0, solids = new Solids(H), b = new Builder(solids, new Rng(+(p.get('seed') || 7))), t0 = performance.now();
  if (p.has('mod')) { const m = (await mods[`../world/${p.get('mod')}.ts`]()) as Record<string, (b: Builder, q: URLSearchParams) => void>; m[p.get('fn') || 'default'](b, p); } else yard(b);
  const chunks = b.build(), stage = new Stage(lab.view); stage.add(chunks); console.log(`${p.get('mod') ?? 'yard'}: ${chunks.length} chunks, ${stage.tris} triangles, ${solids.list.length} solids, ${b.lights.length} lights, ${b.marks.length} marks, ${(performance.now() - t0).toFixed(0)} ms`);
  if (land) { // plain ground until the terrain exists
    const { worldMaterials } = await import('../world/stone.ts'), gb = new Builder(solids, new Rng(1)), N = 200, S = 1300 / N; gb.use('dirt'); for (let k = 0; k < 4; k++) gb.sheet(N / 2, N / 2, (u, v) => { const x = -620 + ((k & 1) + u) * S * N / 2, z = 520 - ((k >> 1) + v) * S * N / 2; return { p: [x, landY(x, z) - 0.02, z], uv: [x, z] }; }); for (const c of gb.build()) { const m = new THREE.Mesh(c.geo, worldMaterials().main); lab.view.scene.add(m); }
  } else ground(lab);
  lab.tick.push(() => stage.update(lab.view.cam.position.x, lab.view.cam.position.z)); Object.assign(lab, { solids, stage, builder: b, landY }); lab.look(1, 2.2, 9, 0, 1.2, 0, 45);
}
