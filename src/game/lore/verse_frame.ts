// The frame of a song: how it begins, what light it stands in, how it closes, and what goes on the jar.
// Marks as in verse_kills.ts. {NF} {NAME} {HT} {HX} the man we follow: with father, bare, town, town with its note; {P} the place; {L} how many lives.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

export const INVOCATIONS = L(`
[!hero single !walk] Leave the kings to themselves for one evening, Muse, and their quarrels. Sing me {NF}, out of {HT}, whom nobody sings of.
[!walk !hero] Of all that was done under Troy you have heard the parts with the gods in. This is a smaller song, and the people in it paid full price.
[single !walk !hero] What does a name weigh? {NAME}. You have lifted it. That is how little. Carry it with you this evening; it has come a long way, and has nobody.
[single !walk named2] Tell it in order, daughter of Memory: who was the first man {NAME} met there, and who was the last, and what sort of a light there was over it.
[single !walk !hero] Somebody asked at the fire who had stood on the left there, {P}; and nobody answered, and so I will. It was {NF}.
[single !walk !hero dead] I had this from the man who stood next to {him}. He told it just once, looking down at his hands, and got up to see to the fire.
[single !walk !hero alive] {NAME} never spoke of it. This I had from the man who stood next to {him}, who told it just once, looking down at his hands.
Wine on the ground first, a little, for those who are under it. Quiet. Now. It was {P}; and these are the people who were there.
[!walk] Do not ask me if the war was a just one. Wiser have answered. Ask who was in it. I have a few of them here, by their names.
[multi] {Lcap} people, one place in the line. It is all that they had in common, a space that a shield fills. This is the song of the space.
[!hero single dead] Goddess, it isn’t the anger this time, and not the long road home. Sing me one day, and a {man} who was in it, and not at the end of it.
[!hero single alive !walk] Goddess, it isn’t the anger this time, and not the long road home. Sing me a {man} who went down to the fighting, and came up again.
[single] The jar that this goes on is round, so the story has no place to stop at. Put in your finger here, anywhere. Here. It was {NF}.
[trojan !walk] They will be telling it one way, down there on the beach, with the meat on. This is the way that we tell it in here, with the gate shut.
[achaean !walk] Up on the wall they will tell it another way, over their dead men. This is how it was told on the beach, with the wind getting up.
[hero single] You know the name already. Children play at being {NAME}. This is a day that the children leave out; as it happened; in order.
[hero single !walk] Sing {hadj} {NAME}, {HPs} {son}; but sing it no louder than life is. Nobody stands any taller than noon lets his shadow.
[hero single] Everyone knows how it started, and everyone knows how it finishes. {NF}: sing me the middle; the dust, and the breath, and the hands.
[walk] Nobody dies in this song. I will say it at once, so that you can breathe easy. There was a day in the war when there wasn’t a war, and I saw it.
[walk] Sing, if you like, of the days in between, which are most of them: lentils, and straps to be mended, and dogs, and the light on the water.
[walk] You will be wanting the spears. There were spears; they were leaned on a wall, and had washing on. This is the song of that afternoon.
[nokill !walk !hero single] This is not long, for there isn’t a great deal to tell. But you asked me. It’s {NF}, who was in the war, for a little.
[!walk] Let the lyre be, for a moment. This part is better when spoken. Nobody ought to be able to dance to it. It was {P}.
[multi] Give me them one at a time, Muse, as you’d hand people over a river: {FIRST} first; and then after {FIRST}, {SECOND}; and mind how you go.
[multi dead] First there was {FIRST}. When you have heard who was last, you’ll have heard all of it. Everyone wants to know who was the last.
[lost single !walk !hero] Winners have singers enough. I have noticed they bring their own singers. This is for {NF}, on the side that it went against.
[won !walk !hero] After they won it, they sang about winning. It’s later now. Listen. This is what winning was made of, that time, {P}.
[dead single !hero !walk] There is a mound by the road you came up by, with thistles on, nameless. I know whose it is. Sit down. It belongs to {NF}.
[kills3 single !walk named2] {NF} killed {Nm} that day; and I went about asking who each of them was. These are the ones that I found out the names of.
[duelmode !walk] Everyone tells you of armies. An army is two men, or nothing. Here are the two of them. Watch how they put down their feet.
[multi] What do you call it, a thing that is made out of people, and goes on when they have stopped? Here is a verse of it. It was {P}.
You that come up from the beach with your questions: there’s room here. Sit over. Somebody pour for him. This was the tenth year. It was {P}.
`);

