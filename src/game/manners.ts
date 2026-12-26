// How people take it: being run into, being shouted at, having a sword waved over their bread; and being asked what a game is worth.
import { rnd } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Folk } from './people.ts';
import type { Game } from './game.ts';

const SAY = {
  bump: [
    ['Watch where you’re going!', 'Slow down.', 'Are we under attack? Then walk.', 'Hey! Look out!', 'Careful. I’m still hurt.', 'What’s wrong? Is it the Trojans?', 'Get off me!'],
    ['Watch where you’re going!', 'What is it? Have they broken in?', 'Please, slow down.', 'Careful! You nearly knocked me over.', 'Save it for the Greeks.', 'You frightened me. I thought that they were inside.', 'Go round me, soldier.'],
  ],
  spill: [['I carried that all the way from the river!', 'That was for the wounded!'], ['That was all the oil we had left!', 'Look what you’ve done! That was our food!']],
  arm: [['Put that away!', 'What are you doing? I’m on your side!', 'Save it for the Trojans.'], ['Put it away! There are children here!', 'Please, don’t hurt us!', 'What’s wrong with you? Put it down!']],
  cry: [['What is it? Are they attacking?', 'Quiet! There are wounded men asleep here.', 'Stop shouting!'], ['Are they over the wall?', 'Don’t shout like that in here. You’ll start a panic.', 'What’s happened?']],
  warn: [['That’s enough. Stop it, or you’re leaving.', 'You. Calm down. I won’t tell you again.'], ['That’s enough, soldier. These people have been through enough.', 'Stop it now, or I’ll have you taken out of here.']],
  out: ['The guards take you back to your ship. You’ve caused enough trouble for one night.', 'The city watch takes you to the gate and sends you home for the night.'],
};
/** Keeps count of what people have had to put up with. */
export class Manners {
  private g: Game; private F: Folk; private cool = new Map<Fighter, number>(); private t = 0; private quiet = 0; private was = 0; /** rises with every offence, and is slowly forgotten */ cross = 0; private warned = 0; onOut: (() => void) | null = null;
  constructor(g: Game, F: Folk) { this.g = g; this.F = F; }
  private people() { const o: Fighter[] = []; for (const q of this.F.list) if (q.f && q.f.alive && !q.f.gone) o.push(q.f); for (const q of this.F.goers) if (!q.f.gone) o.push(q.f); return o; }
  private say(f: Fighter, l: readonly string[], force = 0.5) { const g = this.g; g.snd?.cry(force > 0.6 ? 'effort' : 'breath', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force }); if (this.quiet > 0) return; this.quiet = 3.5; g.hud.say(f.who.name || (f.who.daughter ? 'A woman' : 'A man'), l[Math.floor(rnd.next() * l.length)]); }
  private offend(n: number, by: Fighter) {
    this.cross += n; const s = this.F.side; if (this.cross > 2.5 && !this.warned) { this.warned = 1; this.quiet = 0; this.say(by, SAY.warn[s]); this.g.hud.hint('You’re causing trouble. The guards will throw you out if you go on.', 4); } else if (this.cross > 5) { this.cross = 0; this.warned = 0; this.g.hud.verse(SAY.out[s], true); this.onOut?.(); }
  }
  update(dt: number, free: boolean) {
    const g = this.g, p = g.hand.f, s = this.F.side, I = g.input; this.t += dt; this.quiet -= dt; this.cross = Math.max(0, this.cross - dt * 0.028); if (this.cross < 1) this.warned = 0; const all = this.people(), v = Math.hypot(p.vx, p.vz);
    for (const f of all) {
      const d = f.dist(p); if (Math.abs(f.y - p.y) > 1.4) continue; /* heads turn */ if (d < 3.4 && !f.gaze && f.brain?.act !== 'sleep') f.gaze = p; else if (f.gaze === p && d > 4.6) f.gaze = null;
      if (!free || d > 0.86 || v < 3.6 || (this.cool.get(f) ?? 0) > this.t || (p.vx * (f.x - p.x) + p.vz * (f.z - p.z)) < v * d * 0.45) continue; this.cool.set(f, this.t + 5); f.kx += p.vx * 0.55; f.kz += p.vz * 0.55; const w = f.a.worn.findIndex((n) => n.startsWith('load')); p.vx *= 0.35; p.vz *= 0.35;
      if (w >= 0) { f.a.shed(f.a.worn[w], [p.vx * 0.8, 1.4, p.vz * 0.8], 3); f.a.c.act = 'gather'; f.a.c.actT = 0; g.snd?.play('land', { x: f.x, y: f.y, z: f.z, gain: 0.9 }); if (f.brain) { f.brain.duty = 'still'; f.brain.act = 'gather'; } this.say(f, SAY.spill[s], 0.7); this.offend(1.4, f); }
      else { if (f.s === ST.free) f.flinch(0.5); this.say(f, SAY.bump[s], 0.7); this.offend(0.8, f); }
    }
    if (!free) return; const near = (r: number) => all.filter((f) => f.dist(p) < r && f.brain?.act !== 'sleep').sort((a, b) => a.dist(p) - b.dist(p));
    if (I.hit('attack') || I.hit('thrust')) { const l = near(5.5); if (l.length && p.a.weapon) { for (const f of l.slice(0, 5)) if (f.s === ST.free) { const q = f.dist(p) || 1; f.kx += (f.x - p.x) / q * 1.6; f.kz += (f.z - p.z) / q * 1.6; f.gaze = p; } this.say(l[0], SAY.arm[s]); this.offend(0.7, l[0]); } }
    const c = g.hand.cryT; if (c > this.was + 1) { const l = near(15); for (const f of l) f.gaze = p; if (l.length) { this.say(l[0], SAY.cry[s]); this.offend(0.6, l[0]); } } this.was = c;
  }
}
/** What to put up before a game: how hard the other tries, and what is won or lost by it. */
export interface Stake { say: string; note: string; /** added to his skill */ hard: number; win: 'fame+1' | 'whetted' | 'favour' | null; lose: 'morale-1' | null }
export const STAKES: Stake[] = [
  { say: 'Just for fun', note: 'Nothing to win and nothing to lose.', hard: 0, win: null, lose: null },
  { say: 'Play for a whetstone', note: 'He tries harder. If you win, your blade is sharper in the next battle. If you lose, you have less stamina.', hard: 0.14, win: 'whetted', lose: 'morale-1' },
  { say: 'Play for honour', note: 'He tries his hardest. If you win, you become better known. If you lose, you start the next battle with less stamina.', hard: 0.3, win: 'fame+1', lose: 'morale-1' },
];
