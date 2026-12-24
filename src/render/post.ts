// Everything between the lit HDR image and the screen.
import * as THREE from 'three';
import { G, GLSL_LIGHT, lit, material } from './globals.ts';
import { blit, FS_VERT, rt } from './fullscreen.ts';
import type { Hour } from './sky.ts';

const DEPTH = /* glsl */ `
uniform sampler2D uDepth; uniform mat4 uInvProj, uInvView; uniform vec2 uNF;
float linZ(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 viewPos(vec2 uv){ float d = textureLod(uDepth, uv, 0.).r; vec4 p = uInvProj * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }
`;

const AO = /* glsl */ `
in vec2 vUv; out vec4 o; uniform vec2 uPx; uniform float uRad, uProjK;
${DEPTH}
void main(){
  float d0 = textureLod(uDepth, vUv, 0.).r;
  if(d0 >= 1.){ o = vec4(1., 1e4, 0., 1.); return; }
  vec3 P = viewPos(vUv);
  vec3 r = viewPos(vUv + vec2(uPx.x, 0)) - P, l = P - viewPos(vUv - vec2(uPx.x, 0)), t = viewPos(vUv + vec2(0, uPx.y)) - P, b = P - viewPos(vUv - vec2(0, uPx.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  float nigh = 1. - smoothstep(2., 9., -P.z); /* close to, a man's own nose and neck must not count as a cave */ float R = uRad * mix(1., .38, nigh) * (1. + sat(-P.z / 30.) * 2.5), rp = min(uProjK * R / -P.z, .22);
  float bias = .010 + -P.z * uPx.y * .9; // multisampled depth is only known to about a pixel
  float a = 0., ph = ign(gl_FragCoord.xy) * TAU;
  const int K = 11;
  for(int i = 0; i < K; i++){
    float f = (float(i) + .6) / float(K), an = ph + float(i) * 2.39996; vec2 q = vUv + vec2(cos(an), sin(an)) * f * rp * vec2(uPx.y > 0. ? uPx.x / uPx.y : 1., 1.);
    vec3 v = viewPos(q) - P; float vv = dot(v, v), vn = dot(v, N);
    float w = max(0., R * R - vv); a += w * w * w * max(0., vn - bias) / (vv + .004);
  }
  a = max(0., 1. - a * 4.6 / (pow(R, 6.)) * R / float(K) * 1.35);
  a = mix(a, .42 + .58 * a, .35 + .65 * nigh); a = mix(a, 1., smoothstep(60., 140., -P.z));
  o = vec4(a, -P.z, 0., 1.);
}`;
const BLUR_AO = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec2 c = textureLod(uT, vUv, 0.).rg; float s = c.r, w = 1.;
  for(int i = -3; i <= 3; i++){ if(i == 0) continue; vec2 t = textureLod(uT, vUv + uDir * float(i), 0.).rg; float k = exp(-float(i*i) * .12) * max(0., 1. - abs(t.g - c.g) * 6. / (c.g * .12 + .5)); s += t.r * k; w += k; }
  o = vec4(s / w, c.g, 0., 1.); }`;

const VOL = /* glsl */ `
in vec2 vUv; out vec4 o; uniform float uShaft, uDust; uniform float uFrame;
${DEPTH}
${GLSL_LIGHT}
float lightAt(vec3 P){
  for(int c = 0; c < 4; c++){ vec4 inf = uShadowInfo[c]; if(inf.w <= 0.) continue; vec3 off = P - inf.xyz; off -= uSunDir * dot(off, uSunDir); if(length(off) > inf.w * .96) continue; vec4 h = uShadowM[c] * vec4(P, 1.); return texture(uShadow, vec3(h.xy, h.z - .0004)); }
  return 1.;
}
void main(){
  vec3 vp = viewPos(vUv); float L = length(vp); vec3 rd = normalize((uInvView * vec4(vp, 0.)).xyz);
  float D = min(L, 90.), n = 0.; vec3 acc = vec3(0); float tr = 1.;
  float j = fract(ign(gl_FragCoord.xy) + uFrame * .61803);
  const int K = 14; float prev = 0.;
  float mu = max(dot(rd, uSunDir), 0.), ph = .06 + .22 * pow(mu, 4.) + .9 * pow(mu, 24.);
  for(int i = 0; i < K; i++){
    float f = (float(i) + j) / float(K), t = D * f * f; float ds = t - prev; prev = t;
    vec3 P = uCam + rd * t;
    float h = max(P.y, 0.);
    float den = uShaft * .006 * exp(-h * .035);
    if(uDust > 0.){ vec3 q = P * .16 - vec3(uWind.x, 0., uWind.y) * uTime * .35; float nz = vnoise3(q) * .65 + vnoise3(q * 2.7) * .35; den += uDust * .020 * exp(-h * .28) * smoothstep(.32, .8, nz); }
    float s = lightAt(P); float a = 1. - exp(-den * ds);
    vec3 S = uSunCol * s * ph + irradiance(vec3(0, 1, 0)) * .32;
    acc += tr * a * S; tr *= 1. - a;
  }
  o = vec4(acc, tr);
}`;

const COMPOSITE = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uColor, uAO, uVol, uFx; uniform vec2 uHalf; uniform float uAOk, uVolOn, uFxOn;
${DEPTH}
vec4 upsample(sampler2D t, vec2 uv, float z){ // depth aware: compare against the four half resolution neighbours
  vec2 p = uv / uHalf - .5, f = fract(p), b = (floor(p) + .5) * uHalf; vec4 s = vec4(0); float w = 0.;
  for(int i = 0; i < 4; i++){ vec2 q = vec2(i & 1, i >> 1); vec2 c = b + q * uHalf; float zz = linZ(textureLod(uDepth, c, 0.).r); vec2 g = mix(1. - f, f, q); float k = (g.x * g.y + .002) / (.02 + abs(zz - z) / z * 12.); s += textureLod(t, c, 0.) * k; w += k; }
  return s / w; }
void main(){
  vec4 c = textureLod(uColor, vUv, 0.); float z = linZ(textureLod(uDepth, vUv, 0.).r);
  if(uAOk > 0. && z < uNF.y * .9){ float a = mix(1., upsample(uAO, vUv, z).r, uAOk); float lum = dot(c.rgb, vec3(.3, .6, .1)); a = mix(a, 1., sat(lum * .06)); c.rgb *= mix(vec3(a), sqrt(vec3(a)), vec3(.35, .18, .1)); }
  if(uVolOn > 0.){ vec4 v = vec4(0); float vw = 0., zc = min(z, 95.); /* few steps, each pixel starting elsewhere: neighbours make up the rest */ for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 q = vUv + vec2(i, j) * uHalf * 1.55; float zz = min(linZ(textureLod(uDepth, q, 0.).r), 95.), k = (i == 0 && j == 0 ? 1.2 : i == 0 || j == 0 ? 1. : .8) / (.04 + abs(zz - zc) / zc); v += textureLod(uVol, q, 0.) * k; vw += k; } v /= vw; c.rgb = c.rgb * v.a + v.rgb; }
  if(uFxOn > 0.){ vec4 f = upsample(uFx, vUv, z); c.rgb = c.rgb * f.a + f.rgb; }
  o = vec4(min(c.rgb, vec3(400.)), c.a);
}`;

