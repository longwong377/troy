// The frame of a song: how it begins, what light it stands in, how it closes, and what goes on the jar.
// Written to docs/WRITING.md: epic verse, grave and direct; every line says what happened. No jokes, no asides from the singer.
// Marks as in verse_kills.ts. {NF} {NAME} {HT} {HX} the man we follow: with father, bare, town, town with its note; {P} the place; {L} how many lives.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

export const INVOCATIONS = L(`
[single !walk !hero !duelmode] Sing, goddess, the battle of {NF}, who came out of {HT}, and stood in the line with {his} people, and fought with the {FOE}s.
[!walk !duelmode] Muse, sing of the battle {P}, of the dust, and the bronze, and the men who were killed there. Remember their names, and their fathers.
[!walk !duelmode] Hear how the armies of Greece and of Troy came together {P}, in the tenth year of war, and how many went down to the dead there.
[single !walk named2] Tell me, O Muse, who was first, and who last, of the fighters that {NF} killed in the battle, and how each one died there.
[single !walk dead] Sing of the last day of {NF}, out of {HT}: of all those who met {him} in battle, and how in the end death came to {him}.
[single dead !hero !walk] There is a mound on the plain, and the grass has grown over it. {NF} lies there. This is the song of {his} dying.
[multi] {Lcap} fighters stood in one place in the line, and each took up the shield from the one who had fallen. Goddess, remember them.
[multi] Sing of them, Muse, in the order they stood there: {FIRST} was the first of them; after {FIRST}, {SECOND}; and none of them ran.
[multi dead] Muse, tell of {FIRST}, and of those who came after, who stepped to the gap in the line one by one, until all of them lay there.
[trojan !walk] Sing for the Trojans, who fought for their walls, and their wives, and the old men who stood on the towers. Sing of the battle {P}.
[achaean !walk] Sing for the Greeks, who had camped by their ships for nine winters, so far from their homes, and of what they endured {P}.
[hero single !walk] Sing, Muse, of {hadj} {NAME}, {HPs} {son}, and the day that {he} put on {his} armour, and all those who met {him} in battle.
[hero single !walk] Goddess, sing of the battle-rage of {NF}, and what {he} did {P}, with both of the armies there watching.
[walk] The war had gone quiet that day, and the spears were laid by. Goddess, sing of the peace that there was under Troy, and how short it was.
[walk] Muse, sing of one day of rest in the war, when the men put their shields down, and walked without armour, and nobody died there.
[walk] Not only the killing was theirs. Goddess, sing of a day in the war when the bronze was hung up on its pegs, and the living had leave to be living.
[walk] The heralds had called for a truce, and the kings had agreed to it. Sing, Muse, of the day that came after, and those who were glad of it.
[walk] Nine years they had fought, and that day they were tired. Sing, goddess, how quiet it was between Troy and the ships.
[nokill !walk !hero single dead] Goddess, remember those too who won nothing. {NF} came from {HT} to the war, and was killed in the battle.
[lost single !walk !duelmode] The victors have singers enough. Sing, Muse, for the beaten: for {NF}, who fought with the men who were broken that day.
[won !walk !duelmode] Sing of the day when the {FOE}s were driven back, beaten, {P}, and of those who had bled for the ground, and had won it.
[kills3 single !walk] {NF} killed {Nm} that day. Tell me, Muse, how they died, and what houses would mourn for them after.
[duelmode !walk] Two came out from the ranks, and the armies sat down there to watch them. Goddess, sing of that fight, and of which was the stronger.
[dawn !walk !duelmode] Sing of the day when the men of both armies ate early, and bound on their bronze in the half-light, and went to the killing.
[dark !walk !duelmode] Sing of the fight in the dark, when the men of two armies knew friend from foe by the voice, and they struck at the shouting.
[storm !walk !duelmode] Sing of the day when the storm broke above the two armies, and men fought on in the mud, with the rain in their faces.
[spared single !walk] Muse, tell of {NF}, and how in the midst of the killing {he} held back {his} hand from {SPARED}, and gave back a life there.
[body_won !walk] Sing of the fight for a body: how {BODY} lay dead in the dust, and the {FOE}s ran to strip it, and friends would not let them.
`);

