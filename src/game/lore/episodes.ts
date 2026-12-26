// The Song: eighteen parts, told from the ships and from the wall by turns. An old singer is telling it, long afterwards,
// and when it goes wrong he stops, and says how it went.
import { C, E, type Episode, q, rows } from './episode.ts';
import { LATER } from './later.ts';
import { OTHERS } from './other.ts';

export { C, E };
export type { Choice, Cue, Episode, Objective, Option } from './episode.ts';

const FIRST_TWELVE: readonly Episode[] = [
E(1, 'landing', 'The First Foot', 'achaean', 'argive', 'dawn', 'battle', 'the beach', 'the landing',
`Nine years before the rest of it. The sea is grey, and the land comes up out of it like something you had forgotten. A priest has said that the first man to set his foot on that sand will not take it off again; and so a thousand ships have stopped rowing. You are third on the left, in the ship from Phylace. Your captain is Protesilaus, two months married. He looks along the benches at all of you, and you all look at your oars. Then he laughs, and puts one hand on the rail. On the dunes, as far as you can see, something is flashing.`,
`jump | Go over the side | He has gone first. Nobody can say now that it has to be you.
sand | Reach the dry sand | In the water a shield weighs twice what it did, and they have had all night to choose their stones.
tide | Hold the tide-line | The next row of ships can't come in until there is somewhere to come in to.
dune | Take the top of the dune | Up there you would have the wind behind you, and dry feet.
body | Bring Protesilaus in | He is lying where the waves turn. They keep trying to take him home.`,
`jump | Protesilaus | Well, somebody must. Tell her that the water was warm.
sand | A rower | It isn't warm!
tide | An older man | Shields together. No. Like that. Like shutting a door.
dune | A Trojan | Go home! What do you want here?
body | A rower | He weighs nothing. Is that right, that he should weigh nothing?`,
[C('horn', 'dune', `Behind the dune sits an old man with a horn in his lap. It was he who blew it. He's got no teeth, and one shoe. He holds it out to you, as though that was what you had come for.`,
`horn_spared | Take the horn, and let him run | He runs like an old hare, this way and that, all the way to the wall. By night everyone in the city knows what you look like. Tired, he tells them, mostly.
horn_killed | Strike | He had been going to say something. It is a good horn. You carry it about for nine years. You'll blow it once, today, and badly.`)],
{ won: `By noon there are ropes ashore, and fires, and someone has hung up a wet shirt. The first ditch that is dug is for Protesilaus. His helmet is on the mound, looking inland. You sit down on the sand of Asia and empty out your sandals. "How long do you give it?" says the man beside you. You look at the walls, a long way off and very small, with the sun on them. "We'll be home for the vintage," you say.`,
lost: `The sea lays you down, and comes back, and moves you a little further up. Behind you the ships are backing their oars. The singer stops, and wipes the strings with his sleeve. "There were a thousand ships," he says. "There was always someone else. Go back to where he laughs."` }),

E(2, 'until_dark', 'Until Dark', 'trojan', 'hector', 'dusk', 'duel', 'the open ground between the armies', 'the champions’ duel',
`They have been at it since morning, and neither army can say any longer what the day was for. So you have made them both sit down. It is strange to hear so many men be quiet. There are larks. You walk out into the middle and ask for the best that they've got; the winner to have the armour, and the loser's friends to have the loser. For a time nobody gets up. Then there is laughing over there, and nine of them are on their feet, and a helmet goes round with lots in it. And out comes a wall, with a man behind it.`,
`ring | Stand in the middle | Both armies can see you there; and so can the tower, and whoever is on the tower.
shield | Get past the great shield | Seven hides and a skin of bronze. He made his name behind it. Find an edge.
stone | Stay on your feet | He throws rocks that other men would build with.
mend | Get another shield | That was the last of yours. Someone in your own front rank is holding his out at arm's length.
dark | Fight until the heralds come | When the light goes they will put their staffs between you. Be standing.`,
`ring | Ajax | I'm no great talker. Shall we?
shield | Ajax | That was good. Do that again.
stone | A Trojan | Get up! Get up! Your father's watching!
mend | Ajax | I'd let you fetch it. But they're all looking.
dark | The heralds | That is all the light there is. Nobody fights by ear.`,
[C('gift', 'dark', `He is leaning on his spear and blowing like a horse. He says that he hasn't enjoyed an evening so much in years.`,
`gave_sword | Give him your sword | He turns it over in those hands as if he might hurt it. He gives you his belt, purple, still warm, long enough to go twice round. You will both be wearing them when it matters. Neither of you knows it.
kept_sword | Nod to him, and go home | He nods too. So each of you has been given something, and it weighs nothing: one man, over there, whom you would be sorry about.`)],
{ won: `Neither of you has won, and both armies cheer as if they had. You walk back through your men, and they touch you as you go past, to be sure. There's a lamp at a window above the gate, and you know whose. It goes out when you have been seen. There is blood on your neck, where his point came through. You will say that it was a strap. "What was he like?" asks your brother. "Large," you say. "Polite."`,
lost: `You look up at him. There is a great deal of him, and behind him the first star. He's sorry about it; you can see that. "No," says the singer, and he puts his hand flat on the strings. "Not that night. He had other nights to do. Stand him up again."` }),

E(3, 'two_husbands', 'Two Husbands', 'achaean', 'menelaus', 'noon', 'duel', 'the fig tree', 'the duel of the two husbands',
`There he is, your guest. He has a leopard skin on, and somebody has done his hair. Nine days you fed him. You showed him where the good figs were; and then you had to go to Crete to bury your grandfather, and you told your wife to see that he had everything he wanted. They have marked the ground with white stones. The winner is to have her, and everyone else is to go home. Two armies have sat down to watch, and have never wanted anything so much. You've had ten years to think of what you would say to him, and it has gone.`,
`paris | Fight Paris | He is quicker than you are, and he's afraid. Don't hurry.
crest | Take him by the crest | Drag him to your own lines by his helmet. Let them all see it.
gone | Find him | There is a strap in your hand, with a helmet on the end of it, and nobody in the helmet.
truce | Get back to your shields | Someone on the other side has loosed an arrow. So much for the truce.
wall | Go at the wall by the fig tree | It is lower there. Nobody has ever tried it. They're angry enough now.
ladder | Hold the foot of the ladder | Men are going up past you. Keep it standing until the horn.`,
`paris | Paris | Menelaus. You're looking well.
crest | An Achaean | Don't let go of him! Oh, don't let go!
gone | Agamemnon | Where is he? He was there. You all saw that he was there!
truce | The healer | It's gone in by the belt. You will live, if you'll stop talking.
wall | Agamemnon | They swore to it, and you heard them swear! Up! Up!
ladder | A man on the ladder | It's only stones. It's only`,
[C('strap', 'crest', `He is on his back, with the strap across his throat, looking up at you like a boy who has broken something. You could use the sword.`,
`husband_sword | Finish it here | You let go with one hand, to reach for the hilt. That's all the time that a strap needs. There is a smell of roses, of all things; and you have cut a long straight line in the dust.
husband_drag | Drag him home by it | Ten paces. Twenty. Your whole army is on its feet. Then the weight goes, and you sit down hard with a helmet in your lap; and for one moment nobody, on either side, can help laughing.`)],
{ won: `They beat you off the wall, of course. But it has been touched. All evening men come by to tell you what it is like. "It's warm," they say. "It is only stone." You still have the helmet. You turn it round. The leather inside is dark with oil, and you know which oil; she used to make it. Somebody in white was on the tower the whole time. You had been careful not to look. You wish now that you'd looked.`,
lost: `You lie there with your red hair in the dust, and he stands over you, more surprised than anyone. "He did win once," says the singer. "He won her. He was never let win twice. Again, from the white stones."` }),

E(5, 'fire', 'Fire', 'trojan', 'trojan', 'night', 'night', 'the ships', 'the night of the fire',
`For nine years you have looked at them from the wall, a black line, like writing that you couldn't read. Tonight you're on your belly in the grass, so close that you can smell the pitch. Hector has been all along the line and put a hand on each man's back. He didn't make a speech. You've a pot of coals wrapped in wet hide, and an armful of pine. The man on your left has another, and has been sick. Behind that fence they are asleep. If the ships burn, there is nowhere for the war to live. Somewhere a dog has started to bark.`,
`ditch | Cross the ditch | It is full of stakes. Go where the smell is: they'll have left a way to throw out the kitchen water.
gate | Keep them off Hector | He has found a stone for the gate. It'll take him three breaths to lift it.
ships | Reach the first ship | She has an eye painted on her. Never mind it.
fire | Put the fire in | At the stern, where the pitch is. Then under the benches.
hold | Keep them from the water | It has to take. Count two hundred.
out | Get back over the ditch | Somebody has come out from the far end of the ships, in armour that you know.`,
`ditch | The man on your left | I'm all right. It was only the fish.
gate | Hector | It's a door. Men made it.
ships | An Achaean | Up! Get up! They're in among the ships!
fire | Ajax, from the deck above | Not her! You'll not have this one!
hold | Hector | More fire! All you have! We could be asleep in our beds by summer!
out | A Trojan | Is that Achilles? That is Achilles. Run. Run!`,
[C('rower', 'fire', `Under the stern there's a man asleep. He is old, and he has his arms round an oar. In a hundred breaths this will all be alight.`,
`woke_rower | Kick him awake | He looks at the torch, and at you, and picks up his sandals, and goes. At the edge of the light he turns round, and seems about to thank you, and thinks better of it.
left_rower | Leave him | You put the fire in. You didn't hear anything; that's what you tell them. Years later, when somebody drops a log on the hearth, you'll still get up and go outside.`)],
{ won: `One ship. It was only one, but they saw it from the wall. They say that the old king had to hold on to the parapet, and that the women sang. She burned down to the ribs, and every rib had a red edge to it, and then she sat down in the sand with a sigh, like an old dog. You will stink of pitch for a month. Your daughter says that you smell of boats. She has never been in a boat. None of the children has.`,
lost: `There is a great deal of water in the world, and it's all on their side, and they have thrown it at you out of helmets. The singer shakes his head. "There was fire that night," he says. "On that they all agree. So somebody got through. Let's see if it was you."` }),

E(6, 'borrowed_armour', 'Borrowed Armour', 'achaean', 'patroclus', 'gold', 'battle', 'the ships', 'the fight at the ships',
`It is a little too big for you. You've put wool in the helmet. He did up the buckles himself, and said nothing, and then said it all at once: drive them off the ships, and come back. Not the wall. Come back. Outside there's a ship on fire, and men whom you've been bandaging since the morning are holding one another up by the belt. You go out to them. And the noise changes. All down the line, like wind going over barley, they turn to look at you; and what they see is him.`,
`ships | Drive them off the ships | They think that you're Achilles. Don't speak.
ditch | Chase them over the ditch | It is full already. They're climbing over one another.
caught | Cut Eurypylus out | He'd run out ahead to tell you to come back, and they have closed up behind him.
sarpedon | Stand against Sarpedon | He's the only one who hasn't run. He would like to know who is in there.
back | Get back | You promised. But the wall is just there. It is just there.`,
`ships | An Achaean | It's him! He's come out! Oh, now you'll see!
ditch | Automedon | That's far enough. He said that was far enough.
caught | Eurypylus | Mind your back! No, the other side of it!
sarpedon | Sarpedon | You aren't him. He would have said something by now.
sarpedon | A Lycian | Take him up! All of you! We're taking him home!
back | Automedon | Patroclus! Look where the sun is!
back | Hector | Let me see your face.`,
[C('promise', 'back', `The plain is empty all the way to the gate. You said that you would turn round. You've never in your life been so quick, or so light.`,
`kept_promise | Turn round | It takes everything you have. And there, between you and the ships, is Hector; and he has noticed that the helmet's too big.
broke_promise | The wall! | Three times you have a hand on the top of it; three times something puts you down again, quite gently, like a cat off a table. The fourth time it isn't gentle.`)],
{ won: `The strap goes first. Then the helmet, rolling, with that plume in the dust, where it had never been. Somebody from behind; and then Hector in front, looking puzzled, like a man who has opened the wrong door. You tell him what is coming to him. It isn't a threat. You have only seen further up the road. The ships are safe; you did that. What you mind about is the tent, with the lamp lit, and him at the door of it, counting them in. He will look for the plume. He'll see it, too, on somebody else.`,
lost: `The ships are burning, and it was for nothing, and you have got his best armour dirty. "No, no," says the singer. "He did save them. That's why it hurts. Once more; and don't speak."` }),

E(7, 'river', 'The River That Rose', 'trojan', 'trojan', 'storm', 'battle', 'the ford of the Scamander', 'the slaughter at the river',
`Yesterday he was only a name that people shouted. Now he has come out; and he isn't angry, that's what nobody had told you. He goes through the barley like a man with a job to finish before it rains. This morning your company was two hundred, and you're the one who is looking back. In front of you is the ford, and everyone you know is trying to be in it. The river has come up since dawn. It is brown, and it's carrying things. Behind you somebody says "Please," quite quietly, and stops.`,
`run | Get to the ford | Don't stand in front of him. Nobody who has can tell you what it is like.
haul | Pull three men out of the water | Bronze sinks. Cut the straps, and take hold of the hair.
rope | Hold the rope | There's an ash tree, and a rope, and about forty men who can't swim.
face | Keep him off them | You can't beat him. You only need to be in his way for as long as it takes forty men to cross.
bank | Reach the far bank | The river has had enough. It is getting up.`,
`run | A Trojan | Throw it away! Throw all of it away, and run!
haul | A man in the water | My foot's caught. It's all right. Go on. It's all right.
rope | An old soldier | One at a time. We're not cattle. One at a time.
face | Achilles | You're the first today who hasn't asked me for anything.
bank | A man on the bank | It's standing up. Look at it. The river's standing up!`,
[C('hand', 'rope', `There is one of theirs in the water as well, a Myrmidon, a big one, with his armour pulling him down. He has one hand out. It isn't particular whose hand it finds.`,
`pulled_enemy | Pull him out | He lies on the stones, and brings up half the river. He looks at your shield, and at you. "Which way is it?" he says. You point. At the turn of the bank he puts up a hand.
let_sink | You have only the one rope | You look somewhere else; there's plenty to look at. When you look back there is only the water, being busy. One less, you tell yourself, that evening; and again, about midnight.`)],
{ won: `There has never been a flood like it. It came down with whole trees in it, and reared up; and he fought it. You saw that from the bank with your own eyes: a man up to his neck, striking a river in the face. It nearly had him. Then the wind went round. Forty-one of you walk in at the gate; and the women count, and then they count again, as though they might have done it wrong.`,
lost: `It is quieter under the water. There's a light up there, and legs. "That was a great many of them, that day," says the singer. "But somebody held the rope. I have met a man whose grandfather had the other end of it. Come up. Come up, and breathe."` }),

E(8, 'gate', 'The Man Outside the Gate', 'achaean', 'achilles', 'noon', 'duel', 'the Scaean Gate', 'the duel at the gate',
`You haven't eaten since he died. You have washed, because they made you. The new armour is beautiful. Your mother brought it up out of the sea before it was light, and it weighs less than a shirt, and you hate it. It's noon. They have all gone in, like sheep, and the gate has been shut; and outside it is one man. He has leaned his shield against the tower. He is looking at you, and working something out. Up on the wall an old man is holding out both hands to him. There's no old man there for you. There is nobody there for you at all.`,
`call | Call him out | Say his name, once. He's the kind who comes.
round | Run him down | Three times round the city, past the washing troughs, past the fig tree. You are faster. He knows the ground.
stand | Fight Hector | He is wearing your old armour. You know where it opens.
throat | Finish it | There's a gap by the collarbone. In hot weather you used to leave it undone yourself.`,
`call | Hector | I'll make a bargain. Whoever wins, he gives the other one back.
round | From the wall | Come in, child! Come inside!
stand | Hector | That's enough running. Let us see what there is.
throat | Hector | Then I'm asking you. My father will give you anything.`,
[C('body', 'throat', `He wants one thing, which is to be given back. Up there the old man has sat down in the dust.`,
`body_dragged | Tie him to the chariot | You put the belt through behind the tendons. It is a purple belt, a present from someone. His hair comes loose. It's a strange thing to be doing, on so fine a day, and you go on doing it.
body_left | Leave him where he is | You walk away. Your men bring him along after you all the same; nobody has told them not to. He lies by the ships, face down; and every morning you go out and look at him, and can't think what the word is.`)],
{ won: `There's a sound from the wall that you have never heard before. It isn't shouting. It is as if the whole city, roof by roof, had breathed in. Then a woman comes running along the top with her hair down. She had been heating water. Later you will think of that; you'll think about the water. You had supposed that there would be something on the other side of this. Now you have come out on the other side, and it's only the beach.`,
lost: `He stands over you, shaking; and nobody is more amazed than he is. Up on the wall they have gone mad. The singer has stopped, with his mouth open. "It doesn't go like that," he says. And then, so that only the front bench can hear it: "I have often wished it did." He tunes the string again, and begins from noon.` }),

E(9, 'old_king', 'The Old King’s Walk', 'trojan', 'priam', 'night', 'walk', 'the plain by night', 'the walk to the ships',
`Eleven days he has been out there. You have not slept; and tonight you got up, and said, "Harness the mules." Your wife told you that you were a mad old man, and you said yes. The cart has the best of what's left: robes, the gold, and a cup from Thrace that you were always fond of. Your sons came to stop you, and you shouted at them. You'd like to have that back. The gate opens as far as a cart needs, and no further. It's two miles. You are not as frightened as you had expected. You take up the reins yourself.`,
`load | Load the cart | Don't count it. If you start counting you will start keeping.
ford | Cross the ford in the dark | The mules know it. They used to come this way for the barley.
sentry | Pass the sentries | There's a young man on the road who says that he will see you through. He has remarkably clean sandals.
camp | Walk through the enemy's camp | They look so like anyone. One of them is darning.
tent | Find the tall tent | Fir logs, and a thatch of reeds. The dog doesn't bark.
ask | Ask him | There aren't any words for it. There is only what you do with your hands.`,
`load | Hecuba | He'll eat you raw. Drink something hot first, at least.
ford | The young man | You remind me of my father. He never sleeps either.
sentry | A sentry | Did you hear a cart? No. Nor did I.
camp | A soldier, asleep | Is it morning?
tent | Achilles | How did you get in here?
ask | Achilles | Get up. Please. You'll be cold on that floor.`,
[C('plea', 'ask', `He is much younger than you'd thought. He has been crying; not today. He is waiting to hear what you'll say.`,
`spoke_father | Speak of his father | "He'll be about my age," you say. "Does he go out in the evening, to look at the road?" The young man lifts your hand off his knee, very gently, and doesn't let go of it. You each weep for somebody else, and it makes one sound.
kissed_hands | Say nothing, and kiss his hands | They are ordinary hands. There's a cut on one thumb. You had thought that they would smell of something. "Don't," he says. "Nobody has ever..." He can't find the end of it, and gets up to see to the lamp.`)],
{ won: `He had him washed where you wouldn't see. He lifted him into the cart himself. "How many days do you want?" he said, and you said eleven; and on the twelfth they could fight, if they must. He gave you supper, and you ate it, and it was the first thing that had tasted of anything. Now the sky's going grey behind the city, and somebody has seen you from the tower. You let the mules take their own time. He always was a good sleeper, on a journey.`,
lost: `They have turned you round, quite politely, and walked you back as far as the ditch. "Go to bed, grandfather." The singer waits until you've got your breath. "He was over seventy," he says, "and he went. I don't think that one sentry would have stopped him. Try the side by the horses."` }),

E(10, 'games', 'A Lump of Iron, a Mare, a Cup', 'achaean', 'argive', 'morning', 'games', 'the beach', 'the funeral games',
`Yesterday you all burned Patroclus. It took the whole night, and wouldn't light at first. Today nobody knows what to do with his hands; and so there are to be games. Achilles has had the prizes carried out on to the sand: a mare, tripods, a lump of iron, a cup with two handles. He's sitting a little to one side. Someone has scratched a line with a stick. And all along the beach there are men who have killed people every day for nine years, hopping on one leg to get a stone out of a sandal, and laughing.`,
`race | Run the foot-race | To the wrecked chariot and back. It's soft by the ox-pens. Watch where the others slip.
wrestle | Go three falls with Epeius | He will apologise first.
bow | Shoot at the dove | She is tied to a mast by a thread.
spear | Throw for the iron | Whoever has that won't need to go to town for nails as long as he lives.
quarrel | Settle the quarrel | Two of them are about to fight over second place. Say something.`,
`race | Nestor | In my day we did this with jars on our heads.
wrestle | Epeius | I'm sorry about this.
bow | Teucer | Don't aim at her. Aim at where she would like to be.
spear | A Myrmidon | He'd have won this. He would have been unbearable.
quarrel | Achilles | Give them both the first prize. I've no use for any of it.`,
[C('dove', 'bow', `She is white, and going round and round the mast. Everyone is looking at you.`,
`freed_dove | Cut the thread | Up she goes. It's silent, the whole length of the beach; and then there is a noise that isn't quite a cheer, from ten thousand men who have all just thought of the same thing.
shot_dove | Take the bird | A clean shot. They clap. You carry her back by the feet, still warm, and give her to the cook, as you're supposed to; and you don't have any.`)],
{ won: `You have won a cauldron. It has a pattern of flowers, and is the size of a sheep, and you'll have to share a tent with it. They're round the fires now, very stiff, telling one another about it as if it had been years ago. He got up just now, and went off along the edge of the water by himself. Nobody followed him. But somebody has put a cup down where he was sitting; and somebody else has filled it.`,
lost: `You came in last, and they cheered you further than the winner. There turns out to be a prize for that. It's a goat. You lead her home along the beach, and she eats your wreath. "He'd have liked that," someone says; and it is the first time all day that anyone has said it out loud.` }),

E(11, 'queen', 'The Queen From the Thermodon', 'trojan', 'penthesilea', 'dawn', 'battle', 'the tomb of Ilos', 'the ride of the Amazons',
`You came because of a deer. You threw at a deer, and your sister stood up behind it. No river takes that off. But an old king had sent word that he was short of captains, and you thought: there, at least, it will be of use to somebody. Twelve of you came in by the eastern gate, and the whole city stood on its doorsteps. The children wanted to hold the axe. It isn't light yet. Somebody's daughter has put a plait in your horse's mane. There's a young man down there whom no one has been able to stop, and you have said that you'll stop him.`,
`out | Go out ahead of the men | They have just come from a funeral. Let them see somebody who isn't tired.
break | Break the line at the tomb | Twelve of you, and the sun coming up behind. They have never fought women. That's worth about as long as it takes to say.
ships | Cut a way toward the ships | They're running. It has been a long time since anyone in the city saw that.
riders | Bring your riders out | Clonie is down, and Bremusa is standing over her.
him | Meet Achilles | You'll know when it is him. It goes quiet.`,
`out | A woman at a door | What do you feed them on? I have two at home who'd come.
break | An Achaean | It's a... is that a... Shields! Shields!
ships | Bremusa | They run very nicely.
riders | Clonie | Don't stop for me. I said, don't stop.
him | Achilles | Go home. I don't want to.`,
[C('helmet', 'him', `He has given ground, and put his point down. He says that there has been enough of it. Behind him they're all watching.`,
`queen_unhelmed | Take off your helmet | You want him to know who it is. The air's cold on your head. He looks, and goes on looking, like a man who has come to the end of a road and finds that there was a house there after all. It's the wrong way round. It should have been the first thing, and not the last.
queen_fought | "I came a long way for this" | "So did I," he says; and there isn't any more talk. It is the best that you have ever fought; and once, in the middle of it, you think quite clearly: she would have liked to see this.`)],
{ won: `He caught you as you fell. Both sides tell it so, and then they stop, because nobody's sure how to go on. He held you as if he'd been handed something, and not told where it went. One of his own men made a joke about it, and never made another. They sent you back to the city with your axe, and twelve horses walking; and the king put you in his father's tomb. In the street of the bakers the girls play at being you. They take turns. No one wants to be the other one.`,
lost: `You didn't get as far as him. "She did, though," says the singer. "They were up to their knees in the sea, some of them. They had never been so frightened. Start again, from when it's still dark."` }),

E(17, 'horse', 'Thirty Men in the Dark', 'achaean', 'ithacan', 'night', 'night', 'the horse, inside the walls', 'the night of the horse',
`There are thirty of you, and room for twenty. Your knees are in somebody's back, and somebody's knees are in yours. Epeius sits by the door, since only he knows how it opens, and he has been sorry about it since noon. It smells of pine and of men. They took down a piece of their own wall to get you in. There was singing, and now there's less of it. Somebody is walking round and round out there, slowly, trailing one hand along the planks; and then a woman's voice, close by your ear, says the name that your wife has for you, in your wife's voice.`,
`still | Keep still | There's a cramp in your left leg that would like to speak to the king of Troy.
mouth | Keep him quiet | The man beside you has heard his wife as well. Put your hand over his mouth.
latch | Open the belly of the horse | Epeius made the latch. It sticks. Of course it sticks.
street | Reach the gate | There are garlands on everything. A man's asleep against the wheel, with his arm round it.
bar | Lift the bar of the Scaean Gate | See to the guard first. Then it wants six of you.
light | Show a light to the ships | They are only behind the island. They have been there all night with their oars up.`,
`still | Odysseus | Nobody breathe.
mouth | Helen | Anticlus? Are you in there? It's cold out here.
latch | Epeius | I'm sorry. It was perfectly all right when I tried it.
street | A drunken man | Is it over? Somebody said that it was over.
bar | The gate guard | One shout's open. Two... Who's that?
light | Odysseus | There. It's out of our hands.`,
[C('guard', 'bar', `He is asleep on the bench under the arch, a man with big hands. You have heard this gate open every morning for ten years. So that is who it was.`,
`bound_guard | Tie his hands and his mouth | He wakes, and looks at you, and past you at the bar. He doesn't struggle. He shakes his head, slowly, over and over, as you would at a child with a knife.
killed_guard | The knife | It's quick. You have had practice. He always had the left end; and without him it takes seven of you to lift that bar.`)],
{ won: `The bar goes up, and the gate comes in toward you, as it must have done for weddings; and there's the plain, grey, and quite empty, and smelling of thyme. Then it isn't empty. They make hardly any noise. They go by on both sides of you, men you have known for ten years, and not one of them looks at you. Up on the hill a dog barks, and then another. At a window somebody says, "What is it?" And you find that you would like to answer.`,
lost: `Somebody coughed. That's all it takes, after ten years. You can hear them outside, going quiet, one after another; and then someone is calling for fire. "It might have gone that way," says the singer. "It was as near as that: one man with a cold. Put your hand over your mouth, and try again."` }),

E(18, 'sack_in', 'What Was Behind the Wall', 'achaean', 'argive', 'night', 'battle', 'the streets of Troy', 'the sack',
`So this is what it looks like. You had thought that it would be bigger. You'd thought that it would be gold. It is a street. It has washing hung across it, and a step with a clay horse on, and a cat going along a wall as if this were any night. Then the roofs go up at the end of it, and you can see everything. The men who came in with you have begun to run. You've ten years of this in your arms, and they know what to do. "Burn it!" somebody's shouting, quite hoarse; and after a time you notice whose voice that is.`,
`street | Take the lower street | They're fighting in their shirts, with pots, with roof-tiles.
bell | Stop the alarm bell | Somebody is still ringing it. It's the old sacristan.
palace | Break into the palace | Fifty doors, all alike; and somebody is holding one of them shut with his back.
friends | Find your own men | They have gone in ahead of you. You can hear that they have.
altar | Come to the altar | There's an old man there. He has put his armour on. It is much too big for him now.
smoke | Get out under the smoke | The roof is coming down. Leave the cup.`,
`street | A woman on a roof | There's nobody here! There is nobody here but us!
bell | The old man | I can't. I'm not to stop until he says.
palace | An Achaean | Where's the gold? They said that there was gold.
friends | Your friend | Don't look at me like that. Give me a hand.
altar | Priam | You will be somebody's son. I expect that he's proud of you.
smoke | Odysseus | That's enough! It's enough! Get them out of there!`,
[C('door', 'friends', `Behind this door are a woman with a knife, and four children being very quiet. Your friends are at the end of the passage, coming this way, trying every latch.`,
`door_shut | Shut it, and say, "Empty" | "I've looked," you say. They go by. When it is quiet you knock twice, and say through the wood where the smoke is thinnest. You don't know if she has understood. You had never needed to say anything to one of them before.
door_held | Stand in front of it | "Not this one," you say. For a time nobody moves. These are men who have carried you. Then one of them laughs, and spits, and says that there are other doors. There are. You can hear them. But this is the one that you've got your back to.
door_passed | Walk on | It isn't your street. Behind you a latch goes. You will remember it as having been very dark; and it wasn't. It was as bright as noon.`)],
{ won: `In the morning there's a little rain. There are men asleep in doorways, in other people's cloaks. They are sharing it out down at the ships: so many tripods, so many women. You have a lamp in your hand, a good one, and can't think where you got it. From up here you can see your own camp, for the first time: a row of scratches on a beach. You could cover it with your thumb. "Well," somebody says, "that's that." And everyone waits for somebody to say what comes next.`,
lost: `It turns out that one can still be killed, on the last night, with a roof-tile, by somebody's aunt. "That happened," says the singer. "It happened to a number of them; and they had come all that way. Get up. There's a door that I want you to see."` }),

E(18, 'sack_out', 'The Low Door', 'trojan', 'trojan', 'night', 'battle', 'the streets of Troy', 'the last night',
`You had drunk your share. Everybody had. You were asleep on a roof with your sandals off, dreaming that it was morning; and then it was, but it was the wrong colour, and in the wrong place. There is a noise coming up out of the lower city that you have heard on the plain for ten years, and never once from this side. There's no line. There's no captain. There are only doors, and people standing at them in their night things, who look at you, since you have a helmet. And you remember that somebody once told you about a cupboard.`,
`arms | Find your shield | It's by the door, where it always is. Somebody has hung a wreath on it.
street | Hold the street of the bakers | It's as wide as two carts. Four of you can shut it for a while.
knock | Knock on the doors | Take whoever answers. Never mind whose they are.
cistern | Bring them down to the cistern | Through the potter's yard, and keep them close to the wall. Don't let them look up the hill.
door | Hold the low door | It is as high as your chest. They have to go one at a time, and somebody has to be last.
reeds | Come out in the reeds | It's cold, and smells of mint. Count them.`,
`arms | An old woman | Is it the gate? I said so. I said so about that horse.
street | The baker | I've a shovel. I have had it forty years. Where do I stand?
knock | A child | Can the goat come?
cistern | Cassandra | Mind your head. I did tell you.
door | Aeneas | Take my father's other arm. He won't be carried, he says. He will be accompanied.
reeds | A woman | Is this everyone? Where are the rest?`,
[C('last', 'door', `The passage is full, and slow, and they have found the yard. If the door were shut from this side, it would look like a cupboard.`,
`stayed_at_door | Shut it, and stand in front | You pull the basket across with your foot. A cistern, a wall, a soldier who has got himself into a corner: it's all that they will see. Behind the wood you can hear small shoes going away. You have time to be pleased with your strap, which for once is tight.
left_by_door | Go through, and bar it behind you | You go in backwards. It's dark, and there is somebody's hand, and you take it. It is about as big as a fig. Behind you they're breaking jars. They never try the cupboard. They want gold; and who would keep that in a cupboard?`)],
{ won: `You count them in the reeds by touching their heads. Sixty-two, and a goat. Behind the wall it's like a sunrise, and some of the small ones think that it is one. Nobody's crying. They are waiting, you realise, for you to say where. There is Ida, black, with the snow on it just showing; and there's a path. A girl has hold of the end of your belt, and isn't going to let go of it. She'll tell people so when she's old. "Up there," you say. "There's a spring."`,
stayed_at_door: `Nobody saw it, so there are several ways of telling it. They found you in the morning in the corner by the cistern, sitting up, with a good many round you. They looked behind you, to see what it was that you had been keeping; and it was only a cupboard. In a town by a river, a long way to the west, there are people who put a lamp at the back door on one night of the year. They have forgotten what it's for. They say that it is for the man who was last.`,
lost: `They came up both ends of the street. "Most of them didn't get out," says the singer. "But there are people alive who say that they come from there. So somebody must have known about the door. Let us say that it was you."` }),
];
/** All eighteen, in the order they happened. */
export const EPISODES: readonly Episode[] = [...FIRST_TWELVE, ...LATER].sort((a, b) => a.n - b.n);
export const episodeOf = (id: string): Episode | undefined => EPISODES.find((e) => e.id === id) ?? OTHERS.find((e) => e.id === id);

