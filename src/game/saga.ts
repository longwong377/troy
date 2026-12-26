// The three parts of a long war: when one becomes the next, what is carried over, who remembers you, and what goes wrong on the day.
import { premiseOf } from './premise.ts';
import { clamp, type Rng } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { Battle, Setup } from './battle.ts';
import type { Deed, Person, RunRecord } from './deeds.ts';
import type { Game } from './game.ts';
import type { WarState } from './longwar.ts';
import type { Luck } from './luck.ts';
import type { Gain } from './lore/war.ts';
import { BURDENS, HAPS, LEGACIES, RIVAL } from './lore/saga.ts';
import type { HeroId } from './lore/names.ts';
import { anyone, bystander } from './people.ts';
import { ACH, TRO } from './field.ts';
import { left } from './fallen.ts';

/** Somebody who has something against you, or something to thank you for. */
import { dress, lines as own, mark, MOST, nameOf } from './nemesis.ts';
import { WEARS, WOUNDS } from './lore/rank.ts';
import { rankOf } from './rank.ts';
export interface Rival { who: Person; troop: string; side: number; met: number; kills: number; day: number; seen: number; mercy?: boolean; /** 0..3 what they've made of him over there */ rank?: number; /** what he has kept from meeting you: a key of WOUNDS */ wound?: string; /** whose helmet he has got on */ wears?: string; /** which of the others he can't stand */ foe?: string }
export interface Heritage { key: string; name: string; have: number; paid?: boolean }
const has = (w: WarState, f: string) => !!w.flags?.includes(f);
export const load = (w: WarState, b: string) => !!w.burdens?.includes(b);
/** The part of the war it is. An old war, or a short one, is all last part. */
export const actOf = (w: WarState) => w.act ?? 3;
export const weight = (w: WarState) => 1 + BURDENS.reduce((n, b) => n + (load(w, b.id) ? b.more : 0), 0) + premiseOf(w).more;

