// The whole Troad in one piece: land, water, growing things, ships and camp, the city, and what burns, opens and stands about in them.
import * as THREE from 'three';
import { Skylight } from '../world/skylight.ts';
import { clamp, damp, lerp, Rng, sat, smooth } from '../core/math.ts';
import type { Ambience } from '../audio/api.ts';
import { G } from '../render/globals.ts';
import { Shadows } from '../render/shadows.ts';
import type { Hour as SkyHour } from '../render/sky.ts';
import type { View } from '../render/view.ts';
import type { Effects } from '../combat/effects.ts';
import type { Fire, Plume } from '../render/particles.ts';
import { bakeTextures } from '../world/bakery.ts';
import { Builder, type Chunk, dress, type Light, type Mark } from '../world/builder.ts';
import { Flora, leaves, type Leaves } from '../world/flora.ts';
import { CITADEL, citadelR, cityR, FORDS, GATES, RIVER_Y, riverDist, roadDist, SHORE_X } from '../world/layout.ts';
import { Sea } from '../world/sea.ts';
import { type Ground as Strewn, strew } from '../world/strewn.ts';
import type { Made, Part } from '../world/mason.ts';
import { type Solid, type Solids, SURF } from '../world/solids.ts';
import { Stage, worldMaterials } from '../world/stone.ts';
import { Terrain } from '../world/terrain.ts';
import type { Hour } from './deeds.ts';

export type GateId = keyof typeof GATES;
export interface Gate { id: GateId; open: number; want: number; leaves: { m: THREE.Object3D[]; hx: number; hz: number; yaw: number; s: number }[]; solid: Solid; speed: number }
type Step = (label: string, k: number) => Promise<void>;
const SEEDS: Record<Part, number> = { camp: 7, landing: 5, plain: 9, years: 13, troy: 11 };
/** Have a part of the world built on another thread; null where that can't be had, and then it is built here. */
let lean = 1;
function hire(part: Part): Promise<Made | null> {
  return new Promise((done) => {
    try { const w = new Worker(new URL('../world/mason.ts', import.meta.url), { type: 'module' }), end = (m: Made | null) => { clearTimeout(t); w.terminate(); done(m && !m.error ? m : null); }, t = setTimeout(() => end(null), 90000); w.onmessage = (e) => end(e.data as Made); w.onerror = (e) => { e.preventDefault(); end(null); }; w.onmessageerror = () => end(null); w.postMessage({ part, seed: SEEDS[part], lean }); } catch { done(null); }
  });
}

export interface Mover { /** `by` is how far it has come since last time */ place(x: number, y: number, z: number, yaw: number, by?: number, pitch?: number, roll?: number): void; /** seen or not */ show(on: boolean): void; gone(): void }
export class World {
  readonly view: View; readonly sol: Solids; readonly land: Terrain; readonly sea: Sea; readonly flora: Flora; readonly stage: Stage; readonly sky: Skylight; readonly marks: Mark[] = []; readonly lights: Light[] = []; readonly gates = new Map<GateId, Gate>(); private fires: { f: Fire; l: Light }[] = []; hour: Hour = 'morning'; storm = 0; /** extra stages that come and go: the Horse, siege ladders, wreckage */ private extras = new Map<string, { st: Stage; solids: Solid[]; marks: Mark[]; lights: Light[] }>(); private amb: Partial<Ambience> = {};
  private constructor(view: View, sol: Solids, fol: Leaves) { this.view = view; this.sol = sol; this.land = new Terrain(view, sol); this.sea = new Sea(view); this.flora = new Flora(view, this.land, sol, view.q.grass, fol); this.stage = new Stage(view); this.sky = new Skylight(sol); }

