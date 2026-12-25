// Everything loose in the air and on the ground: dust, smoke, blood, sparks, splinters, rain, and the stains they leave.
import * as THREE from 'three';
import { clamp, lerp, rnd, sat, smooth } from '../core/math.ts';
import { G, GLSL_LIGHT, lit, material, type Uniforms } from './globals.ts';

const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
const inst = (g: THREE.InstancedBufferGeometry, n: string, cap: number, s: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
const add = (scene: THREE.Scene, g: THREE.BufferGeometry, m: THREE.Material, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; scene.add(o); return o; };
/** over: colour arrives multiplied by its cover; the layer's alpha keeps how much of the world still shows */
const layer = (m: THREE.RawShaderMaterial) => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; m.transparent = true; return m; };

function noiseField(n: number, seed: number) { const r = new Float32Array(n * n); let s = seed; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let o = 0, f = 3, a = 0.5; o < 6; o++, f *= 2, a *= 0.55) { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rand(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * f, v = (y / n) * f, i = Math.floor(u), j = Math.floor(v), p = smooth(u - i), q = smooth(v - j), at = (a1: number, b: number) => g[(a1 % f) + (b % f) * f]; r[x + y * n] += a * lerp(lerp(at(i, j), at(i + 1, j), p), lerp(at(i, j + 1), at(i + 1, j + 1), p), q); } } return r; }
/** Four billows side by side: density, and the way each point faces. */
function puffTexture(): THREE.DataTexture {
  const n = 128, W = n * 4, d = new Uint8Array(W * n * 4); for (let k = 0; k < 4; k++) { const f = noiseField(n, 91 + k * 37), h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, r = Math.hypot(u, v); h[x + y * n] = clamp((1 - r * 1.08) * 1.5 + (f[x + y * n] - 0.62) * 1.9 * sat(1.3 - r), 0, 1) * sat((1 - r) * 5); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const at = (a: number, b: number) => h[clamp(a, 0, n - 1) + clamp(b, 0, n - 1) * n], gx = (at(x - 2, y) - at(x + 2, y)) * 1.6, gy = (at(x, y - 2) - at(x, y + 2)) * 1.6, o = (x + k * n + y * W) * 4; d[o] = 255 * smooth(h[x + y * n]); d[o + 1] = 127 + 127 * clamp(gx + ((x / n) * 2 - 1) * 0.7, -1, 1); d[o + 2] = 127 + 127 * clamp(gy + ((y / n) * 2 - 1) * 0.7, -1, 1); d[o + 3] = 255 * f[x + y * n]; } }
  const t = new THREE.DataTexture(d, W, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export const PUFF = { dust: 0, smoke: 1, mist: 2, spray: 3, ash: 4, ember: 5, steam: 6 } as const;
/** Soft clouds. Each is born once and flies by itself on the graphics card. */
export class Puffs {
  readonly cap = 5000; private g = quad(); private a: THREE.InstancedBufferAttribute[]; private n = 0; private lo = 1e9; private hi = -1; private full = false; readonly mesh: THREE.Mesh;
  constructor(scene: THREE.Scene, depth: Uniforms) {
    this.a = ['aA', 'aB', 'aC', 'aD'].map((n) => inst(this.g, n, this.cap, 4)); (this.a[0].array as Float32Array).fill(-1e6);
    const m = layer(material({ name: 'puffs', transparent: true, depthWrite: false, depthTest: false, uniforms: lit({ ...depth, uPuff: { value: puffTexture() } }), vertex: `#define IN_VERTEX
${GLSL_LIGHT}
in vec3 position; in vec4 aA, aB, aC, aD; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; out vec4 vCol; out vec3 vSun, vV; out vec2 vT; flat out float vK;
void main(){
  float t = uTime - aA.w, life = aB.w, u = t / life; vUv = position.xy; vCol = vec4(0); vT = vec2(0); vK = aC.z; vV = vec3(0); vSun = vec3(0);
  if(u < 0. || u > 1.){ gl_Position = vec4(9, 9, 9, 1); return; }
  int k = int(aC.z + .5); float drag = 2.4, rise = .12, wind = .8; if(k == 1){ drag = .9; rise = .95; wind = 1.; } else if(k == 2){ drag = 6.; rise = -1.1; wind = .5; } else if(k == 3){ drag = 1.1; rise = -5.5; wind = .4; } else if(k == 4){ drag = .7; rise = -.35; wind = 1.3; } else if(k == 5){ drag = .8; rise = 1.5; wind = 1.2; } else if(k == 6){ drag = 1.4; rise = .7; wind = .8; }
  float e = (1. - exp(-drag * t)) / drag; vec3 p = aA.xyz + aB.xyz * e, w = windAt(aA.xyz) * wind; p += (w * .55 + vec3(0, rise, 0)) * (t - e); if(k == 3) p.y += -2.4 * t * t;
  float s = aC.w; if(k >= 4 && k < 6) p += .35 * vec3(sin(t * 2.3 + s * 40.), .4 * sin(t * 3.1 + s * 17.), cos(t * 1.9 + s * 29.)) * min(t, 1.);
  float size = mix(aC.x, aC.y, k == 1 ? pow(u, .6) : 1. - pow(1. - u, 2.4)), ro = s * 40. + (s - .5) * t * (k == 1 ? .5 : 1.2); vec2 q = position.xy; if(k == 2 || k == 0) q.y *= .82; q = mat2(cos(ro), sin(ro), -sin(ro), cos(ro)) * q;
  vec4 v = viewMatrix * vec4(p, 1.); v.xy += q * size; v.z += size * .35; gl_Position = projectionMatrix * v; vV = v.xyz; vT = vec2(u, size);
  float fade = smoothstep(0., k == 1 ? .16 : .05, u) * (1. - smoothstep(k == 1 ? .35 : .25, 1., u)), near = smoothstep(.25, 1.6, -v.z); vCol = vec4(aD.rgb, aD.a * fade * near * (1. - fogAmount(p)));
  vec3 L = irradiance(vec3(0, 1, 0)) * .62 + irradiance(vec3(0, -.2, 1)) * .3; for(int i = 0; i < uPLn; i++){ vec3 d = uPL[i].xyz - p; float l2 = dot(d, d), rr = uPL[i].w; if(l2 < rr * rr){ float x = 1. - l2 / (rr * rr); L += uPLc[i].rgb * x * x / (l2 + 1.2) * .5; } }
  float sh = shadowAt(p + vec3(0, .2, 0), vec3(0, 1, 0)); vec3 rd = normalize(p - uCam); float mu = max(dot(rd, uSunDir), 0.); vSun = uSunCol * sh * (.16 + .55 * pow(mu, 5.)); vCol.rgb = k == 5 ? aD.rgb : aD.rgb * L; vSun *= k == 5 ? vec3(0) : aD.rgb;
  vUv = q; vUv = position.xy;
}`, fragment: `
in vec2 vUv; in vec4 vCol; in vec3 vSun, vV; in vec2 vT; flat in float vK; out vec4 o; uniform sampler2D uPuff, uDepth; uniform vec2 uNF; uniform vec3 uSunDir; uniform mat4 viewMatrix;
float linZ(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
void main(){
  if(vCol.a <= .002) discard; float z = linZ(texelFetch(uDepth, ivec2(gl_FragCoord.xy * vec2(textureSize(uDepth, 0)) / vec2(uRes())), 0).r) + vV.z;
  if(z <= 0.) discard; float k = floor(fract(vK * 7.31 + vCol.r * 31.) * 4.);
  if(vK > 4.5 && vK < 5.5){ float r = length(vUv); float a = smoothstep(1., .1, r) * vCol.a; o = vec4(vCol.rgb * a, 0.); return; }
  vec4 t = texture(uPuff, vec2((clamp(vUv.x * .5 + .5, .01, .99) + k) * .25, vUv.y * .5 + .5)); float d = t.r; d = smoothstep(vT.x * .55, 1., d + .12 * (1. - vT.x)); float a = vCol.a * d * smoothstep(0., .25 + vT.y * .4, z); if(a < .003) discard;
  vec3 n = normalize(vec3(t.gb * 2. - 1., .8)), l = mat3(viewMatrix) * uSunDir; float s = .55 + .75 * dot(n, l); o = vec4((vCol.rgb * (.78 + .3 * n.y) + vSun * max(s, .15)) * a, a);
}`.replace('uRes()', 'uFxRes').replace('uniform sampler2D uPuff', 'uniform vec2 uFxRes; uniform sampler2D uPuff') })); (m.uniforms as Uniforms).uFxRes = PUFF_RES; this.mesh = add(scene, this.g, m, 5); this.mesh.visible = false;
  }
  private alive = 0;
  add(k: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, r: number, g: number, b: number, a: number) {
    const i = this.n, A = this.a; (A[0].array as Float32Array).set([x, y, z, G.uTime.value], i * 4); (A[1].array as Float32Array).set([vx, vy, vz, life], i * 4); (A[2].array as Float32Array).set([s0, s1, k, rnd.next()], i * 4); (A[3].array as Float32Array).set([r, g, b, a], i * 4); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.n = (i + 1) % this.cap; if (!this.n) this.full = true; this.alive = Math.max(this.alive, G.uTime.value + life);
  }
  flush() { this.mesh.visible = G.uTime.value < this.alive; if (this.hi >= 0) { for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); a.needsUpdate = true; } this.lo = 1e9; this.hi = -1; } this.g.instanceCount = this.full ? this.cap : this.n; }
}
export const PUFF_RES = { value: new THREE.Vector2(1, 1) };

