// Where the people of the city really end up. The game stands a body on the highest floor within a step of its mark and poses it there:
// someone who sits needs the ground under his mark and the seat just behind it, someone who leans needs a wall at his back.
import type { Builder, Mark } from './builder.ts';
import { Solids, type Solid } from './solids.ts';

const SITS: readonly unknown[] = ['old_man_wall', 'ally_lycian', 'king_priam'], LEANS: readonly unknown[] = ['gate_guard'], STANDS = ['npc', 'idle', 'spawn', 'dog', 'horse', 'spar', 'range', 'rampart'];
/** How far a sitter's mark lies inside the front edge of his seat, and how much free floor he wants behind it. */
const IN = 0.07, FREE = 0.045, BODY = 0.34;
interface Cut { s: Solid; /** direction he faces, in the seat's own axes */ side: string; ux: number; uz: number; d: number }

/** Angles on a round bench (radius R, h above the frame) with the ground a seat's height below, best first and well apart. */
export function around(b: Builder, R: number, h: number, n: number): number[] {
  const y = b.world([0, 0, 0])[1] + h - 0.45, l: [number, number][] = []; for (let i = 0; i < 48; i++) { const a = (i * Math.PI) / 24, d = Math.max(...[-IN, 0.03, 0.2, 0.42].map((k) => { const q = b.world([Math.sin(a) * (R + k), 0, Math.cos(a) * (R + k)]); return Math.abs(y - b.solids.floor(q[0], q[2], y + 0.35)); })); if (d < 0.07) l.push([a, d]); }
  l.sort((p, q) => p[1] - q[1]); const out: number[] = []; for (const [a] of l) if (out.length < n && out.every((c) => Math.cos(a - c) < 0.72)) out.push(a); return out;
}

function seat(S: Solids, m: Mark, fx: number, fz: number): { s: Solid; e: number } | null {
  for (const q of [0, -0.06, -0.12, 0.06, -0.2, 0.12, -0.3]) {
    const x = m.x + fx * q, z = m.z + fz * q; let s: Solid | null = null, t = -1e9; for (const k of S.at(x, z) ?? []) { const y = Solids.top(k, x, z); if (Solids.inside(k, x, z) && y > m.y + 0.2 && y < m.y + 0.66 && y > t) { s = k; t = y; } }
    if (s) { let e = q; while (e < q + 1.4 && Solids.inside(s, m.x + fx * e, m.z + fz * e)) e += 0.01; return { s, e }; }
  }
  return null;
}
/** Nearest wall that reaches a man's shoulders: distance and the way to it. */
function wall(S: Solids, m: Mark): [number, number] | null {
  let best: [number, number] | null = null; for (let i = 0; i < 24; i++) { const a = m.yaw + (i * Math.PI) / 12, u = Math.sin(a), v = Math.cos(a); for (let d = 0.05; d < (best ? best[0] : 1.7); d += 0.05) { const x = m.x + u * d, z = m.z + v * d; if ((S.at(x, z) ?? []).some((k) => k.y0 < m.y + 0.6 && Solids.top(k, x, z) > m.y + 0.9 && (k.round ? k.hx > 0.28 : Math.max(k.hx, k.hz) > 0.45) && Solids.inside(k, x, z))) { best = [d, a]; break; } } }
  return best;
}

/** Last of all: feet on whatever floor ended up beneath them, seats under thighs, backs against walls. */
export function settle(b: Builder, from: number): void {
  const S = b.solids, cuts: Cut[] = [], sat: [Mark, Solid][] = []; for (let i = from; i < b.marks.length; i++) {
    const m = b.marks[i]; if (!STANDS.includes(m.kind)) continue; const d = m.data ?? {};
    if (d.pose === 'sit' || SITS.includes(d.role)) {
      const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), k = seat(S, m, fx, fz); if (!k) { if (d.seat) { m.x += fx * 0.06; m.z += fz * 0.06; } else if (d.pose) d.pose = 'ground'; m.y = S.floor(m.x, m.z, m.y + 0.4); continue; } // a stool is no obstacle
      m.x += fx * (k.e - IN); m.z += fz * (k.e - IN); const x = m.x, z = m.z; S.push(x, z, BODY, m.y + 0.62, m.y + 1.6); m.x = S.px; m.z = S.pz; const back = Math.max(0, -((m.x - x) * fx + (m.z - z) * fz)), { s } = k, ux = fx * s.c - fz * s.s, uz = fx * s.s + fz * s.c; cuts.push({ s, side: s.round ? 'o' : Math.abs(ux) > Math.abs(uz) ? (ux > 0 ? 'e' : 'w') : uz > 0 ? 's' : 'n', ux, uz, d: IN + FREE + back }); sat.push([m, s]); continue;
    }
    if (d.pose === 'lean' || LEANS.includes(d.role)) { const w = wall(S, m); if (w) { const u = Math.sin(w[1]), v = Math.cos(w[1]), x = m.x + u * (w[0] - 0.12), z = m.z + v * (w[0] - 0.12); S.push(x, z, BODY, m.y + 0.5, m.y + 0.9); m.x = S.px; m.z = S.pz; if (Math.hypot(S.px - x, S.pz - z) > 0.05) m.yaw = Math.atan2(S.px - x, S.pz - z); } else if (d.pose) d.pose = 'stand'; }
    const y = S.floor(m.x, m.z, m.y + 0.5); if (Math.abs(y - m.y) < 0.6) m.y = y;
  }
  // the firm part of a seat steps back from its front edge, once for everybody on it
  const done = new Map<Solid, Map<string, Cut>>(); for (const c of cuts) { const l = done.get(c.s) ?? new Map<string, Cut>(), o = l.get(c.side); if (!o || o.d < c.d) l.set(c.side, c); done.set(c.s, l); }
  for (const [s, l] of done) for (const [side, { d, ux, uz }] of l) {
    if (s.round) { if (s.hx > 0.6 || l.size > 1) s.hx = s.hz = Math.max(0.05, s.hx - d); else { const k = Math.min(d / 2, s.hx - 0.04); s.x -= (ux * s.c + uz * s.s) * k; s.z -= (-ux * s.s + uz * s.c) * k; s.hx = s.hz = s.hx - k; } continue; }
    const across = side === 'e' || side === 'w', q = Math.min((d / Math.max(0.7, across ? Math.abs(ux) : Math.abs(uz))) / 2, (across ? s.hx : s.hz) - 0.03), k = side === 'e' || side === 's' ? -q : q; if (across) { s.hx -= q; s.x += k * s.c; s.z -= k * s.s; } else { s.hz -= q; s.x += k * s.s; s.z += k * s.c; }
  }
  for (const [m, s] of sat) { m.y = S.floor(m.x, m.z, m.y + 0.3); s.y1 -= Math.max(0, Solids.top(s, m.x, m.z) - m.y - 0.46); }
}
