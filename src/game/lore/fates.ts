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
  f('wet_strings', 'Heavy Rain', 0, 'weather weapons', 'Zeus', 'Zeus will send rain. No archer will shoot far while it lasts.', 'Heavy rain. All arrows fly half as far and do half the damage.', 'It rained all day on the plain, and the archers’ bowstrings were useless.'),
  f('south_dust', 'Dust Storm', 0, 'weather', '', 'The south wind is coming, and the dust with it. You won’t see them until they’re close.', 'Dust storm. Nobody on the field can see further than twenty paces.', 'The south wind blew the dust in their faces, and no man could see who was near him.'),
  f('long_noon', 'Burning Heat', -1, 'weather', 'Apollo', 'There will be no wind and no shade. The sun will kill men who are not wounded.', 'Extreme heat. Everyone tires a third faster.', 'The sun burned over both armies that day, and the strongest men faltered.'),
  f('cloud_off_ida', 'Mist on the Plain', 1, 'weather', 'Zeus', 'Mist will hide you from them. It will hide them from you as well.', 'Mist covers the plain. Enemies only notice you within ten paces.', 'A mist had come down from the mountain, and men died without seeing who killed them.'),
  f('thunder_left', 'Thunderstorm', 0, 'weather gods', 'Zeus', 'Zeus is angry. His lightning will not choose a side.', 'About once a minute, lightning strikes the field. It can hit either side.', 'Zeus threw his lightning on both of the armies, and neither was spared it.'),
  f('north_sea', 'High Seas', -1, 'weather supplies', 'Poseidon', 'Poseidon has raised the sea against us. No help will come from the ships.', 'High water. The ships and the camp can’t send you reinforcements during battle.'),
  // wounds
  f('hushed_wound', 'Quick to Clot', 1, 'wounds', 'Apollo', 'Apollo has touched your blood. Your wounds will close quickly.', 'Your wounds stop bleeding by themselves after about five seconds.'),
  f('old_one_opens', 'The Old Wound', -1, 'wounds', '', 'Your old wound will open again, every time you go to fight.', 'You start every battle with a bleeding wound.', 'An old wound had opened again, and he bled as he walked out to fight them.'),
  f('held_by_the_heel', 'The Weak Heel', 0, 'wounds gods', 'Thetis', 'No weapon will find your heart easily. But they will learn to strike at your legs.', 'You take half damage from every blow, but double damage to your legs.', 'No blade could kill him from in front, but there was one place where they could reach him.'),
  f('oxhide', 'Tough Skin', 0, 'wounds', 'Ajax', 'Blades will not go deep in you. Fear the club and the mace.', 'Cuts and thrusts do a quarter less damage to you. Blunt weapons do a quarter more.'),
  f('one_cup', 'One Cure', 0, 'wounds supplies', '', 'You will be brought back from death once. After that no healer can help you.', 'The first blow that would kill you heals you fully instead. After that, nothing heals you.'),
  f('vinegar_and_wool', 'A Good Healer', 1, 'wounds plague', '', 'A healer will tend you after every battle. She is the best in the army.', 'You recover half of your lost health between battles.'),
  // weapons
  f('borrowed_bronze', 'A Hero’s Armour', 1, 'weapons fame', 'Achilles', 'You will wear a great man’s armour. His enemies will come for it.', 'You start each battle in a hero’s armour and weapons. Enemy champions will seek you out.', 'He went out in the armour of a hero, and every enemy wanted it.'),
  f('bad_bronze', 'Bad Bronze', 0, 'weapons', '', 'The bronze is poor this year. Do not trust your life to one blade.', 'Swords and spears can break on shields and armour, yours included. Carry a second weapon.', 'The bronze was bad that year, and all along the line the swords were breaking.'),
  f('lame_visitor', 'The Smith’s Gift', 1, 'weapons gods', 'Hephaestus', 'Hephaestus himself has sharpened your sword. It will not fail you.', 'Your blows do a sixth more damage, and your weapons never break.', 'The smith god had worked on his weapons in the night, and nothing could break them.'),
  f('ash_from_pelion', 'Heavy Throw', 1, 'weapons', '', 'Your spear will not stop at the first man that it hits.', 'Spears you throw go through the first man and hit the next one.'),
  f('rotten_straps', 'Weak Shields', -1, 'weapons supplies', '', 'Do not hide behind your shield for long. It will not last.', 'Your shield breaks after six heavy blows. So do your enemies’ shields.'),
  f('second_string', 'A Bow on Your Back', 1, 'weapons', 'Teucer', 'You will carry a bow as well, and you will need it.', 'You carry a bow and twelve arrows as well as your own weapon.'),
  // ways of fighting
  f('wrestlers_son', 'Wrestler', 0, 'weapons comrades', 'Hermes', 'Your father was a wrestler. You know how to put a man on the ground.', 'Your kick knocks down any ordinary soldier. Your blows cost a third more breath.', 'His father had taught him to wrestle, and he threw them down one after another.'),
  f('answering_rim', 'The Hard Shield', 0, 'weapons', 'Ajax', 'Wait for the blow, and your shield will throw him down. Hide behind it, and you will tire.', 'A block at the last moment knocks the attacker down. A block raised early costs twice the breath.', 'He met each blow with his shield as it fell, and threw the man down who had struck it.'),
  f('grasshopper', 'Great Leap', 1, 'weapons', 'Eos', 'You will jump further than they think any man can.', 'You leap half as far again. Killing an enemy with a leap restores your breath.', 'He leapt on them out of nowhere that day, and they died before they could turn round.'),
  f('barley', 'Through the Ranks', 0, 'weapons', 'Demeter', 'Strike hard, and your sword will not stop at one man.', 'Your heaviest cuts go through one man and into the next. Quick cuts do a third less damage.', 'He cut his way through the ranks as a reaper goes through a field of barley.'),
  f('smoke', 'Hard to Hit', 0, 'weapons fear', 'Athena', 'They will strike where you were standing. Then you will strike them.', 'Narrowly dodge a blow and your next one does double damage. Blocking costs twice the breath.', 'They struck at the place where he stood, and he was gone, and he killed them for it.'),
  // enemies
  f('sown_men', 'The Dead Rise', -1, 'enemies gods', 'Ares', 'Ares wants more blood. Some of the men you kill will stand up again.', 'One in four of the enemies you kill gets up again, slower and weaker.', 'Some of the men whom he killed that day rose again, and he had to kill them twice.'),
  f('they_know_you', 'Marked Man', 0, 'enemies fame', 'Eris', 'They know your name on the other side. Their best men want your head.', 'In every battle an enemy champion comes looking for you.', 'They knew his name on the other side, and in every battle a champion hunted him.'),
  f('the_brother', 'The Avenging Brother', -1, 'enemies', '', 'Kill a captain and his brother will come for you. He will be the stronger.', 'When you kill a captain, his brother arrives within a minute. He is stronger.'),
  f('paid_men', 'Hired Soldiers', 0, 'enemies fear', '', 'They fight for pay, and fight well. But they will not die for a dead paymaster.', 'Enemies hit a quarter harder, but a third of them run when their captain is killed.'),
  f('too_many_bows', 'Too Many Archers', -1, 'enemies weapons', 'Artemis', 'The sky will be full of arrows. Keep your shield up.', 'You face twice as many archers.', 'There were so many archers that day that the arrows darkened the sunlight.'),
  f('dawns_children', 'The Ethiopians', 0, 'enemies heroes', 'Eos', 'Memnon has come early, with an army from the far south.', 'Memnon and his Ethiopians fight for Troy from the first day.'),
  f('hoofs_in_the_east', 'The Amazons', 0, 'enemies heroes', 'Ares', 'The Amazons are riding to Troy. They do not retreat.', 'The Amazons fight for Troy from the first day. They never retreat.'),
  // comrades
  f('man_on_your_left', 'A Loyal Friend', 1, 'comrades', '', 'One man will stand beside you to the end. He will not die before you.', 'One comrade fights at your side for the whole war. He can’t be killed before you are.', 'The same man stood at his left in every battle, and neither would leave the other.'),
  f('thin_soup', 'Short of Men', -1, 'comrades supplies', '', 'There are gaps in the line, and nobody left to fill them.', 'Your side brings a third fewer men to every battle.', 'There were too few of them left, and each man had to guard the place of a dead one.'),
  f('kings_quarrel', 'The Kings’ Quarrel', -1, 'comrades council', 'Eris', 'Your kings hate each other. Men will die because of it.', 'Each council offers you two battles to choose from instead of three.', 'The kings were not speaking to one another, and the army paid for their quarrel.'),
  f('the_sons_come', 'New Recruits', 0, 'comrades', '', 'New men have come. There are many of them, and few have ever fought.', 'You have twice as many comrades, but they are half as strong.', 'There were new men in the line that day, and many were seeing their first battle.'),
  f('gentle_hands', 'Raise the Fallen', 1, 'comrades wounds', 'Patroclus', 'Your hands can save a dying man, if you reach him in time.', 'Once in each battle you can revive a fallen comrade by holding his wound closed.'),
  f('left_alone', 'Alone', 0, 'comrades fame', '', 'You will go out with few men beside you. The glory will be yours alone.', 'Very few comrades go into battle with you. You face somewhat fewer enemies. You earn triple glory.'),
  // fear
  f('phobos', 'Terror', 1, 'fear gods', 'Phobos', 'Phobos walks behind you. Your enemies will see him, and be afraid.', 'When you kill a man, enemies close to him may panic and run.', 'The god of terror walked behind him that day, and the enemy saw him.'),
  f('cold_hand', 'Fear', -1, 'fear', 'Deimos', 'When you are badly hurt, you will be afraid, and the fear will choke you.', 'Below half health, you lose your breath twice as fast.'),
  f('noon_shout', 'Panic', 0, 'fear gods', 'Pan', 'Pan is by the river. When he shouts, even brave men run.', 'Once in each battle, both armies panic and scatter for a few seconds.', 'A shout came up from the river, and both of the armies panicked and scattered.'),
  f('fey', 'Nothing to Lose', 0, 'fear wounds', '', 'You have dreamed of your own death. You are not afraid of it any more.', 'The closer you are to death, the harder you hit.', 'He had dreamed of his death, and from that day on he fought like a man with no fear.'),
  // fame
  f('sung_already', 'Early Fame', 0, 'fame', 'the Muse', 'They are singing about you already. The enemy has heard the songs too.', 'You earn double glory. From the fifth battle on, every enemy is stronger.'),
  f('no_name', 'Unknown', 0, 'fame', '', 'No one will remember your name. No one will come looking for you either.', 'You earn no glory, and no enemy champion ever seeks you out.'),
  f('short_and_bright', 'A Short Life', 0, 'fame wounds', 'Clotho', 'You will be great, and you will not grow old.', 'You do half as much damage again, but you have only half the health.', 'The Fates had given him glory, and a short life in which to win it.'),
  // river
  f('river_is_full', 'The River in Flood', -1, 'river weather', 'Scamander', 'The river has risen. It will drown men on both sides.', 'The river is in flood. The fords are deep and drag men under.', 'The river had risen in flood, and it drowned any man who had lost his footing.'),
  f('easy_ford', 'Sure in the Water', 1, 'river', 'Scamander', 'The river god favours you. Fight your enemies in his water.', 'Water doesn’t slow you. It slows your enemies twice as much.'),
  // night
  f('dawn_held_back', 'Endless Night', 0, 'night gods', 'Hera', 'Hera has held back the dawn. You will fight in the dark.', 'Every battle is fought at night, by torchlight.', 'The dawn did not come, and the armies fought on in the dark by the light of their torches.'),
  f('grey_eyes', 'Eyes of Athena', 1, 'night gods', 'Athena', 'Athena will show you your enemies, even in the dark.', 'Enemies near you are marked, even through darkness, dust and rain.', 'Athena had given him sight that day, and no enemy could hide from him.'),
  f('false_dream', 'The False Dream', -1, 'night council', 'Zeus', 'Zeus has sent your king a lying dream. He believes it.', 'At each council, one of the battles you’re offered is a trap, with half as many enemies again.', 'Zeus had lied to the king in a dream, and the king sent his men out because of it.'),
  // plague
  f('mouse_god', 'Plague', -1, 'plague', 'Apollo', 'Apollo has sent a plague. The animals died first. Now it is the men.', 'Each day one man in ten falls sick, on both sides.', 'There was plague in the camp and the city, and they burned the dead every evening.'),
  f('sleepers', 'Exhaustion', 0, 'plague comrades', 'Hypnos', 'They have not slept for days. Some will fall asleep on their feet.', 'Now and then, men on both sides fall asleep where they stand.'),
  // supplies
  f('ships_from_lemnos', 'Wine From Lemnos', 1, 'supplies comrades', 'Dionysus', 'Ships have come from Lemnos with wine. Your men will fight well on it.', 'You start each battle fully rested, and your comrades never run.', 'The ships had brought wine out of Lemnos, and no man of theirs ran from the fighting.'),
  f('acorns', 'Hunger', -1, 'supplies', 'Demeter', 'There is no food left. Wounded men will not heal.', 'Your wounds barely heal at night, and food doesn’t restore health. Winning a battle still does.', 'They were starving by then, and they went out to fight on an empty stomach.'),
  f('open_store', 'Double Spoils', 1, 'supplies weapons', 'Hermes', 'The storehouse is open to you. Take what you need.', 'After each victory you can take two rewards instead of one.'),
  // heroes abroad
  f('he_sits_in_his_tent', 'Achilles Will Not Fight', 0, 'heroes', 'Achilles', 'Achilles has quarrelled with his king. He will come back, but not soon.', 'Achilles doesn’t fight until the seventh battle. After that he does.', 'Achilles stayed in his tent while his friends were dying, and would not fight for them.'),
  f('hector_is_out', 'Hector in the Field', 0, 'heroes', 'Hector', 'Hector will be there, every time the gate is opened.', 'Hector is in every battle. He fights beside you if you are Trojan, and against you if you are not.', 'Hector was out on the plain that day, and no man could stand against him.'),
  f('the_tower_shield', 'The Shield of Ajax', 1, 'heroes comrades', 'Ajax', 'When you are close to death, a stronger man will stand in front of you.', 'Once in each battle a great ally comes to protect you for a while.'),
  f('smiling_bowman', 'Paris on the Wall', 0, 'heroes enemies', 'Paris', 'Paris is watching from the wall. He shoots at the best man on the field.', 'Once a minute a hidden archer shoots at whoever has killed the most.', 'Paris was up on the wall with his bow, and he aimed at the best of the fighters.'),
  f('too_tall', 'A God in the Ranks', 0, 'heroes gods', 'Athena', 'A god will walk among you, and will help whoever is losing.', 'A god in disguise fights for whichever side is losing.', 'There was a man in the ranks whom no one knew, and the men whom he led did not lose heart.'),
];

