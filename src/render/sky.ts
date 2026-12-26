// Sky, clouds and everything they light. The sky is integrated once into a panorama, a strip per frame,
// then filtered into the reflection atlas and the ambient light. Bronze reflects the same clouds you can see.
import * as THREE from 'three';
import { G, GB, GLSL_ENV, GLSL_PANO, material } from './globals.ts';
import { blit, FS_VERT, rt } from './fullscreen.ts';
import { DEG, lerp, Rng, sat, smooth } from '../core/math.ts';

/** One of the hours of the day, as Homer might name it. */
export interface Hour {
  name: string;
  /** degrees; azimuth is clockwise from north, so 90 is over Troy and 270 over the sea */
  az: number; el: number;
  night: number; /** how much people are lit by what is round them, and along the edge */ fill: number; rim: number; /** how soft shadows are */ soft: number;
  /** 0 clear, 1 the light of a day under Zeus' anger */
  gloom: number;
  haze: number;
  cover: number; cloud: number; cirrus: number;
  sun: number; exposure: number;
  fog: number; fogFall: number; fogTint: [number, number, number]; glow: number;
  shafts: number; dust: number; /** banks of mist on low ground */ mist: number;
  /** shade of passing clouds on the land; beams in the sky; a rainbow; rain; lightning; strength of the wind */ dapple: number; rays: number; bow: number; rain: number; bolts: number; gale: number;
  /** what drifts past the eye: seed and chaff, flakes of ash, sparks */ chaff: number; ash: number; ember: number;
  /** colour grade */
  lift: [number, number, number]; gamma: [number, number, number]; gain: [number, number, number]; sat: number; contrast: number;
}

const H = (o: Partial<Hour> & { name: string }): Hour => ({
  az: 200, el: 45, night: 0, fill: 0.42, rim: 0.5, soft: 1.6, gloom: 0, haze: 1, cover: 0.45, cloud: 1, cirrus: 0.5, sun: 1, exposure: 1, fog: 0.00055, fogFall: 0.012, fogTint: [1, 1, 1],
  glow: 0.6, shafts: 0.5, dust: 0.4, mist: 0.15, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sat: 1, contrast: 1, dapple: 0.5, rays: 0.6, bow: 0, rain: 0, bolts: 0, gale: 1, chaff: 0.6, ash: 0, ember: 0, ...o,
});

export const HOURS: Record<string, Hour> = {
  dawn: H({ name: 'Rosy-fingered dawn', az: 98, el: 5.5, haze: 1.8, cover: 0.52, cloud: 1.3, cirrus: 1.1, exposure: 1.0, fog: 0.0022, fogFall: 0.045, fogTint: [1.08, 0.96, 0.97], glow: 0.75, shafts: 0.8, dust: 0.3, mist: 0.7, lift: [0.006, 0.002, 0.012], gamma: [1.02, 0.99, 1.0], gain: [1.07, 0.97, 0.97], sat: 1.08, contrast: 1.10, dapple: 0.35, rays: 1, gale: 0.7 }),
  morning: H({ name: 'Morning', az: 118, el: 21, haze: 0.8, cover: 0.55, cloud: 1.35, cirrus: 0.6, exposure: 0.66, fog: 0.00085, fogFall: 0.022, glow: 0.5, shafts: 0.7, mist: 0.36, gain: [1.04, 1, 0.95], sat: 1.03, contrast: 1.16, dapple: 0.66, rays: 0.8 }),
  noon: H({ name: 'White noon', az: 205, el: 53, haze: 1.5, fill: 0.70, cover: 0.42, cloud: 1.2, cirrus: 0.5, exposure: 0.56, fog: 0.00095, fogFall: 0.02, fogTint: [1.05, 1.02, 0.97], glow: 0.35, shafts: 0.22, dust: 0.5, mist: 0.05, lift: [0.002, 0.002, 0.002], gamma: [1.0, 0.99, 0.975], gain: [1.035, 1.005, 0.965], sat: 1.05, contrast: 1.25, dapple: 0.40, rays: 0.3, gale: 0.8, chaff: 0.9 }),
  gold: H({ name: 'The golden hour', az: 262, el: 9.5, haze: 0.8, cover: 0.57, cloud: 1.45, cirrus: 1, exposure: 0.80, fog: 0.0013, fogFall: 0.028, fogTint: [1.03, 1.0, 0.95], glow: 0.5, shafts: 0.62, dust: 0.6, mist: 0.20, lift: [0.001, 0.003, 0.011], gamma: [1.0, 1, 1.0], gain: [1.045, 1.0, 0.935], sat: 1.08, contrast: 1.17, dapple: 0.62, rays: 1, chaff: 1 }),
  dusk: H({ name: 'Wine-dark dusk', az: 276, el: 2.2, fill: 1.3, rim: 2.2, haze: 1.8, cover: 0.6, cloud: 1.5, cirrus: 1.2, exposure: 1.42, fog: 0.0019, fogFall: 0.028, fogTint: [1.02, 0.97, 1.02], glow: 0.8, shafts: 0.8, dust: 0.45, mist: 0.35, lift: [0.004, 0.003, 0.013], gamma: [0.99, 0.99, 1.03], gain: [1.03, 0.99, 1.0], sat: 1.04, contrast: 1.10, dapple: 0.3, rays: 1, chaff: 0.5 }),
  night: H({ name: 'Ambrosial night', az: 150, el: 38, night: 1, fill: 1.75, rim: 7, soft: 2, haze: 0.7, cover: 0.46, cloud: 1.2, cirrus: 0.3, sun: 0.072, exposure: 2.25, fog: 0.0009, fogFall: 0.045, fogTint: [0.62, 0.80, 1.18], glow: 0.35, shafts: 0.8, dust: 0.3, mist: 0.95, lift: [0.0, 0.003, 0.012], gamma: [0.97, 0.99, 1.05], gain: [0.93, 0.98, 1.09], sat: 0.98, contrast: 1.26, dapple: 0.6, rays: 0, gale: 0.7, chaff: 0.15 }),
  storm: H({ name: 'Zeus of the dark clouds', gloom: 0.85, fill: 0.6, rim: 1.7, soft: 7, az: 235, el: 38, haze: 1.8, cover: 0.985, cloud: 2.1, cirrus: 0, sun: 0.22, exposure: 1.9, fog: 0.0024, fogFall: 0.014, fogTint: [0.86, 0.96, 1.04], glow: 0.35, shafts: 0.2, dust: 0.15, mist: 0.6, gamma: [0.98, 1, 1.02], gain: [0.93, 1, 1.07], sat: 1.02, contrast: 1.22, dapple: 0, rays: 0, rain: 1, bolts: 1, gale: 2.3, chaff: 0 }),
};

