// Contact sheets of motion: the same man at successive moments, side by side. Driven from the harness through lab.show().
import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { fetchBuffer, parseBody, parseMotion } from '../core/assets.ts';
import { BodyGPU, POSE_W } from '../character/bodygpu.ts';
import { Cast, newLook, writeLook } from '../character/cast.ts';
import { Animator, Ctl } from '../character/animator.ts';
import { Wardrobe } from '../character/gear/wardrobe.ts';
import { emblemAtlas } from '../character/gear/emblems.ts';
import { SHIELDS, WEAPONS } from '../combat/arms.ts';

export interface Show { gear: string[]; body?: number; times: number[]; gap?: number; settle?: number; yaw?: number; lod?: number; scale?: number; drive(c: Ctl, t: number, a: Animator): void; ground?: (x: number, z: number) => number; stack?: boolean }

export default async function (lab: Lab, p: URLSearchParams) {
  ground(lab);
  const [b, m] = await Promise.all([fetchBuffer('assets/body.bin'), fetchBuffer('assets/motion.bin')]);
  const gpu = new BodyGPU(parseBody(b)), clips = parseMotion(m), cast = new Cast(gpu, lab.view.scene, lab.view.shadows, emblemAtlas()), ward = new Wardrobe(gpu);
  let men: { row: number; look: number; g: string[]; beard: number }[] = [], lod = 0;
  const K = new THREE.Vector4(0.016, 0.6, 0.3, 0), KB = new THREE.Vector4(0.0, 0.8, 0.4, 0);
  const show = (s: Show) => {
    for (const x of men) { cast.releaseRow(x.row); cast.releaseLook(x.look); } men = []; lod = s.lod ?? 0;
    const n = s.times.length, wn = s.gear.find((g) => WEAPONS[g]), sn = s.gear.find((g) => SHIELDS[g]), w = wn ? WEAPONS[wn] : null, info: string[] = [];
    s.times.forEach((T, i) => {
      const rig = gpu.rigs[s.body ?? 0], row = cast.allocRow(), look = cast.allocLook(), a = new Animator(rig, clips, gpu.rigs[0].height), c = new Ctl(), gap = s.gap ?? 1.35; a.phase = 0;
      c.x = s.stack ? 0 : -(i - (n - 1) / 2) * gap; c.yaw = s.yaw ?? 0; c.weapon = w ? w.guard : null; c.shield = !!sn; c.bigShield = !!sn && SHIELDS[sn].hy > 0.5; c.left = w?.left; c.hands = w?.hands ?? 1; c.scale = s.scale ?? 1;
      const x0 = c.x, z0 = c.z, dt = 1 / 60, g = s.ground ?? (() => 0); for (let t = -(s.settle ?? 1.2); t <= T + 1e-6; t += dt) { s.drive(c, t, a); a.update(dt, c, g); c.x += c.vx * dt; c.z += c.vz * dt; }
      // bring the man back to his place in the row
      const ox = x0 - c.x, oz = z0 - c.z; for (let k = 0; k < 26; k++) { a.wP[k * 3] += ox; a.wP[k * 3 + 2] += oz; } a.wp[0] += ox; a.wp[2] += oz; a.sp[0] += ox; a.sp[2] += oz;
      a.write(cast.pose, row * POSE_W * 4, c.scale); cast.touchPose(row);
      writeLook(cast, look, newLook({ body: s.body ?? 0, face: 1, dyeA: [0.62, 0.55, 0.42], dyeB: [0.3, 0.035, 0.02], emblem: 1, pattern: 1, hidden: ward.hidden(s.gear), seed: 0.4, beard: 0.7, polish: 0.75, dirt: 0.12 })); men.push({ row, look, g: s.gear, beard: 0.7 });
      info.push([a.wp[0] - x0, a.wp[1], a.wp[2] - z0].map((v) => v.toFixed(2)).join(','));
    });
    return info.join(' | ');
  };
  lab.tick.push(() => { cast.begin(); for (const s of men) { cast.drawBody(s.row, s.look, Math.min(3, lod)); for (const x of s.g) cast.drawGear(ward.get(x), s.row, s.look, lod); if (lod === 0) { if (!ward.covers(s.g)) cast.drawHair('scalp', ward.shells('scalp', 0), K, s.row, s.look); cast.drawHair('beard', ward.shells('beard', 0), KB, s.row, s.look); } } cast.end(); });
  Object.assign(lab, { show, cast, ward, WEAPONS }); void p;
  /** what: guard, and blows by name, for quick checks */
  Object.assign(lab, {
    blow(gear: string[], kind: string, dx: number, dy: number, o: Partial<Show> & { power?: number; pitch?: number; back?: boolean; view?: string } = {}) {
      const w = WEAPONS[gear.find((g) => WEAPONS[g]) ?? 'fist'], T1 = w.wind * (0.8 + (o.power ?? 0.4) * 0.5), T2 = T1 + w.strike;
      const times = o.times ?? [0, T1 * 0.5, T1, T1 + w.strike * 0.3, T1 + w.strike * 0.5, T1 + w.strike * 0.7, T2, T2 + w.recover * 0.5, T2 + w.recover];
      return show({ gear, times, ...o, drive(c, t) { c.guard = 1; c.look = 1; c.lookX = c.x; c.lookZ = c.z + 5; c.lookY = 1.5; c.wind = T1; const pitch = o.pitch ?? 0; c.aimPitch = pitch; const l = Math.hypot(dx, dy) || 1; c.blow = { kind: kind as 'slash', dx: dx / l, dy: dy / l, power: o.power ?? 0.4, guard: w.guard, hands: w.hands, tip: w.tip, left: w.left, pitch, yaw: 0 }; if (t <= 0) { c.phase = 0; c.u = 0; } else if (t <= T1) { c.phase = 1; c.u = t / T1; } else if (t <= T2) { c.phase = 2; c.u = (t - T1) / w.strike; } else { c.phase = 3; c.u = (t - T2) / w.recover; } } });
    },
  });
}
