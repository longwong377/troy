// node --test tests/lore.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Rng, hashStr } from '../src/core/math.ts';
import { ROLES, THINGS, type Role, type Thing } from '../src/world/things.ts';
import type { Deed, DeedKind, HitPlace, Hour, Person, RunRecord, Side } from '../src/game/deeds.ts';
import { DEFAULTS } from '../src/game/input.ts';
import { HEROES, HERO_IDS, NAMES, NamePool, epithetFor, fullName, heroPerson, makePerson, pickPeople } from '../src/game/lore/names.ts';
import { lineSyl, mark, poss } from '../src/game/lore/grammar.ts';
import { deathLine, lineFor, makePoem, obituary, poemText, tellPoem } from '../src/game/lore/poem.ts';
import { SIMILES } from '../src/game/lore/verse_similes.ts';
import { ART, CUT, FLIGHT, REAP, THROUGH, THRUST, WEIGHT } from '../src/game/lore/verse_kills.ts';
import { COUPLETS, EPITAPHS, INVOCATIONS, RINGS, TITLES } from '../src/game/lore/verse_frame.ts';
import { FATES, GIFTS, OMENS } from '../src/game/lore/fates.ts';
import { THING_LORE, seeThing } from '../src/game/lore/things.ts';
import { ROLE_LORE, TALKS, TALK_TAGS, type Talk, type TalkState, pickTalk } from '../src/game/lore/talk.ts';
import { TURNS, BARKS, CHALLENGES, type BarkKind, bark, barksFor, challenge } from '../src/game/lore/barks.ts';
import { AFTERMATH, EPISODES, epilogue } from '../src/game/lore/episodes.ts';
import { COSTS, COUNCILS, DAY_REPORTS, ENDINGS, ENGAGEMENTS, GAINS, RUMOURS, SEASONS, SEASON_NOTES, council, dayReport, result, rumour, seasonOf } from '../src/game/lore/war.ts';
import { CONTROLS, CREDITS, DIFFICULTIES, LESSON, LOADING, MENU, MODES, hint } from '../src/game/lore/ui.ts';

