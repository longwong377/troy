// What is still there when one comes back to a place. {n} is a name, {d} a day.
export const LAND = {
  head: 'Out there already',
  /** on the page before the day */
  post: ['There’s a post with their shields on it. You put it up on day {d}. As long as it stands, your own stand better.', 'They have a post up out there, since day {d}, with your shields on it. Somebody might pull it down.'],
  grave: ['{n} is out there, where he fell, on day {d}. They put his helmet on top.', '{n}, who was you, is under the thorn-bushes there. Day {d}.'],
  stakes: ['The stakes are still in. They’ve gone grey.', 'Some of the stakes are still in. People have taken the others for firewood.'],
  burnt: ['Nothing’s grown where the fires were. There’s nothing there to hide in, and it’s all ash to the ankle.'],
  /** in the field */
  up: ['Four sticks, and somebody else’s armour. That’s ours: that’s where they turned.', 'You’ve hung the last shield on it. It looks like a man with a lot to say.'],
  pull: 'Pull down their post', pulled: 'It comes down all at once, with a noise like a kitchen. Along the whole of their line, heads have turned.', lost: 'They have pulled down your post.', worry: 'They’re at your post. Somebody ought to stop them.',
  stand: 'Stand here for a moment', stood: ['You put your hand on the helmet. It’s warm, but that is only the sun. You’d like it to be known that you’re all right.', 'Somebody has been here before you, and left an onion.', 'You say his name. It’s all one can do for them; and it does something for you as well.'],
  again: ['You know this bush.', 'There’s your own footprint, dry, from the last time.'],
} as const;
