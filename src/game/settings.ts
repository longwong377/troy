// What the player has chosen and what the player has done, kept on the player's own machine and nowhere else.
import { type Action, ACTIONS, DEFAULTS, LATCHES, PAD } from './input.ts';
import type { RunRecord } from './deeds.ts';
import type { Poem } from './lore/poem.ts';

export interface Settings {
  quality: 'auto' | 'low' | 'medium' | 'high' | 'ultra'; /** render size, 0.5..1.25 */ scale: number; dynamic: boolean; /** index into DIFFS */ difficulty: number; /** the enemy's wits, -1 dull to 1 sharp, on top of that */ wits: number; /** how hard their blows land on you, times this */ harm: number; /** settings written by an older game are brought up to date */ v: number; /** 0 none, 1 blood, 2 everything */ gore: number; shake: number; slowmo: boolean; fov: number; sens: number; padSens: number; invert: boolean; /** the pad shakes, 0..1 */ rumble: number; /** how far a stick moves before it counts */ dead: number; /** left stick looks, right stick walks */ lefty: boolean; /** frames a second at most; 0: as many as come */ cap: number; /** both ears the same */ mono: boolean;
  master: number; sfx: number; music: number; voice: number; ambience: number; /** marks on the screen in a fight */ marks: boolean; hints: boolean; captions: boolean; /** what is heard is also told in words */ sounds: boolean; /** people are heard as well as read */ speech: boolean; calm: boolean; /** size of the writing */ text: number; /** words on a dark ground */ plate: boolean; colours: 'usual' | 'apart'; /** pressed once instead of held */ latch: Action[]; pad: (Action | null)[]; /** has been told what is in it */ told: boolean; binds: Record<Action, string[]>;
}
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const defaults = (): Settings => ({ quality: 'auto', scale: 1, dynamic: true, difficulty: 1, wits: 0, harm: 1, v: 2, gore: 2, shake: calm() ? 0.2 : 0.8, slowmo: true, fov: 58, sens: 1, padSens: 1, invert: false, rumble: 1, dead: 0.14, lefty: false, cap: 0, mono: false, master: 0.9, sfx: 1, music: 0.8, voice: 0.9, ambience: 0.9, marks: true, hints: true, captions: true, sounds: false, speech: true, calm: calm(), text: 1, plate: false, colours: 'usual', latch: [], pad: [...PAD], told: false, binds: structuredClone(DEFAULTS) });

/** One life or many, told and fired. The picture is a strip of the jar. */
export interface Jar { rec: RunRecord; poem: Poem; art: string; at: number; hands: string }
export interface Save { jars: Jar[]; /** episodes finished, best way */ song: Record<string, string>; seen: string[]; met: string[]; /** see honours.ts */ honours: string[]; kills: number; deaths: number; best: { days: number; kills: number; duels: number }; /** the lines the last poems used */ lines: number[][]; lesson: boolean; war: unknown; /** where a telling was broken off */ at: { id: string; beat: number } | null }
const fresh = (): Save => ({ jars: [], song: {}, seen: [], met: [], honours: [], kills: 0, deaths: 0, best: { days: 0, kills: 0, duels: 0 }, lines: [], lesson: false, war: null, at: null });

/** In its own window the game keeps files; in a browser, what the browser keeps. */
export const host = (globalThis as { kleosHost?: { read: (k: string) => string | null; write: (k: string, v: string) => boolean; quit: () => void; honour?: (id: string) => void; trouble?: (s: string) => void } }).kleosHost;
const get = <T,>(k: string): Partial<T> => { try { return JSON.parse((host ? host.read(k) : null) ?? localStorage.getItem(k) ?? '{}') as Partial<T>; } catch { return {}; } };
type Kept = 'kept' | 'full' | 'failed';
const put = (k: string, v: unknown): Kept => { try { const s = JSON.stringify(v); if (host) return host.write(k, s) ? 'kept' : 'failed'; localStorage.setItem(k, s); return 'kept'; } catch (e) { const q = e as { name?: string; code?: number }; return q?.name === 'QuotaExceededError' || q?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || q?.code === 22 ? 'full' : 'failed'; } };
export function loadSettings(): Settings { const d = defaults(), s = get<Settings>('kleos.settings'), r = { ...d, ...s, v: 2 }; if (!s.v && (s.difficulty ?? 0) >= 2) r.difficulty = s.difficulty! + 1; r.binds = { ...d.binds }; for (const a of ACTIONS) if (Array.isArray(s.binds?.[a])) r.binds[a] = s.binds![a].filter((c) => typeof c === 'string'); if (!s.binds?.map) r.binds.orders = r.binds.orders.filter((c) => c !== 'KeyM'); r.pad = Array.isArray(s.pad) && s.pad.length === PAD.length ? s.pad.map((a) => (a && ACTIONS.includes(a) ? a : null)) : [...PAD]; r.latch = LATCHES.filter((a) => Array.isArray(s.latch) && s.latch.includes(a));
  for (const k of Object.keys(d) as (keyof Settings)[]) if (typeof r[k] !== typeof d[k] || (typeof d[k] === 'number' && !Number.isFinite(r[k]))) (r as Record<string, unknown>)[k] = d[k]; return r; }