// ---------------------------------------------------------------- records of runs that could have happened
const PLACES: HitPlace[] = ['head', 'face', 'neck', 'shoulder', 'chest', 'belly', 'groin', 'arm', 'hand', 'thigh', 'knee', 'shin', 'foot', 'back'], LIMBS: HitPlace[] = ['arm', 'hand', 'thigh', 'knee', 'shin', 'foot', 'shoulder'];
const KILLING: DeedKind[] = ['kill', 'behead', 'sever', 'gut', 'impale', 'execute', 'leap', 'throw', 'riposte', 'shot', 'shieldkill', 'barehands'], AIMED: DeedKind[] = [...KILLING, 'disarm', 'duel_won', 'spared', 'champion', 'stripped'];
const WHERE: [string, string][] = [['the ford of Scamander', 'The Fight at the Ford'], ['the Scaean Gate', 'Before the Scaean Gate'], ['the ships', 'Fire at the Ships'], ['the plain', 'The Long Plain'], ['the tomb of Ilos', 'Round the Tomb of Ilos'], ['the fig tree', 'The Fig Tree'], ['the ditch', 'The Ditch and the Wall'], ['the hills', 'Under the Northern Hills'], ['the lower town', 'The Streets'], ['the southern ford', 'The Southern Ford'], ['the barley', 'The Barley'], ['the beach', 'The Landing'], ['the citadel', 'The Citadel']];
const WEAPONS = ['spear', 'great spear', 'javelin', 'short sword', 'long sword', 'curved sword', 'sickle-sword', 'narrow sword', 'knife', 'double axe', 'axe', 'battle-axe', 'maul', 'club', 'mace', 'scythe-sword', 'stone', 'dory', 'kopis', 'labrys', 'xiphos'];
const HOUR_LIST: Hour[] = ['dawn', 'morning', 'noon', 'gold', 'dusk', 'night', 'storm'];
const DEEDS_IN_WAR: [DeedKind, number][] = [['kill', 30], ['behead', 6], ['sever', 5], ['gut', 5], ['impale', 6], ['execute', 5], ['leap', 4], ['throw', 5], ['shot', 7], ['riposte', 5], ['shieldkill', 3], ['barehands', 2], ['disarm', 3], ['duel_won', 3], ['spared', 5], ['champion', 3], ['aristeia', 2], ['streak', 3], ['last_stand', 2], ['saved', 5], ['body_won', 3], ['body_lost', 2], ['stripped', 2], ['gate', 1.5], ['ship_burned', 1], ['ship_saved', 1], ['wall', 1.5], ['rout', 2], ['wounded', 7], ['omen', 3], ['gift', 2], ['funeral', 1]];
function randomRun(seed: number, o: { lives?: number; deeds?: number } = {}): RunRecord {
  const r = new Rng(seed * 7919 + 13), pool = new NamePool(), mode = (o.deeds ? 'long_war' : r.weighted([['long_war', 46], ['song', 20], ['single_combat', 12], ['ares', 12], ['walk', 8]])) as RunRecord['mode'];
  const side: Side = r.chance(0.5) ? 'achaean' : 'trojan', foe: Side = side === 'achaean' ? 'trojan' : 'achaean', late = r.chance(0.15), solo = mode === 'single_combat', walk = mode === 'walk';
  for (const id of HERO_IDS) pool.add(HEROES[id].person.name);
  const man = (s: Side): Person => makePerson(r, s, pickPeople(r, s, late), { pool }), hero = (s: Side): Person => heroPerson(r.pick(HERO_IDS.filter((h) => HEROES[h].person.side === s)));
  const n = o.lives ?? (walk || solo ? 1 : r.weighted([[1, 52], [2, 18], [3, 13], [4, 6], [5, 4], [6, 3], [8, 2], [12, 2]])), alive = r.chance(walk ? 1 : 0.34), [where, battle] = r.pick(WHERE), lives: Person[] = [], deeds: Deed[] = [], victims: Person[] = [];
  let t = r.range(5, 40), kills = 0, killer: Person | undefined, wounder: Person | undefined, saved: Person | undefined;
  for (let i = 0; i < n; i++) {
    const p = i && saved && r.chance(0.5) ? saved : r.chance(0.14) && !lives.some((x) => x.hero) ? hero(side) : man(side), m = o.deeds ? Math.ceil(o.deeds / n) : walk ? r.int(0, 3) : solo ? 1 : r.int(0, n > 3 ? 5 : 13); let let_go: Person | undefined; saved = undefined; lives.push(p);
    for (let j = 0; j < m; j++) {
      t += r.range(4, 90); const kind = walk ? r.pick(['omen', 'gift', 'race_won', 'contest_won', 'funeral'] as DeedKind[]) : solo ? 'duel_won' : r.weighted(DEEDS_IN_WAR), d: Deed = { kind, t };
      if (AIMED.includes(kind)) {
        if (r.chance(0.93)) { let e = killer && r.chance(0.35) ? killer : wounder && r.chance(0.3) ? wounder : let_go && r.chance(0.2) ? let_go : r.chance(0.05) ? hero(foe) : man(foe); if (victims.length && r.chance(0.07)) e = { ...man(foe), parent: r.pick(victims).parent, town: r.pick(victims).town }; for (let q = 0; q < 5 && victims.some((v) => v.name === e.name); q++) e = man(foe); d.who = e; }
        if (kind === 'shot') d.weapon = 'arrow'; else if (r.chance(0.75)) d.weapon = r.chance(0.5) ? r.pick(WEAPONS) : p.weapon; if (r.chance(0.8)) d.place = kind === 'sever' ? r.pick(LIMBS) : kind === 'behead' ? 'neck' : kind === 'gut' ? 'belly' : kind === 'impale' ? r.pick(['chest', 'belly', 'back'] as HitPlace[]) : r.pick(PLACES);
        if (KILLING.includes(kind)) { kills++; if (d.who) { victims.push(d.who); if (d.who === killer) killer = undefined; if (d.who === let_go) let_go = undefined; } } if (kind === 'spared') let_go = d.who;
        if (kind === 'duel_won' && d.who && r.chance(0.75)) { deeds.push(d); const end = r.pick(['kill', 'execute', 'behead', 'impale', 'riposte', 'spared'] as DeedKind[]); deeds.push({ kind: end, t: ++t, who: d.who, weapon: d.weapon ?? p.weapon, place: d.place }); if (end !== 'spared') { kills++; victims.push(d.who); } continue; }
      }
      if (kind === 'saved') d.who = saved = man(side); if (/^(body_won|body_lost|funeral)$/.test(kind)) d.who = i && r.chance(0.6) ? lives[i - 1] : man(side); if (kind === 'wounded') { if (r.chance(0.7)) d.who = wounder = man(foe); d.place = r.pick(PLACES.slice(3)); if (r.chance(0.7)) d.weapon = r.pick([...WEAPONS, 'arrow']); }
      if (kind === 'omen') d.note = r.chance(0.8) ? r.pick(OMENS)[r.chance(0.5) ? 'id' : 'name'] : 'Eagle on the left'; if (kind === 'gift') d.note = r.pick(GIFTS)[r.chance(0.5) ? 'id' : 'name']; if (kind === 'contest_won') d.note = r.pick(['wrestling', 'boxing', 'the spear-throw', 'archery']); if (kind === 'streak') { d.n = r.int(3, 7); kills = Math.max(kills, d.n); } if (kind === 'last_stand') d.n = r.int(4, 11); if (kind === 'gate' && r.chance(0.5)) d.note = r.pick(['held', 'broke']); if (r.chance(0.08)) d.where = r.pick(WHERE)[0]; deeds.push(d);
    }
    if (i < n - 1 || !alive) { t += r.range(3, 30); if (r.chance(0.86)) { killer = let_go && r.chance(0.4) ? let_go : r.chance(0.08) ? hero(foe) : man(foe); deeds.push({ kind: 'fell', t, who: killer, weapon: r.chance(0.7) ? r.pick([...WEAPONS, 'arrow', 'arrow']) : undefined, place: r.chance(0.8) ? r.pick(PLACES) : undefined }); } else { killer = undefined; deeds.push({ kind: 'fell', t, weapon: r.pick(['fire', 'fall', 'river', 'arrow', 'chariot', undefined]) }); } wounder = undefined; }
  }
  return { mode, day: r.int(1, 40), hour: r.pick(HOUR_LIST), where, battle, lives, deeds, kills: kills + (r.chance(0.35) ? r.int(1, 12) : 0), won: walk || r.chance(0.12) ? null : solo ? alive : r.chance(0.5), seconds: Math.round(t), difficulty: 'soldier', seed, fates: r.chance(0.5) ? [r.pick(FATES).name] : [] };
}