// ---------------------------------------------------------------- how the parts turn
/** What was decided at a turn bends what every day after it does. */
export function tilt(w: WarState, gain: Gain, A: boolean): number { let k = 1; if (A) { if (gain === 'timber') k *= has(w, 'build') ? 1.5 : has(w, 'climb') ? 0.65 : 1; if (gain === 'wall') k *= (has(w, 'climb') ? 1.5 : has(w, 'build') ? 0.75 : 1) * (has(w, 'sit') ? 0.6 : has(w, 'out') ? 1.25 : 1); } else if (gain === 'ships') k *= has(w, 'out') ? 1.5 : has(w, 'sit') ? 0.7 : 1; return k; }
/** Is this part of it over, though the war is not? */
export function crisis(w: WarState): string | null { if (actOf(w) >= 3) return null; const s = w.s, d = w.day - (w.since ?? 1); if (d < 4) return null; if (s.wall <= 0.6) return 'wall'; if (s.ships <= 0.6) return 'burned'; if (s.bread <= 0.4) return 'hunger'; if (s.timber >= 7.5) return 'timber'; if (s.heartA <= 0.6) return 'oars'; if (s.heartT <= 0.6) return 'heart'; return d >= 13 ? 'season' : null; }
/** The next part begins, with everything mended as well as it can be, which isn't very. */
export function turnOver(w: WarState, id: string) {
  const s = w.s, a = (w.act = Math.min(3, actOf(w) + 1)), low = a === 2 ? 6.2 : 5.2, up = (k: 'wall' | 'bread' | 'ships' | 'heartA' | 'heartT', v: number) => { s[k] = Math.max(s[k] * 0.75 + v * 0.25, v); }; (w.turns ??= []).push({ id, day: w.day }); w.since = w.day; for (const k of ['wall', 'bread', 'ships', 'heartA', 'heartT'] as const) s[k] = Math.min(s[k], 8.4 - (a - 2) * 0.6);
  up('wall', low + 0.4); up('bread', low - 0.6); up('ships', low + 0.4); up('heartA', low); up('heartT', low); s.timber = Math.min(s.timber, 2.5); s.ground *= 0.3;
  if (id === 'wall') s.wall = low - 1.2; else if (id === 'burned') s.ships = low - 1.2; else if (id === 'hunger') s.bread = low - 1.6; else if (id === 'oars') { s.heartA = low - 1; s.alliesA = 4; } else if (id === 'heart') s.heartT = low - 1; else if (id === 'timber') { s.timber = 0.5; s.ships = 9; s.wall -= 0.6; }
}
/** What a choice does on the day it is made. */
export function take(w: WarState, id: string) { (w.flags ??= []).push(id); const s = w.s; if (id === 'with_girl') s.heartA = clamp(s.heartA - 1.5, 1, 10); if (id === 'give') { s.heartA = clamp(s.heartA - 1.3, 1, 10); s.heartT = clamp(s.heartT - 0.4, 1, 10); } if (id === 'keep') { s.alliesT = 9; s.heartA = clamp(s.heartA + 0.5, 0, 10); } if (id === 'ask_her') s.heartT = clamp(s.heartT + 1.4, 0, 10); }
/** Would both sides rather stop? */
export function peace(w: WarState): boolean { const s = w.s, near = has(w, 'give') || has(w, 'with_girl'), talk = has(w, 'talk') || has(w, 'send_word'); return w.day > 9 && s.heartA < (near ? 5.4 : 4.6) && s.heartT < (near ? 5.4 : 4.6) && w.spared * (talk ? 2 : 1) >= (w.act === undefined ? 6 : 18) - (near ? 2 : 0) - (talk ? 1 : 0); }
/** The men who go out with him, and who else does. */
export function muster(w: WarState, set: Setup, r: Rng) {
  const me = w.side, own = me ? set.t : set.a, n = (k: number) => { for (const b of own) b.n = Math.max(6, Math.round(b.n * k)); }, H = (set.heroes ??= [[], []]), free = (l: readonly HeroId[], s: number) => r.shuffle(left(w, l).filter((h) => !H[s].includes(h)))[0];
  if (has(w, 'with_king')) { const his = premiseOf(w).id === 'achilles' ? 'diomedes' : 'achilles'; n(1.12); H[0] = H[0].filter((h) => h !== his); } if (has(w, 'with_tent')) { const his = premiseOf(w).id === 'achilles' ? 'diomedes' : 'achilles'; n(0.88); H[0] = H[0].filter((h) => h !== his); if (w.id !== his && w.day % 3 === 0) H[0].push(his); } if (has(w, 'ask_her')) H[1] = H[1].filter((h) => h !== 'paris');
  if (load(w, 'short_line')) n(0.8); if (load(w, 'names')) { const h = free(me ? ACH : TRO, 1 - me); if (h) H[1 - me].push(h); } if (load(w, 'no_next')) set.heirs = 2; { const k = rankOf(w); set.rank = k; if (k > 0) n(1 + 0.07 * Math.min(k, 3)); if (k > 3 && H[me].length < 2) { const h = free(me ? TRO : ACH, me); if (h && h !== w.id) H[me].push(h); } } return set;
}
export function weigh(w: WarState, g: Game) { const p = g.hand.f; if (load(w, 'no_linen')) p.linen = 0; if (load(w, 'weary')) { p.tr = { ...p.tr, wind: p.tr.wind * 0.85 }; p.stMax = 100 * p.tr.wind; p.st = p.stMax * 0.7; } if (load(w, 'nine_years')) g.army.old = 0.3; if (load(w, 'untold')) g.hud.blank = true; }

