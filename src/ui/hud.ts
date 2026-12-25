// What the player may know without looking away: his own body on a small painted cup, the blow that is coming, and what is said.
import * as THREE from 'three';
import { clamp, damp, lerp, sat, wrapAngle } from '../core/math.ts';
import { type Fighter, ST } from '../combat/fighter.ts';
import type { War } from '../combat/war.ts';
import type { Hand } from '../game/player.ts';
import type { Kleos } from '../game/kleos.ts';
import type { Input } from '../game/input.ts';
import type { Army } from '../ai/army.ts';
import { fullName } from '../game/lore/names.ts';
import { inscribe } from './glyph.ts';
import { brushArc, brushLine, INK, limb, mixInk, ringOfKeys, warrior } from './figures.ts';

export const el = (tag: string, cls = '', text = '', into?: HTMLElement) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; into?.append(e); return e; };
export interface Goal { text: string; note?: string; state?: 'on' | 'done' | 'lost'; /** 0..1 */ part?: number }
interface Waymark { x: number; y: number; z: number; el: HTMLElement; far: HTMLElement; label: string }
export interface HudView { W: War; hand: Hand; kleos: Kleos | null; I: Input; army: Army | null; cam: THREE.PerspectiveCamera; marks: boolean; time: number }
const CUP = 148, INKW = 480;

export class Hud {
  readonly root: HTMLElement; private ink: HTMLCanvasElement; private cup: HTMLCanvasElement; private tide: HTMLCanvasElement; private goals: HTMLElement; private foe: HTMLElement; private foeN: HTMLElement; private foeT: HTMLElement; private said: HTMLElement; private verseEl: HTMLElement; private askEl: HTMLElement; private card: HTMLElement; private marks = new Map<string, Waymark>(); private flash = 0; private missed = 0; private hurts: { a: number; k: number }[] = []; private cupKey = ''; private tideT = 0; private foeId = -1; private foeA = 0; private talk: { who: string; line: string; t: number }[] = []; private talkT = 0; private verseT = 0; private cardT = 0; private dpr = Math.min(2, devicePixelRatio || 1); private v = new THREE.Vector3(); private hintEl: HTMLElement; private hintT = 0; private you: HTMLElement; captions = true; private kit: HTMLElement; private kitKey = ''; /** nothing at all but words */ bare = false; private lastFlow = 0; private lapse = 0;
  constructor(ui: HTMLElement) {
    const r = (this.root = el('div', 'hud', '', ui)); r.hidden = true; const cv = (cls: string, w: number, h: number) => { const c = el('canvas', cls, '', r) as HTMLCanvasElement; c.width = w * this.dpr; c.height = h * this.dpr; c.style.width = `${w}px`; c.style.height = `${h}px`; c.setAttribute('aria-hidden', 'true'); return c; };
    this.ink = cv('ink', INKW, INKW); this.cup = cv('cup', CUP, CUP); this.tide = cv('tide', 360, 40); this.you = el('div', 'you', '', r); this.kit = el('div', 'kit', '', r); this.goals = el('div', 'goals', '', r); this.foe = el('div', 'foe', '', r); this.foeN = el('b', '', '', this.foe); this.foeT = el('span', '', '', this.foe); this.verseEl = el('p', 'verse', '', r); this.said = el('div', 'said', '', r); this.said.setAttribute('role', 'log'); this.askEl = el('div', 'ask', '', r); this.hintEl = el('div', 'hint', '', r); this.card = el('div', 'card', '', r);
  }
  show(v: boolean) {this.root.classList.remove('held');  this.root.hidden = !v; }
  /** Nothing but the picture and the words. `key` is what hurries it along; null when it is over. */
  film(key: string | null) { this.later.length = 0; this.verseT = 0; this.verseEl.classList.remove('on'); this.root.classList.toggle('film', key !== null); if (key !== null) this.root.style.setProperty('--skip', JSON.stringify(`${key}: go on`)); }
  clear() { this.film(null); this.talk.length = this.later.length = 0; this.talkT = this.verseT = this.cardT = this.hintT = 0; for (const e of [this.said, this.verseEl, this.askEl, this.hintEl, this.card, this.goals]) { e.replaceChildren(); e.classList.remove('on'); } for (const m of this.marks.values()) m.el.remove(); this.marks.clear(); this.hurts.length = 0; this.cupKey = ''; this.foe.classList.remove('on'); }

