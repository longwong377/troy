// The killing lines. One entry per line; [tags] in front say when it may be used (“!” forbids), a closing ^ leaves “he” meaning the singer’s man, ~ no one.
// Tokens: {S} the man we follow, by name or pronoun; {H} the same, always named; {he} {him} {his}; {V} the other man, {VF} with his father, {ve} {vm} {vs};
// {W} the weapon, {AT} {IN} the place of the wound, {T} the town with its note.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

/** Spear, narrow sword, knife: the point. */
export const THRUST = L(`
[spear] {S} put the {W} {IN}, and {V} took hold of the shaft with both hands, the way that you steady a ladder, and sat down, and did not let go.
{V} had shouted {vs} name and {vs} {vfa}’s, to show {ve} was ready. {S} waited until {ve} had finished, and answered {AT}.
Nobody ever had taught {VF} to cover that side. {S} saw it, and went in {AT}, with no anger at all, as you’d see to a gate.
[v_far] {VF}, who had come by so long a road to be standing there, met the {W} {AT}, and that was as far as it went.
{S} leaned on the {W}. That was all that it was, if you saw it: one {man} leaning, and {V}, who was in the way of it, kneeling.
{V} came on well, with {vs} weight behind {vm}, as {VP} had shown {vm}. The {W} was there first. It went in {AT}.
First in the rank there was {VF}. {S} struck {vm} {AT}, and the rank had a different first.
[spear] The {W} went {IN}. {V} looked along it to see who was holding the end of it; then, as if satisfied, slept.
{V} left a gap no wider than somebody’s hand, and {S} put the {W} there. A hand is enough for a door.
What {V} was going to do with {vs} arm half raised, no one will hear now. The {W} went {IN}, and {ve} lowered the arm.
{S} called out to {V}, not loudly, the way that you’d speak to a horse, and {V} turned, and the {W} went {IN}.
It was bad ground. {V} had one foot on a stone, {vs} eyes on the stone; and the {W} came in {AT}.
[!v_late !v_young] Nine years the war had gone past {V} on one side or other. {S} struck {vm} {AT}, and it stopped going past.
In went the {W}, {AT}, and out, with the sound of a foot leaving mud, and {VF} stood looking surprised at how little it was.
{V} had a friend on the left, and the friend had stepped back for a moment. {S} came in through the moment. It went {IN}.
{S} made the {W} say one thing and do quite another; and {V}, who was listening still to the first thing, was struck {AT}.
“Come on, then,” said {VF}. They were ordinary words, and they did to go out on. The {W} went {IN}.
{V} was pushed to the front by the men at the back, as it happens; and {S}, who’d been pushed there as well, was the quicker.
{S} took {VF} {AT}, and pulled, and the {W} came away, and what had been holding {V} upright went with it.
{VF} drew back {vs} arm for the stroke, and it opened {vm}, just as a door does. {S} went in {AT}.
[spear] One of them had to be first, and {V} was a brave {vman}. {S} set the {W} in {his} hip and let {vm} run on it. It went {IN}.
{V} called for {vs} brother. The brother was two spears away, and the {W} had gone {IN} by the time that he looked.
{S} struck without looking, they say, as you’d swat at a fly, and it went {IN}: {VF}, who had been going past.
For a moment they looked at each other, {S} and {V}, as men do when they meet on a narrow path; then one went by, and the other lay down with a hole {AT}.
{V} knew what {ve} was doing; be fair to {vm}. {S} knew it half of a heartbeat sooner, and that was {AT}.
[spear] The {W} is a plain thing, a tree with a purpose. It went in {AT}, and {VF} was the whole of its purpose.
[spear] {S} felt through the wood how it went into {V}, and stopped, and went in: it is told to the hands before anyone else.~
{V} had turned {vs} head to shout, “Here! They are here!” to the others. It was true. The {W} went {IN}.
`);

