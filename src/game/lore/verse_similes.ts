// Likenesses, and what people left at home.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

/** “acts [conditions]: text”. An act list says what the likeness may be used for. */
export const SIMILES = L(`
fall: As a pine on the mountain, that shipwrights have cut at with new-sharpened axes, groans, and leans out from the slope, and comes down with a crash in the valley: so {V} fell, and lay stretched.
fall: As an oak on a ridge, that has stood up to wind for a hundred winters, is struck by the lightning of Zeus, and comes down with its roots in the air: so {V} crashed to the ground.
fall: As a bull at the altar, when once the axe has gone through to the sinew, leaps forward, and drops, and the blood runs dark on the stones: so {V} plunged forward, and fell.
fall: As a tower gives way, when the stones at the foot of it loosen in winter, and all of it falls in a moment, with dust going up from the ruin: so {V} came down in {vs} armour.
fall: As a poplar that grew by the marsh, with smooth stem and with branches above it, is cut for a chariot rail, and lies on the bank there to season: so {V} lay by the roadway.
fall: As the barley bows down when the reapers go through it, and lies in the furrow, and in the next hour it is dry in the sun: so {V} lay, cut down.
fall: As a young olive tree, that a man has set in a sheltered place, and has watered, is torn from its trench by a storm in one night, and laid flat: so {V} lay uprooted.
fall: As a wild boar, that hunters have run through the thickets from dawn until evening, turns, and goes down in the end with the spears in his side: so {V} went down, fighting.
thrust: As a hawk from the cliff drops straight on a dove, and she swerves, and he strikes her, and feathers drift down through the air on the wind: so {S} dropped upon {V}.^
thrust: As a boar in the reeds, when the dogs are upon him, comes out with a rush, and rips upward, and white tusks are red to the root: so {S} went at {V}.^
thrust impale: As a smith drives a spike through the red iron, one stroke, and it comes through the under side, glowing: so {S} drove the {W} through {V}.
thrust shot: As the lightning comes down on one man in a field full of reapers, and those who are next to him look, and he lies: so suddenly {V} was killed.
thrust cut: As a lion, that hunger has driven all night in the wind and the rain, breaks into the fold, and the shepherds’ spears do not stop him: so {S} fell upon {V}.^
thrust cut: As a wolf in the mountains will single one sheep from the flock, and he pulls her down, tearing the throat, and the others run bleating: so {S} pulled down {V}.
cut: As woodcutters strike at an oak in the glen, and the axes are ringing, and chips fly, and far off the shepherds can hear it: so {S} hewed at {V}.
cut glory: As reapers begin at both ends of the field of a rich man, and drive through the wheat, and the swathes of it fall thick and fast: so men fell before {H}.^
cut glory: As a lion gets in among cattle that graze by the marsh with a boy for their herdsman, and breaks the neck first, and then drinks up the blood: so {S} was among them.^
cut blunt: As a boulder is torn from the cliff by the rain, and it bounds, and the forest is crashing beneath it, and nothing can stop it: so {S} came on {V}.^
blunt: As a smith at the anvil brings down the great hammer with both of his arms, and the bronze is beaten out flat, and the sparks leap: so {S} beat down {V}.
blunt shield: As a wave in a gale breaks over the side of a ship, and the timbers are stove in, and black water pours through the benches: so {S} broke upon {V}.
behead: As a man with a billhook goes down through his vineyard, and one stroke is all that it takes, and the ripe cluster drops from the stem: so the head of {V} dropped.
behead: As a gardener’s child with a stick strikes the head from a poppy in summer, and still for a moment the stalk of it stands: so the body of {V} stood.
behead sever: As a shipwright who shapes a new keel swings the adze, and the white wood is sheared from the timber, and falls by his foot: so the {W} sheared through {V}.
sever: As a bough on an ash is lopped off by a man who wants wood for a spear-shaft, and sap runs, and leaves on the ground go on stirring: so the {LIMB} of {V} fell.
sever: As a storm in the night tears a branch from the oak, and the white of the wood shows, and never again will it put out a leaf: so was {V}, with the {LIMB} gone.
impale: As a fisherman stands on a rock with his spear, and he strikes, and the great fish comes up on the prongs of it, thrashing, and drowns in the air: so {V} hung.
impale: As men set a stake in the earth for a fence against wild beasts, and lean on it, all of them, driving it deep: so {S} leaned upon {V}.
gut: As wine, when the skin has been slashed, rushes out on the floor of the storeroom, and no one can gather it up from the earth there again: so {Vs} life was poured out.
gut: As a deer that the hunters have hung from a branch is laid open, and steam comes off it, and dogs wait below for their portion: so {V} was laid open.
shot: As a hawk that has seen the wild pigeon goes slanting down out of the height, and she does not know till he strikes her: so the arrow found {V}.
shot throw: As hail out of Thrace beats down the green corn, and one hour takes all of the work of the season: so death from the air came to {V}.
throw: As a boulder goes out from a siege-wall, and men see it come, and they scatter, and one is too slow, and it crushes him: so the {W} came to {V}.
hands: As a lion lies down with his weight on a stag, with the throat in his jaws, and he waits till the kicking is over: so {S} lay upon {V}.
hands: As an eagle has hold of a snake, and it writhes, and it strikes at him under the feathers, and still he does not loose his claws from it: so {S} held {V}.
hands shield blunt: As two rams in the spring run together, and skull cracks on skull, and the hill gives it back, and then one of them drops: so {S} broke {V}.
execute: As a priest at the altar takes hold of the bull by the forelock, and draws back his head, and the bronze does its work, and it is over: so {S} killed {V}.
execute: As the lion who comes on a stag that the hunters have wounded makes quick end of him, and stands over the kill, looking round him: so {S} stood over {V}.
execute: As the farmer in autumn puts fire to the stubble, and watches it burn, and has no grief for it: so {S} looked upon {V}.
leap: As a panther, that crouched on a rock at the side of a hill-path, springs, and the ox is borne down with her teeth in his neck: so {S} sprang on {V}.^
leap: As an eagle stoops out of the cloud on a lamb, and the shepherd looks up, and already his shadow has covered it: so {S} came on {V}.^
leap glory: As fire in a drought leaps across from one crown of the pines to another, and men on the road see it pass above them: so {S} went over the shields.^
riposte: As a wave strikes a headland, and breaks, and all of the weight of it falls again back on the boats that ran in with it: so {Vs} own blow undid {vm}.
riposte: As a boar, when the hunter has cast and has missed him, comes in under the spear-arm, and opens the thigh with one toss of the head: so {S} answered {V}.
duel: As two lions fight on a mountain for one stag, both of them hungry, and both of them proud, and the rocks are all splashed with their blood: so {S} and {V} fought.~
duel: As two bulls on the slopes under Ida go at one another, and blood runs from both of their necks, and the herd stands in silence to see who will lead it: so the armies stood watching.~
duel: As two winds, the north and the south, in a glen of the mountain contend for the forest, and great trees are lashed on each other, and break: so those two came together.~
spared: As a lion, who has eaten, will walk through the herd in the evening, and yearlings stand trembling, and he goes by down to the river to drink: so {S} passed by {V}.
spared: As the hail, that has beaten down all of the vines on a hillside, will leave one row green at the end, and the farmer gives thanks for it: so {V} was left living.
saved: As a mountain ewe stands with her head down in front of the lamb that has fallen, and stamps at the wolf: so {S} stood over {V}.^
saved: As a helmsman leans out in a storm, and he catches the arm of a man who has gone overboard, and he hauls him back in with the water still on him: so {S} caught {V}.^
body_won: As a lioness stands with her cubs in the forest, when hunters have come on them, and she draws down her brows, and she will not go back: so {S} stood over {V}.^
body_won: As mules drag a beam for a ship down the rock-strewn path of the mountain, and strain at it, streaming with sweat, and they do not stop pulling: so they brought back {V}.^
body_lost: As dogs hang behind when a lion has taken the ox from the herdsmen, and bay at him, loud, but have no heart to go in and fight him: so they stood, and lost {V}.^
stand: As a headland stands out in the sea, and the storm-waves come at it from all sides, and burst on it, white, and it does not move from its place: so {S} stood.^
stand: As a boar in the hills, who has heard all the huntsmen come up, sets his back to a boulder, his bristles on end, and his eyes full of fire, and he waits: so {S} waited.^
stand glory: As an oak on the hill, with the roots of it deep in the mountain, stands up to the wind and the rain of all winter: so {S} stood.^
glory: As fire, when the wind is behind it, goes roaring up into the glens of a parched mountain-side, and the deep woods are burning: so {S} raged on the plain.^
glory: As a river in winter, that rain has made huge, bursts over the dykes that men built, and sweeps away orchards and walls: so {S} came through them.^
rout: As deer that have come to the end of their strength on the plain stand together, and tremble, and then break apart when the lion comes at them: so all of them ran.~
rout: As starlings go up in a cloud with a scream, when they see the hawk coming that brings them their death: so they fled with a cry.~
gate [!v_held]: As a flood in the hills, that has piled against logs in a narrow place, breaks them, and then the whole weight of it goes through at once: so they went through the gate.~
gate wall rout: As a dyke that has held out the sea for a lifetime is breached in one place, and the fields are all water by morning: so men poured in.~
wall: As a wave stands up over a ship, and it hangs, and the sailors look up at it: so stood the battle above them, and {S} withstood it.^
fire: As a mountain ablaze in the night can be seen by the sailors far out on the water, who cannot come in to the land for the wind: so that ship’s burning was seen.~
fire_out: As men of one village run out when the barn is on fire, and all of them, masters and slaves, pass the water, and shout to each other: so they fought for the ship.~
wounded: As a lion, when first he is grazed by the spear of a shepherd, is not stopped by it, but roused, and comes on again, stronger: so {S} was roused.^
fell: As a great oak goes down that has sheltered the flocks and the herdsmen from heat, and the light falls on ground that it had not touched in a hundred years: so {S} went down.^
fell: As a star from the height of the sky goes down into the sea, and the helmsman, who saw it, sees darkness: so {S} was put out.^
fell: As a lion at last is brought down by the many, with dogs at his throat, and with spears in him, still with his teeth in the nearest: so {S} died fighting.^
fell: As a stallion, the best of the chariot team, falls in the traces, and all of the harness is tangled, and dust rises over him: so {S} went down.^
pass: As a wave runs behind the wave that has broken, and lifts itself up in its place on the shingle: so {Q} came up after {H}.
pass: As one torch is lit from another before it goes out, and the fire is the same fire: so {Q} took the battle from {H}.
pass: As leaves that the wind has thrown down in the autumn are followed in spring by the new leaves: so {Q} stood up after {H}.
race: As a stallion, who has stood at the manger, breaks loose from his halter, and runs with his mane streaming back to the river he knows: so {S} was running.^
`);

