// The other masons. The camp, the plain and the city do not touch, so each is built on a thread of its own while the game is still grinding its pigments.
import { Rng } from '../core/math.ts';
import { Builder, type Light, type Mark, type RawChunk } from './builder.ts';
import { type Solid, Solids } from './solids.ts';
import { field } from './terrain.ts';

export type Part = 'camp' | 'landing' | 'plain' | 'years' | 'troy';
export interface Made { chunks: RawChunk[]; solids: Solid[]; marks: Mark[]; lights: Light[]; yards?: unknown[]; error?: string }

self.onmessage = async (e: MessageEvent<{ part: Part; seed: number; lean?: number }>) => {
  const { part, seed } = e.data, post = (m: Made, t: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t);
  try {
    const hf = field(), sol = new Solids((x, z) => hf.y(x, z)), b = new Builder(sol, new Rng(seed)); b.lean = e.data.lean ?? 1; let yards: unknown[] | undefined;
    if (part === 'troy') (await import('./troy.ts')).buildTroy(b); else if (part === 'plain') (await import('./plain.ts')).buildPlain(b); else if (part === 'years') (await import('./plain.ts')).nineYears(b); else { const C = await import('./camp.ts'); if (part === 'camp') { C.buildCamp(b); yards = [...C.CAMP_YARDS]; } else C.buildLanding(b); }
    const chunks = b.raw(); post({ chunks, solids: sol.list, marks: b.marks, lights: b.lights, yards }, chunks.flatMap((c) => [c.p, c.n, c.uv, c.m, c.t, c.i].map((a) => a.buffer as ArrayBuffer)));
  } catch (err) { post({ chunks: [], solids: [], marks: [], lights: [], error: String(err) }); }
};
