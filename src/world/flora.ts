// What grows on the plain of Troy: grass that bends and is trodden down, thistles, reeds, olives, pines on the hills; and the stones between.
// Needs a Terrain to exist first: blades find their own height and place on the graphics card.
import * as THREE from 'three';
import { Rng, sat, smooth, TAU } from '../core/math.ts';
import { blit, FS_VERT } from '../render/fullscreen.ts';
import { G, GLSL_LIGHT, lit, material, type Uniforms } from '../render/globals.ts';
import { Shadows } from '../render/shadows.ts';
import type { View } from '../render/view.ts';
import { GLSL_TILE } from './bakery.ts';
import { cityR, FORDS, GATES, LAYERS, riverDist, RIVER_Y, roadDist } from './layout.ts';
import { riverX } from './sea.ts';
import { type Solids, SURF } from './solids.ts';
import { TEX } from './stone.ts';
import { GLSL_HAZE, GLSL_LAND, LAND, landNoise, shoreS, TRACKS } from './terrain.ts';

type P3 = [number, number, number];
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: P3) => Math.hypot(a[0], a[1], a[2]), unit = (a: P3): P3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ball = (r: Rng): P3 => { const y = r.range(-1, 1), a = r.range(0, TAU), s = Math.sqrt(1 - y * y); return [Math.cos(a) * s, y, Math.sin(a) * s]; };

// ------------------------------------------------------------------------------------------
// Sprays of leaves, painted once
// ------------------------------------------------------------------------------------------
const SPRAY = { olive: 0, oak: 1, broad: 2, cypress: 3, pine: 4, tamarisk: 5, herbs: 6, reeds: 7 } as const;
const NSPRAY = 8;
const LEAF = GLSL_TILE + /* glsl */ `
vec3 A; float T = 0., O = -1., Th = .7; vec2 Nt = vec2(0);
/** One leaf from its stalk outward. shape 0 lance, 1 rounded and toothed, 2 needle, 3 blade */
void leaf(vec2 p, vec2 at, float an, float len, float wid, float curl, int shape, float z, vec3 c, vec3 h){
  vec2 q = p - at; if(dot(q, q) > len * len * 1.15) return; float ca = cos(an), sa = sin(an); q = vec2(q.x * ca + q.y * sa, q.y * ca - q.x * sa); q.y += curl * q.x * q.x / len; float t = q.x / len; if(t < 0. || t > 1.) return;
  float w = wid * (shape == 0 ? pow(4. * t * (1. - t), .62) * (1. - .22 * t) : shape == 1 ? pow(sat(4. * t * (1. - t)), .40) * (1. + .13 * sin(t * 26. + h.x * 6.)) : shape == 2 ? 1. - .8 * t * t : (1. - t) * (.4 + 1.2 * smoothstep(0., .3, t))), e = abs(q.y) - w, k = smoothstep(.0010, -.0010, e); if(k < .02 || z < O) return; T = max(T, k); if(k < .5) return; O = z;
  float u = q.y / max(w, 1e-4); A = c * (.78 + .34 * t) * (1. - .12 * u) * mix(.58, 1.12, sat(z)); if(shape < 2) A = mix(A, c * 1.5 + .03, .6 * smoothstep(wid * .16, wid * .05, abs(q.y))); Nt = vec2(-sa, ca) * u * .5 + (h.xy - .5) * 1.1; Th = shape == 2 ? .4 : .75; }
void stem(vec2 p, vec2 a, vec2 b, float ra, float rb, vec3 c){ float d = tap(p, a, b, ra, rb), k = smoothstep(.0010, -.0010, d); if(k < .02 || O > .1) return; T = max(T, k); if(k > .5){ A = c; Th = .1; Nt = vec2(0); } }
float lobe(float a, float c, float w){ return max(0., 1. - abs(a - c) / w); }
/** A hand of five pointed fingers: plane, fig */
void palm(vec2 p, vec2 at, float an, float len, float z, vec3 c, vec3 h){ vec2 q = p - at; if(dot(q, q) > len * len * 1.7) return; float ca = cos(an), sa = sin(an); q = vec2(q.x * ca + q.y * sa, (q.y * ca - q.x * sa) * (1.05 + .5 * h.y)) - vec2(len * .32, 0.); float a = abs(atan(q.y, q.x)), r = length(q), f = max(lobe(a, 0., .62), max(.90 * lobe(a, .92, .58), .66 * lobe(a, 1.86, .62))), e = r - len * (.17 + .52 * pow(f, .82)) * (1. + .05 * sin(a * 23. + h.x * 6.)), k = smoothstep(.0012, -.0012, e); if(k < .02 || z < O) return; T = max(T, k); if(k < .5) return; O = z;
  float ribs = smoothstep(.030, .008, min(abs(q.y), min(abs(dot(vec2(q.x, abs(q.y)), vec2(-.796, .606))), abs(dot(vec2(q.x, abs(q.y)), vec2(-.958, -.285))))) / len); A = mix(c * (.80 + .35 * r / len) * (q.y > 0. ? 1.05 : .93), c * 1.3 + .008, ribs * .40) * mix(.55, 1.12, sat(z)); Nt = (h.xy - .5) * 1.1 + q / len * .5; Th = .85; }
`;
/** Twigs of one spray: the first M fan out from its foot, the rest fork from those. o start, an heading, L length, cv curl; tw(t) a point along it. */
const TWIGS = /* glsl */ `
#define TWIG(M, SEED, FAN, L0, L1, SIDE, CURL) vec3 g = h1(b, SEED), gp = h1(b % M, SEED); float an = 1.5708 + (float(b % M) - float(M - 1) * .5) * FAN + (gp.x - .5) * .34, L = mix(L0, L1, gp.y), cv = (gp.z - .5) * CURL; vec2 o = vec2(0.); if(b >= M){ float t0 = .30 + .42 * fract(g.x + float(b / M) * .47), s0 = (b / M) % 2 == 0 ? 1. : -1.; o = L * t0 * vec2(cos(an + cv * t0 * .5), sin(an + cv * t0 * .5)); an += cv * t0 + s0 * (.45 + .35 * g.y); L = SIDE * (.8 + .4 * g.z); cv *= -s0; }
#define tw(t) (o + L * (t) * vec2(cos(an + cv * (t) * .5), sin(an + cv * (t) * .5)))
`;
/** Each grows upward from the middle of the lower edge; p.x -.5 .. .5, p.y 0 .. 1 */
const PAINT_SPRAY: string[] = [
  /* olive */ `p *= vec2(1.22, 1.08); A = vec3(.145, .165, .085); for(int b = 0; b < 11; b++){ TWIG(4, 3, .40, .60, .95, .34, .7) stem(p, o, tw(1.), b < 4 ? .0045 : .0028, .0012, vec3(.21, .185, .14));
    for(int k = 0; k < 13; k++){ float t = .16 + .84 * (float(k) + .7) / 13.; vec3 h = h1(b * 32 + k, 7); if(h.x < .10) continue; float s2 = (k & 1) == 0 ? 1. : -1.; vec3 c = h.y > .64 ? vec3(.27, .295, .21) : mix(vec3(.085, .115, .045), vec3(.145, .172, .075), h.z); if(h.x > .97) c = vec3(.22, .19, .085); leaf(p, tw(t), an + cv * t + s2 * (.50 + .5 * h.x) * (1. - .7 * smoothstep(.8, 1., t)), .095 + .050 * h.y, .0112 + .0035 * h.z, .3 * (h.z - .5), 0, .15 + .85 * h.x, c, h.yzx); } }`,
  /* oak */ `p *= vec2(1.22, 1.08); A = vec3(.075, .095, .036); for(int b = 0; b < 17; b++){ TWIG(5, 13, .33, .52, .90, .32, .5) stem(p, o, tw(1.), b < 5 ? .005 : .003, .0016, vec3(.15, .125, .10));
    for(int k = 0; k < 11; k++){ float t = k < 7 ? .82 + .18 * float(k) / 6. : .22 + .15 * float(k - 7); vec3 h = h1(b * 32 + k, 17); float s2 = (k & 1) == 0 ? 1. : -1.; vec3 c = mix(vec3(.048, .070, .022), vec3(.112, .134, .044), h.z); if(h.y < .10) c = vec3(.125, .140, .080); leaf(p, tw(t), an + cv * t + s2 * (.30 + 1.05 * h.x) * (k == 6 ? .1 : 1.), .072 + .046 * h.y, .0155 + .008 * h.z, .5 * (h.z - .5), 1, .05 + .95 * h.x, c, h.yzx); } }`,
  /* broad: fig and plane */ `p *= vec2(1.22, 1.08); A = vec3(.075, .100, .034); for(int b = 0; b < 14; b++){ TWIG(4, 23, .42, .50, .88, .36, .5) stem(p, o, tw(1.), .0050, .0022, vec3(.20, .17, .13)); for(int k = 0; k < 6; k++){ float t = k == 5 ? 1. : .30 + .14 * float(k); vec3 h = h1(b * 32 + k, 27); float s2 = (k & 1) == 0 ? 1. : -1.; vec3 c = mix(vec3(.046, .070, .021), vec3(.112, .138, .046), h.z); palm(p, tw(t), an + cv * t + s2 * (.55 + .8 * h.x) * (k == 5 ? .2 : 1.), .100 + .060 * h.y, .05 + .95 * h.x, c, h.yzx); } }`,
  /* cypress */ `A = vec3(.040, .055, .024); for(int b = 0; b < 30; b++){ TWIG(8, 33, .10, .55, .97, .26, .35) for(int k = 0; k < 22; k++){ float t = (float(k) + .5) / 22.; vec3 h = h1(b * 32 + k, 37); float s2 = (k & 1) == 0 ? 1. : -1.; vec3 c = mix(vec3(.026, .038, .017), vec3(.076, .096, .040), h.z * (.35 + .65 * t)); leaf(p, tw(t), an + cv * t + s2 * (.15 + .50 * h.x), .036 + .034 * h.y, .0046, .2 * (h.x - .5), 2, .05 + .95 * h.x, c, h.yzx); } }`,
  /* pine */ `p *= vec2(1.22, 1.08); A = vec3(.080, .105, .040); for(int b = 0; b < 14; b++){ TWIG(4, 43, .50, .44, .80, .26, .4) vec2 c0 = tw(1.); stem(p, o, c0, .0065, .004, vec3(.19, .14, .10)); for(int k = 0; k < 24; k++){ vec3 h = h1(b * 32 + k, 47); float t = (float(k) + .5) / 24., q = an + cv + (t - .5) * 3.3 + .3 * (h.x - .5); vec3 c = mix(vec3(.050, .076, .024), vec3(.125, .155, .058), h.z); if(h.y > .96) c = vec3(.20, .15, .075); leaf(p, c0 - .07 * vec2(cos(an + cv), sin(an + cv)) * h.y, q, .130 + .070 * h.y, .0034, .5 * (h.z - .5), 2, .1 + .9 * h.x, c, h.yzx); } }`,
  /* tamarisk */ `A = vec3(.125, .140, .080); for(int b = 0; b < 34; b++){ vec3 g = h1(b, 53); float sd = b % 2 == 0 ? 1. : -1., s = float(b) / 34.; vec2 o = b == 0 ? vec2(0) : vec2(.04 * sin(s * 4.), .02 + .72 * s); float an = 1.5708 + (b == 0 ? .1 : sd * (.95 - .50 * s + .55 * (g.x - .5))), L = b == 0 ? .92 : .46 * (1.1 - .60 * s) * (.6 + .6 * g.y), cv = -sd * 1.0 * g.z; stem(p, o, o + L * vec2(cos(an + cv * .5), sin(an + cv * .5)), b == 0 ? .0045 : .0022, .0008, vec3(.20, .13, .10)); bool plume = g.z > .70; for(int k = 0; k < 30; k++){ float t = (float(k) + 1.) / 30.; vec3 h = h1(b * 32 + k, 57); vec2 at = o + vec2(cos(an + cv * t * .5), sin(an + cv * t * .5)) * L * t; float s2 = (k & 1) == 0 ? 1. : -1.; vec3 c = mix(vec3(.085, .108, .050), vec3(.175, .195, .108), h.z); bool pk = plume && t > .45; if(pk) c = mix(vec3(.27, .18, .17), vec3(.36, .27, .245), h.y); leaf(p, at, an + cv * t + s2 * (pk ? .9 : .30 + .45 * h.x), pk ? .014 : .020 + .024 * h.y, pk ? .0045 : .0026, 0., pk ? 1 : 2, .05 + .95 * h.x, c, h.yzx); } }`,
  /* herbs, four to a sheet: thistle, fennel, wild oats, poppies among camomile */ `vec2 s4 = vec2(p.x + .5, p.y) * 2.; int q = int(floor(s4.x)) + 2 * int(floor(s4.y)); p = fract(s4) - vec2(.5, 0.); A = vec3(.30, .26, .15);
    if(q == 0){ vec3 dry = vec3(.31, .27, .165); for(int b = 0; b < 6; b++){ vec3 g = h1(b, 61); vec2 o = vec2(0., .10 + .075 * float(b)), e = b == 0 ? vec2(.01, .86) : vec2((b % 2 == 0 ? 1. : -1.) * (.13 + .16 * g.x), .42 + .38 * g.y); if(b == 0) o = vec2(0.); stem(p, o, e, .009, .005, dry); for(int k = 0; k < 26; k++){ vec3 h = h1(b * 32 + k, 62); float a = float(k) / 26. * TAU; vec3 c = sin(a) > .15 ? mix(vec3(.24, .135, .235), vec3(.34, .25, .32), h.z) : mix(vec3(.20, .21, .11), dry, h.z); leaf(p, e, a, (.040 + .022 * h.x) * (sin(a) > .15 ? 1.1 : .8), .0052, 0., 2, .2 + .8 * h.x, c, h); } } for(int k = 0; k < 46; k++){ vec3 h = h1(k, 63); int j = k / 5; float s = float(j) / 9., sd = (j & 1) == 0 ? 1. : -1., an = 1.5708 + sd * (1.25 - .35 * s), L = .19 * (1.15 - .6 * s); vec2 o = vec2(0., .03 + .56 * s); int m = k % 5; vec3 c = mix(vec3(.17, .185, .105), dry, h.y * .8); if(m == 0) leaf(p, o, an, L, .0085, sd * .5, 0, .2, c, h); else { float t = .22 * float(m); leaf(p, o + L * t * vec2(cos(an + sd * .4 * t), sin(an + sd * .4 * t)), an + (h.x > .5 ? 1. : -1.) * .85, .052 * (1.2 - t), .0046, 0., 2, .3, c, h); } } }
    else if(q == 1){ vec3 st = vec3(.33, .30, .16); stem(p, vec2(0.), vec2(.01, .80), .009, .005, st); for(int b = 0; b < 5; b++){ vec3 g = h1(b, 65); vec2 o = vec2(0., .28 + .12 * float(b)), e = b == 4 ? vec2(.01, .82) : vec2((b % 2 == 0 ? 1. : -1.) * (.15 + .12 * g.x), .58 + .09 * float(b)); stem(p, o, e, .005, .003, st); for(int k = 0; k < 13; k++){ vec3 h = h1(b * 32 + k, 66); float a = 1.5708 + (float(k) / 12. - .5) * 2.3; vec2 f = e + vec2(cos(a), sin(a) * .75) * .10; stem(p, e, f, .0018, .0012, st); for(int m = 0; m < 5; m++){ float t = float(m) * 1.257 + h.x * 6.; leaf(p, f, t, .022, .0065, 0., 1, .3 + .7 * h.y, mix(vec3(.29, .245, .11), vec3(.21, .17, .09), h.z), h); } } } for(int k = 0; k < 40; k++){ vec3 h = h1(k, 67); leaf(p, vec2(0., .02 + .35 * h.x), 1.5708 + (h.y - .5) * 2.6, .13 + .1 * h.z, .0022, (h.x - .5), 2, .15 * h.x, mix(vec3(.20, .23, .085), st, h.z), h); } }
    else if(q == 2){ for(int b = 0; b < 17; b++){ vec3 g = h1(b, 71); float an = 1.5708 + (g.x - .5) * .62, L = .62 + .32 * g.y; vec2 o = vec2((g.z - .5) * .16, 0.), e = o + L * vec2(cos(an), sin(an)); vec3 st = mix(vec3(.34, .28, .16), vec3(.25, .20, .11), g.z); stem(p, o, e, .0035, .0018, st); for(int k = 0; k < 15; k++){ vec3 h = h1(b * 32 + k, 72); float t = .66 + .34 * float(k) / 14., s2 = (k & 1) == 0 ? 1. : -1.; leaf(p, mix(o, e, t) + s2 * .010 * vec2(-sin(an), cos(an)) * h.z, an + s2 * (.25 + .7 * h.x), .034 + .014 * h.y, .0042, s2 * .4, 0, .3 + .7 * h.x, mix(st * 1.1, vec3(.40, .34, .215), h.z), h); } leaf(p, o, an + (g.y - .5) * 1.2, .45, .008, (g.x - .5) * 1.4, 3, .1, st * .8, g); } }
    else { for(int b = 0; b < 13; b++){ vec3 g = h1(b, 75); bool pop = b < 3; float an = 1.5708 + (g.x - .5) * 1.1, L = pop ? .55 + .3 * g.y : .30 + .3 * g.y; vec2 o = vec2((g.z - .5) * .2, 0.), e = o + L * vec2(cos(an), sin(an)); stem(p, o, e, .003, .002, vec3(.20, .22, .09)); int n = pop ? 7 : 11; vec2 sq = vec2(1., pop ? 1.5 : 2.2), pp = e + (p - e) * sq; for(int k = 0; k < n; k++){ vec3 h = h1(b * 32 + k, 76); float a = float(k) / float(n) * TAU + g.y * 6.; if(pop) a = 1.5708 + (h.y - .5) * 2.6; leaf(pp, e, a, pop ? .058 + .016 * h.z : .026, pop ? .021 : .0052, 0., pop ? 1 : 0, .35 + .6 * h.x, pop ? vec3(.30, .030, .016) * (.6 + .6 * h.y) : vec3(.50, .485, .41), h); } if(!pop) for(int k = 0; k < 5; k++) leaf(pp, e - vec2(.005, 0.), float(k) * 1.257, .010, .007, 0., 1, 1.5, vec3(.42, .29, .05), g); } for(int k = 0; k < 40; k++){ vec3 h = h1(k, 77); leaf(p, vec2((h.z - .5) * .25, .0), 1.5708 + (h.y - .5) * 2.2, .16 + .14 * h.x, .0045, h.x - .5, 0, .2 * h.x, mix(vec3(.13, .16, .055), vec3(.27, .25, .11), h.z), h); } }`,
  /* reeds, two clumps side by side */ `float sd0 = p.x < 0. ? 0. : 1.; int q = int(sd0); p.x = (p.x - (sd0 - .5) * .5); A = vec3(.17, .18, .09); for(int b = 0; b < 24; b++){ vec3 g = h1(b + 30 * q, 81); float an = 1.5708 + (g.x - .5) * .22, L = .46 + .51 * g.y; vec2 o = vec2((g.z - .5) * .34, 0.), e = o + L * vec2(cos(an), sin(an)); vec3 st = mix(vec3(.16, .165, .080), vec3(.31, .255, .155), g.z) * (.6 + .5 * g.x); stem(p, o, e, .0030, .0012, st);
    for(int k = 0; k < 5; k++){ vec3 h = h1(b * 32 + k + 800 * q, 82); float t = .24 + .72 * (float(k) + h.z) / 5., s2 = ((k + b) & 1) == 0 ? 1. : -1.; vec3 c = mix(vec3(.080, .105, .045), vec3(.155, .170, .080), h.z); if(h.x > .74 || t < .36) c = mix(vec3(.25, .205, .12), vec3(.33, .275, .17), h.y); leaf(p, mix(o, e, t), an - s2 * (.10 + .20 * h.y), .13 + .13 * h.y, .0050, s2 * (.20 + .7 * h.x * h.x), 3, .05 + .85 * h.x, c, h); }
    if(g.y > .34) for(int k = 0; k < 26; k++){ vec3 h = h1(b * 32 + k + 800 * q, 83); leaf(p, mix(o, e, .87 + .13 * h.x) , an + (h.y - .5) * 1.0 + .25, .034 + .03 * h.z, .0020, h.z - .5, 2, .85 + .15 * h.x, mix(vec3(.20, .150, .115), vec3(.33, .275, .21), h.z), h); } }`,
];
const SPRAY_FRAG = (body: string) => LEAF + TWIGS + /* glsl */ `in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec2 p = vUv - vec2(.5, 0.); A = vec3(.1); ${body}
  vec2 e = min(vUv, 1. - vUv); T *= smoothstep(0., .004, min(e.x, 1. - vUv.y)); o0 = vec4(sqrt(clamp(A, .002, 1.)), T); o1 = vec4(clamp(Nt, -1., 1.) * .5 + .5, Th, clamp(O, 0., 1.)); }`;
