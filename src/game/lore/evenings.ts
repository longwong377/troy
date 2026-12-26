// What an evening can hold besides sleep: games for somebody who is dead, an account of the day for the singer, and somebody with his hands tied.
import type { DeedKind } from '../deeds.ts';

// ---------------------------------------------------------------- telling it
/** True things, as one would say them oneself. {who} is whoever it was done to; {n} how many. */
export const TRUE: Partial<Record<DeedKind, readonly string[]>> = {
  duel_won: ['They all stopped to watch, and I killed {who}, and then they went on.'], champion: ['It was me who killed {who}. I hadn’t known who he was.'], saved: ['We got {who} up, and brought him home.', 'They had {who} on the ground, and I got there.'], body_won: ['We brought {who} back. It took five of us, and there wasn’t much of him.'],
  leap: ['I jumped on {who}. I’d only meant to jump over him.'], barehands: ['I’d dropped everything. I killed {who} with my hands. I’d sooner not say any more.'], shieldkill: ['It was the rim that killed {who}. I had only wanted him to stand further off.'], riposte: ['{who} came at me first. You can put that in, if you like: he came first.'],
  behead: ['It was one blow. {who} was still standing there, for a moment.'], sever: ['{who} had been holding something, and then nobody was holding it.'], shot: ['It was a long shot, and there was wind. {who} never knew where it had come from.'], throw: ['I threw it, and it hit {who}. I’m as surprised as you are.'], spared: ['{who} had put his hands up; so I went round him.'], execute: ['{who} was on his knees. That’s all. He was on his knees.'],
  stripped: ['I took it off {who}. He’d taken it off somebody else.'], streak: ['There were {n}, one after another. I don’t remember them. That’s what I would put, if I were you.'], last_stand: ['For a time there was only me. It’s very quiet, you know.'], wall: ['I was on the wall. It isn’t so high, from up there.'], kill: ['I killed {who}. He’d a scar just here, like a fish-hook.'],
};
export interface Way { id: 'true' | 'big' | 'theirs' | 'hush'; say: readonly string[]; plain: string }
export const WAYS: readonly Way[] = [
  { id: 'big', say: ['There were forty of them. No: fifty.', 'A god came down. He had a sort of a hat.', 'I killed Hector’s cousin. Both of Hector’s cousins.', 'I was hit eleven times. You can’t see it, in this light.'], plain: 'It will travel. People will have heard of you, on both sides.' },
  { id: 'theirs', say: ['It was {m}. I was only standing there.'], plain: 'He’ll hear about it by the morning.' },
  { id: 'hush', say: ['“I don’t remember,” you say.'], plain: 'Then he’ll have to put in somebody else.' },
];
export const TOLD = {
  open: ['The singer has come round with a lamp. He sits down next to you as if he’d only wanted to sit down. “I missed the middle of it,” he says.', '“They say that you were there,” says the singer. He’s got his eyes shut, so as to hear better.', 'The singer wants to know what it was like. He asks everybody; and he looks at the ground when they’re lying.'],
  true: ['He says it back to you, under his breath. It’s only a little better than how it was.', '“Yes,” he says. “That’s how it goes.” He leaves you his place by the lamp.', 'He doesn’t say anything. In the morning you hear two carpenters singing it.'],
  big: ['He writes nothing down, because he can’t write; but his eyebrows go up. By midnight it’s at the other end of the camp, and there it is sixty.', '“A hat,” he says. “I can do something with a hat.”', 'Somebody behind you coughs. The singer is delighted.'],
  theirs: ['{m} finds out about it from a cook. He comes and looks at you for some time, and goes away again; and there is an egg on your blanket.', '“That isn’t what he says,” says the singer. “He says that it was you.”'],
  hush: ['“No,” he says. “They never do, the good ones.” He pats you on the knee, and it’s that he will sing about.', 'He waits; and then he puts the lamp down where you can both see it, and doesn’t ask again.'],
  caught: '“Forty,” says {m}, who counts. “There were six.” It’s got very quiet, and he’s sorry, you can see that he’s sorry; but there were six.',
  /** once he has done enough of one thing for it to be what people say about him */
  known: { true: ['the one who says how it was', 'What you tell them they believe. A day that you’ve won lifts everybody’s heart a little more.'], big: ['the one with the hat', 'They’ve heard of you over there. They are afraid of you; and somebody is always looking for you.'], theirs: ['the one who never says that it was him', 'Those at your fire will do anything for you. They make up their minds sooner.'], hush: ['the one who doesn’t say', 'Nobody knows what you’ll do. They hang back, over there, a moment longer than they should.'] } as Record<Way['id'], [string, string]>,
} as const;

