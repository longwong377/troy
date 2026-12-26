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
/** How much a horse has sweated: a uniform for the ones that run, next to nothing for the ones that stand. */
const SWEAT = '#ifdef BEAST\nuniform float uSweat;\n#define SWEAT uSweat\n#else\n#define SWEAT .22\n#endif\n';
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
#ifdef BEAST
in uvec4 bone; in vec4 wgt; uniform vec4 uBone[BEAST]; uniform vec4 uStream; /* where the wind of its own going blows its hair, and how fast that beats */
#endif
void main(){
  #ifdef BEAST
  vec4 b0 = vec4(0), b1 = vec4(0), b2 = vec4(0); for(int i = 0; i < 4; i++){ int k = int(bone[i]) * 3; b0 += uBone[k] * wgt[i]; b1 += uBone[k + 1] * wgt[i]; b2 += uBone[k + 2] * wgt[i]; }
  vec4 p0 = vec4(position, 1.), w = modelMatrix * vec4(dot(b0, p0), dot(b1, p0), dot(b2, p0), 1.); vN = mat3(modelMatrix) * vec3(dot(b0.xyz, normal.xyz), dot(b1.xyz, normal.xyz), dot(b2.xyz, normal.xyz)); int fl = int(mat.y);
  if((fl & ${FLAG.hair}) != 0){ float k = float(mat.z) / 255.; w.xyz += k * uStream.xyz * (1. + .35 * sin(uTime * uStream.w - k * 7. + uv.x * 1.3)); w.y += k * length(uStream.xyz) * .35 * sin(uTime * uStream.w * .8 - k * 9. + uv.x * 2.1); }
  #else
  vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal.xyz; int fl = int(mat.y);
  #endif
  if((fl & ${FLAG.cloth | FLAG.foliage | FLAG.hair}) != 0){ float k = float(mat.z) / 255.; vec3 wd = windAt(w.xyz); float ph = dot(w.xyz, vec3(1.7, .9, 1.3));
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
${SWEAT}
/** A surface lifted by h metres, wherever that is written down only in the picture. */
vec3 raised(vec3 N, float h){ vec3 px = dFdx(vP), py = dFdy(vP), r1 = cross(py, N), r2 = cross(N, px); float d = dot(px, r1); return normalize(abs(d) * N - (d < 0. ? -1. : 1.) * (dFdx(h) * r1 + dFdy(h) * r2)); }
/** Skin with a short summer coat on it, and the long hair. */
vec4 pelt(int fl){
  vec3 V = normalize(uCam - vP), N = normalize(vN); float dist = length(uCam - vP), near = smoothstep(9., 2.5, dist); Surf s = newSurf(vP, N, V); vec3 c = vT.rgb; bool hoof = vUv.y < .052 && (fl & ${FLAG.coat}) != 0;
  if((fl & ${FLAG.hair}) != 0){ // a lock: many hairs side by side, that end where they like
    vec3 gx = dFdx(vP), gy = dFdy(vP); if(!gl_FrontFacing) N = -N; float x = fract(vUv.x), v = vUv.y, id = floor(vUv.x), h = vnoise(vec2(x * 13. + id * 7.1, id * 3.7 + v * .6)), h2 = vnoise(vec2(x * 41. + id * 3.3, v * 2.1 + id)), side = abs(x - .5) * 2., gone = v * v * 1.18 + side * side * side * .55 - (h * .62 + h2 * .38) * .95; if(gone > .42) discard;
    vec3 grain = normalize(gx * dFdy(vUv.x) - gy * dFdx(vUv.x) + 1e-9), T = normalize(cross(N, grain) + 1e-9); s.N = normalize(N + T * (h - .5) * .5 + T * (h2 - .5) * .5 * near); s.albedo = c * (.62 + .55 * h + .30 * (h2 - .5) * near); s.rough = .46 + .14 * h2; s.ao = vT.a; s.sheen = .6; s.f0 = .045;
    vec3 H = normalize(V + uSunDir); float th = dot(grain, H), sp = pow(sat(1. - th * th), 38.) * sat(dot(N, uSunDir) + .25); float sh0 = shadowAt(vP, N); s.emissive = (c * .55 + .018) * uSunCol * sp * sh0 * .055 * (.4 + 1.1 * h); s.albedo *= 1. - .35 * uWet; return vec4(applyFog(shade(s, sh0), vP), 0.); }
  vec2 q = vUv; float leg = smoothstep(.60, .46, q.y), n1 = vnoise(q * 5.3 + 3.), n2 = vnoise(q * 17. + 9.), n3 = vnoise(q * 61.), up_ = N.y;
  // the coat lies backward along the barrel and down the legs
  vec2 lie = mix(vec2(q.x + .22 * q.y, q.y - .22 * q.x), q.yx, leg); float f1 = vnoise(vec2(lie.x * 95., lie.y * 560.)), f2 = vnoise(vec2(lie.x * 190., lie.y * 1500.)), fur = (f1 - .5) * .7 * smoothstep(9., 3., dist) + (f2 - .5) * near;
  c *= .90 + .22 * n1 * n1 + .10 * (n2 - .5); c *= 1. + .085 * fur;
  // sweat where the straps go and between the thighs; the dust of the plain on the legs and along the back
  float hot = SWEAT * smoothstep(.40, .72, n1 * .45 + .75 * exp(-pow((q.x - .34) / .20, 2.)) * smoothstep(.55, .75, q.y) + .55 * exp(-pow((q.x + .36) / .13, 2.) - pow((q.y - .66) / .14, 2.)) + (n2 - .5) * .3), wet = max(hot, uWet * .85);
  float dust = smoothstep(.46, .00, q.y + (n2 - .5) * .10 + (n1 - .5) * .12) * .50 * (1. - .7 * uWet) + .10 * sat(up_) * n2; vec3 earth = vec3(.40, .305, .20) * (.8 + .4 * n3); c = mix(c, earth, dust * (hoof ? .75 : .62) * (.55 + .7 * n3)); c *= mix(1., .58, wet * (1. - dust));
  // ribs, that show when it breathes in; veins on the belly, the forearm, the gaskin and the face
  float rib = smoothstep(.20, .10, q.x) * smoothstep(-.24, -.12, q.x) * smoothstep(.56, .62, q.y) * smoothstep(.80, .66, q.y), up2 = sin((q.x + (q.y - .7) * .28) * 118.) * .00055 * rib, vb = vnoise(q * 9. + 31.) + .5 * vnoise(q * 21. + 7.), vein = smoothstep(.055, .0, abs(vb - .78)) * (smoothstep(.72, .55, q.y) * smoothstep(.30, .42, q.y) + smoothstep(.62, .72, q.x)) * .0011;
  s.N = raised(N, (up2 + vein * smoothstep(9., 4., dist)) + ((n2 - .5) * .0007 + fur * .00020) * smoothstep(12., 5., dist)); s.albedo = c; s.rough = hoof ? .50 + .25 * dust : mix(mix(.65, .86, dust), .42, wet) + .10 * (n2 - .5) - .03 * fur; s.ao = vT.a; s.sheen = .9 * (1. - wet); s.f0 = mix(.040, .034, dust);
  float sh = shadowAt(vP, N); return vec4(applyFog(shade(s, sh), vP), 0.);
}
void main(){
  if((vM.y & ${FLAG.coat | FLAG.hair}) != 0){ o = pelt(vM.y); return; }
  int fl = vM.y; vec2 uv = vUv * uSize[vM.x]; vec4 a = texture(uAlb, vec3(uv, float(vM.x))), q = texture(uNrm, vec3(uv, float(vM.x)));
  if(vM.x == ${LAYERS.plaster[0]}){ // no two walls came by the same scars: the sheet is laid down again somewhere else every few metres, and the seams follow a noise
    vec2 dx = dFdx(uv), dy = dFdy(uv); float l = (vnoise(vP.xz * .43 + vP.y * .37) * .7 + vnoise(vP.zx * 1.3 + vP.y * 1.1) * .3) * 9., k = floor(l), f = smoothstep(.38, .62, fract(l)); vec2 oa = vec2(hash12(vec2(k, 3.1)), hash12(vec2(k, 7.7))), ob = vec2(hash12(vec2(k + 1., 3.1)), hash12(vec2(k + 1., 7.7))); float L = float(vM.x);
    a = mix(textureGrad(uAlb, vec3(uv + oa, L), dx, dy), textureGrad(uAlb, vec3(uv + ob, L), dx, dy), f); q = mix(textureGrad(uNrm, vec3(uv + oa, L), dx, dy), textureGrad(uNrm, vec3(uv + ob, L), dx, dy), f); }
  else if(vM.x == ${LAYERS.rubble[0]} || vM.x == ${LAYERS.ashlar[0]} || vM.x == ${LAYERS.paving[0]}){ // masonry too, but a stone is never faded into another: where two layings meet, whichever stands further out of the wall covers the other. Squared courses only slide along their beds
    vec2 dx = dFdx(uv), dy = dFdy(uv); bool sq = vM.x == ${LAYERS.ashlar[0]}; float l = (vnoise(vP.xz * .31 + vP.y * .29) * .72 + vnoise(vP.zx * .9 + vP.y * .8) * .28) * 7., k = floor(l), L = float(vM.x); vec2 oa = vec2(hash12(vec2(k, 13.1)), sq ? 0. : hash12(vec2(k, 17.7))), ob = vec2(hash12(vec2(k + 1., 13.1)), sq ? 0. : hash12(vec2(k + 1., 17.7)));
    vec4 a1 = textureGrad(uAlb, vec3(uv + oa, L), dx, dy), a2 = textureGrad(uAlb, vec3(uv + ob, L), dx, dy); float f = smoothstep(-.06, .06, (a2.a - a1.a) * .5 + (fract(l) - .5) * 1.6);
    a = mix(a1, a2, f); q = mix(textureGrad(uNrm, vec3(uv + oa, L), dx, dy), textureGrad(uNrm, vec3(uv + ob, L), dx, dy), f); }
  float coat = 0., lip = 0.; if(vM.x == ${LAYERS.rubble[0]} && vP.x > 300. && abs(vN.y) < .35){ // these walls were all plastered once. What nine years have left of it clings in sheets, thickest up under the eaves, and has gone first at the foot
    float h1 = vnoise3(vP * vec3(.46, .62, .46) + 5.) * .60 + vnoise3(vP * 1.9) * .22 + vnoise3(vP * 6.7) * .11 + vnoise3(vP * 23.) * .07, e = h1 - mix(.40, .72, vnoise3(vP * vec3(.055, .11, .055) + 23.)) /* one stretch has kept nearly all of it and the next is bare */ + .24 * smoothstep(.55, .98, vT.a); coat = smoothstep(-.006, .006, e); lip = smoothstep(.016, .0, abs(e + .006)) * .7;
    if(coat > 0.){ vec2 pu = vUv * uSize[${LAYERS.plaster[0]}]; vec4 pa = texture(uAlb, vec3(pu, ${LAYERS.plaster[0]}.)), pq = texture(uNrm, vec3(pu, ${LAYERS.plaster[0]}.)); float who = vnoise(vP.xz * .085); pa.rgb *= sqrt(who < .38 ? vec3(1.02, .84, .62) : who < .62 ? vec3(1.02, .97, .88) : vec3(1.04, .82, .70)); a = mix(a, pa, coat); q = mix(q, pq, coat); } }
  if(vM.x == ${LAYERS.plaster[0]} && vP.x > 300. && abs(vN.y) < .35){ // the upper floors are brick under their paint, and here and there the coat has let go of it, paint and all
    vec3 w = vP + .55 * (vec3(vnoise3(vP * 1.1 + 7.), vnoise3(vP * 1.1 + 19.), vnoise3(vP * 1.1 + 43.)) - .5); float luck = vnoise3(vP * vec3(.075, .13, .075) + 57.) * .75 + vnoise(vP.xz * .31 + 9.) * .25, edge = mix(.60, .84, smoothstep(.28, .66, luck)); /* one house has been kept up, its neighbour has not */ float g = vnoise3(w * vec3(.36, .58, .36) + 11.) * .56 + vnoise3(vP * 2.1 + 4.) * .24 + vnoise3(vP * 7.3) * .13 + vnoise3(vP * 23.) * .07, gone = smoothstep(edge - .004, edge + .004, g); lip = smoothstep(.020, 0., abs(g - edge)) * .8;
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
const CASTF = `in vec2 vUv; flat in ivec2 vM; uniform sampler2DArray uAlb; uniform float uSize[${NLAYER}]; layout(location=0) out vec4 o; void main(){ if((vM.y & ${FLAG.foliage}) != 0 && texture(uAlb, vec3(vUv * uSize[vM.x], float(vM.x))).a < .42) discard; o = vec4(1); }`;
let mats: { main: THREE.Material; cloth: THREE.Material; cast: THREE.Material } | null = null;
export function worldMaterials() {
  if (mats) return mats; const u = lit(TEX as never);
  const cast = material({ vertex: VERT, fragment: CASTF, uniforms: u, side: THREE.DoubleSide, polygonOffset: 2, name: 'world-shadow', defines: { CASTER: 1 } });
  return (mats = { main: material({ vertex: VERT, fragment: FRAG, uniforms: u, name: 'world', side: THREE.DoubleSide }), cloth: material({ vertex: VERT, fragment: FRAG, uniforms: u, side: THREE.DoubleSide, name: 'world-cloth' }), cast });
}

/** The same stuff for something that moves its limbs: bones of its own, everything else shared. */
export function beastMaterials(bones: number, own: Record<string, { value: unknown }>) {
  const u = { ...lit(TEX as never), ...own } as never; return { main: material({ vertex: VERT, fragment: FRAG, uniforms: u, name: 'beast', side: THREE.DoubleSide, defines: { BEAST: bones * 3 } }), cast: material({ vertex: VERT, fragment: CASTF, uniforms: u, side: THREE.DoubleSide, polygonOffset: 2, name: 'beast-shadow', defines: { CASTER: 1, BEAST: bones * 3 } }) };
}
/** Puts chunks on screen and hides small things that are far away. */
export class Stage {
  private far = [Infinity, 190, 70, 24, 190]; private list: { m: THREE.Mesh; s: THREE.Mesh; c: Chunk; r: number }[] = []; private view: View;
  constructor(view: View) { this.view = view; if (view.q.tier === 0) this.far = [Infinity, 130, 44, 0, 130]; }
  add(chunks: Chunk[]) {
    const M = worldMaterials(); for (const c of chunks) { const m = new THREE.Mesh(c.geo, M.main), s = new THREE.Mesh(c.geo, M.cast); const low = this.view.q.tier === 0; if (c.lod === 1) Shadows.only(s, ...(low ? [0, 1] : [0, 1, 2])); if (c.lod > 2) Shadows.only(s, ...(low ? [0, 1] : [0, 1, 2])); if (c.lod === 2) Shadows.only(s, ...(low ? [] : [0, 1])); m.matrixAutoUpdate = s.matrixAutoUpdate = false; this.view.scene.add(m); this.view.shadows.casters.add(s); this.list.push({ m, s, c, r: c.geo.boundingSphere!.radius }); }
  }
  get tris() { return this.list.reduce((n, l) => n + l.c.tris, 0); }
  update(x: number, z: number, k = 1) { for (const l of this.list) if (l.c.lod) { if (l.c.lod > 2) { /* the good one and the one that stands in for it change places all at once, by where the patch of ground is that both stand on */ const d = Math.hypot(l.c.x - x, l.c.z - z) - 34, by = d < this.far[3] * k; l.m.visible = l.s.visible = l.c.lod === 3 ? by : !by && d < this.far[4] * k; continue; } const b = l.c.geo.boundingSphere!.center, v = Math.hypot(b.x - x, b.z - z) - l.r < this.far[l.c.lod] * k; l.m.visible = l.s.visible = v; } }
  clear() { for (const l of this.list) { l.m.removeFromParent(); l.s.removeFromParent(); l.c.geo.dispose(); } this.list = []; }
}