export function paintSprays(gl: THREE.WebGLRenderer, size: number): { uFol: { value: THREE.Texture }; uFolN: { value: THREE.Texture } } {
  const o: THREE.RenderTargetOptions = { depthBuffer: false, stencilBuffer: false, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace, type: THREE.UnsignedByteType, format: THREE.RGBAFormat }, raw = new THREE.WebGLRenderTarget(size, size, { ...o, count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const out = [0, 1].map(() => new THREE.WebGLArrayRenderTarget(size, size, NSPRAY, { ...o, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 })), base = { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind }, flat = { depthTest: false, depthWrite: false };
  const copy = material({ vertex: FS_VERT, fragment: 'in vec2 vUv; layout(location=0) out vec4 o; uniform sampler2D uSrc; void main(){ o = texelFetch(uSrc, ivec2(gl_FragCoord.xy), 0); }', uniforms: { ...base, uSrc: { value: null } }, ...flat });
  PAINT_SPRAY.forEach((s, i) => { const m = material({ vertex: FS_VERT, fragment: SPRAY_FRAG(s), uniforms: base, ...flat, name: `spray-${i}` }); blit(gl, m, raw); m.dispose(); for (const k of [0, 1]) { copy.uniforms.uSrc.value = raw.textures[k]; out[k].texture.generateMipmaps = i === 0 || i === NSPRAY - 1; blit(gl, copy, out[k], i); } }); gl.setRenderTarget(null); copy.dispose(); raw.dispose(); return { uFol: { value: out[0].texture }, uFolN: { value: out[1].texture } };
}

// ------------------------------------------------------------------------------------------
// Growing a tree: limbs first, then clumps of leaf at their ends
// ------------------------------------------------------------------------------------------
export type TreeKind = 'olive' | 'cypress' | 'oak' | 'plane' | 'pine' | 'tamarisk' | 'willow' | 'fig';
interface Species {
  leaf: number; tint: P3; bark: P3; r: number; trunk: number; stems: number; lean: number; gnarl: number;
  /** for each order of branch: how many, how long, angle from the parent, first place along it, pull upward, unsteadiness */
  kids: number[]; long: number[]; angle: number[]; from: number[]; up: number[]; wig: number[];
  /** clumps: radius, sprays in each, size of a spray, flattening, droop of the sprays */
  puff: number; n: number; size: number; flat: number; droop: number;
}
const KINDS: Record<TreeKind, Species> = {
  olive: { leaf: SPRAY.olive, tint: [1, 1, 1], bark: [1.05, 1.0, 0.94], r: 0.27, trunk: 1.25, stems: 1, lean: 0.5, gnarl: 1, kids: [4, 4, 3], long: [2.0, 1.25, 0.7], angle: [0.88, 0.78, 0.7], from: [0.62, 0.35, 0.4], up: [0.26, 0.2, 0.12], wig: [0.42, 0.5, 0.5], puff: 0.46, n: 24, size: 0.56, flat: 0.8, droop: 0.05 },
  oak: { leaf: SPRAY.oak, tint: [1, 1, 1], bark: [0.86, 0.82, 0.78], r: 0.38, trunk: 2.0, stems: 1, lean: 0.12, gnarl: 0.5, kids: [6, 4, 3], long: [3.6, 2.0, 1.0], angle: [1.05, 0.8, 0.7], from: [0.6, 0.3, 0.35], up: [0.20, 0.16, 0.14], wig: [0.32, 0.4, 0.45], puff: 0.72, n: 22, size: 0.78, flat: 0.72, droop: 0 },
  plane: { leaf: SPRAY.broad, tint: [1.05, 1.05, 0.95], bark: [1.45, 1.4, 1.2], r: 0.5, trunk: 3.6, stems: 1, lean: 0.12, gnarl: 0.12, kids: [7, 4, 3], long: [3.9, 2.3, 1.2], angle: [0.72, 0.7, 0.7], from: [0.42, 0.3, 0.35], up: [0.45, 0.25, 0.1], wig: [0.25, 0.35, 0.4], puff: 0.92, n: 20, size: 0.98, flat: 0.8, droop: 0.1 },
  pine: { leaf: SPRAY.pine, tint: [1, 1, 1], bark: [1.15, 0.86, 0.66], r: 0.22, trunk: 6.4, stems: 1, lean: 0.42, gnarl: 0.15, kids: [9, 4, 3], long: [2.9, 1.2, 0.55], angle: [1.2, 0.8, 0.7], from: [0.74, 0.35, 0.4], up: [0.34, 0.22, 0.25], wig: [0.2, 0.3, 0.3], puff: 0.52, n: 15, size: 0.62, flat: 0.45, droop: -0.35 },
  cypress: { leaf: SPRAY.cypress, tint: [1, 1, 1], bark: [0.95, 0.85, 0.76], r: 0.2, trunk: 10.5, stems: 1, lean: 0.04, gnarl: 0.2, kids: [], long: [], angle: [], from: [], up: [], wig: [], puff: 0.42, n: 17, size: 0.92, flat: 1, droop: -0.9 },
  tamarisk: { leaf: SPRAY.tamarisk, tint: [0.95, 1, 0.95], bark: [0.9, 0.78, 0.7], r: 0.13, trunk: 0.9, stems: 3, lean: 0.5, gnarl: 0.6, kids: [3, 4, 2], long: [1.35, 0.95, 0.6], angle: [0.55, 0.6, 0.6], from: [0.5, 0.3, 0.4], up: [0.5, 0.3, 0], wig: [0.35, 0.45, 0.5], puff: 0.55, n: 15, size: 0.8, flat: 0.95, droop: 0.25 },
  willow: { leaf: SPRAY.olive, tint: [0.90, 0.98, 0.78], bark: [0.95, 0.88, 0.75], r: 0.26, trunk: 1.7, stems: 1, lean: 0.4, gnarl: 0.5, kids: [5, 4, 3], long: [2.4, 1.5, 0.85], angle: [0.62, 0.6, 0.7], from: [0.6, 0.3, 0.35], up: [0.5, 0.2, -0.15], wig: [0.3, 0.4, 0.45], puff: 0.62, n: 24, size: 0.86, flat: 1.1, droop: 1.5 },
  fig: { leaf: SPRAY.broad, tint: [0.95, 1.05, 0.9], bark: [1.5, 1.45, 1.35], r: 0.17, trunk: 1.0, stems: 3, lean: 0.55, gnarl: 0.8, kids: [4, 4, 2], long: [2.1, 1.2, 0.65], angle: [0.65, 0.65, 0.6], from: [0.5, 0.3, 0.4], up: [0.32, 0.25, 0.15], wig: [0.4, 0.45, 0.45], puff: 0.58, n: 18, size: 0.68, flat: 0.8, droop: 0.12 },
};
/** The old oak of Zeus before the Scaean gate, which has seen every king of the city. */
const HOLY: Species = { ...KINDS.oak, r: 0.66, trunk: 3.3, gnarl: 0.85, kids: [7, 4, 4], long: [6.0, 3.1, 1.5], angle: [1.12, 0.8, 0.75], from: [0.55, 0.3, 0.3], up: [0.17, 0.16, 0.14], wig: [0.36, 0.42, 0.45], puff: 1.0, n: 24, size: 0.92, flat: 0.68 };
interface Limb { p: P3[]; r: number[]; lv: number }
interface Clump { c: P3; d: P3; r: number }

/** Vertex soup for trees, shrubs and reeds. aux: spray + 1 (0 = bark), open sky, sway, phase */
class Soup {
  P: number[] = []; N: number[] = []; U: number[] = []; X: number[] = []; C: number[] = []; I: number[] = [];
  get tris() { return this.I.length / 3; }
  v(p: P3, n: P3, u: number, v: number, x: P3 | [number, number, number, number], c: P3): number { this.P.push(...p); this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.U.push(u, v); this.X.push(x[0], sat(x[1]) * 255, sat(x[2]) * 255, sat(x[3] ?? 0) * 255); this.C.push(sat(c[0] / 2) * 255, sat(c[1] / 2) * 255, sat(c[2] / 2) * 255, 255); return this.P.length / 3 - 1; }
  tube(l: Limb, sides: number, step: number, sway: (p: P3) => number, tint: P3, gnarl: number) {
    const id = l.p.map((_, i) => i).filter((i) => i % step === 0 || i === l.p.length - 1), rep = Math.max(1, Math.round((l.r[0] * TAU) / 1.2)); let side: P3 = Math.abs(unit(sub(l.p[1], l.p[0]))[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], along = 0, prev = -1;
    for (let q = 0; q < id.length; q++) {
      const i = id[q], a = l.p[Math.max(0, i - 1)], b = l.p[Math.min(l.p.length - 1, i + 1)], t = unit(sub(b, a)); const bi = unit(cross(t, side)); side = unit(cross(bi, t)); if (q) along += len(sub(l.p[i], l.p[id[q - 1]])); const base = this.P.length / 3;
      for (let k = 0; k <= sides; k++) { const g = (k / sides) * TAU, w = l.lv === 0 ? 1 + gnarl * (0.16 * Math.sin(3 * g + along * 1.7) + 0.09 * Math.sin(5 * g - along * 2.6 + 1)) : 1, n = unit(add(add([0, 0, 0], side, Math.cos(g)), bi, Math.sin(g))); this.v(add(l.p[i], n, l.r[i] * w), n, (k / sides) * rep, along / 1.2, [0, l.lv === 0 ? 0.95 : 0.7, sway(l.p[i]), 0], tint); }
      if (prev >= 0) for (let k = 0; k < sides; k++) this.I.push(prev + k, prev + k + 1, base + k, base + k, prev + k + 1, base + k + 1); prev = base;
    }
  }
  /** A spray standing on `at`, growing along g. n is the normal it is lit by. */
  card(at: P3, g: P3, side: P3, size: number, wide: number, spray: number, n: P3, sky: number, sway: number, ph: number, tint: P3, uv: [number, number, number, number] = [0, 0, 1, 1]) {
    const w = size * wide * 0.5, b = this.P.length / 3, T = add(at, g, size), S: [P3, number, number, number][] = [[add(at, side, -w), uv[0], uv[1], 0.82], [add(at, side, w), uv[2], uv[1], 0.82], [add(T, side, w), uv[2], uv[3], 1.1], [add(T, side, -w), uv[0], uv[3], 1.1]];
    for (const [p, u, v, k] of S) this.v(p, n, u, v, [spray + 1, sky * k, sway, ph], tint); this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.N), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.U), 2)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(this.X), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.C), 4, true)); g.setIndex(new THREE.BufferAttribute(this.P.length / 3 > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); return g; }
}
interface Model { lods: THREE.BufferGeometry[]; h: number; rad: number; r: number }
function grow(k: Species, name: TreeKind, seed: number): Model {
  const r = new Rng(seed), limbs: Limb[] = [], clumps: Clump[] = [];
  const limb = (p: P3, d: P3, L: number, R: number, lv: number, end: number) => {
    const n = lv === 0 ? 9 : lv === 1 ? 7 : 5, P: P3[] = [p], W = [R * (lv === 0 ? 1.55 : 1.15)], up = lv ? k.up[lv - 1] : 0.35, wig = lv ? k.wig[lv - 1] : 0.10 + 0.32 * k.gnarl; let h = d, q = p;
    for (let i = 1; i <= n; i++) { const t = i / n; h = unit(add(add(h, ball(r), wig * (lv === 0 && i < 2 ? 0.3 : 0.62)), [0, 1, 0], up * 0.42)); if (lv && q[1] + h[1] * L < 1.0 + k.trunk * 0.45) h = unit([h[0], Math.max(h[1], 0.12), h[2]]); q = add(q, h, L / n); P.push(q); W.push(R * (1 - (1 - end) * t) * (lv === 0 ? 1 + 0.55 * Math.exp(-t * 9) : 1)); } limbs.push({ p: P, r: W, lv });
    if (lv < k.kids.length) { const m = k.kids[lv], a0 = r.range(0, TAU); for (let c = 0; c < m; c++) { const t = c === m - 1 ? 1 : k.from[lv] + (1 - k.from[lv]) * ((c + r.range(0.1, 0.8)) / m), f = t * n, i = Math.min(n - 1, f | 0), at = mix3(P[i], P[i + 1], f - i), ax = unit(sub(P[i + 1], P[i])), s = unit(cross(ax, Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(ax, s), az = a0 + c * 2.4 + r.range(-0.3, 0.3), an = (c === m - 1 && lv > 0 ? 0.25 : k.angle[lv]) * r.range(0.75, 1.25), dir = unit(add(add([ax[0] * Math.cos(an), ax[1] * Math.cos(an), ax[2] * Math.cos(an)], s, Math.sin(an) * Math.cos(az)), b, Math.sin(an) * Math.sin(az))); limb(at, dir, k.long[lv] * r.range(0.78, 1.22) * (name === 'pine' && lv === 0 ? 1.25 - 0.5 * t : 1), Math.max(0.012, W[i] * (lv === 0 ? 0.56 : 0.6) * r.range(0.85, 1.1)), lv + 1, 0.45); } }
    if (lv === k.kids.length && lv > 0) { clumps.push({ c: q, d: h, r: k.puff * r.range(0.8, 1.2) }); if (r.chance(0.35)) clumps.push({ c: P[n >> 1], d: h, r: k.puff * r.range(0.55, 0.8) }); }
  };
  for (let s = 0; s < k.stems; s++) { const a = r.range(0, TAU) + (s * TAU) / k.stems, l = k.lean * r.range(0.6, 1.2) * (k.stems > 1 ? 1.3 : 1); limb([k.stems > 1 ? Math.cos(a) * k.r : 0, -0.25, k.stems > 1 ? Math.sin(a) * k.r : 0], unit([Math.cos(a) * l, 1, Math.sin(a) * l]), k.trunk * r.range(0.85, 1.15), k.r * r.range(0.9, 1.1) * (s ? 0.75 : 1), 0, name === 'cypress' ? 0.12 : name === 'pine' ? 0.6 : 0.72); }
  if (name === 'cypress') { const T = limbs[0], H = k.trunk; for (let i = 0; i < 62; i++) { const t = Math.pow((i + r.next()) / 62, 0.86), y = 0.55 + t * (H - 0.9), w = (0.10 + 0.86 * Math.pow(Math.sin(Math.min(1, t * 1.9 + 0.16) * Math.PI * 0.5), 1) * Math.pow(1 - t, 0.62)) * r.range(0.72, 1.05), a = i * 2.4 + r.next(), f = Math.min(8.99, (y / H) * 9), c = mix3(T.p[f | 0], T.p[(f | 0) + 1], f - (f | 0)); clumps.push({ c: [c[0] + Math.cos(a) * w * 0.55, y, c[2] + Math.sin(a) * w * 0.55], d: unit([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), r: (0.3 + w * 0.36) * (1 - 0.45 * t) }); } }
  let mid: P3 = [0, 0, 0], top = 0, rad = 0; for (const c of clumps) mid = add(mid, c.c, 1 / clumps.length); for (const c of clumps) { top = Math.max(top, c.c[1] + c.r); rad = Math.max(rad, Math.hypot(c.c[0], c.c[2]) + c.r); }
  const sway = (p: P3) => Math.pow(sat(p[1] / top), 1.3), big = Math.max(...clumps.map((c) => len(sub(c.c, mid)))) || 1;
  const cards = clumps.flatMap((c) => Array.from({ length: k.n }, () => { const e = ball(r); e[1] = e[1] * k.flat + 0.12; const o = add(c.c, e, c.r * Math.cbrt(r.range(0.12, 1))), out = sub(o, mid), n = unit(add(add(unit(sub(o, add(c.c, [0, -0.35 * c.r, 0]))), unit(out), 0.7), [0, 0.35, 0])), g = unit(add(add(add(add([0, 0, 0], e, 0.9), c.d, 0.45), ball(r), 0.45), [0, -1, 0], k.droop)); const s = unit(cross(g, ball(r))); return { o, g, s, n, sky: 0.42 + 0.58 * Math.pow(sat(len(out) / big), 1.1) * (0.62 + 0.38 * sat(0.5 + 0.8 * e[1])), sway: sway(o), ph: r.next(), q: r.range(0.78, 1.2) * (name === 'cypress' ? 0.45 + 1.1 * c.r : 1) }; })); r.shuffle(cards);
  const lods = ([[k.gnarl > 0.4 ? 9 : 7, 1, 9, 1, 1], [5, 2, 1, name === 'cypress' ? 0.32 : 0.26, name === 'cypress' ? 1.62 : 1.85], [3, 4, 0, name === 'cypress' ? 0.10 : 0.075, name === 'cypress' ? 2.4 : 3.05]] as const).map(([sides, step, deep, share, big_]) => {
    const s = new Soup(); for (const l of limbs) if (l.lv <= deep) s.tube(l, Math.max(3, sides - l.lv * 2), l.lv ? Math.max(1, step) : step === 4 ? 3 : step, (p) => sway(p) * (l.lv ? 1 : 0.7), k.bark, k.gnarl);
    const m = Math.max(24, Math.round(cards.length * share)); for (let i = 0; i < m && i < cards.length; i++) { const c = cards[i], z = k.size * c.q * big_ * (name === 'cypress' && big_ > 1 ? 1 : 1); s.card(add(c.o, c.g, -z * 0.46), c.g, c.s, z, 1, k.leaf, c.n, c.sky, c.sway, c.ph, [k.tint[0] * (0.9 + 0.2 * c.ph), k.tint[1] * (0.92 + 0.16 * c.ph), k.tint[2]]); } return s.geo();
  }); return { lods, h: top, rad, r: k.r };
}

// ------------------------------------------------------------------------------------------
// Where trees stand
// ------------------------------------------------------------------------------------------
export interface Tree { kind: TreeKind; x: number; y: number; z: number; /** trunk radius, metres */ r: number; h: number; s: number; yaw: number; v: number }
type Lay = { y(x: number, z: number): number };
/** Cells of 4 m that a path runs through: nothing takes root there. */
const trod = (() => { let m: Set<number> | null = null; const key = (x: number, z: number) => Math.round(x / 4) * 4096 + Math.round(z / 4); return (x: number, z: number) => { if (!m) { m = new Set(); for (const t of TRACKS) for (let i = 0; i < t.pts.length - 1; i++) { const [ax, az] = t.pts[i], [bx, bz] = t.pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let k = 0; k <= n; k++) { const X = ax + ((bx - ax) * k) / n, Z = az + ((bz - az) * k) / n; for (const [u, v] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) m.add(key(X + u, Z + v)); } } } return m.has(key(x, z)); }; })();
/** Clear of roads, paths, gates, walls, camp, river and sea. */
function clear(x: number, z: number, gap: number): boolean {
  if (shoreS(x, z) < 62 || (x < -232 && Math.abs(z) < 345)) return false; if (cityR(x, z) < 1.13 || roadDist(x, z) < gap + 5 || trod(x, z)) return false; for (const g of Object.values(GATES)) if (Math.hypot(x - g.x, z - g.z) < 20 + gap) return false;
  for (const [fx, fz] of FORDS) if (Math.hypot(x - fx, z - fz) < 24) return false; return riverDist(x, z) > 13.5;
}
const slopeAt = (g: Lay, x: number, z: number) => Math.hypot(g.y(x + 1.5, z) - g.y(x - 1.5, z), g.y(x, z + 1.5) - g.y(x, z - 1.5)) / 3;
/** Every tree that flora plants, always the same. Works without graphics. */
export function plantTrees(ground: Lay): Tree[] {
  const r = new Rng(4711), T: Tree[] = [], far = (x: number, z: number, d: number) => T.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > d * d);
  const put = (kind: TreeKind, x: number, z: number, s = 1) => { T.push({ kind, x, z, y: ground.y(x, z), r: KINDS[kind].r * s, h: 0, s, yaw: r.range(0, TAU), v: T.length % 2 }); };
  put('fig', 262, -70, 1.15); put('olive', 20, 95, 1.35); put('oak', 296, 22); Object.assign(T[2], { v: 2, r: HOLY.r }); // the ones people meet at
  put('olive', -152, -84, 1.1); put('oak', 118, -112, 0.95); put('olive', 172, 82, 1.15); put('plane', -48, -98, 0.9); put('olive', 58, -72, 0.95); put('willow', -112, 62, 1.05);
  const some = (n: number, kind: (i: number) => TreeKind, spot: () => [number, number], gap: number, s0: number, s1: number, ok: (x: number, z: number) => boolean = () => true) => { for (let i = 0, k = 0; i < n && k < n * 30; k++) { const [x, z] = spot(); if (!clear(x, z, 3) || !far(x, z, gap) || !ok(x, z) || slopeAt(ground, x, z) > 0.55) continue; put(kind(i), x, z, r.range(s0, s1)); i++; } };
  const open = (x: number, z: number) => !(x > -222 && x < 285 && Math.abs(z) < 134); // where armies meet
  const orchard = (cx: number, cz: number, nx: number, nz: number, a: number, gap: number, kind: TreeKind, miss: number) => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u = (i - (nx - 1) / 2 + (j % 2) * 0.5) * gap + r.range(-1, 1), v = (j - (nz - 1) / 2) * gap * 0.94 + r.range(-1, 1), x = cx + u * Math.cos(a) - v * Math.sin(a), z = cz + u * Math.sin(a) + v * Math.cos(a); if (r.chance(miss) || !clear(x, z, 2) || !open(x, z) || !far(x, z, 5)) continue; put(kind, x, z, r.range(0.78, 1.18)); } };
  orchard(392, 268, 12, 6, 0.20, 9, 'olive', 0.12); orchard(210, 206, 8, 6, -0.32, 9.5, 'olive', 0.18); orchard(560, 262, 6, 4, -0.45, 9, 'olive', 0.2); orchard(268, 330, 5, 4, 0.5, 7.5, 'fig', 0.3); // under the southern wall
  const bank = (z0: number, z1: number): (() => [number, number]) => () => { const z = r.range(z0, z1); return [riverX(z) + r.sign() * r.range(16.5, 27), z]; };
  some(46, (i) => (i % 3 === 0 ? 'willow' : 'tamarisk'), bank(-440, 460), 5, 0.75, 1.25); some(12, (i) => (i % 4 ? 'plane' : 'oak'), bank(-430, 450), 16, 0.75, 1.05, (_, z) => Math.abs(z) > 110);
  some(38, () => 'olive', () => [r.range(-215, 300), r.range(-330, 330)], 17, 0.8, 1.3, open); some(12, () => 'oak', () => [r.range(-200, 300), r.range(-330, 330)], 26, 0.75, 1.1, open);
  some(92, (i) => (i % 9 === 8 ? 'cypress' : 'pine'), () => [r.range(-330, 660), -330 - 290 * r.next() ** 1.5], 7.5, 0.8, 1.3); some(13, () => 'pine', () => [r.range(-362, -236), r.sign() * r.range(348, 412)], 8, 0.95, 1.3); // the ships' timber came from here
  some(52, (i) => (i % 5 === 4 ? 'pine' : 'oak'), () => [r.range(-300, 690), 345 + 270 * r.next() ** 1.5], 8.5, 0.7, 1.15); const groves: P3[] = [[655, 0, -178], [470, 0, -236], [684, 0, 120], [238, 0, -196], [148, 0, 262]]; for (const [x, , z] of groves) some(5, () => 'cypress', () => [x + r.range(-11, 11), z + r.range(-11, 11)], 3.4, 0.8, 1.2);
  some(16, () => 'olive', () => [r.range(645, 735), r.range(-300, 300)], 11, 0.8, 1.2); return T;
}