const DOWN = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst;
vec3 k(vec2 q){ vec3 c = textureLod(uT, vUv + q * uPx, 0.).rgb; if(uFirst > 0.) c /= 1. + max(c.r, max(c.g, c.b)) * .06; return c; }
void main(){ vec3 c = k(vec2(0)) * .125; c += (k(vec2(-2,-2)) + k(vec2(2,-2)) + k(vec2(-2,2)) + k(vec2(2,2))) * .03125; c += (k(vec2(0,-2)) + k(vec2(0,2)) + k(vec2(-2,0)) + k(vec2(2,0))) * .0625; c += (k(vec2(-1,-1)) + k(vec2(1,-1)) + k(vec2(-1,1)) + k(vec2(1,1))) * .125; o = vec4(c, 1.); }`;
const UP = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT, uBase; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c = textureLod(uT, vUv, 0.).rgb * .25; for(int i = 0; i < 4; i++){ vec2 q = vec2(i & 1, i >> 1) * 2. - 1.; c += textureLod(uT, vUv + q * uPx, 0.).rgb * .0625; } c += (textureLod(uT, vUv + vec2(uPx.x, 0), 0.).rgb + textureLod(uT, vUv - vec2(uPx.x, 0), 0.).rgb + textureLod(uT, vUv + vec2(0, uPx.y), 0.).rgb + textureLod(uT, vUv - vec2(0, uPx.y), 0.).rgb) * .125; o = vec4(mix(textureLod(uBase, vUv, 0.).rgb, c, uK), 1.); }`;