/** Stains: eight splashes in an atlas, thickness only. */
function splatTexture(): THREE.DataTexture {
  const n = 192, C = 4, R = 2, W = n * C, H = n * R, h = new Float32Array(W * H); let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < C * R; k++) {
    const ox = (k % C) * n, oy = Math.floor(k / C) * n, blobs: number[][] = [], fling = k % 4 === 3 ? 1 : k % 4 === 2 ? 0.45 : 0; const put = (x: number, y: number, a: number, st: number, an: number) => blobs.push([x, y, a, st, Math.cos(an), Math.sin(an)]);
    const core = fling ? 0.13 : 0.26 + 0.10 * r(); for (let i = 0; i < 10; i++) { const a = r() * 6.283, d = core * Math.sqrt(r()) * (fling ? 1.1 : 0.9); put(Math.cos(a) * d - fling * 0.42, Math.sin(a) * d * (1 - fling * 0.5), core * (0.35 + 0.45 * r()), 1 + fling, 0); }
    const m = 26 + Math.floor(r() * 26); for (let i = 0; i < m; i++) { const a = fling ? (r() - 0.5) * (0.9 - fling * 0.5) : r() * 6.283, t = Math.pow(r(), 0.8), d = fling ? t * 1.35 : core + t * (0.92 - core), q = (0.012 + 0.05 * r() * r()) * (1.25 - t * 0.7); put(Math.cos(a) * d - fling * 0.42, Math.sin(a) * d, q, 1 + 2.2 * r() * (fling + 0.4), a); }
    if (!fling) for (let i = 0; i < 7; i++) { const a = r() * 6.283; for (let j = 0; j < 6; j++) { const d = core * 0.7 + j * 0.045; put(Math.cos(a) * d, Math.sin(a) * d, 0.035 * (1 - j / 7), 1.6, a); } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1; let e = 0; for (const b of blobs) { const dx = u - b[0], dy = v - b[1], p = (dx * b[4] + dy * b[5]) / b[3], q = -dx * b[5] + dy * b[4], d = (p * p + q * q) / (b[2] * b[2]); if (d < 4) { const g = 1 - d / 4; e += g * g * g; } } const edge = sat((1 - Math.max(Math.abs(u), Math.abs(v))) * 12); h[ox + x + (oy + y) * W] = clamp((e - 0.16) * 1.6, 0, 1) * edge; }
  }
  const d = new Uint8Array(W * H); for (let i = 0; i < d.length; i++) d[i] = 255 * h[i]; const t = new THREE.DataTexture(d, W, H, THREE.RedFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** Blood where it fell, drying. */
export class Stains {
  readonly cap = 1200; private g = quad(); private a: THREE.InstancedBufferAttribute[]; private n = 0; private lo = 1e9; private hi = -1; private full = false; readonly mesh: THREE.Mesh;
  constructor(scene: THREE.Scene) {
    this.a = ['aA', 'aB', 'aC'].map((n) => inst(this.g, n, this.cap, 4));
    const m = material({ name: 'stains', transparent: true, depthWrite: false, uniforms: lit({ uSplat: { value: splatTexture() } }), vertex: `
in vec3 position; in vec4 aA, aB, aC; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; out vec3 vP, vN; flat out vec3 vK;
void main(){ vec3 n = normalize(aB.xyz), t = normalize(abs(n.y) > .9 ? cross(n, vec3(0, 0, 1)) : cross(n, vec3(0, 1, 0))), b = cross(n, t); float c = cos(aB.w), s = sin(aB.w), age = uTime - aC.y, grow = aC.w > 0. ? mix(.25, 1., 1. - exp(-age * aC.w)) : min(1., .55 + age * 6.); vec2 q = position.xy * aA.w * grow; vec3 p = aA.xyz + (t * c + b * s) * q.x + (b * c - t * s) * q.y; vec4 v = viewMatrix * vec4(p, 1.); v.xyz *= 1. - .0035 - .012 / max(1., -v.z); gl_Position = projectionMatrix * v; vP = p; vN = n; vUv = position.xy * .5 + .5; vK = vec3(aC.x, age, aC.z); }`, fragment: `${GLSL_LIGHT}
in vec2 vUv; in vec3 vP, vN; flat in vec3 vK; out vec4 o; uniform sampler2D uSplat;
void main(){ vec2 uv = (vec2(mod(vK.x, 4.), floor(vK.x / 4.)) + clamp(vUv, .004, .996)) / vec2(4., 2.); float h = texture(uSplat, uv).r; float w = fwidth(h) + .02, a = smoothstep(.10 - w, .10 + w, h) * vK.z; if(a < .01) discard; float soak = 1. - exp(-vK.y * .35), dry = 1. - exp(-vK.y * .010), thick = sat(h * 1.3); // the ground drinks the shine first, the colour goes later
  vec3 N = normalize(vN), V = normalize(uCam - vP); N = bump(N, vP, smoothstep(0., .5, h) * .004 + vnoise(vP.xz * 90.) * .0006, 1.); Surf s = newSurf(vP, N, V); s.albedo = mix(vec3(.17, .010, .006), vec3(.045, .003, .002), thick); s.albedo = mix(s.albedo, vec3(.060, .020, .012), dry * .8); s.rough = mix(.30, .78, max(soak * .8, dry)); s.f0 = .04; s.ao = mix(.65, .30, soak); vec3 c = shade(s, shadowAt(vP, normalize(vN))); a *= mix(.75, .97, thick); o = vec4(applyFog(c, vP), a); }` });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; this.mesh = add(scene, this.g, m, -2);
  }
  /** `spread` > 0 makes a pool that grows at that rate */
  add(x: number, y: number, z: number, nx: number, ny: number, nz: number, size: number, dx: number, dz: number, fling: number, alpha = 1, spread = 0) {
    const i = this.n, A = this.a, kind = fling > 0.66 ? 3 : fling > 0.33 ? 2 : rnd.next() < 0.5 ? 0 : 1; let ang = rnd.next() * 6.28; if (fling > 0.33 && ny > 0.8) ang = Math.atan2(-dx, dz) + Math.PI / 2 + (rnd.next() - 0.5) * 0.4; (A[0].array as Float32Array).set([x, y, z, size], i * 4); (A[1].array as Float32Array).set([nx, ny, nz, ang], i * 4); (A[2].array as Float32Array).set([kind + (rnd.next() < 0.5 ? 4 : 0), G.uTime.value, alpha, spread], i * 4); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.n = (i + 1) % this.cap; if (!this.n) this.full = true;
  }
  clear() { this.n = 0; this.full = false; }
  flush() { if (this.hi >= 0) { for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); a.needsUpdate = true; } this.lo = 1e9; this.hi = -1; } this.g.instanceCount = this.full ? this.cap : this.n; this.mesh.visible = this.g.instanceCount > 0; }
}