  // ---- words
  /** lines that came while the name of a place was being written */ private later: [string, boolean][] = [];
  /** Whoever gives the words a throat. No words: he stops. */ voiced: ((who: string, line: string) => void) | null = null;
  /** Somebody speaks. */
  say(who: string, line: string, secs = 0) { if (!line) return; this.talk.push({ who, line, t: secs || clamp(1.6 + line.length * 0.055, 2.4, 9) }); if (this.talk.length > 5) this.talk.shift(); if (this.talk.length === 1) this.speak(); }
  get speaking() { return this.talk.length > 0; }
  hush() { if (this.talk.length) this.voiced?.('', ''); this.talk.length = 0; this.said.classList.remove('on'); }
  private speak() { const s = this.talk[0]; this.said.replaceChildren(); this.voiced?.(s?.who ?? '', s?.line ?? ''); if (!s) { this.said.classList.remove('on'); return; } if (!this.captions) { this.said.classList.remove('on'); this.talkT = s.t; return; } if (s.who) el('b', '', s.who, this.said); el('span', '', s.line, this.said); this.said.classList.add('on'); this.talkT = s.t; }
  /** A line of the poem as it happens. */
  unverse() { this.later.length = 0; this.verseT = 0; this.verseEl.classList.remove('on'); }
  verse(line: string, big = false) { if (this.cardT > 0.6) { this.later.push([line, big]); if (this.later.length > 2) this.later.shift(); return; } this.verseEl.textContent = line; this.verseEl.classList.toggle('big', big); this.verseEl.classList.remove('on'); void this.verseEl.offsetWidth; this.verseEl.classList.add('on'); this.verseT = clamp(2 + line.length * 0.045, 3, 7); }
  /** The name of a place, a day, a chapter. */
  title(big: string, small = '', secs = 4.5) { this.card.replaceChildren(); const h = el('div', 'big', '', this.card); h.append(inscribe(big, { fill: 'currentColor', write: 1.1, label: big }) as unknown as Node); if (small) el('p', '', small, this.card); this.card.classList.add('on'); this.cardT = secs; }
  /** Something of his own, not of the poem's. */
  honour(name: string, line: string) { this.owed.push([name, line]); if (this.owed.length > 6) this.owed.shift(); } private owed: [string, string][] = []; private owedT = 0;
  /** Nobody reads a card with a spear coming at him: they wait until there is a moment, and come one at a time. */
  heed(busy: boolean, dt: number) { this.owedT -= dt; if (busy || this.owedT > 0 || !this.owed.length) return; this.owedT = 2.4; this.card1(...this.owed.shift()!); }
  private card1(name: string, line: string) { const e = el('div', 'honour', '', this.root.parentElement ?? this.root); e.setAttribute('role', 'status'); el('b', '', name, e); el('span', '', line, e); const w = this.honours.push(e); e.style.top = `${22 + (w - 1) * 74}px`; void e.offsetWidth; e.classList.add('on'); setTimeout(() => { e.classList.remove('on'); setTimeout(() => { e.remove(); this.honours = this.honours.filter((q) => q !== e); }, 700); }, 5200); } private honours: HTMLElement[] = [];
  /** What there was to hear. */
  heard(text: string) { this.ears ??= el('div', 'ears', '', this.root); while (this.ears.children.length > 2) this.ears.firstElementChild!.remove(); const e = el('span', '', text, this.ears); setTimeout(() => e.remove(), 2600); } private ears: HTMLElement | null = null;
  hint(text: string, secs = 6) { this.hintEl.textContent = text; this.hintEl.classList.add('on'); this.hintT = secs; }
  setGoals(g: Goal[]) { this.todo = g; this.goals.replaceChildren(); for (const o of g) { const d = el('div', 'goal ' + (o.state ?? 'on'), '', this.goals); el('b', '', o.text, d); if (o.note && (o.state ?? 'on') === 'on') el('span', '', o.note, d); if (o.part !== undefined && (o.state ?? 'on') === 'on') { const b = el('i', 'bar', '', d); (el('i', '', '', b) as HTMLElement).style.width = `${Math.round(o.part * 100)}%`; } } }
  private wheelEl: HTMLElement | null = null; private wheelOn: string | null = null;
  /** The four things a man can shout down a line; null puts it away. */
  wheel(k: string | null) { if (k === this.wheelOn) return; this.wheelOn = k; if (!this.wheelEl) { this.wheelEl = el('div', 'orders', '', this.root); for (const [id, t, n] of [['push', 'Push', 'All at once, for a few breaths'], ['wall', 'Shields', 'Lock them, and stand'], ['with', 'With me', 'The nearest follow you'], ['back', 'Back', 'Out of reach, to breathe']]) { const d = el('div', id, '', this.wheelEl); el('b', '', t, d); el('span', '', n, d); } } this.wheelEl.classList.toggle('on', k !== null); for (const d of this.wheelEl.children) d.classList.toggle('sel', d.classList.contains(k || '-')); }
  private asked = ''; /** What the use key would do now. */
  ask(key: string, text: string) { const k = key + '|' + text; if (k === this.asked) return; this.asked = k; this.askEl.replaceChildren(); if (!text) { this.askEl.classList.remove('on'); return; } if (key) el('kbd', '', key, this.askEl); el('span', '', text, this.askEl); this.askEl.classList.add('on'); }
  /** Point to something in the world. */
  point(id: string, x: number, y: number, z: number, label = '') { let m = this.marks.get(id); if (!m) { const e = el('div', 'mark', '', this.root); el('i', '', '', e); const l = el('span', '', label, e), f = el('em', '', '', e); void l; m = { x, y, z, el: e, far: f, label }; this.marks.set(id, m); } m.x = x; m.y = y; m.z = z; if (m.label !== label) { m.label = label; m.el.children[1].textContent = label; } }
  points() { return [...this.marks.values()].map((m) => ({ x: m.x, z: m.z, label: m.label })); }
  /** What the list of tasks says now, for the page that shows it at leisure. */
  todo: Goal[] = [];
  unpoint(id: string) { this.marks.get(id)?.el.remove(); this.marks.delete(id); }
  unpointAll() { for (const k of [...this.marks.keys()]) this.unpoint(k); }

