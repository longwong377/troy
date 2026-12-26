// One person as the renderer sees him: body, clothes, arms, wounds; whole or in pieces; upright or fallen.
import * as THREE from 'three';
import { clamp, qMul, qRot, qRotInv } from '../core/math.ts';
import type { Clip } from '../core/assets.ts';
import { POSE_W } from './bodygpu.ts';
import { Animator, Ctl } from './animator.ts';
import { Cast, type GearGeo, type Look, newLook, writeLook } from './cast.ts';
import { ALL_SEGS, B, BONE_SEG, NB, PARENT, rigidRow, type Rig, SEG, segSubtree, skin } from './skeleton.ts';
import { PIECES, type Wardrobe } from './gear/wardrobe.ts';
import type { Sheet } from './cloth.ts';
import { ARMOUR, SHIELDS, WEAPONS, type ShieldDef, type WeaponDef } from '../combat/arms.ts';
import { type Phys, type Prop, propShape, type Ragdoll, type Shape } from '../physics/phys.ts';

export interface Kit { body: number; face: number; gear: string[]; weapon: string | null; shield: string | null; /** worn at the hip, for later */ spare?: string | null; look: Partial<Look>; scale?: number }
/** A corpse or limb still being drawn from its own row of bones. */
export interface Piece { mask: number; row: number; look: number; /** its own body in the physics, when the man it came from is still on his feet */ doll?: Ragdoll; frozen?: boolean }
export interface Stuck { gear: GearGeo; name: string; /** -1: in his shield */ bone: number; /** in the frame of the bone */ p: Float32Array; q: Float32Array; look: number; len: number }

