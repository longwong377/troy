// Every sky a story asks for has to belong to a part of that story that exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moodOf, MOODS, SKIES } from '../src/game/temper.ts';
import { HOURS } from '../src/render/sky.ts';

test('each episode has a sky, and each sky a place in its episode', () => {
  const src = readFileSync(new URL('../src/game/stages.ts', import.meta.url), 'utf8'), beats: Record<string, string[]> = {}; let at = '';
  for (const l of src.split('\n')) { const e = /^ {2}([a-z_]+): \[/.exec(l), b = /^ {4}\['([a-z_]+)', function/.exec(l); if (e) beats[at = e[1]] = []; if (b && at) beats[at].push(b[1]); }
  for (const id in beats) if (beats[id].length) assert.ok(SKIES[id], `${id} has no sky`);
  for (const [id, S] of Object.entries(SKIES)) { assert.equal(Object.keys(S)[0], beats[id][0], `${id} must open under a sky`); for (const b in S) assert.ok(beats[id].includes(b), `${id}: ${b}`); }
});
test('one telling of an episode has three to six parts', () => {
  const src = readFileSync(new URL('../src/game/stages.ts', import.meta.url), 'utf8'), beats: Record<string, number> = {}; let at = '';
  for (const l of src.split('\n')) { const e = /^ {2}([a-z_]+): \[/.exec(l), b = /^ {4}\['([a-z_]+)', function/.exec(l); if (e) beats[at = e[1]] = 0; if (b && at) beats[at]++; }
  const told = Object.entries(beats).filter(([, n]) => n); assert.ok(told.length >= 18, `${told.length} episodes`); for (const [id, n] of told) assert.ok(n >= 3 && n <= 6, `${id}: ${n} parts`);
});
test('no weather makes a number that is not one', () => {
  for (const h in HOURS) for (const m of MOODS) for (const [k, v] of Object.entries(moodOf(HOURS[h as keyof typeof HOURS], m))) for (const n of Array.isArray(v) ? v : [v]) if (typeof n === 'number') assert.ok(Number.isFinite(n) && n > -10 && n < 1000, `${h} ${m} ${k} ${n}`);
});
