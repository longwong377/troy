import * as THREE from 'three';

const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam = new THREE.Camera();
const scene = new THREE.Scene();
const mesh = new THREE.Mesh(geo);
mesh.frustumCulled = false;
scene.add(mesh);
scene.matrixAutoUpdate = false;

export const FS_VERT = /* glsl */ `
in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Draw one full screen triangle with a material into a target. */
export function blit(r: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null, layer = 0, mip = 0) {
  mesh.material = mat;
  r.setRenderTarget(target, layer, mip);
  r.render(scene, cam);
}

/** The program for one of these, made ready without being drawn. */
export function primed(r: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null) { mesh.material = mat; r.setRenderTarget(target); return r.compileAsync(scene, cam); }

/** A handful of them compiled side by side while the page goes on; nothing may be drawn with one before it is done, or everything stops and waits. */
export async function readied(r: THREE.WebGLRenderer, all: THREE.Material[]) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const todo = [...all], c = new THREE.Camera(), was = r.getRenderTarget();
  await Promise.all(Array.from({ length: SIDE_BY_SIDE }, async () => { for (let m = todo.shift(); m; m = todo.shift()) { const s = new THREE.Scene(); s.add(new THREE.Mesh(tri, m)); r.setRenderTarget(null); await r.compileAsync(s, c); } })); r.setRenderTarget(was); tri.dispose();
}
/** How many at a time: two of the processor's hands are left for everybody else. */
export const SIDE_BY_SIDE = Math.max(2, Math.min(6, ((globalThis.navigator?.hardwareConcurrency ?? 4) | 0) - 2));

export function rt(w: number, h: number, o: THREE.RenderTargetOptions & { half?: boolean } = {}) {
  return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace, ...o,
  });
}