export const BIT = { blood: 0, spark: 1, chip: 2, water: 3, bone: 4, ember: 5, /** blood in one piece, before it has broken into drops */ gout: 6 } as const;
/** Small solid things that fly and land: drops, sparks, splinters. Moved one by one so they can hit the ground. */
export class Bits {
  readonly cap = 2600; n = 0; private x = new Float32Array(this.cap * 3); private v = new Float32Array(this.cap * 3); private k = new Float32Array(this.cap * 4); /** kind, size, life, gy */ private g = quad(); private a: THREE.InstancedBufferAttribute[]; readonly mesh: THREE.Mesh; floor: (x: number, z: number, y: number) => number = () => 0; /** a drop has landed */ onLand: ((x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number) => void) | null = null;
  constructor(scene: THREE.Scene) {
    this.a = [inst(this.g, 'aP', this.cap, 4), inst(this.g, 'aV', this.cap, 4)]; const m = material({ name: 'bits', side: THREE.DoubleSide, uniforms: lit(), vertex: `
in vec3 position; in vec4 aP, aV; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; out vec3 vP; flat out float vK; flat out float vS;
void main(){ vK = aV.w; vS = aP.w; vec3 a = viewMatrix[0].xyz; vec4 c = viewMatrix * vec4(aP.xyz, 1.); vec3 v = mat3(viewMatrix) * aV.xyz; vec2 d = v.xy; float l = length(d); int k = int(vK + .5); float st = k == 1 ? .020 : k == 0 ? .011 : k == 3 ? .008 : k == 6 ? .034 : 0.; vec2 u = l > .01 ? d / l : vec2(0, 1); if(k == 2 || k == 4){ float r = uTime * 9. * (fract(vS * 971.) + .4) + vS * 700.; u = vec2(cos(r), sin(r)); } float len = aP.w * (k == 2 ? 3.2 : k == 4 ? 1.6 : 1.) + min(l * st, .42), wd = max(aP.w * (k == 1 ? .5 : k == 0 ? 1. / (1. + l * .06) : 1.), -c.z * .0007); c.xy += u * position.y * len + vec2(u.y, -u.x) * position.x * wd; vUv = position.xy; vP = aP.xyz; gl_Position = projectionMatrix * c; void(a); }`.replace(' void(a);', '').replace('vec3 a = viewMatrix[0].xyz; ', ''), fragment: `${GLSL_LIGHT}
in vec2 vUv; in vec3 vP; flat in float vK, vS; out vec4 o; uniform mat4 viewMatrix;
void main(){ int k = int(vK + .5); vec2 q = vUv;
  if(k == 6){ // a sheet that tears: thick at the front, holes opening from behind
    float age = (vK - 6.) * 2.2, sd = vS * 7919.; vec2 w = vec2(q.x * 1.5 + .45 * sin(q.y * 2.6 + sd), q.y * 1.1); float n = fbm(w * 1.5 + sd), n2 = fbm(w * vec2(5.5, 2.6) + sd * 1.7), body = 1. - abs(q.x + .35 * sin(q.y * 2.2 + sd) * (1. - q.y * .4)) / mix(.16, .50, q.y * .5 + .5); float h = body * .75 + (n - .5) * 1.5 + (n2 - .5) * .9 - .12 - age * 1.7 - smoothstep(.55, 1., abs(q.y)) * .9; if(h < 0.) discard;
    vec3 V = normalize(uCam - vP), X = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), Y = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y); vec2 g = vec2(dFdx(h), dFdy(h)); g /= length(g) + .02; float rim = 1. - smoothstep(0., .5, h); Surf s = newSurf(vP, normalize(V - (X * g.x + Y * g.y) * (.25 + .75 * rim)), V); s.albedo = mix(vec3(.150, .007, .005), vec3(.050, .002, .002), smoothstep(0., .4, h)); s.rough = .20; s.f0 = .045; s.sss = .35; s.ao = .8; o = vec4(applyFog(shade(s, shadowAt(vP, vec3(0, 1, 0))), vP), 0.); return; }
  if(k == 0 || k == 3){ float t = vUv.y * .5 + .5; q.x /= mix(.12, 1., t * t) * (1. + .35 * sin(vUv.y * 5. + vS * 900.) * (1. - t)); q.x += .3 * sin(vUv.y * 3. + vS * 700.) * (1. - t); } float r = dot(q, q); if((k != 2 && k != 4 && r > 1.) || (k == 2 && abs(vUv.x) > .5 + .4 * vUv.y)) discard; if(k == 1 || k == 5){ float h = 1. - r; vec3 c = mix(vec3(3., .55, .06), vec3(9., 5., 1.6), h * h); o = vec4(c * (k == 5 ? .8 : 2.2), 0.); return; }
  vec3 V = normalize(uCam - vP), X = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), Y = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y); vec3 N = normalize(X * vUv.x + Y * vUv.y + V * sqrt(max(.05, 1. - r))); Surf s = newSurf(vP, N, V); s.f0 = .045; if(k == 0){ s.albedo = vec3(.17, .007, .004); s.rough = .34; s.sss = .5; } else if(k == 3){ s.albedo = vec3(.5, .55, .58); s.rough = .1; } else if(k == 4){ s.albedo = vec3(.62, .52, .40); s.rough = .6; } else { s.albedo = vec3(.30, .19, .10) * (.6 + fract(vS * 331.) * .8); s.rough = .8; } o = vec4(applyFog(shade(s, shadowAt(vP, vec3(0, 1, 0))), vP), 0.); }` }); this.mesh = add(scene, this.g, m);
  }
  add(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number) { const i = this.n < this.cap ? this.n++ : Math.floor(rnd.next() * this.cap); this.x.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.k.set([kind, size, life, -1e9], i * 4); }
  private drop(i: number) { const l = --this.n; if (i === l) return; this.x.copyWithin(i * 3, l * 3, l * 3 + 3); this.v.copyWithin(i * 3, l * 3, l * 3 + 3); this.k.copyWithin(i * 4, l * 4, l * 4 + 4); }
  update(dt: number) {
    const { x, v, k } = this; for (let i = this.n - 1; i >= 0; i--) {
      const a = i * 3, b = i * 4, kind = k[b], dr = kind === 1 || kind === 5 ? 1.6 : kind === 2 ? 1.4 : 0.35; k[b + 2] -= dt; if (k[b + 2] <= 0) { this.drop(i); continue; } const q = Math.exp(-dr * dt); v[a] *= q; v[a + 2] *= q; v[a + 1] = v[a + 1] * q - (kind === 5 ? -0.6 : 9.6) * dt; const px = x[a], py = x[a + 1], pz = x[a + 2]; x[a] += v[a] * dt; x[a + 1] += v[a + 1] * dt; x[a + 2] += v[a + 2] * dt; if (v[a + 1] > 0 && k[b + 3] < -1e8) continue; if (k[b + 3] < -1e8 || Math.abs(x[a] - px) + Math.abs(x[a + 2] - pz) > 0.05) k[b + 3] = this.floor(x[a], x[a + 2], py + 0.15);
      if (x[a + 1] <= k[b + 3]) { const g = k[b + 3]; if (kind === 0 || kind === 3 || kind === 6) { if (kind === 0 || kind === 6) this.onLand?.(x[a], g, x[a + 2], v[a], v[a + 1], v[a + 2], kind === 6 ? k[b + 1] * 0.16 : k[b + 1]); this.drop(i); } else if (Math.abs(v[a + 1]) > 0.8) { x[a + 1] = g; v[a + 1] *= -0.32; v[a] *= 0.55; v[a + 2] *= 0.55; } else { x[a + 1] = g + k[b + 1] * 0.4; v[a] = v[a + 1] = v[a + 2] = 0; } }
    }
    const P = this.a[0].array as Float32Array, V = this.a[1].array as Float32Array; for (let i = 0; i < this.n; i++) { const a = i * 3, b = i * 4; P[b] = x[a]; P[b + 1] = x[a + 1]; P[b + 2] = x[a + 2]; P[b + 3] = k[b + 1] * (k[b + 2] < 0.3 ? k[b + 2] / 0.3 : 1); V[b] = v[a]; V[b + 1] = v[a + 1]; V[b + 2] = v[a + 2]; V[b + 3] = k[b] === 6 ? 6 + Math.min(0.44, Math.max(0, 0.5 - k[b + 2]) * 0.9) : k[b]; if (k[b] === 6) P[b + 3] = k[b + 1] * (1.5 - k[b + 2]); } this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
  }
}

