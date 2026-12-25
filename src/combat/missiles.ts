// Arrows, spears and stones in the air, and what they stick in.
import { clamp, lerp, qAxis, qFromTo, qMul, qMulConjA, qNormalize, qRot, qRotInv, rnd, sat } from '../core/math.ts';
import type { GearGeo } from '../character/cast.ts';
import { newLook, writeLook } from '../character/cast.ts';
import { SURF } from '../world/solids.ts';
import { WEAPONS } from './arms.ts';
import { type Fighter, ST } from './fighter.ts';
import type { War } from './war.ts';

const FLY = [0, 0, 0];
export interface Flight { name: string; gear: GearGeo; x: number; y: number; z: number; vx: number; vy: number; vz: number; readonly q: Float32Array; by: Fighter | null; side: number; m: number; /** how well it pierces */ k: number; blunt: boolean; /** from its middle to the point */ tip: number; look: number; t: number; /** has struck something and is only tumbling now */ spent: boolean; /** a man it has already gone through */ through?: Fighter; wx: number; wy: number; wz: number; heard: boolean; scale: number; /** decoration from the massed archers: harmless to the few near men unless it hits them */ mass: boolean }
export interface Stick { gear: GearGeo; name: string; p: Float32Array; q: Float32Array; look: number; t: number; scale: number }
const G = 9.81, UP = [0, 1, 0], p1 = new Float32Array(3), q1 = new Float32Array(4), q2 = new Float32Array(4);

