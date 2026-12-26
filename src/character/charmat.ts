// The character shader. One vertex program poses skin, armour, cloth and hair; one fragment program knows what
// each of them is made of, and what has been done to it: blood, dust, cuts, dents.
import * as THREE from 'three';
import { GB, GLSL_LIGHT, lit, material, type Uniforms } from '../render/globals.ts';
import { type BodyGPU, LOOK_W, MAX_WOUNDS, FN, FO, FS, TW } from './bodygpu.ts';
import { CU, CV, GLSL_CLOTH, NU, NV } from './cloth.ts';

/** Materials a gear vertex can be made of. */
export const MAT = {
  linen: 0, wool: 1, leather: 2, bronze: 3, dark: 4, silver: 5, gold: 6, wood: 7, hide: 8, ivory: 9, crest: 10, cord: 11, fur: 12, lino: 13, scale: 14, locks: 15, emblem: 16, feather: 17, flesh: 18, iron: 19, clay: 20, flame: 21,
} as const;

const VERT_HEAD = /* glsl */ `
uniform mat4 projectionMatrix, viewMatrix;
uniform highp sampler2DArray uBody; uniform highp sampler2D uPose, uLook; uniform vec4 uJoints[24]; uniform vec4 uL; uniform float uGripL;
in vec4 aI; // pose row A, pose row B, blend, look row
#ifdef BANK
in vec4 aX; // position and heading
#endif
in uvec4 skinIndex; in vec4 skinWeight;
flat out ivec4 vI; // look row, material or kind, body, pose row
out vec3 vP, vN, vB; out vec4 vPa, vPb; out vec2 vUv;
vec4 L(int i){ return texelFetch(uLook, ivec2(i, int(aI.w + .5)), 0); }
vec4 pose(int i, int r){ return texelFetch(uPose, ivec2(i, r), 0); }
ivec2 vt(int id){ return ivec2(id & ${TW - 1}, id >> 8); }
vec4 body(int layer, int id){ return texelFetch(uBody, ivec3(vt(id), layer), 0); }
vec3 unpackN(float w){ float a = floor(w / 4096.); return octDecode(vec2(a, w - a * 4096.) / 2047.5 - 1.); }
mat4x3 skinM;
/* no two men out of one mould: each is as tall and as broad as he is, and holds his weapon his own way. For the crowd it comes packed with the heading (see crowd.ts), for those near by with the look. */
#ifdef BANK
float code(float a, float n){ return mod(floor(aX.w / a), n); }
float heading(){ return mod(aX.w, 8.) - 3.14159265; }
float tall(){ return 1. + (code(8., 16.) / 15. - .5) * .09; }
float girth(int bd){ return bd == 0 ? -.5 + code(128., 8.) / 7. * 1.35 : 0.; }
#else
float girth(int bd){ return bd == 0 ? L(24).x : 0.; }
#endif
/* toward the big man's body or away from it, sideways only, so that the joints stay where the bones are; hands and head are left alone */
vec3 broader(vec3 d, vec3 p, float k){ float ax = abs(p.x); d.x *= smoothstep(.60, .30, ax); d.y = 0.; d.z = d.z * smoothstep(.62, .46, ax) + (k > 0. ? .022 * smoothstep(.13, .0, ax) * smoothstep(1.22, 1.08, p.y) * smoothstep(.92, 1.02, p.y) * step(0., p.z) : 0.); return d * k * smoothstep(1.52, 1.42, p.y) * smoothstep(.10, .24, p.y); }
#ifdef MV
uniform highp sampler2D uPoseWas; out vec3 vMv; mat4x3 skinW; vec4 poseW(int i, int r){ return texelFetch(uPoseWas, ivec2(i, r), 0); }
#define MOVED(p) vMv = skinW * vec4(p, 1.) - skinM * vec4(p, 1.); if(dot(vMv, vMv) > 2.2) vMv = vec3(0.); /* he was put somewhere else; he did not fly there */
#else
#define MOVED(p)
#endif
void bones(uvec4 ix, vec4 w){
  vec4 a = vec4(0), b = vec4(0), c = vec4(0); int ra = int(aI.x + .5);
  for(int k = 0; k < 4; k++){ if(w[k] <= 0.) continue; int t = int(ix[k]) * 3; a += w[k] * pose(t, ra); b += w[k] * pose(t + 1, ra); c += w[k] * pose(t + 2, ra); }
  #ifdef BANK
  if(aI.z > 0.){ vec4 a2 = vec4(0), b2 = vec4(0), c2 = vec4(0); int rb = int(aI.y + .5);
    for(int k = 0; k < 4; k++){ if(w[k] <= 0.) continue; int t = int(ix[k]) * 3; a2 += w[k] * pose(t, rb); b2 += w[k] * pose(t + 1, rb); c2 += w[k] * pose(t + 2, rb); }
    a = mix(a, a2, aI.z); b = mix(b, b2, aI.z); c = mix(c, c2, aI.z); }
  #endif
  skinM = mat4x3(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z, a.w, b.w, c.w);
  #ifdef MV
  a = b = c = vec4(0); for(int k = 0; k < 4; k++){ if(w[k] <= 0.) continue; int t = int(ix[k]) * 3; a += w[k] * poseW(t, ra); b += w[k] * poseW(t + 1, ra); c += w[k] * poseW(t + 2, ra); }
  skinW = mat4x3(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z, a.w, b.w, c.w);
  #endif
}
vec3 toWorld(vec3 p, float s){
  #ifdef BANK
  float c = cos(heading()), n = sin(heading()); p *= s * tall(); return vec3(p.x * c + p.z * n, p.y, -p.x * n + p.z * c) + aX.xyz;
  #else
  return p;
  #endif
}
vec3 dirWorld(vec3 p){
  #ifdef BANK
  float c = cos(heading()), n = sin(heading()); return vec3(p.x * c + p.z * n, p.y, -p.x * n + p.z * c);
  #else
  return p;
  #endif
}
vec3 boneAt(int b, vec3 p){ int t = b * 3, r = int(aI.x + .5); vec4 q = vec4(p, 1.); return vec3(dot(pose(t, r), q), dot(pose(t + 1, r), q), dot(pose(t + 2, r), q)); }
const vec4 GONE = vec4(0., 0., -2., 1.);
void project(vec3 w){ gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }
`;

const VERT_BODY = /* glsl */ `
in uvec4 ident; in vec4 paintA, paintB; in vec2 uv;
void main(){
  int id = gl_VertexID; vec4 l0 = L(0), l5 = L(5); int bd = int(l0.x + .5), mask = int(l0.w + .5);
  int seg = int(ident.x), cap = int(ident.y), kind = int(ident.z & 7u), zone = int(ident.w);
  if((mask >> seg & 1) == 0 || (cap < 32 && (mask >> cap & 1) == 1)){ gl_Position = GONE; return; }
  vec4 t = body(bd, id); vec3 p = t.xyz, n = unpackN(t.w); int pr = int(aI.x + .5);
  vec4 ex = pose(84, pr);
  if(seg == 2){
    vec4 f = body(int(uL.z) + int(l0.y + .5), id); if(f.w > 0.){ p += f.xyz; n = unpackN(f.w); }
    p += body(int(uL.w), id).xyz * ex.z + body(int(uL.w) + 1, id).xyz * ex.w + body(int(uL.w) + 2, id).xyz * pose(85, pr).w;
  } else if(seg == 4 || seg == 6){
    float g = seg == 4 ? ex.x : ex.y; if(g > 0.){ vec4 q = body(int(uGripL) + bd, id); p = mix(p, q.xyz, g); n = normalize(mix(n, unpackN(q.w), g)); }
  }
  vB = p; { float gb = girth(bd); if(seg != 2 && kind == 0 && abs(gb) > .02) p += broader(body(int(uL.y) + 2, id).xyz, body(0, id).xyz, gb); }
  if((seg == 8 || seg == 10) && kind == 0 && (int(l5.z + .5) >> 23 & 1) == 1) p.y = min(p.y, .41);
  if((seg == 7 || seg == 9) && kind == 0 && (int(l5.z + .5) >> 23 & 1) == 1){ float t = clamp((p.y - .50) / .40, 0., 1.); p = vec3(sign(p.x) * mix(.105, .09, t), mix(.45, .86, t), -.045 * sin(t * 3.14) - .02) + n * .003; } // nobody sees a thigh under a robe: it's drawn in to the bone. (Never throw it away: it shares triangles with the knee.)
  if(kind == 0){ int hz = int(l5.z + .5); if(seg == 0 && (hz >> 20 & 3) != 0){ vec3 q = body(0, id).xyz; p -= n * .014 * smoothstep(1.36, 1.40, q.y) * smoothstep(1.492, 1.470, q.y) * smoothstep(.012, -.02, q.z) * smoothstep(.20, .15, abs(q.x)); } /* the ridge of the shoulder blade, which would come through whatever he wears */ float sink = (hz >> zone & 1) == 1 ? float(ident.z >> 3u) / 31. : 0.; if(seg == 2 && (hz >> 1 & 1) == 1) sink = max(sink, smoothstep(1.690, 1.712, body(0, id).y)); p -= n * (zone == 5 ? .030 : .020) * sink; if(seg >= 7 && (hz >> 21 & 1) == 1){ float y = body(0, id).y, h = (hz >> 23 & 1) == 1 ? .15 : (hz >> 22 & 1) == 1 ? .53 : .635; p -= n * mix(1., .30, L(7).w) /* a man on his back can be seen up the skirt of */ * ((hz >> 23 & 1) == 1 ? (seg == 7 || seg == 9 ? .052 + .022 * smoothstep(.70, .78, y) : .022) : /* a short skirt rides up as he runs, and there's a thigh in there */ seg == 7 || seg == 9 ? .010 + .030 * smoothstep(.80, .90, y) : .022) * smoothstep(h, h + .09, y); } if((hz >> 21 & 1) == 1 && seg != 2){ vec3 q = body(0, id).xyz; float ax = abs(q.x); p -= n * .016 * smoothstep(.095, .135, ax) * smoothstep(.34, .27, ax) * (bd == 2 ? 1.8 : 1.) * smoothstep(1.10, 1.22, q.y) * (1. - sink); } if((hz >> 21 & 1) == 1 && bd > 3 && seg < 2){ vec3 q = body(0, id).xyz; vec2 c = vec2(clamp(p.x, -.05, .05), .02), e = p.xz - c; p.xz -= e * .30 * smoothstep(1.02, 1.09, q.y) * smoothstep(1.41, 1.34, q.y); } // a woman's ribs are drawn in toward the spine: along the normals they'd turn inside out
      if((seg == 3 || seg == 5) && (hz >> 18 & 3) != 0){ // the arm inside a sleeve
      int sl = hz >> 18 & 3; vec3 q = body(0, id).xyz; q.x = abs(q.x); vec3 a = vec3(.210, 1.430, .006), d = vec3(.180, -.195, .004); float t = dot(q - a, d) / dot(d, d), e = sl == 1 ? .30 : sl == 2 ? .46 : .84; p -= n * (bd == 2 ? .036 : .021) * smoothstep(e, e - .10, t); }
    if(seg == 1 && (hz >> 21 & 1) == 1) p -= n * max(0., .076 - (zone == 5 ? .030 : 0.) * sink) * (1. - smoothstep(.98, 1.05, body(0, id).y)); }
  bones(skinIndex, skinWeight);
  vec3 w = toWorld(skinM * vec4(p, 1.), l0.z);
  vP = w; vN = dirWorld(mat3(skinM) * n); vPa = paintA; vPb = paintB; vUv = uv * 4.; vI = ivec4(int(aI.w + .5), kind, bd, pr);
  MOVED(p) project(w);
}`;

