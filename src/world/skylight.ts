// How much of the sky can be seen from here: a small grid of cells that travels with whoever is looking, so that a room is dark at the back and bright by its door.
import * as THREE from 'three';
import { G } from '../render/globals.ts';
import type { Solids } from './solids.ts';

const N = 32, H = 8, C = 1.25, REACH = 14;
const DIRS: [number, number, number, number][] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; DIRS.push([Math.cos(a) * 0.72, 0.69, Math.sin(a) * 0.72, 1]); const b = a + 0.52; DIRS.push([Math.cos(b) * 0.985, 0.17, Math.sin(b) * 0.985, 0.8]); }
const FULL = DIRS.reduce((n, d) => n + d[3], 0), mod = (a: number, n: number) => ((a % n) + n) % n;

export class Skylight {
  private raw = new Float32Array(N * N * H).fill(1); private data = new Uint8Array(N * N * H).fill(255); private at = [1e9, 1e9, 1e9]; private queue: [number, number, number][] = []; private tex: THREE.Data3DTexture; private sol: Solids; /** 0..1 at the last place asked about */ here = 1;
  constructor(sol: Solids) {
    this.sol = sol; const t = (this.tex = new THREE.Data3DTexture(this.data, N, H, N)); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; G.uSky.value = t; G.uSkyK.value.set(1 / (N * C), 1 / (H * C), 0, 1);
  }
  /** Something was built or taken away. */
  stale() { this.at[0] = 1e9; }
  private cell(i: number, j: number, k: number) {
    const x = (i + 0.5) * C, y = (j + 0.5) * C, z = (k + 0.5) * C, s = this.sol, n = mod(k, N) * N * H + mod(j, H) * N + mod(i, N); let v = 1;
    if (s.inside(x, y, z)) v = -1; else if (s.ray(x, y, z, 0, 1, 0, REACH, false)) { let q = 0; for (const [dx, dy, dz, w] of DIRS) { const h = s.ray(x, y, z, dx, dy, dz, REACH, false); q += h ? (h.t > 6 ? 0.25 * w : 0) : w; } v = Math.min(1, (q / FULL) * 1.5); }
    this.raw[n] = v; if (v >= 0) this.data[n] = v * 255; else this.data[n] = 128;
  }
  private mend(i: number, j: number, k: number) { // a cell inside a wall takes after those beside it
    const n = mod(k, N) * N * H + mod(j, H) * N + mod(i, N); const own = this.raw[n]; let s = 0, c = 0; for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) { const v = this.raw[mod(k + d, N) * N * H + mod(j + b, H) * N + mod(i + a, N)]; if (v >= 0) { s += v; c++; } } if (own < 0) this.data[n] = (c ? s / c : 0.4) * 255; else if (own < 0.9 && c) this.data[n] = Math.min(1, Math.max(own, own * 0.62 + (s / c) * 0.42) + 0.02) * 255; /* and light goes on from cell to cell */
  }
  /** Follow the eye; `all` when nobody is looking. */
  update(x: number, y: number, z: number, all = false) {
    const i = Math.round(x / C) - N / 2, j = Math.round(y / C) - 3, k = Math.round(z / C) - N / 2, A = this.at;
    if (i !== A[0] || j !== A[1] || k !== A[2]) {
      const [a, b, c] = A, far = Math.abs(i - a) >= N || Math.abs(j - b) >= H || Math.abs(k - c) >= N; if (far) this.queue.length = 0; else this.queue = this.queue.filter((q) => q[0] >= i && q[0] < i + N && q[1] >= j && q[1] < j + H && q[2] >= k && q[2] < k + N);
      for (let q = k; q < k + N; q++) for (let p = j; p < j + H; p++) for (let o = i; o < i + N; o++) if (far || o < a || o >= a + N || p < b || p >= b + H || q < c || q >= c + N) this.queue.push([o, p, q]);
      this.at = [i, j, k]; G.uSkyC.value.set((i + N / 2) * C, (j + H / 2) * C, (k + N / 2) * C, 1); if (far) all = true;
    }
    if (this.queue.length) { const n = all ? this.queue.length : Math.min(this.queue.length, Math.max(90, this.queue.length >> 3)), done = this.queue.splice(0, n); for (const q of done) this.cell(...q); for (const q of done) this.mend(...q); this.tex.needsUpdate = true; }
    const n = mod(Math.floor(z / C), N) * N * H + mod(Math.floor(y / C), H) * N + mod(Math.floor(x / C), N); this.here = this.data[n] / 255;
  }
}