/** Sword and axe: the edge. */
export const CUT = L(`
{S} caught {VF} {AT}, and {ve} spun half about, like a {vman} who’s been called by {vs} name in a crowd, and went down.
The {W} came round with the whole of {H} behind it, and {V}, who had thought there was time, was struck {AT}.
{S} opened {VF} {AT}. It was not a good stroke, {he} would say so {self}; but it did what the good ones do.^
{V} got {vs} guard up a finger too late, and the {W} went by it and took {vm} {AT}, and a finger was all it had needed.
{VF} gave ground, as you should, and gave ground, and {vs} heel met a body. {S} struck {vm} {AT}.
There was one blow that {V} turned, and one that {ve} very near turned. The next one was {AT}, and nobody turned it.
{S} cut where the bronze left off. It is always a thumb’s breadth. It was {AT}, on {VF}, and a thumb’s breadth is plenty of room.
The {W} that had jointed an ox for the captains last evening went in {AT}, and into {VF}, and cared just as little.
{V} had blood in {vs} eyes, which was somebody else’s, and wiped it, and that was the moment. {S} struck {AT}.
{S} and {V} went round one another, twice round, like two dogs by a midden; then {S} had stepped in, and {V} was on {vs} knees, struck {AT}.
{VF} stood in the road of it. Down came the {W}, and the {PL} was the place that it came to.
Someone was shouting to {V} to look to the right. It was kindly meant, and too late. The {W} had come in {AT}.
Woodcutters know it, the stroke that goes in without jarring the elbow. {S} had one like that, and {V} was the place it was spent on.
{S} beat down {vs} arm, and stepped over it, close as a dancer, and let {vm} have it {AT}. That was {V}, of {VT}.
It took two. With the first {VF} was only astonished. The second was {AT}, and {ve} had stopped being astonished.
{V} had been sick in the night, and had come all the same, and said nothing. {S} struck {vm} {AT}. {vE} would have been better by evening.
{S} hit {V} {AT}, hard, on the way to another man; turned, to be certain; and saw there was no need to turn.^
{VF} cried out to a god, and by name, and correctly. {S} struck {vm} {AT}. The god had been looking at somebody else.
[!limb] The {W} went in {AT}, and it stuck; and {S} put a foot on {vm}, as you do with a wedge in an oak, and got it out; and {V} watched {him} do it.
{V} was quick, and had always been quick, and had always been told so. {S} was early. It came down {AT}.
If {ve} had ducked to the left, {V} would be an old {vman} now, in {VT}. {vE} ducked to the right, and the {W} took {vm} {AT}.
Down on {VF} it came, {AT}; and a {vman} who had never left anything half done was left there half way through a step.
{S} didn’t hate {VF}. It has to be said, for it’s so: there was no time to. The {W} went in {AT}.
{V} swung, and it would have been famous; it went past {Hs} ear with a noise like a sail being torn. Then the {W} came back, {AT}.
The edge went in {AT}, and {V} said, quite clearly, “Oh,” like a {vman} who remembers a thing {ve} had left on the fire.
Bronze will take any edge that you give it, and keep it a morning. {S} had sat late with the whetstone; and {VF} was struck {AT}.
[sunny] {VF} had the reach, and the better feet, and the sun at {vs} shoulder. None of it helped when the {W} came across and went in {AT}.
They were shoulder to shoulder and too close to swing. {S} let {self} be pushed, and went with it, and turned, and struck {V} {AT}.
{S} struck, and the {W} bit on bronze, and slid, and then was not sliding. It was {VF}. It was {AT}. {vE} said nothing.
`);

