// The Song: eighteen parts, told from the ships and from the wall by turns. An old singer is telling it, long afterwards,
// and when it goes wrong he stops, and says how it went.
import { C, E, type Episode, q, rows } from './episode.ts';
import { LATER } from './later.ts';
import { OTHERS } from './other.ts';

export { C, E };
export type { Choice, Cue, Episode, Objective, Option } from './episode.ts';

const FIRST_TWELVE: readonly Episode[] = [
E(1, 'landing', 'The Landing at Troy', 'achaean', 'argive', 'dawn', 'battle', 'the beach', 'the landing',
`The first day of the war. A thousand Greek ships have reached the coast of Troy, and the Trojan army is waiting on the beach. A priest has said that the first man ashore will die, so nobody will jump. You're a spearman in the ship of Protesilaus. He was married two months ago. He looks at his men, and then he climbs on to the rail himself. If you don't follow him, he'll be alone out there. Take the beach, or the whole fleet has nowhere to land.`,
`jump | Jump into the water | Protesilaus has gone first. Don't let him fight alone.
sand | Reach the beach | The Trojans are throwing stones and spears. Keep your shield up.
tide | Hold the beach | The next ships can't land until you've cleared a space for them.
dune | Take the top of the dune | Their archers are up there. Drive them off it.
body | Bring back Protesilaus's body | He was the first to die. Don't leave him in the water.`,
`jump | Protesilaus | If nobody else will go, I will. Follow me!
sand | A rower | Don't stop in the water! Get to the beach!
tide | An older man | Shields together! Hold them here!
dune | A Trojan | Drive them back into the sea!
body | A rower | He was only married two months. Who's going to tell her?`,
[C('horn', 'dune', `The old man who sounded the alarm is still on top of the dune. He's unarmed, and he's too tired to run. He holds out his horn to you with both hands.`,
`horn_spared | Take the horn and let him go | He runs for the city. By tonight they'll know how many of you there are, and that you spared him.
horn_killed | Kill him | He dies without a word. You take the horn. He could have warned the city, and now he won't.`)],
{ won: `The beach is yours, and the fleet is landing. Protesilaus is the first man you bury in Troy, and there are two hundred more beside him. In the evening you see the city for the first time. The walls are higher than anyone told you. "A few months," says the man next to you. "We'll be home before winter." The war will last for ten years.`,
lost: `You die in the shallows, a few steps from the beach. Behind you the ships are pulling back, because nobody has cleared a place for them to land. Protesilaus died for nothing. Somebody has to hold that sand. Try again.` }),

E(2, 'until_dark', 'Hector Against Ajax', 'trojan', 'hector', 'dusk', 'duel', 'the open ground between the armies', 'the champions’ duel',
`You're Hector, prince of Troy and commander of its army. The two sides have been fighting since dawn, and hundreds are dead. You've stopped the battle and offered to fight their best man alone. If you win, their army loses its nerve. If you die, the city has lost its commander, and your wife is watching from the tower. The Greeks have drawn lots. Their man is Ajax, the biggest and strongest soldier they have, after Achilles.`,
`ring | Go out and meet Ajax | Both armies are watching. So is your family.
shield | Get past his shield | It covers his whole body. Attack the sides and the legs.
stone | Stay on your feet | He's throwing rocks. Get out of the way.
mend | Get another shield | Yours is broken. One of your men is holding out his own.
dark | Fight until nightfall | The heralds will stop the duel when it gets dark. Stay alive until then.`,
`ring | Ajax | I'm Ajax. I hold the line here. Come and try to move me.
shield | Ajax | You're strong. Come on, hit me again.
stone | A Trojan | Get up, Hector! Get up!
mend | Ajax | Take the shield. I won't kill an unarmed man.
dark | The heralds | Stop! It's too dark to fight. You've both proved your courage.`,
[C('gift', 'dark', `The heralds have ended the duel. Neither of you has won. Ajax lowers his spear. "You're the best man I've ever fought," he says.`,
`gave_sword | Give him your sword | He takes it, and he gives you his belt in return. Two enemies have exchanged gifts in front of both armies. For one night nobody fights.
kept_sword | Salute him and leave | He salutes you. You won't forget him. Next time, one of you will have to kill the other.`)],
{ won: `Nobody won, but you stood up to Ajax until dark, and the whole army saw it. The men reach out to touch you as you walk back through the gate. There's a cut on your neck where his spear came through your shield. Another inch and you'd be dead. You cover it before you go home, so that Andromache won't see. Tomorrow the fighting starts again.`,
lost: `Ajax stands over you, and his army is cheering. Behind you the Trojans are already running for the gate. Without you there's nobody to lead them. Hector can't die here. Get up, and fight him again.` }),

E(3, 'two_husbands', 'Menelaus Against Paris', 'achaean', 'menelaus', 'noon', 'duel', 'the fig tree', 'the duel of the two husbands',
`You're Menelaus, king of Sparta. Paris came to your house as a guest, and he ran away with your wife, Helen. That's why this war is being fought. Now he has agreed to fight you alone. Both armies have sworn an oath: the winner keeps Helen, and everyone else goes home. A hundred thousand men have put down their weapons to watch. If you kill him today, the war is over, and nobody else has to die for you.`,
`paris | Kill Paris | He's fast, but he's afraid of you. Stay close to him.
crest | Drag him to your lines | He's down. Pull him by the helmet before he gets up.
gone | Find Paris | The strap broke, and he's escaped. He can't be far.
truce | Get back to your shields | A Trojan archer has shot at you and broken the truce. The war is on again.
wall | Attack the wall by the fig tree | The wall is lower here. Get your men up it while they're angry.
ladder | Defend the ladder | Your men are climbing. Keep the Trojans away until the retreat is sounded.`,
`paris | Paris | She came with me because she wanted to, Menelaus.
crest | A Greek | You've got him! Don't let go!
gone | Agamemnon | Where is he? My brother won! You all saw it!
truce | The healer | The arrow's stuck in your belt. It isn't deep. You'll live.
wall | Agamemnon | They broke their oath! To the wall!
ladder | A man on the ladder | They're dropping stones! Keep the ladder steady!`,
[C('strap', 'crest', `Paris is on his back. You've got him by the helmet, and the strap is choking him. Your sword is in your other hand. Your own lines are thirty paces behind you.`,
`husband_sword | Kill him here | You let go with one hand to draw the sword. The strap breaks, and your blade hits the ground. When the dust clears, he's gone.
husband_drag | Drag him to your army | You drag him twenty paces, and your whole army is cheering. Then the strap breaks. You're holding an empty helmet, and he's gone.`)],
{ won: `You beat Paris in front of everyone, and it changed nothing. He got away, the Trojans broke the truce, and your attack on the wall failed. A hundred men died at the foot of it. You still have his helmet. While you were fighting, there was a woman in white standing on the tower. You didn't dare to look up. You knew that it was Helen.`,
lost: `Paris stands over you. He's as surprised as anyone. The Trojans are cheering, and Helen will stay with him for ever. Ten years of war, and you've lost to the man who robbed you. That can't be how it ends. Fight him again.` }),

E(5, 'fire', 'Burn the Ships', 'trojan', 'trojan', 'night', 'night', 'the ships', 'the night of the fire',
`You're a Trojan soldier. For nine years your city has been under siege, and tonight you finally have a chance to end it. Achilles has quarrelled with his king and refuses to fight. Hector has brought the whole army across the plain, right up to the Greek camp. If you burn their ships, they can't stay, and they'll have no food and no way home. You're carrying a pot of burning coals. Stay close to Hector, get through the gate, and set fire to the ships.`,
`ditch | Cross the ditch | It's full of stakes. Find the gap that they use themselves.
gate | Protect Hector at the gate | He's going to break it down with a rock. Keep them away from him.
ships | Reach the first ship | Don't stop to fight. Get to the hull.
fire | Set the ship on fire | Start at the stern. It's covered in pitch.
hold | Keep them away from the fire | They'll try to put it out. Hold them off until it spreads.
out | Get back across the ditch | Achilles' men have come out against you. Run!`,
`ditch | The man on your left | I'm all right. I'm just frightened. Keep going.
gate | Hector | Cover me! I'm going to break it down!
ships | A Greek | Wake up! They're inside the camp!
fire | Ajax, from the deck above | Get away from the ships! I'll kill every one of you!
hold | Hector | Bring more fire! Burn them, and the war's over tonight!
out | A Trojan | It's Achilles! Achilles has come out! Run!`,
[C('rower', 'fire', `There's an old man asleep under the ship, one of their rowers. He's unarmed. In a few moments the whole ship will be on fire.`,
`woke_rower | Wake him up | He sees the torch in your hand, and he understands. He runs. You could have left him to burn, and he knows it.
left_rower | Leave him there | You set fire to the ship. You hear him wake up, and then you hear him screaming. You tell the others that you didn't know he was there.`)],
{ won: `You burned one ship before they drove you back. In the city they saw the flames, and people wept and sang in the streets. For the first time in nine years they believed that the Greeks could be beaten. But the man who drove you back was wearing Achilles' armour. If Achilles is fighting again, there won't be another chance like this one.`,
lost: `You're killed beside the ships, and your fire goes out in the sand. The Greeks still have their fleet. Tomorrow they'll be back at your walls. Somebody has to get through with that torch. Try again.` }),

E(6, 'borrowed_armour', 'Patroclus in Achilles’ Armour', 'achaean', 'patroclus', 'gold', 'battle', 'the ships', 'the fight at the ships',
`You're Patroclus, and Achilles is your closest friend. He has refused to fight ever since the king insulted him. Now the Trojans are burning the ships, and your own men are dying while he sits in his tent. You begged him to lend you his armour, and he agreed. If the Trojans think that you're Achilles, they'll run. He made you promise one thing: drive them off the ships, and then come back. Don't follow them to the city.`,
`ships | Drive the Trojans off the ships | They think that you're Achilles. Attack before they find out.
ditch | Chase them across the ditch | They're running. Don't let them form up again.
caught | Rescue Eurypylus | He ran out to warn you, and the Trojans have surrounded him.
sarpedon | Fight Sarpedon | The king of the Lycians hasn't run. Kill him, and his men will break.
back | Go back to the ships | You promised Achilles. But the gate of Troy is right in front of you.`,
`ships | A Greek | It's Achilles! Achilles has come back!
ditch | Automedon | That's far enough! He told you to turn back!
caught | Eurypylus | Behind you! They're all round us!
sarpedon | Sarpedon | You're not Achilles. Who are you?
sarpedon | A Lycian | The king's down! Don't let them take his body!
back | Automedon | Patroclus! It's time to go back!
back | Hector | Turn round. I want to see who you are.`,
[C('promise', 'back', `The ships are safe. The Trojans are running, and there's nobody between you and the gate of Troy. You could end the war tonight. You promised Achilles that you'd turn back.`,
`kept_promise | Turn back | You do as you promised. But you've come too far. Hector is between you and the ships, and he's seen that you aren't Achilles.
broke_promise | Attack the wall | Three times you climb the wall, and three times you're thrown down. The fourth time you can't get up quickly enough. Hector is waiting for you.`)],
{ won: `Somebody hits you from behind, and the helmet falls off. Everyone can see your face. Hector drives his spear into you. You tell him that Achilles will kill him for this, and he doesn't answer. You saved the ships, and thousands of men are alive because of you. Achilles is standing at the door of his tent, waiting for you to come home. Nobody has told him yet.`,
lost: `You're killed among the burning ships, in armour that wasn't yours. The Greeks see Achilles fall, and they lose all hope. The army is finished. You came out here to save them. Try again.` }),

E(7, 'river', 'The Retreat Across the River', 'trojan', 'trojan', 'storm', 'battle', 'the ford of the Scamander', 'the slaughter at the river',
`You're a Trojan soldier. Hector killed Patroclus, and now Achilles has come back to the war to avenge him. Nobody can stop him. There were two hundred men in your company this morning, and he's killed most of them. The rest of you are running for the ford across the Scamander. It has rained all night, and the river is in flood. Men in armour are drowning. The city is on the other side. Get across, and bring back as many as you can.`,
`run | Run to the ford | Don't try to fight Achilles. Nobody has survived it.
haul | Pull three men out of the river | Their armour is dragging them under. Get hold of them.
rope | Hold the rope | It's tied to a tree. Forty men need it to get across.
face | Hold off Achilles | You can't beat him. Stay alive until the others have crossed.
bank | Reach the far bank | The river's rising fast. Go now!`,
`run | A Trojan | Drop your shield and run! He's right behind us!
haul | A man in the water | My leg's caught! Help me!
rope | An old soldier | One at a time! Hold on to the rope!
face | Achilles | You're not running. Good. Then you can die first.
bank | A man on the bank | The river's rising! Get out of the water!`,
[C('hand', 'rope', `One of Achilles' own men has fallen into the river. His armour is pulling him under, and he's reaching out for your hand. You've only got one rope, and your own men are still in the water.`,
`pulled_enemy | Pull him out | You drag him on to the bank. He looks at your shield, and he sees that you're a Trojan. "Why?" he says. You don't answer. He goes back to his own side.
let_sink | Let him drown | You throw the rope to a Trojan. When you look round, the man has gone under. You tell yourself that you had no choice.`)],
{ won: `The flood drove Achilles back. Forty-one of you reach the city, out of two hundred. The women are waiting at the gate, and they look at every face as you go in. Some of them keep waiting after the last man has gone through. Hector is still outside, holding the gate open for the stragglers. Achilles is coming, and there's nothing between them now.`,
lost: `The river takes you, and the rope goes with you. The men who were holding on to it are swept away. Achilles is still killing on the bank. Forty men can live if somebody holds that rope. Try again.` }),

E(8, 'gate', 'Achilles Against Hector', 'achaean', 'achilles', 'noon', 'duel', 'the Scaean Gate', 'the duel at the gate',
`You're Achilles. Hector killed Patroclus, the friend you loved more than anyone in the world. You haven't eaten or slept since. You've driven the whole Trojan army back into the city, and the gate has been shut. One man is still standing outside it. It's Hector. He stayed so that his men could get in. He's wearing the armour that he took from Patroclus's body, and it's yours. His father is on the wall, begging him to come inside. Kill him.`,
`call | Challenge Hector | He's waiting in front of the gate.
round | Chase him down | He's running. Three times round the walls. Don't let him reach the gate.
stand | Fight Hector | He's wearing your old armour. You know where its weak points are.
throat | Finish him | There's a gap in the armour at the throat.`,
`call | Hector | Swear to me that the winner will give back the body.
round | From the wall | Hector! Come inside! Please!
stand | Hector | I won't run from you any more. Let's finish it.
throat | Hector | Please. Send my body home. My father will pay you anything.`,
[C('body', 'throat', `Hector is dying. He asks you to give his body back to his parents. They can see everything from the wall.`,
`body_dragged | Tie him to your chariot | You drag his body round the city, in front of his father, his mother and his wife. It doesn't bring Patroclus back. You do it again the next day.
body_left | Leave him on the ground | You walk away. Your men carry him back to the camp, and he lies there unburied. You won't touch him, and you won't let anyone take him home.`)],
{ won: `The whole city is screaming. Hector's wife runs along the wall, and she sees you, and she sees him, and she falls down. You've killed the man who killed Patroclus. You thought that it would help. You go back to the camp and sit down beside your friend's body, and nothing has changed. He's still dead.`,
lost: `Hector has killed you, and he can hardly believe it. The Trojans are pouring out of the gate, cheering. Patroclus lies unavenged in your tent. You swore that you'd bring him Hector's head. Get up.` }),

E(9, 'old_king', 'Priam Goes to Achilles', 'trojan', 'priam', 'night', 'walk', 'the plain by night', 'the walk to the ships',
`You're Priam, king of Troy. Achilles killed your son Hector eleven days ago, and he has kept the body. He won't let you bury it. Tonight you've decided to go to him yourself, unarmed, with a cart full of gold, and beg. Your wife and your sons say that he'll kill you. He probably will. Two miles of open plain and the whole Greek camp lie between you and his tent. Hector is lying on the ground out there. Bring him home.`,
`load | Load the cart | Gold, robes and cups. Take everything that might persuade him.
ford | Cross the ford | It's dark. Go slowly, and stay with the cart.
sentry | Get past the sentries | A young man has offered to guide you. You'll have to trust him.
camp | Go through the enemy camp | These are the men who killed your sons. Don't wake them.
tent | Find Achilles' tent | It's the tallest one, built of logs.
ask | Ask him for your son | He killed Hector. You have to beg him.`,
`load | Hecuba | He's a murderer. He'll kill you too. Please don't go.
ford | The young man | You shouldn't be out here alone, sir. I'll take you to him.
sentry | A sentry | Did you hear something? No. It's nothing.
camp | A soldier, asleep | Is it time to get up?
tent | Achilles | Priam? How did you get in here?
ask | Achilles | Get up. Please. You shouldn't be on your knees to me.`,
[C('plea', 'ask', `Achilles is staring at you. He's much younger than you expected, and he's been weeping. His sword is within reach. He's waiting for you to speak.`,
`spoke_father | Speak about his father | "You have a father at home," you say. "He's as old as I am, and he's waiting for you. My son will never come home." Achilles starts to weep. So do you.
kissed_hands | Kiss his hands | You kneel, and you kiss the hands that killed your son. "Nobody has ever had to do what I'm doing," you say. Achilles can't look at you. He helps you to your feet.`)],
{ won: `Achilles has given you your son. He had the body washed and wrapped, and he lifted it into the cart himself. He's promised you eleven days without fighting, so that you can bury him. You're on the road home, and it's nearly dawn. Your daughter Cassandra sees you from the tower, and she cries out, and the whole city comes down to the gate to meet Hector.`,
lost: `The sentries have caught you and sent you back. Hector is still lying in the dirt outside Achilles' tent. Nobody else will go. You're his father. Turn the cart round and try again.` }),

E(10, 'games', 'Funeral Games for Patroclus', 'achaean', 'argive', 'morning', 'games', 'the beach', 'the funeral games',
`You're a Greek soldier. Yesterday the army burned the body of Patroclus. Today Achilles is holding games in his honour, as the custom is, with prizes for the winners. There's a truce, and for one day nobody will be killed. These men have fought beside each other for nine years, and most of them have lost friends. Achilles is sitting by himself. He hasn't spoken much. Compete for Patroclus, and win if you can.`,
`race | Win the foot race | Out to the wrecked chariot and back.
wrestle | Wrestle with Epeius | Best of three falls. He's bigger than you are.
bow | Hit the dove | It's tied to the top of a mast.
spear | Win the spear throw | The longest throw takes the prize.
quarrel | Stop the fight | Two men are about to come to blows over second place.`,
`race | Nestor | Patroclus would have beaten every one of you!
wrestle | Epeius | I don't want to hurt you. But I'm going to win.
bow | Teucer | It's moving. Aim in front of it.
spear | A Myrmidon | Patroclus used to win this every year.
quarrel | Achilles | That's enough. Nobody fights today. Not at his funeral.`,
[C('dove', 'bow', `The dove is flying in circles at the end of its cord. The whole army is watching you. You can hit the bird, or you can cut the cord.`,
`freed_dove | Shoot the cord | The cord breaks, and the dove flies away over the sea. The men go quiet, and then they cheer. Every one of them wants to go home.
shot_dove | Shoot the bird | You hit it cleanly, and it falls. The men applaud. You've won the prize.`)],
{ won: `You won, and Achilles gave you the prize himself. "He'd have liked you," he said. Tonight the men are sitting round the fires, talking about Patroclus and laughing at the things he used to say. Achilles has walked off along the beach by himself. Tomorrow the truce ends, and all of you will be back in the line.`,
lost: `You came last. The men cheered you anyway, and Achilles gave you a prize for finishing. "Patroclus never laughed at anyone who lost," he said. It's the first time today that he's said the name. You can try again.` }),

E(11, 'queen', 'The Queen of the Amazons', 'trojan', 'penthesilea', 'dawn', 'battle', 'the tomb of Ilos', 'the ride of the Amazons',
`You're Penthesilea, queen of the Amazons. You killed your own sister in a hunting accident, and you can't forgive yourself. Troy needed help, so you came, with twelve of your best warriors. Hector is dead, and the city has given up hope. You've promised King Priam that you'll kill Achilles. This morning you're leading the Trojans out against the Greek line. Break it, drive them back to their ships, and find him.`,
`out | Lead the army out | The men are tired and beaten. Go in front, where they can see you.
break | Break the enemy line | They're drawn up by the tomb. Hit them before they're ready.
ships | Fight your way to the ships | They're running. Don't let them stop.
riders | Rescue your warriors | Clonie is down, and the Greeks have surrounded her.
him | Fight Achilles | He's come out to stop you. This is what you came for.`,
`out | A woman at a door | Kill him for us! Kill him for Hector!
break | A Greek | They're women! No, hold the line! Hold it!
ships | Bremusa | They're running! To the ships!
riders | Clonie | Leave me! Go after Achilles!
him | Achilles | You've done enough. Go home. I don't want to kill you.`,
[C('helmet', 'him', `Achilles has lowered his spear. He's offering to let you go. Both armies have stopped to watch.`,
`queen_unhelmed | Take off your helmet | You want him to see who he's fighting. He looks at your face, and he hesitates. Then you raise your axe, and he has to fight.
queen_fought | Refuse, and attack | "I didn't come here to go home," you say. You go straight at him. Nobody has ever fought him harder.`)],
{ won: `You fought Achilles longer than anyone else has. He killed you, and he caught you as you fell. When he took off your helmet he was silent, and then he wept. He wouldn't let his men strip your armour. He sent your body back to Troy with all your warriors, and Priam buried you beside the kings of the city. For one morning you'd driven the whole Greek army back to the sea.`,
lost: `You're killed before you reach Achilles, and the Trojans run for the gate without you. You promised Priam his life. Your sister's death is still on your hands. Get up, and break that line.` }),

E(17, 'horse', 'Inside the Wooden Horse', 'achaean', 'ithacan', 'night', 'night', 'the horse, inside the walls', 'the night of the horse',
`You're one of thirty Greek soldiers hidden inside a wooden horse. The army has pretended to sail home and left the horse on the beach as an offering. The Trojans have dragged it into their city. They think that the war is over, and they've been drinking all night. If one of you makes a sound, they'll burn you alive in here. When the city is asleep, climb out, open the gate, and let the army in. It's hiding with the fleet behind the nearest island.`,
`still | Keep still | Someone is walking round the horse and listening. Don't make a sound.
mouth | Keep Anticlus quiet | He's going to answer her. Cover his mouth.
latch | Open the hatch | The latch is stuck. Force it, quietly.
street | Reach the gate | Stay in the dark. Most of the guards are drunk.
bar | Open the Scaean Gate | Deal with the guard first. Then lift the bar.
light | Signal to the fleet | Raise the torch. The army is waiting for it.`,
`still | Odysseus | Nobody move. Nobody breathe.
mouth | Helen | Anticlus? It's your wife. Are you in there? Answer me.
latch | Epeius | It's stuck. The wood's swollen. Help me push.
street | A drunken man | Is the war over? They told me that it's over!
bar | The gate guard | Who's there? Stop! Who are you?
light | Odysseus | There's the signal. They're coming. Get ready.`,
[C('guard', 'bar', `The gate guard has fallen asleep on his bench. He's an old man with big hands. If he wakes up and shouts, you're all dead.`,
`bound_guard | Tie him up and gag him | He wakes up and sees who you are. He can't shout. He watches you lift the bar, and he's weeping.
killed_guard | Kill him in his sleep | He never wakes up. You drag him away from the gate, and you lift the bar.`)],
{ won: `The gate is open. For ten years nobody could break it down. The army comes in out of the dark, thousands of men, without a sound. They run past you into the sleeping city. Somewhere a dog starts to bark, and then a woman screams. You've won the war. You stand at the gate and listen to what happens next.`,
lost: `They've found you. Somebody shouts for fire, and the horse starts to burn with all of you inside it. The fleet is waiting for a signal that won't come. Ten years of war came down to thirty men keeping quiet. Try again.` }),

E(18, 'sack_in', 'The Sack of Troy', 'achaean', 'argive', 'night', 'battle', 'the streets of Troy', 'the sack',
`You're a Greek soldier, and after ten years you're inside Troy. The gate is open, and the city is burning. The Trojans were asleep, and now they're fighting in the streets with anything they can find. Your orders are to take the palace. But the men around you have stopped obeying orders. They're breaking into houses and killing everyone in them. You've wanted this for ten years. Get to the palace, and find your own company before they do something that can't be undone.`,
`street | Fight your way up the street | People are throwing roof tiles at you. Keep moving.
bell | Stop the alarm bell | It's waking up the whole city.
palace | Break into the palace | Priam's guards are holding the doors.
friends | Find your company | They went in ahead of you. You can hear screaming.
altar | Go to the altar | King Priam is there. He's old, and he's put on his armour.
smoke | Get out of the palace | The roof is on fire. Leave everything.`,
`street | A woman on a roof | There are only families here! Leave us alone!
bell | The old man | I won't stop. They have to be warned.
palace | A Greek | Where's the gold? Find the gold!
friends | Your friend | Don't look at me like that. They'd have done it to us.
altar | Priam | You've killed all my sons. What more do you want?
smoke | Odysseus | Get out! The roof's coming down!`,
[C('door', 'friends', `You open a door, and find a woman with a knife and four children behind her. Your friends are coming down the passage, and they're searching every room.`,
`door_shut | Shut the door and say it's empty | "There's nobody in there," you say. They believe you, and they go past. When it's quiet you tell her which way to run.
door_held | Stand in front of the door | "Not this one," you say. They stare at you. They've fought beside you for ten years. One of them swears at you, and they go on to the next room.
door_passed | Walk away | You leave the door open and you walk on. Behind you, you hear them find her. You don't turn round.`)],
{ won: `Troy has fallen. By morning most of the city is ash. The men who were killed are lying in the streets, and the women are being counted and shared out on the beach. You've won. This is what you came for, and what your friends died for. Nobody is cheering. "It's over," says the man beside you. "We can go home." You try to remember what that was like.`,
lost: `You're killed in the streets of Troy on the last night of the war. You lived through ten years of it, and you'll never see your home. Your company is in the palace without you, and nobody is holding them back. Try again.` }),

E(18, 'sack_out', 'Escape from Troy', 'trojan', 'trojan', 'night', 'battle', 'the streets of Troy', 'the last night',
`You're a Trojan soldier. Last night the city celebrated the end of the war. Now it's burning. The Greeks were hiding in the wooden horse, and they've opened the gate from the inside. There's no army left, and nobody is giving orders. People are standing at their doors and looking at you, because you have a sword. You can't save the city. But there's a hidden door behind the cistern that leads out to the river. Get as many people to it as you can.`,
`arms | Get your shield | It's by the door of your house. Hurry.
street | Hold the street | Block it, so that the families behind you can get out.
knock | Get people out of their houses | Knock on every door. Take anyone who comes.
cistern | Take them to the cistern | Go through the potter's yard, and keep them together.
door | Hold the hidden door | They can only go through one at a time. Protect them until everyone is out.
reeds | Reach the river | Bring them out through the reeds, and count them.`,
`arms | An old woman | They're inside! They're inside the city!
street | The baker | I'll stand with you. Tell me what to do.
knock | A child | Where's my father?
cistern | Cassandra | This way. Keep your head down. I told you that you'd come here.
door | Aeneas | Help me with my father. He can't walk.
reeds | A woman | Is this everyone? Is this all of us?`,
[C('last', 'door', `Almost everyone is in the passage. The Greeks are breaking into the yard. If someone shut the door from this side and stood in front of it, they'd never know that it was there.`,
`stayed_at_door | Shut the door and stay behind | You shut it, and you turn round to face them. They think that you're cornered. Behind the wall sixty-two people are walking to the river. You only have to keep the Greeks busy.
left_by_door | Go through and bar it behind you | You're the last one through. You bar the door, and a child takes your hand in the dark. Behind you the Greeks are searching the yard. They don't find it.`)],
{ won: `You come out among the reeds by the river, and you count them. Sixty-two people. There were fifty thousand in the city yesterday. Behind you all of Troy is on fire. The children aren't crying. They're looking at you, and they're waiting to be told where to go. "To the mountains," you say. "Stay together. Don't look back." You lead them up the path in the dark.`,
stayed_at_door: `They found your body in front of the wall by the cistern. There were eleven dead men round you. The Greeks searched the yard, and they saw nothing except a wall. By then sixty-two people had reached the river. None of them knew your name. Their grandchildren still light a lamp on one night of the year, for the soldier who stayed behind.`,
lost: `The Greeks have cut the street at both ends, and there's no way out. The people behind you are trapped. Nobody else knows about the door by the cistern. If you don't get them there, all of them will die. Try again.` }),
];
/** All eighteen, in the order they happened. */
export const EPISODES: readonly Episode[] = [...FIRST_TWELVE, ...LATER].sort((a, b) => a.n - b.n);
export const episodeOf = (id: string): Episode | undefined => EPISODES.find((e) => e.id === id) ?? OTHERS.find((e) => e.id === id);

