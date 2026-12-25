// What the Moirai spin for a run of the endless war; the signs seen over a battle; the small things men are given to carry.
export type FateTag = 'weather' | 'wounds' | 'weapons' | 'enemies' | 'comrades' | 'fear' | 'fame' | 'river' | 'night' | 'plague' | 'supplies' | 'heroes' | 'council' | 'gods';
export interface Fate {
  id: string; name: string;
  /** what the seer says; it can be taken two ways */ text: string;
  /** what it does */ plain: string;
  good: -1 | 0 | 1; god?: string; tags: readonly FateTag[];
  /** a sentence for the poem */ verse?: string;
}
const f = (id: string, name: string, good: -1 | 0 | 1, tags: string, god: string, text: string, plain: string, verse?: string): Fate =>
  ({ id, name, text, plain, good, ...(god ? { god } : {}), tags: tags.split(' ') as FateTag[], ...(verse ? { verse } : {}) });

export const FATES: readonly Fate[] = [
  // weather
  f('wet_strings', 'Wet Strings', 0, 'weather weapons', 'Zeus', 'The sky will lean on the field today. What used to hum will only croak.', 'Heavy rain. Arrows from both sides fly half as far and do half the harm.', 'Rain had got into the bowstrings that day, and the archers stood round with their hands in their armpits.'),
  f('south_dust', 'Dust Out of the South', 0, 'weather', '', 'Someone will walk ahead of you with a cloak held up. It is not to hide himself.', 'Dust storm. Nobody on the field sees further than twenty paces.', 'It was one of the days of the south wind, when each man has only the ones he can touch, and the rest is a rumour.'),
  f('long_noon', 'The Long Noon', -1, 'weather', 'Apollo', 'The sun has found something he likes to look at.', 'The heat never breaks. Everyone tires a third faster.', 'The sun had stopped over them. Both armies swore to it afterwards. It had stopped there, and was watching.'),
  f('cloud_off_ida', 'A Cloud Off Ida', 1, 'weather', 'Zeus', 'What you cannot see cannot see you. Do not mistake that for friendship.', 'Mist lies on the plain. Enemies notice you only within ten paces.', 'A cloud had come down off the mountain, and walked in between them, and stayed there, like somebody’s mother.'),
  f('thunder_left', 'Thunder on the Left', 0, 'weather gods', 'Zeus', 'He has cleared his throat. He has not yet spoken.', 'Every minute or so lightning strikes the field, on either side.', 'Zeus had begun to throw things. He was throwing them, so far as they could tell, without any preference.'),
  f('north_sea', 'The Sea Gets Up', -1, 'weather supplies', 'Poseidon', 'The one who built the wall and was not paid has turned over in his bed.', 'High water. Ships and camp cannot send you help in the last battle of each day.'),
  // wounds
  f('hushed_wound', 'A Hushed Wound', 1, 'wounds', 'Apollo', 'A wound is a mouth. Yours have been told to be quiet.', 'Your bleeding stops by itself after five breaths.'),
  f('old_one_opens', 'The Old One Opens', -1, 'wounds', '', 'What healed in the winter has been lying awake.', 'You begin every battle with one bleeding wound.', 'There was an old wound that had opened again in the night, and it wanted, like anyone old, to be talked to.'),
  f('held_by_the_heel', 'Held by the Heel', 0, 'wounds gods', 'Thetis', 'Nearly all of you has been seen to.', 'You take half harm from every blow, but double harm to the legs.', 'There are some whom the bronze doesn’t want; but it always gets told, in the end, where the place is.'),
  f('oxhide', 'Ox-Hide', 0, 'wounds', 'Ajax', 'You will be hard to write on, and easy to knock at.', 'Cuts and thrusts harm you a quarter less; blunt blows a quarter more.'),
  f('one_cup', 'One Cup Each', 0, 'wounds supplies', '', 'There will be enough for everybody, once.', 'Your first death-blow heals you fully instead. After that, no healing at all.'),
  f('vinegar_and_wool', 'Vinegar and Wool', 1, 'wounds plague', '', 'The healer has washed her hands, and has looked at yours.', 'Half of what you have lost comes back between battles.'),
  // weapons
  f('borrowed_bronze', 'Borrowed Bronze', 1, 'weapons fame', 'Achilles', 'It was made for another man, and it remembers how far he could reach.', 'You go out each day in a hero’s arms. Champions seek you out because of them.', 'He had on another man’s bronze, and it knew things; it went on ahead of him, sometimes, and he had to follow it.'),
  f('bad_bronze', 'Bad Bronze', 0, 'weapons', '', 'On the day that these were poured, the smith was thinking about something else.', 'Blades and spears snap on shields and armour, yours too. Carry a second weapon.', 'It was a year of bad bronze. There was tin that was hardly tin in it. All day you heard it go, up and down, snapping.'),
  f('lame_visitor', 'A Lame Man at the Fire', 1, 'weapons gods', 'Hephaestus', 'Someone limped through in the night. Nothing is missing. Look at your edge.', 'Your blows do a sixth more harm, and nothing you carry breaks.', 'And someone had been at the blades in the night, who was lame, by his footprints, and hadn’t left word who he was.'),
  f('ash_from_pelion', 'Ash From Pelion', 1, 'weapons', '', 'What leaves your hand will not want to stop.', 'Spears you throw pass through the first man and into the next.'),
  f('rotten_straps', 'Rotten Straps', -1, 'weapons supplies', '', 'Trust the thing that you hold. It is holding you by a thread.', 'Your shield breaks after six heavy blows. So do theirs.'),
  f('second_string', 'A Second String', 1, 'weapons', 'Teucer', 'There is another answer, slung on your back, and shorter.', 'You carry a bow and twelve arrows besides your own weapon.'),
  // ways of fighting
  f('wrestlers_son', 'The Wrestler’s Son', 0, 'weapons comrades', 'Hermes', 'Your father had ears like dried figs. You know where a man keeps his weight.', 'Your kick puts any common man on his back. Your blows cost a third more breath.', 'He had it from his father, who had wrestled; and a good many of them that day ended up looking at the sky, and surprised.'),
  f('answering_rim', 'The Rim That Answers', 0, 'weapons', 'Ajax', 'It has been hit so often that it has begun to have opinions.', 'A guard raised at the last moment throws him down. A guard raised early costs double.', 'He had a shield that answered back. You’d knock at it, as one does; and then you would be lying on the ground.'),
  f('grasshopper', 'Grasshopper', 1, 'weapons', 'Eos', 'You were light on your feet as a child. Nobody ever told your feet that it was over.', 'You leap half as far again. A kill out of a leap gives you back your breath.', 'And he came at them out of the air, that day, over and over, as if the ground were a thing that he had borrowed.'),
  f('barley', 'Through the Barley', 0, 'weapons', 'Demeter', 'The scythe does not stop at the first stalk.', 'Your heaviest cuts go through one man into the next. Your quick ones do a third less.', 'It was like a man going into the barley, early, before the heat; and he had it all to do, and he took his time.'),
  f('smoke', 'Smoke', 0, 'weapons fear', 'Athena', 'They will hit the place where you were. They will hit it very hard.', 'Slip a blow by a hair, and your next one strikes twice as hard. Your guard costs double.', 'They hit where he was. They swore to it. They had hit just where he was, every one of them, and he wasn’t.'),
  // enemies
  f('sown_men', 'Sown Men', -1, 'enemies gods', 'Ares', 'You cut the barley, and the barley stands up and looks at you.', 'One in four of those you kill rises once more, slower and weaker.', 'There were some of them got up again who had no right to do it; you’d kill them, and look, and then do it over.'),
  f('they_know_you', 'They Have Heard Your Name', 0, 'enemies fame', 'Eris', 'Fame is a smell. It carries downwind.', 'In every battle an enemy champion comes looking for you alone.', 'They had heard of him, over there. Always, that day, there was one in the rank who was looking for nobody else.'),
  f('the_brother', 'The Brother', -1, 'enemies', '', 'One of them you will meet. The other will come and find you.', 'When you kill a captain, his brother arrives within the minute, stronger.'),
  f('paid_men', 'Paid Men', 0, 'enemies fear', '', 'They fight for silver. Silver is heavy, and has a way home.', 'Enemies strike a quarter harder, but a third run when their captain falls.'),
  f('too_many_bows', 'Too Many Bows', -1, 'enemies weapons', 'Artemis', 'It will be a day for looking at your own feet.', 'Twice as many archers stand against you.', 'So many bows had been brought out that day that the sound of the strings was like somebody tearing a blanket.'),
  f('dawns_children', 'The Dawn’s Children', 0, 'enemies heroes', 'Eos', 'Somebody’s mother has got up early.', 'Memnon’s Ethiopians fight for Troy from the first day of the war.'),
  f('hoofs_in_the_east', 'Hoofs in the East', 0, 'enemies heroes', 'Ares', 'You will hear laughing before you see anyone.', 'Amazons ride for Troy, from the first day. They give no ground.'),
  // comrades
  f('man_on_your_left', 'The Man on Your Left', 1, 'comrades', '', 'He owes you a cloak. He has not forgotten it.', 'One comrade fights at your side all war, and cannot fall before you do.', 'The one on his left was the same one as always; and neither had ever said anything special about it.'),
  f('thin_soup', 'Thin Soup', -1, 'comrades supplies', '', 'Fewer bowls. Nobody says anything.', 'Your side brings a third fewer men to every battle.', 'They were thin on the ground. You’d put out an arm for the next man, and have to walk over to reach him.'),
  f('kings_quarrel', 'The Kings Are Quarrelling', -1, 'comrades council', 'Eris', 'Two men want one thing, and it is not the thing they say.', 'Each council offers you two battles to choose from instead of three.', 'The kings were not speaking that week; and the army, like children, was careful, and quiet, and listened at tent-flaps.'),
  f('the_sons_come', 'The Sons Have Come', 0, 'comrades', '', 'They have their fathers’ faces, and their fathers’ helmets, which are too big.', 'Twice as many comrades, half as strong.', 'There were boys in the line now, whose fathers had been in the line; with their fathers’ own helmets, and wool in, to fit them.'),
  f('gentle_hands', 'Somebody Gentle', 1, 'comrades wounds', 'Patroclus', 'There is one who goes round afterwards with a lamp.', 'Once in each battle you may raise a fallen comrade, by keeping a hand on the wound.'),
  f('left_alone', 'Nobody Waits for You', 0, 'comrades fame', '', 'You were always the one who walked in front.', 'Hardly anybody comes out with you, though rather fewer are waiting. Glory counts three times over.'),
  // fear
  f('phobos', 'Phobos Behind You', 1, 'fear gods', 'Phobos', 'He is walking behind you. Do not turn round. They can see him.', 'Enemies close to a man you kill may break and run.', 'And Panic was walking behind him, a step to the left; and the ones who were facing them saw, and he didn’t.'),
  f('cold_hand', 'A Cold Hand', -1, 'fear', 'Deimos', 'It has been laid on the back of your neck. It is not unkind.', 'Below half your strength, you lose your breath twice as fast.'),
  f('noon_shout', 'Something in the Reeds', 0, 'fear gods', 'Pan', 'Something goatish has been laughing down there since the morning.', 'Once in each battle, both armies panic and scatter for a few breaths.', 'Something laughed in the reeds, about noon, like a goat; and both armies, for no reason, ran from each other.'),
  f('fey', 'Fey', 0, 'fear wounds', '', 'You have met yourself coming up from the river, and he was wet.', 'The nearer you are to death, the harder you strike.', 'He had had a dream; and he told nobody the end of it. After that nothing they did to him mattered.'),
  // fame
  f('sung_already', 'Sung Already', 0, 'fame', 'the Muse', 'They have begun on the song. It has an ending.', 'Glory counts double. From the fifth battle on, every enemy is stronger.'),
  f('no_name', 'The Tally-Man Looked Away', 0, 'fame', '', 'He raised his knife to the post, and looked at you, and cut nothing.', 'You win no glory, and no champion ever seeks you out.'),
  f('short_and_bright', 'Short and Bright', 0, 'fame wounds', 'Clotho', 'The shuttle goes faster. The cloth is not any longer.', 'You do half as much harm again, and can bear only half as much.', 'The one with the spindle had spun it out finer, this one, so it shone; and the one with the knife had remarked on it.'),
  // river
  f('river_is_full', 'Scamander Is Full', -1, 'river weather', 'Scamander', 'He has been given too much to carry, and is asking whose it was.', 'The river is in flood. The fords are deep and drag men under.', 'The river was up; it was carrying trees, and it carried them carelessly, looking about for whoever had filled it.'),
  f('easy_ford', 'The Easy Ford', 1, 'river', 'Scamander', 'An old man with wet sleeves has decided to like you.', 'Water does not slow you. It slows your enemies twice as much.'),
  // night
  f('dawn_held_back', 'The Dawn Is Held Back', 0, 'night gods', 'Hera', 'Someone has a hand on the horses of the sun, and is talking to them.', 'Every battle is fought by night, with torches.', 'It had been night for a good deal too long, and the old men knew, and said nothing, and went on not saying it.'),
  f('grey_eyes', 'Grey Eyes', 1, 'night gods', 'Athena', 'Somebody is looking out through you.', 'Enemies near you are marked, through dark, dust and rain.', 'And somebody looked through his eyes that day: they were grey, and they weren’t; and there wasn’t a thing he was late for.'),
  f('false_dream', 'The False Dream', -1, 'night council', 'Zeus', 'He stood at the head of the bed, in the shape of a man that you trust.', 'At each council one of the offers is a lie. There are half as many again waiting there.', 'They were there on account of a dream that a king had been sent, and had told them; and dreams, as you know, may be sent by whoever.'),
  // plague
  f('mouse_god', 'The Mouse-God', -1, 'plague', 'Apollo', 'First the mules, and next the dogs. He is working upward.', 'Each day one man in ten falls sick, on both sides.', 'It had been a bad month for the mules, and then for the dogs; and they knew very well what would come after dogs.'),
  f('sleepers', 'The Sleepers', 0, 'plague comrades', 'Hypnos', 'Many will lie down, and it will not be you who does it.', 'Now and then men on both sides fall asleep where they stand.'),
  // supplies
  f('ships_from_lemnos', 'Ships From Lemnos', 1, 'supplies comrades', 'Dionysus', 'Dark, and rolling, and for once it is wine.', 'You begin each battle rested, and your comrades do not run.', 'There was wine that had come out of Lemnos; so everyone loved the whole army, and wept, and was brave until evening.'),
  f('acorns', 'Acorns', -1, 'supplies', 'Demeter', 'The cook has become inventive.', 'Your wounds hardly close at night, and food heals nobody. A victory still does.', 'They were hungry. I’ll say it just once: they were hungry; it went about with them all day, like a dog that is nobody’s.'),
  f('open_store', 'The Open Store', 1, 'supplies weapons', 'Hermes', 'The guard was looking at the sea. Somebody had asked him to.', 'After each victory you may take two spoils instead of one.'),
  // heroes abroad
  f('he_sits_in_his_tent', 'He Sits in His Tent', 0, 'heroes', 'Achilles', 'The best of them all is playing a lyre. Enjoy the music.', 'Achilles does not fight before the seventh battle. After that he does.', 'Achilles was still in his tent. You could hear him. He played, and played well, and they hated each note of it.'),
  f('hector_is_out', 'Hector Is Out', 0, 'heroes', 'Hector', 'The gate has been opened, and nobody has called for it to be shut.', 'Hector is in every battle: before you, if you are Trojan; after you, if not.', 'Hector was out. You could tell by the way that the noise went, the left of it, or by the quiet that followed.'),
  f('the_tower_shield', 'Seven Hides', 1, 'heroes comrades', 'Ajax', 'When it is darkest, look up. It may only be a shield.', 'Once in each battle a great ally stands in front of you for a while.'),
  f('smiling_bowman', 'A Bowman Who Smiles', 0, 'heroes enemies', 'Paris', 'He is looking for the tallest poppy.', 'Once a minute an unseen archer shoots at whoever has killed the most.', 'There was somebody up on the wall with a bow, whom you never quite saw; and he had an eye for whoever was winning.'),
  f('too_tall', 'Too Tall for a Man', 0, 'heroes gods', 'Athena', 'Not everyone in the line is casting a shadow.', 'A god in disguise fights for whichever side is losing.', 'There was somebody there that day no one had seen before, tall; and when it was over nobody could find him.'),
];

