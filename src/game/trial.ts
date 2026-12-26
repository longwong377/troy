// The machine is tried: a battle and a walk over the city, always the same, with the clock on every frame. What comes out can be sent to somebody.
import { sat, smooth } from '../core/math.ts';
import { field } from './field.ts';
import type { Game, Mode } from './game.ts';

export interface Shot { name: string; fps: number; low: number; worst: number; frames: number }
export interface Told { machine: string; size: string; quality: string; men: number; shots: Shot[]; capped: boolean }
/** Average, the slowest hundredth and the single slowest, from the time each frame took in milliseconds. */
export function sum(name: string, ms: readonly number[]): Shot {
  if (!ms.length) return { name, fps: 0, low: 0, worst: 0, frames: 0 }; const s = [...ms].sort((a, b) => b - a), k = Math.max(1, Math.round(s.length / 100)), all = s.reduce((a, b) => a + b, 0), bad = s.slice(0, k).reduce((a, b) => a + b, 0) / k;
  return { name, fps: (1000 * s.length) / all, low: 1000 / bad, worst: s[0], frames: s.length };
}
export const said = (t: Told) => ['Kleos performance test', t.machine, `${t.size}, ${t.quality}, ${t.men} men on the field`, ...t.shots.map((s) => `${s.name}: ${s.fps.toFixed(0)} frames per second, slowest 1%: ${s.low.toFixed(0)}, longest frame: ${s.worst.toFixed(0)} ms`), ...(t.capped ? ['Limited by the screen’s refresh rate. The computer could run faster.'] : [])].join('\n');

type Eye = (k: number, out: number[]) => void;
const SECS = 9, SETTLE = 1.6;
export async function trial(g: Game, tell: (name: string, k: number) => void): Promise<Told> {
  const dyn = g.set.dynamic, cap = g.cap, b = field(g, { you: { id: 'argive', side: 0, alt: false }, ground: 'gate', hour: 'gold', size: 2, great: 0, seed: 4 }); await b.start(); const me = g.hand.f, c = g.view.cam, men = g.W.men.length + g.crowd.n, L: number[] = [0, 0, 0, 0, 0, 0], shots: Shot[] = [];
  me.floor = me.hpMax; g.hand.peace = true; g.set.dynamic = false; g.cap = 0; g.view.setDyn(1); g.freeCam = true; g.state = 'menu'; g.hud.show(false); g.input.enabled = false;
  const y = (x: number, z: number) => g.world.y(x, z), eyes: [string, Eye][] = [
    ['In the battle line', (k, o) => { const a = 0.9 + k * 1.5, x = 214, z = 4; o[0] = x - Math.sin(a) * 7; o[2] = z - Math.cos(a) * 7; o[1] = y(o[0], o[2]) + 1.9; o[3] = x; o[4] = y(x, z) + 1.2; o[5] = z; }],
    ['Above the battlefield', (k, o) => { o[0] = 120 + 40 * k; o[2] = 60 - 70 * k; o[1] = y(o[0], o[2]) + 13; o[3] = 240; o[4] = y(240, 0) + 4; o[5] = 0; }],
    ['The city', (k, o) => { o[0] = 318 + 90 * k; o[2] = 4 + 10 * Math.sin(k * 3); o[1] = y(o[0], o[2]) + 7; o[3] = o[0] + 40; o[4] = y(o[0] + 40, 6) + 5; o[5] = 6; }],
  ];
  const mode: Mode | null = g.mode;
  try {
    for (let i = 0; i < eyes.length; i++) {
      const [name, at] = eyes[i], ms: number[] = []; let t0 = 0, last = 0;
      await new Promise<void>((done) => { const go = (t: number) => {
        if (g.mode !== mode) return done(); /* somebody has walked off */ if (!t0) t0 = t; const s = (t - t0) / 1000, k = sat((s - SETTLE) / SECS); at(smooth(k), L); c.position.set(L[0], L[1], L[2]); c.up.set(0, 1, 0); c.fov = 58; c.updateProjectionMatrix(); c.lookAt(L[3], L[4], L[5]); me.hp = me.hpMax;
        if (last && s > SETTLE && !document.hidden) ms.push(t - last); last = document.hidden ? 0 : t; tell(name, (i + k) / eyes.length); if (s > SETTLE + SECS) done(); else requestAnimationFrame(go); }; requestAnimationFrame(go); });
      shots.push(sum(name, ms));
    }
  } finally { g.set.dynamic = dyn; g.cap = cap; g.freeCam = false; }
  const gl = g.view.gl.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), q = g.view.post, f = shots.map((s) => s.fps), capped = Math.max(...f) - Math.min(...f) < 1.5 && f[0] > 29;
  return { machine: String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), size: `${Math.round(q.w)} by ${Math.round(q.h)}`, quality: ['Low', 'Medium', 'High', 'Ultra'][g.view.q.tier], men, shots, capped };
}