export type FireKind = 'camp' | 'torch' | 'brazier' | 'pyre' | 'house' | 'lamp' | 'arrow';
export interface Fire { x: number; y: number; z: number; /** height of the flames, m */ size: number; /** spread of the bed, m */ width: number; kind: FireKind; power: number; seed: number; /** share of it carried by a real light rather than the soft map */ near: number; live: boolean; smoke: number; r: number }
const FK: Record<FireKind, [number, number, number]> = { camp: [0.95, 0.38, 1], torch: [0.42, 0.10, 0.55], brazier: [0.55, 0.24, 0.8], pyre: [2.6, 1.3, 3.2], house: [3.8, 1.9, 5], lamp: [0.07, 0.012, 0.22], arrow: [0.22, 0.05, 0.3] };
/** Fires: their flames, their smoke and the light they throw. */
export class Fires {
  readonly list: Fire[] = []; private g = quad(); private a: THREE.InstancedBufferAttribute[]; readonly mesh: THREE.Mesh; private puffs: Puffs; private bits: Bits; cap = 420; /** overall strength: fires pale by day */ gain = 1; private acc = 0;
  constructor(scene: THREE.Scene, depth: Uniforms, puffs: Puffs, bits: Bits) {
    this.puffs = puffs; this.bits = bits; this.a = [inst(this.g, 'aA', this.cap, 4), inst(this.g, 'aB', this.cap, 4)]; const m = layer(material({ name: 'flames', transparent: true, depthWrite: false, depthTest: false, uniforms: lit({ ...depth, uFxRes: PUFF_RES }), vertex: `
in vec3 position; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; out vec3 vV; flat out vec4 vB; out float vFar;
void main(){ vec3 c = aA.xyz, w = windAt(c) * .10; vec4 v = viewMatrix * vec4(c, 1.); float H = aA.w, W = max(aB.x * 1.7, H * .42); vec3 up = vec3(0, 1, 0) + w * .8; vec3 U = mat3(viewMatrix) * up; vec2 q = position.xy; vec3 p = v.xyz + vec3(1, 0, 0) * q.x * W + U * (q.y * .5 + .37) * H * 1.25; p.z += aB.x * .5; vUv = q; vV = p; vB = aB; vFar = -v.z; gl_Position = projectionMatrix * vec4(p, 1.); }`, fragment: `
in vec2 vUv; in vec3 vV; flat in vec4 vB; in float vFar; out vec4 o; uniform sampler2D uDepth; uniform vec2 uNF, uFxRes;
float linZ(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
void main(){ float z = linZ(texelFetch(uDepth, ivec2(gl_FragCoord.xy * vec2(textureSize(uDepth, 0)) / uFxRes), 0).r) + vV.z; if(z <= 0.) discard; vec2 u = vUv; float y = u.y * .5 + .5, t = uTime * 1.35 + vB.y * 57., f = vB.z; vec2 q = vec2(u.x * (1.1 + vB.x * .8), y * 1.5) * f; float n = fbm(q * vec2(1.7, 1.1) + vec2(vB.y * 31., -t * 1.5)), n2 = fbm(q * vec2(4.2, 1.7) + vec2(n * 1.6 + 7., -t * 2.9)), n3 = fbm(q * vec2(8.5, 3.4) + vec2(n2 * 1.3, -t * 4.1)); float bend = (n - .47) * y * 1.9, x = u.x + bend;
  float w = mix(.60, .16, pow(y, .7)), d = -1.; for(int k = 0; k < 4; k++){ float fk = float(k), c = (fk - 1.5) * .30 * (1. - y * .45) + .10 * sin(t * (1.7 + fk) + fk * 2.4), hgt = (1. - .30 * abs(fk - 1.5)) * (.55 + .45 * abs(sin(fk * 2.1 + vB.y * 40.)) * (.72 + .28 * sin(t * (2.3 + .7 * fk) + fk * 5.))), yy = y / hgt; d = max(d, 1. - abs(x - c) / (w * .62 * max(.22, 1. - .55 * yy)) - yy * yy * .95); } // four tongues, never the same height twice
  d += (n2 - .50) * (.75 + 1.5 * y) + (n3 - .5) * .55; d *= smoothstep(0., .09, y); float a = smoothstep(.02, .42, d); if(a < .01) discard; float core = smoothstep(.45, 1.15, d) * (1. - y * .85);
  vec3 c = mix(vec3(.95, .115, .008), vec3(1., .25, .018), smoothstep(.05, .45, d)); c = mix(c, vec3(1., .50, .10), core); c = mix(c, vec3(.20, .28, 1.) * .5, smoothstep(.10, .0, y) * (1. - core) * .6); float vein = .55 + .9 * smoothstep(.35, .70, n3), I = (1.9 + 3.4 * core) * vein * vB.w * smoothstep(0., .2, z) * mix(1., .55, y); o = vec4(c * a * I, a * mix(.60, .25, y)); }` })); this.mesh = add(scene, this.g, m, 6);
  }
  add(x: number, y: number, z: number, kind: FireKind = 'camp', k = 1): Fire { const d = FK[kind], f: Fire = { x, y, z, size: d[0] * k, width: d[1] * k, kind, power: d[2] * k * (k > 1 ? k : 1), seed: rnd.next(), near: 0, live: true, smoke: rnd.next(), r: Math.min(34, 7 + 8 * Math.sqrt(d[2] * k)) }; this.list.push(f); return f; }
  remove(f: Fire) { const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1); }
  /** Lights for the few that matter, flames for those in view, smoke from the rest. */
  update(dt: number, cx: number, cy: number, cz: number, fx: number, fz: number) {
    const t = G.uTime.value, l = this.list; const want = l.filter((f) => f.live).map((f) => ({ f, s: f.power / (6 + (f.x - cx) ** 2 + (f.y - cy) ** 2 * 0.5 + (f.z - cz) ** 2) + f.near * 0.002 })).sort((a, b) => b.s - a.s); const pick = new Set(want.slice(0, 11).map((w) => w.f)); let n = 0; const PL = G.uPL.value, PC = G.uPLc.value;
    for (const f of l) { f.near = clamp(f.near + (pick.has(f) ? dt : -dt) * 2.2, 0, 1); } for (const w of want) { const f = w.f; if (f.near <= 0 || n >= PL.length - 1) continue; const fl = 0.86 + 0.10 * Math.sin(t * 9.1 + f.seed * 60) + 0.08 * Math.sin(t * 15.7 + f.seed * 91) + 0.06 * Math.sin(t * 23.3 + f.seed * 17), I = f.power * 7.5 * this.gain * G.uHearth.value * fl * f.near; PL[n].set(f.x + 0.04 * Math.sin(t * 7 + f.seed * 9), f.y + f.size * 0.55 + 0.12, f.z + 0.04 * Math.cos(t * 8.3 + f.seed * 5), f.r); PC[n].set(I, I * 0.42, I * 0.105, 0); n++; } this.base = n; G.uPLn.value = n;
    const A = this.a[0].array as Float32Array, B = this.a[1].array as Float32Array; let m = 0; const seen = l.filter((f) => { if (!f.live) return false; const dx = f.x - cx, dz = f.z - cz, d = Math.hypot(dx, dz); return d < (this.gain > 0.35 && f.kind !== 'lamp' && f.kind !== 'arrow' ? 1500 : 420) && (d < 6 || (dx * fx + dz * fz) / d > 0.1); }).sort((a, b) => (b.x - cx) ** 2 + (b.z - cz) ** 2 - (a.x - cx) ** 2 - (a.z - cz) ** 2); for (const f of seen.slice(-this.cap)) { const far = Math.hypot(f.x - cx, f.z - cz), least = far > 90 ? far * 0.0030 * Math.min(1, this.gain * 1.6) : 0, big = Math.max(f.size, least); /* a fire is seen from the other army's walls: never less than a point of light */ A.set([f.x, f.y, f.z, big], m * 4); B.set([Math.max(f.width, least * 0.7), f.seed, f.size > 1.5 ? 1.7 : 1, 1.04 - 0.70 * this.gain], m * 4); m++; } this.g.instanceCount = m; this.mesh.visible = m > 0; for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, m * 4); a.needsUpdate = true; }
    this.acc += dt; if (this.acc > 0.05) { const e = this.acc; this.acc = 0; for (const f of l) { if (!f.live || f.kind === 'lamp') continue; const d = Math.hypot(f.x - cx, f.z - cz); if (d > 240) continue; f.smoke -= e * (f.kind === 'torch' || f.kind === 'arrow' ? 2 : f.kind === 'house' || f.kind === 'pyre' ? 5 : 2.6) * (d > 90 ? 0.4 : 1); if (f.smoke < 0) { f.smoke += 1; const q = f.size; this.puffs.add(PUFF.smoke, f.x + (rnd.next() - 0.5) * f.width, f.y + q * 0.9, f.z + (rnd.next() - 0.5) * f.width, (rnd.next() - 0.5) * 0.3, 0.9 + q * 0.5, (rnd.next() - 0.5) * 0.3, 3.5 + 2.2 * q, 0.14 + q * 0.22, 0.6 + q * 1.25, 0.10, 0.095, 0.09, clamp(0.10 + q * 0.09, 0, 0.42)); } if (d < 45 && rnd.next() < e * (1.5 + f.size * 3)) this.puffs.add(PUFF.ember, f.x + (rnd.next() - 0.5) * f.width, f.y + f.size * 0.5, f.z + (rnd.next() - 0.5) * f.width, (rnd.next() - 0.5) * 0.9, 1.3 + rnd.next() * 1.6, (rnd.next() - 0.5) * 0.9, 1 + rnd.next() * 1.6, 0.010, 0.004, 14, 4.2, 0.6, 1); } } void this.bits;
  }
  private base = 0;
  /** A light that is not a fire: a flash of sparks, a hand-held lamp. */
  flash(x: number, y: number, z: number, r: number, cr: number, cg: number, cb: number) { const i = G.uPLn.value; if (i >= G.uPL.value.length) return; G.uPL.value[i].set(x, y, z, r); G.uPLc.value[i].set(cr, cg, cb, 0); G.uPLn.value = i + 1; }
  clear() { this.list.length = 0; }
}

