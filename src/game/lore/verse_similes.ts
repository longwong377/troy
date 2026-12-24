// Likenesses, and what people left at home.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

/** “acts [conditions]: text”. An act list says what the likeness may be used for. */
export const SIMILES = L(`
thrust impale shot throw: As a woman who’s carried the bread to the mowers all morning sets the last basket down, and then straightens, and stands there a moment, a hand to the small of her back: so {V} stood with it in {vm}, and then lay down.
fall: As a roof-beam goes, that has carried its snow without any complaining all through the winter, and goes in the thaw, in the night, when there’s nothing on it at all but the moon: so {V} stood for a moment, and went.
fall: Think of a jar that is lifted down full, and the handle comes off it: nobody’s fault, and the oil goes everywhere under the benches. That was how quickly {V} was out of the reach of {vs} friends.
fall: As a swimmer who turned for the beach a bit late in the evening stops, and lets go of the shore with his eyes, and is suddenly tired: so {V} let go of the noise.
fall: As a man coming home from the fields with the yoke on his shoulder lays it down just inside the door, with a grunt, without looking: so {ve} put down {vs} life.
fall [far]: As when they’re felling above the town, and the echo comes after, so that you see the tree lean, and then lie there, and then you hear it: so {vs} friends on the far side saw {V} drop, and the sound of it got to them later.
fall [!far]: As a mast goes, when the forestay has parted, and all of it comes down, cordage and yard and the sail, on the heads of the people who trusted it: so {V} came down among {vs} own.
fall: As the last log in the hearth, which has looked like a log until morning, falls at a touch into nothing, and shows you it only had been the shape of itself: so {V} fell in upon {vself}.
fall: As a net that is hung on its poles, when a boy kicks the pole out, and what had been all of it shape, and the wind, and the light coming through, is some rope on the ground: so was {V}.
fall: As, when a child has been carried in, sleeping, from out in the cart, one arm hangs, and the head goes back, and the weight is surprising: so it was, lifting up {V}.
fall: As a colt, that is led for the first time down to the crossing, stops with his feet in the water, and stares at it, running: so {V} stood, at the edge of it, and was gone over.
fall: As a man who was going to say something comes to the doorway, forgets what it was, and just stands there, with his mouth open: so {V} stood there forgetting.
fall: As in a house where the old man has died they go round stopping everything, covering water, and turning the stools up, and quieting children: so all that was {V} went round, and closed up after {vm}.
thrust: As a woman will test with a straw if the loaf is done in the middle, in, and then out, and a look at it: so went the {W}, and {V} was done.
thrust shot: As a cobbler’s awl finds, in the strap, the old hole it had made there, and goes through with no push at all: so the {W} found the one place in {V}, as if it had been there before.
thrust: As a heron will stand for so long in the shallows the minnows forget her, and then there’s one movement, and then she is standing again, only swallowing: so {S} was with {V}.
thrust impale: As a man, in the spring, when the ground has been softened, sets in a vine-prop, leaning on it, till he feels it go down past the stones and stand steady: so {S} leaned upon {V}.
cut glory: As a boy with a stick, out of temper, goes home through his father’s best poppies, left side and right side, and thinks about something quite different: so {S} went through them.^
cut: As a woman who’s jointing a kid for the feast isn’t angry about it; she knows where it opens; she’s talking to somebody over her shoulder: so {S} was with {V}.
cut glory: As on the first day of pruning the old man goes down the whole vine-row, and what has been good wood drops left and drops right, and he doesn’t look back at it: so {S} went on.^
cut blunt: As a trough that has frozen is broken at daybreak, one blow with the hatchet, and under the white there is water, quite black, and it’s moving: so {V} was opened.
behead sever: As a potter will draw the wire under a jar that is finished, and lift it away, and you never would know where the one had been part of the other: so cleanly the {W} went through.
behead: As a boy with a pole gets the last of the quinces down out of the treetop, and down it comes, knocking, through all of the branches, and no one can catch it: so came the head of {V}.
behead: As the old man at the gate, who has nodded at everyone passing for fifty years, nods, and then doesn’t come up from it, one afternoon: so {V} bowed to {him}.
behead: As a woman goes out for a gourd, with the pot on the boil, and she takes it off at the stalk with one stroke, and is back before ever the water has noticed: so quickly was {V} without one.
sever: As a bough that is lopped in the spring will come into leaf on the woodpile, not having heard: so the {LIMB} of {V}, lying apart from {vm}, moved.
sever: As a crab that is held by the claw will leave it, and go, and you stand there holding a claw that still closes: so {S} stood, with {V} gone from the end of it.
impale: As a man drives a wheel on its axle, hard home, and he hits it, and hits it, and leans back, and sees it is true, and it will not come off: so {V} was fixed there.
impale: As one hangs a coat on a peg in the dark, in a house where he’s lived all his lifetime, and never needs feel for the peg: so {S} did it to {V}, and went on by.
impale: As a thrush that a shrike has hung up on a thorn for some later occasion, wings a bit open, as light as a leaf, and quite clean: so was {V}.
gut: As a sack that a mouse has been at will stand up in the barn the whole winter, and then someone lifts it: so {V} took a step, and it left {vm}.
gut: As wool, when the basket tips over, goes further than anyone thinks that it can, and she kneels there, and gathers it in, and it keeps on escaping: so {V}, on {vs} knees.
gut: As when, at midwinter, the pig is hung up to be opened, and children are sent to the neighbour’s, and stand in the neighbour’s, and know: so men looked at their hands.
shot: As a swallow goes in by the one broken tile, at full speed, without slowing, as though all the roof had been put there to be a way round it: so in went the arrow.
shot throw: As news of a death goes all round by the neighbours, till everyone’s heard it except the one house, and they stop in the middle of talking: so {V} was the last to be told.
shot [!storm]: As the first drop of rain on a hot day hits one man, of all in the market, and he looks up, and he says that it’s raining, and nobody else is believing him: so {V} looked up.
shot: As a man who’s been stung claps a hand to the place, and looks round to see who would be doing a thing like that to him, laughing already: so {V} looked round.
throw: As a kingfisher leaves, and the branch that he sat on goes on with its shaking, and that’s all you see of the bird: so the {W} was gone, and the arm was still out there.^
throw: As a man who has tossed up a child in the yard keeps his hands out, and laughs, and is looking up still, with his arms out: so {S} was left standing.^
throw: As boys send a flat stone out over the harbour, and count, and go quiet, and it touches, and touches, and goes in without any splash to it: so it went in.
blunt: As a potter who’s spoiled a jar, while it’s wet, puts his fist down on top of it, not even cross, and it’s clay again, and could be anything: so it was done to {V}.
blunt shield: As a door in a gale, that has banged for an hour, takes one blow that is no more than the others had been, and is off, and goes over the courtyard: so {V} went over.
hands: As a man has to wrestle a calf for the branding, an arm round the neck of it, cheek against cheek, not unkindly, and talking all through it: so {S} had {V}, until {ve} was quiet.
hands: As a mother will hold on to a child in a fever that fights her, all night, and will not let it go, and by daylight it’s stopped: so {S} held on.^
hands shield blunt: As one leans on the beam of the press, when the olives are in, and leans on it, patient, until there is nothing at all in the mat but the stones: so {S} leaned upon {V}.
execute: As a shepherd who’s sat the whole night with a ewe does the last of it quickly, and not out of hatred, and wipes off the knife in the grass, and stands looking at weather: so {S} did that.^
execute: As the last man to leave a room lifts up the latch, and then drops it behind him, not loudly, for somebody’s sleeping: so {S} did that.^
execute: As a woman, last thing, pinches the wick between finger and thumb, and the room is the same room, and she knows the way over it: so {S} put out {V}.
leap: As a cat goes from the wall to the shed to the ground, and you never could say when it chose to: so down among them came {H}.^
leap: As the bucket comes over the lip of the well, when the rope has been hauled on by two men, and one lets it go, and the other one doesn’t: so {V} got the whole of the weight of it.
leap glory: As a boy off the high rock at noon, with his friends in the water below him all shouting, has gone, and is held for a while by the shouting: so {S} was held there.^
leap: As a dolphin comes up out of one wave and into another, a curve with a fish in its mind, and the sea hardly knows it: so {S} went over the shields.^
leap: As a hawk shuts itself, and is only a weight that has eyes in it, falling: so {S} came down on them there, and the ground was hit twice.^
riposte: As one in a dance who is handed a cup by the next in the circle drinks, and has passed it along, and not dropped either cup or the measure: so {S} was given that blow.^
riposte: As a wave that has hit on a harbour-wall goes back the way it came, taller, and meets with the next, and the two of them stand there: so {V} met {vs} own one.
riposte: As a man puts his shoulder down hard to a door just as somebody opens it, and goes in headlong, and sees all the family looking: so {V} came on, to nothing.
disarm: As a child has the knife taken out of his hand by his mother, so gently and quickly he goes on a moment or two with the cutting: so {V} stood there.
duel: As two men who carry a beam up a stair must agree, and each watches the other man’s feet, not his face, and they breathe at the same time: so these two, for that while, kept step.~
duel: As a man and his wife who’ve been thirty years married will move in a small room, and neither one looks, and they never collide: so the two of them circled.~
duel: As two smiths will work on one blade, turn about, turn about, nobody talking, and neither may ever be late: so they were, and the thing that they made was a silence.~
spared: As a man with his ox and his plough comes on a lark’s nest in the furrow, and lifts up the share, and sets it in again further on, and says nothing at supper: so {S} went round {V}.
spared: As a fisherman looks at a small one, and puts it back over the gunwale, and all of that day has the smell of it there on his hand: so was {S}, after {V}.^
spared: As a man with a wasp in the house takes a cup, and a leaf to put under it, carries it out, and is cross with himself all the time that he’s doing it: so {S} let {V} go.^
spared: As reapers leave one sheaf standing at the end of the field, and if you ask who it is for they will shrug, and look sideways: so {V} was left standing.
saved: As a ferryman leans out and takes by the belt, without breaking his story, a man who had stepped where there wasn’t a plank: so {S} took hold of {V}.^
saved: As a woman who’s talking to somebody else puts an arm out, and there is the child who was just going into the fire, and she goes on with what she was saying: so {S} did that.^
saved: As an ox who has ploughed next to one other ox, till he knows when he’s failing, takes, without being told to, a little bit more of the yoke: so {S} went over to {V}.^
body_won: As men from one village will wade out and pull at a boat that has gone down, up to their chests in the surf, for the sake of the men, not the boat: so they brought out {V}.^
body_won: As women at night carry children home out of the feast, and the heads loll, and nobody says anything, so as not to wake anyone: so {S} brought in {V}.^
body_won: As ants that are bringing home something much bigger than any of them go round the stones, and go back, and go round, and they don’t put it down: so they carried {V}.^
body_lost: As when a rope’s running out that is wet, and you give it an arm’s length, an arm’s length, and dig in your heels, and an arm’s length, and then there’s the end of it: so they lost {V}.^
body_lost: As one who has let a ring fall in deep water looks back at the place, rowing home, and knows to a hand’s breadth just where it is: so {S} looked behind {him}.^
stand: As a stone in a river, that never was one of the big ones, has all of the water go round it, and talk of it, all of the night: so {S} stood there.^
stand: As an old dog in the gap of a fold goes a bit to the left, and a bit to the right, and the dark has more eyes in it than he has teeth: so was {S}.^
stand: As a post is left standing when all of the jetty has gone in the winter, and what it was for you could not have told anyone now, and the gulls come and use it: so {S} stood.^
stand glory: As a woman whose time is on her stops being frightened, for there is no one left over for fear, she is work, all of her, work, to the ends of her hair: so {S} was then.^
glory: As a fire in a stubble-field, when the wind changes its mind, and the men who were burning a corner are running, all running, to get to their own barns: so {S} went through them.^
glory: As a river in spring brings a bridge down, and trees, and a shed with the hens still inside it complaining: so {S} came on, with whatever had stood in {his} way.^
glory: As a man who has stammered since boyhood one evening discovers he’s singing, and hears that it’s good, and is frightened to stop, and sings on: so was {S}.^
glory [sunny]: As at noon there’s no shadow to tell you exactly where anything ends: so you could not have said where {S} left off, and the light and the dust and the bronze of it started.^
rout: As starlings will turn, the whole sky of them, all of a sudden, and no one gave orders: so all of them turned, and the back of that army was darker than ever its face was.~
rout: As goats at a bridge stand and stand, and then one goes, and then there’s no stopping them, over the edges and under each other: so they went.~
rout: As the tide, that has leaned on the beach since the morning, is leaving, and nobody saw it decide to: so they were leaving.~
gate [!v_held]: As a birth that has stuck, and the women have sent for the old one, and she has her sleeves up, and then, all at once, there’s a head, and there’s shouting: so the gate came.~
gate wall rout: As a wall of loose stones will stand there for years, and then somebody borrows one stone for a doorstop, a little one, out of the bottom: so all of it went.~
wall: As ivy goes up, by a hand, and a hand, and the wall is the last one to know of it: so {S} went up there.^
wall: As a boy gets out onto the roof of a house where he’s told not to go, and stands up, and can see over everything, once: so {S} stood there.^
fire: As charcoal-men sit by the mound in the night with their heads on one side, for they know by the sound if it’s caught: so they stood, and they listened to her.~
fire: As a bull that is led to the altar goes down on his knees there, all of that strength, to a thing in a man’s hand: so the ship settled.~
fire_out: As, when there’s fire in the village, the buckets go hand over hand, and you find at the end that the man on your left was the neighbour you don’t speak to: so it was there.~
wounded: As one who comes down in the dark puts a foot out for one more stair, that isn’t there, and the whole of his body is told of it: so {S} was told of it.^
wounded: As linen laid down on some wine that was spilled draws it up, and has got it, and never can give it all back: so the cloth {he} had on took the red of it.^
fell: As a lamp when the oil has run out of it takes a last look at the whole of the room, and is brighter, and shows you the faces, and then doesn’t: so was {S}.^
fell: As a man on a cart who has nodded all day, and the reins going slack, and the mules know the way, is brought in at his own gate, asleep: so {S} got there.^
fell: As one who has run with a message since daybreak, and finds, when he gets there, everyone knows it already, and stands, and there’s nothing to do with his hands: so {S} stood there.^
fell: As somebody goes round the benches, when all of the guests have gone, covering embers, and stops, and stands for a while at the door: so {his} life did.^
fell: As a boat that was tied by one rope, in the night, and the rope has gone slowly, one strand and one strand, and at dawn there’s the post there, and water: so {S} was gone from them.^
fell: As a child who is called in at dusk from the game says, “A moment,” and says it again; and the light goes; and somebody comes out and fetches him: so was {H} fetched.^
pass: As an oarsman leans over and takes up the oar of the man who has slumped on it, and those at the steering don’t even feel it: so {Q} took {his} place.
pass: As a word that is passed down a line in the dark, from the one to the next one, a hand and a mouth and an ear, and it gets there: so {H} came to {Q}.
pass: As women at wells hand the rope to the next one still wet, and don’t say anything, somebody’s waiting, the morning is short: so it was handed to {Q}.
pass: As one lamp is lit from another, and that one is out, and you could not have told, coming in from the yard then, that it wasn’t the same light: so after {H} there was {Q}.
pass: As a thread that runs short is spliced on to the next one, rolled on the knee with a little spit, so that the cloth doesn’t show it: so {Q} was joined on to {H}.
line: As a wave, and the wave that is coming back down off the beach, and between them a line of white water, that isn’t the one or the other: so the two armies.~
line: As hail comes over a hill, and the noise of it comes before it like carts, and the farmer stands in his doorway and does not go out to it: so they came on.~
line: As men at a market push in round a thing that they can’t see, and nobody knows what it is, and they push: so did the ones at the back of it.~
race: As a hare that has sat out the dogs, when there’s nobody after it any more, runs for a while just anyhow, round and around: so {S} was running.^
`);

