// The last night of a long war, when it is somebody's to finish. Not part of the Song: whoever you have been all this time is who goes in.
import { C, E, type Episode } from './episodes.ts';

export const NIGHTS: readonly Episode[] = [
E(18, 'last_sack', 'The Last Night', 'achaean', 'argive', 'night', 'battle', 'the streets of Troy', 'the taking of Troy',
`They've let you go in near the front. You have earned it, somebody said, and gave you a torch, as if it were a prize. Behind you there's a field that you know better than your father's. In front there is a street, going up. You have looked at the tops of these houses for longer than some of the men beside you have been able to shave. A shutter bangs. Someone up there is putting a table against a door.`,
`breach | Get in, and up the street | They're coming down it, half of them barefoot.
torch | Set fire to the lower town | You were given a torch. It wasn't to see by.
lane | Keep your street | They're not Trojans. They're from the next fire along, and they've noticed that you missed one.
stand | Break the last of them | There is one man left whom they'll all still follow.
citadel | Take the citadel | Up there is the roof that you've been looking at.
people | See them out by the river gate | They've got a bird in a cage. It would be a pity, having come so far.
roofs | Get out from under it | You lit it at the bottom, and the way out's at the top.`,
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
E(18, 'last_ships', 'The Last Night', 'trojan', 'trojan', 'night', 'battle', 'the ships', 'the burning of the ships',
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
E(18, 'last_buckets', 'The Last Night', 'achaean', 'argive', 'night', 'battle', 'the ships', 'the saving of one ship',
`You wake because you're warm. You haven't been warm since the autumn. Then you hear it: a noise like a great many people clapping, slowly; and somebody runs past the hut with his hair on fire, and doesn't stop to say anything.`,
`wake | Get through to the water | They're in among the ships.
buckets | Put out one ship | You can't save them all. You could perhaps save one.
push | Hold them off while she's launched | It takes forty men to move her, and you have eleven.
water | Get to the water | They're calling you by your name.`,
`wake | An Achaean | Which way's the sea? Which way is it?
buckets | An old rower | That one! That one's only started!
push | A captain | Shoulders! Don't look round. He'll look round for you.
water | An Achaean | Leave the shield! Can you hear me? Leave it!`,
[C('whose', 'buckets', `There's room in her for fifty, if they stand. There are the wounded, on the sand, in a row. There's what the kings have got in their huts: ten years of tripods. And there's everybody else, who can walk, and are standing up to their belts in the sea, looking at you.`,
`wounded | The ones who can't walk | They're heavy, and they apologise. One of them has kept a kitten inside his shirt for the whole of it, and hands it up first. When she floats it's with nobody in her who could row, and four men swim alongside and push.
gold | What we came for | It goes in hand over hand, and rings. It is a really astonishing quantity. She sits very low with it. Somebody asks who's to row, then, and there isn't anywhere left to put them.
boys | The youngest | You go along the line in the water and touch them on the shoulder. They say that they're nineteen. They say that they are twenty. "Get in," you say. One of them asks you what he's to tell people, and you say, tell them that it was cold.`)],
{ won: `In the morning there's one sail, and a good many of you on the beach, watching it get smaller. The city has sent down bread. No one knows what the rule is about that. In the end an old rower takes a loaf, breaks it, and gives half back to the boy who had carried it, and the boy eats it, looking at him.`,
wounded: `She was in sight until noon. They must have found somebody who could hold an oar. You've heard since that she came in at Lemnos with eleven dead aboard, and thirty-nine who weren't, and one cat. It's the only thing about the whole ten years that you tell anybody without being asked.`,
gold: `She went down off Tenedos, in a flat calm, of her own weight. The fishermen there bring up a cup now and then. They use them for bait. You think about it less than one would expect; it's mostly the look of her, going out, so low, and shining, with nobody singing.`,
boys: `They've got grandchildren, some of them. One still sends a jar of honey, every autumn, addressed to the man on the beach. You were eleven years walking home. It was a good road, on the whole. You were asked in nearly everywhere, once they'd seen that you hadn't any arms.`,
lost: `You had a bucket in your hand. They found you with it, in the shallows, in the morning; and as nobody could get it away from you, it was put in too. It's a leather one. It had been mended twice, by somebody careful.` }),
E(18, 'last_bread', 'The Last Day', 'achaean', 'argive', 'morning', 'walk', 'the plain before the gate', 'the day they came out',
`The gate has been open since it got light, both leaves of it. They came out by themselves. They're sitting on the grass in front of you, some thousands of them, with nothing in their hands, and none of them is looking at anything. The army is standing there with all its spears. No one has thought what you do next. The cook has thought. He's put a bowl in your hand, and it's hot.`,
`grass | Take it round | They're too tired to put out their hands.
gate | Go up to the gate | There's one man who hasn't come out.
street | Walk up into the city | You've never seen it from the inside.`,
`grass | The cook | From the left. Then back for more. Don't spill it.
gate | An old Trojan | That's as far as you go. I've kept this gate for forty years.
street | An Achaean | It's so small. Isn't it? I'd thought that it was bigger.`,
[C('keeper', 'gate', `He is about seventy, and has a helmet on that was made for somebody else. His spear is shaking, but the point of it is a hand's breadth from your chest, and there is a wall behind him. "They've all gone out," he says. "I didn't say they could. Nobody asked me."`,
`relieved | Tell him that he's relieved | You stand up straight, and use the voice. "I have the gate," you say. He looks at you for a long time. Then he turns the spear round, as they must have taught him to when he was eighteen, and gives it to you. He tells you that the left leaf sticks. He goes and sits down on the grass, with the others, and is asleep before the bowl gets to him.
past | Walk past him | You put the point aside with the back of your hand, like a branch. It isn't difficult. He stays there, facing outward, with his back to you. All that day people went in by him with carts, and came out by him with carts, and he watched them all, and was still there when it got dark.
fought | Take it away from him | It should have been easy. He gets it into your arm; not deep. After that nobody can say who it was who did it. There were several of you. He'd been quite right about the gate: he was the only one of them that you ever had to fight for it.`)],
{ won: `They counted them, later, and there were more of them than of you. She came out last. Nobody noticed at first; she was carrying a jar for somebody. One had thought that there would be a sort of light. She had grey in her hair, and she asked the cook if there was any left.`,
relieved: `You kept the gate till sunset. You'd said that you would. The left leaf does stick. You had to put your shoulder to it, and you found, at the height of your shoulder, a place that was worn quite smooth.`,
past: `They pulled the wall down that winter; it was in the terms. It took the whole army, and it took three months, and it had taken ten years; and the old man was there every day, on a stool, watching, and now and then he'd tell them how it had been put together.`,
fought: `It healed badly. It aches when there's rain coming. You're quite a good judge of weather now, and people ask you: shall we get the hay in? And you put your hand on your arm, and say yes, or no; and that's what is left of Troy.`,
lost: `You'd put down the bowl, to have both hands. That was all it was.` }),
E(18, 'last_doors', 'Both Doors', 'trojan', 'trojan', 'morning', 'walk', 'the plain before the gate', 'the day they went out',
`"Both doors," the king said. It takes six of you to lift the bar; you're not as strong as you were. It has been so long since the left one moved that there's a bird's nest behind it. Then there is all that light. You've been asked to walk in front. It was thought that they wouldn't shoot at someone who was walking slowly.`,
`walk | Walk out in front of them | Not too fast. There are people behind you with sticks.
line | Bring them to the ditch | They've all stood up, over there.
wolves | Keep these off them | Not everyone's heard that it is over.
sit | Sit down | That's all. That's as far as it goes.`,
`walk | An old woman | Slower. I'm not going to run, for them.
line | The king | Don't look at their hands. Look at their faces. I found that it worked, once.
wolves | A Trojan | They're after the girls. Those ones, there, from the side!
sit | An Achaean | There's a, there is soup. Do you want it? It's hot.`,
[C('spear', 'line', `It's only now that you notice you've still got your weapon. You've had it so long. Everyone behind you has put theirs in a heap by the gate, and one can see the line of Achaeans looking at it, in your hand, and thinking.`,
`laid | Lay it down in front of them | It makes no noise in the grass. A man across from you with a scar right down his face looks at it, and at you, and then he bends down, slowly, because of his back, and lays his next to it.
kept | Keep it | You carry it point down, like a man with a hoe. They let you. And it's as well that you had it.
broken | Break it over your knee | It takes three goes. It's good ash. By the third there's somebody laughing, on both sides, not unkindly; and it is easier, after that, to walk the last part.`)],
{ won: `So you sat on the grass, in the sun, eating soup, and looked at your city from the outside. None of you had, for ten years. It's a pretty place. You could see your own roof. "Somebody's left a door open," your mother said.`,
laid: `They're both still there, you've been told: yours and his. The grass has come up through them. The sheep walk round. Neither of you could think of a reason to be the one who picked his up.`,
kept: `Six people are alive because you had it, and you know all of their names. Two of them asked you to their weddings. You kept it by the door, for years, wherever you lived. In the end you used it for beans.`,
broken: `You have half of it. A man with a scar has the other: he asked you for it, by signs, that evening. He was going to use it for an axe, he told you, or perhaps for a flute. You never found out which.`,
lost: `It was a mistake. Everybody has said so. It was a man, with a sling, who'd been told to watch you, and whose hand had got tired. They carried you in between them, some of theirs and some of yours; and after that nobody on that field could have lifted anything.` }),
E(18, 'last_oars', 'The Last Morning', 'achaean', 'argive', 'dawn', 'battle', 'the ditch', 'the launching of the ships',
`Nobody gave the order. You heard one keel go, and then another, a sound like a big animal clearing its throat; and when you came out of your hut half the beach was moving. Someone's put his shoulder to yours already. You go and put your own next to it. Up on the wall, a long way off, they have begun to notice.`,
`shoulder | Get her down the sand | She hasn't been in the water for ten years.
rear | Hold the ditch till the horn | Somebody has to be last.
left | Get back to the ships | That was the horn. That's everyone.
water | Wade out to her | They're holding her, but they can't hold her long.`,
`shoulder | An old rower | On the wave! Not before it. On it!
rear | A captain | Nobody's chasing anybody. We're leaving. Tell them!
left | A voice, behind you | Wait. Wait for me. Is somebody there?
water | An Achaean | Come on! Come on, you fool, she's dragging!`,
[C('him', 'left', `He's in the bottom of the ditch with his leg under a cart. He isn't one of yours. He's about your own age; he must have come over with the first of them. He's stopped calling out, now that he sees which side you are. Down on the beach they've started to beat the side of the ship with an oar.`,
`lifted | Lift the cart | You get your back under it. He comes out on his elbows, and then lies there, looking up at you, and says something. It's one of the few words that you know. It's what they say when you hand them bread. You run; and it's further than it was.
stepped | Leave him | He'll be found. There are people coming over the plain who know his name. You say this to yourself all the way down to the sea, and then, now and then, for thirty years.
drink | Give him your water | It's all you have time for. He drinks it, with both hands, watching you over the top. When you look back from the beach there's somebody bending over him, and he's holding up the flask, and pointing.`)],
{ won: `When the wall had gone down into the sea, someone began to sing, and it turned out that you'd all forgotten the words. So you rowed. After a time one of you said, "What will you tell them?" No one answered that. "I shall say that we won," somebody said, and there was some thinking about it, and then you had to stop rowing, because of the laughing.`,
lifted: `There was a ship from there in the harbour, twenty years on, with figs. The captain walked with a stick. He looked at you, and you looked at him. He didn't say anything. But he sent a boy up to the house, after dark, with a basket; and in the evenings, sometimes, you say the word over to yourself. You've never asked anyone if you say it right.`,
stepped: `Your wife hadn't married again. She had only got older, like you; it was quite hard to know what to say. You'd be lying there, and hear somebody call. "It's only the owl," she'd say. It was, nearly always.`,
drink: `You were thirsty for two days. Nobody would give you any, because you wouldn't say how you'd lost yours. It's a small thing to be proud of. You've told people about the ladders, and about the river; you haven't ever told them that.`,
lost: `They waited as long as they could. Your bench was left empty the whole way, and it made her pull a little to one side, so that they had to keep on putting her straight.` }),
E(18, 'last_quiet', 'No Smoke', 'trojan', 'trojan', 'morning', 'walk', 'the empty camp', 'the morning they had gone',
`There's no smoke. That was what woke people. The king sent a boy, and then a man; and then everybody was going, in slippers, with the children running on in front. You've looked at that beach each morning for ten years. You know who had which fire. You'd given some of them names.`,
`down | Go down to the beach | You've never walked it. You've only ever run.
things | See what they've left | One doesn't like to touch it.
one | See who's there | There's somebody coughing.
sea | Go down to the sea | That's all there was behind them. It was there the whole time.`,
`down | A Trojan | Listen to that. No, listen. Birds.
things | A child | Was this where the bad ones lived?
one | A Trojan | There's one still here! Bring a spear, somebody!
sea | An old woman | I used to swim here. You won't believe me.`,
[C('sick', 'one', `He's under a cloak, in the last of the huts, with a jar of water beside him, and a loaf that somebody has cut up small, so that he could manage it. He's very hot. He looks at you all in the doorway. "Have they gone?" he says, and you find that you've understood him, every word. You must have been learning it all this while.`,
`carried | Carry him up to the city | He weighs nothing. People get out of the way. An old woman walks along beside you, holding the cloak off the ground, and telling you that you're doing it wrong. "He is somebody's," she says, whenever anyone looks as if he were going to speak.
stayed | Sit down with him | The others go on down to the water. He talks, for a time. It's about a goat. You say yes, now and then. Towards noon he asks if that's the sea; and you listen, and tell him that it is.
killed | Finish it | There is an argument for it, and somebody makes it. Everyone goes out, so as to let you. When you come out they're all looking at a dog. No one asks. It was the last one, you think. Somebody had to be the last one, and it's you.`)],
{ won: `They'd been going to burn it all; but in the end people just came down and took things: a door, a bench, a good rope. You can still see it, about the city. Somebody's shutters are out of Ajax's hut. The ditch is a bean-field. Children play at it. They toss for who has to be the Achaeans.`,
carried: `He got well. It surprised everybody. He couldn't go home, there was no one to take him, so he mended pots. He had a stall by the gate for twenty years. They called him the Army. "How's the Army?" they'd say; and he'd say, "Holding."`,
stayed: `You buried him where the hut had been. You didn't know his name, so on the stone they put: a man who had a goat. People leave things there. Nobody remembers now which side he was on, and there are some who'll tell you that he was from here.`,
killed: `They had a feast, with torches, that went on for nine days. You went to it. You were asked to say something, having been there from the start. You stood up. You could hear the sea, now that there was nothing in the way of it.`,
lost: `There was a stake left standing in the ditch, that was all, under the grass.` }),
E(18, 'last_oak', 'Under the Oak', 'achaean', 'argive', 'gold', 'walk', 'the oak of Zeus', 'the peace',
`It's to be done under the oak, by two old men. You've been chosen to stand there. You aren't to say anything; there is to be one from each side, somebody whom the others will know, and you're to stand there and be seen, with nothing in your hands. You've washed your neck. The one from their side has washed his too. You've met before.`,
`oak | Walk to the oak | They've let the grass grow, the whole of this year.
swear | Stand there while they swear | It takes a long time to say. Old men wrote it.
stop | Stop him | There's always one.
swap | Give him something | It is the custom. Nobody told you, and he's holding something out.`,
`oak | An Achaean | Hold your head up. You look as if you'd come about the drains.
swear | An old man | So much bronze. So much oil. And she's to go home, if she likes.
stop | Somebody in the crowd | My brother! What about my brother? What's he worth, in oil?
swap | The other one | Here. It's only a knife. It was my father's.`,
[C('brother', 'stop', `You've got him by the arms. He isn't trying very hard to get away. He's crying, in the way that men do who haven't done it before. It has all gone quiet, up to the wall and down to the ditch, and the two old men are standing there with their hands on the lamb.`,
`named | Ask him his brother's name | He tells you. You say it, out loud, so that it carries. There is a wait; then somebody on the other side says one; and then somebody on yours. It goes on until it's dark. The old men sit down after a time. Nobody's in a hurry. It turned out that that was the peace, and the rest was only bronze and oil.
led | Lead him away | You walk him off through the ranks with your arm round him, talking about nothing, as one does with a horse. When you come back it's over, they've cut the lamb. You never did hear what was sworn.
bound | Have him held | They tie his hands. It's done quite gently. One can hear him all through the oath, and the old man reading it has to raise his voice. It's a good peace. It lasted for years. No one who was there likes to talk about it.`)],
{ won: `They've opened the gate, and put stones to keep it open. There's a man in the street, in his shirt, haggling over a jar. He's got a scar down the whole of his face. "That's robbery," he says; and the potter tells him that he may as well know it's the third best jar; and you stand there for a time, and listen, as one would to music.`,
named: `They do it every year now, on that day, under the oak. They read out the names, theirs and yours, just as they come. It takes until dark. Children fall asleep. At the end there's soup; and somebody always says that there's a name missing, and gets up, and says it.`,
led: `He keeps bees. You see him now and then at the market. He's never spoken of it, nor have you. But he'll always put in an extra comb; and when you say it's too much, he looks at you for a moment, and says that it isn't.`,
bound: `She did go home. They say that they get on quite well. You were given a tripod for it, for standing there. You don't know what to do with it. It holds the door open, in the summer.`,
lost: `It was a small knife. He hadn't meant it for you. The two old men looked at one another for a while over the lamb; and then they went on, and finished it, word by word, because if they hadn't it would have been for nothing.` }),
];
