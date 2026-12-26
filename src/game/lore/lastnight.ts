// The last night of a long war, when it is somebody's to finish. Not part of the Song: whoever you have been all this time is who goes in.
import { C, E, type Episode } from './episodes.ts';

export const NIGHTS: readonly Episode[] = [
E(18, 'last_sack', 'The Last Night', 'achaean', 'argive', 'night', 'battle', 'the streets of Troy', 'the taking of Troy',
`The gate of Troy is open, and you're one of the first through it. After ten years, you're inside the city. The army has orders to burn the lower town, kill the last defenders and take the citadel. A captain has given you a torch. Behind the first doors, families are barricading themselves in.`,
`breach | Fight your way up the street | The defenders are half asleep, but more are coming.
torch | Set fire to the lower town | Your orders are to burn the houses.
lane | Defend the street you spared | Other Achaeans have seen that it isn't burning. They're coming to finish it.
stand | Kill the last commander | The defenders will fight as long as he does.
citadel | Take the citadel | It's the last part of the city still holding out.
people | Get the people to the river gate | They can still escape if you guard them.
roofs | Get out of the fire | The fire is spreading uphill. Find a way out.`,
`breach | A captain | Up the street! Go, before they can form a line!
torch | An Achaean | Which houses do we burn? All of them?
stand | A Trojan | This is as far as you go!
citadel | An old Achaean | Ten years. And here we are.`,
[C('houses', 'breach', `You stop at the first door. There are people inside, and you can hear them whispering. The men behind you are waiting to see what you do with the torch.`,
`houses_woken | Tell them to run | You beat on the doors with the flat of your sword and shout at them to get out. They run for the river gate with whatever they can carry. Your own men are angry. You've let the enemy go.
houses_burned | Burn the houses | The roofs are dry reed, and they catch at once. Then the screaming starts. Nobody beside you says a word.
houses_kept | Put the torch out | You push the torch into a water jar. "I dropped it," you say. Nobody believes you. After a moment the man next to you puts his out too.`)],
{ won: `It's morning, and Troy has fallen. From the citadel you can see the whole plain: the camp, the ditch, the places where your friends died. Men are cheering in the king's hall. You sit down on the steps. There's nobody left to fight. You're going home.`,
houses_burned: `By morning the lower town is gone. You walk back through it, past the doorsteps, and you don't look inside. At the camp they tell you it was a great victory. You can still hear the people in those houses. You'll hear them for the rest of your life.`,
houses_woken: `In the morning there's a line of people climbing toward Mount Ida, carrying what they could save. A captain asks who let them go. Nobody answers him. The man beside you knows, and he puts a hand on your shoulder. They're alive because of you.`,
houses_kept: `In the morning one street is still standing, with black ruins on both sides of it. Agamemnon asks why it wasn't burned. "The wind, my lord," you tell him. He looks at you for a long moment, and then he walks on. Behind the shutters, people are still alive.`,
lost: `You die in the street, a few hundred paces inside the gate. The army goes past you and takes the city without you. You fought for ten years to get here, and you never saw the end of it.` }),
E(18, 'last_ships', 'The Last Night', 'trojan', 'trojan', 'night', 'battle', 'the ships', 'the burning of the ships',
`Tonight Troy attacks. The gates are open, and everyone who can fight is going down to the beach with torches, to burn the Achaean ships and end the siege. The people have broken up their own furniture to make the fires. Your job is to break through the camp and set three ships alight.`,
`through | Break through to the ships | Their whole camp is between you and the water.
burn | Set fire to three ships | They're dry pine and tar. They'll burn fast.
stand | Kill their champion | He's rallying the men on the sand.
shore | Hold the beach | Keep them off the fires until they give up.`,
`through | Your captain | Don't stop for anything! Get to the ships!
burn | A Trojan | That one! Get the torch under her!
stand | An Achaean | Get behind me! All of you, get behind me!
shore | An Achaean | Leave it! She's gone! We can't save her!`,
[C('hulls', 'through', `The first ship is propped up on the sand, and there are wounded men lying underneath it. They're asleep. If you light it now, they'll burn.`,
`hulls_woken | Drag them out first | You pull the wounded men clear, one at a time. It takes four of you, and it costs you time you don't have. They lie on the wet sand and stare at you. Then you light the ship.
hulls_burned | Burn the ship | You don't look under it again. The fire climbs the side, and then you hear them. You go on to the next ship.
hulls_asked | Shout a warning, then burn it | "Fire!" you shout in their language. Those who can get up drag the others out. You count to nine, and then you light it. Some of them don't get clear in time.`)],
{ won: `In the morning the ships are burned out, all along the beach. The Achaeans are standing in the shallows, and nobody is fighting any more. They've lost the war, and they know it. Behind you the whole city is on the wall, shouting. The siege is over.`,
hulls_woken: `In the morning one of the men you pulled out comes and sits down beside you. He's lost a leg. He breaks his bread and gives you half. The kings will talk for another month, but for the two of you the war is already over.`,
hulls_burned: `In the morning the siege is over. An old Achaean is searching the ashes of the first ship for his son. Up in the city they've started to sing. You ought to go up and join them. You kneel down and help him look.`,
lost: `You die on the sand, close enough to smell the tar on the ships. Your torch burns out beside you. But the others are still coming, all along the shore, and one of them will get there.` }),
E(18, 'last_buckets', 'The Last Night', 'achaean', 'argive', 'night', 'battle', 'the ships', 'the saving of one ship',
`You wake up, and the camp is on fire. The Trojans have broken through to the beach, and the ships are burning. Without them nobody gets home. You can't save them all. Get to the water and save one.`,
`wake | Fight your way to the ships | The Trojans are already in the camp.
buckets | Put out the fire on one ship | One of them has only just caught.
push | Hold them off while she's launched | There are only eleven men to push her into the sea.
water | Get to the water | The ship's leaving. This is your last chance.`,
`wake | An Achaean | They're at the ships! They're burning the ships!
buckets | An old rower | That one! We can still save that one!
push | A captain | Push! Don't look back! Push!
water | An Achaean | Drop the shield and swim! Hurry!`,
[C('whose', 'buckets', `The ship can hold fifty men. The wounded are lying on the sand. The kings want their gold saved. Hundreds of others are standing in the water, looking at you. You have to say who goes.`,
`wounded | The wounded | You carry them aboard one at a time. Nobody on her is strong enough to row, so four men swim beside her and push until she's clear of the beach.
gold | The gold | Ten years of plunder goes aboard, and the ship sinks low in the water. "Who's going to row her?" an old rower asks. There's hardly any room left for men.
boys | The youngest men | You go along the line and pick the youngest, nineteen and twenty years old. "Get in," you tell them. One of them asks what he should tell your family. You tell him to say that you weren't afraid.`)],
{ won: `In the morning one ship is sailing home, and you're on the beach watching her go. The Trojans have stopped fighting. They've sent down bread. An old rower takes a loaf, breaks it, and gives half back to the man who brought it. The war is over, and you're alive.`,
wounded: `She reached Lemnos. Eleven of the wounded died on the way, and thirty-nine lived. You did many things in ten years of war. That's the one you're proud of.`,
gold: `She was too heavy. She sank off Tenedos in calm water, and the gold went down with everyone aboard. You could have filled her with men. You think about that every day.`,
boys: `They got home, all of them. They have children now, and some have grandchildren. It took you eleven years to walk back. When you came to the harbour, one of them was there, and he knew you at once.`,
lost: `They find you in the shallows in the morning, with the bucket still in your hand. The ship got away. The men aboard her will tell your family how you died.` }),
E(18, 'last_bread', 'The Last Day', 'achaean', 'argive', 'morning', 'walk', 'the plain before the gate', 'the day they came out',
`Troy has surrendered. There's no food left in the city. This morning they opened the gate themselves, and thousands of them came out and sat down on the grass without weapons. They're starving. The army is standing here with its spears, waiting for orders. The cook has filled the bowls. Take them round.`,
`grass | Give out the food | They're too weak to come and get it.
gate | Go up to the gate | One guard is still at his post.
street | Walk into the city | The war is over. Go and see Troy.`,
`grass | The cook | Start on the left, then come back for more. Make sure everyone gets some.
gate | An old Trojan | Stop there! I've guarded this gate for forty years.
street | An Achaean | Ten years. I thought it would be bigger.`,
[C('keeper', 'gate', `The guard is about seventy. His hands are shaking, but his spear is pointed at your chest. "They've all gone out," he says. "Nobody gave me an order. I can't leave the gate."`,
`relieved | Relieve him of his post | You stand straight and speak like an officer. "I have the gate," you tell him. He looks at you for a long time. Then he hands you his spear, walks down to the grass and sits with the others. Somebody gives him a bowl.
past | Walk past him | You push the spear aside and walk by. He doesn't try to stop you. He stays at his post, facing the plain, until it gets dark.
fought | Take the spear from him | He won't let go, and he stabs you in the arm. The men behind you rush in, and they kill him. He was the only one who fought for the city today, and he was seventy years old.`)],
{ won: `They counted them in the end. There were more of them than there were of you. Helen came out last, carrying water for an old neighbour. She was thin, and there was grey in her hair. She asked if there was any food left. The war was over.`,
relieved: `You guarded the gate until sunset, because you'd said you would. In the evening the old man came back. You gave him his spear, and he thanked you.`,
past: `That winter the army pulled down the walls. The peace terms demanded it. The old guard came every day and watched until the last stone was gone.`,
fought: `The wound in your arm never healed properly. When people ask, you tell them you got it at Troy. You don't tell them it was from an old man, on the day the war ended.`,
lost: `The war was over, and you died at the gate, with a bowl of food on the ground beside you.` }),
E(18, 'last_doors', 'The Surrender', 'trojan', 'trojan', 'morning', 'walk', 'the plain before the gate', 'the day they went out',
`There's no food left in Troy. The king has decided to surrender, to save the people who are still alive. "Open both gates," he says. You'll walk in front. Go slowly, lead them across the plain, and keep them safe until the Achaeans accept the surrender.`,
`walk | Lead the people out | Go slowly. Some of them can hardly walk.
line | Bring them to the ditch | The Achaean army is waiting there.
wolves | Protect the people | Some of the Achaeans want blood, surrender or not.
sit | Sit down with them | The Achaeans have accepted. It's over.`,
`walk | An old woman | Slower. I won't let them see me fall.
line | The king | Look them in the face. Let them see who we are.
wolves | A Trojan | They're attacking us! There, on the side!
sit | An Achaean | There's food. Here, take it. It's hot.`,
[C('spear', 'line', `You're still carrying your weapon. Everyone else left theirs at the gate. The Achaeans have seen it, and their front line has raised its spears.`,
`laid | Lay it down | You put it on the grass where they can all see it. Across from you, an Achaean with a scarred face looks at it. Then he lays his own spear down beside it.
kept | Keep it | You point it at the ground and keep walking. They let you pass. You don't trust all of them, and you're right.
broken | Break it | It takes you three tries to snap it across your knee. You throw the pieces down, and the spears in front of you are lowered.`)],
{ won: `You sat on the grass and ate, with your own people around you, and the enemy left you in peace. None of you had seen Troy from the outside for ten years. You'd lost the war. But you'd brought them out alive.`,
laid: `The two spears are still lying there, yours and his. Neither of you went back for them.`,
kept: `Six people are alive because you kept your weapon that day. You know all their names. You never used it again.`,
broken: `The man with the scar asked you for half of the broken shaft that evening. You kept the other half. You've never seen him again, but you think of him as the first man to make peace with you.`,
lost: `A nervous man with a sling saw you move, and he let go. You died on the grass between the two armies. Trojans and Achaeans carried you together, and nobody else was killed that day.` }),
E(18, 'last_oars', 'The Last Morning', 'achaean', 'argive', 'dawn', 'battle', 'the ditch', 'the launching of the ships',
`The war is lost, and the army is going home. Nobody gave an order. The men have simply started pushing the ships into the sea. The Trojans have seen it from the wall, and they're coming. Get your ship down to the water, then hold the ditch until everyone is aboard.`,
`shoulder | Push the ship to the water | She hasn't moved for ten years.
rear | Hold the ditch until the horn | The others need time to launch.
left | Get back to the ships | That was the horn. Everyone's leaving.
water | Reach your ship | They can't wait much longer.`,
`shoulder | An old rower | Wait for the wave! Now! Push!
rear | A captain | Hold them here! Just until the ships are clear!
left | A voice, behind you | Help! Please! Is anyone there?
water | An Achaean | Come on! We can't hold her!`,
[C('him', 'left', `A wounded Trojan is lying in the ditch with a cart on his leg. He called for help before he saw which side you were on. Now he's silent. On the beach they're shouting for you to hurry.`,
`lifted | Lift the cart off him | You get your back under the cart and lift, and he drags himself out. He says a word you know. It means "thank you". Then you run for the ship.
stepped | Leave him | You tell yourself his own people will find him. He doesn't call after you. You run for the ship.
drink | Give him your water | You don't have time for anything else. He drinks, and he holds on to your hand for a moment. When you look back from the beach, a Trojan woman has found him.`)],
{ won: `You watched Troy until it was gone. Then somebody asked what you'd all say when you got home. Nobody answered. You'd lost the war, and most of your friends were buried on that beach. But you were alive, and you were going home.`,
lifted: `Twenty years later a Trojan ship came into your harbour. Her captain walked with a stick. He looked at you, and you both knew. That night he came to your house, and he brought his sons to meet you.`,
stepped: `You got home, and your wife was waiting for you. Some nights you still wake up and hear a man calling for help. You never found out what happened to him.`,
drink: `The voyage took two days, and you had no water. You didn't tell the others why. You gave it to an enemy, and you'd do the same again.`,
lost: `The ship waited for you as long as it could. Then they rowed away and left your place on the bench empty, all the way home.` }),
E(18, 'last_quiet', 'The Empty Camp', 'trojan', 'trojan', 'morning', 'walk', 'the empty camp', 'the morning they had gone',
`This morning there's no smoke from the Achaean camp. The king sent scouts, and they found it empty. The ships are gone. After ten years, the war is over, and Troy is still standing. The whole city is going down to the beach to see. Go with them.`,
`down | Go down to the beach | You've only ever crossed this ground fighting.
things | Search the camp | They left in a hurry.
one | Find the man who's coughing | Somebody was left behind.
sea | Go down to the sea | Nobody's stopping you now.`,
`down | A Trojan | Listen. No shouting. No trumpets. They've really gone.
things | A Trojan | They lived like this for ten years?
one | A Trojan | There's one still here! Bring a spear!
sea | An old woman | I haven't touched the sea for ten years.`,
[C('sick', 'one', `An Achaean is lying in the last hut, burning with fever. His friends left him bread and water. He looks up at the crowd in the doorway. "Have they gone?" he asks. Everyone is waiting to see what you'll do.`,
`carried | Carry him to the city | You pick him up, and he weighs almost nothing. Some people shout at you to leave him. An old woman walks beside you all the way and dares them to touch him.
stayed | Stay with him | The others go on down to the sea. You sit with him and hold his hand while he talks about his home. He dies about noon.
killed | Kill him | Some of them say he deserves it. They go outside and leave you with him. He's too weak to lift his hands. When you come out, nobody will look at you.`)],
{ won: `They pulled the camp to pieces. In spring somebody planted beans in the ditch. For ten years you'd wondered if you'd live to see this. The gates are open now, and people walk down to the sea whenever they like.`,
carried: `He recovered. Nobody ever came for him, so he stayed in Troy and mended pots by the gate. People spat at him in the first year. By the tenth they'd forgotten that he was ever the enemy.`,
stayed: `You buried him where the hut had stood. You never learned his name, so there's nothing on the stone. People leave flowers there. Most of them think he was a Trojan.`,
killed: `The city feasted for nine days. They asked you to speak, because you'd fought from the start. You stood up, and all you could think of was the man in the hut. He was the last one to die in the war, and you killed him.`,
lost: `You fell on a stake that was hidden in the grass. The war was over, and it killed you anyway.` }),
E(18, 'last_oak', 'The Peace', 'achaean', 'argive', 'gold', 'walk', 'the oak of Zeus', 'the peace',
`After ten years, both sides have agreed to make peace. The kings will swear it today under the oak of Zeus. Each army has chosen one soldier to stand beside them as a witness, and yours chose you. Go unarmed. You've fought the man from the other side before.`,
`oak | Walk to the oak | Both armies are watching.
swear | Stand witness to the oath | The kings are reading out the terms.
stop | Stop the man in the crowd | He's trying to break up the ceremony.
swap | Exchange gifts | The other witness is holding out his hand.`,
`oak | An Achaean | Stand up straight. They're all looking at you.
swear | An old man | Troy will pay in bronze and oil. Helen may go home, if she wishes.
stop | Somebody in the crowd | What about my brother? What do I get for my brother?
swap | The other one | Take this. It was my father's knife.`,
[C('brother', 'stop', `You've got hold of him. His brother was killed in the war, and he can't bear to see it end like this. He's crying. Both armies have gone silent. The kings have stopped the oath, and they're waiting for you.`,
`named | Ask him his brother's name | He tells you, and you shout it so that everyone can hear. Then a man on the other side calls out a name, and then another. It goes on until dark. Nobody tries to stop it. After that, the kings swear the peace.
led | Lead him away | You put your arm round him and walk him out of the crowd. You sit with him until he can speak again. By then the oath has been sworn, and the war is over.
bound | Have him held | They tie his hands and hold him there. He goes on shouting his brother's name, and the king has to raise his voice over him. The peace is sworn. Nobody cheers.`)],
{ won: `The gates of Troy are open. An Achaean soldier is standing in the street, arguing with a potter over the price of a jar. Last month they'd have killed each other. You stand there and listen. The war is over.`,
named: `Every year, on that day, both sides come back to the oak and read out the names of the dead. It takes until dark. Nobody leaves before the end.`,
led: `He keeps bees now, and you see him at the market. He never talks about that day. But he won't ever let you pay.`,
bound: `The peace lasted. Helen went home. They gave you a bronze tripod for your part in it. When you look at it, you hear that man shouting his brother's name.`,
lost: `Your death nearly started the war again. The kings stood over your body, under the oak, and then they finished the oath. You were the last man to die in the war.` }),
];
