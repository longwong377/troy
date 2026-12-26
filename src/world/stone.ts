// The material of everything that was built: one shader, a stack of baked textures, wind, wet, dust and age.
import * as THREE from 'three';
import { GLSL_LIGHT, lit, material } from '../render/globals.ts';
import { Shadows } from '../render/shadows.ts';
import type { View } from '../render/view.ts';
import { FLAG, type Chunk } from './builder.ts';
import { LAYERS } from './layout.ts';

/** Average colours, used until the real textures are baked. */
const FLAT: Record<keyof typeof LAYERS, [number, number, number]> = { ashlar: [0.52, 0.45, 0.34], rubble: [0.42, 0.36, 0.28], mudbrick: [0.36, 0.25, 0.16], plaster: [0.62, 0.55, 0.44], plank: [0.25, 0.17, 0.1], timber: [0.2, 0.13, 0.08], dirt: [0.3, 0.22, 0.14], sand: [0.46, 0.37, 0.25], drygrass: [0.36, 0.31, 0.16], rock: [0.38, 0.35, 0.31], paving: [0.42, 0.37, 0.3], thatch: [0.36, 0.28, 0.15], canvas: [0.55, 0.48, 0.36], terracotta: [0.42, 0.18, 0.09], marble: [0.66, 0.62, 0.55], bronze: [0.6, 0.42, 0.22], shingle: [0.36, 0.33, 0.29], mud: [0.16, 0.11, 0.07], roofclay: [0.48, 0.38, 0.27], fresco: [0.5, 0.3, 0.2], hide: [0.34, 0.22, 0.13], charred: [0.03, 0.028, 0.026], wicker: [0.36, 0.25, 0.12], net: [0.25, 0.2, 0.13], bark: [0.17, 0.13, 0.1], logs: [0.17, 0.13, 0.1], leaves: [0.12, 0.15, 0.07], cobble: [0.34, 0.31, 0.27], tar: [0.025, 0.022, 0.02] };
export const NLAYER = Object.keys(LAYERS).length;
function flat(f: (k: keyof typeof LAYERS) => number[]) { const d = new Uint8Array(NLAYER * 4); for (const k of Object.keys(LAYERS) as (keyof typeof LAYERS)[]) d.set(f(k).map((v) => Math.round(v * 255)), LAYERS[k][0] * 4); const t = new THREE.DataArrayTexture(d, 1, 1, NLAYER); t.needsUpdate = true; return t; }
/**
 * Shared by the terrain, the city, ships and props.
 * uAlb: rgb = sqrt(linear albedo), a = height (or opacity for leaves, net). uNrm: rg = tangent normal * .5 + .5, b = roughness, a = occlusion.
 */
export const TEX = { uAlb: { value: flat((k) => [...FLAT[k].map(Math.sqrt), 0.5]) as THREE.Texture }, uNrm: { value: flat(() => [0.5, 0.5, 0.85, 1]) as THREE.Texture }, uSize: { value: Object.values(LAYERS).map((l) => 1 / l[1]) } };