/** Gear follows the man wearing it: `gid.x` is the skin vertex under it. */
const VERT_GEAR = GLSL_CLOTH + /* glsl */ `
uniform highp sampler3D uFit; uniform vec3 uFitN;
in vec3 position, normal; in vec2 uv; in uvec4 gid; in vec4 gp; // gid: skin vertex, segment, material, flags   gp: occlusion, wear, sway, dye
void capsule(inout vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.12); vec3 c = a + d * t, q = p - c; float r = mix(ra, rb, min(t, 1.)), l = length(q); if(l < r) p = c + q / max(l, 1e-4) * r; }
void main(){
  vec4 l0 = L(0); int bd = int(l0.x + .5), mask = int(l0.w + .5), pr = int(aI.x + .5);
  int seg = int(gid.y), fl = int(gid.w);
  if(seg < 32 && (mask >> seg & 1) == 0){ gl_Position = GONE; return; }
  vec3 p = position;
  if(bd > 0 && gid.x < 60000u){ if((fl & 49) != 0){ vec3 u = clamp((p - vec3(${FO.map((v) => v.toFixed(3)).join(',')})) / ${FS}, vec3(0.), vec3(${FN.map((v) => `${v - 1}.`).join(',')})) + .5; u.z += float(bd) * ${FN[2]}.; p += texture(uFit, u / vec3(uFitN)).xyz; } else p += body(int(uL.y) + bd, int(gid.x)).xyz; }
  float gb = girth(bd); if(seg != 2 && gid.x < 60000u && abs(gb) > .02){ vec3 q = position; if((fl & 49) != 0){ vec3 u = clamp((q - vec3(${FO.map((v) => v.toFixed(3)).join(',')})) / ${FS}, vec3(0.), vec3(${FN.map((v) => `${v - 1}.`).join(',')})) + .5; u.z += 2. * ${FN[2]}.; q = texture(uFit, u / vec3(uFitN)).xyz; } else q = body(int(uL.y) + 2, int(gid.x)).xyz; p += broader(q, position, gb); }
  #ifdef BANK
  if(gid.x >= 60000u && skinWeight.x > .99){ if(skinIndex.x == 26u) p.xz += p.y * vec2(code(1024., 4.) - 1.5, code(4096., 4.) - 1.5) * .075; else if(skinIndex.x == 27u){ float t = (code(1024., 4.) - 1.5) * .16, c = cos(t), n = sin(t); p.xy = vec2(p.x * c - p.y * n, p.x * n + p.y * c); p.z += p.y * (code(4096., 4.) - 1.5) * .09; } }
  #endif
  int hz = int(L(5).z + .5); if((fl & 16) == 16 && (hz >> 20 & 1) == 1 && seg < 2) p -= mix(normal, vec3(normalize(p.xz + vec2(1e-4, .012)), 0.).xzy, smoothstep(1.27, 1.17, p.y)) /* straight in, low down: along the normals of a gathered cloth half of it went out, and stuck through the bronze like thorns */ * (.0065 + .0175 * smoothstep(1.32, 1.14, p.y) + .034 * smoothstep(1.028, 1.055, p.y) * smoothstep(1.27, 1.17, p.y)); // the tunic is pressed flat under armour
  if((fl & 32) == 32 && (hz & 1) == 1){ vec2 c = p.xz; float l = length(c); p.xz -= c / max(l, 1e-3) * min(.030, l * .2) * smoothstep(1.06, .98, p.y); } // and hangs close under the strips
  vB = p;
  bones(skinIndex, skinWeight);
  vec3 nb = normal; if(int(gid.z) == ${MAT.locks}) nb = normalize(mix(nb, normalize(p - vec3(0., min(1.66, p.y + .03), .015)), .62)); /* a head of hair is lit as one round thing, not as three hundred cords */
  vec3 q = skinM * vec4(p, 1.); vec3 n = mat3(skinM) * nb;
  int mt = int(gid.z); bool metal = (mt >= ${MAT.bronze} && mt <= ${MAT.gold}) || mt == ${MAT.iron}; // on metal this channel says how finely it is ground
  if(gp.z > 0. && (!metal || (fl & 1) == 1)){
    vec4 sw = pose(86, pr); float s = gp.z;
    #ifdef BANK
    vec3 at = aX.xyz + q;
    #else
    vec3 at = q;
    #endif
    vec3 wi = windAt(at); float flut = vnoise(at.xz * 3. + vec2(at.y * 4. - uTime * 5., uTime * 3.)) - .5;
    vec3 off = (-sw.xyz * .085 + wi * (.028 + .05 * abs(flut))) * s;
    #ifndef BANK
    float told = pose(87, pr).w, felt = (fl & 9) != 0 ? fract(told) / .98 : 0.; vec3 stiff = q, stiffN = n;
    if((fl & 8) == 8){ // a cape is a weight on a string: where the hem has swung to is worked out for each man, and the cloth above follows it down in a curve
      vec4 cp = pose(87, pr); vec3 fw = normalize(mat3(skinM) * vec3(0., 0., 1.)); vec2 f2 = normalize(fw.xz + 1e-5), sd = vec2(f2.y, -f2.x);
      float rp = vnoise(vec2(uv.x * 7. + float(pr), uTime * (1.1 + .5 * uWind.w) - s * 2.6)) - .5, gust = length(wi.xz) + length(cp.xz) * 1.5; vec2 of = (cp.xz + wi.xz * .16) * s * mix(.45, 1., s) + f2 * rp * s * (.05 + .16 * min(gust, 1.6)) + sd * rp * s * .05;
      float ahead = dot(of, f2); of -= f2 * max(ahead - .02, 0.); /* never through the man */ float ol = length(of), lim = .62 * s + .002; of *= lim * tanh(ol / lim) / max(ol, 1e-4); q.xz += of; q.y += (ol = length(of), ol * ol * .62 / max(s, .15)) + cp.y * s;
      vec3 h = uJoints[bd].xyz, k = uJoints[6 + bd].xyz, an = uJoints[12 + bd].xyz; vec3 q0 = q; capsule(q, boneAt(18, h), boneAt(18, k), .128, .108); capsule(q, boneAt(22, h * vec3(-1,1,1)), boneAt(22, k * vec3(-1,1,1)), .128, .108); capsule(q, boneAt(18, k), boneAt(19, an), .102, .085); capsule(q, boneAt(22, k * vec3(-1,1,1)), boneAt(23, an * vec3(-1,1,1)), .102, .085);
      n = normalize(n + vec3(f2.x, 0., f2.y) * rp * s * 1.1);
    } else
    #endif
    if((fl & 1) == 1){ // skirts: hang, lag, and never pass through a thigh
      float sl = length(off.xz), lim = .20 * s + .001; /* it swings about the waist: it does not grow */ off.xz *= lim * tanh(sl / lim) / max(sl, 1e-4); sl = length(off.xz); q += off * vec3(1., .25, 1.); q.y += sl * sl * 1.15 / max(s, .2);
      vec3 h = uJoints[bd].xyz, k = uJoints[6 + bd].xyz, an = uJoints[12 + bd].xyz; float up = float((fl >> 1) & 1) * .012 + (bd == 2 ? .036 : bd == 1 ? .024 : .004 + .026 * max(gb, 0.));
      vec3 hl = boneAt(18, h), kl = boneAt(18, k), hr = boneAt(22, h * vec3(-1,1,1)), kr = boneAt(22, k * vec3(-1,1,1));
      vec3 q0 = q; float below = smoothstep(1.0, .84, position.y); /* at the hip itself the cloth lies on the bone */ capsule(q, hl, kl, .098 + up, .076 + up); capsule(q, hr, kr, .098 + up, .076 + up); q = mix(q0, q, below);
      if((fl & 4) == 4){ capsule(q, kl, boneAt(19, an), .070, .054); capsule(q, kr, boneAt(23, an * vec3(-1,1,1)), .070, .054); }
    } else { float ol = length(off), lim = .105 * s + .002; off *= lim * tanh(ol * 1.5 / lim) / max(ol, 1e-4); q += off; q.y -= dot(off.xz, off.xz) * 1.6 / max(s, .2); } // plumes and tassels stream back; they don't grow
    #ifndef BANK
    if(felt > 0.){ vec3 dn, d = draped(told, fl, position, dn); q = mix(q, stiff + d, felt); n = normalize(mix(n, stiffN + dn, felt)); } /* near by, the cloth is real */
    #endif
  }
  vec3 w = toWorld(q, l0.z);
  vP = w; vN = dirWorld(n); vPa = gp; vPb = vec4(0); vUv = uv; vI = ivec4(int(aI.w + .5), int(gid.z), bd, pr);
  MOVED(p) project(w);
}`;

/** Things on the ground or in the air: one rigid transform per instance. */
const VERT_LOOSE = GLSL_CLOTH + /* glsl */ `
in vec3 position, normal; in vec2 uv; in uvec4 gid; in vec4 gp; in vec4 aP, aQ; in float aLk; // position+scale, rotation, look row
#ifdef MV
in vec3 aV; out vec3 vMv; uniform float uStep;
#endif
uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uPivot; 
flat out ivec4 vI; out vec3 vP, vN, vB; out vec4 vPa, vPb; out vec2 vUv;
vec3 rot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){ vec3 p = position - uPivot; vB = position; vec3 w = rot(aQ, p) * aP.w + aP.xyz; vec3 dn = vec3(0.); int told = int(fract(aLk) * 64. + .5); if(told > 0 && int(gid.z) == ${MAT.emblem}){ vec4 h = texelFetch(uCloth, ivec2(0, told - 1), 0); w += sheet(told - 1, ${NU * NV}, ivec2(${CU}, ${CV}), false, vec2((h.x - position.x) / h.z * ${CU - 1}., (h.y - position.y) / h.w * ${CV - 1}.), dn); } else if(int(gid.z) == ${MAT.emblem} && gp.z > .001){ float s = gp.z, t = uTime * 2.6 + aP.x * .7 + aP.z; vec2 a = vec2(uWind.x, uWind.y); w.xz += a * s * uWind.w * (.20 + .10 * sin(t - p.y * 3.) + .07 * sin(t * 1.9 + p.x * 6. - p.y * 5.)); w.y += s * s * .06; } vP = w; vN = rot(aQ, normal); vN = normalize(vN + dn * (dot(dn, dn) > 0. ? 1. : 0.) * sign(dot(vN, vN + dn) + 1e-4)); vPa = gp; vPb = vec4(0); vUv = uv; vI = ivec4(int(aLk + .01), int(gid.z), 0, -1); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
#ifdef MV
  vMv = -aV * uStep;
#endif
}`;

const GLSL_STRANDS = /* glsl */ `
/** Light on hair: a clear glint off the outside of the strand, whatever colour it is, and a broader one, further down, that has been through it. */
vec3 strands(vec3 T, vec3 N, vec3 V, vec3 c, float jit, float sh, vec3 P){
  vec3 t1 = normalize(T + N * (.10 + jit)), t2 = normalize(T - N * (.14 - jit)), H = normalize(uSunDir + V), HU = normalize(vec3(0., 1., 0.) + V * .8); float a = dot(t1, H), b = dot(t2, H), d = dot(t1, HU), face = smoothstep(-.25, .35, dot(N, uSunDir));
  vec3 thru = sqrt(max(c, vec3(.0))) * .5 + c; vec3 r = uSunCol * sh * face * (pow(max(1. - a * a, 0.), 90.) * vec3(.052, .050, .047) + pow(max(1. - b * b, 0.), 14.) * thru * .044);
  return r + dayIn(skyAt(P, vec3(0))) * max(irradiance(normalize(vec3(0., 1., 0.) + N * .5)), vec3(0)) * (pow(max(1. - d * d, 0.), 22.) * .060 * smoothstep(-.2, .7, N.y)) * (.16 + thru * 1.5);
}
`;