/** Arrows, and whatever is thrown. */
export const FLIGHT = L(`
[bow] The string spoke once. A long way off, {VF}, in the middle of saying something to somebody, had it {AT}.
[bow] An arrow has no opinion. {S} let go of it only. It went where it went, and {V} of {VT} was there.
[bow] {S} drew till the bronze touched {his} knuckle, and held it, and breathed, and let go of the breath and the string; and {V} was hit {AT}.
[bow] {VF} never saw who had done it. {vE} looked for him, left and right, almost politely, with feathers {AT}.
[bow] It is not far, for an arrow. To {V} it was all the way home. {vE} was struck {AT}, and sat down at once, to save time.
[bow] It went up, and it leaned on the air, and came down among hundreds, and chose. It was {VF}. It was {AT}.
[bow] {S} had allowed for the wind, and the distance, and which way {ve} leaned. {V} had allowed for no one. It took {vm} {AT}.
[bow] There was a hum like a wasp’s in a jar, and it stopped; and it stopped in {VF}, {AT}.
[bow] {V} had stooped for a strap that was loose, and stood up again into the arrow. {S} had been aiming at somebody taller.
[bow] Reed for the shaft, and a goose for the feathers, and bronze for the thinking. {S} loosed it; and {VF}, struck {AT}, was the end of that story.
[bow] “Who shot me?” said {V}. It was reasonable. Nobody told {vm}. {S}, who was reaching behind for another one, hadn’t looked up.^
[bow] They say that you don’t hear the one that is yours. {VF} had just said it, to cheer up a boy, and was hit {AT}.
[bow] {S} stood with the bow like a {man} at a window, and picked out {VF}, for no reason, for being in front of the sky.
[bow] The arrow went {IN}, and {V} took hold of the end and broke it off, neatly, and threw it away, and then lay down beside it.
[thrown] {S} threw. It had four men’s good wishes behind it, and flew a bit left, and {VF} was a bit to the left.
[thrown] The {W} left {Hs} hand, and was nobody’s; then it was {Vs}, and {ve} held it close to {vself}, {AT}.
[thrown] {S} ran three steps, and leaned back, and let go of the whole of {his} shoulder. {V} had it {AT} before {he} had caught up with {his} feet.
[thrown] {V} saw it come. That is the worst of a {W}: you can watch it. {vE} watched it grow larger and larger, and stop {AT}.
[thrown spear] There were ten men between them. The {W} went over the ten of them, nodding, and came down {AT} on {VF}.
[thrown sunny] {V} was well back, where it’s safe, with a hand up for shade. {S} threw, and the safe place was gone, and the hand stayed a moment.
[thrown] The throw was too high, and {S} swore at it; then a {vman} stood up on the bank to see better, and that was {VF}.
[thrown spear] It stood up in {V}, {AT}, and swayed there a little, as barley does. {vS} friends took a step from it, left and right, leaving {vm} room.
[thrown] {S} looked at {VF} the way that you look at a post you’re about to drive in; and then threw; and it took {vm} {AT}.
[thrown spear v_far] Ash from a hill that {VF} never had heard of, and bronze from an island {ve}’d never have visited, met in {vm}, {AT}.
[thrown] The {W} had been thrown the one way and then back again since the beginning. {S} threw it once more; and it stayed there, in {VF}.
[thrown stone] It was only a stone. It had lain in that field since there was one. {S} picked it up, and it ended {AT}, on {VF}.
{V} was hit {AT}, and put out a hand to the man on {vs} right, who mistook it, and clasped it, and felt it let go.
One moment {V} had a shadow, and leaned on {vs} own spear, and was bored with it. Then there was something {AT}, and {ve} was not bored.
`);