const VERT = /* glsl */ `
in vec3 position; in vec4 normal; in vec2 uv; in uvec4 mat; in vec4 tint;
uniform mat4 projectionMatrix, viewMatrix, modelMatrix;
out vec3 vP, vN; out vec2 vUv; out vec4 vT; flat out ivec2 vM;
#ifdef CASTER
uniform float uShadowPx;
#endif
void main(){
  vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal.xyz; int fl = int(mat.y);
  if((fl & ${FLAG.cloth | FLAG.foliage}) != 0){ float k = float(mat.z) / 255.; vec3 wd = windAt(w.xyz); float ph = dot(w.xyz, vec3(1.7, .9, 1.3));
    w.xyz += k * (wd * .22 + normalize(vN + 1e-4) * (sin(uTime * 5.3 + ph) * .5 + sin(uTime * 8.1 + ph * 1.7) * .5) * length(wd) * ((fl & ${FLAG.cloth}) != 0 ? .06 : .03)); }
  #ifdef CASTER
  w.xyz += normalize(vN + 1e-5) * min(.05, uShadowPx * 2.2 / projectionMatrix[0][0]); /* a pole no wider than a grain of the shadow still has one */
  #endif
  vP = w.xyz; vUv = uv; vT = tint; vM = ivec2(mat.xy); gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
in vec3 vP, vN; in vec2 vUv; in vec4 vT; flat in ivec2 vM; layout(location=0) out vec4 o; uniform vec4 uClear;
uniform sampler2DArray uAlb, uNrm; uniform float uSize[${NLAYER}];
${GLSL_LIGHT}
void main(){
  int fl = vM.y; vec2 uv = vUv * uSize[vM.x]; vec4 a = texture(uAlb, vec3(uv, float(vM.x))), q = texture(uNrm, vec3(uv, float(vM.x)));
  if(vM.x == ${LAYERS.plaster[0]}){ // no two walls came by the same scars: the sheet is laid down again somewhere else every few metres, and the seams follow a noise
    vec2 dx = dFdx(uv), dy = dFdy(uv); float l = (vnoise(vP.xz * .43 + vP.y * .37) * .7 + vnoise(vP.zx * 1.3 + vP.y * 1.1) * .3) * 9., k = floor(l), f = smoothstep(.38, .62, fract(l)); vec2 oa = vec2(hash12(vec2(k, 3.1)), hash12(vec2(k, 7.7))), ob = vec2(hash12(vec2(k + 1., 3.1)), hash12(vec2(k + 1., 7.7))); float L = float(vM.x);
    a = mix(textureGrad(uAlb, vec3(uv + oa, L), dx, dy), textureGrad(uAlb, vec3(uv + ob, L), dx, dy), f); q = mix(textureGrad(uNrm, vec3(uv + oa, L), dx, dy), textureGrad(uNrm, vec3(uv + ob, L), dx, dy), f); }
  else if(vM.x == ${LAYERS.rubble[0]} || vM.x == ${LAYERS.ashlar[0]} || vM.x == ${LAYERS.paving[0]}){ // masonry too, but a stone is never faded into another: where two layings meet, whichever stands further out of the wall covers the other. Squared courses only slide along their beds
    vec2 dx = dFdx(uv), dy = dFdy(uv); bool sq = vM.x == ${LAYERS.ashlar[0]}; float l = (vnoise(vP.xz * .31 + vP.y * .29) * .72 + vnoise(vP.zx * .9 + vP.y * .8) * .28) * 7., k = floor(l), L = float(vM.x); vec2 oa = vec2(hash12(vec2(k, 13.1)), sq ? 0. : hash12(vec2(k, 17.7))), ob = vec2(hash12(vec2(k + 1., 13.1)), sq ? 0. : hash12(vec2(k + 1., 17.7)));
    vec4 a1 = textureGrad(uAlb, vec3(uv + oa, L), dx, dy), a2 = textureGrad(uAlb, vec3(uv + ob, L), dx, dy); float f = smoothstep(-.06, .06, (a2.a - a1.a) * .5 + (fract(l) - .5) * 1.6);
    a = mix(a1, a2, f); q = mix(textureGrad(uNrm, vec3(uv + oa, L), dx, dy), textureGrad(uNrm, vec3(uv + ob, L), dx, dy), f); }
  float coat = 0., lip = 0.; if(vM.x == ${LAYERS.rubble[0]} && vP.x > 300. && abs(vN.y) < .35){ // these walls were all plastered once. What nine years have left of it clings in sheets, thickest up under the eaves, and has gone first at the foot
    float h1 = vnoise3(vP * vec3(.46, .62, .46) + 5.) * .60 + vnoise3(vP * 1.9) * .22 + vnoise3(vP * 6.7) * .11 + vnoise3(vP * 23.) * .07, e = h1 - .56 + .24 * smoothstep(.55, .98, vT.a); coat = smoothstep(-.006, .006, e); lip = smoothstep(.016, .0, abs(e + .006)) * .7;
    if(coat > 0.){ vec2 pu = vUv * uSize[${LAYERS.plaster[0]}]; vec4 pa = texture(uAlb, vec3(pu, ${LAYERS.plaster[0]}.)), pq = texture(uNrm, vec3(pu, ${LAYERS.plaster[0]}.)); float who = vnoise(vP.xz * .085); pa.rgb *= sqrt(who < .38 ? vec3(1.02, .84, .62) : who < .62 ? vec3(1.02, .97, .88) : vec3(1.04, .82, .70)); a = mix(a, pa, coat); q = mix(q, pq, coat); } }
  if(vM.x == ${LAYERS.plaster[0]} && vP.x > 300. && abs(vN.y) < .35){ // the upper floors are brick under their paint, and here and there the coat has let go of it, paint and all
    float g = vnoise3(vP * vec3(.52, .74, .52) + 11.) * .56 + vnoise3(vP * 2.1 + 4.) * .24 + vnoise3(vP * 7.3) * .13 + vnoise3(vP * 23.) * .07, gone = smoothstep(.694, .702, g); lip = smoothstep(.020, 0., abs(g - .698)) * .8;
    if(gone > 0.){ vec2 pu = vUv * uSize[${LAYERS.mudbrick[0]}]; vec4 pa = texture(uAlb, vec3(pu, ${LAYERS.mudbrick[0]}.)); a.rgb = mix(a.rgb, pa.rgb * 1.04, gone); q = mix(q, texture(uNrm, vec3(pu, ${LAYERS.mudbrick[0]}.)), gone); coat = 1. - gone; } }
  if(vM.x == ${LAYERS.fresco[0]}){ // where the painting has come away from the wall: anywhere, but never in the same place twice
    float g = vnoise3(vP * .66 + 3.) * .54 + vnoise3(vP * 2.4) * .26 + vnoise3(vP * 8.1) * .13 + vnoise3(vP * 24.) * .07, gone = smoothstep(.742, .750, g); lip = smoothstep(.022, 0., abs(g - .746)) * .8;
    if(gone > 0.){ vec2 pu = vUv * uSize[${LAYERS.plaster[0]}] * 1.3; a.rgb = mix(a.rgb, texture(uAlb, vec3(pu, ${LAYERS.plaster[0]}.)).rgb * sqrt(vec3(.80, .66, .50)), gone); q = mix(q, texture(uNrm, vec3(pu, ${LAYERS.plaster[0]}.)), gone); coat = 1. - gone; } }
  if((fl & ${FLAG.foliage}) != 0 && a.a < .42) discard;
  if(uClear.w > 0.){ vec3 e = uClear.xyz - uCam, d = vP - uCam; float L = length(e), z = dot(d, e) / L; if(z < L - .85 && z > -.5 && vP.y > uClear.y - .75 && smoothstep(1.15, .75, length(d - e * (z / L)) / (.55 + .22 * z)) * uClear.w > ign(gl_FragCoord.xy + uSpin.y)) discard; }
  vec3 V = normalize(uCam - vP), N0 = normalize(vN); if(dot(N0, V) < 0. && (fl & ${FLAG.cloth | FLAG.foliage}) != 0) N0 = -N0;
  vec3 nt = vec3(q.xy * 2. - 1., 0.); nt.z = sqrt(max(.05, 1. - dot(nt.xy, nt.xy))); vec3 N = normalize(cotangent(N0, vP, uv) * nt);
  float dist = length(uCam - vP); Surf s = newSurf(vP, N, V);
  // age: broad blotches, streaks under edges, dust gathered low
  float m = vnoise(vP.xz * .23 + vP.y * .31) * .6 + vnoise(vP.xz * 1.1 + vP.y * 1.7) * .4;
  float streak = abs(N0.y) < .4 ? vnoise(vec2(dot(vP.xz, vec2(N0.z, -N0.x)) * 2.3, vP.y * .22)) : .5;
  s.albedo = a.rgb * a.rgb * vT.rgb * 2. * (.80 + .40 * m) * mix(1., .72 + .56 * streak, .55);
  s.albedo = mix(s.albedo, vec3(.36, .28, .19) * (.6 + .5 * m), (1. - vT.a) * .5 * sat(1. - abs(N0.y)));
  s.albedo *= 1. - .45 * lip * (1. - coat); s.rough = q.b; s.ao = q.a * vT.a * (1. - .35 * lip * (1. - coat));
  if((vM.x == ${LAYERS.paving[0]} || vM.x == ${LAYERS.cobble[0]}) && N0.y > .7 && dist < 160.){ // a street people have used for three hundred years: sand trodden into every join, drifts of it where feet don't go, the stones rubbed pale between, slops thrown out of doors, chaff
    vec2 p = vP.xz; float s0 = vnoise(p * .17 + 9.), s1 = vnoise(p * .71 + 23.), s2 = vnoise(p * 2.9), s3 = vnoise(p * 23.), drift = s0 * .50 + s1 * .32 + s2 * .18, lie = smoothstep(.46, .72, drift), lvl = mix(.36, .74, lie) + (s3 - .5) * .10, cob = float(vM.x == ${LAYERS.cobble[0]}); lvl -= .06 * cob;
    vec3 dust_ = mix(vec3(.50, .40, .265), vec3(.35, .275, .19), s1) * (.80 + .22 * s3 + .16 * vnoise(p * 90.)); float full = smoothstep(lvl + .09, lvl - .07, a.a) * .94;
    s.albedo *= mix(vec3(1.26, 1.15, .98), vec3(.94, .84, .73), s1) * (1. + .20 * smoothstep(.5, .8, a.a) * (1. - lie)); s.albedo = mix(s.albedo, dust_, max(full, .28 * lie)); s.ao = mix(s.ao, max(s.ao, .9 * vT.a), full); s.rough = mix(s.rough, .95, full); s.N = normalize(mix(s.N, N0, .75 * full));
    float slop = smoothstep(.62, .74, vnoise(p * .43 + 61.) * .74 + s2 * .26); s.albedo *= 1. - .36 * slop; s.rough = mix(s.rough, .5, slop * .7 * (1. - full));
    float chaff = smoothstep(.50, .70, vnoise(p * .39 + 87.) * .7 + s2 * .3) * smoothstep(18., 7., dist); if(chaff > .02){ float w = 0.; for(int i = 0; i < 4; i++){ vec2 g = p * (5.5 + float(i) * 1.3) + float(i) * 13.7, k = floor(g), f = fract(g) - .5; float h = hash12(k + float(i) * 17.), an = h * 40., l = .20 + .22 * fract(h * 57.); vec2 r = vec2(dot(f, vec2(cos(an), sin(an))), dot(f, vec2(-sin(an), cos(an)))); r.y += r.x * r.x * (fract(h * 91.) - .5); w = max(w, step(.72 - .40 * chaff, fract(h * 23.)) * smoothstep(.022, .008, abs(r.y)) * smoothstep(l, l - .04, abs(r.x)) * (.6 + .4 * fract(h * 131.))); } s.albedo = mix(s.albedo, vec3(.52, .42, .22), w * chaff * .85); } }
  if(vM.x == ${LAYERS.bronze[0]}){ s.metal = 1.; }
  if((fl & ${FLAG.cloth | FLAG.foliage}) != 0){ // light through cloth and leaves
    float back = sat(-dot(N0, uSunDir)); s.emissive += s.albedo * s.albedo * 1.6 * uSunCol * back * shadowAt(vP, -N0) / PI; }
  float wet = max(uWet * sat(N0.y * .6 + .4), smoothstep(.9, .15, vP.y) * step(vP.x, -300.)); if((fl & ${FLAG.wet}) != 0) wet = 1.;
  s.albedo *= mix(1., .55, wet); s.rough = mix(s.rough, .20, wet * mix(.70, .92, smoothstep(.7, .95, N0.y)));
  if((fl & ${FLAG.wet}) != 0 && vM.x == ${LAYERS.tar[0]} && N0.y > .95){ // standing water: a dark bottom, a skin the air moves, and a little dust and straw blown to the edges
    vec2 w0 = vP.xz * 9., t0 = vec2(uTime * .35, uTime * -.27); float e_ = .15, h0 = vnoise(w0 + t0) + .5 * vnoise(w0 * 2.3 - t0 * 1.7), hx = vnoise(w0 + vec2(e_, 0.) + t0) + .5 * vnoise((w0 + vec2(e_, 0.)) * 2.3 - t0 * 1.7), hz = vnoise(w0 + vec2(0., e_) + t0) + .5 * vnoise((w0 + vec2(0., e_)) * 2.3 - t0 * 1.7);
    float calm = smoothstep(14., 2., dist); s.N = normalize(vec3((h0 - hx) * .34 * calm, 1., (h0 - hz) * .34 * calm)); float scum = smoothstep(.62, .80, vnoise(vP.xz * 5.) * .6 + vnoise(vP.xz * 31.) * .4);
    s.albedo = mix(vec3(.018, .026, .022) + .02 * m, vec3(.20, .17, .10), scum * .55); s.rough = mix(.06, .55, scum); s.f0 = .03; s.ao = 1.; }
  if((fl & ${FLAG.glow}) != 0) s.emissive += vT.rgb * vT.rgb * 26. * (.75 + .25 * sin(uTime * 11. + vP.x * 9.) * sin(uTime * 7.3 + vP.z * 5.));
  o = vec4(applyFog(shade(s, shadowAt(vP, N0)), vP), 0.);
}`;
let mats: { main: THREE.Material; cloth: THREE.Material; cast: THREE.Material } | null = null;
export function worldMaterials() {
  if (mats) return mats; const u = lit(TEX as never);
  const cast = material({ vertex: VERT, fragment: `in vec2 vUv; flat in ivec2 vM; uniform sampler2DArray uAlb; uniform float uSize[${NLAYER}]; layout(location=0) out vec4 o; void main(){ if((vM.y & ${FLAG.foliage}) != 0 && texture(uAlb, vec3(vUv * uSize[vM.x], float(vM.x))).a < .42) discard; o = vec4(1); }`, uniforms: u, side: THREE.DoubleSide, polygonOffset: 2, name: 'world-shadow', defines: { CASTER: 1 } });
  return (mats = { main: material({ vertex: VERT, fragment: FRAG, uniforms: u, name: 'world', side: THREE.DoubleSide }), cloth: material({ vertex: VERT, fragment: FRAG, uniforms: u, side: THREE.DoubleSide, name: 'world-cloth' }), cast });
}

