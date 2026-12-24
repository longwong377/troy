import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { G, GLSL_LIGHT, lit, material } from '../render/globals.ts';

/** Material balls on a plain, under whichever hour is asked for. */
export default function (lab: Lab) {
  const vertex = `in vec3 position, normal; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; out vec3 vP, vN;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const mk = (alb: number[], rough: number, metal: number, sss = 0) => material({ vertex, uniforms: lit({ uA: { value: new THREE.Vector3(...alb) }, uR: { value: new THREE.Vector3(rough, metal, sss) } }),
    fragment: `in vec3 vP, vN; layout(location=0) out vec4 o; uniform vec3 uA, uR; ${GLSL_LIGHT}
    void main(){ vec3 N = normalize(vN), V = normalize(uCam - vP); Surf s = newSurf(vP, N, V); s.albedo = uA; s.rough = uR.x; s.metal = uR.y; s.sss = uR.z; vec3 c = shade(s, shadowAt(vP, N)); o = vec4(applyFog(c, vP), 0.); }` });
  const cast = material({ vertex: `in vec3 position; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`, fragment: 'out vec4 o; void main(){ o = vec4(1.); }' });
  const ball = new THREE.SphereGeometry(0.5, 64, 48);
  const list: [number[], number, number, number][] = [[[0.95, 0.69, 0.38], 0.12, 1, 0], [[0.95, 0.69, 0.38], 0.3, 1, 0], [[0.95, 0.69, 0.38], 0.55, 1, 0], [[0.42, 0.24, 0.15], 0.5, 0, 1], [[0.35, 0.02, 0.02], 0.85, 0, 0], [[0.8, 0.78, 0.72], 0.8, 0, 0], [[0.18, 0.18, 0.18], 0.8, 0, 0]];
  list.forEach(([a, r, m, s], i) => {
    const x = (i - 3) * 1.15;
    const b = new THREE.Mesh(ball, mk(a, r, m, s)); b.position.set(x, 0.5, 5); lab.view.scene.add(b);
    const c = new THREE.Mesh(ball, cast); c.position.copy(b.position); lab.view.shadows.casters.add(c);
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000).rotateX(-Math.PI / 2), mk([0.36, 0.29, 0.19], 0.95, 0));
  lab.view.scene.add(g);
  void G;
}
