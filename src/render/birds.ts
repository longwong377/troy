// What flies: kites wheeling over a battle, crows that come down to it afterwards, gulls along the tide, and the doves of
// the city, that sit in the street until somebody walks at them.
import * as THREE from 'three';
import { clamp, rnd, wrapAngle } from '../core/math.ts';
import { G, GLSL_LIGHT, lit, material } from './globals.ts';

export const BIRD = { crow: 0, gull: 1, dove: 2, kite: 3 } as const;
/** length, cruising speed, wingbeats a second, share of the time spent beating */
const KIND: readonly [number, number, number, number][] = [[0.47, 8.5, 3.6, 0.75], [0.46, 9, 2.6, 0.45], [0.33, 11, 6.5, 0.85], [0.66, 8, 2.1, 0.16]];
interface Bird { k: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; bank: number; ph: number; beat: number; fold: number; /** what it circles */ cx: number; cy: number; cz: number; r: number; w: number; sit: boolean; t: number; peck: number; seed: number; tied?: boolean; dead?: boolean; gone?: boolean }
interface Man { x: number; y: number; z: number; vx: number; vz: number }

/** One bird, a metre long, facing +z: a body that tapers both ways, a tail, and two wings with a wrist. aW: how far along the wing, + right - left; 2 is the beak. */
function shape() {
  const P: number[] = [], W: number[] = [], I: number[] = [], v = (x: number, y: number, z: number, w = 0) => { P.push(x, y, z); W.push(w); return P.length / 3 - 1; };
  const rings: [number, number, number][] = [[-0.38, 0.022, 0.03], [-0.25, 0.058, 0.012], [-0.10, 0.102, 0], [0.08, 0.125, -0.005], [0.19, 0.103, 0.008], [0.27, 0.070, 0.032], [0.36, 0.068, 0.055], [0.43, 0.045, 0.055]]; let last: number[] = [];
  for (const [z, r, y] of rings) { const c = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.2832; return v(Math.sin(a) * r, y + Math.cos(a) * r * 0.92, z); }); if (last.length) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; I.push(last[i], c[i], c[j], last[i], c[j], last[j]); } last = c; }
  const tip = v(0, 0.04, 0.54, 2); for (let i = 0; i < 8; i++) I.push(last[i], tip, last[(i + 1) % 8]); const t0 = v(0, 0.035, -0.28), t1 = v(-0.11, 0.02, -0.60), t2 = v(0.11, 0.02, -0.60), t3 = v(0, 0.022, -0.64); I.push(t0, t1, t3, t0, t3, t2);
  for (const s of [-1, 1]) { const R: number[][] = []; for (const [u, f, b] of [[0.04, 0.20, -0.16], [0.28, 0.24, -0.15], [0.5, 0.22, -0.14], [0.76, 0.12, -0.18], [1, -0.08, -0.22]]) R.push([v(s * u, 0.05, f, s * u), v(s * u, 0.04, b, s * u)]); for (let i = 0; i < R.length - 1; i++) I.push(R[i][0], R[i][1], R[i + 1][1], R[i][0], R[i + 1][1], R[i + 1][0]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(W), 1)); g.setIndex(I); g.instanceCount = 0; return g;
}

