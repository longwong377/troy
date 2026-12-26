// The country around Troy: lab.html?scene=land&hour=gold     ?m=swatch shows the baked surfaces instead.
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { Rng } from '../core/math.ts';
import { blit, FS_VERT } from '../render/fullscreen.ts';
import { G, material } from '../render/globals.ts';
import { bakeTextures } from '../world/bakery.ts';
import { Builder } from '../world/builder.ts';
import { Flora, leaves, paintSprays } from '../world/flora.ts';
import { LAYERS, type Layer } from '../world/layout.ts';
import { Sea } from '../world/sea.ts';
import { Solids } from '../world/solids.ts';
import { Stage } from '../world/stone.ts';
import { Terrain } from '../world/terrain.ts';

/** Every layer on a wall of its own, 3.2 m square, lit from the side. */
function swatches(lab: Lab, p: URLSearchParams) {
  const b = new Builder(new Solids(() => 0), new Rng(3)), names = (p.get('l')?.split(',') ?? Object.keys(LAYERS)) as Layer[], S = 3.2, W = +(p.get('w') || 7);
  names.forEach((k, i) => { const x = (i % W) * (S + 0.2), y = Math.floor(i / W) * (S + 0.2) + 0.1; b.use(k, [1, 1, 1], k === 'leaves' || k === 'net' ? 4 : 0).quad([x, y, 0], [x + S, y, 0], [x + S, y + S, 0], [x, y + S, 0]); });
  const st = new Stage(lab.view); st.add(b.build()); ground(lab);
  /** look straight at a layer from a distance */
  const show = (k: Layer, d: number, off = 0) => { const i = names.indexOf(k), x = (i % W) * (S + 0.2) + S / 2, y = Math.floor(i / W) * (S + 0.2) + 0.1 + S / 2; lab.look(x + off * d, y, d, x, y, 0, 40); };
  Object.assign(lab, { show }); lab.look(11.8, 6.9, 20, 11.8, 6.9, 0, 40);
}

/** The sheets of leaves that foliage is cut from: ?m=sprays, then lab.sheet(first, across, down). */
async function sprays(lab: Lab) {
  const gl = lab.view.gl, u = { uTime: G.uTime, uCam: G.uCam, uWind: G.uWind, ...(await paintSprays(gl, 512)), uBox: { value: [0, 4, 2] } }, m = material({ vertex: FS_VERT, fragment: 'in vec2 vUv; layout(location=0) out vec4 o; uniform sampler2DArray uFol; uniform float uBox[3]; void main(){ vec2 g = vUv * vec2(uBox[1], uBox[2]); g.y = uBox[2] - g.y; vec2 i = floor(g), f = fract(g); f.y = 1. - f.y; vec4 c = texture(uFol, vec3(f, uBox[0] + i.x + i.y * uBox[1])); o = vec4(sqrt(mix(vec3(.36, .42, .50), c.rgb * c.rgb * 2.2, c.a)), 1.); }', uniforms: u, depthTest: false, depthWrite: false });
  Object.assign(lab, { sheet: (a: number, x: number, y: number) => { u.uBox.value = [a, x, y]; blit(gl, m, null); } });
}

type Eye = [number, number, number, number, number, number, number?];
/** Views by name. Heights of eye and target are above the ground. */
const VIEWS: Record<string, Eye> = {
  plain: [-20, 1.7, 40, 60, 3, 10, 58], road: [150, 1.8, 6, 304, 9, 0, 50], gate: [230, 2.2, 14, 330, 12, -4, 55], ford: [-62, 2.2, 12, -120, 0.5, -14, 55], river: [-64, 2.4, 40, -92, 0.6, -20, 55], gorge: [-150, 6, -380, -215, 4, -520, 55],
  beach: [-408, 1.8, 60, -428, 0.4, -20, 58], shore: [-405, 2, -30, -520, 0, 60, 58], sea: [-396, 6, 0, -700, 0, 40, 50], camp: [-330, 2, 40, -250, 3, 0, 58], wall: [306, 14, 30, -90, 2, -30, 50], sunset: [300, 14, -30, -500, 0, -40, 45],
  ida: [40, 2, -60, 700, 60, 600, 45], tenedos: [-395, 3, -10, -2640, 40, 1130, 25], north: [120, 3, 60, 60, 20, -500, 55], south: [60, 3, -20, 120, 10, 480, 55], high: [-120, 140, 210, 150, 0, -60, 55], map: [60, 1100, 300, 60, 0, 0, 60],
};
export default async function (lab: Lab, p: URLSearchParams) {
  const view = lab.view, gl = view.gl, px = new Uint8Array(4), sync = () => gl.getContext().readPixels(0, 0, 1, 1, 6408, 5121, px); let t = performance.now(); const lap = (n: string) => { sync(); const u = performance.now(); console.log(`${n} ${(u - t).toFixed(0)} ms`); t = u; };
  if (p.get('bake') !== '0') await bakeTextures(gl, +(p.get('bake') || 512)); lap('bake'); if (p.get('m') === 'swatch') return swatches(lab, p); if (p.get('m') === 'sprays') return sprays(lab);
  G.uWind.value.set(1, 0.15, 0.4, p.get('hour') === 'storm' ? 2.4 : 1); if (p.get('hour') === 'storm') G.uWet.value = 0.8; // the sea takes a minute to rise with the wind, so tell it first
  const solids = new Solids(() => 0), land = new Terrain(view, solids); lap('land'); const sea = p.get('sea') === '0' ? null : new Sea(view); lap('sea'); const flora = p.get('flora') === '0' ? null : new Flora(view, land, solids, view.q.grass, await leaves(view)); lap('flora');
  const at = (x: number, z: number) => Math.max(land.y(x, z), 0); lab.tick.push((dt) => { land.update(view.focus); sea?.update(dt, view.focus); flora?.update(view.focus); });
  const go = (n: string) => { const [x, y, z, a, b, c, f] = VIEWS[n]; lab.look(x, at(x, z) + y, z, a, at(a, c) + b, c, f); }, count = () => { const i = gl.info.render; return `calls ${i.calls} tris ${i.triangles} land ${land.patches.tris} cast ${land.castTris} sea ${sea?.patches.tris} flora ${flora?.tris}`; };
  /** stand d metres from the n-th tree of a kind */
  const tree = (k: string, d: number, n = 0, up = 1.7) => { const t = flora!.trees.filter((q) => q.kind === k)[n], a = 0.7; lab.look(t.x + d * Math.cos(a), at(t.x + d * Math.cos(a), t.z + d * Math.sin(a)) + up, t.z + d * Math.sin(a), t.x, t.y + t.h * 0.48, t.z, 50); };
  Object.assign(lab, { land, sea, flora, tree, solids, go, count, views: Object.keys(VIEWS) }); go(p.get('v') || 'plain');
}
