// What's said when one goes along.
export const MATTER = {
  dressing: {
    title: 'Paris Goes to Battle', open: '', start: 'Walk in front of me, will you? They hate me less when I’m not alone.',
    jeers: ['There he goes! The man who started the war!', 'My son died for you, Paris!', 'Look at him! Not a mark on that armour!', 'Finally going to fight, are you?', 'My children are starving because of you!', 'Give her back and end this!'],
    stops: [
      { ask: 'I’ve left my spare bowstring at the house. I should go back for it.', say: ['“It’s in your belt”', '“Nobody will notice”', '“Coward”'], ok: 0, yes: 'So it is. All right, I was stalling. Keep walking.', no: 'You’re not helping. I’m going back for it.' },
      { ask: 'They all hate me. You can see it in their faces.', say: ['“They love you, really”', '“They have good reason”', '“Don’t look at them”'], ok: 1, yes: 'Yes. They do. At least you’re honest with me. Come on.', no: 'Don’t lie to me. I can hear what they’re shouting.' },
      { ask: 'If I die today, does the war end?', say: ['“Yes”', '“Hector would weep”', '“Stay alive and end it yourself”'], ok: 2, yes: 'End it myself. ... Maybe I still can. Let’s go.', no: 'That’s what I thought. Then why should I go down there at all?' },
    ],
    knife: 'Paris! My brother Ilioneus died in your war! He was all the family I had!', see: 'He has a knife. The whole street has seen it, and nobody is going to stop him.', did: 'It’s done. That was for Ilioneus. ... It doesn’t bring him back.', asks: 'Let him up. ... I remember Ilioneus. He gave me his cloak one night on the wall. I’m sorry. I’m so sorry.', dead: 'You killed him. ... He only wanted justice for his brother. And they all saw it.',
    todo: [{ id: 'down', text: 'Escort Paris to the gate', why: 'Paris is supposed to fight today, and he’s afraid. The people of Troy hate him. Get him to the gate, and don’t let him turn back.' }],
    ends: ['Paris spared the man who tried to kill him, and gave him work in the palace. Then he went out and fought in the front rank all day. The people have noticed.', 'Paris reached the gate and fought. But the people saw you kill a grieving man to protect him. As you came back, they shut their doors on you.', 'Paris is dead, stabbed in the street by one of his own people while nobody tried to help. Hector carried his body back to Helen. By night the Greeks had heard the news.'],
  },
  mares: {
    title: 'Stealing the King’s Horse', open: '', start: 'Stay low, and follow me. If they see us, we’re dead.', sentry: 'You there! Stop! Guards!', got: 'There she is. That’s the best horse in Troy. Get a rope on her.', bites: 'The mare is frightened, and she’s pulling back on the rope. Calm her down before the guards hear.', awake: 'The mares! There are Greeks in the king’s stables!', home: 'We did it! The king’s own mare! Wait till the army sees her.',
    todo: [{ id: 'in', text: 'Get to the horses', why: 'You and Diomedes are inside Troy, in the king’s stable yard. Guards are on patrol. Don’t let them see you.' }, { id: 'mare', text: 'Catch the white mare', why: 'She’s the best horse in the king’s stable. Put a rope on her.' }, { id: 'out', text: 'Lead the mare to the tunnel', why: 'The tunnel you came in by is the only way out. Keep her calm, or she’ll wake the guards.' }],
    ends: ['You and Diomedes got King Priam’s best mare out of Troy without waking a single guard. The Greek army is cheering you both.', 'The guards woke, and you had to fight your way out. But you and Diomedes got King Priam’s best mare back to the Greek camp.', ''],
  },
  offer_: {
    title: 'Antenor Speaks for Peace', open: '', start: 'Trojans! This war can end today! Give Helen back, and the Greeks will go! ... Stay close to me, friend. They mean to stop me.', mob: ['Shut the old man up!', 'How much are the Greeks paying you?', 'Get him off those steps!', 'He had Menelaus as a guest in his house! He’s a traitor!', 'You! Get out of the way!'], shoved: ['Take your hands off me! I will be heard!', 'You can knock me down, but I’m going to finish!', 'I can’t take much more of this. Keep them back!'],
    todo: [{ id: 'stand', text: 'Protect Antenor until he finishes his speech', why: 'Antenor is asking Troy to give Helen back and end the war. Paris’s friends want to silence him. Use your fists, not weapons, or there’ll be a riot.' }],
    after: ['Antenor has finished his speech. The crowd is silent. Then a man at the back shouts, “He’s right!”', '“He’s right!” somebody shouts, and others join in. Antenor is bruised, but they heard him.', 'They’ve dragged Antenor off the steps before he could finish. The crowd goes home.'],
    ends: ['Nobody laid a hand on Antenor, and all of Troy heard him. Paris agreed to send back Helen’s treasure, but not Helen. The Greeks refused it. The people know now that you stood up for peace.', 'Antenor was knocked about, but he finished. The city voted to send back Helen’s treasure, and the Greeks refused it. At least somebody has said out loud that this war should end.', 'Antenor never finished his speech. He doesn’t leave his house now. Nobody else in Troy dares to speak for peace.'],
  },
} as const;
export const WENT = { lost: 'You were beaten unconscious, and your friends carried you home. You failed.' } as const;