export function sunVector(az: number, el: number, out = new THREE.Vector3()) {
  const a = az * DEG, e = el * DEG;
  return out.set(Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a));
}

const ATMO = /* glsl */ `
uniform vec3 uSkySun; uniform float uHaze, uNight;
const float RE = 6360e3, RA = 6425e3;
const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6), OZ = vec3(.65e-6, 1.88e-6, .085e-6);
vec2 rsi(vec3 o, vec3 d, float R){ float b = dot(o, d), c = dot(o, o) - R*R, h = b*b - c; if(h < 0.) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
vec3 dens(float h){ return vec3(exp(-h / 8000.), exp(-h / 1200.), max(0., 1. - abs(h - 25000.) / 15000.)); }
vec3 ext(vec3 od, float bm){ return exp(-(BR * od.x + bm * 1.1 * od.y + OZ * od.z)); }
vec3 sunT(vec3 p, vec3 l, float bm){
  float t = rsi(p, l, RA).y; vec3 od = vec3(0); float ds = t / 6.;
  for(int i = 0; i < 6; i++) od += dens(length(p + l * ds * (float(i) + .5)) - RE) * ds;
  float g = smoothstep(-.10, .03, dot(normalize(p), l));
  return ext(od, bm) * g;
}
vec3 atmosphere(vec3 rd, out vec3 trans){
  vec3 ro = vec3(0, RE + 60., 0); rd.y = max(rd.y, -.002); rd = normalize(rd);
  float bm = 4.5e-6 * uHaze, tm = rsi(ro, rd, RA).y;
  vec3 od = vec3(0), R = vec3(0), M = vec3(0), MS = vec3(0); float prev = 0.;
  for(int i = 0; i < 18; i++){
    float f = (float(i) + 1.) / 18., t = tm * f * f * f, ds = t - prev; vec3 p = ro + rd * (prev + ds * .5); prev = t;
    vec3 d = dens(length(p) - RE) * ds; od += d;
    vec3 T = ext(od, bm), S = sunT(p, uSkySun, bm);
    R += T * S * d.x; M += T * S * d.y;
    MS += T * d.x * (.06 + .4 * S.g); // cheap second bounce keeps twilight from going black
  }
  float mu = dot(rd, uSkySun), g = .76;
  float pr = 3. / (16. * PI) * (1. + mu*mu), pm = 3. / (8. * PI) * ((1. - g*g) * (1. + mu*mu)) / ((2. + g*g) * pow(1. + g*g - 2.*g*mu, 1.5));
  trans = ext(od, bm);
  vec3 mie = M * bm * pm * .55; mie /= 1. + dot(mie, vec3(.3, .5, .2)) * 22. * .30; /* an eye stops down before a low sun: the glare keeps its heart and gives back the sky round it */
  return (R * BR * pr + mie + MS * BR * .055 * smoothstep(-.12, .2, uSkySun.y)) * 22.;
}`;

