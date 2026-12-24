// Grammar of the songs: names, numbers, pronouns, weapons and wounds put into words,
// and the ear: syllables, beats, and where a long line may be broken.
import type { DeedKind, HitPlace, Person, Side } from '../deeds.ts';
import type { Rng } from '../../core/math.ts';

/** Marks a word as a proper name for the syllable counter; stripped from finished text. */
export const NM = '\u2060';
export const mark = (s: string) => s.replace(/(^|[\s-])(?=[A-Z])/g, `$1${NM}`);
export const unmark = (s: string) => s.replaceAll(NM, '');

// ---------------------------------------------------------------- small grammar
/** Achilles’, Hector’s */
export const poss = (n: string) => (/s$/i.test(n) ? `${n}’` : `${n}’s`);
export const an = (w: string) => (/^(eu|uni|one\b|use)/i.test(w.replace(NM, '')) ? 'a ' : /^[aeiou]/i.test(w.replace(NM, '')) ? 'an ' : 'a ') + w;
const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** 21 → twenty-one; 0 → no */
export function num(n: number): string {
  n = Math.max(0, Math.round(n));
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  if (n < 1000) return (n < 200 ? 'a' : ONES[Math.floor(n / 100)]) + ' hundred' + (n % 100 ? ` and ${num(n % 100)}` : '');
  return 'more than a thousand';
}
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
export const ordinal = (n: number) => ORD[n] ?? `${num(n)}th`;
export const men = (n: number) => (n === 1 ? 'one man' : `${num(n)} men`);
export const cap = (s: string) => s.replace(/^([\u2060“‘]*)(\p{Ll})/u, (_, a: string, b: string) => a + b.toUpperCase());
export const words = (s: string) => (s.match(/[\p{L}\p{N}’'-]*\p{L}[\p{L}\p{N}’'-]*/gu) ?? []).length;

export interface Pro { he: string; him: string; his: string; self: string; man: string; son: string; boy: string; parent: string; was: string; is: string; has: string; s: string; hs: string }
export const YOU: Pro = { he: 'you', him: 'you', his: 'your', self: 'yourself', man: 'man', son: 'son', boy: 'boy', parent: 'father', was: 'were', is: 'are', has: 'have', s: '', hs: 'yours' };
export const pro = (p: Pick<Person, 'daughter' | 'people' | 'hero'>): Pro => p.daughter
  ? { he: 'she', him: 'her', his: 'her', self: 'herself', man: 'woman', son: 'daughter', boy: 'girl', parent: p.people === 'Amazon' && !p.hero ? 'mother' : 'father', was: 'was', is: 'is', has: 'has', s: 's', hs: 'hers' }
  : { he: 'he', him: 'him', his: 'his', self: 'himself', man: 'man', son: 'son', boy: 'boy', parent: 'father', was: 'was', is: 'is', has: 'has', s: 's', hs: 'his' };
export const sideName = (s: Side) => (s === 'achaean' ? 'Achaean' : 'Trojan');
export const other = (s: Side): Side => (s === 'achaean' ? 'trojan' : 'achaean');

/** “at the ford”, whatever form the place arrives in. */
export function atPlace(where: string, prep = 'at'): string {
  let w = where.trim().replace(/[.]+$/, ''); if (!w) return 'on the plain';
  if (/^(at|by|before|under|in|on|between|among|beside|near|below|above|outside|inside|within|along|behind|over|across|around|round)\b/i.test(w)) return w[0].toLowerCase() + w.slice(1);
  w = w.replace(/^The /, 'the ');
  if (/^(the|a|an) /.test(w)) return `${/^the (plain|beach|shore|road|wall|walls|ramparts?|tower|hill|bank|sand|field)\b/.test(w) ? 'on' : prep} ${w}`;
  if (/^(Troy|Ilion|Thymbra|Scamander|Callicolone|Batieia)$/.test(w)) return `${prep} ${w}`;
  return `${prep} the ${w}`;
}

