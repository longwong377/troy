// What an evening can hold besides sleep: games for somebody who is dead, an account of the day for the singer, and somebody with his hands tied.
import type { DeedKind } from '../deeds.ts';

// ---------------------------------------------------------------- telling it
/** True things, as one would say them oneself. {who} is whoever it was done to; {n} how many. */
export const TRUE: Partial<Record<DeedKind, readonly string[]>> = {
  duel_won: ['I fought {who} alone, with both sides watching, and I killed him.'], champion: ['I killed {who}. He was one of their best.'], saved: ['{who} was down, and they were about to kill him. I got him out.', 'They had {who} surrounded. I cut my way through to him.'], body_won: ['We fought for {who}’s body, and we brought him home.'],
  leap: ['I leapt at {who} and killed him before he could raise his shield.'], barehands: ['I’d lost my weapon. I killed {who} with my hands.'], shieldkill: ['I killed {who} with the rim of my shield.'], riposte: ['{who} attacked first. I stopped the blow and killed him.'],
  behead: ['I cut off {who}’s head with one blow.'], sever: ['I cut {who}’s arm off. He bled to death.'], shot: ['I shot {who} from a long way off. He never saw me.'], throw: ['I threw a spear at {who}, and it killed him.'], spared: ['{who} surrendered. I let him live.'], execute: ['{who} was on his knees, and I killed him. I’m not proud of it.'],
  stripped: ['I took the armour from {who} after I killed him.'], streak: ['I killed {n} of them, one after another.'], last_stand: ['Everyone round me was dead. I held on alone.'], wall: ['I got up onto the wall and fought there.'], kill: ['I killed {who}.'],
};
export interface Way { id: 'true' | 'big' | 'theirs' | 'hush'; say: readonly string[]; plain: string }
export const WAYS: readonly Way[] = [
  { id: 'big', say: ['I killed fifty men today.', 'A god fought beside me. I saw him.', 'I killed two of Hector’s own family.', 'I was wounded eleven times, and I didn’t stop fighting.'], plain: 'A lie. Both armies will hear of it. Enemies will fear you, but more champions will come for you.' },
  { id: 'theirs', say: ['It was {m} who saved the day, not me.'], plain: 'You give a comrade the credit. He’ll trust you more.' },
  { id: 'hush', say: ['I don’t want to talk about it.'], plain: 'The singer has nothing to tell. Your comrades will trust you a little more.' },
];
export const TOLD = {
  open: ['The singer sits down beside you. “I’m making a song about today,” he says. “What did you do out there?”', '“They say that you were in the thick of it,” says the singer. “Tell me what happened.”', 'The singer goes from man to man, asking about the battle. Now it’s your turn.'],
  true: ['The singer listens to every word. “That’s how I’ll sing it,” he says.', '“Thank you for telling me the truth,” he says. “Most men don’t.”', 'He sings it that same night, just as you told it. The men listen in silence.'],
  big: ['By midnight the whole camp is telling the story, and it has grown with every telling.', '“Is that true?” he asks. You tell him that it is. He’ll sing it tomorrow.', 'The men who were with you look at each other, but nobody says anything. The singer believes you.'],
  theirs: ['{m} hears about it in the morning. He comes to find you, and shakes your hand.', '“{m} says it was you,” the singer answers. He’ll sing about both of you.'],
  hush: ['The singer nods. “The ones who’ve seen the worst never want to talk,” he says.', 'He doesn’t ask again. He sits with you for a while, and then he moves on.'],
  caught: '“That’s a lie,” says {m}. “I was there. There were six of them.” Everyone has heard him. You’ve lost some of your glory.',
  /** once he has done enough of one thing for it to be what people say about him */
  known: { true: ['a man who tells the truth', 'Your side starts every battle with higher morale.'], big: ['a killer whom nobody can stop', 'Enemies start every battle with lower morale, but one more of their champions comes for you.'], theirs: ['a man who gives others the credit', 'Your comrades learn to trust you faster.'], hush: ['a man who never talks about what he’s done', 'Enemies don’t know what to expect. They hesitate longer before they attack you.'] } as Record<Way['id'], [string, string]>,
} as const;