/** Club, maul, mace, stone in the hand; the shield; bare hands. */
export const WEIGHT = L(`
[swung] There is not much to know about {aW}: you lift it, and let it come down. {S} let it come down on {VF}.
[swung] It makes one sound on a door and another on men. {S} struck {V} {AT}, and it was the second sound.
[swung trunk] {VF} had good bronze, and the {W} did not go through it. It had no need to. It went in as a dent, and the dent was enough.
[swung] {S} hit {vm} {AT}, as you’d hit at a peg in hard ground; and {VF} was shorter, and swayed, and lay down.
[swung] Nothing was cut. {V} lay with no mark that a mother could point to, only the {PL} was a shape that it had not been that morning.
[head] The bone of the temple is thin as a cup. {S} found that out, and {VF}, the both of them, just at the same time.
[stone !thrown] The stone fitted {Hs} hand as though someone had made it for that, and for {V}. {S} brought it down {AT}, and then put it back where it was.^
[swung] Down came the {W}, and {V} got an arm to it; down, and the arm was no use; and then down, and it didn’t much matter.
[swung !v_woman] {V} was a big man. {S} hit him {AT}, and he stood for a time, as a wall does, to think of it; then came the whole wall.
[swung] It knocked {vm} clean out of {vs} name. There was {V}, who had been {VPs} {vson}, with {vs} mouth open, nobody’s, breathing, then not.
[shield] {S} had no room for a blade, so {he} used what {he} had, and that was the rim of {his} shield, and {V} had it {AT}.
[shield] The shield is for keeping things off, as a rule. {S} put {his} weight in behind it, and {VF} was kept off for good.
[shield high] Rim under jaw: it is done with the legs, like most of the things that are done well. {V} went up on {vs} toes, and came down on nothing.
[shield] {S} shut the shield like a door, and {V} was between it and what {ve} was leaning on. Somebody’s teeth were found after.
[shield] {VF} leaned on {Hs} shield from the one side, and {S} from the other, two men at a stuck door; then {S} pushed harder, and struck with the edge of it.
[shield] The face of a shield is as round as a loaf, and {S} gave it to {V}, {AT}, the whole of it, all at one sitting.
[shield] They were breast against breast, with the shields ground together like millstones, and {V} was the grain. {S} turned the rim over, and struck.
[hands] {S} had lost everything that you can hold, and had only the holding. {V} of {VT} was held till {ve} stopped.
[hands] It was close work. {S} got {his} thumbs where the voice is, and {V} looked up at {him}, nearer than wives look, and longer.
[hands] They went down together and rolled, and the one that got up was {H}. {VF} lay with {vs} head turned to see something over {vs} shoulder.
[hands !v_woman !woman] No bronze in it. {S} and {V} fought like two boys in a yard, with the breath sobbing out of them, until one was a boy and the other was nothing.~
[hands] {S} had learned how to do it on calves, with a knee in the back and a hand on the muzzle. {VF} was heavier; that was the difference.
[hands] {Hs} hands, that had never done anything quickly, did this. And then for a while they would not come open, and {V} did not mind.
[hands] You can feel someone’s life with your hands, like a bird in a cloth. {S} could feel {Vs}, and held on to it till it was still.
[swung] The {W} took {VF} {AT}. There was one long breath out, the kind that you hear when a man gets his boots off.
[swung] {V} had been laughing at something. {S} brought down the {W} {AT}, and the laugh went on for a little without {vm}.
[stone] {S} picked up a stone that two men would have argued about, and {VF} was under it.
`);

