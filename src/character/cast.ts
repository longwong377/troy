// Everyone on screen. Rows of pose and look data go to the GPU; instance lists are rebuilt each frame,
// so equipping a helmet or losing an arm is only a matter of which lists a man is in.
import * as THREE from 'three';
import { BodyGPU, LOOK_W, MAX_WOUNDS, POSE_W } from './bodygpu.ts';
import { GB } from '../render/globals.ts';
import { CharMaterials, type Part } from './charmat.ts';
import { ALL_SEGS } from './skeleton.ts';
import { Shadows } from '../render/shadows.ts';
import { Drapery } from './cloth.ts';

export const LIVE_ROWS = 256;
export const LOOK_ROWS = 4096;

export interface GearGeo {
  /** geometry per level of detail, nearest first */
  lods: THREE.BufferGeometry[];
  /** rest position of the centre of mass, for loose drawing */
  pivot: THREE.Vector3;
  double?: boolean;
  name: string;
}

/** shadow cascades that people at each level of detail are drawn into */
const CASTS = [[0, 1], [0, 1, 2], [1, 2], [2]];
interface Batch { mesh: THREE.Mesh; shadow: THREE.Mesh | null; at: THREE.InstancedBufferAttribute[]; n: number; cap: number; geo: THREE.InstancedBufferGeometry; cascades: number }

export class Cast {
  readonly gpu: BodyGPU;
  readonly mats: CharMaterials; /** the cloth of those who are near */ readonly drape: Drapery;
  readonly pose = new Float32Array(POSE_W * 4 * LIVE_ROWS);
  readonly look = new Float32Array(LOOK_W * 4 * LOOK_ROWS);
  /** the pose of a frame ago: how each limb moves is the difference */ readonly was = new Float32Array(POSE_W * 4 * LIVE_ROWS); private wasTex: THREE.DataTexture; private touched = new Set<number>(); private fresh = new Set<number>();
  readonly poseTex: THREE.DataTexture; readonly lookTex: THREE.DataTexture;
  private freeRow: number[] = []; private freeLook: number[] = [];
  private batches = new Map<string, Batch>();
  private scene: THREE.Scene; private shadows: Shadows;
  private bodyGeo: THREE.InstancedBufferGeometry[] = [];

