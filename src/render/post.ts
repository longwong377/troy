// Everything between the lit HDR image and the screen.
import * as THREE from 'three';
import { G, GB, GLSL_GBUF, GLSL_LIGHT, lit, material } from './globals.ts';
import { blit, FS_VERT, rt, primed } from './fullscreen.ts';
import type { Hour } from './sky.ts';

const DEPTH = /* glsl */ `
uniform sampler2D uDepth; uniform mat4 uInvProj, uInvView; uniform vec2 uNF;
float linZ(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
vec3 viewPos(vec2 uv){ float d = textureLod(uDepth, uv, 0.).r; vec4 p = uInvProj * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }
`;

/** How a pixel has moved since the last frame, in screen widths: the eye's own moving, told from the depth, and what the thing there did besides. */
const MOTION = /* glsl */ `
uniform sampler2D uG; uniform mat4 uCurVP, uPrevVP; uniform float uGOn;
${GLSL_GBUF}
vec2 motion(vec2 uv){ vec3 vp = viewPos(uv); vec4 w = uInvView * vec4(vp, 1.), a = uCurVP * w, b = uPrevVP * w; vec2 own = uGOn > 0. ? unpackMV(textureLod(uG, uv, 0.)) : vec2(0.); if(b.w <= .05) return own; return (length(vp) < 1.15 && uGOn < .5 ? vec2(0.) : (a.xy / a.w - b.xy / b.w) * .5) + own; }
`;