// ------------------------------------------------------------------------------------------
// Shading
// ------------------------------------------------------------------------------------------
/** Edges from a picture's opacity that stay as thick far away as they are near. */
const CUT = /* glsl */ `
float cut(float a, vec2 uv, float size, vec3 P, vec3 V){ a *= smoothstep(.02, .30, abs(dot(normalize(cross(dFdx(P), dFdy(P))), V))); vec2 x = dFdx(uv) * size, y = dFdy(uv) * size; a *= 1. + .07 * max(0., .5 * log2(max(dot(x, x), dot(y, y)))); return sat((a - .45) / max(fwidth(a), .02) + .5); }
#ifdef MSAA
  #define CUTOFF(a) if(a < .10) discard;
#else
  #define CUTOFF(a) if(a < .5) discard;
#endif
/** Leaves lie every way, so none of them is the mirror that its average normal would make at a shallow angle: shine as if seen more from the front. */
vec3 dull(vec3 V, vec3 N){ return normalize(V + 2. * N); }
/** sun that has come through a leaf */
vec3 glowThrough(vec3 c, vec3 N, vec3 V, float th, float sh){ float f = .62 + 1.2 * pow(sat(dot(-V, uSunDir)), 4.); return c * vec3(1.30, 1.38, .62) * th * f * sat(.55 - .5 * dot(N, uSunDir)) * uSunCol * sh / PI; }
`;
const TREE_VERT = /* glsl */ `
in vec3 position; in vec4 normal, aux, tint, i0, i1; in vec2 uv; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN; out vec2 vUv; out vec4 vT; flat out int vL; flat out float vF;
void main(){
  float S = i0.w; vec3 q = position * S, n = normal.xyz; q.xz = vec2(q.x * i1.x + q.z * i1.y, q.z * i1.x - q.x * i1.y); n.xz = vec2(n.x * i1.x + n.z * i1.y, n.z * i1.x - n.x * i1.y); vL = int(aux.x * 255. + .5) - 1;
  vec3 w = windAt(i0.xyz + vec3(0, 2, 0)); float k = aux.z * aux.z, f = length(w), ph = aux.w * TAU + dot(i0.xz, vec2(.7, .31)); vec3 P = i0.xyz + q; P += w * k * (.10 + .035 * S * (1. + .4 * sin(uTime * 1.3 + ph * .2)));
  if(vL >= 0) P += (vec3(sin(uTime * 2.1 + ph), .5 * sin(uTime * 2.9 + ph * 1.7), cos(uTime * 1.8 + ph * 1.3)) * .030 + n * sin(uTime * 7.3 + ph * 3.) * .010) * f * (.3 + aux.z);
  vP = P; vN = n; vUv = uv; float hue = i1.z - .5; vT = vec4(tint.rgb * 2. * (1. + vec3(.24, .06, -.10) * hue), aux.y); vF = i1.w; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`;
