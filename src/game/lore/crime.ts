// What is said when somebody draws a sword among people who haven’t got one, and what is said about it afterwards. Always two lists: by the ships, and in the city.
type Two = readonly [readonly string[], readonly string[]];

/** {block} and the like are keys. */
export const HOLD = {
  how: 'Hold {block} to draw your weapon.', soon: 'Keep holding {block} to draw your weapon. People here will be afraid of you.', fists: 'Keep holding {block} to raise your fists. People here will be afraid of you.',
  out: 'Your weapon is drawn. You can hurt anyone here. Stand still and hold {block} to put it away.', back: 'Keep holding {block} to put it away.', near: 'The guards are too close. Surrender your weapon, or fight.', away: 'You’ve put your weapon away.',
  knees: '{use}: kill. {heal}: rob. {lock}: take prisoner. Walk away to spare them.', knees_robbed: '{use}: kill. {lock}: take prisoner. Walk away to spare them.', full: 'You can’t take any more prisoners.',
  drive: 'Your prisoner walks in front of you. Get out of here to keep them.',
} as const;
export const USE = { lay: 'Surrender your weapon', go: 'Go with the guards', bar: 'Lift the bar', free: 'Let him go', freeW: 'Let her go' } as const;
export const GOAL = { told: 'Someone has gone for the guards', order: 'Surrender, or fight', fight: 'Escape from the guards', search: 'Stay out of sight', out: ['Past the ditch', 'The gate'], note: { told: 'They’re on their way.', order: 'They’re waiting for your answer.', fight: 'Get out, or get out of sight.', search: 'They’re searching for you.' } } as const;