/** A picture that opens the song, and comes back changed. */
export interface Ring { id: string; open: string; dead: string; live: string }
const R = (id: string, open: string, dead: string, live: string): Ring => ({ id, open, dead, live });
export const RINGS: readonly Ring[] = [
  R('water', `A boy was going along the line with a skin full of water, and each of them drank, and each of them said the same thing to him, jokingly.`, `The boy came along in the end again, with the skin full of water, and went down the whole of the line with it, and had some left over.`, `The boy came along in the end again. {S} drank, and then held it, and handed it on, and they passed it from one to the next, and there was some left over.`),
  R('dew', `[dawn] There was dew on the ground. Each man going down left a dark track in it, hundreds of tracks, side by side, all going down to the same place.`, `The sun had the dew up by noon, and the tracks with it. All of them, all of them, had been pointing the one way.`, `The sun had the dew up by noon, and the tracks with it. {S} came back over dry ground, and left nothing behind {him} to read.`),
  R('cicadas', `[sunny !dawn !walk] The heat had a sound, and the sound was cicadas. When all of the shouting began they stopped, every one. They are sensible creatures.`, `And when it was quiet, one of them tried out its note, and another; and then the whole hill was at it, as if somebody had only coughed.`, `And when it was quiet one of them tried out its note, and then all of them. {S} sat and listened to that, with {his} back to a wall, till {he} slept.`),
  R('rain', `[storm] It rained on both armies at once, out of one cloud, with no sort of favour. Men turned up their faces, and some of them opened their mouths.`, `When the rain stopped, every helmet left lying was full to the brim of it, each with a small round sky; and a bird came, and drank out of one.`, `When the rain stopped, every helmet left lying was full to the brim of it. {S} drank out of one that had nobody’s name in, and handed it on.`),
  R('count', `[!hero !walk] The captain had counted them, touching each one on the shoulder, the way that you count sheep through a gap, with his lips moving slightly.`, `That night he counted again. He went down the file with his hand out, and came to the place; and his hand stayed there a moment, on nothing.`, `That night he counted again; and his hand came down onto a shoulder, and that was {H}; and he said the number out louder than the others.`),
  R('bowl', `[!walk] Somebody had the pot on, and was setting the bowls round it, each in its place, by the feel of it, talking of something or other.`, `And that night somebody set out the bowls, and had set them all out before anyone noticed. And nobody said it. They turned the one over.`, `And that night the bowl was still there, in its place, with a cloth on it. {S} ate all of it, standing, and wept, and had some more of it.`),
  R('loaf', `[single !hero !walk] {H} had left half of a loaf on a stone, with a leaf put on top of it, meaning to come back. You think of such things. It was barley, and yesterday’s.`, `The half of the loaf was still there on its stone, with the leaf on. The ants had just got to the edge of it. Nobody liked to disturb them.`, `The half of the loaf was still there on its stone, with the leaf on. {S} ate it. {He} said it was good. It was barley, and yesterday’s.`),
  R('goats', `[dawn single !hero] In {HT} it was the hour when the goats are let up to the hill, and somebody stands at the gap with a stick, saying numbers.`, `In {HT} it was getting toward the time when the goats are brought down again; and somebody counted, and none of them missing, and put up the hurdle.`, `In {HT} they were bringing the goats down. And somebody counted, and stopped for a moment, not knowing the reason, and put up the hurdle.`),
  R('bones', `[single !hero !walk] They broke off a game for it. {H} had the knucklebones next, and was winning. They left them just so in the sand, with a shield on, for fairness.`, `The game was still there, with the shield on. The next throw was {NAME}’s. They looked at it, night after night, till the wind got it finished.`, `The game was still there, with the shield on. “It’s your throw,” they told {him}. {S} threw, and lost everything: two belts and a whetstone; and could not stop laughing.`),
  R('cloak', `[single !hero !walk cool] It was cold at the start, and {S} gave {his} cloak to the man at {his} shoulder, who hadn’t one. “Only a loan,” {he} said. “Mind, I’ll be wanting it.”`, `The man with the cloak has it still. He has asked in two camps who to give it to. He’s had it mended since then, and was careful to match the colour.`, `“Here,” said the man with the cloak. “No, you keep it a while,” answered {H}. They argued about it till neither was cold any longer.`),
  R('women', `[trojan !walk !night] The women were up on the wall, as they are, calling names down to cousins, and each of them watching one man, and each of them talking of others.`, `The women went in, one by one, with the light. There was one who stayed longer. Somebody put down a lamp by her feet, and did not say anything.`, `The women went in, one by one, with the light. There was one who ran down all the steps, and stopped at the last one, and walked, and said, “Well. So you’re late.”`),
  R('hinge', `[trojan !walk] The gate has one cry on its hinge, and it gave it, and let them go down through. A dog got out with them, and someone went back with the dog.`, `The gate has one cry, and it gave it again, letting fewer come in by it. They put up the bar. Then someone said, “Wait,” and they listened a little.`, `The gate has one cry, and it gave it again, and let {H} come in by it. {S} put a hand on the post, as you’d touch at a cow, to get by her.`),
  R('gulls', `[achaean !night] The gulls were at work on the tide-line, each with its own small opinion, and got up, and swore, and came down again, when the men passed them.`, `The gulls were at work in the evening, but not on the tide-line. They got up, and swore, and came down again. Somebody threw a stone at them.`, `The gulls were at work on the tide-line. {S} walked through the middle; and they would not get up for {him}; and {he} was obliged to them for it.`),
  R('hammer', `[!walk !dark] You could hear how a hammer was going, somewhere behind them, closing up rivets; it stopped, and went on, like a man with a question.`, `And after the dark came, the hammer went on. It was taking the dents out. You do it from inside; you hold up the breastplate, empty, and tap it.`, `And after the dark came the hammer went on, taking dents out. {S} gave in {his} own, and was asked, “Did it hurt?” and considered, and said, “Which one?”`),
  R('jar', `[trojan !night] That day, in the street of the potters, a man had a jar on the wheel there, and wetted his hands, and leaned in, and the jar began standing up for him.`, `The jar was a good one. It’s dry now, and fired, and has somebody on it, small, and quite black, with an arm up, for ever about to, for ever.`, `The jar was a good one. He painted it later, with {H} on the side of it. {S} said the nose wasn’t {his}, and it wasn’t. The arm was, exactly.`),
  R('border', `[single !hero !woman] In {HT} that same day, a woman had counted the threads for a border, and lost count, for no reason at all, and had had to begin again.`, `In {HT} she had got to the end of the border. She held it out from her. It was for a man of that height, and that breadth. It had come out quite perfect.`, `In {HT} she had got to the end of it, after all; and she held it out from her, and said it would do for him, if he had not got any thinner.`),
  R('dogs', `[achaean !walk] The camp-dogs knew it for a bad day, and lay with their chins on their paws there, and wouldn’t get up, though the cook had a bone, and was calling.`, `The dogs came out after dark, and went down through the tents, to the doorways that each of them had as its own. There was one that lay down by an empty one.`, `The dogs came out after dark. There was one that had waited, and smelled {him}, all of {him}, sandals and knees, very thoroughly, twice, and was satisfied.`),
  R('shadows_east', `[trojan dawn !walk] The sun was just up at their backs, and their shadows went down to it well before them, enormous and thin, and arrived there, and waited.`, `By evening the shadows had all gone round to the east again, home to the wall; and some of them got there that had no one with them.`, `By evening the shadows had turned, and went home up the hill well before them. {Hhs} was up at the gate while {S} was still down in the thistles.`),
  R('shadows_west', `[achaean dawn !walk] The sun was just up, in their eyes, and their shadows hung back from the business, long, on the sand, with their heads still among the ships’ timbers.`, `By evening the shadows had turned, and lay over the field to the city, some with a man at the one end, and some of them starting from nothing.`, `By evening the sun was in front, going down to the sea, and it dazzled. {S} walked at it, holding a hand up, until {he} heard water.`),
  R('fires', `[dark !walk] They lit all the fires that they had, and then lit some for nobody, so that whoever was counting would count up more men than there were.`, `The fires burned down. There were some of them lit, as I told you, for nobody. One of them, now, was for {NAME}; and it looked like the others.`, `The fires burned down. {S} came, and sat down by the first that {he} came to; and nobody asked; and they moved up; and that was the whole of the welcome.`),
  R('star', `[dark] The star that the shepherds go home by was up, over Ida, and steady, with no more to do with them all than it has with a sheepfold.`, `The star that the shepherds go home by was just where it had been. It went home, in a while. It had not been consulted.`, `The star that the shepherds go home by was up there. {S} looked at it, reckoned how many more nights, and got lost in it, somewhere past ninety.`),
  R('river', `[river] The river came down out of Ida that day with its mind on the sea, as it always is, talking to stones, and polite to the willows.`, `The river ran red, as they say; it was brown, to be honest, till midnight. By morning the stones were all clean, and it talked to them just as politely.`, `The river ran red, as they say; it was brown, to be honest. {S} knelt down upstream of it, drinking; and went on a long time then, washing clean hands.`),
  R('barley', `[plain] There’s a strip on the plain where a man had once tried to grow barley. It still comes up there by itself, every year, among everyone’s feet.`, `The barley comes thicker this year, in one place. The man who had sown it is dead too, I think. It is excellent barley. Nobody cuts it.`, `It came up again the next year; and {S}, who was passing it, stopped there, and pulled off one ear of it, rubbed it, and blew off the chaff, and said nothing.`),
  R('strap', `[single !walk] {S} had the strap of one sandal to tie, and {he} tied it, and tied it again; for {he} didn’t intend to be killed for the sake of a sandal.`, `The strap held. They noticed it, laying {him} straight: how {he}’d tied it, and tied it again. It would not come undone. They had to cut through it.`, `The strap held. {S} sat on a stone, and {his} fingers were stupid; and someone knelt down there, and undid it for {him}, as you do for a child.`),
  R('wind', `The wind was from off the strait, steady, the way it is most days, and carried the smell of the one army’s bread to the other army.`, `At night the same wind brought crying across; and both armies heard it; and neither could tell, with the wind as it was, whose it was, or who for.`, `At night the same wind brought crying across. {S} lay there and listened. You can’t tell, from that far away, what side anyone’s crying is on.`),
  R('cranes', `[!dark !storm] Cranes had gone over, quite early, so high that you heard them and looked for them, going wherever they go to; and no part of it theirs.`, `The cranes would be down by now, somewhere, on one leg, in water, and sleeping. They’d seen it, if cranes look: a crowd on a plain, and some of it lying.`, `There was one crane came late, by itself, calling. {S} stood and watched it, {his} neck bent back, till it was small; and {he} found {he}’d been holding {his} breath for it.`),
  R('joke', `[single !hero !walk] There was a joke going round. It was something about an old king and a bucket. It had got to the third man along when they heard the horn.`, `The joke, I believe, was about an old king and a bucket. {NAME} had been just going to hear how it ended. I’ve never been told it.`, `That night they got to the end of the joke. It was not a good ending. {S} laughed until somebody hit {him} on the back; and then somebody had to sit with {him}.`),
  R('priest', `[!walk] The priest had looked into the sheep, and said, “Good.” He had paused, though, before it, no longer than that; and the man who was holding the bowl had looked up.`, `The priest said that yes, he had seen it. He’d thought it was only a shadow. They did not reproach him. He went a long way off, and washed all his knives.`, `The priest said that yes, he had seen it; and gone on, and said “Good” regardless. “For whom was it, then?” asked {H}. And the old man looked over his shoulder.`),
  R('honey', `[single !walk] There was honey, one comb, that a man had from home, and had kept. He divided it, that day, for no reason, with a thumbnail, as near as he could into equal parts.`, `Someone had saved {him} {his} piece of the honey. They looked at it. Nobody would. In the end it was put on the fire, and it went up quite suddenly, sweetly.`, `Someone had saved {him} {his} piece of the honey. {S} ate it. For days {he} kept finding the sweetness again on {his} thumb, through the leather and bronze.`),
  R('sea', `The sea was going over its pebbles, picking up each one of them, looking, and putting it back; it’s been looking for something since there was a beach there.`, `The sea was still turning its pebbles up. They say that it’s mortal men’s names that it says there, and it cannot get past the beginnings.`, `The sea was still turning its pebbles up. {S} went down and took one, and looked, and put it back where it had been, or as near as {he} could to it.`),
];

