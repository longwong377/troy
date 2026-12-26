// The one light model of the world. Every material splices GLSL_LIGHT in and shares these uniform objects,
// so changing the hour of the day changes bronze, skin, sand and sea together.
import * as THREE from 'three';

const NIGH = 10;
export const MAX_LIGHTS = 12;

const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });

/** 256 by 256 chances. In red the chance itself; in green the one a layer further in, so that one look gives noise in three directions. */
const NOISE = { value: ((): THREE.DataTexture => {
  const n = 256, r = new Float32Array(n * n), d = new Uint16Array(n * n * 2); let s = 20011; for (let i = 0; i < r.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; let x = s; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; r[i] = (x >>> 0) / 4294967296; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 2; d[i] = THREE.DataUtils.toHalfFloat(r[y * n + x]); d[i + 1] = THREE.DataUtils.toHalfFloat(r[((y + 17) % n) * n + ((x + 37) % n)]); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})() };

/** Uniform objects shared by reference between all materials. */
export const G = {
  uTime: { value: 0 },
  uCam: v3(),
  uSunDir: v3(0.4, 0.6, 0.3),
  uSunCol: v3(10, 9, 8),
  uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
  uEnv: { value: null as THREE.Texture | null },
  uEnvInt: { value: 1 },
  uShadow: { value: null as THREE.Texture | null },
  uShadowM: { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] },
  uShadowInfo: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, // centre xyz, radius
  uShadowPx: { value: 1 / 4096 },
  uShadowSoft: { value: 1.6 },
  /** how far the pattern of samples is turned from pixel to pixel, and by how much more in this frame: a whole turn when the frames are averaged, a nudge when they are not */ uSpin: { value: new THREE.Vector2(0.9, 0) },
  /** light given back to people by everything round them: from the front, and along the edge */ uFill: { value: new THREE.Vector2(0.4, 0.3) },
  /** how far a fire's light goes round a room, against how far it goes in the open */ uHearth: { value: 1 },
  /** density, height falloff, base height, sun glow */
  uFog: v4(0.0006, 0.02, 0, 0.6),
  uFogTint: v3(1, 1, 1),
  uWind: v4(1, 0, 0.3, 1), // xz direction, gustiness, strength
  uPL: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4()) },
  uPLc: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4()) },
  uPLn: { value: 0 }, /** whose side is painted blue, and the other red (1 or 2; 0: nobody's, as it is meant to look) */ uBold: { value: 0 },
  /** the man he is fighting: the middle of him, and how thin the player's own shield and spear should be where they cover him; and which look is the player's */ uVeil: v4(0, 0, 0, 0), uVeilMe: { value: -1 }, /** what is being looked at just now, and how much of whatever hangs between may be done without */ uClear: v4(0, 0, 0, 0),
  /** the nearest people, for the shadows firelight makes of them: x, feet, z, height */ uNigh: { value: Array.from({ length: NIGH }, () => new THREE.Vector4()) }, uNighN: { value: 0 },
  /** a whole town alight: where the middle of it is, and how strongly it burns */ uBlaze: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** low resolution top-down map of light from fires: rgb irradiance */
  uGlow: { value: null as THREE.Texture | null },
  uGlowRect: v4(0, 0, 1, 0), // centre xz, 1/size, strength
  /** trampling, blood and char on the ground around the player */
  uMark: { value: null as THREE.Texture | null },
  uMarkRect: v4(0, 0, 1, 0),
  /** ground two hosts have been walking on: middle and axis, then half along, half across, how badly */ uField: v4(0, 0, 1, 0), uFieldS: v4(1, 1, 0, 0),
  /** a grass fire: middle of the field and its axis; which way it goes, half its length, whether there is one, how far out it began */ uBurn: v4(0, 0, 1, 0), uBurnS: v4(1, 50, 0, 40), /** how far it has come, at 64 places along it */ uBurnF: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, /** rings that somebody lit himself: middle and radius */ uBurnB: { value: [new THREE.Vector4(), new THREE.Vector4()] },
  uWet: { value: 0 },
  /** the shade of clouds on the land: how dark, how much of the land has it, and how far the wind has carried it */ uDapple: v4(0, 0.5, 0, 0),
  /** how far the wind has carried anything loose since the beginning, m */ uBlow: { value: new THREE.Vector2() },
  /** seconds the world went on since the last picture */ uStep: { value: 0 },
  /** how last frame looked at the world, unshaken */ uPrevVP: { value: new THREE.Matrix4() },
  /** how much of the sky is seen from each cell round the eye */ uSky: { value: null as THREE.Texture | null }, uSkyC: v4(), uSkyK: v4(1, 1, 0, 0),
};
/** Beside its light, every opaque thing writes down how it moves, how rough it is and how strongly it mirrors: see gbuffer() below. Decided once, before the first material is made. */
export const GB = { on: false };
export type Uniforms = Record<string, THREE.IUniform>;