// Two things that depth alone can tell. How much sky a point can see: the horizon is searched out along slices through the eye's ray and
// what lies open between is integrated exactly (Jimenez et al., "Practical realtime strategies for accurate indirect occlusion"). And the last hand's breadth
// of a shadow, where a foot meets the ground, which is finer than any shadow map: a short walk toward the sun.
const AO = /* glsl */ `
in vec2 vUv; out vec4 o; uniform vec2 uPx; uniform float uRad, uProjK, uTurn; uniform mat4 uProj, uView;
${DEPTH}
${GLSL_LIGHT}
float ac(float x){ return acos(clamp(x, -1., 1.)); }
float sunHere(vec3 P){ for(int c = 0; c < 4; c++){ vec4 inf = uShadowInfo[c]; if(inf.w <= 0.) continue; vec3 off = P - inf.xyz; off -= uSunDir * dot(off, uSunDir); if(length(off) > inf.w * .96) continue; vec4 h = uShadowM[c] * vec4(P + uSunDir * inf.w * uShadowPx * 8., 1.); return texture(uShadow, vec3(h.xy, h.z)); } return 1.; }
void main(){
  float d0 = textureLod(uDepth, vUv, 0.).r;
  if(d0 >= 1.){ o = vec4(1., 1e4, 1., 1.); return; }
  vec3 P = viewPos(vUv);
  vec3 r = viewPos(vUv + vec2(uPx.x, 0)) - P, l = P - viewPos(vUv - vec2(uPx.x, 0)), t = viewPos(vUv + vec2(0, uPx.y)) - P, b = P - viewPos(vUv - vec2(0, uPx.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)), V = normalize(-P); float z = -P.z;
  float nigh = 1. - smoothstep(1.3, 3.2, z); /* close to, a man's own nose and neck must not count as a cave */ float R = uRad * mix(1., .50, nigh) * (1. + sat(z / 30.) * 2.5), rp = min(uProjK * R / z, .22);
  float n1 = fract(ign(gl_FragCoord.xy) + uTurn * .61803), n2 = fract(ign(gl_FragCoord.yx + 47.) + uTurn * .75488), a = 0.; vec3 Q = P * .9985 + N * (.004 + z * uPx.y * .5); // multisampled depth is only known to about a pixel
  for(int s = 0; s < SLICES; s++){
    float ph = (float(s) + n1) * PI / float(SLICES); vec2 w = vec2(cos(ph), sin(ph)), uvw = w * vec2(uPx.x / uPx.y, 1.) * rp; vec3 D = vec3(w, 0.), oD = D - V * dot(D, V), ax = normalize(cross(oD, V)), pN = N - ax * dot(N, ax);
    float ln = max(length(pN), 1e-4), cn = sat(dot(pN, V) / ln), n = sign(dot(oD, pN)) * ac(cn), l0 = cos(n + PI * .5), l1 = cos(n - PI * .5), h0 = l0, h1 = l1;
    for(int i = 0; i < 4; i++){ float f = (float(i) + n2) / 4.; f = f * f + .02; vec3 A = viewPos(vUv + uvw * f) - Q, B = viewPos(vUv - uvw * f) - Q; float da = length(A), db = length(B); h0 = max(h0, mix(l0, dot(A, V) / da, sat(1.6 - 1.6 * da / R))); h1 = max(h1, mix(l1, dot(B, V) / db, sat(1.6 - 1.6 * db / R))); }
    float a0 = -ac(h1), a1 = ac(h0); a0 = n + clamp(a0 - n, -PI * .5, PI * .5); a1 = n + clamp(a1 - n, -PI * .5, PI * .5);
    a += ln * .25 * (2. * cn + 2. * (a0 + a1) * sin(n) - cos(2. * a0 - n) - cos(2. * a1 - n));
  }
  a = sat(a / float(SLICES)); a = mix(a, .36 + .64 * a, .75 * nigh); a = mix(a, 1., smoothstep(70., 160., z));
  // how much of the light here is the sun's, and whether something small stands in its way
  vec3 wp = (uInvView * vec4(P, 1.)).xyz, wn = normalize(mat3(uInvView) * N); float nl = dot(wn, uSunDir), sky = max(dot(irradiance(wn), vec3(.3, .6, .1)), 1e-4), sun = dot(uSunCol, vec3(.3, .6, .1)) * sat(nl) / PI; if(sun > sky * .02) sun *= sunHere(wp); float part = sun / (sun + sky), cs = 1.;
  if(part > .04 && z < 170.){
    vec3 L = normalize((uView * vec4(uSunDir, 0.)).xyz); float len = clamp(z * .034, .10, 2.2), th = len * .30 + .03, bias = .008 + z * uPx.y * 1.3; vec4 A = uProj * vec4(P + N * bias * .6, 1.), B = uProj * vec4(P + N * bias * .6 + L * len, 1.);
    if(B.w > .05) for(int i = 0; i < 9; i++){ float f = (float(i) + .25 + n2 * .9) / 9.; vec4 q = mix(A, B, f); vec2 uv = q.xy / q.w * .5 + .5; if(uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) break; float dz = q.w - linZ(textureLod(uDepth, uv, 0.).r); if(dz > bias && dz < th + bias){ cs = f * f * .85; break; } }
    cs = mix(cs, 1., smoothstep(110., 170., z));
  }
  o = vec4(a, z, cs, part);
}`;
const BLUR_AO = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec4 c = textureLod(uT, vUv, 0.); vec3 s = c.rba; float w = 1., wc = 1.;
  for(int i = -3; i <= 3; i++){ if(i == 0) continue; vec4 t = textureLod(uT, vUv + uDir * float(i), 0.); float k = exp(-float(i*i) * .12) * max(0., 1. - abs(t.g - c.g) * 6. / (c.g * .12 + .5)), kc = k * exp(-float(i*i) * .35); s.xz += t.ra * k; w += k; s.y += t.b * kc; wc += kc; }
  o = vec4(s.x / w, c.g, s.y / wc, s.z / w); }`;

// What stands on a wet road, a polished floor or the sea is seen in it. The sky was already there; where a ray through the picture finds something nearer, that takes the sky's place.
const SSR = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uColor, uG; uniform vec2 uPx; uniform mat4 uProj, uView; uniform float uTurn;
${DEPTH}
${GLSL_LIGHT}
void main(){
  o = vec4(0.); vec4 g = textureLod(uG, vUv, 0.); float k = g.a * g.a * smoothstep(.56, .34, g.b); if(k < .012 || textureLod(uDepth, vUv, 0.).r >= 1.) return;
  vec3 P = viewPos(vUv); vec3 r = viewPos(vUv + vec2(uPx.x, 0)) - P, l = P - viewPos(vUv - vec2(uPx.x, 0)), t = viewPos(vUv + vec2(0, uPx.y)) - P, b = P - viewPos(vUv - vec2(0, uPx.y));
  vec3 n0 = cross(r, t), n1_ = cross(l, b), nn = cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b); float even = dot(n0, n1_) / (length(n0) * length(n1_) + 1e-12); if(!(even > .80) || dot(nn, nn) < 1e-14) return; /* depth alone says nothing sure of a thing that turns away within a pixel: that keeps the sky it has */
  vec3 N = normalize(mat3(uInvView) * nn), wp = (uInvView * vec4(P, 1.)).xyz, V = normalize(uCam - wp); float z = -P.z, n1 = fract(ign(gl_FragCoord.xy) + uTurn * .61803), n2 = fract(ign(gl_FragCoord.yx + 47.) + uTurn * .75488);
  if(N.y > .8){ float f = 5.5 / (1. + z * .05); vec2 q = wp.xz * f + vec2(uTime * .7, 0.); N.xz += (vec2(vnoise(q), vnoise(q + 31.7)) - .5) * g.b * .32; } /* no water lies quite flat */ N.xz += (vec2(n1, n2) - .5) * g.b * g.b * .5; N = normalize(N);
  vec3 R = reflect(-V, N); if(dot(R, N) < .01) return; vec3 rv = mat3(uView) * R, S = P + mat3(uView) * N * (.01 + z * .004); float far = 6. + z * 1.6; if(rv.z > 0.) far = min(far, (-S.z - .15) / rv.z); if(far < .2) return;
  vec4 A = uProj * vec4(S, 1.), B = uProj * vec4(S + rv * far, 1.); float ka = 1. / A.w, kb = 1. / B.w; vec2 ua = A.xy * ka * .5 + .5, ub = B.xy * kb * .5 + .5, du = ub - ua; float px = length(du / uPx); if(px < 2.) return;
  { vec2 e = max(vec2(0.), max(ub - 1., -ub)) / max(abs(du), 1e-4); float cut = 1. - max(e.x, e.y); ub = ua + du * cut; kb = mix(ka, kb, cut); du = ub - ua; } /* no walking about outside the picture */
  const int K = 22; float was = 0., hit = -1., last = A.w;
  for(int i = 0; i < K; i++){ float f = (float(i) + .35 + n1 * .65) / float(K); f = f * mix(f, 1., .35); float w = 1. / mix(ka, kb, f), sz = linZ(textureLod(uDepth, ua + du * f, 0.).r), dz = w - sz; if(dz > 0. && dz < abs(w - last) * 1.6 + .06 + w * .02){ hit = f; break; } was = f; last = w; }
  if(hit < 0.) return; float lo = was, hi = hit; for(int i = 0; i < 5; i++){ float f = (lo + hi) * .5; if(1. / mix(ka, kb, f) > linZ(textureLod(uDepth, ua + du * f, 0.).r)) hi = f; else lo = f; }
  vec2 uv = ua + du * hi; if(textureLod(uDepth, uv, 0.).r >= 1.) return; vec2 e = min(uv, 1. - uv); float sure = smoothstep(0., .07, min(e.x, e.y)) * smoothstep(1., .8, hi) * smoothstep(.9, .5, dot(R, V));
  vec3 sk = envSpec(R, g.b) * dayIn(skyAt(wp, N)), c = textureLod(uColor, uv, 0.).rgb; { float m = max(c.r, max(c.g, c.b)), top = 1.2 + 2.5 * max(sk.r, max(sk.g, sk.b)); if(!(m < 1e4)) return; c *= min(1., top / max(m, 1e-3)); } sure *= smoothstep(.80, .95, even); vec3 own = textureLod(uColor, vUv, 0.).rgb; float metal = smoothstep(.30, .50, k) * smoothstep(.25, .5, dot(N, V)); vec3 tint = mix(vec3(1.), own / max(max(own.r, max(own.g, own.b)), 1e-3), metal * .8);
  o = vec4(max((c - sk) * k * tint, -own * .8) * (1. - fogAmount(wp)) * sure, 1.);
}`;