  static async raise(view: View, sol: Solids, step: Step, parts = 'camp,plain,troy'): Promise<World> {
    lean = view.q.tier === 0 ? 2.2 : 1; const hired = Object.fromEntries((['camp', 'plain', 'troy'] as const).filter((p) => parts.includes(p)).map((p) => [p, hire(p)])) as Record<Part, Promise<Made | null>>;
    await step('Loading textures', 0.02); await bakeTextures(view.gl, view.q.tier === 0 ? 256 : 512); await step('Building the plain', 0.12); const w = new World(view, sol, await leaves(view));
    if (parts.includes('camp')) { await step('Building the Greek camp', 0.30); const { buildCamp, CAMP_LANES, CAMP_YARDS } = await import('../world/camp.ts'); w.land.pave(CAMP_LANES.map((l) => ({ ...l, kind: 'track' }))); const m = await hired.camp; if (m) { CAMP_YARDS.length = 0; CAMP_YARDS.push(...(m.yards as typeof CAMP_YARDS)); w.raiseUp('camp', m, true); } else w.build('camp', SEEDS.camp, buildCamp, true); w.land.pave(CAMP_YARDS); }
    if (parts.includes('plain')) { await step('Building the battlefield', 0.48); const m = await hired.plain; if (m) w.raiseUp('plain', m); else w.build('plain', SEEDS.plain, (await import('../world/plain.ts')).buildPlain); await w.aged(true); }
    if (parts.includes('troy')) { await step('Building the city of Troy', 0.56); const { buildTroy, layGateLeaf } = await import('../world/troy.ts'); const m = await hired.troy; if (m) w.raiseUp('troy', m); else w.build('troy', SEEDS.troy, buildTroy); for (const id of Object.keys(GATES) as GateId[]) w.hang(id, layGateLeaf); } return w;
  }
  /** Nine years of graves, stakes and rags on the plain; none of it on the first morning. */
  private async aged(on: boolean) { if (!on) { this.raze('years'); return; } if (this.has('years')) return; const m = await hire('years'); if (m) this.raiseUp('years', m, true); else this.build('years', SEEDS.years, (await import('../world/plain.ts')).nineYears, true); }
  /** Set up what another thread has made. */
  private raiseUp(name: string, m: Made, extra = false) { for (const s of m.solids) this.sol.add(s); this.stand(name, m.chunks.map(dress), m.solids, m.marks, m.lights, extra); }
  private stand(name: string, chunks: Chunk[], solids: Solid[], marks: Mark[], lights: Light[], extra: boolean) { const st = extra ? new Stage(this.view) : this.stage; st.add(chunks); this.marks.push(...marks); this.lights.push(...lights); this.sky.stale(); if (extra) this.extras.set(name, { st, solids, marks, lights }); this.view.shadows.invalidate(); }
  /** Run a builder and put what it makes on stage; a name lets it be taken away again. */
  build(name: string, seed: number, f: (b: Builder) => void, extra = false) {
    if (extra) this.raze(name);
    const n0 = this.sol.list.length, b = new Builder(this.sol, new Rng(seed)); b.lean = lean; try { f(b); } catch (e) { console.error(`building ${name}:`, e); } this.stand(name, b.build(), this.sol.list.slice(n0), b.marks, b.lights, extra); return b;
  }
  raze(name: string) { const e = this.extras.get(name); if (!e) return; e.st.clear(); for (const s of e.solids) this.sol.remove(s); for (const m of e.marks) { const i = this.marks.indexOf(m); if (i >= 0) this.marks.splice(i, 1); } for (const l of e.lights) { const i = this.lights.indexOf(l); if (i >= 0) this.lights.splice(i, 1); } this.extras.delete(name); this.sky.stale(); this.view.shadows.invalidate(); }
  /** The tenth year, or the first morning. */
  async era(first: boolean) { const to: Part = first ? 'landing' : 'camp', from = first ? 'camp' : 'landing'; if (this.has(to)) return; const m = await hire(to); this.raze(from); if (m) this.raiseUp(to, m, true); else { const M = await import('../world/camp.ts'); this.build(to, SEEDS[to], first ? M.buildLanding : M.buildCamp, true); } if (this.has('years') === first) await this.aged(!first); }
  has(name: string) { return this.extras.has(name); }