export const FRAG_CHAR = /* glsl */ `
flat in ivec4 vI; in vec3 vP, vN, vB; in vec4 vPa, vPb; in vec2 vUv; layout(location = 0) out vec4 o;
uniform highp sampler2D uLook, uPose; uniform vec4 uJoints[24]; uniform sampler2D uEmblem; uniform float uMaskOut, uHeat, uBold; uniform vec3 uDust;
${GLSL_LIGHT}${GLSL_STRANDS}
vec4 lk(int i){ return texelFetch(uLook, ivec2(i, vI.x), 0); }
float footprint(vec3 p){ return max(length(dFdx(p)), length(dFdy(p))); }
float key8(vec2 p){ p.x = fract(p.x) * 8.; p.y *= 8.; int x = int(p.x), y = int(floor(p.y)); if(y < 0 || y > 7) return 0.; if(y == 0 || y == 7) return 1.; if(x == 0) return 1.; if(y == 6 && x < 6) return 1.; if(x == 5 && y > 2) return 1.; if(y == 3 && x > 2 && x < 6) return 1.; if(x == 3 && y > 2 && y < 5) return 1.; return 0.; }
vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), r = g + hash22(i + g) - f; float d = dot(r, r); if(d < d1){ d2 = d1; d1 = d; } else d2 = min(d2, d); } return sqrt(vec2(d1, d2)); }

bool softly = false; vec4 gStrand = vec4(0.);

void eyeBall(inout Surf s, vec4 l5){
  vec4 e = uJoints[18 + vI.z]; vec3 c = vec3(vB.x > 0. ? e.x : -e.x, e.yz), d = normalize(vB - c);
  vec4 g = vI.w >= 0 ? texelFetch(uPose, ivec2(85, vI.w), 0) : vec4(0);
  vec3 gz = normalize(vec3(g.xy, 1.)); float a = acos(clamp(dot(d, gz), -1., 1.));
  float ir = smoothstep(.50, .47, a), pu = smoothstep(.20, .17, a);
  vec3 side = d - gz * dot(d, gz); float an = atan(side.y, side.x), fib = vnoise(vec2(an * 9., a * 5. + l5.w * 9.)) * .6 + vnoise(vec2(an * 24., 3.)) * .4;
  float h = fract(l5.w * 7.31); vec3 icol = h < .64 ? vec3(.15, .062, .022) : h < .86 ? vec3(.22, .125, .04) : h < .95 ? vec3(.13, .15, .075) : vec3(.10, .15, .19);
  vec3 iris = icol * .46 * (.55 + 1.1 * fib) * smoothstep(.52, .40, a) * (1. + .8 * smoothstep(.34, .22, a));
  vec3 scl = vec3(.66, .60, .55) * (1. - .28 * smoothstep(.7, 1.3, a)); scl = mix(scl, vec3(.62, .22, .17), .25 * smoothstep(.55, .75, fbm(d.xy * 26. + l5.w)) * smoothstep(.5, 1.1, a));
  s.albedo = mix(scl, mix(iris, vec3(.004), pu), ir); s.albedo *= mix(.40, 1., smoothstep(.55, .02, d.y - g.y * .5)) * mix(.55, 1., smoothstep(-.75, -.30, d.y)) * mix(.6, 1., smoothstep(.75, .35, abs(d.x))) * mix(1., .5, g.w);
  s.rough = .12; s.f0 = mix(.016, .006, ir); s.sss = .3; s.ao = .82; // wet, and shaded from the sky by the brow
  { // the brightest thing there is, seen small in the eye: without it nobody is at home
    vec3 V = normalize(uCam - vP), n = normalize(vN), rt = normalize(cross(vec3(0., 1., 0.), V) + 1e-5), H = normalize(V * 1.9 + vec3(0., .62, 0.) + rt * .34), h2 = normalize(V * 1.9 - vec3(0., .70, 0.) - rt * .20);
    float far = distance(uCam, vP), one = smoothstep(.9895, .9935, dot(n, H)), low = smoothstep(.955, .99, dot(n, h2)), k = smoothstep(9., 4., far) * (1. - g.w), amb = max(uSH[0].g, .035);
    s.emissive += (vec3(1.02, 1., .96) * one * 1.9 + vec3(.95, .82, .66) * low * .10) * amb * k; }
}
void gore(inout Surf s, float r, vec2 q){ // a cross section: bone, marrow, muscle, fat, skin
  float n = fbm(q * 7.), f = fbm(q * 23.); vec3 mu = mix(vec3(.24, .012, .010), vec3(.44, .05, .035), f) * (.6 + .7 * n);
  vec3 c = mix(mu, vec3(.62, .43, .20), smoothstep(.86, .93, r + .05 * n)); float b = smoothstep(.27, .23, r + .03 * n); c = mix(c, vec3(.74, .66, .52), b); c = mix(c, vec3(.30, .05, .04), smoothstep(.13, .10, r));
  s.albedo = c; s.rough = mix(.22, .5, b); s.f0 = .045; s.sss = .5; s.N = bump(s.N, vP, (n * .6 + f * .4) * .02, 1.);
}
#ifdef GEAR
/** How cloth hangs at a place: its height, in metres. */
float folds(vec2 uv, vec3 b, float se, float stand, bool stiff, out float fold, out float tone){
  fold = fbm(vec2(uv.x * 26., uv.y * 1.5 + se * 9.)); tone = 1.; float loose = b.y < 1.03 ? 1. : smoothstep(.0, .05, stand); if(loose > .0){ float pl = 1. - abs(2. * vnoise(vec2(uv.x * 34. + .7 * vnoise(vec2(uv.x * 9., uv.y * 2.2 + se * 5.)), uv.y * .75 + se * 7.)) - 1.); fold = mix(fold, pl * pl * .5 + fold * .5 + .08, .8 * loose); } /* cloth hanging from a belt falls in long pleats */
  if(stiff) return 0.; float drape = 0., yb = b.y;
  if(yb > 1. && yb < 1.6){ /* over the chest it hangs in shallow swags from the pins; toward the belt it is all gathers */
    float lw = smoothstep(1.34, 1.10, yb), a = uv.x * 4., gt = 1. - abs(2. * fbm(vec2(a * 6. + .9 * vnoise(vec2(a * 3., yb * 7.)), yb * 3.6 + se * 9.)) - 1.), sw = 1. - abs(2. * fbm(vec2(a * 1.3 + 4., (yb - .055 * cos(a * 3.)) * 9. + se * 5.)) - 1.);
    float in_ = smoothstep(1.0, 1.07, yb) * smoothstep(1.6, 1.5, yb); drape = in_ * (smoothstep(.05, .95, gt) * .0095 * lw + smoothstep(.0, 1., sw) * .0105 * (1. - .75 * lw)); tone *= mix(1., .74 + .33 * (gt * lw + sw * (1. - lw)), .8 * in_);
    /* cloth pinned at two shoulders hangs between them in chains, each deeper than the last, no two of a width, a little to one side */
    float lean = (hash12(vec2(se * 13., 2.)) - .5) * .05, cx = b.x - lean + .018 * (vnoise(vec2(yb * 9., se * 7.)) - .5), qq = 1. - pow(abs(cx) / .165, 2.), sag = (1.485 - yb) / max(qq, .16), bk = step(0., b.z), ph = sag * 15. + 1.1 * vnoise(vec2(sag * 11., se * 9. + bk * 3.)) + .5 * vnoise(vec2(cx * 14., sag * 6.)), id_ = floor(ph), fr = fract(ph), am = .35 + .65 * hash12(vec2(id_, se * 17. + bk * 5.));
    float where_ = smoothstep(.10, .45, qq) * smoothstep(.10, .17, sag) * smoothstep(.62, .34, sag) * smoothstep(.2, .17, abs(b.x)), ch = (fr < .62 ? smoothstep(0., .62, fr) : smoothstep(1., .62, fr)) * am * where_;
    drape += ch * .0125; tone *= 1. - .20 * (am - ch) * where_; float hung = smoothstep(.0, .05, stand); drape *= 1. - hung; tone = mix(tone, 1., hung); /* a cape has its folds in its cut */ }
  return (fold - .5) * .021 * smoothstep(.0, .04, stand) + drape;
}
float hammered(vec2 uv, vec3 b, float dk, float nk){ return smoothstep(.0, .62, cell(uv * 52.).x) * dk + vnoise3(b * 17.) * nk; } /* told at three places, never from the pixel next door, which gives it in squares */
float scaled(vec2 uv){ vec2 q = uv / vec2(.021, .019); q.x += .5 * mod(floor(q.y), 2.); vec2 f = vec2(fract(q.x) - .5, fract(q.y)); float ed = length(vec2(f.x, max(0., .55 - f.y) * .9)); return (1. - f.y) * .0045 * smoothstep(.5, .42, ed) - f.x * f.x * .005; }
void gearSurf(inout Surf s, vec4 l3, vec4 l4, vec4 l5, vec4 l6, float fp, inout float hard){ float hB_ = 0.; vec2 hS_ = vec2(0.); /* how the surface stands up, gathered from whatever it is, and turned into a slope once at the end: worked out in every branch it takes Windows ten seconds to compile */
  int m = vI.y; vec2 uv = vUv; float wear = vPa.y, n1 = fbm3(vB * 14. + l5.w * 31.), n2 = vnoise3(vB * 70. + l5.w * 17.); float near = smoothstep(.0022, .0006, fp);
  vec3 A = l3.rgb, Bc = l4.rgb; float dye = vPa.w;
  hard = 0.;
  if(m == ${MAT.linen} || m == ${MAT.wool} || m == ${MAT.lino}){
    float k = m == ${MAT.wool} ? 2500. : 4200.; vec2 w = uv * k; float slub = fbm(vec2(uv.x * 420., uv.y * 9.)) * .5 + fbm(vec2(uv.x * 9., uv.y * 420.)) * .5; slub = mix(.5, slub, smoothstep(.62, .16, fp * 420.)); float we = (.5 + .5 * sin(w.x + 1.5 * slub) * sin(w.y + 1.5 * slub)) * (.55 + .9 * slub); we = mix(slub * .95, we, smoothstep(.95, .35, fp * k)); /* a thread is a millimetre or two, and none of them is even */
    vec3 c = mix(A, Bc, step(.5, dye)); int pat = int(l4.w + .5);
    if(dye < .25 && pat > 0 && uv.y > -.5){ // woven borders: v is metres above the hem
      float y = uv.y; vec3 b2 = Bc; if(y > .012 && y < .017) c = b2; if(y > .055 && y < .060) c = b2;
      if(y > .021 && y < .051){ vec2 q = vec2(uv.x / .030, (y - .021) / .030); float p = 0.; if(pat == 1) p = key8(q); else if(pat == 2) p = step(length(fract(q) - .5), .30) * step(.12, length(fract(q) - .5)); else if(pat == 3) p = step(abs(fract(q.x) - .5) * 2., 1. - abs(q.y - .5) * 2.); else p = step(.5, fract(q.x * .5 + sin(q.y * TAU) * .12)); c = mix(c, b2, p); }
      if(pat >= 3 && y > .10){ vec2 q = vec2(uv.x, y) / .09, f = fract(q) - .5; float r = length(f), a = atan(f.y, f.x); if(r < .13 + .05 * cos(a * 6.)) c = mix(c, b2, .85); }
    }
    float fold, tone, lie = folds(uv, vB, l5.w, vPa.z, m == ${MAT.lino}, fold, tone); { float g = dot(c, vec3(.30, .55, .15)), sat_ = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c = mix(vec3(g), c, 1. - .14 - .30 * smoothstep(.08, .36, sat_)); c = mix(c, vec3(g) * vec3(1.16, 1.04, .84) + .02, (.10 + .22 * smoothstep(.45, .75, n1)) * smoothstep(-.2, .9, vN.y)); } // madder and woad, and years of sun
    s.albedo = c * (.87 + .20 * n1) * (.82 + .25 * we) * (.93 + .13 * n2); s.albedo = mix(s.albedo, s.albedo * .55, wear * smoothstep(.35, .7, n1));
    s.rough = .92; s.sheen = 1.; s.f0 = .03;
    if(m == ${MAT.lino}){ float q = abs(fract(uv.x / .042) - .5) + abs(fract(uv.y / .042) - .5); float st = smoothstep(.06, .02, abs(q - .5)); hB_ += -st * .0011 + we * .0003; s.albedo *= 1. - .35 * st; s.rough = .8; }
    else { s.albedo *= tone * mix(1., .66 + .62 * fold, .7 * smoothstep(.0, .05, vPa.z)); vec2 sl;
      /* the lie of the cloth is worked out afresh a pixel over and a pixel down: told from the pixel next door it comes in steps */
      float fade_ = smoothstep(.030, .010, fp); if(fade_ > 0.){ float f_, t_; sl = vec2(folds(uv + dFdx(uv), vB + dFdx(vB), l5.w, vPa.z, false, f_, t_), folds(uv + dFdy(uv), vB + dFdy(vB), l5.w, vPa.z, false, f_, t_)) - lie; sl *= fade_; } else sl = vec2(0.);
      hS_ += sl + vec2(dFdx(we), dFdy(we)) * .00014 * smoothstep(.0016, .0005, fp); }
    if(l5.y > 0.) s.albedo *= 1.;
  } else if(m == ${MAT.leather} || m == ${MAT.hide}){
    vec2 c = cell(uv * 260.); float g = smoothstep(.05, .35, c.y - c.x) * smoothstep(.0009, .0003, fp), fold = 1. - abs(2. * vnoise(uv * vec2(17., 26.) + 1.6 * vec2(vnoise(uv * 9.), vnoise(uv * 9. + 5.))) - 1.), crease = pow(fold, 7.), scuff = smoothstep(.56, .74, fbm(uv * 21. + 4.)); vec3 c0 = m == ${MAT.hide} ? vec3(.40, .26, .15) : vec3(.155, .075, .036); c0 = mix(c0, Bc * vec3(.50, .42, .36), dye * .85);
    s.albedo = c0 * (.62 + .6 * n1) * (.85 + .3 * n2); s.albedo = mix(s.albedo, s.albedo * 1.7 + .02, wear * .55); s.albedo *= 1. - .10 * crease; s.albedo = mix(s.albedo, s.albedo * 1.55 + vec3(.022, .014, .008), scuff * .6); s.rough = mix(.62, .45, wear) + .12 * n2 + .16 * scuff; hB_ += g * .0005 + n1 * .002 - crease * .0004 + (fbm(uv * 90.) - .5) * .0011 * near - scuff * .0003;
  } else if(m == ${MAT.bronze} || m == ${MAT.dark} || m == ${MAT.silver} || m == ${MAT.gold} || m == ${MAT.scale} || m == ${MAT.iron}){
    hard = 1.; float pol = l6.x; vec3 c = vec3(.80, .52, .245); vec3 ta = vec3(.23, .125, .062);
    if(m == ${MAT.dark}){ c = vec3(.105, .088, .082); ta = vec3(.035, .03, .03); } if(m == ${MAT.silver}){ c = vec3(.72, .69, .63); ta = vec3(.18, .17, .16); } if(m == ${MAT.gold}){ c = vec3(1., .72, .29); ta = vec3(.5, .29, .10); pol = min(1., pol + .3); } if(m == ${MAT.iron}){ c = vec3(.38, .36, .35); ta = vec3(.10, .07, .055); }
    float ground = vPa.z; if(m == ${MAT.bronze}) c = mix(c, vec3(.84, .64, .40), ground * .75); float gr = 1. - vPa.x; float t = sat(gr * 1.35 + (n1 - .40) * 1.15 * (1. - .55 * ground) + (.62 - pol) - wear * .75 - ground * .12);
    float scr = vnoise(vec2(vUv.x * 900., vUv.y * 40.)) * .6 + vnoise(vec2(vUv.x * 60. + 9., vUv.y * 1100.)) * .4;
    s.albedo = mix(c, ta, t * .88); s.metal = mix(1., .55, t * t); s.rough = mix(.20, .56, sat(t * .9 + (1. - pol) * .3)) + (scr - .5) * .12 * near + (n2 - .5) * .10;
    if(m == ${MAT.bronze}) s.albedo = mix(s.albedo, vec3(.11, .19, .14), smoothstep(.84, 1., t) * .30 * smoothstep(.5, .72, n2));
    // the mark of the hammer
    float dk = .00085 * (m == ${MAT.gold} ? .4 : 1.) * (1. - .93 * ground), nk = .0022 * (1. - .93 * ground), hf = smoothstep(.012, .004, fp); if(hf > 0.){ float h0 = hammered(vUv, vB, dk, nk); hS_ += (vec2(hammered(vUv + dFdx(vUv), vB + dFdx(vB), dk, nk), hammered(vUv + dFdy(vUv), vB + dFdy(vB), dk, nk)) - h0) * hf; } hB_ += scr * .00006 * near;
    if(m == ${MAT.scale}){ float sf = smoothstep(.009, .003, fp); if(sf > 0.) hS_ += (vec2(scaled(vUv + dFdx(vUv)), scaled(vUv + dFdy(vUv))) - scaled(vUv)) * sf; vec2 q = vUv / vec2(.021, .019); float r = floor(q.y); q.x += .5 * mod(r, 2.); vec2 f = vec2(fract(q.x) - .5, fract(q.y)); float ed = length(vec2(f.x, max(0., .55 - f.y) * .9)); float lip = smoothstep(.5, .42, ed); s.ao *= mix(.45, 1., lip) * mix(.55, 1., smoothstep(1.05, .55, f.y)); s.albedo = mix(ta * .4, s.albedo * (.8 + .4 * hash12(floor(q))), lip); }
  } else if(m == ${MAT.wood}){
    float g = mix(vnoise(vec2(uv.x * 260., uv.y * 7. + n1 * 2.)), .5, smoothstep(.12, .45, fp * 260.)), h = vnoise(vec2(uv.x * 60., uv.y * 2.)); vec3 c = mix(vec3(.23, .125, .058), vec3(.42, .27, .135), h * .7 + g * .3); c = mix(c, Bc, step(.5, dye) * .9);
    s.albedo = c * (.72 + .4 * g) * mix(1., .55, sat(1. - vPa.x)); s.rough = .58 - .18 * wear; hB_ += g * .0005 * near;
  } else if(m == ${MAT.ivory}){ s.albedo = mix(vec3(.62, .52, .36), vec3(.27, .17, .085), sat((1. - vPa.x) * 1.3 + (n1 - .5) * .6)); s.rough = .34; s.sss = .5; hB_ += vnoise(vec2(uv.x * 300., uv.y * 12.)) * .0003 * near; }
  else if(m == ${MAT.crest} || m == ${MAT.locks} || m == ${MAT.fur} || m == ${MAT.feather}){
    softly = true; if(m == ${MAT.locks}) s.N = normalize(normalize(vN) + .35 * s.V); /* either side of a strand is lit as the head is lit */ vec3 c = m == ${MAT.locks} ? mix(vec3(dot(lk(2).rgb, vec3(.3, .55, .15))), lk(2).rgb, .84) : m == ${MAT.fur} ? mix(vec3(.17, .095, .045), Bc, dye) : m == ${MAT.feather} ? mix(vec3(.30, .26, .205), mix(A, Bc, step(.5, dye)), .30) : mix(A, Bc, step(.5, dye)); float st = vnoise(vec2(uv.x * 900., uv.y * 9.)), s2 = vnoise(vec2(uv.x * 260. + 9. * vnoise(uv * vec2(40., 12.)), uv.y * 5. + 4.)); if(m == ${MAT.fur}){ /* short, in tufts, each darker at the root than at the tip */ vec2 q = vec2(uv.x * 95. + 1.3 * vnoise(uv * 23.), uv.y * 34.); float row = floor(q.y + .8 * vnoise(vec2(q.x, 3.))), tip = fract(q.y + .8 * vnoise(vec2(q.x, 3.))); st = vnoise(vec2(uv.x * 900. + row * 7., uv.y * 60.)); s2 = .25 + .75 * tip * (.5 + .5 * hash12(vec2(floor(q.x), row))); c *= mix(vec3(1.), vec3(1.5, 1.35, 1.15), .5 * tip * tip) * (.75 + .5 * vnoise(uv * 9.)); } if(m == ${MAT.locks}){ float fw = fwidth(uv.x); st = mix(st, .5, smoothstep(.22, .75, fw * 900.)); s2 = mix(s2, .5, smoothstep(.22, .75, fw * 260.)); } /* hairs finer than a pixel make a weave that isn't there */
    bool lk_ = m == ${MAT.locks}; if(lk_) c *= .42 + .66 * sat(vPa.x); /* no two locks quite the same colour */ float pale = lk_ ? smoothstep(.22, .62, dot(c, vec3(.3, .55, .15))) : 0.; if(lk_) c += vec3(.024, .0165, .0115) * (1. - pale); /* the blackest hair is brown where the sun comes through it */ s.albedo = c * mix(lk_ ? .62 + .40 * st * s2 + .22 * s2 : .46 + .62 * st * s2 + .30 * s2, .96 + .22 * st * s2 + .20 * s2, pale); s.rough = lk_ ? .60 : .5; s.f0 = lk_ ? .005 : .045; s.ao *= lk_ ? .72 + .28 * st : .55 + .45 * st; s.sheen = lk_ ? .22 : .5; hB_ += lk_ ? st * .0005 + s2 * .0005 : st * .0008 + s2 * .0011;
    if(m == ${MAT.locks}){ vec3 cn = normalize(vN), D = vec3(0., -1., 0.) - cn * dot(vec3(0., -1., 0.), cn); /* the way the whole head is combed: taken from the ribbons themselves, each facet of each one caught the light alone, and it looked like straw stuck on */ gStrand = vec4(normalize(D + .05), .55 + st * .4); s.emissive += c * dayIn(skyAt(vP, vec3(0))) * max(irradiance(cn), vec3(0)) * .30 * s.ao; /* light goes through hair, and comes out on the dark side of it */ } if(m == ${MAT.locks}){ float e = 1. - abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), s.V)), fly = mix(vnoise(vec2(uv.x * 1500., uv.y * 11. + 3.)), vnoise(vec2(uv.x * 380., uv.y * 11. + 3.)), sat(fwidth(uv.x) * 1500. - .5)); /* coarser hairs from farther off, or they'd shimmer */ if(fly < smoothstep(.35, 1., e) * .62 + smoothstep(.25, .42, vPa.z) * .55 - .04) discard; if(wear > .02 && fly * .6 + st * .4 < wear * wear * .62 + smoothstep(.30, .42, vPa.z) * .35) discard; s.ao *= 1. - .25 * wear; } /* it frays at the edges and the tips */
    // hair shines in a band across the strand
    vec3 T = normalize(cross(s.N, normalize(cross(dFdx(vP) * dFdy(uv.y) - dFdy(vP) * dFdx(uv.y), s.N) + 1e-6)) + 1e-6); vec3 H = normalize(uSunDir + s.V); float th = dot(T, H); if(m != ${MAT.locks}) s.emissive += uSunCol * c * pow(sqrt(max(0., 1. - th * th)), 60.) * .10 * sat(dot(s.N, uSunDir) + .3);
  } else if(m == ${MAT.cord}){ float t = sin((uv.x + uv.y * 1.2) * 900.) * .5 + .5; s.albedo = mix(vec3(.30, .21, .12), Bc, dye) * (.55 + .5 * t) * (.7 + .5 * n1); s.rough = .9; hB_ += t * .0010 * near; }
  else if(m == ${MAT.emblem}){ // painted hide face of a shield; uv is -1..1 across it
    float r = length(uv); vec3 f = A; int em = int(l3.w + .5); vec3 dev = Bc;
    vec2 q = uv * .5 / .72 + .5; float e = 0.; if(em > 0 && q.x > .01 && q.y > .01 && q.x < .99 && q.y < .99){ vec2 c = vec2(em & 3, (em >> 2) & 3); e = textureLod(uEmblem, vec2(c.x + q.x, c.y + 1. - q.y) / 4., 0.).r; e = smoothstep(.42, .58, e); }
    float an = atan(uv.y, uv.x); float ring = smoothstep(.012, .004, abs(r - .80)) + smoothstep(.010, .004, abs(r - .955));
    if(em == 0){ e = step(.5, fract(an / TAU * 6. + r * .55)) * step(r, .78); }
    if(r > .81 && r < .945){ float te = step(abs(fract(an / TAU * 36.) - .5) * 2., (r - .81) / .135); ring = max(ring, te * .9); }
    f = mix(f, dev, max(e, ring)); float own = fract(float(vI.x) * .61803) * 37.; vec2 us = uv + own; float cr = smoothstep(.030, .0, abs(vnoise(us * vec2(9., 34.) + 5. * fbm(us * 7.)) - .5)) * smoothstep(.50, .66, fbm(us * 3.5 + 9.)); /* fine crazing, in patches */ float chip = smoothstep(.70, .80, fbm(us * 11. + l5.w * 13.) * .92 + wear * .45 + (1. - l6.x) * .16 + .16 * smoothstep(.90, .97, r));
    s.albedo = f * (.68 + .5 * n1) * (1. - cr * .25); s.albedo = mix(s.albedo, vec3(.30, .185, .10) * (.6 + .7 * n2), chip); s.rough = mix(.50, .85, chip);
    float cut = 0.; for(int k = 0; k < 5; k++){ float fk = float(k) + own * 3.; if(hash12(vec2(fk, 8.)) > .35 + .6 * wear + .5 * (1. - l6.x)) continue; vec2 ca = (vec2(hash12(vec2(fk, 1.)), hash12(vec2(fk, 2.))) - .5) * 1.35; float ang = -.75 + (hash12(vec2(fk, 3.)) - .5) * 1.5, len = .10 + .34 * hash12(vec2(fk, 4.)); vec2 cd = vec2(cos(ang), sin(ang)), dq = uv - ca; float al = clamp(dot(dq, cd), -len, len); float wd = .011 * sqrt(max(0., 1. - al * al / (len * len))) + .0008; cut = max(cut, smoothstep(wd, wd * .45, length(dq - cd * al + (n2 - .5) * .006))); } // where blades have been
    s.albedo = mix(s.albedo, vec3(.36, .24, .13) * (.55 + .5 * n1), cut * .9); s.rough = mix(s.rough, .9, cut); hB_ += -cut * .0022 -chip * .0009 - cr * .0004 + n1 * .0015;
  } else if(m == ${MAT.flesh}) gore(s, .5 + .3 * n1, uv * 30.);
  else { /* a jar that was thrown, painted and carried: rings of the potter's fingers, clouds from the kiln, three bands and a wave gone over with a brush, and a wet foot */
    float y = uv.y, ring = sin(y * 390. + 2. * n1) * .5 + sin(y * 171.) * .5, kiln = vnoise3(vB * 9. + l5.w * 5.), grit = vnoise(uv * 700.); vec3 clay = mix(vec3(.40, .185, .085), vec3(.47, .29, .16), smoothstep(.35, .75, kiln)) * (.78 + .30 * n1 + .12 * grit); clay = mix(clay, vec3(.10, .07, .05), smoothstep(.66, .84, vnoise3(vB * 6. + 11.)) * .6);
    float wob = .0022 * sin(uv.x * 57.) + .002 * (n1 - .5), yy = y + wob, bands = smoothstep(.0022, .0010, abs(yy - .272)) + smoothstep(.0045, .0030, abs(yy - .285)) + smoothstep(.0022, .0010, abs(yy - .392)) + smoothstep(.0022, .0010, abs(yy - .402)), wave = smoothstep(.0042, .0026, abs(yy - .339 - .024 * sin(uv.x * 89.7))); float ink = sat(bands + wave) * smoothstep(.12, .42, n2 + .35 * grit);
    s.albedo = mix(clay, vec3(.062, .032, .022), ink * .92); s.rough = mix(.78, .46, ink); s.f0 = .035; hB_ += ring * .00035 * near + grit * .00012 * near + kiln * .0006 - ink * .0001; }
  s.N = slope(s.N, vP, hS_ + vec2(dFdx(hB_), dFdy(hB_)), 1.);
}
#endif

#ifndef BANK
/** The muscles under the skin, as heights in metres over the body at rest. Every belly is an oval on an unrolled limb; where two meet there is a furrow. */
float dome(float k){ k = max(0., 1. - k); return k * (1.55 - .55 * k); }
float oval(vec2 p, vec2 c, vec2 r){ vec2 q = (p - c) / (r * 1.12); return dome(dot(q, q)); }
float slantO(vec2 p, vec2 c, vec2 r, float a){ vec2 d = p - c; float s = sin(a), k = cos(a); return oval(vec2(d.x * k + d.y * s, d.y * k - d.x * s), vec2(0), r); }
float bar(vec2 p, vec2 a, vec2 b, float w){ vec2 d = b - a, q = p - a; float t = clamp(dot(q, d) / dot(d, d), 0., 1.), l = length(q - d * t) / w; return exp(-l * l); }
float swell(float a, float b){ return a + b - a * b * .55 - min(a, b) * .45; }
vec3 roll(vec3 b, vec3 a, vec3 e, vec3 f){ vec3 d = e - a; float L = length(d); d /= L; vec3 q = b - a; float t = dot(q, d); q -= d * t; f = normalize(f - d * dot(f, d)); vec3 o = cross(f, d); return vec3(t / L, atan(dot(q, o), dot(q, f)), length(q)); }
float around(float a, float b){ return abs(mod(a - b + PI, TAU) - PI); }
/** x height, y how deep in a furrow, z where veins show */
vec3 brawn(vec3 b, float seed){
  float s = b.x < 0. ? -1. : 1.; b.x = abs(b.x); float h = 0., v = 0.;
  float out_ = dot(b - vec3(.222, 1.43, .022), vec3(.666, -.746, -.008));
  vec3 off_ = b - vec3(.222, 1.43, .022) - vec3(.666, -.746, -.008) * out_; float arm = b.y < 1. ? 0. : max(smoothstep(.31, .35, b.x), smoothstep(-.090, -.020, out_) * smoothstep(.108, .080, length(off_))); vec3 armS = vec3(0);
  if(arm > 0.){
    vec3 E = vec3(.396, 1.235, .020), W = vec3(.532, 1.105, .212); float past = dot(b - E, normalize(vec3(.31, -.325, .19)));
    vec3 u = roll(b, vec3(.222, 1.43, .022), E, vec3(0, 0, 1)); float t = u.x, a = u.y; float A = 0.;
    { float k = sat((t + .25) / .80), wd = mix(1.75, .16, k * k); float dl = dome(pow(around(a, 1.57) / wd, 2.)) * smoothstep(-.30, .0, t) * smoothstep(.60, .40, t); float part = exp(-pow((around(a, 1.05)) / .07, 2.)) + exp(-pow((around(a, 2.15)) / .07, 2.)); dl -= .16 * part * smoothstep(-.05, .1, t) * smoothstep(.42, .25, t); A = max(A, dl * .0062); }
    A = max(A, oval(vec2(t, around(a, -.05)), vec2(.60, 0.), vec2(.36, .74)) * .0074); A = max(A, oval(vec2(t, around(a, 1.05)), vec2(.80, 0.), vec2(.24, .32)) * .0036);
    A = max(A, oval(vec2(t, around(a, 2.25)), vec2(.44, 0.), vec2(.34, .58)) * .0066); A = max(A, oval(vec2(t, around(a, 3.72)), vec2(.46, 0.), vec2(.40, .60)) * .0060); A -= .0016 * exp(-pow(around(a, 2.98) / .10, 2.)) * smoothstep(.45, .7, t) * smoothstep(1., .9, t);
    vec3 w = roll(b, E, W, vec3(.746, .666, 0.)); float q = w.x, g = w.y + q * .55; float F = 0.;
    F = max(F, oval(vec2(q, around(g, .15)), vec2(.22, 0.), vec2(.42, .52)) * .0066); F = max(F, oval(vec2(q, around(g, 1.05)), vec2(.30, 0.), vec2(.40, .40)) * .0054); F = max(F, oval(vec2(q, around(g, 1.80)), vec2(.32, 0.), vec2(.42, .34)) * .0046); F = max(F, oval(vec2(q, around(g, 2.55)), vec2(.30, 0.), vec2(.38, .38)) * .0044);
    F = max(F, oval(vec2(q, around(g, -.85)), vec2(.28, 0.), vec2(.40, .50)) * .0060); F = max(F, oval(vec2(q, around(g, -1.75)), vec2(.32, 0.), vec2(.40, .46)) * .0050); F = max(F, oval(vec2(q, around(g, -2.6)), vec2(.34, 0.), vec2(.42, .38)) * .0042);
    F += .0011 * smoothstep(.60, .85, q) * smoothstep(1.02, .95, q) * (exp(-pow(around(w.y, -1.35) / .09, 2.)) + exp(-pow(around(w.y, -1.72) / .08, 2.)) - .6 * exp(-pow(around(w.y, -1.53) / .07, 2.))); // the two cords of the wrist
    float k = smoothstep(-.012, .012, past); h = mix(A, F, k) ; h += .0024 * exp(-dot(b - vec3(.405, 1.222, -.018), b - vec3(.405, 1.222, -.018)) / .00022); v = mix(smoothstep(.25, .5, t) * smoothstep(1.4, .7, around(a, .15)), smoothstep(1.03, .9, q), k); v *= step(b.x, .56);
    float ref = mix(.0040, .0036, k); armS = vec3(h, sat(1. - h / ref) * smoothstep(1.05, .85, mix(t * .5, q, k)), v); if(arm > .99) return armS; h = v = 0.;
  }
  if(b.y < .93 && b.x > .02 || b.y < .84){
    bool low = b.y < .526; vec3 H = vec3(.111, .967, -.004), K = vec3(.148, .526, .031), A = vec3(.200, .074, .018); float T = 0., F = 0.;
    vec3 u = roll(b, H, K, vec3(0, 0, 1)); float t = u.x, a = -u.y; if(b.y > .44){ T = max(T, oval(vec2(t, around(a, .10)), vec2(.42, 0.), vec2(.44, .40)) * .0074); T = max(T, oval(vec2(t, around(a, .95)), vec2(.55, 0.), vec2(.40, .52)) * .0076); T = max(T, oval(vec2(t, around(a, -.72)), vec2(.80, 0.), vec2(.17, .46)) * .0082);
      T = max(T, oval(vec2(t, around(a, -1.55)), vec2(.28, 0.), vec2(.42, .62)) * .0058); T = max(T, oval(vec2(t, around(a, 2.62)), vec2(.52, 0.), vec2(.42, .42)) * .0070); T = max(T, oval(vec2(t, around(a, -2.60)), vec2(.55, 0.), vec2(.42, .44)) * .0068); T -= .0014 * exp(-pow(around(a, 1.62) / .10, 2.)) * smoothstep(.2, .5, t); }
    float g = sat(-(b.y - .526) / .452); { vec3 w = roll(b, K, A, vec3(0, 0, 1)); a = -w.y; t = w.x; F = max(F, oval(vec2(t, around(a, -2.45)), vec2(.27, 0.), vec2(.27, .66)) * .0092); F = max(F, oval(vec2(t, around(a, 2.62)), vec2(.24, 0.), vec2(.24, .58)) * .0082); F = max(F, oval(vec2(t, around(a, 3.14)), vec2(.52, 0.), vec2(.26, 1.05)) * .0044); F = max(F, oval(vec2(t, around(a, .62)), vec2(.34, 0.), vec2(.36, .40)) * .0056); F = max(F, oval(vec2(t, around(a, 1.42)), vec2(.36, 0.), vec2(.40, .34)) * .0046);
      F += .0020 * exp(-pow(around(a, .02) / .10, 2.)) * smoothstep(.10, .2, t) * smoothstep(.95, .7, t); F += .0042 * exp(-pow(around(a, 3.14) / .30, 2.)) * smoothstep(.60, .85, t) * smoothstep(1.06, .98, t) - .0022 * (exp(-pow(around(a, 2.35) / .24, 2.)) + exp(-pow(around(a, -2.35) / .24, 2.))) * smoothstep(.68, .9, t) * smoothstep(1.06, .98, t); v = smoothstep(.3, .6, t) * .5 * smoothstep(1.02, .92, t); }
    h = mix(T, F, smoothstep(.535, .500, b.y)); if(b.z > .02){ vec2 k = vec2(b.x - .149, b.y - .532); h += .0062 * oval(k, vec2(0), vec2(.027, .033)) - .0030 * (exp(-dot(k - vec2(.036, -.012), k - vec2(.036, -.012)) / .00028) + exp(-dot(k - vec2(-.036, -.012), k - vec2(-.036, -.012)) / .00028)) + .0022 * bar(k, vec2(0, -.03), vec2(.004, -.072), .010); }
    return vec3(h, sat(1. - h / .0040) * .8 * smoothstep(.09, .16, b.y), v);
  }
  if(b.y > .95 && b.y < 1.62){
    vec2 p = b.xy; float fr = smoothstep(-.012, .030, b.z - .012 * smoothstep(.10, .2, p.x)), F = 0., K = 0., d = 0.;
    if(fr > 0.){
      float pec = slantO(p, vec2(.088, 1.368), vec2(.092, .062), .16) * smoothstep(.004, .016, p.x); F = max(F, pec * .0085); d += .0022 * exp(-pow(p.x / .007, 2.)) * smoothstep(.98, 1.02, p.y) * smoothstep(1.43, 1.38, p.y);
      float ab = dome(pow((p.x - .037) / .040, 2.)) * smoothstep(.97, 1.0, p.y) * smoothstep(1.300, 1.275, p.y); float wv = .006 * (vnoise(vec2(p.x * 40. * s, p.y * 9.) + seed) - .5) + s * .0035, cut = exp(-pow((p.y - 1.243 + wv) / .0085, 2.)) + exp(-pow((p.y - 1.188 - p.x * .10 - wv) / .0085, 2.)) + .8 * exp(-pow((p.y - 1.128 - p.x * .06 + wv) / .0085, 2.)); F = max(F, ab * (.0066 - .0036 * cut));
      for(int i = 0; i < 4; i++){ float y = 1.285 - .033 * float(i), x = .146 - .004 * float(i); F = max(F, slantO(p, vec2(x, y), vec2(.026, .0140), -.55) * .0036); } F = max(F, slantO(p, vec2(.112, 1.10), vec2(.040, .10), .20) * .0046); d += .0022 * bar(p, vec2(.028, 1.295), vec2(.118, 1.205), .010);
      F += .0032 * bar(p, vec2(.030, 1.452), vec2(.158, 1.474), .0075) * step(p.y, 1.56); d += .0030 * bar(p, vec2(.060, 1.478), vec2(.105, 1.492), .012) + .0014 * bar(p, vec2(.060, 1.434), vec2(.150, 1.446), .009) + .0050 * exp(-dot(p - vec2(0., 1.462), p - vec2(0., 1.462)) / .00016); F += .0042 * bar(p, vec2(.014, 1.468), vec2(.050, 1.585), .0095);
    }
    if(fr < 1.){
      K = max(K, dome(pow((p.x - .036) / .034, 2.)) * smoothstep(.96, 1.04, p.y) * smoothstep(1.34, 1.20, p.y) * .0068); K = max(K, slantO(p, vec2(.112, 1.230), vec2(.052, .118), -.30) * .0066); K = max(K, slantO(p, vec2(.128, 1.368), vec2(.052, .040), .35) * .0070); K = max(K, slantO(p, vec2(.140, 1.315), vec2(.046, .017), .55) * .0056); K = max(K, slantO(p, vec2(.045, 1.385), vec2(.036, .090), .12) * .0058); K = max(K, slantO(p, vec2(.080, 1.470), vec2(.085, .034), -.32) * .0062);
      d += (1. - fr) * (.0050 * exp(-pow(p.x / .010, 2.)) * smoothstep(1.0, 1.05, p.y) * smoothstep(1.47, 1.40, p.y) + .0026 * bar(p, vec2(.082, 1.415), vec2(.090, 1.300), .008) + .0018 * bar(p, vec2(.072, 1.345), vec2(.014, 1.190), .008)); K += .0014 * exp(-pow(p.x / .006, 2.)) * pow(sat(sin(p.y * 200.)), 2.) * smoothstep(1.0, 1.05, p.y);
    }
    h = mix(K, F, fr) - d; return mix(vec3(h, sat(1. - (h + d * .3) / .0045) * .8 * smoothstep(1.52, 1.47, p.y), .35 * fr * smoothstep(1.32, 1.42, p.y)), armS, arm);
  }
  return armS * arm;
}
#endif

#ifndef GEAR
/* what years do to a face: the depth of the lines in it, at a point given from between the eyes. x how deep, y what is thrown forward beside it */
float seg2(vec2 p, vec2 a, vec2 b, float w){ vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); float q = length(p - a - d * t) / (w * (1. - .55 * abs(t * 2. - 1.))); return exp(-q * q); }
vec2 years(float ax, vec3 h, float seed, float ag){
  if(h.y < -.17 || h.z < -.06) return vec2(0.); vec2 p = vec2(ax, h.y) + (vec2(vnoise3(h * 85. + seed), vnoise3(h * 85. + seed + 7.)) - .5) * .0042; float d = 0., f = 0.;
  d += 1.0 * seg2(p, vec2(.0165, -.034), vec2(.0305, -.066), .0024); f += .8 * seg2(p, vec2(.024, -.034), vec2(.040, -.066), .0085); /* from the nose to the corner of the mouth, and the cheek that hangs over it */
  d += .75 * ag * seg2(p, vec2(.0285, -.078), vec2(.031, -.103), .0024); f += .7 * ag * seg2(p, vec2(.040, -.080), vec2(.044, -.104), .009);
  d += .8 * seg2(p, vec2(.017, -.0165), vec2(.045, -.0185), .0022) + .5 * ag * seg2(p, vec2(.021, -.0225), vec2(.043, -.0245), .0022); f += .75 * seg2(p, vec2(.021, -.0125), vec2(.042, -.0135), .0048); /* bags */
  for(int i = 0; i < 4; i++){ float a = -.55 + .42 * float(i) + .2 * fract(seed * (1.3 + float(i))); d += .55 * seg2(p, vec2(.0465, -.001) + vec2(cos(a), sin(a)) * .003, vec2(.0465, -.001) + vec2(cos(a), sin(a)) * (.013 + .009 * ag), .0013); }
  float br = smoothstep(.022, .031, h.y) * smoothstep(.082, .060, h.y) * smoothstep(.056, .034, ax), wv = h.y - 1.9 * ax * ax + .0022 * sin(h.x * 70. + seed) + .0035 * (vnoise3(vec3(ax * 40., h.y * 60., seed)) - .5); d += .62 * br * pow(.5 + .5 * sin((wv + .10 * h.y * h.y / .08 + .004 * fract(seed * 3.1)) * (560. + 150. * fract(seed * .7)) + 1.3 * sin(h.y * 260. + seed)), 6.) * smoothstep(.28, .66, vnoise3(vec3(h.x * 30., h.y * 170., seed * 3.)));
  d += .7 * seg2(p, vec2(.0062, .008), vec2(.0078, .029), .0016); /* between the brows */ d += .35 * ag * smoothstep(-.050, -.056, h.y) * smoothstep(-.066, -.061, h.y) * smoothstep(.022, .015, ax) * pow(.5 + .5 * sin(ax * 2600. + seed), 4.); /* over the lip */
  return vec2(d, f); }
#endif

#ifdef VEILED
uniform vec4 uVeil; uniform int uVeilMe;
#endif
void main(){
  #ifdef VEILED
    // his own shield and spear, where they stand between his eye and the man in front of him, are only half there
    if(uVeil.w > 0. && vI.x == uVeilMe){ vec3 a = uVeil.xyz - uCam, d = vP - uCam; float L = length(a), z = dot(d, a) / L; if(z > .05 && z < L - .55){ vec3 q = d * (L / z) - a; vec2 e = vec2(length(q.xz), q.y) / vec2(.40, .98); float in_ = smoothstep(1.25, .70, length(e)) * uVeil.w; if(in_ > ign(gl_FragCoord.xy + uSpin.y)) discard; } }
  #endif
  vec3 N = normalize(vN), V = normalize(uCam - vP); if(!gl_FrontFacing) N = -N;
  Surf s = newSurf(vP, N, V); float fp = footprint(vB);
  vec4 l3 = lk(3), l4 = lk(4), l5 = lk(5), l6 = lk(6), l7 = lk(7); float seed = l5.w * 57., hard = 0.; bool living = false;
  #ifdef GEAR
    s.ao = vPa.x; gearSurf(s, l3, l4, l5, l6, fp, hard);
  #else
    int kind = vI.y; vec4 l1 = lk(1), l2 = lk(2);
    if(kind == 2) eyeBall(s, l5);
    else if(kind == 1){ float r = vUv.x; gore(s, r, vec2(cos(vUv.y * PI), sin(vUv.y * PI)) * r + seed); }
    else if(kind == 3){ s.albedo = vec3(.60, .50, .36) * (.8 + .3 * vnoise3(vB * 400.)); s.rough = .25; s.ao = vPa.x * .6; }
    else if(kind == 4){ s.albedo = vec3(.36, .10, .08); s.rough = .3; s.ao = vPa.x * .5; s.sss = 1.; }
    else {
      living = true; float furrow = 0.; vec3 b = vB; float near = smoothstep(.0016, .0004, fp);
      float n1 = fbm3(b * 13. + seed), n2 = fbm3(b * 52. + seed), n3 = vnoise3(b * 420.); vec3 c = mix(vec3(dot(l1.rgb, vec3(.34, .5, .16))), l1.rgb, .80); /* a tanned man is brown: it was the sun that made him orange */
      vec4 e = uJoints[18 + vI.z]; vec3 h = b - vec3(0., e.y, e.z); float ax = abs(h.x);
      // blood close to the surface: cheeks, nose, ears, knuckles, knees, elbows
      float flush = .50 * exp(-dot((vec3(ax, h.yz) - vec3(.042, -.040, -.010)) * vec3(1., 1., .7), (vec3(ax, h.yz) - vec3(.042, -.040, -.010))) / .0007) + .65 * exp(-dot(h - vec3(0., -.040, .028), h - vec3(0., -.040, .028)) / .00032) + .5 * smoothstep(.066, .080, ax) * exp(-pow((h.y + .02) / .035, 2.)) * step(-.13, h.z);
      flush += .22 * smoothstep(.55, .8, n1); if(h.y > -.3) flush *= 1.; 
      vec3 red = vec3(.80, .42, .36); c *= mix(vec3(1), red * 1.18, sat(flush) * .62);
      c *= .80 + .24 * n1 + .22 * n2; c *= mix(.94, 1.05, n3 * near);
      c *= mix(vec3(.60, .40, .33), vec3(1), sqrt(sat(vPa.x * 1.25))); // creases hold colour
      // skin is never one colour: yellower where it is thin over bone, bluer round the eyes and the jaw, blotched by weather
      { float mo = vnoise3(b * 31. + seed * 2.) - .5, mo2 = fbm3(b * 120. + seed) - .5; c *= vec3(1. + .10 * mo + .10 * mo2, 1. - .05 * mo + .02 * mo2, 1. - .16 * mo - .06 * mo2); float under = exp(-dot((vec3(ax, h.y, h.z) - vec3(.034, -.017, .012)) * vec3(1., 1.8, .6), (vec3(ax, h.y, h.z) - vec3(.034, -.017, .012)) * vec3(1., 1.8, .6)) / .00022); float w_ = step(3.5, float(vI.z)); c = mix(c, c * vec3(.80, .74, .80), under * mix(.40, .10, w_)); c = mix(c, c * vec3(1.05, .985, .90), w_ * smoothstep(-.2, -.1, h.y)); /* under a roof the sky makes pale skin blue; blood keeps the bridge of a nose from it */ c = mix(c, c * vec3(1.05, .90, .82), w_ * exp(-pow(h.x / .016, 2.) - pow((h.y + .022) / .026, 2.)) * step(-.01, h.z)); }
      #ifndef BANK
      { vec3 bw3 = brawn(b, seed); float str = vI.z == 1 || vI.z == 2 ? .24 : vI.z == 0 ? .18 : vI.z == 3 ? .12 : .03; /* the muscles are sculpted; this only sharpens them */ str *= .82 + .36 * fract(seed * .73); float dim = smoothstep(.012, .003, fp); s.N = bump(s.N, vP, bw3.x * str * dim, 1.); c *= 1. - .10 * bw3.y * str; s.ao *= 1.; furrow = bw3.y * str;
        if(near > 0. && vI.z != 4){ vec3 q = b * vec3(1); float w1 = vnoise3(q * 34. + seed), w2 = vnoise3(q * 17. + seed * 1.7 + 4.), ln = abs(w1 * .6 + w2 * .8 - .70), ve = smoothstep(.030, .0, ln) * bw3.z * smoothstep(.35, .55, vnoise3(q * 9. + seed)); s.N = bump(s.N, vP, ve * .0008 * near, 1.); c = mix(c, c * vec3(.86, .92, .98), ve * .5); } }
      #endif
      // a painter's three bands: gold over the brow, red across the middle where the sun and the wine have been, and grey-green where the beard comes through
      if(h.y > -.16 && near > -1.){ float w_ = step(3.5, float(vI.z)), fr = smoothstep(-.06, -.02, h.z), brow = smoothstep(.022, .050, h.y), mid = exp(-pow((h.y + .030) / .034, 2.)) * fr, jaw = smoothstep(-.055, -.085, h.y) * smoothstep(-.10, -.03, h.z); c *= mix(vec3(1.), vec3(1.03, 1.00, .92), brow * .8); c *= mix(vec3(1.), vec3(1.08, .86, .80), mid * (.75 - .35 * w_) * (.6 + .8 * n1)); c *= mix(vec3(1.), vec3(.86, .92, .90), jaw * (1. - w_) * .8);
        c *= 1. - .035 * smoothstep(.45, .85, vnoise3(b * 130. + seed * 3.)) * smoothstep(.40, .66, n1) * (1. - .6 * w_); /* weather */ }
      // the plain comes up as far as the knees, and the hands are never clean
      if(h.y < -.2){ float low = smoothstep(.72, .10, b.y + .10 * n1), gr = smoothstep(.38, .72, fbm3(b * vec3(19., 11., 19.) + seed * 4.)); c = mix(c, vec3(.30, .235, .165) * (.8 + .4 * n2), low * gr * .62); c = mix(c, c * vec3(.62, .55, .48), .35 * smoothstep(.50, .74, fbm3(b * 23. + seed)) * smoothstep(.30, .62, abs(b.x))); }
      // freckles and sun
      c *= 1. - .13 * smoothstep(.66, .86, vnoise3(b * 340. + seed)) * smoothstep(.45, .7, n1) * near;
      float ag = l7.z; vec2 yr = vec2(0.); if(ag > .02 && fp < .0035 && vI.z != 9 && h.y > -.17){ yr = years(ax, h, seed, ag); float k = .62 * ag * smoothstep(.0035, .0012, fp); s.N = bump(s.N, vP, (yr.y * .0016 - yr.x * .0021) * k, 1.); s.ao *= 1.; furrow += yr.x * .9 * k; c *= 1. - vec3(.15, .18, .19) * min(1., yr.x) * k; }
      if(ag > .3 && h.y > -.3){ float sp = smoothstep(.68, .84, vnoise3(b * 118. + seed * 5.)) * smoothstep(.45, .7, n1); c = mix(c, c * vec3(.72, .62, .54), sp * (ag - .3) * near * .55); c = mix(c, vec3(dot(c, vec3(.4, .4, .2))) * vec3(1.13, .97, .84), .26 * ag); }
      c = mix(c, c * mix(vec3(.98, .60, .55), vec3(.94, .76, .70), ag) * .86, vPb.x * .62 * (1. - .45 * ag)); // lips
      c = mix(c, c * vec3(.86, .70, .66), vPb.y * .34);
      c = mix(c, c * 1.25 + .05, vPb.z);
      c = mix(c, vec3(.10, .018, .014), vPb.w);
      vec3 hc = l2.rgb; float hs = vnoise3(b * vec3(900., 260., 900.)), edge = (vnoise3(b * vec3(260., 90., 260.)) - .5) * .30 + (vnoise3(b * 90. + seed) - .5) * .16, w1_ = step(3.5, float(vI.z)), fine_ = (vnoise3(b * vec3(1300., 240., 1300.) + seed) - .5) * .42 + (vnoise3(b * 70. + seed) - .5) * .10, stub = max(mix(smoothstep(.10, .84, vPa.y + (vnoise3(b * vec3(1100., 200., 1100.) + seed) - .5) * .5 + edge * .45) * .90, smoothstep(.22, .86, vPa.y + fine_) * .80, w1_), sat(smoothstep(.0, .60, vPa.z + edge * 1.2) * l2.a * 1.7) * .80);
      c = mix(c, mix(c * .62, hc, .45), smoothstep(.0, .5, vPa.y) * .55); /* the skin goes dark before the hair begins: there are roots in it */
      c = mix(c, hc * mix(.35 + .7 * hs, .62 + .5 * hs, w1_) * (1. + .5 * sat(dot(hc, vec3(.3, .55, .15)) * 2.6)), sat(stub * (.55 + .7 * hs))); // eyebrows: thick and level on a man, narrow and arched on a woman, hairs lying outward
      float fem = step(3.5, float(vI.z)), bt = sat((ax - .008) / .050), bd = (vPa.w - .5) * .036 - fem * (.0012 * (1. - bt) + .0010 * sin(bt * 2.2) - .0010 * bt * bt * bt - .0014) /* the inner end is lifted: a brow that comes down there is a scowl */, bh = vnoise3(vec3(ax * 520. - h.y * 900., ax * 160. + h.y * 1500., seed)) * .6 + vnoise3(vec3(ax * 1100. - h.y * 1700., h.y * 900., seed + 4.)) * .4;
      float hw = mix(mix(.0050, .0062, fract(seed * .37)), mix(.0036, .0050, fract(seed * .37)), fem) * mix(1., .34, bt * bt) * smoothstep(-.05, .16, bt), bw = step(.02, vPa.w) * step(-.05, h.z) * smoothstep(.062, .050, ax) * smoothstep(.004, .010, ax) * smoothstep(1.15, .45, abs(bd + (bh - .5) * .0016) / max(hw, .0004)); c = mix(c, hc * vec3(.62, .58, .55) * (.45 + .7 * bh), bw * mix(.80, .55 + .45 * smoothstep(.25, .55, bh), near) * mix(.92, .84, fem));
      { float dl = length(vec3(ax - e.x, h.y, h.z)) - e.w, lash = vPb.y * smoothstep(.0030, .0009, dl), up = smoothstep(-.004, .002, h.y); c = mix(c, vec3(.022, .015, .012), lash * mix(.50 * up, max(.92 * up, .55), fem)); if(fem > .5){ c = mix(c, c * vec3(.98, .58, .58), vPb.x * .42); c = mix(c, c * vec3(1.06, .80, .77), (.26 + .20 * fract(seed * 2.3)) * exp(-dot(vec3(ax, h.y, h.z) - vec3(.044, -.036, -.006), vec3(ax, h.y, h.z) - vec3(.044, -.036, -.006)) / .00058)); /* a fold over the lid, and a little depth beside the nose and under the lip */ float fold = smoothstep(.0016, .0004, abs(dl - .0030)) * up * step(abs(ax - e.x), e.w * .95); c *= 1. - .22 * fold * near; c *= 1. - .10 * exp(-dot(vec2(ax - .017, h.y + .040), vec2(ax - .017, h.y + .040)) / .00006) - .12 * exp(-(pow(h.x / .013, 2.) + pow((h.y + .083) / .004, 2.))); } } // lashes; and the women of Troy line their eyes
      s.albedo = c; s.sss = 1. - .7 * stub; s.f0 = .028; s.ao = pow(sat(vPa.x * 1.08), .75) * (1. - .22 * furrow);
      float sweat = l1.a; s.rough = .56 - .10 * n2 - .19 * vPb.x - .16 * vPb.z; s.rough = mix(s.rough, .33 + .14 * n2, sweat * smoothstep(.42, .70, n1 + .2 * n2)); s.rough = mix(s.rough, .30, vPb.w); { float tz = exp(-pow(h.x / .026, 2.)) * smoothstep(-.075, -.03, h.y) * step(-.02, h.z) + .6 * smoothstep(.03, .06, h.y) * step(-.03, h.z); s.rough -= .11 * sat(tz) * (.6 + .8 * n2); } // brow and nose shine
      float pores = vnoise3(b * 1050.) * .45 + vnoise3(b * 560.) * .35 + vnoise3(b * 260.) * .20, pit = smoothstep(.52, .26, pores); s.rough = clamp(s.rough + (n2 - .5) * .22 + .10 * pit * near - .04, .26, .80); /* pores are a matter of shine, never of colour: painted dark they are a disease */ s.N = bump(s.N, vP, pores * .00042 * near + n2 * .0012 + bw * bh * .0011 * near, 1.);
    }
  #endif

  // ---- what the war has done ----
  float wet = 0., nigh = 0.; int nw = int(l7.x + .5);
  #ifndef BANK
  for(int i = 0; i < nw; i++){
    vec4 a = lk(8 + i * 2), b = lk(9 + i * 2); int k = int(floor(b.w)); float age = fract(b.w); vec3 ab = b.xyz - a.xyz, ap = vB - a.xyz; float t = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-6), 0., 1.);
    vec3 q = ap - ab * t; float wob = (vnoise3(vB * 160. + float(i) * 9.) - .5) * .35 + 1., d = length(q) * wob, w = a.w * (k == 0 ? sqrt(max(1. - pow(abs(t * 2. - 1.), 3.), .02)) : 1.);
    if(k < 2) nigh = max(nigh, exp(-dot(q, q) * 26.) * min(1., a.w * 110.));
    if(d < w * 3.2 + .02){
      if(hard > .5){ float g = smoothstep(w * .55 + .0008, w * .25, d); s.albedo = mix(s.albedo, vec3(.92, .66, .36), g * .8); s.rough = mix(s.rough, .28, g); s.metal = mix(s.metal, 1., g); s.N = bump(s.N, vP, -smoothstep(w * 1.6 + .001, 0., d) * .0022, 1.); }
      else {
        float open = smoothstep(w, w * .55, d), rim = smoothstep(w * 2.1 + .003, w * .9, d); vec3 fl = mix(vec3(.20, .008, .007), vec3(.42, .045, .03), vnoise3(vB * 260.));
        s.albedo = mix(s.albedo, s.albedo * vec3(.72, .22, .18), rim * .8); s.albedo = mix(s.albedo, fl, open); s.rough = mix(s.rough, .20, open); s.sss = mix(s.sss, .2, open);
        s.N = bump(s.N, vP, smoothstep(w * 1.25, w * .1, d) * -.006 + rim * .0015, 1.); wet = max(wet, rim * .9);
      }
    }
    // it runs down
    vec3 dn = vB - mix(a.xyz, b.xyz, t); float drop = -dn.y; if(k < 2 && drop > 0.){ float col = vnoise(vec2(dot(vB.xz, vec2(1., .7)) * 95. + float(i) * 5., 1.)); float len = (.05 + .34 * col * col) * min(1., age * 3. + .15) * (6. * a.w + .4); float side = length(vec2(dot(dn, normalize(vec3(ab.xz * 1., 1e-4).xzy)), 0.)); float lat = length(dn.xz) ; float run = smoothstep(.52, .70, col) * smoothstep(len, len * .7, drop) * smoothstep(.05 + drop * .35, .02, lat); wet = max(wet, run * .95); }
  }
  #endif
  float bl = l5.x;
  if(bl > .01){ // spray: drops of two sizes, thick about the wound, scattered elsewhere; cloth drinks it
    float dens = bl * (.10 + 1.5 * nigh), sm = vnoise3(vB * 13. + seed); dens *= .35 + 1.3 * sm;
    for(int i = 0; i < 2; i++){ vec3 g = vB * (i == 0 ? vec3(46., 30., 46.) : vec3(120., 84., 120.)) + seed * (1. + float(i)); vec3 c = floor(g), f = fract(g) - .5; float h = hash13(c), r = .05 + .30 * pow(hash13(c + 7.7), 2.); f -= (vec3(hash13(c + 3.1), hash13(c + 5.3), hash13(c + 9.7)) - .5) * (.9 - 2. * r); if(h < dens * (i == 0 ? .8 : 1.3)) wet = max(wet, smoothstep(r, r * .7, length(f))); }
    float soak = smoothstep(.70 - bl * .55, .86 - bl * .45, fbm3(vB * vec3(7., 4.2, 7.) + seed * 3.) + .10 * vnoise3(vB * vec3(60., 22., 60.))); // soaked where it was hit, and run downwards
    if(hard < .5) wet = max(wet * (living ? 1. : .72), soak * (living ? .80 : .92)); { vec3 g = vB * vec3(70., 5., 70.) + seed; float run = smoothstep(.80 - bl * .22, .90 - bl * .2, vnoise3(g) * .75 + .35 * vnoise3(vB * vec3(150., 14., 150.))) * smoothstep(.25, .6, vnoise3(vB * 5. + seed)); wet = max(wet, run * .85 * smoothstep(.08, .35, bl)); }
    wet = max(wet, smoothstep(.62, .78, nigh * bl * 1.25 + (vnoise3(vB * 60. + seed) - .5) * .5 + (vnoise3(vB * 19.) - .5) * .4) * (hard > .5 ? .55 : 1.));
  }
  if(wet > 0.){ vec3 bc = mix(vec3(.17, .006, .005), vec3(.055, .008, .006), fbm3(vB * 30.)); s.albedo = mix(s.albedo, bc, wet * .93); s.metal *= 1. - wet; s.rough = mix(s.rough, .22 + .30 * fract(l7.y), wet); s.f0 = mix(s.f0, .04, wet); s.sss *= 1. - wet; s.sheen *= 1. - wet; }
  float dirt = l5.y; if(dirt > 0.){ float up = smoothstep(.95, .0, vB.y) * .8 + .30; float dn = smoothstep(.62 - dirt * .45, .95 - dirt * .3, fbm3(vB * 9. + seed) * .7 + up * dirt * .75); vec3 dc = uDust * (.75 + .5 * fbm3(vB * 40.)); s.albedo = mix(s.albedo, dc, dn * .72); s.metal *= 1. - dn * .8; s.rough = mix(s.rough, .95, dn * .8); s.sss *= 1. - dn * .6; }
  if(l6.y > 0.){ float ch = smoothstep(.75, .35, fbm3(vB * 11. + 3.) + .5 - l6.y); s.albedo = mix(s.albedo, vec3(.012, .010, .009), ch); s.rough = mix(s.rough, .85, ch); s.metal *= 1. - ch; s.sss *= 1. - ch; float em = smoothstep(.62, .75, fbm3(vB * 60. + uTime * .15)) * l6.z; s.emissive += vec3(6., 1.3, .15) * em * ch; }
  if(uWet > 0.){ float drink = hard < .5 && !living ? 1. : 0.; s.rough = mix(s.rough, mix(.22, .46, drink), uWet * .8); s.albedo *= 1. - mix(.18, .52, drink) * uWet * (1. - s.metal); s.sheen *= 1. - uWet * drink; s.f0 = max(s.f0, .035 * uWet); } /* skin and bronze run with water, cloth drinks it and goes dark */
  if(uHeat > 0.) s.emissive += vec3(4., .6, .05) * uHeat * smoothstep(.1, .5, vPa.y);
  float sh = shadowAt(softly ? vP + uSunDir * .050 + normalize(vN) * .028 : vP, normalize(vN)); /* hair does not lie in the shadow of its own strands */
  vec3 col = shade(s, sh) + kindly(s);
  if(gStrand.w > 0.) col += strands(gStrand.xyz, normalize(vN), V, s.albedo, (gStrand.w - .75) * .5, sh, vP) * s.ao * (1. - wet);
  if(uBold > 0. && l6.w > 0.){ vec3 c = abs(l6.w - uBold) < .5 ? vec3(.10, .42, 1.) : vec3(1., .16, .04); float lum = dot(col, vec3(.3, .55, .15)), rim = pow(1. - sat(dot(normalize(vN), V)), 2.); col = mix(col, c * (lum * 1.6 + .10 * max(uSH[0].g, .05)), .62) + c * rim * max(uSH[0].g, .08) * .9; }
  { /* near by, every man has an edge of his own light whatever the weather: warm if he came in the ships, cool if he was born here */ float d = distance(uCam, vP), by = (1. - smoothstep(9., 17., d)) * smoothstep(1.2, 2.6, d); if(by > 0. && l6.w > 0.) col += (l6.w < 1.5 ? vec3(1.12, .92, .70) : vec3(.74, .94, 1.22)) * pow(1. - sat(dot(normalize(vN), V)), 3.) * (.35 + .65 * sat(vN.y * .6 + .5)) * max(uSH[0].g, .035) * .20 * by * s.ao; }
  if(living){ float back = pow(sat(dot(-V, uSunDir)), 3.) * pow(1. - sat(dot(s.N, V)), 5.); col += uSunCol * sh * back * s.albedo * vec3(1.25, .8, .6) * .22; }
  col = applyFog(col, vP);
  o = vec4(col, uMaskOut);
}`;