const TREE_FRAG = /* glsl */ `
in vec3 vP, vN; in vec2 vUv; in vec4 vT; flat in int vL; flat in float vF; layout(location=0) out vec4 o; uniform sampler2DArray uAlb, uNrm, uFol, uFolN;
${GLSL_LIGHT}${GLSL_HAZE}${CUT}
void main(){
  float dz = ign(gl_FragCoord.xy + 31.); if(vF < 1.5 ? dz < vF : dz >= vF - 2.) discard; vec3 toE = uCam - vP; float dist = length(toE); vec3 V = toE / dist, N0 = normalize(vN);
  if(vL < 0){ vec4 a = texture(uAlb, vec3(vUv, ${LAYERS.bark[0]}.)), q = texture(uNrm, vec3(vUv, ${LAYERS.bark[0]}.)); vec3 t = vec3(q.xy * 2. - 1., 0.); t.z = sqrt(max(.05, 1. - dot(t.xy, t.xy))); vec3 N = normalize(cotangent(N0, vP, vUv) * t); Surf s = newSurf(vP, N, V); s.albedo = a.rgb * a.rgb * vT.rgb; s.rough = q.b; s.ao = q.a * vT.a; o = vec4(applyFog(haze(shade(s, shadowAt(vP, N0)), vP, dist), vP), 1.); return; }
  vec4 c = texture(uFol, vec3(vUv, float(vL))); float a = cut(c.a, vUv, 512., vP, V); CUTOFF(a) vec4 q = texture(uFolN, vec3(vUv, float(vL))); vec3 alb = c.rgb * c.rgb * vT.rgb; mat3 M = cotangent(N0, vP, vUv); vec2 t = (q.xy * 2. - 1.) * smoothstep(120., 20., dist); vec3 N = normalize(N0 + (M[0] * t.x + M[1] * t.y) * .75); N = normalize(N + V * max(0., .12 - dot(N, V)));
  Surf s = newSurf(vP, N, dull(V, N)); s.albedo = alb; s.rough = .62; s.f0 = .028; s.ao = vT.a * mix(.62, 1., q.a); float sh = shadowAt(vP + uSunDir * .30, N0) * mix(1., .25 + .55 * vT.a, uShadowInfo[3].w > 0. ? smoothstep(220., 300., dist) : 1.); /* crowns past the shadow map shade themselves by guess */ s.emissive = glowThrough(alb, N, V, q.b, sh) * (.5 + .5 * vT.a) + alb * vec3(1.15, 1.2, .8) * (irradiance(-N0) * .5 + irradiance(vec3(0, 1, 0)) * .25) * s.ao; o = vec4(applyFog(haze(shade(s, sh), vP, dist), vP), a); }`;