const PANO_FRAG = /* glsl */ `
in vec2 vUv; out vec4 o;
${GLSL_PANO}
${ATMO}
uniform highp sampler3D uNoise; uniform float uCover, uDense, uCirrus, uCloudT; uniform vec3 uSunHigh; uniform int uSteps; uniform float uGloom;
const float C0 = 1300., C1 = 3700.;
float remapf(float x, float a, float b, float c, float d){ return c + (x - a) / (b - a) * (d - c); }
float cloudD(vec3 p, float h, bool fine){
  vec2 w = p.xz + uWind.xy * uCloudT * 14.;
  float cov = textureLod(uNoise, vec3(w * 1.15e-5, .37), 0.).r * .68 + textureLod(uNoise, vec3(w * 4.3e-5, .81), 0.).r * .32;
  cov = sat(remapf(cov, 1. - uCover, 1. - uCover * .35, 0., 1.)); cov = max(cov, uGloom * (.52 + .40 * textureLod(uNoise, vec3(w * 7.e-5, .13), 0.).g)); /* no blue gets through a storm, only thinner places */
  if(cov <= 0.) return 0.;
  float prof = smoothstep(0., .12, h) * (1. - smoothstep(.35 + .5 * cov, 1., h));
  vec3 q = vec3(w.x, p.y * 1.25, w.y);
  float b = textureLod(uNoise, q * 1.25e-4, 0.).r * .78 + textureLod(uNoise, q * 3.4e-4 + .3, 0.).r * .22;
  float d = sat(remapf(b * prof, 1. - cov * .82, 1., 0., 1.)), thin = uDense * mix(.16, 1., smoothstep(.10, .52, cov)); // a stray scrap is a veil, not a stone
  if(d <= 0. || !fine) return d * thin;
  vec3 curl = textureLod(uNoise, q.zxy * 2.6e-4 + .17, 0.).rgb - .5; // the wind has pulled the edges about
  vec3 e = textureLod(uNoise, (q + curl * 420. * (1.2 - h)) * 9.3e-4 + vec3(0, -uCloudT * .003, 0), 0.).gba, e2 = textureLod(uNoise, (q * vec3(1., 1.7, 1.) + curl * 260.) * 2.9e-3, 0.).gba;
  float er = e.x * .46 + e.y * .24 + e.z * .10 + e2.x * .20;
  er = mix(er, 1. - er, sat(h * 4.));
  return sat(remapf(d, er * mix(.72, .50, smoothstep(.1, .6, cov)), 1., 0., 1.)) * thin;
}
float hg(float mu, float g){ return (1. - g*g) / (4. * PI * pow(1. + g*g - 2.*g*mu, 1.5)); }
void main(){
  vec3 rd = panoDir(vUv), T;
  vec3 sky = atmosphere(rd, T);
  float mu = dot(rd, uSkySun);
  sky = mix(sky, vec3(dot(sky, vec3(.25, .5, .25))) * vec3(.74, .90, 1.02) * .34, uGloom);
  if(uNight > 0.){
    float up = sat(rd.y);
    vec3 n = mix(vec3(.017, .023, .038), vec3(.0026, .0046, .0118), pow(up, .55));
    vec3 ax = normalize(vec3(.5, .35, .78)); float mw = exp(-pow(dot(rd, ax) * 3.3, 2.));
    float dust = fbm3(rd * 6.) ;
    float rift = smoothstep(.40, .62, fbm3(rd * 9. + 4.)) * exp(-pow(dot(rd, ax) * 9., 2.)); n += (vec3(.026, .027, .036) * smoothstep(.20, .75, dust) + vec3(.022, .018, .015) * exp(-pow(dot(rd, ax) * 7., 2.))) * mw * (1. - .75 * rift) * smoothstep(0., .3, rd.y);
    n += vec3(.10, .13, .19) * pow(max(mu, 0.), 24.) * .35;
    sky = n;
  }
  float ct = 1.;
  if(rd.y > .004){
    // high, combed cirrus
    if(uCirrus > 0.){
      vec2 c = rd.xz / (rd.y + .12) * 1.6 + uWind.xy * uCloudT * .0016;
      c = mat2(.8, .6, -.6, .8) * c; c += vec2(1.1, .8) * (vec2(fbm(c * .22 + 9.), fbm(c * .22 + 31.)) - .5) * 2.; // combed one way here and another there
      float f = fbm(vec2(c.x * .55, c.y * 3.6) + fbm(c * 1.1) * .75) * .72 + fbm(vec2(c.x * 1.7, c.y * 13.) + fbm(c * 2.3) * 1.3) * .28, g = fbm(c * .8 + 4.), bank = smoothstep(.36, .66, fbm(c * .33 + 17.)); /* in banks, with clean sky between */
      float ci = smoothstep(.42, .95, f + .32 * g) * uCirrus * smoothstep(.02, .22, rd.y) * (.12 + .88 * bank);
      vec3 cc = uSunHigh * (.045 + .30 * hg(mu, .6)) + sky * .55;
      sky = mix(sky, cc, sat(ci * .55));
    }
    vec3 ro = vec3(0, RE + 40., 0);
    float t0 = rsi(ro, rd, RE + C0).y, t1 = rsi(ro, rd, RE + C1).y;
    float maxT = 46000.; 
    if(t0 < maxT){
      t1 = min(t1, t0 + 14000.);
      float ds = (t1 - t0) / float(uSteps), t = t0 + ds * hash12(gl_FragCoord.xy);
      float trans = 1.; vec3 col = vec3(0); float depthW = 0., depth = 0.;
      float ph = mix(hg(mu, .72), hg(mu, -.12), .42) * 1.0;
      vec3 ambTop = atmosphere(vec3(0, 1, 0), T) * 1.5; ambTop = mix(ambTop, vec3(.006, .009, .017), uNight); ambTop = mix(ambTop, vec3(dot(ambTop, vec3(.3, .5, .2))) * vec3(.62, .66, .72), uGloom);
      for(int i = 0; i < uSteps && trans > .02; i++){
        vec3 p = ro + rd * t; float h = (length(p) - RE - C0) / (C1 - C0);
        float d = cloudD(p, h, true);
        if(d > .001){
          float tau = 0., ls = 70.;
          for(int j = 0; j < 5; j++){ vec3 lp = p + uSkySun * ls * (float(j) + .6); float lh = (length(lp) - RE - C0) / (C1 - C0); if(lh > 1. || lh < 0.) break; tau += cloudD(lp, lh, j < 2) * ls; ls *= 1.55; }
          float k = .042;
          float beer = max(exp(-tau * k), .28 * exp(-tau * k * .22));
          float pow_ = 1. - .75 * exp(-d * 9.);
          vec3 S = uSunHigh * beer * pow_ * (ph * 2.7 + .055) + ambTop * mix(.35 + .65 * h, .05 + 1.05 * h * h * (.35 + .65 * exp(-d * 5.)), uGloom); /* under a storm the light is all on top, and the bellies are the colour of slate */
          float a = exp(-d * ds * k * .55);
          col += trans * (1. - a) * S; depth += trans * (1. - a) * t; depthW += trans * (1. - a);
          trans *= a;
        }
        t += ds;
      }
      float dist = depthW > 0. ? depth / depthW : maxT;
      float haze = 1. - exp(-dist * 3.1e-5 * uHaze);
      float fade = smoothstep(.004, .05, rd.y);
      vec3 cc = mix(col, sky * depthW, haze);
      sky = mix(sky, sky * trans + cc, fade);
      ct = mix(1., trans, fade);
    }
  }
  if(uGloom > .4 && uNight < .5){ /* the storm has a far edge. Out over the sea there is a strip of evening under it, ragged with rain, and everything stands dark against that */
    vec2 a = normalize(rd.xz); float az = atan(a.y, a.x), side = smoothstep(-.35, .75, dot(a, vec2(-.90, .43))), low = .085 + .070 * fbm(vec2(az * 2.3, 3.)) + .020 * vnoise(vec2(az * 21., 1.)), veil = .55 + .45 * vnoise(vec2(az * 46. + rd.y * 60., 9.));
float k = smoothstep(low, low * .40, rd.y) * smoothstep(-.01, .008, rd.y) * side * smoothstep(.4, .85, uGloom), under = smoothstep(low * 3.4, low, rd.y) * side * smoothstep(.4, .85, uGloom), L_ = dot(atmosphere(normalize(vec3(rd.x, .05, rd.z)), T), vec3(.3, .5, .2));
    sky = mix(sky, sky + L_ * vec3(.30, .155, .075) * (.4 + .6 * fbm(vec2(az * 9., rd.y * 40.))), under * (1. - k)); sky = mix(sky, L_ * mix(vec3(1.45, .80, .30), vec3(1.55, 1.18, .66), smoothstep(low, 0., rd.y)) * veil, k * .95);
    /* and round the rest of it, here and there, the roof has lifted off the hills: cold light, and the rain that hangs in it */ float gap = smoothstep(.44, .62, fbm(vec2(az * 1.7 + 2., 7.))) * (1. - side), lift = .13 + .13 * fbm(vec2(az * 3.1, 11.)) + .025 * vnoise(vec2(az * 17., 4.)), k2 = smoothstep(lift, lift * .55, rd.y) * smoothstep(-.01, .008, rd.y) * gap * smoothstep(.4, .85, uGloom); sky *= 1. - .35 * smoothstep(lift * 2.2, lift, rd.y) * (1. - k2) * gap; sky = mix(sky, L_ * vec3(.66, .80, .90) * (.55 + .45 * veil) * (.75 + .5 * fbm(vec2(az * 7., rd.y * 22.))), k2 * .9); }
  o = vec4(max(sky, 0.), ct);
}`;