// ---------------------------------------------------------------- weapons
export type WeaponClass = 'spear' | 'sword' | 'axe' | 'blunt' | 'bow' | 'stone' | 'shield' | 'hands' | 'fire' | 'fall' | 'water' | 'wheels';
export interface WeaponWords { noun: string; cls: WeaponClass; act: 'pierce' | 'hew' | 'crush' | 'none' }
const WP: [RegExp, string, WeaponClass, WeaponWords['act']][] = [
  [/bow|arrow/, 'arrow', 'bow', 'pierce'],
  [/enchos|great.?spear/, 'great spear', 'spear', 'pierce'], [/javelin/, 'javelin', 'spear', 'pierce'], [/pike/, 'ship-pike', 'spear', 'pierce'],
  [/broken|^shaft/, 'broken shaft', 'spear', 'pierce'], [/dory|spear|lance/, 'spear', 'spear', 'pierce'],
  [/khopesh|sickle/, 'sickle-sword', 'sword', 'hew'], [/kopis|curved/, 'curved sword', 'sword', 'hew'], [/falx|scythe/, 'scythe-sword', 'sword', 'hew'],
  [/long.?sword/, 'long sword', 'sword', 'hew'], [/rapier|narrow/, 'narrow sword', 'sword', 'pierce'], [/xiphos|sword|blade/, 'sword', 'sword', 'hew'], [/dagger|knife/, 'knife', 'sword', 'pierce'],
  [/labrys|double/, 'double axe', 'axe', 'hew'], [/sagaris|battle.?axe/, 'battle-axe', 'axe', 'hew'], [/axe|hatchet/, 'axe', 'axe', 'hew'],
  [/maul|hammer/, 'maul', 'blunt', 'crush'], [/club/, 'club', 'blunt', 'crush'], [/mace/, 'mace', 'blunt', 'crush'], [/staff|stick|sceptre/, 'staff', 'blunt', 'crush'],
  [/rock|stone/, 'stone', 'stone', 'crush'], [/shield|aspis|tower|pelta|dipylon|buckler|eight|rim/, 'shield', 'shield', 'crush'],
  [/hand|fist|kick|strangl|wrestl/, 'bare hands', 'hands', 'crush'], [/torch|fire|flame|burn|pitch/, 'fire', 'fire', 'none'],
  [/fall|fell|height|plunge/, 'fall', 'fall', 'none'], [/river|water|drown|sea|scamander/, 'river', 'water', 'none'], [/chariot|horse|wheel|trampl/, 'wheels', 'wheels', 'crush'],
];
/** Accepts the gear ids of the armoury (dory, kopis …) as well as plain words. */
export function weaponWords(raw: string | undefined): WeaponWords | null {
  if (!raw) return null; const s = raw.toLowerCase();
  for (const [re, noun, cls, act] of WP) if (re.test(s)) return { noun, cls, act };
  return null;
}
/** Plain names for the armoury, for the `weapon` fields of people and deeds. */
export const WEAPON_NAMES: Record<string, string> = {
  dory: 'spear', enchos: 'great spear', javelin: 'javelin', pike: 'ship-pike', shaft: 'broken shaft', xiphos: 'short sword', longsword: 'long sword', kopis: 'curved sword', khopesh: 'sickle-sword', rapier: 'narrow sword', dagger: 'knife',
  labrys: 'double axe', axe: 'axe', sagaris: 'battle-axe', maul: 'maul', club: 'club', mace: 'mace', falx: 'scythe-sword', torch: 'torch', bow: 'bow', arrow: 'arrow', rock: 'stone',
};

