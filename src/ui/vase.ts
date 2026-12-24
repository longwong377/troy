// Afterwards: a jar stands by the sea with the day painted round it, and somebody sings what is on it.
import { clamp, damp, Rng } from '../core/math.ts';
import type { RunRecord } from '../game/deeds.ts';
import type { Game, Mode } from '../game/game.ts';
import { fullName } from '../game/lore/names.ts';
import { type Poem, poemText, tellPoem } from '../game/lore/poem.ts';
import { DIFFICULTIES, HOUR_NAMES, MENU } from '../game/lore/ui.ts';
import type { Jar } from '../game/settings.ts';
import { inscribe } from './glyph.ts';
import { el } from './hud.ts';
import { frieze, Jar3, STRIP_H, STRIP_W } from './jar.ts';
import type { Menu } from './menu.ts';
import { choice, say } from './pages.ts';

/** A low wall by the water with jars on it. */
export class Yard implements Mode {
  readonly id = 'yard'; readonly idle = true; readonly g: Game; jars: (Jar3 | null)[] = []; at = 0; private from = 0; turn = 0; spin = 0; private t = 0; readonly x = -410; readonly z = 118; private y = 0; private still = 0; show = 0;
  constructor(g: Game) { this.g = g; }
  start(n = 1) { const g = this.g; g.clear(); g.begin(this, null); g.state = 'menu'; g.hud.show(false); g.freeCam = true; g.setHour('gold', 4); this.y = g.world.y(this.x, this.z); const y = this.y; g.world.build('yard', 5, (b) => { b.at(this.x, y, this.z + (n - 1) * 0.45, 0, () => { b.use('ashlar').box(-0.42, -0.4, -0.75 - (n - 1) * 0.45, 0.42, 0.62, 0.75 + (n - 1) * 0.45, { foot: 0.6, bevel: 0.02, solid: false }); b.use('canvas', [0.42, 0.16, 0.12]).box(-0.3, 0.615, -0.62 - (n - 1) * 0.45, 0.3, 0.628, 0.62 + (n - 1) * 0.45, { solid: false }); }); }, true); this.look(1); return this; }
  add(j: Jar3, i = 0) { this.jars[i]?.dispose(); this.jars[i] = j; j.u.uShow.value = this.show; j.group.position.set(this.x, this.y + 0.628, this.z + i * 0.9); j.sync(); this.g.view.scene.add(j.group); for (const c of j.casters) this.g.view.shadows.casters.add(c); return j; }
  update(dt: number) { this.t += dt; this.from += (this.at - this.from) * damp(5, dt); this.still = Math.max(0, this.still - dt); if (!this.still) this.spin += (0.16 - this.spin) * damp(1.5, dt); this.turn += this.spin * dt; const j = this.jars[this.at]; if (this.show < 1.05) { this.show += dt * 0.19; for (const q of this.jars) if (q) q.u.uShow.value = this.show; } if (j) { j.group.rotation.y = this.turn; j.sync(); } this.look(dt); }
  drag(dx: number) { this.turn += dx * 0.008; this.spin = clamp(dx * 0.3, -2, 2); this.still = 0.4; }
  private look(dt: number) { void dt; const g = this.g, c = g.view.cam, wide = c.aspect > 1.05, z = this.z + this.from * 0.9, tall = this.jars[this.at]?.tall ?? 0.63, y = this.y + 0.63 + tall * 0.5, d = (wide ? 1.0 : 1.35) * (1.0 + tall * 1.3), fov = 32, off = wide ? 0.19 * 2 * Math.tan((fov * Math.PI) / 360) * d * c.aspect : 0, up = wide ? 0 : -tall * 0.42; c.fov = fov; c.position.set(this.x + d, y + 0.16 + Math.sin(this.t * 0.2) * 0.02, z + off); c.up.set(0, 1, 0); c.lookAt(this.x, y + up, z + off); c.updateProjectionMatrix(); const p = g.view.post.s; p.focus = d - 0.1; p.aperture = 0.9; }
  end() { for (const j of this.jars) if (j) j.dispose(); this.jars = []; this.g.world.raze('yard'); this.g.view.post.s.aperture = 0; }
}
const strip = (c: HTMLCanvasElement) => { const w = c.toDataURL('image/webp', 0.62); return w.startsWith('data:image/webp') ? w : c.toDataURL('image/jpeg', 0.6); };
const grand = (rec: RunRecord, glory: number) => clamp(glory / 1300 + (rec.won ? 0.08 : 0), 0, 1);
export function verses(p: Poem, into: HTMLElement, slow = true) { const v = el('div', 'verses', '', into), l = [p.invocation, ...p.stanzas.map((s) => s.join('\n')), p.epitaph, p.couplet]; l.forEach((t, i) => { const q = say('p', t, v); q.style.whiteSpace = 'pre-line'; if (slow) q.style.animationDelay = `${0.9 + i * 1.7}s`; else q.style.animation = 'none', q.style.opacity = '1'; }); return v; }
const facts = (r: RunRecord) => { const d = DIFFICULTIES.find((q) => q.id === r.difficulty), m = Math.max(1, Math.round(r.seconds / 60)); return `${r.kills === 1 ? 'One man' : `${r.kills} men`} killed${r.lives.length > 1 ? `, by ${r.lives.length} of you` : ''}. ${m} minute${m === 1 ? '' : 's'}, ${HOUR_NAMES[r.hour].toLowerCase()}, ${r.where}.${d ? ` ${d.name}.` : ''}`; };
function drag(m: Menu, yard: Yard) { let on = false, x = 0; const down = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('.col, button')) { on = true; x = e.clientX; } }, move = (e: PointerEvent) => { if (on) { yard.drag(e.clientX - x); x = e.clientX; } }, up = () => { on = false; }; m.pages.root.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); return () => { m.pages.root.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); }; }

