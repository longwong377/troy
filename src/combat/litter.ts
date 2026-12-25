// What a battle leaves lying about: dropped arms, helmets that rolled away, shields. All of it can be picked up again.
import { qRot } from '../core/math.ts';
import type { Actor, Stagehand, Stuck } from '../character/actor.ts';
import { newLook, writeLook, type GearGeo, type Look } from '../character/cast.ts';
import type { Prop } from '../physics/phys.ts';
import { ARMOUR, SHIELDS, WEAPONS } from './arms.ts';

export interface Item { name: string; gear: GearGeo; prop: Prop | null; readonly p: Float32Array; readonly q: Float32Array; scale: number; look: number; kind: 'weapon' | 'shield' | 'armour'; load: Stuck[]; t: number; /** someone is already bending down for it */ claimed: number; /** what is left of it */ hp: number }
const v = new Float32Array(3), q1 = new Float32Array(4);

export class Litter {
  readonly items: Item[] = []; private S: Stagehand; max = 150;
  constructor(S: Stagehand) { this.S = S; S.onDrop = (prop, name, gear, a, scale, load) => { this.add(prop, name, gear, a, scale, load); }; }
  private add(prop: Prop, name: string, gear: GearGeo, a: Actor, scale: number, load: Stuck[]) {
    const look = this.S.cast.allocLook(); if (look >= 0) { const l: Look = newLook({ ...a.look, wounds: [], hidden: 0, vis: 2047 }); writeLook(this.S.cast, look, l); } const base = name.split('+')[0]; this.items.push({ name, gear, prop, p: new Float32Array(3), q: new Float32Array([0, 0, 0, 1]), scale, look, kind: WEAPONS[base] ? 'weapon' : SHIELDS[base] ? 'shield' : 'armour', load, t: 0, claimed: 0, hp: ARMOUR[base]?.hp ?? SHIELDS[base]?.hp ?? 1 }); if (this.items.length > this.max) this.drop(this.items.findIndex((i) => !i.prop) >= 0 ? this.items.findIndex((i) => !i.prop) : 0);
  }
  /** Something laid or planted by hand: a spear standing in the sand, a rack of shields. */
  plant(name: string, x: number, y: number, z: number, q: ArrayLike<number>, look: Partial<Look>, scale = 1): Item { const row = this.S.cast.allocLook(); if (row >= 0) writeLook(this.S.cast, row, newLook(look)); const base = name.split('+')[0], it: Item = { name, gear: this.S.ward.get(name), prop: null, p: new Float32Array([x, y, z]), q: Float32Array.from(q as number[]), scale, look: row, kind: WEAPONS[base] ? 'weapon' : SHIELDS[base] ? 'shield' : 'armour', load: [], t: 0, claimed: 0, hp: ARMOUR[base]?.hp ?? SHIELDS[base]?.hp ?? 1 }; this.items.push(it); return it; }
  /** A thrown spear that has come to rest; it keeps the look it was given. */
  adopt(name: string, gear: GearGeo, p: Float32Array, q: ArrayLike<number>, look: number, scale: number) { this.items.push({ name, gear, prop: null, p: Float32Array.from(p), q: Float32Array.from(q as number[]), scale, look, kind: 'weapon', load: [], t: 0, claimed: 0, hp: 1 }); if (this.items.length > this.max) this.drop(0); }
  private drop(i: number) { const it = this.items[i]; if (!it) return; if (it.prop) this.S.phys.removeProp(it.prop); this.S.cast.releaseLook(it.look); this.items.splice(i, 1); }
  take(it: Item) { const i = this.items.indexOf(it); if (i >= 0) this.drop(i); }
  clear() { while (this.items.length) this.drop(this.items.length - 1); }
  update(dt: number) { for (const it of this.items) { it.t += dt; if (it.claimed > 0) it.claimed -= dt; const o = it.prop; if (!o) continue; it.p.set(o.p); it.q.set(o.q); if (o.asleep && it.t > 4) { this.S.phys.removeProp(o); it.prop = null; } } }
  /** Closest thing worth having. */
  nearest(x: number, y: number, z: number, r: number, ok: (i: Item) => boolean): Item | null { let b: Item | null = null, bd = r; for (const i of this.items) { const d = Math.hypot(i.p[0] - x, (i.p[1] - y) * 0.6, i.p[2] - z); if (d < bd && i.claimed <= 0 && ok(i)) { bd = d; b = i; } } return b; }
  draw(cx: number, cy: number, cz: number, far: number) {
    const cast = this.S.cast; for (const i of this.items) { const d = Math.hypot(i.p[0] - cx, i.p[1] - cy, i.p[2] - cz); if (d > far) continue; const l = d < 9 ? 0 : d < 26 ? 1 : 2; cast.drawLoose(i.gear, l, [i.p[0], i.p[1], i.p[2], i.scale], i.q, i.look, i.prop && !i.prop.asleep ? this.S.phys.V.subarray(i.prop.b * 3, i.prop.b * 3 + 3) : null); for (const s of i.load) { qRot(v, 0, i.q, 0, s.p[0], s.p[1], s.p[2]); mul(q1, i.q, s.q); cast.drawLoose(s.gear, l, [i.p[0] + v[0], i.p[1] + v[1], i.p[2] + v[2], 1], q1, s.look); } }
  }
}
function mul(o: Float32Array, a: Float32Array, b: Float32Array) { const [x, y, z, w] = a, [X, Y, Z, Q] = b; o[0] = w * X + x * Q + y * Z - z * Y; o[1] = w * Y - x * Z + y * Q + z * X; o[2] = w * Z + x * Y - y * X + z * Q; o[3] = w * Q - x * X - y * Y - z * Z; }