export interface Omen { id: string; name: string; /** the screen */ line: string; /** for the poem: “a sign: …” */ sign: string; good: -1 | 0 | 1; /** a sound rather than a sight */ heard?: boolean }
const o = (id: string, name: string, good: -1 | 0 | 1, line: string, sign: string, heard = false): Omen => ({ id, name, line, sign, good, ...(heard ? { heard } : {}) });
export const OMENS: readonly Omen[] = [
  o('eagle_and_snake', 'Eagle and Snake', 0, 'An eagle goes over with a snake in its claws. The snake has not given up.', 'an eagle, and in its claws there was a snake, that was living, and arguing'),
  o('eagle_right', 'Eagle on the Right', 1, 'An eagle, on the right hand, in no hurry.', 'an eagle, on the right side, very high up, and in no kind of hurry'),
  o('hawk_and_dove', 'Hawk and Dove', -1, 'A hawk plucks a dove in the air. The feathers come down on both armies.', 'a hawk, that was plucking a dove as it flew, and the feathers came down on everybody'),
  o('clear_thunder', 'Thunder From a Clear Sky', 0, 'Thunder, out of a sky with nothing in it.', 'one word of thunder, and not any cloud in the sky to have said it', true),
  o('thunderbolt', 'The Bolt', -1, 'A bolt comes down in front of the horses. It smells like a forge.', 'a fire that fell from the sky, just in front of the horses, and smelled like a forge there'),
  o('red_rain', 'Red Rain', -1, 'Ten drops of rain, warm, and the wrong colour.', 'ten drops of rain, or eleven, as warm as a hand is, and red when you looked at them'),
  o('sun_blaze', 'Sun-Blaze', 1, 'The cloud opens a hand’s breadth, and all of the sun comes down on one man.', 'the sun, coming out through a gap in the cloud there, and all of it onto the one man'),
  o('bitten_sun', 'The Bitten Sun', -1, 'There is a bite out of the sun. The birds have stopped.', 'a bite, very neat, from the edge of the sun, and the birds going quiet'),
  o('tremor', 'Tremor', 0, 'The ground shrugs, once, as a horse does under a fly.', 'the ground, that had shrugged itself once, as a horse’s skin does with a fly on it'),
  o('owl_by_day', 'Owl by Day', 1, 'An owl, at this hour, sitting up on a spear.', 'an owl, on the top of a spear, in the daylight, and looking at no one but him there'),
  o('heron_cry', 'Heron in the Dark', 1, 'A heron cries, close by, on the right. Nobody sees it.', 'a heron, that cried on the right of them, close to, and no one had seen it', true),
  o('hush_of_wind', 'The Hush', 0, 'The wind stops, as talk stops when someone comes in.', 'the wind, that had stopped, as the talk in a room does when someone has entered', true),
  o('falling_star', 'Falling Star', 0, 'A star comes down on the shoulder of Ida, and goes in.', 'a star, that came down on the shoulder of Ida, with sparks, and went into it'),
  o('weeping_horses', 'Weeping Horses', -1, 'Two horses stand with their heads down, and will not be led. Their faces are wet.', 'two horses, whose heads were right down, and whose faces were wet, and who wouldn’t be led from there'),
  o('swarm', 'The Swarm', 1, 'Bees have hung themselves on a spear stuck in the ground. Nobody goes to fetch it.', 'a swarm, hanging down from a spear that was stuck in the ground, like a sort of a beard on it'),
  o('two_ravens', 'Two Ravens', -1, 'Two ravens walk the length of the line, like captains.', 'two ravens, that walked down the whole of the line there, exactly like captains'),
  o('wolf_in_the_road', 'Wolf in the Road', 0, 'A wolf stops in the road, and looks back, as if it had forgotten something.', 'a wolf in the road, and it stopped, and looked back at them, like someone who’s left something'),
  o('turned_face', 'The Goddess Turns', -1, 'They say that the wooden goddess has turned her face to the wall.', 'the goddess of olive-wood, up in her shrine, who had turned herself round to the wall there'),
  o('red_spring', 'The Red Spring', -1, 'The spring runs red for a moment, and then thinks better of it.', 'a spring that ran red for as long as it takes to say “look”, and was clear when you did look'),
  o('mice_by_noon', 'Mice at Noon', -1, 'Mice, a great many, in broad daylight, all going one way.', 'mice, more than anyone counted, by daylight, and all of them going to seaward'),
  o('swallow', 'The Swallow', 1, 'A swallow goes through the whole of it, low, after flies.', 'a swallow, that went through the whole of it, low, after flies, and came out again'),
  o('sneeze', 'A Sneeze', 1, 'In the rear rank, at the right place in the prayer, somebody sneezes.', 'a sneeze, from a man in the rear rank, at just the right word of the praying', true),
  o('cocks', 'Cocks at Noon', 0, 'Every cock in the city crows at once. It is nowhere near morning.', 'all of the cocks in the city, at once, and it nowhere near morning', true),
  o('blue_fire', 'Blue Fire', 1, 'Small blue flames sit on the spear-points, and burn nobody.', 'a small fire, that was blue, and that sat on the points of the spears, and burned nobody'),
  o('ship_wind', 'The Wind Off the Land', 0, 'The wind goes round, and for the first time in months it is blowing toward home.', 'the wind, that went round to the east, and blew straight for the islands, for just a few moments', true),
];

