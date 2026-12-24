// A bench for looking at one system at a time: lab.html?scene=sky&hour=dawn
import * as THREE from 'three';
import { QUALITY, View } from '../render/view.ts';
import { G } from '../render/globals.ts';
import { HOURS } from '../render/sky.ts';

const q = new URLSearchParams(location.search);
export interface Lab { view: View; ready: Promise<unknown>; step(n?: number, dt?: number): void; tick: ((dt: number) => void)[]; look(ex: number, ey: number, ez: number, tx: number, ty: number, tz: number, fov?: number): void; hour(n: string): void; [k: string]: unknown }

const canvas = document.getElementById('c') as HTMLCanvasElement;
const view = new View(canvas, { ...QUALITY[q.get('q') || 'high'] });
const fit = () => view.resize(innerWidth, innerHeight, 1);
fit(); addEventListener('resize', fit);
const lab: Lab = {
  view, tick: [], ready: Promise.resolve(),
  step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { G.uTime.value += dt; for (const t of lab.tick) t(dt); } view.render(dt, 0); },
  look(ex, ey, ez, tx, ty, tz, fov) { view.cam.position.set(ex, ey, ez); if (fov) { view.cam.fov = fov; view.cam.updateProjectionMatrix(); } view.cam.lookAt(tx, ty, tz); view.focus.set(tx, ty, tz); },
  hour(n) { view.setHour(HOURS[n], 1); },
};
(window as unknown as { lab: Lab; THREE: typeof THREE; G: typeof G }).lab = lab;
(window as unknown as { THREE: typeof THREE }).THREE = THREE;
(window as unknown as { G: typeof G }).G = G;
view.setHour(HOURS[q.get('hour') || 'morning'], 1);
lab.look(0, 1.7, 0, 0, 1.9, 10);
const scenes = import.meta.glob('./scene_*.ts');
const name = q.get('scene') || 'sky';
const load = scenes[`./scene_${name}.ts`];
lab.ready = (async () => { if (load) await ((await load()) as { default: (l: Lab, q: URLSearchParams) => Promise<void> | void }).default(lab, q); lab.step(1); if (q.has('live')) { let last = performance.now(); const loop = (t: number) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; G.uTime.value += dt; for (const f of lab.tick) f(dt); view.render(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); } })();
