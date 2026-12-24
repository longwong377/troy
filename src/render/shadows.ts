// Four shadow cascades in one atlas. Near ones follow the fight every frame, far ones refresh lazily.
import * as THREE from 'three';
import { G } from './globals.ts';

export class Shadows {
  readonly casters = new THREE.Scene();
  readonly target: THREE.WebGLRenderTarget;
  radii = [7, 24, 80, 300];
  private cams = this.radii.map(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  private last = this.radii.map(() => new THREE.Vector3(1e9, 0, 0));
  private lastSun = this.radii.map(() => new THREE.Vector3());
  private size: number;
  count: number; /** how often each is drawn again, and on which frame of that */ beat = [[1, 0], [1, 0], [2, 0], [12, 5]];
  private bias = new THREE.Matrix4();
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3();

  constructor(size: number, count = 4) {
    this.size = size; this.count = count;
    const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    d.compareFunction = THREE.LessEqualCompare;
    d.minFilter = d.magFilter = THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: d, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    this.casters.matrixWorldAutoUpdate = true;
    this.cams.forEach((c, i) => { c.layers.set(0); c.layers.enable(i + 1); });
    G.uShadow.value = d;
    G.uShadowPx.value = 1 / size;
  }

  /** Objects on layer 0 cast into every cascade; layer c+1 restricts to cascade c. */
  static only(o: THREE.Object3D, ...cascades: number[]) { o.layers.mask = 0; for (const c of cascades) o.layers.enable(c + 1); return o; }

  invalidate() { for (const l of this.last) l.set(1e9, 0, 0); }

  render(r: THREE.WebGLRenderer, focus: THREE.Vector3, view: THREE.Vector3, frame: number) {
    const sun = G.uSunDir.value, half = this.size / 2;
    const auto = r.autoClear;
    r.autoClear = false;
    const t = this.target;
    for (let i = 0; i < 4; i++) {
      const info = G.uShadowInfo.value[i];
      if (i >= this.count) { info.w = 0; continue; }
      const R = this.radii[i];
      // push the centre ahead of the camera: no use shadowing what is behind you
      const ctr = this.a.copy(focus).addScaledVector(view, R * (i === 0 ? 0.25 : 0.55));
      const moved = ctr.distanceTo(this.last[i]), [period, at] = this.beat[i];
      if (!(frame % period === at || moved > R * 0.3) && this.lastSun[i].distanceToSquared(sun) < 1e-7) continue;
      const cam = this.cams[i];
      const up = Math.abs(sun.y) > 0.99 ? this.b.set(0, 0, 1) : this.b.set(0, 1, 0);
      const D = i === 3 ? 420 : 160 + R;
      cam.up.copy(up); cam.position.copy(ctr).addScaledVector(sun, D); cam.lookAt(ctr); cam.updateMatrixWorld();
      // snap to texels so edges do not crawl
      const px = (2 * R) / half, e = cam.matrixWorld.elements;
      const ax = ctr.x * e[0] + ctr.y * e[1] + ctr.z * e[2], ay = ctr.x * e[4] + ctr.y * e[5] + ctr.z * e[6];
      const sx = Math.round(ax / px) * px - ax, sy = Math.round(ay / px) * px - ay;
      this.c.set(e[0] * sx + e[4] * sy, e[1] * sx + e[5] * sy, e[2] * sx + e[6] * sy);
      ctr.add(this.c); cam.position.add(this.c);
      cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.near = 1; cam.far = D * 2;
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const tx = (i & 1) * half, ty = (i >> 1) * half;
      t.viewport.set(tx, ty, half, half); t.scissor.set(tx, ty, half, half); t.scissorTest = true;
      r.setRenderTarget(t);
      r.clear(false, true, false);
      r.render(this.casters, cam);
      this.bias.set(0.25, 0, 0, 0.25 + (i & 1) * 0.5, 0, 0.25, 0, 0.25 + (i >> 1) * 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      G.uShadowM.value[i].copy(this.bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      info.set(ctr.x, ctr.y, ctr.z, R);
      this.last[i].copy(ctr); this.lastSun[i].copy(sun);
    }
    t.scissorTest = false; t.viewport.set(0, 0, this.size, this.size);
    r.setRenderTarget(null);
    r.autoClear = auto;
  }
}
