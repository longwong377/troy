// The places all of it is heard in. A convolver for each room costs more than forty voices, so the rooms are made by a
// network of twelve delay lines on the audio thread: first the walls one by one, then the wash. Two of them, one for the
// field, whose walls change as the listener walks in and out, and one great hall for the music.

/** Which walls (plain, street, hall, temple), how long it rings (s), how dark (Hz), how much wash. */
export interface RoomMix { walls: [number, number, number, number]; t60: number; cut: number; wash: number }
interface Verb { set(m: RoomMix): void; run(x: Float32Array | undefined, L: Float32Array, R: Float32Array, n: number): void }

/** Self-contained on purpose: the audio thread is given the text of this function. The first walls are heard at full rate; whatever has crossed the haze is dark, and runs at half. Every delay is longer than a block, so each line is worked through a whole block at a time. */
export function makeVerb(sr: number): Verb {
  const pow = (n: number) => { let k = 256; while (k < n) k *= 2; return k; }, B = 64, h = sr / 2, SIZE = pow(0.2 * sr), M = SIZE - 1, near = new Float32Array(SIZE), FS = pow(0.75 * h), FM = FS - 1, far = new Float32Array(FS), dark = new Float32Array(FS), v = new Float32Array(B), sum = new Float32Array(B), hl = new Float32Array(B), hr = new Float32Array(B);
  let s = 77, w = 0, wh = 0, pl = 0, pr = 0, n1 = 0, n2 = 0, f1 = 0, f2 = 0, hx = 0, hy = 0, quiet = 1e9, lfo = 0; const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  // walls: [samples, gain, seen through haze?] for each ear
  type Tap = [number, number, number]; const taps: Tap[][][] = [];
  const box = (D: number[], keep: number): Tap[][] => [0, 1].map((c) => { const t: Tap[] = []; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -1; z <= 1; z++) { const b = Math.abs(x) + Math.abs(y) + Math.abs(z); if (!b) continue; const q = Math.sqrt((x * D[0] + 1.7 + c * 0.17) ** 2 + (y * D[1] + 1.2 - c * 0.1) ** 2 + (z * D[2] * 0.9 + 0.4) ** 2); const z1 = b > 1 ? 1 : 0; t.push([Math.round(q / 343 * (z1 ? h : sr)), 1.9 * 0.72 ** b / q * (rnd() < 0.5 ? -1 : 1), z1]); } return t.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, keep); });
  taps.push([0, 1].map((c) => [[Math.round((0.0045 + c * 0.0004) * sr), 0.3, 0], ...Array.from({ length: 6 }, (_, i): Tap => [Math.round((0.12 + 0.085 * i + rnd() * 0.07) * h), (0.085 - 0.011 * i) * (rnd() < 0.5 ? -1 : 1), 1])] as Tap[])); // the ground, and a few far things
  taps.push([0, 1].map((c) => Array.from({ length: 10 }, (_, i): Tap => [Math.round((0.0137 + c * 0.0009) * (i + 1) * (i > 2 ? h : sr) + (rnd() - 0.5) * 30), 0.5 * 0.76 ** i * (i & 1 ? -1 : 1), i > 2 ? 1 : 0]))); // two walls throwing it back and forth
  taps.push(box([11, 9, 6], 10), box([24, 12, 11], 10));
  // wash: twelve lines that feed each other, four of them never quite still
  const T = [0.0297, 0.0353, 0.0411, 0.0461, 0.0523, 0.0587, 0.0647, 0.0713, 0.0797, 0.0871, 0.0947, 0.1033], N = T.length, len = T.map((t) => Math.round(t * h) | 1), LS = pow(0.1033 * h + 2 * B), LM = LS - 1, line = T.map(() => new Float32Array(LS)), Y = T.map(() => new Float32Array(B)), lp = new Float64Array(N), was = new Float64Array(N);
  const AT = [0.0043, 0.0061, 0.0083, 0.0113], AL = AT.map((t) => Math.max(B + 1, Math.round(t * h) | 1)), AS = pow(0.0113 * h + 2 * B), AM = AS - 1, all = AT.map(() => new Float32Array(AS)), SL = [1, 1, -1, -1, 1, 1, -1, -1, 1, -1, 1, -1], SR = [1, -1, -1, 1, 1, -1, -1, 1, -1, 1, 1, -1];
  const wall = [0, 0, 0, 0]; let wash = 0, t60 = 1, cut = 3000, to: RoomMix = { walls: [0, 0, 0, 0], t60: 1, cut: 3000, wash: 0 }; const pole = (f: number, r: number) => 1 - Math.exp(-6.2832 * f / r), k1 = pole(5600, sr), k2 = pole(1500, h), hk = 1 - pole(110, sr), pre = Math.max(B, Math.round(0.009 * h)), ap = 0.64;
  return {
    set(m) { to = m; },
    run(x, L, R, n) {
      let e = 0; if (x) for (let i = 0; i < n; i += 4) e += x[i] * x[i]; if (e < 1e-10) { quiet += n; if (quiet > sr * (t60 * 1.3 + 0.7)) { for (let i = 0; i < n; i++) L[i] = R[i] = 0; return; } } else quiet = 0;
      const a = 0.03; for (let q = 0; q < 4; q++) wall[q] += (to.walls[q] - wall[q]) * a; t60 += (to.t60 - t60) * a; cut += (to.cut - cut) * a; wash += (to.wash - wash) * a; const damp = 1 - pole(cut, h), m = n >> 1; lfo += n / sr;
      for (let i = 0; i < n; i++) { const u = x ? x[i] : 0; hy = hk * (hy + u - hx); hx = u; n1 += k1 * (hy - n1); n2 += k1 * (n1 - n2); near[(w + i) & M] = n2 + 1e-18; L[i] = 0; R[i] = 0; }
      for (let i = 0; i < m; i++) { dark[(wh + i) & FM] = 0.5 * (near[(w + 2 * i) & M] + near[(w + 2 * i + 1) & M]); hl[i] = 0; hr[i] = 0; }
      // haze: four all-passes smear a crack into a breath
      for (let i = 0; i < m; i++) v[i] = dark[(wh + i - pre) & FM]; for (let q = 0; q < 4; q++) { const b = all[q], d = AL[q]; for (let i = 0; i < m; i++) { const z = b[(wh + i - d) & AM], u = v[i] - ap * z; b[(wh + i) & AM] = u; v[i] = z + ap * u; } }
      for (let i = 0; i < m; i++) { f1 += k2 * (v[i] - f1); f2 += k2 * (f1 - f2); far[(wh + i) & FM] = f2; }
      for (let q = 0; q < 4; q++) if (wall[q] > 0.004) for (let c = 0; c < 2; c++) { const S = taps[q][c]; for (let j = 0; j < S.length; j++) { const d = S[j][0], g = S[j][1] * wall[q]; if (S[j][2]) { const O = c ? hr : hl; for (let i = 0; i < m; i++) O[i] += g * far[(wh + i - d) & FM]; } else { const O = c ? R : L; for (let i = 0; i < n; i++) O[i] += g * near[(w + i - d) & M]; } } }
      sum.fill(0); for (let q = 0; q < N; q++) {
        const b = line[q], y = Y[q], g = 0.001 ** (T[q] / t60); let z1 = lp[q];
        if (q % 3 === 0) { const m1 = 5 + 4 * Math.sin(lfo * (0.5 + 0.13 * q) + q), m0 = was[q] || m1, st = (m1 - m0) / m; was[q] = m1; let d = m0; for (let i = 0; i < m; i++) { const k = d | 0, f = d - k, j = wh + i - len[q] + k, z = b[j & LM] * (1 - f) + b[(j + 1) & LM] * f; z1 = z + damp * (z1 - z); const o = z1 * g; y[i] = o; sum[i] += o; d += st; } }
        else { const d = len[q]; for (let i = 0; i < m; i++) { const z = b[(wh + i - d) & LM]; z1 = z + damp * (z1 - z); const o = z1 * g; y[i] = o; sum[i] += o; } } lp[q] = z1;
      }
      const f = 2 / N; for (let q = 0; q < N; q++) { const b = line[q], y = Y[q], l = SL[q] * wash, r = SR[q] * wash; for (let i = 0; i < m; i++) { const o = y[i]; b[(wh + i) & LM] = v[i] * 0.3 + o - f * sum[i]; hl[i] += l * o; hr[i] += r * o; } }
      for (let i = 0; i < m; i++) { const l = hl[i], r = hr[i]; L[2 * i] += 0.5 * (pl + l); L[2 * i + 1] += l; R[2 * i] += 0.5 * (pr + r); R[2 * i + 1] += r; pl = l; pr = r; }
      wh = (wh + m) & 0x3fffffff;
      w = (w + n) & 0x3fffffff;
    },
  };
}
/** What the listener's surroundings do to a sound: 0 plain, 1 street, 2 hall, 3 the hall where the music lives. */
export const PLACES: readonly RoomMix[] = [{ walls: [15, 0, 0, 0], t60: 1.15, cut: 2300, wash: 1.1 }, { walls: [0, 8.8, 0, 0], t60: 0.9, cut: 4200, wash: 2.9 }, { walls: [0, 0, 8.2, 0], t60: 1.75, cut: 3000, wash: 3.5 }, { walls: [0, 0, 0, 6.6], t60: 2.8, cut: 3300, wash: 2.8 }];

const processor = () => `const makeVerb = ${makeVerb.toString()};
registerProcessor('kleos-rooms', class extends AudioWorkletProcessor {
  constructor() { super(); this.v = [makeVerb(sampleRate), makeVerb(sampleRate)]; this.port.onmessage = (e) => this.v[e.data.i].set(e.data.m); }
  process(I, O) { for (let i = 0; i < 2; i++) this.v[i].run(I[i][0], O[i][0], O[i][1], O[i][0].length); return true; }
});`;
/** Two rooms in one node: input and output 0 are the field, 1 the hall. Rejects where worklets are not to be had. */
export async function roomsNode(ctx: BaseAudioContext): Promise<AudioWorkletNode> {
  const url = URL.createObjectURL(new Blob([processor()], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
  const n = new AudioWorkletNode(ctx, 'kleos-rooms', { numberOfInputs: 2, numberOfOutputs: 2, outputChannelCount: [2, 2], channelCount: 1, channelCountMode: 'explicit' }); n.port.postMessage({ i: 1, m: PLACES[3] }); n.port.postMessage({ i: 0, m: PLACES[0] }); return n;
}
