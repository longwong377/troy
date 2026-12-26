// The things that a man does with his hands once they know enough to be let alone. Two to a family; he carries one.
import type { Family } from './knacks.ts';
export interface Trick { id: string; of: Family; name: string; does: string; /** has to have one of these on him */ needs?: 'shield' }
/** depths, all together, in one family, before it offers him anything */ export const RIPE = 3;
export const TRICKS: readonly Trick[] = [
  { id: 'hemcollar', of: 'blade', name: 'Low and High', does: 'Two quick cuts: the first at his legs, the second at his neck.' },
  { id: 'longstep', of: 'blade', name: 'Lunge', does: 'A lunge across three paces, ending in a thrust that can’t be blocked.' },
  { id: 'reap', of: 'spear', name: 'Leg Sweep', does: 'Sweep the spear low and knock down every enemy in front of you.' },
  { id: 'threes', of: 'spear', name: 'Triple Thrust', does: 'Three fast thrusts in a row.' },
  { id: 'hook', of: 'axe', name: 'Shield Hook', does: 'Hook his shield with the axe and drag him towards you. It damages the shield and can tear it away.' },
  { id: 'wheel', of: 'axe', name: 'Full Circle', does: 'Swing the axe in a full circle and hit every enemy around you.' },
  { id: 'ground', of: 'weight', name: 'Ground Slam', does: 'Slam the weapon into the ground. Enemies close to you stagger or fall.' },
  { id: 'anvil', of: 'weight', name: 'Hammer Blow', does: 'A slow, heavy blow that can’t be blocked. It badly damages his shield.' },
  { id: 'fling', of: 'hands', name: 'Throw', does: 'Grab him and throw him to the ground behind you.' },
  { id: 'mine', of: 'hands', name: 'Disarm', does: 'Strike his wrist and make him drop his weapon. Heroes keep theirs.' },
  { id: 'ram', of: 'shield', name: 'Charge', does: 'Run forward behind your shield and knock down whoever is in the way.', needs: 'shield' },
  { id: 'rim', of: 'shield', name: 'Rim Strike', does: 'Drive the shield rim up under his chin. He is dazed and staggers.', needs: 'shield' },
  { id: 'scythe', of: 'foot', name: 'Low Kick', does: 'Drop low and kick the legs from under every enemy close to you.' },
  { id: 'behind', of: 'foot', name: 'Circle Behind', does: 'Step round behind him before he can turn.' },
  { id: 'sand', of: 'thrown', name: 'Sand in the Eyes', does: 'Throw sand in the faces of enemies in front of you. It blinds them for a moment.' },
  { id: 'stone', of: 'thrown', name: 'Throw a Stone', does: 'Throw a stone at his head, whatever weapon you’re holding.' },
];
export const TRICK_PAGE = { hand: 'Move for this weapon', body: 'Move for any weapon', press: (a: string, b: string, c: string) => `Hold your guard (${a}) and press ${b} for your weapon’s move, or ${c} for your other move. Each costs a lot of breath and needs about twelve seconds before you can use it again.`, ripe: 'Earn three skill levels in this group to unlock a special move.', got: (s: string) => `You’ve unlocked a special move. ${s} You can choose a different one on the Skills page.` } as const;