// ---------------------------------------------------------------- what the dead leave
/** What a man on a jar was best at, and so what he can lend. */
export function heritage(rec: RunRecord): string | null {
  const n: Record<string, number> = {}; for (const d of rec.deeds) { const k = d.kind === 'behead' ? 'sever' : d.kind; if (k in LEGACIES) n[k] = (n[k] ?? 0) + (k === 'spared' || k === 'duel_won' || k === 'barehands' || k === 'shieldkill' ? 2.5 : 1); } return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
export function pay(w: WarState, deeds: readonly Deed[]): boolean { const L = w.legacy; if (!L || L.paid) return false; for (const d of deeds) { const k = d.kind === 'behead' ? 'sever' : d.kind; if (k === L.key) L.have++; } if (L.have < LEGACIES[L.key].need) return false; L.paid = true; return true; }

// ---------------------------------------------------------------- those who remember
/** What came of the day between him and those who were looking for him. */
export interface Meeting { f: Fighter; r: Rival; arm?: string | null }
const lineOf = (r: Rival, rng: Rng) => { const l = r.mercy ? [] : own(r); return l.length && rng.chance(0.6) ? rng.pick(l) : plain(r, rng); }, plain = (r: Rival, rng: Rng) => rng.pick(RIVAL[r.mercy ? 'mercy' : r.met >= 2 ? 'third' : r.met === 1 ? 'second' : 'first']);
/** One of them may come today. */
export function haunt(g: Game, b: Battle, w: WarState, L: Luck, r: Rng): Meeting | null {
  const l = (w.rivals ?? []).filter((q) => q.side !== w.side), due = l.sort((x, y) => x.seen - (x.rank ?? 0) * 2 - y.seen + (y.rank ?? 0) * 2)[0]; if (!due || b.o.alone || !(load(w, 'grudges') || w.day - due.seen > 3 || r.chance(l.length > 2 ? 0.8 : 0.5))) return null; let T = 34 + r.next() * 40, at: Meeting | null = null; const m: Meeting = { f: null as never, r: due }; const what = due.mercy ? 'You spared him' : due.kills > 1 ? `He has killed ${due.kills} of your men` : due.kills ? `He killed you on day ${due.day}` : `You fought him on day ${due.day}`;
  g.ticks.push((dt) => {
    if (b.phase !== 'fight' || !g.hand.f.alive) return; if (!at) { if ((T -= dt) > 0 || (g.army.ring && !g.army.ring.over)) return; const f = L.come(due.side, 11, due.mercy ? {} : { tough: 1.5 + 0.25 * due.met + 0.1 * due.kills + 0.25 * (due.rank ?? 0), skill: Math.min(0.95, 0.66 + 0.07 * (due.met + due.kills) + 0.05 * (due.rank ?? 0)), nerve: 1, poise: 1.4, power: 1.08 + 0.06 * due.met }, false, due); if (!f) { T = 20; return; } m.f = f; m.arm = f.a.weapon; at = m; if (!due.mercy) { dress(due, f); for (let i = 1; i < (due.rank ?? 0); i++) L.come(due.side, 12 + i, { tough: 1.15 }); /* a captain doesn’t come by himself */ } L.met.push(m); g.hud.title(nameOf(due), [what + '.', due.wound ? WOUNDS[due.wound].said : due.wears ? WEARS.said.replace('{w}', due.wears) : ''].filter(Boolean).slice(0, 2).join(' '), 4.4); g.hud.say(due.who.name, lineOf(due, r)); g.snd?.cry('order', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); if (due.mercy) { const B = f.brain!; f.out = true; B.duty = 'still'; B.leash = 0; g.hand.f.linen++; for (const q of g.army.bands) if (q.side === due.side) q.morale -= 0.06; T = 14; } else if (due.met >= 2) b.callout(f); else f.harden(); return; }
    if (due.mercy && m.f.alive && (T -= dt) < 0 && T > -90) { T = -99; m.f.brain!.duty = 'flee'; g.hud.verse(`${due.who.name} remembers that you spared him. He leaves you clean linen for your wounds, and goes.`); }
  }); return m;
}
/** After it, whoever is still alive goes on remembering. What comes back is a line or two about it. */
export function reckon(w: WarState, L: Luck, r: Rng): { lines: string[]; glory: number; trophy: string | null } {
  const l = (w.rivals ??= []), lines: string[] = []; let glory = 0, trophy: string | null = null; for (const m of L.met) { const q = m.r, i = l.indexOf(q); if (i < 0) continue; q.seen = w.day; if (q.mercy) { l.splice(i, 1); if (!m.f.alive) lines.push(`${q.who.name}, whose life you spared, has been killed.`); continue; } if (!m.f.alive) { l.splice(i, 1); if (m.f.lastBy?.player || L.felled.has(m.f)) { glory += 60 + 45 * q.met; trophy = m.arm ?? null; lines.push(`You’ve killed your rival, ${q.who.name}. ${r.pick(RIVAL.end)}`); } else lines.push(`Your rival ${q.who.name} is dead. Somebody else killed him.`); } else { q.met++; mark(q, m.f, r); if (q.met >= 3) q.met = 2; lines.push(`${q.who.name}: ${r.pick(RIVAL.gone).replace(/^He/, 'he')}`); } }
  for (const s of L.slayers) { const old = l.find((q) => q.who.name === s.who.name && q.who.town === s.who.town); if (old) { old.kills++; old.wears = w.you?.name ?? old.wears; continue; } if (s.hero || l.length >= MOST + (load(w, 'grudges') ? 2 : 0) || !s.troop) continue; l.push({ who: s.who, troop: s.troop, side: 1 - w.side, met: 0, kills: 1, day: w.day, seen: w.day, wears: r.chance(0.6) ? w.you?.name : undefined }); lines.push(`The one who killed you was ${s.who.name}, of ${s.who.town}. ${s.who.daughter ? 'She' : 'He'} is boasting about it. You’ll meet again.`); }
  for (const s of L.freed) if (l.filter((q) => q.mercy).length < 3 && r.chance(0.4)) l.push({ who: s.who, troop: s.troop, side: 1 - w.side, met: 0, kills: 0, day: w.day, seen: w.day, mercy: true }); return { lines, glory, trophy };
}

// ---------------------------------------------------------------- what nobody had planned
export function mishaps(g: Game, b: Battle, w: WarState, r: Rng) {
  const kinds = r.shuffle(Object.keys(HAPS)), times = [55 + r.next() * 45, ...(actOf(w) > 1 || r.chance(0.4) ? [130 + r.next() * 60] : [])]; let t = 0, live: ((dt: number) => boolean) | null = null;
  g.ticks.push((dt) => { const p = g.hand.f; if (b.phase !== 'fight' || !p.alive) return; t += dt; if (live) { if (live(dt)) live = null; return; } if (times.length && t > times[0] && !(g.army.ring && !g.army.ring.over)) { times.shift(); while (kinds.length && !live) { const k = kinds.pop()!; live = hap(k, g, b, w, r); if (live) b.tell(HAPS[k], 'hap' + k, 1); } } });
}
type Hap = (dt: number) => boolean;
function hap(k: string, g: Game, b: Battle, w: WarState, r: Rng): Hap | null {
  const p = g.hand.f, A = g.army, W = g.W, me = w.side, back = A.facing(me) + Math.PI, lane = A.laneAt(p.x, p.z), spot = (d: number, s = 0): [number, number] => [p.x + Math.sin(back) * d + Math.cos(back) * s, p.z + Math.cos(back) * d - Math.sin(back) * s];
  switch (k) {
    case 'water': { const [x, z] = spot(13, 3), a = anyone(me, r); a.g += ' loadJar'; const f = bystander(g, a, me, x, z, back + Math.PI, r); if (!f?.brain) return null; f.floor = 2; f.a.look.hair = [0.6, 0.58, 0.55]; f.a.look.age = 0.95; f.a.dress(); let t = 0, given = false; f.brain.will = () => { const q = g.hand.f, B = f.brain!; if (!given) { if (B.steer(W, q.x, q.z, 1) < 1.7) { given = true; q.st = q.stMax; q.hp = Math.min(q.hpMax, q.hp + q.hpMax * 0.12); g.hud.say(f.who.name, r.pick(['Water! Drink, quickly!', 'Drink this. You’ll need your strength.', 'Here. Be quick, there are others waiting.'])); } } else { const [hx, hz] = spot(40, 6); B.steer(W, hx, hz, 1); } }; return (dt) => { t += dt; if (t > 26 || !f.alive) { if (f.alive) b.later.push(f); return true; } return false; }; }
    case 'fresh': { b.fresh(A.heart[0] < A.heart[1] ? 0 : 1); return () => true; }
    case 'grass': { const L = A.lanes[lane], [cx, cz] = A.at(L.front - (me ? -1 : 1) * 1, L.l + 7), F: { x: number; z: number; t: number }[] = []; let t = 0, n = 0; const ax = Math.cos(A.facing(0)), az = -Math.sin(A.facing(0)); return (dt) => { t += dt; if (n < 9 && t > n * 1.3) { const s = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 1.5, x = cx + ax * s + r.range(-0.4, 0.4), z = cz + az * s + r.range(-0.4, 0.4); const f = g.fx.fires.add(x, g.world.y(x, z), z, 'camp', 1.5); F.push({ x, z, t }); b.cleanup.push(() => { f.live = false; }); n++; } for (const m of W.men) if (m.up) for (const q of F) if (Math.hypot(m.x - q.x, m.z - q.z) < 0.85 && !m.hero) { m.hp -= dt * (m.player ? 5 : 14); m.fear = Math.min(1, m.fear + dt * 0.3); if (m.hp <= 0) W.kill(m, null); } return t > 60; }; }
    case 'standard': { for (const q of A.bands) if (q.side !== me && Math.abs(q.lane - lane) <= 1) q.morale = Math.max(0.1, q.morale - 0.16); g.snd?.play('glory', { gain: 0.5 }); return () => true; }
    case 'captain': { const c = b.captains.filter((q) => q.f.side === me && !q.f.player && q.f.alive && !q.f.held && q.f.dist(p) < 45).sort((x, y) => x.f.dist(p) - y.f.dist(p))[0]; if (!c) return null; const f = c.f, [x, z] = A.at(A.lanes[c.lane].front + (me ? -1 : 1) * 4.5, A.lanes[c.lane].l + c.off), t = b.keep(f, `Protect ${f.who.name}`); f.floor = f.hpMax * 0.25; b.tasks.push(t); let T = 34; if (f.brain) f.brain.goal = { x, z, r: 1, run: true }; return (dt) => { T -= dt; t.note = `Time left: ${Math.max(0, Math.ceil(T))}`; if (g.hand.f.dist(f) < 3.2) T -= dt * 1.5; if (T < 12) f.floor = 0; if (!f.alive) { t.state = 'lost'; return true; } if (T <= 0) { t.state = 'done'; f.floor = 0; g.kleos?.deed('saved', { who: f.who }); g.hud.say(f.who.name, r.pick(['Thank the gods. I was on my own out there.', 'I went too far forward. You saved my life.', 'They had me surrounded. Thank you.'])); return true; } return false; }; }
    case 'hush': { let any = false; for (const L of A.lanes) if (L.phase === 'clash') { L.phase = 'lull'; L.t = 0; L.T = 8 + r.next() * 4; A.onPhase?.(L, 'lull'); any = true; } if (!any) return null; for (const q of A.bands) if (q.state === 'charge') q.state = 'lull'; return () => true; }
    case 'weather': { const now = g.temper.mood; g.temper.turn(r.pick((['tempest', 'dust', 'mist', 'brass'] as const).filter((m) => m !== now)), 9, false); return () => true; }
    case 'deserter': { const f = W.men.filter((m) => m.side !== me && m.brain && !m.hero && m.up && m.s === ST.free && !b.captains.some((c) => c.f === m) && m.dist(p) < 16 && m.dist(p) > 4).sort((x, y) => x.dist(p) - y.dist(p))[0]; if (!f?.brain) return null; const B = f.brain; f.out = true; f.a.dropShield([0, 0.5, 0]); f.a.dropWeapon([0, 0.5, 0]); f.weigh(); let t = 0, near = 0, told = false; B.will = () => { const q = g.hand.f; f.ward = false; f.i.guard = false; if (B.steer(W, q.x, q.z, 0.5) < 2.4) { f.i.mx = f.i.mz = 0; near += W.dt; f.a.c.act = 'plead'; } }; return (dt) => { t += dt; if (!f.alive) { if (f.lastBy?.player) { for (const q of A.bands) if (q.side === me) q.morale -= 0.07; g.hud.verse('You’ve killed a man who had surrendered. Your own side saw it, and they’re ashamed of you.', true); if (g.kleos) g.kleos.glory = Math.max(0, g.kleos.glory - 25); } return true; } if (near > 3 && !told) { told = true; g.kleos?.deed('spared', { who: f.who }); g.hud.say(f.who.name, r.pick(['I surrender! There’s nobody left behind that line, I swear it!', 'Don’t kill me! I’m a potter! I never wanted this!', 'I’m finished. I can’t fight any more. Please.'])); for (const q of A.bands) if (q.side !== me && q.lane === lane) q.morale -= 0.1; } if (told && near > 7) { B.will = null; B.duty = 'flee'; return true; } return t > 40; }; }
  }
  return null;
}