export interface Omen { id: string; name: string; /** the screen */ line: string; /** for the poem: “a sign: …” */ sign: string; good: -1 | 0 | 1; /** a sound rather than a sight */ heard?: boolean }
const o = (id: string, name: string, good: -1 | 0 | 1, line: string, sign: string, heard = false): Omen => ({ id, name, line, sign, good, ...(heard ? { heard } : {}) });
export const OMENS: readonly Omen[] = [
  o('eagle_and_snake', 'Eagle and Snake', 0, 'An eagle flies over with a snake in its claws. The snake bites it, and the eagle lets go.', 'an eagle that carried a snake, and it bit her, and she dropped it'),
  o('eagle_right', 'Eagle on the Right', 1, 'An eagle flies past on the right. Zeus is with us. Our men take heart.', 'an eagle that flew on the right of the army, a sign of good fortune'),
  o('hawk_and_dove', 'Hawk and Dove', -1, 'A hawk kills a dove above the line. The men take it as a bad sign.', 'a hawk that had killed a white dove in the air there, above the two armies'),
  o('clear_thunder', 'Thunder From a Clear Sky', 0, 'Thunder, from a clear sky. Both armies stop and look up.', 'a great crash of thunder, and not one cloud in the sky to explain it', true),
  o('thunderbolt', 'The Lightning Bolt', -1, 'Lightning strikes the ground in front of our horses. The men are frightened.', 'a bolt of the lightning, that struck at the feet of the horses and scorched them'),
  o('red_rain', 'Red Rain', -1, 'A few drops of rain fall, red as blood. The men are frightened.', 'a rain that was red as the blood of the men who had died there'),
  o('sun_blaze', 'Break in the Clouds', 1, 'The clouds part, and the sun falls on our line. Our men take heart.', 'the sun, that broke through the cloud there and shone on the line of the spearmen'),
  o('bitten_sun', 'The Sun Goes Dark', -1, 'The sun is going dark. The men are frightened.', 'the sun, going dark in the day, and the birds all as quiet as evening'),
  o('tremor', 'Earthquake', 0, 'The ground shakes. Men on both sides stumble.', 'the ground, that had shaken beneath them, and men of both armies had stumbled'),
  o('owl_by_day', 'Owl by Day', 1, 'An owl lands on a spear in broad daylight. It’s Athena’s bird. Our men take heart.', 'an owl, that had flown in the daylight, and landed on top of a spear there'),
  o('heron_cry', 'Heron in the Dark', 1, 'A heron calls in the dark, on our right. Athena is with us.', 'a heron, that cried on the right of them, close to, and no one had seen it', true),
  o('hush_of_wind', 'The Wind Drops', 0, 'The wind stops. For a moment nobody moves.', 'the wind, that had suddenly fallen, and all of the plain had gone quiet', true),
  o('falling_star', 'Falling Star', 0, 'A star falls over Mount Ida. Both armies see it.', 'a star, that had fallen from heaven, and burned on the shoulder of Ida'),
  o('weeping_horses', 'Weeping Horses', -1, 'Two horses stand over their dead driver and won’t be led away. The men lose heart.', 'two horses, that stood with their heads down, and wept for the man who had driven them'),
  o('swarm', 'The Swarm', 1, 'Bees have settled on a spear in the ground. The seers call it a good sign.', 'a swarm, that had settled and hung from a spear that was fixed in the ground there'),
  o('two_ravens', 'Two Ravens', -1, 'Two ravens land in front of our line and wait. The men are frightened.', 'two ravens, that came down in front of the line there, and waited for corpses'),
  o('wolf_in_the_road', 'Wolf in the Road', 0, 'A wolf crosses between the two armies and stops to look at them.', 'a wolf, that had crossed between both of the armies, and stopped there to watch them'),
  o('turned_face', 'The Goddess Turns Away', -1, 'They say that Athena’s statue has turned its face to the wall. The men are frightened.', 'the goddess of wood in her temple, who had turned her face to the wall there'),
  o('red_spring', 'The Red Spring', -1, 'The spring is running red. Nobody will drink from it.', 'a spring, that had run with red water, and no one would go there to drink it'),
  o('mice_by_noon', 'Mice at Noon', -1, 'Mice are running from the fields in daylight. It means plague. The men are frightened.', 'the mice, that had run from the fields there by daylight, a warning of sickness'),
  o('swallow', 'The Swallow', 1, 'A swallow flies low along our line. The men call it a good sign.', 'a swallow, that flew down the length of the line, and the men were encouraged'),
  o('sneeze', 'A Lucky Sneeze', 1, 'A man sneezes as the prayer ends. It means that the gods have agreed. The men cheer.', 'a sneeze, from a man in the rear rank, at just the last word of the praying', true),
  o('cocks', 'Cocks at Noon', 0, 'Every cock in the city crows at noon. Nobody knows what it means.', 'the cocks in the city all crowing together, when morning was over', true),
  o('blue_fire', 'Blue Fire', 1, 'Blue flames flicker on the spear points and burn nobody. Our men take heart.', 'a fire that was blue, and that burned on the points of the spears, and harmed no one'),
  o('ship_wind', 'The Wind for Home', 0, 'The wind has changed. It’s blowing towards Greece. Every Greek is thinking of home.', 'the wind, that had changed, and was blowing for home now, for all of the islands', true),
];