/** What they left behind. Written about “{he}”; told of friend and enemy alike. */
export const HOMES = L(`
{He} had left a wall half built, with the stones for it sorted by size in the grass.
{His} mother had cut {his} hair on the step, and kept some of it back, and had said it was wanted for birds.
[achaean child man !late] There was a child, nine years old by this time, who had never yet seen {him}, and asked, and got different answers.
{He} could whistle two notes at one time, and had promised to show someone how.
{He} kept bees, and they knew {him}; {he} went in among them bare-armed.
{He} owed a neighbour two goats, and had meant to dispute it.
There was one good chair in that house, and they didn’t let anyone sit in it, now.
{He} had built {his} own bed, and it leaned; {he} was proud of it.
[far] {He} had a dog that was old when {he} left. {He} asked everyone coming from there if they’d seen it.
{He} was afraid of the dark, and had told one man, who had never repeated it.
{He} had learned how to swim by the usual method, which was being thrown in by {HP}.
[man] {He} was the third of three brothers. The others had gone on ahead.
[achaean !late] {He} had planted an olive, the year that they sailed. They will bear in the tenth year, if somebody waters them.
[far] {He} talked in {his} sleep, and the ones in {his} tent had all learned what the goats had been called there.
{He} had a good voice, and no tune to it. It had made {him} a great many friends.
{He} had a knucklebone, worn on the one side, and cheated with it, and was always forgiven.
[far] {He}’d been saving the end of a jar of the honey of {HT}, for when it was over.
[far] {He} had learned to make cheese from {his} mother, and out there {he} made it of anything.
[far !late] Nine winters {he} had mended the one cloak. There was more thread to it now than cloak.
[city] {He} had eaten at home that same day, and the bowl would be still on the table.
[city] From where {he} was then, you could see the roof of {his} house.
[city] {He} had had a stall by the spring, and sold figs there to everyone, back when there weren’t any armies.
{He} had worked on a ferry, and never got used to a ground that stays still.
[single] {He} was to have been married, come harvest. It was only a question of which of the harvests.
[!amazon] {His} father was blind, and knew {him} by {his} step on the path. They say he still turns his head.
{He} stammered, except when {he} sang; so {he}’d sung for {his} bread, and directions, and sandals.
[child man] {He} had twin girls, and never was sure, when {he} scolded, which one {he} was scolding.
{He} dug wells. {He} could stand in a field, and would tell you how far down the cold was.
{He} set bones, for the most part for sheep, and for friends when they let {him}.
[child man] {He} had carved a small horse for {his} son; and, the legs coming out rather short, a small dog.
[young] {He} was nineteen, and had told them all twenty.
{He} had the loudest laugh in {HT}; they could tell from the hill if {he} was at home there.
{He} had meant to ask someone a question, when this was all over, and had got as far as the wording.
{His} mother had sewn a thread of blue wool in the hem of {his} tunic, against any bronze. It was a very good blue.
{He} knew about forty songs, and of those there were ten you could sing with {his} mother there.
[married] {He} still slept on the one side of the blanket, to leave room for somebody.
{He} had quarrelled with {his} brother about a ditch. The ditch is still there. They had both of them been in the right.
{He} called {his} two oxen Thunder, and Thunder’s Friend, and would talk to the second one more.
{He} had once been told by a seer {he} would die in {his} bed; so {he}’d slept on the ground ever since, to be certain.
{He} was good with horses; they leaned on {him}.
{He} had once walked for two days, to give someone back a strayed mule, and been paid with an onion.
{He} used to go down to the water of an evening, to check on things, {he} said; and stood looking at nothing.
[married man] {His} wife’s name was Philinna. {He} said it quite often, for no special reason, to hear it.
[near child man] {His} son had just learned how to say it, “father”, and said it of everything: bread, and the dog, and the moon.
{He} mended things. People would bring {him} their straps, and their stools, and their quarrels.
{He} had put by a good stone for {his} {parent}’s grave. There was room on it.
{He} had not asked to come. It was lots, from a helmet; and out came the one with {his} mark on it.
{He} had come in the place of {his} brother, because he had children.
{He} was vain of {his} feet. They were beautiful feet, to be fair to {him}.
{He} counted things: steps, gulls, spears in a rack. {He} had most of the war down in numbers.
{He} was the one who would carry the lamb that was lame.
[far] In {HT} they would wait until autumn, and ask all the sailors; and then ask the sailors again.
{He} had an orchard: eleven trees. {He} called it the orchard.
{He} had left word with them not to go selling the brown cow, whatever was offered.
{He} was teaching the man who slept next to {him} how to knot nets; they had got to the difficult corner.
[lycian] They count through the mother in Lycia. She would be keeping {his} name for {him}, high on a cliff there.
[thracian] In Thrace they will weep when a child is born, so {he} had told them, and laugh at a burying. {He} hadn’t yet seen the joke of it, {he} said.
[paphlagonian] {He} came from the place where the mules run wild, and could call one from over a valley.
[carian] {He} had fought for whoever was paying, in three or four languages, and swore in the lot of them.
[cretan] {He} had danced, at Cnossus, the dance that goes in like a maze; if you clapped, {he} could still do the steps of it.
[ithacan] {He} said that the island was all stones and goats, and that there wasn’t anywhere like it.
[myrmidon] {His} grandmother told {him} that they had been ants once, and never made clear if she meant it.
[arcadian] {He} had not seen the sea before Aulis, and hadn’t thought much of it.
[amazon] {He} had ridden since before {he} could walk; on the ground {he} looked always as though {he} were waiting for someone.
[amazon] {He} had left a grey mare with a foal in the long grass, and given the foal {his} own name.
[ethiopian] {He} came from where noon has no shadow, and had not been warm since the day that they got there.
[ethiopian] Where {he} was born, the river gets up without rain; and {he} had tried to explain it to people.
[dardanian] {He} had summered the flocks up on Ida since childhood, and knew where the snow stays.
[city] {He} had carried up stones for the wall as a child, and had scratched a small mark on the under-side of one.
[city man] {He} had been a baker; {he} came to the gate with the flour still white in the creases of {his} knuckles.
[city child man] {His} daughter was up on the wall. She was told it was somebody else there.
[achaean !late man] {He} had sworn not to cut {his} hair till they all were at home. It was down to {his} belt.
[boeotian] {He} missed, {he} would tell you, the eels. There was a good deal more that {he} missed, and {he} told you the eels.
[phrygian] {He} had played on the pipes for the vintage, in good years, till nobody there could stand up.
[pylian] {He} had heard old Nestor tell the one story eleven times, and was the only one left who still asked how it ended.
[salaminian] {He} could pick out {his} roof from the strait; and had rowed with {his} face to it, watching it smaller.
[athenian] {He} liked to explain things. {He} had been explaining a thing when they left for the fighting.
[near] {He} had buried an uncle that spring, with a spade {he} had borrowed to do it, and hadn’t yet taken it back.
[near] {He} had gone halves with someone in buying a pig, and each thought that the other was feeding it.
[near married man] {His} wife had sat up with {his} blade and the whetstone, so that {he} could sleep.
{He} had a way that {he} had, of looking at clouds, and saying, “It won’t,” and it didn’t.
[near !city] {His} village was half of a morning’s walk off. They could smell, from there, how it was going.
{He} had three good stories, and was in the middle of one of them.
[far] {He} had given a boy {his} good fish-hook to mind. He has minded it. It is quite green now.
{He} used to fall in with the reapers in any man’s field, and work until dark, for the talking.
`);

/** For the long lists: a phrase to hang on a name. */
export const TAGS = L(`
who cooked, and cooked badly
who owed everyone something
left-handed
a singer, of sorts
the elder of two
[achaean] who had never liked boats
the one with the scar and the jokes
who’d been told to keep back
who could read the weather
who snored
whose feet hurt
who kept {his} word
who had just got {his} breath back
the quiet one
who was thinking of supper
who’d slept well, for once
a good hand with a mule
who had wanted to see it
who had turned back to look
who never had learned to keep step
who was somebody’s favourite
who had three sisters
a ropemaker
a tanner; you knew when he came
who was shouting for water
who wasn’t yet twenty
grey at both temples
who had only just got there
the last of that house
who had lent someone {his} cloak
who had dreamed it
whom nobody told to get down
who was always the last to get up
a mender of pots
who talked to {self}
the one with the cough
who hummed
who’d have made a good farmer
who had asked to change places
who had not said a word since the morning
who laughed when {he} was frightened
who was looking for somebody
whom you’d have liked
who had a new belt on
`);
