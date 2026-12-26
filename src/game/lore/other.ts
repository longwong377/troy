// The same days, as somebody else tells them: whoever was standing opposite. They aren't lying, and neither was he.
import { C, E, type Episode } from './episode.ts';

const mine = (e: Episode): Episode => ({ ...e, roman: 'The other side of it' });
export const OTHERS: readonly Episode[] = [
E(1, 'other_landing', 'The Old Man With the Horn', 'trojan', 'trojan', 'dawn', 'battle', 'the beach', 'the landing',
`They gave you the horn because you were no use for anything else. You're sixty-one, and somebody has lent you a helmet, and it comes down over your eyes. "Sit on the dune," they said. "If you see a ship, blow." You've sat there for eleven nights and you have seen a dolphin. Now it's getting light, and the sea has gone a funny colour. It's gone brown. You stand up to see it better. It isn't the sea.`,
`look | Go up and look | You have never seen a thousand of anything.
blow | Blow the horn | You have practised. Your daughter has asked you to do it further from the house.
one | Throw what you've brought | There's one of them in front, all by himself. He's laughing. Nobody told you that they would laugh.
over | Get out from under him | He has come over the top of the dune with the sun in his face, and you're what he has found there.
home | Run home | Everyone will ask you. You're the only one who has seen all of it.`,
`look | You | One. Two. Three. Four, five...
blow | A shepherd, below | All right! All right! I heard you!
one | Your captain | Wait till they're in to the waist. Wait. Wait!
over | The man | It's only an old man.
home | A woman on the wall | Whose is he? Open it, he's one of ours!`,
[C('counted', 'home', `They've all come down to the gate. There's an old man holding you up by the arm, and you see that he's the king. "How many?" he says. He's quite kind about it.`,
`told_many | "All of them" | Nobody says anything. Then someone begins to pull the shutters to, and then everyone does, all along the street. It takes nine years to get them open again.
told_tired | "They're only men. They looked tired" | He laughs! He puts his hand on your shoulder; it's quite heavy, with the rings. He's no younger than you are. "Then we'll wait until they've rested," he says. People told that story for years. It's not a bad one, for the first day.`)],
{ won: `They let you keep the horn. You blow it every morning after that, from the wall, so that they'll know over there that you're still here. You get rather good. Sometimes, in the fourth year, or the sixth, one of them blows back. You're seventy when it's over.`,
lost: `The singer stops. "No, he got home," he says. "I had it from him. He'd one ear that was no good, and he couldn't abide fish." He goes back to where the horn is.` }),

E(2, 'other_dark', 'The Wall', 'achaean', 'ajax', 'dusk', 'duel', 'the open ground between the armies', 'the champions’ duel',
`You didn't put your lot in to win. You put it in because the others were looking at their feet. Then they shook the helmet, and yours jumped out, like a frog; and now you're walking, and there are a good many people looking. You aren't quick. You've never said that you were. When you were small you stood in a doorway once, and nobody could get in, and your father laughed until he had to sit down. It's the only thing that you know how to do. He's over there in the crest, waiting. He looks tired. He looks nice.`,
`walk | Walk out to him | It's the door again. It has been the door all your life.
keep | Don't be moved | He'll come at you like weather. Weather stops.
rock | Pick one up, and throw it | There are some good ones lying at the edge. No one else ever wants them.
bare | Decide what's fair | That was his shield.
dark | Go on till the heralds come | He's hit you twice and you've hit him twice. One of you ought to say something.`,
`walk | Hector | You're a big one. Good evening.
keep | An Achaean | Stand, Ajax! Just stand!
rock | Your brother | Not that one! That's somebody's boundary!
bare | Hector | Well? You're not going to wait for me, surely?
dark | A herald, a long way off | It's getting late, my dears!`,
[C('fair', 'bare', `He's looking at what's left on his arm: two straps and a piece of wood. There's a man running out from their side with another. You could be there before the man.`,
`let_him | Wait for the man | You lean on your spear. You can hear them on both sides, not saying anything. The man's so frightened that he gives it to Hector upside down. "Thank you," says Hector, over the top of it; and you don't know which of you he means.
pressed_him | Go in | There's a sort of groan, from both sides. He's quick, even like that. Someone behind him has thrown a stone at you, and then there are several. You've done nothing wrong. You go over it afterwards, at night, and you never have.`),
C('belt', 'dark', `He's giving you his sword. It has silver nails in it. Everyone is waiting to see what you have got. You've only got what you're wearing.`,
`gave_belt | Give him the belt | It's purple; your mother made it. It goes round him with some to spare. He'll be pulled along by it, one day, behind somebody's horses. You will do a thing with the sword that I shan't tell you now. But that evening they were only presents.
gave_hand | Give him your hand | He takes it. He has a small hand, for him. "Next time, then," he says. You tell them that you gave him the belt; it makes a better story, and you can't think where you put it.`)],
{ won: `Agamemnon cuts you the long piece from the back of the ox, with his own knife. They all want to know what he was like. You think about it. "He was tired," you say. They laugh, and they think that you've made a joke; so you eat your meat.`,
lost: `"He never fell," says the singer. "Not then. You're thinking of another time." He looks at the door for a while. It's a good wide one. "Again," he says.` }),

E(5, 'other_fire', 'Not Her', 'achaean', 'salaminian', 'night', 'night', 'the ships', 'the night of the fire',
`She's called the Dove. You helped to build her. There is a place under the third bench where you cut your name, spelled wrong. She's been out of the water for nine years, and there are mice in her, and you have still washed her down every new moon, in case. Now the gate's gone. You can hear it go, all the way along the beach, like something with a lot of legs. Ajax is walking up and down on the deck above you, with a pole as long as a mast, and he's talking to himself. "Not her," he says. "Not her. You can have the others."`,
`hold | Keep them off her | They've got torches. The pitch in her seams is nine years dry.
beat | Beat the fires out | With whatever you've got. With your cloak. With your hands.
bench | See what's coughing | There's someone in there. Under the benches, where you'd go to be out of the wind.
look | Go out and meet them | A horn, from the far end. Nobody has been fighting at the far end for a month.`,
`hold | Ajax, above you | I'll do the tall ones!
beat | Ajax, above you | It's caught! Left! No. The other left!
bench | Somebody | Is it morning?
look | Everyone | It's Achilles! Look! It's Achilles!`,
[C('whose', 'look', `He has gone by you, quite close, in the gold. Everybody is shouting the name. You rowed next to that man's friend for two summers. You know how he runs. He turns his left foot in.`,
`said_nothing | Shout the name with the rest | They're running! Look at them run. It doesn't matter who's in it, does it, as long as they run? You shout until you've no voice. You think of him later, when it's got quiet.
said_who | "That isn't him" | Nobody hears. One man does; he looks at you, and he looks at the gold going away over the plain, and he says: "Don't. Don't tell them. Let us have it till tonight."`)],
{ won: `She's burned as far as the third bench. You sit down next to her with your hands in a bucket. In the spring somebody has to say which ships will still swim, and he kicks her, and says: "This one?" And Ajax, who never says anything, says "Yes."`,
lost: `The singer has got soot on his face, or it's the light. "She didn't burn," he says. "One did. The one next to her. Listen again."` }),

E(8, 'other_gate', 'Three Times Round', 'trojan', 'hector', 'noon', 'duel', 'the Scaean Gate', 'the duel at the gate',
`They have shut it behind you. You told them to. Everyone who could run is inside, drinking water and looking at each other; and you're leaning on the wall with your shield propped against your knee, like a man waiting for a friend. Your father's up there. He's got his hat off, and he's calling you as he used to when you were in the river. It's very hot. You could put the spear down, you think; and the shield, and the helmet; and go to meet him with your hands open, and talk about it. You've got as far as what you'd say. And then you can see him.`,
`wait | Wait for him | He's a long way off. He's bright. He isn't hurrying.
round | Run | Past the fig tree, past the cart road, past the two springs where they used to do the washing. They're all on the wall, watching, as if there were a prize.
brother | Go to your brother | It's Deiphobus! He's come out. Nobody else would have. He's come out to stand with you.
mark | Make him remember you | You know now. Well then. Not without his knowing that he'd been in a fight.`,
`wait | Priam, from the wall | Come in! Oh, come in, my dear, my dear, come in!
round | A child, on the wall | He's winning! Is he winning?
brother | Deiphobus | I couldn't stay in there and watch. Let's stop running.
mark | Achilles | You must be tired.`,
[C('stand', 'wait', `He's past the fig tree. You can see his eyes. You had it all worked out, what you'd do when you could see his eyes.`,
`ran_first | Run | It isn't a decision. It's your feet. You have never seen your own back before, and now all of Troy can.
stood_first | Stay where you are | It isn't courage. You've leaned on this wall for so long that it seems rude to leave it. He slows down. He hadn't expected that; and for a moment he looks quite young.`),
C('ask', 'mark', `You're sitting down. You don't remember doing it. He's standing between you and the sun, so that he hasn't got a face. There's time to say one thing.`,
`asked_home | "Send me home" | He says no. He says a good deal more than that, and you don't listen; you're looking past him, at the wall. There's somebody up there who isn't screaming. She's just come. She's still got the shuttle in her hand.
asked_nothing | Tell him about Paris, and the arrow | "It'll be here," you say. "At this gate. My brother, of all people." He looks up at the gate. He goes on looking at it for a good while, for a man who's won.`)],
{ won: `She had put the water on to heat, for when you came in. That's all there is about that. They got you back. It took twelve days, and an old man had to go and ask; and you were quite clean, they said, and looked as if you might be asleep. There were nine days of wood, and then a mound. It isn't a very big one. You can see it from the ships.`,
lost: `"Not yet," says the singer. "Give him his three times round." He's an old man, and he has told this one more than any of them; and he's never yet told it without stopping here for a drink.` }),

E(17, 'other_horse', 'The Man Who Heard It', 'trojan', 'trojan', 'dusk', 'night', 'the horse, inside the walls', 'the night of the horse',
`It's over. They've gone. There's a mile of rubbish on the beach, and children are running about in it; and somebody's found a horse, as high as a house, and everyone has pulled. You pulled. You've got the marks of the rope on your hands. Now it's standing in the square with flowers on, and there's a man asleep between its feet with a jug. You've been on the wall for ten years, and what you've learned is to listen. You're only leaning against it to tie your sandal.`,
`knock | Listen to it | Wood makes a noise when it cools. That's all it'll be.
tell | Tell somebody | There must be somebody who isn't dancing.
watch | Go back and stand by it | If you're wrong you'll have missed the party. You would so like to be wrong.
bar | Hold the gate | They only want one thing. It's four paces long, and it's oak, and it's behind you.`,
`knock | The horse | ...
tell | A man with a drum | Kiss it! Go on, everybody has to kiss it!
watch | Somebody, very quietly, above you | Now?
bar | One of them, in the dark | It's only one man. How can it be only one man?`,
[C('what_now', 'tell', `You've told three people. One laughed, one told you to eat something, and one of them was Cassandra, who had already told everybody. It's nearly dark. They're lighting lamps.`,
`stayed_up | Get your spear | You go by your own door on the way. They're asleep. You stand there for a bit, and then you pull it to, quite quietly, and go back to the square.
had_drink | Have one drink first | It's good. It's the good wine, that they were keeping. Someone puts flowers on you. When you get up again you have to try twice; but you do get up. You'll have that to think of.`)],
{ won: `You held it for as long as it takes to boil an egg. There are people alive because of it: a woman in Cyme, and her grandchildren; a boy who became a potter. They don't know that. They say that nobody heard a thing.`,
lost: `"He got to the gate," says the singer. "I wasn't there, of course. But somebody must have, because they were late." He counts something on his fingers. "Go back to when it was still light."` }),
].map(mine);
const OF: Record<string, string> = { landing: 'other_landing', until_dark: 'other_dark', fire: 'other_fire', gate: 'other_gate', horse: 'other_horse' };
/** The one who was standing opposite, in that part of the Song. */
export const otherOf = (id: string): Episode | undefined => OTHERS.find((e) => e.id === OF[id]);
