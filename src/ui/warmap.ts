// The campaign map: the real country seen from above, with today's missions pinned to the places where they are. The camera goes down to whichever one you're looking at.
import { Vector3 } from 'three';
import { clamp } from '../core/math.ts';
import type { Game, Mode } from '../game/game.ts';
import type { Hour } from '../game/deeds.ts';
import { G } from '../render/globals.ts';
import { el } from './hud.ts';

export interface Pin { id: string; name: string; x: number; z: number; key: boolean }
const HOME = { at: [70, 760, 330], to: [70, 0, -28] } as const, PLACES: readonly (readonly [string, number, number])[] = [['Troy', 470, 0], ['The Achaean Camp', -318, 0], ['The Scamander', -92, 150]];
export class WarMap implements Mode {
  readonly id = 'warmap'; readonly idle = true; private g: Game; private at = new Vector3(...HOME.at); private to = new Vector3(...HOME.to); private a = new Vector3(); private b = new Vector3(); private v = new Vector3(); private on: Pin | null = null; private t = 0;
  private layer: HTMLElement | null = null; private marks: { d: HTMLElement; x: number; z: number; p: Pin | null }[] = []; near = false;
  constructor(g: Game) { this.g = g; }
  start(hour: Hour): this { const g = this.g; g.clear(); g.begin(this, null); g.state = 'menu'; g.hud.show(false); g.freeCam = true; g.setHour(hour, 3); { const q = g.view.post.s; q.mist = q.dust = q.shafts = 0; } g.vase(0, true); g.world.gate('scaean', false, true); this.update(0); return this; }
  /** The marks go on whichever page is up; it takes them with it when it goes. */
  pins(into: HTMLElement, l: readonly Pin[], go: (p: Pin) => void, over: (p: Pin) => void): void {
    this.layer = el('div', 'pins', ''); into.prepend(this.layer); this.marks = PLACES.map(([n, x, z]) => ({ d: el('span', 'place', n, this.layer!), x, z, p: null }));
    l.forEach((p, i) => { const b = el('button', `pin${p.key ? ' key' : ''}`, '', this.layer!) as HTMLButtonElement; b.type = 'button'; b.tabIndex = -1; el('i', '', l.length > 1 ? String(i + 1) : '', b); el('span', '', p.name, b); b.addEventListener('click', () => go(p)); b.addEventListener('pointerenter', () => over(p)); /* two in one place stand side by side */ const same = l.slice(0, i).filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 60).length; this.marks.push({ d: b, x: p.x, z: p.z + same * 62, p }); }); this.look(this.on); this.place();
  }
  look(p: Pin | null, near = false): void { this.on = p; this.near = near; for (const m of this.marks) if (m.p) m.d.classList.toggle('on', m.p.id === p?.id); }
  update(dt: number): void {
    this.t += dt; const c = this.g.view.cam, p = this.on, wide = c.aspect > 1.15, k = p ? (this.near ? 0.86 : 0.1) : 0, left = wide ? 1 : 0; /* the page covers the left of the picture, so the middle of it is off to that side */
    const X = p?.x ?? 0, Z = p?.z ?? 0, m = (a: number, b: number) => a + (b - a) * k; this.a.set(m(HOME.at[0], X + 6) + Math.sin(this.t * 0.05) * 9 - left * m(185, 72), m(wide ? HOME.at[1] : 980, 150), m(HOME.at[2], Z + 235)); this.b.set(m(HOME.to[0], X) - left * m(185, 72), 0, m(HOME.to[2], Z));
    const s = dt ? 1 - Math.exp(-dt * 2.3) : 1; this.at.lerp(this.a, s); this.to.lerp(this.b, s); c.position.copy(this.at); c.lookAt(this.to); c.fov = 46; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.g.view.focus.set(this.to.x, 2, this.to.z); /* a clear day, for maps */ G.uFog.value.x = 0.00003; this.place();
  }
  private place(): void { if (!this.layer?.isConnected) return; const c = this.g.view.cam, W = this.layer.clientWidth, H = this.layer.clientHeight; for (const m of this.marks) { const v = this.v.set(m.x, this.g.world.y(m.x, m.z) + (m.p ? 6 : 24), m.z).project(c), out = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || (!m.p && W > 900 && (v.x + 1) / 2 * W < 700); m.d.style.visibility = out ? 'hidden' : ''; m.d.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px)`; } }
}
/** A bar with a name on it: something that one side has left. `to` is what a victory would make of it. */
export function gauge(into: HTMLElement, name: string, v: number, foe: boolean): (to: number | null) => void {
  const d = el('div', `gauge${foe ? ' theirs' : ''}${v < 2.5 && !/timber/.test(name) ? ' low' : ''}`, '', into); el('span', '', name, d); const b = el('i', '', '', d), n = el('em', '', `${Math.round(v * 10)}%`, d); b.style.setProperty('--k', String(clamp(v / 10, 0, 1))); b.style.setProperty('--w', String(clamp(v / 10, 0, 1)));
  return (to) => { const w = to ?? v, by = Math.round((w - v) * 10); b.style.setProperty('--w', String(clamp(w / 10, 0, 1))); n.textContent = by ? `${by > 0 ? '+' : '−'}${Math.abs(by)}%` : `${Math.round(v * 10)}%`; d.classList.toggle('up', by > 0); d.classList.toggle('down', by < 0); };
}
/** How many of each there will be. */
export function forces(into: HTMLElement, mine: number, theirs: number): void { mine = Math.round(mine); theirs = Math.round(theirs); const d = el('div', 'forces', '', into), all = Math.max(1, mine + theirs); el('b', '', String(mine), d); const b = el('i', '', '', d); b.style.setProperty('--k', String(mine / all)); el('b', '', String(theirs), d); el('span', '', 'Your side', d); el('span', '', 'Enemy', d); }