  // ---- things felt
  beat() { this.flash = 1; }
  hurt(angle: number, k: number) { this.hurts.push({ a: angle, k: sat(k) }); if (this.hurts.length > 5) this.hurts.shift(); }
  lost() { this.missed = 1; }
  /** the breath in the cup goes red for a moment */ gasp() { this.missed = 1; this.cup.classList.remove('gasp'); void this.cup.offsetWidth; this.cup.classList.add('gasp'); }

  update(dt: number, v: HudView) {
    if (this.root.hidden) return; const { W, hand, kleos } = v, f = hand.f;
    this.talkT -= dt; if (this.talk.length && this.talkT <= 0) { this.talk.shift(); this.speak(); } if (this.later.length && this.cardT <= 0.6 && this.verseT <= 0) { const [l, b] = this.later.shift()!; this.verse(l, b); } if (this.verseT > 0 && (this.verseT -= dt) <= 0) this.verseEl.classList.remove('on'); if (this.cardT > 0 && (this.cardT -= dt) <= 0) this.card.classList.remove('on'); if (this.hintT > 0 && (this.hintT -= dt) <= 0) this.hintEl.classList.remove('on');
    const bare = this.bare || W.diff.bare || !v.marks; this.root.classList.toggle('bare', bare); this.root.classList.toggle('carded', this.cardT > 0.6); this.root.classList.toggle('peace', hand.peace); this.drawInk(dt, v, bare); if (!bare) { this.drawCup(f, kleos, v.time); this.drawFoe(dt, f, v); this.tideT -= dt; if (this.tideT <= 0) { this.tideT = 0.5; this.drawTide(v.army, v.time); } } this.place(v.cam, f);
    const key = `${f.missiles}|${f.linen}|${f.a.weapon}|${f.spare}`; if (key !== this.kitKey) { this.kitKey = key; this.kit.replaceChildren(); const bow = f.a.wdef.guard === 'bow'; if (bow || f.spare === 'bow') el('span', 'n', f.missiles > 90 ? 'Arrows without end' : f.missiles === 1 ? 'One arrow' : `${f.missiles || 'No'} arrows`, this.kit); el('span', 'n', f.linen === 1 ? 'One strip of linen' : `${f.linen || 'No'} strips of linen`, this.kit); }
  }
  setYou(name: string, sub: string) { this.you.replaceChildren(); el('b', '', name, this.you); el('span', '', sub, this.you); }

