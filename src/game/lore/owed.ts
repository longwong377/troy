// The ones who come back: whoever belonged to a man you killed, and a man whom you let get up again. None of them has forgotten, and all of them have your name.
/** %n the dead man, %y you, %w where it was, %h what you did to him, %k himself */
export const HOW: Readonly<Record<string, string>> = { behead: 'You took his head off', gut: 'You opened him, and left him holding it', execute: 'He’d put his hands up', impale: 'You left him standing up, on his own spear', sever: 'You took his arm off, and went away', throw: 'You never even came near him', shot: 'You never even came near him', barehands: 'You did it with your hands', champion: 'He was the best of us', duel_won: 'It was fair. They all say that it was fair', kill: 'You won’t remember it' };
export const KIN = {
  brother: {
    title: '%n’s Brother',
    come: ['You! Are you %y? I’m %n’s brother. %h, %w.', 'I’ve been asking for you up and down this line for days. %n. %n! You don’t even know the name. %h.', '%y! %n was going to have the farm. %h. I don’t want the farm.'],
    tell: 'Tell him where his brother’s lying', told: ['Under the thorn? The one with the forked — I’ve walked past that. I’ve been past it twice.', 'You closed his eyes? ... Did you? You could have said that you hadn’t.', 'Was he — did he say anything? No. No, he wouldn’t. He never did.'], never: ['Don’t you tell me ANYTHING. I’ve heard about you. I’ve seen what you leave.', 'You’d know! You’d know where all of them are! You could draw a MAP!'],
    gone: 'He goes off between the two lines, looking at the ground, like a man who’s dropped a ring. Nobody on either side touches him.', dead: 'That’s both of them. There’s a woman somewhere who had two.',
    after: { told: '%k has found his brother, where you said. He’s taken him home on a door.', dead: 'You killed %n on the %d day, and his brother today. It’s all one farm.', away: '%n’s brother is still asking for you, over there.' },
  },
  father: {
    title: 'An Old Man, by Himself',
    come: ['Which of you’s %y? I’m %n’s father. You needn’t all look at me. I know how to hold it.', 'They told me not to come. I’m %n’s father. %h. I’d like to see you do it again.', 'Is it you? You’re shorter. I’d thought — he was a big man, %n. I’m his father.'],
    tell: 'Take the spear out of his hands', told: ['Give it back. It’s his. ... Give it BACK. ... No. You’d better keep it. I only fall over it.', 'I’d have done it, you know. I would. I was only getting my breath.'], never: [],
    gone: 'He goes home across the middle of it all, not hurrying; and as he comes to each of them, they stop, and let him by.', dead: 'He weighed nothing. Nobody cheers. One of your own picks up his hat.',
    after: { told: 'An old man called %k walked home through the whole of the war. You’ve got his spear. It’s got a small tooth-mark on it.', dead: 'They’re talking about the old man. They stop when you come in.', away: 'An old man was looking for you, on the field. Somebody took him home.' },
  },
} as const;
export const LET = {
  stands: { come: ['That’s him! That’s the one who let me get up. ... No. I’m not. YOU go, if you want him.', '%y! It’s me! %n! You let me — never mind. I’m not going to do anything. I’m only standing here.', 'I know that one. I’m not lifting this for that one. You can tell anybody you like.'], dead: 'He was the one whom you let go. He’d been telling everybody about it.', after: { stood: '%n, whom you let go on the %d day, wouldn’t lift his spear to you. Half of his row didn’t, either.', dead: 'You let %n go, on the %d day; and today you killed him. He’d looked quite pleased to see you.' } },
  steps: { come: ['No! Not that one! Get BACK! He’s mine, I had him first! ... Get up, will you? Quick. That’s us square.', 'Leave him! He’s DEAD, can’t you see that he’s dead? ... Lie still, you fool. Count to ten, and then run.'], after: { stepped: '%n told them that you were dead, and stood over you till they’d gone by. You let him go, on the %d day.' } },
} as const;
/** and on the last night */
export const GATE = ['%n’s in the gate. You let him go, once. He’s got his foot against the leaf, and he’s looking the other way as hard as he can.', '%n is with them, in the opening. You let him go, once. “It’s SHUT!” he’s shouting, at his own people. “They’ve shut it! Go round!”'] as const;
