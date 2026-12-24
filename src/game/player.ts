// From hands to deeds: turns flicks, holds and glances into the same Intent that every other man on the field obeys.
import { angleLerp, clamp, damp, lerp, sat, wrapAngle } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { BlowKind } from '../combat/path.ts';
import type { War } from '../combat/war.ts';
import type { Eye } from './camera.ts';
import type { Input } from './input.ts';

/** height on a man of ordinary size, what a blow there is worth, what covers it */
const SPOTS: readonly (readonly [number, number, RegExp])[] = [[1.63, 0.95, /corinth|kegel|open|conical|tusk|phryg/], [1.49, 1.35, /corinthian|panoply/], [1.24, 0.95, /muscle|scale|panoply|lino|leather|disc/], [1.05, 1.05, /muscle|scale|panoply|lino|beltWide|beltBronze/], [0.72, 0.9, /pteruges$|panoply/], [0.36, 0.55, /greaves/]];
export class Hand {
  f: Fighter; readonly I: Input; readonly eye: Eye; readonly W: War; /** standing to arms: guard up, facing where he looks */ arms = false; private armsT = 0; lock = false; private soft = 0; /** a held guard that must be let go before it can cancel a blow */ private stale = false; private leanX = 0; private leanY = 0; private since = 0; private pick = 0; cryT = 0; /** nothing he does counts: talk, menus, scenes */ frozen = false; /** the last way the blade was sent, for the mark on the screen */ dir = { x: 1, y: -0.2, kind: 'slash' as BlowKind, t: 9 }; /** the foe whose blow is on its way, for warnings */ threat: Fighter | null = null; private tossing = false; /** where the eye rests in the world */ readonly spot = { x: 0, y: 0, z: 0, foe: null as Fighter | null }; /** forced calm: a city street, a truce */ peace = false; private wasLock: Fighter | null = null;
  constructor(f: Fighter, I: Input, eye: Eye, W: War) { this.f = f; this.I = I; this.eye = eye; this.W = W; f.player = true; W.player = f; }
  /** he is choosing an order: his feet wait */ calling = false;
  /** Take over another man. */
  into(f: Fighter) { this.f.player = false; this.f = f; f.player = true; f.brain = null; f.a.c.act = ''; this.W.player = f; this.lock = false; this.eye.lockW = 0; this.stale = false; }

