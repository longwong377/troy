// Loaders for the two binary assets. Pure functions over ArrayBuffers so tests can run them in Node.

export interface BodyDef { name: string; joints: number[][]; grips: number[][]; eyes: number[][] }
export interface CutDef { name: string; prox: number; dist: number; point: number[]; normal: number[] }
export interface BodyAsset {
  verts: number;
  bones: { name: string; parent: number }[];
  bodies: BodyDef[];
  faces: string[];
  expressions: string[];
  segments: string[];
  zones: string[];
  cuts: CutDef[];
  prefix: number[];
  posScale: number;
  deltaScale: number;
  origin: number[];
  buf: (name: string) => Uint8Array | Uint16Array | Int16Array;
}

function container(ab: ArrayBuffer, magic: string) {
  const u8 = new Uint8Array(ab);
  const m = String.fromCharCode(u8[0], u8[1], u8[2], u8[3]);
  if (m !== magic) throw new Error(`bad asset: expected ${magic}, got ${m}`);
  const n = new DataView(ab).getUint32(4, true);
  return { head: JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + n))), base: 8 + n };
}

export function parseBody(ab: ArrayBuffer): BodyAsset {
  const { head, base } = container(ab, 'KLB1');
  const buffers = head.buffers as Record<string, { type: string; shape: number[]; offset: number; bytes: number }>;
  return {
    ...head,
    buf(name: string) {
      const b = buffers[name];
      if (!b) throw new Error(`no buffer ${name}`);
      const o = base + b.offset;
      if (b.type === 'uint8') return new Uint8Array(ab, o, b.bytes);
      if (b.type === 'uint16') return new Uint16Array(ab, o, b.bytes / 2);
      return new Int16Array(ab, o, b.bytes / 2);
    },
  };
}

export interface Clip {
  name: string;
  kind: 'cycle' | 'loop' | 'shot';
  frames: number;
  duration: number;
  /** metres per cycle, for gaits */
  stride: number;
  /** unit travel direction in the character's frame [x, z] */
  dir: [number, number];
  contact: number[][];
  /** frames * bones * 4, local rotations, xyzw */
  rot: Float32Array;
  /** frames * 3, pelvis position */
  pos: Float32Array;
}

export function parseMotion(ab: ArrayBuffer): Record<string, Clip> {
  const { head, base } = container(ab, 'KLM1');
  const nb = head.bones.length;
  const out: Record<string, Clip> = {};
  for (const m of head.clips) {
    const q = new Int16Array(ab, base + m.rot, m.frames * nb * 4), p = new Int16Array(ab, base + m.pos, m.frames * 3);
    const rot = new Float32Array(q.length), pos = new Float32Array(p.length);
    for (let i = 0; i < q.length; i += 4) {
      const w = q[i], x = q[i + 1], y = q[i + 2], z = q[i + 3], l = 1 / Math.hypot(w, x, y, z);
      rot[i] = x * l; rot[i + 1] = y * l; rot[i + 2] = z * l; rot[i + 3] = w * l;
    }
    for (let i = 0; i < p.length; i++) pos[i] = p[i] * head.posScale;
    out[m.name] = { name: m.name, kind: m.kind, frames: m.frames, duration: m.duration, stride: m.stride ?? 0, dir: m.dir ?? [0, 0], contact: m.contact ?? [], rot, pos };
  }
  return out;
}

export async function fetchBuffer(url: string, onBytes?: (n: number) => void): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  if (!r.body || !onBytes) return r.arrayBuffer();
  const rd = r.body.getReader(), parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); n += value.length; onBytes(value.length);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out.buffer;
}