/** Heads and limbs. */
export const REAP = L(`
[behead] The {W} went in at the one side and out at the other, and {Vs} head was a thing by itself, and looked at the sky, and was puzzled.
[behead] {S} took off {vs} head. {VF} stood for a moment as though {ve} were thinking it over; and then the knees settled it.
[behead !v_woman !v_young] Off came the head of {VF}, with the beard combed that morning by someone, and rolled up against a man’s foot, and he shouted, and kicked it.
[behead] It went a surprisingly long way, the head of {VF}. The grass was quite short there. It stopped with its face toward {VT}.
[behead] {V} was saying a word. The {W} came across, and the lips finished saying it, down in the dust, and nobody heard what it was.
[behead] {S} swung flat, with {his} heel dug in, and the rest of it’s soon told: {V} was two things in the grass that had never been parted before.
[behead] When they came with the litter for {VF}, they brought back the one part, and went with a lantern, and brought back the other, and washed it.~
[behead] How much of a {vman} is above the neck? {VPs} {vson} was two arms and a good pair of legs, and a belt {ve} was fond of; and, over there, {V}.
[behead] The neck of {VF} had carried the yoke with two buckets, and garlands, and children. The {W} went through all of that.
[behead] There was a fountain where {V} had been talking. It sank, as they do when the spring has been stopped; and {S} had something, and held it by the hair.^
[behead] {S} took the head from {VF}, and for one whole breath the two lines were quite silent, as people are silent in front of a height.~
[behead] Here is the stroke that they’ll show with a stick by the fire for years: so, from the hip; and so; and {Vs} head was off, and so.
[behead] {V} lost {vs} head to the {W}. {vS} hands went up after it, both of them, quick, like a man’s when the wind has his cap.
[behead] A head is heavy. They don’t say that. {S} lifted up {Vs}, and set it down by {vm}, the right way, and went on.^
[behead] {S} cut, and the head of {VF} went by like a cock going over a wall, and the men who were nearest it ducked.
[behead] Just where the collarbones leave off, the {W} went across {VF}, and what {VP} used to lay a palm on, at night, to feel for a fever, was off in the dust.
[sever upper] The {W} went through {Vs} {PL}, and the fingers held on to the thing they were holding; nobody had told them.
[sever] {S} left {VF} less by {aLIMB}. {vE} looked for it, actually looked for it, there in the stubble, as though it could be put back.
[sever] Off at the joint went the {LIMB} of {VF}. It isn’t so easy as singers would have it. {S} had to work, and {ve} had to wait for it.
[sever upper] The {LIMB} that {V} lost had a ring on it, plaited of horsehair, the kind that a child makes. It went on being worn.
[sever lower] The {W} took the {LIMB} out from under {VF}, and down {ve} came on the other, still trying to stand on the thing that was gone.
[sever] {S} hewed through the {LIMB}, and {V} did not shout. {vE} said, to {vself}, in the voice that you use to a mule, “Now then. Now then.”
[sever upper] {V} had won prizes in {VT} for throwing, and this was the {LIMB} that {ve} won them with. {S} cut it off, and the grass had it.
[sever] The {LIMB} was off; and {VF} was a {vman} with a great deal to do in a very short time, and {ve} sat down to do it.
[sever] It fell with a clap on the stones. “That is mine,” said {V}, and reached for it; and {S} very nearly picked it up for {vm}.
[sever] The {W} came down at the {PL}, and the {LIMB} lay apart, very white on the one side. {V} watched it, the way you’d watch somebody leave.
`);

/** Through and through; and the belly. */
export const THROUGH = L(`
[impale] The {W} went in at the front, and {S} kept on walking, and {V} walked backwards in front of {him}, three steps, like a partner.
[impale] It went through {VF} and into the earth, and stood {vm} there, leaning, as you would prop up a vine that had cropped more than it could carry.
[impale spear] {S} had run {VF} through to the hand-grip, so that the two of them stood close as friends at a door, with the rest of the {W} out behind {vm}.
[impale] {V} was nailed. There’s no kinder way to say it. {vE} put both {vs} feet on the ground, and they would not be stood on.
[impale] In at the one side and out at the other the {W} went, and the light that had been on one side of {VF} came through on the other.
[impale] {V} climbed up the {W}, hand after hand, to get at {H}, and got there, and had nothing left to do there, and rested {vs} head on {his} shoulder.
[impale] They had to put feet on {VF} to get the {W} back, two of them pulling. It came; and {ve} gave a great sigh, as if {ve} were the one who’d been freed.
[impale spear] The {W} stood up out of {VF} like a mast, and for all that day men steered by it: left of the {VN}, they said, or right of the {VN}.~
[impale] {S} lifted. That is the terrible part. {VF} was off the ground, briefly, and lighter than anyone would have believed, and then heavier.
[impale !spear] The {W} went in to the hilt, and the hilt struck {vs} breastbone, and {S} was as close to {V} as a {man} is to {his} own brother.
[impale] {V} took hold of the {W} that was in {vm}, as if {ve}’d been asked just to hold it a moment, and stood there, and held it.
[impale] {S} struck {VF} from below, and {vs} own weight did the rest of it, coming down slowly, like somebody getting down into cold water.
[impale] Right through. When {V} fell backward, the point in the ground held {vm} up by a hand’s breadth, and under {vm} the grass was not bent.
[impale] “It’s through,” said {V}; and {ve} said it to {H}, as if one of them ought to know what to do next.
[gut] The {W} went across {VF} under the ribs, and {ve} looked down, and was in time to catch most of it.
[gut] {V} sat in the road with {vs} hands full, and tried, quite carefully, in the right order, to put {vself} back.
[gut] There’s a smell then that men who’ve dressed deer know, and don’t talk of. {S} knew it. {VF} had only just time to.
[gut] What {V} had eaten that morning was bread, and an onion, and olives. The {W} told everyone.
[gut] {S} opened {VF} as low as the belt, and {ve} said, “Give me a moment,” and knelt, and did not need the whole of it.
[gut] It is a wound that the healers just look at, and send for some water, and sit. {V} had it from {H}. There was nobody near {vm} with water.
[gut] {V}, holding {vs} belly, walked off a few paces to be by {vself}, as animals do, and lay on {vs} side in a dip of the ground there.
[gut] {S} cut upward. All that had lived in the dark in {VF}, and done its work there without thanks, came out to the light, and was useless.
[gut] The cut went from hip-bone to rib. {V} of {VT} took one step, and the step was a mistake; and {ve} lay with {vs} knees up.
[gut] {VF} bent over it, holding it in, with that look that you see on a woman who hears the child crying, and can’t, for a moment, get up.
[gut] {S} drew the {W} across and stepped back from the mess of it, minding {his} feet; and {V} looked at {vs} own.
[gut] The belly is where we keep fear, and the {W} let it out; for {V}, at the end, was not frightened. The men who were with {vm} all say so.
`);