export class Missiles {
  readonly air: Flight[] = []; /** standing in the ground and walls */ readonly stuck: Stick[] = []; private W: War; private looks: number[] = []; maxStuck = 700; /** told where a shaft of the massed archers comes down */ onFall: ((x: number, y: number, z: number, side: number) => void) | null = null;
  constructor(W: War) { this.W = W; }
  private lookOf(side: number) { let l = this.looks[side]; if (l === undefined) { l = this.W.S.cast.allocLook(); writeLook(this.W.S.cast, l, newLook({ dyeA: side ? [0.75, 0.72, 0.66] : [0.12, 0.10, 0.09], dyeB: side ? [0.55, 0.40, 0.14] : [0.55, 0.05, 0.03], dirt: 0.1 })); this.looks[side] = l; } return l; }
  shoot(name: string, x: number, y: number, z: number, vx: number, vy: number, vz: number, by: Fighter | null, side: number, look = -1, scale = 1, mass = false): Flight {
    const w = WEAPONS[name], arrow = name === 'arrow', g = this.W.S.ward.get(name === 'rock' ? 'boulder' : name), f: Flight = { name, gear: g, x, y, z, vx, vy, vz, q: new Float32Array(4), by, side, m: arrow ? 0.05 : w.mass, k: arrow ? 1 : Math.max(0.35, w.stab) * 0.72, blunt: name === 'rock' || (!arrow && w.stab < 0.3), tip: arrow ? 0.4 : w.tip, look: look < 0 ? this.lookOf(side) : look, t: 0, spent: false, wx: 0, wy: 0, wz: 0, heard: false, scale, mass }; qFromTo(f.q, 0, 0, 1, 0, vx, vy, vz); this.air.push(f); return f;
  }
  /** Elevation needed to reach a point; steep when `lob`. Returns the direction, or null when it is too far. */
  static solve(dx: number, dy: number, dz: number, v: number, lob = false): [number, number, number] | null { const d = Math.hypot(dx, dz), a = v * v * v * v - G * (G * d * d + 2 * dy * v * v); if (a < 0) return null; const t = Math.atan2(v * v + (lob ? 1 : -1) * Math.sqrt(a), G * d), c = Math.cos(t); return [(dx / (d || 1)) * c, Math.sin(t), (dz / (d || 1)) * c]; }
  /** A man lets go: bowstring or hand. */
  launch(f: Fighter, draw: number) {
    const W = this.W, a = f.a, w = a.wdef, bow = w.guard === 'bow', n = a.anim, name = bow ? 'arrow' : a.weapon!; if (!name) return; let v = bow ? lerp(22, 58, draw) * Math.sqrt(f.tr.power) : w.throw! * lerp(0.6, 1, draw) * Math.sqrt(f.tr.power); if (!bow) v += Math.max(0, f.vx * Math.sin(f.yaw) + f.vz * Math.cos(f.yaw)) * 0.6; const x = n.wp[0] + Math.sin(f.yaw) * (bow ? 0.1 : 0.35), y = Math.max(n.wp[1], f.y + 1.35), z = n.wp[2] + Math.cos(f.yaw) * (bow ? 0.1 : 0.35); let dir: [number, number, number]; const t = f.aimAt;
    if (t) { const dx = t[0] - x, dy = t[1] - y, dz = t[2] - z, l = Math.hypot(dx, dy, dz) || 1, straight: [number, number, number] = [dx / l, dy / l, dz / l], arc = Missiles.solve(dx, dy, dz, v * 0.985) ?? [straight[0] * 0.75, 0.66, straight[2] * 0.75], k = f.player ? W.diff.assist * 0.92 : 1; dir = [0, 1, 2].map((i) => lerp(straight[i], arc[i], k)) as [number, number, number]; } else { const p = f.i.pitch, c = Math.cos(p); dir = [Math.sin(f.yaw) * c, -Math.sin(p), Math.cos(f.yaw) * c]; }
    const e = f.player ? (1 - draw) * 0.02 + (f.limb[2] < 0.6 ? 0.03 : 0) : lerp(0.055, 0.010, f.tr.skill) * (bow ? 1 : 1.3); if (e) for (let i = 0; i < 3; i++) dir[i] += (rnd.next() + rnd.next() - 1) * e; const l = Math.hypot(...dir); const s = this.shoot(name, x, y, z, (dir[0] / l) * v, (dir[1] / l) * v, (dir[2] / l) * v, f, f.side, bow ? -1 : a.keepLook(), bow ? 1 : n.k * a.c.scale); void s; if (bow) { if (f.gift !== 'paris') f.missiles--; W.sound('bow_loose', f, 0.5 + 0.5 * draw); } else { a.arm(null); f.weigh(); W.sound('spear_throw', f, 0.8); W.effort(f, 0.9); f.wantsAct = 'draw'; }
  }
  update(dt: number) {
    const W = this.W, air = this.air, ears = W.player; for (let i = air.length - 1; i >= 0; i--) {
      const s = air[i], A = this.W.air, k = s.name === 'arrow' ? 2.4 : 1; s.t += dt; const v = Math.hypot(s.vx, s.vy, s.vz), drag = s.name === 'arrow' ? 0.0011 * v : 0.0006 * v; s.vx -= (s.vx - A.wx * k) * drag * dt; s.vy -= (G + s.vy * drag) * dt; s.vz -= (s.vz - A.wz * k) * drag * dt; const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, nz = s.z + s.vz * dt; let gone = false;
      if (s.spent) { const a = Math.hypot(s.wx, s.wy, s.wz) || 1; qAxis(q1, 0, s.wx / a, s.wy / a, s.wz / a, a * dt); qMul(q2, 0, q1, 0, s.q, 0); s.q.set(q2); qNormalize(s.q, 0); const g = W.sol.floor(nx, nz, ny + 0.3); if (ny < g + 0.02) { this.lay(s, nx, g + 0.012, nz); gone = true; } }
      else {
        // where the point goes this frame
        const l = 1 / (v || 1), tx = s.vx * l, ty = s.vy * l, tz = s.vz * l, ax = s.x + tx * s.tip, ay = s.y + ty * s.tip, az = s.z + tz * s.tip, bx = nx + tx * s.tip, by = ny + ty * s.tip, bz = nz + tz * s.tip, d = Math.hypot(bx - ax, by - ay, bz - az) || 1e-6; qFromTo(q1, 0, 0, 1, 0, s.vx, s.vy, s.vz); s.q.set(q1); if (s.t > 14 || ny < -30) gone = true;
        if (ears && !s.heard && s.by !== ears) { const q = clamp(((ears.x - ax) * (bx - ax) + (ears.y + 1.6 - ay) * (by - ay) + (ears.z - az) * (bz - az)) / (d * d), 0, 1), h = Math.hypot(ax + (bx - ax) * q - ears.x, ay + (by - ay) * q - ears.y - 1.6, az + (bz - az) * q - ears.z); if (h < 2.6) { s.heard = true; W.snd?.play('arrow_by', { x: ax, y: ay, z: az, speed: v, size: s.tip }); } }
        let hit = false, hd = 2; let who: Fighter | null = null, cap = -1, sh = false, X = 0, Y = 0, Z = 0;
        for (const m of W.men) { if (m === s.by || m === s.through || W.locked(m) || (m.side === s.side && (s.t < 0.35 || s.mass)) || Math.abs(m.x - ax) > d + 1.6 || Math.abs(m.z - az) > d + 1.6 || m.y > ay + 2.6 + d || m.y + 2.6 + d < ay) continue;
          if (m.a.sdef && m.up) { const k = this.shieldCross(m, ax, ay, az, bx, by, bz); if (k >= 0 && k < hd) { hd = k; who = m; sh = true; X = ax + (bx - ax) * k; Y = ay + (by - ay) * k; Z = az + (bz - az) * k; hit = true; } }
          const c = W.touch(m, ax, ay, az, bx, by, bz, s.blunt ? 0.07 : 0.012); if (c >= 0 && W.at < hd) { hd = W.at; who = m; cap = c; sh = false; X = W.hx; Y = W.hy; Z = W.hz; hit = true; } }
        const w = W.sol.ray(ax, ay, az, (bx - ax) / d, (by - ay) / d, (bz - az) / d, d, true); if (w && w.t / d < hd) { this.strikeWorld(s, w.t, ax, ay, az, (bx - ax) / d, (by - ay) / d, (bz - az) / d, v, w.s ? w.s.surf : -1, w.nx, w.ny, w.nz); hit = false; gone = !s.spent; }
        if (hit && who) { if (who.safe > 0) { if (who.player) { W.h.slow?.(0.3, 0.35); who.safe = Math.max(who.safe, 0.05); } } else gone = this.strikeMan(s, who, sh, cap, X, Y, Z, tx, ty, tz, v) && !s.spent; }
      }
      if (gone) { air.splice(i, 1); continue; } if (!s.spent || s.t >= 0) { s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; }
    }
  }
  /** Where a path crosses a shield's face, 0..1, or -1. */
  private shieldCross(f: Fighter, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number { const s = f.a.sdef!, n = f.a.anim, k = f.a.c.scale * n.k; qRotInv(p1, 0, n.sq, 0, ax - n.sp[0], ay - n.sp[1], az - n.sp[2]); const x0 = p1[0], y0 = p1[1], z0 = p1[2]; qRotInv(p1, 0, n.sq, 0, bx - n.sp[0], by - n.sp[1], bz - n.sp[2]); const z1 = p1[2]; if (z0 * z1 > 0 && Math.min(Math.abs(z0), Math.abs(z1)) > 0.05) return -1; const t = Math.abs(z0 - z1) < 1e-5 ? 0 : clamp((z0 - 0.03) / (z0 - z1), 0, 1), x = (x0 + (p1[0] - x0) * t) / (s.hx * k), y = (y0 + (p1[1] - y0) * t) / (s.hy * k); return (s.round ? x * x + y * y < 1 : x ** 4 + y ** 4 < 1.2) ? t : -1; }
  private strikeMan(s: Flight, m: Fighter, sh: boolean, cap: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, v: number): boolean {
    const W = this.W, E = 0.5 * s.m * v * v * (s.name === 'arrow' ? 1 : s.k) * (s.by?.player ? 1.05 : 1), a = m.a; if (s.by) { m.lastBy = s.by; m.lastByT = W.time; }
    if (sh) {
      const win = m.player ? W.diff.parry : 0.1; W.sound('arrow_hit', { x, y: y - 1.1, z }, sat(E / 120), { b: 'hide', size: s.tip }); m.kx += dx * E * 0.004; m.kz += dz * E * 0.004; m.shieldHp -= E * 0.7; m.spend(E * 0.03); if (m.ward && m.wardT < win && m.player) { W.sound('parry', { x, y: y - 1.1, z }, 0.7, { a: 'bronze', b: 'bronze' }); W.h.sparks?.(x, y, z, -dx, 0.5, -dz, 10); this.bounce(s, 0.35); m.riposte = 0.6; return false; }
      if (s.blunt) { this.bounce(s, 0.2); return false; } const n = a.anim, st = { gear: s.gear, name: s.name, bone: -1, p: new Float32Array(3), q: new Float32Array(4), look: s.look, len: s.tip }, deep = s.tip - (s.name === 'arrow' ? 0.10 : 0.16), cx = x - dx * deep, cy = y - dy * deep, cz = z - dz * deep; qRotInv(st.p, 0, n.sq, 0, cx - n.sp[0], cy - n.sp[1], cz - n.sp[2]); qMulConjA(st.q, 0, n.sq, 0, s.q, 0); a.stuck.push(st); if (s.name !== 'arrow') m.weight += s.m * 2; if (m.shieldHp <= 0) { W.sound('shield_break', { x, y: y - 1.1, z }, 1); W.h.splinters?.(x, y, z, 22, dx, 0.6, dz); a.dropShield([dx * 2, 2, dz * 2]); m.weigh(); m.flinch(0.4); W.h.broke?.(m, 'shield'); } return true;
    }
    // a blade raised at the right moment knocks a shaft out of the air
    if (m.ward && !m.a.sdef && m.wardT < (m.player ? W.diff.parry : 0.05) && m.i.yaw !== undefined) { W.sound('parry', { x, y: y - 1.1, z }, 0.7, { a: 'bronze', b: 'wood' }); W.h.sparks?.(x, y, z, -dx, 0.5, -dz, 8); this.bounce(s, 0.3); m.riposte = 0.6; if (m.player) W.h.slow?.(0.3, 0.3); return false; }
    const h = W.wound(m, cap, x, y, z, dx, dy, dz, E, s.blunt ? 'blunt' : 'stab', s.by, s.name === 'arrow' ? 'arrow' : s.name); if (h.into > 6 && !s.blunt && s.by?.arts.has('ash_from_pelion') && s.name !== 'arrow' && !s.through) { s.through = m; s.vx *= 0.8; s.vy *= 0.8; s.vz *= 0.8; W.sound('arrow_hit', { x, y: y - 1.1, z }, 1, { b: 'flesh', size: s.tip }); return false; } if (h.into > 6 && !s.blunt) { const deep = s.tip - clamp(0.05 + h.into * 0.0022, 0.05, s.name === 'arrow' ? 0.2 : 0.42), c = [x - dx * deep, y - dy * deep, z - dz * deep]; m.a.pierce(s.gear, h.bone, c, s.q, s.name === 'arrow' ? 0.3 : 1.1, s.look, s.name); W.sound('arrow_hit', { x, y: y - 1.1, z }, sat(h.into / 60), { b: 'flesh', size: s.tip }); return true; } this.bounce(s, 0.22); return false;
  }
  private bounce(s: Flight, k: number) { if (s.name !== 'arrow' && !s.mass) { s.spent = true; } s.spent = true; s.vx *= -k * (0.5 + rnd.next()); s.vz *= -k * (0.5 + rnd.next()); s.vy = 1.2 + rnd.next() * 2; s.wx = (rnd.next() - 0.5) * 26; s.wy = (rnd.next() - 0.5) * 12; s.wz = (rnd.next() - 0.5) * 26; }
  private strikeWorld(s: Flight, t: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, v: number, surf: number, nx: number, ny: number, nz: number) {
    const W = this.W, cos = -(dx * nx + dy * ny + dz * nz), px = x + dx * t, py = y + dy * t, pz = z + dz * t; if (s.mass) this.onFall?.(px, py, pz, s.side); const wet = surf < 0 && W.water(px, pz) > 0.25, near = W.player ? Math.hypot(px - W.player.x, pz - W.player.z) < 45 : true, hard = surf === SURF.stone || surf === SURF.metal; if (near && (!s.mass || rnd.next() < 0.35)) W.sound(wet ? 'splash' : s.name === 'arrow' ? 'arrow_hit' : s.blunt ? 'land' : 'spear_hit', { x: px, y: py - 1.1, z: pz }, wet ? 0.3 : 0.6, { b: wet ? 'water' : hard ? 'stone' : surf === SURF.wood ? 'wood' : 'dirt', size: s.tip }); if (wet) { s.spent = false; return; } if (near) W.h.dust?.(px, py, pz, 0.12, Math.max(0, surf));
    if (hard || cos < 0.16 || s.blunt || v < 7) { s.x = x; s.y = y; s.z = z; const d = 2 * (s.vx * nx + s.vy * ny + s.vz * nz); s.vx = (s.vx - d * nx) * 0.22; s.vy = (s.vy - d * ny) * 0.3 + 0.6; s.vz = (s.vz - d * nz) * 0.22; s.spent = true; s.wx = (rnd.next() - 0.5) * 24; s.wy = (rnd.next() - 0.5) * 10; s.wz = (rnd.next() - 0.5) * 24; if (hard && near) W.h.sparks?.(px, py, pz, nx, ny + 0.2, nz, 4); return; }
    const deep = s.tip - (s.name === 'arrow' ? 0.09 : 0.22), c = new Float32Array([px - dx * deep, py - dy * deep, pz - dz * deep]); if (s.name === 'arrow') this.keep({ gear: s.gear, name: s.name, p: c, q: Float32Array.from(s.q), look: s.look, t: 0, scale: s.scale }); else W.litter.adopt(s.name, s.gear, c, s.q, s.look, s.scale);
  }
  private lay(s: Flight, x: number, y: number, z: number) { qRot(p1, 0, s.q, 0, 0, 1, 0); const a = Math.atan2(p1[0], p1[2]); qAxis(q1, 0, 1, 0, 0, 1.5708); qAxis(q2, 0, 0, 1, 0, a); qMul(s.q, 0, q2, 0, q1, 0); const p = new Float32Array([x, y, z]); if (s.name === 'arrow') this.keep({ gear: s.gear, name: s.name, p, q: Float32Array.from(s.q), look: s.look, t: 0, scale: s.scale }); else this.W.litter.adopt(s.name, s.gear, p, s.q, s.look, s.scale); }
  private keep(s: Stick) { this.stuck.push(s); if (this.stuck.length > this.maxStuck) this.stuck.splice(0, 40); }
  /** Pull arrows out of the ground nearby. */
  gather(x: number, y: number, z: number, r: number, max: number): number { let n = 0; for (let i = this.stuck.length - 1; i >= 0 && n < max; i--) { const p = this.stuck[i].p; if (Math.hypot(p[0] - x, (p[1] - y) * 0.5, p[2] - z) < r) { this.stuck.splice(i, 1); n++; } } return n; }
  clear() { this.air.length = this.stuck.length = 0; }
  draw(cx: number, cy: number, cz: number, far: number) {
    const cast = this.W.S.cast, at = [0, 0, 0, 1]; for (const s of this.air) { const d = Math.hypot(s.x - cx, s.y - cy, s.z - cz); if (d > far * 2.2) continue; at[0] = s.x; at[1] = s.y; at[2] = s.z; at[3] = s.scale * (d > 40 ? 1 + (d - 40) * 0.012 : 1); FLY[0] = s.vx; FLY[1] = s.vy; FLY[2] = s.vz; cast.drawLoose(s.gear, d < 8 ? 0 : d < 24 ? 1 : 2, at, s.q, s.look, FLY); }
    for (const s of this.stuck) { const d = Math.hypot(s.p[0] - cx, s.p[1] - cy, s.p[2] - cz); if (d > far) continue; at[0] = s.p[0]; at[1] = s.p[1]; at[2] = s.p[2]; at[3] = s.scale; cast.drawLoose(s.gear, d < 6 ? 0 : d < 20 ? 1 : 2, at, s.q, s.look); }
    // the arrow on the string
    for (const m of this.W.men) if (m.s === ST.aim && m.a.wdef.guard === 'bow' && m.draw > 0.02) { const n = m.a.anim, P = n.wP, h = 17 * 3; const dx = n.wp[0] - P[h], dy = n.wp[1] - P[h + 1], dz = n.wp[2] - P[h + 2], l = Math.hypot(dx, dy, dz) || 1; if (Math.hypot(m.x - cx, m.z - cz) > 40) continue; qFromTo(q1, 0, 0, 1, 0, dx, dy, dz); cast.drawLoose(this.W.S.ward.get('arrow'), 1, [P[h] + (dx / l) * 0.46, P[h + 1] + (dy / l) * 0.46 + 0.02, P[h + 2] + (dz / l) * 0.46, 1], q1, this.lookOf(m.side)); }
  }
}
void UP;
