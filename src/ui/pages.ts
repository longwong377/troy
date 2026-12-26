// Screens over the living picture: one at a time, worked by mouse, keys, pad or thumb.
import { el } from './hud.ts';

export type Theme = 'clay' | 'dark';
export interface Page { el: HTMLElement; theme: Theme; /** Escape, or B on a pad */ back?: () => void; left?: () => void; /** where the hand starts */ first?: HTMLElement | null }
let uid = 0;
const FOCUS = 'button:not([disabled]):not([hidden]), input:not([disabled]), select, a[href], [tabindex="0"]';

export class Pages {
  readonly root: HTMLElement; cur: Page | null = null; tick: ((kind: 'move' | 'ok' | 'back') => void) | null = null; private padWas = 0; private padT = 0; private raf = 0; private legend!: HTMLElement; private byPad = false; private watch: ResizeObserver | null = null;
  constructor(ui: HTMLElement) {
    this.root = el('div', 'pages', '', ui); this.root.hidden = true; this.legend = el('div', 'padkeys', ''); this.legend.setAttribute('aria-hidden', 'true'); for (const k of ['keydown', 'pointermove', 'pointerdown']) addEventListener(k, () => { if (this.byPad) { this.byPad = false; this.root.classList.remove('bypad'); this.legend.remove(); } });
    addEventListener('keydown', (e) => { if (!this.cur || e.defaultPrevented) return; const t = e.target as HTMLElement, range = t instanceof HTMLInputElement && t.type === 'range', text = t instanceof HTMLInputElement && !range; if (e.key === 'Escape') { e.preventDefault(); this.back(); } else if (text) return; else if (e.key === 'ArrowDown' || (e.key === 'ArrowRight' && !range)) { e.preventDefault(); this.move(e.key === 'ArrowDown' ? 'down' : 'right'); } else if (e.key === 'ArrowUp' || (e.key === 'ArrowLeft' && !range)) { e.preventDefault(); this.move(e.key === 'ArrowUp' ? 'up' : 'left'); } });
    this.root.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button')) this.tick?.('ok'); }, true); this.root.addEventListener('pointerover', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b && !b.contains(e.relatedTarget as Node) && e.pointerType === 'mouse') this.tick?.('move'); });
  }
  show(p: Page | null) {
    const o = this.cur; this.cur = p; o?.left?.(); this.root.replaceChildren(); this.root.hidden = !p; cancelAnimationFrame(this.raf); if (!p) return; p.el.classList.add('page', p.theme); this.root.append(p.el); { const w = el('div', `below ${p.theme}`, '▾', this.root), e = p.el, see = () => { if (this.cur === p) w.classList.toggle('on', !e.querySelector('.stick-foot') && e.scrollHeight - e.clientHeight - e.scrollTop > 40); }; w.setAttribute('aria-hidden', 'true'); e.addEventListener('scroll', see, { passive: true }); this.watch?.disconnect(); this.watch = new ResizeObserver(see); this.watch.observe(e); if (e.firstElementChild) this.watch.observe(e.firstElementChild); } const f = p.first ?? (p.el.querySelector(FOCUS) as HTMLElement | null); requestAnimationFrame(() => { if (this.cur === p) f?.focus({ preventScroll: true, focusVisible: false } as FocusOptions); if (this.byPad && this.cur === p) { let id = ''; try { for (const q of navigator.getGamepads?.() ?? []) if (q?.connected) { id = q.id; break; } } catch { /* none */ } this.keys(id); } }); this.pad();
  }
  back() { if (this.cur?.back) { this.tick?.('back'); this.cur.back(); } }
  /** The nearest thing in that direction. */
  move(d: 'up' | 'down' | 'left' | 'right') {
    const l = [...this.root.querySelectorAll<HTMLElement>(FOCUS)].filter((e) => e.offsetParent !== null), a = document.activeElement as HTMLElement | null; if (!l.length) { const box = this.scroller(this.cur?.el.firstElementChild as HTMLElement | null); box?.scrollBy({ top: (d === 'down' ? 1 : d === 'up' ? -1 : 0) * box.clientHeight * 0.4 }); return; } if (!a || !l.includes(a)) { l[0].focus(); return; } const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best: HTMLElement | null = null, bs = 1e9;
    for (const e of l) { if (e === a) continue; const q = e.getBoundingClientRect(), x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy, along = d === 'up' ? r.top - q.bottom : d === 'down' ? q.top - r.bottom : d === 'left' ? r.left - q.right : q.left - r.right, side = d === 'up' || d === 'down' ? Math.max(0, Math.max(r.left - q.right, q.left - r.right)) + Math.abs(q.left - r.left) * 0.12 : Math.max(0, Math.max(r.top - q.bottom, q.top - r.bottom)) * 3 + Math.abs(y) * 0.5; if (along < -Math.min(r.height, q.height) * 0.5 || (d === 'up' && y >= 0) || (d === 'down' && y <= 0) || (d === 'left' && x >= 0) || (d === 'right' && x <= 0)) continue; const s = Math.max(0, along) + side * 2.2; if (s < bs) { bs = s; best = e; } }
    const box = this.scroller(a), page = box ? box.clientHeight * 0.4 : 0; if (best && box && (d === 'up' || d === 'down')) { /* what lies between here and there is read, not jumped over */ const q = best.getBoundingClientRect(), w = box.getBoundingClientRect(); if (d === 'down' ? q.top > w.bottom + page : q.bottom < w.top - page) best = null; }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); this.tick?.('move'); } else if (box && (d === 'up' || d === 'down')) box.scrollBy({ top: d === 'down' ? page : -page });
  }
  /** Whatever can still be scrolled round this. */
  private scroller(a: HTMLElement | null): HTMLElement | null { for (let e = a?.parentElement ?? this.cur?.el ?? null; e && e !== this.root.parentElement; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; }
  /** What the buttons do here, once somebody has used one. */
  private keys(id: string) {
    const sony = /054c|playstation|dualsense|dualshock/i.test(id), [a, b, l, r] = sony ? ['✕', '○', 'L1', 'R1'] : ['A', 'B', 'LB', 'RB'], tabs = !!this.cur?.el.querySelector('[role="tab"]'), line: string[][] = [[a, 'Choose']]; if (this.cur?.back) line.push([b, 'Back']); if (tabs) line.push([`${l} ${r}`, 'Turn the page']); this.legend.replaceChildren(); for (const [k, t] of line) { const s = el('span', '', '', this.legend); el('b', '', k, s); s.append(t); }
    this.byPad = true; this.root.classList.add('bypad'); this.root.append(this.legend);
  }
  private pad() {
    const go = () => { if (!this.cur) return; this.raf = requestAnimationFrame(go); let p: Gamepad | null = null; try { for (const q of navigator.getGamepads?.() ?? []) if (q?.connected) { p = q; break; } } catch { return; } if (!p) return; const b = (i: number) => !!p!.buttons[i]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0, k = (b(12) || y < -0.6 ? 1 : 0) | (b(13) || y > 0.6 ? 2 : 0) | (b(14) || x < -0.6 ? 4 : 0) | (b(15) || x > 0.6 ? 8 : 0) | (b(0) ? 16 : 0) | (b(1) ? 32 : 0), turn = (b(4) ? 64 : 0) | (b(5) ? 128 : 0), now = performance.now(), fresh = (k | turn) & ~this.padWas, rep = k & 15 && now > this.padT; if (fresh && !this.byPad) this.keys(p.id); const ry = p.axes[3] ?? 0; if (Math.abs(ry) > 0.25) (this.scroller(this.cur.el.firstElementChild as HTMLElement | null) ?? this.cur.el).scrollTop += ry * 14; if (fresh & 192) { const T = [...this.cur.el.querySelectorAll<HTMLElement>('[role="tab"]')], i = T.findIndex((q) => q.getAttribute('aria-selected') === 'true'), n = T[i + (fresh & 128 ? 1 : -1)]; if (n) { n.click(); n.focus(); } } if (fresh & 16) (document.activeElement as HTMLElement | null)?.click(); else if (fresh & 32) this.back(); else if ((fresh & 15) || rep) { const a = document.activeElement as HTMLInputElement | null; if (a?.type === 'range' && k & 12) { a.value = String(+a.value + (k & 8 ? 1 : -1) * +(a.step || 1)); a.dispatchEvent(new Event('input', { bubbles: true })); } else this.move(k & 1 ? 'up' : k & 2 ? 'down' : k & 4 ? 'left' : 'right'); this.padT = now + (fresh & 15 ? 380 : 130); } this.padWas = k | turn; };
    this.raf = requestAnimationFrame(go);
  }
}

