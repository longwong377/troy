// Scenes told by the camera: one take after another, faces close, the world still going on behind. Any take can be hurried along.
import * as THREE from 'three';
import { G } from '../render/globals.ts';
import { angleLerp, clamp, damp, smooth } from '../core/math.ts';
import { B } from '../character/skeleton.ts';
import type { Fighter } from '../combat/fighter.ts';
import type { Shot } from './camera.ts';
import type { Script, Teller } from './story.ts';
import { clearView } from './walk.ts';
import { PIECES } from '../character/gear/wardrobe.ts';

type At = Shot['at'];
/** Set up when its take begins; then told the seconds since. Returns how far off the sharp thing is. */
export type Cam = (t: Teller) => (s: number, o: Parameters<At>[1]) => number;
export interface Take { cam: Cam; T?: number; /** who says what, over it */ say?: [string, string]; verse?: string; on?: () => void; /** 0 a deep picture .. 1 only the face is sharp */ blur?: number; /** seconds of travelling there from the last take, in place of a cut */ glide?: number }

const at = (f: Fighter, b: number, k: 0 | 1 | 2) => f.a.bonesP[b * 3 + k];
/** Where his face is, followed without its little shakes. */
const face = (f: Fighter) => { const p = [at(f, B.head, 0), at(f, B.head, 1) + 0.05, at(f, B.head, 2)]; let last = 0; return (s: number) => { const q = damp(5, Math.max(0, s - last)); last = s; for (const k of [0, 1, 2] as const) p[k] += (at(f, B.head, k) + (k === 1 ? 0.05 : 0) - p[k]) * q; return p; }; };
/** Which way he is really looking: his body, not where he was put. */
const facing = (f: Fighter) => { const G = f.a.bonesG, o = B.head * 4, x = G[o], y = G[o + 1], z = G[o + 2], w = G[o + 3]; const vx = 2 * (x * z + w * y), vz = 1 - 2 * (x * x + y * y); return Math.hypot(vx, vz) > 0.3 ? Math.atan2(vx, vz) : f.yaw; };

/** One face. `a` is how far round from the front, `d` how near. */
export const close: (f: Fighter, o?: { a?: number; d?: number; h?: number; fov?: number; push?: number }) => Cam = (f: Fighter, o: { a?: number; d?: number; h?: number; fov?: number; push?: number } = {}): Cam => (t) => {
  bare(f); const P = face(f), p0 = P(0), want = o.a ?? 0.55, [an, far] = clearView(t.g, p0[0], p0[1] - 0.04, p0[2], facing(f), want, o.d ?? 1.05), sd = Math.sign(want) || 1, h = o.h ?? 0.02, rx = Math.cos(an) * 0.10 * sd, rz = -Math.sin(an) * 0.10 * sd;
  return (s, q) => { const p = P(s), d = far - (o.push ?? 0.05) * smooth(s / 6), a = an + s * 0.010 * sd; q.ex = p[0] + Math.sin(a) * d; q.ey = p[1] + h; q.ez = p[2] + Math.cos(a) * d; q.tx = p[0] + rx; q.ty = p[1] - 0.05; q.tz = p[2] + rz; q.fov = o.fov ?? 34; return d; };
};
/** Two people, from beside them. */
export const two = (a: Fighter, b: Fighter, o: { s?: number; d?: number; h?: number; look?: number; fov?: number; push?: number } = {}): Cam => (t) => {
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, y = Math.min(a.y, b.y), line = Math.atan2(b.x - a.x, b.z - a.z), gap = Math.hypot(b.x - a.x, b.z - a.z), D = (o.d ?? 2.2) + gap * 0.75, n = o.s ?? 1;
  let best = [line + n * 1.45, 0]; for (const w of [1.45, 1.15, 1.8, -1.45, -1.15, -1.8]) { const an = line + n * w, h = t.g.W.sol.ray(mx, y + 1.3, mz, Math.sin(an), 0.02, Math.cos(an), D + 0.3)?.t ?? 99, k = Math.min(D, h - 0.3); if (k > best[1] + 0.3) best = [an, k]; } const [an, d] = best;
  return (s, q) => { const u = d - (o.push ?? 0.25) * smooth(s / 8), w = an + s * 0.008 * n; q.ex = mx + Math.sin(w) * u; q.ey = y + (o.h ?? 1.35); q.ez = mz + Math.cos(w) * u; q.tx = mx; q.ty = y + (o.look ?? 1.2); q.tz = mz; q.fov = o.fov ?? 40; return u; };
};
/** Past one man's shoulder at another. */
export const over = (a: Fighter, b: Fighter, o: { s?: number; d?: number; h?: number; fov?: number } = {}): Cam => () => {
  const A = face(a), Q = face(b), s0 = o.s ?? 1; return (s, q) => { const p = A(s), r = Q(s), w = Math.atan2(r[0] - p[0], r[2] - p[2]), d = o.d ?? 0.85, sx = Math.cos(w) * 0.42 * s0, sz = -Math.sin(w) * 0.42 * s0; q.ex = p[0] - Math.sin(w) * d + sx; q.ey = p[1] + (o.h ?? 0.12); q.ez = p[2] - Math.cos(w) * d + sz; q.tx = r[0]; q.ty = r[1] - 0.1; q.tz = r[2]; q.fov = (o.fov ?? 38) - s * 0.15; return Math.hypot(q.ex - r[0], q.ez - r[2]); };
};
/** From a place to a place. Heights are above the ground there. */
export const wide = (e: [number, number, number], l: [number, number, number], o: { by?: [number, number, number]; fov?: number; over?: number; high?: boolean } = {}): Cam => (t) => {
  const g = (x: number, z: number) => (o.high ? 0 : t.g.world.y(x, z)), ey = g(e[0], e[2]) + e[1], ly = g(l[0], l[2]) + l[1], b = o.by ?? [0, 0, 0], T = o.over ?? 7; return (s, q) => { const u = smooth(clamp(0.12 + s / T, 0, 1)); q.ex = e[0] + b[0] * u; q.ey = ey + b[1] * u; q.ez = e[2] + b[2] * u; q.tx = l[0]; q.ty = ly; q.tz = l[2]; q.fov = o.fov ?? 42; return Math.hypot(l[0] - q.ex, l[2] - q.ez); };
};