/** Shared tools every actor needs. */
export class Stagehand {
  readonly cast: Cast; readonly ward: Wardrobe; readonly clips: Record<string, Clip>; readonly phys: Phys; readonly h0: number;
  private segs: Uint16Array[] = []; private covers = new Map<string, Uint8Array>(); private shapes = new Map<string, Shape>(); readonly K = new THREE.Vector4(0.016, 0.6, 0.3, 0); /** under long locks there is only a shadow of hair */ readonly KU = new THREE.Vector4(0.0045, 0.3, 0.1, 0); /** gathered hair is drawn back from the brow by its own strands */ readonly KW = new THREE.Vector4(0.0035, 0.3, 0.1, 0.34); readonly KB = new THREE.Vector4(0, 0.8, 0.4, 0);
  constructor(cast: Cast, ward: Wardrobe, clips: Record<string, Clip>, phys: Phys) {
    this.cast = cast; this.ward = ward; this.clips = clips; this.phys = phys; this.h0 = cast.gpu.rigs[0].height; const id = cast.gpu.ident, l: number[][] = Array.from({ length: 11 }, () => []); for (let i = 0; i < cast.gpu.n; i++) if ((id[i * 4 + 2] & 7) === 0 && id[i * 4] < 11) l[id[i * 4]].push(i); this.segs = l.map((x) => Uint16Array.from(x));
  }
  /** Whoever wants to know what falls to the ground, and what is sticking in it. */
  onDrop: ((prop: Prop, name: string, gear: GearGeo, a: Actor, scale: number, load: Stuck[]) => void) | null = null;
  /** Body vertex nearest to a point of the rest pose. */
  nearest(body: number, seg: number, x: number, y: number, z: number): number { const P = this.cast.gpu.pos[body]; let best = 0, bd = 1e9; for (const i of this.segs[seg]) { const dx = P[i * 3] - x, dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } } return best; }
  /** Which patches of skin a piece of equipment protects. */
  cover(name: string): Uint8Array {
    let c = this.covers.get(name); if (c) return c; const gpu = this.cast.gpu, n = gpu.n, P = gpu.pos[0], g = this.ward.get(name).lods[0], gid = g.getAttribute('gid'), pos = g.getAttribute('position'), hit = new Uint8Array(n); c = new Uint8Array(n); const pts: number[] = [], cell = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor(x / 0.05) + 64) * 65536 + (Math.floor(y / 0.05) + 64) * 256 + Math.floor(z / 0.05) + 64;
    // sample the sheet by its vertices and triangle centres, then mark skin close beneath it
    const ix = g.index!, put = (x: number, y: number, z: number) => { const k = key(x, y, z), l = cell.get(k); pts.push(x, y, z); if (l) l.push(pts.length / 3 - 1); else cell.set(k, [pts.length / 3 - 1]); }; for (let i = 0; i < pos.count; i++) { put(pos.getX(i), pos.getY(i), pos.getZ(i)); const v = gid.getX(i); if (v < n) hit[v] = 1; } for (let i = 0; i < ix.count; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const v = ix.getX(i + k); x += pos.getX(v) / 3; y += pos.getY(v) / 3; z += pos.getZ(v) / 3; } put(x, y, z); }
    const R = PIECES[name].slot === 'head' ? 0.045 : 0.034; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let ok = 0; for (let a = -1; a <= 1 && !ok; a++) for (let b = -1; b <= 1 && !ok; b++) for (let e = -1; e <= 1 && !ok; e++) { const l = cell.get(key(x + a * 0.05, y + b * 0.05, z + e * 0.05)); if (l) for (const j of l) { const dx = pts[j * 3] - x, dy = pts[j * 3 + 1] - y, dz = pts[j * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < R * R) { ok = 1; break; } } } c[i] = ok; }
    this.covers.set(name, c); return c;
  }
  /** Contact shape of a loose piece, from the outermost points of its mesh. */
  shape(name: string): Shape {
    let s = this.shapes.get(name); if (s) return s; const g = this.ward.get(name), pos = g.lods[Math.min(1, g.lods.length - 1)].getAttribute('position'), dirs: number[][] = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) dirs.push([x, y, z]); const pick = new Set<number>(), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < pos.count; i++) { const v = [pos.getX(i), pos.getY(i), pos.getZ(i)]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } }
    for (const d of dirs) { let b = -1, bd = -1e9; for (let i = 0; i < pos.count; i++) { const q = pos.getX(i) * d[0] + pos.getY(i) * d[1] + pos.getZ(i) * d[2]; if (q > bd) { bd = q; b = i; } } pick.add(b); }
    let list = [...pick].map((i) => [pos.getX(i) - g.pivot.x, pos.getY(i) - g.pivot.y, pos.getZ(i) - g.pivot.z, 0.006]); const keep: number[][] = []; for (const p of list) if (!keep.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.035)) keep.push(p); list = keep.slice(0, 14);
    const base = name.split('+')[0], e = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], k = e.indexOf(Math.max(...e)); s = propShape(Math.max(0.25, WEAPONS[base]?.mass ?? SHIELDS[base]?.mass ?? ARMOUR[base]?.mass ?? 0.6), list, k === 0 ? [1, 0, 0] : k === 1 ? [0, 1, 0] : [0, 0, 1], 0.5, SHIELDS[base] || ARMOUR[base]?.stuff === 'bronze' ? 0.22 : 0.12); this.shapes.set(name, s); return s;
  }
}