const DOF = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFocus, uAperture;
${DEPTH}
float coc(vec2 uv){ float z = linZ(textureLod(uDepth, uv, 0.).r); return clamp((z - uFocus) / z * uAperture, -1., 1.); }
void main(){
  float c0 = coc(vUv); vec3 s = textureLod(uT, vUv, 0.).rgb; float w = 1.; float a = ign(gl_FragCoord.xy) * TAU;
  const int K = 22;
  for(int i = 1; i <= K; i++){ float r = sqrt(float(i) / float(K)), an = a + float(i) * 2.39996; vec2 q = vUv + vec2(cos(an), sin(an)) * r * 14. * uPx; float c = coc(q); float k = smoothstep(r - .12, r + .06, c > c0 ? min(abs(c), abs(c0) + .02) : abs(c)); s += min(textureLod(uT, q, 0.).rgb, vec3(30.)) * k; w += k; }
  o = vec4(s / w, sat(abs(c0) * 1.4));
}`;

const FINAL = /* glsl */ `
in vec2 vUv; layout(location = 0) out vec4 o;
uniform sampler2D uColor, uBloom, uDofT; uniform float uExposure, uBloomK, uDofOn, uVig, uGrain, uCA, uSat, uContrast, uHurt, uVase, uVaseSeed, uFade, uDesat, uDim;
uniform vec3 uLift, uGamma, uGain, uFadeCol, uTint; uniform vec2 uRes; uniform vec4 uVaseInk;
${DEPTH}
// Uchimura's curve: long straight middle, soft shoulder. Bronze keeps its colour until it truly blazes.
vec3 curve(vec3 x){ const float P = 1., a = 1.02, m = .22, l = .38, c = 1.28, b = 0.;
  float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P;
  vec3 w0 = 1. - smoothstep(0., m, x), w2 = step(m + l0, x), w1 = 1. - w0 - w2;
  return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(CP * (x - S0))) * w2; }
float lumi(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 look(vec2 uv){
  vec3 c = textureLod(uColor, uv, 0.).rgb;
  if(uCA > 0.){ vec2 d = (uv - .5) * uCA; c.r = textureLod(uColor, uv + d, 0.).r; c.b = textureLod(uColor, uv - d, 0.).b; }
  if(uDofOn > 0.){ vec4 b = textureLod(uDofT, uv, 0.); c = mix(c, b.rgb, b.a); }
  c = mix(c, textureLod(uBloom, uv, 0.).rgb, uBloomK);
  c *= uExposure;
  float L = lumi(c); c = mix(c, vec3(L), sat((L - 2.2) * .07)); // film gives up colour in the brightest light
  { float m = max(c.r, max(c.g, c.b)), h = max(m - .62, 0.); c *= m > .62 ? (.62 + h / (1. + h * .30)) / m : 1.; } // skies and white walls keep their modelling
  c = curve(max(c, 0.));
  c = pow(max(c * uGain + uLift * (1. - c), 0.), 1. / uGamma);
  c = mix(vec3(.18), c, uContrast); c = max(c, 0.);
  c = max(mix(vec3(lumi(c)), c, uSat * (1. - uDesat)), 0.);
  return c * uTint;
}
// ---- the vase: what the poets and painters will make of this moment -------------------------
float key(vec2 p){ // running meander
  p.x = fract(p.x) * 8.; p.y = p.y * 8.; vec2 i = floor(p); int x = int(i.x), y = int(i.y);
  if(y == 0 || y == 7) return 1.; if(y < 0 || y > 7) return 0.;
  if(x == 0) return 1.; if(y == 6 && x < 6) return 1.; if(x == 5 && y > 2 && y < 7) return 1.; if(y == 3 && x > 2 && x < 6) return 1.; if(x == 3 && y > 2 && y < 5) return 1.; return 0.; }
vec3 vase(vec2 uv, vec3 col){
  vec2 px = 1. / uRes; vec4 c = textureLod(uColor, uv, 0.);
  float e = 0., z0 = linZ(textureLod(uDepth, uv, 0.).r); float mask = 0., lx = 0., ly = 0., l0 = 0.; vec3 avg = vec3(0);
  for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 q = uv + vec2(i, j) * px * 1.6; vec4 s = textureLod(uColor, q, 0.); float z = linZ(textureLod(uDepth, q, 0.).r); e += abs(z - z0) / z0; float l = pow(lumi(s.rgb) * uExposure, .5); lx += l * float(i); ly += l * float(j); mask += s.a; l0 += l; avg += s.rgb; }
  mask /= 9.; l0 /= 9.; avg /= 9.; float g = length(vec2(lx, ly)) / (l0 * 3. + .25);
  float line = smoothstep(.25, .6, e), inc = smoothstep(.38, .85, g);
  vec2 q = uv * uRes / uRes.y; float grain = fbm(q * 160. + uVaseSeed), cloud = fbm(q * 3. + uVaseSeed);
  float craq = 0.; { vec2 cq = q * 21. + .5 * fbm(q * 40.), ci = floor(cq), cf = fract(cq); float d1 = 9., d2 = 9.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), o = g + .5 + .45 * (vec2(hash12(ci + g), hash12(ci + g + 37.)) * 2. - 1.) - cf; float dd = dot(o, o); if(dd < d1){ d2 = d1; d1 = dd; } else d2 = min(d2, dd); } craq = smoothstep(.030, .004, sqrt(d2) - sqrt(d1)) * smoothstep(.42, .62, fbm(q * 3.3 + 5.)) * .16; } // the glaze has crazed in places: straight-sided plates, not worms
  vec3 clay = mix(vec3(.70, .31, .125), vec3(.86, .46, .215), cloud * .8 + .2) * (.88 + .24 * grain); clay *= 1. - craq;
  vec3 glaze = vec3(.030, .023, .021) + vec3(.05, .032, .022) * smoothstep(.55, 1., cloud) ; glaze += vec3(.16, .13, .11) * pow(sat(1. - abs(uv.x - .33 - .1 * cloud) * 3.2), 6.) * .4;
  float fig = smoothstep(.35, .62, mask);
  vec3 wash = mix(clay, clay * vec3(.62, .50, .42), smoothstep(.55, .18, l0) * .8);
  wash = mix(wash, glaze, line * .8 * (1. - fig) * smoothstep(320., 60., z0));
  float red = smoothstep(.10, .32, avg.r / (lumi(avg) + 1e-3) - 1.62);
  vec3 body = mix(glaze, clay * 1.05, inc * .92);
  float hot = smoothstep(1.35, 2.2, l0); body = mix(body, vec3(.90, .84, .70), hot * .75);
  body = mix(body, vec3(.36, .035, .03), red * .9);
  vec3 r = mix(wash, body, fig); r = mix(r, vec3(.40, .05, .04), red * (1. - fig) * .8);
  float bh = .062, y = uv.y; float band = max(step(y, bh), step(1. - bh, y)); if(band > 0.){ float t = y < .5 ? y / bh : (1. - y) / bh; r = mix(clay, glaze, key(vec2(q.x / bh * .5, (t - .14) / .72))); if(t > .92) r = glaze; }
  float vg = length((uv - .5) * vec2(1.05, .8)); r *= 1. - .55 * smoothstep(.35, .8, vg);
  return r; }
