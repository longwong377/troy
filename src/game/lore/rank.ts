// What a man is called when they've begun to listen to him, and what the ones who are after him are called over there.
export interface Step { at: number; name: readonly [string, string]; got: readonly [string, string]; does: string }
export const STEPS: readonly Step[] = [
  { at: 0, name: ['Common soldier', 'Common soldier'], got: ['', ''], does: '' },
  { at: 450, name: ['Leader of ten', 'Leader of ten'], got: ['You’ve been promoted. You lead ten men now.', 'You’ve been promoted. Ten men of Troy are under your command.'], does: 'More men fight on your side, more of them follow your call, and your orders reach further.' },
  { at: 1400, name: ['Captain', 'Captain'], got: ['You’ve been made a captain. You have a company of eighty men.', 'You’ve been made a captain of Troy. You have a company of eighty men.'], does: 'Once in each battle, you can call in reinforcements.' },
  { at: 3200, name: ['Member of the kings’ council', 'Member of Priam’s council'], got: ['The kings have given you a seat at their council.', 'Priam has given you a seat at his council.'], does: 'Every third day, you can choose the army’s next battle yourself.' },
  { at: 6200, name: ['Champion of the Greeks', 'Champion of Troy'], got: ['The army knows your name now. They shout it before they fight.', 'The whole city knows your name now. They shout it from the wall when you go out.'], does: 'A hero fights beside you in every battle.' },
];
export const RANK_WORDS = { next: 'glory to reach', fell: 'You’ve taken a dead man’s place, and you have to earn his rank again.', send: 'Call in reinforcements', sent: 'Your reinforcements are coming.', speak: 'Choose the army’s target', speakNote: 'Once every three days you can pick the mission yourself.', ask: 'The kings are listening. What should the army do today?', askT: 'Priam and his captains are listening. What should we do today?' } as const;

/** What they are over there, from one who had a good day to one whom they'd all know. */
export const FOE_RANK: readonly (readonly [string, string])[] = [['', ''], ['leader of ten', 'leader of ten'], ['captain', 'captain'], ['champion of the Greeks', 'champion of Troy']];
export const RISE: readonly string[] = ['Your enemy {n} has been given command of ten men.', 'Your enemy {n} has been made a captain. He has better armour now, and he brings a man with him.', 'Your enemy {n} is one of their champions now. He’s more dangerous than ever.'];
export const WOUNDS: Readonly<Record<string, { name: string; said: string; line: string }>> = {
  arm: { name: 'the Crooked', said: 'You crippled his arm in your last fight.', line: 'My arm never healed. You’ll pay for it.' },
  leg: { name: 'the Lame', said: 'You crippled his leg in your last fight.', line: 'You took my leg from me. I can still kill you.' },
  face: { name: 'One-Eye', said: 'You took his eye in your last fight.', line: 'You took my eye. I’ll take both of yours.' },
  side: { name: 'the Scarred', said: 'You cut him open in your last fight.', line: 'You should have made sure that I was dead.' },
};
export const WEARS = { said: 'He’s wearing {w}’s helmet.', line: ['Do you know this helmet? I took it off your friend’s head.', 'I killed the man who wore this. You’re next.'] } as const;
export const FEUD = { begin: 'Two of your enemies, {a} and {b}, have quarrelled. Each of them wants to be the one who kills you.', end: '{a} has killed {b}. They were fighting over which of them would kill you. {a} is more dangerous now.' } as const;
export const TONIGHT = {
  title: 'Your rival has found you.',
  line: ['I’ve searched the whole city for you. It ends here!', 'I don’t care who wins tonight. I came for you.', 'No more running. One of us dies here.'],
  end: ['{n} is dead. It’s over between you.', '{n} is dead. He hunted you to the last night of the war.'],
} as const;