const q1 = new Float32Array(4), v1 = new Float32Array(3), v2 = new Float32Array(3), rot = new Float32Array(NB * 4);
export class Actor {
  readonly S: Stagehand; readonly rig: Rig; readonly kit: Kit; readonly anim: Animator; readonly c = new Ctl(); readonly look: Look; worn: string[] = []; weapon: string | null; shield: string | null; wdef: WeaponDef; sdef: ShieldDef | null;
  /** his cloth, while he is near enough for it to be felt out */ sheet: Sheet | null = null; get clothes(): GearGeo[] { return this.hidden || !this.ok ? [] : this.gear; }
  /** Too far off now: his clothes go back to swaying by rule. */
  unhang() { const p = this.pieces[0]; if (!p) return; this.S.cast.pose[p.row * POSE_W * 4 + 84 * 4 + 15] = 0; this.S.cast.touchPose(p.row); }
  readonly pieces: Piece[] = []; doll: Ragdoll | null = null; private gear: GearGeo[] = []; private hair = true; private locks = false; private beard = true; wg: GearGeo | null = null; private sg: GearGeo | null = null; hidden = false; lod = 0; readonly stuck: Stuck[] = []; readonly pG = new Float32Array(NB * 4); readonly pP = new Float32Array(NB * 3); private dt = 1 / 60; private lookDirty = false; frozen = false;
  constructor(S: Stagehand, kit: Kit) {
    this.S = S; this.kit = kit; this.rig = S.cast.gpu.rigs[kit.body]; this.anim = new Animator(this.rig, S.clips, S.h0); this.c.scale = kit.scale ?? 1; this.weapon = null; this.shield = null; this.wdef = WEAPONS.fist; this.sdef = null; this.look = newLook({ body: kit.body, face: kit.face, scale: 1, ...kit.look }); this.worn = [...kit.gear];
    const row = S.cast.allocRow(), look = S.cast.allocLook(); this.pieces.push({ mask: ALL_SEGS, row, look }); this.arm(kit.weapon); this.carry(kit.shield); this.dress();
  }
  get ok() { return this.pieces[0].row >= 0 && this.pieces[0].look >= 0; }
  dispose() { this.S.cast.drape.drop(this); for (const p of this.pieces) { this.S.cast.releaseRow(p.row); this.S.cast.releaseLook(p.look); } for (const p of this.pieces) if (p.doll) this.S.phys.removeDoll(p.doll); this.pieces.length = 0; if (this.doll) { this.S.phys.removeDoll(this.doll); this.doll = null; } }
  arm(name: string | null) { this.weapon = name; this.wdef = WEAPONS[name ?? 'fist']; this.wg = name && PIECES[name] ? this.S.ward.get(name) : null; const c = this.c; c.weapon = name ? this.wdef.guard : null; c.hands = this.wdef.hands; c.left = this.wdef.left; if (this.shield && this.wdef.hands === 2 && this.wdef.guard !== 'pole') this.carry(null); }
  carry(name: string | null) { this.shield = name; this.sdef = name ? SHIELDS[name] : null; this.sg = name ? this.S.ward.get(name) : null; this.c.shield = !!name; this.c.centre = name === 'buckler'; this.c.bigShield = !!name && SHIELDS[name].hy > 0.5; this.c.tall = name ? SHIELDS[name].hy : 0.42; }
  dress() { const w = this.S.ward, bare = !this.worn.some((n) => { const s = PIECES[n]?.slot; return s === 'body' || (s === 'under' && n !== 'kilt'); }); this.gear = this.worn.map((n) => w.get(bare && PIECES[n + 'Bare'] ? n + 'Bare' : n)); this.look.hidden = w.hidden(this.worn); this.hair = !w.covers(this.worn); this.locks = this.worn.some((n) => PIECES[n]?.slot === 'hair'); this.beard = this.look.beard > 0.1; this.lookDirty = true; }
  touch() { this.lookDirty = true; }
  /** A look for something of his that leaves him for good (a thrown spear). */
  keepLook(): number { const S = this.S, l = S.cast.allocLook(); if (l >= 0) writeLook(S.cast, l, { ...this.look, wounds: [], hidden: 0, vis: ALL_SEGS }); return l; }

