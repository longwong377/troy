import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { fetchBuffer, parseBody, parseMotion } from '../core/assets.ts';
import { BodyGPU, POSE_W } from '../character/bodygpu.ts';
import { Cast, newLook, writeLook, type Look } from '../character/cast.ts';
import { fk, NB, Pose, skin, toWorld, B } from '../character/skeleton.ts';
import { lit, material, GLSL_LIGHT } from '../render/globals.ts';

export function ground(lab: Lab) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), material({
    uniforms: lit(), vertex: `in vec3 position; uniform mat4 projectionMatrix, viewMatrix; out vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragment: `in vec3 vP; layout(location=0) out vec4 o; ${GLSL_LIGHT} void main(){ vec3 N = vec3(0,1,0), V = normalize(uCam - vP); float n = fbm(vP.xz * 3.), m = fbm(vP.xz * 31.); N = bump(N, vP, (n * .03 + m * .006) * smoothstep(30., 4., length(uCam - vP)), 1.); Surf s = newSurf(vP, N, V); s.albedo = vec3(.34,.265,.17) * (.55 + .6 * n + .35 * m); s.rough = .95; o = vec4(applyFog(shade(s, shadowAt(vP, vec3(0,1,0))), vP), 0.); }`,
  }));
  g.frustumCulled = false; lab.view.scene.add(g);
}

export async function setup(lab: Lab) {
  const [b, m] = await Promise.all([fetchBuffer('assets/body.bin'), fetchBuffer('assets/motion.bin')]);
  const t0 = performance.now(), gpu = new BodyGPU(parseBody(b)), clips = parseMotion(m);
  console.log('body textures', (performance.now() - t0).toFixed(0), 'ms');
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const cast = new Cast(gpu, lab.view.scene, lab.view.shadows, blank);
  return { gpu, clips, cast };
}
const G = new Float32Array(NB * 4), P = new Float32Array(NB * 3), qy = new Float32Array(4);
export function place(cast: Cast, row: number, body: number, pose: Pose, x: number, z: number, yaw: number, scale = 1) {
  const rig = cast.gpu.rigs[body]; fk(rig, pose.rot, pose.pos, G, P); qy[1] = Math.sin(yaw / 2); qy[3] = Math.cos(yaw / 2);
  toWorld(G, P, x, 0, z, qy, scale); skin(rig, pose.rot, G, P, cast.pose, row * POSE_W * 4, scale); cast.touchPose(row);
}
export const bindPose = (cast: Cast, body: number) => { const p = new Pose(); p.pos.set(cast.gpu.rigs[body].joint.subarray(0, 3)); return p; };

export default async function (lab: Lab, q: URLSearchParams) {
  ground(lab);
  const { cast, clips, gpu } = await setup(lab); void B;
  const men: { row: number; look: number; k: Look; lod: number }[] = [];
  const tones: [number, number, number][] = [[0.46, 0.27, 0.165], [0.40, 0.225, 0.135], [0.30, 0.155, 0.085], [0.085, 0.042, 0.026], [0.55, 0.34, 0.23], [0.36, 0.20, 0.115]];
  const mode = q.get('m') || 'bodies', n = mode === 'faces' ? 14 : 6;
  for (let i = 0; i < n; i++) {
    const body = mode === 'faces' ? (i >= 11 ? 4 : i === 10 ? 3 : 1) : i, face = mode === 'faces' ? i : [0, 1, 2, 10, 11, 12][i];
    const row = cast.allocRow(), look = cast.allocLook();
    const k = newLook({ body, face, skin: tones[i === 7 ? 3 : i % 3], seed: (i * 0.137) % 1, beard: i >= 11 || body >= 4 ? 0 : 0.8, hair: i % 3 ? [0.03, 0.018, 0.01] : [0.09, 0.05, 0.02], blood: +(q.get('blood') || 0), dirt: +(q.get('dirt') || 0.2) });
    if (q.has('wound')) k.wounds.push([0.12, 1.32, 0.13, 0.008, -0.1, 1.2, 0.14, 0.8], [0.05, 1.64, 0.14, 0.004, 0.02, 1.57, 0.14, 0.6]);
    writeLook(cast, look, k);
    let p = bindPose(cast, body);
    if (q.has('clip')) { p = new Pose(); const c = clips[q.get('clip')!], f = +(q.get('f') || 0); p.rot.set(c.rot.subarray(f * NB * 4, (f + 1) * NB * 4)); p.pos.set(c.pos.subarray(f * 3, f * 3 + 3)); p.pos[1] *= gpu.rigs[body].hipY / gpu.rigs[0].hipY; }
    const x = mode === 'faces' ? ((i % 7) - 3) * 0.34 : (i - 2.5) * 1.15, z = mode === 'faces' ? (i < 7 ? 0 : -1) : 0; void z;
    place(cast, row, body, p, -x, mode === 'faces' ? (i < 7 ? 0 : 0) : 0, 0);
    if (mode === 'faces') { const r = cast.pose; for (let b = 0; b < 28; b++) r[row * POSE_W * 4 + b * 12 + 7] += (i < 7 ? 0 : 5) - (gpu.rigs[body].eye[0][1] - 1.7); }
    cast.pose.set([+(q.get('grip') || 0), +(q.get('grip') || 0), +(q.get('shout') || 0), +(q.get('pain') || 0), 0, 0, 0, +(q.get('dead') || 0)], row * POSE_W * 4 + 84 * 4);
    men.push({ row, look, k, lod: +(q.get('lod') || 0) });
  }
  const draw = () => { cast.begin(); for (const m of men) cast.drawBody(m.row, m.look, m.lod); cast.end(); };
  lab.tick.push(draw); draw();
  Object.assign(lab, { cast, men, gpu });
  if (mode === 'faces') lab.look(0, 1.5, 4.2, 0, 1.49, 0, 17); else lab.look(0, 1.5, 7.5, 0, 0.95, 0, 34);
}
