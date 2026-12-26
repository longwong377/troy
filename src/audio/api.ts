// What the game may ask of the sound. Implemented in src/audio/engine.ts; nothing here makes a noise.
export type Mat = 'bronze' | 'leather' | 'linen' | 'wood' | 'hide' | 'flesh' | 'bone' | 'stone' | 'dirt' | 'sand' | 'water' | 'grass' | 'mud' | 'cloth';
export type Sfx =
  | 'swing' // blade or shaft through air: speed m/s, size metres
  | 'clang' // metal on metal: a, b, force 0..1
  | 'block' // weapon stopped by a shield: b = shield face
  | 'parry' // the bright ring of a perfect parry
  | 'sing' // bronze drawn back at the top of somebody's rhythm: a blow that can't be turned
  | 'cut' | 'stab' | 'chop' // into flesh: force
  | 'glance' // skids off armour: b
  | 'dent' // blunt or stopped blow on armour: b
  | 'bone' | 'sever' | 'gush' | 'gurgle'
  | 'shield_break' | 'shaft_break' | 'helmet_roll'
  | 'kick' | 'punch' | 'bodyfall' | 'armourfall' // armour clattered upon him: weight 0..1
  | 'step' // b = ground, force, armour 0..1
  | 'slide' | 'roll' | 'jump' | 'land' | 'splash'
  | 'bow_draw' | 'bow_loose' | 'arrow_by' | 'arrow_hit' // b = what it hit
  | 'spear_throw' | 'spear_hit' | 'draw_blade' | 'sheathe' | 'pickup' | 'strap' // buckling armour
  | 'whet' | 'hammer' | 'fire_flare' | 'thunder' | 'horn' | 'drum' | 'gate_creak' | 'gate_boom' | 'bell' | 'horse' | 'dog' | 'gull' | 'wings' | 'cicada' | 'owl' | 'coins' | 'pour' | 'door' | 'dice'
  | 'cue_low' | 'cue_high' // a blow on its way, for those who fight by ear
  | 'ui_move' | 'ui_ok' | 'ui_back' | 'ui_page' | 'verse' | 'glory' | 'omen' | 'heartbeat' | 'darkness';
export interface SfxOpt { x?: number; y?: number; z?: number; /** 0..1 */ force?: number; size?: number; speed?: number; a?: Mat; b?: Mat; gain?: number; pitch?: number; armour?: number; weight?: number; seed?: number }
export type Cry = 'effort' | 'hurt' | 'death' | 'choke' | 'rage' | 'taunt' | 'fear' | 'cheer' | 'order' | 'laugh' | 'groan' | 'breath';
export interface Voice { /** 0 deep giant .. 1 high */ pitch: number; rough: number; female?: boolean; seed: number }
/** Continuous background, 0..1 unless noted. */
export interface Ambience { wind: number; sea: number; river: number; rain: number; night: number; city: number; camp: number; /** fires near the listener: loudness-weighted mean direction already solved by the engine */ fires: { x: number; y: number; z: number; k: number }[]; /** the armies as a few blobs of noise */ hosts: { x: number; z: number; /** men */ n: number; /** fighting 0..1 */ fury: number; fear: number; cheer: number }[]; indoors: number }
export type Mood = 'silence' | 'menu' | 'camp' | 'city' | 'eve' | 'march' | 'battle' | 'duel' | 'aristeia' | 'mourning' | 'victory' | 'defeat' | 'sack';
export interface AudioApi {
  /** call from a click; safe to call again */ start(): Promise<void>;
  readonly ready: boolean;
  /** both ears hear the same */ setMono(on: boolean): void; /** somebody is speaking words that matter: everything else stands back */ hush(on: boolean): void;
  setVolume(bus: 'master' | 'sfx' | 'music' | 'voice' | 'ambience', v: number): void;
  listener(x: number, y: number, z: number, fx: number, fy: number, fz: number): void;
  play(k: Sfx, o?: SfxOpt): void;
  cry(k: Cry, v: Voice, o?: SfxOpt): void;
  /** a line of talk, heard as a line of Homer */ say(line: string, v: Voice, o?: SfxOpt): void; quiet(): void;
  ambience(a: Partial<Ambience>): void;
  /** intensity 0..1 follows the fight; the engine crossfades musically */ music(m: Mood, intensity?: number): void;
  /** one of the great ones has come: his tune is played once over whatever is going on */ name(id: string): void; /** the one a duel or a mourning is about, or '' */ about(id: string): void;
  /** slow motion: everything but music drops in pitch and dulls. 1 = normal */ timeScale(k: number): void;
  /** 0..1 muffled hearing after a head blow or near death */ daze(k: number): void;
  /** once per frame */ update(dt: number): void;
  suspend(): void; resume(): void;
}