export class Birds {
  private g = shape(); private a: THREE.InstancedBufferAttribute[]; readonly mesh: THREE.Mesh; private list: Bird[] = []; private readonly cap = 72; private t = 0; private flockT = 2; private men: Man[] = [];
  floor: (x: number, z: number, y: number) => number = () => 0; /** is there room to stand here? */ open: (x: number, z: number, y: number) => boolean = () => true; /** a flock has gone up */ onBurst: ((x: number, y: number, z: number) => void) | null = null;
  constructor(scene: THREE.Scene) {
    const inst = (n: string) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, a); return a; }; this.a = [inst('aA'), inst('aB'), inst('aC')];
    const m = material({ name: 'birds', side: THREE.DoubleSide, uniforms: lit(), vertex: `
in vec3 position; in float aW; in vec4 aA, aB, aC; uniform mat4 viewMatrix, projectionMatrix; out vec3 vP; flat out float vK; out float vW; out vec2 vZ;
void main(){ vec3 p = position; float u = abs(aW), s = sign(aW); vK = aB.w; vW = aW; vZ = p.xz;
  float span = vK > 2.5 ? 1.18 : vK > 1.5 ? .92 : vK > .5 ? 1.28 : .98;
  if(u > .01 && u < 1.5){ float a1 = aC.x, a2 = aC.x * 1.35 - .22 * abs(aC.y); float in1 = min(u, .5), o = max(u - .5, 0.); vec3 q = vec3(s * (in1 * cos(a1) + o * cos(a2)) * span, .05 + (in1 * sin(a1) + o * sin(a2)) * span, p.z - .10 * o * abs(aC.y));
    vec3 f = vec3(s * (.085 + .02 * sin(u * 3.)), .075 - .05 * u, .16 - u * .52 + (p.z - .02) * .35); p = mix(q, f, aC.z); }
  if(p.z > .2 && u < .01 || aW > 1.5){ p.y += aC.w * (p.z - .2); p.z -= abs(aC.w) * .12 * (p.z - .2); }
  float cb = cos(aB.z), sb = sin(aB.z), cp = cos(aB.y), sp = sin(aB.y), cy = cos(aB.x), sy = sin(aB.x);
  p.xy = vec2(p.x * cb - p.y * sb, p.x * sb + p.y * cb); p.yz = vec2(p.y * cp + p.z * sp, p.z * cp - p.y * sp); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy);
  vP = aA.xyz + p * aA.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, fragment: `${GLSL_LIGHT}
in vec3 vP; flat in float vK; in float vW; in vec2 vZ; out vec4 o;
void main(){ vec3 V = normalize(uCam - vP), N = normalize(cross(dFdx(vP), dFdy(vP))); if(dot(N, V) < 0.) N = -N; float u = abs(vW); bool wing = u > .01 && u < 1.5;
  float lead = u < .5 ? .22 : u < .76 ? mix(.22, .12, (u - .5) / .26) : mix(.12, -.08, (u - .76) / .24), tail = u < .5 ? -.145 : u < .76 ? mix(-.14, -.18, (u - .5) / .26) : mix(-.18, -.22, (u - .76) / .24), row = (lead - vZ.y) / (lead - tail), feather = 1.;
  if(wing){ float open_ = smoothstep(.78, 1., u) * (vK > 2.5 || vK < .5 ? 1. : .35), fi = abs(fract(row * 5.) - .5); if(fi > mix(.52, .27, open_)) discard; /* the tip of the wing is five fingers */ if(row > .97 - .10 * abs(sin(u * 34.)) && u < .8) discard; feather = row > .42 ? mix(.72, 1.06, smoothstep(.5, .32, abs(fract(u * 17. + row * .8) - .5))) : .88 + .2 * abs(sin(u * 40. + floor(row * 9.) * 1.57)); feather *= mix(1., .80, smoothstep(.36, .44, row) * smoothstep(.52, .44, row)); }
  else if(vZ.y < -.42){ if(vK > 2.5 && abs(vZ.x) < (-.50 - vZ.y) * .62) discard; /* a kite's tail is forked */ feather = .80 + .28 * smoothstep(.45, .2, abs(fract(vZ.x * 28.) - .5)); if(vK > 1.5 && vK < 2.5) feather *= 1. - .6 * smoothstep(-.54, -.57, vZ.y); }
  Surf s = newSurf(vP, N, V); s.rough = .62; float bar = wing ? .93 + .07 * sin(u * 62. + vZ.y * 9.) : 1.;
  vec3 c = vK < .5 ? vec3(.022, .022, .027) : vK < 1.5 ? (wing ? mix(vec3(.42, .45, .48), vec3(.05), smoothstep(.80, .90, u)) : vec3(.80, .79, .75)) : vK < 2.5 ? (wing ? mix(vec3(.46, .45, .45), vec3(.20, .19, .20), smoothstep(.55, .95, u)) : mix(vec3(.40, .39, .42), vec3(.24, .30, .30), smoothstep(.18, .34, vZ.y))) : (wing ? mix(mix(vec3(.17, .085, .042), vec3(.36, .30, .24), smoothstep(.52, .62, u) * smoothstep(.80, .70, u) * smoothstep(.35, .6, row)), vec3(.05, .035, .03), smoothstep(.70, .85, u)) : vec3(.19, .10, .05));
  if(u > 1.5) c = vK > .5 && vK < 1.5 ? vec3(.65, .38, .05) : vec3(.08, .07, .06); if(!wing && u < .01 && length(vec2(vZ.y - .385, abs(vZ.x) - .05)) < .016) c = vec3(.01); s.albedo = c * bar * feather; s.sss = wing ? .3 : 0.; s.f0 = vK < .5 ? .06 : .035; o = vec4(applyFog(shade(s, shadowAt(vP, N)), vP), 0.); }` });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  private put(k: number, x: number, y: number, z: number, o: Partial<Bird> = {}): Bird | null { if (this.list.length >= this.cap) return null; const a = rnd.next() * 6.283, b: Bird = { k, x, y, z, vx: Math.sin(a) * 4, vy: 0, vz: Math.cos(a) * 4, yaw: a, bank: 0, ph: rnd.next() * 6, beat: 1, fold: 0, cx: x, cy: y, cz: z, r: 14 + rnd.next() * 22, w: rnd.next() < 0.5 ? 1 : -1, sit: false, t: rnd.next() * 5, peck: 0, seed: rnd.next(), ...o }; this.list.push(b); return b; }
  private count(k: number) { let n = 0; for (const b of this.list) if (b.k === k && !b.tied) n++; return n; }
  /** The one on the mast at the games. Move what you are given; let `loose` or `struck` say how it ended. */
  tie(x: number, y: number, z: number) { const b = this.put(BIRD.dove, x, y, z, { tied: true })!; return { at: (X: number, Y: number, Z: number) => { b.vx = (X - b.x) * 20; b.vz = (Z - b.z) * 20; b.yaw = Math.atan2(X - b.x, Z - b.z); b.x = X; b.y = Y; b.z = Z; }, loose: () => { b.tied = false; b.cx = b.x + 160; b.cy = b.y + 60; b.cz = b.z - 60; b.r = 20; b.t = 0; b.gone = true; b.vy = 6; }, struck: () => { b.tied = false; b.dead = true; b.vx *= 0.4; b.vz *= 0.4; }, end: () => { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); } }; }
  /** Everything that sits near here goes up. */
  startle(x: number, z: number, r: number) { let n = 0; for (const b of this.list) if (b.sit && Math.hypot(b.x - x, b.z - z) < r) { this.up(b, x, z); n++; } return n; }
  private up(b: Bird, x: number, z: number) { const dx = b.x - x, dz = b.z - z, l = Math.hypot(dx, dz) || 1, v = 3 + rnd.next() * 2.5; b.sit = false; b.vx = (dx / l + rnd.next() - 0.5) * v; b.vz = (dz / l + rnd.next() - 0.5) * v; b.vy = 4 + rnd.next() * 2.5; b.t = 0; if (b.k === BIRD.dove) { b.cx = b.x + (dx / l) * 30; b.cz = b.z + (dz / l) * 30; b.cy = b.y + 13 + rnd.next() * 6; b.r = 16 + rnd.next() * 8; b.w = 1; } }
  update(dt: number, cx: number, cy: number, cz: number, me: Man | null, men: readonly Man[], dead: readonly Man[], battle: boolean) {
    this.t += dt; const day = clamp(G.uSunDir.value.y * 8 + 0.6, 0, 1) * (G.uWet.value > 0.6 ? 0 : 1), L = this.list; this.men = men as Man[]; this.flockT -= dt; const px = me?.x ?? cx, pz = me?.z ?? cz, py = me?.y ?? cy;
    if (this.flockT <= 0) {
      this.flockT = 1.5; if (day > 0.4) {
        if (cx < -270) while (this.count(BIRD.gull) < 9 && this.put(BIRD.gull, -425 + rnd.next() * 26, 6 + rnd.next() * 14, cz + (rnd.next() - 0.5) * 150, { r: 9 + rnd.next() * 20 })); if ((battle || dead.length > 3) && cx < 320) while (this.count(BIRD.kite) < 6 && this.put(BIRD.kite, px + (rnd.next() - 0.5) * 130, py + 26 + rnd.next() * 34, pz + (rnd.next() - 0.5) * 130, { r: 18 + rnd.next() * 26 }));
        if (dead.length > 2 && this.count(BIRD.crow) < Math.min(14, dead.length)) { const f = dead[Math.floor(rnd.next() * dead.length)]; this.put(BIRD.crow, f.x + (rnd.next() - 0.5) * 60, f.y + 16 + rnd.next() * 10, f.z + (rnd.next() - 0.5) * 60, { cx: f.x, cz: f.z, cy: f.y + 11 + rnd.next() * 6, r: 10 + rnd.next() * 10 }); }
        if (cx > 308 && this.count(BIRD.dove) < 5) for (let q = 0; q < 14; q++) { const a = rnd.next() * 6.283, d = 13 + rnd.next() * 16, x = px + Math.sin(a) * d, z = pz + Math.cos(a) * d, y = this.floor(x, z, py + 2.5); if (Math.abs(y - py) > 3 || !this.open(x, z, y)) continue; const n = 6 + Math.floor(rnd.next() * 7); for (let i = 0; i < n; i++) { const X = x + (rnd.next() - 0.5) * 3.4, Z = z + (rnd.next() - 0.5) * 3.4, Y = this.floor(X, Z, y + 1); if (Math.abs(Y - y) < 0.5 && this.open(X, Z, Y)) this.put(BIRD.dove, X, Y, Z, { sit: true, fold: 1, vx: 0, vz: 0 }); } break; }
      }
    }
    let burst = 0, bx = 0, by = 0, bz = 0; for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i], K = KIND[b.k], far = Math.hypot(b.x - cx, b.z - cz); b.t += dt; if (!b.tied && (far > 210 || (b.k === BIRD.dove && far > 95) || (day < 0.3 && b.t > 6) || (b.gone && b.t > 14))) { L.splice(i, 1); continue; } if (b.y < -1 && b.dead) { L.splice(i, 1); continue; }
      if (b.dead) { b.vy -= 9 * dt; const y = this.floor(b.x, b.z, b.y + 0.3) + 0.05; if (b.y > y) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.yaw += 5 * dt; b.bank += 3 * dt; } else { b.y = y; b.bank = 2.6; } b.fold = Math.min(0.55, b.fold + dt); b.beat = 0; continue; }
      if (b.tied) { b.ph += dt * K[2] * 6.283; b.beat = 1; b.fold = 0; continue; }
      if (b.sit) { // walks a little, pecks, watches you
        b.vx *= 0.9; b.vz *= 0.9; b.fold = Math.min(1, b.fold + dt * 4); b.peck -= dt; if (b.peck < -1.2 - b.seed * 2) { b.peck = 0.5 + rnd.next(); if (rnd.next() < 0.45) { b.yaw += (rnd.next() - 0.5) * 2; b.vx = Math.sin(b.yaw) * 0.6; b.vz = Math.cos(b.yaw) * 0.6; } } b.x += b.vx * dt; b.z += b.vz * dt; let why: Man | null = null; for (const m of men) { const d = Math.hypot(m.x - b.x, m.z - b.z), v = Math.hypot(m.vx, m.vz); if (d < 1.6 + v * 0.95) { why = m; break; } }
        if (why) { burst++; bx = b.x; by = b.y; bz = b.z; const q = why; for (const o of L) if (o.sit && o.k === b.k && Math.hypot(o.x - b.x, o.z - b.z) < 5) this.up(o, q.x, q.z); } continue;
      }
      // round and round, each on a circle that drifts
      const a = Math.atan2(b.x - b.cx, b.z - b.cz) + b.w * 0.55, bob = Math.sin(this.t * 0.31 + b.seed * 40) * 2.2; let tx = b.cx + Math.sin(a) * b.r, ty = b.cy + bob, tz = b.cz + Math.cos(a) * b.r; const land = (b.k === BIRD.crow && b.t > 9 + b.seed * 14) || (b.k === BIRD.dove && !b.gone && b.t > 11 + b.seed * 3);
      if (land) { tx = b.cx + (b.seed - 0.5) * 3; tz = b.cz + (((b.seed * 7) % 1) - 0.5) * 3; const y = this.floor(tx, tz, b.k === BIRD.crow ? b.cy - 6 : b.y + 0.5); ty = y; const d = Math.hypot(tx - b.x, tz - b.z); if (d > 2) ty = y + Math.min(b.cy - y, d * 0.4); let near = false; for (const m of men) if (Math.hypot(m.x - tx, m.z - tz) < 5) { near = true; break; } if (near) { b.t = 4; ty = b.cy; } else if (d < 0.8 && b.y - y < 0.5) { b.sit = true; b.y = y; b.vx = b.vz = b.vy = 0; b.bank = 0; b.peck = 1; continue; } }
      const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, l = Math.hypot(dx, dy, dz) || 1, near = land && l < 6, v = K[1] * (near ? 0.25 + l * 0.12 : 1), k = Math.min(1, dt * (near ? 5 : b.t < 1.6 ? 1.2 : 1.6)); const y0 = b.yaw; b.vx += ((dx / l) * v - b.vx) * k; b.vz += ((dz / l) * v - b.vz) * k; b.vy += ((dy / l) * v * (b.t < 1.6 && !land ? 1.5 : 0.7) - b.vy) * k; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.yaw = Math.atan2(b.vx, b.vz); const turn = wrapAngle(b.yaw - y0) / Math.max(dt, 1e-3); b.bank += (clamp(-turn * 0.55, -0.9, 0.9) - b.bank) * Math.min(1, dt * 3);
      const on = b.vy > 0.8 || near || b.t < 2 || Math.sin(this.t * (0.35 + b.seed * 0.3) + b.seed * 90) < K[3] * 2 - 1; b.beat += ((on ? 1 : 0) - b.beat) * Math.min(1, dt * 5); b.ph += dt * K[2] * 6.283 * (b.t < 1.6 ? 1.4 : 1); b.fold = Math.max(0, b.fold - dt * 9);
    }
    if (burst) this.onBurst?.(bx, by, bz);
    const A = this.a[0].array as Float32Array, B = this.a[1].array as Float32Array, C = this.a[2].array as Float32Array; let n = 0; for (const b of L) { const K = KIND[b.k], s = Math.sin(b.ph), down = b.dead ? 0 : 0.16 + b.beat * (0.62 * s + 0.05), pk = b.sit && b.peck > 0 && !b.dead ? -1.0 * Math.max(0, Math.sin(b.peck * 9)) : 0; A.set([b.x, b.y + (b.sit ? 0.12 * K[0] : 0.03 * s * b.beat), b.z, K[0] * (0.92 + b.seed * 0.16)], n * 4); B.set([b.yaw, b.sit ? 0.28 + pk * 0.35 : clamp(b.vy * 0.05, -0.5, 0.7), b.bank, b.k], n * 4); C.set([down, b.beat * Math.cos(b.ph), b.fold, pk * 0.5], n * 4); n++; } void py;
    this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  clear() { this.list.length = 0; }
}
