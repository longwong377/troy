import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
test('nobody is told to do a thing that nobody knows how to do', () => { const known = new Set([...readFileSync('src/character/acts.ts', 'utf8').matchAll(/^ {2}([a-zA-Z]+): \(/gm)].map((m) => m[1])); assert.ok(known.size > 30); for (const f of readdirSync('src/game').filter((q) => /^(moments|justice)/.test(q))) for (const m of readFileSync('src/game/' + f, 'utf8').matchAll(/(?:pose\([\w.]+, |\bact = |act: )'(\w+)'/g)) assert.ok(known.has(m[1]), `${f}: ${m[1]}`); });