export const WHO = L(`
{NF} was from {HX}. {He} was neither the best nor the worst that had come out of {HT}, and knew it, and slept well.
{NF} had come there from {HX}, with {aHW}, and {his} {parent}’s opinion of wars, which was short.
There was one out of {HX}, {NF}, who fought with {aHW}, and sang flat, and was liked.
{HP} of {HT} had a {son}, and they gave {him} the name of {NAME}. It is all that is known of the start of it. Somebody gave {him} {aHW}.
{NF} carried {aHW}. The grip had been worn by {his} own hand to {his} own hand’s shape, and never would sit right for anyone after.
{NF}: say it as they would have called it in {HT}, with the weight on the front, down a hill, with the supper on.
No one had ever looked at {NF} and thought of a hero. {He} came out of {HX}. {He} had big ears.
{NF} was from {HT}. There were others more handsome, but none that the mules there were gladder to see in the morning.
This was {NF}, {aHN}, and {he} came out of {HX}; and {he}’d told them {he} would not be long.
They have a word in {HT} for the quiet that comes after shearing. It was one of the few things that {NF} had brought there.
[achaean !late] {NF} had {aHW}, two good knees, and a cough. {He} had been nine winters under a boat there.
[near trojan] {NF} was a small child when first the sails came. {He} had asked could {he} go down and see them.
[city] {NF} lived in the city there, close by the wall. {He} went out to the war as you go to the well, and was most days back for {his} supper.
[far trojan] {NF} had come out of {HX}. It wasn’t {his} city. Somebody’s cousin had promised somebody’s uncle; and here {he} was, standing.
[achaean !late] {NF} had come in the ships, out of {HX}. The oar had been harder than anything since, {he} used to say, seeing what hurt now.
[achaean !late !woman] There were nine notches cut in the post by his blanket. {NF}, of {HT}, was saving a place for the tenth, and had sharpened the knife for it.
You would have passed {him}, {NAME}, {HPs} {son}, in the street of whatever town you live in, and {he} would have stood aside for you, nodding.
{HP} had wanted a carpenter. {NF} went with {aHW} instead, as the young will; and kept in {his} belt, all the same, the good chisel.
{NAME} was the {son} of {HP}; and so back, each with a hand on the next, to somebody there with an ox, on a hillside in {HT}.
If you had asked {NF} what {he} was fighting for, {he} would have thought of it, honestly, scratching; and asked if you’d brought any cheese with you.
[achaean] {NF} had {his} {parent}’s broad hands, and {his} {parent}’s dislike of the water, and had crossed the whole of it. {He} came out of {HX}.
{NF}, who came out of {HX}, was known for one thing in the army, which was that {he} always gave back what {he} borrowed.
{NF}, of {HT}, had been asked to stand just where {he} stood, and had said that {he} would; and it was not more complicated.
{NF} was the one from {HT}. In {HT}, among all of the others, {he} had been the one with the squint, or the one who fell into the cistern.
`);
export const WHO_HERO = L(`
It was {hadj} {NAME}, {HPs} {son}, {hepi}. {home}
{hadjcap} {NAME} was there, {HPs} {son}, {hepi}. {home}
Everyone knew where {NAME} was by the noise, or the quiet. {home}
{NF}, {hepi}, did up {his} own straps, as {he} always did. {home}
`);
/** For the song that is spoken to the dead. */
export const WHO_YOU = L(`
You were {HPs} {son}, {NAME}, and you came out of {HX}. I’ll tell you your day, since you’re no longer able to tell it.
{NAME}, {HPs} {son}: somebody has to say “you” to the dead, or they only get talked about. You were from {HT}.
They called you {NAME}. You answered to worse. You had come out of {HX}, with {aHW}, and told them you would not be long.
What shall I tell you, {NAME}? That they know, in {HT}? They don’t know yet. You are still coming up the road there. You were {HPs} {son}.
I never met you. I know that your {parent} was {HP}, and that you were from {HX}, and carried {aHW}, {NAME}; and I know about one day.
Listen, {NAME}. You will not mind it now. You were nobody special. You came out of {HX}, and were {HPs}, and most people liked you.
{NAME}, I’m told that the dead have a thirst, and that hearing their names is like water. So: {NAME}. {HPs} {son}. {NAME}, of {HT}.
`);