/** A picture that opens the song, and comes back changed. */
export interface Ring { id: string; open: string; dead: string; live: string }
const R = (id: string, open: string, dead: string, live: string): Ring => ({ id, open, dead, live });
export const RINGS: readonly Ring[] = [
  R('water', `[!walk !duelmode] The water-carrier went down the ranks with a goatskin, and each of them drank, for they knew that the fighting was near, and the wells far behind them.`, `When it was over, the water-carrier went down the ranks with his goatskin. They drank; and he came to the place where {NAME} had stood, and went by it.`, `When it was over, the water-carrier came with his goatskin. {S} drank deep, and then washed the blood from {his} hands, and gave thanks to the gods.`),
  R('dew', `[dawn !walk !duelmode] The dew was still white on the plain when the companies crossed it, and each of them left a dark track there, that led to the battle.`, `By noon all the dew had dried off, and the tracks of the men were all gone there. {NAME} had walked out by that way, and did not return by it.`, `By noon all the dew had dried off. {S} came back by the way {he} had gone there, on ground that was trampled and bloody.`),
  R('vultures', `[!walk !duelmode] The vultures were over the plain, and they turned on the wind in wide circles. They followed the armies, and knew what the shouting would bring them.`, `The vultures came down when the fighting was over. Men drove them with stones from the body of {NAME}, and stood there on guard with their shields up.`, `The vultures came down when the fighting was over. {S} drove them away from the dead with a spear-shaft, and shouted, and wept.`),
  R('rain', `[storm !walk] The rain fell on both of the armies. It ran down the shields and the helmets, and filled up the ruts of the chariots, and turned the whole plain into mud.`, `The rain had not stopped. It washed all the dust and the blood from the face of {NAME}, and ran in the grass, and was red where it ran there.`, `The rain had not stopped. {S} stood with {his} face lifted up to it, letting it wash off the blood, {his} own and the blood of the others.`),
  R('count', `[!hero !walk !duelmode] The captain had gone down the file, and had counted them, touching each shoulder, and called every man by his name, and the name of his father.`, `The captain went down the file after the battle, and counted. He called out for {NAME}. He called it again. No one answered.`, `The captain went down the file after the battle, and counted. He called out for {NAME}, and {NAME} gave answer, and stood there.`),
  R('altar', `[!walk] The priest cut the throat of a ram for the gods, and he poured out the wine there, and prayed for a victory. Smoke from the altar went up over both of the armies.`, `The altar was cold when they brought back the body of {NAME}. The priest had prayed for the living that day, and he covered his head with his cloak.`, `The altar still smoked. {S} poured out some wine on the ashes, and thanked all the gods for {his} life, and then prayed for the dead men.`),
  R('women', `[trojan !walk !night] The women of Troy had gone up on the wall, and they looked for their husbands and sons in the ranks down below, and they called to them, name after name.`, `The women had stayed on the wall. When they saw that men carried a body, and heard it was {NAME}, a cry went up there, and it ran through the city.`, `The women had stayed on the wall. When they saw {H} come in at the gate with the rest of the living, they called out {his} name, and were weeping.`),
  R('gate', `[trojan !walk] The gates of the city swung open. The companies went down between the great towers, their bronze flashing, and dust rose behind them.`, `The gates had been opened again for the living. The wounded came first through the arch; and then bearers, with {NAME} laid out on a shield.`, `The gates had been opened again for the living, and {S} came in under the towers with {his} shield hacked, and grey with the dust of the plain.`),
  R('ships', `[achaean !night !walk] The ships were drawn up on the sand in long rows, with their black hulls together. The men took their shields from beside them, and went up to battle.`, `That night by the ships they laid {NAME} on wood, with {his} armour beside {him}. They set it alight, and they stood there until it had burned down.`, `That night by the ships {S} sat down with the rest of {his} company. They ate, and they spoke of the men who were missing, and drank to them.`),
  R('cloak', `[single !hero !walk cool] The cold had come up from the ground, and {S} took {his} cloak off, and gave it away to an old man beside {him} who shivered.`, `The old man still had the cloak that {NAME} had given him. He brought it, and laid it on {him}, and covered {his} face with the edge of it.`, `The old man still had the cloak. He had waited to see who came back from the battle. He put it himself on the shoulders of {NAME}, and wept.`),
  R('loom', `[single !hero !walk] That same day in {HT} the women were weaving a cloak of dark purple for {H} to wear coming home, and they talked at the loom of the war.`, `In {HT} the cloak was cut down from the loom when the news reached the household. They folded it up in a chest, for {NAME} would not wear it.`, `In {HT} the cloak was half done on the loom; and the women still worked there, and did not know yet that {NAME} had come from the battle alive.`),
  R('fires', `[dark !walk !duelmode] The fires of both armies burned over the plain, and they looked without number, and men who would fight in the dark sat beside them, and sharpened their bronze.`, `The fires burned low. At one of them men of {his} company sat without talking. The place next the fire was {Hhs}, and nobody took it.`, `The fires burned low. {S} came in from the field to the nearest, and men moved to give {him} a place there, and handed {him} wine.`),
  R('river', `[river !walk] The river came down out of Ida, and cold with the snow of the mountain, and ran between willow and tamarisk on to the sea.`, `The river ran red to the sea, and it carried down helmets and shields there, and some of the blood in its water was the blood of {NAME}.`, `{S} knelt on the bank of the river, and washed, and the water ran red from {his} arms for a time, and then clear, and went on to the sea.`),
  R('barley', `[plain !walk !duelmode] Barley was sown on the plain by the farmers of Troy, before war came, and still it came up by itself among wheel-ruts and broken-off spears.`, `The barley was trampled and red where {NAME} had fallen. The next year it came up again there, and stood as high as a man’s belt.`, `The barley was trampled and red. {S} walked back through it slowly, and stepped over men that {he} knew there, who lay with their eyes open.`),
  R('whetstone', `[single !walk] {S} sat with a whetstone, and put a new edge on the bronze, and tried it, and thought of {his} {parent} at home, who first taught {him} to fight.`, `They took up {his} arms from the place where {he} fell, and they sent them to {HT}, to {HP}: the {HW}, and the helmet, and the belt with the blood on it.`, `{S} wiped the blood from the {HW} with a handful of grass, and then oiled it, and lay down beside it, and slept without taking {his} armour off.`),
  R('wind', `[!walk] The wind blew across from the strait, and it carried the sound of one army arming itself to the men in the other, who heard it, and stood up.`, `That night the wind carried the sound of the mourning from one to the other. In one camp they cried out for {NAME}, and over the plain they were weeping for others.`, `That night the wind carried the sound of the mourning across from the {FOE}s. {S} lay in the darkness and heard it, and could not sleep for it.`),
  R('cranes', `[!dark !storm] The cranes went over the plain in long lines, very high, with loud crying, and men down below stood and watched till the last of them was out of sight.`, `By the time that the cranes had come back, and were crying again on the river, the grass had grown over the mound that was heaped up for {NAME}.`, `The cranes had gone over. {S} stood there, and looked at the sky where they’d been, and thought of {his} home, and of who was still living there.`),
  R('sea', `[achaean] The sea beat along on the shore, and drew back from the stones, and beat on them, as it had done before Troy had its walls, or a ship had come near it.`, `The sea beat along on the shore. They burned {NAME} beside it, and gathered the bones from the ash in the grey of the morning.`, `The sea beat along on the shore. {S} went down to it, washed off the dust, and looked west, to the place where {his} own people lived.`),
  R('ida', `Snow lay on the summit of Ida, where Zeus has his altar, and from it he looked on the ships, and the towers, and the men in between them.`, `Cloud had come down over Ida, where Zeus has his altar. He had looked on the field, and had seen {NAME} killed there, and had not prevented it.`, `Cloud had come down over Ida, where Zeus has his altar. He had looked on the men on the plain, and that day he let {NAME} go living.`),
  R('horses', `[!walk !duelmode] The horses were stamping in front of the chariots, and tossed up their heads at the noise, and the drivers leaned back with the reins round their wrists.`, `The horses came back without drivers, and dragged empty chariots after them. They ran past the place where {NAME} was lying, and swerved from it.`, `They loosed the horses at last from the yoke, and they led them to water. {S} knelt there beside them, and drank with both hands.`),
  R('bread', `[!walk !duelmode] They ate before battle, some bread and cold meat, with their shields at their feet there, and few of them spoke, and some of them could not swallow.`, `The bread they had put by for {NAME} was there still after the battle. They looked at it. One of them took it, and gave it to one of the wounded.`, `{S} ate that night with the blood on {his} arms not washed off yet, and tore at the bread like a {man} who had thought {he} would not eat again.`),
  R('smoke', `The smoke of the cooking went up from the camp and the roofs of the city, two smokes on one wind; and the plain lay between them.`, `Smoke went up black from the pyres by the camp and the pyres by the city, two smokes on one wind; and {NAME} was burned there that evening.`, `At evening both of the smokes rose again from the camp and the city; and {S} had lived through that day, and sat down to {his} meat with the others.`),
  R('shields', `[walk] There was no fighting that day. The shields had been stacked by the doorways, and men went without helmets on, and felt the wind in their hair.`, `The shields were still stacked by the doorways. The one that was {Hhs} was taken away in the evening, and given to somebody else.`, `At evening they took up the shields from the doorways, and looked at the straps, for the fighting would start again soon. {S} took {his} own with the others.`),
  R('wash', `[walk] The washing troughs stood by the springs there, and for the first time since the ships came the women had carried the clothes down, and beat them on stone.`, `The clothes were still spread on the bushes. The women had gone back without them when word came about {NAME}.`, `The women took in the dry clothes before nightfall, and went back in haste through the gate, and behind them the bar was put up.`),
  R('graves', `[walk] That morning both armies had gathered their dead, and they wept as they washed them with water, and lifted them on to the wagons, and burned them.`, `The mound was still warm from the fire, and they opened it up at the side, and they laid {NAME} in with the others.`, `At evening the mound was still smoking, and men went by it in silence, and each of them knew of a name that was in there.`),
];

