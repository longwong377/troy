// What's done with people who can't do anything about it, and with what is left of the ones who could.
type Two = readonly [string, string];
/** {n} is he, {t} his town, {d} the friend whose grave it is. */
export const MORE_WAYS = [
  { id: 'kill', say: 'Execute him in public', plain: 'The enemy loses morale and fears you. Some of your companions will hate it, and peace gets harder to reach.', then: [] },
  { id: 'grave', say: 'Execute him at {d}’s grave', plain: 'Revenge for {d}. Your side’s morale rises, but peace gets much harder to reach.', then: [] },
  { id: 'sell', say: 'Sell him as a slave', plain: 'A trader from Lemnos pays in food and wine. Peace gets harder to reach.', then: ['The trader pays in flour and wine. {n} asks where he’s being taken. Nobody answers him.', '{n} is tied up in the bottom of the trader’s boat. He keeps his eyes on you until the boat is out of sight.'] },
] as const;
export const AXE = {
  title: ['The execution', 'The execution'] as Two, grave: 'Revenge at the grave',
  obj: 'Kill him, or cut him free', why: 'He’s your prisoner. His life is your decision.', objs: 'Kill them, or cut them free',
  how: '{k}: kill him. {r}: cut the rope and let him go.', said: ['Please. I have children.', 'Do it quickly. Please.', 'I surrendered. You gave your word!', 'Not from behind. Let me see it.', 'My name is {n}, from {t}. Tell my family.', 'I’d have spared you.', 'Go on, then. I’m not afraid of you.'],
  crowd: [['Kill him!', 'My brother died because of them!', 'What are you waiting for?', 'He surrendered. Let him go!', 'They wouldn’t spare you!'], ['Kill him! They killed my two sons!', 'Take the children inside.', 'He has a mother too. Let him go.', 'They burned our farms! Do it!', 'This isn’t right. He surrendered.']] as readonly [readonly string[], readonly string[]],
  /** and it isn't always that simple */
  loose: 'He’s broken free!', looseSaid: 'I won’t die on my knees!', mate: 'Don’t do this', mateSaid: ['No. He surrendered. I won’t let you kill him like this.', 'Put the axe down. If you kill him, you’re no better than they are.'], brother: 'His brother has come for him', brotherSaid: '{n}! Get down! I’m coming!',
  ask: 'He’s standing between you and the prisoner.', back: 'Put the weapon down', through: 'Strike him out of the way',
  killed: ['He’s dead. Some of them cheer. Most of them go home without a word.', 'It’s done. The enemy will hear about it by morning.', 'He’s dead. One of your own men won’t look at you.'],
  at_grave: ['It’s done. {d} is avenged. It doesn’t bring him back.', 'The blood runs down into {d}’s grave. The men are satisfied. You feel nothing.'],
  freed: ['You cut the rope. He looks at you, and then he runs.', 'You let him go. Some of the crowd curse you. He’s already running for his own lines.'],
  slain: 'He broke free, and he was killed before he could get away.', got: 'His brother got him out. They’re both gone.', hurt: 'You were cut down. When you came round, your prisoner was gone.',
} as const;
export const HEAD = {
  ask: 'The body of {n}', note: 'You killed him, and his body is yours. Both armies will hear what you do with it.', open: ['You killed {n} today. The men have brought his body to you, and they’re waiting for your decision.', 'The body of {n} is lying beside your fire. His family will want it back. Your men want revenge.'],
  ways: [
    { id: 'stake', say: 'Put his head on a stake', plain: 'The enemy will be afraid: they lose morale and break sooner. Those who stand will fight harder. Peace gets much harder to reach.', then: ['His head is up where the enemy can see it. There’s no sound from their side tonight.', 'His head is on a stake in front of our line. Some of your own men won’t look at it.'] },
    { id: 'door', say: 'Keep his helmet as a trophy', plain: 'You gain glory, and the enemy fears you a little more.', then: ['His helmet hangs over your door. Everyone who passes knows who killed him.', 'You hang his helmet where all can see it. His friends will want it back.'] },
    { id: 'drag', say: 'Drag his body behind a chariot', plain: 'Enemy morale falls sharply, and they fear you. Your own side is sickened, and peace gets much harder to reach.', then: ['You drag him three times around the field while his family watches. You can hear a woman screaming.', 'You drag him through the dust in front of his own people. When you stop, nobody on your side is cheering.'] },
    { id: 'home', say: 'Return his body to his family', plain: 'Peace gets easier to reach. Your own side’s morale rises a little, and the enemy fears you less.', then: ['Two old men came for him with a cart. One of them was his uncle. “Thank you,” he said. “I didn’t expect it.”', 'You wash the body and send it home. The enemy lets your men come and go without a shot.'] },
    { id: 'burn', say: 'Give him a warrior’s funeral', plain: 'Your side’s morale rises, and peace gets a little easier to reach.', then: ['You burn him with his weapons, as you’d burn a friend. Your men stand with you until the fire is out.'] },
  ],
} as const;
export const HEADS_UP: readonly string[] = ['Don’t look at the stakes.', 'I knew that man. We fought beside his people once.', 'The enemy can see the heads from there. Look at their faces.', 'They’ll do the same to us if we lose.'];
