// The game without a person: index.html?dev&mode=battle … drives the real loop on a clock of its own, with a scripted pair of hands.
import { Battle, type Setup } from '../game/battle.ts';
import type { Game } from '../game/game.ts';
import { Hands, NATURES } from './hands.ts';

export interface Bench { game: Game; battle: Battle | null; run(secs: number, o?: { dt?: number; bot?: boolean; every?: () => void }): Record<string, unknown>; shot(): void; state(): Record<string, unknown>; [k: string]: unknown }
let hands: Hands | null = null, nature = 'average';
/** The scripted player: human reflexes, no imagination. */
export function botPlay(g: Game, dt: number) {
  const p = g.hand?.f; if (!p) return; if (!hands) { hands = new Hands(NATURES[nature], g.input, g.eye, g.W, 5); hands.walk = (f) => { const A = g.army, l = A.laneAt(f.x, f.z), foe = A.lead(l, 1 - f.side) ?? A.bands.find((b) => b.side !== f.side && b.state !== 'gone' && b.state !== 'rout'); return foe && g.mode && (g.mode as Battle).phase !== 'eve' ? A.at(foe.s, A.lanes[foe.lane].l) : null; }; }
  if (g.dying) { g.input.act('attack', false); g.input.act('block', false); return; } hands.update(dt, g.hand); if (g.kleos?.ready() && p.target && p.dist(p.target) < 4) g.input.act('cry', true); else g.input.act('cry', false);
}
export async function bench(g: Game, q: URLSearchParams) {
  const b: Bench = { game: g, battle: null, run(secs, o = {}) { const dt = o.dt ?? 1 / 30, n = Math.round(secs / dt), t0 = performance.now(); let worst = 0; for (let i = 0; i < n; i++) { if (o.bot !== false && g.state === 'play') botPlay(g, dt); const a = performance.now(); g.step(dt, false); worst = Math.max(worst, performance.now() - a); o.every?.(); } return { ms: +((performance.now() - t0) / n).toFixed(2), worst: +worst.toFixed(1), ...b.state() }; }, shot() { g.step(1 / 60); }, state() { const p = g.hand?.f, A = g.army; return { t: +g.time.toFixed(1), you: p ? `${p.who.name} hp ${p.hp.toFixed(0)}/${p.hpMax.toFixed(0)} st ${p.st.toFixed(0)} s${p.s} kills ${g.kleos?.rec.kills} lives ${g.kleos?.rec.lives.length} heart ${g.kleos?.heart.toFixed(2)}` : '-', awake: g.W.men.length, fallen: g.W.fallen.length, crowd: [g.crowd.count(0), g.crowd.count(1)], lost: [...A.lost], hearts: A.heart.map((h) => +h.toFixed(2)), won: A.won, lanes: A.lanes.map((l) => `${l.phase} ${l.front.toFixed(1)}`), bands: A.bands.map((x) => `${x.side ? 'T' : 'A'}${x.lane} ${x.troop} ${x.state} ${x.alive}/${x.n0} m${x.morale.toFixed(2)} s${x.s.toFixed(0)}`), ring: A.ring ? `${A.ring.a.who.name} v ${A.ring.b.who.name}${A.ring.over ? ' over' : ''}` : null }; } };
  (window as unknown as { bench: Bench }).bench = b; g.set.dynamic = false; cancelLoop(g);
  if (q.get('mode') === 'battle') { nature = q.get('nature') ?? 'average'; if (q.has('diff')) { g.set.difficulty = +q.get('diff')!; g.apply(); } b.battle = new Battle(g, setup(q)); b.battle.start(); g.state = 'play'; g.input.enabled = true; g.hud.show(true); }
}
/** Stops the page's own clock so that only the bench moves time. */
function cancelLoop(g: Game) { (g as unknown as { frame: () => void }).frame = () => {}; }
export function setup(q: URLSearchParams): Setup {
  const n = +(q.get('n') ?? 40), you = q.get('you') ?? 'argive', side = +(q.get('side') ?? 0), ground = q.get('ground') ?? 'plain', lanes = ground === 'ford' || ground === 'south' ? 1 : ground === 'hills' ? 2 : 3; const pick = (l: string[], i: number) => l[i % l.length], A = ['argive', 'myrmidon', 'mycenaean'], T = ['trojan', 'dardanian', 'thracian'], a = [], t = []; for (let i = 0; i < lanes; i++) { a.push({ troop: pick(A, i), n, lane: i }); t.push({ troop: pick(T, i), n, lane: i }); } a.push({ troop: 'cretan', n: 16, lane: 0 }); t.push({ troop: 'lycian', n: 16, lane: lanes - 1 });
  return { ground, hour: (q.get('hour') ?? 'morning') as Setup['hour'], seed: +(q.get('seed') ?? 7), you: { id: you, side }, a, t, heroes: [(q.get('ha') ?? '').split(',').filter(Boolean) as never[], (q.get('ht') ?? '').split(',').filter(Boolean) as never[]], captains: [1, 2], title: 'A battle on the plain', rec: {}, open: (q.get('open') ?? 'stand') as Setup['open'], rear: [1, 1] };
}