export const HOURS: Record<string, readonly string[]> = {
  dawn: L(`Dawn had come over the mountain, with red on her fingers, like somebody’s daughter home from the dye-vats.
It was dawn, or the grey thing that stands at the door before dawn does.
The light was just getting a hand on the tops of the towers, one at a time, like a man coming over a wall there.
It was early. The bronze was still cold enough then to be holding the dew.
First light: it’s the colour a knife is; and then, very slowly, the colour of people.`),
  morning: L(`It was morning, and wide, and the larks were all up, and as loud as if nothing was wanted of anyone.
The sun had got over the shoulder of Ida, and everything had its own edge.
It was morning: at home it’s the hour that the yoke goes on, and the first furrow opens.
The morning was blue, the whole height of it. You would have hung out your washing.`),
  noon: L(`It was noon, and the heat lay down on the plain like a dog that has chosen its doorway.
The sun was straight up, and nobody had any shadow to speak of.
It was noon, when the goats stand with noses together, and stones tick.
At noon the whole sky is one shield, and you fight on the under-side of it.`),
  gold: L(`It was late, it was honey: the sort of a light that forgives anyone’s face.
The sun had come down to the level of eyes, and looked along everything, kindly.
It was the hour when the oxen are loosed, and the light comes in under things.
The light had gone long; and it lay down in gold on the backs of the living, and others.`),
  dusk: L(`It was dusk, and the bronze had stopped shining, and only the faces were left, and not all of them.
The sun was gone under the sea, and the sky had not yet been told of it.
It was the hour when you can’t tell a friend from a gatepost.
The light was going, the way that a guest does, with long conversations in doorways.`),
  night: L(`It was night, with no moon, and you knew who was near by the smell of his leather.
Night was on everything, ships, and the hill, and the road in between, like one blanket.
The moon had come up, late and lopsided, to look for whatever it looks for.
It was dark; and the dark, as it does, had got larger than what there was in it.`),
  storm: L(`The wind had gone round, and the whole of the west was the colour a bruise is, and coming.
Zeus had been moving his furniture over their heads for some time then.
It was rain, of the kind that has weight; and the plain had begun to come up round their ankles.
There was thunder about; and each time that it spoke all the horses took one step.`),
};
export const PLACES_IN: Record<string, readonly string[]> = {
  river: L(`{P} the bank is all holes where the cattle come down, and it’s stony, and men fall.
The water comes up to the thigh there, {P}, and it pulls like a child at your cloak.
It was {P}, where in peace you would water your ox, and say something or other to strangers.`),
  ships: L(`It was {P}, with the hulls going up on each side of them, black, like the walls of an alley.
{P} the sand’s deep; it is like those bad dreams where you run and you don’t get there.
It was {P}. Behind them the sea, with its one long remark, and in front of them everything else.`),
  wall: L(`It was {P}, where the stones have been fitted so close that you can’t get a knife in.
{P} the wall leans a little away from you, just like a man who’s not listening.
It was {P}; and the wall was the work of two gods, who were cheated, and never forgot it.`),
  city: L(`It was {P}, in streets that were made for one mule and some talking.
{P} the doorsteps are hollow with use. You could tell whose each was by the wear of it.
It was {P}. There were jars in the doorways, and figs on a roof, put out drying.`),
  plain: L(`It was {P}, where the thistles are high as your belt, and have had the place all to themselves.
{P} the ground had been fought for so often that nobody living could tell you what grew there.
It was {P}. It’s a field. You could walk it in less than the time that it takes me to tell this.
{P} there was dust; there is always the dust; it was white on the living as well.`),
  shrine: L(`It was {P}, with the god looking over their heads, as gods do, at something much nearer the sky.
It was {P}, where you’d leave a few figs and go backwards three steps before turning.`),
  other: L(`It was {P}. There was nothing about it to say that it would be remembered.
It was {P}, as good as another place. Grass. A few stones. And the usual birds.`),
};
export const ARMING = L(`
{S} had lain awake making a list of the things {he} would do, and was yawning.
The bronze was as cold as a well when {he} put it on; then it was warm as {he} was, and you forget it.
{S} spat on the bronze, and wiped it, and looked at {his} face in it, briefly. It was the one {he}’d been expecting.
{S} got into {his} gear, saying nothing, and each of the straps had its say.
{S} shut {his} eyes, and went over the names of the hills around {HT}, from the left to the right; and then opened them.
Somebody tightened the strap at {his} back, and then hit it twice with a palm, as you do with a horse; and that was the blessing.
{S} had a stone in one sandal, and left it; it gave {him} a thing to be angry at.
`);