export const WHO = L(`
{NF} had come to the war out of {HX}. {He} carried {aHW}, and was steady, and men liked to have {him} beside them.
{HP} of {HT} had a {son}, and had named {him} {NAME}. {He} was strong, and had never been last when the captains were calling for fighters.
{NF} was there in the line with {aHW} in {his} hand. {He} had come out of {HX}, and had buried two friends since the spring.
{NF} remembered the words of {his} {parent} in {HT}: to stand in the place where the captain had put {him}, and never to run from it.
{NF} was a fighter who said very little. {He} came out of {HX}, and had scars on both arms from the war.
{NF}, out of {HX}, had fought in the front since the winter. The ones who had stood by {him} then were all dead now, or crippled.
{NF} was afraid, as they all were, and hid it, and tightened {his} grip on the {HW}. {He} had come out of {HX}.
{NF} stood tall in the line, with {aHW}, and a shield that was scarred from old battles. {He} came out of {HX}.
{NF}, of {HT}, had carried a brother back dead from the field in the spring, and had come to the line with his shield.
{NF} had {aHW} that {HP} had carried before {him}, and swore {he} would not bring it home to {HT} with dishonour.
[achaean !late] {NF} had sailed to the war out of {HX}. For nine years {he}’d slept by the ships, and {he} longed for {his} home there.
[achaean !late] {NF} had come with the fleet out of {HX}, and had watched {his} own hills sink down in the sea, and had not seen them since.
[near trojan] {NF} had been a small child when the sails of the Greeks were first sighted. {He} grew up with war, and knew every yard of the plain.
[city] {NF} was born in the city. {His} house was close under the wall, and {he}’d heard from {his} bed the watch calling all through the night.
[city] {NF} went out to the battle from {his} own door, and looked back at the house from the street, and went down with the others.
[far trojan] {NF} had come out of {HX}, a long road, to fight for King Priam, because of an oath that {his} people had sworn him.
[late] {NF} was new to the war, and had come out of {HX}, and wanted to show both the armies what {he} and {his} {HW} could do.
[married man] {NF} had a wife out in {HX}, and had prayed to the gods he would see her again, and had promised an ox if he did.
[unwed man] {NF} had never been married. In {HX}, he told them, they’d find him a wife when the war had been won.
`);
export const WHO_HERO = L(`
[!walk] {hadjcap} {NAME} came out in front, {HPs} {son}, {hepi}. {home}
[!walk] Then {hadj} {NAME} took up {his} shield, {HPs} {son}, {hepi}. {home}
[!walk] The ranks made way there for {hadj} {NAME}, {HPs} {son}, {hepi}. {home}
[!walk] {NF}, {hepi}, put on {his} bronze, and it shone like a fire on {him}. {home}
[walk] {hadjcap} {NAME} was there among them, {HPs} {son}, {hepi}. {home}
`);
/** For the song that is spoken to the dead. */
export const WHO_YOU = L(`
You were {NAME}, the {son} of {HP}, and you came out of {HX}. Hear now how you fought in the battle, and how you were killed there.
{NAME}, {HPs} {son}, I speak to you, though you are under the ground now. You came out of {HX}. This was the day of your death.
You came to the war out of {HX}, {NAME}, with {aHW}. {HP} had taken you by both the hands, and had begged you to live.
Listen, {NAME}, down in the dark, where the dead have no voices. You were {HPs} {son}, and from {HX}, and the living remember you.
{HP} had given you your name, and at home in {HX} they called you {NAME}. I call to you by it, and tell how you fought.
{NAME}, your {parent} is asking in {HT} how you died, and I’ll tell it. You were {HPs} {son}, and you stood with the others that day.
`);