/** Hair and beards: shells of skin lifted along the normal, thinning to strands. */
const VERT_HAIR = /* glsl */ `
in uvec4 ident; in vec4 paintA; in float aShell, aVid; out float vShell; uniform vec4 uHairK; // length, curl, droop, 0
void main(){
  int id = int(aVid + .5); vec4 l0 = L(0), l2 = L(2); int bd = int(l0.x + .5), mask = int(l0.w + .5), pr = int(aI.x + .5);
  if((mask >> 2 & 1) == 0){ gl_Position = GONE; return; }
  vec4 t = body(bd, id); vec3 p = t.xyz, n = unpackN(t.w); vec4 f = body(int(uL.z) + int(l0.y + .5), id); if(f.w > 0.){ p += f.xyz; n = unpackN(f.w); }
  vec4 ex = pose(84, pr); p += body(int(uL.w), id).xyz * ex.z + body(int(uL.w) + 1, id).xyz * ex.w + body(int(uL.w) + 2, id).xyz * pose(85, pr).w;
  float len = mix(uHairK.x * paintA.y, l2.a * .030 * paintA.z, step(paintA.y, paintA.z));
  vB = p; vShell = aShell; p += n * len * aShell; p.y -= len * aShell * aShell * uHairK.z;
  bones(skinIndex, skinWeight); vec3 w = toWorld(skinM * vec4(p, 1.), l0.z); vP = w; vN = dirWorld(mat3(skinM) * n); vPa = paintA; vPb = vec4(len); vUv = vec2(0); vI = ivec4(int(aI.w + .5), 0, bd, pr); MOVED(p) project(w);
}`;
const FRAG_HAIR = /* glsl */ `
flat in ivec4 vI; in vec3 vP, vN, vB; in vec4 vPa, vPb; in vec2 vUv; in float vShell; layout(location = 0) out vec4 o; uniform highp sampler2D uLook; uniform vec4 uHairK; uniform float uMaskOut;
${GLSL_LIGHT}${GLSL_STRANDS}
vec2 cell3(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9., id = 0.; for(int z = -1; z <= 1; z++) for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec3 g = vec3(x, y, z), h = vec3(hash13(i + g), hash13(i + g + 17.), hash13(i + g + 31.)); vec3 r = g + h - f; float d = dot(r, r); if(d < d1){ d1 = d; id = h.x; } } return vec2(sqrt(d1), id); }
void main(){
  float fray = (vnoise3(vB * vec3(260., 90., 260.)) - .5) * .34 + (vnoise3(vB * 90. + texelFetch(uLook, ivec2(5, vI.x), 0).w * 57.) - .5) * .18, fw_ = step(3.5, float(vI.z)), fine_ = (vnoise3(vB * vec3(950., 160., 950.)) - .5) * .46 + (vnoise3(vB * vec3(2100., 260., 2100.)) - .5) * .30 + fray * .22, m = max(smoothstep(.16, .96, vPa.y + mix(fine_ /* hair by hair along the brow: in tufts four millimetres wide it was a row of teeth */, (vnoise3(vB * vec3(1300., 240., 1300.)) - .5) * .50 - .06, fw_)), smoothstep(.04, .95, vPa.z + fray * 1.15 - .34 * (1. - texelFetch(uLook, ivec2(2, vI.x), 0).a) * step(vPa.y, vPa.z) * (.35 + vShell)) ); /* a beard that's been cut with a knife is thin on the cheek and short everywhere; it thins out over the cheek; it doesn't stop at a line */ vec4 l2 = texelFetch(uLook, ivec2(2, vI.x), 0); if(vPa.z >= vPa.y && l2.a < .02) discard;
  float c1 = uHairK.y; vec3 q = vB + c1 * .010 * vShell * vec3(sin(vB.y * 160. + vB.z * 60.), sin(vB.x * 170. + vB.y * 40.), sin(vB.z * 150. + vB.x * 80.));
  float fpx = length(fwidth(vB)); q.y += vShell * vPb.x * .85; /* hairs lean down as they grow */ vec3 KH = mix(vec3(640., 120., 640.), vec3(340., 125., 340.), step(.0011, fpx + .0005 * hash13(vB * 900.))); /* finer when looked at closely */ vec2 c = cell3(q * KH); float pale = sat(dot(l2.rgb, vec3(.3, .55, .15)) * 2.6); float cl = vPa.y >= vPa.z ? vnoise3(q * 75.) : mix(.5, vnoise3(q * vec3(150., 38., 150.)), .75); /* a beard parts into strands, not into lumps */ if(vPa.y >= vPa.z) m = sat(m - uHairK.w * smoothstep(1.62, 1.68, vB.y)); float dens = smoothstep(.10, .45, m); if(uHairK.w > 0. && dens < .12 + .3 * c.y) discard;
  float r = mix(.92, .20, pow(vShell, .8)) * dens * (.65 + .7 * cl) + (vShell < .02 ? 1. : 0.) * step(.22 + .62 * c.y, m); /* hair by hair, so that the edge is hairs too */
  // the scalp is combed: strands run out from a whorl at the back of the crown, and lie along the head as the locks do
  bool scalp = vPa.y >= vPa.z && vB.y > 1.60; float comb = 0.;
  if(scalp){ vec3 d = normalize(vB - vec3(0., 1.69, .045)), pole = vec3(.10, .85, -.52); float ca = dot(d, pole), az = atan(d.x * .85 - d.y * .10, dot(d, vec3(0., .52, .85))), la = acos(clamp(ca, -1., 1.)); az += .12 * (vnoise3(d * 9.) - .5);
    float near_ = smoothstep(.0009, .0003, length(fwidth(vB))); comb = vnoise(vec2(az * 74., la * 6.)) * .17 + vnoise(vec2(az * 190., la * 9.)) * .36 + mix(.5, vnoise(vec2(az * 520., la * 11.)), near_) * .47; r = c.x + (comb - vShell * .62 - (1. - dens) * .7) ; }
  if(c.x > r) discard;
  vec3 N = normalize(vN), V = normalize(uCam - vP); Surf s = newSurf(vP, normalize(N + (vec3(hash13(floor(q * KH)), c.y, hash13(floor(q * KH) + 5.)) - .5) * (scalp ? .14 : mix(.40, .16, pale))), V);
  vec3 hc = mix(vec3(dot(l2.rgb, vec3(.3, .55, .15))), l2.rgb, .84); if(scalp) hc *= mix(mix(.52, .74, vShell) * (.55 + .9 * comb), mix(.60, .82, vShell) * (.7 + .5 * comb), pale); c.y = scalp ? .6 : c.y;
  s.albedo = hc * mix(.62 + .62 * c.y, .92 + .10 * c.y, pale) * (.72 + .5 * vnoise3(vB * vec3(150., 40., 150.))) * mix(mix(.45, .72, pale), 1.25, vShell); s.rough = .52; s.f0 = .045; s.ao = mix(mix(.30, .72, pale), 1., vShell); s.sheen = mix(.6, .15, pale);
  vec3 T = normalize(N + vec3(0, -.6, 0)), H = normalize(uSunDir + V); float th = dot(T, H); float sh = shadowAt(vP, N); s.emissive = strands(scalp ? normalize(cross(N, cross(normalize(vec3(.10, .85, -.52)), N)) + 1e-4) : T, N, V, s.albedo, ((scalp ? comb : c.y) - .5) * .28, sh, vP) * (scalp ? .30 : .8) * vShell; if(scalp){ s.f0 = .004; s.rough = .66; s.sheen *= .4 * sat(dot(l2.rgb, vec3(.33)) * 5.); }
  float bl = texelFetch(uLook, ivec2(5, vI.x), 0).x; if(bl > 0.){ float k = smoothstep(.80 - bl * .5, .86 - bl * .5, fbm3(vB * 24.)); s.albedo = mix(s.albedo, vec3(.09, .005, .004), k); s.rough = mix(s.rough, .3, k); }
  o = vec4(applyFog(shade(s, sh) + kindly(s), vP), uMaskOut);
}`;