// ---------------------------------------------------------------- wounds
interface PlaceWords { at: string[]; into: string[]; hew?: string[]; limb?: string; band: 'high' | 'trunk' | 'limb' }
export const PLACES: Record<HitPlace, PlaceWords> = {
  head: { band: 'high', at: ['at the temple', 'over the ear', 'where the hair starts', 'under the brow'], into: ['in at the temple', 'in under the brow', 'in just over the ear'], hew: ['on the crown of the head', 'across the brow', 'over the ear'] },
  face: { band: 'high', at: ['under the eye', 'beside the nose', 'full in the face', 'in the mouth, in the middle of shouting'], into: ['in at the mouth', 'in under the eye', 'in at the side of the nose'], hew: ['across the mouth', 'on the cheekbone', 'full in the face'] },
  neck: { band: 'high', at: ['under the jaw', 'in the hollow over the breastbone', 'at the side of the neck, where the pulse is', 'in the throat', 'where the neck meets the shoulder'], into: ['in under the jaw', 'through the throat', 'in over the collarbone', 'in at the hollow over the breastbone'], hew: ['on the side of the neck', 'where the neck meets the shoulder', 'under the ear', 'across the throat'] },
  shoulder: { band: 'trunk', limb: 'arm', at: ['at the joint of the shoulder', 'behind the collarbone', 'high in the shoulder'], into: ['in at the shoulder-joint', 'down behind the collarbone', 'deep in the shoulder'], hew: ['on the point of the shoulder', 'where the collarbone ends', 'across the shoulder'] },
  chest: { band: 'trunk', at: ['under the nipple', 'over the heart', 'beside the breastbone', 'between two of the ribs', 'below the armpit'], into: ['in under the nipple', 'in between two of the ribs', 'in below the armpit', 'through the breast'], hew: ['across the breast', 'on the ribs, under the arm', 'below the collarbones'] },
  belly: { band: 'trunk', at: ['over the navel', 'just under the ribs', 'low in the belly', 'in the soft of the side'], into: ['in over the navel', 'in under the ribs', 'in at the soft of the side', 'in above the belt'], hew: ['across the belly', 'just under the ribs', 'in the soft of the side'] },
  groin: { band: 'trunk', limb: 'leg', at: ['in the groin', 'low, by the hip-bone', 'where the thigh goes into the body'], into: ['in at the groin', 'in by the hip-bone', 'in where the thigh joins the body'] },
  arm: { band: 'limb', limb: 'arm', at: ['above the elbow', 'in the forearm', 'in the thick of the arm'], into: ['through the thick of the arm', 'in over the elbow'], hew: ['above the elbow', 'on the forearm', 'below the shoulder'] },
  hand: { band: 'limb', limb: 'hand', at: ['in the palm of the hand', 'through the palm', 'at the wrist'], into: ['through the palm', 'in at the wrist'], hew: ['across the knuckles', 'at the wrist'] },
  thigh: { band: 'limb', limb: 'leg', at: ['high in the thigh, where the great vein is', 'in the thigh, to the bone', 'at the back of the thigh'], into: ['deep in the thigh', 'in at the thigh, to the bone'], hew: ['high on the thigh', 'across the thigh, to the bone'] },
  knee: { band: 'limb', limb: 'leg', at: ['behind the knee', 'under the kneecap', 'at the side of the knee'], into: ['in behind the knee', 'in under the kneecap'], hew: ['behind the knee', 'on the knee'] },
  shin: { band: 'limb', limb: 'leg', at: ['in the calf', 'just over the ankle', 'below the knee'], into: ['in at the calf', 'in just over the ankle'], hew: ['on the shin', 'just over the ankle'] },
  foot: { band: 'limb', limb: 'foot', at: ['through the instep', 'at the heel', 'just at the ankle'], into: ['down through the foot', 'in at the heel'], hew: ['on the instep', 'at the ankle'] },
  back: { band: 'trunk', at: ['between the shoulders', 'in the small of the back', 'beside the spine'], into: ['in between the shoulders', 'in beside the spine', 'in at the small of the back'], hew: ['between the shoulders', 'across the small of the back'] },
};
const NOPLACE: PlaceWords = { band: 'trunk', at: ['past the edge of the shield', 'through the guard', 'where nothing was covered'], into: ['in past the edge of the shield', 'in through the guard'] };
export const placeWords = (p: HitPlace | undefined): PlaceWords => (p && PLACES[p]) || NOPLACE;
/** Deeds in which the other man dies of it. */
export const KILLS: ReadonlySet<DeedKind> = new Set<DeedKind>(['kill', 'behead', 'sever', 'gut', 'impale', 'execute', 'leap', 'throw', 'shot', 'riposte', 'shieldkill', 'barehands']);

// ---------------------------------------------------------------- the ear
/** Words the spelling rules get wrong, by number of syllables. */
const SYL: Record<string, number> = {};
[`the he she me we be ye fire fires fired hour hours our ours once some goes does shoes clothes eyes eye dye dyed poured tired hired prayer prayers real breathe breathed whole whose while there where were are here more bow lived moved loved ear ears year years tear near yes died tied lied cried tried dried mule league tongue weren’t aren’t don’t won’t can’t i’ll you’ll he’ll she’ll they’ll i’ve you’ve they’ve we’ve they’re you’re we’re troy zeus dawn styx muse aren’t sure`,
  `people being horses houses horseman horsemen quiet lion lions poem every evening evenings iron giant something sometimes someone someone’s somewhere somehow naked wicked sacred hatred hundred seeing going doing higher lower flower flowers tower towers power shower really cruel duel duels ruin patient patience ancient ocean soldier soldiers shoulder shoulders onion onions question questions fashion science business different difference breathing cousin orchard orchards half-way before ashore therefore coward cowards reward toward towards olive olives widow creature creatures nearer nearest untied retied able awful evil isn’t wasn’t hasn’t hadn’t didn’t doesn’t couldn’t wouldn’t shouldn’t it’ll unused trojan trojans ida ares hades pallas hermes hera xanthus scaean aulis lethe thetis leather heather weather feather feathers rather gather gathers`,
  `quietly somebody somebody’s everyone everything beloved violent opinion companion idea area usual general several natural wherever poetry chariot chariots warrior warriors barrier carrier carriers previous obvious serious curious furious various theatre nobody’d ilion ilium athena apollo poseidon scamander achaean achaeans aegean hellespont acheron mycenae orion pleiades lycian thracian heavier easier earlier nobody everywhere`,
  `everybody actually usually vegetable aphrodite`].forEach((l, i) => { for (const w of l.split(' ')) SYL[w] = i + 1; });