const TREE_CAST = /* glsl */ `in vec2 vUv; flat in int vL; uniform sampler2DArray uFol; layout(location=0) out vec4 o; void main(){ if(vL >= 0 && texture(uFol, vec3(vUv, float(vL))).a < .36) discard; o = vec4(1); }`;

/** Grass finds its place by itself: every blade belongs to a tile that repeats around the eye, and asks the ground whether it may grow there. */
const RING = GLSL_LAND + /* glsl */ `
in vec4 inst, lean; uniform mat4 projectionMatrix, viewMatrix; uniform vec4 uRing; uniform float uFoot, uInner; uniform sampler2D uFlat, uMark; uniform vec4 uMarkRect; uniform vec2 uFlatC; // uRing: tile, reach, width, height
vec2 rootXZ(out float r, out bool gone){ vec2 b = inst.xy * uRing.x; b += uRing.x * floor((uCam.xz - b) / uRing.x + .5); r = length(b - uCam.xz); vec4 c = projectionMatrix * viewMatrix * vec4(b.x, uFoot, b.y, 1.); gone = r > uRing.y || c.w < -1.2 || abs(c.x) > c.w * 1.12 + 1.6; return b; }
struct Site { float grass, bare, green, trod, char_, blood, rich, bank, tone, s; vec4 L, n1, n2; };
Site siteAt(vec2 b, float y){ Site q; vec2 uv = landUV(b); float in_ = landIn(b); q.L = mix(vec4(0, 0, 200, 200), textureLod(uLand, uv, 0.), in_); vec4 pl = textureLod(uPlace, uv, 0.) * in_; q.n1 = textureLod(uNoi, b / 260., 0.); q.n2 = textureLod(uNoi, b / 37. + vec2(.31, .12), 0.); vec4 n0 = textureLod(uNoi, b / 2900. + .37, 0.); q.s = shoreS(b); float jag = q.n2.r - .5;
  vec4 mk = vec4(0); if(uMarkRect.w > 0.){ vec2 g = (b - uMarkRect.xy) * uMarkRect.z; if(max(abs(g.x), abs(g.y)) < .48) mk = textureLod(uMark, g + .5, 0.); } vec2 fc = abs(b - uFlatC); q.trod = max(max(mk.g, min(1., fieldTrod(b) * 1.15)), textureLod(uFlat, b / 64., 0.).r * step(max(fc.x, fc.y), 30.)); q.char_ = mk.b; q.blood = mk.r;
  vec2 e = abs(b - vec2(474, 0)) / vec2(170, 200); float city = pow(pow(e.x, 2.4) + pow(e.y, 2.4), 1. / 2.4), camp = smoothstep(.25, .75, pl.g + jag * .5); q.bare = bareAt(n0, q.n1, q.n2); float way = smoothstep(4.6, 2.9, abs(q.L.w) + jag * 2.2) * step(-318., b.x);
  q.bank = smoothstep(21., 15.5, q.L.z + jag * 7.) * smoothstep(1.7, .8, y - riverY(b.y) + jag); float beach = smoothstep(62., 44., q.s + jag * 20.); float dune = smoothstep(26., 40., q.s) * smoothstep(.52, .74, q.n2.g) * .55; float open_ = (1. - camp) * (1. - way) * smoothstep(1.02, 1.05, city) * (1. - q.bank);
  q.grass = open_ * mix(1. - q.bare * .93, dune, beach) * smoothstep(.36, .24, 1. - sqrt(max(0., 1. - dot(q.L.xy, q.L.xy)))); q.rich = sat(.35 + .9 * (q.n1.g - .3) + .35 * jag); q.green = greenAt(q.L.z, b.y, n0, q.n1, q.n2); q.tone = n0.r * .30 + q.n1.r * .42 + q.n2.r * .28; return q; }
vec3 countryTint(Site q){ return mix(vec3(.76, .72, .66), vec3(1.20, 1.15, 1.06), q.tone); }
`;
const GRASS_VERT = RING + /* glsl */ `
in vec2 position; uniform vec3 uSunDir; out vec3 vP, vN, vC; out float vH;
void main(){
  gl_Position = vec4(2, 2, 2, 1); float r; bool gone; vec2 b = rootXZ(r, gone); if(gone) return; float y = landH(b); Site q = siteAt(b, y); float edge = smoothstep(uRing.y, uRing.y * .62, r); if(q.grass * mix(.35, 1., q.rich) * edge * smoothstep(uInner * .45, uInner, r) * 1.04 < inst.z || q.char_ > .5) return;
  float t = position.y, sd = inst.w; bool stalk = lean.w > .93; float H = uRing.w * mix(.55, 1.15, sd) * mix(.55, 1.45, q.rich * q.rich) * (1. - .50 * q.bare) * (.72 + .5 * lean.z) * mix(.75, 1., edge) * (stalk ? 1.45 : 1.); float flat_ = sat(q.trod * 1.5 - sd * .35);
  vec2 dir = normalize(lean.xy * 2. - 1. + 1e-3); vec3 w = windAt(vec3(b.x, y, b.y)); vec2 bend = dir * (.18 + .42 * sd) + w.xz * (.30 + .25 * sd) * (1. - .7 * flat_); bend += dir * flat_ * 2.6 + sin(uTime * (3.1 + sd * 2.) + sd * 40.) * .035 * length(w) * dir.yx; float bl = length(bend), up = 1. / sqrt(1. + bl * bl);
  vec3 tip = vec3(bend.x * up, up, bend.y * up) * H, mid = vec3(bend.x * .16 * up, max(.22, mix(.62, .10, flat_)), bend.y * .16 * up) * H; float u = 1. - t; vec3 p = mid * 2. * u * t + tip * t * t, d = normalize(mid * 2. * (1. - 2. * t) + tip * 2. * t + vec3(0, 1e-3, 0));
  vec3 P = vec3(b.x, y - .015, b.y) + p, V = normalize(uCam - P), side = normalize(cross(d, V)); vec2 yaw = vec2(cos(sd * 61.), sin(sd * 61.)); side = normalize(mix(vec3(yaw.x, 0., yaw.y) * sign(dot(vec3(yaw.x, 0., yaw.y), side) + 1e-4), side, .62));
  float wd = uRing.z * (.75 + .6 * lean.z) * mix(.40, 1.05, sat(H * 2.9 - .15)) * (stalk ? (t > .60 ? 1.55 * sin(sat((t - .58) / .42) * 2.9) : .34) : 1. - t * t * .82); P += side * position.x * wd; vP = P; vec3 g = vec3(q.L.x, 0., q.L.y); g.y = sqrt(max(.05, 1. - dot(g, g))); vN = normalize(g * (.46 + .75 * max(uSunDir.y, 0.)) + cross(side, d) * sign(dot(cross(side, d), V) + 1e-4) * .70 + side * position.x * .45);
  vec3 c = mix(vec3(.205, .160, .088), vec3(.410, .332, .200), sat(sd * .65 + t * .45)); if(lean.w < .16) c = vec3(.27, .245, .20); if(stalk) c = mix(vec3(.33, .265, .155), vec3(.42, .345, .22), t); c *= countryTint(q); c = mix(c, dot(c, vec3(.3, .55, .15)) * vec3(.80, 1.06, .42), q.green * (.95 - .45 * t)); c = mix(c, c * vec3(.30, .050, .034), sat(q.blood * 1.7 - .2 - t * .7 * sd)); vC = c; vH = mix(t, 1., flat_ * .6); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`;