export const HOURS: Record<string, readonly string[]> = {
  dawn: L(`Dawn had come up over Ida, and red was the light on the snow there, and red on the river.
The sun was just clear of the mountains, and struck on the towers of Troy, and lay red on the plain.
The light had come over the hills, and the mist was still low on the river, and cocks had begun in the city.
[!walk] The stars had gone out, and the captains were shouting, and men stood to arms in the grey of the morning.`),
  morning: L(`It was morning. The sun was above the high hills, and the plain lay before them, all open, with nowhere to hide there.
[!walk] It was morning, and hot already. The sweat ran down under their helmets, and into their eyes.
[!walk] The morning was clear, and each side could count every shield in the ranks of the other.
The morning was clear, and a man on the shore could see out past the ships to the islands.`),
  noon: L(`It was noon, and the heat had come down on the plain, and no wind stirred the dust there.
[!walk] It was noon, and the men had no shade but the shade of their shields, and their mouths were like leather.
[!walk] At noon both the armies were white with the dust, and the horses hung down their heads.
The sun stood at noon over Troy, and the stones of the wall were too hot for the hand.`),
  gold: L(`The sun had gone low, and it shone in the dust, and the shadows of men were long on the ground.
It was late in the day, and the light had turned red on the walls and the towers of Troy.
[!walk] It was late, and the men had been fighting since noon, and the arms that held up their shields shook.`),
  dusk: L(`The sun had gone into the sea, and the plain had turned grey, and men lit the first of the fires.
It was dusk, and a man at ten paces was only a shape, with a gleam where the bronze was.
The last of the light lay red on the water, and darkness came over the plain from the east.`),
  night: L(`[!walk !duelmode] It was night, with no moon. They knew one another by voice, and they stumbled on bodies they could not see.
The moon had come up on the plain, and the river showed white in it, winding away to the sea.
It was night, and the stars burned over the ships and the city, and all of the watch-fires below them.`),
  storm: L(`Zeus gathered cloud over Ida, and thundered, and sent down the rain on the ships and the city.
[!walk] The lightning was white on the sea, and the horses were screaming, and men could not hear their own captains.
The rain came in hard from the strait, and the plain turned to mud, and men sank in it up to the ankle.`),
};
export const PLACES_IN: Record<string, readonly string[]> = {
  river: L(`It was {P}, where the bank had been broken by wheels, and the stones in the water were slippery.
[!walk] {P} the water came up to the thighs of the men, and the current pulled hard at their shields.
The river ran fast there, and tamarisk grew on the banks, and the mud was churned up by the horses.`),
  ships: L(`[achaean !walk] It was {P}. They had the black hulls and the sea at their backs, and no more ground to give up there.
{P} the sand was deep, and it dragged at the feet of the men, and the wheels of the chariots sank.
The hulls of the ships stood up black on the shore there, in rows, with the props set beneath them.`),
  wall: L(`It was {P}. Above them the wall went up sheer, of great blocks that were laid in the time of their grandfathers.
[!walk] {P} the arrows came down from above, and the men ran with shields held over their heads.
The wall stood over them there, and its towers, and faces looked down from the top of it.`),
  city: L(`[!walk] It was {P}, in the streets of the city, where two men could block up the way with their shields.
{P} the houses stood close, and the road was of stone, and went up to the palace of Priam.
The streets there were narrow and steep, and whatever was shouted rang back from the walls.`),
  plain: L(`It was {P}. The grass was burned brown, and the dust of the chariots hung on it always.
{P} the ground was worn bare by ten years of the wheels and the marching, and bones of the horses lay on it.
{P} the land lies open; and thousands had died on it, Greeks and the people of Troy.
The dust rose up there in the wind, and it got in the eyes and the mouths of the men, and it whitened their hair.`),
  shrine: L(`It was {P}, by the altar, where both of the armies had prayed, and the stone was still black from the fires.
{P} there were gifts to the god on the branches, old helmets and shields that were taken in wars before this one.`),
  other: L(`It was {P}. The ground there was stony and bare, and the wind carried dust from the plain.
{P} there was nothing but stones and dry grass, and the wind coming in from the sea.
[!walk] The ground there was broken and hard, and men fell on the stones of it, running.`),
};
export const ARMING = L(`
{S} put on the greaves and the corselet, and buckled the belt, and took up the helmet and shield, and the last thing the {HW}.
{S} fastened the bronze on {his} chest, and it weighed on {him}; then took up the {HW}, and went out to the line.
{S} had not slept. {He} put on {his} armour in silence, and prayed to the gods, and drank water, and went to the line.
A friend drew the straps of {his} corselet tight from behind, and then struck {him} once on the shoulder, and {he} was ready.
{S} set the helmet down over {his} hair, and the horse-tail plume nodded, and men saw {him} coming, and shouted.
{S} poured out some wine on the ground for the gods, and asked for {his} life; and if not, for a quick death and burial.
`);

