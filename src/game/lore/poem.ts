// The maker of songs. It reads the record of a run, finds what in it led to what, chooses a way of telling it, and builds
// the lines out of the verse_* pools. Nothing is used twice in one poem; nothing is told that the record does not hold.
import type { Deed, DeedKind, Person, RunRecord } from '../deeds.ts';
import { Rng, clamp, hashStr } from '../../core/math.ts';
import { KILLS, YOU, an, atPlace, cap, lineSyl, lineate, mark, men, num, other, placeWords, poss, pro, rhythm, sideName, tidy, unmark, weaponWords, type Pro, type WeaponWords } from './grammar.ts';
import { epithetFor, fullName, heroOf, townNote } from './names.ts';
import { fateOf, giftOf, noteWords, omenOf } from './fates.ts';
import { ART, CUT, FALL, FLIGHT, REAP, STRIKE, THROUGH, THRUST, WEIGHT, WOUND } from './verse_kills.ts';
import { DEEDS, FELL, FELLER, KNOTS, LASTLY, PASS, VOCATIVE } from './verse_deeds.ts';
import { HOMES, SIMILES, TAGS } from './verse_similes.ts';
import { ARMING, BRIDGES, CATALOGUE, COUNT, COUPLETS, EPITAPHS, FAR_HOMES, GNOMES, HOURS, INVOCATIONS, OUTCOME, PLACES_IN, RINGS, ROLL, SCENES, TITLES, VINTRO, WHO, WHO_HERO, WHO_YOU } from './verse_frame.ts';
import { AFTER_SAVED, AFTER_SPARED, ANON, BACK, DARK, NAMED, NEWS, OBITS, SHOUTS, UNNAMED } from './verse_lines.ts';

/** A finished song. `invocation` and `couplet` hold their line breaks as '\n'; the epitaph is for the foot of the jar. */
export interface Poem { title: string; invocation: string; stanzas: string[][]; epitaph: string; couplet: string }
export type Plan = 'chronicle' | 'backward' | 'otherside' | 'address' | 'question' | 'duel' | 'walk' | 'roll';
export interface Telling { poem: Poem; plan: Plan; similes: string[]; /** every line used, as a number; give the ones of the last few songs back as `avoid` and the next will go round them */ used: number[] }

// ---------------------------------------------------------------- templates
type Role = 'me' | 'vic' | 'next';
type Focus = Role | 'none';
interface Tpl { src: string; acts: string[]; yes: string[]; no: string[]; text: string; end: Focus | ''; /** our man must be named before a bare “he” */ risk: boolean; /** named somewhere in it */ names: Set<Role>; /** speaks to the listener */ direct: boolean }
/** What each mark asks for: whose word, and which. */
const TOK = new Map<string, [Role, string]>();
for (const [r, list] of [
  ['me', 'S=smart H=name Hs=poss Hhs=hers he=he He=he him=him his=his His=his self=self man=man son=son parent=parent hs=hs s=s is=is has=has NAME=real NF=full HT=town HX=townx HP=par HPs=parposs HW=wpn aHW=awpn HN=folk aHN=afolk'],
  ['vic', 'V=name Vs=poss VF=full ve=he vE=he vm=him vs=his vS=his vself=self vman=man vson=son vfa=parent VP=par VPs=parposs VT=town T=townx VN=folk aVN=afolk VW=wpn'],
  ['next', 'Q=name QF=full qe=he qE=he qm=him qs=his qson=son qman=man QT=town QX=townx QPs=parposs'],
] as [Role, string][]) for (const x of list.split(' ')) TOK.set(x.split('=')[0], [r, x.split('=')[1]]);
const parsed = new WeakMap<readonly string[], Tpl[]>();
function parse(pool: readonly string[], acts = false): Tpl[] {
  let out = parsed.get(pool); if (out) return out;
  out = pool.map((src) => {
    const m = (acts ? /^([a-z_ ]+?)(?: \[([^\]]*)\])?: (.*)$/s : /^()(?:\[([^\]]*)\] )?(.*)$/s).exec(src)!, cond = (m[2] ?? '').split(' ').filter(Boolean), names = new Set<Role>();
    let text = m[3], last = '', risk = false; const e = /[\^|~]$/.exec(text)?.[0]; if (e) text = text.slice(0, -1);
    for (const [, k] of text.matchAll(/\{(\w+)\}/g)) { const [r, op] = TOK.get(k) ?? ['', '']; if (!r) continue; if (/^(name|poss|full|real|smart|hers)$/.test(op)) { last = r; if (r !== 'me' || op === 'real' || op === 'full') names.add(r as Role); } else if (r === 'me' && last === 'vic' && /^h(e|im|is)$/.test(op)) risk = true; }
    return { src, acts: m[1].split(' ').filter(Boolean), yes: cond.filter((c) => c[0] !== '!'), no: cond.filter((c) => c[0] === '!').map((c) => c.slice(1)), text, end: e === '^' ? 'me' : e === '|' ? 'vic' : e === '~' ? 'none' : '', risk, names, direct: /\byou(r|’\w+)?\b/i.test(text) } satisfies Tpl;
  });
  parsed.set(pool, out); return out;
}
/** Things that stand out when they turn up twice. */
const IMAGE = new Set('door gate child boy dog goat ox cow bread loaf house roof jar potter fire lamp boat ship oar rope net fish water river sea wave bird horse mule plough furrow vine barley harvest snow rain mother father brother woman neighbour supper table cloak sandal thread loom wool honey bee tree oak olive knife wood stone hill well bucket feast guest cat sheep lamb wall song sleep bed dance smith market tooth stair cart wheel handle shoulder grass thistle healer finger'.split(' '));
const images = (s: string) => new Set((unmark(s).toLowerCase().match(/[a-z]+/g) ?? []).map((w) => (IMAGE.has(w) ? w : w.replace(/e?s$/, ''))).filter((w) => IMAGE.has(w)));
const likes = (s: string) => (s.match(/\blike (a|the|some|one|somebody|someone|two|an)\b|\bas (you|a|though|if|one|men|people|they|animals)\b|\bthe way (that )?(you|a|men)\b/g) ?? []).length;
/** Marks “you” where it is the subject, so that its verb can be mended. */
const SUBJ = '\u2061', PLURAL: Record<string, string> = { was: 'were', is: 'are', has: 'have', does: 'do', 'wasn’t': 'weren’t', 'isn’t': 'aren’t', 'hasn’t': 'haven’t', 'doesn’t': 'don’t' };
const conjugate = (s: string) => s.replace(/(\u2061(?:,? who[^,]*,| \w+ly| never| always| only| just| also| still| already)?) (was|is|has|does|wasn’t|isn’t|hasn’t|doesn’t)\b/g, (_, a: string, v: string) => `${a} ${PLURAL[v]}`).replace(/\b(so|then|and|there|where|how|what|whom) was (you\u2061)/gi, '$1 were $2').replace(/\u2061’s\b/g, '’re').replaceAll(SUBJ, '');