/** Put his helmet by and let his shield down: this is for his face. */
const onHead = (n: string) => PIECES[n]?.slot === 'crest' || (PIECES[n]?.slot === 'head' && !!PIECES[n].covers), bared = new Map<Fighter, string[]>();
function bare(f: Fighter) { const a = f.a; f.i.guard = f.i.block = false; if (bared.has(f) || !f.alive) return; const on = a.worn.filter(onHead); bared.set(f, a.worn); if (on.length) { a.worn = a.worn.filter((n) => !onHead(n)); if (!a.worn.some((n) => PIECES[n]?.slot === 'hair')) a.worn.push(f.hero ? 'hairWarrior' : 'hairCurly'); a.dress(); } }
function helmed() { for (const [f, w] of bared) { f.gaze = null; if (f.gone) continue; const a = f.a; if (/^(talk|listen)$/.test(a.c.act)) a.c.act = ''; if (a.worn.length !== w.length || a.worn.some((n, i) => n !== w[i])) { a.worn = w; a.dress(); } if (f.brain && /^(talk|listen)$/.test(f.brain.act)) f.brain.act = ''; } bared.clear(); }
/** Something large, from wherever in reach it can be seen best. */
export const at3 = (x: number, y: number, z: number, o: { d?: number; h?: number; fov?: number; from?: number } = {}): Cam => (t) => {
  const g = t.g, D = o.d ?? 12, Y = g.world.y(x, z) + y; let b = [0, 0, 0], bs = -1; for (let i = 0; i < 28; i++) for (const k of [1, 0.75, 0.55]) { const a = (o.from ?? 0) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.225, ex = x + Math.sin(a) * D * k, ez = z + Math.cos(a) * D * k, ey = g.W.sol.floor(ex, ez, g.world.y(ex, ez) + 0.6) + (o.h ?? 1.3); let clear = 0; for (const [u, v] of [[0, 0], [0, 1.6], [0, -2.4], [1.3, 0], [-1.3, 0]]) { const tx = x + Math.cos(a) * u, tz = z - Math.sin(a) * u, dx = tx - ex, dy = Y + v - ey, dz = tz - ez, l = Math.hypot(dx, dy, dz), h = g.W.sol.ray(ex, ey, ez, dx / l, dy / l, dz / l, l - 1.6, true); if (!h) clear += u || v ? 1 : 3; } const s = clear + k - Math.abs(Math.ceil(i / 2)) * 0.05; if (s > bs) { bs = s; b = [ex, ey, ez]; } }
  return (s, q) => { const u = 0.10 * smooth(s / 7); q.ex = b[0] + (x - b[0]) * u; q.ey = b[1] + 0.3 * u; q.ez = b[2] + (z - b[2]) * u; q.tx = x; q.ty = Y; q.tz = z; q.fov = o.fov ?? 50; return Math.hypot(b[0] - x, b[2] - z); };
};

