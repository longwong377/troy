// Small conveniences over the WebAudio graph. Two things cost dearly in browsers and are avoided throughout: automating a
// parameter at audio rate (so everything here is told to move once a block), and moving the AudioListener, which throws
// every panner onto its slowest path (so it stays at the origin and the world is turned round it instead: see Ear).
import type { Sound } from './bank.ts';

export function calm(p: AudioParam | undefined) { if (p && 'automationRate' in p) try { p.automationRate = 'k-rate'; } catch { /* fixed on this browser */ } }
/** An AudioParam that is only touched when its target has really moved. */
export class Knob {
  p: AudioParam; v: number;
  constructor(p: AudioParam, v = p.value) { calm(p); this.p = p; this.v = v; p.value = v; }
  to(v: number, now: number, tau = 0.05) { if (Math.abs(v - this.v) <= Math.max(0.0008, Math.abs(this.v) * 0.012)) return; this.v = v; this.p.setTargetAtTime(v, now, tau); }
  /** straight there, no glide */
  set(v: number, now: number) { this.v = v; this.p.cancelScheduledValues(now); this.p.setValueAtTime(v, now); }
}
export const gain = (c: BaseAudioContext, v = 1, to?: AudioNode): GainNode => { const g = c.createGain(); calm(g.gain); g.gain.value = v; if (to) g.connect(to); return g; };
export const lowpass = (c: BaseAudioContext, f = 21000, to?: AudioNode, q = 0.5): BiquadFilterNode => { const b = c.createBiquadFilter(); calm(b.frequency); b.type = 'lowpass'; b.frequency.value = Math.min(f, c.sampleRate * 0.49); b.Q.value = q; if (to) b.connect(to); return b; };
export const side = (c: BaseAudioContext, x = 0, to?: AudioNode): StereoPannerNode => { const p = c.createStereoPanner(); calm(p.pan); p.pan.value = x; if (to) p.connect(to); return p; };
/** Through the shape of a head. Distance is dealt with elsewhere. */
export const head = (c: BaseAudioContext): PannerNode => { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.rolloffFactor = 0; calm(p.positionX); calm(p.positionY); calm(p.positionZ); return p; };
export const buffer = (c: BaseAudioContext, s: Sound): AudioBuffer => { const b = c.createBuffer(s.ch.length, s.ch[0].length, s.sr); s.ch.forEach((x, i) => b.copyToChannel(x as Float32Array<ArrayBuffer>, i)); return b; };
export const bytes = (b: AudioBuffer | null | undefined) => (b ? b.length * b.numberOfChannels * 4 : 0);

/** The listener. Turns places in the world into places round the head. */
export class Ear {
  x = 0; y = 0; z = 0; private rx = 1; private rz = 0; private f = [0, 0, -1]; private u = [0, 1, 0]; /** counts every real movement */ turn = 0;
  set(x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; const f = this.f; if (Math.abs(x - this.x) + Math.abs(y - this.y) + Math.abs(z - this.z) + 4 * (Math.abs(fx - f[0]) + Math.abs(fy - f[1]) + Math.abs(fz - f[2])) < 0.02) return; this.turn++; this.x = x; this.y = y; this.z = z; this.f = [fx, fy, fz];
    const h = Math.hypot(fx, fz); if (h > 1e-3) { this.rx = -fz / h; this.rz = fx / h; } const { rx, rz } = this; this.u = [-rz * fy, rz * fx - rx * fz, rx * fy];
  }
  far(x: number, y: number, z: number) { return Math.hypot(x - this.x, y - this.y, z - this.z); }
  /** −1 left ear … 1 right ear. Things within arm's reach stay near the middle. */
  pan(x: number, z: number) { const dx = x - this.x, dz = z - this.z; return 0.88 * (dx * this.rx + dz * this.rz) / (Math.hypot(dx, dz) + 0.5); }
  /** 0 ahead … 1 straight behind */
  behind(x: number, y: number, z: number) { const dx = x - this.x, dy = y - this.y, dz = z - this.z, c = (dx * this.f[0] + dy * this.f[1] + dz * this.f[2]) / (Math.hypot(dx, dy, dz) + 0.3); return c < 0 ? -c : 0; }
  /** Set a panner that believes the listener sits at the origin looking down −Z. */
  place(p: PannerNode, x: number, y: number, z: number) { const dx = x - this.x, dy = y - this.y, dz = z - this.z, { f, u, rx, rz } = this, X = dx * rx + dz * rz, Y = dx * u[0] + dy * u[1] + dz * u[2], Z = -(dx * f[0] + dy * f[1] + dz * f[2]); if (p.positionX) { p.positionX.value = X; p.positionY.value = Y; p.positionZ.value = Z; } else p.setPosition(X, Y, Z); }
}
