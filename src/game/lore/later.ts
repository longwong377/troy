// Six more parts of the Song: the ones that singers leave out when it's late, or when there are certain people listening.
import { C, E, type Episode } from './episode.ts';

export const LATER: readonly Episode[] = [
E(4, 'wolfskin', 'The Man in the Wolfskin', 'trojan', 'trojan', 'night', 'night', 'the plain, among the dead', 'the night of the wolfskin',
`"Who'll go and look?" says Hector. Nobody says anything. It's very late, and the fires down by the ships are as thick as stars. You're Dolon: not much to look at, and the only boy among five sisters; but you can run. "I will," says somebody, and it's you. You've asked for Achilles' horses, if you come back. Hector has sworn that you shall have them. He was smiling a little. You've got a wolfskin, and a cap that was a weasel.`,
`skin | Put on the skin | From a distance it might be a dog. That's the idea of it.
dead | Cross the field | Yesterday was a bad day, and nobody's had time to tidy up.
count | Count their fires | Three places, and lie still in each one.
steps | Run | Two of them. They've been behind you the whole way. They were going the other way, to look at you.
knots | Get your hands loose | They have gone to see whether it was true.
home | Go home | You can run. It's the one thing everybody knows about you.
warn | Get to the Thracians first | You told them where; and you told them that there weren't any sentries. They're walking. You can run.
stay | Keep him off them | There are nine men behind you with no shoes on.
creep | Go home, and don't run | Nobody's after you. But they've put out sentries, now that it's too late, and what they are looking for is a dog.`,
`skin | Hector | Go on your belly after the tomb. And, Dolon: it's only looking.
dead | A voice, among the dead | Is it morning? You there, dog. Is it morning yet?
count | An Achaean sentry | I'd give this whole beach for an onion.
steps | A quiet voice | Not a dog. Dogs don't look round.
home | A loud voice | There! There he goes!`,
[C('ask', 'steps', `There are two of them, a broad one, and one who's enjoying himself. The broad one has a sword laid along your neck. It's cold; you hadn't thought that it would be so cold. "Don't think about dying," says the other one, quite kindly. "Tell me how it's all laid out over there. Who's asleep? Where are the new ones, from Thrace, with the white horses?"`,
`told | Tell them everything | It comes out of you like water. The Thracians, at the end, on the left. No sentries. Thirteen of them round the king. White as snow, yes. You hear yourself putting in things that they hadn't asked. When you've finished there is a silence. "Thank you," says the one who smiles; and he ties your hands with your own belt. "He'll keep," he tells the other.
lied | Tell them something else | You tell them the south side, by the fig tree. You tell them there's nobody there but the baggage. It's where the Dardanians sleep in their armour, because Aeneas doesn't trust anybody. The one who smiles looks at you for a good while. "You know, I almost think," he says; and doesn't finish. They tie you up, and go. They go south.
silent | Say nothing | You find that you can't. It isn't courage. Your teeth are knocking together, and there's no room to get a word through. The broad one lifts his arm. "Leave it," the other says. "He's got sisters. Look at him, he's got sisters all over him." They tie your hands with your own belt.`)],
{ won: `Hector was still up. He listened to all of it, and asked good questions. You didn't get the horses; no one ever did. He gave you his own cloak, to go to bed in. Your youngest sister had waited up. She wanted to know what the wolfskin was for. "It was so they'd think that I was somebody else," you said.`,
told: `They'd killed thirteen in their sleep, and the king was the thirteenth. They took the white horses. One could hear the hoofs, going away down to the ships. Nobody ever asked you how they'd known where to look. You've waited, all your life, for somebody to ask.`,
warned: `Six of them, or seven, sat round you until it was light, with blankets on, and nobody spoke your language. They'd kept the horses. In the morning their king came to look at you. He took off one of his arm-rings, and it went twice round yours. Hector asked how you had known to go there. You told him that you'd heard something. "That's what I sent you for," he said. It was in your mouth to tell him; and it's been there ever since.`,
lied: `You could hear it from the tomb: shouting, and then a good deal more shouting, and two people running extremely fast in the other direction. Aeneas asked who'd sent them. "I did," you said. It was the only thing that you ever said that was repeated.`,
silent: `They got the horses anyway. They'd found some other boy. You've thought about him. He must have been lying quite near; and you hope that he had been able to talk, and that it was quick, and that he hadn't any sisters.`,
lost: `In the usual version he dies on the plain, by the tamarisks, and no one is sorry. They hung the skin up on a bush, so as to find the place again in the dark. It was only a wolf's. He had got it from an uncle.` }),
E(12, 'dawns_son', 'Somebody’s Father', 'achaean', 'argive', 'dawn', 'battle', 'the plain', 'the fight for the old man',
`They've got somebody new. He's as black as a good bronze pot, he is the best-looking man any of you has seen, and his mother, they say, is the dawn. Everybody who goes near him falls over. You're Antilochus: you won a mare, a while ago, and gave her back. Your father's Nestor. He's eighty, nearly, and he will go out in the chariot, and tell people about how it was done in his day; and somebody has just shot one of his horses.`,
`father | Get to your father | He's calling you. He's calling you by your brother's name, but it's you that he means.
trace | Cut the dead horse loose | It's plaited hide. He plaited it himself, and he knew how.
between | Stand in the way | He has seen the chariot. He's walking. He isn't in any hurry at all.
last | Give him time to get there | It's about two hundred paces to the ditch, at an old man's pace.`,
`father | Nestor | Thrasymedes! No. The other one. Boy!
trace | Nestor | Not with a knife that's been in somebody. You'll spoil the edge. Give it here.
between | Memnon | Is that your father? He has a fine voice. I'm sorry about this.
last | Nestor | Don't you bend your back like that! Keep your shield up!`,
[C('back', 'between', `The wheel's moving. Then it stops. He has looked round. He's holding the reins up in one hand, and he's looking at you, and at who's coming, and you can see him working it out. He has always been quick. He begins to turn the horses.`,
`shouted | Shout at him | You call him an old fool. You've never spoken to him like that. You tell him that he's in the way, that he has been in the way for ten years, that no one listens to the stories. You see it go in. He turns his face to the front, and shakes the reins.
asked | Ask him to go and get help | "Get Achilles!" you shout. "Tell him that I need him!" It's something to do. He nods. He's always liked to be sent for people. He goes off at such a pace that he nearly has the wheel off on a stone, and he's shouting it already.
waved | Wave | You put your hand up, as you used to on the road, on the first day, when he'd go off to the ships. He puts up his. He was always the one who'd go first; there wasn't any sense in making a business of it.`)],
{ won: `Nestor got to the ditch. They told him there. He sat with the reins in his hands, and for once he hadn't got anything that it reminded him of.`,
shouted: `He tells it himself, at dinner, to this day. "He called me an old fool!" he says. "In front of everybody!" and he laughs until someone has to take the cup from him. "It was the only way. He knew that it was the only way. He was the clever one." And then he'll tell you about the mare.`,
asked: `He brought him, too. He drove straight through the middle of the camp, and stood up in the car and roared, in front of Achilles' hut. It was the last person that Achilles ever did anything for because he'd been asked. Memnon lay where he fell, and in the morning everything there was wet.`,
waved: `He keeps the mare. He won't have her driven. Of an evening he goes along to the fence, and she comes over, and he puts up his hand to her: so, quite high, as if she were some way off.`,
lost: `It was over so soon that the old man had only got the horses round. He was coming back for you. He came back at a gallop, eighty years old, with his white hair all on end; and Memnon stood aside, and lowered his spear, and let him through.` }),
E(13, 'one_arrow', 'One Good Arrow', 'trojan', 'paris', 'morning', 'battle', 'the Scaean Gate', 'the arrow at the gate',
`He's in the gate. He has come across the whole plain, by himself, in front of everyone, and he's put his shoulder to it; and the people who ought to be stopping him are running past you with their mouths open. You're Paris. You know what they think, you've heard them say it. Your brother would have gone down there. But he did, and it's how he died. So here you are on the wall, with the sun in your eyes, and a bow, and it turns out that you aren't frightened in the least. It's really very odd.`,
`ladders | Stop the ones behind him | If they get there too it's all finished, whatever you do about him.
him | Shoot him | Well, somebody's got to try.
heel | One more | The bow has gone quite light. There's someone standing behind you; don't look.
down | Go down to him | You needn't. Nobody would expect it of you.`,
`ladders | A Trojan | It's only you, is it? Oh, gods.
him | Achilles | Is that Paris? Shoot! Shoot again! I like it!
heel | A voice, close to your ear | Lower.
down | A Trojan | Don't go near him. He's still, he is still moving!`,
[C('last', 'down', `He is sitting against the gate with his legs out in front of him, like a boy on a doorstep. There's hardly any blood. It isn't even a bad wound: it's only that it is that one. "You!" he says. He begins to laugh. "It would be. Hector told me. He said, at the gate. He said, by Paris." He has gone a bad colour. "I thought that he was being rude."`,
`water | Give him some water | He drinks it. "That's good," he says, as if you had made it yourself. Then he asks whose the little boy was, on the wall, the day that he'd dragged your brother round. You tell him. He nods several times. When you take the cup from him he hasn't let go of it.
sat | Sit down beside him | Neither of you can think of anything. The sun has got as far as his feet. There are swallows. "I'd have liked to have been a bit older," he says presently; not to you particularly. You say that thirty isn't up to much. "Isn't it?" says Achilles. "No. I don't suppose that it is."
sorry | Tell him about your brother | You tell him that Hector used to carry you home on his back, when you were small, and pretend not to know that you were there. "Has anyone seen Paris?" he'd say. Achilles listens with his whole face. "Mine did that," he says. "Well: my cousin." It is the only conversation that you have ever had about it with anybody.`)],
{ won: `They fought over him until dark. Ajax carried him home on his shoulders, all that way, with half the city throwing things. In here they made a song for you, with your name in it. You asked them to stop. You kept hearing him laugh.`,
water: `She asked you, that night, what he'd been like. "Thirsty," you said. She looked at you as though you'd said something that she'd been waiting nine years for.`,
sat: `Somebody saw it from the wall, and it was all over the city by supper: Paris, sitting on the ground with him, looking at birds. They thought it was typical. It was, really. You didn't mind. It is a thing that not one of them had ever done.`,
sorry: `Ten days afterwards someone shot you, with an arrow, from a long way off. It hurt a great deal. While they were carrying you up the hill you were heard to say, quite cheerfully, to somebody whom nobody else could see: "Has anyone seen Paris?"`,
lost: `It was Hector who should have been there. Everybody said so afterwards, those who were able to; you'd said it yourself, up on the wall, out loud, just before.` }),
E(14, 'sheep', 'Ajax in the Dark', 'achaean', 'ajax', 'night', 'night', 'the camp, in a fog', 'the night of the sheep',
`You carried him back. You had him on your shoulders, all that way, with stones coming down like hail, while Odysseus kept them off; and everyone agreed, afterwards, that you'd carried him very well. Now there's his armour. They've had a vote about it. Odysseus made a speech, and it was a good speech. You're Ajax. You said: "Throw it in the middle of the Trojans, and see which of us brings it back." There was a silence, and then they counted the pebbles.`,
`vote | Hear what they've decided | You know already. You can tell by the way they are all so busy.
fog | Find the kings | It came up out of the sea at midnight, and it's very thick; and in it everything's simple.
ram | Find Odysseus | There he is. He's tied up already. Somebody's been very thoughtful.
morning | See what you've done | It's getting light.
sea | Go down to the water | You've got a sword with you. You can't think what for.`,
`vote | Agamemnon | It was a fair count. I counted them myself.
fog | A god, somewhere on the left | There! There's one of them. There's another.
ram | Ajax | Now make a speech.
morning | A shepherd | My lord? My lord, what did they do?
sea | Tecmessa | I've brought the boy. He wanted to see you. He isn't afraid of you. Look, he isn't afraid.`,
[C('hands', 'vote', `Odysseus has it over his arm. He doesn't look as if he'd won anything. "It ought to have been you," he says, quite low, so that only you will hear. "I know that. I'd no idea that I was going to be so good." He holds his hand out.`,
`took | Take his hand | You take it. You can feel all the small bones. Everybody breathes out. You go away along the ships with your arms hanging; and somewhere behind your eyes, very quietly, somebody begins to laugh.
walked | Walk past it | You go past his hand as one goes past a post. No one says anything. The fog is just coming in, over the sterns, about as high as your knees.
spoke | Say what you think | You aren't any good at it. "I held the ships," you say. Then you can't think of anything else, and you stand there. You can see them being patient. "I held the ships," you say again.`),
C('sword', 'sea', `The sun's coming up. The sheep are all along the sand behind you, very white. The boy has got hold of two of your fingers; he can't get his hand round any more than that. She is standing with the water round her ankles. She doesn't ask you for anything. She used to be a king's daughter, before you came.`,
`given | Give her the sword | You put it into her hands. She holds it for a moment, it's as long as she is; and then she turns round and throws it, with both arms, like somebody emptying a tub. It goes in without much of a splash. You sit down, then. The boy sits down as well. After a time you find that you're explaining to him about sheep.
sat_down | Sit down in the shallows with the boy | You sit down, and the sea comes in round the two of you, and goes out. "Did you hold the ships?" says the boy. You say that you did. "All of them?" "Yes," you say, "all of them, for a day." He thinks about it. "Was it heavy?" he says. And that, for some reason, is what does it, and you can put your face in your hands.
teucer | Ask her to fetch your brother | "Get Teucer," you say. "I don't think that I ought to be by myself." It's the longest thing you've said to her in a year. She doesn't run. She sends the shepherd, and she sits down next to you, close to, on the wet sand; and she keeps hold of your belt until he comes.`)],
{ won: `There is another way of telling it, and it's the one that you'll have heard. I sang it like that for years. But a woman came up to me once, afterwards, with a very large son, and she said that it wasn't so. "Who told you?" I said. "He did," she said. So this is how I do it now.`,
given: `He paid for the sheep. It took him three years. He's buried in his own field, at Salamis, under a stone that it took eleven men to put up; and they say that he'd carried it there himself, one evening, to see if it would do.`,
sat_down: `The boy grew up to be a very big man, and not at all a clever one, and people used to come from other islands to ask his advice. "Was it heavy?" he'd ask them. You'd be surprised how often it was the right question.`,
teucer: `They sailed together, the three of them and the bowman. It was a long way. At night they'd hear him walking up and down, and one of them would always get up, and walk up and down with him. Nobody ever made a song of that. I don't know why not.`,
lost: `In the morning the shepherd came, and counted. That was how they found him: there was one too many. He'd lain down among them, in the fog, and somebody had been very frightened, and had had a spear.` }),
E(15, 'bad_foot', 'The Man on the Island', 'achaean', 'argive', 'morning', 'walk', 'the island of Lemnos', 'the fetching of the bow',
`A prophet has said it can't be done without the bow of Heracles; and the bow of Heracles is on Lemnos, with the man it belongs to. They left him there ten years ago. A snake had bitten him in the foot, it smelt, and he screamed at the wrong moments. You're Neoptolemus, Achilles' son. You are seventeen, and you've been in the war for eight days. Odysseus has explained to you what to say. He can't come himself. He was the one who'd rowed the man ashore.`,
`trail | Find out where he lives | There's a smell. One ought not to mention it.
bow | Walk up to him slowly | Your hands where he can see them. He's had ten years of gulls to practise on.
foot | Help him with the foot | Nobody has touched him since the ship.
hold | Hold the bow for him | He's going to be ill now, he says. He'd rather that you had it, while he is.
ship | Take him down to the ship | He leans on you. He weighs nothing. He won't stop talking.`,
`trail | Odysseus | I'll be behind that rock. He mustn't see me. He's got very good eyes.
bow | Philoctetes | Stop there! Is that Greek? Say something. Say anything, say it in Greek.
foot | Philoctetes | You needn't look. I don't. Tell me about the other ships.
hold | Odysseus, a long way off | You've got it. You've got it in your hand! What are you standing there for?
ship | Philoctetes | And what's the news of Ajax? I always liked Ajax.`,
[C('truth', 'foot', `He asks whose son you are; when you tell him he puts his hand up to your face, as though you might go out. "You look like him," he says. "Are you going home? Will you take me home? You could put me in the bilge. You could put me at the back." You have been told what to say to this. You're to say yes.`,
`lied_home | Say yes | "Yes," you say. "We're going home." He doesn't make any noise. He sits there with his mouth open, and it runs down into his beard. He begins to collect his things: a cup, a flint, some rags that he's washed. It takes him no time at all.
told_him | Tell him the truth | You tell him that it's Troy, that Odysseus is behind that rock, and what you'd been supposed to say. It takes some time. He's got an arrow on the string, but he seems to have forgotten it. "He's got fat, I expect," he says at last. "Has he got fat?"
half_true | Say you'll take him off the island | You say that you will take him off the island. It's true, as far as it goes. He's looking at you with his head on one side, like a bird at a crumb. "You've got an honest face," says Philoctetes. "It must be a great nuisance to you."`),
C('bow_held', 'hold', `He's lying on his face among the rocks, with his fists full of sand. You've got the bow. It's a good deal heavier than it looks.`,
`stayed | Stay with him | You stay. He doesn't know that you're there. You keep the gulls off.
took_bow | Go | You go. It's quite easy to begin with. It's only walking.`)],
{ won: `There was a doctor's son at Troy who mended the foot in a week. It had only wanted cutting. He used to stand and look at it. He shot Paris with the bow, in the end, and that was that, really, except for the horse. You've sometimes thought that the bow had very little to do with it. It was more that they'd gone back for him.`,
stayed: `You held it until he woke. He asked how long it had been, and why you were still there, and you couldn't tell him. They say that you did terrible things later on, in the city, by the altar, and so you did. But there's one old man who'll always say, when your name comes up: "He stayed, though. He'd got it in his hand, and he stayed."`,
took_bow: `You were half-way to the boat, with it under your arm, when you heard him wake up. He didn't scream. He called your name, twice, to see if you were there. Odysseus said it was extremely well done. You went back, in the end. You carried him down yourself. He never asked you about it, and he didn't talk any more, either, all the way to Troy.`,
lost: `The gulls are very bold there. He buried the boy himself, on one leg, with a flat stone, and talked to him while he did it. It was the longest conversation that he'd had in ten years.` }),
E(16, 'wooden_goddess', 'The Small Wooden Goddess', 'trojan', 'trojan', 'night', 'night', 'the citadel', 'the night of the theft',
`She's about as tall as a child of twelve, made of olive wood, and she fell out of the sky. As long as she's in the city the city can't be taken: everyone knows it. You've been given the night watch at her temple. It's the best posting that there is. Nothing has happened there for four hundred years. You've got a lamp, and a spear, and a piece of cheese.`,
`round | Go round, and try the doors | Three of them. Then you may have the cheese.
beggar | See who that is on the steps | There shouldn't be anybody.
empty | Go in and look at her | You only want to say good night. You've been saying it for some time now.
chase | After him! | He's carrying her like a baby. He's going down through the city!
tell | Decide what to do about it | It'll be light in an hour, and they'll come up with the flowers.`,
`round | Another guard | All quiet? It's always quiet. I'm going to be buried up here.
beggar | A beggar | Only an old man, sir, only getting out of the wind.
empty | You | Good night, lady. Lady?
chase | A deep voice, ahead of you | Go home, boy! You haven't seen me!
tell | An old priestess | You're early, dear. Is anything the matter?`,
[C('old_man', 'beggar', `He's in rags, and somebody has given him a beating, quite lately, and well. He has a scar on his thigh as long as a hand; it isn't the kind that beggars have. He's got very good teeth. "They set the dogs on me," he tells you. "At your lower gate." He's looking at your cheese.`,
`fed | Give him the cheese | He breaks it in two, and gives you half of it back. "What's she like to look after?" he asks. You say that she's no trouble. "I should think not," he says. He gets up, when he has finished, rather more easily than he sat down. "You have been very kind," says the beggar. "I'd stay out of the lower town tonight. If I were you."
turned | Send him away | He goes, with a good deal of groaning, down the steps, and round the corner. The groaning stops there. You notice that. You think about it for a bit; and then you think, well, he has got round the corner.
asked_scar | Ask him about the scar | "A boar," he says, at once. "When I was a boy, on my grandfather's—" and there he stops. It's the first true thing that he's said, and you both know it. There aren't any boars at Troy, or beggars with grandfathers. He looks at you sadly. Then he blows out your lamp.`),
C('report', 'tell', `There's a small square mark on the stone where she used to stand, paler than the rest. You're the only one who knows. Down there the bakers will be getting up. For ten years, whenever it was bad, people have looked up this way, and seen the lamp.`,
`rang | Ring the bell | You ring it. They all come out, in their shirts, with their hair down; and you tell them. It's so quiet that you can hear the sea. Then somebody says, quite calmly: "Well, then, we shall have to do it ourselves."
carved | Put something in her place | There's an old door-post, in the yard at the back. You've got a knife, and an hour. You aren't a carver. But the light's poor in there, and people don't really look at her: they look down. When the priestess comes she stands there for some time. She puts the flowers round its neck, and straightens them. "She looks tired," is all she says.
kept | Say nothing | You shut the door, and stand in front of it, as you do every night. When they come you tell them that she isn't to be disturbed. You say it so well that you believe it. You've got a good, plain face. That was why they'd given you the post.`)],
{ won: `The two of them got her down to the ships in a grain-sack. They say that on the way she turned her head, once, and looked at the one who was carrying her. He'd never talk about it. He was a brave man, and he went to live in Italy.`,
rang: `It was a good summer for the city, that last one. People mended things. They'd got into the habit of asking each other how they were. There are some who say that it's the only time that Troy was ever really defended.`,
carved: `When it all burned, there was one woman who went back in for the goddess, through the smoke, and brought her out in her arms. She got as far as Italy with it. They've a temple for it there, with columns. It is on the whole rather a poor likeness of a door-post.`,
kept: `They'd come up of a morning, and look at the shut door, and go down again looking better. You thought of telling them, every day. When the horse was standing there on the sand somebody said: "But we've got the goddess. What can happen to us?" And they all looked up the hill, at you, and you nodded.`,
lost: `They found the lamp first, on the steps, and then the cheese. He hadn't started it. They looked for a long time to see what had been taken, and nobody could think of anything.` }),
];