// ---------------------------------------------------------------- people
const pid = (p: Person) => `${p.name}|${p.parent}|${p.town}`, same = (a?: Person, b?: Person) => !!a && !!b && pid(a) === pid(b);
const NEAR = new Set(['Trojan', 'Dardanian', 'Zeleian', 'Hellespontine', 'Pelasgian']);
/** What may be said of somebody; always the same for the same person. */
const PERSONAL = /^(achaean|trojan|woman|man|hero|near|far|city|late|young|unwed|married|child|amazon)$/;
function facts(p: Person): Set<string> {
  const h = hashStr(pid(p)) % 100, t = new Set([p.side as string, p.people.toLowerCase(), p.daughter ? 'woman' : 'man']);
  if (p.people === 'Amazon' || p.people === 'Ethiopian') t.add('late');
  if (/^(troy|ilion|ilios)$/i.test(p.town)) t.add('city').add('near'); else t.add(NEAR.has(p.people) ? 'near' : 'far');
  if (heroOf(p)) t.add('hero'); else if (h < 16 && p.side === 'trojan') t.add('young').add('unwed'); else t.add(h < 45 ? 'unwed' : 'married'); if (h > 58) t.add('child'); return t;
}
/** The thing a person left behind: the same in the obituary as in the song, unless the song has used it already. */
function homeFor(p: Person, skip: ReadonlySet<string>): Tpl | null {
  const h = heroOf(p); if (h) return skip.has(h.home) ? null : parse([h.home])[0];
  const f = facts(p), ok = parse(HOMES).filter((t) => t.yes.every((c) => f.has(c === 'single' ? 'unwed' : c)) && !t.no.some((c) => f.has(c))), own = ok.filter((t) => t.yes.some((c) => !/^(far|near|man)$/.test(c))), k = hashStr(pid(p) + '~');
  const list = own.length && k % 3 === 0 ? [...own, ...ok] : ok; for (let i = 0; i < list.length; i++) { const t = list[(k + i * 7) % list.length]; if (!skip.has(t.src)) return t; } return ok.find((t) => !skip.has(t.src)) ?? null;
}
const ownWeapon = (p: Person) => (/bow/i.test(p.weapon) ? 'bow' : weaponWords(p.weapon)?.noun ?? (p.weapon.toLowerCase() || 'spear'));

// ---------------------------------------------------------------- the teller, who keeps in mind what has been said
type Vals = Record<string, string | null | undefined>;
interface Cast { me: Person; vic?: Person; next?: Person; prev?: Person; d?: Deed; w?: WeaponWords | null; as?: Role; you?: Focus; tags?: ReadonlySet<string>; v?: Vals }
interface Say { end?: Focus; bias?: (t: Tpl, text: string) => number; /** how much a line made for the case is preferred */ spec?: number; /** how much the ear decides */ ear?: number }
interface Filled { text: string; focus: Focus; known: string[]; notes: string[]; met: string[] }
const NEVER: ReadonlySet<number> = new Set();
class Teller {
  rng = new Rng(1); used = new Set<string>(); known = new Set<string>(); notes = new Set<string>(); met = new Set<string>(); seen = new Map<string, number>(); similes: string[] = []; likes = 0; focus: Focus = 'none';
  g: Vals; tags: ReadonlySet<string>; you: boolean; avoid: ReadonlySet<number>;
  constructor(g: Vals, tags: ReadonlySet<string>, you: boolean, avoid: ReadonlySet<number> = NEVER) { this.g = g; this.tags = tags; this.you = you; this.avoid = avoid; }

  fill(t: Tpl, c: Cast): Filled | null {
    const from = this.focus, named = new Set<Focus>(), known: string[] = [], notes: string[] = [], met: string[] = [], spot = placeWords(c.d?.place), act = c.w?.act, youR = c.you ?? (this.you ? 'me' : 'none'); let at: Focus = from, bad = false;
    const word = (k: string): string | null | undefined => {
      const g = c.v && k in c.v ? c.v[k] : this.g[k]; if (g !== undefined) return g;
      const tk = TOK.get(k); if (tk) {
        const r = tk[0] === 'me' ? c.as ?? 'me' : tk[0], p = r === 'vic' ? c.vic : r === 'next' ? c.next : c.me; if (!p) return null;
        const you = r === youR, P = you ? YOU : pro(p), n = mark(p.name), may = you || from === r || named.has(r) || t.names.has(r), call = (s: string) => { named.add(r); at = r; met.push(pid(p)); return s; };
        const town = (note: boolean) => { if (!p.town) return null; met.push(p.town); const x = note && !this.notes.has(p.town) && !notes.includes(p.town) ? townNote(p.town, hashStr(p.name)) : ''; if (x) notes.push(p.town); return mark(p.town) + (x ? `, ${x}` : ''); };
        switch (tk[1]) {
          case 'smart': if (you) { at = r; return 'you' + SUBJ; } return at === r && (!t.risk || named.has(r)) ? P.he : call(n);
          case 'name': if (you) { at = r; return 'you'; } return call(n);
          case 'poss': if (you) { at = r; return 'your'; } return call(poss(n));
          case 'hers': return you ? 'yours' : call(poss(n));
          case 'real': return call(n);
          case 'full': { const id = pid(p); if (!p.parent || this.known.has(id) || known.includes(id)) return call(n); known.push(id); return call(mark(fullName(p))); }
          case 'he': if (you) return 'you' + SUBJ; if (!may) return call(n); at = r; return P.he;
          case 'him': if (may) return P.him; named.add(r); return n;
          case 'his': if (may) return P.his; named.add(r); return poss(n);
          case 'town': return town(false); case 'townx': return town(true); case 'par': return p.parent && mark(p.parent); case 'parposs': return p.parent && poss(mark(p.parent));
          case 'wpn': return ownWeapon(p); case 'awpn': return an(ownWeapon(p)); case 'folk': return mark(p.people); case 'afolk': return an(mark(p.people));
        }
        return P[tk[1] as keyof Pro];
      }
      switch (k) {
        case 'W': return c.w?.noun; case 'aW': return c.w && (/^(hands|fire)$/.test(c.w.cls) ? c.w.noun : an(c.w.noun)); case 'PREV': return c.prev && mark(c.prev.name); case 'WH': return c.d?.where && atPlace(c.d.where); case 'y': return youR === 'me' ? 'y' : 'ies';
        case 'AT': return this.rng.pick((act === 'hew' || act === 'crush') && spot.hew ? spot.hew : spot.at); case 'IN': return act === 'pierce' ? this.rng.pick(spot.into) : null;
        case 'PL': return c.d?.place === 'chest' ? 'breast' : c.d?.place; case 'LIMB': return spot.limb; case 'aLIMB': return spot.limb && an(spot.limb);
      }
      return null;
    };
    const text = t.text.replace(/\{(\w+)\}/g, (_, k: string) => { const r = word(k); if (!r) bad = true; return r ?? ''; });
    return bad ? null : { text: conjugate(text), focus: t.end === 'me' ? c.as ?? 'me' : t.end || at, known, notes, met };
  }
  /** Choose a line that fits, by sense first and then by ear. */
  say(pool: readonly Tpl[], c: Cast, o: Say = {}): string | null {
    const own = !!c.tags && (c.tags.has('man') || c.tags.has('woman')), has = (x: string) => !!c.tags?.has(x) || (this.tags.has(x) && !(own && PERSONAL.test(x))), ok = this.rng.shuffle(pool.filter((t) => !this.used.has(t.src) && t.yes.every(has) && !t.no.some(has) && !(this.you && t.direct && !/\byou\b.*\{V\}|\{V\}.*\byou\b|\{(HPs|NAME)\}/.test(t.text)))), got: [[Tpl, Filled], number][] = [];
    for (const t of ok) {
      const r = this.fill(t, c); if (!r) continue; let w = 0.15 + rhythm(r.text) ** (o.ear ?? 2.4); for (const i of images(r.text)) w *= 0.62 ** (this.seen.get(i) ?? 0); if (this.avoid.size && this.avoid.has(hashStr(t.src))) w *= 0.08;
      got.push([[t, r], w * 0.8 ** (likes(r.text) * Math.min(5, this.likes / 2)) * (1 + (o.spec ?? 0.7) * t.yes.length) * (o.bias?.(t, r.text) ?? 1)]); if (got.length >= (this.avoid.size ? 14 : 9)) break;
    }
    if (!got.length) return null; const [t, r] = this.rng.weighted(got); return this.commit(t, r, o.end);
  }
  commit(t: Tpl, r: Filled, end?: Focus): string {
    this.used.add(t.src); for (const k of r.known) this.known.add(k); for (const n of r.notes) this.notes.add(n); for (const n of r.met) this.met.add(n);
    this.focus = t.end ? r.focus : end ?? r.focus; for (const i of images(r.text)) this.seen.set(i, (this.seen.get(i) ?? 0) + 1); this.likes += likes(r.text); return r.text;
  }
  simile(acts: readonly string[], c: Cast): string | null {
    if (this.similes.length >= 4) return null; const s = this.say(parse(SIMILES, true).filter((t) => t.acts.some((a) => acts.includes(a))), c, { end: 'vic', bias: (t) => (t.acts.includes(acts[0]) ? 2 : 1) / Math.sqrt(t.acts.length) }); if (s) { this.similes.push(s); this.likes++; } return s;
  }
  home(p: Person, c: Cast, role: Role, you?: Focus): string | null { const t = homeFor(p, this.used), r = t && this.fill(t, { ...c, as: role, ...(you ? { you } : {}) }); return r && this.commit(t!, r, role); }
  free(text: string, c: Cast, end?: Focus): string | null { const t = parse([text])[0], r = this.fill(t, c); return r && this.commit(t, r, end); }
}

