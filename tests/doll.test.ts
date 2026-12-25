// The fallen: joints that keep to what a man can do, bodies that lie on the ground and not in it, and that come to rest.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { parseBody, parseMotion } from '../src/core/assets.ts';
import { fk, NB, Rig } from '../src/character/skeleton.ts';
import { type Env, Phys, type Ragdoll } from '../src/physics/phys.ts';

const buf = (f: string) => { const b = readFileSync(new URL(`../public/assets/${f}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const rig = new Rig(parseBody(buf('body.bin')), 0), idle = parseMotion(buf('motion.bin')).idle;
/** a plain hillside of the given steepness */
const hill = (k: number): Env => { const n = 1 / Math.hypot(1, k); return { ball: (_x, y, z, r, o) => { o.t = r - (y - k * z) * n; o.nx = 0; o.ny = n; o.nz = -k * n; return o.t > 0; } }; };
const stand = (ph: Phys, y = 0): Ragdoll => { const G = new Float32Array(NB * 4), P = new Float32Array(NB * 3), p = idle.pos.slice(0, 3); p[1] += y; fk(rig, idle.rot.slice(0, NB * 4), p, G, P); return ph.ragdoll(rig, 1, G, P, G, P, 1 / 60)!; };
const run = (ph: Phys, d: Ragdoll, secs: number) => { let t = 0; for (; t < secs && !d.asleep; t += 1 / 60) ph.step(1 / 60); return t; };
const low = (ph: Phys, d: Ragdoll, k: number) => { let m = 9; for (let s = 0; s < 11; s++) { const sh = d.shapes.shape[s], v = new Float64Array(3); for (let i = 0; i < sh.pts.length; i += 4) { ph.world(d.b[s], sh.pts[i], sh.pts[i + 1], sh.pts[i + 2], v); m = Math.min(m, (v[1] - k * v[2]) / Math.hypot(1, k) - sh.pts[i + 3]); } } return m; };

test('a man struck dead sinks first, is down soon after, and lies still on the ground, level or steep', () => {
  for (const k of [0, 0.36]) for (const dir of [-1, 1]) {
    const ph = new Phys(hill(k)), d = stand(ph); d.tone = 0.7; d.toneFade = 1.6; d.stay = 0.7; d.foot = 8; d.hold[24] = -1; d.hold[30] = -0.8; const X = ph.X, b = d.b[0] * 3, h0 = X[b + 1]; ph.impulse(d.b[0], X[b], X[b + 1] + 0.1, X[b + 2], 0, 0, 60 * dir);
    for (let i = 0; i < 15; i++) ph.step(1 / 60); assert.ok(X[b + 1] - k * X[b + 2] > h0 * 0.72, 'he fell like a sack'); const t = run(ph, d, 8); assert.ok(d.asleep, `still moving after ${t} s`); assert.ok(d.cy - k * d.cz < 0.45, 'he never lay down'); assert.ok(low(ph, d, k) > -0.012, `sunk ${low(ph, d, k)}`);
  }
});

test('a blow to the head does not whip it off its neck, and the body takes the rest', () => {
  const ph = new Phys(hill(0)), d = stand(ph), h = d.b[2], X = ph.X; d.tone = 0.3; ph.impulse(h, X[h * 3], X[h * 3 + 1] + 0.05, X[h * 3 + 2], 90, 0, 0); assert.ok(Math.hypot(ph.V[h * 3], ph.V[h * 3 + 1], ph.V[h * 3 + 2]) < 4); assert.ok(ph.V[d.b[0] * 3] > 1);
  for (let i = 0; i < 90; i++) { ph.step(1 / 60); let w = 0; for (let k = 0; k < 3; k++) w += (ph.W[h * 3 + k] - ph.W[d.b[0] * 3 + k]) ** 2; assert.ok(Math.sqrt(w) < 26, `head at ${Math.sqrt(w)} rad/s`); }
});

test('men heaped on one another are not shot out of the heap and all come to rest', () => {
  const ph = new Phys(hill(0)), l: Ragdoll[] = []; for (let i = 0; i < 4; i++) { const d = stand(ph, i * 1.2); d.tone = 0.3; l.push(d); } for (let i = 0; i < 60 * 9; i++) { ph.step(1 / 60); for (const d of l) for (const b of d.b) assert.ok(ph.V[b * 3 + 1] < 6, 'thrown up'); } for (const d of l) { assert.ok(d.asleep, 'one still stirs'); assert.ok(low(ph, d, 0) > -0.03); }
});
