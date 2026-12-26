// What is said in the evening about somebody who drew on his own people. By the ships, and in the city.
type Two = readonly [string, string];
export const VERDICT = {
  some: ['Everybody at your fire has moved round a little. {n} used to sit there, some evenings.', 'There’s a lamp in the doorway where {n} lived. They’ve put it so that it shines on yours.'],
  many: ['They’ve been laying them out by the ropes. You walked past, and somebody covered up a face, so that you shouldn’t have it.', 'The whole street’s indoors. There’s a sound from behind the shutters. When you come by, it stops.'],
  unseen: ['They’ve found {n}. They’re asking everybody. They asked you, and you said that you’d been asleep.', 'They’ve found {n}. A woman has asked you if you’d help to carry. You helped to carry.'],
  robbed: ['{n} has told everyone what you took. It wasn’t worth much. He keeps saying so, as if that made it worse.', '{n} has told the whole street what you took. It wasn’t worth much. That’s what they can’t get over.'],
  pocketed: ['You’ve got something in your belt that was {n}’s. You keep on finding your hand there.', 'You’ve got something in your sleeve that was {n}’s. You keep on finding your hand there.'],
  taken: ['{n} is by the wood-pile, with tied hands, and has asked what for. You haven’t thought of anything yet.', '{n} is in your yard, with tied hands, and has asked what for. You haven’t thought of anything yet.'],
  spared: ['{n} goes the long way round you now; and then, at supper, sent over a piece of cheese.', '{n} crosses over when you come; and has left a loaf on your step.'],
  yield: ['You were stood in front of the kings, and they talked about you as though you were weather. Then you were beaten, not very hard, by somebody who didn’t enjoy it. They need every man who can hold a spear.', 'You were stood in front of the old men, and they talked about you as though you were weather. Then you were beaten, not very hard, by somebody who didn’t enjoy it. They need every man who can hold a spear.'],
  lost: ['You lay under a boat until they’d stopped calling.', 'You lay on a roof until they’d stopped calling. The stars were out. Someone was singing a child to sleep.'],
  died: ['They killed you by the ropes, with tent-poles mostly. Nobody has claimed it.', 'They killed you in the street, with whatever they’d got. Nobody has claimed it.'],
  drew: ['Nobody has mentioned it. It’s how they aren’t mentioning it.', 'Nobody has mentioned it. It’s how they aren’t mentioning it.'],
  great: {
    high_king: ['Agamemnon’s dead. It was one of his own men, and you’re the only one here who knows how surprised he looked. All the kings have gone to their own ends of the beach, and set guards.', ''],
    old_king: ['Nestor’s dead. He’d been telling you about somebody called Ereuthalion. You’ll never find out how it ended.', ''],
    king_priam: ['', 'Priam’s dead. He’d asked you to sit down. In the palace they’re going from room to room, telling his sons, and it takes a long time, he had so many.'],
    helen: ['', 'Helen’s dead. She said, “Is it you?” as if she’d been expecting somebody. By now they know it down at the ships. There isn’t a sound from there. Forty thousand men are trying to remember what else they came for.'],
    andromache: ['', 'Andromache’s dead. Hector came home. He’s sitting on the stairs with his helmet on.'],
    cassandra: ['', 'Cassandra’s dead. On the wall by her bed she’d written your name, some time ago, and the day.'],
  } as Record<string, Two>,
} as const satisfies Record<string, Two | Record<string, Two>>;