export const OUTCOME = {
  won: L(`
So it was won. The {FOE}s had thrown down their shields, and they ran, and were speared in the back as they ran there.
The line of the {FOE}s broke open. They fled, and they left all their dead on the ground, and the wounded cried after them.
They held the ground. All of them shouted together, and beat on their shields, and some of them wept there.
So the {FOE}s gave way, and they left them the field, and the dust settled down on the bodies.
The battle was won. They went over the field, and they carried their own dead away from the dead of the {FOE}s.
They won it. They stripped off the bronze from the dead, and they heaped it, and gave the best part to the gods.
They drove back the {FOE}s till no one had breath to go after them, then they stood still, and leaned on their spears.
The {FOE}s were beaten. Their captains cried “Stand!” to them, “Stand!” but they would not stand, and they fled.
They had won. They lifted their hands to the gods, and then sat on the ground, for their legs would not hold them.
`),
  lost: L(`
The line had been broken. They ran, and the {FOE}s came behind them, and struck at their backs as they ran there.
It was lost. They came back in ones and in twos, and had thrown down their shields, and were bleeding, and silent.
The {FOE}s had taken the field, and they stripped the dead men who were lying there, shouting for joy.
They were beaten. They left their dead on the ground, and all night they could hear how the {FOE}s were singing.
They gave ground a step at a time, and they fought for each step, but the {FOE}s were too many, and broke them.
The battle was lost. Men sat in the dust where they were, and they covered their faces, and no one gave orders.
So it was lost. They had fought until spears were all broken, and swords had gone blunt, and they could not hold them.
They did not hold. When the front rank had fallen, the second one turned, and then all of the others ran with it.
They sent out a herald to ask for their dead, and the {FOE}s gave them leave, and they carried them home.
`),
  draw: L(`
Nobody won. Both armies drew back from the bodies between them, and leaned on their spears, out of breath.
Neither side broke. They fought until no one could lift up a shield, and then each of them carried its wounded away.
The ground was left to the dead. Both armies went back to their fires, and each of them said it had won.
The heralds went out with their staffs, and they parted the armies, and each side was given its dead.
`),
} as const;
export const COUNT = L(`
[single] {Ncap} had died by {his} hand, and their friends dragged the bodies away through the dust by the heels.
[single] {S} had killed {N}. {His} arms were all blood to the elbow, and {his} voice had gone hoarse from the shouting.
{Ncap} were dead. When the news reached their houses, the women would tear at their hair in the doorway.
They counted {N} dead, and they laid them in rows, with their faces uncovered, for people to name them.
[multi] {Ncap} of the {FOE}s had been killed at that place in the line, by the {L} who had held it in turn.
`);
export const GNOMES = L(`
The gods give a man his one day, and no prayer makes it longer.
Death comes to the brave and the coward, and comes to them once.
A man who has fallen hears nothing of victory after.
No one can outrun his own death, though he runs like the wind.
The young men die first, and their fathers are left there to bury them.
A shield may hold out for ten years, and then fail in one morning.
Great names have been won in the battle, and all of them paid for.
The gods may look on from the mountain; it’s men who must bleed.
A spear can be drawn from the wound, but the life will come after it.
An enemy too has a father at home, who is watching the road.
Strength is a loan from the gods, and they take it back quickly.
One cast of a spear may make orphans in towns far away.
Whoever has killed must remember that he can be killed.
`);

/** The song begun from the other side: the home of the man who will be killed. */
export const FAR_HOMES: readonly Ring[] = [
  R('net', `In {T}, on the day of that battle, the nets were hung up on the wall there that {VF} had made; and his brothers were waiting to fish with him.`, `In {VT} the nets were still there on the wall when the news had been brought to them. After that day the brothers of {V} put to sea with one oar less.`, ``),
  R('boat', `There was a ship on the shore out in {VT}, half built, and {VF} had shaped every rib of it, meaning to sail in it when he came back from the war.`, `In {VT} they broke up the ship, and they burned all the timbers for {V}, though they had no body to lay on them; and {VP} stood by the fire.`, ``),
  R('field', `There was a field above {VT} that {VF} had cleared from the forest. He dragged out the stones with his oxen, and walled it himself.`, `The field above {VT} went back to the thorn and the bracken, for {VP} was old, and he had not the strength for the plough.`, ``),
  R('horse', `In {T}, in the stable of {VP}, there stood a grey stallion that {VF} had broken himself, and would suffer no rider but him.`, `In {VT} they cut the grey stallion’s mane short for mourning, and led it with nobody riding, and {VP} walked after it, weeping.`, ``),
  R('door', `The house of {VP}, in {VT}, had its door standing open each evening, and the old man sat by it, and looked down the road for {VF}.`, `Men came up the road to the house out in {VT}, and {VP} stood up when he saw them. They had brought him the shield of {V}.`, ``),
  R('cup', `There was a cup of worked silver that {VP} had put by in {VT}, to give to {VF}, on the day that he came from the war.`, `In {VT} the old man filled up the cup of worked silver, and {VP} poured it all out on the ground, and he called to his son there.`, ``),
  R('hair', `In {T}, his mother had vowed that the hair of {VF} should be cut for the river, and thanks should be given, the day he came home.`, `In {VT} his mother went down to the river. She cut her own hair, and she gave it the water, and called out for {V}.`, ``),
  R('olives', `There were olives that {VF} had set, out in {VT}, the year he went off to the war, and the old man had watered them since for him.`, `The olives bore fruit out in {VT}. {VP} picked them alone, and nobody spoke to him there of his son.`, ``),
];