export const OUTCOME = {
  won: L(`
So it was won. There was shouting; and then there was less of it; then each man went looking.
They had it, the ground they had come for. It looked much as it had when they hadn’t.
And the other side broke, and went back where they’d come from, and left there whatever was heavy.
That was a victory. You can tell by the noise, and by nobody wanting to sit by himself after.
It was won. They were too tired to know it. A man started singing, and stopped, and looked round for the rest of it.
They counted the living, and said it was good; and they counted the others, and said it was won.
They won it. It is a word like “bread”; you say it with nothing else in your mouth.
That was the day; and they had it. The first thing that each of them did was sit down on it.
They won. There was wine. Somebody asked where somebody was; and then others were asking.
They held it. It isn’t the same thing as winning, somebody said; and they told him to stop it.
So the {FOE}s had to give up that ground; and they gave it, a bit at a time, like a man paying back money.
`),
  lost: L(`
It was not enough. I should like to say otherwise. Everything that they had wasn’t enough, and they gave it.
And the line went. It went at the edges, the way that a cloth does, and after that all at once.
They lost it. The ground was now somebody else’s to stand on, and be cold on.
It was lost. They came home by ones, and by twos, with their shields on their backs, and not talking.
The field was the {FOE}s’. It’s just as much use to them now as it was to whoever had had it before them.
They were beaten. The {FOE}s sang. It’s a good tune; you could hear men in both camps tapping a foot to it.
It went against them. The ones who had cooked for a hundred had food over, that night, for sixty.
They lost it; and walked, and the walking was worse than the losing: the ground was so ordinary, going home over it.
So it was lost. There are ways of explaining it. All of them start with a man not being where he ought to.
They did not win. Someone said that they’d nearly; and nobody answered; and “nearly” went round once, and lay down.
`),
  draw: L(`
Nobody won it. They stopped, as two drunkards will stop who’ve been holding each other up.
What it decided was nothing. Both armies were there again after it, and each of them fewer.
Both of them said it was theirs. There was nobody there who could judge but the crows, who weren’t taking sides.
And it stopped, as hail does; and people looked up, with their arms still over their heads.
`),
} as const;
export const COUNT = L(`
[single] {Ncap} went down by {his} hand, from the first to the last of it. {He} didn’t count. It was others who counted.
If you want numbers, it’s {N}. It is not a large number, until you have said it in faces.
That made {N}. If they’d all sat to supper together, somebody would have run out of bread for them.
{Ncap} is what they made it, who walk round after, and turn people over, and count.
[multi] {Ncap} had gone down to that place in the line, in the end, whoever was in it.
[multi] They’d killed {Nm} between them. None of them ever would know what it came to.
`);
export const GNOMES = L(`
A name is a small thing to carry, and takes the whole tongue.
Bronze does not know whose it is. It’s the hand that remembers.
[!dark] There’s always a day that looks just like the others.
Men who have both killed and buried will tell you which one is the heavier.
The brave and the frightened lie down to one size.
The war was like weather: you asked after it, and you took in the washing.
It is quickly said. It was quickly done. It’s the rest that is long.
What anyone is takes a year of a woman’s life only to start it.
No one comes home with the face he went out in, not even the ones who come home.
The dead are good listeners. That’s what makes them so hard to talk to.
The gods had a very good view of it.
Grass is the first to forgive, and it does it without being asked to.
You can’t see a wind, but you see which way everyone’s leaning.
There isn’t a word for the time between lifting an arm and its landing.
Somebody bore every one of them; think of it; each with a cord to be cut.
It takes a whole village to bring up a man, and one other to stop him.
Nobody there was the hero of anyone else’s day.
Courage is mostly not wanting to be the one who’s first seen going.
If you take away all of the shouting, a battle is carpentry.
An enemy’s only a man you have not had the time to be bored by.
`);

/** The song begun from the other side: the home of the man who will be killed. */
export const FAR_HOMES: readonly Ring[] = [
  R('net', `In {T}, there’s a net on a peg by a door, with a hole in it. {VF} was going to mend it, they told you, when he should come back from the war.`, `The net is still there on its peg in {VT}, with the hole in it. They have got used to it now. So have the fish there.`, ``),
  R('boat', `A boat was half built, in {VT}, on blocks, in the grass there. {VF} had shaped every rib for it, sighting along them, one eye shut, the winter before.`, `In {VT} the boat is still up on its blocks, and the grass has gone through it. Children play in it. All of them want to be captain, and nobody’s him.`, ``),
  R('roof', `In {T}, there was one corner of roof that let rain in. {VF} knew where, to a tile. He’d be up there, he said, on the first dry day, when he got home.`, `They’ve put down a jar, in {VT}, for the rain to come into. At night you can hear it. It’s only a drop at a time, but it’s very exact.`, ``),
  R('graft', `He had set a graft in a wild pear, in {VT}, and bound it with wool there, {VF}; and told all of the children he’d know if they touched it.`, `The graft took. There’s pears on it, in {VT}, small ones, and sweeter than anyone thought of; and none of the children will touch them.`, ``),
  R('step', `The house of {VP}, in {VT}, has a step that is loose, and it knocks when it’s trodden on. {VF} used always to jump it, and so they knew it was him.`, `Nobody’s mended the step, in {VT}. It knocks when the neighbours come. {VP} looks up at it. Then he looks down again. Everyone else uses it.`, ``),
  R('name', `There was a child, in {VT}, that had not yet been given a name; they were waiting for {VF} to come home, since he’d said that he had one.`, `They had to call it something, in {VT}. They called it by his. It turned round and looked at them, and it has answered since then to {V}.`, ``),
  R('dog', `There’s a bend in the road, outside {VT}, and there was a brown dog lay by it, who had been told to stay there. It was {VF} who had told it.`, `The dog’s at the bend of the road, outside {VT}. People take it out scraps. It gets up for each person who comes round it, and then it lies down.`, ``),
  R('well', `{VF} had been digging a well, in {VT}, and had got down so deep that he saw a star in the day-time; and climbed up, and left it, and went to the war.`, `In {VT}, they went down and finished the well. It was only a man’s height more. They all drank. They said that the water was cold, and was good.`, ``),
  R('razor', `In {T}, there’s a nail by the window, and on it a mirror of bronze, the size of your palm; and it’s hung at the height of the eyes of {VF}.`, `The mirror is still at that height, in {VT}, on the nail by the window. His mother can’t see herself in it, she only sees ceiling. She dusts it.`, ``),
];

