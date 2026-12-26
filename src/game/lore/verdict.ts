// What is said in the evening about somebody who drew on his own people. By the ships, and in the city.
type Two = readonly [string, string];
export const VERDICT = {
  some: ['You killed {n}, one of your own. People saw it. Nobody will sit near you tonight.', 'You killed {n}, one of your own. The whole street saw it. They shut their doors when you pass.'],
  many: ['You’ve murdered your own people. They’re laying out the dead beside the ships, and everyone knows that it was you.', 'You’ve murdered your own people. The street is full of mourners, and everyone knows that it was you.'],
  unseen: ['{n} has been found dead. Nobody knows who did it. They asked you, and you lied.', '{n} has been found dead. Nobody knows who did it. His family asked for your help to carry him.'],
  robbed: ['{n} has told the whole camp that you robbed him. The men have heard it.', '{n} has told the whole street that you robbed him. The people have heard it.'],
  pocketed: ['You stole from {n}, and nobody saw you.', 'You stole from {n}, and nobody saw you.'],
  taken: ['{n} is tied up beside your hut. He keeps asking what he’s done.', '{n} is tied up in your yard. He keeps asking what he’s done.'],
  spared: ['You drew a weapon on {n}, and then let him go. He keeps away from you now.', 'You drew a weapon on {n}, and then let him go. He crosses the street when he sees you.'],
  yield: ['The kings judged you, and you were flogged in front of the army. They’d have done worse, but they need every man.', 'Priam’s judges tried you, and you were flogged in the square. They’d have done worse, but they need every man.'],
  lost: ['You hid under a ship until they stopped searching for you.', 'You hid on a rooftop until they stopped searching for you.'],
  died: ['Your own side killed you beside the ships. No one will claim your body.', 'Your own people killed you in the street. No one will claim your body.'],
  drew: ['You drew a weapon on your own people. Nobody was hurt, but they’re watching you.', 'You drew a weapon on your own people. Nobody was hurt, but they’re watching you.'],
  great: {
    high_king: ['Agamemnon is dead, and you murdered him. The army has no commander. The kings have put guards on their huts and don’t trust one another.', ''],
    old_king: ['Nestor is dead, and you murdered him. The army has lost its oldest and wisest king, and the men are sick at heart.', ''],
    king_priam: ['', 'Priam is dead, and you murdered him. The city has lost its king. People are weeping in the streets.'],
    helen: ['', 'Helen is dead, and you murdered her. The Greeks have heard it. They came here for her, and now they don’t know why they’re fighting.'],
    andromache: ['', 'Andromache is dead, and you murdered her. She was loved here. The whole city is in mourning.'],
    cassandra: ['', 'Cassandra is dead, and you murdered her. She had told people that she’d die at the hands of her own side. Nobody believed her.'],
  } as Record<string, Two>,
} as const satisfies Record<string, Two | Record<string, Two>>;