/** Which of two is speaking shows in his hands. */
function speak(f: Fighter, act: string) { if (Math.hypot(f.vx, f.vz) > 0.3) return; const c = f.a.c, was = f.brain ? f.brain.act : c.act; if (f.a.doll || !/^(|stand|talk|listen)$/.test(was)) return; if (f.brain) f.brain.act = act; if (c.act !== act) { c.act = act; c.actT = 0; } }

/** a face is given a little light of its own while it is what the picture is of */
const lamp = new THREE.Vector2(), mine = new THREE.Vector2(-1, -1), fill = G.uFill.value as THREE.Vector2;

/** Play them. The last one stays up if `hold` is set, until cut() is called. `who` are the two who face one another. */
export function* film(t: Teller, takes: Take[], hold = false, who?: Fighter[]): Script {
  if (who) { const [a, b] = who; for (const f of who) bare(f); if (b) for (const [f, o] of [[a, b], [b, a]]) { f.gaze = o; f.i.yaw = Math.atan2(o.x - f.x, o.z - f.z); } }
  const g = t.g, p = t.p, P = g.view.post.s, floor = p.floor; g.W.truce = true; g.hand.frozen = true; p.floor = Math.max(1, floor, Math.min(p.hp, p.hpMax * 0.2)); g.hud.film(g.input.name('use')); if (!fill.equals(mine)) { lamp.copy(fill); fill.set(lamp.x * 1.7 + 0.35, lamp.y * 1.25); mine.copy(fill); }
  for (const k of takes) {
    if (who) for (const f of who) speak(f, k.say && (k.say[0] === 'You') === (f === p) ? 'talk' : 'listen'); k.on?.(); const cam = k.cam(t); g.hud.hush(); g.hud.unverse(); if (k.say) g.hud.say(k.say[0], k.say[1], 30); if (k.verse) g.hud.verse(k.verse, true); P.aperture = k.blur ?? 0.3; g.eye.play({ T: 1000, t: 0, ease: k.glide ?? 0, at: (u, o) => { P.focus = Math.max(0.4, cam(u * 1000, o)); } });
    const T = Math.max(k.T ?? 0, k.say ? clamp(1.5 + k.say[1].length * 0.062, 2.2, 9) : k.verse ? clamp(2 + k.verse.length * 0.05, 3, 8) : 3); let s = 0; while (s < T) { s += yield; if (s > 0.35 && (g.input.hit('use') || g.input.hit('dodge') || g.input.hit('attack'))) break; if (!p.alive) break; }
  }
  g.hud.hush(); p.floor = floor; if (!hold) cut(t, who?.[1] ? Math.atan2((who[0] === p ? who[1] : who[0]).x - p.x, (who[0] === p ? who[1] : who[0]).z - p.z) : p.yaw);
}
/** Before anybody is asked what he will do, he is shown whom it would be done to. */
export function* regard(t: Teller, cam: Cam): Script { const g = t.g, P = g.view.post.s, c = cam(t); g.hand.frozen = true; g.W.truce = true; const i = t.p.i; i.mx = i.mz = 0; g.eye.play({ T: 1000, t: 0, ease: 0.9, clear: true, at: (u, o) => { P.focus = Math.max(0.4, c(u * 1000, o)); } }); P.aperture = 0.12; let s = 0; while (s < 1.5) s += yield; }
export function unregard(t: Teller) { const g = t.g, s = g.eye.shot; if (s) { const o = { ex: 0, ey: 0, ez: 0, tx: 0, ty: 0, tz: 0, fov: 0 }; s.at(s.t / s.T, o); g.eye.yaw = Math.atan2(o.tx - o.ex, o.tz - o.ez); } g.eye.shot = null; g.view.post.s.aperture = 0; g.hand.frozen = false; g.W.truce = false; }
export function cut(t: Teller, yaw = t.p.yaw) { const g = t.g; g.eye.shot = null; g.view.post.s.aperture = 0; g.hud.film(null); if (fill.equals(mine)) fill.copy(lamp); mine.set(-1, -1); g.W.truce = false; g.hand.frozen = false; helmed(); g.eye.reset(t.p, yaw); }
void angleLerp;