// Things that move while the shutter is open leave a streak. The longest streak near each patch of the picture is found first, small; only there is anything gathered. (McGuire et al., "A reconstruction filter for plausible motion blur".)
const TILE = /* glsl */ `
in vec2 vUv; out vec4 o; uniform vec2 uTilePx; uniform float uShut, uMost; uniform vec2 uAsp;
${DEPTH}${MOTION}
void main(){ vec2 m = vec2(0.); float l = 0.; for(int j = 0; j < 4; j++) for(int i = 0; i < 4; i++){ vec2 v = motion(vUv + (vec2(i, j) - 1.5) * .25 * uTilePx) * uShut; float k = length(v * uAsp); if(k > l){ l = k; m = v; } } if(l > uMost) m *= uMost / l; o = vec4(m, 0., 1.); }`;
const NEAR_TILE = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uTilePx, uAsp;
void main(){ vec2 m = vec2(0.); float l = -1.; for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 v = textureLod(uT, vUv + vec2(i, j) * uTilePx, 0.).xy; float k = length(v * uAsp); if(k > l){ l = k; m = v; } } o = vec4(m, 0., 1.); }`;
const STREAK = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uT, uTile; uniform vec2 uTilePx, uAsp; uniform float uShut, uMost, uPxH;
${DEPTH}${MOTION}
float cone(float d, float v){ return sat(1. - d / max(v, 1e-5)); } float cyl(float d, float v){ return 1. - smoothstep(.95 * v, 1.05 * v + 1e-5, d); }
void main(){
  vec4 c0 = textureLod(uT, vUv, 0.); float j = ign(gl_FragCoord.xy) - .5; vec2 n = textureLod(uTile, vUv + (vec2(j, ign(gl_FragCoord.yx + 13.) - .5)) * uTilePx * .5, 0.).xy; float ln = length(n * uAsp); if(ln < uPxH * .75){ o = c0; return; }
  vec2 v0 = motion(vUv) * uShut; float l0 = min(length(v0 * uAsp), uMost), z0 = linZ(textureLod(uDepth, vUv, 0.).r), w = uPxH / max(l0, uPxH * .5) + .35; vec3 s = c0.rgb / (1. + max(c0.r, max(c0.g, c0.b)) * .15) * w;
  const int K = 11; for(int i = 0; i < K; i++){ if(i == K / 2) continue; float t = mix(-1., 1., (float(i) + j + 1.) / float(K + 1)); vec2 q = vUv + n * t; if(q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue; float d = abs(t) * ln, z = linZ(textureLod(uDepth, q, 0.).r), lv = min(length(motion(q) * uShut * uAsp), uMost), soft = .06 * min(z, z0) + .02;
    float f = sat(1. - (z - z0) / soft), b = sat(1. - (z0 - z) / soft), a = f * cone(d, lv) + b * cone(d, l0) + cyl(d, lv) * cyl(d, l0) * 2.; vec3 c = textureLod(uT, q, 0.).rgb; s += c / (1. + max(c.r, max(c.g, c.b)) * .15) * a; w += a; }
  s /= w; s /= max(1. - max(s.r, max(s.g, s.b)) * .15, .02); o = vec4(s, c0.a);
}`;

const VOL = /* glsl */ `
in vec2 vUv; out vec4 o; uniform float uShaft, uDust, uRainK, uMist, uLow; uniform float uFrame;
#define REACH 240.
${DEPTH}
${GLSL_LIGHT}
float lightAt(vec3 P){
  for(int c = 0; c < 4; c++){ vec4 inf = uShadowInfo[c]; if(inf.w <= 0.) continue; vec3 off = P - inf.xyz; off -= uSunDir * dot(off, uSunDir); if(length(off) > inf.w * .96) continue; vec4 h = uShadowM[c] * vec4(P, 1.); return texture(uShadow, vec3(h.xy, h.z - .0004)) * cloudAt(P); }
  return cloudAt(P);
}
void main(){
  vec3 vp = viewPos(vUv); float L = length(vp); vec3 rd = normalize((uInvView * vec4(vp, 0.)).xyz);
  float D = min(L, REACH); vec3 acc = vec3(0); float tr = 1.;
  float j = fract(ign(gl_FragCoord.xy) + uFrame * .61803);
  float prev = 0.; float veil = 0.; if(uRainK > 0.){ float az = atan(rd.x, rd.z); veil = uRainK * (.20 + 1.25 * vnoise(vec2(az * 34. + rd.y * 5., rd.y * 2.6 + uTime * 2.3)) * vnoise(vec2(az * 7. - uTime * .35, uTime * .4))) * .0085; } // rain at a distance is not drops, it is curtains
  float mu = max(dot(rd, uSunDir), 0.), ph = .058 + .18 * pow(mu, 4.) + .42 * pow(mu, 22.); vec3 amb = irradiance(vec3(0, 1, 0)) * .32; vec2 wd = uWind.xy * uTime;
  for(int i = 0; i < STEPS; i++){
    float f = (float(i) + j) / float(STEPS), t = D * f * f; float ds = t - prev; prev = t;
    vec3 P = uCam + rd * t;
    float h = max(P.y, 0.), low = max(P.y - uLow, 0.), off = smoothstep(30., 150., t);
    float den = uShaft * mix(.0060, .0032, off) * exp(-h * .030);
    if(uMist > 0.){ // it lies in banks a man high, with bare ground between them, and goes where the wind takes it
      vec3 q = vec3(P.x - wd.x * .8, P.y * 2.0 - uTime * .05, P.z - wd.y * .8) * .034; float nz = vnoise3(q);
#if STEPS > 8
      nz = nz * .66 + vnoise3(q * 3.1 + 5.) * .34;
#endif
      den += uMist * exp(-low * .34) * (.0035 + .046 * smoothstep(.36, .80, nz)) * smoothstep(.8, 11., t) * mix(1., .55, off); }
    if(uDust > 0.){ vec3 q = P * .16 - vec3(uWind.x, 0., uWind.y) * uTime * .35; float nz = vnoise3(q);
#if STEPS > 8
      nz = nz * .65 + vnoise3(q * 2.7) * .35;
#endif
      den += uDust * .020 * exp(-low * .26) * smoothstep(.32, .8, nz) * (1. - .75 * off); }
    den += veil * smoothstep(1.5, 12., t);
    float sky = t < 34. ? skyAt(P, vec3(0)) : 1., in_ = smoothstep(.62, .22, sky); /* under a roof: no mist and no dust of the plain, but the smoke of the hearth, which has nowhere to go and hangs in layers below the beams */
    if(in_ > 0.){ float nz = vnoise3(vec3(P.x * .55 + uTime * .03, P.y * 1.7 - uTime * .05, P.z * .55)); den = mix(den, .010 + .050 * smoothstep(.30, .78, nz), in_); }
    float s = lightAt(P); float a = 1. - exp(-den * ds);
    acc += tr * a * (uSunCol * s * mix(ph, ph * 1.4 + .10, in_) + amb * mix(vec3(1.), dayIn(sky) * .8, in_)); tr *= 1. - a;
  }
  o = vec4(acc, tr);
}`;

