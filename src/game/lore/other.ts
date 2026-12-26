// The same days, as somebody else tells them: whoever was standing opposite. They aren't lying, and neither was he.
import { C, E, type Episode } from './episode.ts';

const mine = (e: Episode): Episode => ({ ...e, roman: 'The other side' });
export const OTHERS: readonly Episode[] = [
E(1, 'other_landing', 'Warn the City', 'trojan', 'trojan', 'dawn', 'battle', 'the beach', 'the landing',
`The first day of the war, from the Trojan side. You're a watchman, sixty-one years old, too old to fight in the line. For eleven nights you've been sitting on the dunes with a horn, watching for the Greek fleet. If it comes, you're to sound the alarm, so that the army can reach the beach in time. It's getting light, and there's something on the horizon. The whole sea has gone dark. If nobody warns the city, they'll be at the gate before it's shut.`,
`look | Look at the sea | Go to the top of the dune and see how many there are.
blow | Sound the alarm | Blow the horn. The army is camped behind you.
one | Throw your spear | The first Greek has jumped into the water. The others will follow him.
over | Get away from him | A Greek has reached the top of the dune, and he's got a sword.
home | Run to the city | Tell the king what you've seen. The Greeks are behind you.`,
`look | You | Ships. Gods help us. There are hundreds of them.
blow | A shepherd, below | I hear it! I'll run to the city!
one | Your captain | Wait until they're in the water. Now! Throw!
over | The man | It's an old man. He isn't armed.
home | A woman on the wall | He's one of ours! Open the gate!`,
[C('counted', 'home', `The whole city is at the gate. King Priam himself helps you to stand. "How many are there?" he asks. Everyone is listening to you.`,
`told_many | Tell them the truth | "A thousand ships," you say. "I couldn't see the end of them." People begin to run home and bar their doors. Priam gives the order to bring in the grain. It will feed the city for years.
told_tired | Give them courage | "They're only men," you say. "They looked tired." Somebody laughs, and people stop crying. Priam grips your shoulder. "Thank you," he says quietly. "Now tell me the real number."`)],
{ won: `The gate was shut in time, because of you. Every morning after that you blew the horn from the wall, to tell the Greeks that Troy was still standing. You did it for nine years. You never thought that it would last so long. Nobody did.`,
lost: `You were killed on the beach, and the warning never reached the city. The Greeks were at the gate before it could be shut. The war was over in a day. Get up and run. They have to know.` }),

E(2, 'other_dark', 'Ajax Against Hector', 'achaean', 'ajax', 'dusk', 'duel', 'the open ground between the armies', 'the champions’ duel',
`You're Ajax, the strongest man in the Greek army after Achilles. The fighting has stopped. Hector, the commander of Troy, has challenged the best of you to meet him alone. Achilles refuses to fight, and for a while nobody else stood up. Then nine men did, and you drew lots, and yours came out. If Hector beats you, the whole army will lose heart. You aren't fast, and you aren't clever. But nobody has ever made you step back.`,
`walk | Go out and meet Hector | Both armies are watching you.
keep | Hold your ground | He'll attack hard and fast. Stay behind your shield and let him tire.
rock | Throw a rock at him | Pick one up from the edge of the ground.
bare | Decide what to do | You've broken his shield. He can't defend himself.
dark | Fight until nightfall | The heralds will stop it when it's too dark to see.`,
`walk | Hector | You're Ajax. Good. I was hoping they'd send a real soldier.
keep | A Greek | Don't move, Ajax! Let him come to you!
rock | Your brother | Use the rocks! Break his shield!
bare | Hector | My shield's gone. What are you waiting for?
dark | A herald, a long way off | It's nearly dark! Get ready to stop!`,
[C('fair', 'bare', `Hector's shield is in pieces. A Trojan is running out to bring him another. You could kill him before the man gets there.`,
`let_him | Let him take the new shield | You lower your spear and wait. Both armies go quiet. Hector takes the shield. "Thank you," he says. He means it.
pressed_him | Attack him now | You go straight at him. The Trojans shout that it's unfair, and they start to throw stones at you. This is a war. Hector backs away, and he keeps fighting.`),
C('belt', 'dark', `The heralds have stopped the fight. Neither of you has won. Hector takes off his sword and offers it to you as a gift. The custom is to give something in return.`,
`gave_belt | Give him your belt | You take it off and hand it to him, and he puts it on. He'll be wearing it on the day that Achilles kills him.
gave_hand | Shake his hand | He grips your hand. "Next time one of us will die," he says. "I know," you say. You both walk back to your own armies.`)],
{ won: `You fought Hector until dark, and he couldn't move you. The whole army is shouting your name. Agamemnon gave you the best cut of meat from his own table, and all the kings drank to you. You sat there, and you thought about Hector. He's a good man. One of you will have to kill the other.`,
lost: `Hector has beaten you, and the Greeks are running for the ships. You were the one man they thought could never be beaten. Get up. Put your shield in front of you, and don't take one step back.` }),

E(5, 'other_fire', 'Save the Ships', 'achaean', 'salaminian', 'night', 'night', 'the ships', 'the night of the fire',
`You're one of Ajax's men, from the island of Salamis. The Trojans have broken through the gate of the camp, and they're coming to burn the ships. Without ships there'll be no food and no way home, and every Greek here will die on this beach. Achilles is still refusing to fight. Most of the kings are wounded. Ajax is standing on the deck of your ship with a long pike, and he's holding them off almost alone. Help him save the ship.`,
`hold | Keep them away from the ship | Kill the men with torches first.
beat | Put out the fires | Use your cloak. Use your hands. Don't let it spread.
bench | Get the man out | Somebody's trapped under the rowing benches.
look | Go and meet them | A horn is sounding from Achilles' camp. Help has come.`,
`hold | Ajax, above you | Stop the ones with torches! I'll hold the rest!
beat | Ajax, above you | It's burning! On the left! Put it out!
bench | Somebody | Help! I can't get out!
look | Everyone | It's Achilles! Achilles has come out!`,
[C('whose', 'look', `A man in Achilles' armour runs past you, and the Trojans are already turning to run. But you've seen him close up. It isn't Achilles. It's his friend Patroclus.`,
`said_nothing | Say nothing | You shout Achilles' name with all the rest. The Trojans believe it, and they run. The camp is saved. Patroclus runs after them, and you don't see him alive again.
said_who | "That isn't Achilles!" | The man next to you grabs your arm. "Be quiet!" he says. "If the Trojans hear you, they'll come back. Let them believe it." You shut your mouth.`)],
{ won: `One ship was burned as far as the third bench. All the others were saved. Ajax held that deck by himself for most of the night. By the end he could hardly lift his arms. You'll go home one day, because of him and Patroclus.`,
lost: `The ships are burning, all along the beach. There's no way home now for any of you. The Trojans are cheering, and Ajax is dead on his deck. Go back. Stop the men with the torches.` }),

E(8, 'other_gate', 'Hector’s Last Fight', 'trojan', 'hector', 'noon', 'duel', 'the Scaean Gate', 'the duel at the gate',
`You're Hector. Your army has been beaten, and the men who were still alive have run back into the city. You ordered the gate to be shut behind them, and you stayed outside. You made the mistake that got them killed, and you can't face their families. Achilles is coming for you across the plain. You killed Patroclus, his closest friend, and nothing will stop him. Your father is on the wall, begging you to come in. Your wife doesn't know that you're out here.`,
`wait | Wait for Achilles | He's coming. Stay in front of the gate.
round | Run | Round the walls. Tire him out, and stay ahead of him.
brother | Go to your brother | Deiphobus has come out to help you. Now there are two of you.
mark | Wound Achilles | Your brother isn't there. The gods have tricked you. Make him pay for your life.`,
`wait | Priam, from the wall | Hector! Come inside! He'll kill you!
round | A child, on the wall | Run, Hector! Run!
brother | Deiphobus | I couldn't leave you out here. We'll face him together.
mark | Achilles | There's nobody coming to help you. It's just us.`,
[C('stand', 'wait', `Achilles has seen you. He's running now. You planned to stand and fight him, and all at once you're terrified.`,
`ran_first | Run | You run. The whole city is watching you do it, and you can't stop yourself.
stood_first | Stand your ground | You make yourself stay. Achilles slows down. He expected you to run. But when he raises his spear, your legs move on their own.`),
C('ask', 'mark', `You're on your knees, and you can't get up. Achilles is standing over you. You've got time to say one more thing to him.`,
`asked_home | "Give my body back to my family." | "No," he says. "I'll leave you to the dogs." You look past him, up at the wall. Andromache has just come out. She's seen you.
asked_nothing | "Paris will kill you at this gate." | You see it clearly, now that you're dying. You tell him that he'll be killed right here, by your brother's arrow. He looks up at the gate. "Then I'll die here," he says. "But you'll die first."`)],
{ won: `Achilles killed you and took your body. Your father went to his tent alone, and he begged for it, and he brought you home. The whole city came out to meet you. Andromache held your head in her hands. They gave you nine days of mourning, and a hero's grave. When you were gone, everyone knew that the city couldn't last much longer.`,
lost: `You were killed at the first blow, and Achilles isn't even hurt. You can't beat him, but you can make him remember you. Every man in Troy is watching from the wall. Get up and fight.` }),

E(17, 'other_horse', 'Warn Troy about the Horse', 'trojan', 'trojan', 'dusk', 'night', 'the horse, inside the walls', 'the night of the horse',
`The Greeks have gone. This morning their camp was empty, and there was a huge wooden horse standing on the beach. The city has dragged it inside as a trophy, and everyone is celebrating the end of the war. You're a soldier. You've been on the wall for ten years, and you don't trust it. A moment ago you leaned against the horse, and you thought that you heard something move inside. If you're right, the whole city is in danger, and nobody else is sober.`,
`knock | Listen to the horse | Try it in three places. Make sure.
tell | Warn people | Find someone who'll believe you.
watch | Guard the horse | Nobody would listen. Stay and watch it yourself.
bar | Hold the gate | They're out of the horse, and they're trying to open it. Stop them for as long as you can.`,
`knock | The horse | ...
tell | A man with a drum | The war's over! Come and drink with us!
watch | Somebody, very quietly, above you | Is it time?
bar | One of them, in the dark | There's only one man! Kill him!`,
[C('what_now', 'tell', `You've told three people. They laughed at you, and told you to have a drink. Only Cassandra believed you, and nobody ever listens to her. It's getting dark.`,
`stayed_up | Get your spear | You fetch it from your house. Your wife and children are asleep. You tell them that you'll be back soon, very quietly, so that you don't wake them.
had_drink | Have a drink first | You've been frightened for ten years, and you want to believe that it's over. You have one cup, and then another. Then you remember the sound that you heard, and you get up. You aren't steady on your feet.`)],
{ won: `You held the gate alone against thirty men, until they killed you. The noise woke the streets nearby, and some of the people there got away in time. They never knew who had been fighting at the gate. The rest of the city was still asleep when the Greek army came in.`,
lost: `The Greeks killed you, and they opened the gate before anyone woke up. Nobody in the city had any warning at all. You were the only one who knew. Try again, and make some noise.` }),
].map(mine);
const OF: Record<string, string> = { landing: 'other_landing', until_dark: 'other_dark', fire: 'other_fire', gate: 'other_gate', horse: 'other_horse' };
/** The one who was standing opposite, in that part of the Song. */
export const otherOf = (id: string): Episode | undefined => OTHERS.find((e) => e.id === OF[id]);
