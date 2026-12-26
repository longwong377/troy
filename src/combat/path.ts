// The shape of a blow. Character space: +z forward, +y up, +x to the man's left; weapons live in the right hand.
import { clamp, DEG, lerp, sat, smooth } from '../core/math.ts';
import type { Guard } from './arms.ts';

export type BlowKind = 'slash' | 'thrust' | 'over';
export interface Blow {
  kind: BlowKind;
  /** which way the blade travels as the man himself sees it: +x to his left, +y up (unit) */ dx: number; dy: number;
  /** 0..1, how long it was held back */ power: number; guard: Guard; hands: 1 | 2; /** metres of blade in front of the fist */ tip: number; /** how far a long weapon has been let slide back through the hand, for a man who is too close */ choke?: number; left?: number;
  /** aim: pitch down is positive */ pitch: number; yaw: number;
}
/** Where the weapon is and what the trunk does to put it there. */
export class Hold {
  /** grip */ px = 0; py = 1; pz = 0.3; /** direction of the point */ yx = 0; yy = 1; yz = 0; /** direction of the edge */ zx = 0; zy = 0; zz = 1;
  /** trunk relative to the hips' rest facing */ yaw = 0; pitch = 0; roll = 0; /** second hand along the haft; NaN when it is off */ left = NaN;
  set(px: number, py: number, pz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number, yaw = 0, pitch = 0, roll = 0, left = NaN) { this.px = px; this.py = py; this.pz = pz; this.yx = yx; this.yy = yy; this.yz = yz; this.zx = zx; this.zy = zy; this.zz = zz; this.yaw = yaw; this.pitch = pitch; this.roll = roll; this.left = left; return this.fix(); }
  /** make the frame orthonormal, keeping the point */
  fix() { let l = Math.hypot(this.yx, this.yy, this.yz) || 1; this.yx /= l; this.yy /= l; this.yz /= l; const d = this.yx * this.zx + this.yy * this.zy + this.yz * this.zz; this.zx -= this.yx * d; this.zy -= this.yy * d; this.zz -= this.yz * d; l = Math.hypot(this.zx, this.zy, this.zz); if (l < 1e-4) { this.zx = 0; this.zy = -this.yz; this.zz = this.yy; l = Math.hypot(this.zy, this.zz) || 1; } this.zx /= l; this.zy /= l; this.zz /= l; return this; }
  copy(o: Hold) { return Object.assign(this, o); }
}
const ease = (s: number) => 1 - Math.pow(1 - Math.pow(sat(s), 1.65), 1.5);
/** Trunk ellipse the fist must stay outside of. */
function clear(h: Hold) { const y = h.py; if (y > 0.95 && y < 1.56) { const a = 0.235, b = 0.20, e = Math.hypot(h.px / a, (h.pz - 0.02) / b); if (e < 1 && h.pz > -0.05) { h.pz = 0.02 + b * Math.sqrt(Math.max(0.05, 1 - (h.px / a) ** 2)); } } }
/** Arm's length from a shoulder carried round by the trunk. */
function reach(h: Hold, len: number) {
  const c = Math.cos(h.yaw), s = Math.sin(h.yaw), sx = -0.215 * c + 0.03 * s, sz = 0.215 * s + 0.03 * c + Math.sin(h.pitch) * 0.42, sy = 1.43 - (1 - Math.cos(h.pitch)) * 0.42 - Math.sin(h.roll) * 0.2; const dx = h.px - sx, dy = h.py - sy, dz = h.pz - sz, d = Math.hypot(dx, dy, dz); if (d > len) { const k = len / d; h.px = sx + dx * k; h.py = sy + dy * k; h.pz = sz + dz * k; }
}
/**
 * phase 1 winding up (u is ignored: the pose is the cocked one, springs carry the arm there), phase 2 striking (u 0..1), and beyond 1 it holds the follow-through.
 */
