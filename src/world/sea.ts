// The wine-dark sea and the river that fights Achilles.
// Deep water carries a few long swells; near the beach they feel the ground, stand up, break and run up the sand on the clock that terrain.ts keeps.
import * as THREE from 'three';
import { clamp, sat, smooth, TAU } from '../core/math.ts';
import { blit, FS_VERT, rt } from '../render/fullscreen.ts';
import { G, GLSL_LIGHT, lit, material, type Uniforms } from '../render/globals.ts';
import type { View } from '../render/view.ts';
import { GLSL_TILE } from './bakery.ts';
import { FORDS, LAYERS, RIVER, RIVER_Y } from './layout.ts';
import { TEX } from './stone.ts';
import { coast, field, GLSL_HAZE, GLSL_LAND, GLSL_LAY, GLSL_PATCH, type HeightField, LAND, Patches, shoreLag, surge, swashEdge } from './terrain.ts';

/** Swells: length in metres, heading off the wind in radians, steepness in fair weather */
const SWELL: readonly (readonly [number, number, number])[] = [[58, 0.10, 0.026], [39, -0.38, 0.030], [26, 0.46, 0.036], [16.5, -0.16, 0.044], [10.4, 0.74, 0.048], [6.6, -0.62, 0.050]];
const NS = SWELL.length;

const RIPPLE = GLSL_TILE + /* glsl */ `in vec2 vUv; layout(location=0) out vec4 o; // xy slope, z slope squared (its average over a mip gives the roughness that was lost), w how the surface gathers light
void main(){ vec2 s = vec2(0); float f = 0., n = 0.; for(int i = 0; i < 56; i++){ vec3 h = h1(i, 5), g = h1(i, 6); float m = 2.5 + 19. * pow(float(i) / 56., 1.4), a = (h.x - .5) * 4.2; vec2 k = round(m * vec2(cos(a), sin(a))); float l = max(length(k), 1.), A = pow(l, -1.15), p = TAU * (dot(k, vUv) + h.y); s -= k * A * sin(p); f -= l * l * A * cos(p) / 9.; n += .5 * l * l * A * A; } s /= sqrt(n); o = vec4(s, dot(s, s), f / sqrt(n)); }`;
const FOAM = GLSL_TILE + /* glsl */ `in vec2 vUv; layout(location=0) out vec4 o; // x lace: raise a threshold through it and a sheet of foam opens into a net, then threads. y bubbles
void main(){ vec2 w = vUv + .035 * vec2(fb(vUv, ivec2(5), 4, 1), fb(vUv, ivec2(5), 4, 2)); Vor a = cel(w * 7., ivec2(7), 11, .95, .4, 30.), b = cel(w * 17., ivec2(17), 12, .95, .4, 30.), c = cel(vUv * 46., ivec2(46), 13, .95, .5, 30.); float n = fb(vUv, ivec2(6), 5, 21), e = min(a.e * 1.5, .16 + b.e * 1.5); float lace = 1. - sat(e * 1.55) - .16 * c.e + n * .34; o = vec4(sat(lace * .92), sat(1. - c.f * 1.1 + .4 * fb(vUv, ivec2(60), 2, 31)), sat(.5 + n), 1.); }`;