const FRAG_SHADOW = 'layout(location = 0) out vec4 o; void main(){ o = vec4(1.); }';

export type Part = 'body' | 'gear' | 'hair' | 'loose';
export class CharMaterials {
  readonly u: Uniforms;
  private cache = new Map<string, THREE.RawShaderMaterial>();
  constructor(b: BodyGPU, pose: THREE.Texture, was: THREE.Texture, bank: THREE.Texture | null, look: THREE.Texture, emblem: THREE.Texture, cloth: THREE.Texture) {
    this.u = {
      uBody: { value: b.tex }, uFit: { value: b.field }, uFitN: { value: new THREE.Vector3(FN[0], FN[1], FN[2] * b.asset.bodies.length) }, uPose: { value: pose }, uPoseWas: { value: was }, uLook: { value: look }, uJoints: b.uJoints, uEmblem: { value: emblem }, uCloth: { value: cloth }, uDust: { value: new THREE.Vector3(0.36, 0.28, 0.18) },
      uL: { value: new THREE.Vector4(b.L.body, b.L.delta, b.L.face, b.L.expr) }, uGripL: { value: b.L.grip }, uMaskOut: { value: 1 }, uHeat: { value: 0 },
    };
    this.bank = { uPose: { value: bank } };
  }
  private bank: Uniforms;
  setBank(t: THREE.Texture) { this.bank.uPose.value = t; }
  get(part: Part, o: { bank?: boolean; shadow?: boolean; pivot?: THREE.Vector3; hair?: THREE.Vector4; double?: boolean } = {}): THREE.RawShaderMaterial {
    const key = [part, o.bank ? 'b' : 'l', o.shadow ? 's' : 'c', o.double ? 'd' : '', o.pivot ? o.pivot.toArray().join() : '', o.hair ? o.hair.toArray().join() : ''].join('|');
    let m = this.cache.get(key);
    if (m) return m;
    const defines: Record<string, number> = {};
    if (part === 'gear' || part === 'loose') defines.GEAR = 1; if (part === 'loose' && !o.shadow) defines.VEILED = 1;
    if (o.bank) { defines.BANK = 1; defines.SHADOW_CHEAP = 1; }
    if (GB.on && !o.bank && !o.shadow ) defines.MV = 1;
    const uniforms = { ...lit(this.u), ...(o.bank ? this.bank : {}), uPivot: { value: o.pivot ?? new THREE.Vector3() }, uHairK: { value: o.hair ?? new THREE.Vector4() } };
    const vertex = part === 'loose' ? VERT_LOOSE : VERT_HEAD + (part === 'body' ? VERT_BODY : part === 'gear' ? VERT_GEAR : VERT_HAIR);
    m = material({ name: `char-${key}`, vertex, fragment: o.shadow ? FRAG_SHADOW : part === 'hair' ? FRAG_HAIR : FRAG_CHAR, uniforms, defines, side: o.shadow || o.double || part !== 'body' ? THREE.DoubleSide : THREE.FrontSide });
    this.cache.set(key, m);
    return m;
  }
}
export { LOOK_W, MAX_WOUNDS };