export const GLSL_COMMON = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;
#define PI 3.14159265359
#define TAU 6.28318530718
#define sat(x) clamp(x, 0.0, 1.0)
uniform float uTime;
uniform vec3 uCam;
uniform vec4 uWind, uDapple; uniform vec2 uBlow;

float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
/* Noise is read from one small picture and not worked out: written out, it stands hundreds of times in a program, and Windows takes most of a minute to compile each. */
uniform highp sampler2D uChance;
vec2 vnat(vec2 i, vec2 f){ i -= 256. * floor(i / 256.); return textureLod(uChance, (i + .5 + f * f * (3. - 2. * f)) / 256., 0.).rg; }
float vnoise(vec2 p){ vec2 i = floor(p); return vnat(i, p - i).r; }
float vnoise3(vec3 p){ vec3 i = floor(p), f = p - i; vec2 v = vnat(i.xy + vec2(37., 17.) * i.z, f.xy); return mix(v.r, v.g, f.z * f.z * (3. - 2. * f.z)); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float fbm3(vec3 p){ float s=0., a=.5; for(int i=0;i<3;i++){ s+=a*vnoise3(p); p=p*2.03+7.3; a*=.5; } return s; }
uniform vec4 uField, uFieldS;
float fieldTrod(vec2 p){ if(uFieldS.z <= 0.) return 0.; vec2 d = p - uField.xy, q = vec2(dot(d, uField.zw), dot(d, vec2(-uField.w, uField.z))) / uFieldS.xy; float l = length(q); if(l > 1.5) return 0.; float n = vnoise(p * .23) * .55 + vnoise(p * .071 + 4.) * .75, h = vnoise(p * 1.7); return uFieldS.z * smoothstep(1.18, .35, l + (n - .65) * .75) * (.70 + .45 * h); }
uniform vec4 uBurn, uBurnS, uBurnF[16], uBurnB[2];
/** a field on fire. x: metres behind the edge of the fire (less than nothing: it has not come yet); y: how much of the long grass is, or was, here; z: how hot it still is */
vec3 burnAt(vec2 p){ if(uBurnS.z <= 0.) return vec3(-99., 0., 0.); vec2 d = p - uBurn.xy; float s = dot(d, uBurn.zw), l = dot(d, vec2(-uBurn.w, uBurn.z)) * uBurnS.x, k = clamp((s / uBurnS.y * .5 + .5) * 63., 0., 62.99), f0 = floor(k); int i = int(f0), j = i + 1; float n = vnoise(p * .43), f = mix(uBurnF[i >> 2][i & 3], uBurnF[j >> 2][j & 3], k - f0), side = min(uBurnS.y + 3. - abs(s), min(l, -l) + uBurnS.w + 3.) + (n - .5) * 9.;
  float e = min(f - l, side), hot = exp(-max(0., f - l) * .22); for(int q = 0; q < 2; q++) if(uBurnB[q].z > 0.){ float r = uBurnB[q].z - length(p - uBurnB[q].xy); if(r > e){ e = r; hot = uBurnB[q].w * exp(-max(0., r) * .3); } } return vec3(e + (n - .5) * 1.5 + (vnoise(p * 2.3) - .5) * .8, smoothstep(-2., 5., side), hot); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 octDecode(vec2 e){ vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); if(n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); return normalize(n); }
/** wind at a world position: slow gust fronts travelling over the plain, plus flutter */
vec3 windAt(vec3 p){
  float g = vnoise((p.xz - uWind.xy * uTime * 7.) * 0.045);
  float f = vnoise(p.xz * 0.6 - uWind.xy * uTime * 3.1 + p.y);
  return vec3(uWind.x, 0., uWind.y) * uWind.w * (0.35 + 1.3 * g * g * (0.6 + uWind.z) + 0.35 * (f - .5));
}
`;

export const GLSL_PANO = /* glsl */ `
// The sky panorama spends most of its rows near the horizon, where eyes are.
vec2 panoUV(vec3 d){
  float e = asin(clamp(d.y, -1., 1.)) / (PI * .5);
  return vec2(atan(d.x, d.z) / TAU + .5, e >= 0. ? .2 + .8 * sqrt(e) : .2 - .2 * sqrt(-e));
}
vec3 panoDir(vec2 uv){
  float a = (uv.x - .5) * TAU, e = uv.y >= .2 ? pow((uv.y - .2) / .8, 2.) : -pow((.2 - uv.y) / .2, 2.);
  float y = sin(e * PI * .5), r = sqrt(max(0., 1. - y * y));
  return vec3(sin(a) * r, y, cos(a) * r);
}
`;

export const GLSL_ENV = /* glsl */ `
uniform sampler2D uEnv;
uniform float uEnvInt;
#define ENV_LEVELS 6.
// Six equirectangular tiles of increasing roughness stacked in one texture.
vec3 envTile(vec3 d, float level){
  vec2 uv = vec2(atan(d.x, d.z) / TAU + .5, asin(clamp(d.y, -1., 1.)) / PI + .5);
  uv.y = (clamp(uv.y, .5 / 128., 1. - .5 / 128.) + level) / ENV_LEVELS;
  return textureLod(uEnv, uv, 0.).rgb;
}
vec3 envSpec(vec3 d, float rough){
  float l = clamp(rough, 0., 1.) * (ENV_LEVELS - 1.), f = floor(l);
  return mix(envTile(d, f), envTile(d, min(f + 1., ENV_LEVELS - 1.)), l - f) * uEnvInt;
}
`;

/** Vertex shaders may use it too, after `#define IN_VERTEX`. */
export const GLSL_LIGHT = /* glsl */ `
${GLSL_ENV}
uniform vec3 uSunDir, uSunCol, uFogTint;
uniform vec3 uSH[9];
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowM[4];
uniform vec4 uShadowInfo[4];
uniform float uShadowPx, uShadowSoft, uWet; uniform vec2 uFill, uSpin;
uniform vec4 uFog;
uniform vec4 uPL[${MAX_LIGHTS}], uPLc[${MAX_LIGHTS}];
uniform int uPLn; uniform vec4 uBlaze; uniform vec4 uNigh[${NIGH}]; uniform int uNighN;
uniform sampler2D uGlow;
uniform vec4 uGlowRect; uniform highp sampler3D uSky; uniform vec4 uSkyC, uSkyK;

vec2 gGloss = vec2(1., 0.); /* roughness, and how much of the light from the mirror direction is given back */
struct Surf { vec3 P, N, V, albedo; float rough, metal, ao, sss, sheen, f0; vec3 emissive; };
Surf newSurf(vec3 P, vec3 N, vec3 V){ Surf s; s.P=P; s.N=N; s.V=V; s.albedo=vec3(.5); s.rough=.8; s.metal=0.; s.ao=1.; s.sss=0.; s.sheen=0.; s.f0=.04; s.emissive=vec3(0); return s; }

vec3 irradiance(vec3 n){
  return max(vec3(0), uSH[0] + uSH[1]*n.y + uSH[2]*n.z + uSH[3]*n.x + uSH[4]*(n.x*n.y) + uSH[5]*(n.y*n.z)
    + uSH[6]*(3.*n.z*n.z-1.) + uSH[7]*(n.x*n.z) + uSH[8]*(n.x*n.x-n.y*n.y));
}

/** Daylight that gets here at all: 1 under the open sky, little at the back of a room. */
float skyAt(vec3 P, vec3 N){ if(uSkyC.w <= 0.) return 1.; vec3 q = P + N * .95, d = abs(q - uSkyC.xyz) * uSkyK.xyx * 2.; float e = max(d.x, max(d.y, d.z)); if(e > 1.) return 1.; return mix(texture(uSky, q * uSkyK.xyx).r, 1., smoothstep(.80, .97, e)); }
vec3 dayIn(float k){ return mix(min(vec3(.290, .245, .190) * uSkyK.w, vec3(.75)), vec3(1), k); }
const vec2 VOGEL[16] = vec2[16](vec2(0.177,0.000),vec2(-0.226,0.207),vec2(0.035,-0.394),vec2(0.285,0.371),vec2(-0.522,-0.092),vec2(0.495,-0.315),vec2(-0.165,0.616),vec2(-0.316,-0.608),vec2(0.685,0.250),vec2(-0.712,0.294),vec2(0.343,-0.734),vec2(0.254,0.809),vec2(-0.765,-0.443),vec2(0.897,-0.197),vec2(-0.548,0.779),vec2(-0.126,-0.976));
float castAt(vec3 P, vec3 N){
  float ndl = dot(N, uSunDir);
  for(int c = 0; c < 4; c++){
    vec4 inf = uShadowInfo[c];
    if(inf.w <= 0.) continue;
    vec3 off = P - inf.xyz;
    off -= uSunDir * dot(off, uSunDir);
    float d = length(off) / inf.w;
    if(d > .97) continue;
    float texel = inf.w * 2. * uShadowPx * 2.;
    vec3 q = P + N * texel * (1.2 + 1.6 * (1. - sat(ndl))) + uSunDir * texel * .8;
    vec4 h = uShadowM[c] * vec4(q, 1.); if(h.z >= 1. || h.z <= 0.) continue; /* past the end of this one: the next reaches further */
    #ifdef IN_VERTEX
    float a = hash12(P.xz * 7.3) * TAU, s = sin(a), co = cos(a);
    #else
    float a = (ign(gl_FragCoord.xy + float(c) * 17. + uSpin.y) - .5) * uSpin.x, s = sin(a), co = cos(a);
    #endif
    mat2 R = mat2(co, s, -s, co);
    // the surface is not square to the light: each sample is measured against the wall where that sample lies, or a wall the sun only grazes gets an edge like a saw
    vec3 X = vec3(uShadowM[c][0].x, uShadowM[c][1].x, uShadowM[c][2].x), Y = vec3(uShadowM[c][0].y, uShadowM[c][1].y, uShadowM[c][2].y), Z = vec3(uShadowM[c][0].z, uShadowM[c][1].z, uShadowM[c][2].z); float nz = dot(N, Z) / dot(Z, Z); nz = (nz < 0. ? -1. : 1.) * max(abs(nz), .11 * length(N) / length(Z)); vec2 tilt = -vec2(dot(N, X) / dot(X, X), dot(N, Y) / dot(Y, Y)) / (dot(N, N) > .01 ? nz : 1e9);
    float r = uShadowSoft * uShadowPx * (c == 0 ? 1.5 : (c == 2 ? 1.8 : 1.) + .9 * (1. - smoothstep(.12, .5, ndl)));
    float sum = 0.;
    #ifdef SHADOW_CHEAP
      for(int i = 0; i < 4; i++) { vec2 o = R * VOGEL[i*4+3] * r; sum += texture(uShadow, vec3(h.xy + o, h.z + dot(o, tilt))); }
      sum *= .25;
    #else
      // the further off the thing that throws it, the softer its edge: a rooftop's shadow is a hand wide where a spear's is a line
      if(c < 2){ float w = 0.; vec4 t = uShadowM[c] * vec4(q + uSunDir * 2.6, 1.); for(int i = 12; i < 16; i++) w += 1. - texture(uShadow, vec3(h.xy + R * VOGEL[i] * r * (c == 0 ? 4. : 2.2), t.z)); vec4 u = uShadowM[c] * vec4(q + uSunDir * 7., 1.); w += (1. - texture(uShadow, vec3(h.xy, u.z))) * 2.; r *= 1. + min(w, 4.) * (c == 0 ? .8 : .32) * smoothstep(.02, .34, ndl); /* a surface the sun only skims would find itself in the wider circle, and comb itself with its own shadow */ }
      // the rim first: only where that disagrees is there an edge worth the other twelve
      for(int i = 12; i < 16; i++) { vec2 o = R * VOGEL[i] * r; sum += texture(uShadow, vec3(h.xy + o, h.z + dot(o, tilt))); }
      if(sum > .01 && sum < 3.99){ for(int i = 0; i < 12; i++) { vec2 o = R * VOGEL[i] * r; sum += texture(uShadow, vec3(h.xy + o, h.z + dot(o, tilt))); } sum *= .0625; } else sum *= .25;
    #endif
    // fade the outermost cascade instead of cutting it
    if(c == 3 || uShadowInfo[min(c + 1, 3)].w <= 0.) sum = mix(sum, 1., smoothstep(.8, .97, d));
    return sum;
  }
  return 1.;
}

/** Clouds go over, and their shade goes with them: the same patches for the ground, the people on it and the dust between. */
float cloudAt(vec3 P){ if(uDapple.x <= 0.) return 1.; vec2 q = P.xz - uDapple.zw + uSunDir.xz * P.y * 1.5; float n = vnoise(q * .0085) * .60 + vnoise(q * .0230 + 9.) * .28 + vnoise(q * .061 + 31.) * .12; return 1. - uDapple.x * smoothstep(uDapple.y + .055, uDapple.y - .055, n); }
float shadowAt(vec3 P, vec3 N){ float s = castAt(P, N); return s > 0. ? s * cloudAt(P) : 0.; }

float D_GGX(float nh, float a){ float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2 / (PI*d*d + 1e-7); }
float V_Smith(float nv, float nl, float a){ return .5 / (mix(2.*nl*nv, nl+nv, a) + 1e-5); }
vec3 F_Schlick(vec3 f0, float u){ float f = pow(1. - u, 5.); return f0 + (max(vec3(sat(f0.g * 50.)), f0) - f0) * f; }
vec2 envBRDF(float nv, float r){ // Karis' analytic fit
  vec4 c0 = vec4(-1,-.0275,-.572,.022), c1 = vec4(1,.0425,1.04,-.04), q = r*c0 + c1;
  float a = min(q.x*q.x, exp2(-9.28*nv))*q.x + q.y;
  return vec2(-1.04, 1.04)*a + q.zw;
}
vec3 fogColor(vec3 rd){
  vec3 h = normalize(vec3(rd.x, max(rd.y, .015), rd.z));
  vec3 c = envTile(h, 3.);
  float m = max(dot(rd, uSunDir), 0.);
  return (c + uSunCol * uFog.w * (.012 * pow(m, 6.) + .05 * pow(m, 48.))) * uFogTint * mix(vec3(.86, .955, 1.10), vec3(1.), smoothstep(-.35, .75, dot(rd, uSunDir))); /* away from the sun the air is blue, whatever the hour */
}
float fogAmount(vec3 P){
  vec3 d = P - uCam; float L = length(d);
  float dy = d.y, k = uFog.y, b = uCam.y - uFog.z;
  float t = abs(dy * k) > 1e-4 ? (1. - exp(-dy * k)) / (dy * k) : 1.;
  return 1. - exp(-uFog.x * exp(-max(b, 0.) * k) * t * L * L / (L + 34.)); /* the first forty paces are clear: it is distance that fades a man, not the morning */
}
vec3 applyFog(vec3 col, vec3 P){
  vec3 rd = normalize(P - uCam);
  return mix(col, fogColor(rd), fogAmount(P));
}

/** How much of a flame gets past the people standing about. A man is a post, narrow at the foot, and his shadow softens with distance from him. */
float past(vec3 P, vec3 L, float len){
  float r = 1.;
  for(int i = 0; i < uNighN; i++){
    vec4 m = uNigh[i]; vec2 q = m.xz - P.xz; float own = dot(q, q), h0 = P.y - m.y; if(own < .20 && h0 > .07) continue; /* he does not stand in his own light; that is what the shape of him is for */
    float ll = dot(L.xz, L.xz); if(ll < 1e-5) continue; float t = clamp(dot(q, L.xz) / ll, 0., len); vec3 c = P + L * t; float h = c.y - m.y; if(h > m.w + .15 || h < -.1) continue;
    float wide = mix(.13, .23, smoothstep(.0, .55, h / m.w)) * mix(1., .5, smoothstep(.80, .88, h / m.w)), soft = .035 + .07 * t; r *= 1. - .92 * smoothstep(wide + soft, wide - soft, length(c.xz - m.xz)) * smoothstep(m.w + .1, m.w - .05, h) * smoothstep(len, len * .8, t);
  }
  return r;
}
/** and the dimness round anybody's feet, under a roof, where light has come from everywhere */
float feet(vec3 P, vec3 N){ float r = 1.; for(int i = 0; i < uNighN; i++){ vec4 m = uNigh[i]; vec2 q = m.xz - P.xz; float d = dot(q, q), h = P.y - m.y; if(d > 1.2 || h > .5 || h < -.2) continue; r *= 1. - (.62 * exp(-d * 22.) + .24 * exp(-d * 4.)) * sat(N.y) * (1. - smoothstep(.05, .12, h)); } return r; }

/** direct in rgb; ambient returned separately so occlusion can be applied where it belongs */
vec3 shade(Surf s, float shadow){
  float nv = max(dot(s.N, s.V), 1e-3);
  float a = max(s.rough * s.rough, .0025);
  #ifndef IN_VERTEX
  { vec3 nx = dFdx(s.N), ny = dFdy(s.N); a = sqrt(min(1., a * a + min(.35 * (dot(nx, nx) + dot(ny, ny)), .10))); } /* where the surface turns within a pixel, its glint is spread over that pixel: metal doesn't crackle in the distance */
  #endif
  vec3 f0 = mix(vec3(s.f0), s.albedo, s.metal), diff = s.albedo * (1. - s.metal);
  vec3 L = uSunDir, H = normalize(L + s.V);
  float nlr = dot(s.N, L), nl = sat(nlr), nh = sat(dot(s.N, H)), vh = sat(dot(s.V, H));
  vec3 sun = uSunCol * shadow;
  vec3 spec = F_Schlick(f0, vh) * D_GGX(nh, a) * V_Smith(nv, nl, a);
  vec3 wrap = vec3(nl);
  if(s.sss > 0.){ // light bleeding red through skin at the terminator
    vec3 w = vec3(.16, .092, .064) * s.sss * mix(.06, 1., smoothstep(.05, .6, nv)); wrap = sat((vec3(nlr) + w) / ((1. + w) * (1. + w)));
  }
  vec3 col = sun * (diff * wrap / PI + min(spec, vec3(60.)) * nl);
  if(s.sheen > 0.) col += sun * s.sheen * s.albedo * pow(1. - nv, 3.) * sat(nlr * .5 + .5) * .12;
  // Sky and bounce
  float spao = sat(pow(nv + s.ao, exp2(-16. * a - 1.)) - 1. + s.ao);
  vec3 R = reflect(-s.V, s.N);
  R = mix(R, s.N, a * .6);
  vec2 ab = envBRDF(nv, s.rough);
  vec3 multi = 1. + f0 * (1. / max(ab.x + ab.y, .05) - 1.); // give rough metal its lost energy back
  float out_ = skyAt(s.P, s.N); vec3 day = dayIn(out_), all_ = max(uSH[0], vec3(0)); /* light in a room has been round it more than once: it comes from every side, the floor's included */ vec3 amb = mix(mix(irradiance(s.N), all_ * (.86 - .14 * s.N.y), .8), irradiance(s.N), out_); if(s.sss > 0.) amb *= mix(vec3(1.), vec3(.98, .80, .69), s.sss * mix(1., .75, out_)); /* what comes back out of skin has been through blood, in shade as in sun */ float at_ = uNighN > 0 ? mix(1., feet(s.P, s.N), 1. - .30 * out_) : 1.; col += (amb * day + vec3(.85, .95, 1.15) * uSkyK.z * (1. - day)) * diff * mix(sqrt(s.ao), s.ao, out_) * at_;
  col += day * envSpec(R, s.rough) * (f0 * ab.x + ab.y) * multi * spao * mix(1., mix(.26, .52, shadow), smoothstep(.15, -.55, R.y));
  gGloss = vec2(s.rough, dot((f0 * ab.x + ab.y) * multi, vec3(.3333)) * spao);
  // Fires
  for(int i = 0; i < uPLn; i++){
    vec3 d = uPL[i].xyz - s.P; float l2 = dot(d, d), rr = uPL[i].w;
    if(l2 > rr * rr) continue;
    float l = sqrt(l2), w = sat(1. - l2 / (rr * rr)); vec3 lc = uPLc[i].rgb * (w * w / (l2 + .35)); lc *= 5. / (5. + lc.r); // a hand's breadth from a torch is bright, not white
    if(uNighN > 0 && lc.r > .02) lc *= past(s.P, d / l, l);
    vec3 l3 = d / l, h3 = normalize(l3 + s.V); float nl3 = sat(dot(s.N, l3) * (1. - .3 * s.sss) + .3 * s.sss);
    col += lc * nl3 * (diff * mix(vec3(1.), vec3(1.06, .88, .80), s.sss) / PI + F_Schlick(f0, sat(dot(s.V, h3))) * min(D_GGX(sat(dot(s.N, h3)), max(a, .02)) * V_Smith(nv, nl3, a), 20.));
  }
  if(uBlaze.w > 0.){
    vec3 d = uBlaze.xyz - s.P; float far = length(d.xz), out1 = smoothstep(90., 190., far), k = uBlaze.w * exp(-max(far - 150., 0.) / 75.) * (.86 + .14 * sin(uTime * 5.3 + s.P.x * .03) * sin(uTime * 3.1 + s.P.z * .04));
    vec3 l = normalize(mix(vec3(d.x * .004, 1., d.z * .004), vec3(d.x, 26., d.z), out1)); col += diff / PI * vec3(1., .33, .075) * k * (.30 * s.ao + .85 * sat(dot(s.N, l) * .75 + .25) * mix(.5, 1., s.ao));
  }
  if(uGlowRect.w > 0.){
    vec2 g = (s.P.xz - uGlowRect.xy) * uGlowRect.z;
    if(max(abs(g.x), abs(g.y)) < .5){ vec3 gl = texture(uGlow, g + .5).rgb * uGlowRect.w * smoothstep(.5, .40, max(abs(g.x), abs(g.y))); col += gl * (diff + f0 * .4 * (1. - s.rough)) * mix(.55, 1., s.ao) * (.75 - .25 * s.N.y); }
  }
  return col + s.emissive;
}

/** What men get back from the ground, the crowd and the sky behind whoever is looking, so that nobody is ever a hole in the picture. */
vec3 kindly(Surf s){
  float nv = max(dot(s.N, s.V), 0.); vec3 E = max(irradiance(vec3(0, 1, 0)), vec3(0)), f0 = mix(vec3(s.f0), s.albedo, s.metal);
  return dayIn(skyAt(s.P, vec3(0))) * E * s.ao * ((s.albedo * (1. - s.metal) + f0 * .30 * s.metal) * uFill.x * (.35 + .65 * nv) + uFill.y * pow(1. - nv, 3.5) * sat(.45 + .55 * s.N.y) * (.05 + .10 * s.rough) * sat(.10 + 3.6 * max(dot(s.albedo, vec3(.3, .55, .15)), s.metal)) /* black hair has no white edge */);
}

#ifndef IN_VERTEX
/** cotangent frame from derivatives, for tangent space detail without stored tangents */
mat3 cotangent(vec3 N, vec3 p, vec2 uv){
  vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
  vec3 dp2p = cross(dp2, N), dp1p = cross(N, dp1);
  vec3 T = dp2p * du1.x + dp1p * du2.x, B = dp2p * du1.y + dp1p * du2.y;
  float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  return mat3(T * inv, B * inv, N);
}
/** bend a normal by a height field, using screen space derivatives */
vec3 slope(vec3 N, vec3 P, vec2 d, float k);
vec3 bump(vec3 N, vec3 P, float h, float k){ return slope(N, P, vec2(dFdx(h), dFdy(h)), k); }
/** the same, told how much higher the next pixel over and the next one down are */
vec3 slope(vec3 N, vec3 P, vec2 d, float k){
  vec3 dpx = dFdx(P), dpy = dFdy(P); float hx = d.x, hy = d.y;
  vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1);
  vec3 g = sign(det) * (hx * r1 + hy * r2) * k;
  return normalize(abs(det) * N - g + N * 1e-9);
}
#endif
`;

/** What the second target holds. Motion is what a thing does by itself, over and above what the eye's own moving explains: signed square roots, so that eight bits resolve a tenth of a pixel. */
export const GLSL_GBUF = /* glsl */ `
#define MV_MAX .25
vec4 packG(vec2 mv, vec2 gloss){ vec2 m = sign(mv) * sqrt(min(abs(mv) / MV_MAX, 1.)); return vec4((m * 127. + 128.) / 255., gloss.x, sqrt(sat(gloss.y))); }
vec2 unpackMV(vec4 g){ vec2 m = (g.xy * 255. - 128.) / 127.; m *= step(.006, abs(m)); return sign(m) * m * m * MV_MAX; }
`;
function gbuffer(f: string, transparent: boolean): string {
  if (!/void main\s*\(\s*\)/.test(f)) return f; f = f.replace(/(layout\s*\([^)]*\)\s*)?out vec4 o\s*;/, 'layout(location = 0) out vec4 o;').replace(/void main\s*\(\s*\)/, 'void lit_()');
  const g = transparent ? 'vec4(0.)' : `packG(${'moved_()'}, ${f.includes('gGloss') ? 'gGloss' : 'vec2(1., 0.)'})`;
  const sound = transparent ? '' : ' o.rgb = min(max(o.rgb, vec3(0.)), vec3(400.));'; /* at the rim of a triangle a slope can be told from points off its edge, and one wild value there would be a black or a blazing square once it has been blurred */
  if (!GB.on) return `${f}\nvoid main(){ lit_();${sound} }`;
  return `${f}\n${GLSL_GBUF}\nlayout(location = 1) out vec4 oG;\n#ifdef MV\nin vec3 vMv; uniform mat4 uPrevVP;\nvec2 moved_(){ vec4 a = uPrevVP * vec4(vP, 1.), b = uPrevVP * vec4(vP + vMv, 1.); return a.w > .05 && b.w > .05 ? (a.xy / a.w - b.xy / b.w) * .5 : vec2(0.); }\n#else\nvec2 moved_(){ return vec2(0.); }\n#endif\nvoid main(){ lit_();${sound} oG = ${g}; }`;
}

