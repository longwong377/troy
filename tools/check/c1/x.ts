// node x.ts you foe N dif policy rounds [seedbase]
import * as THREE from '/home/user/troy/node_modules/three/build/three.module.js';
const gt = globalThis as any; gt.window = new EventTarget(); gt.document = new EventTarget(); gt.innerWidth = 1280; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
const R0 = '/home/user/troy/';
const { bench } = await import(R0 + 'tools/sim.ts'); const { Input } = await import(R0 + 'src/game/input.ts'); const { Eye } = await import(R0 + 'src/game/camera.ts'); const { Hand } = await import(R0 + 'src/game/player.ts'); const { Hands, NATURES } = await import(R0 + 'src/dev/hands.ts'); const { DIFFS } = await import(R0 + 'src/combat/war.ts'); const { TROOPS, muster, HEROKIT, musterHero } = await import(R0 + 'src/game/troops.ts'); const { Brain } = await import(R0 + 'src/ai/brain.ts'); const { Rng, rnd, wrapAngle } = await import(R0 + 'src/core/math.ts'); const { ST } = await import(R0 + 'src/combat/fighter.ts');
export const run = (you: string, foe: string, N: number, dif: number, pol: string, R: number, arms?: string, seed = 0) => {
  const { W } = bench(); W.diff = DIFFS[dif]; const rng = new Rng(5 + seed), ev: any = { sw: 0, hit: 0, blk: 0, beat: 0, perf: 0, took: 0, ward: 0, fin: 0, sever: 0, tk: 0, dealt: 0, pblk: 0, glance: 0, dent: 0, thru: 0, bare: 0 }; const how: any = {};
  W.h = { swung: (f: any) => { if (f.player) ev.sw++; }, hit: (h: any, f: any) => { if (h.by?.player) { ev.hit++; ev.dealt += h.dmg; how[h.place] = (how[h.place] ?? 0) + 1; ev[h.met === 'through' ? 'thru' : h.met ?? 'bare']++; if (h.severed >= 0) ev.sever++; } if (f.player) { ev.took++; ev.tk += h.dmg; } }, blocked: (by: any, att: any, p: boolean) => { if (by.player) { ev.ward++; if (p) ev.perf++; } else { ev.blk++; if (p) ev.pblk++; } }, beat: (f: any) => { if (f.player) ev.beat++; }, finishing: (P: any) => { const by = P.f, id = P.s.id; if (by.player) { ev.fin++; how[id] = (how[id] ?? 0) + 1; } else ev.pfin = (ev.pfin ?? 0) + 1; } };
  const make = (id: string, side: number, x: number, z: number, yaw: number, a?: string) => { const hero = id in HEROKIT, m = hero ? musterHero(id) : muster(TROOPS[id], rng, 1, a), f = W.add(m.kit, side, { name: id + side, parent: 'x', town: 'y', side: side ? 'trojan' : 'achaean', people: '', weapon: '' }, m.traits, m.voice, x, z, yaw)!; f.missiles = m.missiles; f.linen = m.linen; f.gift = id; if (hero) f.hero = id; return f; };
  const I = new Input(new EventTarget() as any), eye = new Eye(), cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 1000); let hand: any = null, wins = 0, left = 0, lens = 0, kills = 0; const say = process.env.LOG === '1';
  for (let k = 0; k < R; k++) {
    rnd.s = 77 + k * 131 + seed * 7; const p = make(you, 0, 0, 0, 0, arms); p.linen = 2; p.hpMax = W.diff.life * p.tr.tough; p.hp = p.hpMax; if (!hand) hand = new Hand(p, I, eye, W); else hand.into(p); eye.reset(p, 0); for (let i = 0; i < N; i++) { const a = (i - (N - 1) / 2) * 0.35, f = make(foe, 1, Math.sin(a) * 6, Math.cos(a) * 6, Math.PI + a); new Brain(f); }
    const H = NATURES[pol] ? new Hands(NATURES[pol], I, eye, W, k + 3) : null; let t = 0, tick = 0; const dt = 1 / 60, set = (a: string, on: boolean) => I.act(a, on);
    while (t < 90 && p.alive && W.men.some((m: any) => m.side === 1 && m.up)) {
      I.poll(dt); if (H) { H.update(dt, hand); } else {
        for (const a of ['forward', 'back', 'left', 'right', 'sprint', 'use', 'dodge', 'kick', 'bash', 'thrust', 'over', 'attack', 'block']) set(a, false);
        let T: any = null; for (const m of W.men) if (m.side === 1 && m.up && (!T || p.dist(m) < p.dist(T))) T = m; const d = T ? p.dist(T) : 9; if (T) { const w = Math.atan2(T.x - eye.pos.x, T.z - eye.pos.z); eye.yaw = wrapAngle(eye.yaw + wrapAngle(w - eye.yaw) * 0.3); eye.pitch += (0.12 - eye.pitch) * 0.2; }
        tick++; const on = (n: number) => tick % n < 2; if (d > p.reach + 0.1) set('forward', true);
        if (d < p.reach + 0.6) switch (pol) {
          case 'mash': if (on(9)) set('attack', true); break; // clicks 6.7/s
          case 'slow': if (on(27)) set('attack', true); break;
          case 'thrustmash': if (on(12)) set('thrust', true); break;
          case 'overmash': if (on(12)) set('over', true); break;
          case 'kickmash': if (on(40)) set('kick', true); else if (on(9)) set('attack', true); break;
          case 'kickonly': if (on(9)) set('kick', true); break;
          case 'bashmash': if (on(40)) set('bash', true); else if (on(9)) set('attack', true); break;
          case 'turtle': set('block', true); break;
          case 'blockhit': { const h = hand.threat; if (h || T.s === ST.wind || T.s === ST.strike) set('block', true); else if (on(9)) set('attack', true); break; }
          case 'heavy': set('attack', tick % 70 < 50); break;
          case 'beatbot': if (p.s === ST.free ? on(4) : p.s === ST.recover && Math.abs(p.t - 0.12) < 0.02) set('attack', true); break;
          case 'dodgehit': if (tick % 60 < 2) { set('left', true); set('dodge', true); } else if (on(9)) set('attack', true); break;
        } if (pol === 'leap' ) { if (d > 3.2) { set('sprint', true); set('forward', true); if (d < 6.4 && Math.hypot(p.vx, p.vz) > 3.4) set('dodge', true); } else { set('forward', false); set('back', true); set('sprint', true); } }
        if (W.pairs.victim(p) && !process.env.NOFIN) set('use', true); }
      if (I.hit('use') && W.pairs.victim(p)) p.i.finish = true; hand.update(dt); W.update(dt); eye.update(dt, p, { x: I.lookX, y: I.lookY }, W.sol, cam); I.done(dt); t += dt; }
    lens += t; kills += p.kills; if (p.alive && t < 90) { wins++; left += p.hp / p.hpMax; } for (const a of ['attack', 'block']) I.act(a, false); for (const f of [...W.men, ...W.fallen]) W.remove(f); W.litter.clear(); W.missiles.clear(); }
  const q = (n: number) => (n / R).toFixed(1);
  return `${pol.padEnd(10)} ${you}${arms ? '(' + arms + ')' : ''} v ${N} ${foe} @${W.diff.id}: win ${wins}/${R} ${(lens / R).toFixed(0)}s hp ${(100 * left / Math.max(1, wins)).toFixed(0)}% k${q(kills)} | sw ${q(ev.sw)} hit ${q(ev.hit)} blk ${q(ev.blk)}(p${q(ev.pblk)}) beat ${q(ev.beat)} fin ${q(ev.fin)} sever ${q(ev.sever)} dmg/hit ${(ev.dealt / Math.max(1, ev.hit)).toFixed(0)} | took ${q(ev.took)}x${(ev.tk / Math.max(1, ev.took)).toFixed(0)} ward ${q(ev.ward)}(p${q(ev.perf)}) met g${ev.glance} d${ev.dent} t${ev.thru} b${ev.bare} ${JSON.stringify(how)} pfin ${ev.pfin ?? 0}`;
};
if (process.argv[1]?.endsWith('x.ts')) { const [you, foe, n, d, pols, r, arms] = process.argv.slice(2); for (const D of d.split(',')) for (const P of pols.split(',')) console.log(run(you, foe, +n, +D, P, +r, arms)); }
