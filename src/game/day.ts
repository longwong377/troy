// One day, from the first horn until dark. The line goes where it goes: whoever breaks gives up the ground, and the next hour is fought where the last one ended.
// What is lost stays lost. The dead aren't replaced, the great names who fell are not there in the afternoon, and you are as hurt as you are.
import { clamp, Rng } from '../core/math.ts';
import { el } from '../ui/hud.ts';
import { heading, type Menu, type Pick } from '../ui/menu.ts';
import { choice, say } from '../ui/pages.ts';
import { WEAPONS } from '../combat/arms.ts';
import { Battle, GROUNDS, type Setup } from './battle.ts';
import type { Hour, Person, RunRecord } from './deeds.ts';
import { ACH, count, host, TRO } from './field.ts';
import { equip, type Kept, keptOf } from './longwar.ts';
import { errandsOn } from './errands.ts';
import { follows, turning } from './turns.ts';
import { HEROES, type HeroId } from './lore/names.ts';
import { HEROKIT, TROOPS } from './troops.ts';

/** From the sea to the city. */
const LINE = ['ships', 'ford', 'plain', 'gate'] as const;
const HOURS: Hour[] = ['morning', 'noon', 'gold', 'dusk'];
const NAMED = ['The morning', 'Noon', 'The long light', 'The last of the light'];
/** What it is to come onto each of them, and to be pushed back to it. */
const SAID: Record<(typeof LINE)[number], [string, string]> = {
  ships: ['The ditch, and behind it the black sterns in a row, and behind those nothing but water. Somebody has already lit a torch.', 'There is the ditch, and the stakes, and then the ships. They have stopped running because there isn’t anywhere.'],
  ford: ['They are across the river, and have turned round in it to see who is coming.', 'You can hear the river before you see it. On the near bank old men are pushing the young ones back into a line with spear-shafts.'],
  plain: ['The middle again. You have both been here this morning; one can see where.', 'The middle again, and going the wrong way.'],
  gate: ['The wall gets taller for as long as you walk towards it. There are women on it, and they have stopped talking.', 'The gate is open just wide enough for a cart. Nobody has gone through it yet, because nobody wants to be seen going first.'],
};
/** What can be done with the half hour between. One of them. */
const PAUSES = [
  { id: 'water', name: 'Sit down, and be bandaged', note: 'You get most of your strength back, and linen for later.' },
  { id: 'line', name: 'Walk along the line', note: 'Let them see you. They’ll stand longer.' },
  { id: 'horse', name: 'Send a boy for more men', note: 'Whoever is guarding the baggage. Fresh, and not very good.' },
  { id: 'arms', name: 'Go over the dead for what they have', note: 'A whole shield, a full quiver or a spear to throw, and everything on you mended.' },
] as const;
interface State { you: Pick; person?: Person; kit: Kept | null; hp: number; /** what is left of his shield */ board: number; limb: number[]; at: number; hour: number; size: number; great: number; seed: number; /** how much of each host is still on its feet */ left: [number, number]; gone: Set<string>; rec: Partial<RunRecord>; glory: number; pause: string; ran: string[]; /** what has been asked of him already */ done: string[] }