  // ---- gates
  private hang(id: GateId, leaf: (b: Builder, g: GateId) => { w: number; h: number }) {
    const g = GATES[id], M = worldMaterials(), n0 = this.sol.list.length, b = new Builder(this.sol, new Rng(3)); let size = { w: g.w / 2, h: 5 }; try { size = leaf(b, id); } catch (e) { console.error('gate leaf', e); } for (const s of this.sol.list.slice(n0)) this.sol.remove(s); const chunks = b.build(), y = this.sol.floor(g.x, g.z, this.land.y(g.x, g.z) + 1.2), c = Math.cos(g.yaw), s = Math.sin(g.yaw), leaves = [-1, 1].map((k) => { const hx = g.x + c * k * g.w / 2, hz = g.z - s * k * g.w / 2, m: THREE.Object3D[] = []; for (const q of chunks) { const a = new THREE.Mesh(q.geo, M.main), d = new THREE.Mesh(q.geo, M.cast); if (q.lod) Shadows.only(d, 0, 1); this.view.scene.add(a); this.view.shadows.casters.add(d); m.push(a, d); } for (const o of m) o.position.set(hx, y, hz); return { m, hx, hz, yaw: g.yaw + (k > 0 ? Math.PI : 0), s: k }; });
    const solid = this.sol.box(g.x, g.z, g.yaw, g.w / 2, 0.3, y - 0.5, y + size.h, { surf: SURF.wood, soft: true }); const G: Gate = { id, open: 0, want: 0, leaves, solid, speed: 0.22 }; this.gates.set(id, G); this.turn(G);
  }
  /** Something large that goes about: built once, then put wherever it has got to. */
  mover(seed: number, f: (b: Builder) => void, o: { hx: number; hz: number; h: number; /** nothing to walk into */ ghost?: boolean }): Mover {
    const M = worldMaterials(), n0 = this.sol.list.length, b = new Builder(this.sol, new Rng(seed)); f(b); for (const s of this.sol.list.slice(n0)) this.sol.remove(s); const V = this.view, m: THREE.Object3D[] = []; for (const q of b.build()) { if (q.lod === 4) { q.geo.dispose(); continue; } const a = new THREE.Mesh(q.geo, M.main), d = new THREE.Mesh(q.geo, M.cast); if (q.lod) Shadows.only(d, 0, 1); a.frustumCulled = d.frustumCulled = false; V.scene.add(a); V.shadows.casters.add(d); m.push(a, d); }
    let S: Solid | null = null, at = 1e9, cast = 1e9; return { show: (on) => { for (const q of m) q.visible = on; }, place: (x, y, z, yaw, by = 1, pitch = 0, roll = 0) => { for (const q of m) { q.position.set(x, y, z); q.rotation.set(pitch, yaw, roll, 'YXZ'); q.updateMatrix(); q.updateMatrixWorld(true); } at += by; cast += by; if (at > 0.12 && !o.ghost) { at = 0; if (S) this.sol.remove(S); S = this.sol.box(x, z, yaw, o.hx, o.hz, y - 0.3, y + o.h, { surf: SURF.wood, soft: true }); } if (cast > 0.25) { cast = 0; V.shadows.invalidate(); } }, gone: () => { if (S) this.sol.remove(S); S = null; for (const q of m) { q.removeFromParent(); if (q instanceof THREE.Mesh) q.geometry.dispose(); } V.shadows.invalidate(); } };
  }
  private turn(g: Gate) { const a = smooth(g.open) * 1.62; for (const l of g.leaves) { const yaw = l.yaw + a * l.s; for (const m of l.m) { m.rotation.y = yaw; m.updateMatrix(); m.updateMatrixWorld(true); } } }
  /** Open or close. True while it is still moving. */
  gate(id: GateId, open: boolean, now = false) { const g = this.gates.get(id); if (!g) return; g.want = open ? 1 : 0; if (now) { g.open = g.want; this.shut(g); this.turn(g); this.view.shadows.invalidate(); } }
  private shut(g: Gate) { const on = this.sol.list.includes(g.solid) && !!this.sol.at(g.solid.x, g.solid.z)?.includes(g.solid); if (g.open > 0.35 && on) this.sol.remove(g.solid); else if (g.open <= 0.35 && !on) this.sol.add(g.solid); }