/** What became of it, for each mark that a choice can leave. */
export const AFTERMATH: Readonly<Record<string, string>> = Object.fromEntries(rows(`
told | A quiet voice in the dark got everything that it wanted. It belonged to Odysseus. He says that the man in the wolfskin was the only man at Troy who never lied to him, and that he's sorry.
lied | There's a saying in Ithaca, for when somebody has been too clever: "He asked a wolf the way." Odysseus started it himself. He was rather proud of it.
silent | They remember the youngest of the five sisters. She had a very long life, and always told her own children the same thing: that it's no shame if your teeth chatter.
shouted | Nestor is a hundred now, or says so. He's still telling them. Nobody has called him an old fool for thirty years, and one can see him, now and then, listening for it.
asked | There's a stone where Memnon fell. It's wet in the mornings, in the driest summer. The shepherds won't sit on it; they say, very politely, that it's taken.
waved | The mare had a foal, late in life. Nestor called it after his son. "It isn't at all like him," he says. "It's a good deal slower."
water | The cup is in Sparta. She keeps it at the back. When Menelaus asked her whose it had been she told him, "Somebody who was thirsty."
sat | There are always swallows at that gate. They build in the arch. When the wall came down they went on coming, for years, and flew about, at about that height.
sorry | Oenone could have cured Paris, up on the hill, and she wouldn't. He sent to tell her that he quite understood. It was that that she couldn't forgive.
took | Odysseus gave the armour to Neoptolemus before the end. "I'd only won it," he said.
walked | Odysseus met Ajax once more, he says, in a place that he doesn't care to talk about, and held out his hand again. He says that Ajax walked past it. "He was quite right," he says.
spoke | They've cut it over the harbour, at Salamis, in letters as long as your arm: HE HELD THE SHIPS. It was all that he could think of to say, and nobody's ever thought of anything better.
given | There's a shoal off that beach where the nets always tear. The fishermen say that it's a sword, standing on its point. They throw it a fish, when they've got one over.
sat_down | They call it Eurysaces' question, in Salamis, when a child asks a thing that a grown man ought to have. There's no answer to it. You are supposed to put your arm round them.
teucer | Teucer's father wouldn't have him in the house, for coming home so late. So he went and built another Salamis, in Cyprus. It's got a very big bed in it, that's never been slept in. It's for visitors.
lied_home | Philoctetes got home in the end. He'd stopped asking by then whether it was true. The gulls came with him: some of them; nobody knows why.
told_him | Odysseus had got fat. It was the first thing that Philoctetes said to him; and Odysseus looked down, and said, "It's the oars. One stops rowing." They got on, after that, as well as people do.
half_true | Neoptolemus was asked, once, what he'd learned at Troy. "That you can say a thing that's quite true," he said, "and still have to wash your hands."
stayed | The bow's in a temple in the south. If you put your hand on it you'll find a place where it's worn; and just above that another one, smaller, from somebody who had only held it once.
took_bow | The bow's in a temple in the south. They'd like to have it looked at. It makes a sound, now and then, at night, with nobody near it: like someone saying a name, to see if you're there.
fed | Odysseus, when he had got home, and was a beggar again for a bit, was given a piece of cheese by a pig-man; and to the pig-man's great alarm he put his head down on the table, and wept.
turned | Of that night Odysseus says only that the Trojans were very careless about their beggars. "I should have been stopped four times," he says. "One feels almost let down."
asked_scar | Only two people ever knew him by that scar. One was his old nurse, who had washed his feet as a boy. The other blew out like a lamp, or his lamp did; and he's never found out which.
rang | The bell from the temple's in Rhodes now. It hasn't got a good note. It was made to be rung once.
carved | They carry her through the streets, in Italy, on her own day. The women throw flowers. Every so often somebody who knows about wood gets a good look at her, and goes home, and says nothing about it to anybody.
kept | He'd shut that door every night until the last one, with nothing behind it. He's a door-keeper now, in Thebes. They say he's the best that they have ever had. No one can tell from his face if there's anybody in.
horn_spared | The boy with the horn had nine more years. He used to tell it up on the wall, doing both the voices. He had you rather taller.
horn_killed | Nobody ever did learn to blow that horn. It hangs in a house in Phylace, and the children are told not to touch it.
gave_sword | Ajax kept Hector's sword for as long as he was at Troy. No one had told it that it was a present, he used to say. It always seemed to be looking for somebody.
kept_sword | There was one man, Ajax had said, whom he could have talked to about it, on that last night; and that was a Trojan, and dead. They'd fought until dark once, and gone home to supper.
husband_sword | Menelaus got her back. They live in Sparta, and are very civil. He still can't abide the smell of roses.
husband_drag | Menelaus got her back. She keeps that helmet in a chest, and once a year they take it out, and one of them laughs.
woke_rower | The old rower got home. He hung an oar over the hearth, and whenever there were guests he would say, "A Trojan woke me."
left_rower | There's a mound on that beach with an oar on it, and no name. It has been seen that people from your street walk round it.
kept_promise | Patroclus had turned back. Achilles was told so, afterwards; and it was worse.
broke_promise | Three marks were found in the top of that wall, like the marks of fingers. They showed them to visitors, while there was a wall.
pulled_enemy | The boy from the river had twins. One of them has a Trojan's name, and has been in a number of fights about it.
let_sink | The river doesn't say whom it has got. It is low now in the summers. The girls find things in it.
body_dragged | Achilles fell by that same gate, to an arrow, from someone who was hardly looking. They say that he seemed to have been expecting it.
body_left | Achilles fell by that same gate. He had stopped to help somebody up. It isn't in most of the songs.
spoke_father | An old man in Phthia went out every evening to look at the road. Someone had sent him word, it seems, that he was right to.
kissed_hands | They never met again, the old king and the young man. Each of them had asked, that same night, not to be the one who saw the other dead; and that was granted.
freed_dove | That dove is supposed to have come down at Dodona, and talked. The singer doesn't vouch for that one.
shot_dove | The mast is still there. It's the only thing on that beach that anybody could say had been put up for pleasure.
queen_unhelmed | They found, when Achilles died, that he had kept a comb which wasn't his.
queen_fought | There's a mound by the river Thermodon with two sisters' names on it. Only one is there; but they wanted to be asked for together.
bound_guard | Pylartes lived. He keeps a gate for some goats, up on Ida. He opens it in the morning, and shuts it at night, and nobody has ever knocked.
killed_guard | In the rubble by the gate there's a bench that no one will sit on. They couldn't tell you why. It's a perfectly good bench.
door_shut | There is a woman in Thrace who spits when she hears an Achaean speak; and one night in the year she lights a lamp for one. She never had his name. "The one at the door," she says.
door_held | There is a woman in Thrace who spits when she hears an Achaean speak; and she named her youngest for the word that you said at that door. It means "Not this one."
door_passed | You don't sleep with the door shut. Your wife has given up asking.
stayed_at_door | Sixty-two people went up the mountain that night, and none of them could say what you had looked like. They all said, tall.
left_by_door | Sixty-two people went up the mountain that night, and some of them kept going, as far as the sea, and over it. If you should meet anyone who is very careful about doors, ask him where his people came from.
`).map(([a, b]) => [a, b]));
const FIRST = q(`That is all of it. The singer lets the last string stop by itself. It's late. The fire has fallen in, and somebody's child is asleep under the bench with her thumb in her mouth. He drinks what is left in the cup. "And what became of them?" someone always asks. So he tells you what became of them, not singing now, only talking.`);
const LAST = q(`He wraps the lyre in its cloth. "Was it worth it?" says the child, who, it turns out, wasn't asleep. Everyone laughs; and then they look at him, since they would like to know. The old man thinks about it. "It was a very good horse," he says. And then: "No." And then: "Say me the names again. It's the only thing I ever found that you can do about it."`);
/** The end of the Song, made from the choices that were made in it. */
export const epilogue = (marks: Iterable<string>): string[] => { const m = new Set(marks), l = Object.keys(AFTERMATH).filter((k) => m.has(k)).map((k) => AFTERMATH[k]); return [FIRST, ...(l.length ? l : [AFTERMATH.freed_dove]), LAST]; };