// ---- the pieces screens are made of
export const say = (tag: string, text: string, into?: HTMLElement, cls = '') => el(tag, cls, text, into);
/** A line in a list of things to do. */
export function choice(into: HTMLElement, text: string, fn: () => void, o: { note?: string; tag?: string; big?: boolean; quiet?: boolean; id?: string; off?: boolean; on?: () => void } = {}): HTMLButtonElement {
  const b = el('button', `choice${o.big ? ' big' : ''}${o.quiet ? ' quiet' : ''}`, '', into) as HTMLButtonElement; b.type = 'button'; if (o.id) b.id = o.id; const s = el('span', 'txt', text, b); void s; if (o.tag) el('em', '', o.tag, b); if (o.note) el('small', '', o.note, b); b.disabled = !!o.off; b.addEventListener('click', fn); if (o.on) { b.addEventListener('focus', o.on); b.addEventListener('pointerenter', o.on); } return b;
}
/** Several answers to one question, one of them chosen. */
export function pick<T extends string | number>(into: HTMLElement, label: string, list: readonly (readonly [T, string, string?])[], value: T, on: (v: T) => void, o: { note?: boolean; cls?: string } = {}): { set(v: T): void; el: HTMLElement } {
  const id = `p${++uid}`, w = el('div', `pick ${o.cls ?? ''}`, '', into), h = el('h3', '', label, w); h.id = id; const g = el('div', 'opts', '', w); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-labelledby', id); const note = o.note ? el('p', 'note', '', w) : null, bs = list.map(([v, t]) => { const b = el('button', 'opt', t, g) as HTMLButtonElement; b.type = 'button'; b.setAttribute('role', 'radio'); b.addEventListener('click', () => { set(v); on(v); }); return b; });
  const set = (v: T) => { list.forEach(([q, , n], i) => { const y = q === v; bs[i].setAttribute('aria-checked', String(y)); if (y && note) note.textContent = n ?? ''; }); }; set(value); return { set, el: w };
}
/** Any number of them, or none. */
export function many<T extends string>(into: HTMLElement, label: string, list: readonly (readonly [T, string, string?])[], value: readonly T[], on: (v: T[]) => void, most = 99): HTMLElement {
  const w = el('div', 'pick', '', into), h = el('h3', '', label, w); h.id = `p${++uid}`; const g = el('div', 'opts', '', w), note = list.some((q) => q[2]) ? el('p', 'note', '', w) : null; g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', h.id); let cur = [...value]; const bs = list.map(([v, t]) => { const b = el('button', 'opt', t, g) as HTMLButtonElement; b.type = 'button'; b.setAttribute('role', 'checkbox'); b.addEventListener('click', () => { cur = cur.includes(v) ? cur.filter((q) => q !== v) : [...cur, v].slice(-most); paint(v); on([...cur]); }); return b; });
  const paint = (last?: T) => { list.forEach(([q], i) => bs[i].setAttribute('aria-checked', String(cur.includes(q)))); if (note) { const q = list.find(([v]) => v === (last ?? cur.at(-1))); note.textContent = q?.[2] ?? ''; } }; paint(); return w;
}
export function slide(into: HTMLElement, label: string, min: number, max: number, step: number, value: number, on: (v: number) => void, show: (v: number) => string = (v) => `${Math.round(v * 100)}%`) {
  const id = `s${++uid}`, w = el('div', 'slide', '', into), l = el('label', '', label, w) as HTMLLabelElement; l.htmlFor = id; const i = el('input', '', '', w) as HTMLInputElement; i.type = 'range'; i.id = id; i.min = String(min); i.max = String(max); i.step = String(step); i.value = String(value); const o = el('output', '', show(value), w); const paint = () => i.style.setProperty('--k', `${((+i.value - min) / (max - min)) * 100}%`); paint(); i.addEventListener('input', () => { o.textContent = show(+i.value); paint(); on(+i.value); }); return i;
}
export function toggle(into: HTMLElement, label: string, value: boolean, on: (v: boolean) => void, note = '') {
  const b = el('button', 'toggle', '', into) as HTMLButtonElement; b.type = 'button'; b.setAttribute('role', 'switch'); el('span', '', label, b); const s = el('i', '', '', b); if (note) el('small', '', note, b); const set = (v: boolean) => { b.setAttribute('aria-checked', String(v)); s.textContent = v ? 'on' : 'off'; }; let v = value; set(v); b.addEventListener('click', () => { v = !v; set(v); on(v); }); return b;
}