const DIPH = /ae|oe|au(?!s$)|eu|ai|ei|oi|ou(?!s$)|ui(?!s$)/g;
function nameSyl(w: string): number {
  w = w.toLowerCase().replace(/’s?$/, '').replace(/[^a-z]/g, ''); if (SYL[w]) return SYL[w];
  const v = w.replace(/^y(?=[aeiou])/, 'j').replace(/qu/g, 'q').replace(DIPH, 'u').match(/[aeiouy]/g);
  return Math.max(1, v ? v.length : 1);
}
/** Syllables in one word; good enough to choose between lines, not to teach elocution. */
export function syllables(word: string): number {
  if (word.includes('-')) return word.split('-').reduce((s, w) => s + (w ? syllables(w) : 0), 0);
  if (word.includes(NM)) return nameSyl(word.replaceAll(NM, '').replace(/[“”‘.,;:!?—…]/g, ''));
  let w = word.toLowerCase().replace(/[^\p{L}’]/gu, ''); if (!w) return 0; if (SYL[w]) return SYL[w];
  w = w.replace(/’(s|d|re|ve|ll|m)?$/, ''); if (SYL[w]) return SYL[w]; w = w.replace(/’/g, '');
  if (w.length <= 2) return 1;
  let s = w;
  s = s.replace(/([^aeiou])e(?=(ful|fully|less|lessly|ly|ness|ment)$)/, '$1');
  if (/[^aeioul]led$/.test(s)) s = s.slice(0, -1); else if (/[^aeiouy]ed$/.test(s) && !/[td]ed$/.test(s)) s = s.slice(0, -2); else if (/[^aeiou]ied$/.test(s)) s = s.slice(0, -2);
  else if (/es$/.test(s) && !/(s|x|z|ch|sh|c|g)es$/.test(s) && !/[aeiou]es$/.test(s) && !/[^aeiou]les$/.test(s)) s = s.slice(0, -2) + 's';
  else if (/[^aeiouy]e$/.test(s) && !/[^aeiou]le$/.test(s)) s = s.slice(0, -1);
  s = s.replace(/(some|more|there|where|here|fore|grave|life|side|time|bone|stone|wine|fire|house|horse|home|like)(?=[a-z])/g, (m) => m.slice(0, -1));
  s = s.replace(/[tscg]io(?=n|u)/g, 'co').replace(/[tc]ia(?=l|n)/g, 'ca').replace(/que?$/, 'k').replace(/^y/, 'j').replace(/([aeiou])y(?=[aeiou])/g, '$1j').replace(/gue$/, 'g').replace(/qu/g, 'q');
  const g = s.match(/[aeiouy]+/g); let n = g ? g.length : 1;
  n += (s.match(/i[aou]|eo|ua(?!r)|ying$|ue[lt]|oing$|eing$/g) ?? []).length;
  return Math.max(1, n);
}
export const lineSyl = (s: string) => s.split(/\s+/).reduce((n, w) => n + syllables(w), 0);

const WEAK = new Set('a an the of to in on at by for from with and but or nor as that which who whom whose he him his she her it its they them their you your we us our i me my is was were are be been had has have did do does so than if there would could should will can must may might when while though because till until into onto upon it’s he’d they’d you’d he’s that’s'.split(' '));
const SECOND = /^(about|above|across|again|against|alive|alone|along|already|among|around|ashore|asleep|aside|away|became|because|become|before|began|begin|behind|believe|below|beneath|beside|between|beyond|decide|defend|delay|deserve|enough|except|forget|forgive|forgot|himself|herself|themselves|yourself|myself|instead|perhaps|prepare|pretend|remain|remember|remembered|return|returned|reply|replied|surprised|surprise|together|today|tonight|tomorrow|toward|towards|undo|undone|unless|until|upon|without|within|allow|allowed|amount|appear|arrive|arrived|awake|escape|exact|expect|explain|mistake|mistook|receive|refuse|repair|repeat|report|respect|supposed|companion|opinion|another|untied|outside|inside)$/;
/** Rough beats: 1 where the voice leans. */
export function beats(text: string): number[] {
  const out: number[] = [];
  for (const raw of text.split(/[\s-]+/)) {
    const n = syllables(raw); if (!n) continue; const w = raw.toLowerCase().replace(/[^\p{L}’]/gu, '');
    if (n === 1) { out.push(WEAK.has(w) ? 0 : 1); continue; }
    let k = 0; if (raw.includes(NM)) k = n <= 2 ? 0 : n - (/(ae|oe|eu|au|ei|ou|[bcdfghjklmnpqrstvxz]{2}|x)[aeiouy]+s?$/.test(w) && n < 5 ? 2 : 3); else if (SECOND.test(w)) k = 1;
    for (let i = 0; i < n; i++) out.push(i === k || (i === k + 2 && n >= 4) ? 1 : 0);
  }
  return out;
}
/** 0..1: how well the beats fall two and three apart, with some preference for the galloping three. */
export function rhythm(text: string): number {
  const b = beats(text); let last = -1, s = 0, n = 0, threes = 0;
  for (let i = 0; i < b.length; i++) if (b[i]) { if (last >= 0) { const d = i - last; s += d === 3 ? 1 : d === 2 ? 0.86 : d === 1 ? 0.3 : d === 4 ? 0.55 : 0.1; if (d === 3) threes++; n++; } last = i; }
  return n ? Math.min(1, s / n * 0.85 + 0.3 * threes / n) : 0.5;
}

