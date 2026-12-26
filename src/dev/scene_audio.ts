// The ear on a bench: lab.html?scene=audio   Press Start, click the map to say where a sound comes from, press a name.
import type { Ambience, Cry, Mat, Mood, Sfx, SfxOpt } from '../audio/api.ts';
import { Audio } from '../audio/engine.ts';
import { Rng } from '../core/math.ts';

const GROUPS: Record<string, string> = {
  blades: 'swing clang block parry sing glance dent draw_blade sheathe spear_throw spear_hit shaft_break shield_break', flesh: 'cut stab chop sever gush gurgle bone punch kick', falling: 'bodyfall armourfall helmet_roll', moving: 'step slide roll jump land splash strap pickup', bow: 'bow_draw bow_loose arrow_by arrow_hit',
  field: 'horn drum bell thunder gate_creak gate_boom fire_flare', town: 'whet hammer door dice coins pour', beasts: 'horse dog gull cicada owl', poem: 'verse glory omen heartbeat darkness ui_move ui_ok ui_back ui_page',
};
const CRIES = 'effort hurt death choke rage taunt fear cheer order laugh groan breath'.split(' ') as Cry[], MOODS = 'silence menu camp city eve march battle duel aristeia mourning victory defeat sack'.split(' ') as Mood[], MATS = 'bronze leather linen wood hide flesh bone stone dirt sand water grass mud cloth'.split(' ') as Mat[];
const CSS = `#ear{position:fixed;inset:0;overflow:auto;background:#16130f;color:#e9dcc3;font:13px/1.5 Georgia,serif;padding:14px 18px;display:grid;grid-template-columns:300px 1fr;gap:18px;align-content:start}#ear h3{margin:10px 0 4px;font-size:13px;font-weight:400;color:#c8973f}#ear button{font:inherit;color:inherit;background:#2a231a;border:1px solid #4a3c28;border-radius:3px;padding:3px 9px;margin:0 4px 4px 0;cursor:pointer}#ear button:hover{background:#3b3022}#ear button.on{background:#c8973f;color:#16130f}#ear label{display:grid;grid-template-columns:84px 1fr 34px;gap:6px;align-items:center}#ear input[type=range]{width:100%;accent-color:#c8973f}#ear select{font:inherit;color:inherit;background:#2a231a;border:1px solid #4a3c28}#ear pre{font:11px/1.45 ui-monospace,monospace;color:#a89878;white-space:pre-wrap;margin:8px 0}`;