void main(){
  vec2 uv = vUv; vec3 c = look(uv);
  if(uVase > 0.){ float n = fbm(uv * vec2(uRes.x / uRes.y, 1.) * 5. + uVaseSeed), d = length((uv - uVaseInk.xy) * vec2(uRes.x / uRes.y, 1.)) * .62 + n * .35; float w = smoothstep(uVase * 1.5, uVase * 1.5 - .06, d); vec3 v = vase(uv, c); float rim = smoothstep(.08, 0., abs(d - uVase * 1.5 + .03)) * step(uVase, .98); c = mix(c, v, w) * (1. - rim * .85); }
  float v = length((uv - .5) * vec2(uRes.x / uRes.y * .72, 1.)); c *= 1. - uVig * smoothstep(.32, 1.05, v);
  if(uHurt > 0.){ float b = smoothstep(.95 - uHurt * .55, 1.15, v + .22 * fbm(uv * 7. + uTime * .15)); c = mix(c, vec3(.17, .008, .006) * (.4 + c), b * sat(uHurt * 1.2)); }
  c = mix(c, uFadeCol, uFade) * (1. - uDim);
  float g = hash12(gl_FragCoord.xy + fract(uTime) * 311.) - .5; { float lg = lumi(c); c += g * uGrain * (1.1 - lg) * smoothstep(0., .22, lg); }
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (hash12(gl_FragCoord.xy * 1.7) - .5) / 255.;
  o = vec4(sat(c), 1.);
}`;

// Each frame looks through the pixel at a slightly different point; what earlier frames saw there is carried along, as long as the neighbours agree with it.
const TAA = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT, uHist; uniform mat4 uCurVP, uPrevVP; uniform vec2 uPx; uniform float uReset;
${DEPTH}
vec3 enc(vec3 c){ c = max(c, 0.); c /= 1. + max(c.r, max(c.g, c.b)); return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); }
vec3 dec(vec3 y){ vec3 c = vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z); c = clamp(c, 0., .9995); return c / (1. - max(c.r, max(c.g, c.b))); }
vec3 hist(vec2 uv){ // five taps of a Catmull-Rom kernel: what is carried along does not go soft
  vec2 p = uv / uPx, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2, t0 = (c - 1.) * uPx, t3 = (c + 2.) * uPx, t12 = (c + w2 / w12) * uPx;
  vec4 s = vec4(0); s += vec4(enc(textureLod(uHist, vec2(t12.x, t0.y), 0.).rgb), 1.) * w12.x * w0.y; s += vec4(enc(textureLod(uHist, vec2(t0.x, t12.y), 0.).rgb), 1.) * w0.x * w12.y; s += vec4(enc(textureLod(uHist, t12, 0.).rgb), 1.) * w12.x * w12.y; s += vec4(enc(textureLod(uHist, vec2(t3.x, t12.y), 0.).rgb), 1.) * w3.x * w12.y; s += vec4(enc(textureLod(uHist, vec2(t12.x, t3.y), 0.).rgb), 1.) * w12.x * w3.y; return s.rgb / s.a; }
void main(){
  vec4 raw = textureLod(uT, vUv, 0.); if(uReset > .5){ o = raw; return; }
  vec3 cur = enc(raw.rgb), m1 = vec3(0), m2 = vec3(0); float dn = 1.; vec2 at = vUv;
  for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 q = vUv + vec2(i, j) * uPx; vec3 s = enc(textureLod(uT, q, 0.).rgb); m1 += s; m2 += s * s; float d = textureLod(uDepth, q, 0.).r; if(d < dn){ dn = d; at = q; } }
  m1 /= 9.; vec3 sd = sqrt(max(m2 / 9. - m1 * m1, 0.));
  vec3 vp = viewPos(at); vec4 w = uInvView * vec4(vp, 1.), a = uCurVP * w, b = uPrevVP * w; vec2 mv = length(vp) < 1.15 ? vec2(0) : (a.xy / a.w - b.xy / b.w) * .5, h = vUv - mv; /* one's own hands travel with the eye */
  if(b.w <= 0. || h.x < 0. || h.y < 0. || h.x > 1. || h.y > 1.){ o = raw; return; }
  vec3 old = hist(h), lo = m1 - sd * 1.35, hi = m1 + sd * 1.35, mid = (lo + hi) * .5, ex = (hi - lo) * .5 + 1e-4, v = old - mid, r = abs(v / ex); float k = max(r.x, max(r.y, r.z)); if(k > 1.) old = mid + v / k;
  float move = length(mv / uPx), al = mix(.07, .16, smoothstep(0., 12., move)); al = mix(al, .34, smoothstep(1.2, 5., k)); /* something else is here now */
  o = vec4(dec(mix(old, cur, al)), raw.a);
}`;

