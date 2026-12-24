// Clay: the shape of a jar, the picture that runs round it, and the light on its glaze.
import * as THREE from 'three';
import { lerp, Rng } from '../core/math.ts';
import type { Scene } from '../game/painter.ts';
import type { RunRecord } from '../game/deeds.ts';
import { GLSL_LIGHT, lit, material } from '../render/globals.ts';
import { INK, warrior } from './figures.ts';
import { paint } from './glyph.ts';

const CLAY = '#c96f3a', GLAZE = '#17110e', WINE = '#6e1c12', BONE = '#e6d6b8';
export const STRIP_W = 1800, STRIP_H = 300;
type C2 = CanvasRenderingContext2D;
/** The picture itself: what was seen, men marching where nothing was, and names beside the heads. */
export function frieze(rec: RunRecord, scenes: Scene[]): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = STRIP_W; cv.height = STRIP_H; const c = cv.getContext('2d')!, r = new Rng(rec.seed + rec.kills * 7), n = 5, w = STRIP_W / n, cell = STRIP_H * 4 / 3; c.fillStyle = CLAY; c.fillRect(0, 0, STRIP_W, STRIP_H); const best = [...scenes].sort((a, b) => b.worth - a.worth).slice(0, n).sort((a, b) => a.at - b.at);
  for (let i = 0; i < n; i++) { const s = best[i], x = i * w; if (s) { for (const o of [-STRIP_W, 0, STRIP_W]) c.drawImage(s.art, x + (w - cell) / 2 + o, 6, cell, STRIP_H - 6); const X = (f: number) => x + (w - cell) / 2 + f * cell; name(c, s.you, X(s.xa) - 74, 26, false); name(c, s.foe, X(s.xb) + 20, 44, true); } else { const k = 3; for (let j = 0; j < k; j++) { c.save(); c.translate(x + 6 + j * (w / k), 42); c.scale(2.08, 2.08); const l = r.chance(0.5); warrior(c, { hurt: [], shield: r.chance(0.8), weapon: l ? 'spear' : r.pick(['sword', 'spear', 'two']), helmet: r.chance(0.85), body: GLAZE, line: CLAY, stride: r.range(0, 6) }); c.restore(); } } }
  // things in the empty places: a bird of omen, rosettes
  for (let i = 0; i < n; i++) { const x = i * w; bird(c, x + 8, 40 + r.range(0, 20), 0.8 + r.next() * 0.3); } c.fillStyle = GLAZE; c.fillRect(0, STRIP_H - 5, STRIP_W, 5); return cv;
}
function name(c: C2, t: string, x: number, y: number, back: boolean) { c.save(); if (back) { c.translate(x + 60, y); c.scale(-1, 1); paint(c, t, 0, 0, { size: 15, fill: WINE, w: 0.15, max: 96, hand: 0.8 }); } else paint(c, t, x, y, { size: 15, fill: WINE, w: 0.15, max: 96, hand: 0.8 }); c.restore(); }
function bird(c: C2, x: number, y: number, k: number) { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = GLAZE; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(10, 8, 17, 12); c.lineTo(28, 0); c.quadraticCurveTo(28, 12, 24, 16); c.quadraticCurveTo(34, 16, 38, 21); c.lineTo(31, 21); c.quadraticCurveTo(22, 26, 14, 21); c.lineTo(3, 24); c.closePath(); c.fill(); c.restore(); }