export default function () {
  const a = new Audio(), r = new Rng(4), root = document.createElement('div'), css = document.createElement('style'), left = document.createElement('div'), right = document.createElement('div'); css.textContent = CSS; root.id = 'ear'; root.append(left, right); document.body.append(css, root); Object.assign(window, { ear: a });
  const at = { x: 1.5, z: -3 }, v: Record<string, number> = {}; let matA: Mat = 'bronze', matB: Mat = 'bronze', fight = false, female = false;
  const head = (to: HTMLElement, s: string) => { const h = document.createElement('h3'); h.textContent = s; to.append(h); };
  const button = (to: HTMLElement, s: string, f: (b: HTMLButtonElement) => void) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => f(b); to.append(b); return b; };
  const slide = (to: HTMLElement, k: string, x: number, lo: number, hi: number, f?: (x: number) => void) => { v[k] = x; const l = document.createElement('label'), i = document.createElement('input'), o = document.createElement('output'); i.type = 'range'; i.min = `${lo}`; i.max = `${hi}`; i.step = `${(hi - lo) / 100}`; i.value = `${x}`; o.textContent = `${x}`; i.oninput = () => { v[k] = +i.value; o.textContent = (+i.value).toFixed(2); f?.(+i.value); }; l.append(k, i, o); to.append(l); };
  const choose = (to: HTMLElement, s: string, f: (m: Mat) => void) => { const l = document.createElement('label'), e = document.createElement('select'); for (const m of MATS) e.append(new Option(m, m)); e.onchange = () => f(e.value as Mat); l.append(s, e); to.append(l); };
  const where = (): SfxOpt => ({ x: at.x, y: 1.4, z: at.z, force: v.force, armour: v.armour, weight: v.weight, size: v.size, speed: v.speed, a: matA, b: matB });

  button(left, 'Start', async (b) => { await a.start(); b.classList.add('on'); }); button(left, 'suspend', () => a.suspend()); button(left, 'resume', () => a.resume());
  // the map: you stand in the middle and look up the page (north, −Z)
  const map = document.createElement('canvas'), g = map.getContext('2d')!, S = 280, M = 45; map.width = map.height = S; map.style.cssText = 'display:block;width:280px;height:280px;margin:8px 0;border:1px solid #4a3c28;cursor:crosshair'; left.append(map); map.onpointerdown = (e) => { const b = map.getBoundingClientRect(); at.x = ((e.clientX - b.left) / b.width - 0.5) * 2 * M; at.z = ((e.clientY - b.top) / b.height - 0.5) * 2 * M; };
  const pre = document.createElement('pre'); left.append(pre); head(left, 'levels'); for (const b of ['master', 'sfx', 'music', 'voice', 'ambience'] as const) slide(left, b, 1, 0, 1, (x) => a.setVolume(b, x)); slide(left, 'time', 1, 0.05, 1, (x) => a.timeScale(x)); slide(left, 'daze', 0, 0, 1, (x) => a.daze(x));

  head(right, 'music'); const moods = MOODS.map((m) => button(right, m, (b) => { for (const q of moods) q.classList.toggle('on', q === b); a.music(m, v.intensity); })); slide(right, 'intensity', 0.5, 0, 1, (x) => { const m = a.stats?.mood; if (m) a.music(m, x); });
  head(right, 'the blow'); slide(right, 'force', 0.7, 0, 1); slide(right, 'speed', 11, 2, 30); slide(right, 'size', 0.7, 0.1, 2); slide(right, 'armour', 0.6, 0, 1); slide(right, 'weight', 0.8, 0, 1); choose(right, 'a', (m) => (matA = m)); choose(right, 'b', (m) => (matB = m));
  for (const [k, l] of Object.entries(GROUPS)) { head(right, k); for (const s of l.split(' ')) button(right, s, () => a.play(s as Sfx, where())); }
  head(right, 'voices'); for (const c of CRIES) button(right, c, () => a.cry(c, { pitch: v.pitch, rough: v.rough, female, seed: Math.round(v.man) }, where())); button(right, 'woman', (b) => b.classList.toggle('on', (female = !female))); slide(right, 'pitch', 0.4, 0, 1); slide(right, 'rough', 0.4, 0, 1); slide(right, 'man', 1, 0, 100);
  head(right, 'air'); const air: Partial<Ambience> = {}; for (const k of ['wind', 'sea', 'river', 'rain', 'night', 'city', 'camp', 'indoors'] as const) slide(right, k, 0, 0, 1, (x) => { air[k] = x; a.ambience({ [k]: x }); });
  head(right, 'an army where the cross is'); for (const k of ['men', 'fury', 'fear', 'cheer'] as const) slide(right, k, 0, 0, k === 'men' ? 300 : 1); slide(right, 'fire', 0, 0, 1);
  button(right, 'two hundred men fighting round you', (b) => { b.classList.toggle('on', (fight = !fight)); a.music(fight ? 'battle' : 'silence', 0.8); if (!fight) a.ambience({ hosts: [] }); });

  let last = performance.now(), next = 0;
  const brawl = (t: number, dt: number) => {
    for (let i = 0; i < 3; i++) if (r.chance(24 * dt)) { const o: SfxOpt = { x: r.range(-45, 45), y: 1.4, z: -r.range(9, 70), force: r.range(0.3, 1), a: 'bronze', b: r.pick(['bronze', 'hide', 'wood'] as const) }, k = r.weighted([['clang', 5], ['block', 5], ['step', 3], ['stab', 2], ['dent', 2], ['armourfall', 1], ['cry', 3]] as const); if (k === 'cry') a.cry(r.pick(['effort', 'hurt', 'rage', 'death', 'fear'] as const), { pitch: r.next(), rough: r.range(0.2, 0.8), seed: r.int(0, 999) }, o); else a.play(k, k === 'step' ? { ...o, b: 'dirt', armour: 0.7 } : o); }
    if (t > next) { next = t + r.range(0.35, 0.95); const o: SfxOpt = { x: r.range(-0.6, 0.6), y: 1.4, z: -r.range(0.6, 1.4), force: r.range(0.45, 1), a: 'bronze', b: r.pick(['bronze', 'hide'] as const) }, k = r.pick(['clang', 'block', 'block', 'parry', 'cut', 'stab', 'dent'] as const); a.play('swing', { ...o, size: 0.8, speed: r.range(8, 16) }); a.play(k, o); if (k === 'cut' || k === 'stab') a.cry('hurt', { pitch: 0.4, rough: 0.5, seed: 5 }, o); else if (r.chance(0.4)) a.cry('effort', { pitch: 0.35, rough: 0.35, seed: 1 }, { x: 0, y: 1.6, z: 0 }); }
  };
  const loop = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; a.listener(0, 1.7, 0, 0, 0, -1);
    a.ambience({ hosts: fight ? [{ x: 10, z: -45, n: 110, fury: 0.9, fear: 0.1, cheer: 0.1 }, { x: -25, z: -60, n: 110, fury: 0.8, fear: 0.2, cheer: 0 }] : v.men > 0 ? [{ x: at.x, z: at.z, n: v.men, fury: v.fury, fear: v.fear, cheer: v.cheer }] : [], fires: v.fire > 0 ? [{ x: at.x, y: 0.4, z: at.z, k: v.fire }] : [] }); if (fight) brawl(now / 1000, dt); a.update(dt);
    g.fillStyle = '#1d1912'; g.fillRect(0, 0, S, S); g.strokeStyle = '#3a3022'; for (const d of [10, 20, 40]) { g.beginPath(); g.arc(S / 2, S / 2, d / M * S / 2, 0, 7); g.stroke(); } g.fillStyle = '#e9dcc3'; g.beginPath(); g.moveTo(S / 2, S / 2 - 7); g.lineTo(S / 2 + 5, S / 2 + 5); g.lineTo(S / 2 - 5, S / 2 + 5); g.fill(); const X = S / 2 + at.x / M * S / 2, Y = S / 2 + at.z / M * S / 2; g.strokeStyle = '#c8973f'; g.beginPath(); g.moveTo(X - 6, Y); g.lineTo(X + 6, Y); g.moveTo(X, Y - 6); g.lineTo(X, Y + 6); g.stroke();
    const s = a.stats; pre.textContent = s ? `${s.state}  ${a.ready ? 'ready' : 'making sounds'}\nvoices ${s.voices} (peak ${s.peakVoices})  played ${s.played}  stolen ${s.stolen}\nMB ${Object.entries(s.mb).map(([k, x]) => `${k} ${x.toFixed(1)}`).join('  ')}\n${s.mood} ${s.intensity.toFixed(2)}  clips ${s.clips}  late ${s.late}  dropped ${s.dropped}\n${Math.hypot(at.x, at.z).toFixed(0)} m away` : 'silent until Start is pressed'; requestAnimationFrame(loop);
  }; loop();
}