  update(dt: number) {
    const { f, I, eye, W } = this, i = f.i, a = W.diff.assist; this.dir.t += dt; this.cryT -= dt; this.since += dt; if (this.frozen || !f.alive) { i.mx = i.mz = 0; i.sprint = i.block = i.hold = i.aim = i.crouch = false; this.look(dt, f.alive ? 0.4 : 1); return; }
    const w = f.a.wdef, bow = w.guard === 'bow', spear = w.guard === 'spear' || w.guard === 'pole', striking = f.s === ST.wind || f.s === ST.strike;
    // ---- who is he dealing with
    if (I.hit('lock')) { if (this.lock) { this.lock = false; } else { const t = W.pick(f, eye.yaw, 18, 0.95); if (t) { f.target = t; this.lock = true; W.snd?.play('ui_move', { gain: 0.5 }); } } }
    if (this.lock) { const t = f.target; if (!t || !t.alive || t.gone || f.dist(t) > 24) { const n = W.pick(f, eye.yaw, 7, 1.3); if (n && t && !t.alive) f.target = n; else { this.lock = false; f.target = null; } } else { this.soft += I.lookX; this.soft *= Math.exp(-dt * 5); this.pick -= dt; if (Math.abs(this.soft) > 0.42 && this.pick <= 0) { const s = Math.sign(this.soft); let best: Fighter | null = null, bd = 9; for (const m of W.men) { if (m === t || !m.up || !W.foes(f, m) || f.dist(m) > 14) continue; const q = wrapAngle(eye.yaw - Math.atan2(m.x - f.x, m.z - f.z)) * s; if (q > 0.05 && q < 1.6 && q + f.dist(m) * 0.05 < bd) { bd = q + f.dist(m) * 0.05; best = m; } } if (best) { f.target = best; this.pick = 0.35; this.soft = 0; } } } }
    else { const R = f.reach + (f.i.sprint ? 5 : 2.4), t = W.pick(f, eye.yaw, R, 0.80); if (t !== f.target && !(striking && f.target?.up)) f.target = t; }
    eye.lockW += ((this.lock ? 1 : 0) - eye.lockW) * damp(8, dt); this.spy(); this.look(dt, striking && I.held('attack') ? 0.30 : I.held('block') ? 0.72 : 1);
    // ---- standing easy or standing to arms
    const near = W.men.some((m) => W.foes(f, m) && m.up && (m.brain ? m.brain.aware && m.brain.duty !== 'ring' && m.brain.duty !== 'still' : true) && f.dist(m) < 13); if (near || I.held('block') || I.held('attack') || I.hit('attack')) this.armsT = near ? 3 : 2.2; this.armsT -= dt; this.arms = !this.peace && this.armsT > 0;
    // ---- walking
    const y = eye.yaw, sy = Math.sin(y), cy = Math.cos(y), go = this.calling ? 0 : 1, mx = (sy * I.moveY - cy * I.moveX) * go, mz = (cy * I.moveY + sy * I.moveX) * go, going = Math.hypot(mx, mz) > 0.12; i.mx = mx; i.mz = mz; i.sprint = I.held('sprint') && going; i.crouch = I.held('crouch'); const aiming = f.s === ST.aim; i.guard = this.arms && !(i.sprint && I.moveY > 0.3 && !f.busy) && !i.crouch; if (I.held('heal')) { i.heal = true; i.guard = false; i.mx = i.mz = 0; }
    // ---- where he faces and how high he strikes: at the thing under the eye
    const t = f.target, S = this.spot; let yaw = Math.atan2(S.x - f.x, S.z - f.z), d = Math.max(0.7, Math.hypot(S.x - f.x, S.z - f.z)); if (this.lock && t) { yaw = Math.atan2(t.x - f.x, t.z - f.z); d = Math.max(0.7, f.dist(t)); } else if (t && t.up && (striking || I.hit('attack') || I.hit('thrust') || I.hit('over')) && f.dist(t) < f.reach + 1.6) { const q = Math.atan2(t.x - f.x, t.z - f.z), off = Math.abs(wrapAngle(q - yaw)), D = f.dist(t), nigh = clamp((1.9 - D) / 0.5, 0, 1); /* the eye stands off his shoulder, so at arm's length what lies under it is not what he faces: that much is not the player's to correct */ if (off < Math.max(0.35 + 0.6 * a, nigh * 0.95 / Math.max(0.8, D))) yaw = angleLerp(yaw, q, Math.max(0.25 + 0.7 * a, nigh)); }
    let h = S.y; if (t && t.up) { const lo = t.y + 0.30, hi = t.y + 1.58 * t.a.anim.k; h = lerp(h, clamp(h, lo, hi), 0.35 + 0.65 * a); if (a > 0.05 && !bow) h = lerp(h, this.opening(t, h, i.atk), 0.15 + 0.85 * a); } i.pitch = clamp(Math.atan2(f.y + 1.36 - h, d), -0.7, 0.8); if (t && t.s === ST.down && f.dist(t) < 2.4) i.pitch = Math.max(i.pitch, 0.55); if (i.guard || striking || aiming) i.yaw = yaw; else if (going) i.yaw = Math.atan2(mx, mz);
    if (!i.guard && !striking && !aiming && !going) i.yaw = f.yaw;
    // ---- throwing and shooting
    if (bow) { i.aim = I.held('attack'); if (I.hit('kick') || I.hit('bash')) i.kick = true; } else if (w.throw) { i.aim = I.held('throw'); } if (i.aim) { f.aimAt = [S.x, S.y, S.z]; this.tossing = true; } else if (this.tossing) { this.tossing = false; } if (f.a.weapon === null && f.spare && f.s === ST.free) i.swap = true; if (I.hit('swap')) i.swap = true;
    // ---- blows
    const [fx, fy] = I.cut(), fl = Math.hypot(fx, fy), hold = I.held('attack'); if (!bow && !this.peace) {
      const D = this.dir, send = (k: BlowKind, x: number, yy: number) => { const l = Math.hypot(x, yy) || 1; D.x = x / l; D.y = yy / l; D.kind = k; D.t = 0; i.dx = D.x; i.dy = D.y || -0.01; };
      if (I.hit('attack')) { if (spear && fl > 16) { /* a spear is a point: the hand says where, and only a wide sweep makes a staff of it */ if (Math.abs(fx) > 72 && Math.abs(fx) > 1.6 * Math.abs(fy)) send('slash', -fx, -fy); else if (fy < -18 && -fy > Math.abs(fx)) send('over', 0, -1); else send('thrust', clamp(-fx / 60, -0.8, 0.8), fy > 18 ? -0.8 : 0.2); } else if (fl > 16) send('slash', -fx, -fy); else if (spear) send('thrust', 0, 0.01); else if (f.s === ST.strike || f.s === ST.recover) send('slash', f.lastKind === 'slash' ? -Math.sign(f.lx || 1) : 1, -0.22 - (f.swings % 3 === 1 ? 0.5 : 0)); else send('slash', 1, -0.30); i.atk = D.kind; this.stale = I.held('block'); this.since = 0; I.flickX = I.flickY = 0; }
      else if (I.hit('thrust') || I.hit('over')) { const k: BlowKind = I.hit('thrust') ? 'thrust' : 'over'; if (f.s === ST.wind) { send(k, 0, k === 'over' ? -1 : 0.01); i.turn = k; } else { send(k, 0, k === 'over' ? -1 : 0.01); i.atk = k; this.stale = I.held('block'); this.since = 0; } }
      else if (f.s === ST.wind && !(spear && f.blow.kind !== 'slash' && fl < 90) && fl > (this.since < 0.14 ? 12 : 34)) { send('slash', -fx, -fy); i.turn = 'slash'; I.flickX *= 0.4; I.flickY *= 0.4; }
      i.hold = hold && f.s !== ST.strike;
    }
    if (I.hit('kick') && !bow) i.kick = true; if (I.hit('bash')) { if (f.a.shield) i.bash = true; else i.kick = true; }
    // ---- the guard leans the way the hand goes
    if (this.stale && (!I.held('block') || I.hit('block'))) this.stale = false; i.block = I.held('block') && !this.stale && !this.peace; if (!bow && w.guard !== 'fist' && i.block) { this.leanX = clamp(this.leanX - I.lookX * 9 * 0, -1, 1); if (fl > 6) { this.leanX = lerp(this.leanX, clamp(-I.flickX / 40, -1, 1), damp(14, dt)); this.leanY = lerp(this.leanY, clamp(-I.flickY / 40, -1, 1), damp(14, dt)); } } else { this.leanX *= Math.exp(-dt * 6); this.leanY *= Math.exp(-dt * 6); }
    this.threat = null; let bt = 9; for (const m of W.men) { if (!W.foes(f, m) || (m.s !== ST.wind && !(m.s === ST.strike && m.u < 0.4) && m.s !== ST.leap) || m.target !== f || f.dist(m) > m.reach + 1.3) continue; const left = m.s === ST.wind ? Math.max(0, m.windT - m.t) : 0; if (left < bt) { bt = left; this.threat = m; } } const T = this.threat; let gx = this.leanX, gy = clamp(this.leanY - (eye.pitch - 0.16) * (this.lock ? 0.4 : 1.6), -1, 1); if (T) { const b = T.blow, k = a >= 0.6 ? 0.25 + 0.75 * a : a * 0.55, /* from Veteran up the hand has to find the line itself */ wx = b.kind === 'slash' && Math.abs(b.dx) > 0.35 ? Math.sign(b.dx) : 0, wy = b.kind === 'over' ? 0.8 : clamp(-b.dy + (b.pitch < -0.05 ? 0.3 : b.pitch > 0.28 ? -0.6 : 0), -1, 1); gx = lerp(gx, wx, k); gy = lerp(gy, wy, k); if (i.block && !this.lock && a > 0.3) i.yaw = angleLerp(i.yaw, Math.atan2(T.x - f.x, T.z - f.z), 0.8 * a); } i.wx = gx; i.wy = gy;
    // ---- feet
    if (I.hit('dodge')) { if (i.crouch) { i.sprint = true; i.dodge = true; } else { i.jump = i.sprint; i.dodge = !i.sprint; } if (this.peace) i.jump = i.dodge = false; }
    if (I.hit('cry') && this.cryT <= 0 && !f.busy) this.cry(); void sat;
  }
  private openT = 0; private openH = 0; private openOf: Fighter | null = null;
  /** Where along this man's height a blow would tell, near to where the hand is already going. */
  private opening(t: Fighter, h: number, kind: BlowKind | null): number {
    if (this.openOf === t && this.W.time - this.openT < 0.12) return this.openH; const k = t.a.anim.k * t.a.c.scale, a = this.W.diff.assist, n = t.a.anim, sd = t.a.sdef, shut = sd && t.s !== ST.reel && t.facing(this.f) < 1.3 ? n.sp[1] - t.y : -9, ry = sd && t.loose <= 0 ? sd.hy * k * (t.ward ? 1 : this.W.diff.rim) : 0; let best = h, bs = -9;
    for (const [y, worth, re] of SPOTS) { const Y = t.y + y * k, bare = !t.a.worn.some((w) => re.test(w)); let s = worth * (bare ? 1 : 0.42); if (Math.abs(Y - t.y - shut) < ry * 0.92) s *= 0.25; if (kind === 'over' && y < 1.2) s *= 0.4; const q = (Y - h) / (0.16 + 0.42 * a); s -= q * q * 0.55; if (s > bs) { bs = s; best = Y; } } this.openT = this.W.time; this.openH = best; this.openOf = t; return best;
  }
  /** A shout that puts heart into friends and takes it out of others. */
  cry() { const { f, W } = this; this.cryT = 9; f.shout = 1; f.cheer = 1; f.spend(12); f.a.c.act = 'shout'; f.a.c.actT = 0; W.snd?.cry(f.hero ? 'rage' : 'order', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); const king = f.gift === 'agamemnon', far = king ? 32 : 18, k = (king ? 3 : f.hero ? 1.6 : 0.8) * (1 + 0.15 * f.flow); for (const m of W.men) { const d = f.dist(m); if (m === f || d > far) continue; if (king && !W.foes(f, m) && m.brain?.duty === 'flee') { m.brain.duty = 'fight'; m.fear = 0; } if (W.foes(f, m)) { if (f.hero || f.kills > 2) { m.fear = Math.min(1, m.fear + 0.10 * k * (1 - d / far) * (1.3 - m.tr.nerve)); if (m.brain && d < 6 && !m.hero) m.brain.stunned = Math.max(m.brain.stunned, 0.35 * k); } } else { m.fear = Math.max(0, m.fear - 0.35 * k); if (d < 10 && Math.random() < 0.5) m.cheer = 1.5; } } W.h.cried?.(f); }
  private look(dt: number, k: number) { void dt; this.I.lookX *= k; this.I.lookY *= k; }
  /** What lies under the middle of the eye. */
  private spy() {
    const { f, eye, W, spot } = this, p = eye.pos, d = eye.dir, ax = (f.x - p.x) * d.x + (f.z - p.z) * d.z, hl = Math.hypot(d.x, d.z) || 1, from = Math.max(0.1, ax / hl) + 0.45, far = f.a.wdef.guard === 'bow' || f.s === ST.aim ? 160 : 0; spot.foe = null;
    if (far) { let t = far; const h = W.sol.ray(p.x + d.x * from, p.y + d.y * from, p.z + d.z * from, d.x, d.y, d.z, far, true); if (h) t = h.t; t += from; for (const m of W.men) { if (m === f || m.gone || !W.foes(f, m)) continue; const bx = m.x - p.x, bz = m.z - p.z, q = (bx * d.x + bz * d.z) / (hl * hl); if (q < from || q > t) continue; const ex = p.x + d.x * q - m.x, ez = p.z + d.z * q - m.z, y = p.y + d.y * q - m.y; if (Math.hypot(ex, ez) < 0.34 + q * 0.004 * W.diff.assist && y > -0.1 && y < 1.95 * m.a.anim.k) { t = q; spot.foe = m; } } spot.x = p.x + d.x * t; spot.y = p.y + d.y * t; spot.z = p.z + d.z * t; return; }
    const T = f.target, D = T && T.up ? Math.max(0.9, f.dist(T)) : f.reach * 0.92, s = (Math.max(0.1, ax / hl) + D) / hl; spot.x = p.x + d.x * s; spot.y = p.y + d.y * s; spot.z = p.z + d.z * s;
  }
}