// ---------------------------------------------------------------- hands tied
export const TAKEN = {
  open: ['{n}, of {t}, is sitting by the wood-pile with his hands tied. It was you he gave himself up to; so it seems he’s yours.', 'They have brought you {n}. He’s from {t}. Somebody’s tied his hands in front, so that he can hold a bowl.', '“This one says he’s yours,” says a boy, and pushes {n}, of {t}, into the light. He looks at all of you, one after the other, as if he were trying to learn you by heart.'],
  does: ['He was a potter. He can’t stop looking at your cup.', 'He’s about your age. He has got the same trick of rubbing his neck.', 'He says that he hasn’t slept since the day before yesterday, and begs your pardon for it.', 'He’s got a stone in his shoe. He has had it since this morning, and didn’t like to say.', 'He asks if you’re the one who limps. He’d heard that there was one who limps.', 'He knows a song that you know. He’s got different words for it, and they’re better.', 'He thanks you for the water, by your name. You never told him it.'],
  ways: [
    { id: 'ransom', say: 'Send word to his people', plain: 'They’ll pay for him, in what they have.', then: ['An uncle comes, with a mule, and pays in bronze, and in silence. {n} says goodbye to each of you. He forgets nobody.', 'It takes them two days to get it together. It’s spoons, mostly.'] },
    { id: 'free', say: 'Untie him, and let him go', plain: 'It’ll be remembered, on the other side.', then: ['He walks backwards for the first forty paces. Then he turns round, and you can hear him running.', 'He stands there with his hands apart, as if they were still tied. “Which way is it?” he says.'] },
    { id: 'ask', say: 'Ask him what they mean to do', plain: 'He may tell you. He won’t like it.', then: ['He tells you. He draws it with a stick; and he rubs it out again afterwards with his foot, very carefully, all of it.', 'He tells you a lie, and then he can’t keep it up, and tells you the rest. Nobody hit him. You keep on saying that, later.'] },
    { id: 'work', say: 'Put him to work', plain: 'There’s always something to be carried.', then: ['He carries stones, or water, and does it properly. In the evenings he sits where he can see the other fires.', 'He mends every pot in the place. Nobody had told him to.'] },
    { id: 'stay', say: 'Ask him whether he’d like to stay', plain: 'There’s room at the fire.', then: ['He looks at the fire. “My father would kill me,” he says; and then he laughs, because his father was killed at the ford. He sits down.', '“For the winter,” he says. He’s said that, he’ll tell you afterwards, every autumn of his life.'] },
  ],
} as const;

// ---------------------------------------------------------------- games
export interface Game_ { id: string; name: string; note: string; obj: string; why: string; won: string; lost: string }
export const GAMES: readonly Game_[] = [
  { id: 'race', name: 'Run', note: 'To the post, against three of them.', obj: 'Be first at the post', why: 'He always came last, and always wanted to go again.', won: 'You were first by an arm. You had forgotten that one could run without anybody behind one.', lost: 'You lost to a man with two different shoes. He keeps apologising.' },
  { id: 'cars', name: 'Drive', note: 'Twice round the post, against three of them.', obj: 'Come home first', why: 'Somebody has borrowed four cars. Nobody’s said who from.', won: 'You were first home. The horses knew it before you did. You’ve been given a pot, and somebody else’s hat.', lost: 'They had the hot food before you were in. The horses won’t look at you.' },
  { id: 'wrestle', name: 'Wrestle', note: 'Three falls, with the biggest of them.', obj: 'Throw him twice', why: 'No biting. They’ve said it twice, and they were looking at you.', won: 'You’ve put him on his back twice. He says that he’d let you; and then he says that he hadn’t.', lost: 'You’ve seen a good deal of the sky. He picks you up, and brushes the sand off you, like a mother.' },
  { id: 'spear', name: 'Throw', note: 'Three throws. The furthest has it.', obj: 'Throw further than they do', why: 'There’s a dog that brings them back. There used to be two.', won: 'Nobody saw it come down. They found it in the morning, and somebody had hung a wreath on it.', lost: 'It went a good way. It just didn’t go as far as his.' },
  { id: 'touch', name: 'Fight to a touch', note: 'With your own weapons, and nobody’s to be killed. The first to three.', obj: 'Touch him three times', why: 'It’s how he’d have liked it: loud, and with everyone telling them how to do it.', won: 'Three to you. There was a moment in the middle of it when you were both quite happy.', lost: 'He has touched you three times, twice in the same place. “There’s a door there,” he says. “Did you know?”' },
];
export const PLAYED = {
  ask: 'There are to be games', note: 'For {n}. It’s what one does. There’s a cup, and somebody’s given a goat.', open: 'They’ve drawn a line with a stick. You buried {n}, or what there was; and nobody knows what to do with their hands. So there are to be games. Somebody remembers that he couldn’t throw. Somebody else says that he could. It’s getting quite heated, and it’s the first time that anyone’s said his name out loud.',
  which: 'You can go in for one of them.', prize: 'You’ve won a cup. It leaks. It was his.', after: 'They sit about for a long time, very stiff, and tell each other how it was. Somebody has poured the last of it on the ground. That was his as well.',
} as const;
