// Falling, breaking and parting: the same death at successive moments, side by side.
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { fetchBuffer, parseBody, parseMotion } from '../core/assets.ts';
import { BodyGPU } from '../character/bodygpu.ts';
import { Cast } from '../character/cast.ts';
import { Actor, type Kit, Stagehand } from '../character/actor.ts';
import { Wardrobe } from '../character/gear/wardrobe.ts';
import { emblemAtlas } from '../character/gear/emblems.ts';
import { Solids } from '../world/solids.ts';
import { Phys } from '../physics/phys.ts';

export const KITS: Record<string, Kit> = {
  argive: { body: 0, face: 1, gear: ['chiton', 'lino', 'pterugesLino', 'belt', 'greaves', 'sandals', 'open', 'crest'], weapon: 'xiphos', shield: 'aspis', look: { dyeA: [0.62, 0.55, 0.42], dyeB: [0.3, 0.035, 0.02], emblem: 1, pattern: 1, seed: 0.4, beard: 0.7, polish: 0.75, dirt: 0.12 } },
  bare: { body: 1, face: 3, gear: ['kilt', 'baldricWide', 'belt', 'greavesLeather', 'sandals'], weapon: 'xiphos', shield: null, look: { dyeA: [0.45, 0.36, 0.22], dyeB: [0.25, 0.03, 0.03], pattern: 1, seed: 0.7, beard: 0.6, dirt: 0.15 } },
};

export default async function (lab: Lab, p: URLSearchParams) {
  ground(lab); void p;
  const [b, m] = await Promise.all([fetchBuffer('assets/body.bin'), fetchBuffer('assets/motion.bin')]);
  const gpu = new BodyGPU(parseBody(b)), clips = parseMotion(m), cast = new Cast(gpu, lab.view.scene, lab.view.shadows, emblemAtlas()), ward = new Wardrobe(gpu), sol = new Solids(() => 0);
  let men: { a: Actor; ph: Phys; S: Stagehand }[] = []; let lod = 0;
  type Act = (a: Actor, ph: Phys, t: number) => void;
  const show = (kit: string, times: number[], act: Act, o: { gap?: number; drive?: Act; lod?: number } = {}) => {
    for (const x of men) x.a.dispose(); men = []; lod = o.lod ?? 0; const n = times.length, gap = o.gap ?? 2.2; sol.list.length = 0;
    times.forEach((T, i) => {
      const ph = new Phys(sol), S = new Stagehand(cast, ward, clips, ph), a = new Actor(S, KITS[kit]), dt = 1 / 60; a.c.x = -(i - (n - 1) / 2) * gap; a.c.guard = 1; let seed = 12345; const R = Math.random; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      a.anim.phase = 0; for (let t = -0.8; t < 0; t += dt) { o.drive?.(a, ph, t); a.update(dt, () => 0); a.c.x += a.c.vx * dt; a.c.z += a.c.vz * dt; } act(a, ph, 0); for (let t = 0; t < T; t += dt) { ph.step(dt); a.age(dt); if (!a.doll) a.update(dt, () => 0); } a.age(0.1); Math.random = R; men.push({ a, ph, S });
    });
  };
  lab.tick.push(() => { cast.begin(); for (const s of men) { s.a.draw(lod); for (const q of s.ph.props) { const g = names.get(q.shape); if (g) cast.drawLoose(ward.get(g), lod, [q.p[0], q.p[1], q.p[2], 1], q.q, s.a.pieces[0].look); } } cast.end(); });
  const names = new Map<object, string>(), sh = Stagehand.prototype.shape; Stagehand.prototype.shape = function (n: string) { const s = sh.call(this, n); names.set(s, n); return s; };
  Object.assign(lab, { show, cast, ward });
}
