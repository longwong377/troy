// The painter's eye: a few men seen square from the side, turned into black glaze and scratched lines on nothing.
import * as THREE from 'three';
import { blit, FS_VERT, rt } from './fullscreen.ts';
import { G, material } from './globals.ts';
import type { View } from './view.ts';

const FLAT = /* glsl */ `
in vec2 vUv; layout(location = 0) out vec4 o; uniform sampler2D uColor, uDepth; uniform vec2 uRes, uNF;
float linZ(float d){ return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - (d * 2. - 1.) * (uNF.y - uNF.x)); }
void main(){
  vec2 px = 1. / uRes; float z0 = linZ(textureLod(uDepth, vUv, 0.).r), e = 0., m = 0., lx = 0., ly = 0., l0 = 0.; vec3 avg = vec3(0);
  for(int j = -1; j <= 1; j++) for(int i = -1; i <= 1; i++){ vec2 q = vUv + vec2(i, j) * px; vec4 s = textureLod(uColor, q, 0.); float z = linZ(textureLod(uDepth, q, 0.).r); if(s.a > .5) e = max(e, z - z0); float l = pow(dot(s.rgb, vec3(.21, .72, .07)) * .9, .5); lx += l * float(i); ly += l * float(j); m += s.a; l0 += l; avg += s.rgb; }
  m /= 9.; l0 /= 9.; avg /= 9.; float g = length(vec2(lx, ly)) / (l0 * 3. + .25), line = max(smoothstep(.40, .95, g) * .85, smoothstep(.045, .10, e));
  vec3 glaze = vec3(.085, .064, .052), clay = vec3(.80, .43, .21), c = mix(glaze, clay, line * smoothstep(.6, .95, m));
  float red = smoothstep(.12, .34, avg.r / (dot(avg, vec3(.21, .72, .07)) + 1e-3) - 1.7) * smoothstep(.02, .06, avg.r); c = mix(c, vec3(.44, .10, .06), red * .85); c = mix(c, vec3(.92, .86, .74), smoothstep(1.4, 2.1, l0) * .7);
  o = vec4(c, smoothstep(.30, .62, m)); }`;

export class Snap {
  private view: View; private main: THREE.WebGLRenderTarget; private out: THREE.WebGLRenderTarget; private mat: THREE.RawShaderMaterial; readonly cam = new THREE.PerspectiveCamera(9, 4 / 3, 4, 60); readonly w = 640; readonly h = 480; private busy = false;
  constructor(view: View) { this.view = view; const d = new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; this.main = rt(this.w, this.h, { depthBuffer: true, depthTexture: d }); this.out = rt(this.w, this.h, { type: THREE.UnsignedByteType }); this.mat = material({ vertex: FS_VERT, fragment: FLAT, uniforms: { uColor: { value: this.main.texture }, uDepth: { value: d }, uRes: { value: new THREE.Vector2(this.w, this.h) }, uNF: { value: new THREE.Vector2(4, 60) } }, depthTest: false, depthWrite: false }); this.cam.layers.set(1); }
  /** Looks at (x,y,z) along `yaw` from far away; `draw` puts the figures into the scene. The picture stands `tall` metres high. */
  take(x: number, y: number, z: number, yaw: number, tall: number, draw: () => void): Promise<HTMLCanvasElement | null> {
    if (this.busy) return Promise.resolve(null); this.busy = true; const gl = this.view.gl, c = this.cam, D = 22, was = G.uCam.value.clone(); c.fov = (Math.atan(tall / 2 / D) * 360) / Math.PI; c.position.set(x - Math.sin(yaw) * D, y + tall / 2 - 0.12, z - Math.cos(yaw) * D); c.lookAt(x, y + tall / 2 - 0.12, z); c.updateProjectionMatrix(); c.updateMatrixWorld(); draw(); G.uCam.value.setFromMatrixPosition(c.matrixWorld); gl.setRenderTarget(this.main); gl.setClearColor(0, 0); gl.clear(true, true, false); gl.render(this.view.scene, c); G.uCam.value.copy(was); blit(gl, this.mat, this.out); const b = new Uint8Array(this.w * this.h * 4);
    return gl.readRenderTargetPixelsAsync(this.out, 0, 0, this.w, this.h, b).then(() => { this.busy = false; const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h; const q = cv.getContext('2d')!, im = q.createImageData(this.w, this.h), W = this.w * 4; for (let r = 0; r < this.h; r++) im.data.set(b.subarray((this.h - 1 - r) * W, (this.h - r) * W), r * W); q.putImageData(im, 0, 0); return cv; }).catch(() => { this.busy = false; return null; });
  }
}