export interface Gift { id: string; name: string; /** what it does */ plain: string; /** where it has been */ history: string; /** for the poem: “somebody gave him …” */ thing: string }
const g = (id: string, name: string, thing: string, plain: string, history: string): Gift => ({ id, name, plain, history, thing });
export const GIFTS: readonly Gift[] = [
  g('knucklebone', 'Lucky Knucklebone', 'a knucklebone, worn by the hands of the men who had thrown it', 'Once in each battle, a blow that would kill you only wounds you.', 'A gaming die that belonged to Palamedes, a Greek captain. His own army stoned him to death on a false charge.'),
  g('blue_thread', 'Blue Thread', 'a thread of blue wool, from the hem of a tunic', 'Arrows do a quarter less damage to you.', 'A Trojan mother sewed it into her son’s tunic to keep him safe.'),
  g('goat_cheese', 'Food from Home', 'a cheese that had come from an island', 'Eat it once to recover a third of your health.', 'It was sent to Odysseus from his farm on Ithaca. It took a year to get here.'),
  g('tower_strap', 'Strap of the Great Shield', 'a strap from the shield of great Ajax', 'Your guard is a third harder to break.', 'It comes from the shield that Ajax carries. He wore it through and replaced it.'),
  g('purple_belt', 'Purple Belt', 'a belt that was purple, that Ajax had once worn', 'In single combat you hit a tenth harder.', 'Ajax gave it to Hector after they fought to a draw.'),
  g('studded_sword', 'Silver-Studded Sword', 'a sword with a hilt that had silver studs on it', 'Killing a fallen enemy gives you back your breath.', 'Hector gave it to Ajax after they fought to a draw.'),
  g('plain_cup', 'Healer’s Cup', 'a cup that Patroclus had used for the wounded', 'Bandaging a wound takes you half as long.', 'Patroclus gave water to the wounded from it.'),
  g('clay_swallow', 'Clay Whistle', 'a whistle of clay, in the shape of a swallow', 'Blow it once in each battle to call nearby comrades to you.', 'A Trojan potter makes them. The city’s watchmen use them as signals.'),
  g('priests_ribbon', 'Priest’s Ribbon', 'a ribbon of wool, that a priest had once carried', 'Your wounds heal better at night, and sickness doesn’t spread to your side.', 'It belonged to Chryses, a priest of Apollo. When Agamemnon refused to give back his daughter, Apollo sent a plague.'),
  g('bronze_ant', 'Bronze Ant', 'an ant made of bronze, that a Myrmidon wore once', 'When you are killed, the next man you play starts a fifth stronger.', 'It’s the badge of the Myrmidons, the soldiers of Achilles.'),
  g('loom_weight', 'Loom Weight', 'a weight from a loom, with a bird stamped upon it', 'You can’t be knocked down while your guard is up.', 'It belonged to a Trojan woman whose daughter was captured by the Greeks.'),
  g('horsehair_ring', 'Horsehair Ring', 'a ring made of horsehair, from Hector’s own stables', 'Dodging costs you a third less breath.', 'It’s plaited from the mane of one of Hector’s chariot horses.'),
  g('ida_wax', 'Wax From Ida', 'a lump of brown wax, that had come from Mount Ida', 'Your weapon can’t break, and your cuts do a tenth more damage.', 'Herdsmen on Mount Ida use it to protect their blades and bowstrings.'),
  g('nestors_pebble', 'Nestor’s Pebble', 'a pebble, that Nestor had carried in battle', 'You can tell how skilled an enemy is by looking at him.', 'King Nestor has fought in more wars than any man alive. He carried this through all of them.'),
  g('lemnos_feather', 'Feather From Lemnos', 'a feather from one of the arrows of Heracles', 'The first weapon you throw in each battle always hits.', 'It comes from an arrow of Philoctetes, the archer. The Greeks abandoned him on Lemnos because of his infected wound.'),
  g('saffron_ribbon', 'Saffron Ribbon', 'a ribbon of yellow, that once was a girl’s one', 'You run a tenth faster.', 'It belonged to Iphigenia, Agamemnon’s daughter. He had her killed at Aulis so that the gods would send his fleet a wind.'),
  g('vine_cutting', 'Vine Cutting', 'a cutting of vine, that was wrapped and still living', 'Each enemy you spare closes one of your wounds.', 'It was sent to Sarpedon from his vineyards in Lycia, far to the south.'),
  g('mares_tail', 'Mare’s-Tail Knot', 'a knot from the tail of a grey mare', 'Your counterattacks do a fifth more damage.', 'The Amazons wear them when they ride to war.'),
  g('bent_pin', 'Helen’s Pin', 'a pin from a dress, that was said to be Helen’s', 'Enemies hesitate a moment longer before they attack you.', 'It was found in the palace of Troy. People say that it is Helen’s.'),
  g('thracian_rein', 'Thracian Rein', 'a rein that had come from the white horse of Rhesus', 'Leg wounds don’t slow you down.', 'It comes from the horses of Rhesus, king of Thrace. Odysseus and Diomedes stole them and killed him in his sleep.'),
  g('forged_letter', 'Forged Letter', 'a letter that somebody forged to destroy a man', 'At each council you can tell which battle has more enemies than reported.', 'It was used to accuse Palamedes of treason. He was innocent, and his own army stoned him to death.'),
  g('sea_salt', 'Bag of Salt', 'a small bag of salt, from the women of Troy', 'You lose your breath a tenth more slowly.', 'The women of both sides trade salt at the washing pools, truce or no truce.'),
  g('toy_wheel', 'Toy Wheel', 'a wheel from a toy, that a child had once played with', 'In each battle, the first comrade who falls beside you gets up again.', 'It broke off a wooden horse that belongs to a child in Troy.'),
  g('chip_of_ilos', 'Stone From Ilos’ Tomb', 'a stone from the tomb of the founder', 'While you stand still, you take a tenth less damage.', 'Ilos founded Troy, and his tomb stands in the middle of the battlefield.'),
  g('green_hook', 'Fish Hook', 'a hook made of bronze, that his father had left him', 'After each victory you are offered one more reward to choose from.', 'A fisherman gave it to his son on the day he sailed to Troy.'),
  g('laurel_leaf', 'Laurel Leaf', 'a leaf of the laurel, that came from Cassandra', 'Before each battle you are told exactly who you will be facing.', 'Cassandra, King Priam’s daughter, sees the future. Nobody believes her.'),
  g('split_whetstone', 'Half a Whetstone', 'a half of a whetstone that two friends had broken', 'Your first blow in each battle does double damage.', 'Two friends broke it when they landed and kept half each. One of them is dead.'),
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
