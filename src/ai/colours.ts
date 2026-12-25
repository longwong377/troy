// A company's colours: carried behind its first rank, leaning when it goes forward, and dropped when it runs.
import { clamp, qAxis, qMul } from '../core/math.ts';
import { newLook, type Look, writeLook } from '../character/cast.ts';
import { MAT } from '../character/charmat.ts';
import { Rng } from '../core/math.ts';
import { TROOPS } from '../game/troops.ts';
import type { Fighter } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import type { Army, Band } from './army.ts';
import { DO } from './crowd.ts';

interface Pole { b: Band; look: number; name: string; x: number; y: number; z: number; has: boolean; down: boolean; lean: number; who: { i: number; f: Fighter | null } | null; seed: number }
const q1 = new Float32Array(4), q2 = new Float32Array(4), q3 = new Float32Array(4);
export class Colours {
  private A: Army; private W: War; private r = new Rng(31); private list: Pole[] = []; private seen = new Set<Band>(); private t = 0; private n = 0; private dead = 0;
  constructor(A: Army, W: War) { this.A = A; this.W = W; }
  clear() { for (const p of this.list) if (!p.down) this.W.S.cast.releaseLook(p.look); this.list.length = 0; this.seen.clear(); }
  private raise(b: Band, r: Rng) {
    const T = TROOPS[b.troop], L: Partial<Look> = { dyeA: r.pick(b.side ? [[0.07, 0.12, 0.34], [0.55, 0.38, 0.10], [0.08, 0.20, 0.22]] : [[0.36, 0.035, 0.02], [0.05, 0.045, 0.05], [0.48, 0.40, 0.28]]) as [number, number, number], dyeB: b.side ? [0.72, 0.52, 0.16] : [0.74, 0.62, 0.42], emblem: r.pick(T.emblems ?? (b.side ? [7, 8] : [1, 12])), dirt: 0.25, seed: r.next() }; if ((L.dyeA![0] > 0.4)) L.dyeB = b.side ? [0.06, 0.09, 0.28] : [0.25, 0.03, 0.02];
    const row = this.W.S.cast.allocLook(); if (row < 0) return; writeLook(this.W.S.cast, row, newLook(L)); this.list.push({ b, look: row, name: b.side ? 'coloursT' : 'coloursA', x: 0, y: -99, z: 0, has: false, down: false, lean: 0, who: null, seed: r.next() * 9 });
  }
  /** Another man of the front ranks takes it up, if there is one. */
  private bearer(p: Pole) { const b = p.b, C = this.A.C, mid = b.files >> 1; for (const k of [1, 0, 2, 3]) for (let d = 0; d < b.files; d++) { const j = mid + (d & 1 ? 1 : -1) * ((d + 1) >> 1); if (j < 0 || j >= b.files) continue; const m = b.cells[k * b.files + j]; if (m && (m.f ? m.f.alive && !m.f.player : m.i >= 0 && C.st[m.i] < DO.dying)) { p.who = m; return; } } p.who = null; }
  update(dt: number) {
    const A = this.A; if (!A.def) { if (this.list.length) this.clear(); return; } this.t += dt; for (const b of A.bands) if (!this.seen.has(b)) { this.seen.add(b); if (!b.bow && b.n0 >= 12) this.raise(b, this.r); }
    for (const p of this.list) {
      if (p.down) continue; const b = p.b, C = A.C, w = p.who; if (!w || !(w.f ? w.f.alive : w.i >= 0 && C.st[w.i] < DO.dying)) this.bearer(p); const m = p.who, yaw = A.facing(b.side);
      if (b.state === 'rout' || b.state === 'gone' || !m) { if (p.has) this.fall(p, yaw); p.down = true; continue; }
      const x = m.f ? m.f.x : C.x[m.i], z = m.f ? m.f.z : C.z[m.i], y = m.f ? m.f.y : C.y[m.i], tx = x - Math.cos(yaw) * 0.30 + Math.sin(yaw) * 0.10, tz = z + Math.sin(yaw) * 0.30 + Math.cos(yaw) * 0.10, k = p.has ? 1 - Math.exp(-dt * 9) : 1; if (y < -50) continue; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (y - p.y) * k; p.has = true; const go = b.state === 'charge' ? 0.42 : b.state === 'march' ? 0.14 : 0.03; p.lean += (go - p.lean) * (1 - Math.exp(-dt * 3));
    }
  }
  private fall(p: Pole, yaw: number) { const a = yaw + 1.2 + p.seed * 0.3; qAxis(q1, 0, 0, 1, 0, a); qAxis(q2, 0, 1, 0, 0, 1.52); qMul(q3, 0, q1, 0, q2, 0); this.W.litter.adopt(p.name, this.W.S.ward.get(p.name), new Float32Array([p.x, p.y + 0.09, p.z]), q3, p.look, 1); }
  /** Some of what the dead were holding stays standing where they stood. */
  relic(x: number, y: number, z: number, side: number, r: Rng) { if (this.dead++ % 3 || y < -50) return; const pick = r.pick(['dory', 'dory', 'javelin', 'aspis', 'aspis', 'dory']), a = r.next() * 6.283; if (pick === 'aspis') { qAxis(q1, 0, 0, 1, 0, a); qAxis(q2, 0, 1, 0, 0, r.chance(0.5) ? -1.52 : 1.42); } else { qAxis(q1, 0, 0, 1, 0, a); qAxis(q2, 0, 1, 0, 0, r.chance(0.45) ? Math.PI - r.range(0.1, 0.55) : 1.555); } qMul(q3, 0, q1, 0, q2, 0); const up = pick !== 'aspis' && Math.abs(q3[0] * q3[0] + q3[2] * q3[2]) > 0.8, h = pick === 'aspis' ? 0.05 : up ? (pick === 'dory' ? 1.28 : 0.68) : 0.035; const T = side ? 'trojan' : 'argive', K = TROOPS[T]; this.W.litter.plant(pick, x + r.range(-0.7, 0.7), y + h, z + r.range(-0.7, 0.7), q3, { dyeA: r.pick(K.a as never) as never, dyeB: r.pick(K.b as never) as never, emblem: r.pick(K.emblems as never ?? [1]) as never, dirt: 0.5, blood: r.chance(0.4) ? 0.4 : 0 }); }
  draw(cx: number, cy: number, cz: number, /** which way the eye looks */ dx = 0, dz = 0) {
    this.n = 0; const cast = this.W.S.cast; for (const p of this.list) { if (p.down || !p.has) continue; const d = Math.hypot(p.x - cx, p.z - cz); if (d > 420 || d < 0.6) continue; if (d < 7 && (dx || dz)) { /* a pole across the middle of the picture is nobody's idea of glory */ const a = (p.x - cx) * dx + (p.z - cz) * dz, o = Math.abs((p.x - cx) * dz - (p.z - cz) * dx); if (a > 0 && o < 0.55 + a * 0.07) continue; } const yaw = this.A.facing(p.b.side), s = Math.sin(this.t * 1.7 + p.seed) * 0.035; qAxis(q1, 0, 0, 1, 0, yaw); qAxis(q2, 0, 1, 0, 0, clamp(p.lean + s, -0.2, 0.6)); qMul(q3, 0, q1, 0, q2, 0); const at = [p.x, p.y + 1.02, p.z, 1], g = this.W.S.ward.get(p.name); cast.drawLoose(g, d < 12 ? 0 : d < 45 ? 1 : 2, at, q3, p.look + (d < 40 ? cast.drape.flag(p, g, MAT.emblem, at, q3) : 0)); this.n++; } void cy;
  }
}