/** The jar for the life just lived. */
export async function told(m: Menu, then: () => void, again: (() => void) | null) {
  const g = m.g, k = g.kleos; if (!k || !k.rec.deeds.length) { then(); return; } if (m.busy) return; m.busy = true; const rec = structuredClone(k.rec), glory = k.glory, scenes = [...g.painter.scenes]; g.input.enabled = false; g.input.touch.show(false); g.input.unlock(); await g.fade(1, 1); g.hud.show(false); const S = g.save, avoid = new Set(S.lines.flat()); let t; try { t = tellPoem(rec, avoid); } catch (e) { console.error(e); m.busy = false; then(); return; } const pic = frieze(rec, scenes), jar: Jar = { rec: { ...rec, deeds: rec.deeds.slice(-60) }, poem: t.poem, art: strip(pic), at: Date.now(), hands: '' }; (jar as Jar & { grand?: number }).grand = grand(rec, glory); S.jars.unshift(jar); S.lines = [t.used, ...S.lines].slice(0, 6); S.best.kills = Math.max(S.best.kills, rec.kills); g.keep();
  const yard = new Yard(g).start(); yard.add(new Jar3(rec, pic, STRIP_W, STRIP_H, grand(rec, glory))); m.busy = false; void g.fade(0, 1.2); g.snd?.play('ui_page', { gain: 0.6 }); const p = el('div', 'song'), c = el('div', 'col under', '', p); const h = el('h2', '', '', c); h.append(inscribe(t.poem.title, { size: 60, w: 0.105, track: 0.18, hand: 0.4, write: 1.4 })); (h.firstChild as SVGElement).style.cssText += ';height:auto;width:auto;max-height:1.1em'; verses(t.poem, c); say('p', `${facts(rec)} The jar is on your shelf.`, c, 'soft'); const off = drag(m, yard); const f = el('div', 'acts', '', p); const go = (fn: () => void) => () => { off(); fn(); };
  choice(f, 'Go on', go(then)).classList.add('go'); if (again) choice(f, MENU.again.name, go(again), { quiet: true }); choice(f, 'Copy the song', () => void copy(poemText(t.poem), f), { quiet: true }); m.pages.show({ el: p, theme: 'dark', back: go(then), first: f.querySelector('button') });
}
async function copy(text: string, f: HTMLElement) { const b = f.querySelector('button:last-of-type .txt')!; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'This browser would not let it be copied'; } }

/** All of them, in a row by the water. */
export async function shelf(m: Menu) {
  const g = m.g, S = g.save; if (!S.jars.length) { m.title(); return; } await g.fade(1, 0.4); const n = S.jars.length, yard = new Yard(g).start(Math.min(n, 40)); yard.show = 2; const done = new Set<number>(); const load = async (i: number) => { if (i < 0 || i >= n || done.has(i)) return; done.add(i); const j = S.jars[i], im = new Image(); im.src = j.art; try { await im.decode(); } catch { return; } if (g.mode === yard) yard.add(new Jar3(j.rec, im, im.width, im.height, (j as Jar & { grand?: number }).grand ?? 0.3), i); }; for (const i of [0, 1, 2, n - 1]) await load(i); await g.ready(); void g.fade(0, 0.7);
  const p = el('div', 'song'), c = el('div', 'col under', '', p); const off = drag(m, yard); const show = (i: number) => { yard.at = i; for (const q of [i, i + 1, i + n - 1, i + 2]) void load(q % n); c.replaceChildren(); const j = S.jars[i], h = el('h2', '', '', c); h.append(inscribe(j.poem.title, { size: 60, w: 0.105, track: 0.18, hand: 0.4 })); (h.firstChild as SVGElement).style.cssText += ';height:auto;width:auto;max-height:1.1em'; say('p', `${fullName(j.rec.lives.at(-1)!)}. ${facts(j.rec)}`, c, 'soft'); p.querySelector('.acts')?.remove(); const nav = el('div', 'acts', '', p); const next = choice(nav, 'Next', () => show((i + 1) % n), { quiet: true, off: n < 2 }); choice(nav, 'The one before', () => show((i + n - 1) % n), { quiet: true, off: n < 2 }); say('span', `${i + 1} of ${n}`, nav, 'soft'); choice(nav, MENU.back.name, () => { off(); void leave(); }, { quiet: true }); let sure = false; const br = choice(nav, MENU.forget.name, () => { if (!sure) { sure = true; br.textContent = 'There is no mending it. Break it?'; return; } S.jars.splice(i, 1); g.keep(); off(); void shelf(m); }, { quiet: true }); verses(j.poem, c, false); next.focus({ preventScroll: true }); p.scrollTop = 0; };
  const leave = async () => { await g.fade(1, 0.4); await m.leave(); }; m.pages.show({ el: p, theme: 'dark', back: () => { off(); void leave(); } }); show(0);
}
void Rng;