const FILTER_FRAG = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uPano; uniform vec3 uGround; uniform float uRough, uPress;
${GLSL_PANO}
vec3 L(vec3 d, float lod){
  vec3 s = textureLod(uPano, panoUV(vec3(d.x, max(d.y, .003), d.z)), lod).rgb;
  s *= mix(1., .56, uPress * smoothstep(.30, .10, d.y)); /* the bright edge under a storm is seen through miles of rain: it must not lie on every wet stone as if it were there */
  return mix(min(s, vec3(40.)), uGround, smoothstep(.02, -.06, d.y));
}
float vdc(uint b){ b = (b << 16u) | (b >> 16u); b = ((b & 0x55555555u) << 1u) | ((b & 0xAAAAAAAAu) >> 1u); b = ((b & 0x33333333u) << 2u) | ((b & 0xCCCCCCCCu) >> 2u); b = ((b & 0x0F0F0F0Fu) << 4u) | ((b & 0xF0F0F0F0u) >> 4u); b = ((b & 0x00FF00FFu) << 8u) | ((b & 0xFF00FF00u) >> 8u); return float(b) * 2.3283064365386963e-10; }
void main(){
  float a = (vUv.x - .5) * TAU, e = (vUv.y - .5) * PI; vec3 N = vec3(sin(a) * cos(e), sin(e), cos(a) * cos(e));
  if(uRough < .01){ o = vec4(L(N, 1.), 1.); return; }
  vec3 up = abs(N.y) < .99 ? vec3(0,1,0) : vec3(1,0,0), X = normalize(cross(up, N)), Y = cross(N, X);
  float al = uRough * uRough; vec3 c = vec3(0); float w = 0.;
  const uint K = 48u;
  for(uint i = 0u; i < K; i++){
    float u = (float(i) + .5) / float(K), v = vdc(i), ct = sqrt((1. - v) / (1. + (al*al - 1.) * v)), st = sqrt(1. - ct*ct);
    vec3 H = X * cos(u * TAU) * st + Y * sin(u * TAU) * st + N * ct, l = reflect(-N, H); float nl = dot(N, l);
    if(nl > 0.){ float d = (al*al) / (PI * pow(ct*ct*(al*al-1.)+1., 2.)), pdf = d * .25 + 1e-4, om = 1. / (float(K) * pdf), op = 4. * PI / (2048. * 512. * .6); c += L(l, clamp(.5 * log2(om / op) + 1., 0., 9.)) * nl; w += nl; }
  }
  o = vec4(c / max(w, 1e-4), 1.);
}`;

const DOME_VERT = /* glsl */ `
in vec3 position; uniform mat4 projectionMatrix, viewMatrix; out vec3 vD;
void main(){ vD = position; mat4 v = viewMatrix; v[3] = vec4(0,0,0,1); vec4 p = projectionMatrix * v * vec4(position, 1.); gl_Position = p.xyww; gl_Position.z = p.w * .999999; }`;
const DOME_FRAG = /* glsl */ `
in vec3 vD; layout(location = 0) out vec4 o;
${GLSL_PANO}
${GLSL_ENV}
uniform sampler2D uPanoA, uPanoB; uniform float uMix, uDisc, uNightSky, uFlash, uRays, uBow, uPress; uniform vec4 uBolt; uniform vec3 uSunDir, uSunHigh, uFogTint; uniform vec4 uFog;
/** Stars as points: each cell of a cube of directions may hold one; px is how much of the sky a pixel covers. */
vec3 stars(vec3 d, float px, float tw){
  vec3 c = vec3(0); for(int L = 0; L < 3; L++){ float n = L == 0 ? 34. : L == 1 ? 90. : 190.; vec3 a = abs(d); int ax = a.x > a.y && a.x > a.z ? 0 : a.y > a.z ? 1 : 2; vec2 q = ax == 0 ? d.yz / a.x : ax == 1 ? d.xz / a.y : d.xy / a.z; float sg = ax == 0 ? sign(d.x) : ax == 1 ? sign(d.y) : sign(d.z); vec2 g = q * n, i = floor(g), f = fract(g); vec3 k = vec3(i, float(ax) * 7. + sg * 3. + float(L) * 31.);
    float h = hash13(k); float mwb = exp(-pow(dot(d, normalize(vec3(.5, .35, .78))) * 3.3, 2.)); if(h > (L == 0 ? .10 : L == 1 ? .085 : .03 + .26 * mwb)) continue; vec2 o = .2 + .6 * vec2(hash13(k + 3.1), hash13(k + 7.7)); float r = length(f - o) / n; float m = hash13(k + 11.3), I = L == 0 ? .16 + 1.9 * pow(m, 6.) : L == 1 ? .035 + .14 * m * m : .012 + .035 * m; float s = max(px * .62, .00042); float t = hash13(k + 5.9); vec3 tint = t < .2 ? vec3(1., .80, .62) : t > .75 ? vec3(.76, .86, 1.) : vec3(1., .97, .92);
    c += tint * I * exp(-r * r / (s * s)) * (1. - .35 * tw * sin(uTime * (3. + 5. * m) + m * 60.) * (1. - .6 * smoothstep(.2, .8, d.y))); }
  return c;
}
/** Openness of the sky in one direction, coarsely. */
float gap(vec3 d){ vec2 q = panoUV(vec3(d.x, max(d.y, .004), d.z)); return mix(textureLod(uPanoA, q, 2.).a, textureLod(uPanoB, q, 2.).a, uMix); }
/** A bolt: a line that cannot make up its mind, and the branches it thought better of. x of a is across, y is up. */
float bolt(vec2 a, float sd){
  float r = 0.; for(int k = 0; k < 4; k++){ float fk = float(k), top = k == 0 ? .62 : .10 + .42 * hash11(sd + fk * 3.1), low = k == 0 ? 0. : top - .07 - .13 * hash11(sd + fk * 5.7); if(a.y > top || a.y < low) continue;
    float w = 0., amp = .055, f = 9.; for(int o = 0; o < 5; o++){ w += (vnoise(vec2(a.y * f, sd * 7.)) - .5) * amp; amp *= .56; f *= 2.3; } float side = k == 0 ? 0. : (hash11(sd + fk) > .5 ? 1. : -1.) * (top - a.y) * (.5 + hash11(sd * 2. + fk)); float x = abs(a.x - w - side), th = (k == 0 ? 1. : .45 * (a.y - low) / (top - low)); r += th * (.0011 / (x + .0009) * smoothstep(.05, .0, x) + .10 * exp(-x * 34.)); }
  return r; }
