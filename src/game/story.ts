// Things that happen one after another: a script that is walked through a little every frame, and what it needs to set a scene.
import { clamp, Rng, sat } from '../core/math.ts';
import type { Mood } from '../audio/api.ts';
import type { Fighter } from '../combat/fighter.ts';
import type { Task } from './battle.ts';
import type { Shot } from './camera.ts';
import type { Hour, Person } from './deeds.ts';
import type { Game, Mode } from './game.ts';
import { Kleos } from './kleos.ts';
import { ask, read } from '../ui/talk.ts';
import type { Menu } from '../ui/menu.ts';
import { Paths } from '../ai/path.ts';
import type { Goal } from '../ui/hud.ts';

/** Yields once a frame and is told how long the frame was. */
export type Script<T = void> = Generator<void, T, number>;
/** Everyone on this stage knows his way about. */
export function streets(g: Game) { const P = new Paths(g.world.sol, (x, z) => g.world.y(x, z)), said = new WeakMap<Fighter, { t: number; x: number; z: number; p: [number, number] | null }>(); g.paths = P; g.ticks.push((dt) => P.update(dt)); g.W.nav = (f, x, z) => { const q = said.get(f), T = g.W.time; if (q && T - q.t < 0.22 && Math.abs(q.x - x) + Math.abs(q.z - z) < 1.5 && (!q.p || Math.hypot(q.p[0] - f.x, q.p[1] - f.z) > 0.5)) return q.p; const p = P.next(f.x, f.y, f.z, x, z); said.set(f, { t: T + g.army.rng.next() * 0.08, x, z, p }); return p; }; }
export class Teller {
  readonly g: Game; readonly m: Menu; readonly tasks: Task[] = []; private key = ''; readonly rng: Rng; private asks: { text: string; r: number; x: number; z: number; f: () => void; y?: number }[] = []; private hot: { text: string; f: () => void } | null = null; readonly made: Fighter[] = [];
  constructor(g: Game, m: Menu, seed = 5) { this.g = g; this.m = m; this.rng = new Rng(seed); }
  get p() { return this.g.hand.f; }
  *wait(s: number): Script { let t = 0; while (t < s) t += yield; }
  /** False when it never happened. */
  *until(f: () => boolean, max = 1e9): Script<boolean> { let t = 0; while (!f()) { t += yield; if (t > max) return false; } return true; }
  *wed<T>(p: Promise<T>): Script<T> { let v: T | undefined, ok = false; void p.then((q) => { v = q; ok = true; }); while (!ok) yield; return v as T; }
  say(who: string, line: string, secs = 0) { this.g.hud.say(who, line, secs); }
  *ask(text: string, o: { say: string; note?: string }[], who = ''): Script<number> { return yield* this.wed(ask(this.m, text, o, who)); }
  *read(title: string, paras: string[], button?: string): Script<number> { return yield* this.wed(read(this.m, title, paras, button)); }
  // ---- what is to be done
  task(id: string, text: string, o: Partial<Task> = {}): Task { const t: Task = Object.assign(Object.create(null) as object, { id, text, state: 'on' as const }, o) as Task; this.tasks.push(t); if (this.tasks.length > 3) this.tasks.shift(); return t; }
  show() { const g: Goal[] = []; for (const t of this.tasks) if (t.state !== 'later') { g.push({ text: t.text, note: t.note, state: t.state, part: t.part }); const m = t.state === 'on' ? t.mark?.() : null; if (m) this.g.hud.point(t.id, ...m); else this.g.hud.unpoint(t.id); } const k = JSON.stringify(g, (_, v) => (typeof v === 'number' ? Math.round(v * 40) : v)); if (k !== this.key) { this.key = k; this.g.hud.setGoals(g); } }
  // ---- things to be done with the use key
  /** Offer something at a place until it is taken. */
  offer(text: string, x: number, z: number, r: number, f: () => void, y?: number) { const o = { text, x, z, r, f, y }; this.asks.push(o); return () => { const i = this.asks.indexOf(o); if (i >= 0) this.asks.splice(i, 1); }; }
  *use(text: string, at: () => [number, number], r0 = 1.8): Script { let done = false; const r = r0 + 0.9 /* a fence or a stool may stand between him and it */, [x, z] = at(), o = { text, x, z, r, f: () => { done = true; } }; this.asks.push(o); while (!done) { const [a, b] = at(); o.x = a; o.z = b; yield; } this.asks.splice(this.asks.indexOf(o), 1); }
  /** Something that takes time: he must stay with it, and nobody must stop him. */
  *work(text: string, at: () => [number, number], secs: number, r = 1.9, act = 'haul', bar?: Task): Script { let k = 0; const g = this.g; for (;;) { const [x, z] = at(); let go = false; const off = this.offer(text, x, z, r, () => { go = true; }); try { while (!go) yield; } finally { off(); } const p = this.p, hp = p.hp; p.a.c.act = act; p.a.c.actT = 0; while (k < secs) { const dt = yield; if (!p.alive || p !== this.p) break; k += dt; if (bar) bar.part = k / secs; if (Math.hypot(p.vx, p.vz) > 1.2 || p.hp < hp - 3 || g.input.hit('attack') || g.input.hit('dodge')) break; if (p.a.c.act !== act) p.a.c.act = act; } if (p.a.c.act === act) p.a.c.act = ''; if (k >= secs) return; } }
  prompt() { const p = this.p; this.hot = null; let bd = 9; for (const o of this.asks) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < o.r && d < bd && (o.y === undefined || Math.abs(o.y - p.y) < 2)) { bd = d; this.hot = o; } } return this.hot ? this.hot.text : null; }
  useNow() { this.hot?.f(); return !!this.hot; }
  // ---- people and places
  man(id: string, side: number, x: number, z: number, yaw: number, o: Parameters<Game['man']>[5] = {}) { const f = this.g.man(id, side, x, z, yaw, o); this.made.push(f); return f; }
  near(x: number, z: number, r: number) { return Math.hypot(this.p.x - x, this.p.z - z) < r; }
  mark(kind: string, id?: string): [number, number, number, number] { const m = this.g.world.mark(kind, id); return m ? [m.x, m.z, m.yaw, m.y] : [0, 0, 0, 0]; }
  /** Walk him there and wait till he has come. */
  send(f: Fighter, x: number, z: number, run = false, yaw?: number) { const B = f.brain; if (!B) return; B.duty = 'march'; B.goal = { x, z, r: 0.7, run, yaw }; B.act = ''; }
  *change(build: () => unknown, line = ''): Script { const g = this.g; let ok = false; void (async () => { await g.fade(1, 0.6); if (line) g.hud.verse(line, true); ok = true; })(); while (!ok) yield; build(); g.play(); void g.fade(0, 1.2); yield; }
  shot(s: Omit<Shot, 't'>) { this.g.eye.play({ ...s, t: 0 }); }
}
/** A time at Troy with nobody's army in it: whoever writes the script says what happens. */
export abstract class Story implements Mode {
  abstract readonly id: string; readonly g: Game; readonly m: Menu; readonly T: Teller; protected play: Script | null = null; onOver: (() => void) | null = null; t = 0; mood: [Mood, number?] = ['eve', 0.3]; quiet = 4.6; ended = false;
  constructor(g: Game, m: Menu, seed = 5) { this.g = g; this.m = m; this.T = new Teller(g, m, seed); }
  abstract script(): Script;
  /** Clear the ground, choose the light, step into somebody. */
  protected open(o: { id: string; side: number; x: number; z: number; yaw: number; hour: Hour; alt?: boolean; arms?: string; y?: number; where: string; battle: string; turning?: boolean; mode?: 'song' | 'walk' | 'long_war'; person?: Person; peace?: boolean; f?: (g: Game) => Fighter }) { const g = this.g; g.clear(); g.setHour(o.hour, o.turning ? g.save.kills + 3 : 3, o.turning); const f = o.f?.(g) ?? g.man(o.id, o.side, o.x, o.z, o.yaw, { alt: o.alt, arms: o.arms, person: o.person, brain: false }); if (o.y !== undefined) f.place(o.x, o.z, o.yaw, o.y); f.brain = null; g.begin(this, new Kleos({ you: f.who, mode: o.mode ?? 'song', seed: 5, hour: o.hour, where: o.where, battle: o.battle })); g.become(f, { kleos: false, yaw: o.yaw }); g.hand.peace = !!o.peace; streets(g); this.play = this.script(); return f; }
  update(dt: number) { this.t += dt; if (this.play && !this.ended) { const r = this.play.next(dt); if (r.done) { this.play = null; } } this.tick(dt); this.T.show(); }
  protected tick(dt: number) { void dt; }
  prompt() { return this.T.prompt(); }
  use() { return this.T.useNow(); }
  music(): [Mood, number?] { return this.mood; }
  finish() { if (this.ended) return; this.ended = true; this.onOver?.(); }
  heir() { return null; }
  over() { this.finish(); }
  end() { this.g.hand.peace = false; this.g.hand.frozen = false; this.g.W.sport = false; this.g.W.onYield = null; this.g.hud.unpointAll(); }
}
void clamp; void sat;