  constructor(gpu: BodyGPU, scene: THREE.Scene, shadows: Shadows, emblem: THREE.Texture, bank: THREE.Texture | null = null) {
    this.gpu = gpu; this.scene = scene; this.shadows = shadows;
    const t = (d: Float32Array, w: number, h: number) => { const x = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); x.minFilter = x.magFilter = THREE.NearestFilter; x.generateMipmaps = false; x.needsUpdate = true; return x; };
    this.poseTex = t(this.pose, POSE_W, LIVE_ROWS); this.lookTex = t(this.look, LOOK_W, LOOK_ROWS); this.wasTex = t(this.was, POSE_W, LIVE_ROWS);
    this.drape = new Drapery(gpu); this.mats = new CharMaterials(gpu, this.poseTex, this.wasTex, bank, this.lookTex, emblem, this.drape.tex);
    for (let i = LIVE_ROWS - 1; i >= 0; i--) this.freeRow.push(i);
    for (let i = LOOK_ROWS - 1; i >= 0; i--) this.freeLook.push(i);
    for (let l = 0; l < 4; l++) this.bodyGeo.push(gpu.geometry(l));
  }

  allocRow() { const r = this.freeRow.pop(); if (r === undefined) return -1; this.fresh.add(r); return r; }
  releaseRow(r: number) { if (r >= 0) this.freeRow.push(r); }
  get rowsFree() { return this.freeRow.length; }
  allocLook() { const r = this.freeLook.pop(); return r === undefined ? -1 : r; }
  releaseLook(r: number) { if (r >= 0) this.freeLook.push(r); }
  touchPose(row: number) { this.poseTex.addUpdateRange(row * POSE_W * 4, POSE_W * 4); this.poseDirty = true; this.touched.add(row); }
  private remember(rows: Set<number>) { if (!rows.size) return; if (!GB.on) { rows.clear(); return; } const w = POSE_W * 4; for (const r of rows) { this.was.set(this.pose.subarray(r * w, r * w + w), r * w); this.wasTex.addUpdateRange(r * w, w); } this.wasTex.needsUpdate = true; rows.clear(); }
  touchLook(row: number) { this.lookTex.addUpdateRange(row * LOOK_W * 4, LOOK_W * 4); this.lookDirty = true; }
  private poseDirty = false; private lookDirty = false;

  /** Mesh for a shape under a material; `cascades` counts how many shadow cascades it is drawn into. */
  private batch(key: string, make: () => { geo: THREE.BufferGeometry; part: Part; bank?: boolean; hair?: THREE.Vector4; pivot?: THREE.Vector3; double?: boolean; shadow?: number; /** exactly these cascades, and nothing for the eye */ only?: number[]; attrs?: [string, number][] }): Batch {
    let b = this.batches.get(key);
    if (b) return b;
    const o = make(), cap = 16;
    const g = new THREE.InstancedBufferGeometry();
    for (const k in o.geo.attributes) g.setAttribute(k, o.geo.attributes[k]);
    g.setIndex(o.geo.index); g.instanceCount = 0;
    const names = o.attrs ?? (o.bank ? [['aI', 4], ['aX', 4]] : [['aI', 4]]) as [string, number][];
    const at = names.map(([n, s]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    const mo = { bank: o.bank, pivot: o.pivot, hair: o.hair, double: o.double };
    const mesh = new THREE.Mesh(g, this.mats.get(o.part, mo)); mesh.frustumCulled = false; mesh.layers.enable(1); mesh.visible = false; mesh.matrixAutoUpdate = false; if (!o.only) this.scene.add(mesh);
    let shadow: THREE.Mesh | null = null;
    if (o.shadow || o.only) { shadow = new THREE.Mesh(g, this.mats.get(o.part, { ...mo, shadow: true })); shadow.frustumCulled = false; shadow.visible = false; shadow.matrixAutoUpdate = false; Shadows.only(shadow, ...(o.only ?? [0, 1, 2, 3].slice(0, o.shadow))); this.shadows.casters.add(shadow); }
    b = { mesh, shadow, at, n: 0, cap, geo: g, cascades: o.shadow ?? 0 };
    this.batches.set(key, b);
    return b;
  }
  private push(b: Batch, a: ArrayLike<number>, c?: ArrayLike<number>, d?: number, v?: ArrayLike<number> | null) {
    if (b.n >= b.cap) {
      b.cap *= 2;
      b.at = b.at.map((x, i) => { const n = new THREE.InstancedBufferAttribute(new Float32Array(b.cap * x.itemSize), x.itemSize); (n.array as Float32Array).set(x.array as Float32Array); n.setUsage(THREE.DynamicDrawUsage); const name = Object.keys(b.geo.attributes).find((k) => b.geo.attributes[k] === x)!; b.geo.setAttribute(name, n); void i; return n; });
      (b.geo as unknown as { _maxInstanceCount?: number })._maxInstanceCount = undefined;
    }
    (b.at[0].array as Float32Array).set(a as Float32Array, b.n * 4);
    if (c) (b.at[1].array as Float32Array).set(c as Float32Array, b.n * 4);
    if (d !== undefined) { (b.at[2].array as Float32Array)[b.n] = d; if (b.at[3]) { const m = b.at[3].array as Float32Array, o = b.n * 3; m[o] = v ? v[0] : 0; m[o + 1] = v ? v[1] : 0; m[o + 2] = v ? v[2] : 0; } }
    b.n++;
  }

  bodyLod(l: number): THREE.BufferGeometry { return this.bodyGeo[l]; }
  /** The crowd's memory of motion, set once it has been taken. */
  setBank(t: THREE.Texture) { this.mats.setBank(t); }

  /** One empty batch of every kind there is, so that their shaders can be made before anybody is seen. */
  warm(gear: GearGeo, suit: THREE.BufferGeometry, hair: THREE.BufferGeometry, k: THREE.Vector4[]) {
    this.begin(); const z = [0, 0, 0, 0]; this.drawBody(0, 0, 1); this.drawGear(gear, 0, 0, 2); this.drawLoose(gear, 2, z, z, 0); k.forEach((q, i) => this.drawHair(`warm${i}`, hair, q, 0, 0)); this.drawBank('warm', this.bodyGeo[3], 'body', z, z); this.drawBank('warmg', suit, 'gear', z, z); this.drawBank('warms', this.bodyGeo[3], 'body', z, z, [0]); this.drawBank('warmsg', suit, 'gear', z, z, [0]); this.begin(); for (const b of this.batches.values()) { b.geo.instanceCount = 0; }
  }
  begin() { this.remember(this.touched); for (const b of this.batches.values()) b.n = 0; }
  private ai = new Float32Array(4);

  /** One posed person: body, then every piece of gear. The sun sees a coarser man than the eye does, and only in the cascades he can matter to. */
  drawBody(row: number, look: number, lod: number, shadow = true) {
    const a = this.ai; a[0] = a[1] = row; a[2] = 0; a[3] = look;
    this.push(this.batch(`body${lod}`, () => ({ geo: this.bodyGeo[lod], part: 'body', shadow: 0 })), a);
    if (shadow) { const n = lod === 0 ? 1 : lod === 1 ? 2 : 3; this.push(this.batch(`sb${lod}`, () => ({ geo: this.bodyGeo[n], part: 'body', only: CASTS[lod] })), a); }
  }
  drawGear(g: GearGeo, row: number, look: number, lod: number) {
    const a = this.ai, l = Math.min(lod, g.lods.length - 1), n = Math.min(lod + 1, g.lods.length - 1); a[0] = a[1] = row; a[2] = 0; a[3] = look;
    this.push(this.batch(`g:${g.name}:${l}`, () => ({ geo: g.lods[l], part: 'gear', double: true, shadow: 0 })), a); this.push(this.batch(`sg:${g.name}:${lod}`, () => ({ geo: g.lods[n], part: 'gear', double: true, only: CASTS[lod] })), a);
  }
  drawHair(key: string, geo: THREE.BufferGeometry, k: THREE.Vector4, row: number, look: number) {
    const a = this.ai; a[0] = a[1] = row; a[2] = 0; a[3] = look;
    this.push(this.batch(`h:${key}`, () => ({ geo, part: 'hair', hair: k })), a);
  }
  /** Loose things: helmets rolling away, spears in the ground, dropped shields. p = xyz + scale */
  drawLoose(g: GearGeo, lod: number, p: ArrayLike<number>, q: ArrayLike<number>, look: number, /** metres a second */ v: ArrayLike<number> | null = null) {
    const l = Math.min(lod, g.lods.length - 1);
    this.push(this.batch(`l:${g.name}:${l}`, () => ({ geo: g.lods[l], part: 'loose', pivot: g.pivot, double: true, shadow: 2, attrs: GB.on ? [['aP', 4], ['aQ', 4], ['aLk', 1], ['aV', 3]] : [['aP', 4], ['aQ', 4], ['aLk', 1]] })), p, q, look, v);
  }
  /** Crowd members, posed from the bank of baked clips. */
  drawBank(key: string, geo: THREE.BufferGeometry, part: Part, i: ArrayLike<number>, x: ArrayLike<number>, only?: number[]) {
    this.push(this.batch(`b:${key}`, () => ({ geo, part, bank: true, double: true, shadow: 0, only })), i, x);
  }

  end() {
    for (const b of this.batches.values()) {
      b.geo.instanceCount = b.n; b.mesh.visible = b.n > 0; if (b.shadow) b.shadow.visible = b.n > 0;
      if (b.n) for (const a of b.at) { a.clearUpdateRanges(); a.addUpdateRange(0, b.n * a.itemSize); a.needsUpdate = true; }
    }
    this.drape.end(); this.remember(this.fresh); if (this.poseDirty) { this.poseTex.needsUpdate = true; this.poseDirty = false; }
    if (this.lookDirty) { this.lookTex.needsUpdate = true; this.lookDirty = false; }
  }
}

/** What a person looks like, in the layout the shader reads. */
export interface Look {
  body: number; face: number; scale: number; vis: number;
  skin: [number, number, number]; sweat: number;
  hair: [number, number, number]; beard: number;
  dyeA: [number, number, number]; emblem: number;
  dyeB: [number, number, number]; pattern: number;
  blood: number; dirt: number; hidden: number; seed: number;
  polish: number; burn: number; ember: number; /** 1 Achaean, 2 Trojan: for whoever asks for the sides to be coloured */ team?: number;
  gloss: number;
  /** ax ay az halfwidth bx by bz kind+age */
  wounds: number[][]; /** a body lying anyhow: his legs are drawn whole under the cloth */ fallen?: boolean;
  /** -0.5 a rake .. 0.85 a barrel; when it is left out, told from the seed. Only for bodies of the common sort */ build?: number;
  /** 0 smooth .. 1 very old; when it is left out, told from the body and the colour of the hair */ age?: number;
}
const yearsOf = (k: Look) => { if (k.age !== undefined) return k.age; const [r, g, b] = k.hair, grey = Math.min(r, g, b) > 0.36 ? 1 : 0, q = (k.seed * 7.31) % 1; return k.body === 3 ? 0.72 + 0.28 * q : grey ? 0.62 + 0.3 * q : k.body === 4 ? 0.05 + 0.12 * q : 0.12 + 0.38 * q * q; };
export const newLook = (o: Partial<Look> = {}): Look => ({ body: 0, face: 0, scale: 1, vis: ALL_SEGS, skin: [0.42, 0.24, 0.145], sweat: 0.3, hair: [0.03, 0.018, 0.01], beard: 0.6, dyeA: [0.5, 0.45, 0.36], emblem: 0, dyeB: [0.25, 0.03, 0.02], pattern: 1, blood: 0, dirt: 0.15, hidden: 0, seed: 0.5, polish: 0.7, burn: 0, ember: 0, gloss: 0.5, wounds: [], ...o });
export function writeLook(c: Cast, row: number, k: Look) {
  const d = c.look, o = row * LOOK_W * 4;
  d.set([k.body, k.face, k.scale, k.vis, ...k.skin, k.sweat, ...k.hair, k.beard, ...k.dyeA, k.emblem, ...k.dyeB, k.pattern, k.blood, k.dirt, k.hidden, k.seed, k.polish, k.burn, k.ember, k.team ?? 0, Math.min(MAX_WOUNDS, k.wounds.length), k.gloss, yearsOf(k), k.fallen ? 1 : 0], o);
  d[o + 96] = k.body === 0 ? k.build ?? -0.45 + 1.1 * ((k.seed * 13.7) % 1) : 0;
  for (let i = 0; i < Math.min(MAX_WOUNDS, k.wounds.length); i++) d.set(k.wounds[i], o + 32 + i * 8);
  c.touchLook(row);
}