/** A town on fire, as it is seen from a long way off or over the roofs: the smoke of streets, lit from under. */
export class Blaze {
  private g = quad(); private a: THREE.InstancedBufferAttribute[]; readonly mesh: THREE.Mesh; private k = 0;
  constructor(scene: THREE.Scene, depth: Uniforms) {
    this.a = [inst(this.g, 'aA', 40, 4), inst(this.g, 'aB', 40, 4)]; this.mesh = add(scene, this.g, layer(material({ name: 'blaze', transparent: true, depthWrite: false, depthTest: false, uniforms: lit({ ...depth, uFxRes: PUFF_RES }), vertex: `
in vec3 position; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; out vec2 vUv; flat out vec4 vB; out float vFar;
void main(){ vUv = position.xy; vB = aB; float y = position.y * .5 + .5; vec3 r = normalize(vec3(viewMatrix[0].x, 0., viewMatrix[2].x)); vec3 p = aA.xyz; if(aB.y > .5) p += r * position.x * aB.x + vec3(0, 1, 0) * position.y * aA.w; else p += r * position.x * aB.x * mix(.7, 1.8, y) + (vec3(uWind.x, 0., uWind.y) * (.16 + .30 * aB.z) + r * (aB.z - .5) * .22) * y * y * aA.w + vec3(0, 1, 0) * y * aA.w; vec4 v = viewMatrix * vec4(p, 1.); vFar = -v.z; gl_Position = projectionMatrix * v; }`, fragment: `
in vec2 vUv; flat in vec4 vB; in float vFar; out vec4 o; uniform sampler2D uDepth; uniform vec2 uNF, uFxRes;
void main(){ float dz = texelFetch(uDepth, ivec2(gl_FragCoord.xy * vec2(textureSize(uDepth, 0)) / uFxRes), 0).r, z = uNF.x * uNF.y / (uNF.y - dz * (uNF.y - uNF.x)) - vFar; float near = smoothstep(26., 70., vFar) * vB.w;
  if(vB.y > .5){ float r = length(vUv); float h = pow(sat(1. - r), 2.2) * near * smoothstep(-60., 60., z); o = vec4(vec3(1., .30, .06) * h * .34, 0.); return; }
  if(z <= 0.) discard; float y = vUv.y * .5 + .5, t = uTime * .06; vec2 q = vec2(vUv.x * 1.3 + vB.z * 13., y * 2.6 - t * 3.); float n = fbm(q * 1.4 + vec2(0., vB.z * 7.)), n2 = fbm(q * vec2(4.2, 3.4) + n * 1.8 + vec2(3., -t * 5.)), x = abs(vUv.x + (n - .5) * .9 * y); float b = (1. - smoothstep(.12, .95, x + (n2 - .5) * .7)) * smoothstep(1., .35, y) * smoothstep(0., .03, y); float a = sat(b * 1.25) * .86 * near * sat(z * .1);
  float under = exp(-y * 5.2) * (.35 + 1.3 * n2) + .22 * exp(-y * 2.0) * smoothstep(.45, .75, n2); vec3 c = vec3(.013, .013, .018) + vec3(1., .27, .045) * under * 1.5; float fl = smoothstep(.16, 0., y) * smoothstep(.40, .75, n2 + .25 * (1. - x)); c += vec3(1., .42, .07) * fl * 7.; o = vec4(c * a, a); }` })), 5); this.mesh.visible = false;
  }
  /** Streets at these places; `k` 0 puts it out. */
  set(at: [number, number, number][], k: number) {
    const A = this.a[0].array as Float32Array, B = this.a[1].array as Float32Array; let n = 0, x = 0, y = 0, z = 0; for (const p of at) { x += p[0] / at.length; y += p[1] / at.length; z += p[2] / at.length; }
    if (k > 0 && at.length) { A.set([x, y + 26, z, 105], 0); B.set([250, 1, 0, k], 0); n = 1; for (const [i, p] of at.entries()) { if (n >= 40) break; const s = (i * 0.618) % 1; A.set([p[0], p[1] - 1, p[2], 62 + s * 74], n * 4); B.set([13 + 20 * ((i * 0.37) % 1), 0, s, k], n * 4); n++; } }
    this.k = n ? k : 0; this.g.instanceCount = n; this.mesh.visible = n > 0; for (const a of this.a) a.needsUpdate = true; (G.uBlaze.value as THREE.Vector4).set(x, y, z, this.k * 1.1);
  }
}