/** A quiet day. Scenes that ask nothing of the one walking through them. */
export const SCENES: Record<'camp' | 'city' | 'plain', readonly string[]> = {
  camp: L(`
A man was teaching another to swim in the shallows, a hand under his belly, and both of them serious.
Somebody’s shirts were stretched out on the oars, and the wind had got into them: four of them, headless and cheerful.
The shipwright was going round the hull with his mallet, and knocking, and laying his ear to it, just like a healer.
There were women in front of a tent, with a loom, and they stopped talking as anyone passed, and went on again, low, in their own words.
Two kings went by with their heads bent, not talking. A goat stood and watched them, its jaw going round.
An old man was cutting a boy’s hair; he turned the head this way and that, with two fingers, as though he might buy it.
Someone had planted three onions in half of a helmet, and stood there, and turned it a little, to give them the sun.
They’d got a big fish in, and none of them knew what to call it; each man gave the name that they had for it where he had come from.
Two men who had not spoken since the winter were mending the one sail, from opposite sides, and had nearly got to the middle.
`),
  city: L(`
The baker had one loaf put by, with a thumb-print in it, for somebody. That was the mark, and he never said who for.
Some girls had a rope, and were skipping; the song that they did it to had all of the captains’ names in, and the last one was out.
A woman was washing a doorstep. There wasn’t a great deal of water. She did the one half of it.
Two old men on the wall had the whole of the war laid out, with olives for ships; and then one of them ate the left wing.
The potter had set out his jars in the sun for the day, and a cat had considered them, each in turn, and got into one.
A piper was playing for nobody much, and a horse put its head over somebody’s wall to find out.
There was bread on a sill, and a child looking up at the bread, and a grandmother looking down at the child, and all three of them waiting.
Somebody’s sheets had been hung on the wall-walk, and flapped at the enemy, white, like a very large, very clean insult.
A man was asleep in a cart full of melons, his mouth open; and people who came by there went quietly round him.
`),
  plain: L(`
The fig tree was full of small birds; and a man with a spear, and another man with a spear, had agreed not to notice each other.
There were poppies. Nobody had told them. They’d come up in all of the old wheel-tracks, right to the ditch.
A tortoise was crossing the road that the chariots use, with its neck out, and no one had said anything to it.
Two women, one from each side, were gathering cress at the ford there, a stone’s throw apart; and one held up the best place, and pointed.
`),
};

export const EPITAPHS = {
  dead: L(`
{NF}, of {HT}. {He} had a place in the line, and was in it.
Under this, {NAME}. The grass is the same as the grass is at {HT}.
Stranger, if you should be going through {HT}, say {NAME} is here.
{NAME}, {son} of {HP}. {He} went out to see what the noise was.
Here is {NAME}. {He} did not owe anyone, after that day.
I was {NAME}, of {HT}. You are standing where I was. Go carefully.
{NAME}. {HPs}. From {HT}. No one’s fool; and in nobody’s way now.
[kills3 single] {NF}, of {HT}, who killed {Nm}, and makes one more.
Plough round this, farmer. The corner is {NAME}’s. {He} will not want more of it.
{NAME}, of {HT}. {He} had meant to see to the roof.
{NF}. {He} is only as far as the next man will carry {his} name.
[nokill] {NF}. {He} killed no one. Cut that in the larger letters.
[spared] {NF}, of {HT}. If you ask what {he} was, ask {SPARED} of {SPAREDT}.
[saved] {NAME}, of {HT}. There is one walking round who should not be. Ask {SAVED}.
This is where {NF} stopped. It was not where {he} had been going.
{NAME}, of {HT}, {HPs} {son}. {He} was here. That is all that a stone says.
[won] {NF}. They won it. {He} would have been glad to be told.
[lost] {NF}. It was lost; and {he} did not lose it.
[hero] Here is {NAME}. You were expecting a bigger mound. So was {he}.
[multi] {NF}: the last of {L}, and no less than the first one.
[night] {NF}, of {HT}. It was dark. {He} went first.
[river] {NAME}, of {HT}. The river has most of this. Pour what you like in it.
[trojan city] {NF}. {He} lies so near home you could call {him} to supper.
[achaean far] {NF}, of {HT}. Turn {him} so that {he} can look at the sea.
`),
  alive: L(`
Leave the stone blank. {NF} walked back from it.
Nothing to carve yet. {NAME} is asleep, with {his} sandals on.
For {NF}: not yet. Keep it under a cover.
{NAME}, of {HT}, is well, and is asking for onions.
No stone. You’ll find {NAME} down at the water there, washing.
{NF}, of {HT}. Cut only the name now. The rest of it’s {hs}.
This space had been measured for {NAME}. {He} came and looked at it, whistling.
Write: {NAME}, of {HT}, came home from this one. Leave room for some more.
{NAME} was measured for this, and is slightly too tall for it. Try again later.
{NF}. Returned to {his} supper. The supper was cold, and {he} ate it.
There’s nobody under here. {NAME}, of {HT}, was seen on the road, going down it.
[far] {NAME}, of {HT}, is still owed the voyage. Whoever is keeping the ships, keep {hs}.
[kills3] {NF}. {Ncap} are lying round here who could tell you which way {he} went after.
[won] {NAME} saw the end of it, that day, and stood there, and asked if they might sit.
[hero] The mason has been here for {NAME} before. He was sent home, with dinner.
`),
} as const;