// ---- profile, foot to lip: radius, height, in metres at scale 1; v is where along the picture it falls
interface Shape { p: [number, number][]; /** body picture between these heights */ lo: number; hi: number; handles: 'neck' | 'shoulder' | 'none' }
const SHAPES: Shape[] = [
  { p: [[0, 0], [0.052, 0], [0.056, 0.012], [0.05, 0.022], [0.026, 0.034], [0.04, 0.05], [0.074, 0.085], [0.086, 0.14], [0.087, 0.27], [0.083, 0.315], [0.058, 0.335], [0.024, 0.35], [0.021, 0.40], [0.024, 0.418], [0.044, 0.436], [0.047, 0.462], [0.036, 0.464], [0.02, 0.44]], lo: 0.12, hi: 0.285, handles: 'none' },
  { p: [[0, 0], [0.074, 0], [0.079, 0.014], [0.07, 0.028], [0.044, 0.044], [0.062, 0.08], [0.112, 0.16], [0.150, 0.25], [0.163, 0.33], [0.156, 0.40], [0.126, 0.45], [0.084, 0.474], [0.068, 0.50], [0.065, 0.56], [0.074, 0.59], [0.096, 0.605], [0.099, 0.63], [0.084, 0.634], [0.06, 0.60]], lo: 0.215, hi: 0.405, handles: 'neck' },
  { p: [[0, 0], [0.098, 0], [0.104, 0.02], [0.09, 0.036], [0.066, 0.055], [0.09, 0.10], [0.152, 0.17], [0.196, 0.27], [0.206, 0.38], [0.202, 0.44], [0.19, 0.485], [0.182, 0.50], [0.180, 0.60], [0.192, 0.635], [0.216, 0.65], [0.218, 0.672], [0.198, 0.674], [0.176, 0.63]], lo: 0.225, hi: 0.45, handles: 'shoulder' },
];
const TW = 2048, TH = 1024;
/** Paints the whole skin of a jar round its strip. */
function skin(s: Shape, strip: CanvasImageSource, sw: number, sh: number, rec: RunRecord): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d')!, H = s.p.reduce((m, q) => Math.max(m, q[1]), 0), Y = (h: number) => TH - (h / H) * TH, r = new Rng(rec.seed + 5); c.fillStyle = GLAZE; c.fillRect(0, 0, TW, TH); const y1 = Y(s.hi), y0 = Y(s.lo), key = 34;
  c.fillStyle = CLAY; c.fillRect(0, y1 - key - 14, TW, y0 - y1 + key * 2 + 28); c.drawImage(strip, 0, 0, sw, sh, 0, y1, TW, y0 - y1);
  // keys above, a row of drops below
  const band = (y: number) => { c.fillStyle = GLAZE; c.fillRect(0, y, TW, 4); c.fillRect(0, y + key, TW, 4); const n = 44, w = TW / n, u = (key - 8) / 6; c.strokeStyle = GLAZE; c.lineWidth = u * 0.95; c.lineCap = 'butt'; c.beginPath(); for (let i = 0; i < n; i++) { const x = i * w, q = (a: number, b: number): [number, number] => [x + (a / 8) * w, y + 7 + b * u]; c.moveTo(...q(0, 6)); c.lineTo(...q(0, 0)); c.lineTo(...q(6, 0)); c.lineTo(...q(6, 4)); c.lineTo(...q(3, 4)); c.lineTo(...q(3, 2.2)); c.moveTo(...q(0, 6)); c.lineTo(...q(8, 6)); } c.stroke(); }; band(y1 - key - 8); band(y0 + 4);
  // tongues on the shoulder, black and wine by turns, down from the neck
  const t1 = y1 - key - 22, t0 = Math.max(40, t1 - 62); c.fillStyle = CLAY; c.fillRect(0, t0, TW, t1 - t0); for (let i = 0; i < 88; i++) { c.fillStyle = i % 2 ? WINE : GLAZE; const x = (i / 88) * TW; c.beginPath(); c.moveTo(x + 2, t0); c.lineTo(x + 19, t0); c.lineTo(x + 19, t1 - 16); c.arc(x + 10.5, t1 - 14, 8.5, 0, Math.PI); c.lineTo(x + 2, t0); c.fill(); }
  // rays from the foot
  const f0 = Y(s.p[5][1]), f1 = y0 + key + 14; if (f0 - f1 > 30) { c.fillStyle = CLAY; c.fillRect(0, f1 + 6, TW, f0 - f1 - 6); c.fillStyle = GLAZE; for (let i = 0; i < 36; i++) { const x = (i / 36) * TW; c.beginPath(); c.moveTo(x + 4, f0); c.lineTo(x + TW / 72, f1 + 12); c.lineTo(x + TW / 36 - 4, f0); c.fill(); } }
  // the neck: the name of whoever it is about, all the way round
  if (s.handles !== 'none') { const n0 = Y(s.p[s.handles === 'neck' ? 12 : 11][1]), n1 = Y(s.p[s.handles === 'neck' ? 14 : 13][1]); c.fillStyle = CLAY; c.fillRect(0, n1 + 6, TW, n0 - n1 - 10); const who = rec.lives.at(-1)!, text = `${who.name} ${who.daughter ? 'daughter' : 'son'} of ${who.parent}`; for (const x of [TW * 0.25, TW * 0.75]) paint(c, text, x, n1 + (n0 - n1) * 0.28, { size: (n0 - n1) * 0.44, fill: GLAZE, align: 0.5, max: TW * 0.42, w: 0.13, dots: true }); }
  // the kiln was not perfect
  c.globalAlpha = 0.05; for (let i = 0; i < 260; i++) { c.fillStyle = r.chance(0.5) ? '#000' : BONE; const q = r.range(6, 80); c.beginPath(); c.ellipse(r.range(0, TW), r.range(0, TH), q * 2, q * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1; return cv;
}
const VERT = /* glsl */ `in vec3 position, normal; in vec2 uv; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; out vec3 vP, vN; out vec2 vUv; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */ `in vec3 vP, vN; in vec2 vUv; layout(location=0) out vec4 o; uniform sampler2D uT; uniform float uShow;
${GLSL_LIGHT}
void main(){ vec3 V = normalize(uCam - vP), N = normalize(vN); if(dot(N, V) < 0.) N = -N; Surf s = newSurf(vP, N, V); vec3 t = texture(uT, vUv).rgb; t *= t; vec3 bare = vec3(.55, .16, .05); float n = vnoise(vUv * vec2(90., 60.)), k = smoothstep(uShow - .04, uShow, fract(vUv.x) + n * .02); if(uShow < 1.) t = mix(t, bare * .8, k);
  float dark = 1. - smoothstep(.02, .14, max(t.r, max(t.g, t.b))); float hair = smoothstep(.03, .0, abs(vnoise(vUv * vec2(70., 44.)) - .5)) * .12; s.albedo = t * (.9 + .2 * n) * (1. - hair); s.rough = mix(.62, .24, dark) + .10 * vnoise(vUv * vec2(40., 24.)); s.f0 = mix(.04, .055, dark); s.N = normalize(N + (vec3(vnoise(vP.xz * 70.), vnoise(vP.xy * 60.), vnoise(vP.zy * 65.)) - .5) * .035); s.ao = .85; o = vec4(applyFog(shade(s, shadowAt(vP, N)), vP), 0.); }`;
const CAST = /* glsl */ `layout(location=0) out vec4 o; void main(){ o = vec4(1); }`;
export class Jar3 {
  readonly group = new THREE.Group(); readonly casters: THREE.Mesh[] = []; readonly u = { uT: { value: null as THREE.Texture | null }, uShow: { value: 1 } }; readonly tall: number; readonly kind: number;
  constructor(rec: RunRecord, strip: CanvasImageSource, sw: number, sh: number, grand: number, aniso = 8) {
    this.kind = grand > 0.55 ? 2 : grand > 0.1 ? 1 : 0; const s = SHAPES[this.kind]; this.tall = s.p.reduce((m, q) => Math.max(m, q[1]), 0); const t = new THREE.CanvasTexture(skin(s, strip, sw, sh, rec)); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.u.uT.value = t; const m = material({ vertex: VERT, fragment: FRAG, uniforms: lit(this.u as never), side: THREE.DoubleSide, name: 'jar' }), cm = material({ vertex: VERT, fragment: CAST, uniforms: lit(), side: THREE.DoubleSide, polygonOffset: 2, name: 'jar-shadow' }); const H = this.tall;
    const curve = new THREE.CatmullRomCurve3(s.p.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), pts = curve.getPoints(110).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), g = new THREE.LatheGeometry(pts, 96), uv = g.getAttribute('uv'), pos = g.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setY(i, Math.min(0.999, Math.max(0.001, pos.getY(i) / H))); const parts: THREE.BufferGeometry[] = [g];
    if (s.handles !== 'none') for (const q of [0, 1]) { const neck = s.handles === 'neck', a: [number, number][] = neck ? [[0.06, 0.575], [0.118, 0.585], [0.142, 0.53], [0.128, 0.465], [0.112, 0.446]] : [[0.196, 0.40], [0.262, 0.44], [0.268, 0.54], [0.232, 0.60], [0.186, 0.615]], h = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map(([x, y]) => new THREE.Vector3(q ? -x : x, y, 0))), 24, neck ? 0.0115 : 0.016, 10); const hu = h.getAttribute('uv'); for (let i = 0; i < hu.count; i++) hu.setXY(i, 0.5, 0.004); parts.push(h); }
    for (const q of parts) { const b = new THREE.Mesh(q, m), k = new THREE.Mesh(q, cm); k.matrixAutoUpdate = false; this.group.add(b); this.casters.push(k); }
  }
  sync() { this.group.updateMatrixWorld(true); this.casters.forEach((k, i) => { k.matrix.copy(this.group.children[i].matrixWorld); k.matrixWorld.copy(k.matrix); }); }
  dispose() { this.group.removeFromParent(); this.u.uT.value?.dispose(); for (const m of this.casters) { m.removeFromParent(); m.geometry.dispose(); } }
}
void INK; void lerp;