void main(){
  vec3 d = normalize(vD); vec2 uv = panoUV(vec3(d.x, max(d.y, 0.), d.z));
  vec2 tx = 1.5 / vec2(textureSize(uPanoA, 0)); vec4 s = vec4(0); // a small disc hides the dither of the cloud march
  float ph = ign(gl_FragCoord.xy + LIVELY * floor(mod(uTime * 60., 64.)) * 5.588238) * TAU;
  for(int i = 0; i < 7; i++){ float a = ph + float(i) * 2.39996; vec2 q = uv + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 7.) * tx; s += mix(textureLod(uPanoA, q, 0.), textureLod(uPanoB, q, 0.), uMix) / 7.; }
  float mu = dot(d, uSunDir);
  float r = acos(min(mu, 1.)); 
  if(uNightSky < .5){ float disc = smoothstep(.0098, .0082, r) * (.65 + .35 * sqrt(max(0., 1. - r*r / .0000961))); float open_ = smoothstep(.22, .90, s.a); s.rgb += uSunHigh * mix(vec3(1., .50, .17), vec3(1.), smoothstep(.02, .34, uSunDir.y)) * uDisc * disc * open_ * open_ * step(0., d.y) * mix(.35, 1., smoothstep(0., .2, uSunDir.y)); s.rgb += uSunHigh * (.02 * exp(-r * 38.) + .002 * exp(-r * 9.)) * s.a; }
  else { // the moon, with its seas
    if(d.y > .01 && s.a > .02) s.rgb += stars(d, length(fwidth(d)), 1.) * smoothstep(.55, 1., s.a) * smoothstep(.01, .30, d.y) * smoothstep(.02, .16, r) * .85;
    if(r < .03){ vec3 x = normalize(cross(vec3(0,1,0), uSunDir)), y = cross(uSunDir, x); vec2 q = vec2(dot(d, x), dot(d, y)) / .0165; float l = dot(q, q); if(l < 1.){ vec3 n = vec3(q, sqrt(1. - l)); float seas = smoothstep(.35, .7, fbm(q * 2.1 + 3.)), lit = sat(dot(n, normalize(vec3(-.55, .25, .8)))); s.rgb = mix(s.rgb, vec3(1.0, .96, .88) * 1.5 * lit * mix(1., .52, seas) , smoothstep(1., .93, l) * s.a); } }
    s.rgb += vec3(.32, .36, .42) * .10 * exp(-r * 20.) * s.a; }
  if(uRays > 0. && uNightSky < .5){ // beams: along the line from here to the sun, how often is there a hole in the cloud
    float n = 0., w = 0., far = smoothstep(1.35, .10, r); if(far > 0.){ for(int i = 0; i < 9; i++){ float t = (float(i) + fract(ph * .159)) / 9.; float k = 1. - .6 * t; n += gap(normalize(mix(d, uSunDir, t * .92))) * k; w += k; } n /= w; float here = smoothstep(.15, .95, s.a); s.rgb += uSunHigh * mix(vec3(1., .62, .32), vec3(1.), smoothstep(.02, .5, uSunDir.y)) * uRays * far * far * (smoothstep(.22, .85, n) * .036 - .006) * mix(1.25, .55, here); s.rgb = max(s.rgb, 0.); } }
  if(uBow > 0. && d.y > 0.){ float a = acos(clamp(dot(d, -uSunDir), -1., 1.)) * 57.2958; for(int k = 0; k < 2; k++){ float t = k == 0 ? (a - 40.3) / 2.3 : (54.6 - a) / 3.6; if(t < -.3 || t > 1.3) continue; vec3 c = vec3(smoothstep(.45, .85, t) * smoothstep(1.3, .95, t) + .25 * smoothstep(.25, .0, abs(t - .08)), smoothstep(.15, .5, t) * smoothstep(.98, .6, t), smoothstep(-.25, .15, t) * smoothstep(.6, .25, t)); s.rgb += c * uSunHigh * uBow * (k == 0 ? .0125 : .0035) * smoothstep(0., .05, d.y) * (.55 + .45 * (1. - s.a)); } if(a < 40.5) s.rgb *= 1. + .10 * uBow; }
  if(uPress > 0.) s.rgb *= mix(1., mix(1., .30, smoothstep(.09, .50, d.y)), uPress); /* the eye that has the bright edge of the storm in it sees the roof of it nearly black */
  if(uBolt.z > 0.){ vec3 b = vec3(sin(uBolt.x), 0., cos(uBolt.x)); float f = dot(d.xz, b.xz); if(f > .2){ vec2 a = vec2(d.x * b.z - d.z * b.x, d.y) / f; s.rgb += vec3(.78, .84, 1.) * uBolt.z * (bolt(a * uBolt.w, uBolt.y) * 5. + (1. - s.a) * .9 * exp(-dot(a, a) * 5.)); } }
  s.rgb += vec3(.8, .85, 1.) * uFlash * (.25 + (1. - s.a) * 1.2);
  // the horizon melts into the same haze as the land
  float h = smoothstep(.10, 0., d.y) * sat(uFog.x * 520.) * .85, up = uFog.x / max(uFog.y * max(d.y, .012), 1e-5) * exp(-max(uCam.y, 0.) * uFog.y); h = max(h, (1. - exp(-up * .75)) * .94); // what lies on the land stands between here and the sky too
  { vec3 a = envTile(normalize(vec3(d.x, .015, d.z)), 3.) * uFogTint; float m = max(mu, 0.); a += uSunHigh * (1. - uNightSky) * (.010 * pow(m, 5.) + .05 * pow(m, 60.)) * sat(uFog.x * 120.) * uFogTint; s.rgb = mix(s.rgb, a, h); }
  o = vec4(s.rgb, 0.);
}`;

export class Sky {
  hour: Hour = HOURS.morning;
  sun = new THREE.Vector3();
  sunHigh = new THREE.Vector3();
  ground = new THREE.Vector3(0.36, 0.3, 0.22);
  readonly dome: THREE.Mesh;
  private pano: THREE.WebGLRenderTarget[] = [];
  private env: THREE.WebGLRenderTarget;
  private small: THREE.WebGLRenderTarget;
  private panoMat: THREE.RawShaderMaterial;
  private filterMat: THREE.RawShaderMaterial;
  private copyMat: THREE.RawShaderMaterial;
  private domeMat: THREE.RawShaderMaterial;
  private front = 0;
  private strip = 0;
  private strips: number;
  private mixT = 1;
  private cloudTime = 0;
  private r: THREE.WebGLRenderer;
  private w: number; private h: number;

  constructor(r: THREE.WebGLRenderer, quality: 0 | 1 | 2 | 3) {
    this.r = r;
    this.w = [1024, 2048, 3072, 4096][quality]; this.h = this.w / 4;
    this.strips = [32, 48, 64, 96][quality];
    for (let i = 0; i < 2; i++) this.pano.push(rt(this.w, this.h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping }));
    this.env = rt(256, 128 * 6, { wrapS: THREE.RepeatWrapping });
    this.small = rt(64, 32, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const u = {
      uTime: G.uTime, uCam: G.uCam, uWind: G.uWind, uSkySun: { value: this.sun }, uHaze: { value: 1 }, uNight: { value: 0 }, uNoise: { value: cloudNoise() },
      uCover: { value: 0.5 }, uDense: { value: 1 }, uCirrus: { value: 0.5 }, uCloudT: { value: 0 }, uSunHigh: { value: this.sunHigh }, uSteps: { value: [22, 34, 44, 60][quality] }, uGloom: { value: 0 },
    };
    this.panoMat = material({ vertex: FS_VERT, fragment: PANO_FRAG, uniforms: u, depthTest: false, depthWrite: false });
    this.filterMat = material({ vertex: FS_VERT, fragment: FILTER_FRAG, uniforms: { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind, uPano: { value: null }, uGround: { value: new THREE.Vector3() }, uRough: { value: 0 }, uPress: { value: 0 } }, depthTest: false, depthWrite: false });
    this.copyMat = material({
      vertex: FS_VERT, depthTest: false, depthWrite: false, uniforms: { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind, uPano: { value: null } },
      fragment: `in vec2 vUv; out vec4 o; uniform sampler2D uPano; ${GLSL_PANO}
      void main(){ float a = (vUv.x - .5) * TAU, e = vUv.y * PI * .5; vec3 d = vec3(sin(a) * cos(e), sin(e), cos(a) * cos(e)); o = vec4(min(textureLod(uPano, panoUV(d), 4.).rgb, vec3(60.)), 1.); }`,
    });
    this.domeMat = material({
      name: 'sky', defines: { LIVELY: GB.on ? '1.' : '0.' }, vertex: DOME_VERT, fragment: DOME_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { ...(G as unknown as Record<string, THREE.IUniform>), uPanoA: { value: null }, uPanoB: { value: null }, uMix: { value: 1 }, uDisc: { value: 60 }, uPress: { value: 0 }, uNightSky: { value: 0 }, uFlash: { value: 0 }, uRays: { value: 0 }, uBow: { value: 0 }, uBolt: { value: new THREE.Vector4(0, 0, 0, 1) }, uSunHigh: { value: this.sunHigh } },
    });
    const geo = new THREE.IcosahedronGeometry(1, 3);
    this.dome = new THREE.Mesh(geo, this.domeMat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 1000; // after the opaque world, so hidden sky costs nothing
    G.uEnv.value = this.env.texture;
  }

  set flash(x: number) { this.domeMat.uniforms.uFlash.value = x; }
  /** Lightning, in a direction: `near` 1 is a mile off, larger is further. */
  bolt(az: number, seed: number, k: number, near = 1) { this.domeMat.uniforms.uBolt.value.set(az, seed, k, near); }

  /** Sun (or moon) light arriving at the ground, from the same integral the sky uses. */
  private sunlight(h: Hour, alt: number, out: THREE.Vector3) {
    const el = Math.max(h.el, -2) * DEG, RE = 6360e3, RA = 6425e3, bm = 4.5e-6 * h.haze;
    const px = 0, py = RE + alt, dx = Math.cos(el), dy = Math.sin(el);
    const b = px * dx + py * dy, c = py * py - RA * RA, t = -b + Math.sqrt(b * b - c), n = 40, ds = t / n;
    let or = 0, om = 0, oz = 0;
    for (let i = 0; i < n; i++) {
      const s = ds * (i + 0.5), x = px + dx * s, y = py + dy * s, a = Math.hypot(x, y) - RE;
      or += Math.exp(-a / 8000) * ds; om += Math.exp(-a / 1200) * ds; oz += Math.max(0, 1 - Math.abs(a - 25000) / 15000) * ds;
    }
    const k = 13.5 * h.sun;
    const f = (br: number, o3: number) => k * Math.exp(-(br * or + bm * 1.1 * om + o3 * oz));
    out.set(f(5.8e-6, 0.65e-6), f(13.5e-6, 1.88e-6) * 0.985, f(33.1e-6, 0.085e-6) * 0.95);
    if (h.night > 0) { /* the moon comes into it as the night does, not all at once */ const n = smooth(sat(h.night)); out.set(out.x + (k * 0.72 - out.x) * n, out.y + (k * 0.86 - out.y) * n, out.z + (k * 1.12 - out.z) * n); }
  }

  /** Change the hour and rebuild everything the sky lights, at once. */
  set(h: Hour, seed = 1) {
    this.hour = h;
    this.cloudTime = (seed * 137.7) % 5000;
    this.apply(h);
    this.renderStrips(this.front, 0, this.strips);
    this.finish(this.front);
    this.domeMat.uniforms.uPanoA.value = this.domeMat.uniforms.uPanoB.value = this.pano[this.front].texture;
    this.domeMat.uniforms.uMix.value = this.mixT = 1;
    this.strip = 0;
  }

  /** Parameters only: used for slow transitions such as a sunset during a battle. */
  apply(h: Hour) {
    this.hour = h;
    sunVector(h.az, h.el, this.sun);
    G.uSunDir.value.copy(this.sun);
    this.sunlight(h, 0, G.uSunCol.value);
    const overcast = 1 - 0.78 * sat((h.cover - 0.6) / 0.35);
    G.uSunCol.value.multiplyScalar(overcast); { const c = G.uSunCol.value, l = c.x * 0.3 + c.y * 0.55 + c.z * 0.15, g = Math.min(1, h.gloom) * 0.9; c.set(c.x + (l * 0.95 - c.x) * g, c.y + (l - c.y) * g, c.z + (l * 1.08 - c.z) * g); } // light that has come through a mile of cloud has lost its colour
    this.sunlight(h, 2200, this.sunHigh);
    const u = this.panoMat.uniforms;
    u.uHaze.value = h.haze; u.uNight.value = h.night; u.uGloom.value = h.gloom; u.uCover.value = h.cover; u.uDense.value = h.cloud; u.uCirrus.value = h.cirrus;
    this.domeMat.uniforms.uNightSky.value = h.night; this.domeMat.uniforms.uRays.value = h.rays; this.filterMat.uniforms.uPress.value = this.domeMat.uniforms.uPress.value = h.gloom * (1 - h.night); this.domeMat.uniforms.uBow.value = h.bow; { const D = G.uDapple.value; D.x = h.dapple; D.y = 0.30 + 0.34 * h.cover; }
    G.uFog.value.set(h.fog, h.fogFall, 0, h.glow);
    G.uFogTint.value.set(...h.fogTint); G.uFill.value.set(h.fill, h.rim); G.uShadowSoft.value = h.soft;
  }

  private renderStrips(which: number, from: number, to: number) {
    const t = this.pano[which], sw = Math.ceil(this.w / this.strips);
    this.panoMat.uniforms.uCloudT.value = this.cloudTime;
    t.scissorTest = true;
    t.texture.generateMipmaps = false;
    for (let s = from; s < to; s++) {
      if (s === this.strips - 1) t.texture.generateMipmaps = true; // only once the panorama is whole
      t.scissor.set(s * sw, 0, sw, this.h);
      blit(this.r, this.panoMat, t);
    }
    t.scissorTest = false;
  }

  /** Ambient light and reflections from a finished panorama. */
  private finish(which: number) {
    const tex = this.pano[which].texture;
    this.copyMat.uniforms.uPano.value = tex;
    blit(this.r, this.copyMat, this.small);
    const W = 64, Hh = 32, px = new Float32Array(W * Hh * 4);
    this.r.readRenderTargetPixels(this.small, 0, 0, W, Hh, px);
    // what the ground receives, then what it gives back
    let ir = 0, ig = 0, ib = 0;
    for (let y = 0; y < Hh; y++) {
      const e = ((y + 0.5) / Hh) * Math.PI / 2, w = Math.sin(e) * Math.cos(e) * (Math.PI / 2 / Hh) * ((2 * Math.PI) / W);
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; ir += px[i] * w; ig += px[i + 1] * w; ib += px[i + 2] * w; }
    }
    const s = G.uSunCol.value, sy = Math.max(0, this.sun.y), g = this.ground;
    const gr = this.filterMat.uniforms.uGround.value as THREE.Vector3;
    gr.set(g.x * (s.x * sy + ir) / Math.PI, g.y * (s.y * sy + ig) / Math.PI, g.z * (s.z * sy + ib) / Math.PI);
    const sh = new Float64Array(27);
    const add = (dx: number, dy: number, dz: number, r: number, gg: number, b: number, w: number) => {
      const Y = [0.282095, 0.488603 * dy, 0.488603 * dz, 0.488603 * dx, 1.092548 * dx * dy, 1.092548 * dy * dz, 0.315392 * (3 * dz * dz - 1), 1.092548 * dx * dz, 0.546274 * (dx * dx - dy * dy)];
      for (let k = 0; k < 9; k++) { sh[k * 3] += r * Y[k] * w; sh[k * 3 + 1] += gg * Y[k] * w; sh[k * 3 + 2] += b * Y[k] * w; }
    };
    for (let y = 0; y < Hh; y++) {
      const e = ((y + 0.5) / Hh) * Math.PI / 2, ce = Math.cos(e), se = Math.sin(e), w = ce * (Math.PI / 2 / Hh) * ((2 * Math.PI) / W);
      for (let x = 0; x < W; x++) {
        const a = ((x + 0.5) / W - 0.5) * 2 * Math.PI, i = (y * W + x) * 4, dx = Math.sin(a) * ce, dz = Math.cos(a) * ce;
        add(dx, se, dz, px[i], px[i + 1], px[i + 2], w);
        add(dx, -se, dz, gr.x, gr.y, gr.z, w);
      }
    }
    const A = [1, 2 / 3, 2 / 3, 2 / 3, 1 / 4, 1 / 4, 1 / 4, 1 / 4, 1 / 4], K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
    /* light from the open sky is blue, but nobody stands under open sky alone: walls, tents, dust and other men give back the sun's colour */ { const day = Math.min(1, Math.max(0, sy * 6)) * 0.46; for (let k = 0; k < 9; k++) { const m = sh[k * 3] * 0.3 + sh[k * 3 + 1] * 0.55 + sh[k * 3 + 2] * 0.15; sh[k * 3] += (m * 1.06 - sh[k * 3]) * day; sh[k * 3 + 1] += (m - sh[k * 3 + 1]) * day; sh[k * 3 + 2] += (m * 0.9 - sh[k * 3 + 2]) * day; } }
    for (let k = 0; k < 9; k++) G.uSH.value[k].set(sh[k * 3], sh[k * 3 + 1], sh[k * 3 + 2]).multiplyScalar(A[k] * K[k]);
    this.filterMat.uniforms.uPano.value = tex;
    for (let l = 0; l < 6; l++) {
      this.filterMat.uniforms.uRough.value = l / 5;
      this.env.viewport.set(0, l * 128, 256, 128);
      blit(this.r, this.filterMat, this.env);
    }
    this.env.viewport.set(0, 0, 256, 768);
    this.r.setRenderTarget(null);
  }

  /** A strip of the next panorama per frame; cross-fade when it is whole. */
  update(dt: number) {
    this.cloudTime += dt; { const w = G.uWind.value, D = G.uDapple.value, b = G.uBlow.value; b.x += w.x * w.w * dt; b.y += w.y * w.w * dt; D.z += w.x * (2 + 3.5 * w.w) * dt; D.w += w.y * (2 + 3.5 * w.w) * dt; }
    const back = 1 - this.front;
    if (this.mixT < 1) {
      this.mixT = Math.min(1, this.mixT + dt / 1.6);
      this.domeMat.uniforms.uMix.value = this.mixT;
      return;
    }
    this.renderStrips(back, this.strip, this.strip + 1);
    this.strip++;
    if (this.strip >= this.strips) {
      this.strip = 0;
      this.finish(back);
      this.domeMat.uniforms.uPanoA.value = this.pano[this.front].texture;
      this.domeMat.uniforms.uPanoB.value = this.pano[back].texture;
      this.front = back; this.mixT = 0;
      this.domeMat.uniforms.uMix.value = 0;
    }
    this.r.setRenderTarget(null);
  }
}

/** Blend two hours, for time passing during a battle. */
export function mixHour(a: Hour, b: Hour, t: number): Hour {
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(a) as (keyof Hour)[]) {
    const x = a[k], y = b[k];
    o[k] = typeof x === 'number' ? lerp(x, y as number, t) : Array.isArray(x) ? x.map((v, i) => lerp(v, (y as number[])[i], t)) : t < 0.5 ? x : y;
  }
  return o as unknown as Hour;
}

/** 64 cubed tiling noise: Perlin-Worley in red, three octaves of Worley in the rest. */
function cloudNoise(): THREE.Data3DTexture {
  const N = 64, data = new Uint8Array(N * N * N * 4), r = new Rng(5);
  const cells = (n: number) => { const p = new Float32Array(n * n * n * 3); for (let i = 0; i < p.length; i++) p[i] = r.next(); return p; };
  const W = [4, 8, 16, 32].map((n) => ({ n, p: cells(n) }));
  const worley = (k: number, x: number, y: number, z: number) => {
    const { n, p } = W[k]; const fx = x * n, fy = y * n, fz = z * n, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    let m = 9;
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const cx = (ix + a + n) % n, cy = (iy + b + n) % n, cz = (iz + c + n) % n, i = (cz * n * n + cy * n + cx) * 3;
      const dx = ix + a + p[i] - fx, dy = iy + b + p[i + 1] - fy, dz = iz + c + p[i + 2] - fz, d = dx * dx + dy * dy + dz * dz;
      if (d < m) m = d;
    }
    return 1 - Math.min(1, Math.sqrt(m));
  };
  const vals = [4, 8, 16].map((n) => ({ n, v: Float32Array.from({ length: n * n * n }, () => r.next()) }));
  const value = (k: number, x: number, y: number, z: number) => {
    const { n, v } = vals[k], fx = x * n, fy = y * n, fz = z * n, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    const s = (t: number) => t * t * (3 - 2 * t), u = s(fx - ix), w = s(fy - iy), q = s(fz - iz), g = (a: number, b: number, c: number) => v[((iz + c) % n) * n * n + ((iy + b) % n) * n + ((ix + a) % n)];
    return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), w), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), w), q);
  };
  const base = new Float32Array(N * N * N);
  let i = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x / N, Y = y / N, Z = z / N;
    const w0 = worley(0, X, Y, Z), w1 = worley(1, X, Y, Z), w2 = worley(2, X, Y, Z), w3 = z % 2 ? w2 : worley(3, X, Y, Z);
    const p = value(0, X, Y, Z) * 0.55 + value(1, X, Y, Z) * 0.3 + value(2, X, Y, Z) * 0.15, wf = w0 * 0.625 + w1 * 0.25 + w2 * 0.125;
    base[i >> 2] = p * 0.62 + wf * 0.6; i++;
    data[i++] = (w1 * 0.625 + w2 * 0.25 + w3 * 0.125) * 255; data[i++] = (w2 * 0.75 + w3 * 0.25) * 255; data[i++] = w3 * 255;
  }
  // Equalise the shape channel: afterwards a coverage of 0.4 really does cover four tenths of the sky.
  const sorted = Float32Array.from(base).sort(), cdf = new Uint8Array(1024), lo = sorted[0], hi = sorted[sorted.length - 1];
  for (let k = 0, j = 0; k < 1024; k++) { const v = lo + (hi - lo) * (k / 1023); while (j < sorted.length - 1 && sorted[j] < v) j++; cdf[k] = (j / (sorted.length - 1)) * 255; }
  for (let k = 0; k < base.length; k++) data[k * 4] = cdf[(((base[k] - lo) / (hi - lo)) * 1023) | 0];
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 4; t.needsUpdate = true;
  return t;
}
