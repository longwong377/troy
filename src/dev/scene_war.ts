// Real fights to look at: bots against bots with every effect on, filmed as contact sheets.
import * as THREE from 'three';
import type { Lab } from './lab.ts';
import { ground } from './scene_body.ts';
import { fetchBuffer, parseBody, parseMotion } from '../core/assets.ts';
import { rnd } from '../core/math.ts';
import { BodyGPU } from '../character/bodygpu.ts';
import { Cast } from '../character/cast.ts';
import { type Kit, Stagehand } from '../character/actor.ts';
import { Wardrobe } from '../character/gear/wardrobe.ts';
import { emblemAtlas } from '../character/gear/emblems.ts';
import { Solids } from '../world/solids.ts';
import { Phys } from '../physics/phys.ts';
import { DIFFS, War } from '../combat/war.ts';
import { Effects } from '../combat/effects.ts';
import { type Fighter, PLAIN, ST } from '../combat/fighter.ts';
import { Brain } from '../ai/brain.ts';
import { muster, musterHero, TROOPS } from '../game/troops.ts';
import { Rng } from '../core/math.ts';
import type { HeroId } from '../game/lore/names.ts';

export const LOOKS: Record<string, Partial<Kit>> = {
  argive: { gear: ['chiton', 'lino', 'pterugesLino', 'belt', 'greaves', 'sandals', 'corinthian', 'crest'], look: { dyeA: [0.62, 0.55, 0.42], dyeB: [0.3, 0.035, 0.02], emblem: 1, pattern: 1, beard: 0.7, polish: 0.75, dirt: 0.12 } },
  trojan: { gear: ['chiton', 'scale', 'belt', 'greavesLeather', 'boots', 'conical'], look: { dyeA: [0.10, 0.16, 0.32], dyeB: [0.42, 0.30, 0.10], emblem: 7, pattern: 2, beard: 0.6, polish: 0.6, dirt: 0.15 } },
  myrmidon: { gear: ['tunicWool', 'muscleDark', 'pteruges', 'belt', 'greavesDark', 'sandals', 'corinthianDark', 'crestHigh'], look: { dyeA: [0.05, 0.05, 0.055], dyeB: [0.05, 0.05, 0.06], emblem: 5, pattern: 0, beard: 0.3, polish: 0.5, dirt: 0.1 } },
  light: { gear: ['exomis', 'belt', 'sandals', 'felt'], look: { dyeA: [0.45, 0.33, 0.18], dyeB: [0.3, 0.2, 0.1], emblem: 9, pattern: 1, beard: 0.8, polish: 0.4, dirt: 0.3 } },
  bare: { gear: ['kilt', 'baldricWide', 'belt', 'greavesLeather', 'sandals'], look: { dyeA: [0.45, 0.36, 0.22], dyeB: [0.25, 0.03, 0.03], pattern: 1, beard: 0.6, dirt: 0.15 } },
};
export const makeKit = (look: string, arms: string, body = 0, seed = 0.4): Kit => { const l = LOOKS[look], a = arms.split('+'); return { body, face: Math.floor(seed * 12), gear: [...(l.gear ?? [])], weapon: a[0], shield: a[1] && a[1] !== '-' ? a[1] : null, spare: a[2], look: { ...(l.look ?? {}), seed } } as Kit; };