/** as it is drawn */
export const DRAWN: Two = [
  ['Everyone stops talking. They’re staring at your weapon.', 'The men at the fire get to their feet and back away.', 'Someone shouts a warning.', 'They’re your own men, and they’re afraid of you.'],
  ['The people in the street start to run.', 'Doors are slammed all along the street.', 'A mother picks up her child and runs.', 'Someone screams. They think the Greeks are inside.'],
];
export const PUT_UP: Two = [['You put your weapon away. The men are still watching you.', 'You put it away. Nobody comes any closer.'], ['You put your weapon away. The street stays empty.', 'You put it away. People watch you from behind their doors.']];
/** what the first ones shout */
export const SEEN: Two = [
  ['He’s drawn on us! He’s drawn on us!', 'Get the guards!', 'Put it down! We’re your own men!', 'Run! He’s one of ours, and he’s gone mad!', 'Get back! Get away from him!', 'Everyone out! Run!', 'Sentries! Over here!', 'He’s going to kill someone!'],
  ['Inside! Bar the door!', 'He’s got a sword!', 'Get the guards! Run to the gate!', 'Leave it! Leave everything, and run!', 'They’re in the city! No, he’s one of ours!', 'Gods help us, he’s going to do it!', 'Don’t go near him! Go round!', 'Somebody stop him!'],
];
export const PLEAD: Two = [
  ['I’m not armed. Please. I only mend the nets.', 'I’ve lived through nine years of this. Don’t kill me now.', 'What did I do? Tell me what I did.', 'I’m on your side. Please.', 'Look, my hands are empty. Look.', 'I’ve got a son at home. Please.', 'Take whatever you want. Just let me live.', 'Don’t. Please don’t.'],
  ['I’ve got children. Please.', 'My mother’s upstairs. She can’t walk. She needs me.', 'I carried water for your men. Please.', 'Take what’s in the house. Take all of it.', 'I won’t tell anyone. I swear it.', 'We’re Trojans. We’re your own people.', 'Wait. Please, wait.', 'My son’s fighting on the wall. He’s fighting beside you.'],
];
/** the few who don’t run */
export const BRAVE: Two = [
  ['Come on, then. I’m not afraid of you.', 'You won’t touch these men while I’m standing.', 'Nobody else will stop you? Then I will.', 'I was at the landing. You don’t frighten me.', 'That’s enough. Give me the sword.', 'You’re a disgrace to this army.'],
  ['Not in my street.', 'We’ve held out for ten years. I’m not going to run from you.', 'Get behind me, all of you!', 'You want to kill someone? Try me.', 'I’ve already buried two sons. You can’t frighten me.', 'Put it down, or I’ll kill you with it.'],
];
export const ROBBED: Two = [['That was my brother’s. He’s dead. Please leave me that.', 'We’re on the same side, and you rob me.', 'That took me nine years to earn.', 'And tomorrow I have to stand beside you in the line.'], ['You’re no better than the Greeks.', 'That was all I had to feed them with.', 'You have it. Now go.', 'I hope the gods saw you do that.']];
export const TAKEN: Two = [['Where are you taking me?', 'I’ll walk. Don’t hit me.', 'My friends will come after me.', 'What are you going to do to me?'], ['Let me say goodbye to my family.', 'Nobody will know where I am.', 'I’ll walk. Take your hands off me.', 'Please don’t give me to the Greeks.']];
export const FREED: Two = [['You’re letting me go?', 'Thank you. I won’t say a word.'], ['You’re letting me go? Thank you.', 'I can go home? I can go?']];
export const LED_OUT: Two = [['You take {n} out past the ditch as your prisoner. Nobody stops you.', '{n} walks out in front of you with tied hands. The sentry sees it, and he says nothing.'], ['You take {n} out through the gate as your prisoner. People are shouting from the wall.', '{n} walks out of the gate in front of you with tied hands, and looks back once at the city.']];
/** the one who comes round the corner afterwards */
export const FOUND: Two = [
  ['Over here! There’s a man down!', 'Who did this? Did anyone see who did this?', 'He’s bleeding. Get the surgeon!', 'Get up. Please, get up.', 'It wasn’t the Trojans. It was one of us.'],
  ['Help! Somebody help me!', 'He’s still warm. Who was here?', 'Don’t let his mother see. Stop her!', 'It happened inside the wall. It was one of us!', 'I was talking to him a moment ago.'],
];
export const MOURN: Two = [['He was going to go home this year.', 'He’s got a mother in Iolcus. Someone will have to tell her.', 'He was my friend. He was the best friend I had.', 'Help me carry him. Be careful.'], ['He lived through ten years of war, and one of our own killed him.', 'You close his eyes. I can’t.', 'He was only going for water.', 'Bring a cloth. Cover his face.']];

/** the watch */
export const WATCH = {
  coming: [['The guards are coming.', 'Armed men are running this way from the ships.', 'More guards are coming. They’ve called out a captain.', 'The whole camp is awake. They’re coming from both sides.'], ['The guards are coming.', 'Armed men are running down the street.', 'More guards are coming from the citadel.', 'They’ve sent men from every gate.']] as Two,
  order: [['Put your weapon down! On the ground, slowly!', 'That’s enough! Drop it and step back!', 'Drop it. I won’t tell you again.', 'Put it down, and nobody else gets hurt.', 'Drop it. I’ve fought beside you. Don’t make me kill you.'], ['Drop your weapon, soldier! There are families here!', 'On the ground with it! Now!', 'Stand still and open your hand!', 'Drop it, or you’ll die in this street.', 'Put it down! My sister lives in this house!']] as Two,
  plain: [['You. You’re coming with us. Keep your hands where we can see them.', 'That’s him. That’s the man. Take him.'], ['You there. Stand still. You’re under arrest.', 'That’s the man. Come with us, and don’t fight.']] as Two,
  charge: [['Take him!', 'He’s had his chance. Kill him!', 'Surround him! Both sides!'], ['Take him! Keep him away from the houses!', 'He won’t surrender. Kill him!', 'Shields up! Now!']] as Two,
  look: [['He was here a moment ago. Look under the ships.', 'Split up. Shout if you see him.', 'Search the tents. All of them.'], ['He was here a moment ago. Search the yards.', 'Look on the roofs.', 'You two, check the well. We’ll take the stairs.']] as Two,
  lost: [['He’s gone. Go back to the ditch.', 'He’ll be in the line tomorrow. We’ll find him then.'], ['He’s gone. Get back to the wall.', 'Let him go. I know his face now.']] as Two,
  up: [['Good. Now go back to your tent.', 'Thank you. I didn’t want to kill you.'], ['Good. Keep it put away.', 'Next time I won’t ask first.']] as Two,
  known: [['Wait. I know you. Stay where you are.', 'That’s him! He’s the one who did it!'], ['It’s him! Over here!', 'Don’t move. I know that face.']] as Two,
} as const;
export const LED: Two = [
  ['They take your weapon and march you through the camp. Men come out of their tents to look at you.', 'They keep you tied up until dawn. Then a captain cuts the rope. “We need every man who can fight,” he says. “It’s the only reason that you’re alive.”'],
  ['They take your weapon and march you down the main street to the gate. People shout at you as you pass.', 'They keep you in the gatehouse until dawn. Then a captain unlocks the door. “We need every man we’ve got,” he says. “It’s the only reason that you’re alive.”'],
];
export const CLEAR: Two = [['You’re past the ditch. They’ve stopped chasing you.', 'You’re out on the plain. Behind you they’re calling the names of the missing.'], ['You’re through the gate. They’re barring it behind you, and a woman is crying on the other side.', 'You’re outside the walls. They’re ringing the alarm bell in the city.']];