let lateS = 0; const flushS = { s: null as Settings | null }; const nowS = () => { if (flushS.s) put('kleos.settings', flushS.s); flushS.s = null; lateS = 0; };
/** A slider is dragged through forty values; only where it stops is written down. */
export const storeSettings = (s: Settings) => { flushS.s = s; if (typeof setTimeout === 'undefined') return nowS(); clearTimeout(lateS); lateS = setTimeout(nowS, 500) as unknown as number; };
if (typeof addEventListener !== 'undefined') for (const e of ['pagehide', 'beforeunload', 'visibilitychange']) addEventListener(e, nowS);
/** A long war that can be gone on with: every number is a number and every list a list. */
export function soundWar(w: unknown): w is Record<string, unknown> {
  if (!w || typeof w !== 'object') return false; const o = w as Record<string, unknown>, num = (v: unknown) => typeof v === 'number' && Number.isFinite(v), s = o.s as Record<string, unknown> | undefined; return o.v === 2 && typeof o.id === 'string' && typeof o.phase === 'string' && !!s && typeof s === 'object' && ['side', 'seed', 'day', 'hp', 'run', 'kills', 'glory', 'spared'].every((k) => num(o[k])) && ['wall', 'bread', 'ships', 'heartA', 'heartT', 'timber', 'ground', 'alliesA', 'alliesT'].every((k) => num(s[k])) && ['limb', 'scars', 'fates', 'gifts', 'boons', 'gone', 'seen', 'avoid', 'seenTalks'].every((k) => Array.isArray(o[k])) && (o.limb as unknown[]).length === 6;
}
/** Whatever is in the browser's keeping, made whole: a damaged part is dropped, and the rest is kept. */
export function mend(s: Partial<Save> | null): Save {
  const d = fresh(); if (!s || typeof s !== 'object') return d; const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v), words = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []), n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0), b = obj(s.best) ? s.best as Partial<Save['best']> : {};
  return { jars: Array.isArray(s.jars) ? s.jars.filter((j) => obj(j) && obj(j.rec) && Array.isArray(j.rec.lives) && Array.isArray(j.rec.deeds) && obj(j.poem)) : d.jars, song: obj(s.song) ? Object.fromEntries(Object.entries(s.song).filter(([, v]) => typeof v === 'string')) : d.song, seen: words(s.seen), met: words(s.met), honours: words(s.honours), kills: n(s.kills), deaths: n(s.deaths), best: { days: n(b.days), kills: n(b.kills), duels: n(b.duels) }, lines: Array.isArray(s.lines) ? s.lines.filter((l) => Array.isArray(l)) : d.lines, lesson: s.lesson === true, war: soundWar(s.war) ? s.war : null, at: obj(s.at) && typeof s.at.id === 'string' ? { id: s.at.id, beat: n(s.at.beat) } : null };
}
export function loadSave(): Save { return mend(get<Save>('kleos.save')); }
/** The shelf is not endless: when a browser runs out of room the oldest jars are left out of what is written. What is in hand is never touched,
 *  and a write that fails for any other reason (a full disk, a locked file) leaves out nothing: it is told, and tried again next time. */
export function storeSave(s: Save): Kept { let k = put('kleos.save', s); for (let n = s.jars.length - 1; k === 'full' && n >= 0; n--) { k = put('kleos.save', { ...s, jars: s.jars.slice(0, n) }); if (k === 'kept') return 'full'; } return k; }

/** What went wrong, for whoever is asked to mend it. Kept here; sent nowhere. */
export const troubles: string[] = (() => { try { const l = JSON.parse(localStorage.getItem('kleos.trouble') ?? '[]') as unknown; return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string').slice(-12) : []; } catch { return []; } })();
export function trouble(e: unknown, where = '') { const x = e instanceof Error ? e : null, t = `${new Date().toISOString()} ${where} ${(x?.stack ?? x?.message ?? String(e)).slice(0, 900)}`; if (troubles.some((q) => q.slice(25) === t.slice(25))) return; troubles.push(t); if (troubles.length > 12) troubles.shift(); try { localStorage.setItem('kleos.trouble', JSON.stringify(troubles)); } catch { /* nowhere to write it */ } try { host?.trouble?.(t); } catch { /* the same */ } }
