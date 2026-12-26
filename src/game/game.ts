// The whole thing held together: loads the world, keeps the clock, and passes each moment through hands, fight, eyes, ears and song.
import { Knacks } from './knacks.ts';
import { eyeTo, ripe, Tricks } from './tricks.ts';
import { TRICK_PAGE, TRICKS } from './lore/tricks.ts';
import { FAMILY, type Family } from './lore/knacks.ts';
import { HELD } from '../combat/arms.ts';
import * as THREE from 'three';
import { clamp, damp, lerp, rnd, Rng, sat, wrapAngle } from '../core/math.ts';
import { parseBody, parseMotion } from '../core/assets.ts';
import { G } from '../render/globals.ts';
import { HOURS } from '../render/sky.ts';
import { Temper } from './temper.ts';
import { QUALITY, View } from '../render/view.ts';
import { BodyGPU } from '../character/bodygpu.ts';
import { Cast } from '../character/cast.ts';
import { type Kit, Stagehand } from '../character/actor.ts';
import { PIECES, Wardrobe } from '../character/gear/wardrobe.ts';
import { emblemAtlas } from '../character/gear/emblems.ts';
import { Solids } from '../world/solids.ts';
import { Phys } from '../physics/phys.ts';
import { DIFFS, War } from '../combat/war.ts';
import { Effects } from '../combat/effects.ts';
import { type Fighter, type Hurt, ST, type Traits } from '../combat/fighter.ts';
import type { Pair } from '../combat/pairs.ts';
import type { AudioApi, Mood, Voice } from '../audio/api.ts';
import { voiceOf } from '../audio/speech.ts';
import { Bank, CLASSES } from '../ai/bank.ts';
import { Crowd } from '../ai/crowd.ts';
import { Army } from '../ai/army.ts';
import { Colours } from '../ai/colours.ts';
import { Brain } from '../ai/brain.ts';
import { Input, LATCHES } from './input.ts';
import { Eye } from './camera.ts';
import { Hand } from './player.ts';
import { Kleos } from './kleos.ts';
import { Painter } from './painter.ts';
import { World } from './world.ts';
import { HEROKIT, muster, musterHero, TROOPS, WORD } from './troops.ts';
import { earned } from './honours.ts';
import { host, trouble, loadSave, loadSettings, type Save, type Settings, storeSave, storeSettings } from './settings.ts';
import type { Hour, Person, Side } from './deeds.ts';
import { fullName, type HeroId, HEROES, heroPerson, makePerson } from './lore/names.ts';
import { TURNS } from './lore/barks.ts';
import { TELLS } from './lore/tells.ts';
import { deathLine, lineFor, obituary } from './lore/poem.ts';
import { SIDE_BY_SIDE } from '../render/fullscreen.ts';
import { Hud } from '../ui/hud.ts';
import { tint } from '../ui/figures.ts';

export type State = 'load' | 'menu' | 'play' | 'pause' | 'photo';
/** One way of spending time at Troy. The game asks it what to do; everything is optional but its name. */
export interface Mode {
  readonly id: string; /** everybody starts level here: what his hands know doesn't count */ level?: boolean; update?(dt: number): void; note?(f: Fighter): string; /** called after the fight has moved */ killed?(f: Fighter, h: Hurt | null, by: Fighter | null): void; /** the player's man is dead: return the next one, or null when there is nobody left */ heir?(): Fighter | null; /** and who else it might be */ others?(but: Fighter): Fighter[]; /** how many are left after this one, in words */ behind?(): string; /** nobody left */ over?(): void; use?(): boolean; prompt?(): string | null; music?(): [Mood, number?]; end?(): void; /** where walking away from it leads, when that is not the front door */ home?: () => void; /** leaving before it is over is losing it: what that comes to */ forfeit?: { text: string; go: () => void }; /** seconds of dark between two lives */ quiet?: number; hurt?(h: Hurt): void; /** no slow time, no captions: other people's business */ idle?: boolean;
}
export type Progress = (label: string, k: number) => void;
const tick = () => new Promise<void>((r) => { const c = new MessageChannel(); let done = false; const go = () => { if (!done) { done = true; r(); } }; c.port1.onmessage = go; requestAnimationFrame(() => setTimeout(() => c.port2.postMessage(0), 0)); setTimeout(go, 120); });