const COMPOSITE = /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D uColor, uAO, uVol, uFx, uSsr; uniform vec2 uHalf; uniform float uAOk, uVolOn, uFxOn, uSsrOn, uReek;
${DEPTH}
${GLSL_LIGHT}
/** Smoke hangs in a room and mist over a camp at night, and round every flame it is lit: what one light gives back along the whole way to a wall, summed exactly. */
vec3 halo(vec2 uv, float z){
  vec3 vp = viewPos(uv); float L = min(length(vp), 60.); vec3 rd = normalize(mat3(uInvView) * vp), c = vec3(0.);
  for(int i = 0; i < min(uPLn, 8); i++){ vec3 d = uPL[i].xyz - uCam; float b = dot(d, rd), h2 = max(dot(d, d) - b * b, 0.) + .05, h = sqrt(h2), rr = uPL[i].w; if(h > rr) continue; float w = 1. - h / rr; c += uPLc[i].rgb * w * w * (atan((L - b) / h) + atan(b / h)) / h; }
  c *= uReek * .0796; return c / (1. + dot(c, vec3(.3, .55, .15)) * 11.); /* standing next to a bonfire is bright, not blind */
}
vec4 upsample(sampler2D t, vec2 uv, float z){ // depth aware: compare against the four half resolution neighbours
  vec2 p = uv / uHalf - .5, f = fract(p), b = (floor(p) + .5) * uHalf; vec4 s = vec4(0); float w = 0.;
  for(int i = 0; i < 4; i++){ vec2 q = vec2(i & 1, i >> 1); vec2 c = b + q * uHalf; float zz = linZ(textureLod(uDepth, c, 0.).r); vec2 g = mix(1. - f, f, q); float k = (g.x * g.y + .002) / (.02 + abs(zz - z) / z * 12.); s += textureLod(t, c, 0.) * k; w += k; }
  return s / w; }
void main(){
  vec4 c = textureLod(uColor, vUv, 0.); float z = linZ(textureLod(uDepth, vUv, 0.).r);
  if(uAOk > 0. && z < uNF.y * .9){ // what is shut off from the sky loses the sky's light, and what is shut off from the sun the sun's; each only its own
    vec4 q = upsample(uAO, vUv, z); float a = mix(1., q.r, uAOk), cs = mix(1., q.b, uAOk); vec3 alb = vec3(.40, .31, .22), m = max(vec3(a), ((a * (2.0404 * alb - .3324) + (-4.7951 * alb + .6417)) * a + (2.7552 * alb + .6903)) * a); /* light gets into a corner by way of its walls */
    float lum = dot(c.rgb, vec3(.3, .6, .1)), hot = sat(lum * .035); vec3 dim = m * (1. - q.a) + mix(vec3(1.), m, .55) * cs * q.a; c.rgb *= mix(dim, vec3(1.), hot); }
  if(uSsrOn > 0.) c.rgb = max(c.rgb + upsample(uSsr, vUv, z).rgb, 0.);
  if(uVolOn > 0.){ vec4 v = vec4(0); float vw = 0., zc = min(z, 235.); /* few steps, each pixel starting elsewhere: neighbours make up the rest */ for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 q = vUv + vec2(i, j) * uHalf * 1.55; float zz = min(linZ(textureLod(uDepth, q, 0.).r), 235.), k = (i == 0 && j == 0 ? 1.2 : i == 0 || j == 0 ? 1. : .8) / (.04 + abs(zz - zc) / zc); v += textureLod(uVol, q, 0.) * k; vw += k; } v /= vw; c.rgb = c.rgb * v.a + v.rgb; }
  if(uFxOn > 0.){ vec4 f = upsample(uFx, vUv, z); /* dust may hide an army, never the man in front of you: thick as it likes far off, and near by only ever a veil */ float a = 1. - f.a, most = mix(.40, .86, smoothstep(9., 60., z)), k = most * (1. - exp(-a / most)); c.rgb = c.rgb * (1. - k) + f.rgb * (a > .001 ? k / a : 1.); }
  if(uReek > 0. && uPLn > 0) c.rgb += halo(vUv, z);
  o = vec4(min(max(c.rgb, vec3(0.)), vec3(400.)), c.a);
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
uniform sampler2D uColor, uBloom, uDofT; uniform float uExposure, uBloomK, uDofOn, uVig, uGrain, uCA, uSat, uContrast, uHurt, uVase, uVaseSeed, uFade, uDesat, uDim, uHouse;
uniform vec3 uLift, uGamma, uGain, uFadeCol, uTint, uAdapt; uniform vec2 uRes; uniform vec4 uVaseInk;
${DEPTH}
// Uchimura's curve: long straight middle, soft shoulder. Bronze keeps its colour until it truly blazes.
vec3 curve(vec3 x){ const float P = 1., a = 1.02, m = .22, l = .38, c = 1.28, b = 0.;
  float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P;
  vec3 w0 = 1. - smoothstep(0., m, x), w2 = step(m + l0, x), w1 = 1. - w0 - w2;
  return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(CP * (x - S0))) * w2; }