/** Puts chunks on screen and hides small things that are far away. */
export class Stage {
  private far = [Infinity, 190, 70]; private list: { m: THREE.Mesh; s: THREE.Mesh; c: Chunk; r: number }[] = []; private view: View;
  constructor(view: View) { this.view = view; if (view.q.tier === 0) this.far = [Infinity, 130, 44]; }
  add(chunks: Chunk[]) {
    const M = worldMaterials(); for (const c of chunks) { const m = new THREE.Mesh(c.geo, M.main), s = new THREE.Mesh(c.geo, M.cast); const low = this.view.q.tier === 0; if (c.lod === 1) Shadows.only(s, ...(low ? [0, 1] : [0, 1, 2])); if (c.lod === 2) Shadows.only(s, ...(low ? [] : [0, 1])); m.matrixAutoUpdate = s.matrixAutoUpdate = false; this.view.scene.add(m); this.view.shadows.casters.add(s); this.list.push({ m, s, c, r: c.geo.boundingSphere!.radius }); }
  }
  get tris() { return this.list.reduce((n, l) => n + l.c.tris, 0); }
  update(x: number, z: number, k = 1) { for (const l of this.list) if (l.c.lod) { const b = l.c.geo.boundingSphere!.center, v = Math.hypot(b.x - x, b.z - z) - l.r < this.far[l.c.lod] * k; l.m.visible = l.s.visible = v; } }
  clear() { for (const l of this.list) { l.m.removeFromParent(); l.s.removeFromParent(); l.c.geo.dispose(); } this.list = []; }
}