/** What one army sees of the other at night: a thousand fires on the shore, and lamps behind the walls. Too far off to have flames; each is a point that flickers, and none is ever smaller than the eye can hold. */
export class Watchfires {
  private g = quad(); private a: THREE.InstancedBufferAttribute; readonly mesh: THREE.Mesh; private k = { value: 0 }; private set_ = false;
  constructor(scene: THREE.Scene, depth: Uniforms) {
    this.a = inst(this.g, 'aA', 900, 4); this.mesh = add(scene, this.g, layer(material({ name: 'watchfires', transparent: true, depthWrite: false, depthTest: false, uniforms: lit({ ...depth, uFxRes: PUFF_RES, uK: this.k }), vertex: `
in vec3 position; in vec4 aA; uniform mat4 viewMatrix, projectionMatrix; uniform vec2 uFxRes; uniform float uK; out vec2 vUv; out float vFar, vI; flat out float vLamp;
void main(){ vUv = position.xy; float s = fract(aA.w), lamp = step(1., aA.w); vLamp = lamp; vec4 v = viewMatrix * vec4(aA.xyz, 1.); vFar = -v.z; gl_Position = projectionMatrix * v; float px = max(lamp > .5 ? .8 : 1.15, projectionMatrix[1][1] * uFxRes.y * .5 * (lamp > .5 ? .35 : .95 + s * .5) / max(vFar, 1.)); gl_Position.xy += position.xy * px * 1.6 * 2. / uFxRes * gl_Position.w; if(v.z > -1.) gl_Position = vec4(2.); float t = uTime * (3. + 4. * s) + s * 90.; vI = uK * smoothstep(150., 260., vFar) * (lamp > .5 ? .55 : .75 + .16 * sin(t) + .12 * sin(t * 2.7 + 1.)) * (.45 + .9 * s); }`, fragment: `
in vec2 vUv; in float vFar, vI; flat in float vLamp; out vec4 o; uniform sampler2D uDepth; uniform vec2 uNF, uFxRes;
void main(){ float dz = texelFetch(uDepth, ivec2(gl_FragCoord.xy * vec2(textureSize(uDepth, 0)) / uFxRes), 0).r, z = uNF.x * uNF.y / (uNF.y - dz * (uNF.y - uNF.x)) - vFar; if(z <= -6.) discard; float r = dot(vUv, vUv); if(r > 1.) discard; float h = exp(-r * 3.6) - .02; o = vec4(mix(vec3(1., .36, .07), vec3(1., .56, .20), vLamp) * h * vI * .95, 0.); }` })), 5); this.mesh.visible = false;
  }
  /** `k` 0 by day, 1 in the dead of night. */
  light(k: number, y: (x: number, z: number) => number) {
    this.k.value = k; this.mesh.visible = k > 0; if (this.set_ || !k) return; this.set_ = true; const A = this.a.array as Float32Array; let n = 0, s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 250; i++) { const z = (r() - 0.5) * 650, e = Math.abs(z) / 325, x = -238 - r() * (165 - 40 * e * e); A.set([x, y(x, z) + 0.7, z, r() * 0.98], n++ * 4); }
    for (let i = 0; i < 170; i++) { const a = r() * 6.283, q = Math.sqrt(r()), x = 470 + Math.cos(a) * q * 150, z = Math.sin(a) * q * 165; A.set([x, y(x, z) + 2.4 + r() * 4, z, 1 + r() * 0.98], n++ * 4); }
    this.g.instanceCount = n; this.a.needsUpdate = true;
  }
}

