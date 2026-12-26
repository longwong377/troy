// The things that a man does with his hands once they know enough to be let alone. Two to a family; he carries one.
import type { Family } from './knacks.ts';
export interface Trick { id: string; of: Family; name: string; does: string; /** has to have one of these on him */ needs?: 'shield' }
/** depths, all together, in one family, before it offers him anything */ export const RIPE = 3;
export const TRICKS: readonly Trick[] = [
  { id: 'hemcollar', of: 'blade', name: 'Hem and Collar', does: 'A cut at the shins, and the next one is at his neck before he’s finished looking down.' },
  { id: 'longstep', of: 'blade', name: 'The Long Step', does: 'You’re over there; then you’re here, and so is the point. It crosses three paces, and it can’t be turned aside.' },
  { id: 'reap', of: 'spear', name: 'Under All of Them', does: 'The shaft goes round at the height of a shin. Whoever’s in front of you sits down.' },
  { id: 'threes', of: 'spear', name: 'Three in a Breath', does: 'Three thrusts, as quickly as they can be counted.' },
  { id: 'hook', of: 'axe', name: 'Come Here', does: 'The beard of the axe goes over his rim, and pulls. The shield comes away, and he comes with it.' },
  { id: 'wheel', of: 'axe', name: 'The Whole Way Round', does: 'You go right round with it. Everybody learns how long your arm is.' },
  { id: 'ground', of: 'weight', name: 'Knock on the Ground', does: 'You bring it down on the earth, and anybody standing near you finds that out through his feet.' },
  { id: 'anvil', of: 'weight', name: 'The Anvil', does: 'A slow one. It can’t be turned, and a shield that stops it won’t stop another.' },
  { id: 'fling', of: 'hands', name: 'Out of the Way', does: 'You take hold of him, and put him behind you, from a height.' },
  { id: 'mine', of: 'hands', name: 'I’ll Have That', does: 'You hit his wrist, and what he was holding is on the ground.' },
  { id: 'ram', of: 'shield', name: 'The Ram', does: 'You put your shoulder in it, and run. Whatever’s in the way is moved.', needs: 'shield' },
  { id: 'rim', of: 'shield', name: 'The Edge of It', does: 'The rim goes up under his chin. He’ll be some time.', needs: 'shield' },
  { id: 'scythe', of: 'foot', name: 'Low Bridge', does: 'You go down on one hand, and take the legs from under everyone who’s close.' },
  { id: 'behind', of: 'foot', name: 'Round the Back', does: 'You go round him, faster than he can turn, and he’s looking at where you were.' },
  { id: 'sand', of: 'thrown', name: 'A Handful of Troy', does: 'Sand, in the eyes, of whoever’s in front of you. There’s no shortage of it.' },
  { id: 'stone', of: 'thrown', name: 'The First Stone', does: 'You pick one up, and throw it at his head, whatever else you’re holding.' },
];
export const TRICK_PAGE = { hand: 'With this in your hand', body: 'And with whatever’s in your hand', press: (a: string, b: string, c: string) => `Hold your guard (${a}) and press ${b} for what goes with your weapon, or ${c} for the other thing. Each takes a good deal of breath, and wants a little while before it can be done again.`, ripe: 'When you know three things here, or one of them very well, you’ll be able to do something with it.', got: (s: string) => `Your hands have thought of something: ${s}. You can change your mind about it on the page called Your hands.` } as const;
