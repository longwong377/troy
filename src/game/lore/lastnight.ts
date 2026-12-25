// The last night of a long war, when it is somebody's to finish. Not part of the Song: whoever you have been all this time is who goes in.
import { C, E, type Episode } from './episodes.ts';

export const NIGHTS: readonly Episode[] = [
E(12, 'last_sack', 'The Last Night', 'achaean', 'argive', 'night', 'battle', 'the streets of Troy', 'the taking of Troy',
`They've let you go in near the front. You have earned it, somebody said, and gave you a torch, as if it were a prize. Behind you there's a field that you know better than your father's. In front there is a street, going up. You have looked at the tops of these houses for longer than some of the men beside you have been able to shave. A shutter bangs. Someone up there is putting a table against a door.`,
`breach | Get in, and up the street | They're coming down it, half of them barefoot.
torch | Set fire to the lower town | You were given a torch. It wasn't to see by.
stand | Break the last of them | There is one man left whom they'll all still follow.
citadel | Take the citadel | Up there is the roof that you've been looking at.`,
`breach | A captain | Up! Up, before they've got their boots on!
torch | An Achaean | Which do we do? Do we do all of them?
stand | A Trojan | Here. This is far enough.
citadel | An old Achaean | Is that it? I thought it would be higher.`,
[C('houses', 'breach', `The first door is a blue one. There are voices behind it, keeping low. Everyone has stopped, and is looking at what you've got in your hand.`,
`houses_woken | Bang on the doors first | "Out!" you tell them. "Get out. Go to the river gate." You haven't the words, so you use the flat of your sword on the wood. They do come, with a bird in a cage, with a pot. The men behind you say that you're giving them time. You are.
houses_burned | Throw it on the roof | It's reed, and hasn't seen rain since the spring. It takes as if it had been waiting. After a while there is a noise from inside, and then there are a good many. The man beside you begins to sing something, loudly, so as to have something else to listen to.
houses_kept | Put the torch out | You put it in the water-jar by the step. It makes a small rude noise. "Dropped it," you say. Nobody believes you; and one of the others, after a moment, drops his.`)],
{ won: `It is getting light. Up here there's a wind, and it smells of the whole of it. You can see the camp, and the ditch, and the path to the latrines, and the place where you slept. Somebody has found the king's chair, and they're taking turns. You sit down on a step. There is nothing that you have to do today. You try to think when that was last so, and find you're looking about you for your shield.`,
houses_burned: `By morning there isn't a lower town. There are the doorsteps. You wouldn't have believed there were so many doorsteps. The wind is off the land, and at the ships they are washing it out of the sails. Somebody says that they'll sing about this. "I dare say," says the cook, and he scrapes the pot, and doesn't look at you; and he has never not looked at you.`,
houses_woken: `In the morning there is a line of people going up toward Ida, very small, with bundles. Nobody's sent after them. One of the captains asked who had let them out. It was quite a long time before anyone said anything. "They must've heard us coming," said the cook. "Ten years," he said. "I'd have heard us."`,
houses_kept: `There's one street standing. It looks ridiculous: washing, and a row of pots, and a cat, and black on both sides of it. The king of men came by and asked how that had been missed. "The wind, sir," you told him. He looked up. There was no wind. He has a great deal to see to, today, and he went on.`,
lost: `So near to it. They set you down on a step with your back against a blue door, and somebody said that he would be back. The rest of it went by you up the hill, with a good deal of noise. You had thought that you would mind more. It had been a long way to come, and there had been days when you didn't think about her at all.` }),
E(12, 'last_ships', 'The Last Night', 'trojan', 'trojan', 'night', 'battle', 'the ships', 'the burning of the ships',
`They have opened the gate for you, both leaves, and not to let anybody in. The whole city has come down to the street with whatever would burn: old chairs, a loom, a cradle. You've been given a torch that was a table leg. It's downhill all the way. You have not smelt the sea from close to since you were a boy; and then they built a wall in front of it out of their boats.`,
`through | Break through to the ships | Everyone who can stand is between you and the water.
burn | Set fire to three ships | Tar, and rope, and ten summers of dry pine.
stand | Beat the man on the sand | There's always one who won't get out of the way.
shore | Hold until they give up | You needn't kill them all. You only have to let them see it.`,
`through | Your captain | Don't stop for anything they drop!
burn | A Trojan | My grandmother's loom, that is. Go on.
stand | An Achaean | Get behind me. All of you. Get behind.
shore | An Achaean | Leave it. Leave it! She's gone.`,
[C('hulls', 'through', `The first of them is on props, with her mast down. There are men asleep under her, with their hands under their cheeks. They're the wounded. They haven't been woken, because nobody has had the time.`,
`hulls_woken | Drag them clear | You take the first by the heels. He says a woman's name, quite crossly. It takes four of you, and it takes too long, and when it's done they lie in a row on the wet sand like something that has been caught, and look up at you.
hulls_burned | Light it | You don't look under her again. You've a brother who was under a wall when a tower came down, and nobody woke him. It goes up her side like a cat. Then you have to look, because of the noise; and then you go on to the next.
hulls_asked | Shout, and light it | "Fire!" you shout, in their language. You've been hearing it for ten years. They are up, those who can get up, and pulling at the others. You count to nine. It was to have been twenty.`)],
{ won: `In the morning there are ribs all along the beach, and smoke, going straight up. They are standing in the water. There are so many of them. Nobody is fighting. A child has come down from the city, though it was told not to, and is holding your belt. "Which one was ours?" it says, meaning which was it that you lit. You find that you'd rather not point. Behind you, from the wall, there's a sound that you take for the wind, and it is people.`,
hulls_woken: `One of those whom you pulled out has been following you about since it got light. He's got one leg, and a stick. He doesn't say anything. When you sit down, he sits down. In the end he gets out a piece of bread, looks at it for some time, and breaks it; and that's the end of the war, though there's another month of talking about it.`,
hulls_burned: `They're quiet now, both sides. They have found the place where the first ship was, and an old man of theirs is going to and fro in it with a sieve. The king has come down in his cart to see the sea. "It's bigger," he says. They have begun to sing up in the city. You ought to go. You stay, and hold the other side of the sieve.`,
lost: `You got as far as the smell of them: tar, and wet rope, and somebody's supper. It was a good torch. It went on burning by itself on the sand, a yard from your hand, for quite a while, and lit nobody. But others were coming down behind you, all along the shore, with chairs, and with cradles; and one of them would be bound to look where he was putting his feet, and pick it up.` }),
];
