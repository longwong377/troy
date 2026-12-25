// The first thing that runs: paints the loading frieze, raises Troy behind it, and hands over to the menu.
import { Game } from './game/game.ts';
import { trouble } from './game/settings.ts';
import { INK, ringOfKeys, warrior } from './ui/figures.ts';
import { inscribe, meander } from './ui/glyph.ts';

/** The bench and the handles it needs exist only while the game is being worked on. */
const DEV = !!(import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV;
const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T, q = new URLSearchParams(location.search);
/** A band of clay on which one more man is painted for every part of the world that is ready. */
class Frieze {
  private c: CanvasRenderingContext2D; private at = -1; private line: HTMLElement; k = 0; private shown = 0; private run = true;
  constructor() { const cv = $<HTMLCanvasElement>('boot-frieze'); this.c = cv.getContext('2d')!; this.line = $<HTMLElement>('boot-line'); const h = $<HTMLElement>('boot-title'); h.replaceChildren(inscribe('KLEOS', { fill: 'currentColor', write: 1.6, label: 'Kleos', size: 80 }) as unknown as Node); this.paint(0); const tick = () => { if (!this.run) return; if (this.k > 0) this.k += Math.max(0, 0.985 - this.k) * 0.0011; /* the painter never puts his brush down */ this.shown += (this.k - this.shown) * 0.08; this.paint(this.shown); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  set(line: string, k: number) { this.k = Math.max(this.k, k); this.line.textContent = `${line}.`; }
  end() { this.run = false; const b = $<HTMLElement>('boot'); b.classList.add('gone'); setTimeout(() => b.remove(), 1300); }
  private paint(k: number) {
    const n = 13, key = Math.round(k * 400); if (key === this.at) return; this.at = key; const c = this.c; c.clearRect(0, 0, 1520, 300); c.fillStyle = INK.clay; c.fillRect(0, 44, 1520, 212); c.fillStyle = INK.glaze; c.fillRect(0, 52, 1520, 3); c.fillRect(0, 245, 1520, 3); c.save(); c.scale(1, 1); c.strokeStyle = INK.clay; c.lineWidth = 3.4; c.lineCap = 'butt'; const units = 47, done = k * units; for (const y of [6, 264]) { c.save(); c.translate(6, y); c.globalAlpha = 0.28; c.stroke(new Path2D(meander(units, 8))); c.globalAlpha = 1; c.beginPath(); c.rect(-4, -4, done * 32 + 4, 40); c.clip(); c.stroke(new Path2D(meander(units, 8))); c.restore(); } c.restore();
    const kinds = [['spear', true], ['spear', true], ['sword', true], ['spear', true], ['bow', false], ['two', false]] as const; for (let i = 0; i < n; i++) { const on = Math.min(1, Math.max(0, k * (n + 0.6) - i)); if (on <= 0) continue; const x = 26 + i * 114, right = i < 6; c.save(); c.beginPath(); const w = 128 * on; if (right) c.rect(x - 12, 56, w, 190); else c.rect(x + 116 - w, 56, w, 190); c.clip(); c.translate(x, 64); c.scale(1.5, 1.5); if (!right) { c.translate(76, 0); c.scale(-1, 1); } const [wp, sh] = kinds[(i * 5 + (i > 5 ? 1 : 0)) % kinds.length]; warrior(c, { hurt: [], shield: sh, weapon: wp, helmet: i % 4 !== 3, body: INK.glaze, line: INK.clay, stride: i * 1.7 }); c.restore(); } void ringOfKeys;
  }
}

addEventListener('error', (e) => trouble(e.error ?? e.message, 'error')); addEventListener('unhandledrejection', (e) => trouble(e.reason, 'promise'));
async function boot() {
  const canvas = $<HTMLCanvasElement>('c'), ui = $<HTMLElement>('ui'), f = new Frieze(); void document.fonts?.load('17px Neo'); const game = new Game(canvas, ui); if (DEV) (window as unknown as { game: Game }).game = game;
  try { await game.load((l, k) => f.set(l, k), { parts: q.get('parts') ?? undefined, quality: q.get('q') ?? undefined, bare: DEV && q.has('dev') }); } catch (e) { console.error(e); trouble(e, 'loading'); const b = $<HTMLElement>('boot-line'); b.textContent = !(document.createElement('canvas').getContext('webgl2')) ? 'This browser cannot draw it. The game needs WebGL 2, which current versions of Chrome, Edge, Firefox and Safari have.' : `Something went wrong while loading: ${(e as Error).message}. Reloading the page usually helps.`; return; }
  if (DEV && q.has('dev')) { const { bench } = await import('./dev/bench.ts'); f.end(); await bench(game, q); return; }
  const { Menu } = await import('./ui/menu.ts'); f.end(); new Menu(game).first();
}
const ready = boot(); if (DEV) (window as unknown as { lab: { ready: Promise<void> } }).lab = { ready };
