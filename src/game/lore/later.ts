// Six more parts of the Song: the ones that singers leave out when it's late, or when there are certain people listening.
import { C, E, type Episode } from './episode.ts';

export const LATER: readonly Episode[] = [
E(4, 'wolfskin', 'Spy in the Greek Camp', 'trojan', 'trojan', 'night', 'night', 'the plain, among the dead', 'the night of the wolfskin',
`You're Dolon, a Trojan. You're not much of a soldier, but you're the fastest runner in the army. Hector needs to know whether the Greeks are getting ready to sail home, and he's asked for a man to cross the plain at night and spy on their camp. You volunteered. You'll wear a wolfskin, so that from a distance the sentries take you for an animal. If they catch you, they'll kill you. If you do nothing, Hector will have to attack without knowing what's waiting for him.`,
`skin | Put on the wolfskin | It'll hide you in the dark.
dead | Cross the battlefield | It's covered with yesterday's dead. Enemy scouts are out there. Stay low.
count | Count their campfires | Three places. Lie still at each one.
steps | Run | Two Greeks have been following you. They've seen you.
knots | Free your hands | They've gone, and they've left you tied up. Get loose.
home | Get back to Troy | You're faster than they are. Run.
warn | Reach the Thracians first | You told the Greeks where they're sleeping. Wake them before they're murdered.
stay | Hold off the Greeks | The Thracians are unarmed. Give them time to get their weapons.
creep | Get home without being seen | The sentries are awake now, and they're looking for you.`,
`skin | Hector | Count their fires, and come straight back. Don't try to fight.
dead | A voice, among the dead | Is somebody there? Help me. Please.
count | A Greek sentry | I'm so hungry that I can't sleep.
steps | A quiet voice | That isn't an animal. After him!
home | A loud voice | There he is! Stop him!`,
[C('ask', 'steps', `Diomedes and Odysseus have caught you. Diomedes has his sword against your neck. "Tell us what we want to know, and you'll live," says Odysseus. "The Thracians came today, with their king and his white horses. Where are they sleeping? Who's guarding them?"`,
`told | Tell them the truth | "At the far end, on the left," you say. "There are no guards." Odysseus ties your hands. They go to kill the Thracians in their sleep, and they know where to find them because of you.
lied | Lie to them | You send them to the south side, by the fig tree. Aeneas's men sleep there in their armour. Odysseus looks at you for a long time. Then he ties your hands, and they go.
silent | Say nothing | You shut your mouth and wait for the sword. Diomedes raises it, and Odysseus stops him. "Leave him. He's no use to us dead." They tie your hands and go.`)],
{ won: `You got back alive. Hector was waiting for you at the gate, and he made you tell him everything twice. The Greeks aren't leaving. They're strengthening the ditch. He put his own cloak round your shoulders. "I'll attack tomorrow," he said, "and fewer men will die, because of what you've done."`,
told: `You came too late. Thirteen Thracians had been killed in their sleep, and their king was one of them. The Greeks rode off on his white horses. Everyone asks how they knew where to go. You haven't told them. You'll have to live with it.`,
warned: `You reached the Thracians in time. They woke up and drove the attackers off, and their king is alive. He took a gold ring from his own arm and gave it to you. Hector asked how you knew that the Greeks were coming. You told him that you'd heard them talking. You didn't tell him the rest.`,
lied: `It worked. Diomedes and Odysseus walked straight into Aeneas's men, and they only just escaped. The Thracians slept through it all, and they never knew how close they came to dying. Hector had you stand up in front of the captains, and he told them what you'd done.`,
silent: `You told them nothing, but they found the Thracians without you. Thirteen men were killed in their beds. You did everything you could. Hector says so. You still think about the men who were asleep.`,
lost: `You're killed on the plain, and nobody in Troy finds out what you saw. In the morning Hector attacks without knowing how strong the Greeks are. Hundreds of men will pay for that. Cross the plain again.` }),
E(12, 'dawns_son', 'Defend Nestor', 'achaean', 'argive', 'dawn', 'battle', 'the plain', 'the fight for the old man',
`Memnon, king of the Ethiopians, has come to help Troy with ten thousand men, and he's breaking the Greek line. You're Antilochus, a young Greek captain. Your father is old King Nestor. He's nearly eighty, and he insists on driving his chariot into battle. A Trojan arrow has just killed one of his horses. He's trapped in the middle of the enemy, and Memnon has seen him. You're the only one near enough to help. Save your father.`,
`father | Reach your father | He's trapped in his chariot, and he's calling for help.
trace | Cut the dead horse loose | The chariot can't move until you do. Keep the enemy off.
between | Get between him and Memnon | Memnon is coming to kill him.
last | Hold Memnon back | Your father needs time to reach the ditch.`,
`father | Nestor | Antilochus! Over here! The horse is dead!
trace | Nestor | Cut the strap! Hurry, they're coming!
between | Memnon | Is that your father? Then I'm sorry. Stand aside.
last | Nestor | Keep your shield up, my son! Keep it up!`,
[C('back', 'between', `The chariot is free. But your father has seen Memnon coming for you, and he's stopped. He's trying to turn the horses round. If he comes back, you'll both die.`,
`shouted | Shout at him to go | "You're no use here, old man!" you shout. "You're going to get me killed! Go!" You've never spoken to him like that. He stares at you, and then he drives away.
asked | Send him to fetch Achilles | "Get Achilles!" you shout. "Tell him I need him!" Nestor nods, and he whips the horses towards the ships. He thinks that he can still save you.
waved | Wave goodbye to him | You raise your hand to him, as you did on the day that he left for the war. He understands. He raises his own hand, and then he turns away.`)],
{ won: `Your father reached the ditch alive. Memnon killed you, and he let nobody touch your body. When they told Nestor, he sat in his chariot and couldn't speak. You were his youngest son at Troy, and you died so that he could live. By evening Achilles had killed Memnon to avenge you.`,
shouted: `Your father lived, and you didn't. "He called me a useless old man," Nestor told the other kings that night. "He was trying to make me angry, so that I'd leave him." He wept in front of all of them. Achilles got up without a word, and he went to look for Memnon.`,
asked: `Nestor drove straight to Achilles and begged him to help you. Achilles came at once. He was too late to save you. He found your body on the plain, and Memnon standing over it, and he killed him there.`,
waved: `Your father saw you raise your hand, and he knew what it meant. He reached the ships. That night he sat beside your body, and he wouldn't let anyone else wash it. "He said goodbye to me," he told them. "I had that, at least."`,
lost: `You were killed too soon. Nestor hadn't reached the ditch. He turned his chariot round and came back for you, and Memnon killed him too. You can save him if you hold out longer. Try again.` }),
E(13, 'one_arrow', 'Paris Against Achilles', 'trojan', 'paris', 'morning', 'battle', 'the Scaean Gate', 'the arrow at the gate',
`You're Paris, prince of Troy. You took Helen from her husband, and you started this war. Your brother Hector died defending the city from it, and everyone says that you should have died instead. Now Achilles has reached the Scaean Gate. He's trying to break it open with his shoulder, and nobody can stop him. If he gets through, Troy falls today. You're on the wall with your bow. No spear can reach him, but an arrow can.`,
`ladders | Stop the men behind him | If they reach the gate as well, it'll break. Shoot them.
him | Shoot Achilles | His armour is stopping your arrows. Keep shooting.
heel | Aim at his heel | It's the only place where he isn't protected.
down | Go down to him | He's dying. You don't have to go.`,
`ladders | A Trojan | Paris! Shoot, or they'll all get in!
him | Achilles | Is that you, Paris? You'll have to do better than that!
heel | A voice, close to your ear | Lower.
down | A Trojan | Keep away from him! He's still alive!`,
[C('last', 'down', `Achilles is sitting against the gate. Your arrow went through his heel, and he can't stand. He's bleeding to death. "It was you," he says. "Hector told me that it would be. When I killed him, he said your name." He killed your brother. Now he's helpless.`,
`water | Give him some water | You hold the cup for him, and he drinks. "Thank you," he says. He dies a little later. You don't know why you did it. You'd hated him for so long.
sat | Sit with him until he dies | You sit down on the ground next to him. Neither of you speaks. "I thought I'd be angry," he says at last. "I'm only tired." Then he stops breathing.
sorry | Talk to him about Hector | You tell him how Hector carried you on his shoulders when you were small. Achilles listens. "Patroclus was like that," he says. "I'm sorry about your brother." Then he dies.`)],
{ won: `You've killed Achilles. For the first time in ten years the city is cheering your name. They fought over his body until dark, and Ajax carried it back to the ships. You always thought that you'd be proud to hear those cheers. All you can think about is Hector. He should've been here to hear them.`,
water: `You've killed Achilles, and the city is cheering your name. That night Helen asked you what he was like at the end. "He was thirsty," you said. "I gave him some water." She took your hand. She hadn't done that since Hector died.`,
sat: `You've killed Achilles, and the city is cheering your name. But people saw you from the wall, sitting beside him while he died. Some of them called you a traitor. You didn't argue. He was the greatest soldier in the world, and he died with only his enemy for company.`,
sorry: `You've killed Achilles, and the city is cheering your name. Your brother has been avenged. You thought that it would feel different. Achilles had lost someone just as you had. You hadn't known that, until you talked to him.`,
lost: `Achilles has broken the gate, and the Greeks are pouring into the city. Hector held them off for ten years, and you've lost it in one morning. There's still time to stop this. Pick up the bow and try again.` }),
E(14, 'sheep', 'The Madness of Ajax', 'achaean', 'ajax', 'night', 'night', 'the camp, in a fog', 'the night of the sheep',
`Achilles is dead. You're Ajax, the strongest man left in the Greek army, and you carried his body out of the battle on your own shoulders. His armour is to go to the best of the Greeks. You held the line for ten years. You saved the ships. You know that it should be yours. But Odysseus wants it too, and he's made a clever speech, and the kings have voted. Tonight you'll hear what they've decided. You can feel the anger building up in you.`,
`vote | Hear the verdict | The kings are waiting for you.
fog | Find the kings | They've cheated you. They're out there in the fog. Kill them.
ram | Find Odysseus | You've got him now. He's tied to a post.
morning | Look at what you've done | The fog is lifting. Look at the bodies.
sea | Go down to the water | You've got Hector's sword with you.`,
`vote | Agamemnon | We've voted. The armour goes to Odysseus.
fog | A god, somewhere on the left | There they are. Those are the men who cheated you.
ram | Ajax | You won't talk your way out of this, Odysseus.
morning | A shepherd | My lord, what have you done? They're only sheep.
sea | Tecmessa | Ajax. Your son's here. Please, put the sword down.`,
[C('hands', 'vote', `Odysseus has won the armour. He comes over to you, and he can see how angry you are. "It should have been yours," he says quietly. "We both know it." He holds out his hand.`,
`took | Shake his hand | You shake it, and the kings relax. You walk away without a word. Nobody has noticed that you're shaking.
walked | Walk past him | You walk past him as if he weren't there. Nobody dares to stop you. Behind you they start to whisper.
spoke | Tell them what you think | "I held the ships," you say. "When all of you had run, I held the ships." None of them will look at you. Nobody answers.`),
C('sword', 'sea', `You weren't killing the kings. You were out of your mind, and you slaughtered the army's sheep. By noon everyone will know. You're alone on the beach with a sword, and you don't want to live with the shame. Your wife Tecmessa has found you. Your small son is holding your hand.`,
`given | Give her the sword | You put it into her hands, and she throws it as far out into the sea as she can. Then she holds on to you. You weep for the first time in ten years.
sat_down | Sit down with your son | You sit down on the sand, and he climbs on to your knee. "Did you hold the ships?" he asks. "Yes," you say. "All of them?" You put your arms round him. You let go of the sword.
teucer | Ask her to get your brother | "Get Teucer," you say. "I shouldn't be on my own." It's the hardest thing you've ever said. She sends for him, and she keeps hold of you until he comes.`)],
{ won: `You lived. The kings were ashamed of what they'd driven you to, and nobody spoke of the sheep again. Many men who break like that are found dead in the morning. You asked for help, and the people who loved you were there.`,
given: `You lived. Hector's sword is at the bottom of the sea. You told the army yourself what you'd done, and you paid for every animal. Nobody laughed. There wasn't a man in that camp who hadn't been close to it. At the end of the war you went home with your family.`,
sat_down: `You lived. Your son had come to find you, and you couldn't leave him. That morning Odysseus came to your tent with the armour, and he offered it to you. You told him to keep it. You had what you needed.`,
teucer: `You lived. Teucer came running, and he sat down beside you, and he didn't ask you anything. He stayed with you all that day, and the next night as well. He'd stood behind your shield for ten years. Now he was looking after you.`,
lost: `In the fog a frightened guard took you for an enemy and put a spear in you. The Greeks have lost their strongest man, and Tecmessa has lost her husband. It doesn't have to end like this. Try again.` }),
E(15, 'bad_foot', 'Philoctetes and the Bow', 'achaean', 'argive', 'morning', 'walk', 'the island of Lemnos', 'the fetching of the bow',
`A prophet has told the Greeks that they can't take Troy without the bow of Heracles. It belongs to Philoctetes. Ten years ago he was bitten by a snake on the voyage here, and the wound wouldn't heal. Odysseus left him behind on an empty island. He's been alone there ever since. You're Neoptolemus, the son of Achilles, and you've just joined the war. Odysseus wants you to win the man's trust, and then trick him. Get the bow, one way or another.`,
`trail | Find where he lives | Look for signs of him along the shore.
bow | Approach him slowly | He's got the bow aimed at you. Keep your hands where he can see them.
foot | Clean his wound | He can't do it properly by himself.
hold | Look after the bow | The pain has come back, and he's passed out. He's trusted you with it.
ship | Take him to the ship | He can hardly walk. Let him lean on you.`,
`trail | Odysseus | I'll stay out of sight. If he sees me, he'll kill me.
bow | Philoctetes | Stop there! Who are you? Are you Greek? Say something!
foot | Philoctetes | It's bad, I know. Nobody's touched it for ten years.
hold | Odysseus, a long way off | You've got the bow! Bring it here! Leave him!
ship | Philoctetes | Tell me who's still alive. Tell me about Ajax.`,
[C('truth', 'foot', `"You're Achilles' son," says Philoctetes. "He was my friend. Have you come to take me home? Please. I'll sleep on the deck. I'll do anything. Don't leave me here." Odysseus has told you to say yes.`,
`lied_home | Lie: "Yes, I'm taking you home." | He weeps, and he starts to collect the few things that he owns. He believes every word. You've done exactly what Odysseus asked, and you feel sick.
told_him | Tell him the truth | You tell him that the army needs the bow, and that Odysseus is here. He reaches for an arrow. Then he puts it down. "You're the first man who's been honest with me," he says.
half_true | Say only that you'll get him off the island | "I'll take you away from here," you say. It's true. You don't tell him where the ship is going. He looks at you closely, and you can't meet his eyes.`),
C('bow_held', 'hold', `Philoctetes is lying on the rocks, unconscious from the pain. You've got the bow in your hands. Odysseus is signalling to you to bring it and leave the man behind.`,
`stayed | Stay with him | You sit down beside him and wait. Odysseus is shouting at you from the ship. You don't move.
took_bow | Take the bow and leave | You run for the ship with the bow. The army needs it. You tell yourself that one man doesn't matter against thousands.`)],
{ won: `Philoctetes came to Troy with his bow. A surgeon opened the wound and cleaned it, and after ten years it healed. He killed Paris with one of his arrows. The Greeks had left him to die, and then they needed him. He never let Odysseus forget it.`,
stayed: `When he woke up, you were still there, and so was the bow. "You could have taken it," he said. He came to Troy because of you. The surgeons healed his wound, and he killed Paris with one of his arrows. You did terrible things later, when the city fell. Philoctetes always said that you'd been a good man on Lemnos.`,
took_bow: `You heard him wake up behind you and call your name. You stopped at the ship. Then you went back, and you carried him down to it yourself, with Odysseus cursing you. Philoctetes came to Troy, and the surgeons healed him. He didn't speak to you on the voyage, or afterwards.`,
lost: `Philoctetes has killed you. He'd been betrayed by Greeks before, and he wasn't going to let it happen again. Without the bow the war can't be won. Go back, and go slowly this time.` }),
E(16, 'wooden_goddess', 'Theft from the Temple', 'trojan', 'trojan', 'night', 'night', 'the citadel', 'the night of the theft',
`You're a Trojan soldier, and tonight you're guarding the temple of Athena. The old wooden statue inside it is the most sacred thing in the city. Every Trojan believes that as long as it stays here, Troy can't fall. The Greeks have heard that too. The people are starving, and Hector is dead, and that statue is the only hope they have left. Your orders are simple. Check the doors, let nobody in, and keep the goddess safe until morning.`,
`round | Check the temple doors | There are three. Make sure that they're all locked.
beggar | Question the man on the steps | Nobody should be up here at night.
empty | Check the statue | Something's wrong. Go inside and look.
chase | Catch the thief | He's got the statue, and he's running for the lower city!
tell | Go back to the temple | It'll soon be light. You have to decide what to tell people.`,
`round | Another guard | It's quiet tonight. Keep your eyes open all the same.
beggar | A beggar | I'm only an old man, sir. I needed somewhere to sleep.
empty | You | She's gone. The goddess is gone!
chase | A deep voice, ahead of you | Go home! I don't want to kill you!
tell | An old priestess | You look ill. What's happened?`,
[C('old_man', 'beggar', `He's dressed in rags, and he's been beaten. But he has a soldier's arms, and there's a long scar on his thigh. "I haven't eaten for two days," he says. He's looking past you at the temple door.`,
`fed | Share your food with him | He eats it quickly. "You're a kind man," he says. "Stay out of the lower town tonight." He goes down the steps before you can ask him what he means.
turned | Send him away | He limps off round the corner. After that you can't hear him limping any more. You should have gone after him.
asked_scar | Ask him about the scar | "A boar did that, when I was a boy," he says. "On my grandfather's land." Beggars don't have grandfathers with land. He sees that you've understood. He knocks the lamp out of your hand, and he's gone.`),
C('report', 'tell', `The statue is gone, and you're the only one who knows. If you tell them, the city will lose hope. If you hide it, you'll be lying to every person in Troy. The priestess is coming up the steps for the morning prayer.`,
`rang | Ring the bell and tell everyone | The whole city comes out into the square, and you tell them. Nobody speaks. Then an old man says, "We'll have to defend it ourselves." They go back to the wall.
carved | Put a copy in its place | You carve one in an hour, from an old doorpost. It's badly made. The priestess looks at it for a long time. She knows. She puts the flowers round its neck and says nothing.
kept | Hide it and say nothing | You shut the door and stand in front of it. You tell the priestess that the goddess isn't to be disturbed. She believes you. So does everyone else.`)],
{ won: `The thieves were Odysseus and Diomedes. They got the goddess out through the lower city and back to their ships. The Greeks are celebrating. They think that nothing can protect Troy now.`,
rang: `The thieves were Odysseus and Diomedes. The Greeks thought that Troy would give up. It didn't. People who had never held a spear came to the wall and asked for one. For that one summer the city was defended by everybody in it.`,
carved: `The thieves were Odysseus and Diomedes. The people of Troy never knew. They went on praying to a piece of an old doorpost, and it gave them the strength to go on. You were the only one who couldn't pray.`,
kept: `The thieves were Odysseus and Diomedes. Every morning people looked up at the closed door of the temple and felt safe. "The goddess is still with us," they said. You heard them say it on the day that they pulled the wooden horse into the city.`,
lost: `They found you dead on the temple steps, and the goddess gone. By noon the whole city knew. People were weeping in the streets, and some of them began to pack. You were the only guard. Try again.` }),
];
