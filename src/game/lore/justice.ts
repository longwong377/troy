// What's done with people who can't do anything about it, and with what is left of the ones who could.
type Two = readonly [string, string];
/** {n} is he, {t} his town, {d} the friend whose grave it is. */
export const MORE_WAYS = [
  { id: 'kill', say: 'Take him out in front of everybody', plain: 'They’ll see it from the other side. So will your own people.', then: [] },
  { id: 'grave', say: 'Take him to {d}’s grave', plain: 'It’s been done. It’s supposed to help.', then: [] },
  { id: 'sell', say: 'Sell him to the man from Lemnos', plain: 'He comes on Thursdays, with a boat, and doesn’t ask names.', then: ['The man from Lemnos looks at his teeth, and at his hands, and pays in wine and flour. {n} asks where he’s going. “It’s an island,” the man says.', 'You get eleven jars, and a sack that’s been wet. {n} sits down in the bottom of the boat, where they’ve told him to, and he watches you for as long as there’s any of you to watch.'] },
] as const;
export const AXE = {
  title: ['Behind the ditch', 'Outside the gate'] as Two, grave: 'At the grave',
  obj: 'Kill him, or cut the rope', why: 'He’s on his knees. It could be done by anyone.', objs: 'Kill them, or cut the ropes',
  how: '{k}: kill him. Which way you lean is how it’s done. {r}: cut the rope', said: ['It’s windy, isn’t it?', 'Would you mind telling me when?', 'I had a word ready. I’ve been getting it ready all day. It’s gone.', 'Not from behind. I’d rather that it wasn’t from behind.', 'My name’s {n}. It’s {n}, of {t}. Somebody ought to say it.', 'You needn’t look at me. The last one didn’t.', 'Is it you? Oh. I’d hoped that it would be somebody who’d done it before.'],
  crowd: [['Get on with it!', 'I can’t see. What’s he doing?', 'Which one is it? Is it the one who sang?', 'My brother didn’t get a rope. He didn’t get anything.', 'He’s only a boy. ... He’s forty. He’s only a boy.'], ['Do it! Do it, for my two!', 'Take the children in.', 'He gave me some water, that one. When he was digging.', 'They didn’t ask US if we were ready.', 'He’s got a mother, I suppose. I’d like to see her face. No. No, I wouldn’t.']] as readonly [readonly string[], readonly string[]],
  /** and it isn't always that simple */
  loose: 'He’s got a hand free!', looseSaid: 'I’m sorry. I’m sorry! I’ve got a — I’m SORRY!', mate: 'Not like this', mateSaid: ['No. Not him, not like this. I’ve carried your water for a year. You’ll have to go through me.', 'Put it down. I’ll not tell you twice. I’ll tell you three times, if you like, but put it down.'], brother: 'Somebody has come over the rope', brotherSaid: '{n}! {n}, get DOWN!',
  ask: 'He’s standing between you.', back: 'Put it down', through: 'Hit him',
  killed: ['It’s quieter than you’d expected. Then they all start to talk at once, about something else.', 'Somebody throws a bucket of sand over it. He’s done it before: it goes just where it should.', 'They go home in twos and threes. One of them pats you on the shoulder, and then looks at his hand.'],
  at_grave: ['You’ve told {d} about it, out loud. The ground looks just the same.', 'It runs down between the stones, to where {d} is. You wait. You don’t know what for.'],
  freed: ['He stays there on his knees for some time, with the rope lying round him. Nobody has told him what comes next.', 'Someone shouts at you. Somebody else shouts at him. He’s already gone, he’s running like a hare.'],
  slain: 'He had nearly got out. He’d got as far as the water.', got: 'There were two of them, over the ditch, one holding the other one up. Nobody threw very hard.', hurt: 'You wake up with your head in somebody’s lap. They’ve both gone.',
} as const;
export const HEAD = {
  ask: 'About {n}', note: 'He’s dead, and he’s yours. People are waiting to see what you’ll do.', open: ['They’ve brought him in on a hurdle. {n}, whom everybody had heard of. His eyes are open. He’s got a bit of grass in his beard.', 'It took four of them to carry {n}. They’ve put him down by your fire, and now nobody likes to sit there.'],
  ways: [
    { id: 'stake', say: 'Put his head up, where they can see it', plain: 'They’ll be afraid; and they won’t ever forget it.', then: ['A boy goes up with it. It takes him three tries. In the morning there are birds, and on the other side nobody’s singing.', 'You had thought that it would look like him.'] },
    { id: 'door', say: 'Hang his helmet over your door', plain: 'It looks well. Somebody will come for it.', then: ['It swings about in the night, and knocks. You could take it down. You don’t.', 'Everybody who comes in ducks. You’ve started to like that.'] },
    { id: 'drag', say: 'Tie him behind a car', plain: 'Three times round, where his people are watching.', then: ['Three times round. You can hear one woman the whole way, on the same note. When you’ve stopped you go to look at him; and you wish that you hadn’t gone to look at him.', 'The horses don’t like it. They keep trying to get away from it, and it keeps on coming after them.'] },
    { id: 'home', say: 'Wash him, and send him home', plain: 'With everything that he’d got on.', then: ['Two old men come for him, with a cart. They look under the cloak; and they look at you. One of them gives you an apple.', 'You did up his chin-strap yourself. It took you some time. It’s a different knot.'] },
    { id: 'burn', say: 'Burn him here, with his arms', plain: 'It’s what he’d have done for you. It isn’t; but it might have been.', then: ['It’s a good fire. A few of yours come over, and stand there, and one of them says that he’d been a proper nuisance.'] },
  ],
} as const;
export const HEADS_UP: readonly string[] = ['The birds are at the stakes again. Don’t look up.', 'That was a man I knew. I think. It’s hard to tell.', 'They’ve seen it, over there. Look, they’ve all stopped.', 'Whoever put that up there isn’t the one who’s got to walk under it.'];