const NOEND = new Set('a an the of to in on at by for from with and but or nor as that which who whom whose his her its their your our my no is was were are be been had has have so than if there would could should will can must may might when while though because till until into onto upon very too quite not more most he she it they you we i'.split(' '));
const START = new Set('and but or nor as that which who whose where when while with under over to in on at by from into for like so until till before after because though if than of or through between beside then'.split(' '));
/** Break running text into long lines: 13 to 17 syllables where the sense allows, breaking at the joints of the sentence. '/' marks a preferred break. */
export function lineate(text: string, lo = 13, hi = 17): string[] {
  const W: { w: string; n: number; pref: boolean }[] = [];
  for (const w of text.split(/\s+/)) { if (!w) continue; if (w === '/') { if (W.length) W[W.length - 1].pref = true; continue; } W.push({ w, n: syllables(w), pref: false }); }
  const N = W.length; if (!N) return [];
  const best = new Float64Array(N + 1).fill(1e9), from = new Int32Array(N + 1); best[0] = 0;
  const bare = (i: number) => W[i].w.toLowerCase().replace(/[^\p{L}’]/gu, '');
  const brk = (i: number): number => { // cost of ending a line after word i
    if (i === N - 1) return 0; const w = W[i].w, p = /[.!?]”?$/.test(w) ? -1.3 : /[,;:—]”?$/.test(w) ? -1.6 : 0;
    if (W[i].pref) return -2.6; if (p) return p; if (NOEND.has(bare(i)) || /^(son|daughter)$/.test(bare(i)) && bare(i + 1) === 'of') return 9; if (/^(son|daughter)$/.test(bare(i + 1)) && w.includes(NM)) return 5; return START.has(bare(i + 1)) ? -0.2 : 1.5;
  };
  const len = (n: number, last: boolean): number => {
    if (n >= lo && n <= hi) return n === lo || n === hi ? 0.35 : 0; if (n > hi) return n === hi + 1 ? 2.7 : 6 + (n - hi) * 5;
    if (last) return n >= 8 ? (lo - n) * 0.9 : 6 + (8 - n) * 1.4; return n === lo - 1 ? 2.3 : 3 + (lo - n) * 3;
  };
  for (let j = 1; j <= N; j++) { let n = 0; for (let i = j - 1; i >= 0; i--) { n += W[i].n; if (n > hi + 8 && i < j - 1) break; const c = best[i] + len(n, j === N) + brk(j - 1); if (c < best[j]) { best[j] = c; from[j] = i; } } }
  const out: string[] = []; for (let j = N; j > 0; j = from[j]) out.unshift(W.slice(from[j], j).map((x) => x.w).join(' '));
  return out;
}

/** Tidy spacing and punctuation, raise the first letter of each sentence. */
export function tidy(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/\bin in (?=the|between|under)/g, 'in at ').replace(/\bin at (?=between|under)/g, 'in ').replace(/\s+([,.;:!?”])/g, '$1').replace(/,{2,}/g, ',').replace(/,([.;:!?])/g, '$1').replace(/([.!?])\.(?!\.)/g, '$1').trim()
    .replace(/(^|(?:[.!?]|\.”)\s+(?:\/\s+)?)([“‘\u2060]*)(\p{Ll})/gu, (_, a: string, b: string, c: string) => a + b + c.toUpperCase());
}
export const pickSome = <T>(rng: Rng, a: readonly T[], n: number): T[] => rng.shuffle([...a]).slice(0, n);