const GRASS_FRAG = /* glsl */ `
in vec3 vP, vN, vC; in float vH; layout(location=0) out vec4 o; ${GLSL_LIGHT}${CUT}
void main(){ vec3 V = normalize(uCam - vP), N = normalize(vN); N = normalize(N + V * max(0., .12 - dot(N, V))); Surf s = newSurf(vP, N, dull(V, N)); s.albedo = vC * (1. - .35 * uWet); s.rough = mix(.66, .35, uWet); s.f0 = .028; s.ao = mix(.30, 1., sat(vH * 1.35)); float sh = shadowAt(vP, vec3(0, 1, 0)) * mix(.38, 1., sat(vH * 1.5)); s.emissive = glowThrough(vC, N, V, .62, sh) * (.25 + .75 * vH); o = vec4(applyFog(shade(s, sh), vP), 0.); }`;
const HERB_VERT = RING + /* glsl */ `
in vec3 position; in vec2 uv; out vec3 vP, vN; out vec2 vUv; out vec4 vT; flat out int vL; flat out float vF;
void main(){ gl_Position = vec4(2, 2, 2, 1); float r; bool gone; vec2 b = rootXZ(r, gone); if(gone) return; float y = landH(b); Site q = siteAt(b, y); int k = lean.w < .36 ? 0 : lean.w < .56 ? 1 : lean.w < .92 ? 2 : 3; vec4 co = textureLod(uNoi, b / 53. + float(k) * .27, 0.); float may = q.grass * smoothstep(.55, .92, co.r) * (k == 0 ? .30 + .55 * q.bare : k == 3 ? .05 + q.green * 1.2 : k == 1 ? .12 + .5 * q.green : .55 * q.rich); if(may * smoothstep(uRing.y, uRing.y * .7, r) < inst.z || q.char_ > .4 || q.trod > .55) return;
  float S = (k == 0 ? .78 : k == 1 ? 1.12 : k == 2 ? .74 : .46) * (.7 + .6 * inst.w); vec3 p = position * S; float a = lean.x * TAU, c = cos(a), s = sin(a); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); vec3 w = windAt(vec3(b.x, y, b.y)); p.xz += w.xz * uv.y * uv.y * S * (k == 0 ? .06 : .20) + (lean.yz - .5) * uv.y * .22 * S;
  vP = vec3(b.x, y - .02, b.y) + p; vN = normalize(vec3(position.x * .8, 1.1, position.z * .8)); vUv = (uv + vec2(k & 1, k >> 1)) * .5; vL = ${SPRAY.herbs}; vT = vec4(mix(countryTint(q), vec3(1), .5) * (k == 2 ? vec3(.80, .74, .62) : vec3(1)), .35 + .65 * uv.y); vF = 0.; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const STONE_VERT = RING + /* glsl */ `