/** Shared by the vertex and fragment shaders of the sea; `height` below repeats it for the game. */
const WAVES = /* glsl */ `
uniform vec4 uWv[${NS}]; uniform float uPh[${NS}], uSteep;
float deepK(float depth, float k){ return tanh(max(depth - .35, 0.) * k * 1.6); }
vec3 swell(vec2 p, float depth, float far_){ vec3 d = vec3(0); for(int i = 0; i < ${NS}; i++){ vec4 w = uWv[i]; float a = dot(w.xy, p) * w.z - uPh[i], A = w.w * deepK(depth, w.z) * smoothstep(1., .5, far_ * w.z); d.y += A * cos(a); d.xz -= w.xy * A * uSteep * sin(a); } return d; }
/** Waves that feel the ground. x height, y broken 0..1, z crest 0..1, w beats since the crest passed (negative: still to come) */
vec4 comber(float s, float z, float bed){
  float q = max(-s, 0.); if(q > 120.) return vec4(0, 0, 0, .5); float f = uTime / uSwell.y + shoreLag(z) + 2.56 * (sqrt(q + .3) - .5477) / uSwell.y, k = floor(f); f -= k; float x = f < .5 ? f : f - 1.; if(f >= .5) k += 1.; x += .034 * sin(z * .31 + k * 2.1) + .020 * sin(z * .83 - k * 1.7);
  float A0 = uSwell.x * surge(k, z) * (.70 + .62 * sin(z * .043 + k * 1.7) * sin(z * .017 - k) + .17 * sin(z * .21 + k * 2.9)) * smoothstep(120., 40., q) * (1. + .35 * smoothstep(40., 12., q)), lim = .60 * max(-bed, 0.) + .02, st = sat(A0 / max(lim, .01)), br = smoothstep(.78, 1.25, A0 / max(lim, .01)), A = min(A0, lim), wd = x < 0. ? mix(.15, .042, st * st) : mix(.18, .13, st), c = exp(-x * x / (wd * wd));
  return vec4(A * (c - .20 * (1. - br) * smoothstep(.44, .26, abs(x))), br, c, x); }
`;
const VERT = GLSL_PATCH + GLSL_LAND + WAVES + /* glsl */ `
uniform mat4 projectionMatrix, viewMatrix; out vec3 vP; out vec4 vS; // vS: still position, bed, metres inland
void main(){
  vec2 p = patchXZ(); float bed = landH(p), s = coast(p, bed); vec3 d = swell(p, -bed, inst.z * .7) * smoothstep(-14., -60., s); vec3 P = vec3(p.x, 0., p.y) + d;
  if(s > -130.){ P.y += comber(s, p.y, bed).x * step(s, 6.); vec3 w = swash(s, p.y); float film = clamp((w.x - s) * .022, -.12, .045), up = bed + film + (film > 0. ? length(p - uCam.xz) * 1.2e-4 : 0.) - smoothstep(1., 12., s - w.x) * (max(bed, 0.) + 3.); P.y = s > -9. ? mix(P.y, max(up, film < 0. ? -9. : P.y), smoothstep(-9., -2., s)) : P.y; }
  vP = P; vS = vec4(p, bed, s); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`;