/** Sampler types three.js should treat specially, plus every shared uniform. */
export function lit(extra: Uniforms = {}): Uniforms { return { ...(G as unknown as Uniforms), ...extra }; }

export function material(o: {
  vertex: string; fragment: string; uniforms?: Uniforms; defines?: Record<string, string | number | boolean>;
  side?: THREE.Side; transparent?: boolean; depthWrite?: boolean; depthTest?: boolean; blending?: THREE.Blending; name?: string;
  alphaToCoverage?: boolean; polygonOffset?: number;
}): THREE.RawShaderMaterial {
  const m = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: GLSL_COMMON + o.vertex,
    fragmentShader: GLSL_COMMON + (o.depthTest !== false && !o.name?.includes('shadow') ? gbuffer(o.fragment, !!o.transparent) : o.fragment),
    uniforms: Object.assign(o.uniforms ?? lit(), { uChance: NOISE }),
    defines: (o.defines ?? {}) as Record<string, unknown>,
    side: o.side ?? THREE.FrontSide,
    transparent: o.transparent ?? false,
    depthWrite: o.depthWrite ?? true,
    depthTest: o.depthTest ?? true,
    blending: o.blending ?? THREE.NoBlending,
  });
  if (o.transparent && o.blending === undefined) m.blending = THREE.NormalBlending;
  if (o.alphaToCoverage) m.alphaToCoverage = true;
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = o.polygonOffset; m.polygonOffsetUnits = o.polygonOffset; }
  if (o.name) m.name = o.name;
  return m;
}