  update(dt: number, ground: (x: number, z: number) => number) {
    this.dt = dt; if (this.doll) return; this.pG.set(this.anim.wG); this.pP.set(this.anim.wP); this.anim.update(dt, this.c, ground);
  }
  /** what was under the helmet all the time */ mane = '';
  /** Take something off; it falls with the speed of the bone it was on, plus a push. */
  shed(name: string, push: [number, number, number] = [0, 0, 0], spin = 4): Prop | null {
    const i = this.worn.indexOf(name); if (i < 0) return null; this.worn.splice(i, 1); const slot = PIECES[name].slot; if (slot === 'head') { const j = this.worn.findIndex((n) => PIECES[n].slot === 'crest'); if (j >= 0) name = `${name}+${this.worn.splice(j, 1)[0]}`; if (this.mane && !this.locks) this.worn.push(this.mane); } this.dress(); const b = slot === 'head' || slot === 'crest' ? B.head : slot === 'legs' ? B.calfL : slot === 'arms' ? B.farmR : B.spine3; return this.toss(this.S.ward.get(name), name, b, push, spin);
  }
  private toss(g: GearGeo, name: string, bone: number, push: number[], spin: number): Prop | null {
    const G = this.bonesG, P = this.bonesP, J = this.rig.joint, S = this.c.scale, dx = g.pivot.x - J[bone * 3], dy = g.pivot.y - J[bone * 3 + 1], dz = g.pivot.z - J[bone * 3 + 2]; qRot(v1, 0, G, bone * 4, dx * S, dy * S, dz * S); const v = this.boneSpeed(bone), o = this.S.phys.prop(this.S.shape(name), [P[bone * 3] + v1[0], P[bone * 3 + 1] + v1[1], P[bone * 3 + 2] + v1[2]], G.subarray(bone * 4, bone * 4 + 4), [v[0] + push[0], v[1] + push[1], v[2] + push[2]], [(Math.random() - 0.5) * spin * 2, (Math.random() - 0.5) * spin, (Math.random() - 0.5) * spin * 2], S); if (o) this.S.onDrop?.(o, name, g, this, S, []); return o;
  }
  boneSpeed(b: number): Float32Array { const k = 1 / Math.max(1e-3, this.dt), P = this.anim.wP; for (let i = 0; i < 3; i++) v2[i] = this.doll ? 0 : clamp((P[b * 3 + i] - this.pP[b * 3 + i]) * k, -10, 10); return v2; }
  dropWeapon(push: [number, number, number] = [0, 0, 0]): Prop | null {
    const g = this.wg, n = this.weapon; if (!g || !n) return null; const a = this.anim, k = a.k * this.c.scale; qRot(v1, 0, a.wq, 0, g.pivot.x * k, g.pivot.y * k, g.pivot.z * k); const v = this.boneSpeed(B.handR), p = this.S.phys.prop(this.S.shape(n), [a.wp[0] + v1[0], a.wp[1] + v1[1], a.wp[2] + v1[2]], a.wq, [v[0] * 0.6 + push[0], v[1] * 0.6 + push[1], v[2] * 0.6 + push[2]], [(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6], k); if (p) this.S.onDrop?.(p, n, g, this, k, []); this.arm(null); return p;
  }
  dropShield(push: [number, number, number] = [0, 0, 0]): Prop | null {
    const g = this.sg, n = this.shield; if (!g || !n) return null; const a = this.anim, k = a.k * this.c.scale; qRot(v1, 0, a.sq, 0, g.pivot.x * k, g.pivot.y * k, g.pivot.z * k); const v = this.boneSpeed(B.farmL), p = this.S.phys.prop(this.S.shape(n), [a.sp[0] + v1[0], a.sp[1] + v1[1], a.sp[2] + v1[2]], a.sq, [v[0] * 0.6 + push[0], v[1] * 0.6 + push[1], v[2] * 0.6 + push[2]], [(Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3], k); const load = this.stuck.filter((s) => s.bone < 0); for (let i = this.stuck.length - 1; i >= 0; i--) if (this.stuck[i].bone < 0) this.stuck.splice(i, 1); if (p) this.S.onDrop?.(p, n, g, this, k, load); this.carry(null); return p;
  }
  /** Let go of the bones: from here on the physics carries him. */
  fall(tone = 0.6, fade = 2.4, lift = 0.25): Ragdoll | null {
    if (this.doll) return this.doll; const a = this.anim, d = this.S.phys.ragdoll(this.rig, this.c.scale, a.wG, a.wP, this.pG, this.pP, this.dt); if (!d) return null; for (let i = 1; i < this.pieces.length; i++) { const e = this.S.phys.split(d, this.pieces[i].mask); this.S.phys.removeDoll(e); } /* what he has already lost does not fall with him */ this.look.fallen = true; this.lookDirty = true; d.tone = tone; d.toneFade = fade; d.lift = lift; this.doll = d; for (const s of this.stuck) if (s.bone >= 0) this.weigh(s); return d;
  }
  private weigh(s: Stuck) { if (!this.doll || s.len <= 0) return; const seg = BONE_SEG[s.bone], b = this.doll.b[seg]; const out: number[] = []; for (const y of [-s.len * 0.5, s.len * 0.5]) { qRot(v1, 0, s.q, 0, 0, y, 0); const J = this.rig.joint, com = this.doll.shapes.com, k = this.c.scale; out.push(s.p[0] + v1[0] + (J[s.bone * 3] - com[seg * 3]) * k, s.p[1] + v1[1] + (J[s.bone * 3 + 1] - com[seg * 3 + 1]) * k, s.p[2] + v1[2] + (J[s.bone * 3 + 2] - com[seg * 3 + 2]) * k, 0.012); } this.S.phys.attach(b, out); }
  /** Get the bones back from the physics (to stand up again). */
  recover() { if (this.doll) { this.look.fallen = false; this.lookDirty = true; for (let i = 1; i < this.pieces.length; i++) { const p = this.pieces[i]; if (!p.doll) p.doll = this.S.phys.split(this.doll, p.mask); } this.S.phys.removeDoll(this.doll); this.doll = null; } }
  /** Part a segment and everything beyond it from the rest. Returns the new piece. */
  sever(seg: number): Piece | null {
    const S = this.S, host = this.pieces.find((p) => p.mask >> seg & 1); if (!host) return null; const m = segSubtree(seg) & host.mask, rest = host.mask & ~m; if (!m || !rest) return null; const row = S.cast.allocRow(), look = S.cast.allocLook(); if (row < 0 || look < 0) { S.cast.releaseRow(row); S.cast.releaseLook(look); return null; } host.mask = rest; const p: Piece = { mask: m, row, look }; this.pieces.push(p); if (this.doll) S.phys.sever(this.doll, seg); else { /* he is standing: only the limb is given to gravity */ const a = this.anim, d = S.phys.ragdoll(this.rig, this.c.scale, a.wG, a.wP, this.pG, this.pP, this.dt); if (d) { p.doll = S.phys.split(d, m); p.doll.tone = 0.25; p.doll.toneFade = 2; S.phys.removeDoll(d); } }
    this.lookDirty = true; return p;
  }
  /** World rotation and position arrays of the bones, whoever moves them. */
  get bonesG(): Float32Array { return this.doll ? this.doll.wG : this.anim.wG; }
  get bonesP(): Float32Array { return this.doll ? this.doll.wP : this.anim.wP; }
  /** A world point in the rest pose of segment's bone. */
  toBind(bone: number, x: number, y: number, z: number, o: Float32Array) { const G = this.bonesG, P = this.bonesP, J = this.rig.joint, k = 1 / this.c.scale; qRotInv(o, 0, G, bone * 4, (x - P[bone * 3]) * k, (y - P[bone * 3 + 1]) * k, (z - P[bone * 3 + 2]) * k); o[0] += J[bone * 3]; o[1] += J[bone * 3 + 1]; o[2] += J[bone * 3 + 2]; return o; }
  fromBind(bone: number, x: number, y: number, z: number, o: Float32Array) { const G = this.bonesG, P = this.bonesP, J = this.rig.joint, k = this.c.scale; qRot(o, 0, G, bone * 4, (x - J[bone * 3]) * k, (y - J[bone * 3 + 1]) * k, (z - J[bone * 3 + 2]) * k); o[0] += P[bone * 3]; o[1] += P[bone * 3 + 1]; o[2] += P[bone * 3 + 2]; return o; }
  /** Leave a mark: world points of the cut's ends, half width, 0 cut 1 hole 2 dent. */
  mark(bone: number, a: ArrayLike<number>, b: ArrayLike<number>, w: number, kind: number) { const p = this.toBind(bone, a[0], a[1], a[2], new Float32Array(3)), q = this.toBind(bone, b[0], b[1], b[2], new Float32Array(3)), l = this.look.wounds; if (l.length >= 8) { const i = l.findIndex((x) => x[7] >= 2); l.splice(Math.max(0, i), 1); } l.push([p[0], p[1], p[2], w, q[0], q[1], q[2], kind + 0.05]); this.lookDirty = true; }
  /** Something stays in him: weapon geometry with its world place. */
  pierce(g: GearGeo, bone: number, p: ArrayLike<number>, q: Float32Array, len: number, look: number, name = '') { const G = this.bonesG, P = this.bonesP, s: Stuck = { gear: g, name, bone, p: new Float32Array(3), q: new Float32Array(4), look, len }; qRotInv(s.p, 0, G, bone * 4, p[0] - P[bone * 3], p[1] - P[bone * 3 + 1], p[2] - P[bone * 3 + 2]); const c = [-G[bone * 4], -G[bone * 4 + 1], -G[bone * 4 + 2], G[bone * 4 + 3]]; qMul(s.q, 0, c, 0, q, 0); this.stuck.push(s); if (this.doll) this.weigh(s); return s; }

  private bleedT = 0; /** how much of the blood has come through the cloth so far */ private wetK = -1;
  /** Wounds open and run for a while after the blow. */
  age(dt: number) { this.bleedT += dt; if (this.bleedT < 0.08) return; let ch = false; for (const w of this.look.wounds) { const k = Math.floor(w[7]), a = w[7] - k; if (k < 2 && a < 0.95) { w[7] = k + Math.min(0.95, a + this.bleedT * 0.22); ch = true; } } if (this.wetK >= 0) { const to = Math.min(0.72, this.look.blood), d = to - this.wetK; if (Math.abs(d) > 0.004) { this.wetK = d < 0 ? to : this.wetK + Math.min(d, d * 0.12 + this.bleedT * 0.16); ch = true; } } this.bleedT = 0; if (ch) this.lookDirty = true; }

  private posed = -1;
  /** Bring the skeleton of a fallen man up to date with his body. */
  sync() { const d = this.doll, ph = this.S.phys; if (!d || this.posed === ph.tick) return; this.posed = ph.tick; ph.pose(d, this.pieces[0].mask, d.wG, d.wP, d.rot); }
  draw(lod: number, face = lod) {
    if (this.hidden || !this.ok) return; const { cast, ward } = this.S, d = this.doll; this.lod = lod;
    if (this.lookDirty) { this.lookDirty = false; if (this.wetK < 0) this.wetK = Math.min(0.72, this.look.blood); for (const p of this.pieces) { const v = this.look.vis, q = this.look.blood; this.look.vis = p.mask; this.look.blood = this.wetK; writeLook(cast, p.look, this.look); this.look.vis = v; this.look.blood = q; } }
    for (let i = 0; i < this.pieces.length; i++) {
      const p = this.pieces[i], o = p.row * POSE_W * 4, e = p.doll;
      if (e) { if (!e.asleep || !p.frozen) { this.S.phys.pose(e, p.mask, tG, tP, rot); skin(this.rig, rot, tG, tP, cast.pose, o, this.c.scale); this.anim.writeExtras(cast.pose, o, true); cast.touchPose(p.row); } p.frozen = e.asleep; } else
      if (!d || !d.asleep || !this.frozen) {
        if (d) { if (i) this.S.phys.pose(d, p.mask, tG, tP, rot); else this.sync(); const G = i ? tG : d.wG, P = i ? tP : d.wP; skin(this.rig, i ? rot : d.rot, G, P, cast.pose, o, this.c.scale); this.held(cast.pose, o, G, P); this.anim.writeExtras(cast.pose, o, i > 0); } else if (i === 0) this.anim.write(cast.pose, o, this.c.scale); else continue; cast.touchPose(p.row);
      }
      if (i === 0 && this.sheet) { const w = cast.drape.step(this, this.gear, cast.pose, o); cast.pose[o + 84 * 4 + 15] = w; cast.touchPose(p.row); }
      cast.drawBody(p.row, p.look, Math.min(3, lod)); for (const g of this.gear) cast.drawGear(g, p.row, p.look, lod);
      if (p.mask >> SEG.head & 1 && lod < 2) { const h = Math.min(1, face); if (this.hair) { const up = this.locks && this.worn.some((n) => n === 'hairWoman' || n === 'hairFall'); cast.drawHair(`${up ? 'coif' : this.locks ? 'under' : 'scalp'}${h}`, ward.shells('scalp', h as 0 | 1), up ? this.S.KW : this.locks ? this.S.KU : this.S.K, p.row, p.look); }; if (this.beard) cast.drawHair(`beard${h}`, ward.shells('beard', h as 0 | 1), this.S.KB, p.row, p.look); }
      if (i === 0) { if (this.wg && !d) cast.drawGear(this.wg, p.row, p.look, lod); if (this.sg) cast.drawGear(this.sg, p.row, p.look, lod); }
    }
    this.frozen = !!d && d.asleep; const G = this.bonesG, P = this.bonesP; const vis = this.pieces[0].mask, an = this.anim; for (const s of this.stuck) { if (s.bone < 0) { if (this.sg) { qRot(v1, 0, an.sq, 0, s.p[0], s.p[1], s.p[2]); qMul(q1, 0, an.sq, 0, s.q, 0); cast.drawLoose(s.gear, lod, [an.sp[0] + v1[0], an.sp[1] + v1[1], an.sp[2] + v1[2], 1], q1, s.look); } continue; } if (!(vis >> BONE_SEG[s.bone] & 1)) continue; qRot(v1, 0, G, s.bone * 4, s.p[0], s.p[1], s.p[2]); qMul(q1, 0, G, s.bone * 4, s.q, 0); cast.drawLoose(s.gear, lod, [P[s.bone * 3] + v1[0], P[s.bone * 3 + 1] + v1[1], P[s.bone * 3 + 2] + v1[2], 1], q1, s.look); }
  }
  /** What a fallen man still holds goes with his hand and arm. */
  private held(out: Float32Array, o: number, G: Float32Array, P: Float32Array) {
    const a = this.anim, k = a.k * this.c.scale; if (this.sg) { const E = B.farmL * 3, H = B.handL * 3; let fx = P[H] - P[E], fy = P[H + 1] - P[E + 1], fz = P[H + 2] - P[E + 2]; const l = 1 / (Math.hypot(fx, fy, fz) || 1); fx *= l; fy *= l; fz *= l; qRot(v2, 0, G, B.farmL * 4, -0.208, 0.339, 0.918); let nx = v2[0], ny = v2[1], nz = v2[2]; const d = nx * fx + ny * fy + nz * fz; nx -= fx * d; ny -= fy * d; nz -= fz * d; const m = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= m; ny *= m; nz *= m; basis(q1, -fx, -fy, -fz, nx, ny, nz); rigidRow(out, o + 81 * 4, q1, 0, P[E] + (fx * 0.09 + nx * 0.055) * k, P[E + 1] + (fy * 0.09 + ny * 0.055) * k, P[E + 2] + (fz * 0.09 + nz * 0.055) * k, k); }
  }
}
const tG = new Float32Array(NB * 4), tP = new Float32Array(NB * 3);
function basis(q: Float32Array, xx: number, xy: number, xz: number, zx: number, zy: number, zz: number) { const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, m = xx + yy + zz; if (m > 0) { const s = 0.5 / Math.sqrt(m + 1); q[3] = 0.25 / s; q[0] = (yz - zy) * s; q[1] = (zx - xz) * s; q[2] = (xy - yx) * s; } else if (xx > yy && xx > zz) { const s = 2 * Math.sqrt(1 + xx - yy - zz); q[3] = (yz - zy) / s; q[0] = 0.25 * s; q[1] = (yx + xy) / s; q[2] = (zx + xz) / s; } else if (yy > zz) { const s = 2 * Math.sqrt(1 + yy - xx - zz); q[3] = (zx - xz) / s; q[0] = (yx + xy) / s; q[1] = 0.25 * s; q[2] = (zy + yz) / s; } else { const s = 2 * Math.sqrt(1 + zz - xx - yy); q[3] = (xy - yx) / s; q[0] = (zx + xz) / s; q[1] = (zy + yz) / s; q[2] = 0.25 * s; } }
void PARENT;