/** The path of a fast blade, for the blink of an eye. */
export class Trails {
  private readonly N = 26; private readonly M = 22; private g = new THREE.BufferGeometry(); private p: Float32Array; private c: Float32Array; readonly mesh: THREE.Mesh; private rows = new Map<number, { q: number[][]; t: number }>();
  constructor(scene: THREE.Scene) { const V = this.M * this.N * 2, ix: number[] = []; this.p = new Float32Array(V * 3); this.c = new Float32Array(V * 4); for (let m = 0; m < this.M; m++) for (let i = 0; i < this.N - 1; i++) { const a = (m * this.N + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.g.setIndex(ix); this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); const mat = material({ name: 'trails', transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: lit(), vertex: `in vec3 position; in vec4 aC; uniform mat4 viewMatrix, projectionMatrix; out vec4 vC; out vec3 vP; void main(){ vC = aC; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragment: `${GLSL_LIGHT}\nin vec4 vC; in vec3 vP; out vec4 o; void main(){ vec3 R = reflect(normalize(vP - uCam), vec3(0, 1, 0)); vec3 c = envSpec(R, .7) * .42 + uSunCol * .02; o = vec4(c * vC.rgb, vC.a); }` }); mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.SrcAlphaFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = THREE.ZeroFactor; mat.blendDstAlpha = THREE.OneFactor; this.mesh = add(scene, this.g, mat, 3); }
  /** base and tip of the blade now; `k` how visible */
  feed(id: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, k: number, r = 0.8, g = 0.78, b = 0.72) { let e = this.rows.get(id); if (!e) { if (this.rows.size >= this.M) return; this.rows.set(id, (e = { q: [], t: 0 })); } e.t = 0.10; e.q.unshift([ax, ay, az, bx, by, bz, k, r, g, b, G.uTime.value]); if (e.q.length > this.N) e.q.pop(); }
  update(dt: number) { let m = 0; this.c.fill(0); for (const [id, e] of this.rows) { e.t -= dt; if (e.t <= 0) { this.rows.delete(id); continue; } if (m >= this.M) break; for (let i = 0; i < this.N; i++) { const s = e.q[Math.min(i, e.q.length - 1)], o = (m * this.N + i) * 2, f = i >= e.q.length ? 0 : sat(1 - (G.uTime.value - s[10]) / 0.095) ** 1.6 * s[6] * sat(e.t / 0.08); this.p.set(s.slice(0, 6), o * 3); this.c.set([s[7], s[8], s[9], 0], o * 4); this.c.set([s[7], s[8], s[9], f], o * 4 + 4); } m++; } this.mesh.visible = m > 0; this.g.setDrawRange(0, m * (this.N - 1) * 6); if (m) { this.g.attributes.position.needsUpdate = true; this.g.attributes.aC.needsUpdate = true; } }
}

/** Rain in a box that travels with the eye. */
export class Rain { readonly mesh: THREE.Mesh; private k = { value: 0 }; constructor(scene: THREE.Scene, n = 9000) { const g = quad(), a = inst(g, 'aA', n, 4); for (let i = 0; i < n * 4; i++) (a.array as Float32Array)[i] = Math.random(); g.instanceCount = n; const m = material({ name: 'rain', side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: lit({ uK: this.k }), vertex: `#define IN_VERTEX\n${GLSL_LIGHT}\nin vec3 position; in vec4 aA; uniform mat4 viewMatrix, projectionMatrix; uniform float uK; out vec2 vUv; out vec3 vC; void main(){ float ly = floor(aA.w * 3.), gust = .75 + .35 * sin(uTime * .37 + ly) * sin(uTime * .23 + 1.7); vec3 B = ly < 1. ? vec3(12, 9, 12) : ly < 2. ? vec3(21, 12, 21) : vec3(44, 20, 44), v = vec3(uWind.x * uWind.w * 2.5, -10.5, uWind.y * uWind.w * 2.5 + 1.1 * (ly - 1.)); vec3 p = aA.xyz * B + vec3(uBlow.x * 2.5, -10.5 * uTime, uBlow.y * 2.5 + 1.1 * (ly - 1.) * uTime) * (.9 + .2 * fract(aA.w * 3.)) + vec3(uWind.x, 0., uWind.y) * uWind.w * 3. * sin(uTime * .37 + ly) * .35; p = mod(p - uCam, B) - B * .5; p += uCam; vec3 a = p - v * (ly < 1. ? .030 : ly < 2. ? .044 : .085), d = normalize(v), s = normalize(cross(d, p - uCam)); vec3 q = mix(a, p, position.y * .5 + .5) + s * position.x * .0042 * (1. + length(p - uCam) * .20); vUv = position.xy; vC = irradiance(vec3(0, 1, 0)) * .42 + uSunCol * .02; for(int i = 0; i < uPLn; i++){ vec3 e = uPL[i].xyz - p; float l2 = dot(e, e); if(l2 < uPL[i].w * uPL[i].w) vC += uPLc[i].rgb / (l2 + 1.) * .12; } vC *= (ly > 1. ? .55 : 1.) * smoothstep(.0, .9, .35 + vnoise(p.xz * .11 + vec2(uTime * 1.3, 0.))) * gust; gl_Position = fract(aA.w * 3. + .37) < uK ? projectionMatrix * viewMatrix * vec4(q, 1.) : vec4(9, 9, 9, 1); }`, fragment: `in vec2 vUv; in vec3 vC; out vec4 o; void main(){ o = vec4(vC * 3.4, .52 * (1. - abs(vUv.x)) * smoothstep(-1., -.2, vUv.y) * smoothstep(1., .7, vUv.y)); }` }); m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; this.mesh = add(scene, g, m, 4); this.mesh.visible = false; } set(k: number) { this.k.value = k; this.mesh.visible = k > 0.01; } }

/** Chaff off the plain, ash from whatever is burning, sparks: the air of the day, close to the eye. Three boxes that travel with it. */
export class Motes {
  readonly mesh: THREE.Mesh; private k = { value: new THREE.Vector3() };
  constructor(scene: THREE.Scene, n: number) {
    const g = quad(), a = inst(g, 'aA', n, 4); for (let i = 0; i < n * 4; i++) (a.array as Float32Array)[i] = rnd.next(); g.instanceCount = n;
    const m = material({ name: 'motes', side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: lit({ uK: this.k }), vertex: `#define IN_VERTEX
${GLSL_LIGHT}
in vec3 position; in vec4 aA; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uK; out vec2 vUv; out vec4 vC; flat out float vT;
void main(){
  float id = fract(aA.w * 97.), pick = fract(aA.w * 13.7) * max(1., uK.x + uK.y + uK.z); vT = pick < uK.x ? 0. : pick < uK.x + uK.y ? 1. : pick < uK.x + uK.y + uK.z ? 2. : 3.; vC = vec4(0); vUv = position.xy; if(vT > 2.5){ gl_Position = vec4(9, 9, 9, 1); return; }
  float far = step(.45, id); vec3 B = mix(vec3(9, 5, 9), vec3(30, 11, 30), far); float up = vT < .5 ? .10 * sin(aA.w * 50.) : vT < 1.5 ? -.38 : .55 + .5 * id, sp = vT < .5 ? 1.5 : vT < 1.5 ? .9 : 1.3;
  vec3 p = aA.xyz * B + vec3(uBlow.x * sp, up * uTime, uBlow.y * sp) * (.8 + .4 * id) + vec3(sin(uTime * .9 + aA.x * 30.), .5 * sin(uTime * 1.3 + aA.y * 40.), cos(uTime * .7 + aA.z * 35.)) * .28; p = mod(p - uCam, B) - B * .5; vec3 e = abs(p) / (B * .5); float rim = smoothstep(1., .75, max(e.x, max(e.y, e.z))); p += uCam; float d = length(p - uCam);
  float size = (vT < .5 ? .0030 + .0055 * id * id : vT < 1.5 ? .0070 + .0120 * id : .0035 + .0045 * id) * (1. + d * .03), spin = uTime * (1.5 + 3. * id) + aA.w * 90.; float px = d * .0011; float thin = min(1., size / px); size = max(size, px);
  vec3 R = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), U = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y); float c = cos(spin), s = sin(spin); vec2 q = position.xy; if(vT < 1.5) q.x *= .35 + .65 * abs(sin(spin * 1.7)); q = mat2(c, s, -s, c) * q; vec3 P = p + (R * q.x + U * q.y) * size;
  float mu = max(dot((p - uCam) / max(d, .01), uSunDir), 0.); vec3 L = irradiance(vec3(0, 1, 0)) * .32 + uSunCol * shadowAt(p, vec3(0, 1, 0)) * (vT < .5 ? .22 + 1.5 * pow(mu, 5.) : .16); vec3 alb = vT < .5 ? vec3(.62, .52, .36) : mix(vec3(.05), vec3(.38, .37, .36), id); vC = vT > 1.5 ? vec4(vec3(5., 1.15, .16) * (.5 + .5 * sin(uTime * (6. + 9. * id) + id * 40.)), 1.) : vec4(alb * L, vT < .5 ? .62 : .9); vC.a *= rim * thin * smoothstep(.35, 1.1, d); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
}`, fragment: `in vec2 vUv; in vec4 vC; flat in float vT; out vec4 o; void main(){ float r = length(vUv); float a = vT > .5 && vT < 1.5 ? smoothstep(1., .55, r + .42 * (vnoise(vUv * 2.3 + vC.rg * 40.) - .3)) * .8 : smoothstep(1., .35, r); if(a * vC.a < .01) discard; o = vec4(vC.rgb, a * vC.a); }` });
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; this.mesh = add(scene, g, m, 4); this.mesh.visible = false;
  }
  set(chaff: number, ash: number, ember: number) { this.k.value.set(chaff * 0.6, ash, ember * 0.45); this.mesh.visible = chaff + ash + ember > 0.02; }
}

/** Something large on fire a long way off. */
export interface Plume { x: number; y: number; z: number; /** how high it stands, m */ h: number; /** how wide it is at the foot, m */ w: number; /** 0 a haze .. 1 as thick as wool */ k: number; /** 0 pitch and thatch .. 1 green wood */ pale?: number; /** fire at the foot of it */ lit?: number }
/** Columns of smoke that stand over a war for days and lean with the wind. Each is one ribbon that always turns its flat to the eye. */
export class Plumes {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private a: THREE.InstancedBufferAttribute[]; readonly cap = 14; list: Plume[] = [];
  constructor(scene: THREE.Scene, depth: Uniforms) {
    const N = 28, P: number[] = [], I: number[] = []; for (let i = 0; i <= N; i++) { P.push(-1, i / N, 0, 1, i / N, 0); if (i < N) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); } this.g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.g.setIndex(I); this.g.instanceCount = 0; this.a = [inst(this.g, 'aA', this.cap, 4), inst(this.g, 'aB', this.cap, 4)];
    this.mesh = add(scene, this.g, layer(material({ name: 'plumes', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, uniforms: lit({ ...depth, uFxRes: PUFF_RES }), vertex: `
in vec3 position; in vec4 aA, aB; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uSunDir; out vec2 vUv; out vec3 vV, vP; out float vWide; flat out vec4 vB; flat out float vH; out vec3 vL;
vec3 mid(float t){ float H = aA.w, lean = .16 + .30 * uWind.w; float s = aB.y * 40.; return aA.xyz + vec3(0., H * t * (1. - .30 * t * min(lean, 1.4) * .7), 0.) + vec3(uWind.x, 0., uWind.y) * H * lean * pow(t, 1.7) + vec3(sin(t * 5. + s - uTime * .05), 0., cos(t * 4.1 + s * 1.7 - uTime * .04)) * H * .035 * t; }
void main(){ float t = position.y; vec3 c = mid(t), ax = normalize(mid(t + .02) - mid(t - .02 * step(.02, t))), V = normalize(c - uCam), R = normalize(cross(ax, V)); float wide = aB.x * (.75 + 1.1 * t + aA.w / aB.x * .24 * pow(t, .85)); vec3 p = c + R * position.x * wide; vUv = position.xy; vWide = wide; vB = aB; vH = aA.w; vP = p; vL = vec3(dot(uSunDir, R), dot(uSunDir, ax), dot(uSunDir, V)); vec4 v = viewMatrix * vec4(p, 1.); vV = v.xyz; gl_Position = projectionMatrix * v; }`, fragment: `
${GLSL_LIGHT}
in vec2 vUv; in vec3 vV, vP, vL; in float vWide; flat in vec4 vB; flat in float vH; out vec4 o; uniform sampler2D uDepth; uniform vec2 uNF, uFxRes;
float body(vec2 q, float t){ float n = fbm(q), m = fbm(q * 2.9 + n * 1.7 + vec2(3.7, -uTime * .035)); return n * .66 + m * .40; }
void main(){ float dz = texelFetch(uDepth, ivec2(gl_FragCoord.xy * vec2(textureSize(uDepth, 0)) / uFxRes), 0).r, z = uNF.x * uNF.y / (uNF.y - dz * (uNF.y - uNF.x)) + vV.z; if(z <= 0.) discard;
  float t = vUv.y, S = 1. / (vB.x * 1.5), k = floor(vB.w), pale = fract(vB.w) * 1.25; vec2 q = vec2(vUv.x * vWide, t * vH) * S / (1. + 1.7 * t) + vec2(vB.y * 53., -uTime * .11 + vB.y * 17.); float n = body(q, t), x = abs(vUv.x), e = 1. - x * x * (1. + .3 * t); float d = e * 1.05 + (n - .52) * mix(1.1, 2.1, sqrt(t)) - .22 - .26 * t; float a = smoothstep(0., .30 + .34 * t, d) * vB.z * mix(1.15, 1., t) * (1. - smoothstep(.40, 1., t)) * smoothstep(1., .90, x) * smoothstep(0., .25 * vB.x, z + .02 * vB.x) * smoothstep(0., .015, t); if(a < .004) discard;
  vec2 l2 = normalize(vL.xy + 1e-4); float n2 = body(q - l2 * .34 * vec2(1., 1.), t); float lit = sat(.42 + (n - n2) * 2.6 + .42 * vUv.x * vL.x + .16 * vL.y); float thru = pow(max(vL.z, 0.), 6.) * (1. - a) * 1.6;
  vec3 alb = mix(vec3(.040, .036, .036), vec3(.36, .34, .32), pale) * (1. + .9 * t), c = alb * (irradiance(vec3(0, 1, 0)) * .55 + uSunCol * cloudAt(vP) * (lit * lit * .62 + thru) / PI * 1.3); c += vec3(1., .22, .03) * k * .045 * exp(-t * vH / (vB.x * .9)) * n * n * 2. * (.8 + .2 * sin(uTime * 3. + vB.y * 9.)); o = vec4(applyFog(c, vP) * a, a); }` })), 1); this.mesh.visible = false;
  }
  set(l: Plume[]) { this.list = l = l.slice(0, this.cap); l.forEach((p, i) => { (this.a[0].array as Float32Array).set([p.x, p.y, p.z, p.h], i * 4); (this.a[1].array as Float32Array).set([p.w, (i * 0.377 + 0.13) % 1, p.k, Math.round((p.lit ?? 0) * 8) + clamp(p.pale ?? 0, 0, 1) * 0.79], i * 4); }); for (const a of this.a) a.needsUpdate = true; this.g.instanceCount = l.length; this.mesh.visible = l.length > 0; }
}
