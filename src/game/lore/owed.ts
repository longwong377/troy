// The ones who come back: whoever belonged to a man you killed, and a man whom you let get up again. None of them has forgotten, and all of them have your name.
/** %n the dead man, %y you, %w where it was, %h what you did to him, %k himself */
export const HOW: Readonly<Record<string, string>> = { behead: 'You cut off his head', gut: 'You cut him open and left him to die', execute: 'He had surrendered, and you killed him', impale: 'You left him hanging on his own spear', sever: 'You cut off his arm and left him to bleed', throw: 'You killed him from a distance', shot: 'You shot him from a distance', barehands: 'You killed him with your bare hands', champion: 'He was the best man we had', duel_won: 'It was a fair fight. He’s still dead', kill: 'You killed him' };
export const KIN = {
  brother: {
    title: '%n’s Brother',
    come: ['Are you %y? I’m %n’s brother. %h, %w.', 'I’ve been hunting you for days. You killed %n, my brother. %h.', '%y! You killed my brother. %n. Remember his name. %h.'],
    tell: 'Tell him where his brother is buried', told: ['By the thorn trees? Then I can take him home. Thank you.', 'You buried him? You did that for him?', 'Did he say anything before he died? No. All right. I’ll go to him.'], never: ['Don’t talk to me! I’ve seen what you do to the dead!', 'Don’t say his name! You’ve killed too many to remember him!'],
    gone: 'He stops fighting and goes to find his brother’s body. Both sides let him pass.', dead: 'You’ve killed both brothers.',
    after: { told: '%k, the brother of %n, found the grave where you told him. He has taken the body home.', dead: 'You killed %n on the %d day, and today you killed his brother.', away: '%n’s brother is still alive, and still hunting you.' },
  },
  father: {
    title: 'The Father of a Man You Killed',
    come: ['Which of you is %y? You killed %n. I’m his father.', 'I’m %n’s father. %h. Now face me.', 'So you’re the one. %n was my son. My only son.'],
    tell: 'Take the spear from him', told: ['Give it back! That was his spear! ... No. Keep it. I can’t do it.', 'I came to kill you. I’m too old. I couldn’t even do that for him.'], never: [],
    gone: 'He gives up and walks home. Both sides stop fighting to let him through.', dead: 'He was an old man who could barely fight. Nobody cheers. Your army’s morale falls.',
    after: { told: 'You disarmed %k, the father of a man you killed, and let him go home alive.', dead: 'You killed an old man who came to avenge his son. Your men won’t speak to you.', away: 'The father of a man you killed came looking for you. He was taken off the field.' },
  },
} as const;
export const LET = {
  stands: { come: ['That’s the man who spared me! I won’t fight him!', '%y! It’s %n! You let me live. I won’t raise a spear against you.', 'He let me live. I’m not fighting that man, whatever the captain says.'], dead: 'That was the man you spared. He had refused to fight you.', after: { stood: '%n, whom you spared on the %d day, refused to fight you. Some of his comrades refused as well.', dead: 'You spared %n on the %d day. Today he refused to fight you, and you killed him anyway.' } },
  steps: { come: ['Get back! He’s mine! ... Now get up and run. You spared me. We’re even.', 'Leave him! He’s dead! ... Lie still. When they’ve gone, run.'], after: { stepped: '%n, whom you spared on the %d day, told his comrades you were dead. He saved your life.' } },
} as const;
/** and on the last night */
export const GATE = ['%n is one of the guards at the gate. You spared him once. He’s holding the gate open for you.', '%n is guarding the gate with the Greeks. You spared him once. He’s sending his own men the wrong way.'] as const;
