// What the player's hands have learned by doing it. It hangs on the hooks that the fight throws off, and changes only what the player does to other people.

import { type Fighter, type Hurt, ST } from '../combat/fighter.ts';
import { WEAPONS } from '../combat/arms.ts';
import type { War } from '../combat/war.ts';
import { DEPTH, type Family, KNACKS } from './lore/knacks.ts';

const BY = new Map(KNACKS.map((k) => [k.id, k]));
/** What a thing is, to the hand that is holding it. */
export function familyOf(id: string): Family { if (/^(axe|sagaris|labrys|falx)$/.test(id)) return 'axe'; if (/^(club|mace|maul|torch)$/.test(id)) return 'weight'; const g = WEAPONS[id]?.guard; return g === 'spear' || g === 'pole' ? 'spear' : g === 'fist' ? 'hands' : g === 'bow' ? 'thrown' : 'blade'; }
export const depth = (n: Record<string, number>, id: string) => { const k = BY.get(id)!, v = n[id] ?? 0; return v >= k.at[2] ? 3 : v >= k.at[1] ? 2 : v >= k.at[0] ? 1 : 0; };
export class Knacks {
  readonly n: Record<string, number>; private W: War; private last: { f: Fighter; at: number; n: number } | null = null; private turned = -9; private two: { swing: number; f: Fighter } | null = null; private side = -9; private told: (name: string, depth: string, got: string) => void;
  constructor(n: Record<string, number>, W: War, told: (name: string, depth: string, got: string) => void) { this.n = n; this.W = W; this.told = told; }
  /** Once more; and how well he knows it. */
  private did(id: string): number { const was = depth(this.n, id); this.n[id] = (this.n[id] ?? 0) + 1; const now = depth(this.n, id); if (now > was) { const k = BY.get(id)!; this.told(k.name, DEPTH[now - 1], now === 1 ? `${k.got} ${k.does}` : k.does); } return now; }
  private more(f: Fighter, H: Hurt, k: number) { const e = H.dmg * k; f.hp = Math.max(this.W.sport ? 1 : f.floor || -99, f.hp - e); H.dmg += e; }
  hit(H: Hurt, f: Fighter) {
    const p = H.by, W = this.W; if (!p?.player || f.side === p.side || f.player) return; const t = W.time, head = /^(head|neck|face|throat|jaw)$/.test(H.place), d = p.dist(f), fam = familyOf(H.weapon), flew = H.weapon === 'arrow' || (p.a.wdef.id !== H.weapon && !!WEAPONS[H.weapon] && d > 2.6); let k = 0;
    if (flew) { const v = Math.hypot(f.vx, f.vz); if (v > 1.6 && (k = this.did('ahead'))) this.more(f, H, 0.12 * k); if (d > 15 && (k = this.did('far'))) this.more(f, H, Math.min(0.5, (d - 12) * 0.012 * k)); return; }
    if (p.s === ST.leap || p.air > 0.05) { if ((k = this.did('drop'))) { this.more(f, H, 0.12 * k); f.bal -= 12 * k; } }
    if (fam === 'blade') {
      if (t - this.turned < 1.3) { this.turned = -9; if ((k = this.did('reply'))) this.more(f, H, 0.12 * k); }
      if (/thigh|shin|foot|knee/.test(H.place) && (k = this.did('hem'))) f.bal -= 11 * k;
      const L = this.last; if (L?.f === f && t - L.at < 2.2) { L.n++; L.at = t; if (L.n === 3) { L.n = 0; if ((k = this.did('third'))) { this.more(f, H, 0.08 * k); f.bleed += 0.8 * k; p.st = Math.min(p.stMax, p.st + 7 * k); } } } else this.last = { f, at: t, n: 1 };
    } else if (fam === 'spear') {
      if (d > p.reach * 0.8 && (k = this.did('arm'))) { const x = (f.x - p.x) / d, z = (f.z - p.z) / d, q = (f.hero ? 0.5 : 1) * k; f.kx += x * 0.8 * q; f.kz += z * 0.8 * q; f.bal -= 5 * k; }
      if (head && (k = this.did('rimward'))) { this.more(f, H, 0.09 * k); f.daze = Math.min(1, f.daze + 0.12 * k); }
      if (d > 0.1 && (f.vx * (p.x - f.x) + f.vz * (p.z - f.z)) / d > 1.7 && (k = this.did('comes'))) this.more(f, H, 0.13 * k);
    } else if (fam === 'axe') {
      const T = this.two; if (T && T.swing === p.swings && T.f !== f) { this.two = null; if ((k = this.did('andback'))) this.more(f, H, 0.18 * k); } else this.two = { swing: p.swings, f };
      if (H.place === 'arm' && (k = this.did('branch'))) f.loose = Math.max(f.loose, 0.4 * k);
    } else if (fam === 'weight') {
      if (head && (k = this.did('bell'))) f.daze = Math.min(1, f.daze + 0.2 * k);
      if (p.blow.power > 0.55 && (k = this.did('crowdy'))) for (const m of W.men) if (m !== f && m.side !== p.side && m.up && !m.held && m.dist(f) < 1.9) { m.bal -= 10 * k; if (!m.hero) m.flinch(0.2 + 0.1 * k); }
      if ((f.s === ST.reel || f.s === ST.down) && (k = this.did('peg'))) this.more(f, H, 0.13 * k);
    } else if (fam === 'hands') {
      if ((k = this.did('wrist'))) f.st = Math.max(0, f.st - 6 * k); if (head && (k = this.did('ear'))) f.daze = Math.min(1, f.daze + 0.15 * k); if (f.bal < f.balMax * 0.4 && f.s !== ST.down && (k = this.did('over')) && (!f.hero || k > 2)) f.bal -= 24 * k;
    }
  }
  blocked(by: Fighter, att: Fighter, perfect: boolean) {
    let k = 0; if (by.player) { if (perfect) { this.turned = this.W.time; if ((k = this.did('late'))) { att.bal -= 7 * k; by.st = Math.min(by.stMax, by.st + 3 * k); } } else if (by.a.shield && (k = this.did('rain'))) by.st = Math.min(by.stMax, by.st + 1.3 * k); return; }
    if (att.player && by.a.shield && familyOf(att.a.wdef.id) === 'axe' && (k = this.did('firewood'))) { by.shieldHp -= by.shieldMax * 0.03 * k; if (!by.hero && (att.swings * 7) % 10 < k * 1.5) by.loose = Math.max(by.loose, 0.5); }
  }
  flanked(by: Fighter, t: Fighter) { let k = 0; if (!by.player || this.W.time - this.side < 0.1) return; this.side = this.W.time; if ((k = this.did('gone'))) { t.bal -= 9 * k; t.bleed += 0.5 * k; } }
  /** His boot, or his shield, in somebody. */
  shoved(f: Fighter, t: Fighter, kick: boolean) { if (!f.player || t.side === f.side) return; const k = this.did(kick ? 'kneecap' : 'door'); if (!k) return; if (kick) t.bal -= 7 * k; else { t.daze = Math.min(1, t.daze + 0.08 * k); t.loose = Math.max(t.loose, 0.3 * k); } }
  killed(f: Fighter, H: Hurt | null, by: Fighter | null) { if (!by?.player || !H || f.side === by.side) return; if ((H.weapon === 'arrow' || by.a.wdef.id !== H.weapon) && by.dist(f) > 2.6 && WEAPONS[H.weapon === 'arrow' ? 'bow' : H.weapon]) { const k = this.did('another'); if (k && (this.n.another * 5) % 12 < k * 2) by.missiles++; } }
}