/** The leap, the answer to a blow, the end of one already down. */
export const ART = L(`
[leap] {S} left the ground. That is all. There was {V}, looking level, at where {he} had been; and then {he} was coming down.
[leap] Nobody looks up. In the whole of a battle there’s nobody looks up. {S} came from there, and {VF} was under {him}.
[leap] Three steps, and something to go off from, and {S} was over the shields, with the {W} coming down like a tile from a roof, onto {VF}.
[leap] {S} sprang, and the {W} and the weight of {him} came down together on {VF}, {AT}, and the dust jumped.
[leap] For a moment {S} was higher than anyone there, and could see both the sea and the city. And then there was {V}.
[leap !v_woman] It’s a boy’s trick, to jump at a man; and {VF} had put up {vs} guard for a man’s. It came down {AT}.
[leap] Goat-fashion, all four feet in the air, went {H}; and {V} of {VT} broke {his} fall, and {his} fall broke {vm}.
[leap] {V} heard a shout in the air, and the air was where it was coming from. Then {S} had landed, and {ve} was beneath it.
[leap] {S} jumped, as you’d jump from a wall with the orchard’s owner behind you, not thinking, and struck as {he} landed, {AT}; and that had been {VF}.
[leap sunny] Down out of the sun came {H} with the {W} held in front like a torch, and {V}, who had squinted to see, had it {AT}.
[leap] They still show the place, and they pace it out, five of a tall man’s strides, where {S} had leapt, and the place where {V} was standing.~
[riposte] {V} struck first, and struck hard, and {S} took it and turned it, and in the same turn, like a mill-wheel, the {W} had come round, {AT}.
[riposte] It was {Vs} own blow, if you think of it. {S} only bent it, and gave it back to {vm}, {AT}.
[riposte] {VF} overreached by the width of a hand. {S} beat down the stroke, and went in past the hand, {AT}.
[riposte] Bronze upon bronze, a clear note, like a cup that is flicked with a finger; and while it was ringing {V} had been struck {AT}.
[riposte] {S} had seen it begin in {Vs} shoulder, before {V} {vself} had quite thought of it; met it, and slid down it, and struck {AT}.
[riposte] There’s a question you ask with a blade, and {V} had asked it. The answer was short. It was given {AT}.
[riposte] {V} hit nothing, with all of {vs} strength, and went on for a step into nothing, and there was {H} at {vs} shoulder, who struck {AT}.
[riposte] The stroke came that was meant to end {H}, and it rang, and slid off {him}, and ended {VF}.
[riposte] Catch and return: it is how they teach boys with a ball. {S} caught it, and {VF} had the return, {AT}.
[riposte] {S} gave back a step, and {V} took it, as anyone would, and it wasn’t a gift. The {W} was behind it, {AT}.
[riposte] {VF} would have had {him}, by rights. But the one edge met the other, and turned like a key in a lock, and it was {V} that was opened.
[riposte] Parry and thrust: there’s no time in between, there’s a crack that a straw would not go in. {V} fell into it.
[execute] {V} was down already, and looked up at {H} and at all of the sky that was round {him}. {S} did it quickly.
[execute] {VF} put up a hand. It was not to ask anything; more as you do when the sun’s in your eyes. {S} struck past it.
[execute] There’s a thing that is done for a horse, and they did it for {V}, who had had the same look for some time; it was {H} who did it.
[execute] On the ground {VF} said something. {S} bent down and listened, and nodded, and finished it. Nobody’s heard what was said.
[execute] {V} would not have lived. It is likely. {S} put the {W} down through {vm}, and leaned on it there with {his} eyes shut.^
[execute] The ground had {VF} already, and {S} only put the seal on it.
[execute] {V} was trying to get to {vs} knees. {S} let {vm} get to {vs} knees, since {ve} wanted it so; then the {W} came down.
[execute] {S} stood over {V} for as long as it takes to say this, and then {ve} was dead, and {H} was still standing there.^
[execute] “Do it,” said {VF}, and shut {vs} eyes, as you do for the healer; and {S}, who’d been hoping that {ve}’d say some other thing, did it.
[execute] {V}, on {vs} back, had got hold of some grass in each hand, to hold on to the world by. The {W} came down, and {ve} still had the grass.
[execute] {V} crawled. It was toward {VT}, more or less, though that’s many days off. {S} caught up at a walk.
[execute] With the {W} at {vs} throat, {V} gave {vs} {vfa}’s name, clearly, {VP}, and waited to see if it meant something there. It did not.
[execute] {S} made an end of {VF}. There’s mercy of that kind, and there is the other, and out there they look much the same.
`);