/** Two lines for the foot of the jar; “/” parts them. */
export const COUPLETS = L(`
[dead] Bronze goes to green, and the field is a field, and the shouting is silence. / Say the name once, out loud: {NAME}. You’ve done all that a tomb does.
[dead] What the fire takes is the body. It leaves you a handful of whiteness, / and somebody telling it wrong, and somebody putting it right.
[!walk] Round goes the jar, and the man with the spear runs for ever toward him / who turns with a hand coming up, and for ever has not yet been struck.
Black men on red clay. The painter has left them an eye each, and with it / they look past the spear, past the handle, at whoever’s holding the jar.
[!walk] If you should drink from it, drink to the side where the paint has come off it: / somebody stood there as well, and was somebody, and is worn away.
So it is told. And the wind from the strait has gone over the telling / as it goes over the barley, which bows, and gets up, and is bread.
[dead] Here the song sets {NAME} down, as you set down a child who’s got heavy: / not for good; only to change to the other arm, and to go on.
[multi] War is a loom; and the thread that runs out, and the thread that comes after, / look, from the front, like the one line of red going over the cloth.
[multi] Count them: there’s {FIRST} at the one end, and {NAME} is there at the other; / and never a gap in between them you’d get a knife into. The line.
[alive !walk] Singers like endings. There isn’t one. {NAME} got up the next morning, / and asked what there was to be eaten, and ate it, and then went outside.
[alive !walk] This is a jar that was made for the tomb; but {he} got it while living. / {He} keeps {his} onions in this one. It stands where they’re out of the light.
[won] Glory’s a lamp, and it burns on an oil that is pressed out of people. / I don’t say you shouldn’t hold up your two hands to it. I say what it burns.
[lost] Losers have this: that the song, which goes everywhere, visits them also, / and sits itself down, and asks for their names, and takes longer about it.
[walk] Somebody, after, will dig up this jar, and will see on the one side / a man, and a dog, and a wall in the sun, and will ask what it’s for.
[walk] Paint what you like on the front of it: chariots, kings. On the under-side, / where it is set down, and nobody looks, put an afternoon. This one.
[spared !walk] Two names, then: {NAME}, and one who was let get up off the ground, {SPARED}. / Of all that was done on that field it’s the thing that I’d paint on the front.
[saved] Somewhere there’s bread being broken by {SAVED}, who would not have been there. / You can’t paint a thing that did not take place. So look closely. It’s there.
[nokill dead] {NAME} killed no one. The jar ought to say so, in front, where the light falls: / there was a war, and {he} came to it, and this one is {his} hand.
[fire] Timber remembers the hill that it came from, they say, when you burn it; / and that is the sound that it makes. And the men? They remembered as well.
[duel] Two of them went in, and one’s on the jar who is standing. The other / is under his feet; he is drawn just as carefully. Look at the hands.
[hero dead] Names such as {NAME} go about by themselves, like a wind or a season. / This was the one it was tied to. {He} stood about so high. {He} was tired.
[hero alive] Names such as {NAME} go about by themselves, like a wind or a season. / This was the one it was tied to; who sat down, and asked for {his} shoes off.
Take it away now, and put something in it: some oil, or some barley. / {NAME} would have said it {self}: look at that; it’s a waste of a jar.
Out of the whole of that year, which has gone, they have kept you one morning: / small enough, black enough, baked enough, now, to be carried about.
[night] Paint it all black, said the potter, and scratch in the edges of people. / So he did; and that’s them; and the rest of it’s night, as it was at the time.
[storm] Rain has no memory. That’s why it falls in the same place, and freshly. / The jar has been standing outside in it. See how the names have come up.
[river] All that the river has carried away it has never once looked at. / This jar can’t hold water. It leaks at the foot. But it holds what it holds.
[dead] Water it, somebody; set down a crust by it; talk to it, going past. / They like to be told what the price is of oil now, and who has been married.
Turn it around. There’s a side without anyone on it, a handle, / a crack; and then somebody’s heel, and it’s all of it starting again.
Children will ask what they’re doing, those two, with their arms up. Say: dancing. / There’s time for the rest of it. Say that they stopped, and went in to their suppers.
[dead] Sing it at weddings, not tombs. It is where you should hear about dying, / with somebody’s hand on your sleeve, and the lamps lit, and more on the table.
[!walk] No one has asked for the end of it. All of you know what the end is. / It’s you: it is anyone sitting here, warm, with a cup, who can hear it.
[alive !walk] Look at the feet of the man on it. That is how you can tell him: / they’re pointing toward us. The painter had one of them wrong, and has kept it.
[dead lost] Put it down gently. It’s only some clay that was red to begin with. / But so were they all, and look what was done with them; look what was done.
[body_won] He that was carried, and he that was carrying: paint them together, / so that it can’t be made out, from a step away, which is which one.
[trojan !walk] There will be thistles, they say, where the gate is; and sheep, on the palace. / And somebody’s spade will go down there, and stop, on this handle, this name.
[achaean !walk] Ships will go home, if they do, and the beach will go back to its business. / A child will be digging there, some day, for nothing, and come upon this.
`);

export const TITLES = L(`
[dead single] What Happened to {NAME}
[dead single] The Place {NAME} Had
[single] {NAME}, {Son} of {HP}
[single !walk] A Day of {NAME}’s
[single] {NAME}, out of {HT}
[dead single !hero] The Short Road from {HT}
[single alive] {NAME} Comes Back
[single alive !walk] The One Who Walked Home
[spared] {NAME} Lets {SPARED} Rise
[spared] The Blow That Was Not Struck
[saved] {NAME} Looks Round
[saved] {SAVED}, Who Should Not Be Here
[behead] The Head of {TOP}
[multi] {Lcap} in One Place
[multi] The Gap
[multi] {FIRST} to {NAME}
[multi] A Hand on the Next One’s Back
[fire] The Burning of the Ship
[fire_out] The Ship That Did Not Burn
[duel] {NAME} and {TOP}
[duel] Two Went Out
[nokill dead] {Subj} Killed No One
[nokill dead single] The Small Song of {NAME}
[last_stand] Last of the Rank
[last_stand] {NAME}, by {Himself}
[walk] The Afternoon
[walk] A Day With No War In It
[walk] {NAME} Goes Walking
[avenge] The Debt for {PREV}
[body_won] Bringing In {BODY}
[body_lost] Where They Lost {BODY}
[won !walk] What Winning Was Made Of
[lost !walk] The Side It Went Against
[river] {NAME} at the River
[night] {NAME} in the Dark
[storm] Rain on Both Armies
[dawn !walk] Before the Dew Was Off
[noon !walk] The Hour Without Shadows
[gold !walk] Late Light
[named2] {TOP}, and {NAME}
[gate] The Shoulder at the Gate
[wall] On Top of the Wall
[funeral] The Combing of {BODY}
[race] {NAME} Runs for Nothing
[mercy_repaid] The One He Had Let Go
[brothers] Two Sons of {TWICE}
`);