// FXAA 3.11 (quality, trimmed) with contrast adaptive sharpening folded in
const FXAA = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uSharp, uAA;
float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
void main(){
  vec3 m = textureLod(uT, vUv, 0.).rgb, n = textureLod(uT, vUv + vec2(0, uPx.y), 0.).rgb, s = textureLod(uT, vUv - vec2(0, uPx.y), 0.).rgb, e = textureLod(uT, vUv + vec2(uPx.x, 0), 0.).rgb, w = textureLod(uT, vUv - vec2(uPx.x, 0), 0.).rgb;
  float lM = L(m), lN = L(n), lS = L(s), lE = L(e), lW = L(w), mx = max(lM, max(max(lN, lS), max(lE, lW))), mn = min(lM, min(min(lN, lS), min(lE, lW))), rg = mx - mn;
  vec3 c = m;
  if(uAA > 0. && rg > max(.045, mx * .125)){
    float lNE = L(textureLod(uT, vUv + uPx, 0.).rgb), lSW = L(textureLod(uT, vUv - uPx, 0.).rgb), lNW = L(textureLod(uT, vUv + vec2(-uPx.x, uPx.y), 0.).rgb), lSE = L(textureLod(uT, vUv + vec2(uPx.x, -uPx.y), 0.).rgb);
    float eH = abs(lNW + lSW - 2.*lW) + 2.*abs(lN + lS - 2.*lM) + abs(lNE + lSE - 2.*lE), eV = abs(lNW + lNE - 2.*lN) + 2.*abs(lW + lE - 2.*lM) + abs(lSW + lSE - 2.*lS);
    bool h = eH >= eV; float l1 = h ? lS : lW, l2 = h ? lN : lE, g1 = l1 - lM, g2 = l2 - lM; bool st = abs(g1) >= abs(g2); float gs = .25 * max(abs(g1), abs(g2));
    float sl = h ? uPx.y : uPx.x, la; if(st){ sl = -sl; la = .5 * (l1 + lM); } else la = .5 * (l2 + lM);
    vec2 u = vUv; if(h) u.y += sl * .5; else u.x += sl * .5; vec2 of = h ? vec2(uPx.x, 0) : vec2(0, uPx.y);
    vec2 a = u - of, b = u + of; float ea = L(textureLod(uT, a, 0.).rgb) - la, eb = L(textureLod(uT, b, 0.).rgb) - la; bool ra = abs(ea) >= gs, rb = abs(eb) >= gs;
    for(int i = 0; i < 7 && !(ra && rb); i++){ float k = i < 3 ? 1.5 : 3.; if(!ra){ a -= of * k; ea = L(textureLod(uT, a, 0.).rgb) - la; ra = abs(ea) >= gs; } if(!rb){ b += of * k; eb = L(textureLod(uT, b, 0.).rgb) - la; rb = abs(eb) >= gs; } }
    float da = h ? vUv.x - a.x : vUv.y - a.y, db = h ? b.x - vUv.x : b.y - vUv.y; bool dn = da < db; float d = min(da, db), len = da + db; float pf = -d / len + .5; bool ok = ((dn ? ea : eb) < 0.) != (lM - la < 0.); pf = ok ? pf : 0.;
    float av = (2. * (lN + lS + lE + lW) + lNE + lNW + lSE + lSW) / 12., sp = sat(abs(av - lM) / rg); sp = smoothstep(0., 1., sp); pf = max(pf, sp * sp * .6);
    vec2 q = vUv; if(h) q.y += pf * sl; else q.x += pf * sl; c = textureLod(uT, q, 0.).rgb;
  } else if(uSharp > 0.){
    float amp = sqrt(sat(min(mn, 1. - mx) / max(mx, .01))); float k = -amp * uSharp * .2; c = sat((m + (n + s + e + w) * k) / (1. + 4. * k));
  }
  o = vec4(c, 1.);
}`;

export interface PostState {
  exposure: number; bloom: number; vignette: number; grain: number; ca: number; hurt: number; vase: number; vaseX: number; vaseY: number;
  fade: number; fadeColor: THREE.Vector3; desat: number; dim: number; tint: THREE.Vector3; focus: number; aperture: number; ao: number; shafts: number; dust: number; sharpen: number;
}

export class Post {
  /** the eye opening in a dark room */ iris = 1; /** 0..1 how shut in the eye is: motes show in the light from a window */ inside = 0;
  s: PostState = { exposure: 1, bloom: 0.055, vignette: 0.32, grain: 0.014, ca: 0, hurt: 0, vase: 0, vaseX: 0.5, vaseY: 0.5, fade: 0, fadeColor: new THREE.Vector3(), desat: 0, dim: 0, tint: new THREE.Vector3(1, 1, 1), focus: 5, aperture: 0, ao: 0.85, shafts: 0.5, dust: 0.3, sharpen: 0.5 };
  main!: THREE.WebGLRenderTarget;
  fx!: THREE.WebGLRenderTarget;
  private comp!: THREE.WebGLRenderTarget; private ao!: THREE.WebGLRenderTarget; private ao2!: THREE.WebGLRenderTarget; private vol!: THREE.WebGLRenderTarget; private vol2!: THREE.WebGLRenderTarget;
  private past: THREE.WebGLRenderTarget[] = []; private flip = 0; private fresh = true; private readonly VP = new THREE.Matrix4(); private readonly was = new THREE.Matrix4(); private readonly eye = new THREE.Vector3(1e9, 0, 0); private readonly plain = new THREE.Matrix4(); private jit = false;
  private dof!: THREE.WebGLRenderTarget; private ldr!: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private up: THREE.WebGLRenderTarget[] = [];
  private m: Record<string, THREE.RawShaderMaterial>;
  readonly depthU: Record<string, THREE.IUniform>;
  w = 0; h = 0;
  opt = { ao: true, vol: true, samples: 4, fxaa: true, bloom: true, taa: true };
  private r: THREE.WebGLRenderer;
  hasFx = false;

  constructor(r: THREE.WebGLRenderer) {
    this.r = r;
    const c = { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind };
    const D = (this.depthU = { uDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(0.2, 5000) } });
    const mk = (fragment: string, u: Record<string, THREE.IUniform>) => material({ vertex: FS_VERT, fragment, uniforms: u, depthTest: false, depthWrite: false });
    const V = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), T = () => ({ value: null as THREE.Texture | null }), N = (x = 0) => ({ value: x });
    this.m = {
      ao: mk(AO, { ...c, ...D, uPx: V(), uRad: N(0.55), uProjK: N(1) }),
      aoBlur: mk(BLUR_AO, { ...c, uT: T(), uDir: V() }),
      vol: mk(VOL, lit({ ...D, uShaft: N(0), uDust: N(0), uFrame: N(0) })),
      comp: mk(COMPOSITE, { ...c, ...D, uColor: T(), uAO: T(), uVol: T(), uFx: T(), uHalf: V(), uAOk: N(0), uVolOn: N(0), uFxOn: N(0) }),
      down: mk(DOWN, { ...c, uT: T(), uPx: V(), uFirst: N(0) }),
      up: mk(UP, { ...c, uT: T(), uBase: T(), uPx: V(), uK: N(0.5) }),
      dof: mk(DOF, { ...c, ...D, uT: T(), uPx: V(), uFocus: N(5), uAperture: N(0) }),
      final: mk(FINAL, { ...c, ...D, uColor: T(), uBloom: T(), uDofT: T(), uExposure: N(1), uBloomK: N(0), uDofOn: N(0), uVig: N(0), uGrain: N(0), uCA: N(0), uSat: N(1), uContrast: N(1), uHurt: N(0), uVase: N(0), uVaseSeed: N(3), uFade: N(0), uDesat: N(0), uDim: N(0),
        uLift: { value: new THREE.Vector3() }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uFadeCol: { value: this.s.fadeColor }, uTint: { value: this.s.tint }, uRes: V(), uVaseInk: { value: new THREE.Vector4(0.5, 0.5, 0, 0) } }),
      taa: mk(TAA, { ...c, ...D, uT: T(), uHist: T(), uCurVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uPx: V(), uReset: N(1) }),
      fxaa: mk(FXAA, { ...c, uT: T(), uPx: V(), uSharp: N(0.4), uAA: N(1) }),
    };
  }

  resize(w: number, h: number) {
    w = Math.max(16, w | 0); h = Math.max(16, h | 0);
    if (w === this.w && h === this.h && this.main?.samples === this.opt.samples) return;
    this.w = w; this.h = h;
    for (const t of [this.main, this.fx, this.comp, this.ao, this.ao2, this.vol, this.vol2, this.dof, this.ldr, ...this.past, ...this.down, ...this.up]) { t?.depthTexture?.dispose(); t?.dispose(); }
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.main = rt(w, h, { samples: this.opt.samples, depthBuffer: true, depthTexture: depth });
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.fx = rt(hw, hh); this.comp = rt(w, h); this.ao = rt(hw, hh); this.ao2 = rt(hw, hh);
    this.vol = rt(hw / 1.5, hh / 1.5); this.vol2 = rt(hw / 1.5, hh / 1.5); this.dof = rt(hw, hh);
    this.ldr = rt(w, h, { type: THREE.UnsignedByteType });
    this.past = [rt(w, h), rt(w, h)]; this.fresh = true; this.down = []; this.up = [];
    let a = hw, b = hh;
    for (let i = 0; i < 6 && Math.min(a, b) > 4; i++) { this.down.push(rt(a, b)); this.up.push(rt(a, b)); a = Math.ceil(a / 2); b = Math.ceil(b / 2); }
  }

  setGrade(h: Hour) {
    const f = this.m.final.uniforms;
    f.uLift.value.set(...h.lift); f.uGamma.value.set(...h.gamma); f.uGain.value.set(...h.gain); f.uSat.value = h.sat; f.uContrast.value = h.contrast;
    this.s.exposure = h.exposure; this.s.shafts = h.shafts; this.s.dust = h.dust;
  }

  bindDepth(cam: THREE.PerspectiveCamera) {
    this.depthU.uDepth.value = this.main.depthTexture;
    this.depthU.uInvProj.value.copy(cam.projectionMatrixInverse);
    this.depthU.uInvView.value.copy(cam.matrixWorld);
    this.depthU.uNF.value.set(cam.near, cam.far);
  }
  get depthUniforms() { return this.depthU; }

  /** Before the picture is drawn: move the eye by part of a pixel. */
  shake(cam: THREE.PerspectiveCamera, frame: number) {
    this.plain.copy(cam.projectionMatrix); this.jit = this.opt.taa; const hal = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
    this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!this.jit) { this.fresh = true; return; }
    const i = (frame % 8) + 1; cam.projectionMatrix.elements[8] += (hal(i, 2) * 2) / this.w; cam.projectionMatrix.elements[9] += (hal(i, 3) * 2) / this.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  /** main (and optionally fx) must be drawn. Ends on the screen, or on `out`. */
  render(cam: THREE.PerspectiveCamera, frame: number, out: THREE.WebGLRenderTarget | null = null) {
    const { r, m, s, w, h } = this, hw = this.ao.width, hh = this.ao.height;
    this.bindDepth(cam);
    if (this.opt.ao && s.ao > 0) {
      m.ao.uniforms.uPx.value.set(1 / hw, 1 / hh);
      m.ao.uniforms.uProjK.value = cam.projectionMatrix.elements[5] * 0.5;
      blit(r, m.ao, this.ao);
      m.aoBlur.uniforms.uT.value = this.ao.texture; m.aoBlur.uniforms.uDir.value.set(1 / hw, 0); blit(r, m.aoBlur, this.ao2);
      m.aoBlur.uniforms.uT.value = this.ao2.texture; m.aoBlur.uniforms.uDir.value.set(0, 1 / hh); blit(r, m.aoBlur, this.ao);
    }
    if (this.opt.vol) {
      m.vol.uniforms.uShaft.value = s.shafts * (1 + 1.6 * this.inside); m.vol.uniforms.uDust.value = s.dust * (1 + 2.4 * this.inside); m.vol.uniforms.uFrame.value = frame % 64;
      blit(r, m.vol, this.vol);
      // the march is jittered; two small blurs hide it
      m.up.uniforms.uK.value = 1;
      m.up.uniforms.uT.value = this.vol.texture; m.up.uniforms.uBase.value = this.vol.texture; m.up.uniforms.uPx.value.set(1.5 / this.vol.width, 1.5 / this.vol.height);
    }
    const c = m.comp.uniforms;
    c.uColor.value = this.main.texture; c.uAO.value = this.ao.texture; c.uVol.value = this.vol.texture; c.uFx.value = this.fx.texture; c.uHalf.value.set(1 / hw, 1 / hh);
    c.uAOk.value = this.opt.ao ? s.ao : 0; c.uVolOn.value = this.opt.vol ? 1 : 0; c.uFxOn.value = this.hasFx ? 1 : 0;
    blit(r, m.comp, this.comp); let shot = this.comp;
    if (this.jit) {
      const t = m.taa.uniforms, x = cam.matrixWorld.elements, cut = Math.hypot(x[12] - this.eye.x, x[13] - this.eye.y, x[14] - this.eye.z) > 3; this.eye.set(x[12], x[13], x[14]); this.flip ^= 1; const to = this.past[this.flip];
      t.uT.value = this.comp.texture; t.uHist.value = this.past[this.flip ^ 1].texture; t.uCurVP.value.copy(this.VP); t.uPrevVP.value.copy(this.was); t.uPx.value.set(1 / w, 1 / h); t.uReset.value = this.fresh || cut ? 1 : 0; this.fresh = false; this.was.copy(this.VP); blit(r, m.taa, to); shot = to;
    }
    if (this.opt.bloom) {
      let src: THREE.WebGLRenderTarget = shot;
      this.down.forEach((d, i) => { m.down.uniforms.uT.value = src.texture; m.down.uniforms.uPx.value.set(1 / src.width, 1 / src.height); m.down.uniforms.uFirst.value = i === 0 ? 1 : 0; blit(r, m.down, d); src = d; });
      for (let i = this.down.length - 2; i >= 0; i--) { m.up.uniforms.uK.value = 0.62; m.up.uniforms.uT.value = src.texture; m.up.uniforms.uBase.value = this.down[i].texture; m.up.uniforms.uPx.value.set(1 / src.width, 1 / src.height); blit(r, m.up, this.up[i]); src = this.up[i]; }
    }
    if (s.aperture > 0.01) { const d = m.dof.uniforms; d.uT.value = shot.texture; d.uPx.value.set(1 / hw, 1 / hh); d.uFocus.value = s.focus; d.uAperture.value = s.aperture; blit(r, m.dof, this.dof); }
    const f = m.final.uniforms;
    f.uColor.value = shot.texture; f.uBloom.value = this.up[0].texture; f.uDofT.value = this.dof.texture; f.uDofOn.value = s.aperture > 0.01 ? 1 : 0;
    f.uExposure.value = s.exposure * this.iris; f.uBloomK.value = this.opt.bloom ? s.bloom : 0; f.uVig.value = s.vignette; f.uGrain.value = s.grain; f.uCA.value = s.ca; f.uHurt.value = s.hurt;
    f.uVase.value = s.vase; f.uVaseInk.value.set(s.vaseX, s.vaseY, 0, 0); f.uFade.value = s.fade; f.uDesat.value = s.desat; f.uDim.value = s.dim; f.uRes.value.set(w, h);
    blit(r, m.final, this.ldr);
    const x = m.fxaa.uniforms; x.uT.value = this.ldr.texture; x.uPx.value.set(1 / w, 1 / h); x.uSharp.value = s.sharpen; x.uAA.value = this.opt.fxaa ? 1 : 0;
    blit(r, m.fxaa, out);
    if (this.jit) { cam.projectionMatrix.copy(this.plain); cam.projectionMatrixInverse.copy(this.plain).invert(); this.jit = false; }
  }
}