/** Water seen from above: what comes back from it and what comes up through it. */
const WATER = /* glsl */ `
uniform sampler2D uRip, uFoam; vec2 gWater = vec2(1., 0.);
/** mirror of the sky in a surface of slope variance v, with the sun's path in it */
vec3 mirror(vec3 N, vec3 V, float v, float sh, out float F){
  float nv = max(dot(N, V), .015), sg = sqrt(v); F = .02 + .98 * pow(1. - nv, 5. * exp(-2.69 * sg)) / (1. + 22.7 * pow(sg, 1.5)); vec3 R = reflect(-V, N); R.y = abs(R.y) + 2.1 * sg * (1. - sat(R.y)); R = normalize(R);
  gWater = vec2(sat(sqrt(sg * 1.5)), F); vec3 c = envSpec(R, sat(sqrt(sg * 1.5))) * F; vec3 H = normalize(V + uSunDir); float nh = sat(dot(N, H)), a = sqrt(max(2. * v, 6e-5)), D = D_GGX(nh, a), nl = max(dot(N, uSunDir), 0.), glint = D * V_Smith(nv, nl, a) * nl * (.02 + .98 * pow(1. - sat(dot(V, H)), 5.)); c += uSunCol * sh * glint * 7. / (glint + 7.) /* a road of light, not a hole in the picture */; return c; }
/** light that has gone down through d metres of water, touched something of colour bed, and come back */
vec3 through(vec3 bed, vec3 body, vec3 ext_, float d, float nv, vec3 E){ float up = d / sqrt(1. - .56 * (1. - nv * nv)), dn = d * 1.25; vec3 T = exp(-ext_ * (up + dn)); return (bed * T + body * (1. - T)) * E; }
vec4 rip(vec2 p, vec2 v, float scale, float k){ vec4 t = texture(uRip, (p - v * uTime) / scale); return vec4(t.xy * k, max(t.z - dot(t.xy, t.xy), 0.) * k * k, t.w); }
`;
const FRAG = /* glsl */ `
in vec3 vP; in vec4 vS; layout(location=0) out vec4 o;
${GLSL_LIGHT}${GLSL_HAZE}${GLSL_LAND}${GLSL_LAY}${WAVES}${WATER}
void main(){
  vec3 P = vP; vec2 p = vS.xy; vec3 toE = uCam - P; float dist = length(toE), s = vS.w, bed = vS.z, storm = uSwell.w; vec3 V = toE / dist; bool shore = s > -130.; float px = dist * .0016; // metres a pixel covers, about
  // slopes: swells, then ripples, then what is too small to see
  vec2 sl = vec2(0); float var_ = 0.; float calm = shore ? smoothstep(-14., -60., s) : 1.; for(int i = 0; i < ${NS}; i++){ vec4 w = uWv[i]; float a = dot(w.xy, p) * w.z - uPh[i], A = w.w * w.z * deepK(-bed, w.z) * calm, fade_ = smoothstep(1.2, .35, px / sat(V.y + .06) * w.z); sl -= w.xy * A * sin(a) * fade_; var_ += .5 * A * A * (1. - fade_ * fade_); }
  vec4 cb = vec4(0, 0, 0, .5); if(shore){ cb = comber(s, p.y, bed); float e = .22; sl += vec2(comber(s + e, p.y, bed + e * .055).x - cb.x, comber(s, p.y + .6, bed).x - cb.x) / vec2(e, .6) * smoothstep(3., -1., s); }
  vec4 gu = texture(uNoi, p / 640. - uWind.xy * uTime * .012), n2 = texture(uNoi, p / 37. + vec2(.31, .12)); float gust = mix(.55, 1.25, smoothstep(.2, .8, gu.r)) * mix(1., 1.7, storm) * (.35 + .65 * min(uWind.w, 1.6)); vec2 wd = normalize(uWind.xy + 1e-4); mat2 M = mat2(wd.x, wd.y, -wd.y, wd.x); vec2 q = (p + (n2.xy - .5) * vec2(2.6, 2.2)) * M; float shal = mix(.45, 1., sat(-bed * .7));
  vec4 r1 = rip(q, vec2(1.9, .25), 23., .060), r2 = rip(q * mat2(.8, .6, -.6, .8), vec2(1.1, -.2), 7.3, .075), r3 = rip(q * mat2(.92, -.39, .39, .92), vec2(.6, .1), 2.1, .085); vec2 rs = r1.xy + r2.xy + r3.xy; rs = M * (rs * gust * shal); vec4 r4 = rip(q * mat2(.6, .8, -.8, .6), vec2(.35, .05), .74, .090); float hand = smoothstep(34., 5., dist); rs = mix(rs, rs * .62, hand) + M * (r4.xy * gust * shal) * hand * .8; float fine = smoothstep(260., 24., dist); sl += rs; var_ += (r1.z + r2.z + r3.z + r4.z * (1. - hand)) * gust * gust * shal * shal + mix(.00045, .0026, hand) * gust; // close to, the small waves have small waves of their own
  vec3 N = normalize(vec3(-sl.x, 1., -sl.y)); if(dot(N, V) < .02) N = normalize(N + V * (.03 - dot(N, V))); float nv = max(dot(N, V), .02), sh = shadowAt(P, vec3(0, 1, 0));
  vec3 up = vec3(0, 1, 0), E = irradiance(up) + uSunCol * sh * max(uSunDir.y, .02) / PI * .95;

  // under the surface
  vec3 sw = shore ? swash(s, p.y) : vec3(-9, 0, 0); float d = max(P.y - bed, 0.); if(shore && s > -7.) d = mix(d, max((sw.x - s) * .022, .004), smoothstep(-7., -1., s)); float milk = shore ? cb.y * exp(-max(cb.w, 0.) * 3.) * smoothstep(-60., -10., s) : 0.;
  float open_ = max(-bed - 3., 0.); d += open_ * open_ * .45; vec3 bedC = vec3(.40, .335, .24); if(d < 14.){ /* off shore the bottom is soon out of mind */ vec3 dir = refract(-V, N, .75); vec2 b = P.xz + dir.xz / max(-dir.y, .3) * min(d, 5.); vec2 gx = dFdx(p), gy = dFdy(p); vec4 m1 = texture(uNoi, b / 260.), m2 = texture(uNoi, b / 37. + vec2(.31, .12)), m3 = texture(uNoi, b.yx / 8.7); float sb = shoreS(b), jag = m2.r - .5, f3 = m3.r - .5, slow = texture(uNoi, b / 71. + .5).g;
    float stones = smoothstep(.5, .8, m2.g * .6 + m1.b * .3 + f3 * .4 + .55 * exp(-pow((sb - 3.5) / 3., 2.)) - .10); vec3 a = layTwo(${LAYERS.sand[0]}, b, gx, gy, slow, 1.57, .7).a.rgb; if(stones > .03) a = mix(a, layTwo(${LAYERS.shingle[0]}, b, gx, gy, slow, 0., 6.28).a.rgb, stones); bedC = a * (.80 + .30 * m1.r + .18 * m2.a + .05) * .52; bedC = mix(bedC, vec3(.018, .042, .028), smoothstep(.60, .78, m2.g * .7 + m1.r * .4) * smoothstep(1.2, 3.5, d)); // weed on the bottom
    vec2 bc = mix(P.xz + (-V).xz / max(V.y, .3) * min(d, 5.) * .7, b, .35); /* the net of light lies on the bottom; the small waves only tug at it */ float c1 = texture(uRip, (bc + vec2(.35, .1) * uTime) / 6.1).w, c2 = texture(uRip, (bc.yx - vec2(.28, .22) * uTime) / 4.7).w, cr = 1. - sat(abs(c1 + c2 * .8 - .25) * 1.1), ca = cr * cr * cr * 1.5; bedC *= mix(1., .74 + ca * .8, sat(d * 1.6) * exp(-d * .35) * sh * smoothstep(.1, .5, uSunDir.y) * fine * (1. - storm)); }
  vec3 ext_ = mix(vec3(.36, .075, .050), vec3(.50, .24, .28), milk), body = mix(vec3(.0074, .0165, .043), vec3(.12, .155, .125), milk * .8) + vec3(.004, .020, .018) * exp(-max(-bed, 0.) * .10); vec3 col = through(bedC, body, ext_, d, nv, E);
  if(storm > 0.){ vec3 murk = mix(vec3(.014, .026, .030), vec3(.085, .088, .068), exp(-max(-bed, 0.) * .22)); col = mix(col, through(bedC, murk, vec3(.62, .40, .42), d, nv, E), storm * .85); }
  // the sun behind a thin crest
  float back = pow(sat(dot(-V, normalize(uSunDir + vec3(0, .15, 0)))), 3.), thin = sat(P.y * 1.1 / (.35 + storm)) * sat(length(sl) * 2.4); col += uSunCol * sh * vec3(.010, .058, .046) * back * thin * .9 + E * vec3(.004, .030, .026) * thin * cb.z;

  float F; vec3 m = mirror(N, V, var_, sh, F); col = col * (1. - F) + m;

  // foam: whitecaps, breakers, and the lace the water leaves on the sand
  vec4 fo = texture(uFoam, p / 3.7 + sl * .06 + vec2(.02, .01) * uTime), f4 = texture(uFoam, p.yx / 1.37 + .3 - vec2(.03, .0) * uTime); float lace = mix(fo.x, fo.x * .55 + f4.x * .45, fine), amt = 0.;
  float cap = sat(P.y / max(uWv[0].w + uWv[1].w + uWv[2].w, .05) * 1.5 - .62 + .7 * (n2.r - .5)) * calm * smoothstep(1.0, 2.3, uWind.w * (.55 + .8 * gu.r)); amt = max(amt, cap * .92); amt = max(amt, storm * calm * .30 * smoothstep(.45, .9, gu.b * .4 + n2.g * .6));
  if(shore){ float ago = max(cb.w, 0.), rag = (n2.b - .5) * .5 + (f4.z - .5) * .6, br = sat(cb.y + rag * cb.y * (1.4 - cb.y)), front = smoothstep(-.085, -.012, cb.w + rag * .045) * step(cb.w, 0.); amt = max(amt, br * (cb.w < 0. ? front : exp(-ago * mix(4.4, 1.7, n2.g)) * (.94 + .22 * rag)) * smoothstep(1., -3., s)); amt = max(amt, smoothstep(.62, .97, cb.z) * smoothstep(.55, 1., br * 1.7) * .7);
    amt = max(amt, .26 * exp(-ago * 2.) * smoothstep(-34., -8., s) * smoothstep(3., -3., s) * (.5 + n2.r)); if(s > -10.){ float e = sw.x - s - .9 * n2.a - .5 * f4.z; if(e < 0. && s > 0.) discard; float line = smoothstep(.34 + .5 * n2.r, .02, e); amt = max(amt, smoothstep(-10., -4., s) * max(.92 * line, (.50 * exp(-max(e, 0.) * .55) + .12) * (.55 + .9 * n2.g))); } }
  float fm = smoothstep(1. - amt, 1. - amt + .26, lace + .02) * step(.01, amt); float thick = sat((lace + amt - .92) * 1.25) * mix(1., .30 + .95 * f4.y, fine); fm *= mix(.90, .52 + .48 * sat(thick * 1.6), fine); if(fm > .003){ vec2 lo = normalize(uSunDir.xz + 1e-4); float rise = fo.x - textureLod(uFoam, p / 3.7 + sl * .06 + vec2(.02, .01) * uTime + lo * .012, log2(max(px * 138., 1.))).x; /* bubbles stand up and catch a low sun */ Surf sf = newSurf(P, normalize(N + vec3(lo.x, 0., lo.y) * (.42 + 2.2 * rise)), V); sf.albedo = mix(vec3(.330, .350, .335), vec3(.60, .605, .575), thick) * (.80 + .30 * f4.x); sf.rough = .8; sf.ao = .55 + .45 * lace; col = mix(col, shade(sf, sh), sat(fm)); }
  o = vec4(applyFog(haze(col, P, dist), P), 0.); gGloss = gWater * vec2(1., 1. - sat(fm));
}`;

