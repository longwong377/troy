// What a life leaves behind: the record that becomes a poem and a painted jar.
export type Side = 'achaean' | 'trojan';
export interface Person { name: string; /** 'son of …' or 'daughter of …', the parent's name only */ parent: string; daughter?: boolean; town: string; side: Side; /** contingent, e.g. 'Myrmidon', 'Lycian' */ people: string; /** weapon in plain words: 'spear', 'long sword' */ weapon: string; hero?: boolean }
export type Hour = 'dawn' | 'morning' | 'noon' | 'gold' | 'dusk' | 'night' | 'storm';
export type HitPlace = 'head' | 'face' | 'neck' | 'shoulder' | 'chest' | 'belly' | 'groin' | 'arm' | 'hand' | 'thigh' | 'knee' | 'shin' | 'foot' | 'back';
export type DeedKind =
  | 'kill' // struck down `who`
  | 'behead' | 'sever' | 'gut' | 'impale' | 'execute' | 'leap' | 'throw' | 'shot' | 'riposte' | 'disarm' | 'shieldkill' | 'barehands'
  | 'duel_won' | 'spared' | 'champion' | 'aristeia' | 'streak' | 'last_stand' | 'saved' | 'body_won' | 'body_lost' | 'stripped' | 'gate' | 'ship_burned' | 'ship_saved' | 'wall' | 'rout' | 'wounded' | 'omen' | 'gift' | 'funeral' | 'race_won' | 'contest_won' | 'fell'; // 'fell' closes the record: who did it, how
export interface Deed { kind: DeedKind; /** seconds into the fight */ t: number; who?: Person; place?: HitPlace; weapon?: string; where?: string; n?: number; note?: string }
export interface RunRecord {
  mode: 'song' | 'long_war' | 'single_combat' | 'ares' | 'walk'; day: number; hour: Hour; where: string; battle: string;
  /** the lives played, in order; the last one is current */ lives: Person[]; deeds: Deed[]; kills: number; won: boolean | null; seconds: number; difficulty: string; seed: number; /** names of the powers and omens that touched the run */ fates: string[];
}
