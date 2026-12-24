// Two armies in the open: lab.html?scene=host&n=600
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { fetchBuffer, parseBody, parseMotion } from '../core/assets.ts';
import { BodyGPU } from '../character/bodygpu.ts';
import { Cast } from '../character/cast.ts';
import { Stagehand } from '../character/actor.ts';
import { Wardrobe } from '../character/gear/wardrobe.ts';
import { emblemAtlas } from '../character/gear/emblems.ts';
import { Solids } from '../world/solids.ts';
import { Phys } from '../physics/phys.ts';
import { Bank, CLASSES } from '../ai/bank.ts';
import { Crowd, DO } from '../ai/crowd.ts';

export default async function (lab: Lab, p: URLSearchParams) {
  ground(lab); const [b, m] = await Promise.all([fetchBuffer('assets/body.bin'), fetchBuffer('assets/motion.bin')]), gpu = new BodyGPU(parseBody(b)), clips = parseMotion(m), cast = new Cast(gpu, lab.view.scene, lab.view.shadows, emblemAtlas()), ward = new Wardrobe(gpu), sol = new Solids(() => 0), S = new Stagehand(cast, ward, clips, new Phys(sol)), bank = new Bank();
  for (const c of CLASSES) { const t = performance.now(); bank.take(S, c); console.log(`bank ${c} ${(performance.now() - t).toFixed(0)} ms, rows ${bank.rows}`); } cast.setBank(bank.tex);
  const C = new Crowd(S, bank); let t = performance.now(); const A = ['argive', 'levyA', 'myrmidon', 'cretan', 'arcadian'], T = ['trojan', 'levyT', 'dardanian', 'thracian', 'lycian', 'amazon']; for (const q of [...A, ...T]) C.outfit(q, 2); console.log(`suits ${(performance.now() - t).toFixed(0)} ms: ${C.suits.map((s) => `${s.troop} ${s.geo.map((g) => g.index!.count / 3).join('/')}`).join(', ')}`);
  const N = +(p.get('n') || 500); for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) { const file = i % 50, rank = Math.floor(i / 50), k = C.add((s ? T : A)[Math.floor(file / 50 * (s ? 6 : 5))], s, (s ? 1 : -1) * (1.0 + rank * 1.25) + (Math.random() - 0.5) * 0.5, (file - 25) * 1.1 + (Math.random() - 0.5) * 0.4, s ? -Math.PI / 2 : Math.PI / 2, -1, i); C.st[k] = rank < 1 ? DO.melee : DO.stand; }
  const sim = (dt: number) => C.update(dt, () => 0, () => false); lab.tick.push(sim);
  const draw = () => { lab.view.cam.updateMatrixWorld(); cast.begin(); C.draw(lab.view.cam, 2); cast.end(); }; const step = lab.step; void step; lab.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) sim(dt); draw(); lab.view.render(dt, 0); };
  /** a row of one class doing every move, frozen at a share of the way through */
  const row = (cls: string, k: number) => { C.clear(); const i0 = C.suits.findIndex((s) => s.cls === cls), ms = Object.keys(bank.strips[cls as 'sword']); ms.forEach((mv, j) => { const i = C.add('argive', 0, -(j - ms.length / 2) * 1.5, 0, 0.5, -1, 0); C.suit[i] = i0; C.look[i] = 0; const st = bank.strips[cls as 'sword'][mv as 'ready']; (C as unknown as { phase: Float32Array }).phase[i] = Math.min(st.n - 1.01, st.n * k); C.move[i] = j; C.y[i] = 0; }); C.near = 100; draw(); lab.view.render(1 / 60, 0); };
  Object.assign(lab, { C, bank, S, cast, DO, draw, row, sim });
}
