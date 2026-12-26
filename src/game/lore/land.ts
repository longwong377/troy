// What is still there when one comes back to a place. {n} is a name, {d} a day.
export const LAND = {
  head: 'Left from earlier battles',
  /** on the page before the day */
  post: ['Your victory post still stands here, since day {d}. While it stands, your men fight with higher morale.', 'The enemy’s victory post has stood here since day {d}. It raises their morale. Pull it down.'],
  grave: ['{n} was killed here on day {d} and is buried where he fell.', '{n}, the man you fought as before, is buried here. He died on day {d}.'],
  stakes: ['The sharpened stakes are still standing. Enemies who run into them are wounded.', 'Some of the sharpened stakes are still standing. Enemies who run into them are wounded.'],
  burnt: ['The ground is burnt here. There is no cover.'],
  /** in the field */
  up: ['We won here. Their armour hangs on the post to prove it.', 'The victory post is up. The enemy will see it from their lines.'],
  pull: 'Pull down their victory post', pulled: 'Their victory post is down. Our men cheer. Theirs lose heart.', lost: 'The enemy has pulled down your victory post. Your men lose heart.', worry: 'They’re pulling down your victory post. Stop them.',
  stand: 'Pay your respects', stood: ['You kneel at the grave. You get your breath back, and some health.', 'You promise him it won’t be for nothing. You recover breath and some health.', 'You say his name. You recover breath and some health.'],
  again: ['You’ve fought here before.', 'You know this ground.'],
} as const;
