// What a man is called when they've begun to listen to him, and what the ones who are after him are called over there.
export interface Step { at: number; name: readonly [string, string]; got: readonly [string, string]; does: string }
export const STEPS: readonly Step[] = [
  { at: 0, name: ['One of the line', 'One of the line'], got: ['', ''], does: '' },
  { at: 450, name: ['Leader of ten', 'Leader of ten'], got: ['They’ve given you ten men. You weren’t asked. You found them outside, in the morning, in a row, with their shields the right way up.', 'Hector stopped, on his way by, and said, “Those ten are yours.” He was already talking to the next man. They were looking at you.'], does: 'Your line is stronger by ten, more men follow you when you call, and an order carries further.' },
  { at: 1400, name: ['Captain of a company', 'Captain of a company'], got: ['Eighty men, with a cook. The last captain’s cloak came with them. It has been mended at the back.', 'Eighty men. Their mothers have been to see you, all in one evening, and each of them brought a dish.'], does: 'Once in a battle you can send for the second line.' },
  { at: 3200, name: ['He sits with the kings', 'He sits at Priam’s table'], got: ['There’s a stool for you, by the tent-pole. It has one short leg. Agamemnon waits until you’ve sat down before he goes on.', 'The old king had a chair brought. It was one of his sons’. He watched you sit down in it; and then he nodded, and went on with the soup.'], does: 'At the council you can say what you would do yourself, and be listened to.' },
  { at: 6200, name: ['The one they ask for', 'The one they ask for'], got: ['They’ve begun shouting for you along the ditch, in the mornings, before they’ll go. Odysseus says that it’s only the name; it’s got a good beat to it.', 'They’ve begun shouting for you, from the wall, in the mornings. Hector says that he finds it restful. He means it.'], does: 'One of the great ones comes out beside you every day.' },
];
export const RANK_WORDS = { next: 'more glory, and they’ll make you', fell: 'They’ll listen to the next man less. He has your shield; he hasn’t got your voice.', send: 'Send for the second line', sent: 'You’ve only to lift your arm. They’ve been sitting on their shields back there for an hour, waiting to be asked.', speak: 'Say what you’d do yourself', speakNote: 'They’ll hear you out. They won’t do it twice in three days.', ask: 'They’ve stopped talking. Somebody has moved the lamp, so that it’s on you.', askT: 'Priam has put his hand up, and the table’s gone quiet. Hector has pushed the flour over to you.' } as const;

/** What they are over there, from one who had a good day to one whom they'd all know. */
export const FOE_RANK: readonly (readonly [string, string])[] = [['', ''], ['leader of ten', 'leader of ten'], ['captain', 'captain'], ['the terror of the ditch', 'the pride of the wall']];
export const RISE: readonly string[] = ['{n} has been given ten men. He got them for what he did to you.', '{n} is a captain now. They’ve given him a new helmet, and he has had it painted.', 'They’re singing about {n}, over there. You could hear it last night, with the wind right. You’re in the second verse.'];
export const WOUNDS: Readonly<Record<string, { name: string; said: string; line: string }>> = {
  arm: { name: 'the Crooked', said: 'His arm never set straight. You did that.', line: 'It aches when it’s going to rain. I think of you every time that it rains.' },
  leg: { name: 'the Lame', said: 'He drags a leg. You did that.', line: 'You see? I can still get here. It only takes me longer.' },
  face: { name: 'One-Eye', said: 'He’s got one eye. You had the other.', line: 'My wife says that I look better. Turn round, so that I can see you.' },
  side: { name: 'the Stitched', said: 'They sewed him up with bowstring. You could hear him from the ditch.', line: 'Forty stitches! I had them count it out loud.' },
};
export const WEARS = { said: 'That’s {w}’s helmet that he’s got on.', line: ['Do you like the hat? I had to wash it.', 'You’re looking at the helmet. Yes. It’s his. It pinches.'] } as const;
export const FEUD = { begin: '{a} and {b} have fallen out, over there. It’s about you: they both say that you’re theirs.', end: '{a} has killed {b}, in a wine shop, over which of them was to have you. So that’s one of them less; and the other one has nobody left to talk about it with.' } as const;
export const TONIGHT = {
  title: 'He has been asking for you at every corner.',
  line: ['I’ve walked past gold to get here. I want you to know that.', 'I said that it would be a doorway. Didn’t I say so? Somewhere with a door.', 'They can have the city. I only came for the one thing.'],
  end: ['{n} sits down against the wall. “Well,” he says, “you’d better go. You’ll miss it.”', '{n} is dead, and the whole of Troy’s on fire; and it’s him that you stand and look at.'],
} as const;