/** Someone new comes into the song. */
export const VINTRO = L(`
[first] Who was the first? It was {VF}, {aVN}, out of {T}.|
[first] {VF} was the first of them. {vE} had no way of knowing it. {vE} came out of {T}.|
[last] Who was the last? It was {VF}, and {ve} came out of {T}.|
[last] The last one was {VF}. No one had told {vm} {ve} was. {VT} had sent {vm}.|
[!v_hero] There was {aVN} there, {VF}, out of {T}.|
[!v_hero] {VF} was well out in the front of them. {VT} had sent {vm}.|
[!v_hero] Now there was {VF}. {vE} came out of {T}.|
[!v_hero] You would have noticed {VF}, {aVN}, out of {T}.|
[!v_hero] {VF}: I have asked about {vm}. {vE} came out of {T}.|
[!v_hero] And here I must put in {VF}, {aVN}, who is in no other song that I know of.|
[!v_hero] {VT} is a real place. {VF} was from there.|
[!v_hero] Then {VF} was in the front rank, {aVN}. It hadn’t been {vs} idea.|
[!v_hero] There was one, out of {T}. {VF}, they called {vm}.|
[!v_hero] {V} was the {vson} of a {VP}, and came out of {T}.|
[v_hero] You will have heard of {VF}. So had the ones who were nearest, and gave {vm} some room there.|
[v_hero] {VF} was in it by then. You could tell by the way that the noise went.|
[v_hero] Everyone looks for {VF}, in a song. Here {ve} is. {vE} looked much as {ve} should do.|
`);
/** Short joints between one deed and the next. */
export const BRIDGES = L(`
[quick] There was no time between that and the next thing.~
[quick] Nobody there had let go of a breath yet.~
[quick] It did not stop there. It doesn’t.~
[quick] The one led on to the other, as stairs do.~
[later] After that there was a time when it all went on some way away from them.~
[later sunny] The sun moved. It does, whatever is under it.~
[later] A long while went by then in shoving, and nobody sings about shoving.~
[later] Water came round, and had somebody’s blood in it. All of them drank it.~
[later] It slackened, as rain does, and then it came on again.~
[later] They leaned on their knees for a while, the both sides of it, looking across at each other.~
[hurt] {He} was favouring that side, and knew it, and so did the others.
[hurt] {He} had begun to be careful of steps.
[where] That part of it happened {WH}.~
[where] It had moved, by then, and was {WH}.~
[where] You would find the place still; it is {WH}.~
`);
export const CATALOGUE = {
  open: L(`
[seq] After that, in the press, with no time to ask who they were, so I’ll tell you:
These also, as quickly as this:
There were others. They had names:
[seq] And then, one on the next, like beads that have come off a string:
Down went
[!seq] There were also, at one time and other,
[!seq] I have not mentioned
[!seq] And these, in between, whom I haven’t had time for:
[seq] The next of them were
I was given these too, in this order:
[seq] Then it was
{S} killed
Put these in, please; there is room for them:
`),
  close: L(`
It’s quicker to say them than carry them.
Each of them took up his own length of ground.
That was between the one horn and the next one.
You may have a name there you know. I am sorry.
Not one of them had got up that day to be part of a list.
And there went the whole of a supper-table.
Say them again, some time. It isn’t far out of your way.
That is a great many mothers.
I’ve left nobody out that I know of.
They lay where they were, like a sentence that nobody finished.
`),
} as const;
/** A whole life in a sentence, for the long line of the fallen. */
export const ROLL = L(`
[kills who] {NF}, out of {HT}, killed {Nm}; and {V} of {VT} killed {him}.
[nokill who] {NF}, out of {HX}, had it no longer than you’d hold a hot pan. {V} of {VT} had the {W}.
[kills who] {NF}, from {HX}, put down {Nm}, and had just begun thinking that {he} was good at it. {V} struck {him} {AT}.
[nokill who] {NF}, of {HT}, never struck one blow that met anybody. {VF} struck one, and it met {him} {AT}.
[kills] {NF}, out of {HT}, got through {Nm} before {he} was got to.
[nokill nowho] {NF}, of {HT}, was there, and then wasn’t.
[kills nowho] {NF}, out of {HX}, killed {Nm}. And nobody’s certain who killed {him}.
[bow] {NF}, of {HT}, was talking, and then had an arrow {AT}.
[who] {NF}, out of {HX}: it was {VF} who finished it, {AT}.
[nokill] {NF}, out of {HT}, had {his} feet set just right, as they’d taught {him}. That was the one thing that there was the time to do right.
[kills] {NF}, of {HT}, did well; there were {N} who could have told you so, if you could ask them. And then it was {he} who was lying there.
[who] {NF}, {aHN}, looked to the left for one moment, and {V} was on {his} right.
[nokill] {NF}, from {HX}, was so light, said the ones who had carried {him}, they looked to see if they’d left something.
[who] {NF}, from {HT}, went forward the usual distance. {VF} came forward the usual distance; and {ve} had the {W}.
[who kills] {NF}, out of {HX}: {Nm}, and {he}’d meant to slow down after that. It was {V} who slowed {him}.
[who nokill] {NF}, {aHN}, was finding {his} feet still. {V}, out of {VT}, had found {vs}.
[who] {NF}, of {HT}, and {V}, of {VT}, went for one another; and each of them had been quite certain.
[who] {NF}, out of {HX}, had a joke for the next man. {V} came through in the middle. It hasn’t been finished.
[who kills] {NF}, of {HT}: ask about {him} in {N} other houses. In {his}, they will tell you of {V}.
[who] {NF}, from {HX}, was struck {AT}. {V} did it, and stepped to the side of {him}, quite politely.
[nowho] {NF}, out of {HX}, went in with the others, and didn’t come out with the others.
[vague] {NF}, out of {HX}.
[vague] {NF}, {aHN}, from {HT}.
`);
