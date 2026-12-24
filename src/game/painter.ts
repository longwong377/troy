// Stands at the edge of the fight with a sharp stick and wet clay, and remembers the best of it.
import type { Fighter } from '../combat/fighter.ts';
import { Snap } from '../render/snap.ts';
import type { Deed } from './deeds.ts';
import type { Game } from './game.ts';

export interface Scene { art: HTMLCanvasElement; worth: number; you: string; foe: string; /** where in the picture the two of them stand, 0..1 */ xa: number; xb: number; at: number }
const WORTH: Partial<Record<Deed['kind'], number>> = { duel_won: 9, behead: 6, leap: 6, impale: 5, gut: 5, sever: 5, riposte: 4, execute: 4, throw: 4, barehands: 6, shieldkill: 5, shot: 2, kill: 1.5 };
export class Painter {
  scenes: Scene[] = []; private g: Game; private snap: Snap | null = null; private want: { a: Fighter; b: Fighter; worth: number; t: number } | null = null; private lastAt = -9;
  constructor(g: Game) { this.g = g; }
  clear() { this.scenes = []; this.want = null; this.lastAt = -9; }
  /** Something worth painting has just been done by a to b. */
  see(a: Fighter, b: Fighter, d: Deed) { const worth = (WORTH[d.kind] ?? 1) * (b.hero ? 2 : 1) * (this.scenes.length < 3 ? 2 : 1), least = this.scenes.length >= 7 ? Math.min(...this.scenes.map((s) => s.worth)) : 0; if (worth <= least || (this.g.time - this.lastAt < 1.2 && worth < 6)) return; this.want = { a, b, worth, t: 0.07 }; }
  /** After the frame has been drawn. */
  update(dt: number) {
    const w = this.want; if (!w) return; w.t -= dt; if (w.t > 0) return; this.want = null; this.lastAt = this.g.time; const g = this.g, { a, b } = w, bx = b.a.doll?.cx ?? b.x, bz = b.a.doll?.cz ?? b.z; if (a.gone || b.gone) return; this.snap ??= new Snap(g.view); let dx = bx - a.x, dz = bz - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (l > 5) return;
    // the victor always goes from left to right, as they painted it: the eye looks along the line that has him on the left
    const yaw = Math.atan2(dz, -dx), x = (a.x + bx) / 2, z = (a.z + bz) / 2, right: [number, number] = [-Math.cos(yaw), Math.sin(yaw)], tall = 2.55, wide = (tall * 4) / 3, y = Math.min(a.y, b.y), side = (f: { x: number; z: number }) => ((f.x - x) * right[0] + (f.z - z) * right[1]) / wide + 0.5;
    const others = [...g.W.men, ...g.W.fallen].filter((f) => f !== a && f !== b && !f.gone).map((f) => ({ f, s: side(f), d: Math.hypot(f.x - x, f.z - z) })).filter((q) => q.d < 3.6 && (q.s < 0.16 || q.s > 0.84) && q.s > -0.1 && q.s < 1.1).sort((p, q) => p.d - q.d).slice(0, 3); const C = g.cast;
    void this.snap.take(x, y, z, yaw, tall, () => { C.begin(); for (const f of [a, b, ...others.map((o) => o.f)]) f.a.draw(0); C.end(); }).then((art) => { if (!art) return; this.scenes.push({ art, worth: w.worth, you: a.who.name, foe: b.who.name, xa: side(a), xb: side({ x: bx, z: bz }), at: g.kleos?.rec.seconds ?? 0 }); if (this.scenes.length > 7) this.scenes.splice(this.scenes.indexOf(this.scenes.reduce((m, s) => (s.worth < m.worth ? s : m))), 1); });
  }
}
