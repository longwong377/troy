// Letters as a vase painter wrote them: single strokes of a full brush, early Greek shapes bent to Latin use.
import { clamp, Rng } from '../core/math.ts';

type Stroke = readonly number[];
interface Shape { w: number; s: readonly Stroke[] }
const ring = (cx: number, cy: number, r: number, n = 13): Stroke => { const o: number[] = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.04); } return o; };
/** x to the right, y down, 10 units tall; every stroke is one pull of the brush. */
const SHAPES: Record<string, Shape> = {
  A: { w: 6.6, s: [[0, 10, 3.5, 0, 6.6, 10], [1.5, 6.9, 5.4, 5.6]] }, B: { w: 4.9, s: [[0, 10, 0, 0, 3.9, 1.3, 3.8, 3.5, 0, 4.9], [0, 4.9, 4.8, 6.2, 4.7, 8.6, 0, 10]] }, C: { w: 4.8, s: [[4.8, 1.0, 3.0, 0.1, 1.2, 1.2, 0.1, 3.6, 0.1, 6.4, 1.2, 8.8, 3.0, 9.9, 4.8, 9.0]] },
  D: { w: 5.6, s: [[0.1, 10, 0, 0, 3.6, 1.3, 5.6, 4.6, 4.0, 8.4, 0.1, 10]] }, E: { w: 4.5, s: [[0, 0, 0, 10], [0, 0.2, 4.5, 1.2], [0, 4.7, 3.9, 5.6], [0, 9.3, 4.5, 10.2]] }, F: { w: 4.4, s: [[0, 0, 0, 10], [0, 0.2, 4.4, 1.2], [0, 4.7, 3.8, 5.6]] },
  G: { w: 5.2, s: [[5.0, 1.2, 3.1, 0.1, 1.2, 1.2, 0.1, 3.6, 0.1, 6.4, 1.2, 8.8, 3.1, 9.9, 5.0, 8.8, 5.1, 5.8, 3.0, 5.8]] }, H: { w: 5.4, s: [[0, 0, 0, 10], [5.4, 0, 5.4, 10], [0, 5.2, 5.4, 4.7]] }, I: { w: 0.2, s: [[0.1, 0, 0.1, 10]] },
  J: { w: 3, s: [[3, 0, 3, 8, 1.7, 10, 0, 8.8]] }, K: { w: 5.2, s: [[0, 0, 0, 10], [5, 0.3, 0, 5.6], [1.5, 4.3, 5.2, 10]] }, L: { w: 4.3, s: [[0, 0, 0, 10, 4.3, 8.6]] }, M: { w: 7.4, s: [[0, 10, 0.9, 0, 3.7, 6.6, 6.5, 0, 7.4, 10]] }, N: { w: 5.9, s: [[0, 10, 0.4, 0, 5.3, 9.6, 5.9, 0]] },
  O: { w: 6.8, s: [ring(3.4, 5, 3.4)] }, P: { w: 4.4, s: [[0, 10, 0, 0, 3.9, 0.9, 4.4, 2.8, 3.6, 4.9, 0, 5.8]] }, Q: { w: 6.8, s: [ring(3.4, 4.6, 3.3), [3.4, 6.2, 3.4, 11.2]] }, R: { w: 4.8, s: [[0, 10, 0, 0, 3.8, 0.9, 4.2, 2.8, 3.4, 4.7, 0, 5.4], [1.9, 5.0, 4.8, 10]] },
  S: { w: 4.8, s: [[4.6, 0.1, 0.5, 3.0, 4.4, 6.6, 0.1, 9.9]] }, T: { w: 6, s: [[0, 0.5, 6, 0.1], [3, 0.3, 3, 10]] }, U: { w: 5.4, s: [[0, 0, 0.3, 6.8, 2.7, 10, 5.1, 6.8, 5.4, 0]] }, V: { w: 6.2, s: [[0, 0, 3.0, 10, 6.2, 0]] }, W: { w: 8.6, s: [[0, 0, 2.2, 10, 4.3, 2.6, 6.4, 10, 8.6, 0]] },
  X: { w: 5.6, s: [[0, 0.2, 5.6, 10], [5.6, 0, 0, 9.8]] }, Y: { w: 5.8, s: [[0, 0, 2.9, 4.9, 5.8, 0], [2.9, 4.9, 2.9, 10]] }, Z: { w: 5.2, s: [[0, 0.5, 5.2, 0.1, 0, 9.8, 5.2, 9.5]] },
  '0': { w: 5.4, s: [ring(2.7, 5, 2.7)] }, '1': { w: 1.6, s: [[0, 2.2, 1.6, 0, 1.6, 10]] }, '2': { w: 4.6, s: [[0.2, 2, 2.2, 0, 4.4, 1.8, 3.8, 4.4, 0, 9.8, 4.6, 9.6]] }, '3': { w: 4.2, s: [[0, 0.8, 3.8, 1.2, 1.4, 4.6, 4.2, 6.6, 3.0, 9.6, 0, 9.4]] }, '4': { w: 5, s: [[3.6, 10, 3.6, 0, 0, 6.6, 5, 6.4]] }, '5': { w: 4.4, s: [[4.2, 0.2, 0.6, 0.2, 0.4, 4.4, 3.4, 4.4, 4.4, 6.8, 3.0, 9.6, 0, 9.6]] },
  '6': { w: 4.6, s: [[4, 0.4, 1, 3.6, 0.2, 7, 2.2, 10, 4.6, 7.6, 3, 5, 0.6, 6]] }, '7': { w: 4.6, s: [[0, 0.4, 4.6, 0.2, 1.4, 10]] }, '8': { w: 4.6, s: [[2.3, 4.6, 0.4, 2.6, 2.3, 0.2, 4.2, 2.6, 2.3, 4.6, 0, 7.4, 2.3, 10, 4.6, 7.4, 2.3, 4.6]] }, '9': { w: 4.6, s: [[4, 4, 1.6, 5, 0, 2.4, 2.4, 0, 4.4, 3, 3.6, 6.4, 0.6, 9.8]] },
  '?': { w: 4, s: [[0, 2, 1.8, 0, 4, 1.8, 3.4, 4.2, 1.8, 5.2, 1.8, 7], [1.7, 9.3, 1.9, 9.8]] }, '!': { w: 0.4, s: [[0.2, 0, 0.2, 7], [0.1, 9.4, 0.3, 9.8]] },
  '.': { w: 0.4, s: [[0.1, 9.4, 0.3, 9.8]] }, ',': { w: 0.8, s: [[0.6, 9, 0.1, 11]] }, '’': { w: 0.8, s: [[0.6, 0, 0.1, 2]] }, "'": { w: 0.8, s: [[0.6, 0, 0.1, 2]] }, '-': { w: 3, s: [[0, 5.4, 3, 5]] }, ':': { w: 0.4, s: [[0.1, 3, 0.3, 3.4], [0.1, 7, 0.3, 7.4]] }, '⁝': { w: 0.4, s: [[0.1, 1.8, 0.3, 2.2], [0.1, 4.9, 0.3, 5.3], [0.1, 8.0, 0.3, 8.4]] },
};
export interface GlyphOpt { /** cap height in px */ size?: number; /** stroke width as a share of the height */ w?: number; /** between letters, share of the height */ track?: number; seed?: number; /** 0 = drawn with a rule, 1 = a quick hand */ hand?: number; /** three dots between words */ dots?: boolean }
export interface Lettering { /** outline of every stroke, for SVG paths or Path2D */ d: string; w: number; h: number; /** outline of each stroke by itself, in writing order, for writing it on */ strokes: string[] }
/** Brush strokes: they swell where the brush lands, thin where it lifts, and are never quite the same twice. */
export function letter(text: string, o: GlyphOpt = {}): Lettering {
  const H = o.size ?? 64, u = H / 10, W = (o.w ?? 0.125) * H, tr = (o.track ?? 0.26) * H, hand = o.hand ?? 0.5, r = new Rng((o.seed ?? 7) * 7919 + text.length); let x = W * 0.7; const out: string[] = [], top = W * 0.7;
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') { if (o.dots) { const s = SHAPES['⁝']; for (const k of s.s) out.push(pull(k, x, top, u, W * 1.05, r, 0)); x += s.w * u + tr; } else x += H * 0.42; continue; } const s = SHAPES[ch]; if (!s) continue; const lean = (r.next() - 0.5) * 0.05 * hand, dy = (r.next() - 0.5) * 0.5 * hand * u; for (const k of s.s) out.push(pull(k, x, top + dy, u, W, r, hand, lean)); x += s.w * u + tr;
  }
  return { d: out.join(''), w: x - tr + W * 0.7, h: H + W * 1.4, strokes: out };
}
const f1 = (n: number) => Math.round(n * 10) / 10;
function pull(k: Stroke, ox: number, oy: number, u: number, W: number, r: Rng, hand: number, lean = 0): string {
  // resample the polyline with soft corners
  const p: [number, number][] = []; for (let i = 0; i < k.length; i += 2) p.push([ox + (k[i] + (10 - k[i + 1]) * lean + (r.next() - 0.5) * 0.22 * hand) * u, oy + (k[i + 1] + (r.next() - 0.5) * 0.22 * hand) * u]);
  const q: [number, number][] = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (u * 1.6))); for (let j = 1; j <= n; j++) { const t = j / n; if (j === n && c) { const m = Math.min(0.16, (u * 0.5) / l), m2 = Math.min(0.16, (u * 0.5) / Math.hypot(c[0] - b[0], c[1] - b[1])); q.push([b[0] + (a[0] - b[0]) * m, b[1] + (a[1] - b[1]) * m], [b[0] + (c[0] - b[0]) * m2, b[1] + (c[1] - b[1]) * m2]); } else q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  let L = 0; const s = q.map((v, i) => (i ? (L += Math.hypot(v[0] - q[i - 1][0], v[1] - q[i - 1][1])) : 0)), a: string[] = [], b: string[] = [], wob = r.next() * 6;
  q.forEach((v, i) => { const p0 = q[Math.max(0, i - 1)], p1 = q[Math.min(q.length - 1, i + 1)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1, t = L ? s[i] / L : 0, w = (W / 2) * (L < W * 0.8 ? 1.1 : 1.10 - 0.34 * t + 0.10 * Math.sin(wob + t * 7) * hand) * (i === 0 ? 0.86 : i === q.length - 1 ? 0.62 : 1), nx = (-dy / l) * w, ny = (dx / l) * w; a.push(`${f1(v[0] + nx)} ${f1(v[1] + ny)}`); b.push(`${f1(v[0] - nx)} ${f1(v[1] - ny)}`); });
  const e = q[q.length - 1], z = q[0], c0 = q[1] ?? z, c1 = q[q.length - 2] ?? e, cap = (o: [number, number], n: [number, number]) => { const dx = o[0] - n[0], dy = o[1] - n[1], l = Math.hypot(dx, dy) || 1; return `${f1(o[0] + (dx / l) * W * 0.42)} ${f1(o[1] + (dy / l) * W * 0.42)}`; }; b.reverse();
  return `M${a[0]}L${a.slice(1).join('L')}Q${cap(e, c1)} ${b[0]}L${b.slice(1).join('L')}Q${cap(z, c0)} ${a[0]}Z`;
}
/** An svg element holding the lettering; `write` seconds makes it appear stroke by stroke. */
export function inscribe(text: string, o: GlyphOpt & { fill?: string; write?: number; label?: string } = {}): SVGSVGElement {
  const l = letter(text, o), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${f1(l.w)} ${f1(l.h)}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', o.label ?? text); s.classList.add('glyphs'); s.style.aspectRatio = `${f1(l.w)} / ${f1(l.h)}`;
  l.strokes.forEach((d, i) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('fill', o.fill ?? 'currentColor'); if (o.write) { p.style.animation = `write .26s ${f1((i / l.strokes.length) * o.write * 100) / 100}s both`; } s.append(p); }); return s;
}
export function paint(c: CanvasRenderingContext2D, text: string, x: number, y: number, o: GlyphOpt & { fill?: string; align?: number; max?: number } = {}): number {
  let l = letter(text, o); if (o.max && l.w > o.max) l = letter(text, { ...o, size: (o.size ?? 64) * (o.max / l.w) }); c.save(); c.translate(x - l.w * (o.align ?? 0), y); c.fillStyle = o.fill ?? '#000'; c.fill(new Path2D(l.d)); c.restore(); return l.w;
}
/** Greek key border: one unit is 4 cells wide and tall. */
export function meander(n: number, cell: number, t = 0.42): string { let d = ''; const w = cell * t; for (let i = 0; i < n; i++) { const x = i * cell * 4, P = (a: number, b: number) => `${f1(x + a * cell)} ${f1(b * cell)}`; d += `M${P(0, 3.5)}L${P(0.5, 3.5)}L${P(0.5, 0.5)}L${P(3.5, 0.5)}L${P(3.5, 2.5)}L${P(1.5, 2.5)}L${P(1.5, 1.5)}L${P(2.5, 1.5)}M${P(3.5, 2.5)}L${P(3.5, 3.5)}L${P(4.5, 3.5)}`; } void w; void clamp; return d; }