/** A quiet day. Scenes that ask nothing of the one walking through them. */
export const SCENES: Record<'camp' | 'city' | 'plain', readonly string[]> = {
  camp: L(`
A shipwright went by the black hulls, and he struck on the planks with his hammer, and marked where the timber was rotten.
The wounded lay out in a row on the sand by the tent of the healers, and men brought them water, and kept off the flies.
The captive women were grinding the barley, and sang at the stones in the speech of the towns that were burned.
Men sat in a ring by the tents, mending straps, and they spoke of their homes, and the names of their children.
A man had a lyre, and he sang of the heroes of Thebes, and the others left off what they did, and sat down there to listen.
An old man was heaping new earth on the mound of his son by the shore, and he poured out some oil and some honey.
Smoke was still rising in thin threads from the end of the beach, where they burned those who died of their wounds.
[walk] Two strong men were wrestling there, stripped, with the oil on their shoulders, and all of their company shouted.
[walk] A man had been singing of Heracles, how he sacked Troy in his day; and the old men who heard it were nodding, and wept as they listened.
[walk] A mother had come to the truce-line, and asked for her son from the heralds, and stood with her hands on the cart while they turned back the cloaks.
[walk] The horses were out on the clover, and rolled there, and nobody whipped them, and boys brought them water in helmets.
`),
  city: L(`
The smith had his fire going hot, and he beat out the dents in the helmets, and hung them in rows by the door there.
The women stood long at the well, for the water was low, and they spoke of the dead, and which houses were mourning.
King Priam went by with his herald, and old men stood up from their seats, and he spoke to each of them, naming their sons.
A woman was folding the clothes of her husband away in a chest, for he would not need them again.
Some children had climbed to the top of the wall, and were counting the ships on the shore, and they came to a thousand.
The women had woven a robe for Athene, and carried it up to her temple in silence, and laid it before her.
The bakers were mixing the flour with chaff. There were lines at the doors of them, waiting, and no one complained there.
An old man sat under the gate, with his spear from another war over his knees, and he looked at the plain.
The horses of Troy were led out to the trough, and their ribs could be seen, for the barley was short in the city.
`),
  plain: L(`
Grass had grown over the graves of the men who had died the first summer, and no one could tell whose they were.
Men had come out from both sides for the bodies, and passed one another with carts there, and none of them spoke.
A chariot lay with its wheels to the sky, and the pole of it broken, and grass had come up through the rail there.
The farms on the plain had been burned, and the roof-beams were black, and the vines had gone wild on the walls of them.
Crows walked about on the field, and flew up when a man came, and settled again on the place they had left.
Old spearheads lay green in the furrows, and helmets with holes in them. No one had come back to gather them.
`),
};

export const EPITAPHS = {
  dead: L(`
{NF}, of {HT}. {He} was killed in the tenth year of the war.
I was {NAME}, {HPs} {son}. If you go to {HT}, tell them where I am buried.
{NF}. They raised this mound for {him}, and {his} weapons are with {him}.
{NAME}, of {HT}, lies here. {He} stood {his} ground.
{NAME}, {son} of {HP}, from {HT}. {His} friends buried {him} here, and wept.
[kills3 single] {NF}, of {HT}. {He} killed {Nm}, and was killed.
[spared] {NF}. {He} spared {SPARED} of {SPAREDT}, and died the same day.
[saved] {NF}. {He} was killed here. {SAVED} is alive because of {him}.
[won] {NF}. {He} was killed on the day of the victory.
[lost] {NF}. {He} fell with the line, and did not run from it.
[hero] Here lies {NF}. Both armies knew {his} name.
[multi] {NF}, the last of the {L} who held this place.
[river] {NF}. {He} fell by the river, and the river took {his} blood.
[trojan city] {NF}, who died for {his} city, in sight of its walls.
[achaean far] {NF}, of {HT}, lies here in Troy, a long way from {his} people.
[nokill] {NF}, of {HT}. {He} went to the battle, and did not come back.
`),
  alive: L(`
[!walk] {NF}, of {HT}, is not buried here. {He} came back from the battle.
[!walk] No grave was dug for {NAME}, of {HT}. {He} lived.
[!walk] {NAME}, {HPs} {son}, fought on this ground, and walked from it living.
[!walk] {NF}. {He} is still in the line, and still fighting.
[won !walk] {NF}, of {HT}, who won here, and lived.
[lost !walk] {NF}, of {HT}. The battle was lost, and {he} came away with {his} life.
[hero !walk] {NF}. The spear that will kill {him} has not yet been thrown.
[kills3 single !walk] {NF}, of {HT}, who killed {Nm}, and came back.
[walk] {NF}, of {HT}, was here on a day without war.
[walk] {NF}. On this day nobody was killed.
[walk] Here {NF} put down {his} shield, and had one day of rest from the war.
[walk] {NAME}, of {HT}, had peace for one day, between battles.
[walk] {NAME}, {HPs} {son}, saw one day of peace under Troy.
`),
} as const;