// ---------------------------------------------------------------- reading the record
interface Ev { life: number; d: Deed; kind: DeedKind; who?: Person; w: WeaponWords | null; dead: boolean; rank: number; flags: Set<string>; told: boolean }
interface Life { p: Person; evs: Ev[]; fell?: Deed; vague: boolean }
const RANK: Partial<Record<DeedKind, number>> = {
  behead: 5, impale: 5, gut: 4.5, sever: 4.5, barehands: 5, leap: 4.5, riposte: 4, execute: 4, shieldkill: 4, throw: 3.5, shot: 3, kill: 2.6, spared: 7, duel_won: 5, champion: 5, disarm: 1.6, stripped: 2, saved: 5.4, body_won: 6, body_lost: 5.6, gate: 5.6, ship_burned: 6.4, ship_saved: 6.4,
  wall: 5, rout: 3.6, aristeia: 4.6, streak: 2.6, last_stand: 5.4, wounded: 2.2, omen: 3.2, gift: 2.6, funeral: 4.8, race_won: 4.6, contest_won: 4,
};
/** Several entries about one man are one event; the first of these names it. */
const MAIN: DeedKind[] = ['spared', 'behead', 'impale', 'gut', 'sever', 'leap', 'barehands', 'shieldkill', 'riposte', 'execute', 'throw', 'shot', 'kill', 'duel_won', 'champion', 'disarm', 'stripped'];
const aboutHim = (k: DeedKind) => MAIN.includes(k);
function weaponIn(d: Deed, by: Person | undefined): WeaponWords | null {
  const k = d.kind; if (k === 'shieldkill' || k === 'barehands' || k === 'shot') return weaponWords(k === 'shot' ? 'arrow' : k === 'barehands' ? 'hands' : 'shield');
  const w = weaponWords(d.weapon) ?? weaponWords(by?.weapon); if (!w || k === 'fell' || k === 'wounded') return w;
  if (w.cls === 'bow') return d.weapon && k === 'kill' ? w : null; if (k === 'throw') return d.weapon || w.cls === 'spear' || w.cls === 'axe' ? w : null; return /^(behead|sever|gut|impale)$/.test(k) && w.act === 'crush' ? null : w;
}
interface Digest { lives: Life[]; kills: number; named: Ev[]; exact: boolean; dead: boolean; last: Person }
const SOMEBODY: Person = { name: 'Somebody', parent: '', town: '', side: 'achaean', people: 'Achaean', weapon: 'spear' };
function digest(run: RunRecord, rng: Rng): Digest {
  const people = run.lives.length ? run.lives : [SOMEBODY], deeds = run.deeds.map((d, i) => [d, i] as const).sort((a, b) => a[0].t - b[0].t || a[1] - b[1]).map((x) => x[0]);
  // each “fell” ends one life; if some were not written down, those men are only named
  const lives: Life[] = people.map((p) => ({ p, evs: [], vague: false })), missing = Math.max(0, people.length - 1 - deeds.filter((d) => d.kind === 'fell').length); for (let i = people.length - 1 - missing; i < people.length - 1; i++) lives[i].vague = true;
  const order = lives.filter((l) => !l.vague); let k = 0;
  for (const d of deeds) {
    const L = order[Math.min(k, order.length - 1)]; if (d.kind === 'fell') { L.fell = d; if (k < order.length - 1) k++; continue; }
    const w = weaponIn(d, L.p), dead = KILLS.has(d.kind), old = d.who && aboutHim(d.kind) ? L.evs.find((e) => same(e.who, d.who) && aboutHim(e.kind) && !(e.kind === 'spared' && dead)) : undefined;
    if (old) { old.flags.add(d.kind); old.dead ||= dead; if (MAIN.indexOf(d.kind) < MAIN.indexOf(old.kind)) { old.kind = d.kind; old.d = { ...old.d, ...d, t: old.d.t, place: d.place ?? old.d.place }; old.w = w ?? old.w; } else old.d = { ...old.d, place: old.d.place ?? d.place }; continue; }
    L.evs.push({ life: lives.indexOf(L), d, kind: d.kind, who: d.who, w, dead, rank: 0, flags: new Set([d.kind]), told: false });
  }
  lives.forEach((L, i) => { for (const e of L.evs) {
    const V = e.who, before = lives.slice(0, i); e.rank = !V && KILLS.has(e.kind) ? -1 : (RANK[e.kind] ?? 2) + (e.flags.has('duel_won') ? 3 : 0) + (e.flags.has('champion') ? 2 : 0) + (heroOf(V) ? 5 : 0) + e.flags.size * 0.3 + rng.next() * 1.6;
    if (V && (aboutHim(e.kind) ? before.some((x) => same(x.fell?.who, V)) || L.evs.some((x) => x.kind === 'wounded' && same(x.who, V) && x.d.t <= e.d.t) : before.some((x) => same(x.p, V)))) e.rank += 4;
  } });
  const named = lives.flatMap((L) => L.evs).filter((e) => e.dead && e.who), count = Math.max(run.kills, named.length); return { lives, kills: count, named, exact: count === named.length, dead: !!lives[lives.length - 1].fell, last: people[people.length - 1] };
}

// ---------------------------------------------------------------- how a stroke is told
const HOUR_TAGS: Record<RunRecord['hour'], string> = { dawn: 'dawn sunny cold cool', morning: 'dawn sunny', noon: 'noon sunny', gold: 'gold sunny', dusk: 'dusk dark cool', night: 'night dark cold cool', storm: 'storm cold cool' };
const ZONES: [RegExp, string][] = [[/river|ford|scamander|simois|water|bank/, 'river'], [/street|citadel|palace|city|ilion|market|town/, 'city'], [/gate|wall|rampart|tower/, 'wall'], [/ship|beach|camp|trench|ditch|palisade|hull|shore|sand/, 'ships'], [/shrine|altar|temple|grove/, 'shrine'], [/plain|tomb|fig|field|mound|hill|olive|barley|road|thistle/, 'plain']];
const zoneOf = (run: RunRecord) => { for (const s of [run.where, run.battle]) for (const [re, z] of ZONES) if (re.test(s.toLowerCase())) return z; return 'other'; };
function strokeTags(k: DeedKind, d: Deed, w: WeaponWords | null, vic?: Person, doomed?: ReadonlySet<string>): Set<string> {
  const t = new Set<string>([k, vic ? 'who' : 'nowho']), p = d.place, cls = w?.cls, thrown = k === 'throw', on = (x: string, ok: unknown) => { if (ok) t.add(x); };
  on('thrown', thrown); if (thrown || k === 'shot' || cls === 'bow') t.add('flying').add('far'); else t.add('close'); on(cls!, cls); on(w?.act ?? '', w && w.act !== 'none'); on('swung', w?.act === 'crush' && !thrown && !/hands|shield|wheels/.test(cls!));
  if (p) { t.add(p).add(placeWords(p).band); on('upper', /arm|hand|shoulder/.test(p)); on('lower', /thigh|knee|shin|foot|groin/.test(p)); }
  if (vic) { const f = facts(vic); for (const x of ['far', 'late', 'young', 'woman', 'hero']) on('v_' + x, f.has(x)); on('v_lightly', /bow|sling/i.test(vic.weapon)); on('v_doomed', doomed?.has(pid(vic))); }
  on('n', d.n); if (d.note && /held|shut|closed|saved/i.test(d.note)) t.add('v_held').add('held'); return t;
}
const POOLS: Partial<Record<DeedKind, readonly string[]>> = { behead: REAP, sever: REAP, impale: THROUGH, gut: THROUGH, leap: ART, riposte: ART, execute: ART, shot: FLIGHT, throw: FLIGHT, shieldkill: WEIGHT, barehands: WEIGHT };
const mains = (k: DeedKind, w: WeaponWords | null): readonly Tpl[] => parse(POOLS[k] ?? (!w ? [] : w.cls === 'bow' ? FLIGHT : w.act === 'pierce' ? THRUST : w.act === 'hew' ? CUT : w.act === 'crush' ? WEIGHT : []));
const ACTS: Partial<Record<DeedKind, string>> = { shot: 'shot fall', throw: 'throw fall', shieldkill: 'shield fall', barehands: 'hands', duel_won: 'duel', last_stand: 'stand', ship_burned: 'fire', ship_saved: 'fire_out', aristeia: 'glory', streak: 'glory cut', race_won: 'race', kill: '' };
const acts = (e: Ev): string[] => (ACTS[e.kind] ?? e.kind).split(' ').filter(Boolean).concat(e.kind !== 'kill' ? [] : e.w?.cls === 'bow' ? ['shot', 'fall'] : e.w?.act === 'pierce' ? ['thrust', 'fall'] : e.w?.act === 'hew' ? ['cut', 'fall'] : e.w?.act === 'crush' ? ['blunt', 'fall'] : ['fall']);
/** The words for a sign, a gift, a contest. */
function thing(d: Deed): string | null {
  if (d.kind === 'omen') return omenOf(d.note)?.sign ?? noteWords(d.note); if (d.kind === 'gift') return giftOf(d.note)?.thing ?? noteWords(d.note); if (d.kind !== 'contest_won') return null;
  const n = d.note?.trim().toLowerCase(); return !n || /[{}<>_]/.test(n) ? 'the games' : /^the /.test(n) ? n : `the ${n}`;
}