  // ---- light and weather
  setHour(h: Hour, fx: Effects) {
    this.hour = h; fx.watch.light(h === 'night' ? 1 : h === 'dusk' ? 0.4 : h === 'dawn' ? 0.25 : 0, (x, z) => this.y(x, z)); const dark = h === 'night' || h === 'dusk' || h === 'dawn' || h === 'storm', L = fx.fires; for (const q of this.fires) L.remove(q.f); this.fires.length = 0; for (const l of this.lights) { const small = l.kind === 'torch' || l.kind === 'lamp', roof = !dark && !!this.sol.ray(l.x, l.y + 0.6, l.z, 0, 1, 0, 12, false); if (small && !dark && !roof) continue; this.fires.push({ l, f: l.kind === 'hearth' ? L.add(l.x, l.y, l.z, 'camp', roof ? 0.78 : 0.6) : L.add(l.x, l.y, l.z, l.kind === 'fire' ? 'camp' : l.kind, roof ? 1.7 : 1) }); } for (const q of this.fires) if (q.l.kind === 'hearth' && !dark && q.f.size > 0.6) { q.f.power = 2.6; q.f.r = 19; } /* no higher than a hearth should burn, and enough to see the room by */ L.gain = h === 'night' ? 1.25 : h === 'storm' ? 0.55 : h === 'dusk' ? 0.8 : h === 'dawn' || h === 'gold' ? 0.6 : 0.42;
  }
  /** Ten years of it lying about, on this piece of ground. Do it before the hour is set, so that what burns is lit. */
  strew(G: Strewn | null, seed: number, k = 0.7, night = false) { this.raze('strewn'); if (G) this.build('strewn', seed, (b) => strew(b, G, new Rng(seed * 13 + 1), k, night), true); }
  /** The smoke that stands over a country at war: thin and pale from hearths and altars, black from whatever was somebody's. */
  smoke(fx: Effects, seed: number, G: Strewn | null) {
    const r = new Rng(seed * 17 + 5), P: Plume[] = [], put = (x: number, z: number, h: number, w: number, k: number, pale: number, lit = 0) => P.push({ x, y: this.y(x, z) + 0.5, z, h, w, k, pale, lit }); const far: [number, number][] = [[690, 420], [560, -560], [120, -600], [-40, 560], [330, 520], [860, -240]]; r.shuffle(far);
    if (this.has('camp')) { put(-336, -58, 64, 2.6, 0.34, 0.8); put(-322, 118, 52, 2.2, 0.30, 0.7); } put(512, 14, 58, 2.2, 0.30, 0.95); for (const [x, z] of far.slice(0, G ? 3 : 2)) put(x, z, 260 + 200 * r.next(), 13 + 12 * r.next(), 0.82, 0.10 + 0.12 * r.next(), 0.5);
    if (G) { const ax = Math.sin(G.yaw), az = Math.cos(G.yaw); for (let i = 0; i < 4; i++) { const s = (r.next() - 0.35) * 260, l = r.sign() * (G.wide * 0.5 + 60 + r.next() * 130), x = G.x + ax * s - az * l, z = G.z + az * s + ax * l; if (cityR(x, z) < 1.1 || x < SHORE_X + 20 || riverDist(x, z) < 16) continue; put(x, z, 90 + 110 * r.next(), 3.2 + 3.4 * r.next(), 0.72, 0.08 + 0.35 * r.next(), 0.9); } } fx.plumes.set(P);
  }
  /** What the sky is doing, down here: wind, rain, how wet things are and what is in the air. The ground takes half a minute to get wet and two to dry; `now` is for a day that began like this. */
  air(q: SkyHour, fx: Effects, dt: number, now = false) {
    this.storm = this.view.post.s.rain = q.rain; G.uWind.value.set(1, 0.15, 0.4, q.gale); const wet = q.rain > 0.04 ? 0.8 * sat(0.35 + q.rain) : 0, w = G.uWet.value; G.uWet.value = now ? wet : w < wet ? Math.min(wet, w + dt * 0.8 / 28 * (0.4 + q.rain)) : Math.max(wet, w - dt * 0.8 / 130); fx.rain.set(q.rain); fx.motes.set(q.chaff, q.ash, q.ember); fx.dusty = Math.max(0.1, (1 - q.rain * 0.9) * (0.7 + 0.6 * q.dust));
  }

