// Fights without a screen: bots against bots, to watch for broken numbers, broken balance and slow frames.
// node tools/sim.ts duel xiphos+aspis dory+aspis 40   |   node tools/sim.ts battle 20 20 60
import './seed.ts';
import fs from 'node:fs';
import * as THREE from 'three';
import { parseBody, parseMotion } from '../src/core/assets.ts';
import { BodyGPU } from '../src/character/bodygpu.ts';
import { Cast } from '../src/character/cast.ts';
import { Wardrobe } from '../src/character/gear/wardrobe.ts';
import { type Kit, Stagehand } from '../src/character/actor.ts';
import { Phys } from '../src/physics/phys.ts';
import { Solids } from '../src/world/solids.ts';
import { War, DIFFS } from '../src/combat/war.ts';
import { type Fighter, PLAIN, ST, Fighter as F } from '../src/combat/fighter.ts';
import { Brain } from '../src/ai/brain.ts';
import { rnd } from '../src/core/math.ts';

const read = (f: string) => { const b = fs.readFileSync(new URL('../public/assets/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export function bench(terrain: (x: number, z: number) => number = () => 0) {
  const gpu = new BodyGPU(parseBody(read('body.bin'))), clips = parseMotion(read('motion.bin')), cast = new Cast(gpu, new THREE.Scene(), { casters: new Set() } as never, new THREE.Texture()), ward = new Wardrobe(gpu), sol = new Solids(terrain), phys = new Phys(sol), S = new Stagehand(cast, ward, clips, phys), W = new War(S, sol); W.diff = DIFFS[2]; return { W, sol, phys, S };
}
export const kit = (arms: string, armour = 'mid', body = 0): Kit => { const l = arms.split('+'), g = armour === 'none' ? ['kilt', 'sandals'] : armour === 'light' ? ['chiton', 'belt', 'sandals', 'openPlain'] : armour === 'heavy' ? ['chiton', 'muscle', 'pteruges', 'greaves', 'sandals', 'corinthian', 'crest'] : ['chiton', 'lino', 'pterugesLino', 'greaves', 'sandals', 'open', 'crest']; return { body, face: 1, gear: g, weapon: l[0], shield: l[1] && l[1] !== '-' ? l[1] : null, spare: l[2] ?? null, look: {} }; };
const who = (n: number, side: number) => ({ name: 'Man' + n, parent: 'Nobody', town: 'Nowhere', side: side ? 'trojan' : 'achaean', people: '', weapon: '' }) as const;
export function man(W: War, arms: string, side: number, x: number, z: number, yaw: number, o: { armour?: string; skill?: number; body?: number } = {}): Fighter { const f = W.add(kit(arms, o.armour, o.body), side, { ...who(F.count, side) }, { ...PLAIN, skill: o.skill ?? 0.5 }, { pitch: 0.5, rough: 0.5, seed: 1 }, x, z, yaw)!; new Brain(f); return f; }
const sane = (W: War) => { for (const f of [...W.men, ...W.fallen]) { const P = f.a.bonesP; for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i]) || Math.abs(P[i]) > 900) throw new Error(`man ${f.id} came apart at bone ${Math.floor(i / 3)}: state ${f.s} t ${f.t}`); } };

if (process.argv[1]?.endsWith('sim.ts')) {
  const [mode, a, b, n, x] = process.argv.slice(2);
  if (mode === 'duel') {
    const wins = [0, 0, 0], times: number[] = [], how: Record<string, number> = {}; const ev = { blocked: 0, perfect: 0, broke: 0, hit: 0, kick: 0, beat: 0, sever: 0, pair: 0, swung: 0 }; const { W } = bench(); W.h = { blocked: (_, __, p) => { if (p) ev.perfect++; else ev.blocked++; }, broke: (_, w) => { ev.broke++; how['broke ' + w] = (how['broke ' + w] ?? 0) + 1; }, hit: (h) => { ev.hit++; how[h.place] = (how[h.place] ?? 0) + 1; if (h.severed >= 0) ev.sever++; }, beat: () => { ev.beat++; }, finished: (_, __, id) => { ev.pair++; how['fin ' + id] = (how['fin ' + id] ?? 0) + 1; }, swung: () => { ev.swung++; } };
    const [aw, as, aa] = a.split('/'), [bw, bs, ba] = b.split('/'), t0 = performance.now(); let steps = 0;
    for (let k = 0; k < Number(n); k++) { rnd.s = 1000 + k * 77; const p = man(W, aw, 0, 0, -3, 0, { skill: Number(as ?? 0.5), armour: aa ?? 'mid' }), q = man(W, bw, 1, 0, 3, Math.PI, { skill: Number(bs ?? 0.5), armour: ba ?? 'mid' }); let t = 0; while (t < 120 && p.alive && q.alive) { W.update(1 / 60); t += 1 / 60; steps++; } sane(W); wins[p.alive && q.alive ? 2 : p.alive ? 0 : 1]++; times.push(t); for (let i = 0; i < 30; i++) W.update(1 / 60); sane(W); for (const f of [...W.men, ...W.fallen]) W.remove(f); W.litter.clear(); W.missiles.clear(); }
    times.sort((u, v) => u - v); console.log(`${a} ${wins[0]} : ${wins[1]} ${b}  (undecided ${wins[2]})  length median ${times[times.length >> 1].toFixed(1)} s, max ${times[times.length - 1].toFixed(0)}; ${((performance.now() - t0) / steps).toFixed(3)} ms/step`); console.log(JSON.stringify(ev), JSON.stringify(how));
  } else if (mode === 'battle') {
    const { W, phys } = bench((x, z) => Math.sin(x * 0.05) * 0.6 + Math.cos(z * 0.04) * 0.5), na = Number(a), nb = Number(b), T = Number(n), arms = ['dory+aspis+xiphos', 'xiphos+aspis', 'dory+aspis+xiphos', 'longsword+pelta', 'bow+-+dagger', 'labrys', 'enchos', 'javelin+pelta+kopis', 'falx', 'club']; void x; let hits = 0; W.h = { hit: () => { hits++; } };
    for (let i = 0; i < na; i++) man(W, arms[i % arms.length], 0, (i % 10) * 1.3 - 6, -9 - Math.floor(i / 10) * 1.6, 0, { armour: ['mid', 'light', 'heavy', 'none'][i % 4] }); for (let i = 0; i < nb; i++) man(W, arms[(i * 3) % arms.length], 1, (i % 10) * 1.3 - 6, 9 + Math.floor(i / 10) * 1.6, Math.PI, { armour: ['mid', 'light', 'heavy', 'none'][(i * 3) % 4] });
    const ms: number[] = []; for (let t = 0; t < T; t += 1 / 60) { const s = performance.now(); W.update(1 / 60); ms.push(performance.now() - s); if (Math.round(t * 60) % 300 === 0) { sane(W); console.log(`t ${t.toFixed(0)}  alive ${W.men.filter((m) => m.side === 0).length}:${W.men.filter((m) => m.side === 1).length} fallen ${W.fallen.length} air ${W.missiles.air.length} stuck ${W.missiles.stuck.length} litter ${W.litter.items.length} room ${phys.room} hits ${hits}  ms ${(ms.slice(-300).reduce((u, v) => u + v, 0) / Math.min(300, ms.length)).toFixed(2)}`); } } ms.sort((u, v) => u - v); console.log(`step ms: median ${ms[ms.length >> 1].toFixed(2)}, 95% ${ms[Math.floor(ms.length * 0.95)].toFixed(2)}, worst ${ms[ms.length - 1].toFixed(1)}`);
  }
  void ST;
}