// ---------------------------------------------------------------- hands tied
export const TAKEN = {
  open: ['{n}, from {t}, surrendered to you today. He’s sitting by the fire with his hands tied. You have to decide what happens to him.', 'The guards bring you {n}, from {t}. He surrendered to you in the battle, so his life is yours.', '“This one’s yours,” says the guard. It’s {n}, from {t}, who surrendered to you today. His hands are tied, and he’s afraid.'],
  does: ['“I’m a potter,” he says. “I’ve never killed anyone.”', 'He’s about your age. He won’t beg.', 'He hasn’t slept for two days. He can hardly sit up.', 'He’s wounded in the foot, and he’s trying to hide it.', '“Are you going to kill me?” he asks.', '“I have a wife and a daughter,” he says. “Please. Let them know that I’m alive.”', 'He thanks you for sparing him, and asks what you’re going to do.'],
  ways: [
    { id: 'ransom', say: 'Ransom him', plain: 'His family will pay in supplies for his life.', then: ['His uncle comes under a truce and pays the ransom. {n} goes home alive.', 'It takes his family two days to gather the ransom. They’ve given nearly everything they own.'] },
    { id: 'free', say: 'Set him free', plain: 'He goes home and tells them you spared him. The enemy’s will to fight weakens.', then: ['You cut the rope. {n} runs, and doesn’t look back.', '“I can go?” he says. He can’t believe it. “I won’t forget this.”'] },
    { id: 'ask', say: 'Make him talk', plain: 'He tells you what the enemy is planning. You break the promise you made by sparing him.', then: ['{n} is ashamed, but he tells you everything he knows about their plans.', 'He lies to you at first. In the end he tells you the truth, and he can’t look at you.'] },
    { id: 'work', say: 'Put him to work', plain: 'He repairs your side’s defences.', then: ['{n} carries stone and timber all day under guard. He works hard. He wants to live.', '{n} does whatever he’s told. In the evenings he looks across at the fires of his own people.'] },
    { id: 'stay', say: 'Ask him to join you', plain: 'He fights beside you from now on.', then: ['“My father was killed at the ford. My city left me out there,” says {n}. “I’ll fight for you.”', 'He thinks about it for a long time. “You could have killed me,” he says. “I’ll stay.”'] },
  ],
} as const;

// ---------------------------------------------------------------- games
export interface Game_ { id: string; name: string; note: string; obj: string; why: string; won: string; lost: string }
export const GAMES: readonly Game_[] = [
  { id: 'race', name: 'Foot Race', note: 'Race three men to the post.', obj: 'Reach the post first', why: 'The dead man loved to run. His friends are racing in his honour.', won: 'You’ve won the race.', lost: 'You’ve lost the race.' },
  { id: 'cars', name: 'Chariot Race', note: 'Race three chariots, twice round the course.', obj: 'Finish first', why: 'It’s the greatest honour that they can give the dead: four chariots, at full speed.', won: 'You’ve won the chariot race. The men cheer the dead man’s name, and then yours.', lost: 'You’ve lost the chariot race.' },
  { id: 'wrestle', name: 'Wrestling', note: 'Fight the strongest man here with your bare hands.', obj: 'Throw him twice', why: 'No weapons, and no killing. The first to throw the other man twice wins.', won: 'You’ve thrown him twice. You’ve won.', lost: 'He’s thrown you twice. You’ve lost.' },
  { id: 'spear', name: 'Spear Throw', note: 'You have three throws. The longest wins.', obj: 'Throw further than the others', why: 'The dead man’s friends take turns with one of his own spears.', won: 'Nobody has thrown further. You’ve won.', lost: 'You’ve been beaten. His throw was longer.' },
  { id: 'touch', name: 'Duel to Three Touches', note: 'Fight with your own weapon. The first to land three hits wins.', obj: 'Hit him three times', why: 'The edges are bound with cloth. Nobody is to be killed at a funeral.', won: 'You’ve hit him three times. You’ve won.', lost: 'He’s hit you three times. You’ve lost.' },
];
export const PLAYED = {
  ask: 'Hold funeral games', note: 'In honour of {n}. Compete in one event for a prize. Your comrades will trust you more.', open: '{n} was buried today. By custom, his friends hold contests in his honour, so that he’s remembered for more than the way he died. The men are waiting for you to begin.',
  which: 'You can compete in one event.', prize: 'You’ve won the prize. It’s the dead man’s own cup.', after: 'They sit together until late, talking about the man they’ve lost. The last of the wine is poured on the ground for him.',
} as const;