/** what is found on people: the thing, and what comes of it */
export interface Find { id: 'purse' | 'ring' | 'bread' | 'linen' | 'wine' | 'charm' | 'nothing'; say: string }
export const FINDS: Record<Find['id'], readonly string[]> = {
  purse: ['A purse with a little bronze in it.', 'A purse. It’s everything they had saved.', 'A little silver, sewn into a hem to keep it safe.'], ring: ['A ring. It’s hard to pull off.', 'A wedding ring on a string, worn round the neck.', 'A thin gold ring, worn smooth.'],
  bread: ['Bread, still warm. You eat it.', 'Half a loaf. It was meant for a family.', 'A barley cake. It was a whole day’s ration. You eat it.'], linen: ['A roll of clean linen. You can use it for bandages.', 'A folded cloth. It will do for a bandage.'],
  wine: ['A small skin of wine. It eases the pain.', 'Some wine. You drink it all.'], charm: ['A small clay horse. A child made it.', 'A bronze owl, to ask Athena for protection.', 'A lock of someone’s hair, wrapped in cloth.'], nothing: ['Nothing. They have nothing at all.', 'Only the clothes they’re wearing.'],
};
/** what somebody of a trade is sure to have on him */
export const CARRIES: Partial<Record<string, readonly Find['id'][]>> = { baker: ['bread'], cook: ['bread'], fishwife: ['purse', 'bread'], cloth_seller: ['purse', 'linen'], weaver: ['linen'], washerwoman: ['linen'], healer: ['linen'], dicer: ['purse', 'charm'], beggar: ['nothing', 'charm'], captive: ['nothing'], high_king: ['ring'], old_king: ['ring', 'wine'], king_priam: ['ring'], helen: ['ring'], andromache: ['ring', 'charm'], cassandra: ['charm'], priestess: ['ring', 'charm'], quartermaster: ['purse'], armourer: ['purse'], smith: ['purse'], widow: ['ring'], piper: ['wine', 'purse'], old_man_wall: ['ring', 'charm'] };