export default async function (lab: Lab, p: URLSearchParams) {
  const floor = ground(lab) as unknown; void floor; void p;
  const [b, m] = await Promise.all([fetchBuffer('assets/body.bin'), fetchBuffer('assets/motion.bin')]);
  const gpu = new BodyGPU(parseBody(b)), clips = parseMotion(m), cast = new Cast(gpu, lab.view.scene, lab.view.shadows, emblemAtlas()), ward = new Wardrobe(gpu), sol = new Solids(() => 0), phys = new Phys(sol), S = new Stagehand(cast, ward, clips, phys), W = new War(S, sol), fx = new Effects(lab.view); fx.bind(W); W.diff = DIFFS[2];
  const log: string[] = []; const h = W.h; h.finishing = (q) => log.push(`${W.time.toFixed(2)} pair ${q.s.id}`); h.killed = (f, H) => log.push(`${W.time.toFixed(2)} ${f.id} dies: ${H ? `${H.weapon} ${H.place} E${H.E.toFixed(0)} into ${H.into.toFixed(0)} sev ${H.severed}` : 'other'}`);
  const sim = (dt: number) => { W.update(dt); fx.update(dt, lab.view.gl); };
  lab.tick.push(sim);
  const draw = () => { const c = lab.view.cam.position; cast.begin(); for (const f of [...W.men, ...W.fallen]) f.a.draw(Math.hypot(f.x - c.x, f.z - c.z) < 14 ? 0 : Math.hypot(f.x - c.x, f.z - c.z) < 30 ? 1 : 2); W.litter.draw(c.x, c.y, c.z, 80); W.missiles.draw(c.x, c.y, c.z, 120); cast.end(); };
  const add = (look: string, arms: string, side: number, x: number, z: number, yaw: number, o: { skill?: number; body?: number; brain?: boolean; seed?: number } = {}): Fighter => { const f = W.add(makeKit(look, arms, o.body ?? 0, o.seed ?? rnd.next()), side, { name: 'A', parent: 'B', town: 'C', side: side ? 'trojan' : 'achaean', people: '', weapon: '' } as never, { ...PLAIN, skill: o.skill ?? 0.5 }, { pitch: 1, rough: 0.4, seed: 1 }, x, z, yaw)!; if (o.brain !== false) new Brain(f); return f; };
  const reset = () => { for (const f of [...W.men, ...W.fallen]) W.remove(f); W.litter.clear(); W.missiles.clear(); fx.clear(); fx.marks.clear(lab.view.gl); log.length = 0; };
  /** advance without drawing */
  const run = (t: number) => { for (let i = 0; i < Math.round(t * 60); i++) { (window as unknown as { G: { uTime: { value: number } } }).G.uTime.value += 1 / 60; sim(1 / 60); } };
  const sheet = document.createElement('canvas'); sheet.style.cssText = 'position:fixed;inset:0;z-index:9;display:none'; document.body.append(sheet);
  const render = () => { draw(); lab.view.render(1 / 60, 0); };
  /** film n frames `gap` seconds apart into one picture; `cam(i)` sets the eye before each */
  const film = (n: number, cols: number, gap: number, cam: (i: number) => void) => { const cv = lab.view.gl.domElement, w = cv.width, hh = cv.height, rows = Math.ceil(n / cols); sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.display = 'block'; const c = sheet.getContext('2d')!, tw = innerWidth / cols, th = innerHeight / rows; for (let i = 0; i < n; i++) { if (i) run(gap); cam(i); draw(); lab.view.render(1 / 60, 0); const s = Math.max(tw / w, th / hh); c.drawImage(cv, (w - tw / s) / 2, (hh - th / s) / 2, tw / s, th / s, (i % cols) * tw, Math.floor(i / cols) * th, tw - 2, th - 2); c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.fillText(W.time.toFixed(2), (i % cols) * tw + 6, Math.floor(i / cols) * th + 16); } };
  const orig = lab.step; lab.step = (n = 1, dt = 1 / 60) => { sheet.style.display = 'none'; if (n > 1) run((n - 1) * dt); G2.uTime.value += dt; sim(dt); render(); }; const G2 = (window as unknown as { G: { uTime: { value: number } } }).G; void orig;
  /** one finishing move from start to end */
  const exec = (id: string, arms: string, armsB: string, from = '', look = 'myrmidon', prey = 'trojan', n = 10, cols = 5, eye = [2.7, 1.55, 0.9]) => { reset(); rnd.s = 11; const a = add(look, arms, 0, 0, -0.95, 0, { seed: 0.3, brain: false }), b = add(prey, armsB, 1, 0, 0.6, from === 'back' ? 0 : Math.PI, { seed: 0.7, brain: false }); a.i.guard = b.i.guard = true; b.i.yaw = b.yaw; a.i.yaw = a.yaw; run(0.5); b.hp = 9; if (from === 'down') { W.knock(b, 0, 0, 1, 60); run(1.1); const d = b.a.doll!; a.place(d.cx - 0.9, d.cz - 0.3, Math.atan2(0.9, 0.3), 0); a.i.yaw = a.yaw; run(0.2); } else b.reel(3); if (!W.pairs.tryStart(a, id)) return 'no start ' + id; const T = W.pairs.of(a)!.s.T; film(n, cols, T / (n - 0.8), () => { lab.look(a.x + eye[0], eye[1], a.z + eye[2], (a.x + b.x) / 2, 0.92, (a.z + b.z) / 2, 44); }); return `${id} T${T} ${log.join('; ')}`; };
  /** men standing in a row for inspection */
  const parade = (ids: string[], gap = 1.15, seed = 5, rank = 1) => { reset(); const r = new Rng(seed); return ids.map((id, i) => { const m = TROOPS[id] ? muster(TROOPS[id], r, rank) : musterHero(id as HeroId); const f = W.add(m.kit, 0, { name: id } as never, m.traits, m.voice, -(i - (ids.length - 1) / 2) * gap, 0, 0)!; f.i.guard = false; f.a.c.seed = i * 7.3; f.a.c.act = 'stand'; return m.kit.gear.join(' ') + ' | ' + m.kit.weapon + ' ' + m.kit.shield; }); };
  Object.assign(lab, { parade, exec, W, fx, add, run, film, reset, render, draw, ST, log, cast, ward, S, THREE, rnd, DIFFS, Brain });
}