export function blowPose(b: Blow, phase: 1 | 2, u: number, o: Hold): Hold {
  const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch), cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), fx = sy * cp, fy = -sp, fz = cy * cp, two = b.hands === 2, s = phase === 1 ? 0 : sat(u), pw = b.power;
  if (b.kind === 'slash') {
    // travel direction made perpendicular to the aim
    let dx = b.dx * cy + b.dy * sp * sy, dy = b.dy * cp, dz = -b.dx * sy + b.dy * sp * cy; const over = Math.max(0, -b.dy), under = Math.max(0, b.dy), side = b.dx;
    const w0 = -(114 + 22 * pw + 14 * over) * DEG, h0 = -(66 + 12 * pw + 16 * over) * DEG, e1 = ease(Math.pow(s, 0.80)), e2 = ease(Math.pow(s, 1.18)), hb = lerp(h0, (76 + 10 * over) * DEG, e1), bl = lerp(w0, (two ? 104 : 120) * DEG, e2), ch = Math.cos(hb), sh = Math.sin(hb), cb = Math.cos(bl), sb = Math.sin(bl);
    const px = (two ? -0.03 : -0.09) - (two ? 0.02 : 0.08) * Math.abs(b.dy), py = (two ? 1.27 : 1.33) - 0.10 * under + 0.03 * over, pz = 0.09, r = lerp(two ? 0.36 : 0.38, two ? 0.52 : 0.60, Math.max(0, ch) ** 1.4), back = side < 0 ? Math.max(0, -sh) * 0.16 : 0;
    o.px = px + (fx * ch + dx * sh) * r + fx * back; o.py = py + (fy * ch + dy * sh) * r; o.pz = pz + (fz * ch + dz * sh) * r + fz * back + 0.02;
    o.yx = fx * cb + dx * sb; o.yy = fy * cb + dy * sb; o.yz = fz * cb + dz * sb; o.zx = -fx * sb + dx * cb; o.zy = -fy * sb + dy * cb; o.zz = -fz * sb + dz * cb;
    // the blade is laid back over the shoulder when drawn far, and never through the head
    if (phase === 1 || s < 0.25) { const k = (1 - s * 4) * 0.30 * Math.abs(side); o.yy += k; }
    const t = lerp(-1, 1, e1); o.yaw = b.yaw * 0.7 + (side * (t < 0 ? 0.92 + 0.26 * pw : 0.78) + (over + under) * (t < 0 ? 0.42 : 0.30)) * t * (two ? 1.08 : 1); o.pitch = b.pitch * 0.35 + over * (t < 0 ? 0.24 * t : 0.58 * t) + under * (t < 0 ? -0.40 * t : -0.16 * t) + 0.16 * smooth(s * 1.4); o.roll = side * (t < 0 ? 0.16 : 0.13) * t + (over + under) * -0.06 * t;
    o.left = two ? b.left ?? -0.3 : NaN; void dz;
  } else {
    const over = b.kind === 'over', e = ease(Math.pow(s, 0.9)), pole = b.guard === 'pole', long = b.guard === 'spear' || pole;
    const x0 = over ? -0.30 : pole ? -0.25 : -0.31, y0 = over ? 1.66 : pole ? 1.10 : long ? 1.10 : 1.20, z0 = (over ? -0.12 : pole ? -0.26 : -0.10) - 0.07 * pw;
    const L = pole ? 0.62 : over ? 0.60 : 0.66, sx = -0.17 * (1 - e * 0.6), sY = over ? 1.56 : pole ? 1.20 : 1.34, qx = sx + fx * L, qy = sY + fy * L, qz = 0.10 + fz * L;
    o.px = lerp(x0, qx, e); o.py = lerp(y0, qy, e) + (over ? 0.03 : 0.02) * Math.sin(e * 3.14); o.pz = lerp(z0, qz, e);
    // the point is on the target from the start: aim from the fist to a place on the line of sight
    const T = 2.2, ax = -0.06 * 0 + fx * T, ay = 1.42 + fy * T, az = fz * T; let vx = ax - o.px, vy = ay - o.py, vz = az - o.pz; const l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l; o.yx = vx; o.yy = vy; o.yz = vz; if (over || long) { o.zx = 0; o.zy = -1; o.zz = 0; } else { o.zx = b.dx < 0 ? 0.9 : -0.9; o.zy = -0.35; o.zz = 0; }
    const t = lerp(-1, 1, e); o.yaw = b.yaw * 0.7 + (t < 0 ? 0.80 + 0.18 * pw : 0.74) * t; o.pitch = b.pitch * 0.4 + lerp(-0.08, 0.34, e); o.roll = 0.05 * t; o.left = pole ? b.left ?? 0.6 : NaN;
  }
  o.fix(); clear(o); reach(o, two && b.kind === 'slash' ? 0.55 : 0.585); return o;
}
/** How a weapon is carried: at rest, on guard, or warding. */
export function guardPose(g: Guard, armed: number, ward: number, shield: boolean, pitch: number, wx: number, wy: number, left: number | undefined, o: Hold, style = 0): Hold {
  const A = _a, C = _b, D = _c;
  switch (g) {
    case 'sword': A.set(-0.33, 0.83, 0.05, -0.06, -0.50, 0.86, 0, -0.86, -0.5); C.set(-0.22, 1.14, 0.36, 0.14, 0.72, 0.68, 0, -0.68, 0.72, -0.20, 0.05); if (shield) D.set(-0.30, 1.24, 0.13, 0.10, 0.60, 0.79, 0, -0.79, 0.6, -0.42, 0.08); else D.set(-0.20 - wx * 0.10, 1.26 + wy * 0.12, 0.44, 0.78 * (wx < -0.3 ? -0.55 : 1), 0.58, 0.24, -0.1, -0.2, 0.97, 0.05, 0.06); break;
    case 'spear': A.set(-0.32, 1.02, 0.17, 0.02, 0.995, 0.08, 0, -0.08, 1); C.set(-0.29, 1.05, 0.05, 0.11, 0.09, 0.98, 0, -1, 0, -0.35, 0.05); if (shield) D.set(-0.29, 1.62, 0.02, 0.10, -0.08 - pitch * 0.4, 0.99, 0, -1, 0, -0.45, 0.10); else D.set(-0.26, 1.28, 0.36, 0.80, 0.50, 0.30, 0, -0.3, 0.95, 0, 0.05); break;
    case 'two': A.set(-0.25, 1.21, 0.13, -0.22, 0.72, -0.66, 0, 0.66, 0.72, 0, 0); C.set(-0.14, 1.03, 0.32, -0.10, 0.80, 0.59, 0, -0.59, 0.8, -0.10, 0.07, 0, left ?? -0.3); D.set(-0.24 - wx * 0.08, 1.34 + wy * 0.14, 0.42, 0.90 * (wx < -0.3 ? -0.3 : 1), 0.40, 0.16, 0, -0.1, 0.99, 0.02, 0.05, 0, 0.36); break;
    case 'pole': A.set(-0.32, 1.02, 0.17, 0.02, 0.995, 0.08, 0, -0.08, 1); C.set(-0.25, 1.02, -0.02, 0.15, 0.15, 0.98, 0, -1, 0, -0.42, 0.06, 0, left ?? 0.6); D.set(-0.26, 1.24, 0.30, 0.86, 0.44, 0.24, 0, -0.2, 0.97, -0.05, 0.05, 0, left ?? 0.6); break;
    case 'bow': A.set(0.33, 0.84, 0.08, 0.05, 0.70, 0.70, 0, -0.7, 0.7); C.set(0.27, 1.06, 0.30, -0.25, 0.92, 0.28, 0.15, -0.25, 0.95, 0.15, 0.03); D.copy(C); break;
    default: A.set(-0.34, 0.86, 0.06, 0, 0.3, 0.95, 0, -0.95, 0.3); C.set(-0.17, 1.36, 0.34, 0.55, 0.80, 0.2, 0, -0.2, 0.97, -0.22, 0.08); D.set(-0.09, 1.50, 0.27, 0.30, 0.92, 0.2, 0, -0.2, 0.97, 0, 0.14);
  }
  // nobody was drilled out of the way he learned it at home: high, low, across the rim, over the shoulder
  if (style > 0) switch (g) {
    case 'sword': if (style === 1) C.set(-0.33, 1.63, 0.02, 0.10, 0.62, -0.42, 0, 0.42, 0.62, -0.30, 0.03); else if (style === 2) C.set(-0.40, 0.90, -0.06, -0.12, -0.42, 0.72, 0, -0.72, -0.42, -0.42, 0.10); else if (style === 3 && shield) C.set(-0.27, 1.37, 0.16, 0.16, 0.05, 0.98, 0, -1, 0.05, -0.38, 0.07); else C.set(-0.22, 1.20, 0.38, 0.26, 0.86, 0.40, 0, -0.4, 0.9, -0.16, 0.04); break;
    case 'spear': if (style === 1) C.set(-0.33, 1.66, -0.02, 0.10, -0.06, 0.99, 0, -1, 0, -0.45, 0.06); else if (style === 2) C.set(-0.31, 1.16, 0.20, 0.10, 0.72, 0.62, 0, -0.62, 0.72, -0.18, 0.02); else if (style === 3) C.set(-0.30, 1.22, 0.02, 0.12, -0.10, 0.98, 0, -1, 0, -0.40, 0.09); break;
    case 'two': if (style === 1) C.set(-0.24, 1.50, 0.06, -0.10, 0.80, -0.55, 0, 0.55, 0.8, -0.30, 0.02, 0, left ?? -0.3); else if (style === 2) C.set(-0.36, 0.92, 0.04, -0.35, -0.45, 0.60, 0, -0.6, -0.45, -0.45, 0.12, 0, left ?? -0.3); break;
    case 'pole': if (style === 1) C.set(-0.28, 1.38, 0.0, 0.14, -0.10, 0.98, 0, -1, 0, -0.50, 0.06, 0, left ?? 0.6); else if (style === 2) C.set(-0.22, 1.08, 0.16, 0.20, 0.62, 0.74, 0, -0.74, 0.62, -0.25, 0.04, 0, left ?? 0.6); break;
  }
  blend(A, C, armed, o); return blend(o, D, ward, o);
}
const _a = new Hold(), _b = new Hold(), _c = new Hold();
export function blend(a: Hold, b: Hold, t: number, o: Hold): Hold {
  if (t <= 0) return o === a ? o : o.copy(a); if (t >= 1) return o === b ? o : o.copy(b); const L = b.left, M = a.left; o.set(lerp(a.px, b.px, t), lerp(a.py, b.py, t), lerp(a.pz, b.pz, t), lerp(a.yx, b.yx, t), lerp(a.yy, b.yy, t), lerp(a.yz, b.yz, t), lerp(a.zx, b.zx, t), lerp(a.zy, b.zy, t), lerp(a.zz, b.zz, t), lerp(a.yaw, b.yaw, t), lerp(a.pitch, b.pitch, t), lerp(a.roll, b.roll, t), Number.isNaN(L) ? (t < 0.5 ? M : L) : Number.isNaN(M) ? (t > 0.5 ? L : M) : lerp(M, L, t)); return o;
}
/** Shield arm: elbow direction from the shoulder, the way the face looks, the way the forearm lies. */
export interface Brace { ex: number; ey: number; ez: number; nx: number; ny: number; nz: number; fx: number; fy: number; fz: number }
export function bracePose(armed: number, ward: number, big: boolean, pitch: number, wx: number, open: number, o: Brace): Brace {
  const m = (a: number, b: number, c: number) => lerp(lerp(a, b, armed), c, ward), h = clamp(-pitch, -0.5, 0.7);
  /* on guard and not yet warding, the rim stands no higher than his chin: he has to see over it, and so do you */ o.ex = m(0.36, 0.37, 0.16 + wx * 0.25); o.ey = m(-0.93, big ? -0.98 : -1.02, (big ? -0.40 : -0.26) + h * 0.55); o.ez = m(0.05, 0.40, 0.92);
  o.nx = m(0.97, 0.50, 0.10 + wx * 0.45); o.ny = m(0.08, 0.05, h * 0.75); o.nz = m(0.22, 0.86, 1); o.fx = m(-0.10, -0.80, -0.97); o.fy = m(-0.62, -0.06, 0.12); o.fz = m(0.78, 0.55, 0.10);
  // a man who strikes throws his shield side back
  if (open > 0) { const l = (a: number, b: number) => lerp(a, b, open); o.ex = l(o.ex, 0.80); o.ey = l(o.ey, -0.52); o.ez = l(o.ez, 0.02); o.nx = l(o.nx, 0.90); o.ny = l(o.ny, 0.10); o.nz = l(o.nz, 0.34); o.fx = l(o.fx, -0.28); o.fy = l(o.fy, 0.12); o.fz = l(o.fz, 0.92); }
  return o;
}