/** Two lines for the foot of the jar; “/” parts them. */
export const COUPLETS = L(`
[dead] Heap up the earth over {NAME}, and set up a stone on the headland, / so men who sail by in the years still to come may know who lies under.
[dead !city] Cry out for {NAME}, women of {HT}, and put out the hearth-fire. / {He} went by the road to the war, and {he} will not come back by it.
[dead] This was the last day of {NAME}, {HPs} {son}, out of {HT}. / {He} fell in the war under Troy, and {his} people remember {him}.
[dead] They quenched all the embers with wine, and they gathered the bones of {NAME}, / and laid them in earth, and went back to the war in the morning.
[!walk !duelmode] So the day ended. The dust settled down on the shields and the bodies, / and over the field there was no other sound but the crows.
[!walk !duelmode] So they fought under the walls of high Troy in the tenth year of battle, / and many strong men lay face down in the dust on that day.
[won !walk !duelmode] So the {FOE}s were broken that day, and the victors gave thanks to the gods for it; / and there was a pyre for the dead, and it burned until sunrise.
[lost !walk !duelmode] So they were beaten that day, and they carried their dead from the battle, / and sharpened their spears in the night, for the war was not over.
[alive !walk] {NAME} came back from the battle, and slept, with {his} shield set beside {him}; / and when it was light {he} got up, and {he} put on {his} bronze.
[alive !walk] Not on that day did death come for {NAME}, {HPs} {son}. / The gods turned it from {him}, and gave {him} more days in the sunlight.
[multi] {FIRST} was first in that place, and the last to stand in it was {NAME}. / {Lcap} held the ground there, and none of them turned from the {FOE}s.
[multi dead] {Lcap} fighters lay in the place they had held, and their blood ran together; / and {NAME} was the last, and lay over the others.
[walk] So the day passed without killing, and night came down over the armies. / At sunrise the heralds would call, and the men would take up their shields.
[walk] That was one day among all of the days of the war with no blood in it. / Men thought of it after, when they were back in the battle.
[walk] Nobody died on that day, and the crows went hungry to roost. / The fires were banked, and the watchmen went up to their places.
[walk] They slept that night in their cloaks, with their armour beside them. / The truce was to last until dawn, and the dawn was not far off.
[walk] The dust lay still on the plain, and no foot had disturbed it. / By noon the next day there was blood on it, up to the ankle.
[spared !walk] {SPARED} went back to {SPAREDT} alive, and has told of it often: / how {NAME} stood over, with death in {his} hand, and held back.
[saved !walk] {SAVED} is living, and speaks by the fire in the evening of {NAME}, / who ran through the spears to a friend who was down, and stood over.
[nokill dead] {NAME} killed none of the {FOE}s, and no bronze was stripped by {his} hand there; / but {he} stood in the line when they came, and {he} did not give way.
[fire] The black ship burned to the keel, and the flames could be seen from the city. / The men who had sailed in her stood by the water, and wept.
[duel single] Two went out from the armies, and fought, and both armies were silent; / and {NAME} was the one who still stood there, when it was decided.
[hero dead] {NAME} is dead, and the pride of {his} people has gone to the dark with {him}. / Strong men will weep when they hear who was killed on that day.
[river !walk !duelmode] The river ran down with the shields and the helmets of dead men, / and all night the sea at its mouth rolled the bronze on the stones.
[dark !walk !duelmode] Night covered over the dead; and men went with torches among them, / and bent to each face, and called softly, and went to the next one.
[body_won !walk] They carried {BODY} back on their shields, with the {FOE}s close behind them; / they washed off the blood, and lamented, and lit the great pyre.
[dead lost] {NAME} lay on ground that the {FOE}s had taken, and all night they held it, / and no one could cross there to carry {him} home, or to cover {his} face.
[trojan !walk] So they fought on for the city, for Priam’s high walls, and their children, / and the smoke of its hearths still went up to the sky on that day.
[achaean !walk] So they fought on by the ships, and they thought of their own far-off country, / and wives who had looked at the sea for nine years from the shore.
`);

export const TITLES = L(`
[dead single] The Death of {NAME}
[dead single] The Last Day of {NAME}
[single] {NAME}, {Son} of {HP}
[single] {NAME} of {HT}
[single !walk] {NAME} in Battle
[single alive !walk] {NAME} Comes Back Alive
[single alive won !walk] The Victory of {NAME}
[spared] {NAME} Spares {SPARED}
[saved] {NAME} Saves {SAVED}
[behead] The Killing of {TOP}
[multi] The {Lcap} Who Held the Line
[multi] {FIRST} to {NAME}
[multi] They Took His Place
[multi dead] The Deaths of {FIRST} and {NAME}
[fire] The Burning of the Ship
[fire_out] The Ship Saved From the Fire
[duelmode] The Duel of {NAME} and {TOP}
[duel] The Single Combat
[nokill dead single] {NAME}, Killed at Troy
[last_stand single] The Last Stand of {NAME}
[walk] The Day of Peace
[walk] A Day Without War
[walk] {NAME} at Rest
[avenge] Vengeance for {PREV}
[body_won] The Fight for {BODY}
[body_lost] The Loss of {BODY}
[won !walk !duelmode] The {FOE}s Driven Back
[lost !walk !duelmode] The Breaking of the Line
[river !walk] The Battle by the River
[night !walk] The Battle in the Dark
[storm !walk] The Battle in the Storm
[dawn !walk] The Battle at Sunrise
[noon !walk] The Battle at Noon
[gold !walk] The Battle at Sunset
[named2 single] {NAME} Kills {TOP}
[gate] The Fight at the Gate
[wall] The Fight on the Wall
[funeral] The Funeral of {BODY}
[race] {NAME} Wins the Race
[mercy_repaid] The Mercy of {NAME}
[brothers] The Sons of {TWICE}
`);