// ---------------------------------------------------------------- the next time you come by
/** said to you, or near you, or only done. What stands in ( ) is done. */
export const AFTER: Record<'thanked' | 'wary' | 'feared' | 'hated', Two> = {
  thanked: [
    ['You let him live. I heard about it. Thank you.', 'Sit down with us. There’s food.', 'My cousin’s alive because you stopped.', 'He told us that you had him at your mercy, and you let him go.', '(He makes room for you by the fire.)', 'It takes a strong man to stop. I won’t forget it.'],
    ['You could have killed her, and you didn’t. The whole street knows.', 'Take this. It isn’t much. You’ve earned it.', 'My mother prays for you every night.', 'He’s back at work. He’s alive, and that’s because of you.', '(A woman touches your arm as you go by, and thanks you.)', 'You’re the one who showed mercy. I wanted to see you.'],
  ],
  wary: [
    ['(He stops talking and watches you go past.)', 'People are saying that it was you.', 'Are you all right today? You won’t do anything?', '(He moves away from you.)', 'Keep your hands where I can see them.', 'Someone was attacked. You’d know about that.', '(Two men go quiet until you’ve gone by.)', 'Keep that sword on your belt.'],
    ['(She calls her children inside.)', 'Someone’s been attacking people here. Was it you?', 'You won’t draw that in here, will you?', '(He steps back into his doorway to let you pass.)', 'I didn’t see anything. I won’t say anything.', '(A man crosses the street to avoid you.)', 'Please, just keep walking.', 'We’re supposed to be safe in here.'],
  ],
  feared: [
    ['(He gets up and leaves as soon as he sees you.)', 'Take what you want. I won’t stop you.', '(The men at the fire stop talking.)', 'Don’t look at him. Don’t say anything.', 'I didn’t tell them it was you. I swear it.', '(He reaches for his spear, and keeps his hand on it.)', 'He was going home in the spring. You killed him.', '(They’ve set a guard on this tent, because of you.)'],
    ['(You hear a door being barred.)', 'We’ve got nothing left. Please go away.', '(Someone closes the shutters as you come near.)', 'Please don’t hurt me. I’ve got two children.', 'That’s him. Don’t point at him.', '(She drops her basket and runs.)', 'He came to this well every morning. You killed him.', '(They’ve tried to wash the blood off the stones.)'],
  ],
  hated: [
    ['(He spits at your feet.)', 'One day I’ll be standing behind you in the line. Think about that.', 'That’s where he used to sit. Get away from it.', 'We came here to kill Trojans. You killed one of us.', '(They all turn their backs on you.)', 'How can you show your face here?', '(Someone throws a stone at you.)', 'His brother’s looking for you. I told him which tent is yours.', 'Murderer.', 'If you’re wounded out there, don’t call for us. Nobody will come.'],
    ['(She spits at you, and she doesn’t step aside.)', 'The Greeks kill us from outside. You do it from inside.', 'That’s his mother over there. Go and look her in the face.', '(The name of the dead man has been cut into the wall.)', 'When they break in, I hope they find you first.', 'Nobody in this street will sell you anything.', '(A jar smashes beside you. It was thrown from a roof.)', 'I showed my son your face. I told him what you did.', '(They don’t run from you now. They stand in their doors and stare.)', 'Priam should have you hanged.'],
  ],
};
/** from behind the counter */
export const SHUT: Two = [['I’m not serving you.', 'Go away. We don’t want you here.', 'I’ve got nothing to say to you. Try someone else.', '(He covers the food and turns his back.)', 'After what you did? No.', 'He was my friend. Get out.'], ['We’re closed.', 'I’ve got nothing for you.', '(She covers the food with a cloth, and she doesn’t look at you.)', 'I don’t want your money.', 'Ask someone who doesn’t know what you did.', 'Get away from here, or I’ll call the guards.']];
/** when somebody’s place is empty */
export const EMPTY: Two = [['His place by the fire is empty. Nobody has moved his things.', 'The man who used to sit here is dead.'], ['The stall is closed. Someone has left a lamp burning on it for the dead.', 'Nobody lives here now. The neighbours have left flowers on the step.']];
/** The same said of a woman. */
export const ofHer = (s: string) => s.replace(/\b(He|he|Him|him|His|his|man)\b/g, (w) => ({ He: 'She', he: 'she', Him: 'Her', him: 'her', His: 'Her', his: 'her', man: 'woman' })[w]!);
