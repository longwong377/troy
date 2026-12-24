// What the player has chosen and what the player has done, kept in the browser and nowhere else.
import { type Action, ACTIONS, DEFAULTS } from './input.ts';
import type { RunRecord } from './deeds.ts';
import type { Poem } from './lore/poem.ts';

export interface Settings {
  quality: 'auto' | 'low' | 'medium' | 'high' | 'ultra'; /** render size, 0.5..1.25 */ scale: number; dynamic: boolean; /** index into DIFFS */ difficulty: number; /** the enemy's wits, -1 dull to 1 sharp, on top of that */ wits: number; /** how hard their blows land on you, times this */ harm: number; /** settings written by an older game are brought up to date */ v: number; /** 0 none, 1 blood, 2 everything */ gore: number; shake: number; slowmo: boolean; fov: number; sens: number; padSens: number; invert: boolean;
  master: number; sfx: number; music: number; voice: number; ambience: number; /** marks on the screen in a fight */ marks: boolean; hints: boolean; captions: boolean; calm: boolean; binds: Record<Action, string[]>;
}
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const defaults = (): Settings => ({ quality: 'auto', scale: 1, dynamic: true, difficulty: 1, wits: 0, harm: 1, v: 2, gore: 2, shake: calm() ? 0.2 : 0.8, slowmo: true, fov: 58, sens: 1, padSens: 1, invert: false, master: 0.9, sfx: 1, music: 0.8, voice: 0.9, ambience: 0.9, marks: true, hints: true, captions: true, calm: calm(), binds: structuredClone(DEFAULTS) });

/** One life or many, told and fired. The picture is a strip of the jar. */
export interface Jar { rec: RunRecord; poem: Poem; art: string; at: number; hands: string }
export interface Save { jars: Jar[]; /** episodes finished, best way */ song: Record<string, string>; seen: string[]; met: string[]; kills: number; deaths: number; best: { days: number; kills: number; duels: number }; /** the lines the last poems used */ lines: number[][]; lesson: boolean; war: unknown }
const fresh = (): Save => ({ jars: [], song: {}, seen: [], met: [], kills: 0, deaths: 0, best: { days: 0, kills: 0, duels: 0 }, lines: [], lesson: false, war: null });

const get = <T,>(k: string): Partial<T> => { try { return JSON.parse(localStorage.getItem(k) ?? '{}') as Partial<T>; } catch { return {}; } };
const put = (k: string, v: unknown): boolean => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export function loadSettings(): Settings { const d = defaults(), s = get<Settings>('kleos.settings'), r = { ...d, ...s, v: 2 }; if (!s.v && (s.difficulty ?? 0) >= 2) r.difficulty = s.difficulty! + 1; r.binds = { ...d.binds }; for (const a of ACTIONS) if (Array.isArray(s.binds?.[a])) r.binds[a] = s.binds![a]; return r; }
export const storeSettings = (s: Settings) => put('kleos.settings', s);
export function loadSave(): Save { return { ...fresh(), ...get<Save>('kleos.save') }; }
/** The shelf is not endless: when the browser runs out of room the oldest jars go. */
export function storeSave(s: Save) { for (let i = 0; i < 40; i++) { if (put('kleos.save', s)) return true; if (!s.jars.length) return false; s.jars.pop(); } return false; }
