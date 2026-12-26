// Horses that go: the same animal as in beast.ts, hung on bones that are moved every frame, on the graphics card. Each is one draw, and one more for its shadow.
import * as THREE from 'three';
import { sat } from '../core/math.ts';
import { Shadows } from '../render/shadows.ts';
import type { View } from '../render/view.ts';
import { beast, BONES, beatAt, type Coat, downs, going, paint, Stance } from './beast.ts';
import { LAYERS } from './layout.ts';
import { beastMaterials } from './stone.ts';

const H = 1.42, shapes = new Map<string, THREE.BufferGeometry[]>(), S = new Stance();
/** One coat and cut of mane at three finenesses. Kept for good: there are only so many. */
function shape(coat: Coat, cut: number, yoke: boolean): THREE.BufferGeometry[] {
  const key = `${coat}${cut}${yoke}`; let g = shapes.get(key); if (g) return g; const down = downs(Float32Array.from(going(S, 4, 0.3, 0, cut))), A = (a: THREE.TypedArray, n: number, nm = false, int = false) => { const q = new THREE.BufferAttribute(a, n, nm); if (int) q.gpuType = THREE.IntType; return q; };
  g = [0, 1, 2].map((lod) => { const b = beast(lod, cut, { tack: true, yoke }, down, 'run'), c = paint(b, coat, cut), n = b.zone.length, N = new Int8Array(n * 4), M = new Uint8Array(n * 4), T = new Uint8Array(n * 4), W = new Uint8Array(n * 4), G = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { let left = 255; for (let k = 3; k > 0; k--) { W[i * 4 + k] = Math.round(b.wgt[i * 4 + k] * 255); left -= W[i * 4 + k]; } W[i * 4] = left; for (let k = 0; k < 3; k++) { N[i * 4 + k] = b.n[i * 3 + k] * 127; T[i * 4 + k] = Math.min(255, c.tint[i * 3 + k] * 127.5); } T[i * 4 + 3] = b.ao[i] * 255; M[i * 4] = LAYERS[c.layer[i]][0]; M[i * 4 + 1] = c.flag[i]; M[i * 4 + 2] = b.sway[i] * 255; }
    G.setAttribute('position', A(b.p, 3)); G.setAttribute('normal', A(N, 4, true)); G.setAttribute('uv', A(b.uv, 2)); G.setAttribute('mat', A(M, 4, false, true)); G.setAttribute('tint', A(T, 4, true)); G.setAttribute('bone', A(b.bone, 4, false, true)); G.setAttribute('wgt', A(W, 4, true)); G.setIndex(A(n > 65535 ? Uint32Array.from(b.i) : Uint16Array.from(b.i), 1)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.72, 0.08), 1.35); return G; }); shapes.set(key, g); return g;
}
export class Steed {
  private m: THREE.Mesh; private s: THREE.Mesh; private g: THREE.BufferGeometry[]; private bones: Float32Array; private st = new Stance(); private stream: THREE.Vector4; private view: View; private seed: number; private yoke: boolean; private own: { uSweat: { value: number } }; private mats: THREE.Material[];
  /** how far through the stride */ t: number; private v = 0; private clock: number; private turn = 0;
  constructor(view: View, coat: Coat, seed: number, o: { yoke?: boolean } = {}) {
    this.view = view; this.seed = seed; this.yoke = !!o.yoke; this.g = shape(coat, 1 + (seed % 4), this.yoke); this.t = ((seed * 0.37) % 1) * 0.16; this.clock = seed * 7.3; this.stream = new THREE.Vector4(0, 0, 0, 6); this.bones = this.st.m; const own = { uBone: { value: this.bones }, uStream: { value: this.stream }, uSweat: { value: 0.35 } }, M = beastMaterials(BONES, own); this.own = own; this.mats = [M.main, M.cast];
    this.m = new THREE.Mesh(this.g[0], M.main); this.s = new THREE.Mesh(this.g[1], M.cast); this.m.name = 'steed'; for (const q of [this.m, this.s]) { q.matrixAutoUpdate = false; } Shadows.only(this.s, 0, 1, 2); view.scene.add(this.m); view.shadows.casters.add(this.s);
  }
  /** Go on for `dt` at `v` m/s, `w` rad/s round to the left. */
  step(dt: number, v: number, w = 0) { this.v += (v - this.v) * (dt ? 1 - Math.exp(-dt * 6) : 1); this.turn += (w - this.turn) * (dt ? 1 - Math.exp(-dt * 5) : 1); this.t = (this.t + dt * (this.v > 0.15 ? beatAt(this.v) : 0)) % 1; this.clock += dt; this.own.uSweat.value = Math.min(1, Math.max(0.3, this.own.uSweat.value + dt * (this.v > 7 ? 0.012 : -0.004))); }
  place(x: number, y: number, z: number, yaw: number, pitch = 0, roll = 0) {
    const c = this.view.cam.position, d = Math.hypot(c.x - x, c.y - y, c.z - z) * (this.view.cam.fov / 55), low = this.view.q.tier === 0, lod = d < (low ? 7 : 17) ? 0 : d < (low ? 28 : 55) ? 1 : 2, seen = this.m.visible; if (seen) { going(this.st, this.v, this.t, this.clock, this.seed, { H, turn: this.turn, yoke: this.yoke }); for (const q of this.mats) (q as THREE.ShaderMaterial).uniformsNeedUpdate = true; }
    this.m.geometry = this.g[lod]; this.s.geometry = this.g[Math.max(1, lod)]; const k = 0.034 * sat(this.v / 12) * this.v; this.stream.set(-Math.sin(yaw) * k, 0.012 * this.v, -Math.cos(yaw) * k, 5 + this.v * 0.9); for (const q of [this.m, this.s]) { q.position.set(x, y, z); q.rotation.set(pitch, yaw, roll, 'YXZ'); q.scale.setScalar(H); q.updateMatrix(); q.updateMatrixWorld(true); }
  }
  show(on: boolean) { this.m.visible = this.s.visible = on; }
  gone() { this.m.removeFromParent(); this.s.removeFromParent(); for (const q of this.mats) q.dispose(); this.view.shadows.invalidate(); }
}