  private drawInk(dt: number, v: HudView, bare: boolean) {
    const c = this.ink.getContext('2d')!, d = this.dpr, S = INKW, m = S / 2, { W, hand, I } = v, f = hand.f, w = f.a.wdef; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S); this.flash = Math.max(0, this.flash - dt * 3.4); this.missed = Math.max(0, this.missed - dt * 3);
    for (let i = this.hurts.length - 1; i >= 0; i--) { const h = this.hurts[i]; h.k -= dt * 0.9; if (h.k <= 0) { this.hurts.splice(i, 1); continue; } c.globalAlpha = sat(h.k * 1.4) * 0.8; brushArc(c, m, m, 196, h.a - 0.34 - 0.2 * h.k, h.a + 0.34 + 0.2 * h.k, 12 + 26 * h.k, INK.madder, i * 7 + 2); } c.globalAlpha = 1;
    if (!f.alive || hand.frozen || f.s === ST.bound || (bare && w.guard !== 'bow')) return; const near = hand.arms || f.busy;
    // where the blade was sent
    const D = hand.dir; if (!bare && D.t < 0.42 && D.kind !== 'thrust') { const k = 1 - D.t / 0.42, x = -D.x, y = -D.y, L = 58, e = Math.min(1, D.t * 9); c.globalAlpha = 0.85 * k; brushLine(c, m - x * L, m - y * L, m - x * L + x * 2 * L * e, m - y * L + y * 2 * L * e, 11, f.blow.power > 0.8 ? INK.gold : INK.bone, 3); c.globalAlpha = 1; }
    if (!bare && f.s === ST.wind) { const p = f.blow.power, a = sat(f.t / f.windT); c.strokeStyle = p > 0.95 ? INK.gold : INK.bone; c.globalAlpha = 0.35 + 0.5 * p; c.lineWidth = 2 + 2.5 * p; c.beginPath(); c.arc(m, m, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p > 0 ? p : a * 0.001)); c.stroke(); c.globalAlpha = 1; }
    // the beat: a ring that closes on the point
    if (!bare && f.s === ST.recover && w.guard !== 'bow') { const e = f.t - W.diff.beat, win = W.diff.beatW * (f.gift === 'myrmidon' ? 1.4 : 1); if (e < win) { const inn = Math.abs(e) < win, r = 6 + Math.max(0, -e) * 170; c.strokeStyle = inn ? INK.gold : INK.bone; c.globalAlpha = inn ? 1 : 0.5; c.lineWidth = inn ? 3.4 : 1.6; c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); c.globalAlpha = 1; } }
    if (this.flash > 0) { c.globalAlpha = this.flash * 0.9; c.strokeStyle = INK.gold; c.lineWidth = 2.5; c.beginPath(); c.arc(m, m, 9 + (1 - this.flash) * 30, 0, 7); c.stroke(); c.globalAlpha = 1; }
    // the blow that is coming, on the side it comes from
    const T = hand.threat; if (!bare && T && W.diff.assist > 0.15) { const b = T.blow, left = T.s === ST.wind ? Math.max(0, T.windT * 0.9 - T.t) + 0.10 : 0.05, soon = sat(1 - left / 0.55), th = b.kind === 'thrust', sx = th ? 0 : -b.dx, sy = th ? 0 : b.kind === 'over' ? -1 : b.dy, a = Math.atan2(sy, sx), win = left < W.diff.parry + 0.02, col = win ? INK.gold : mixInk(INK.bone, INK.alarm, soon), R = 92 - 20 * soon; c.globalAlpha = 0.45 + 0.55 * soon; if (th) { c.strokeStyle = col; c.lineWidth = 3 + 3 * soon; const q = 30 - 12 * soon; for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.moveTo(m + Math.cos(g) * q, m + Math.sin(g) * q); c.lineTo(m + Math.cos(g) * (q + 13), m + Math.sin(g) * (q + 13)); c.stroke(); } } else brushArc(c, m, m, R, a - 0.5, a + 0.5, 6 + 10 * soon, col, T.id); c.globalAlpha = 1; }
    // blows starting where you are not looking
    if (!bare) for (const o of W.men) { if (o.s !== ST.wind || o.target !== f || !W.foes(o, f)) continue; const d = f.dist(o); if (d > o.reach + 1.4) continue; const q = wrapAngle(Math.atan2(o.x - f.x, o.z - f.z) - hand.eye.yaw); if (Math.abs(q) < 0.72) continue; const soon = sat(o.t / o.windT), a = -Math.PI / 2 - q; c.globalAlpha = 0.45 + 0.55 * soon; brushArc(c, m, m, 150 - 16 * soon, a - 0.22, a + 0.22, 8 + 12 * soon, mixInk(INK.bone, INK.alarm, 0.35 + 0.65 * soon), o.id); c.globalAlpha = 1; }
    // the point itself
    if (w.guard === 'bow' || f.s === ST.aim) { const k = f.draw, r = lerp(26, 7, k), col = k >= 1 ? INK.gold : INK.bone; c.strokeStyle = col; c.lineWidth = 1.8; for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.PI / 2; c.beginPath(); c.arc(m, m, r, a - 0.5, a + 0.5); c.stroke(); } c.fillStyle = hand.spot.foe ? INK.alarm : col; c.beginPath(); c.arc(m, m, 2, 0, 7); c.fill(); }
    else if (near) { c.fillStyle = f.target ? INK.bone : 'rgba(234,220,194,.55)'; c.beginPath(); c.arc(m, m, 2.4, 0, 7); c.fill(); c.strokeStyle = 'rgba(10,7,5,.6)'; c.lineWidth = 1; c.stroke(); } if (this.missed > 0) { c.globalAlpha = this.missed * 0.6; c.strokeStyle = INK.madder; c.lineWidth = 2; c.beginPath(); c.arc(m, m, 12, 0.6, 2.4); c.stroke(); c.globalAlpha = 1; } void I;
  }
  /** The cup: a ring of keys for heart, blood on one side, breath on the other, and yourself in the middle. */
  private drawCup(f: Fighter, k: Kleos | null, time: number) {
    const hp = sat(f.hp / f.hpMax), st = sat(f.st / f.stMax), heart = k ? (k.blaze > 0 ? k.blaze / k.blazeT : k.heart) : 0, hot = !!k && (k.ready() || k.blaze > 0), limbs = [0, 1, 2, 3, 4, 5].map((i) => Math.round((1 - f.limb[i]) * 12)), sh = f.shieldMax ? Math.round((f.shieldHp / f.shieldMax) * 8) : -1, key = [Math.round(hp * 90), Math.round(st * 60), Math.round(heart * 60), limbs, f.flow, f.a.weapon, f.a.shield, sh, f.bleed > 0.3 ? Math.floor(time * 4) % 2 : 0, hot ? Math.floor(time * 12) : 0, f.riposte > 0].join(); if (key === this.cupKey) return; this.cupKey = key;
    const c = this.cup.getContext('2d')!, d = this.dpr, S = CUP, m = S / 2; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S); c.fillStyle = 'rgba(16,11,8,.86)'; c.beginPath(); c.arc(m, m, 72, 0, 7); c.fill(); const glow = hot ? 0.5 + 0.5 * Math.sin(time * 5) : 0; ringOfKeys(c, m, m, 61.5, 69.5, 26, heart, '#5b3422', hot ? mixInk(INK.gold, '#fff0b8', glow) : INK.gold, 1.7);
    c.fillStyle = hot ? mixInk(INK.clay, INK.gold, 0.25 + 0.35 * glow) : INK.clay; c.beginPath(); c.arc(m, m, 46.5, 0, 7); c.fill();
    brushArc(c, m, m, 53.5, Math.PI * 0.56, Math.PI * 1.44, 7.5, 'rgba(163,42,28,.22)', 2); if (hp > 0.005) brushArc(c, m, m, 53.5, Math.PI * 0.56, Math.PI * (0.56 + 0.88 * hp), 9, hp < 0.3 ? '#dc3a22' : '#b5311f', 2); brushArc(c, m, m, 53.5, Math.PI * 0.44, -Math.PI * 0.44, 7.5, 'rgba(234,220,194,.16)', 5); if (st > 0.005) brushArc(c, m, m, 53.5, Math.PI * 0.44, Math.PI * (0.44 - 0.88 * st), 7.5, st < 0.2 ? '#a08c6c' : INK.bone, 5);
    c.save(); c.beginPath(); c.arc(m, m, 46, 0, 7); c.clip(); c.translate(m - 39, m - 45); c.scale(0.76, 0.76); const g = f.a.wdef.guard; warrior(c, { hurt: [0, 1, 2, 3, 4, 5].map((i) => (i === 1 ? 1 - hp : 1 - f.limb[i]) * 0.95), shield: !!f.a.shield, weapon: g === 'spear' || g === 'pole' ? 'spear' : g === 'bow' ? 'bow' : g === 'two' ? 'two' : g === 'fist' ? 'none' : 'sword', helmet: f.a.worn.some((n) => /corinthian|open|conical|kegel|tusk|phrygian/.test(n)), body: INK.glaze, line: INK.clay }); c.restore();
    c.strokeStyle = INK.glaze; c.lineWidth = 1.4; c.beginPath(); c.arc(m, m, 46.5, 0, 7); c.stroke(); if (f.bleed > 0.3) { c.fillStyle = '#d13a22'; for (let i = 0; i < Math.min(5, Math.ceil(f.bleed)); i++) { c.beginPath(); c.ellipse(m - 16 + i * 8, S - 14 + (Math.floor(time * 4) % 2) * 1.5, 2, 3.2, 0, 0, 7); c.fill(); } }
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.19, r = 40, on = i < Math.floor(f.flow); c.fillStyle = on ? (i >= 4 ? '#f4d27a' : INK.bone) : 'rgba(21,16,13,.28)'; c.save(); c.translate(m + Math.cos(a) * r, m + Math.sin(a) * r); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, 0, 2.3, on ? 4.6 : 3, 0, 0, 7); c.fill(); c.restore(); }
  }
  private drawFoe(dt: number, f: Fighter, v: HudView) { const t = f.target ?? v.hand.spot.foe, on = !!t && t.alive && f.dist(t) < 26 && (v.hand.arms || f.a.wdef.guard === 'bow'); this.foeA = clamp(this.foeA + (on ? dt * 5 : -dt * 2.5), 0, 1); if (on && t && t.id !== this.foeId) { this.foeId = t.id; const p = t.who; this.foeN.textContent = p.hero ? p.name : fullName(p); this.foeT.textContent = [p.hero ? (p.parent ? `${p.daughter ? 'daughter' : 'son'} of ${p.parent}` : '') : `of ${p.town}`, p.weapon].filter(Boolean).join(', '); this.foe.classList.toggle('hero', !!p.hero); } this.foe.classList.toggle('on', this.foeA > 0.5); if (t && on) { const h = t.hp / t.hpMax; this.foe.style.setProperty('--h', `${Math.round(sat(h) * 100)}%`); this.foe.style.setProperty('--b', `${Math.round(sat(t.bal / t.balMax) * 100)}%`); this.foe.classList.toggle('open', t.open || t.s === ST.down); } void damp; }
  /** The two hosts as a frieze: how many still stand, and where the line is. */
  private drawTide(A: Army | null, time: number) {
    const c = this.tide.getContext('2d')!, d = this.dpr; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, 360, 40); if (!A?.def || !A.bands.length) return; const F = A.lanes.reduce((n, l) => n + l.front, 0) / Math.max(1, A.lanes.length), mid = 180 + clamp(F / (A.def.deep ?? 70), -1, 1) * 80; c.strokeStyle = 'rgba(234,220,194,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(20, 33); c.lineTo(340, 33); c.stroke();
    for (const s of [0, 1]) { const n = Math.round(clamp(A.heart[s], 0, 1) * 11), full = 11, dir = s ? 1 : -1; for (let i = 0; i < full; i++) { const x = mid + dir * (12 + i * 12.5), up = i < n; if (x < 10 || x > 350) continue; c.save(); c.translate(x, 33); c.scale(s ? -0.215 : 0.215, 0.215); c.globalAlpha = up ? 0.95 : 0.22; if (up) { c.translate(-50, -119); warrior(c, { hurt: [], shield: true, weapon: 'spear', helmet: true, body: s ? '#6d8fc4' : '#cf5a3a', line: '#15100d', stride: time * 3 + i * 1.3 }); } else { c.fillStyle = s ? '#6d8fc4' : '#cf5a3a'; limb(c, [-40, -6, 40, -6], [7, 5]); } c.restore(); } }
    c.fillStyle = INK.bone; c.beginPath(); c.moveTo(mid, 39.5); c.lineTo(mid - 4, 34); c.lineTo(mid + 4, 34); c.fill();
  }
  private place(cam: THREE.PerspectiveCamera, f: Fighter) { const w = innerWidth, h = innerHeight, v = this.v; for (const m of this.marks.values()) { const d = Math.hypot(m.x - f.x, m.z - f.z); v.set(m.x, m.y, m.z).project(cam); let x = v.x, y = v.y; const back = v.z > 1; if (back) { x = -x; y = -y; } const e = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.74); if (e > 1 || back) { x /= e || 1; y /= e || 1; m.el.classList.add('edge'); } else m.el.classList.remove('edge'); m.el.style.transform = `translate(${((x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-y * 0.5 + 0.5) * h).toFixed(1)}px)`; m.el.style.opacity = d < 3 ? '0' : '1'; const s = d < 3 ? '' : `${Math.round(d / 0.75)} paces`; if (m.far.textContent !== s) m.far.textContent = s; } }
}