export function wholeDay(m: Menu, o: { you: Pick; ground: string; size: number; great: number; seed: number }): Battle {
  return hourOf(m, { you: o.you, person: o.you.person, kit: null, hp: 1, board: 1, limb: [1, 1, 1, 1, 1, 1], at: (LINE as readonly string[]).includes(o.ground) ? (LINE as readonly string[]).indexOf(o.ground) : 2, hour: 0, size: o.size, great: o.great, seed: o.seed, left: [1, 1], gone: new Set(), rec: {}, glory: 0, pause: '', ran: [], done: [] });
}
/** Every other hour there is something that has to be done, and nobody has to do it twice in a day. */
function work(d: State, r: Rng): Setup['tasks'] { if (d.hour % 2 === 0) return undefined; const l = errandsOn(LINE[d.at]).filter((e) => !e.ground && !d.done.includes(e.id)); if (!l.length) return undefined; const e = r.pick(l); d.done.push(e.id); return turning(e.tasks, follows(e.id, d.you.side, d.seed + d.hour)); }
function hourOf(m: Menu, d: State): Battle {
  const g = m.g, r = new Rng(d.seed + d.hour * 101), G = GROUNDS[LINE[d.at]], side = d.you.side, lane = Math.floor(G.lanes / 2), wide = G.lanes === 1 ? 0.55 : G.lanes === 2 ? 0.8 : 1, all = count(g, d.size) * wide;
  // near its own wall a host finds a few more hands; a long way from home it is short of everything
  const near = (s: number) => 1 + 0.10 * (s ? d.at - 1.5 : 1.5 - d.at), men = (s: number) => Math.max(G.lanes === 1 ? 24 : 14 * G.lanes, Math.round(all * (0.35 + 0.65 * d.left[s]) * near(s))), who = (l: HeroId[]) => r.shuffle([...l]).filter((h) => h !== d.you.id && !d.gone.has(h)).slice(0, [0, 1, 3][d.great]), own = d.you.id;
  g.world.gate('scaean', false, true);
  const b = new Battle(g, { ground: G, hour: HOURS[d.hour], seed: d.seed + d.hour, you: { id: own, side, lane, alt: d.you.alt, person: d.person }, a: host(r, 0, G.lanes, men(0), side ? '' : own, lane), t: host(r, 1, G.lanes, men(1), side ? own : '', lane), heroes: [who(ACH), who(TRO)], captains: side ? [d.size + 1, d.size] : [d.size, d.size + 1], title: NAMED[d.hour], sub: G.name, rec: { ...d.rec, mode: 'ares', battle: 'the long day', where: G.where }, rear: [1 + (d.pause === 'horse' && !side ? 1 : 0), 1 + (d.pause === 'horse' && side ? 1 : 0)], challenges: 1, tasks: work(d, r), mood: [0, 1].map((s) => ({ morale: (d.pause === 'line' && s === side ? 0.16 : 0) - 0.05 * d.hour * (1 - d.left[s]) })) as never });
  b.start(); const p = g.hand.f; if (d.kit) { equip(g, p, { kit: d.kit, hp: d.hp, limb: d.limb }); p.shieldHp = p.shieldMax * d.board; } if (d.pause === 'water') p.linen += 2; if (d.pause === 'arms') p.missiles = Math.max(p.missiles, p.a.weapon === 'bow' ? 36 : 3); d.person = p.who; if (g.kleos) g.kleos.glory = d.glory;
  b.forfeit = { text: 'The day will go on without you, and nobody will sing about your part in it.', go: () => void m.leave() }; b.onOver = () => void turned(m, d, b); return b;
}
/** That hour is over, one way or the other. */
async function turned(m: Menu, d: State, b: Battle) {
  const g = m.g, K = g.kleos!, p = g.hand.f, A = g.army, won = b.result === 'won', side = d.you.side, to = side ? -1 : 1; for (const s of [0, 1] as const) d.left[s] = clamp(d.left[s] * (1 - (A.lost[s] / Math.max(20, A.start[s])) * (s === side ? (won ? 0.8 : 1) : won ? 1 : 0.8)), 0.12, 1);
  for (const f of [...g.W.fallen, ...g.W.men]) if (f.hero && !f.alive && !f.player) d.gone.add(f.hero); d.rec = { ...K.rec }; d.glory = K.glory; d.ran.push(LINE[d.at]);
  const from = d.at; if (p.alive) d.at += won ? to : -to; const off = d.at < 0 || d.at >= LINE.length, dark = d.hour + 1 >= HOURS.length;
  if (!p.alive || off || dark) { // it is finished: on the beach, at the gate, or because nobody can see
    const line = !p.alive ? '' : off ? (won ? (side ? 'There is fire in the first of the ships, and nobody left on the ditch to put it out.' : 'They have got the gate shut, with some of their own on the wrong side of it.') : side ? 'You are pulled in through the gate by the hair, and it shuts on somebody’s shield.' : 'You are standing in the sea. Somebody says that it isn’t cold, for the time of year.') : side ? (d.at < 2 ? 'It’s dark. You will sleep out here tonight, with fires, and they can lie in their ships and count them.' : d.at > 2 ? 'It’s dark. The gate opens and lets you in one at a time.' : 'It’s dark. Everybody is about where he was this morning, except for those who aren’t.') : d.at > 2 ? 'It’s dark. You could hit the wall with a stone from here, and somebody does.' : d.at < 2 ? 'It’s dark. Behind the ditch they are counting, and stop, and begin again.' : 'It’s dark. Everybody is about where he was this morning, except for those who aren’t.';
    K.rec.won = p.alive && (off ? won : side ? d.at < 2 : d.at > 2); K.rec.hour = HOURS[d.hour]; K.rec.where = GROUNDS[LINE[clamp(d.at, 0, 3)]].where; if (line) g.hud.verse(line, true); void from; await m.told(); return;
  }
  d.hour++; d.person = p.who; if (p.gift in TROOPS && !(d.you.id in HEROKIT)) d.you = { ...d.you, id: p.gift }; d.kit = keptOf(p); d.board = p.shieldMax ? clamp(p.shieldHp / p.shieldMax, 0.12, 1) : 1; d.hp = clamp(p.hp / p.hpMax + 0.3, 0.35, 1); d.limb = [...p.limb].map((v) => clamp(v + 0.2, 0.4, 1));
  g.input.enabled = false; g.input.unlock(); g.input.touch.show(false); g.state = 'menu'; await g.fade(1, 1); g.hud.show(false); between(m, d, won); void g.fade(0, 0.7);
}
const few = (k: number) => (k > 0.85 ? 'nearly all of them' : k > 0.65 ? 'most of them' : k > 0.45 ? 'half of them, or a little over' : k > 0.28 ? 'one in three' : 'very few');
function between(m: Menu, d: State, won: boolean) {
  const p = el('div'), c = el('div', 'col', '', p), side = d.you.side; heading(NAMED[d.hour], c); const v = el('div', 'telling', '', c); say('p', won ? 'They have gone, and left the ground to you. For about half an hour nobody wants to kill anybody.' : 'You have stopped running. Nobody said to; it is only that one can’t run any further. For about half an hour nobody wants to kill anybody.', v); say('p', SAID[LINE[d.at]][won ? 0 : 1], v);
  say('p', `Of yours, ${few(d.left[side])} can still stand. Of theirs, ${few(d.left[1 - side])}.`, c, 'soft'); const dead = [...d.gone].map((h) => HEROES[h as HeroId]?.person.name).filter(Boolean); if (dead.length) say('p', `${dead.join(', ')} ${dead.length > 1 ? 'are' : 'is'} dead.`, c, 'soft');
  const l = el('div', 'list', '', c); for (const q of PAUSES) choice(l, q.name, () => { d.pause = q.id; if (q.id === 'water') { d.hp = clamp(d.hp + 0.45, 0, 1); d.limb = d.limb.map(() => 1); } if (q.id === 'arms') { d.board = 1; if (d.kit && !d.kit.shield && WEAPONS[d.kit.weapon ?? '']?.hands === 1) d.kit.shield = 'aspis'; } const run = () => m.go(NAMED[d.hour], () => hourOf(m, d), null, GROUNDS[LINE[d.at]].line); void run(); }, { note: q.note });
  m.pages.show({ el: p, theme: 'dark', first: l.querySelector('button') });
}
