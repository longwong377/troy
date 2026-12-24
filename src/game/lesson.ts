// A house without a roof, two sticks, and a man who has had nine years of this.
import { wrapAngle } from '../core/math.ts';
import type { Mood } from '../audio/api.ts';
import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import type { Game } from './game.ts';
import type { Action } from './input.ts';
import { hint, LESSON, type LessonStep } from './lore/ui.ts';
import { type Script, Story } from './story.ts';
import type { Menu } from '../ui/menu.ts';

/** left out unless asked for */
const LATER = new Set(['heavy', 'point', 'low', 'throw', 'bind', 'shout']);
const X = -64, Z = 84, Q = Math.PI;
export class Lesson extends Story {
  readonly id = 'lesson'; private pal!: Fighter; private got: { by: 'me' | 'him'; H?: Hurt; what: string }[] = []; private idleT = 24; private n = 0; private swing: 'none' | 'slash' | 'over' | 'thrust' = 'none'; private swingT = 0;
  constructor(g: Game, m: Menu) { super(g, m, 3); }
  start() {
    const g = this.g; g.world.raze('house'); g.world.build('house', 4, (b) => { const y = g.world.y(X, Z); b.at(X, y - 0.1, Z, 0.2, () => { b.use('plaster', [0.62, 0.52, 0.4]); const W = (x0: number, z0: number, x1: number, z1: number, h: number) => b.box(x0, -0.3, z0, x1, h, z1, { bevel: 0.03 }); W(-5.6, -5.2, 5.6, -4.7, 2.5); W(-5.6, -4.7, -5.1, 3.2, 1.9); W(5.1, -4.7, 5.6, 0.4, 2.7); W(5.1, 2.0, 5.6, 5.2, 1.3); W(-5.6, 4.7, -1.2, 5.2, 0.9); W(1.2, 4.7, 5.1, 5.2, 1.6); b.use('timber', [0.3, 0.2, 0.13]); b.box(5.12, 0, 0.42, 5.5, 2.4, 0.62); b.box(5.12, 0, 1.8, 5.5, 2.4, 2.0); b.box(5.05, 2.4, 0.3, 5.55, 2.62, 2.1); b.box(-3.6, 0, -3.2, -3.35, 1.9, -2.95); b.use('ashlar', [0.5, 0.46, 0.4]); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; b.box(3 + Math.cos(a) * 0.8 - 0.2, 0, -2.6 + Math.sin(a) * 0.8 - 0.2, 3 + Math.cos(a) * 0.8 + 0.2, 0.5 + (i % 3) * 0.06, -2.6 + Math.sin(a) * 0.8 + 0.2, { bevel: 0.05 }); } }); }, true);
    this.open({ id: 'argive', side: 0, x: X, z: Z + 1.9, yaw: Q, hour: 'gold', arms: 'shaft+aspis+dagger', where: 'a house by the river', battle: 'the lesson' }); const f = this.g.hand.f; for (const n of [...f.a.worn]) if (/open|corinth|conical|greave|crest|tail/.test(n)) f.a.shed(n, [0, 0, 0], 0.01); g.W.litter.clear(); f.a.arm('xiphos'); f.a.arm('club'); f.linen = 5; f.hpMax = f.hp = 100;
    this.pal = this.T.man('argive', 1, X, Z - 1.6, 0, { arms: 'club+aspis', person: { name: LESSON.friend, parent: 'Lykon', town: 'Phylace', side: 'achaean', people: 'Argive', weapon: 'stick' }, traits: { skill: 0.5, tough: 1.3 }, kit: { body: 3, look: { hair: [0.5, 0.48, 0.45], beard: 0.9 } } }); const B = this.pal.brain!; B.aware = false; B.will = (dt) => this.him(dt); g.W.sport = true; g.hud.title('The Lesson', LESSON.place, 4); return this;
  }
  hurt(h: Hurt) { this.got.push({ by: 'him', H: h, what: h.kind }); }
  protected tick(dt: number) {
    const f = this.pal, p = this.g.hand.f; if (!f || !f.alive) return; if (f.hp < f.hpMax * 0.4) f.hp = f.hpMax; if (p.hp < p.hpMax * 0.35) p.hp = p.hpMax * 0.6; f.bleed = 0; p.st = Math.max(p.st, 30); 
    this.idleT -= dt; if (this.idleT < 0 && !this.g.hud.speaking) { this.idleT = 40 + this.T.rng.next() * 25; this.T.say(LESSON.friend, this.T.rng.pick(LESSON.idle)); }
  }
  /** He turns with you, and swings when he is told to. */
  private him(dt: number) {
    const f = this.pal, p = this.g.hand.f, i = f.i, w = Math.atan2(p.x - f.x, p.z - f.z), d = f.dist(p); i.guard = this.swing !== 'none' || this.shut; i.yaw = f.yaw + wrapAngle(w - f.yaw) * Math.min(1, dt * 6); i.pitch = 0.05; if (this.shut) { i.block = f.s === ST.free; i.wy = 0; i.wx = 0; return; } if (this.swing === 'none') return; f.target = p; if (d > f.reach - 0.05) { i.mx = Math.sin(w) * 0.55; i.mz = Math.cos(w) * 0.55; } else if (d < 0.9) { i.mx = -Math.sin(w) * 0.4; i.mz = -Math.cos(w) * 0.4; } this.swingT -= dt; if (this.swingT <= 0 && d < f.reach + 0.25 && f.s === ST.free && p.up) { i.atk = this.swing === 'over' ? 'slash' : this.swing; i.dx = this.swing === 'over' ? 0.1 : this.n++ % 2 ? 1 : -1; i.dy = this.swing === 'over' ? -1 : -0.15; i.hold = true; this.swingT = 2.7; } if (f.s === ST.wind) i.hold = f.t < f.windT * (1.35 + this.lag);
  }
  private shut = false;
  private name = (a: Action) => this.g.input.name(a); /** how much longer he holds his blow back for a slow pupil */ private lag = 0; private skip = false;
  *script(): Script {
    const T = this.T, g = this.g, W = g.W, f = () => this.pal, p = () => g.hand.f; const h0 = W.h.blocked, hit0 = W.h.hit; let blocks = 0, perfect = 0, hits: { kind: string; dx: number; power: number; place: string }[] = [], rolled = 0; W.h.blocked = (by, att, perf) => { h0?.(by, att, perf); if (by.player) { blocks++; if (perf) perfect++; } }; W.h.hit = (H, t) => { hit0?.(H, t); if (t === f()) hits.push({ kind: p().blow.kind, dx: p().blow.dx, power: p().blow.power, place: H.place }); }; this.undo = () => { W.h.blocked = h0; W.h.hit = hit0; };
    yield* T.wait(1.2); for (const l of LESSON.open) T.say(LESSON.friend, l); yield* T.until(() => !g.hud.speaking, 14);
    const done = new Map<string, () => Script<boolean>>(); const S = this; const wait = (c: () => boolean, max = 1e9) => T.until(c, max);
    done.set('walk', function* () { let a = 0, last = Math.atan2(p().x - f().x, p().z - f().z); yield* wait(() => { const q = Math.atan2(p().x - f().x, p().z - f().z); a += Math.abs(wrapAngle(q - last)); last = q; return a > 4.4; }); return true; });
    done.set('sides', function* () { let l = 0, r = 0; hits = []; while (!(l && r)) { for (const h of hits) if (h.kind === 'slash') { if (h.dx > 0) r++; else l++; } hits = []; yield; } return true; });
    done.set('heavy', function* () { hits = []; return yield* wait(() => hits.some((h) => h.power > 0.55)); }); done.set('point', function* () { hits = []; return yield* wait(() => hits.some((h) => h.kind === 'thrust' || h.kind === 'over')); });
    done.set('guard', function* () { blocks = 0; S.swing = 'slash'; S.swingT = 1.4; yield* wait(() => blocks >= 2); return true; }); done.set('turn', function* () { perfect = 0; S.swing = 'slash'; for (let k = 0; k < 4; k++) { if (yield* wait(() => perfect >= 1, 22)) return true; S.lag += 0.35; T.say(LESSON.friend, S.T.rng.pick(LESSON.slower)); } return false; }); done.set('answer', function* () { hits = []; S.swing = 'slash'; let at = -9, n = perfect, b = blocks; yield* wait(() => { if (perfect > n || blocks > b) { n = perfect; b = blocks; at = S.t; hits = []; } return hits.length > 0 && S.t - at < 1.5 + S.lag; }, 70); return hits.length > 0 && S.t - at < 1.6 + S.lag; });
    done.set('beat', function* () { S.swing = 'none'; p().flow = 0; return yield* wait(() => p().flow >= 2, 80); });
    done.set('shield', function* () { S.swing = 'none'; S.shut = true; yield* wait(() => f().s === ST.reel || f().s === ST.down); S.shut = false; return true; });
    done.set('aside', function* () { S.swing = 'over'; S.swingT = 1.6; let was = false; rolled = 0; yield* wait(() => { const on = p().s === ST.dodge || p().s === ST.roll; if (on && !was && (f().s === ST.wind || f().s === ST.strike)) rolled++; was = on; return rolled > 0; }, 60); return rolled > 0; });
    done.set('low', function* () { S.swing = 'none'; hits = []; return yield* wait(() => hits.some((h) => /thigh|shin|knee|foot/.test(h.place)), 90); }); done.set('throw', function* () { p().a.arm('javelin'); p().missiles = 3; g.input.flickX = 0; yield* wait(() => p().a.weapon !== 'javelin' || W.missiles.air.length > 0, 70); yield* T.wait(1); return yield* wait(() => p().a.weapon !== null && p().a.weapon !== 'dagger', 40); });
    done.set('bind', function* () { p().linen = Math.max(2, p().linen); p().bleed = Math.max(1.6, p().bleed); const n = p().linen; return yield* wait(() => p().linen < n || p().bleed <= 0.05); }); done.set('shout', function* () { g.hand.cryT = 0; return yield* wait(() => g.hand.cryT > 7, 40); });
    done.set('mercy', function* () { W.knock(f(), 0, 0.2, 1, 90, 30); f().downT = 0; let c = -1; const off = T.offer('Put the stick to his throat', f().x, f().z, 2.6, () => { c = 1; }); const t0 = S.t; while (c < 0) { yield; f().T = 60; if (S.t - t0 > 3 && f().dist(p()) > 3.4) c = 0; } off(); f().T = 0; yield* T.wait(0.6); return true; });
    const one = function* (s: LessonStep): Script {
      const fn = done.get(s.id); if (!fn) return; S.skip = false; S.lag = Math.min(S.lag, 0.7); yield* T.until(() => !g.hud.speaking, 9); T.say(LESSON.friend, s.say); const text = hint(s.hint, S.name), t = T.task(s.id, text); let nag = 22, t1 = 0, off: (() => void) | null = null; const run = fn(); let r = run.next(); while (!r.done && !S.skip) { const dt = yield; nag -= dt; t1 += dt; if (t1 > 14 && !off && s.id !== 'mercy') { const f0 = f(); off = T.offer('Ask him to go on to the next thing', f0.x, f0.z, s.id === 'throw' ? 2 : 3.4, () => { S.skip = true; }); } if (nag < 0) { nag = 26; T.say(LESSON.friend, s.again); } r = run.next(dt); } off?.(); const well = !S.skip && r.value !== false; t.state = well ? 'done' : 'lost'; if (well) g.snd?.play('ui_ok', { gain: 0.5 }); S.swing = 'none'; S.shut = false; yield* T.wait(0.5); g.hud.hush(); T.say(LESSON.friend, well ? s.well : T.rng.pick(LESSON.passed)); yield* T.wait(1.6);
    };
    let more = false; for (const s of LESSON.steps) {
      if (LATER.has(s.id) && !more) continue; if (s.id === 'mercy' && !more) { const i = yield* T.ask('That’s the bones of it. There’s more, if you’ve an hour: the point, the heavy blow, throwing, binding yourself up. Or you can learn those from people who mean it.', [{ say: 'Show me the rest', note: 'Six more things' }, { say: 'One last thing, then' }], LESSON.friend); if (i === 0) { more = true; for (const q of LESSON.steps) if (LATER.has(q.id)) yield* one(q); more = false; } }
      yield* one(s); }
    this.mood = ['eve', 0.5]; for (const l of LESSON.close) T.say(LESSON.friend, l); yield* T.until(() => !g.hud.speaking, 26); g.save.lesson = true; g.keep(); this.undo?.(); void this.m.leave();
  }
  private undo: (() => void) | null = null;
  music(): [Mood, number?] { return ['eve', 0.3]; }
  heir() { return null; }
  over() { void this.m.leave(); }
  end() { super.end(); this.undo?.(); this.undo = null; this.g.world.raze('house'); }
}