// ---------------------------------------------------------------- building the song
interface Beat { id: string; st: number; prio: number; est: number; /** the event it belongs to, and whether that event can do without it */ ev: number; core: boolean; make: (t: Teller) => string | null }
const MUST = 100;
export function tellPoem(run: RunRecord, avoid: ReadonlySet<number> = NEVER): Telling {
  const seed = hashStr([run.seed, run.day, run.hour, run.mode, run.kills, run.won, run.deeds.length, ...run.lives.map(pid)].join('~')), rng = new Rng(seed), D = digest(run, rng), { lives, last } = D, end = lives[lives.length - 1];
  const multi = lives.length > 1, all = lives.flatMap((L) => L.evs), has = (k: DeedKind) => all.some((e) => e.kind === k || e.flags.has(k)), zone = zoneOf(run), F = facts(last), solo = run.mode === 'single_combat', best = (l: Ev[]) => [...l].sort((a, b) => b.rank - a.rank)[0] as Ev | undefined;
  const doomed = new Set<string>(); for (const e of all) if (e.who && (e.dead || /^(body|funeral)/.test(e.kind))) doomed.add(pid(e.who)); for (const L of lives) { if (L.fell || L.vague) doomed.add(pid(L.p)); if (L.fell?.who) doomed.add(pid(L.fell.who)); }
  const left = (k: DeedKind) => best(end.evs.filter((e) => e.kind === k && e.who && !doomed.has(pid(e.who))))?.who, freed = left('spared'), kept = left('saved'), body = best(all.filter((e) => /^(body|funeral)/.test(e.kind) && e.who)), top = best(D.named) ?? best(all.filter((e) => e.who && aboutHim(e.kind)));
  const avenged = D.named.find((e) => e.life && same(lives[e.life - 1].fell?.who, e.who)), twice = D.named.find((e, i) => e.who!.parent && !e.who!.daughter && D.named.some((x, j) => j < i && x.who!.parent === e.who!.parent && x.who!.town === e.who!.town))?.who;
  const quiet = run.mode === 'walk' || (!D.kills && !D.dead && all.every((e) => ['omen', 'gift', 'race_won', 'contest_won', 'funeral'].includes(e.kind)));

  // what may be said of the whole
  const tags = new Set<string>([...HOUR_TAGS[run.hour].split(' '), multi ? 'multi' : 'single', D.dead ? 'dead' : 'alive', ...['achaean', 'trojan', 'woman', 'man', 'hero', 'near', 'far', 'city', 'late'].filter((x) => F.has(x))]);
  for (const [x, on] of [['river', zone === 'river'], ['plain', zone === 'plain'], ['sand', zone === 'ships'], ['won', run.won === true], ['lost', run.won === false], ['walk', quiet], ['duelmode', solo], ['kills3', D.kills >= 3], ['nokill', !D.kills], ['named2', D.named.length >= 2], ['spared', freed], ['saved', kept], ['fire', has('ship_burned')], ['fire_out', has('ship_saved')], ['duel', has('duel_won')],
    ['behead', top?.kind === 'behead'], ['brothers', twice], ['avenge', avenged], ['last_stand', has('last_stand')], ['gate', has('gate')], ['wall', has('wall')], ['race', has('race_won')], [body?.kind ?? '', body], ['mercy_repaid', end.evs.some((e) => e.kind === 'spared' && same(e.who, end.fell?.who))]] as [string, unknown][]) if (on) tags.add(x);
  const nm = (p?: Person) => (p ? mark(p.name) : null), P = pro(last), g: Vals = {
    P: atPlace(run.where || run.battle || 'the plain'), FOE: sideName(other(last.side)), HOME: last.side === 'achaean' ? 'the ships' : 'the gate', N: num(D.kills), Ncap: cap(num(D.kills)), Nm: men(D.kills), L: num(lives.length), Lcap: cap(num(lives.length)),
    FIRST: nm(lives[0].p), SECOND: nm(lives[1]?.p), LAST: nm(last), SPARED: nm(freed), SPAREDT: freed?.town ? mark(freed.town) : null, SAVED: nm(kept), TOP: nm(top?.who), BODY: nm(body?.who), TWICE: twice ? mark(twice.parent) : null, Subj: cap(P.he), Himself: cap(P.self), Son: cap(P.son),
  };

  // which way to tell it
  const named = D.named.length, heart = best(D.named), hv = heart?.who, plans: [Plan, number][] = quiet ? [['walk', 1]] : lives.length > 3 ? [['roll', 1]] : solo ? [['duel', 1]] : [['chronicle', 26], ['backward', 13]];
  if (plans.length > 1) { if (hv && !hv.daughter && !heroOf(hv) && hv.town && hv.parent && !facts(hv).has('city')) plans.push(['otherside', 17]); if (!multi && D.dead && last.town && last.parent) plans.push(['address', 20]); if (!multi && named >= 2 && named <= 6) plans.push(['question', 11]); }
  const plan = rng.weighted(plans), you = plan === 'address', base: Cast = { me: last }, who0 = lives[0].p, opener: Cast = { me: who0 }, h0 = heroOf(who0), beats: Beat[] = []; let st = 0, ev = 0, evs = 0;
  const add = (id: string, prio: number, est: number, make: Beat['make']) => { beats.push({ id: `${id}.${beats.length}`, st, prio, est, ev, core: !!ev && !/^(bridge|knot|sim|home|intro|fall|strip|duelend|pre)/.test(id), make }); }, stanza = () => { if (beats[beats.length - 1]?.st === st) st++; };
  const line = (id: string, prio: number, est: number, pool: readonly string[] | ((t: Teller) => readonly Tpl[]), c: Cast, o: Say = {}) => add(id, prio, est, (t) => t.say(typeof pool === 'function' ? pool(t) : parse(pool), c, o));
  const like = (prio: number, a: string[], c: Cast) => add('sim', prio, 3.2, (t) => t.simile(a, c)), house = (id: string, prio: number, p: Person, c: Cast, r: Role) => add(id, prio, 1.6, (t) => t.home(p, c, r));

  // ---- the frame
  const fits = (r: { open: string }) => { const t = parse([r.open])[0]; return t.yes.every((x) => tags.has(x)) && !t.no.some((x) => tags.has(x)) && !(you && t.direct); }, rings = RINGS.filter(fits), NONE: Say = { end: 'none' }, FRAME: Say = { end: 'none', spec: 0.25, ear: 0.8 };
  const ring = plan !== 'otherside' && rings.length && (plan === 'backward' || quiet || rng.chance(0.62)) ? rng.weighted(rings.map((r) => [r, 1 + parse([r.open])[0].yes.length * 0.4] as const)) : undefined, far = plan === 'otherside' ? rng.pick(FAR_HOMES) : undefined;
  const openRing = (t: Teller) => t.free(ring!.open, opener, 'none'), shutRing = (t: Teller) => t.free(D.dead ? ring!.dead : ring!.live, base), fate = run.fates.map((x) => fateOf(x)?.verse).find((x) => !!x);
  st = -1; line('invocation', MUST, 2, INVOCATIONS, { me: multi ? who0 : last, v: h0 ? { hadj: h0.adj } : {} }, { ...FRAME, bias: (x) => (x.yes.includes('duelmode') ? 3 : 1) * (plan === 'question' && x.yes.includes('named2') ? 4 : 1) }); st = 0;
  const introduce = (t: Teller): string | null => {
    if (you) return t.say(parse(WHO_YOU), opener, { end: 'me' }); if (!h0) return t.say(parse(WHO), { ...opener, tags: facts(who0) }, { end: 'me' });
    const s = t.say(parse(WHO_HERO), { ...opener, v: { hadj: h0.adj, hadjcap: cap(h0.adj), hepi: t.rng.pick(h0.epithets.filter((x) => !x.includes(who0.parent) && !/\bson\b|daughter/.test(x))), home: '~~' } }, { end: 'me' }); return s && s.replace('~~', t.home(who0, opener, 'me') ?? '');
  };
  const opening = (order: string) => { for (const x of order.split(' ')) {
    const [k, p] = x.split(':'), prio = Number(p ?? MUST);
    if (k === 'ring') { if (ring) add('ring', MUST, 2.4, openRing); } else if (k === 'hour') line('hour', prio, 1.3, HOURS[run.hour], base, NONE); else if (k === 'place') line('place', prio, 1.5, (t) => parse(PLACES_IN[zone]).filter((y) => !t.used.has('P') || !y.text.startsWith('It was {P}')), base, NONE);
    else if (plan !== 'roll') { add('who', prio, 1.8, introduce); if (!h0) house('home0', D.dead ? 56 : 48, who0, opener, 'me'); if (!quiet) line('arming', 26, 1.4, ARMING, opener, { end: 'me' }); }
  } if (fate) add('fate', 52, 2, (t) => t.free(refit(fate, last, you), base, 'none')); };
  if (quiet) opening('ring hour:80 who place:60');
  else if (plan === 'backward') { add('ring', MUST, 2.4, shutRing); line('back', MUST, 1.4, BACK, base); stanza(); opening('hour:80 place:74 who'.replace('ring', '')); }
  else { if (far) { add('far', MUST, 2.4, (t) => t.free(far.open, { ...base, vic: hv }, 'none')); stanza(); } opening(far ? 'hour:78 place:74 who' : rng.pick(['ring hour:66 place:74 who', 'hour:78 place:74 ring who', 'who hour:74 place:76 ring', 'place:78 who hour:60 ring', 'hour:78 who place:74 ring'])); }

  // when little happened there is more time to look about
  if (!quiet && all.length < 3) { line('scene', 17, 1.8, SCENES.plain, base, NONE); line('gnome', 14, 1.1, GNOMES, base, NONE); line('scene', 12, 1.8, SCENES.plain, base, NONE); }

  // ---- the deeds
  const wounders = new Map<number, Person[]>(), letGo = new Set<string>(); let prevT = -1, prevWhere = '', hurt = false;
  const castOf = (e: Ev): Cast => { const d = e.d; return { me: lives[e.life].p, vic: e.who, d, w: e.w, tags: strokeTags(e.kind, d, e.w, e.who, doomed), v: { N: d.n ? num(d.n) : null, Ncap: d.n ? cap(num(d.n)) : null, Nm: d.n ? men(d.n) : null, X: thing(d) } }; };
  /** What this has to do with what went before. */
  const knot = (e: Ev, c: Cast): boolean => {
    const V = e.who!, me = c.me, k = lives.slice(0, e.life).filter((x) => same(x.fell?.who, V)).pop(), earlier = (f: (p: Person) => boolean) => D.named.find((x) => !same(x.who, V) && x.d.t < e.d.t && f(x.who!));
    if (!aboutHim(e.kind)) { if (lives.some((x, j) => j < e.life && same(x.p, V))) line('knot', 84, 1.2, KNOTS.former, c, NONE); return false; } let need = '', pool: readonly string[] | undefined;
    const bro = V.parent && !V.daughter && earlier((p) => p.parent === V.parent && p.town === V.town && !p.daughter), from = !facts(V).has('city') && earlier((p) => p.town === V.town);
    if (k) pool = e.kind === 'spared' ? KNOTS.forgive : KNOTS.avenge; else if (letGo.has(`${e.life}${pid(V)}`)) pool = KNOTS.mercy_wasted; else if (wounders.get(e.life)?.some((p) => same(p, V))) pool = KNOTS.settle; else if (!heroOf(me) && heroOf(V)) pool = KNOTS.hero_falls;
    else if (bro) { pool = KNOTS.brothers; need = pid(bro.who!); } else if (V.parent && V.parent === me.parent && V.town !== me.town) pool = KNOTS.namesake; else if (from) { pool = KNOTS.neighbours; need = V.town; }
    if (pool) add('knot', k ? 97 : 90, 1.6, (t) => (need && !t.met.has(need) ? null : t.say(parse(pool), k ? { ...c, prev: k.p } : c, NONE))); return !!pool;
  };
  const VIC: Say = { end: 'vic' }, ME: Say = { end: 'me' };
  const brief = (t: Teller, e: Ev, c: Cast): string | null => { const s = t.say(parse(STRIKE), c, VIC); if (!s) return t.free('{S} killed {VF}.', c, 'vic'); return `${s} ${(e.d.place && t.rng.chance(0.6) && t.say(parse(WOUND[e.d.place]), c, VIC)) || (t.say(parse(FALL), c, VIC) ?? '')}`; };
  const stroke = (t: Teller, e: Ev, c: Cast, main: boolean): string | null => (!main && e.kind === 'kill' && t.rng.chance(0.45) ? null : t.say(mains(e.kind, e.w), c, { end: 'vic', bias: (x) => (/\{(VF|T)\}/.test(x.text) && !t.met.has(pid(e.who!)) ? 1.5 : 1) * (e.d.place || !/\{(AT|IN)\}/.test(x.text) ? 1 : 0.3) })) ?? brief(t, e, c);
  const tell = (e: Ev, order: string) => {
    const d = e.d, V = e.who, c = castOf(e), k = e.kind, big = e === heart, gap = prevT < 0 ? 50 : d.t - prevT, tick = new Set([gap < 20 ? 'quick' : gap > 100 ? 'later' : '', d.where && d.where !== prevWhere && d.where !== run.where ? 'where' : '', hurt ? 'hurt' : ''].filter(Boolean)); e.told = true; let p0 = big ? MUST : clamp(52 + e.rank * 4, 55, 95); ev = ++evs;
    if (tick.size) line('bridge', tick.has('where') ? 58 : 22, 1, parse(BRIDGES).some((x) => x.yes.some((y) => tick.has(y))) ? () => parse(BRIDGES).filter((x) => x.yes.some((y) => tick.has(y))) : [], { ...c, tags: tick }, NONE);
    prevT = d.t; prevWhere = d.where ?? prevWhere; if (k === 'wounded') noteWound(e); if (!V && ANON[k]) { line('anon', p0, 1.6, ANON[k]!, c); return; } if (V && knot(e, c)) p0 = Math.max(p0, 91);
    if (!aboutHim(k)) {
      const pool = parse(DEEDS[(k === 'race_won' ? 'race' : k === 'contest_won' ? 'contest' : k) as keyof typeof DEEDS]), heard = k === 'omen' && omenOf(d.note)?.heard; line(k, p0, 2, () => (heard ? pool.filter((x) => !/\bsaw\b/.test(x.text)) : pool), c, ME);
      if (V && k !== 'wounded' && !lives.some((x) => same(x.p, V))) house('homeF', k === 'saved' ? 34 : 57, V, c, 'vic'); if (!c.tags!.has('v_held')) like(46 + e.rank * 4, acts(e), c); return;
    }
    const duel = e.flags.has('duel_won'); if (e.flags.has('champion')) line('champion', k === 'champion' ? p0 : 76, 1.8, DEEDS.champion, c); else if (duel && (e.dead || k === 'spared')) line('duel', big ? MUST : 88, 2, DEEDS.duel, c, NONE); if (duel && e.dead) { like(solo ? 86 : 50, ['duel'], c); if (solo) house('homeD', 62, c.me, c, 'me'); }
    if (k === 'spared') { letGo.add(`${e.life}${pid(V!)}`); line(k, Math.max(p0, 92), 2, DEEDS.spared, c); like(66, ['spared'], c); house('homeS', 58, V!, c, 'vic'); return; } if (k === 'disarm' || k === 'stripped') { line(k, p0 - 8, 1.6, DEEDS[k], c, ME); return; } if (k === 'champion' || !V) return;
    const known = e === known0, way = order ? 'intro' : !big ? 'plain' : duel ? 'after' : !you && /^(kill|shot|throw)$/.test(k) && rng.chance(0.4) ? 'voc' : rng.chance(0.45) ? 'intro' : 'after', homely = big && known ? 0 : big ? 94 : 33 + e.rank;
    if (way === 'intro') { line('intro', big || order ? 90 : 50, 1.6, (t) => (t.met.has(pid(V)) && !order ? [] : parse(VINTRO).filter((x) => (order ? x.yes.includes(order) : !x.yes.includes('first') && !x.yes.includes('last')))), c); house('homeV', homely, V, c, 'vic'); }
    if (e.flags.has('disarm')) line('pre', 46, 1.6, DEEDS.disarm, c);
    if (!e.dead) { add('duel', Math.max(p0, 80), 3.6, (t) => { const a = k === 'duel_won' && t.say(parse(DEEDS.duel), c, NONE), b = d.place && t.say(parse(STRIKE).filter((x) => !/killed|brought down/.test(x.text)), c, VIC); return `${a || ''} ${b || ''} ${t.say(parse(DEEDS.duel_end), c, ME) ?? ''}`; }); if (solo && !end.fell) like(86, ['duel'], c); } else if (way === 'voc') add('voc', p0, 2, (t) => t.say(parse(VOCATIVE), c) ?? stroke(t, e, c, true)); else add('stroke', p0, 1.9, (t) => stroke(t, e, c, big || e.rank > 6));
    if (way === 'voc') add('homeV', homely, 1.6, (t) => t.home(V, c, 'vic', t.focus === 'none' ? 'vic' : undefined)); if (e.dead) like(big ? 93 : 42 + e.rank * 3.4, acts(e), c); if (way === 'after' || way === 'plain') house('homeV', homely, V, c, 'vic');
    if (duel && e.dead) line('duelend', 60, 1.4, DEEDS.duel_end, c, ME); if (e.flags.has('stripped')) line('strip', 47, 1.7, DEEDS.stripped, c, ME); if (way === 'plain') line('fall', 18, 1, FALL, c, VIC);
  };
  const known0 = far ? heart : undefined, noteWound = (e: Ev) => { hurt = true; if (e.who) wounders.set(e.life, [...wounders.get(e.life) ?? [], e.who]); };
  const catalogue = (list: Ev[], seq: boolean) => {
    if (!list.length) return; const me = lives[list[0].life].p; if (list.length === 1) { const e = list[0], c = castOf(e); add('one', 44 + e.rank, 1.8, (t) => brief(t, e, c)); return; }
    add('catalogue', 80 + list.length, 1.6 + Math.min(6, list.length) * 0.75, (t) => {
      const open = t.say(parse(CATALOGUE.open), { me, tags: new Set(seq ? ['seq'] : []) }, NONE); if (!open) return null; const items: string[] = []; let was = -1;
      for (const e of list.slice(0, 6)) {
        t.focus = 'vic'; const c: Cast = { ...castOf(e), as: 'vic', tags: facts(e.who!) }, [i, s] = t.rng.pick(['{VF}, #', '{V}, {aVN} out of {VT}', '{V} of {VT}, #', '{VF}, {AT}', '{V}, {VPs} {vson}, #', '{VF}'].map((x, j) => [j, x] as const).filter(([j]) => j !== was && (j !== 3 || e.d.place))); was = i;
        const tag = s.includes('#') ? t.say(parse(TAGS), c, VIC) : '', r = t.fill(parse([s.replace('#', '%')])[0], c); if (!r) continue; for (const x of r.known) t.known.add(x); for (const x of r.met) t.met.add(x); items.push(r.text.replace('%', tag ?? '').replace(/, $/, ''));
      }
      t.focus = 'none'; if (items.length < 2) return items.length ? `There was ${items[0]}.` : null; const semi = items.some((x) => x.includes(',')) ? ';' : ''; return `${open} ${items.slice(0, -1).join(semi ? '; ' : ', ')}${semi} and ${items[items.length - 1]}. ${(t.rng.chance(0.6) && t.say(parse(CATALOGUE.close), { me }, NONE)) || ''}`;
    });
  };
  const fall = (L: Life) => {
    const d = L.fell; if (!d) return; const final = L === end, k = d.who, w = weaponIn(d, k), h = heroOf(L.p), K = strokeTags('fell', d, w, k, doomed), c: Cast = { me: L.p, vic: k, d, w, tags: K }, evs = L.evs; if (d.note && /crowd|surge|mob|press/i.test(d.note)) K.add('surge'); if (evs.some((e) => e.dead)) K.add('killer');
    const spared = evs.some((e) => e.kind === 'spared' && same(e.who, k)), inDuel = solo && k; if (inDuel) { K.add('induel').add('lostduel'); if (!evs.some((e) => same(e.who, k))) { line('duel', MUST, 2, DEEDS.duel, c, NONE); like(88, ['duel'], c); house('homeK', 84, k, c, 'vic'); house('homeD', 64, L.p, c, 'me'); } }
    const special = ['fire', 'fall', 'water', 'wheels', 'surge', 'bow', 'induel'].filter((x) => K.has(x)), pool = parse(FELL).filter((t) => (special.length && (!k || inDuel) ? t.yes.some((x) => special.includes(x)) : !t.yes.some((x) => /^(fire|fall|water|wheels|surge)$/.test(x) && !K.has(x))) && (d.place || !t.text.includes('{AT}')));
    if (spared) line('knot', 97, 1.8, KNOTS.mercy_repaid, c, VIC); else if (heroOf(k) && !h && !inDuel) line('knot', 92, 1.6, KNOTS.hero_kills, c, VIC);
    // often the last blow is told from the other side of the spear, in the words that were his
    const turn: Cast = { me: k ?? L.p, vic: L.p, d, w, tags: strokeTags(w?.cls === 'bow' ? 'shot' : 'kill', d, w, L.p, doomed) }, swap = !!k && !you && !inDuel && !!w && !special.some((x) => x !== 'bow') && !h && rng.chance(0.42);
    add('fell', MUST, swap ? 3 : 2, (t) => { if (swap) { const a = spared || heroOf(k) ? '' : t.say(parse(FELLER), c, VIC) ?? ''; t.focus = 'me'; const b = t.say(mains(w.cls === 'bow' ? 'shot' : 'kill', w), turn, VIC); t.focus = 'me'; if (b) return `${a} ${b}`; } return t.say(pool, c, { end: 'me', ear: 1.4, bias: (x) => (x.yes.some((y) => special.includes(y)) ? 2 : 1) }) ?? t.free(k ? '{VF} killed {him}.' : 'And there {S} died.', c, 'me'); });
    if (h && final) { add('words', 86, 1, (t) => t.free(`“${t.rng.pick(h.last)}” ${t.rng.pick(['That was all that {he} said.', '{He} said it to nobody, plainly.', 'They bent down to hear it.'])}`, c, 'me')); add('lament', 74, 1.4, (t) => t.free(h.lament, c, 'none')); return; }
    line('lastly', final ? 82 : 46, 1.7, LASTLY, c, ME); if (final) { like(47, ['fell'], c); line('lastly2', 28, 1.5, LASTLY, c, ME); }
  };
  const pass = (L: Life, N: Life) => { const q = L.evs.some((e) => e.kind === 'saved' && same(e.who, N.p)) ? 'qsaved' : heroOf(N.p) ? 'qhero' : '', c: Cast = { me: L.p, next: N.p, tags: new Set([q]) }; line('pass', MUST, 2, () => parse(PASS).filter((x) => !q || x.yes.includes(q)), c, { end: 'next' }); like(!multi || lives.length > 3 ? 30 : rng.chance(0.45) ? 78 : 40, ['pass'], c); house('homeN', 52, N.p, c, 'next'); add('switch', MUST, 0, (t) => { if (t.focus === 'next') t.focus = 'me'; return null; }); };
  const live = (L: Life, room: number) => {
    const evs = [...L.evs].sort((a, b) => a.d.t - b.d.t), slain = evs.filter((e) => e.dead && e.who), ranked = evs.filter((e) => e.rank >= 0).sort((a, b) => +(b === heart) - +(a === heart) || b.rank - a.rank), pick = new Set(ranked.slice(0, room)), ends = plan === 'question' ? [slain[0], slain[slain.length - 1]] : []; for (const e of ends) if (e) pick.add(e);
    // many small deaths go into one list; a few are told where they stand
    const small = evs.filter((e) => !pick.has(e) && e.dead && e.who), gather = small.length > 2, hold: Ev[] = []; let n = 0; const at = gather ? evs.indexOf(small[Math.floor(small.length * 0.6)]) : -1, flush = () => { catalogue(hold.splice(0), true); };
    evs.forEach((e, i) => {
      if (pick.has(e)) { flush(); if (n && (e === heart || beats.filter((b) => b.st === st && b.prio > 55).length >= 3)) stanza(); tell(e, e === ends[0] ? 'first' : e === ends[1] ? 'last' : ''); ev = 0; n++; } else if (e.kind === 'wounded') noteWound(e); else if (e.kind === 'spared' && e.who) letGo.add(`${e.life}${pid(e.who)}`); else if (small.includes(e) && !gather) hold.push(e);
      if (i === at) { stanza(); catalogue(small, false); stanza(); }
    }); flush();
  };
  if (quiet) {
    stanza(); const pools = [SCENES[zone === 'city' || zone === 'wall' || (zone !== 'ships' && last.side === 'trojan') ? 'city' : 'camp'], SCENES.plain]; [88, 86, 84, 60, 50, 40].forEach((p, i) => { line('scene', p, 1.8, pools[i % 3 === 2 ? 1 : 0], base, NONE); if (i === 2) { stanza(); live(end, 4); stanza(); } });
  } else if (plan === 'roll') {
    // a long line: most get a sentence, one or two get their day
    const score = (L: Life) => L.evs.reduce((s, e) => s + Math.max(0, e.rank), 0), full = new Set(lives.filter((L) => !L.vague && L !== end).sort((a, b) => score(b) - score(a)).slice(0, lives.length > 7 ? 1 : 2)).add(end); let shown = 0, over = 0;
    lives.forEach((L, i) => {
      const prev = lives[i - 1], c: Cast = { me: L.p }; if (!full.has(L)) {
        if (!i || full.has(prev)) stanza(); if (shown >= 7) { over++; return; } shown++; const kills = L.evs.filter((e) => e.dead).length, d = L.fell, w = d ? weaponIn(d, d.who) : null, K = d ? strokeTags('fell', d, w, d.who, doomed) : new Set(['vague']); if (d && D.exact) K.add(kills ? 'kills' : 'nokill');
        const pool = parse(ROLL).filter((t) => t.yes.every((x) => K.has(x)) && t.yes.includes('vague') === K.has('vague') && (d?.place || !t.text.includes('{AT}'))); add('roll', i ? 97 : MUST, 1.6, (t) => { t.focus = 'none'; const x: Cast = { ...c, vic: d?.who, d, w, tags: K, v: { N: num(kills), Nm: men(kills) } }; return t.say(pool, x, NONE) ?? t.free('{NF}, out of {HT}.', x, 'none'); }); return;
      }
      const k = over; over = 0; if (k) add('more', MUST, 1, (t) => t.free(t.rng.pick([`Then there ${k === 1 ? 'was one' : `were ${num(k)}`} more, and it went the same way.`, `${cap(num(k))} more ${k === 1 ? 'was' : 'were'} called, and got up, and went; I have the ${k === 1 ? 'name' : 'names'} somewhere.`, `After that came ${num(k)} of whom I know nothing but that ${k === 1 ? 'he' : 'they'} got up.`]), base, 'none')); stanza();
      if (prev?.fell && full.has(prev)) pass(prev, L); else { line('who', MUST, 1.8, WHO, { ...c, tags: facts(L.p) }, ME); house('homeR', 58, L.p, c, 'me'); } live(L, 2); stanza(); fall(L);
    });
  } else lives.forEach((L, i) => {
    const prev = lives[i - 1]; hurt = false; prevT = -1; stanza(); if (i) { if (prev.fell && !prev.vague) pass(prev, L); else line('who', MUST, 1.8, WHO, { me: L.p, tags: facts(L.p) }, ME); }
    const n = L.evs.length, slain = L.evs.filter((e) => e.dead).length; live(L, multi ? (lives.length > 2 ? 2 : 3) : slain > 5 ? 4 : clamp(2 + Math.ceil(n * 0.45), 3, 6)); stanza(); fall(L);
  });

  // ---- how it came out, and what is left
  stanza(); const rest = D.kills - named; if (rest > 0 && named) line('unnamed', rest > 2 ? 62 : 46, 1.8, UNNAMED, { ...base, tags: new Set([rest > 1 ? 'many' : 'one']), v: { N: num(rest), Ncap: cap(num(rest)) } }); if (D.kills >= 3) line('count', D.kills > 5 ? 64 : 48, 1.5, COUNT, base, NONE);
  if (!quiet && !solo && run.mode !== 'ares') { if (run.won !== null) line('outcome', 96, 1.6, run.won ? OUTCOME.won : OUTCOME.lost, base, NONE); else if (run.mode === 'long_war') line('outcome', 66, 1.6, OUTCOME.draw, base, NONE); }
  if (freed) line('freed', ring || far ? 58 : 78, 2, AFTER_SPARED, { ...base, vic: freed }); else if (kept) line('kept', 72, 1.8, AFTER_SAVED, { ...base, vic: kept });
  if (end.evs.length && !quiet && last !== SOMEBODY && !heroOf(last)) { const epi = epithetFor(last, end.evs.map((e) => e.d), rng); line('named', 36, 1.6, NAMED, { ...base, v: { epi } }, ME); }
  const mourn = (p?: Person) => p?.town && p.parent && !heroOf(p), sad = D.dead ? (mourn(last) ? last : undefined) : mourn(hv) ? hv : undefined; if (sad) line('news', ring || far ? 30 : 88, 2, NEWS, { ...base, vic: hv, as: sad === last ? 'me' : 'vic', tags: facts(sad) }, NONE);
  line('gnome', ring || far || sad ? 20 : 70, 1.2, GNOMES, base, NONE); if (far) add('far', MUST, 2.2, (t) => t.free(far.dead, { ...base, vic: hv }, 'none')); if (ring) add('ring', MUST, 2.4, plan === 'backward' ? openRing : shutRing);

  // ---- fit it to the length
  const target = clamp(Math.round(22 + all.filter((e) => e.told).length * 3 + (lives.length - 1) * 2.4 + (quiet ? 2 : 0)), 26, 41), draw = () => render(beats, on, new Teller(g, tags, you, avoid), seed); const lone = (b: Beat) => !!b.ev && !b.core && !beats.some((x) => x.core && x.ev === b.ev && on.has(x)); let on = new Set(beats.filter((b) => b.prio >= 50)), r: Rendered, fair: Rendered | undefined; on = new Set([...on].filter((b) => !lone(b)));
  const miss = (n: number) => Math.abs(n - target) + (n < 21 || n > 43 ? 50 : 0);
  for (let i = 0; i < 9; i++) {
    r = draw(); if (!fair || miss(r.n) < miss(fair.n)) fair = r; if (Math.abs(r.n - target) <= 2 && r.n <= 41) break;
    if (r.n > target) { let over = r.n - Math.min(target, 41); const out = [...on].filter((b) => b.prio < MUST).sort((a, b) => a.prio - b.prio); if (!out.length) break; for (const b of out) { if (over <= 0) break; if (on.delete(b)) over -= (r.syl.get(b.id) ?? 0) / 14.8; if (b.core) for (const x of beats) if (x.ev === b.ev && on.has(x) && lone(x)) { on.delete(x); over -= (r.syl.get(x.id) ?? 0) / 14.8; } } }
    else { let want = target - r.n; const more = beats.filter((b) => !on.has(b) && b.prio > 9).sort((a, b) => b.prio - a.prio); if (!more.length) break; for (const b of more) if (want >= b.est * 0.6 && !lone(b)) { on.add(b); want -= b.est; } }
  }
  r = fair!;
  const t = r.t, clean = (s: string) => unmark(tidy(s)), pick = (k: string, pool: readonly string[], c: Cast, spec: number) => { t.rng = new Rng(hashStr(`${seed}:${k}`)); t.focus = 'none'; return t.say(parse(pool), c, { spec, ear: 0.6 }) ?? '{NAME}'.replace('{NAME}', last.name); }; t.you = false;
  const epitaph = clean(pick('epitaph', D.dead ? EPITAPHS.dead : EPITAPHS.alive, base, 1)); t.known.clear(); const couplet = pick('couplet', COUPLETS, base, 0.4).split(' / '), title = unmark(pick('title', TITLES, { ...base, prev: avenged && lives[avenged.life - 1].p }, 0.9));
  return { poem: { title, invocation: lineate(r.invocation).map(unmark).join('\n'), stanzas: r.stanzas.map((x) => x.map(unmark)), epitaph, couplet: couplet.map((x, i) => (i && !/[.!?]”?$/.test(couplet[0]) ? unmark(x) : clean(x))).join('\n') }, plan, similes: t.similes.map(clean), used: [...t.used].map(hashStr) };
}
/** The makings of a fate are told of a man; mend them for the one we have. */
const refit = (s: string, p: Person, you: boolean) => { const o = you ? YOU : pro(p); return conjugate(s.replace(/\bhe\b/g, o.he + (you ? SUBJ : '')).replace(/\bHe\b/g, cap(o.he) + (you ? SUBJ : '')).replace(/\bhim\b/g, o.him).replace(/\bhis\b/g, o.his)); };
interface Rendered { n: number; invocation: string; stanzas: string[][]; t: Teller; syl: Map<string, number> }
function render(beats: readonly Beat[], on: ReadonlySet<Beat>, t: Teller, seed: number): Rendered {
  const chunks: string[][] = [], syl = new Map<string, number>(); let invocation = '', st = -9;
  for (const b of beats) {
    if (!on.has(b)) continue; if (b.st !== st) { st = b.st; chunks.push([]); t.focus = 'none'; } t.rng = new Rng(hashStr(`${seed}:${b.id}`)); const s = b.make(t); if (!s?.trim()) continue;
    if (s.includes(t.g.P!)) t.used.add('P'); const x = tidy(s); syl.set(b.id, lineSyl(x)); if (b.st < 0) invocation = x; else chunks[chunks.length - 1].push(x);
  }
  // stanzas of two to nine lines
  const set = chunks.filter((c) => c.length).map((s) => ({ s, l: lineate(s.join(' ')) })), make = (s: string[]) => ({ s, l: lineate(s.join(' ')) });
  for (let i = 0; i < set.length && set.length < 14; i++) if (set[i].l.length > 9 && set[i].s.length > 1) { const s = set[i].s, half = lineSyl(s.join(' ')) / 2; let k = 1, sum = lineSyl(s[0]); while (k < s.length - 1 && sum < half) sum += lineSyl(s[k++]); set.splice(i, 1, make(s.slice(0, k)), make(s.slice(k))); i--; }
  for (let i = 1; i < set.length; i++) if (set[i].l.length < 2 && set[i - 1].l.length < 8) { set.splice(i - 1, 2, make([...set[i - 1].s, ...set[i].s])); i--; }
  const stanzas = set.map((x) => x.l); return { n: stanzas.reduce((n, x) => n + x.length, 0) + lineate(invocation).length + 3, invocation, stanzas, t, syl };
}
/** An epic song about what was done, twenty to forty-four lines in all; the same for the same record. */
export const makePoem = (run: RunRecord, avoid?: ReadonlySet<number>): Poem => tellPoem(run, avoid).poem;
/** The whole as plain text. */
export const poemText = (p: Poem): string => [p.title, p.invocation, ...p.stanzas.map((s) => s.join('\n')), p.epitaph, p.couplet].join('\n\n');