const MERCY = ['I won’t forget this.', 'Tell me your name. I’ll remember it.', 'Why?', 'I’m going! Don’t strike!', 'You could have killed me. Thank you.', 'I have children. The gods bless you.'];
/** What each of them has under his helmet. */
const MANE: Record<string, string> = { achilles: 'hairKouros', patroclus: 'hairCurly', odysseus: 'hairCurly', menelaus: 'hairLong', paris: 'hairKouros', aeneas: 'hairCurly', memnon: 'hairCurly', sarpedon: 'hairLong', penthesilea: 'hairTied' };
/** If the last time ended before there was a picture, the machine was asked for too much: ask for less. What was written down is rubbed out once it has stood for a while. */
const STEPS_DOWN = ['ultra', 'high', 'medium', 'low'] as const;
function steadier(q: keyof typeof QUALITY, chosen: boolean): keyof typeof QUALITY {
  try {
    const at = (l: string | null) => STEPS_DOWN.indexOf(l as 'high'), i = at(q), last = at(localStorage.getItem('kleos.loading')); let cap = chosen ? -1 : at(localStorage.getItem('kleos.cap')); if (i < 0) return q; if (last >= 0) { cap = Math.min(3, Math.max(cap, last + 1)); localStorage.setItem('kleos.cap', STEPS_DOWN[cap]); }
    q = STEPS_DOWN[Math.max(i, cap)]; localStorage.setItem('kleos.loading', String(q));
  } catch { /* it isn't remembered */ } return q;
}
const stood = () => { try { localStorage.removeItem('kleos.loading'); } catch { /* nor this */ } };
export class Game {
  readonly set: Settings = loadSettings(); readonly save: Save = loadSave(); readonly canvas: HTMLCanvasElement; readonly ui: HTMLElement; readonly temper = new Temper(this); view!: View; S!: Stagehand; cast!: Cast; W!: War; fx!: Effects; world!: World; bank!: Bank; crowd!: Crowd; army!: Army; hud: Hud; input: Input; readonly eye = new Eye(); hand!: Hand; snd: AudioApi | null = null; kleos: Kleos | null = null; mode: Mode | null = null; readonly painter = new Painter(this); state: State = 'load'; time = 0; hour: Hour = 'morning';
  /** the way through the streets, on stages that have them */ paths: import('../ai/path.ts').Paths | null = null; /** world clock against the real one */ pace = 1; private slowK = 1; private slowT = 0; private hold = 1; private last = 0; private due = 0; private ema = 16; private dyn = 1; private dynT = 0; private veil: HTMLElement; private elegy: HTMLElement; private falling: { t: number; f: Fighter; next: Fighter | null; /** those who could be next */ many: Fighter[]; asked: boolean; T: number } | null = null; private how = new Map<Fighter, string>(); private frus = new THREE.Frustum(); private pm = new THREE.Matrix4(); private ball = new THREE.Sphere(new THREE.Vector3(), 1.7); vaseK = 0; private vaseWant = 0; onMap: (() => void) | null = null; /** the orders key is spoken for, off the field */ taught = false; onPause: (() => void) | null = null; /** a black curtain is down and things are being carried about behind it: nothing is painted, so that it goes faster */ curtain = false; /** draws more things into the crowd's pass: townsfolk, horses */ colours!: Colours; readonly extras: ((cam: THREE.PerspectiveCamera) => void)[] = []; readonly ticks: ((dt: number) => void)[] = []; readonly heroes: Fighter[] = []; private shoulder = 0; drawnMen = 0; private hintAt = 0; freeCam = false; private fadeTo = 0; private fadeV = 0;
  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) { this.canvas = canvas; this.ui = ui; this.hud = new Hud(ui); this.hud.voiced = (w, l) => this.voiced(w, l); this.veil = document.createElement('div'); this.veil.className = 'veil'; ui.append(this.veil); this.elegy = document.createElement('div'); this.elegy.className = 'elegy'; ui.append(this.elegy); this.input = new Input(canvas); this.input.enabled = false; this.input.onLost = () => { if (this.state === 'play') this.pause(); }; }

  // ---- getting ready
  tier(): keyof typeof QUALITY { const q = this.set.quality; if (q !== 'auto') return q; try { const c = document.createElement('canvas').getContext('webgl2'), e = c?.getExtension('WEBGL_debug_renderer_info'), n = String(c && e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); c?.getExtension('WEBGL_lose_context')?.loseContext(); if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return 'bare'; const touch = matchMedia('(pointer: coarse)').matches; if (touch) return /apple gpu/i.test(n) ? 'medium' : 'low'; if (/\barc\b.*[ab]\d{3}/i.test(n)) return 'high'; if (/apple m\d/i.test(n)) return 'high'; /* handhelds, and whatever shares its memory with the processor */ if (/custom gpu|van ?gogh|sephiroth|aerith|phoenix|rembrandt|intel|uhd|iris|mali|adreno|apple|radeon\(tm\) graphics|radeon (tm )?\d{3}m\b|radeon.* vega (\d|1[01])\b/i.test(n)) return 'medium'; /* cards of their own, from the last eight years or so; anything not known here is not presumed upon */ if (/rtx|gtx 1[06][6-8]\d|gtx 9[78]0|titan|quadro (rtx|p[4-6])|rx ?(5[6-9]00|[67]\d00|9\d{3}|vega|590|580|570)|radeon (vii|pro w)/i.test(n)) return 'high'; return 'medium'; } catch { return 'medium'; } }
  async load(on: Progress, o: { parts?: string; quality?: string; bare?: boolean } = {}) {
    const step = async (l: string, k: number) => { on(l, k); await tick(); }; await step('Loading', 0.01); const q = steadier((o.quality ?? this.tier()) as keyof typeof QUALITY, this.set.quality !== 'auto'); const grab = async (url: string, k0: number, k1: number) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const n = +(r.headers.get('content-length') ?? 0), rd = r.body?.getReader(); if (!rd) return r.arrayBuffer(); const parts: Uint8Array[] = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (n) on('Loading', lerp(k0, k1, Math.min(1, got / n))); } const b = new Uint8Array(got); let p = 0; for (const x of parts) { b.set(x, p); p += x.length; } return b.buffer; };
    const [body, motion] = await Promise.all([grab('assets/body.bin', 0.01, 0.06), grab('assets/motion.bin', 0.01, 0.06)]); await step('Loading light and sky', 0.07); this.view = new View(this.canvas, { ...QUALITY[q] }); this.eye.lens = this.view.post.s; this.eye.softness = this.view.q.tier ? 1 : 0; this.view.q.scale *= this.set.scale; this.guard(); this.fit(); addEventListener('resize', () => this.fit()); this.view.setHour(HOURS.dawn, 1);
    await step('Loading characters', 0.10); const gpu = new BodyGPU(parseBody(body as ArrayBuffer)), clips = parseMotion(motion as ArrayBuffer), sol = new Solids(() => 0); this.cast = new Cast(gpu, this.view.scene, this.view.shadows, emblemAtlas()); const ward = new Wardrobe(gpu); this.S = new Stagehand(this.cast, ward, clips, new Phys(sol));
    this.world = await World.raise(this.view, sol, (l, k) => step(l, 0.12 + k * 0.70), o.parts); this.W = new War(this.S, sol); this.W.water = this.world.depth; this.fx = new Effects(this.view); this.fx.bind(this.W); this.wire(); this.bank = new Bank(); this.cast.setBank(this.bank.tex); this.crowd = new Crowd(this.S, this.bank); this.army = new Army(this.W, this.crowd); this.colours = new Colours(this.army, this.W); { const r = new Rng(77); this.army.onFell = (x, y, z, side) => this.colours.relic(x, y, z, side, r); } this.W.litter.max = 220; await step('Loading weapons and armour', 0.84);
    for (const [i, c] of CLASSES.entries()) { this.bank.take(this.S, c); await step('Loading animations', 0.85 + i * 0.02); }
    this.W.snd = this.snd; this.apply(); this.setHour('dawn'); await step('Nearly ready', 0.95); this.world.land.surf(-300, 0); if (!o.bare) { await this.settled(); await this.compile((k) => on(`Preparing graphics: ${Math.round(k * 100)}%`, 0.95 + 0.05 * k)); } for (const n of Object.keys(PIECES)) this.stock.push(() => { this.S.ward.get(n); }, () => { this.S.cover(n); this.S.shape(n); }, () => { for (let l = 0; l < 3; l++) this.S.ward.light(n, l); }); this.state = 'menu'; this.last = performance.now(); requestAnimationFrame((t) => this.frame(t)); setTimeout(stood, 15000);
  }
  /** Everything that can be made ready before anybody needs it: a little each frame while nobody is fighting. */
  private stock: (() => void)[] = [];
  private prepare(ms: number) { const t = performance.now(); while (this.stock.length && performance.now() - t < ms) { try { this.stock.shift()!(); } catch { /* it will be made when it is worn */ } } }
  /** Until the card has done what it was last asked to: so that it never has a queue, and the rest of the machine can have it in between. */
  private async settled(most = 4000) { const gl = this.view.gl.getContext() as WebGL2RenderingContext, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!s) { await tick(); return; } const t = performance.now(); for (;;) { await tick(); const q = gl.clientWaitSync(s, 0, 0); if (q !== gl.TIMEOUT_EXPIRED || performance.now() - t > most) break; } gl.deleteSync(s); }
  /** Have the graphics card learn every trick now, and not in the middle of a fight: one at a time, against the target that each will really draw into, and each drawn once, very small, because drivers put off the last of the work until then.
   *  All of them at once, and then a frame with everything in it, stopped whole computers. */
  private async compile(on: (k: number) => void) {
    const v = this.view, gl = v.gl, wd = this.S.ward; try { this.cast.warm(wd.get('belt'), wd.light('belt', 1), wd.shells('beard', 1), [this.S.K, this.S.KU, this.S.KB]); } catch (e) { console.warn('nobody to warm up', e); }
    const jobs: { o: THREE.Mesh; s: THREE.Scene; t: THREE.WebGLRenderTarget }[] = [], had = new Set<string>();
    for (const [s, t] of [[v.shadows.casters, v.shadows.target], [v.scene, v.post.main], [v.fx, v.post.fx], [v.blaze, v.post.comp]] as const) s.traverse((o) => { const m = o as THREE.Mesh, l = m.material; if (!l || !(m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine)) return; const key = `${s.id} ${(Array.isArray(l) ? l : [l]).map((q) => q.uuid).join()} ${(m as THREE.InstancedMesh).isInstancedMesh ? 1 : 0} ${(m as THREE.SkinnedMesh).isSkinnedMesh ? 1 : 0}`; if (had.has(key)) return; had.add(key); jobs.push({ o: m, s, t }); });
    gl.initRenderTarget(v.shadows.target); const cam = v.cam.clone(); cam.layers.set(30); const lone = v.post.prime(), n = jobs.length + lone.length, was = gl.getRenderTarget(), par = !!gl.getContext().getExtension('KHR_parallel_shader_compile'); let done = 0;
    /* asked for a few at a time and waited for however long it takes: drawing with one that isn't done stops the browser until it is, and on Windows that can be ten seconds for each */
    const todo: (() => Promise<void>)[] = [...lone.map((f) => async () => { await f(); }), ...jobs.map(({ o, s, t }) => async () => {
      gl.setRenderTarget(t); const p = gl.compileAsync(o, v.cam, s); gl.setRenderTarget(was); await p;
      const shown: THREE.Object3D[] = []; for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) { q.visible = true; shown.push(q); } const mask = o.layers.mask, cull = o.frustumCulled, g = o.geometry as THREE.InstancedBufferGeometry, many = g?.isInstancedBufferGeometry ? g.instanceCount : -1, I = o as THREE.InstancedMesh, c = I.isInstancedMesh ? I.count : -1;
      const from = g.drawRange.start, count = g.drawRange.count; try { g.setDrawRange(from, 3); /* one triangle is enough */ o.layers.set(30); o.frustumCulled = false; if (many >= 0) g.instanceCount = 1; if (c >= 0) I.count = 1; t.viewport.set(0, 0, 8, 8); t.scissor.set(0, 0, 8, 8); t.scissorTest = true; gl.setRenderTarget(t); gl.render(s, cam); } catch (e) { console.warn('not drawn early', e); }
      finally { t.viewport.set(0, 0, t.width, t.height); t.scissor.set(0, 0, t.width, t.height); t.scissorTest = false; g.setDrawRange(from, count); o.layers.mask = mask; o.frustumCulled = cull; if (many >= 0) g.instanceCount = many; if (c >= 0) I.count = c; for (const q of shown) q.visible = false; gl.setRenderTarget(was); }
      await this.settled();
    })];
    await Promise.all(Array.from({ length: par ? SIDE_BY_SIDE : 1 }, async () => { for (let f = todo.shift(); f; f = todo.shift()) { try { await f(); } catch (e) { console.warn('no early shader', e); } on(++done / n); await tick(); } })); gl.setRenderTarget(was);
    v.shadows.invalidate();
  }
  /** Where two hosts have stood and shoved, no grass is left. */
  private wornT = 0;
  private worn(dt: number) { const A = this.army, d = A.def, S = G.uFieldS.value; if (!d) { this.wornT = 0; S.z = 0; return; } const F = A.lanes, on = F.some((l) => l.phase !== 'apart'); this.wornT += on ? dt : 0; let m = 0; for (const l of F) m += l.front / F.length; const [x, z] = A.at(m, 0), f = G.uField.value, k = this.wornT < 0.1 ? 1 : 1 - Math.exp(-dt * 0.12); f.set(f.x + (x - f.x) * k, f.y + (z - f.y) * k, Math.sin(d.yaw), Math.cos(d.yaw)); S.set(9 + Math.min(17, this.wornT * 0.16), d.width / 2 + 5, Math.min(0.92, this.wornT / 62), 0); }
  /** Whatever is still to be made, made now, behind the curtain. */
  async ready() { while (this.stock.length) { this.prepare(this.curtain ? 60 : 24); await new Promise((r) => setTimeout(r, 0)); } }
  fit() { this.size(); const d = window.devicePixelRatio || 1; this.view?.resize(innerWidth, innerHeight, d); }
  /** Take the settings to heart. */
  apply() { const s = this.set, I = this.input; I.binds = s.binds; I.pad = s.pad; I.latch = new Set(LATCHES.filter((a) => s.latch.includes(a))); I.index(); document.documentElement.classList.toggle('apart', s.colours === 'apart'); document.documentElement.classList.toggle('plate', s.plate); tint(s.colours === 'apart'); this.size(); I.sens = s.sens; I.padSens = s.padSens; I.invert = s.invert; I.shaking = s.rumble; I.dead = clamp(s.dead, 0.02, 0.5); I.lefty = s.lefty; this.cap = s.cap; this.eye.base = s.fov; this.eye.shakeK = s.shake; this.eye.calm = s.calm; if (this.hand) this.hand.cues = s.cues; this.eye.trail = s.trail; if (this.fx) this.fx.gore = [0, 0.5, 1][s.gore] ?? 1; if (this.W) { const d = DIFFS[clamp(s.difficulty, 0, DIFFS.length - 1)], w = clamp(s.wits, -1, 1); this.W.diff = { ...d, skill: d.skill + w * 0.3, ward: d.ward * (1 + w * 0.25), floor: d.floor * (1 - w * 0.12), toPlayer: d.toPlayer * clamp(s.harm, 0.25, 2.5) }; } this.hud.captions = s.captions; if (this.snd) this.snd.setMono(s.mono); if (this.snd) for (const b of ['master', 'sfx', 'music', 'voice', 'ambience'] as const) this.snd.setVolume(b, s[b]); storeSettings(s); }
  keep() { if (this.mute) return; this.honour(); const k = storeSave(this.save); if (k !== 'kept' && k !== this.unkept) this.hud.hint(k === 'full' ? 'Storage is full. Your oldest jars will be deleted.' : 'The game couldn\u2019t save. Keep it open, and it will try again.', 9); this.unkept = k; }
  private unkept = 'kept'; cap = 0; /** time has stopped for a question */ still = false;
  /** Anything newly deserved is said, and passed on. */
  honour() { const l = earned(this.save, this.kleos?.rec ?? null); for (const h of l) { this.hud.honour(h.name, h.line); try { host?.honour?.(h.id); } catch { /* it is in the save */ } } if (l.length) storeSave(this.save); return l; }
  private honT = 5; /** hold the moment and walk round it */ photo: (() => void) | null = null;
  /** The writing grows with the window, and with what the player asked for. */
  size() { const w = innerWidth, h = innerHeight; const e = document.documentElement, base = clamp(Math.min(w / 1280, h / 760), w < 700 || h < 520 ? 1 : 0.92, 2.6), text = clamp(this.set.text, 0.8, 1.8); e.style.setProperty('--ui', String(base * text)); e.style.setProperty('--pic', String(base * Math.min(text, 1.2))); /* it is the words that must grow, not the pictures */ e.classList.toggle('large', text > 1.2 && w >= 700); }
  /** From the first click: sound may begin. */
  /** The words on the screen are heard from whoever says them. */
  private voiced(who: string, line: string) {
    const S = this.snd; S?.hush(!!line && !!who); if (!S || !this.set.speech || !line) { S?.quiet(); return; } const name = who.split(',')[0].trim(), p = this.W?.player, you = name === 'You' && p, f = you || this.W?.men.find((q) => q.who.name === name || q.who.name === who); if (!name) return;
    if (f) S.say(line, { ...f.voice, female: f.voice.female || !!f.who.daughter }, f === p && !this.eye.shot ? { gain: 0.8 } : { x: f.x, y: f.y + 1.6, z: f.z }); else S.say(line, voiceOf(name), { gain: 0.75 });
  }
  /** For those who do not hear it: what it was, and from which side. */
  private listen(s: AudioApi) {
    const TOLD: Partial<Record<string, [string, number]>> = { horn: ['A horn', 4], sing: ['A blade that can’t be deflected', 3], drum: ['Drums', 7], bow_loose: ['Bowstrings', 5], thunder: ['Thunder', 6], bell: ['A bell', 6], gate_creak: ['A gate moving', 6], gate_boom: ['A gate shutting', 6], arrow_by: ['An arrow close by', 3], horse: ['A horse', 12], dog: ['A dog', 14], darkness: ['Silence', 9] }, CRY: Partial<Record<string, [string, number]>> = { fear: ['Cries of fear', 7], cheer: ['Cheering', 9], rage: ['A roar', 4], order: ['A shouted order', 8], death: ['A man dying', 6] }, last = new Map<string, number>();
    const say = (w: [string, number] | undefined, o?: { x?: number; z?: number }) => { if (!w || !this.set.sounds || this.state !== 'play') return; const t = performance.now() / 1000; if (t - (last.get(w[0]) ?? -99) < w[1]) return; const p = this.hand?.f; let from = ''; if (p && o?.x !== undefined && o.z !== undefined) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > 90) return; if (d > 2.5) { const a = wrapAngle(Math.atan2(dx, dz) - this.eye.yaw), k = Math.abs(a); from = (k < 0.6 ? ', in front' : k > 2.5 ? ', behind' : a > 0 ? ', to the left' : ', to the right') + (d > 35 ? ', far off' : ''); } } last.set(w[0], t); this.hud.heard(w[0] + from); };
    const play = s.play.bind(s), cry = s.cry.bind(s); s.play = (k, o) => { play(k, o); say(TOLD[k], o); }; s.cry = (k, v, o) => { cry(k, v, o); say(CRY[k], o); };
  }
  async wakeSound() { if (!this.snd) { try { const { Audio } = await import('../audio/engine.ts'); this.snd = new Audio(); if (this.W) this.W.snd = this.snd; this.listen(this.snd); } catch (e) { console.warn('no sound', e); return; } } await this.snd.start(); this.apply(); }

  // ---- hooks of the fight
  private wire() {
    const h = this.W.h; h.shake = (k, x, y, z) => { const p = this.hand?.f; if (!p) return; const d = Math.hypot(x - p.x, z - p.z); if (d > 9) return; const a = wrapAngle(Math.atan2(x - p.x, z - p.z) - this.eye.yaw); this.eye.shake(k * (1 - d / 12), Math.sin(a) * 0.5, -0.2); this.input.rumble(sat(k), 60 + 160 * k); void y; };
    h.slow = (k, secs) => { if (this.W.aside || !this.set.slowmo || !secs || this.mode?.idle) return; this.slowK = Math.min(this.slowT > 0 ? this.slowK : 1, k); this.slowT = Math.max(this.slowT, secs); };
    this.knacks = new Knacks((this.save.hands ??= {}), this.W, (name, depth, got) => { this.hud.honour(`${name}. ${depth}`, got); if (this.kleos) this.kleos.glory += 20; this.snd?.play('glory', { gain: 0.3 }); for (const of of Object.keys(FAMILY) as Family[]) if (!this.save.seen.includes('ripe_' + of) && ripe(this.save.hands!, of)) { this.save.seen.push('ripe_' + of); const l = TRICKS.filter((t) => t.of === of); this.hud.honour(l[0].name, `${TRICK_PAGE.got(l[0].does)} ${TRICK_PAGE.press(this.input.name('block'), this.input.name('swap'), this.input.name('cry'))}`); } }); this.tricks = new Tricks(this.W, () => this.save.hands ?? {}, () => this.save.ways ?? {}); h.shoved = (f, t, kick) => { if (this.counts) this.knacks!.shoved(f, t, kick); };
    h.hit = (H, f) => { if (this.counts) this.knacks!.hit(H, f); this.tricks?.hit(H, f); if (f.player) { const a = Math.atan2(H.by ? H.by.x - f.x : -H.dx, H.by ? H.by.z - f.z : -H.dz) - this.eye.yaw; this.hud.hurt(-a - Math.PI / 2, sat(H.dmg / f.hpMax * 2.2 + 0.2)); this.kleos?.hurt(f, H); this.mode?.hurt?.(H); if (H.by?.sig && TELLS[H.by.sig.id]) { const id = 'tell_' + H.by.sig.id, S = this.save.seen; /* and once more, if it does it to him again */ if (S.includes('rule_' + id) && this.time - this.toldAt > 20) this.teach(id + '_2', TELLS[H.by.sig.id], 8); else if (this.teach(id, TELLS[H.by.sig.id], 8)) this.toldAt = this.time; } } };
    h.paired = () => { this.pairedT = this.W.time + 1.5; }; h.flanked = (by, t) => { if (!by.player) return; if (this.counts) this.knacks!.flanked(by, t); this.kleos?.beat(2); this.hud.beat(); this.teach('flank', 'You dodged his attack and hit him from the side. He can’t block while he’s recovering, so you do more damage.'); };
    h.bit = (by, t) => { if (!by.player) return; this.kleos?.beat(2); this.hud.beat(); this.snd?.play('ui_ok', { gain: 0.16, pitch: 1.5 }); this.teach('bit', 'He fell for your feint, and he can’t block for a moment. Use normal attacks for a while before you try it on him again.'); void t; }; h.read = (by) => { if (by.player) this.teach('read', 'He didn’t fall for it a second time. Use some normal attacks first, and then feint again.'); }; h.sings = (f) => { const p = this.hand?.f; if (f === p) this.teach('sings', 'Five well-timed attacks in a row. Your blows can’t be deflected now. The enemy can only block or dodge them.'); else if (p && f.target === p && f.dist(p) < 5) this.teach('sings_his', `His weapon is ringing: you can’t deflect his next attack. Block early, or dodge it (${this.input.name('dodge')}).`); }; h.blocked = (by, att, perfect) => { this.lot?.blocked(by, att); if (this.counts) this.knacks!.blocked(by, att, perfect); this.tricks?.blocked(by, att); if (by.player && perfect) { this.kleos?.beat(2); this.hud.beat(); } void att; }; h.spoiled = (f) => { if (!f.player) return; this.hud.lost(); this.snd?.play('swing', { gain: 0.35, pitch: 0.55, speed: 6, size: 0.9 }); }; h.spent = (f) => { if (!f.player || this.time - this.gasped < 0.8) return; this.gasped = this.time; this.hud.gasp(); this.snd?.cry('breath', f.voice, { x: f.x, y: f.y + 1.6, z: f.z, force: 1 }); this.teach('breath', 'You’re out of stamina. Step back for a moment and it will recover.'); }; h.beat = (f) => { if (!f.player) return; this.kleos?.beat(); this.hud.beat(); this.snd?.play('ui_ok', { gain: 0.16, pitch: 1 + 0.06 * f.flow }); };
    this.W.seen = (f) => { this.ball.center.set(f.x, f.y + 0.9, f.z); return this.frus.intersectsSphere(this.ball); }; h.yielded = (f) => { if (this.hand && f.dist(this.hand.f) < 7) this.hud.hint('He has surrendered. Walk away to spare him.', 5); }; h.letGo = (f) => { this.lot?.letGo(f); this.kleos?.deed('spared', { who: f.who }); this.hud.say(f.who.name, MERCY[Math.floor(Math.random() * MERCY.length)]); }; h.finishing = (p: Pair) => { if (p.f.player || p.t.player) { this.eye.crowd = this.W.men; this.eye.pair = p; } if (p.f.player) this.how.set(p.t, p.s.deed); }; h.killed = (f, H, by) => this.killed(f, H, by); h.cried = (f) => { if (f.gift === 'agamemnon') for (const b of this.army.bands) if (b.state !== 'gone' && Math.abs(b.lane - this.army.laneAt(f.x, f.z)) < 1.5) b.morale = clamp(b.morale + (b.side === f.side ? 0.3 : -0.18), 0, 1.15); }; h.spared = (f) => { if (f.player) this.hud.verse('That blow should have killed you. A god has saved you.', true); }; h.mended = (f) => { if (f.player) this.hud.hint('Wound bandaged.', 3); };
    h.turned = (f) => { const p = this.hand?.f; if (!p || f.dist(p) > 16) return; const l = f.hero ? TURNS[f.hero] : null; if (l) this.hud.say(f.who.name, f.ring ? l[f.phase - 1] ?? l[1] : this.army.rng.pick(l), 3.4); if (f.target === p && f.side !== p.side) { h.slow?.(0.35, 0.5); this.snd?.play('omen', { gain: 0.35 }); if (f.ring) this.teach('changes', `He’s changing weapons. Bandage your wounds (${this.input.name('heal')}), or attack him now, before he’s ready.`); } };
    h.undone = (f, by, id) => { if (!by.player || id === 'breath') return; this.kleos?.beat(2); this.hud.beat(); this.snd?.play('ui_ok', { gain: 0.16, pitch: 1.5 }); this.teach('undone', 'You found the counter to his special attack, and he’s open for a moment. Every hero has two or three of these attacks, and each one has a counter.'); };
    h.broke = (f, what) => { if (f.player) { const n = what === 'shield' ? 'Your shield is broken.' : what === 'weapon' ? 'You’ve dropped your weapon.' : what === 'guard' ? '' : `Your ${/corinth|open|conical|kegel|tusk|phryg|felt/.test(what) ? 'helmet' : /greave/.test(what) ? 'greave' : 'armour'} is broken.`; if (n) this.hud.hint(n, 4); } };
  }
  private gasped = -9;
  /** Told once in a life, on the day that it first matters. */
  teach(id: string, text: string, secs = 7): boolean { const S = this.save.seen, k = 'rule_' + id; if (!this.set.hints || S.includes(k) || this.W.diff.bare || this.mode?.id === 'lesson' || this.time - this.taughtAt < 9) return false; S.push(k); this.taughtAt = this.time; this.told = { text, secs, t: 0 }; return true; }
  private toldAt = -99; private told: { text: string; secs: number; t: number } | null = null;
  /** Nobody can read with an arm going up in front of him: it waits for the blow to have come. */
  private tellsNow(dt: number) { const q = this.told; if (!q) return; q.t += dt; const p = this.hand?.f, o = p?.target, busy = !!p && !!o && o.alive && o.dist(p) < 4.5 && (o.s === ST.wind || o.s === ST.strike || o.s === ST.leap); if (busy && q.t < 2.5) return; this.told = null; this.hud.hint(q.text, q.secs); }
  private taughtAt = -99; private rules = 0;
  /** The rules that nobody would guess, each said when it first bites. */
  private rule(f: Fighter) {
    const W = this.W, I = this.input, t = f.target; if (W.habit.n >= 3 && f.s === ST.recover) this.teach('habit', 'You keep using the same attack. The enemy expects it, and it does less damage. Strike from another direction.');
    else if (W.time < this.pairedT) this.teach('paired', 'Two enemies are attacking together. Block the one who shouted first, then turn to the other.');
    else if (f.riposte > 0.6 && f.s === ST.free) this.teach('riposte', 'You deflected his attack. Strike now: your next blow is twice as fast.');
    else if (f.s === ST.wind && t && t.ward && t.tr.skill > 0.5 && t.fooled <= 0 && f.dist(t) < 2.6) this.teach('feint', `He’s blocking the side you’re aiming at. Switch to another direction now, or cancel with ${I.name('block')} and strike the open side.`);
    else if (f.s === ST.wind && f.blow.power > 0.5) this.teach('held', `The longer you hold an attack, the harder it hits. Cancel it with ${I.name('block')} or ${I.name('dodge')}.`);
    else if (f.s === ST.dodge && t && t.s === ST.recover && f.dist(t) < 3) this.teach('slip', 'He missed. Strike now: an attack straight after a dodge is faster.');
    else if (f.s === ST.reel && f.t > f.T * 0.4) this.teach('reel', `You’re staggered. You can recover early with ${I.name('block')} or ${I.name('dodge')}. It costs stamina.`);
    else if (t && f.s === ST.free && f.dist(t) < 4.5 && W.dazzle(t, f) > 0.4) this.teach('sun', 'The sun is in his eyes. He reacts more slowly while you keep it behind you.');
    else if (t && f.s === ST.free && f.dist(t) < 4.5 && W.dazzle(f, t) > 0.5) this.teach('sun_mine', 'The sun is in your eyes, which makes his attacks harder to see. Move around him until it’s behind you.');
    else if (f.a.wdef.guard === 'bow' && f.draw > 0.6 && Math.hypot(W.air.wx, W.air.wz) > 5) this.teach('wind', 'The wind is strong and will push your arrows sideways. Aim a little into it. Smoke and grass show its direction.');
    else if (W.air.wet > 0.5 && f.s === ST.free && t && f.dist(t) < 3) this.teach('mud', `The ground is wet and slippery. Kicks (${I.name('kick')}) push enemies further.`);
    else if (f.i.sprint && t && f.dist(t) < 6 && f.dist(t) > 3 && f.s === ST.free) this.teach('leap', `While running, press ${I.name('dodge')} to leap at him. A leap attack can break his block.`);
    else if (t?.gift === 'ajax' && t.ward) { if (f.stopped && f.s === ST.recover && this.rules !== f.swings) { this.rules = f.swings; this.walls++; } if (this.walls >= 3 && this.time - this.ajaxAt > 25) { this.ajaxAt = this.time; this.hud.hint(`You can’t break through Ajax’s shield. Deflect or dodge his attack, then kick him (${I.name('kick')}) before he recovers.`, 8); } }
  }
  private knacks: Knacks | null = null; tricks: Tricks | null = null; private get counts() { return !!this.mode && !this.mode.level && !this.mode.idle && this.state === 'play'; }
  private pairedT = -9; private walls = 0; private ajaxAt = -99;
  private leaping = false; private countering = 0;
  private killed(f: Fighter, H: Hurt | null, by: Fighter | null) {
    this.army.killed(f, H, by); if (this.counts) this.knacks!.killed(f, H, by); this.lot?.dead(f, by); const how = this.how.get(f) ?? null; this.how.delete(f); this.save.kills += by?.player ? 1 : 0;
    if (by?.player && this.kleos && f.side !== by.side) {
      const alone = this.W.men.filter((m) => m.side !== by.side && m.up && m.dist(by) < 5).length >= 3 && !this.W.men.some((m) => m.side === by.side && m !== by && m.dist(by) < 6), before = this.kleos.rec.deeds.length, d = this.kleos.kill(by, f, H, how, { leap: this.leaping || by.s === ST.leap, riposte: this.countering > 0, thrown: !!H && H.weapon !== 'arrow' && !how && by.a.wdef.id !== H.weapon && !!WORD[H.weapon] && by.dist(f) > 3, alone }); void before; if (!this.mode?.idle) this.painter.see(by, f, d);
      if (d.kind !== 'kill' || f.hero || this.kleos.rng.chance(0.4)) { const r = this.kleos.rng; this.hud.verse(d.kind === 'kill' && r.chance(0.6) ? obituary(f.who, r) : lineFor(d, f.who, r, true), !!f.hero || (d.kind !== 'kill' && d.kind !== 'shot')); } if (f.hero) { this.snd?.play('glory', { gain: 0.8 }); h_slow(this, 0.2, 1.1); }
    }
    this.mode?.killed?.(f, H, by); if (f.player) this.down(f, H, by);
  }

  // ---- lives
  /** Dress and stand up a man of the ranks, or one of the great. */
  man(id: string, side: number, x: number, z: number, yaw: number, o: { person?: Person; rank?: number; arms?: string; alt?: boolean; brain?: boolean; kit?: Partial<Kit>; traits?: Partial<Traits>; voice?: Partial<Voice> } = {}): Fighter {
    const hero = id in HEROKIT, m = hero ? musterHero(id as HeroId, o.alt) : muster(TROOPS[id], this.army.rng, o.rank ?? 1, o.arms), who = o.person ?? (hero ? heroPerson(id as HeroId) : this.army.person(side, id, m.kit.weapon ?? undefined)), f = this.W.add({ ...m.kit, ...o.kit }, side, who, { ...m.traits, ...o.traits }, { ...m.voice, ...o.voice }, x, z, yaw); if (!f) throw new Error('no room for another man'); f.missiles = m.missiles; f.linen = hero ? 3 : m.linen; if (hero) { f.hero = id; f.a.mane = MANE[id] ?? 'hairWarrior'; this.heroes.push(f); if (id === 'memnon') this.dawnson(); } f.gift = id; if (o.brain !== false) new Brain(f); return f;
  }
  /** Step into a man's skin. */
  become(f: Fighter, o: { kleos?: boolean; snap?: boolean; yaw?: number } = {}) {
    if (!this.hand) this.hand = new Hand(f, this.input, this.eye, this.W); else this.hand.into(f); this.hand.cues = this.set.cues; if (f.brain) { f.brain = null; } f.gift ||= f.hero ?? this.army.men.get(f)?.b.troop ?? ''; f.i.clear(); f.i.block = f.i.hold = f.i.aim = f.i.crouch = false; f.linen = Math.max(f.linen, 2); if (!f.hero && !f.a.worn.some((n) => PIECES[n]?.slot === 'cloak')) { f.a.worn.push('favour'); f.a.look.dyeB = f.side ? [0.045, 0.105, 0.34] : [0.50, 0.035, 0.025]; f.a.dress(); } const T = this.W.diff; f.hpMax = T.life * f.tr.tough; f.hp = f.hpMax; if (o.snap !== false) this.eye.reset(f, o.yaw ?? f.yaw); if (o.kleos !== false && this.kleos && this.kleos.you !== f.who) this.kleos.next(f.who); this.name(f);
  }
  name(f: Fighter) { const p = f.who; this.hud.setYou(p.name, p.hero ? HEROES[f.hero as HeroId]?.adj ?? p.people : p.parent ? `${p.daughter ? 'daughter' : 'son'} of ${p.parent}${p.town ? `, of ${p.town}` : ''}` : p.people ?? ''); }
  private down(f: Fighter, H: Hurt | null, by: Fighter | null) {
    this.save.deaths++; this.kleos?.fall(by?.who, H); if (by && by !== f) by.mark ||= -1; h_slow(this, 0.25, 1.4); this.snd?.play('darkness', { gain: 1 }); this.input.rumble(1, 500); const line = deathLine(this.kleos?.rng ?? rngOf(), f.who, this.kleos?.rec.deeds.at(-1)); this.elegy.replaceChildren(); const p = document.createElement('p'); p.textContent = line; const s = document.createElement('small'); s.textContent = by ? `${fullName(f.who)}, killed by ${fullName(by.who)}` : fullName(f.who); this.elegy.append(p, s); setTimeout(() => { if (this.falling) this.elegy.classList.add('on'); }, 900); this.falling = { t: 0, f, next: null, many: [], asked: false, T: this.mode?.quiet ?? 5.2 }; this.hud.show(false); this.hud.clear(); this.mode && (this.vaseWant = 0);
  }
  /** Fallen: the eye lifts, the dark comes, and there is another man. */
  private passing(dt: number) {
    const q = this.falling!; q.t += dt; this.eye.rise = Math.min(1.6, this.eye.rise + dt * 0.55); const k = sat((q.t - 1.2) / 2.0); this.view.post.s.dim = k * 0.92; if (q.t > 2.6 && !q.asked) { q.asked = true; q.next = this.mode?.heir?.() ?? null; q.many = q.next ? [q.next, ...(this.mode?.others?.(q.next) ?? [])] : []; if (q.many.length > 1) { q.T += 4; this.choosing(q.many, 0); } } if (q.many.length > 1) { const step = (this.input.hit('right') ? 1 : 0) - (this.input.hit('left') ? 1 : 0); q.many = q.many.filter((f) => f.alive && !f.gone && f.up); for (const f of q.many) { f.safe = Math.max(f.safe, 0.4); } if (step && q.many.length > 1) { const i = (q.many.indexOf(q.next!) + step + q.many.length) % q.many.length; if (q.next) q.next.keep = false; q.next = q.many[i]; q.T = Math.max(q.T, q.t + 4); this.choosing(q.many, i); this.snd?.play('strap', { gain: 0.35 }); } }
    if (q.next) { if (q.next.alive && !q.next.gone) { q.next.keep = true; q.next.safe = Math.max(q.next.safe, 0.4); q.next.hp = Math.max(q.next.hp, q.next.hpMax * 0.6); q.next.bleed = 0; } else q.next = this.mode?.heir?.() ?? null; }
    const skip = q.t > 2.8 && (this.input.hit('attack') || this.input.hit('use') || this.input.hit('dodge')); if (q.t > q.T || skip) { this.falling = null; this.elegy.classList.remove('on'); const n = q.next; if (n && n.alive && !n.gone) { n.keep = false; this.view.post.s.dim = 0; this.eye.rise = 0; this.become(n); this.hud.show(true); this.hud.title(n.who.name, n.who.hero ? '' : `${n.who.daughter ? 'daughter' : 'son'} of ${n.who.parent}, of ${n.who.town}. ${this.mode?.behind?.() ?? 'You take his place.'}`, 3.6); this.snd?.play('strap', { gain: 0.6 }); } else { this.view.post.s.dim = 0.92; this.mode?.over?.(); } }
  }
  private choosing(l: Fighter[], i: number) { this.elegy.querySelector('.next')?.remove(); const d = document.createElement('div'); d.className = 'next'; d.setAttribute('role', 'status'); l.forEach((f, k) => { const e = document.createElement('span'), t = document.createElement('b'), n = document.createElement('small'); if (k === i) e.className = 'on'; t.textContent = f.who.name; n.textContent = `${this.mode?.note?.(f) || `${f.who.people}, ${f.who.weapon}`}${f.hp < f.hpMax * 0.75 ? ', hurt' : ''}`; e.append(t, n); d.append(e); }); const h = document.createElement('small'); h.textContent = `${this.input.name('left')} and ${this.input.name('right')}: choose who takes his place. ${this.input.name('attack')}: confirm.`; d.append(h); this.elegy.append(d); }
  get dying() { return !!this.falling; }

  // ---- state
  begin(m: Mode | null, kleos: Kleos | null = null) { this.mode?.end?.(); this.mode = m; this.kleos = kleos; if (kleos) { kleos.rec.difficulty = this.W.diff.id; } this.falling = null; this.elegy.classList.remove('on'); this.view.post.s.dim = 0; this.view.post.s.hurt = 0; this.eye.rise = 0; this.eye.shot = null; this.slowT = 0; this.W.truce = false; this.view.post.s.aperture = 0; this.vaseWant = 0; this.painter.clear(); this.hud.clear(); this.named.clear(); this.grief = ''; this.nameT = this.time + 3; }
  play() { this.still = false; this.state = 'play'; this.input.enabled = true; this.hud.show(true); this.canvas.focus?.({ preventScroll: true }); if (this.input.device === 'touch' || matchMedia('(pointer: coarse)').matches) { this.input.touch.show(true); } else this.input.lock(); this.snd?.resume(); }
  pause(show = this.onPause) { if (this.state !== 'play') return; this.state = 'pause'; this.input.enabled = false; this.input.touch.show(false); this.input.unlock(); this.snd?.suspend(); this.hud.root.classList.add('held'); show?.(); }
  /** Sweep the stage. */
  private farT = 0;
  /** The song goes no further than this. In a battle it is the field and a little over; first he is told, then his feet turn round. */
  /** how far along the shore there is anything to see */ reach = 370; /** out at sea, where there's no edge */ adrift = false;
  private limit(dt: number) {
    const p = this.hand.f, d = this.army.def; if (!p.alive || this.adrift) return; let nx = 0, nz = 0, o = Math.max(p.x - 720, -446 - p.x, Math.abs(p.z) - this.reach); if (o === p.x - 720) nx = 1; else if (o === -446 - p.x) nx = -1; else nz = Math.sign(p.z);
    if (d) { const [cx, cz] = [d.x, d.z], w = (d.lanes * d.width + (d.lanes - 1) * d.gap) / 2 + 80, q = Math.hypot(p.x - cx, p.z - cz) - Math.max(w, 190); if (q > o) { o = q; const h = Math.hypot(p.x - cx, p.z - cz) || 1; nx = (p.x - cx) / h; nz = (p.z - cz) / h; } }
    this.farT -= dt; if (o < -14) return; if (this.farT <= 0) { this.farT = 9; this.hud.verse(d ? 'You’re leaving the battle. Turn back.' : 'You can’t go any further this way.', true); }
    if (o > 0) { p.x -= nx * o; p.z -= nz * o; const v = p.vx * nx + p.vz * nz; if (v > 0) { p.vx -= nx * v; p.vz -= nz * v; } }
  }
  /** what has been spun for him, when there is anything */ lot: { letGo(f: Fighter): void; dead(f: Fighter, by: Fighter | null): void; blocked(by: Fighter, att: Fighter): void } | null = null;
  clear() { this.reach = 370; this.adrift = false; this.W.frail = 1; this.W.quarter = true; this.W.feud = false; this.army.endless = false; this.world.raze('strewn'); this.army.clear(); for (const f of [...this.W.men, ...this.W.fallen]) this.W.remove(f); this.W.player = null; this.W.litter.clear(); this.W.missiles.clear(); this.W.pairs.list.length = 0; this.fx.clear(); this.fx.marks.clear(this.view.gl); this.heroes.length = 0; this.how.clear(); this.W.h.finished = undefined; this.W.feud = false; this.W.luck = null; this.W.ford = false; this.W.hide = 99; this.lot = null; this.hud.weighs = this.hud.blank = false; this.army.old = 0; this.W.nav = null; this.paths = null; this.world.flood = 0; this.eye.pair = null; this.ticks.length = 0; }
  /** `turning`: the weather will change as the day goes on. */
  /** The hour has struck, with everybody where he is: lamps, fires, eyes. */
  strike(h: Hour) { this.hour = h; this.world.setHour(h, this.fx); this.W.light = h === 'night' ? 0.35 : h === 'dusk' || h === 'dawn' ? 0.7 : h === 'storm' ? 0.6 : 1; }
  setHour(h: Hour, seed = 1, turning = false) { this.hour = h; this.dawnson(); const a = this.temper.begin(h, seed, turning); this.view.setHour(a, seed); this.world.setHour(h, this.fx); this.world.air(a, this.fx, 0, true); this.world.smoke(this.fx, seed, null); this.W.light = h === 'night' ? 0.35 : h === 'dusk' || h === 'dawn' ? 0.7 : h === 'storm' ? 0.6 : 1; }
  /** Memnon is his mother's son: she is the dawn, and she looks after him at both ends of the day. */
  private dawnson() { const k = this.hour === 'dawn' || this.hour === 'gold' || this.hour === 'dusk'; for (const f of this.heroes) if (f.hero === 'memnon') { const t = musterHero('memnon').traits; f.tr.speed = t.speed * (k ? 1.12 : 1); f.tr.wind = t.wind * (k ? 1.8 : 1); } }
  fade(to: number, secs = 0.8) { this.fadeTo = to; this.fadeV = secs > 0 ? 1 / secs : 1e9; return new Promise<void>((r) => setTimeout(r, secs * 1000 + 40)); }
  /** The black-figure world: 0 away, 1 everything. */
  vase(k: number, now = false) { this.vaseWant = k; if (now) this.vaseK = k; }

  // ---- things that end the picture but must not end the game
  /** Set once the picture cannot go on: nothing more is drawn or written until the page is opened again. */ halted = false; private bad = 0;
  /** Stop, say why in words, and offer the one thing that mends it. */
  halt(title: string, text: string, button: string, take = false) {
    if (this.halted) return; this.halted = true; this.input.enabled = false; this.input.unlock(); this.input.touch.show(false); try { this.snd?.suspend(); } catch { /* silent already */ }
    const w = document.createElement('div'); w.className = 'halt'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-label', title); const h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button'); h.textContent = title; p.textContent = text; b.textContent = button; b.id = 'halt-go'; b.type = 'button'; const go = () => { if (take) try { sessionStorage.setItem('kleos.take', '1'); } catch { /* asked again, then */ } location.reload(); }; b.addEventListener('click', go); w.append(h, p, b); document.body.append(w); b.focus();
    const pad = () => { try { for (const q of navigator.getGamepads?.() ?? []) if (q?.buttons[0]?.pressed || q?.buttons[9]?.pressed) { go(); return; } } catch { /* none */ } requestAnimationFrame(pad); }; setTimeout(pad, 900);
  }
  /** The card can drop everything it was given (a new driver, a laptop waking up); and two windows must not write one save. */
  private guard() {
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.snd?.suspend(); else if (!this.halted && this.state !== 'pause') this.snd?.resume(); });
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); trouble('the graphics card dropped the game', 'picture'); this.keep(); this.halt('Graphics error', 'The graphics card stopped responding. This can happen after a driver update, or when the computer wakes from sleep. Your progress is saved up to the start of this battle.', 'Reload the game'); });
    try {
      const c = new BroadcastChannel('kleos'); let take = false; try { take = sessionStorage.getItem('kleos.take') === '1'; sessionStorage.removeItem('kleos.take'); } catch { /* it asks politely */ } const t0 = performance.now();
      c.onmessage = (e) => {
        if (this.halted) return; if (e.data === 'busy') { if (performance.now() - t0 < 2500 && !take) { this.mute = true; this.halt('The game is already open', 'The game is running in another window. Only one window can save at a time.', 'Play here instead', true); } return; }
        if (e.data !== 'mine' && (e.data !== 'here' || (this.kleos && !this.mode?.idle && (this.state === 'play' || this.state === 'pause')))) { if (e.data === 'here') c.postMessage('busy'); return; } this.keep(); this.mute = true; this.halt('Opened in another window', 'The game was opened in another window. Only one window can save at a time.', 'Play here instead', true);
      }; c.postMessage(take ? 'mine' : 'here'); setTimeout(() => { if (!this.halted) Object.assign(this.save, loadSave()); }, 400); /* the other window has written down what it had by now */
    } catch { /* one window is all there is */ }
  }
  /** another window has the book */ private mute = false;

  // ---- one frame
  private frame(t: number) {
    requestAnimationFrame((n) => this.frame(n)); if (this.cap) { const T = 1000 / this.cap; if (t < this.due - 1) return; /* not yet due; and what was late or early is made up for, so that sixty is sixty on any screen */ this.due = Math.max(this.due + T, t - T); } const real = clamp((t - this.last) / 1000, 0.0005, 0.25); this.last = t; if (document.hidden || this.halted) return; this.ema += (real * 1000 - this.ema) * 0.06; const dt = Math.min(real, 0.05); try { this.step(dt, !this.curtain); this.bad = 0; } catch (e) { if (this.bad < 3) console.error(e); trouble(e, 'frame'); if (++this.bad > 90) { this.keep(); this.halt('Something went wrong', 'The game has stopped because of a repeated error. Your progress is saved up to the start of this battle. The error is recorded in Settings, under Controls.', 'Reload the game'); } } if (!this.curtain) this.tune(dt);
  }
  /** Sharpness gives way before smoothness does. */
  private fell: [number, number] | null = null; private pace0 = 0; private paceT = 0;
  private tune(dt: number) { this.dynT += dt; if (!this.set.dynamic || this.dynT < 0.7 || this.state === 'load') return; this.dynT = 0; const goal = Math.max(1000 / 58, this.cap ? 1000 / this.cap : 0, this.pace0); /* a screen that shows forty a second, or a limit the player chose, is not a slow machine */
    if (this.ema > goal * 1.18) { if (!this.fell) this.fell = [this.dyn, this.ema]; this.dyn = Math.max(0.5, this.dyn - 0.08); if (this.fell[0] - this.dyn > 0.2 && this.ema > this.fell[1] * 0.93) { /* a softer picture bought nothing: whatever holds it back, it is not that */ this.pace0 = this.ema; this.dyn = this.fell[0]; this.fell = null; this.paceT = 25; } } else this.fell = null; if (this.pace0 && (this.paceT -= 0.7) < 0) this.pace0 = 0; if (this.ema > goal * 1.18) { /* done above */ } else if (this.ema < goal * 1.02 && this.dyn < 1) this.dyn = Math.min(1, this.dyn + 0.05); this.view.setDyn(this.dyn);
  }
  /** Everything, once. Also called by the tests with a clock of their own. */
  step(dt: number, draw = true) {
    if (this.stock.length && this.state === 'menu') this.prepare(9); this.time += dt; this.input.poll(dt); const play = this.state === 'play', I = this.input, p = this.hand?.f; if (play && I.hit('pause')) { this.pause(); } else if (play && this.onMap && !this.dying && (I.hit('map') || (!this.army.def && !this.taught && I.hit('orders')))) { this.pause(this.onMap); } else if (play && I.hit('photo') && !this.dying) { this.photo?.(); }
    let g = 0; if (play || (this.state === 'menu' && this.mode)) {
      this.slowT -= dt; const want = this.slowT > 0 ? this.slowK : 1; this.hold += (want - this.hold) * damp(want < this.hold ? 30 : 7, dt); const blaze = this.kleos && this.kleos.blaze > 0 ? 0.62 : 1; this.pace += (blaze - this.pace) * damp(5, dt); g = dt * this.hold * this.pace; if (p && p.alive) { p.haste = blaze < 1 ? 1.42 : 1; p.might = blaze < 1 ? 1.5 : 1; }
      if (this.still && !play) g = dt * 0.02;
      if (play && this.hand && !this.falling) { this.context(dt); this.hand.trick = this.counts && this.tricks ? (s) => this.tricks!.ask(s, this.hand.f) : null; this.hand.update(dt); if (this.tricks) { this.tricks.update(g, this.hand.f); if (this.tricks.look !== null) this.eye.yaw = eyeTo(this.eye.yaw, this.tricks.look, dt); } this.limit(dt); } if (this.falling) this.passing(dt);
      const n = Math.max(1, Math.ceil(g / 0.021)), h = g / n; for (let i = 0; i < n; i++) { this.leaping = !!p && p.s === ST.leap; this.countering = p && p.riposte > 0 ? 0.5 : Math.max(0, this.countering - h); this.W.update(h); G.uTime.value += h; } for (const f of this.W.fallen) if (f.mark > 0 && !f.hero && this.W.time - f.diedT > 26 && this.W.fallen.length > 42 && f.a.doll?.asleep && p && f.dist(p) > 13 && !f.a.look.wounds.length) { this.crowd.inter(f); this.W.remove(f); break; }
      this.W.host = !!this.army.def; this.army.update(g); this.colours.update(g); this.worn(g); this.crowd.update(g, this.floor, () => false); for (const q of this.ticks) q(g); this.kleos?.update(g); if ((this.honT -= g) < 0) { this.honT = 2.5; if (this.kleos && !this.mode?.idle) this.honour(); } this.mode?.update?.(g); this.fx.field = !!this.army.def; if (this.army.def) this.fx.roll(g, this.crowd, this.W.men); this.fx.update(g, this.view.gl);
    } else G.uTime.value += this.state === 'pause' ? 0 : dt;
    if (!this.freeCam) this.eye.update(dt, this.hand?.f ?? null, { x: play ? I.lookX : 0, y: play ? I.lookY : 0 }, this.W.sol, this.view.cam); const c = this.view.cam.position, f = this.hand?.f; if (f && !this.freeCam && !this.eye.shot) this.view.focus.set(f.x, f.y + 1, f.z); else { this.view.cam.getWorldDirection(DIR); this.view.focus.set(c.x + DIR.x * 7, c.y + DIR.y * 4, c.z + DIR.z * 7); }
    this.tellsNow(dt); this.hud.paired(!!this.eye.pair && !this.eye.pair.over); this.hud.heed(play && !!f && f.alive && this.W.men.some((m) => m.side !== f.side && m.up && m.dist(f) < 7), dt); if (this.state !== 'pause') this.temper.update(dt); this.world.update(this.state === 'pause' ? 0 : dt, this.view.focus); this.look(dt); if (draw) { this.draw(this.state === 'pause' ? 0 : g); this.view.render(this.state === 'pause' ? 0 : Math.max(g, dt * 0.5), this.state === 'pause' ? 0 : dt); if (g > 0) this.painter.update(dt); } this.hear(dt); if (f && this.state !== 'menu') this.hud.update(dt, { W: this.W, hand: this.hand, kleos: this.kleos, I, army: this.army, cam: this.view.cam, marks: this.set.marks, time: this.time, tricks: this.counts ? this.tricks : null }); I.done(dt);
  }
  private floor = (x: number, z: number, y: number) => this.W.sol.floor(x, z, y);
  /** What the light does to a man who is hurt, dazed, or on fire with glory. */
  private look(dt: number) {
    const s = this.view.post.s, f = this.hand?.f; s.blur = this.view.q.tier ? this.set.blur : 0; this.vaseK += clamp(this.vaseWant - this.vaseK, -dt * 1.1, dt * 0.9); const blaze = this.kleos ? sat(this.kleos.blaze) * 0.0 : 0; s.vase = Math.max(this.vaseK, blaze); const hp = f ? sat(f.hp / f.hpMax) : 1, playing = this.state === 'play' || this.state === 'pause'; s.hurt += ((playing && f?.alive ? sat(1 - hp * 2.3) * 0.8 : 0) - s.hurt) * damp(4, dt); s.desat += ((playing && f ? sat(1 - hp * 3) * 0.55 + f.daze * 0.4 : 0) - s.desat) * damp(4, dt); s.ca = f && playing ? Math.min(1, f.daze) * 0.018 : 0; const hot = this.kleos && this.kleos.blaze > 0 ? 1 : 0; s.tint.x += (1 + 0.14 * hot - s.tint.x) * damp(4, dt); s.tint.y += (1 + 0.02 * hot - s.tint.y) * damp(4, dt); s.tint.z += (1 - 0.16 * hot - s.tint.z) * damp(4, dt); s.fade += clamp(this.fadeTo - s.fade, -this.fadeV * dt, this.fadeV * dt); void this.shoulder;
  }
  private draw(dt = 0) {
    const cam = this.view.cam, c = cam.position, C = this.cast, T = this.view.q.tier, he = this.hand?.f, me = he?.gone || !he?.a.pieces.length ? undefined : he; /* he may have been put away with the field he stood on */ cam.updateMatrixWorld(); this.eye.clearing(G.uClear.value); if (me) { this.eye.veil(me, G.uVeil.value); G.uVeilMe.value = me.a.pieces[0].look; } if (!me || this.state === 'menu' || this.freeCam) G.uVeil.value.w = 0; this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.frus.setFromProjectionMatrix(this.pm); C.begin(); this.drawnMen = 0; const near = [4, 5.5, 8, 11][T], mid = [13, 20, 26, 30][T];
    { const D = C.drape, L = this.sewn, far = [7, 10, 14, 18][T]; L.length = 0; for (const l of [this.W.men, this.W.fallen]) for (const f of l) { const d = f === me ? 0 : Math.hypot(f.x - c.x, f.y + 1 - c.y, f.z - c.z); if (d < far) L.push({ a: f.a, d }); } const w = G.uWind.value; D.wind[0] = w.x; D.wind[1] = w.y; D.wind[2] = w.z; D.wind[3] = w.w; D.most = [3, 6, 9, 12][T]; D.floor ??= (x, z, y) => this.W.sol.floor(x, z, y); D.begin(dt, L); }
    for (const l of [this.W.men, this.W.fallen]) for (const f of l) { const d = Math.hypot(f.x - c.x, f.z - c.z); if ((f === me && this.eye.inside || this.eye.blocks(f, me)) && !this.freeCam) continue; if (d > 240) continue; this.ball.center.set(f.x, f.y + 0.9, f.z); if (d > 22 && !this.frus.intersectsSphere(this.ball)) continue; f.a.draw(f === me || d < near ? 0 : d < mid ? 1 : d < 60 ? 2 : 3, d < near * 0.55 ? 0 : 1); this.drawnMen++; }
    { const n = [4, 6, 8, 10][T], U = G.uNigh.value, F = this.view.focus; NEAR.length = 0; for (const f of this.W.men) { if (f === me && this.eye.inside) continue; const d = (f.x - F.x) ** 2 + (f.z - F.z) ** 2; if (d < 200 && f.s < ST.down) NEAR.push([d, f]); } NEAR.sort((a, b) => a[0] - b[0]); const k = Math.min(n, NEAR.length); for (let i = 0; i < k; i++) { const f = NEAR[i][1]; U[i].set(f.x, f.y, f.z, (f.i.crouch ? 1.2 : 1.76)); } G.uNighN.value = k; }
    G.uBold.value = this.set.bold && this.state !== 'menu' && this.mode?.id !== 'walk' /* nobody there is on a side */ ? (me?.side ?? 0) + 1 : 0; this.crowd.draw(cam, T); { const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, free = this.freeCam || this.state !== 'play'; this.colours.draw(c.x, c.y, c.z, free ? 0 : -e[8] / l, free ? 0 : -e[10] / l); } for (const x of this.extras) x(cam); this.W.litter.draw(c.x, c.y, c.z, T === 0 ? 40 : 80); this.W.missiles.draw(c.x, c.y, c.z, T === 0 ? 90 : 160); C.end();
  }
  private sewn: { a: Fighter['a']; d: number }[] = [];
  private hearT = 0; private hearKey = ''; private named = new Map<string, number>(); private nameT = 0; private grief = '';
  /** Whose tune it is: the other man in a duel, the one who has just come up, the one who has been lost. */
  private names(s: AudioApi) {
    const p = this.hand?.f; if (!p || this.state !== 'play') return; const R = this.army.ring, duel = R && !R.over ? [R.a, R.b].find((f) => f !== p && f.hero) ?? [R.a, R.b].find((f) => f.hero) : null, gone = this.W.fallen.find((f) => f.hero && this.time - 30 < (this.named.get('†' + f.hero) ?? (this.named.set('†' + f.hero, this.time), this.time))); if (gone) this.grief = gone.hero!; s.about(duel?.hero ?? this.grief);
    if (this.time < this.nameT) return; let best: string | null = null, bd = 15; for (const f of this.heroes) { if (!f.hero || !f.up) continue; const last = this.named.get(f.hero) ?? -999, mine = f === p; if (this.time - last < (mine ? 240 : 100)) continue; const d = mine ? (this.kleos && this.kleos.blaze > 0 ? 0 : 99) : f.dist(p); if (d < bd) { bd = d; best = f.hero; } } if (best) { this.named.set(best, this.time); this.nameT = this.time + 22; s.name(best); }
  }
  private hear(dt: number) {
    const s = this.snd; if (!s) return; const c = this.view.cam.position; this.view.cam.getWorldDirection(DIR); s.listener(c.x, c.y, c.z, DIR.x, DIR.y, DIR.z); s.timeScale(this.state === 'play' ? clamp(this.hold * this.pace, 0.15, 1) : 1); s.daze(this.hand?.f && this.state === 'play' ? Math.max(this.hand.f.daze, this.falling ? 1 : 0) : 0); this.hearT -= dt; if (this.hearT <= 0) { this.hearT = 0.2; this.names(s); const a = this.world.sounds(c.x, c.y, c.z); a.hosts = this.army.def ? this.army.hosts() : []; s.ambience(a); const m = this.kleos && this.kleos.blaze > 0 ? (['aristeia', 1] as [Mood, number]) : this.mode?.music?.() ?? this.mood(); const k = m[0] + (m[1] ?? 0).toFixed(1); if (k !== this.hearKey) { this.hearKey = k; s.music(m[0], m[1]); } } s.update(dt);
  }
  private mood(): [Mood, number?] { if (this.state === 'menu') return ['menu']; const p = this.hand?.f; if (!p) return ['silence']; if (this.army.ring && !this.army.ring.over) return ['duel', 0.7]; const n = this.W.men.filter((m) => m.side !== p.side && m.up && m.dist(p) < 12 && m.brain?.aware).length, k = this.army.def ? this.army.fury(p.x, p.z) : 0; if (n || k > 0.2) return ['battle', clamp(0.25 + n * 0.12 + k * 0.4, 0, 1)]; if (this.army.def) return ['march', 0.4]; return [this.world.inCity(p.x, p.z) ? 'city' : p.x < -230 ? 'camp' : 'eve', 0.3]; }

  // ---- the use key: whatever is nearest to hand
  private context(dt: number) {
    const f = this.hand.f, I = this.input, W = this.W, held = W.pairs.of(f); let text = '', act: (() => void) | null = null, key = I.name('use');
    if (held && held.t === f && held.time < held.s.late && !held.dead) { text = 'Break free'; key = I.name('dodge'); if (!held.taught) { held.taught = true; const n = this.save.seen.filter((q) => q === 'held').length; if (n < 3) { this.save.seen.push('held'); h_slow(this, n ? 0.45 : 0.22, n ? 0.5 : 1); this.hud.hint(`He’s grabbed you! Press ${key} to break free before he strikes.`, 4); } } if (I.hit('dodge') || I.hit('attack') || I.hit('use')) { W.pairs.break(held); this.hud.ask('', ''); return; } }
    else if (!f.busy && !this.hand.frozen) {
      const v = this.hand.peace || W.sport ? null : W.pairs.victim(f); if (v) { text = v.t.yielded ? 'Execute him' : v.from === 'back' ? 'Kill him from behind' : 'Finish him'; act = () => { f.i.finish = true; }; }
      else { const own = this.mode?.prompt?.(); if (own) { text = own; act = () => { this.mode?.use?.(); }; } else { const hot = W.men.some((m) => m.side !== f.side && m.up && !m.yielded && m.dist(f) < 3.2 && m.brain?.duty !== 'ring'); const it = hot && f.a.weapon ? null : W.litter.nearest(f.x + Math.sin(f.yaw) * 0.4, f.y, f.z + Math.cos(f.yaw) * 0.4, 1.35, (i) => this.wants(f, i)); if (it) { const base = it.name.split('+')[0]; text = it.kind === 'weapon' ? `Take the ${WORD[base] ?? base}` + (HELD[base] && !this.kleos?.rec.lives[1] ? `. ${HELD[base]}` : '') : it.kind === 'shield' ? 'Take the shield' : /greave/.test(base) ? 'Take the greaves' : /corinth|open|conical|kegel|tusk|phryg|felt/.test(base) ? 'Take the helmet' : 'Take the armour'; act = () => { if (W.pickUp(f, it) && it.kind === 'armour') this.kleos?.deed('stripped', { note: base }); f.a.c.act = 'haul'; f.a.c.actT = 0; }; } } }
    }
    this.hud.ask(text ? key : '', text); if (act && I.hit('use')) act();
    // aristeia: a cry with a full heart
    if (I.hit('cry') && this.kleos?.ready() && !f.busy && !this.hand.peace) this.blaze(); this.advise(dt, f);
  }
  private wants(f: Fighter, i: import('../combat/litter.ts').Item) { const n = i.name.split('+')[0]; if (i.kind === 'weapon') return n !== 'arrow' && n !== f.a.weapon; if (i.kind === 'shield') return (f.a.wdef.hands === 1 || f.a.wdef.guard === 'pole') && (!f.a.shield || f.shieldHp < f.shieldMax * 0.35); return i.hp > 4 && !f.a.worn.includes(n) && !f.a.worn.some((w) => sameSlot(w, n)); }
  /** For a while he is more than himself, and everyone can see it. */
  blaze() { const f = this.hand.f, k = this.kleos!; k.ignite(); this.hand.cryT = 0; this.snd?.play('glory', {}); this.hud.title('Aristeia', '', 2.2); f.st = f.stMax; f.bleed = 0; f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.2); for (const m of this.W.men) if (m.side !== f.side && m.dist(f) < 9) { m.fear = Math.min(1.1, m.fear + 0.25 * (1.2 - m.tr.nerve)); if (m.brain) m.brain.stunned = Math.max(m.brain.stunned, 0.6); } const from = k.blazeT; void from; }
  private advise(dt: number, f: Fighter) { if (this.set.hints && !this.W.diff.bare) this.rule(f); this.hintAt -= dt; if (!this.set.hints || this.hintAt > 0 || this.W.diff.bare) return; const I = this.input; if (this.kleos?.ready()) { this.hud.hint(`Your courage is full. Use your war cry (${I.name('cry')}).`, 5); this.hintAt = 20; } else if (f.bleed > 1.2 && f.linen > 0) { this.hud.hint(`You are bleeding. Step back and hold ${I.name('heal')} to bandage the wound.`, 5); this.hintAt = 25; } else if (f.a.weapon === null && !f.spare && !this.hand.peace && !this.hand.calling) { this.hud.hint('You have no weapon. Pick one up from the ground.', 4); this.hintAt = 18; } }
}
const NEAR: [number, Fighter][] = [];
const DIR = new THREE.Vector3();
const h_slow = (g: Game, k: number, s: number) => g.W.h.slow?.(k, s);
const rngOf = () => rnd;
const HEADS = /corinth|open|conical|kegel|tusk|phryg|felt|fillet/, CHEST = /muscle|scale|lino|panoply|leather|disc/, LEGS = /greave/;
function sameSlot(a: string, b: string) { return (HEADS.test(a) && HEADS.test(b)) || (CHEST.test(a) && CHEST.test(b)) || (LEGS.test(a) && LEGS.test(b)); }
export function dressLine(p: Person) { return p.hero ? p.name : fullName(p); }
export const sideOf = (n: number): Side => (n ? 'trojan' : 'achaean');
void makePerson;