export interface Gift { id: string; name: string; /** what it does */ plain: string; /** where it has been */ history: string; /** for the poem: “somebody gave him …” */ thing: string }
const g = (id: string, name: string, thing: string, plain: string, history: string): Gift => ({ id, name, plain, history, thing });
export const GIFTS: readonly Gift[] = [
  g('knucklebone', 'Worn Knucklebone', 'a knucklebone, worn on the one side', 'Once in a battle, a killing blow only wounds you.', 'Palamedes cut it, to teach bored men their numbers, and it has thrown the lowest score every time since they stoned him.'),
  g('blue_thread', 'Blue Thread', 'a thread of blue wool, that had once been in somebody’s hemming', 'Arrows do you a quarter less harm.', 'Somebody’s mother sewed it into a hem; the tunic wore out, and the thread did not.'),
  g('goat_cheese', 'Ithacan Cheese', 'a cheese, very hard, from an island', 'Eat it, once, to get back a third of your strength.', 'A swineherd sent it to his master nine years ago, and has asked twice whether it arrived.'),
  g('tower_strap', 'Strap of the Tower Shield', 'a strap, as wide as a belt, and worn through by a big man', 'Your guard is a third harder to break.', 'Ajax wore through it, and gave it to the smallest man he could see.'),
  g('purple_belt', 'Purple Belt', 'a belt that was purple, and long enough twice round', 'In single combat you strike a tenth harder.', 'Ajax gave it to Hector when they had fought until dark, and each believed that he had the best of the exchange.'),
  g('studded_sword', 'Silver-Studded Sword', 'a sword with a hilt of small silver studs', 'Finishing a fallen enemy gives you back your breath.', 'Hector gave it to Ajax, in thanks for an honest fight; nobody much likes to be alone in a tent with it.'),
  g('plain_cup', 'Plain Cup', 'a cup, of the plain sort', 'Tying up a wound takes half as long.', 'Patroclus poured from it for whoever was coughing, and for kings last.'),
  g('clay_swallow', 'Clay Swallow', 'a whistle, a clay one, the shape of a swallow', 'Once in a battle, blow it, and nearby comrades come to you.', 'A potter in Troy makes them for children, and each year he has sold a few less.'),
  g('priests_ribbon', 'Priest’s Ribbon', 'a ribbon of wool, that a priest had once carried', 'Your wounds close better at night, and sickness passes your side by.', 'Chryses tied it to a gold staff when he went to ask for his daughter, and he was told no in front of everyone.'),
  g('bronze_ant', 'Bronze Ant', 'an ant made of bronze, with a leg off', 'When you fall, the next man in line begins a fifth stronger.', 'Every Myrmidon child is given one, and told that it will explain itself.'),
  g('loom_weight', 'Loom-Weight', 'a weight from a loom, with a bird stamped upon it', 'You cannot be knocked down while your guard is up.', 'The woman who pressed the swallow into it with a ring has a daughter in the camp by the ships.'),
  g('horsehair_ring', 'Horsehair Ring', 'a ring, made of horsehair', 'Stepping aside costs you a third less breath.', 'A boy in the city plaited it out of the tail of a horse of Hector’s that was past work.'),
  g('ida_wax', 'Wax From Ida', 'a lump of brown wax, with a bee in it', 'Your weapon can’t break, and your cuts do a tenth more harm.', 'The herdsmen rub it on thread, on bowstrings, on boots, and on the knees of small children.'),
  g('nestors_pebble', 'Nestor’s Pebble', 'a pebble; old Nestor had used it for counting', 'You can tell how good an enemy is by looking at him.', 'He keeps count of his stories with them, and let this one go by mistake in the middle of a long one.'),
  g('lemnos_feather', 'Feather From Lemnos', 'a feather, off somebody’s arrow, on Lemnos', 'The first thing you throw in each battle does not miss.', 'It is from the quiver of a man they left behind on an island, because they could not bear the smell of his foot.'),
  g('saffron_ribbon', 'Saffron Ribbon', 'a ribbon, a girl’s, of the yellow of saffron', 'The wind is always behind you: you run a tenth faster.', 'It was picked up on the beach at Aulis when the wind had changed, and none of the kings has claimed it.'),
  g('vine_cutting', 'Vine-Cutting', 'a cutting of vine, in wet wool, and still living', 'Each enemy you spare closes one of your wounds.', 'It was sent to Sarpedon from Lycia, wrapped in wet wool, to show him that everything there was alive.'),
  g('mares_tail', 'Mare’s-Tail Knot', 'a knot of a grey mare’s tail', 'Your answering blow is a fifth stronger.', 'The women who ride tie one on after the first fall, not after the first victory.'),
  g('bent_pin', 'Bent Pin', 'a pin, very fine, and quite bent, from a dress', 'Enemies wait a moment longer before they strike first.', 'It was found in a corridor; half the palace could have said whose it was, and nobody has.'),
  g('thracian_rein', 'Thracian Rein', 'a rein that had come off a white horse', 'Wounds in the leg do not slow you.', 'It is from the white team of Rhesus, the night they were stolen, and the man who was holding it was asleep.'),
  g('forged_letter', 'Letter From Under a Bed', 'a letter, and nobody there who could read it', 'At each council you can tell which offer has more waiting there than anyone has said.', 'It was forged, and hidden, and found, and an honest man was stoned for it; the hand is said to be excellent.'),
  g('sea_salt', 'Bag of Salt', 'a small bag of salt', 'You lose your breath a tenth more slowly.', 'The women at the washing-pools trade it over the river for news, a pinch for a name.'),
  g('toy_wheel', 'Toy Wheel', 'a wheel, off a horse, off a toy', 'One comrade who falls beside you in each battle gets up again.', 'It is off a wooden horse; the boy has been told that the horse is only resting.'),
  g('chip_of_ilos', 'Chip of Ilos’ Tomb', 'a chip of the tomb of the founder', 'While you stand still, you take a tenth less harm.', 'Both armies take one each for luck, and the tomb is by now a good deal smaller.'),
  g('green_hook', 'Green Fish-Hook', 'a fish-hook, gone green', 'After each victory you are offered one more spoil.', 'A man going to the war gave it to a boy to mind; the boy is nineteen now, and has brought it to him.'),
  g('laurel_leaf', 'Laurel Leaf', 'a leaf of the bay, that a king’s daughter gives people', 'Before each battle you are told, truly, who will be standing on the other side.', 'Cassandra gives one to everybody she meets, and you see them all down the street on the ground.'),
  g('split_whetstone', 'Half a Whetstone', 'a half of a whetstone', 'Your first blow in each battle does double harm.', 'Two friends split it at the beach, one half each, to be put together when they were both home.'),
];

// ---------------------------------------------------------------- finding them again, by id or by name
const key = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '');
const find = <T extends { id: string; name: string }>(list: readonly T[], s: string | undefined): T | undefined => { if (!s) return undefined; const k = key(s); return list.find((x) => key(x.id) === k || key(x.name) === k); };
export const fateOf = (s: string | undefined) => find(FATES, s);
export const omenOf = (s: string | undefined) => find(OMENS, s);
export const giftOf = (s: string | undefined) => find(GIFTS, s);
/** Any other note, made fit to stand in a sentence: “Eagle” → “an eagle”. */
export function noteWords(s: string | undefined): string | null {
  const t = s?.trim().replace(/[.!]+$/, ''); if (!t || /[{}<>_]/.test(t)) return null;
  if (/^(an?|the|some|two|three|his|her|one) /i.test(t)) return t[0].toLowerCase() + t.slice(1);
  const w = t.toLowerCase(); return /^(thunder|lightning|rain|fire)\b|(ing|s)$/.test(w) ? w : `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`;
}