in vec3 position; out vec3 vP, vN, vQ; out vec4 vT; flat out float vF;
void main(){ gl_Position = vec4(2, 2, 2, 1); float r; bool gone; vec2 b = rootXZ(r, gone); if(gone) return; float y = landH(b); Site q = siteAt(b, y); vec2 e = abs(b - vec2(474, 0)) / vec2(170, 200); if(pow(e.x, 2.4) + pow(e.y, 2.4) < 1.06 || q.s < 3.) return; float shingle = max(q.bank, .5 * smoothstep(30., 10., q.s)), may = .10 + .55 * q.bare + .8 * shingle + .20 * smoothstep(6., 4., abs(q.L.w)); if(may * smoothstep(uRing.y, uRing.y * .7, r) < inst.z) return;
  float S = mix(.010, .050, pow(inst.w, 5.)) * mix(1., 1.5, shingle); vec3 k = vec3(1. + .6 * lean.x, .55 + .4 * lean.y, .8 + .3 * lean.z), p = position * k; float a = lean.w * 40., c = cos(a), s = sin(a); mat2 R = mat2(c, s, -s, c); p.xz = R * p.xz; vec3 n = position / k; n.xz = R * n.xz; vN = normalize(n); vQ = position; vP = vec3(b.x, y + S * .12, b.y) + p * S; vT = vec4(mix(vec3(.36, .325, .265), vec3(.215, .20, .175), lean.w) * mix(vec3(1), vec3(1.08, .95, .84), step(.7, lean.z)), sat(position.y * .6 + .7)); vF = -1.; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const ROCK_VERT = /* glsl */ `
in vec3 position; in vec4 normal, i0, i1; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP, vN, vQ; out vec4 vT; flat out float vF;
void main(){ vec3 q = position * i0.w, n = normal.xyz; q.xz = vec2(q.x * i1.x + q.z * i1.y, q.z * i1.x - q.x * i1.y); n.xz = vec2(n.x * i1.x + n.z * i1.y, n.z * i1.x - n.x * i1.y); vP = i0.xyz + q; vN = n; vQ = position * i0.w + i1.z * 37.; vT = vec4(mix(vec3(1.06, 1., .90), vec3(.88, .88, .88), i1.z), q.y); vF = i1.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const ROCK_FRAG = /* glsl */ `
in vec3 vP, vN, vQ; in vec4 vT; flat in float vF; layout(location=0) out vec4 o; uniform sampler2DArray uAlb, uNrm; uniform sampler2D uNoi; ${GLSL_LIGHT}${GLSL_HAZE}
void main(){ vec3 toE = uCam - vP; float dist = length(toE); vec3 V = toE / dist, N0 = normalize(vN); Surf s = newSurf(vP, N0, V);
  if(vF < -.5){ s.N = normalize(mix(N0, normalize(cross(dFdx(vP), dFdy(vP))), .55)); s.albedo = vT.rgb * (.85 + .3 * vnoise3(vQ * 5.)); s.rough = .82; s.ao = vT.a; o = vec4(applyFog(shade(s, shadowAt(vP, N0)), vP), 0.); return; } // a pebble
  float dz = ign(gl_FragCoord.xy + 31.); if(vF < 1.5 ? dz < vF : dz >= vF - 2.) discard; vec3 w = pow(abs(N0), vec3(4.)); w /= w.x + w.y + w.z; vec4 a = vec4(0), q = vec4(0); vec3 t = vec3(0); const float K = .30; vec2 u[3] = vec2[3](vQ.zy, vQ.xz, vQ.xy);
  for(int i = 0; i < 3; i++){ float k = w[i]; if(k < .08) continue; vec4 c = texture(uAlb, vec3(u[i] * K, ${LAYERS.rock[0]}.)), e = texture(uNrm, vec3(u[i] * K, ${LAYERS.rock[0]}.)); a += vec4(c.rgb * c.rgb, c.a) * k; q += e * k; vec2 m = (e.xy * 2. - 1.) * k; t += i == 0 ? vec3(0., m.y, m.x) : i == 1 ? vec3(m.x, 0., m.y) : vec3(m.x, m.y, 0.); }
  float W = 0.; for(int i = 0; i < 3; i++) if(w[i] >= .08) W += w[i]; a /= W; q /= W; vec3 N = normalize(N0 + t / W * .8); float low = smoothstep(.34, .0, vT.a + (a.a - .5) * .3), lichen = smoothstep(.58, .72, texture(uNoi, vQ.xz * .21 + vQ.y * .13).r) * sat(N0.y + .3);
  vec3 alb = a.rgb * vT.rgb * .92; alb = mix(alb, vec3(.36, .33, .20), lichen * .35); alb = mix(alb, vec3(.30, .235, .155), low * .75); s.N = N; s.albedo = alb * (1. - .4 * uWet); s.rough = mix(q.b, .4, uWet * .6); s.ao = q.a * mix(1., .55, low); o = vec4(applyFog(haze(shade(s, shadowAt(vP, N0)), vP, dist), vP), 0.); }`;

// ------------------------------------------------------------------------------------------
// Things that stand in one place, drawn many at a time
// ------------------------------------------------------------------------------------------
interface Item { x: number; y: number; z: number; s: number; yaw: number }
interface Drawn { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; a: THREE.InstancedBufferAttribute; b: THREE.InstancedBufferAttribute; n: number }
const _f = new THREE.Frustum(), _m = new THREE.Matrix4();
class Grove {
  private it: Float32Array; private n: number; private L: Drawn[]; private C: { d: Drawn; reach: number }[]; private D: number[]; private h: number; private rad: number;
  /** D: where each level of detail gives way to the next; the last is where the thing is no longer drawn. cast: [level, reach in metres, cascades] */
  constructor(view: View, mat: THREE.Material, castMat: THREE.Material, lods: THREE.BufferGeometry[], items: Item[], D: number[], h: number, rad: number, cast: [number, number, number[]][]) {
    const n = (this.n = items.length); this.D = D; this.h = h; this.rad = rad; this.it = new Float32Array(n * 7); items.forEach((t, i) => this.it.set([t.x, t.y, t.z, t.s, Math.cos(t.yaw), Math.sin(t.yaw), (t.yaw * 7.13) % 1], i * 7));
    const make = (g: THREE.BufferGeometry, m: THREE.Material): Drawn => { const geo = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(g.attributes)) geo.setAttribute(k, g.attributes[k]); geo.setIndex(g.index); const at = () => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), a = at(), b = at(); geo.setAttribute('i0', a); geo.setAttribute('i1', b); geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere(); const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; return { mesh, geo, a, b, n: 0 }; };
    this.L = lods.map((g) => { const d = make(g, mat); view.scene.add(d.mesh); return d; }); this.C = cast.map(([l, reach, c]) => { const d = make(lods[l], castMat); Shadows.only(d.mesh, ...c); view.shadows.casters.add(d.mesh); return { d, reach }; });
  }
  private put(d: Drawn, i: number, w: number) { const o = d.n++ * 4, k = i * 7, a = d.a.array, b = d.b.array, t = this.it; a[o] = t[k]; a[o + 1] = t[k + 1]; a[o + 2] = t[k + 2]; a[o + 3] = t[k + 3]; b[o] = t[k + 4]; b[o + 1] = t[k + 5]; b[o + 2] = t[k + 6]; b[o + 3] = w; }
  private done(d: Drawn) { d.geo.instanceCount = d.n; d.mesh.visible = d.n > 0; if (!d.n) return; for (const q of [d.a, d.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, d.n * 4); q.needsUpdate = true; } }
  update(p: Float32Array, ex: number, ey: number, ez: number, focus: THREE.Vector3, moved: boolean, sx: number, sz: number) {
    const { it, D, L } = this, last = D.length - 1; for (const l of L) l.n = 0;
    for (let i = 0; i < this.n; i++) {
      const k = i * 7, x = it[k], z = it[k + 2], s = it[k + 3], y = it[k + 1] + this.h * s * 0.5, R = Math.hypot(this.rad, this.h * 0.5) * s, d = Math.sqrt((x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2); if (d > D[last] + R) continue; let out = false; for (let q = 0; q < 24; q += 4) if (p[q] * x + p[q + 1] * y + p[q + 2] * z + p[q + 3] < -R) { out = true; break; } if (out) continue;
      let l = 0; while (l < last && d > D[l]) l++; if (l > last) continue; const t = sat((d / D[l] - 0.88) / 0.12); if (l === last && t >= 1) continue; this.put(L[l], i, t); if (t > 0 && l < last) this.put(L[l + 1], i, 2 + t);
    }
    for (const l of L) this.done(l); if (!moved) return;
    for (const c of this.C) { c.d.n = 0; const r = c.reach, cx = focus.x + sx * r * 0.4, cz = focus.z + sz * r * 0.4; for (let i = 0; i < this.n; i++) if ((it[i * 7] - cx) ** 2 + (it[i * 7 + 2] - cz) ** 2 < r * r) this.put(c.d, i, 0); this.done(c.d); }
  }
  get tris() { return this.L.reduce((n, l) => n + ((l.geo.index?.count ?? l.geo.attributes.position.count) / 3) * l.n, 0); }
}

/** A boulder: a ball cut by planes and gnawed by weather. */
function boulder(seed: number, detail: number): THREE.BufferGeometry {
  const r = new Rng(seed), cuts = Array.from({ length: 13 }, () => ({ n: ball(r), d: r.range(0.62, 0.98) })), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map<string, number>(), P: number[] = [], I: number[] = [];
  for (let i = 0; i < p.count; i++) { const v = unit([p.getX(i), p.getY(i), p.getZ(i)]), key = v.map((a) => Math.round(a * 4000)).join(); let k = seen.get(key); if (k === undefined) { let d = 1.1; for (const c of cuts) { const q = v[0] * c.n[0] + v[1] * c.n[1] + v[2] * c.n[2]; if (q > 0.05) d = Math.min(d, c.d / q); } d *= 1 + 0.045 * Math.sin(v[0] * 9 + seed) * Math.sin(v[1] * 11 + 1) + 0.03 * Math.sin(v[2] * 17 + v[0] * 13); k = P.length / 3; P.push(v[0] * d, (v[1] * 0.74 + 0.30) * d, v[2] * d * 0.86); seen.set(key, k); } I.push(k); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); o.setIndex(I); o.computeVertexNormals(); const N = o.attributes.normal, q = new Int8Array((P.length / 3) * 4); for (let i = 0; i < N.count; i++) { q[i * 4] = N.getX(i) * 127; q[i * 4 + 1] = N.getY(i) * 127; q[i * 4 + 2] = N.getZ(i) * 127; } o.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.dispose(); return o;
}
/** Low growth: 0 lentisk, 1 thorn cushion, 2 broom */
function shrub(kind: number, share: number, big: number): THREE.BufferGeometry {
  const r = new Rng(900 + kind), s = new Soup(), [spray, tint, w, h, n, z] = ([[SPRAY.oak, [0.78, 0.86, 0.72], 0.95, 0.75, 84, 0.62], [SPRAY.tamarisk, [1.25, 1.05, 0.80], 0.62, 0.36, 60, 0.42], [SPRAY.cypress, [1.5, 1.55, 1.1], 0.55, 0.85, 56, 0.85]] as [number, P3, number, number, number, number][])[kind], lobes = Array.from({ length: 4 }, () => ({ c: [r.range(-0.5, 0.5) * w, 0, r.range(-0.5, 0.5) * w] as P3, k: r.range(0.6, 1) }));
  const cards = Array.from({ length: n }, (_, i) => { const l = lobes[i % 4], a = r.range(0, TAU), e = Math.acos(r.range(0.02, 1)), d: P3 = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)], q = r.range(0.45, 1) * l.k; return { o: [l.c[0] + d[0] * w * q * 0.8, d[1] * h * q, l.c[2] + d[2] * w * q * 0.8] as P3, d, q, ph: r.next(), sp: ball(r) }; });
  for (let i = 0; i < Math.round(n * share); i++) { const c = cards[i], g = unit(add(add(c.d, [0, kind === 2 ? 1.6 : 0.6, 0]), c.sp, 0.35)), Z = z * big * (0.8 + 0.4 * c.ph); s.card(add(c.o, g, -Z * 0.42), g, unit(cross(g, c.sp)), Z, 1, spray, unit(add(c.d, [0, 0.55, 0])), 0.30 + 0.70 * c.q * (0.4 + 0.6 * c.d[1]), 0.25 + 0.4 * c.d[1], c.ph, [tint[0] * (0.88 + 0.24 * c.ph), tint[1] * (0.9 + 0.2 * c.ph), tint[2]]); } return s.geo();
}
function reedClump(cards: number, wide: number): THREE.BufferGeometry { const r = new Rng(55), s = new Soup(); for (let i = 0; i < cards; i++) { const a = (i / cards) * Math.PI + r.range(-0.2, 0.2), H = r.range(1.5, 2.6), sd: P3 = [Math.cos(a), 0, Math.sin(a)], n: P3 = [-sd[2], 0, sd[0]], o = add([r.range(-0.28, 0.28), -0.12, r.range(-0.28, 0.28)], n, r.range(-0.2, 0.2)), u = i % 2 ? 0.5 : 0; s.card(o, unit([r.range(-0.08, 0.08), 1, r.range(-0.08, 0.08)]), sd, H, 0.5 * wide, SPRAY.reeds, unit(add([sd[0] * 0.2, 0.8, sd[2] * 0.2], n, 0.35)), 0.72, 0.9, r.next(), [1, 1, 1], [u + 0.004, 0, u + 0.496, 1]); } return s.geo(); }

const NF = 256, FC = 0.25; // trodden grass: cells of 25 cm that wrap every 64 m

export class Flora {
  readonly trees: Tree[]; private view: View; private ground: Lay & { surf?(x: number, z: number): number }; private groves: Grove[] = []; private rings: THREE.Mesh[] = []; private uFoot = { value: 0 }; private uFlatC = { value: new THREE.Vector2() }; private flat = new Uint8Array(NF * NF); private flatTex: THREE.DataTexture; private dirty = false; private at = new THREE.Vector3(1e9, 0, 0); private sun = new THREE.Vector3(); private ci = 1e9; private cj = 1e9; private heal = 0; private P = new Float32Array(24);
  constructor(view: View, ground: { y(x: number, z: number): number; surf?(x: number, z: number): number }, solids: Solids, quality: number) {
    this.view = view; this.ground = ground; const gl = view.gl, fol = paintSprays(gl, view.q.tier === 0 ? 256 : 512), msaa = view.post.opt.samples > 0, defs: Record<string, number> = msaa ? { MSAA: 1 } : {}, far = 0.7 + 0.3 * Math.min(1.4, quality);
    this.flatTex = new THREE.DataTexture(this.flat, NF, NF, THREE.RedFormat, THREE.UnsignedByteType); this.flatTex.wrapS = this.flatTex.wrapT = THREE.RepeatWrapping; this.flatTex.minFilter = this.flatTex.magFilter = THREE.LinearFilter; this.flatTex.needsUpdate = true;
    // The frame's alpha channel says "figure, not ground" to the vase painter: leaves use alpha for their edges only and must leave none behind.
    const leafy = (m: THREE.RawShaderMaterial) => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendSrcAlpha = m.blendDstAlpha = THREE.ZeroFactor; return m; };
    const u = lit({ ...LAND, ...TEX, ...fol, uFlat: { value: this.flatTex }, uFlatC: this.uFlatC, uFoot: this.uFoot } as Uniforms), leaf = leafy(material({ vertex: TREE_VERT, fragment: TREE_FRAG, uniforms: u, side: THREE.DoubleSide, name: 'leaf', defines: defs, alphaToCoverage: msaa })), leafCast = material({ vertex: TREE_VERT, fragment: TREE_CAST, uniforms: u, side: THREE.DoubleSide, name: 'leaf-shadow', polygonOffset: 2 }), stone = material({ vertex: ROCK_VERT, fragment: ROCK_FRAG, uniforms: u, name: 'boulder' }), stoneCast = material({ vertex: ROCK_VERT, fragment: 'layout(location=0) out vec4 o; void main(){ o = vec4(1); }', uniforms: u, name: 'boulder-shadow', side: THREE.BackSide });
    const grove = (m: THREE.Material, c: THREE.Material, lods: THREE.BufferGeometry[], it: Item[], D: number[], h: number, rad: number, cast: [number, number, number[]][]) => { if (it.length) this.groves.push(new Grove(view, m, c, lods, it, D, h, rad, cast)); };

    // trees
    const T = (this.trees = plantTrees(ground)); (Object.keys(KINDS) as TreeKind[]).forEach((k, i) => { for (let v = 0; v < 3; v++) { const mine = T.filter((t) => t.kind === k && t.v === v); if (!mine.length) continue; const m = grow(v === 2 ? HOLY : KINDS[k], k, 101 + i * 17 + v); for (const t of mine) t.h = m.h * t.s; grove(leaf, leafCast, m.lods, mine, [30 * far * (v === 2 ? 1.5 : 1), 105 * far * (v === 2 ? 1.5 : 1), 2600], m.h, m.rad, [[1, 105, [0, 1, 2]], [2, 430, [3]]]); } });
    for (const t of T) solids.cyl(t.x, t.z, t.r * (t.kind === 'tamarisk' || t.kind === 'fig' ? 1.9 : 1.02), t.y - 0.5, t.y + Math.min(3.2, KINDS[t.kind].trunk * t.s + 0.6), { soft: true, surf: SURF.wood });

    // scrub, reeds, stones
    const r = new Rng(815), taken = (x: number, z: number, d: number) => T.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < d * d), field_ = (x: number, z: number) => x > -222 && x < 285 && Math.abs(z) < 134, scrub: Item[][] = [[], [], []];
    for (let k = 0; k < 9000 && scrub[0].length + scrub[1].length + scrub[2].length < 1050; k++) { const x = r.range(-370, 735), z = r.range(-620, 600), n = landNoise(x / 118 + 0.2, z / 118 + 0.2, 2), hill = Math.abs(z) > 320 || cityR(x, z) < 1.7; if (n > (field_(x, z) ? 0.05 : hill ? 0.42 : 0.18) || (shoreS(x, z) < 62) || !clear(x, z, 0) || taken(x, z, 1.8)) continue; const c = landNoise(x / 260, z / 260, 1), i = c < 0.42 ? 0 : c < 0.8 ? 1 : 2; scrub[field_(x, z) ? 1 : i].push({ x, z, y: ground.y(x, z) - 0.05, s: r.range(0.6, 1.35), yaw: r.range(0, TAU) }); }
    scrub.forEach((s, i) => grove(leaf, leafCast, [shrub(i, 1, 1), shrub(i, 0.2, 1.9)], s, [24 * far, 190 * far], 1.1, 1.3, [[1, 60, [0, 1, 2]]]));
    const reeds: Item[] = []; for (let k = 0; k < 90 && reeds.length < 1900; k++) { const z0 = r.range(-470, 470), sd = r.sign(), L = r.range(5, 20), n = Math.round(L * r.range(3.2, 5)); if (FORDS.some(([, b]) => Math.abs(z0 - b) < 20 + L)) continue; for (let q = 0; q < n; q++) { const u = r.range(-1, 1), z = z0 + u * L, x = riverX(z) + sd * (10.6 + (r.next() + r.next() - 0.4) * 2.6 * (1.1 - u * u)), y = ground.y(x, z), w = RIVER_Y(x, z); if (y < w - 0.5 || y > w + 0.8) continue; reeds.push({ x, y, z, s: r.range(0.55, 1.05) * (1.05 - 0.45 * u * u), yaw: r.range(0, TAU) }); } }
    grove(leaf, leafCast, [reedClump(5, 1), reedClump(2, 1.25)], reeds, [38 * far, 330 * far], 2.4, 0.8, [[1, 90, [0, 1, 2]]]);
    const rocks: Item[][] = [[], [], []]; for (let k = 0, n = 0; k < 9000 && n < 420; k++) { const x = r.range(-300, 735), z = r.range(-560, 560), st = slopeAt(ground, x, z), rd = riverDist(x, z), hill = Math.abs(z) > 330; if (r.next() > (field_(x, z) ? 0.035 : hill ? 0.35 + st : cityR(x, z) < 1.8 ? 0.4 : rd < 26 ? 0.55 : 0.08)) continue; if (shoreS(x, z) < 62 || (x < -232 && Math.abs(z) < 345) || cityR(x, z) < 1.09 || roadDist(x, z) < 6 || rd < 10 || trod(x, z) || taken(x, z, 2) || Object.values(GATES).some((g) => Math.hypot(x - g.x, z - g.z) < 16)) continue; const m = 1 + r.int(0, 3), big = r.next() ** 3 * (hill ? 1.7 : 0.95) + 0.22; for (let q = 0; q < m; q++) { const s = big * (q ? r.range(0.25, 0.6) : 1), a = r.range(0, TAU), d = q ? big * r.range(1, 2) : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = ground.y(X, Z) - s * r.range(0.12, 0.3); rocks[n % 3].push({ x: X, y, z: Z, s, yaw: r.range(0, TAU) }); n++; if (s > 0.34) solids.cyl(X, Z, s * 0.86, y - 0.3, y + s * 0.92, { surf: SURF.stone }); } }
    rocks.forEach((s, i) => grove(stone, stoneCast, [boulder(31 + i, 3), boulder(31 + i, 1)], s, [26 * far, 620], 1.1, 1.1, [[1, 75, [0, 1, 2]]]));

    // grass, herbs and pebbles around the eye
    const ring = (vert: string, frag: string, g: THREE.BufferGeometry, n: number, tile: number, reach: number, w: number, h: number, tuft: number, o: { spread?: number; cut?: boolean; inner?: number; seed: number }) => {
      const q = new Rng(o.seed), I = new Uint16Array(n * 4), E = new Uint8Array(n * 4); let cx = 0, cz = 0, cs = 0; for (let i = 0; i < n; i++) { if (i % tuft === 0) { cx = q.next(); cz = q.next(); cs = q.next(); } const a = q.range(0, TAU), d = tuft > 1 ? ((o.spread ?? 0.1) * Math.sqrt(q.next())) / tile : 0, x = (cx + Math.cos(a) * d + 1) % 1, z = (cz + Math.sin(a) * d + 1) % 1; I.set([x * 65535, z * 65535, sat(cs * 0.94 + q.range(0, 0.06)) * 65535, q.next() * 65535], i * 4); const b = a + q.range(-0.9, 0.9); E.set([(Math.cos(b) * 0.5 + 0.5) * 255, (Math.sin(b) * 0.5 + 0.5) * 255, q.next() * 255, q.next() * 255], i * 4); if (tuft === 1 && !o.cut) E.set([q.next() * 255, q.next() * 255], i * 4); }
      const geo = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(g.attributes)) geo.setAttribute(k, g.attributes[k]); geo.setIndex(g.index); geo.setAttribute('inst', new THREE.InstancedBufferAttribute(I, 4, true)); geo.setAttribute('lean', new THREE.InstancedBufferAttribute(E, 4, true)); geo.instanceCount = n; geo.boundingSphere = new THREE.Sphere(); const m = material({ vertex: vert, fragment: frag, uniforms: { ...u, uRing: { value: new THREE.Vector4(tile, reach, w, h) }, uInner: { value: o.inner ?? 1e-3 } }, side: THREE.DoubleSide, name: `ring-${tile}`, defines: o.cut ? defs : { SHADOW_CHEAP: 1 }, alphaToCoverage: !!o.cut && msaa }); if (o.cut) leafy(m); const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; view.scene.add(mesh); this.rings.push(mesh);
    };
    const blade = (ts: number[]) => { const P: number[] = [], I: number[] = []; for (const t of ts) P.push(-1, t, 1, t); P.push(0, 1); for (let i = 0; i < ts.length - 1; i++) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); const k = 2 * ts.length - 2; I.push(k, k + 1, k + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 2)); g.setIndex(I); return g; }, Q = (n: number) => Math.round(n * quality);
    ring(GRASS_VERT, GRASS_FRAG, blade([0, 0.42, 0.76]), Q(47000), 16, 8, 0.0042, 0.38, 14, { spread: 0.13, seed: 1 }); ring(GRASS_VERT, GRASS_FRAG, blade([0, 0.55]), Q(68000), 44, 22, 0.0086, 0.40, 8, { spread: 0.17, inner: 6.4, seed: 2 }); ring(GRASS_VERT, GRASS_FRAG, blade([0]), Q(84000), 116, 58, 0.026, 0.42, 3, { spread: 0.25, inner: 17, seed: 3 }); ring(GRASS_VERT, GRASS_FRAG, blade([0]), Q(32000), 340, 170, 0.135, 0.50, 6, { spread: 0.55, inner: 52, seed: 6 });
    const X = new THREE.BufferGeometry(); X.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, 0, 0, -0.5, 0, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5], 3)); X.setAttribute('uv', new THREE.Float32BufferAttribute([0.01, 0, 0.99, 0, 0.99, 0.99, 0.01, 0.99, 0.01, 0, 0.99, 0, 0.99, 0.99, 0.01, 0.99], 2)); X.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    ring(HERB_VERT, TREE_FRAG, X, Q(7400), 72, 36, 1, 1, 1, { seed: 4, cut: true }); const pg = new THREE.BufferGeometry(); { const v: P3[] = [[0, 1, 0.1], [0, -0.7, 0]], I: number[] = [], P: number[] = []; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; v.push([Math.cos(a) * (0.9 + 0.14 * Math.sin(i * 2.3)), 0.18 * Math.sin(i * 1.9), Math.sin(a) * (0.9 + 0.14 * Math.cos(i * 3.1))]); I.push(0, 2 + ((i + 1) % 5), 2 + i, 1, 2 + i, 2 + ((i + 1) % 5)); } for (const i of I) P.push(...v[i]); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); } ring(STONE_VERT, ROCK_FRAG, pg, Q(4200), 22, 11, 1, 1, 1, { seed: 5 });
  }
  /** Tread grass down around a point; it rises again over a minute or so. */
  flatten(x: number, z: number, r: number) {
    const c = this.uFlatC.value; if (Math.abs(x - c.x) > 29 || Math.abs(z - c.y) > 29) return; const i0 = Math.floor((x - r) / FC), i1 = Math.ceil((x + r) / FC), j0 = Math.floor((z - r) / FC), j1 = Math.ceil((z + r) / FC);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i + 0.5) * FC - x, (j + 0.5) * FC - z) / r; if (d >= 1) continue; const k = (((j % NF) + NF) % NF) * NF + (((i % NF) + NF) % NF), v = Math.min(255, 330 * (1 - d * d)); if (v > this.flat[k]) { this.flat[k] = v; this.dirty = true; } }
  }
  /** Call once a frame, after the camera has been placed. */
  update(focus: THREE.Vector3) {
    const cam = this.view.cam; cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); _f.planes.forEach((q, i) => this.P.set([q.normal.x, q.normal.y, q.normal.z, q.constant], i * 4)); this.uFoot.value = this.ground.y(e[12], e[14]);
    const s = G.uSunDir.value, h = Math.hypot(s.x, s.z) || 1, low = smooth((0.7 - s.y) / 0.5), moved = this.at.distanceToSquared(focus) > 9 || this.sun.distanceToSquared(s) > 1e-5; if (moved) { this.at.copy(focus); this.sun.copy(s); } for (const g of this.groves) g.update(this.P, e[12], e[13], e[14], focus, moved, (s.x / h) * low, (s.z / h) * low); const high = e[13] - this.uFoot.value; for (const m of this.rings) m.visible = high < 70;
    // the trodden patch travels with the eye: cells that come round again are fresh ground
    const ci = Math.floor(e[12] / FC), cj = Math.floor(e[14] / FC); if (ci !== this.ci || cj !== this.cj) { const di = ci - this.ci, dj = cj - this.cj; if (Math.abs(di) >= NF || Math.abs(dj) >= NF) this.flat.fill(0); else { const w = (a: number) => ((a % NF) + NF) % NF; for (let q = 0; q < Math.abs(di); q++) { const c = w(di > 0 ? this.ci + NF / 2 + q : this.ci - NF / 2 - 1 - q); for (let j = 0; j < NF; j++) this.flat[j * NF + c] = 0; } for (let q = 0; q < Math.abs(dj); q++) { const c = w(dj > 0 ? this.cj + NF / 2 + q : this.cj - NF / 2 - 1 - q) * NF; this.flat.fill(0, c, c + NF); } } this.ci = ci; this.cj = cj; this.uFlatC.value.set((ci + 0.5) * FC, (cj + 0.5) * FC); this.dirty = true; }
    const now = G.uTime.value; if (now - this.heal > 0.8 || now < this.heal) { this.heal = now; const f = this.flat; for (let i = 0; i < f.length; i++) if (f[i]) { f[i] = Math.max(0, f[i] - 2); this.dirty = true; } } if (this.dirty) { this.flatTex.needsUpdate = true; this.dirty = false; }
  }
  /** Triangles sent this frame, grass excluded and included. */
  get tris(): [number, number] { const a = this.groves.reduce((n, g) => n + g.tris, 0); return [a, a + this.rings.reduce((n, m) => { const g = m.geometry as THREE.InstancedBufferGeometry; return n + (m.visible ? ((g.index?.count ?? g.attributes.position.count) / 3) * g.instanceCount : 0); }, 0)]; }
}