/** What became of it, for each mark that a choice can leave. */
export const AFTERMATH: Readonly<Record<string, string>> = Object.fromEntries(rows(`
told | Dolon told Odysseus where the Thracians were sleeping, and thirteen men were murdered in their beds. He never told anyone in Troy that it was his fault.
lied | Dolon lied to Odysseus with a sword at his neck, and he saved the Thracians. Odysseus called him the bravest man he had met at Troy.
silent | Dolon was captured, and he told the enemy nothing. His five sisters were proud of him for the rest of their lives.
shouted | Nestor lived because his son shouted at him to go. He outlived the war by many years, and he never forgave himself for leaving.
asked | Nestor fetched Achilles, but they came too late to save Antilochus. Achilles killed Memnon that same day.
waved | Nestor went home to Pylos without his son. He told everyone who would listen that Antilochus had died to save him.
water | Paris gave Achilles water as he was dying. He told Helen about it, and nobody else.
sat | Paris sat with Achilles until he died. His own people called him a traitor for it. He didn't care.
sorry | Paris was killed by a poisoned arrow a few days after Achilles. He had killed the man who killed his brother, and it gave him no peace.
took | Ajax had shaken hands with Odysseus over the armour. Odysseus gave it to Achilles' son in the end. He said that he should never have won it.
walked | Odysseus tried once more to make peace with Ajax. Ajax never spoke to him again.
spoke | "I held the ships," Ajax had said. The men of Salamis carved it on a stone over their harbour.
given | Ajax gave up his sword and lived. He paid the shepherds for every sheep, and he went home to Salamis with his wife and his son.
sat_down | Ajax lived, because his son sat down beside him. The boy grew up to be king of Salamis.
teucer | Ajax asked for his brother's help, and he lived. The two of them sailed home together.
lied_home | Philoctetes was tricked into coming to Troy. He fought for the army that had abandoned him, but he never trusted Neoptolemus again.
told_him | Neoptolemus told Philoctetes the truth, and Philoctetes came to Troy of his own free will. His wound was healed there.
half_true | Neoptolemus never told Philoctetes the whole truth. He was ashamed of it for the rest of his life.
stayed | Neoptolemus had the bow in his hands and he could have left. He stayed with a sick man instead. Philoctetes called him his son after that.
took_bow | Neoptolemus stole the bow and then came back for the man. Philoctetes fought beside him, and never forgave him.
fed | The beggar at the temple was Odysseus. He told the story himself, and he said that one Trojan guard had shared his food with him that night.
turned | The beggar at the temple was Odysseus. The guard sent him away, and he came back an hour later and stole the goddess.
asked_scar | The guard asked the beggar about his scar. If he had raised the alarm then, Odysseus would have been caught, and Troy might have been saved.
rang | The people of Troy were told that their goddess had been stolen. They went back to the walls and defended them without her.
carved | The women of Troy prayed to a copy until the last night. The guard never told them. It had given them courage.
kept | The guard kept the secret until the city fell. People believed that the goddess was protecting them, and he let them believe it.
horn_spared | The old man with the horn lived for nine more years. He told everyone that a Greek had once let him go.
horn_killed | The old man with the horn was the first Trojan to be killed who wasn't a soldier. There were many more.
gave_sword | Ajax kept Hector's sword until the end of the war. Hector was wearing Ajax's belt on the day that he died.
kept_sword | Ajax wept when he heard that Hector was dead. He said that he had never fought a better man.
husband_sword | Menelaus took Helen home to Sparta. He'd had Paris at his feet once, and he had let him get away. Thousands died after that day.
husband_drag | Menelaus took Helen home to Sparta. They lived there together for many years, and they didn't speak about the war.
woke_rower | The old rower got home to his family. He told them that a Trojan had woken him before the fire reached him.
left_rower | They buried the old rower beside his ship. Nobody knew his name.
kept_promise | Patroclus had kept his promise and turned back. Achilles was told, and it made his grief worse.
broke_promise | Patroclus had broken his promise and tried to take the city alone. Achilles blamed himself for lending him the armour.
pulled_enemy | The man from the river went home to Phthia. He told his sons that a Trojan had saved his life.
let_sink | The man in the river was never found. His family waited for him for years.
body_dragged | Achilles was killed by an arrow at the same gate where he had killed Hector. The Trojans wanted to drag his body too. Ajax carried it away.
body_left | Achilles was killed by an arrow at the same gate where he had killed Hector. His own men brought his body home.
spoke_father | Achilles' father waited in Phthia for a son who never came home. Priam sent him word of how his son had died.
kissed_hands | Priam and Achilles never met again. Achilles kept his word, and nobody fought until Hector had been buried.
freed_dove | The soldiers remembered the dove that was set free at the games. Many of them said that it was the only good day of the war.
shot_dove | The winner of the archery took his prize home. He was one of the few in his company who came back.
queen_unhelmed | Achilles never spoke about Penthesilea. His men said that he went back alone to the place where she died.
queen_fought | News of Penthesilea's death reached the Thermodon. Her people carved her name on a stone, beside her sister's.
bound_guard | Pylartes, the gate guard, survived the fall of the city. He never forgave himself for falling asleep.
killed_guard | Pylartes, the gate guard, was the first man killed on the night that Troy fell.
door_shut | A woman and four children walked out of Troy alive, because a Greek said that the room was empty.
door_held | A woman and four children walked out of Troy alive, because one Greek stood in front of their door.
door_passed | A woman and four children were taken prisoner on the last night. You could have stopped it.
stayed_at_door | Sixty-two people escaped from Troy, because one soldier shut the door behind them and stayed. They never learned his name.
left_by_door | Sixty-two people escaped from Troy. They built a new town in the hills, and the soldier who led them out lived there with them.
`).map(([a, b]) => [a, b]));
const FIRST = q(`Troy has fallen, after ten years of war. The Greeks are loading their ships to go home. Many of them will never get there. This is what became of the people you met.`);
const LAST = q(`Nobody knows how many people died at Troy. The city was never rebuilt as it had been. Those who lived told their children what they had seen, and their children told it to theirs. That is how the names were remembered.`);
/** The end of the Song, made from the choices that were made in it. */
export const epilogue = (marks: Iterable<string>): string[] => { const m = new Set(marks), l = Object.keys(AFTERMATH).filter((k) => m.has(k)).map((k) => AFTERMATH[k]); return [FIRST, ...(l.length ? l : [AFTERMATH.freed_dove]), LAST]; };