float lumi(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
/** The painter's box. A pot has black, bone, madder and bronze on it, and this war is told on a pot: those four stay strong, straw and stone are hushed, leaves go to olive and the sky leans to wine; what is dark is dark like ink and not like mud. */
vec3 house(vec3 c, float k){
  float L = lumi(c), mx = max(c.r, max(c.g, c.b)) + 1e-4, w = (c.r - max(c.g, c.b)) / mx, g = (c.g - max(c.r, c.b)) / mx, b = (c.b - max(c.r, c.g)) / mx, y = (c.g - c.b) / mx * step(0., w + .001);
  float s = mix(.74, 1.20, smoothstep(.20, .52, w)); s = mix(min(s, .70), s, smoothstep(.012, .10, L + max(0., w - .60) * .4)); /* wet earth in a bad light is grey, blood never is */ s = mix(s, .40, smoothstep(0., .14, g)); s = mix(s, .64, smoothstep(0., .2, b)); vec3 h = mix(vec3(L), c, s); h = mix(h, h * vec3(1.10, .97, .86), smoothstep(0., .18, g)); h = mix(h, h * vec3(1.05, .985, .945), smoothstep(.02, .30, b));
  { float p = clamp((min(c.r, c.b) - c.g) / mx, 0., 1.); vec3 q = mix(vec3(L), c, .55) * vec3(1.05, .93, .88); h = mix(h, q, smoothstep(.10, .42, p)); } /* murex is a brown sort of purple */
  { float o = smoothstep(.10, .34, w + .5 * y) * smoothstep(.02, .3, y) * step(c.b, c.g); h *= mix(vec3(1.), vec3(1.06, .965, .98), o); } /* ochre leans to red, never to green */
  h *= mix(vec3(.78, .94, 1.20), vec3(1.02, 1., .965), smoothstep(.0, .34, L)); /* light is warm and shadow is cool, or an evening is all one brown */ return max(mix(c, h, k), 0.); }
vec3 look(vec2 uv){
  vec3 c = textureLod(uColor, uv, 0.).rgb;
  if(uCA > 0.){ vec2 d = (uv - .5) * uCA; c.r = textureLod(uColor, uv + d, 0.).r; c.b = textureLod(uColor, uv - d, 0.).b; }
  if(uDofOn > 0.){ vec4 b = textureLod(uDofT, uv, 0.); c = mix(c, b.rgb, b.a); }
  c = mix(c, textureLod(uBloom, uv, 0.).rgb, uBloomK);
  c *= uExposure * uAdapt;
  float L = lumi(c); c = mix(c, vec3(L), sat((L - 2.2) * .07)); // film gives up colour in the brightest light
  { float m = max(c.r, max(c.g, c.b)), h = max(m - .62, 0.); c *= m > .62 ? (.62 + h / (1. + h * .30)) / m : 1.; } // skies and white walls keep their modelling
  c = curve(max(c, 0.));
  c = pow(max(c * uGain + uLift * (1. - c), 0.), 1. / uGamma);
  c = max(c, 0.); c = mix(.18 * pow(c / .18, vec3(uContrast)), mix(vec3(.18), c, uContrast), step(.18, c)); /* below the middle it deepens and never cuts off: there's always something to see in a shadow */
  c = max(mix(vec3(lumi(c)), c, uSat * (1. - uDesat)), 0.);
  return house(c, uHouse) * uTint;
}
// ---- the vase: what the poets and painters will make of this moment -------------------------
float key(vec2 p){ // running meander
  p.x = fract(p.x) * 8.; p.y = p.y * 8.; vec2 i = floor(p); int x = int(i.x), y = int(i.y);
  if(y == 0 || y == 7) return 1.; if(y < 0 || y > 7) return 0.;
  if(x == 0) return 1.; if(y == 6 && x < 6) return 1.; if(x == 5 && y > 2 && y < 7) return 1.; if(y == 3 && x > 2 && x < 6) return 1.; if(x == 3 && y > 2 && y < 5) return 1.; return 0.; }
/* A brush has no pixels. Every place where one thing stands in front of another is a stroke of so much width, laid between the samples and not on them; where strokes meet they run together. */
float strokes(vec2 uv){
  ivec2 D = textureSize(uDepth, 0); vec2 f = uv * vec2(D) - .5; ivec2 b = ivec2(floor(f)); vec2 o = f - vec2(b); float Z[49]; for(int j = 0; j < 7; j++) for(int i = 0; i < 7; i++) Z[j * 7 + i] = linZ(texelFetch(uDepth, clamp(b + ivec2(i - 3, j - 3), ivec2(0), D - 1), 0).r);
  float dry = 1., wide = .95 * float(D.y) / 720. + .35;
  for(int j = 1; j < 6; j++) for(int i = 1; i < 6; i++){ float z = Z[j * 7 + i], r = Z[j * 7 + i + 1], u = Z[(j + 1) * 7 + i], l = Z[j * 7 + i - 1], d = Z[(j - 1) * 7 + i]; vec2 at = vec2(float(i - 3), float(j - 3)) - o;
    float er = min(abs(r - z), abs(r + l - 2. * z)) / min(z, r), eu = min(abs(u - z), abs(u + d - 2. * z)) / min(z, u); vec2 pr = vec2(at.x + .5, max(abs(at.y) - .5, 0.)), pu = vec2(max(abs(at.x) - .5, 0.), at.y + .5);
    dry *= 1. - smoothstep(.07, .22, er) * smoothstep(wide + .75, wide - .55, length(pr)); dry *= 1. - smoothstep(.07, .22, eu) * smoothstep(wide + .75, wide - .55, length(pu)); }
  return 1. - dry; }
vec3 vase(vec2 uv, vec3 col){
  vec2 px = 1. / uRes; vec4 c = textureLod(uColor, uv, 0.);
  float e = 0., z0 = linZ(textureLod(uDepth, uv, 0.).r); float mask = 0., lx = 0., ly = 0., l0 = 0.; vec3 avg = vec3(0);
  for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 q = uv + vec2(i, j) * px * 1.6; vec4 s = textureLod(uColor, q, 0.); float z = linZ(textureLod(uDepth, q, 0.).r); e += abs(z - z0) / z0; float l = pow(lumi(s.rgb) * uExposure, .5); lx += l * float(i); ly += l * float(j); mask += s.a; l0 += l; avg += s.rgb; }
  mask /= 9.; l0 /= 9.; avg /= 9.; float g = length(vec2(lx, ly)) / (l0 * 3. + .25);
  float line = strokes(uv), inc = smoothstep(.38, .85, g);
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
in vec2 vUv; out vec4 o; uniform sampler2D uT, uHist; uniform vec2 uPx; uniform float uReset;
${DEPTH}${MOTION}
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
  vec2 mv = motion(at), h = vUv - mv; if(h.x < 0. || h.y < 0. || h.x > 1. || h.y > 1.){ o = raw; return; }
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

const NEAREST = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
export interface PostState {
  exposure: number; bloom: number; vignette: number; grain: number; ca: number; hurt: number; vase: number; vaseX: number; vaseY: number;
  fade: number; fadeColor: THREE.Vector3; desat: number; dim: number; tint: THREE.Vector3; focus: number; aperture: number; ao: number; /** 0..1: how long the shutter stays open */ blur: number; shafts: number; dust: number; /** banks of it on the ground */ mist: number; rain: number; sharpen: number;
}

export class Post {
  /** the eye opening in a dark room */ iris = 1; /** 0..1 how shut in the eye is: motes show in the light from a window */ inside = 0; /** how much smoke and damp hangs in the open air, for fires to light */ reek = 0;
  s: PostState = { exposure: 1, bloom: 0.055, vignette: 0.32, grain: 0.014, ca: 0, hurt: 0, vase: 0, vaseX: 0.5, vaseY: 0.5, fade: 0, fadeColor: new THREE.Vector3(), desat: 0, dim: 0, tint: new THREE.Vector3(1, 1, 1), focus: 5, aperture: 0, ao: 1, blur: 0.5, shafts: 0.5, dust: 0.3, mist: 0, rain: 0, sharpen: 0.5 };
  main!: THREE.WebGLRenderTarget;
  fx!: THREE.WebGLRenderTarget;
  comp!: THREE.WebGLRenderTarget; private ao!: THREE.WebGLRenderTarget; private ao2!: THREE.WebGLRenderTarget; private vol!: THREE.WebGLRenderTarget; private vol2!: THREE.WebGLRenderTarget;
  private past: THREE.WebGLRenderTarget[] = []; private flip = 0; private fresh = true; private readonly VP = new THREE.Matrix4(); private readonly was = new THREE.Matrix4(); private readonly eye = new THREE.Vector3(1e9, 0, 0); private readonly plain = new THREE.Matrix4(); private jit = false;
  private ssr!: THREE.WebGLRenderTarget; private tile!: THREE.WebGLRenderTarget; private tile2!: THREE.WebGLRenderTarget; private mb!: THREE.WebGLRenderTarget; private dof!: THREE.WebGLRenderTarget; private ldr!: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private up: THREE.WebGLRenderTarget[] = [];
  private m: Record<string, THREE.RawShaderMaterial>;
  private moveU: Record<string, THREE.IUniform>; private viewU: Record<string, THREE.IUniform>; readonly depthU: Record<string, THREE.IUniform>;
  w = 0; h = 0;
  opt = { ao: true, vol: true, samples: 4, fxaa: true, bloom: true, taa: true, ssr: true, slices: 2, steps: 14 }; /** the lie of the land round the eye, where mist gathers, m */ low = 0; /** how long the last frame took, seconds */ took = 1 / 60;
  private r: THREE.WebGLRenderer;
  hasFx = false; /** drawn on the picture once the air has been laid over it */ over: THREE.Scene | null = null;

  constructor(r: THREE.WebGLRenderer) {
    this.r = r;
    const c = { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind };
    const D = (this.depthU = { uDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(0.2, 5000) } });
    const mk = (fragment: string, u: Record<string, THREE.IUniform>) => material({ vertex: FS_VERT, fragment, uniforms: u, depthTest: false, depthWrite: false });
    const V = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), T = () => ({ value: null as THREE.Texture | null }), N = (x = 0) => ({ value: x }), M4 = () => ({ value: new THREE.Matrix4() }); const J = (this.moveU = { uG: T(), uCurVP: M4(), uPrevVP: M4(), uGOn: N(0) }), X = (this.viewU = { uProj: M4(), uView: M4(), uTurn: N(0) }), S = { uShut: N(0), uMost: N(0.02), uTilePx: V(), uAsp: V() };
    this.m = {
      ao: mk(AO, lit({ ...D, ...X, uPx: V(), uRad: N(0.55), uProjK: N(1) })),
      ssr: mk(SSR, lit({ ...D, ...X, uColor: T(), uG: J.uG, uPx: V() })), tile: mk(TILE, { ...c, ...D, ...J, ...S }), near: mk(NEAR_TILE, { ...c, ...S, uT: T() }), streak: mk(STREAK, { ...c, ...D, ...J, ...S, uT: T(), uTile: T(), uPxH: N(0) }),
      aoBlur: mk(BLUR_AO, { ...c, uT: T(), uDir: V() }),
      vol: mk(VOL, lit({ ...D, uShaft: N(0), uDust: N(0), uRainK: N(0), uFrame: N(0), uMist: N(0), uLow: N(0) })),
      comp: mk(COMPOSITE, lit({ ...c, ...D, uReek: N(0), uColor: T(), uAO: T(), uVol: T(), uFx: T(), uHalf: V(), uAOk: N(0), uVolOn: N(0), uFxOn: N(0), uSsr: T(), uSsrOn: N(0) })),
      down: mk(DOWN, { ...c, uT: T(), uPx: V(), uFirst: N(0) }),
      up: mk(UP, { ...c, uT: T(), uBase: T(), uPx: V(), uK: N(0.5) }),
      dof: mk(DOF, { ...c, ...D, uT: T(), uPx: V(), uFocus: N(5), uAperture: N(0) }),
      final: mk(FINAL, { ...c, ...D, uColor: T(), uBloom: T(), uDofT: T(), uExposure: N(1), uBloomK: N(0), uDofOn: N(0), uVig: N(0), uGrain: N(0), uCA: N(0), uSat: N(1), uContrast: N(1), uHurt: N(0), uVase: N(0), uVaseSeed: N(3), uFade: N(0), uDesat: N(0), uDim: N(0), uHouse: N(1),
        uLift: { value: new THREE.Vector3() }, /** the eye gets used to firelight: after a minute in a room a white wall is white */ uAdapt: { value: new THREE.Vector3(1, 1, 1) }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uFadeCol: { value: this.s.fadeColor }, uTint: { value: this.s.tint }, uRes: V(), uVaseInk: { value: new THREE.Vector4(0.5, 0.5, 0, 0) } }),
      taa: mk(TAA, { ...c, ...D, uT: T(), uHist: T(), ...J, uPx: V(), uReset: N(1) }),
      fxaa: mk(FXAA, { ...c, uT: T(), uPx: V(), uSharp: N(0.4), uAA: N(1) }),
    }; this.m.ao.defines = { SLICES: 2 }; this.m.vol.defines = { STEPS: 14 };
  }

  /** Each of its own programs, to be made ready one after another. */
  prime(): (() => Promise<unknown>)[] { this.m.ao.defines!.SLICES = this.opt.slices; this.m.vol.defines!.STEPS = this.opt.steps; const o = this.opt, no = new Set([o.ao ? '' : 'ao', o.ao ? '' : 'aoBlur', o.ssr && GB.on ? '' : 'ssr', o.vol || GB.on ? '' : 'vol', o.taa ? '' : 'taa']); return Object.entries(this.m).filter(([k]) => !no.has(k)).map(([k, m]) => () => primed(this.r, m, k === 'final' || k === 'fxaa' ? this.ldr : this.comp)); }
  resize(w: number, h: number) {
    w = Math.max(16, w | 0); h = Math.max(16, h | 0);
    if (w === this.w && h === this.h && this.main?.samples === this.opt.samples) return;
    this.w = w; this.h = h;
    for (const t of [this.main, this.fx, this.comp, this.ao, this.ao2, this.vol, this.vol2, this.ssr, this.tile, this.tile2, this.mb, this.dof, this.ldr, ...this.past, ...this.down, ...this.up]) { t?.depthTexture?.dispose(); t?.dispose(); }
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.main = rt(w, h, { samples: this.opt.samples, depthBuffer: true, depthTexture: depth, count: GB.on ? 2 : 1 }); if (GB.on) { const g = this.main.textures[1]; g.type = THREE.UnsignedByteType; g.minFilter = g.magFilter = THREE.NearestFilter; }
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.fx = rt(hw, hh); this.comp = rt(w, h); this.ao = rt(hw, hh); this.ao2 = rt(hw, hh);
    this.vol = rt(hw / 1.5, hh / 1.5); this.vol2 = rt(hw / 1.5, hh / 1.5); this.dof = rt(hw, hh); this.ssr = rt(this.opt.ssr ? hw : 1, this.opt.ssr ? hh : 1); this.tile = rt(w / 16, h / 16, NEAREST); this.tile2 = rt(w / 16, h / 16, NEAREST); this.mb = rt(w, h);
    this.ldr = rt(w, h, { type: THREE.UnsignedByteType });
    this.past = [rt(w, h), rt(w, h)]; this.fresh = true; this.down = []; this.up = [];
    let a = hw, b = hh;
    for (let i = 0; i < 6 && Math.min(a, b) > 4; i++) { this.down.push(rt(a, b)); this.up.push(rt(a, b)); a = Math.ceil(a / 2); b = Math.ceil(b / 2); }
  }

  setGrade(h: Hour) {
    const f = this.m.final.uniforms;
    f.uLift.value.set(...h.lift); f.uGamma.value.set(...h.gamma); f.uGain.value.set(...h.gain); f.uSat.value = h.sat; f.uContrast.value = h.contrast;
    this.s.exposure = h.exposure; this.s.shafts = h.shafts; this.s.dust = h.dust; this.s.mist = h.mist;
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
    this.plain.copy(cam.projectionMatrix); this.jit = this.opt.taa; G.uSpin.value.set(this.jit ? 6.2832 : 0.9, this.jit ? (frame % 64) * 5.588238 : 0); const hal = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
    this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); G.uPrevVP.value.copy(this.fresh ? this.VP : this.was); if (!this.jit) return;
    const i = (frame % 8) + 1; cam.projectionMatrix.elements[8] += (hal(i, 2) * 2) / this.w; cam.projectionMatrix.elements[9] += (hal(i, 3) * 2) / this.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  /** main (and optionally fx) must be drawn. Ends on the screen, or on `out`. */
  render(cam: THREE.PerspectiveCamera, frame: number, out: THREE.WebGLRenderTarget | null = null) {
    const { r, m, s, w, h } = this, hw = this.ao.width, hh = this.ao.height;
    this.bindDepth(cam); const mu = this.moveU, vu = this.viewU, x = cam.matrixWorld.elements, cut = this.fresh || Math.hypot(x[12] - this.eye.x, x[13] - this.eye.y, x[14] - this.eye.z) > 3; this.eye.set(x[12], x[13], x[14]); if (cut) this.was.copy(this.VP); this.fresh = false;
    mu.uG.value = this.main.textures[1] ?? null; mu.uGOn.value = GB.on ? 1 : 0; mu.uCurVP.value.copy(this.VP); mu.uPrevVP.value.copy(this.was); vu.uProj.value.copy(cam.projectionMatrix); vu.uView.value.copy(cam.matrixWorldInverse); vu.uTurn.value = this.jit ? frame % 64 : 0;
    if (this.opt.ao && s.ao > 0) {
      m.ao.uniforms.uPx.value.set(1 / hw, 1 / hh);
      m.ao.uniforms.uProjK.value = cam.projectionMatrix.elements[5] * 0.5;
      if (m.ao.defines!.SLICES !== this.opt.slices) { m.ao.defines!.SLICES = this.opt.slices; m.ao.needsUpdate = true; } blit(r, m.ao, this.ao);
      m.aoBlur.uniforms.uT.value = this.ao.texture; m.aoBlur.uniforms.uDir.value.set(1 / hw, 0); blit(r, m.aoBlur, this.ao2);
      m.aoBlur.uniforms.uT.value = this.ao2.texture; m.aoBlur.uniforms.uDir.value.set(0, 1 / hh); blit(r, m.aoBlur, this.ao);
    }
    const mirror = this.opt.ssr && GB.on && s.vase < 1; if (mirror) { m.ssr.uniforms.uColor.value = this.main.texture; m.ssr.uniforms.uPx.value.set(1 / hw, 1 / hh); blit(r, m.ssr, this.ssr); }
    const air = this.opt.vol || GB.on && this.inside > 0.04; if (air) {
      m.vol.uniforms.uShaft.value = s.shafts * (1 + 1.6 * this.inside); m.vol.uniforms.uDust.value = s.dust * (1 + 2.4 * this.inside) + 0.8 * this.inside; m.vol.uniforms.uRainK.value = s.rain * (1 - this.inside); m.vol.uniforms.uFrame.value = frame % 64; m.vol.uniforms.uMist.value = s.mist * (1 - this.inside); m.vol.uniforms.uLow.value = this.low; if (m.vol.defines!.STEPS !== this.opt.steps) { m.vol.defines!.STEPS = this.opt.steps; m.vol.needsUpdate = true; }
      blit(r, m.vol, this.vol);
      // the march is jittered; two small blurs hide it
      m.up.uniforms.uK.value = 1;
      m.up.uniforms.uT.value = this.vol.texture; m.up.uniforms.uBase.value = this.vol.texture; m.up.uniforms.uPx.value.set(1.5 / this.vol.width, 1.5 / this.vol.height);
    }
    const c = m.comp.uniforms;
    c.uColor.value = this.main.texture; c.uAO.value = this.ao.texture; c.uVol.value = this.vol.texture; c.uFx.value = this.fx.texture; c.uHalf.value.set(1 / hw, 1 / hh);
    c.uAOk.value = this.opt.ao ? s.ao : 0; c.uVolOn.value = air ? 1 : 0; c.uReek.value = this.reek + 0.10 * this.inside; c.uFxOn.value = this.hasFx ? 1 : 0; c.uSsr.value = this.ssr.texture; c.uSsrOn.value = mirror ? 1 : 0;
    blit(r, m.comp, this.comp); if (this.over) { r.setRenderTarget(this.comp); r.render(this.over, cam); } let shot = this.comp;
    if (this.jit) {
      const t = m.taa.uniforms; this.flip ^= 1; const to = this.past[this.flip];
      t.uT.value = this.comp.texture; t.uHist.value = this.past[this.flip ^ 1].texture; t.uPx.value.set(1 / w, 1 / h); t.uReset.value = cut ? 1 : 0; blit(r, m.taa, to); shot = to;
    }
    if (s.blur > 0.01 && !cut && s.vase <= 0) { // at sixty frames a second the shutter is open half of each at most; when frames are slower it stays open no longer
      const k = m.streak.uniforms, asp = w / h; k.uShut.value = s.blur * Math.min(1, 1 / 60 / Math.max(this.took, 1e-3)) * 0.5; k.uMost.value = 0.022; k.uTilePx.value.set(1 / this.tile.width, 1 / this.tile.height); k.uAsp.value.set(asp, 1); k.uPxH.value = 1 / h;
      blit(r, m.tile, this.tile); m.near.uniforms.uT.value = this.tile.texture; blit(r, m.near, this.tile2); k.uT.value = shot.texture; k.uTile.value = this.tile2.texture; blit(r, m.streak, this.mb); shot = this.mb;
    }
    this.was.copy(this.VP);
    if (this.opt.bloom) {
      let src: THREE.WebGLRenderTarget = shot;
      this.down.forEach((d, i) => { m.down.uniforms.uT.value = src.texture; m.down.uniforms.uPx.value.set(1 / src.width, 1 / src.height); m.down.uniforms.uFirst.value = i === 0 ? 1 : 0; blit(r, m.down, d); src = d; });
      for (let i = this.down.length - 2; i >= 0; i--) { m.up.uniforms.uK.value = 0.62; m.up.uniforms.uT.value = src.texture; m.up.uniforms.uBase.value = this.down[i].texture; m.up.uniforms.uPx.value.set(1 / src.width, 1 / src.height); blit(r, m.up, this.up[i]); src = this.up[i]; }
    }
    if (s.aperture > 0.01) { const d = m.dof.uniforms; d.uT.value = shot.texture; d.uPx.value.set(1 / hw, 1 / hh); d.uFocus.value = s.focus; d.uAperture.value = s.aperture; blit(r, m.dof, this.dof); }
    const f = m.final.uniforms;
    f.uColor.value = shot.texture; f.uBloom.value = this.up[0].texture; f.uDofT.value = this.dof.texture; f.uDofOn.value = s.aperture > 0.01 ? 1 : 0;
    f.uExposure.value = s.exposure * this.iris; f.uAdapt.value.set(1 - 0.10 * this.inside, 1 + 0.02 * this.inside, 1 + 0.30 * this.inside); f.uBloomK.value = this.opt.bloom ? s.bloom : 0; f.uVig.value = s.vignette; f.uGrain.value = s.grain; f.uCA.value = s.ca; f.uHurt.value = s.hurt;
    f.uVase.value = s.vase; f.uVaseInk.value.set(s.vaseX, s.vaseY, 0, 0); f.uFade.value = s.fade; f.uDesat.value = s.desat; f.uDim.value = s.dim; f.uRes.value.set(w, h);
    blit(r, m.final, this.ldr);
    const fx = m.fxaa.uniforms; fx.uT.value = this.ldr.texture; fx.uPx.value.set(1 / w, 1 / h); fx.uSharp.value = s.sharpen; fx.uAA.value = this.opt.fxaa ? 1 : 0;
    blit(r, m.fxaa, out);
    if (this.jit) { cam.projectionMatrix.copy(this.plain); cam.projectionMatrixInverse.copy(this.plain).invert(); this.jit = false; }
  }
}