/** Short strokes for the long way round: strike, wound, fall. */
export const STRIKE = L(`
[pierce !flying] {S} struck {VF} {AT}.
[pierce !flying] {S} drove the {W} {IN}; and that was {VF}.
[pierce !flying] Next was {VF}. The {W} went {IN}.
[pierce !flying] {VF}, {aVN}, got the point of the {W} {AT}.
[pierce !flying] Then {VF} was in front of {him}; then the {W} was {IN}.
[hew !flying] {S} hewed at {VF}, and hit {vm} {AT}.
[hew !flying] {VF} was next, and the {W} took {vm} {AT}.
[hew !flying] {S} let the {W} go down, and it found {VF} {AT}.
[hew !flying] The {W} came down on {VF}, {aVN}, {AT}.
[crush !hands !shield !flying] {S} swung, and the {W} caught {VF} {AT}.
[crush !hands !shield !flying] The {W} fell on {VF}, {AT}.
[bow] {S} loosed, and the arrow took {VF} {AT}.
[bow] An arrow of {Hhs} went to {VF}, {AT}.
[bow] {S} sent an arrow, and {VF} received it {AT}.
[thrown] {S} threw, and the {W} took {VF} {AT}.
[thrown] {S} let fly with the {W}, and {VF} was hit {AT}.
[close] {S} killed {VF}, {aVN} from {T}.
[close] After that it was {VF}, {AT}.
[close] There {S} brought down {VF}, who came out of {T}.
[close] {VF} came in {his} way, and was struck {AT}.
`);
/** What the wound was, by place. */
export const WOUND: Record<string, readonly string[]> = {
  head: L(`All that was stored there, the way home, the names of the cattle, was spilled.
{vS} eyes stayed open, and stopped being for anything.
The whole of a house went dark at one breath, with the food on the table.`),
  face: L(`Not even {vs} mother, who’d know {vm} by the back of the head in a crowd, could have said who it was.
{vE} had been handsome, they say. They were careful to say it.
{vS} face was the thing that people had loved, and the bronze had not known it.`),
  neck: L(`The breath {ve} had drawn for a shout went out by the wrong door.
What {ve} was going to say next, {ve} took with {vm}.
{vE} put up a hand, as you’d settle a cloak-pin, and brought it down red.
It is not a wide road, the throat, and everything travels by it.`),
  shoulder: L(`The arm hung down then as if it belonged to somebody else.
{vE} reached with the other hand after the thing {ve} had dropped, for tidiness’ sake.
That is where you would carry a child, or a lamb, or a plough-beam.`),
  chest: L(`The heart, that had never once stopped to be thanked for it, stopped.
You could hear the air leave, as it does when a smith sets the bellows down.
{vE} breathed in, and found it was no use, and tried it again.`),
  belly: L(`That is a slow wound. {vE} had the time to think, and was seen to be thinking.
{vE} folded around it, the way that you’d curl round a child who is sleeping.
{vE} held {vself} shut with both hands, like a man with his arms full of apples.`),
  groin: L(`There is nothing that anyone does for that wound but to stay till it’s over.
Blood does not drip from that place, it walks out.`),
  arm: L(`{vE} looked at the arm, and the arm did not answer.
The blood came along to {vs} fingers, and ran from each of the five of them.`),
  hand: L(`There went the plough, and the reins, and the knot in the fishing-line.
{vE} had been clever with that hand; people had said so.`),
  thigh: L(`The big vein is there. It emptied {vm} out like a skin that is dropped by the well-side.
{vE} sat with {vs} leg straight in front, as small children sit, and grew pale, and leaned back.`),
  knee: L(`{vE} went over on one side, like a cart that has shed a wheel.
Knees are for praying and running. {vE} did not do either.`),
  shin: L(`It cracked like a stick that you break for the fire, and {ve} stood on the noise for a moment.
{vE} hopped, and it might have been funny, some other place.`),
  foot: L(`It is far from the heart. But {ve} stopped to look down, and there were others.
A small wound, a splinter’s wound, nearly; but nobody there was waiting for {vm} to mend.`),
  back: L(`That is the wound that they lie about afterwards, out of pure kindness.
{vE} fell with {vs} face to the place {ve} was going.`),
};
/** How a man falls. */
export const FALL = L(`
The dark came down over {vs} eyes like the lid on a jar.
{vE} took a good handful of ground, as though someone would ask {vm} to prove {ve} had been there.
{vE} lay there, and took up more of the field than {ve} had when {ve} stood on it.
[sunny] {vS} shadow ran up to {vm}, quick, like a dog, and lay down where {ve} did.
{vS} knees were undone like a knot.
The noise went away from {vm}, as a cart does that goes over a hill.
{vE} lay with one arm flung out, as you do for the cool side of the bed.
The dust settled down on {vs} eyes, and {ve} let it.
So {ve} was done with the cold and the lentils, and done with the spring.
[!v_lightly] {vS} bronze made one loud remark on {vm}, and then was quiet.
Somebody’s foot came down on {vs} hand, and it was not the hand’s business.
[cold] {vS} last breath stood in the air by itself, and was looked through, and gone.
It had been a long way to come for so narrow a place.
{vE} lay as the fallen lie always, a little untidily, one sandal turning.
The earth, which is patient, had {vm}.
Then there was one the fewer to answer when names were called over.
The world shut, that had opened for {vm} on a mat, among women, with shouting.
And {ve} was as old there as any man living will be.
{vE} went where the quarrels are over, and bread is not any use.
[river] The water went on round {vm}, making its plans for the sea.
[sand] The sand drank what it was given.
{vE} looked at the sky then with great attention.
{vE} did not get up. It is what the word means.
[night] There were stars, and {ve} had {vs} eyes open, and no use for either.
[storm] The rain fell into {vs} mouth, and {ve} did not swallow.
There was more of the day, and {ve} was not in it.
`);