const RVERT = GLSL_LAND + /* glsl */ `in vec3 position; in vec4 flow; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP; out vec4 vF; // flow: across, along, direction of the current
void main(){ vP = position; vF = flow; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const RFRAG = /* glsl */ `
in vec3 vP; in vec4 vF; layout(location=0) out vec4 o;
${GLSL_LIGHT}${GLSL_HAZE}${GLSL_LAND}${GLSL_LAY}${WATER}
float ford(vec2 p){ return max(${FORDS.map(([x, z]) => `exp(-dot((p - vec2(${x.toFixed(1)}, ${z.toFixed(1)})) * vec2(.05, .062), (p - vec2(${x.toFixed(1)}, ${z.toFixed(1)})) * vec2(.05, .062)))`).join(', ')}); }
void main(){
  vec3 P = vP; vec4 e1 = texture(uNoi, P.xz / 8.7), e2 = texture(uNoi, vec2(vF.x, vF.y - uTime * .25) / 3.7); float deep = P.y - landH(P.xz), /* it laps: the edge breathes a few centimetres up and down the mud, not everywhere at once */ lap = .022 + .020 * sin(uTime * 1.3 + e1.r * 21. + vF.y * .35) * e1.g * 1.6 + .040 * (e2.r - .5), d = deep - lap;
  /* the last finger's breadth of water is clearer than glass: let the ground through, a sample at a time */ if(d < .05 * ign(gl_FragCoord.xy + uSpin.y)) discard; vec3 toE = uCam - P; float dist = length(toE); vec3 V = toE / dist; vec2 D = normalize(vF.zw), X = vec2(-D.y, D.x); float fd = ford(P.xz), mid = sat(1. - abs(vF.x) / 13.), speed = mix(.75, 2.1, fd), fast = mix(.6, 1., mid);
  vec2 q = vec2(vF.x, vF.y - uTime * .9); vec4 n = texture(uNoi, vec2(vF.x, vF.y - uTime * .55) / vec2(19., 47.)); float k = mix(.32, 1.25, fd) * (.6 + .8 * n.r) * fast * (.8 + .25 * uWind.w);
  vec4 r1 = texture(uRip, (q.yx * vec2(.55, 1.) + vec2(uTime * -.15, n.g * 1.1)) / 9.), r2 = texture(uRip, (q.yx * vec2(.7, 1.) - vec2(uTime * .35, 0.)).yx / 3.1), r3 = texture(uRip, (vF.xy * vec2(1., .6) - vec2(0., uTime * speed)) / 1.15); vec2 t = vec2(r1.y, r1.x) * .055 + r2.xy * .060 + r3.xy * .050; t *= k; float var_ = (max(r1.z - dot(r1.xy, r1.xy), 0.) * .003 + max(r2.z - dot(r2.xy, r2.xy), 0.) * .0036 + max(r3.z - dot(r3.xy, r3.xy), 0.) * .0025) * k * k + .0004;
  vec2 sl = X * t.x + D * t.y; vec3 N = normalize(vec3(-sl.x, 1., -sl.y)); if(dot(N, V) < .02) N = normalize(N + V * (.03 - dot(N, V))); float nv = max(dot(N, V), .02), sh = shadowAt(P, vec3(0, 1, 0)); vec3 E = irradiance(vec3(0, 1, 0)) + uSunCol * sh * max(uSunDir.y, .02) / PI * .95;
  vec3 bedC = vec3(.20, .165, .11); if(d < 2.5){ vec3 r = refract(-V, N, .75); vec2 b = P.xz + r.xz / max(-r.y, .3) * d; float slow = texture(uNoi, b / 71. + .5).g; bedC = layTwo(${LAYERS.shingle[0]}, b, dFdx(P.xz), dFdy(P.xz), slow, 0., 6.28).a.rgb * vec3(.52, .47, .36); float silt = smoothstep(.55, .05, d) * smoothstep(.62, .30, e1.g * .5 + n.b * .5); bedC = mix(bedC, layTwo(${LAYERS.mud[0]}, b, dFdx(P.xz), dFdy(P.xz), slow, 0., 6.28).a.rgb * .50, silt); float c = pow(sat(.5 + .4 * (r1.w + r2.w)), 3.) * 1.8; bedC *= mix(1., .6 + c, sat(d * 2.) * sh * smoothstep(.1, .5, uSunDir.y)); }
  vec3 col = through(bedC, vec3(.058, .060, .030), vec3(.95, .74, 1.15), d, nv, E); float F; vec3 m = mirror(N, V, var_, sh, F); float thin = smoothstep(0., .10, d); /* a skin of water over mud mirrors little */ m *= mix(.35, 1., thin); F *= mix(.35, 1., thin);
  vec3 R = reflect(-V, N); float ac = dot(R.xz, X), reach = (15.5 - sign(ac) * vF.x) / max(abs(ac), .02); m = mix(m, mix(vec3(.105, .088, .052), vec3(.060, .066, .030), n.g) * E * F, smoothstep(2.7, .9, max(R.y, 0.) * reach + (n.b - .5) * 1.6) * .85); col = col * (1. - F) + m; // the banks stand in the mirror
  vec2 w0 = vec2(vF.x + .5 * (n.g - .5), vF.y - uTime * speed); vec4 fo = texture(uFoam, w0 * vec2(1., .34) / 2.3), f2 = texture(uFoam, (w0 - vec2(0., uTime * .3)) * vec2(1., .5) / .93 + .4), wh = texture(uNoi, vec2(vF.x, vF.y * .45 - uTime * .12) / 8.7); float edge = smoothstep(.13, .05, d) * smoothstep(.0, .035, d), scum = smoothstep(.42, .66, e1.b * .6 + e2.g * .4) /* froth gathers in the bights and is swept off the points */, amt = fd * fd * (.10 + .62 * smoothstep(.45, .95, wh.r * .65 + wh.b * .35)) * smoothstep(.02, .12, d) + edge * (.08 + .34 * scum) + smoothstep(.40, .06, d) * scum * .07 + smoothstep(.92, 1., n.b) * .10, lace = fo.x * .5 + f2.x * .5, fm = smoothstep(1. - amt, 1. - amt + .30, lace + .02) * (.5 + .5 * f2.y);
  if(fm > .003){ Surf sf = newSurf(P, N, V); sf.albedo = vec3(.56, .55, .48); sf.rough = .8; sf.ao = .55 + .45 * lace; col = mix(col, shade(sf, sh), sat(fm) * .85); }
  o = vec4(applyFog(haze(col, P, dist), P), 0.); gGloss = gWater * vec2(1., 1. - sat(fm));
}`;

export class Sea {
  readonly patches: Patches; readonly river: THREE.Group; private hf: HeightField; private view: View; private wv: THREE.Vector4[]; private ph = new Float64Array(NS); private u: Uniforms; private state = -1; private t = 0;
  constructor(view: View, hf: HeightField = field()) {
    this.view = view; this.hf = hf; const gl = view.gl, base = { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind }, bake = (f: string, n: number, type: THREE.TextureDataType) => { const m = material({ vertex: FS_VERT, fragment: f, uniforms: base, depthTest: false, depthWrite: false }), t = rt(n, n, { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }); blit(gl, m, t); m.dispose(); return t.texture; };
    this.wv = SWELL.map(() => new THREE.Vector4()); this.u = { uWv: { value: this.wv }, uPh: { value: new Array(NS).fill(0) }, uSteep: { value: 0.8 }, uRip: { value: bake(RIPPLE, 256, THREE.HalfFloatType) }, uFoam: { value: bake(FOAM, 512, THREE.UnsignedByteType) } }; gl.setRenderTarget(null);
    const p = (this.patches = new Patches(hf, view.q.tier === 0 ? 48 : 72, 1600, (lo) => lo < 0.5, -1.5, 2)), U = lit({ ...LAND, ...TEX, ...this.u, uEye: p.uEye } as Uniforms), defines: Record<string, number> = view.q.tier === 0 ? { SHADOW_CHEAP: 1 } : {};
    p.mesh.material = material({ vertex: VERT, fragment: FRAG, uniforms: U, name: 'sea', defines }); p.mesh.renderOrder = 910; p.mesh.name = 'sea'; view.scene.add(p.mesh);
    this.river = new THREE.Group(); this.river.matrixAutoUpdate = false; const rm = material({ vertex: RVERT, fragment: RFRAG, uniforms: U, name: 'river', defines }), N = 14, L = 60; let v = 0; const mid = (z: number) => riverX(z), z0 = RIVER[0][1] + 6, z1 = RIVER[RIVER.length - 1][1] - 4; // 2.2 m squares, sixty rows to a piece
    for (let a = z0; a < z1; a += L * 2.2) { const P: number[] = [], F: number[] = [], I: number[] = []; for (let r = 0; r <= L; r++) { const z = Math.min(a + r * 2.2, z1), x = mid(z), dx = mid(z + 1) - mid(z - 1), l = Math.hypot(dx, 2), ux = dx / l, uz = 2 / l; for (let c = 0; c <= N; c++) { const o = (c / N - 0.5) * 33; P.push(x + uz * o, RIVER_Y(x, z), z - ux * o); F.push(o, -(v + r * 2.2), -ux, -uz); if (r < L && c < N) { const k = r * (N + 1) + c; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } } } v += L * 2.2;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, rm); m.matrixAutoUpdate = false; m.renderOrder = 905; m.name = 'river'; this.river.add(m); }
    view.scene.add(this.river); this.update(0, view.focus);
  }
  /** Call once a frame, after the camera has been placed. */
  update(dt: number, _focus: THREE.Vector3) {
    const w = G.uWind.value, want = sat((w.w - 1.1) / 1.3); this.state = this.state < 0 ? want : this.state + clamp(want - this.state, -dt * 0.08, dt * 0.08); const s = this.state, a0 = Math.atan2(w.y, w.x) * 0.5, sw = LAND.uSwell.value as THREE.Vector4; sw.set(0.42 + 0.75 * s, 7.5, 7 + 5 * s, s); // the bay bends every wind a little toward the beach
    this.t += dt; for (let i = 0; i < NS; i++) { const [L, a, st] = SWELL[i], k = TAU / L, A = (st / k) * (0.55 + 0.45 * Math.min(w.w, 1.4)) * (1 + (i < 3 ? 2.3 : 1.35) * s); this.wv[i].set(Math.cos(a0 + a), Math.sin(a0 + a), k, A); this.ph[i] = (this.ph[i] + Math.sqrt(9.81 * k) * dt) % TAU; (this.u.uPh.value as number[])[i] = this.ph[i]; } this.patches.update(this.view.cam);
  }
  /** Height of the water at a place, now. Inland it lies below the ground. */
  height(x: number, z: number): number {
    const bed = this.hf.y(x, z), s = coast(x, z, bed); let y = 0; if (s < 6) { const calm = smooth((-14 - s) / 46); let qx = x, qz = z; for (let n = 0; n < 2; n++) { let dx = 0, dz = 0; y = 0; for (let i = 0; i < NS; i++) { const w = this.wv[i], a = (w.x * qx + w.y * qz) * w.z - this.ph[i], A = w.w * Math.tanh(Math.max(-bed - 0.35, 0) * w.z * 1.6) * calm; y += A * Math.cos(a); dx -= w.x * A * 0.8 * Math.sin(a); dz -= w.y * A * 0.8 * Math.sin(a); } qx = x - dx; qz = z - dz; } }
    if (s < -120) return y; const t = G.uTime.value, S = LAND.uSwell.value as THREE.Vector4; if (s < 6) { const q = Math.max(-s, 0); let f = t / S.y + shoreLag(z) + (2.56 * (Math.sqrt(q + 0.3) - 0.5477)) / S.y, k = Math.floor(f); f -= k; let e = f < 0.5 ? f : f - 1; if (f >= 0.5) k++; e += 0.034 * Math.sin(z * 0.31 + k * 2.1) + 0.02 * Math.sin(z * 0.83 - k * 1.7); const A0 = S.x * surge(k, z) * (0.7 + 0.62 * Math.sin(z * 0.043 + k * 1.7) * Math.sin(z * 0.017 - k) + 0.17 * Math.sin(z * 0.21 + k * 2.9)) * smooth((120 - q) / 80) * (1 + 0.35 * smooth((40 - q) / 28)), lim = 0.6 * Math.max(-bed, 0) + 0.02, st = sat(A0 / lim), br = smooth((A0 / lim - 0.78) / 0.47), wd = e < 0 ? 0.15 + (0.042 - 0.15) * st * st : 0.18 - 0.05 * st; y += Math.min(A0, lim) * (Math.exp((-e * e) / (wd * wd)) - 0.2 * (1 - br) * smooth((0.44 - Math.abs(e)) / 0.18)); }
    if (s > -9) { const film = clamp((swashEdge(z, t) - s) * 0.022, -0.12, 0.045), k = smooth((s + 9) / 7); y = y * (1 - k) + (film < 0 ? bed + film : Math.max(bed + film, y)) * k; } return y;
  }
}
/** Middle of the river at a given z. */
export function riverX(z: number): number { let i = 0; while (i < RIVER.length - 2 && z > RIVER[i + 1][1]) i++; const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1]; return ax + ((bx - ax) * (z - az)) / (bz - az) - 9 * Math.sin(z * 0.021) - 4 * Math.sin(z * 0.057); }