// ---------------------------------------------------------------- helpers
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
/** Left-over machinery, straight quotes, doubled words and spaces, quotes that do not pair, a sentence without an end. */
const MESS = /[{}<>^|\u2060\u2061]|undefined|null|NaN|\[object|  |['"]| [,.;:!?](?!\.)|,,|(?<!\.)\.\.(?!\.)|“”|\b(the the|a a|an an|in in|of of|and and|you you|he he)\b|(?<!\b(killed|for|to|before|after|with|by|like|of|told|gave|on|and|beside|behind|around|near) )\b[Yy]ou (was|is|has|does)\b/;
const AN = /\b[Aa] (?!one\b|once\b|euro|eunuch|unit|unif|use|usual|ewe|Euboean|Euryt)[aeiou][a-z]+|\b[Aa]n (?!hour|heir|honest|honou?r)[bcdfghjklmnpqrstvwxyz][a-z]+/;
function clean(s: string, where: string) {
  assert.ok(s.trim().length > 0, `${where} is empty`); const m = MESS.exec(s); assert.ok(!m, `${where}: “${m?.[0]}” in ${s.slice(Math.max(0, (m?.index ?? 0) - 40), (m?.index ?? 0) + 40)}`); const a = AN.exec(s); assert.ok(!a, `${where}: “${a?.[0]}”`);
  assert.equal(s.split('“').length, s.split('”').length, `${where}: quotes do not pair: ${s}`);
}
/** Every string anywhere inside a value. */
const strings = (o: unknown, path = ''): [string, string][] => (typeof o === 'string' ? [[path, o]] : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => k !== 'if').flatMap(([k, v]) => strings(v, `${path}.${k}`)) : []);
const unique = (l: readonly string[], what: string) => { const seen = new Set<string>(); for (const x of l) { assert.ok(!seen.has(x), `${what}: ${x} twice`); seen.add(x); } };
const within = (n: number, a: number, b: number, what: string) => assert.ok(n >= a && n <= b, `${what}: ${n}, wanted ${a} to ${b}`);
const RUNS = Array.from({ length: 400 }, (_, i) => randomRun(i + 1)), TOLD = RUNS.map((r) => tellPoem(r));

// ---------------------------------------------------------------- names
test('names: hundreds of them, and nobody twice in a run', () => {
  const all = Object.values(NAMES).flatMap((p) => (Array.isArray(p) ? p : Object.values(p as object).flat())) as string[]; assert.ok(new Set(all).size >= 500, `${new Set(all).size} names`);
  for (const side of ['achaean', 'trojan'] as const) {
    const pool = new NamePool(), rng = new Rng(4), got: Person[] = []; for (let i = 0; i < 300; i++) got.push(makePerson(rng, side, pickPeople(rng, side, i % 5 === 0), { pool })); unique(got.map((p) => p.name), 'name');
    for (const p of got) { assert.equal(p.side, side); for (const x of [p.name, p.parent, p.town, p.people, p.weapon]) assert.ok(x && /^[A-Za-z][A-Za-z -]*$/.test(x), JSON.stringify(p)); assert.notEqual(p.name, p.parent); assert.equal(fullName(p), `${p.name}, ${p.daughter ? 'daughter' : 'son'} of ${p.parent}`.replace(', ', fullName(p).includes(',') ? ', ' : ' ')); }
  }
  assert.deepEqual(makePerson(new Rng(9), 'trojan', 'Lycian'), makePerson(new Rng(9), 'trojan', 'Lycian')); assert.equal(makePerson(new Rng(9), 'trojan', 'Lycian').people, 'Lycian'); assert.ok(makePerson(new Rng(9), 'trojan', 'Amazon').daughter);
  assert.equal(poss('Patroclus'), 'Patroclus’'); assert.equal(poss('Hector'), 'Hector’s');
  for (const r of RUNS.slice(0, 200)) for (const p of r.lives) clean(epithetFor(p, r.deeds, new Rng(1)), 'epithet');
});
test('heroes: all thirteen, whole', () => {
  assert.deepEqual([...HERO_IDS].sort(), ['achilles', 'aeneas', 'agamemnon', 'ajax', 'diomedes', 'hector', 'memnon', 'menelaus', 'odysseus', 'paris', 'patroclus', 'penthesilea', 'sarpedon']);
  for (const id of HERO_IDS) { const h = HEROES[id]; assert.equal(h.id, id); assert.ok(h.person.hero && h.person.parent && h.person.town); within(words(h.portrait), 60, 90, `${id} portrait`); within(words(h.motto), 2, 14, `${id} motto`); assert.ok(h.epithets.length >= 3 && h.challenge.length >= 3 && h.victory.length >= 3 && h.last.length >= 1 && Object.keys(h.rivals).length >= 3, id); for (const [p, s] of strings(h)) if (!/\.home/.test(p)) clean(s.replace(/\{\w+\}[^ ]*/g, 'he').replace(/[\^~|]$/, ''), id + p); assert.equal(heroPerson(id).name, h.person.name); }
});

// ---------------------------------------------------------------- the song
test('verse: enough of everything', () => {
  assert.ok(SIMILES.length >= 60, `${SIMILES.length} similes`); for (const [k, p] of Object.entries({ ART, CUT, FLIGHT, REAP, THROUGH, THRUST, WEIGHT })) assert.ok(p.length >= 18, `${k}: ${p.length}`);
  assert.ok(INVOCATIONS.length >= 20 && RINGS.length >= 20 && COUPLETS.length >= 20 && EPITAPHS.dead.length + EPITAPHS.alive.length >= 20 && TITLES.length >= 20); for (const [k, p] of Object.entries({ SIMILES, ART, CUT, FLIGHT, REAP, THROUGH, THRUST, WEIGHT, INVOCATIONS, COUPLETS, TITLES })) unique(p as readonly string[], k);
});
test('songs: four hundred, clean, of the right length, no figure used twice', () => {
  let inside = 0, total = 0, sims = 0;
  TOLD.forEach((T, i) => {
    const p = T.poem, txt = poemText(p), at = `song ${i + 1}`; clean(txt.replace(/\n+/g, ' '), at); within(txt.split('\n').filter(Boolean).length - 1, 20, 44, `${at} lines`); unique(T.similes, `${at} simile`); unique(T.used.map(String), `${at} line`); unique(p.stanzas.flat(), `${at} verse`); sims += T.similes.length;
    assert.ok(p.title && p.epitaph && p.invocation && p.couplet.split('\n').length === 2 && p.stanzas.length >= 2 && p.stanzas.every((s) => s.length), at); assert.ok(txt.includes(RUNS[i].lives[RUNS[i].lives.length - 1].name), `${at} does not name its man`); for (const l of p.stanzas.flat()) { const n = lineSyl(mark(l)); total++; if (n >= 13 && n <= 17) inside++; assert.ok(n <= 22, `${at}: ${n} syllables: ${l}`); }
  });
  assert.ok(inside / total > 0.75, `${(inside / total).toFixed(3)} of the lines have 13 to 17 syllables`); within(sims / TOLD.length, 0.6, 4, 'similes in a song');
});
test('songs: true to the record', () => {
  TOLD.forEach((T, i) => {
    const r = RUNS[i], txt = poemText(T.poem), at = `song ${i + 1}`, names = new Set([...r.lives, ...r.deeds.flatMap((d) => (d.who ? [d.who] : []))].map((p) => p.name)); for (const n of Object.values(HEROES).map((h) => h.person.name).filter((n) => !/^(Ajax|Paris)$/.test(n))) if (txt.includes(n) && !names.has(n)) { const mine = [...r.lives, ...r.deeds.flatMap((d) => (d.who ? [d.who] : []))].some((p) => p.hero); assert.ok(mine || new RegExp(`${n}’s (house|wall|brother)`).test(txt) || r.lives.concat(r.deeds.flatMap((d) => d.who ?? [])).some((p) => p.parent === n || p.town === n), `${at} speaks of ${n}, who was not there`); }
    if (!r.deeds.some((d) => d.kind === 'fell')) assert.ok(!/\b(died|was dead|lay dead) (there|here|that day)\b/.test(T.poem.epitaph), at); if (r.lives.length > 1) for (const p of [r.lives[0], r.lives[r.lives.length - 1]]) assert.ok(txt.includes(p.name), `${at} forgets ${p.name}`);
  });
});
test('songs: the same twice for the same record, and different for different ones', () => {
  RUNS.slice(0, 60).forEach((r, i) => assert.deepEqual(makePoem(structuredClone(r)), TOLD[i].poem)); const sets = TOLD.map((T) => new Set(T.used)); let shared = 0, pairs = 0, worst = 0; for (let i = 0; i < 200; i++) for (let j = i + 1; j < 200; j++) { let n = 0; for (const u of sets[i]) if (sets[j].has(u)) n++; const k = n / Math.min(sets[i].size, sets[j].size); shared += k; worst = Math.max(worst, k); pairs++; }
  assert.ok(shared / pairs < 0.08, `two songs share ${(shared / pairs * 100).toFixed(1)}% of their lines on average`); assert.ok(worst < 0.6, `worst pair shares ${(worst * 100).toFixed(0)}%`); assert.ok(new Set(TOLD.map((T) => T.poem.invocation)).size > 60);
  // told that it has just used them, it goes round its own lines
  let again = 0, fresh = 0; RUNS.slice(0, 40).forEach((r, i) => { const b = tellPoem({ ...r, seed: r.seed + 5000 }).used, c = tellPoem({ ...r, seed: r.seed + 5000 }, new Set(TOLD[i].used)).used, old = new Set(TOLD[i].used); again += b.filter((x) => old.has(x)).length; fresh += c.filter((x) => old.has(x)).length; }); assert.ok(fresh < again * 0.6, `${fresh} against ${again}`);
});
test('songs: long records, strange records', () => {
  for (const [i, o] of [{ deeds: 400, lives: 1 }, { deeds: 400, lives: 14 }, { deeds: 120, lives: 40 }].entries()) { const t0 = performance.now(), p = makePoem(randomRun(900 + i, o)), n = poemText(p).split('\n').filter(Boolean).length - 1; clean(poemText(p).replace(/\n+/g, ' '), `long ${i}`); within(n, 20, 44, `long ${i}`); assert.ok(performance.now() - t0 < 2500, 'too slow'); }
  const me = makePerson(new Rng(3), 'achaean', 'Argive'), bare: RunRecord = { mode: 'ares', day: 1, hour: 'noon', where: '', battle: '', lives: [me], deeds: [], kills: 0, won: null, seconds: 0, difficulty: 'soldier', seed: 1, fates: [] };
  for (const r of [bare, { ...bare, lives: [] }, { ...bare, deeds: [{ kind: 'fell', t: 1 }] }, { ...bare, fates: ['no such fate'], deeds: [{ kind: 'gift', t: 1 }, { kind: 'omen', t: 2, note: 'xyz_1' }, { kind: 'contest_won', t: 3 }, { kind: 'kill', t: 4, weapon: 'a thing nobody knows' }] }] as RunRecord[]) { const txt = poemText(makePoem(r)); clean(txt.replace(/\n+/g, ' '), 'bare'); within(txt.split('\n').filter(Boolean).length - 1, 20, 44, 'bare'); }
});
test('single lines: for every deed, for anybody', () => {
  const rng = new Rng(77), lines = new Set<string>(); let n = 0;
  for (const r of RUNS.slice(0, 150)) for (const d of r.deeds) { const p = r.lives[0]; for (const you of [true, false]) { const s = lineFor(d, p, rng, you); clean(s, `lineFor ${d.kind}`); within(words(s), 2, 40, s); lines.add(s); n++; } if (d.who) { const o = obituary(d.who, rng); clean(o, 'obituary'); within(words(o), 6, 60, o); assert.ok(o.includes(d.who.name), o); } if (d.kind === 'fell') { const x = deathLine(rng, p, d); clean(x, 'deathLine'); within(words(x), 2, 40, x); } }
  assert.ok(n > 1000 && lines.size > n * 0.6, `${lines.size} of ${n}`); clean(deathLine(rng), 'deathLine'); const p = makePerson(new Rng(5), 'trojan', 'Trojan'); assert.equal(obituary(p, new Rng(2)), obituary(p, new Rng(2)));
});

// ---------------------------------------------------------------- things, people, shouts
test('things: every one of them, 45 to 90 words', () => {
  assert.deepEqual(Object.keys(THING_LORE).sort(), Object.keys(THINGS).sort());
  for (const id of Object.keys(THINGS) as Thing[]) { const t = THING_LORE[id]; within(words(t.look), 45, 90, `${id} look`); for (const [p, s] of strings(t)) clean(s, id + p); if (t.touch) within(words(t.touch), 3, 60, `${id} touch`); for (const k of Object.keys(t.voices ?? {})) assert.ok(k in ROLES, `${id}: ${k}`); for (const side of ['achaean', 'trojan'] as const) clean(Object.values(seeThing(id, side, Object.keys(t.voices ?? {}) as Role[])).filter((x) => typeof x === 'string').join(' '), id); }
});
test('talk: every role, every path ends, every tag is known', () => {
  unique(TALKS.map((t) => t.id), 'talk'); const used = new Set<string>();
  const paths = (t: Talk, id: string, seen: string[]): number[] => { assert.ok(!seen.includes(id), `${t.id} goes round in a circle at ${id}`); const n = t.nodes[id]; assert.ok(n, `${t.id} has no ${id}`); used.add(`${t.id}.${id}`); const k = n.lines.reduce((a, l) => a + words(l), 0); if (n.replies.length) within(n.replies.length, 2, 3, `${t.id}.${id} replies`); return n.replies.length ? n.replies.flatMap((r) => paths(t, r.to, [...seen, id]).map((x) => k + words(r.say) + x)) : [k]; };
  for (const role of Object.keys(ROLES) as Role[]) { assert.ok(ROLE_LORE[role]?.name && ROLE_LORE[role].manner, role); within(TALKS.filter((t) => t.role === role).length, 3, 5, `${role} talks`); }
  for (const t of TALKS) { for (const n of paths(t, 'start', [])) within(n, 60, 160, `${t.id} path`); for (const [id, n] of Object.entries(t.nodes)) { assert.ok(used.has(`${t.id}.${id}`), `${t.id}.${id} is never reached`); for (const g of n.tags) assert.ok(g in TALK_TAGS, `${t.id}: ${g}`); for (const l of n.lines) clean(l, `${t.id}.${id}`); for (const r of n.replies) { clean(r.say, t.id); within(words(r.say), 1, 10, `${t.id} reply`); } } }
  const rng = new Rng(8); for (const role of Object.keys(ROLES) as Role[]) for (let i = 0; i < 40; i++) { const s: TalkState = { side: rng.pick(['achaean', 'trojan'] as const), day: rng.int(1, 40), hour: rng.pick(HOUR_LIST), won_last: rng.pick([true, false, undefined]), lost_friends: rng.chance(0.4), hero: rng.pick([undefined, null, 'achilles', 'hector', 'paris'] as const) as TalkState['hero'], kills: rng.int(0, 30), spared: rng.int(0, 3), famine: rng.chance(0.3), omen: rng.chance(0.3) }, t = pickTalk(role, s, rng); assert.equal(t?.role, role); }
});
test('shouts: twelve or more for each case and side, two to nine words', () => {
  for (const [id, l] of Object.entries(TURNS)) { assert.equal(l.length, 2, id); for (const q of l) clean(q, `turn ${id}`); } assert.equal(Object.keys(TURNS).length, 13);
  const kinds = Object.keys(BARKS) as BarkKind[]; assert.ok(kinds.length >= 23, `${kinds.length} kinds`); for (const k of kinds) for (const side of ['achaean', 'trojan'] as const) { const l = barksFor(k, side); assert.ok(l.length >= 12, `${k} ${side}: ${l.length}`); unique(l, k); for (const s of l) { clean(s, k); within(words(s), 2, 9, s); } assert.notEqual(bark(k, side, new Rng(3), l[0]), l[0]); }
  assert.ok(CHALLENGES.length >= 24); for (const c of CHALLENGES) { clean(c.say, 'challenge'); clean(c.answer, 'answer'); } assert.notEqual(challenge('trojan', new Rng(1)).from, 'achaean');
});

// ---------------------------------------------------------------- the Song, the War, the Fates, the frame
test('episodes: eighteen and an epilogue', () => {
  unique(EPISODES.map((e) => e.id), 'episode'); within(Math.max(...EPISODES.map((e) => e.n)), 18, 18, 'episodes'); assert.ok(EPISODES.some((e) => e.kind === 'walk')); const marks = new Set<string>(), stages = readFileSync(new URL('../src/game/stages.ts', import.meta.url), 'utf8');
  EPISODES.forEach((e, i) => {
    assert.ok(e.n === (EPISODES[i - 1]?.n ?? 0) + 1 || e.n === EPISODES[i - 1].n, e.id); assert.match(e.roman, /^[IVX]+$/); assert.equal(e.hero, e.who in HEROES || e.who === 'priam'); within(words(e.open), 60, 110, `${e.id} opening`); within(e.objectives.length, 3, 10, `${e.id} objectives`); /* the list holds every version of a part that a choice can change; tests/skies.test.ts counts what one telling plays */ unique(e.objectives.map((o) => o.id), e.id);
    for (const [p, s] of strings(e)) if (!/\.(id|at|side|who|kind|hour|roman)$/.test(p) || p.startsWith('.cues')) clean(s, `${e.id}${p}`); for (const c of [...e.cues, ...e.choices]) assert.ok(e.objectives.some((o) => o.id === c.at), `${e.id}: no objective ${c.at}`);
    for (const c of e.choices) { within(c.options.length, 2, 3, c.id); for (const o of c.options) { marks.add(o.id); assert.ok(AFTERMATH[o.id], `nothing comes of ${o.id}`); } } assert.ok(e.close.won && e.close.lost); for (const [k, v] of Object.entries(e.close)) { within(words(v), 25, 110, `${e.id} ${k}`); assert.ok(k === 'won' || k === 'lost' || marks.has(k) || stages.includes(`done(true, '${k}')`), k); }
  });
  for (const side of ['achaean', 'trojan']) assert.ok(EPISODES.some((e) => e.side === side && e.hero) && EPISODES.some((e) => e.side === side && !e.hero)); assert.deepEqual(new Set(Object.keys(AFTERMATH)), marks); const all = epilogue(marks); assert.equal(all.length, marks.size + 2); for (const s of all) clean(s, 'epilogue'); assert.ok(epilogue([]).length >= 3);
});
test('the parts that somebody else tells: his words, his stages, his choices', async () => {
  const { OTHERS, otherOf } = await import('../src/game/lore/other.ts'), src = readFileSync(new URL('../src/game/other.ts', import.meta.url), 'utf8'), theirs = new Set(EPISODES.flatMap((e) => e.choices.flatMap((c) => c.options.map((o) => o.id)))), own = new Set<string>(); assert.equal(EPISODES.filter((e) => otherOf(e.id)).length, OTHERS.length); unique(OTHERS.map((e) => e.id), 'other');
  for (const e of OTHERS) { const of = EPISODES.find((q) => otherOf(q.id) === e)!; assert.notEqual(e.side, of.side, e.id); within(words(e.open), 60, 130, `${e.id} opening`); const body = src.split(`  ${e.id}: [`)[1].split('\n  // ----')[0]; assert.deepEqual([...body.matchAll(/^    \['(\w+)', function/gm)].map((m) => m[1]), e.objectives.map((o) => o.id), e.id); for (const [q, v] of strings(e)) if (!/\.(id|at|side|who|kind|hour|roman)$/.test(q) || q.startsWith('.cues')) clean(v, `${e.id}${q}`); for (const c of [...e.cues, ...e.choices]) assert.ok(e.objectives.some((o) => o.id === c.at), `${e.id}: no objective ${c.at}`); for (const c of e.choices) { assert.ok(body.includes(`choose('${c.id}'`), c.id); for (const o of c.options) { assert.ok(!theirs.has(o.id) && !own.has(o.id), o.id); own.add(o.id); } } for (const k of ['won', 'lost']) within(words(e.close[k]), 25, 110, `${e.id} ${k}`); }
});
test('the long war: engagements, councils, mornings, endings', () => {
  assert.ok(ENGAGEMENTS.length >= 14); unique(ENGAGEMENTS.map((e) => e.id), 'engagement'); for (const e of ENGAGEMENTS) { assert.ok(e.gain in GAINS && e.hours.length && e.seasons.length && /^(gate|plain|ford|ships|hills|south)$/.test(e.ground), e.id); for (const s of ['achaean', 'trojan'] as const) { within(words(e[s].brief), 15, 60, `${e.id} ${s}`); for (const v of Object.values(e[s])) clean(v, e.id); } }
  const rng = new Rng(12); for (const s of SEASONS) assert.ok(ENGAGEMENTS.filter((e) => e.seasons.includes(s)).length >= 5, s); assert.equal(seasonOf(1), 'spring');
  for (let i = 0; i < 1500; i++) { const w = { side: rng.pick(['achaean', 'trojan'] as const), day: rng.int(1, 40), hungry: rng.chance(0.4), last: rng.chance(0.8) ? { id: rng.pick(ENGAGEMENTS).id, won: rng.chance(0.5), dead: rng.int(0, 120) } : undefined }, c = council(w, rng), ids = c.offers.map((o) => o.engagement.id); assert.equal(new Set(ids).size, 3); assert.ok(!ids.includes(w.last?.id ?? ''), 'the same again'); for (const o of c.offers) assert.ok(o.engagement.hours.includes(o.hour) && o.pitch.line); if (i < 200) { clean(dayReport(w, rng), 'report'); clean(rumour(w.side, rng), 'rumour'); clean(result(c.offers[0].engagement, w.side, i % 2 === 0, i % 3 === 0, rng).join(' '), 'result'); } }
  for (const [p, s] of [...strings(DAY_REPORTS), ...strings(SEASON_NOTES), ...strings(COUNCILS), ...strings(RUMOURS), ...strings(COSTS)]) if (!p.endsWith('.side')) clean(s, p); assert.ok(RUMOURS.length >= 12); for (const v of ['achaean', 'trojan', null]) assert.ok(ENDINGS.some((e) => e.victor === v), `no ending for ${v}`); for (const e of ENDINGS) for (const s of ['achaean', 'trojan'] as const) { clean(e[s], e.id); within(words(e[s]), 15, 90, e.id); }
});
test('fates, omens, gifts', () => {
  assert.ok(FATES.length >= 40 && OMENS.length >= 20 && GIFTS.length >= 24, `${FATES.length} ${OMENS.length} ${GIFTS.length}`); unique([...FATES, ...OMENS, ...GIFTS].map((x) => x.id), 'id'); unique(FATES.map((x) => x.name), 'fate');
  for (const f of FATES) { within(words(f.text), 4, 30, `${f.id} text`); within(words(f.plain), 2, 20, `${f.id} plain`); assert.ok([-1, 0, 1].includes(f.good) && f.tags.length, f.id); } for (const g of [-1, 0, 1]) assert.ok(FATES.filter((f) => f.good === g).length >= 8, `good ${g}`);
  for (const [p, s] of [...strings(FATES), ...strings(OMENS), ...strings(GIFTS)]) if (!/\.(id|god|verse|tags\.\d+)$/.test(p)) clean(s, p);
});
test('the frame: modes, hardness, help, waiting, the lesson, thanks', () => {
  assert.deepEqual(DIFFICULTIES.map((d) => d.id), ['rhapsode', 'soldier', 'veteran', 'hero', 'gods']); for (const m of ['song', 'long_war', 'single_combat', 'ares', 'walk', 'lesson'] as const) assert.ok(MODES[m].name && MODES[m].text); for (const a of Object.keys(DEFAULTS)) assert.ok(/^(forward|back|left|right)$/.test(a) || CONTROLS[a as 'attack'], a); assert.ok(LOADING.length >= 40); unique(LOADING, 'loading'); for (const l of LOADING) { clean(l, 'loading'); assert.match(l, /^[^.!?]+[.!?]$/); }
  for (const s of LESSON.steps) { for (const a of s.wants) assert.ok(a in DEFAULTS, a); const h = hint(s.hint, (a) => DEFAULTS[a][0]); clean(h, s.id); for (const x of [s.say, s.well, s.again]) clean(x, s.id); } for (const [p, s] of [...strings(MODES), ...strings(MENU), ...strings(DIFFICULTIES), ...strings(CONTROLS), ...strings(LESSON.open), ...strings(LESSON.idle), ...strings(LESSON.close)]) if (s) clean(s, p);
  assert.equal(CREDITS, readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8').split('## Credits')[1].replace(/\s+/g, ' ').trim());
});
test('the numbers that name lines do not collide', () => { const all = [SIMILES, ART, CUT, FLIGHT, REAP, THROUGH, THRUST, WEIGHT, INVOCATIONS, COUPLETS, TITLES].flat() as string[]; assert.equal(new Set(all.map(hashStr)).size, all.length); });

test('every choice in the Song is heard of again, later, in a part that has that moment', async () => {
  const { ECHOES, echoesOf, whence } = await import('../src/game/lore/echoes.ts'), { EPISODES } = await import('../src/game/lore/episodes.ts');
  for (const e of ECHOES) { const to = EPISODES.find((q) => q.id === e.ep), from = EPISODES.find((q) => q.choices.some((c) => c.options.some((o) => o.id === e.mark))); assert.ok(to && from, e.mark); assert.ok(to.objectives.some((o) => o.id === e.beat), `${e.ep} has no ${e.beat}`); assert.ok(EPISODES.indexOf(to) > EPISODES.indexOf(from), `${e.mark} comes back before it was done`); assert.ok(e.say.length > 20 && whence(e.mark)); }
  const last = EPISODES.at(-1)!.id; for (const e of EPISODES) if (e.id !== last) for (const c of e.choices) for (const o of c.options) assert.ok(ECHOES.some((q) => q.mark === o.id), `${o.id} is never heard of again`);
  assert.equal(echoesOf('sack_out', 'reeds', new Set(['door_held'])).length, 1);
});