  // ---- questions
  y(x: number, z: number) { return this.land.y(x, z); }
  /** Water standing over the ground here. */
  readonly depth = (x: number, z: number): number => { if (x < SHORE_X + 26) { const g = this.land.y(x, z); return g > 0.9 ? 0 : Math.max(0, Math.min(3, this.sea.height(x, z) - g)); } if (x > -260 && x < 200) { const d = riverDist(x, z); if (d < 17) return Math.max(0, RIVER_Y(x, z) + this.flood - this.land.y(x, z)); } return 0; };
  /** the river standing higher than it should */ flood = 0;
  place(x: number, z: number): string {
    if (x < SHORE_X + 14) return 'the beach'; if (x < -372) return 'the black ships'; if (x < -240) return 'the camp of the Greeks'; if (x < -226 && Math.abs(z) < 26) return 'the camp gate'; if (x < -218) return 'the ditch'; for (const [a, b] of FORDS) if (Math.hypot(x - a, z - b) < 24) return b === 0 ? 'the ford of Scamander' : 'the southern ford'; if (riverDist(x, z) < 26) return 'the bank of Scamander'; const g = GATES.scaean; if (Math.hypot(x - g.x + 14, z - g.z) < 32 && cityR(x, z) > 0.97) return 'the Scaean Gate'; if (citadelR(x, z) < 1) return 'the citadel'; if (cityR(x, z) < 1) return 'the lower city'; if (cityR(x, z) < 1.25) return 'the wall of Troy'; if (Math.abs(z) > 300) return 'the hills'; return roadDist(x, z) < 12 ? 'the road' : 'the plain';
  }
  inCity(x: number, z: number) { return cityR(x, z) < 0.985; }
  mark(kind: string, id?: string) { return this.marks.find((m) => m.kind === kind && (!id || m.data?.id === id || m.data?.role === id || m.data?.name === id)); }
  near(kind: string, x: number, z: number, r: number, y?: number): Mark | null { let b: Mark | null = null, bd = r; for (const m of this.marks) if (m.kind === kind) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd && (y === undefined || Math.abs(m.y - y) < 2.6)) { bd = d; b = m; } } return b; }
  /** What can be heard from here. */
  sounds(x: number, y: number, z: number): Partial<Ambience> {
    const a = this.amb, sea = sat(1 - (x - SHORE_X) / 330), rd = x > -300 && x < 260 ? riverDist(x, z) : 999, cr = cityR(x, z); a.wind = 0.25 + 0.3 * (G.uWind.value.w - 0.6) + 0.25 * sat((y - 14) / 22); a.sea = sea * sea; a.river = sat(1 - (rd - 6) / 60) * 0.9; a.rain = this.storm; a.night = this.hour === 'night' ? 1 : this.hour === 'dusk' || this.hour === 'dawn' ? 0.35 : 0; a.city = cr < 1.1 ? sat((1.1 - cr) * 4) : 0; a.camp = x < -215 && x > SHORE_X ? sat((-215 - x) / 40) * sat((x - SHORE_X) / 30) : 0; const f: { x: number; y: number; z: number; k: number }[] = []; for (const q of this.fires) { const d = Math.hypot(q.l.x - x, q.l.z - z); if (d < 26 && q.l.kind !== 'lamp' && q.l.kind !== 'torch') f.push({ x: q.l.x, y: q.l.y, z: q.l.z, k: 1 }); if (f.length > 6) break; } a.fires = f; a.indoors = this.roofed(x, y, z); return a;
  }
  private roof = 0; private roofT = 0;
  private roofed(x: number, y: number, z: number) { if (this.roofT-- <= 0) { this.roofT = 12; const h = this.sol.ray(x, y, z, 0, 1, 0, 9, false); this.roof = lerp(this.roof, h ? 1 : 0, 0.4); } return this.roof; }

  update(dt: number, focus: THREE.Vector3) {
    this.land.update(focus); this.sea.update(dt, focus); this.flora.update(focus); this.stage.update(focus.x, focus.z, this.view.q.tier === 0 ? 0.44 : 1); for (const e of this.extras.values()) e.st.update(focus.x, focus.z);
    { const c = this.view.cam.position; this.sky.update(c.x, c.y, c.z); G.uSkyK.value.z = this.hour === 'night' ? 0.03 : 0; G.uSkyK.value.w = this.hour === 'night' ? 3.6 : this.hour === 'dusk' || this.hour === 'storm' ? 1.6 : this.hour === 'noon' ? 2.3 : 1.4; const dark = this.hour === 'night' ? 0.55 : this.hour === 'dusk' || this.hour === 'storm' ? 0.6 : 1, want = 1 + 2.0 * dark * (1 - this.sky.here) ** 1.5; this.view.post.inside += ((this.hour === 'night' ? 0 : 1 - this.sky.here) - this.view.post.inside) * Math.min(1, dt * 1.5); this.view.post.iris += (want - this.view.post.iris) * Math.min(1, dt * (want > this.view.post.iris ? 1.6 : 3)); const shut = 1 - this.sky.here; this.view.post.reek = Math.min(0.012, G.uFog.value.x * 0.5) + 0.003 * this.view.post.s.mist + (this.hour === 'night' ? 0.003 + 0.03 * shut : 0); G.uHearth.value += (1 + 0.9 * shut - G.uHearth.value) * Math.min(1, dt * 2); }
    for (const g of this.gates.values()) if (g.open !== g.want) { g.open = clamp(g.open + Math.sign(g.want - g.open) * dt * g.speed, 0, 1); if (Math.abs(g.want - g.open) < dt * g.speed) g.open = g.want; this.shut(g); this.turn(g); } void damp; void CITADEL;
  }
}