/** What they left behind. Written about “{he}”; told of friend and enemy alike. */
export const HOMES = L(`
{He} had left a house half built in {HT}, with the timber stacked by it.
{His} {parent} was old, and had no other {son} to look after the fields.
[achaean child man !late] {He} had a child nine years old by that time, and had never once seen it.
{His} mother had wept on the threshold, and held {him}, the day that {he} left.
[far] {His} {parent} had walked with {him} down to the harbour, and could not speak.
{He} had bred horses. No one in {HT} had finer.
[achaean !late] {He} had planted an olive, the year that they sailed. It was tall now without {him}.
[far !late] Nine winters {he} had slept on the ground, and {he} dreamed about {HT}.
[city] {He} had eaten that morning at home, with {his} family round {him}.
[city] {He} could see, from the field, the roof of the house {he} was born in.
[single] {He} was to have been married that autumn. The gifts had been given.
[!amazon] {His} father was blind, and knew {him} by {his} step on the pathway.
[child man] {He} had two small daughters, and carried a lock of the hair of each of them.
{He} had tended {his} {parent}’s sheep in the hills above {HT}.
[child man] {He} had carved a small horse for {his} son on the night before leaving.
[young] {He} was nineteen, and had never been into a battle before then.
[young] {He} had just come to manhood. {His} mother had begged {him} to wait for a year.
{His} mother had woven the tunic {he} wore, with a border of purple.
[married] {His} wife had said, “Come back to me,” and had said nothing more to {him}.
[married man] {He} had left a young wife, and the bed that {he} made for her, there in {HT}.
{He} had quarrelled at home with {his} brother, and never had mended it.
{He} had been told by a seer {he} would die in the war, and came in spite of it.
[man] {He} was the last of three brothers. The others had died in the fighting.
{He} wore on {his} finger a ring that {his} {parent} had worn in {his} own wars.
[near child man] {His} son had just learned to say “father” the day that {he} left them.
{He} had come in the place of {his} brother, whose children were small still.
{He} had not asked to come. They drew lots from a helmet, and {his} was the lot drawn.
{His} {parent} had given {him} armour, and told {him} to bring no disgrace on it.
{He} had ploughed {his} own land out of rock on the hillside at {HT}.
{He} had promised {his} mother that {he} would come home from the war.
[far] In {HT} they asked every sailor who landed for news of {him}.
{He} had been rich, and had corn-land, and cattle, and vines on the hillside.
{He} had been poor, with one field, and had come to the war to win something.
{He} had learned how to use the bow, hunting the deer above {HT}.
[lycian] {He} had grown up in the high Lycian valleys, beside the swift Xanthus.
[thracian] {He} came from the snow and the horse-herds of Thrace, from a people of fighters.
[paphlagonian] {He} came from the land of wild mules, and had broken them, young, to the harness.
[carian] {He} came from the Carian coast, where the boys are all taught to be soldiers.
[cretan] {He} had been the best of the dancers at Cnossus when {he} was a young man.
[ithacan] {He} came from a small stony island, and thought there was no place to match it.
[myrmidon] {He} came from the plough-lands of Phthia, and mountains lay blue on the edge of them.
[arcadian] {He} came from the mountains, and never had seen any ocean till Aulis.
[amazon] {He} had ridden to war since {he} first could sit up on a horse’s back.
[amazon] {He} had come from the Thermodon river, and sworn to go home with a victory.
[ethiopian] {He} came from the ends of the earth, where the sun rises close to the people.
[ethiopian] {He} had marched for a year to reach Troy, from the banks of the Ocean.
[dardanian] {He} had pastured the flocks on the slopes under Ida since childhood.
[city] {He} had carried up stones for the wall as a child, with {his} {parent}.
[city man] {He} had been a baker. The people he fed were in sight on the ramparts.
[city child man] {His} daughter was there on the wall with the women, and looked for him.
[achaean !late man] {He} had sworn not to cut {his} hair till they burned down the city.
[boeotian] {He} came from Boeotia’s rich fields, by the lake and the reed-beds.
[phrygian] {He} came from the vineyards of Phrygia, down by the banks of Sangarius.
[pylian] {He} had come out of sandy Pylos with Nestor, and trusted the old man.
[salaminian] {He} had watched, from the ship, as the island of Salamis went under.
[athenian] {He} came from the thin soil of Athens, and prayed every day to Athena.
[near] {He} had buried a brother that spring, in the earth by the river.
[near married man] {His} wife had sat up through the night there to sharpen {his} spearhead.
[near !city] {His} village was half of a morning’s walk off. They had burned it already.
{He} had a sister in {HT}, who prayed for {him} each day at the altar.
{He} had taken no part in the quarrel of kings, and was called to the fighting.
`);

/** For the long lists: a phrase to hang on a name. */
export const TAGS = L(`
with a scar on {his} forehead
the elder of two
a breaker of horses
who fought at the front
who had never known fear
the last of that house
a ropemaker’s child
who was grey at the temples
who was dragged from {his} chariot
who had turned to look back
who called out for water
the swiftest of runners
a hunter of boar
who had three sisters
who was loved by {his} comrades
who had come to win glory
whom nobody buried
who fell on {his} shield
who went down without speaking
a worker in bronze
a shepherd in peace-time
who held out {his} hands
who had just joined the battle
who was wounded already
a rich man’s child
who stood by {his} brother
a famous spear-fighter
who was dead when {he} hit ground
who had prayed to Apollo
who cried for {his} mother
who had promised to come home
who ran, and was caught there
whose shield had been broken
who died where {he} stood
who had dreamed of {his} death
who was first at the wall
[achaean] who came with the first ships
[young] who was not yet twenty
[married] who was married that summer
`);