/** Someone new comes into the song. */
export const VINTRO = L(`
[first] The first one to meet {him} was {VF}, {aVN}, out of {T}.|
[first] {VF} was the first one to meet {him}. {vE} came out of {T}.|
[last] {VF} was the last one to meet {him}. {VT} had sent {vm}.|
[last] Last of them all there came {VF}, {aVN}, out of {T}.|
[!v_hero] {VF} came forward to meet {him}, {aVN}, out of {T}.|
[!v_hero] {VF} stood out in front of the others. {vE} came out of {T}.|
[!v_hero] Then {VF} ran from the ranks there, {aVN} from {VT}, and shouted.|
[!v_hero] There was {aVN} in the front rank, {VF}, out of {T}.|
[!v_hero] {VF} was there, with {vs} shield up. {vE} came out of {T}.|
[!v_hero] {V} was the {vson} of {VP}, and came out of {T}.|
[!v_hero] Then {VF} came at {him}, {aVN}, out of {T}.|
[!v_hero] {VF} had fought hard, and the blood on {vs} arms was not {vs} own. {vE} came out of {T}.|
[!v_hero] {VF} called to the men who were near {vm} to stand. {vE} came out of {T}.|
[v_hero] {VF} came on through the press, and the men on both sides made room for {vm}.|
[v_hero] Then {VF} came against {him}, and bronze shone upon {vm} like fire.|
[v_hero] All of them knew it was {VF}. The ranks had drawn back there before {vm}.|
`);
/** When the next deed was done somewhere else. */
export const WHERE = L(`
The fighting had moved, and was {WH} now.~
By then they were fighting {WH}.~
The next of the fighting was {WH}.~
`);
export const CATALOGUE = {
  open: L(`
{S} killed
[seq] After that {S} killed
[seq] Then one after another {S} killed
[seq] Next in the crush {S} brought down
[!seq] Others as well died by {his} hand there:
[!seq] {S} had brought down, besides these,
[!seq] Tell me, O Muse, of the others who fell to {him}:
These were the next ones to die there:
Down in the dust there went also
Dead on the ground by the end there lay
`),
  close: L(`
One after another they fell, and the dust was their covering.
They lay on their faces, and blood spread out from beneath them.
Their armour rang as they fell, and their friends could not reach them.
So the ranks there grew thin, and the others drew back.
The ground there was slippery with blood, and men fell on the bodies.
Darkness came over their eyes, and the strength went out of them.
None of them went to his home again after that day.
The {FOE}s saw them die, and a groan went along the whole line.
`),
} as const;
/** A whole life in a sentence, for the long line of the fallen. */
export const ROLL = L(`
[kills who] {NF}, out of {HT}, killed {Nm}; and then {V} of {VT} killed {him}.
[nokill who] {NF}, out of {HX}, had just taken {his} place there when {V} of {VT} struck {him} down.
[nokill who] {NF}, of {HT}, never got in a blow. It was {VF} who struck first, and killed {him}.
[kills] {NF}, out of {HT}, brought down {Nm} before {he} was killed there.
[nokill nowho] {NF}, of {HT}, was killed in the crush, and none of them saw who had done it.
[bow] {NF}, of {HT}, was struck by an arrow {AT}, and dropped where {he} stood.
[who] {NF}, out of {HX}, went down, and it was {VF} who had struck {him} {AT}.
[nokill] {NF}, out of {HT}, held {his} shield up as long as {his} arm would bear it, and then {he} was killed.
[kills] {NF}, of {HT}, fought well, and killed {N}, and then was surrounded, and killed there.
[who] {NF}, {aHN}, was turning to call to the others, and {V} came and killed {him}.
[who] {NF}, from {HT}, ran forward to strike, and met {VF} there, and {V} was the quicker.
[who kills] {NF}, out of {HX}, had killed {Nm}, and {his} arm had grown heavy, and {V} cut {him} down.
[who nokill] {NF}, {aHN}, had scarcely stepped into the line there when {V}, out of {VT}, had killed {him}.
[who] {NF}, of {HT}, and {V}, of {VT}, ran at each other. {V} struck home, and {he} fell.
[who] {NF}, out of {HX}, went down on {his} knees with a wound {AT}, and {V} stood above {him}.
[who kills] {NF}, of {HT}, had already killed {N} when {V} came against {him}, and ended it.
[nowho] {NF}, out of {HX}, went in with the others, and none of them saw {him} alive again.
[nowho] {NF}, of {HT}, fell in the press, and the fighting went over {him}.
[vague] {NF}, out of {HX}, stood there, and was killed.
[vague] There too fell {NF}, out of {HX}.
[vague] {NF}, {aHN} from {HT}, was killed there.
`);