// ---------------------------------------------------------------- single lines
const single = (rng: Rng, you: boolean, tags: ReadonlySet<string> = new Set()) => { const t = new Teller({}, tags, false); t.rng = rng; t.you = you; return t; };
/** One line for the screen, the moment a thing is done. `person` did it; with `you` false he is spoken of by name. */
export function lineFor(deed: Deed, person: Person, rng: Rng, you = true): string {
  const w = weaponIn(deed, deed.kind === 'wounded' || deed.kind === 'fell' ? deed.who : person), t = single(rng, false), N = deed.n ? num(deed.n) : null, c: Cast = { me: person, vic: deed.who, d: deed, w, you: you ? 'me' : 'none', tags: strokeTags(deed.kind, deed, w, deed.who), v: { N, Ncap: N && cap(N), X: thing(deed) } };
  const s = t.say(parse(SHOUTS[deed.kind] ?? SHOUTS.kill), c); return s ? unmark(tidy(s)) : deed.who ? `${deed.who.name}.` : 'It is done.';
}
/** Who that was: a name, a town, and one thing left at home. */
export function obituary(person: Person, rng: Rng): string {
  const t = single(rng, false), c: Cast = { me: person }, [a, b] = rng.pick(parse(OBITS).filter((x) => person.parent || !/HP|NF/.test(x.text))).text.split('{home}'), bit = (s = '') => (s.trim() && t.free(s, c, 'me')) || '', x = bit(a), y = t.home(person, c, 'me') ?? ''; return unmark(tidy(`${x} ${y} ${bit(b)}`));
}
/** For the black screen when a life ends. */
export function deathLine(rng: Rng, person?: Person, deed?: Deed): string {
  const w = deed ? weaponIn(deed, deed.who) : null, tags = deed ? strokeTags('fell', deed, w, deed.who) : new Set<string>(); if (person?.town && person.parent) tags.add('p');
  const how = parse(DARK).filter((x) => !x.yes.some((y) => /^(water|fire|fall|wheels|bow)$/.test(y) && w?.cls !== y)); return unmark(tidy(single(rng, false, tags).say(how, { me: person ?? SOMEBODY, vic: deed?.who, d: deed, w }) ?? 'The dark comes down like the lid on a jar.'));
}
