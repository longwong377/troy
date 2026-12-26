// Owns the WebGL renderer, the scenes and the order of a frame.
import * as THREE from 'three';
import { G, GB } from './globals.ts';
import { Post } from './post.ts';
import { Shadows } from './shadows.ts';
import { type Hour, HOURS, Sky } from './sky.ts';

export interface Quality { tier: 0 | 1 | 2 | 3; scale: number; samples: number; shadow: number; ao: boolean; /** slices of sky looked along at each point */ slices: number; /** things seen in water and wet ground */ ssr: boolean; vol: boolean; /** how often the air is asked about on the way to a thing */ steps: number; crowd: number; grass: number }
export const QUALITY: Record<string, Quality> = {
  low: { tier: 0, scale: 0.7, samples: 0, shadow: 2048, ao: true, slices: 1, ssr: false, vol: true, steps: 6, crowd: 300, grass: 0.25 },
  /** no graphics card at all */ bare: { tier: 0, scale: 0.6, samples: 0, shadow: 2048, ao: false, slices: 1, ssr: false, vol: false, steps: 6, crowd: 240, grass: 0.25 },
  medium: { tier: 1, scale: 0.85, samples: 2, shadow: 3072, ao: true, slices: 1, ssr: false, vol: true, steps: 9, crowd: 650, grass: 0.72 },
  high: { tier: 2, scale: 1, samples: 4, shadow: 4096, ao: true, slices: 2, ssr: true, vol: true, steps: 16, crowd: 1200, grass: 1 },
  ultra: { tier: 3, scale: 1.25, samples: 4, shadow: 6144, ao: true, slices: 3, ssr: true, vol: true, steps: 24, crowd: 2400, grass: 1.6 },
};

export class View {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  /** half resolution, premultiplied: dust, smoke, fire, blood mist */
  readonly fx = new THREE.Scene();
  /** full size, over the air and the smoke: flames, which have edges and light of their own and look for themselves at what stands in front of them */
  readonly blaze = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(58, 1, 0.12, 6000);
  readonly sky: Sky; readonly shadows: Shadows; readonly post: Post;
  focus = new THREE.Vector3();
  frame = 0;
  q: Quality;
  dynScale = 1;
  private lastT = 0; private dir = new THREE.Vector3();
  private cssW = 1; private cssH = 1;

  constructor(canvas: HTMLCanvasElement, q: Quality) {
    this.q = q; GB.on = q.tier > 0;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.gl.autoClear = false;
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; // the final pass writes sRGB itself
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.info.autoReset = false;
    this.scene.matrixWorldAutoUpdate = true;
    this.sky = new Sky(this.gl, q.tier);
    this.shadows = new Shadows(q.shadow, q.tier === 0 ? 3 : 4); if (q.tier === 0) this.shadows.beat = [[1, 0], [2, 0], [6, 1], [12, 5]];
    this.post = new Post(this.gl);
    this.post.opt.samples = q.samples; this.post.opt.ao = q.ao; this.post.opt.vol = q.vol; this.post.opt.ssr = q.ssr; this.post.opt.slices = q.slices; this.post.opt.steps = q.steps; if (q.tier === 0) this.post.s.blur = 0;
    this.scene.add(this.sky.dome);
  }

  setHour(h: Hour = HOURS.morning, seed = 1) { this.sky.set(h, seed); this.post.setGrade(h); this.shadows.invalidate(); }

  resize(w: number, h: number, dpr: number) {
    this.cssW = w; this.cssH = h;
    this.gl.setPixelRatio(1);
    /* a big screen isn't a reason to paint four times as much: so many million dots at the most */ const d0 = Math.min(dpr, 2), most = [1.3e6, 2.4e6, 3.8e6, 8.4e6][this.q.tier], s = Math.min(d0 * this.q.scale, Math.sqrt(most / Math.max(1, w * h)));
    this.gl.setSize(Math.round(w * Math.min(dpr, 2)), Math.round(h * Math.min(dpr, 2)), false);
    this.post.resize(w * s * this.dynScale, h * s * this.dynScale);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  setDyn(s: number) { if (Math.abs(s - this.dynScale) > 0.04) { this.dynScale = s; this.resize(this.cssW, this.cssH, window.devicePixelRatio || 1); } }

  render(dt: number, skyDt = dt) {
    const { gl, cam, post } = this;
    gl.info.reset();
    this.frame++; G.uStep.value = Math.max(0, Math.min(0.1, G.uTime.value - this.lastT)); this.lastT = G.uTime.value; this.post.took = skyDt || 1 / 60;
    cam.updateMatrixWorld();
    G.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    cam.getWorldDirection(this.dir);
    if (skyDt > 0) this.sky.update(skyDt);
    const flat = this.dir.clone().setY(0).normalize();
    this.shadows.render(gl, this.focus, flat, this.frame);
    post.low += (this.focus.y - 1 - post.low) * (Math.abs(this.focus.y - 1 - post.low) > 12 ? 1 : 0.03); post.shake(cam, this.frame);
    gl.setRenderTarget(post.main);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, false);
    gl.render(this.scene, cam);
    post.bindDepth(cam);
    post.hasFx = this.fx.children.some((c) => c.visible);
    if (post.hasFx) {
      gl.setRenderTarget(post.fx); gl.setClearColor(0x000000, 1); gl.clear(true, false, false);
      gl.render(this.fx, cam);
    }
    post.over = this.blaze.children.some((c) => c.visible) ? this.blaze : null; post.render(cam, this.frame);
    gl.setRenderTarget(null);
  }
}
