// Lines for everything that is not simply a killing: duels, mercy, rescue, the fight over the fallen, fire and gates,
// wounds, signs, gifts, games; how the singer’s man dies, and how the next one steps into the gap.
// Same marks as verse_kills.ts, but here a line leaves “he” meaning the singer’s man unless it ends in | (the other) or ~ (no one).
// {Q} {QF} {QT} {QX} {qe} {qm} {qs} is the next in the line; {PREV} the one before; {X} a sign, gift or contest in words.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

export const DEEDS = {
  disarm: L(`
{S} struck at the hand, not the man, and {Vs} {VW} went ringing away on the stones, and {ve} looked at {vs} hand, which was empty and stinging.|
The {VW} jumped out of the fist of {VF} like a fish, and was anyone’s.|
{V} was left holding air, in the stance that {ve}’d learned for the {VW}, and you’d have to have laughed, some other place.|
{S} caught the {VW} of {VF} just where it was weakest, and turned, and {ve} let go of it, as you let go of a pot-handle.|
There was {V}, with {vs} feet set apart, and {vs} jaw set, and nothing at all in {vs} fingers. The {VW} was down in the thistles.|
{S} took the {VW} away from {VF}, as you’d take one from somebody’s child: with a twist, and no temper.|
A blow on the wrist, and the {VW} was gone; and {V}, who had thought of it always as part of {vs} arm, was corrected.|
`),
  duel: L(`
They had cleared them a space, and both armies sat down on the grass round it, as if there’d be music. It was {H} and {VF}.
Nobody cheered. For as long as it lasted, the two of them, {H} and {VF}, were the only two men at the war.
They had nothing between them but ground, and they used it: {S} to the left, {VF} to the left, till the light didn’t know who to help.
[!lostduel] {VF} was the better, right up to the moment when {S} was. There’s no more to know about duels.
It lasted so long that a man in the front rank ate bread. {S} and {VF} did not see him. They’d got to the place where it’s quiet.
You could follow the whole of the fight in the dust, going round and around, like a tale that keeps finding its way to one place. That was {H}, and {VF}.
“What is your name?” {S} had asked; and {V} had told {him}, {vs} {vfa}’s as well; it seemed only right. So they fought, after that, by their names.
The heralds had held out their staffs, and they lowered them. After that nobody living had anything to do with it. {S} and {VF} went in.
{V} of {VT} fought like a {vman} with a house at {vs} back, and {S} like a {man} with a house very far off; and neither was wrong.
Each of them knew by the second exchange what the other had learned, and from what kind of teacher. {S} had learned later; {VF}, better.
It was {S} against {VF}. They had each of them walked out in front to the same sort of silence, and each heard {his} own feet.
`),
  duel_end: L(`
When it was over, the one who was standing there still was {H}.
Then it was finished, and {S} was still standing; and nobody could have said, for a moment, which side was meant to be shouting.
{V} went down. And the sound that came out of the one army then was a breath, and out of the other a shout.
And then {V} was down, and the whole of that circle got up off the grass.
At the end {S} stood over {V}, and could not remember the middle.
It was {H} that walked back. It is forty paces. They say that {he} took them as though they were stairs.
`),
  spared: L(`
{S} had {VF} under {his} foot, and the {W} drawn back; and {he} looked, and put up the {W}, and said, “Go home.”|
{V} had got hold of {Hs} knees. It is old, that, and older than armies. {S} stood like a {man} who’s been asked for the way in a language {he} half knew, and let {vm} get up.|
There were three reasons to kill {VF}. {S} could not think of the first of them. “Up,” {he} said. “Up. Get along with you.”|
[!v_woman !v_hero !v_young] And {he} let {VF} live. You may ask why. {He} was asked it that evening, and said that the man had a crumb in his beard.|
{S} stepped off {vm}. {VF} lay there, not moving, for fear it had been a mistake; and then ran, with one sandal.|
One the fewer to bury, from all of that day: {VF}. It was {H} who did the subtraction.|
“{VP}?” said {S}. “I once knew a {VP}.” It wasn’t the same one, it couldn’t have been; but the {W} had come down to {his} side, and {V} was walking.|
{V} had shut both {vs} eyes. When {ve} opened them, {S} had gone on, and the war had gone on, and {ve} sat in the grass with a beetle.|
{S} gave {VF} back {vs} life, as you’d hand back a cup someone dropped: with one hand, not looking, embarrassed.|
It is not much to sing of, a blow that was not struck. I sing of it. {VF} went back to {vs} people.|
“You can tell them that {NAME} did it,” said {S}, “or else tell them nobody did,” and let go of {vs} hair; and {VF} stood up.|
{S} held it there, just at the skin, and you could have said three or four names in the time. Then {he} took it away, and {V} of {VT} was breathing.|
{He} had killed, {he} would kill, and between the two, there, with the {W} at the throat of {VF}, {he} did not. It was like a warm day in the winter.|
[!v_woman !v_hero] {V} was a boy, with a few hairs grown on his lip that he must have been proud of. {S} sent him back with the flat of it.|
`),
  saved: L(`
{VF} was down, with a man standing over {vm}, blade going up. It did not come down. {S} had got there before it.
{S} put {his} own body in front of {VF}, and two things that had {Vs} name on them went by, very close, and were nobody’s.
[!v_doomed] There’s a {vman} in {VT} today, or the children {ve} had, because {S} looked round at the right time. That {vman} is {VF}.
[alive !v_doomed] {V} always said, after, {ve} hadn’t required it. {S} always said, after, that {V} was quite right. They said it for years.
{S} dragged {VF} away by the straps of {vs} armour, {V} swearing the whole of the way, and they fell in a ditch, and were living.
“Get up,” {S} said to {VF}, and gave {vm} a hand; and they both of them looked at the hand for a moment, and got on with it.
{VF} was as good as dead; that’s how they counted it. {S} went in, and came out with the whole of that sum on {his} shoulder.
[!v_doomed] If you ask {V} who {NAME} was, {ve} will show you the scar first; and then {ve} will show you the place where a second one isn’t.|
What had been coming for {VF} had a long way to travel, and {S} had a short way. That’s all that it was. {He} was nearer.
{S} took hold of {VF} by the hair and the belt, as you’d take a drunk friend from a feast, and removed {vm}.
{S} went back in for {VF}, whom {he} did not much like, as it happens. It didn’t come into it.
`),
  body_won: L(`
They had {VF} by the feet, and {vs} own people had {vm} by the shoulders. {S} got in the middle, and cut at the hands till the feet were let go of.
The dead are heavy, and slippery too. {S} got {VF} on {his} back and walked out with {vm}, and {vs} heels drew two lines in the dust all the way.
It is strange, to be killed for a {vman} who is dead. They were willing. {S} brought {VF} in, in the end, with {vs} armour on.
{He} would not have {VF} be left for the dogs. It was simple as that, and took most of the strength that {he} had.
“{vE} is dead,” someone said. “I can see that,” said {S}; and went in there again, and this time came out with {V}.
{S} laid {VF} down by {HOME}, and straightened {vs} tunic, and shut {vs} mouth for {vm}.
{VF} was washed by people who knew {vm}, because of what {S} did. It doesn’t sound much. There were kings on that plain who went without it.
They fought over {VF} as you’d fight for a well. {S} got both arms round {vm}. {vE} came away then, all at once, like a tooth does.
It took {S} the time that you’d take to plough one furrow, to go twenty paces with {VF} on {his} back; and it was the same sort of walking.
`),
  body_lost: L(`
{S} had {VF} by the wrist. And the others had more hands. And it went from {him}, the wrist, and the hand, and the ends of the fingers.
They got {VF} away. {S} could see, for a while, {vs} two heels, and the path that they left through the stubble; and then not the heels.
They lost {VF}. {S} took a handful of dust from where {he} was, and threw it out in that direction; it’s all that you can do.
They stripped {VF} over there, in plain sight, and were laughing, as people do laugh when they’re frightened. {S} watched it.
Nobody brought {VF} in. {S} told them at supper that nobody had; and then told them again; and they let {him} go on saying it.
Three times {S} went in for {VF}, and got a bit nearer each time; and the third time {he} got near enough to see that it was no good.
`),
  stripped: L(`
{S} took the bronze off {VF}. It was warm still, as pots are. {He} had not thought of that.
{S} had the armour off {VF}, and under it there was a shirt that some woman had darned at the elbow, with wool of a slightly wrong colour.
{He} knelt and undid all the straps of {VF}; and they were good knots. {V} had been careful that morning.
The gear that {VF} had come out in went back on another man’s arm. It had been {VPs}, once.
{He} took {VF} out of {vs} bronze, as you’d shell a nut; and the thing that was left was much smaller, and ticklish-looking, and white.
The armour of {VF} was good, and {S} took it. It fitted. {He} tried not to think about how well it fitted.
`),
  champion: L(`
{VF} was the one that {vs} people sent out when they wanted it settled. {S} settled it.|
The {FOE}s had been shouting the name of {VF} since the start of it, all on one note, like a man hauling rope. Then they stopped.|
Everyone knew {V} of {VT}; you were shown {vm} at first, like a cliff or a harbour. {S} brought {vm} down. There was sky there.|
Children had been named for {VF} already. {S} put {vm} down in the dust, and a sort of a groan went away through the {FOE}s, right to the back.|
[!who] They were calling for someone to go for them all; and they looked, as men do, at their feet; and then {S} heard {his} own name, and {his} own voice.
`),
  aristeia: L(`
Then it came on {him}, the thing that they pray for and shouldn’t. The edges were clear. There was plenty of time. There was nobody like {him}.
And for a while {he} was more than {his} mother had made. There was light round {his} hands, and men gave it room, as they give a fire room.
There is a light that gets into someone, and some call it Ares, and some call it Pallas. The ones who have had it look down at their hands, if you ask them.
[n] {S} went through {N} of them. Nobody ever could say in what order, and {he} could say least of them all; {he} remembered some birdsong.
And the god put {him} on like a glove. You could see that the reach was not {his}, and the breath was not {his}, and the face was, and terrible.
If you were standing there you would have said that the sun was behind {him}, whichever way round {he} was facing.
It was not rage. They will tell you it’s rage. It was {S}, with each thing in its place, like a kitchen, and nothing to hurry for.
`),
  streak: L(`
{Ncap}, and one on the next, and {S} never once in the time drew a breath to the bottom.
It was {N} before there was anyone thought of {him} singly. By then they had seen that it was the one {man}, and were making a space round {him}.
{Ncap} went down there, as fast as you’d snap beans for supper, and lay with their legs across one another’s, like dogs in a cold room.
That made {N}, without {his} once moving {his} left foot more than a pace.
You could count {N} of them after, and see how it went by the way they were lying: here quick, and here not so quick, here with some trouble.
`),
  last_stand: L(`
By then {he} was last of {his} rank. {He} looked to the left for a friend, out of habit, and put {his} left foot back instead against something.
[n] There were {N} in front of {him}, then, and nobody either side. “Well,” said {S}, “one of you’ll have to be first.” It was like that at weddings.
All of {his} friends had lain down. {S} stood there among them, like someone who’s come to the feast at the wrong hour, and will not go home.
[n] {Ncap} against one; and the {N} of them stopped, since the one was not doing what one ought to do. {He} was coming toward them.
The place {he} was holding was no longer part of a line. It was only a place, and {he} held it. {He} had been told to.
When you can’t go to the back, it’s surprising how simple the front is. {S} found it was simple.
There was nobody left to look brave for. {S} noticed it, and it made no difference, and that was a great surprise to {him}.
`),
  gate: L(`
At the gate, where the timbers are dark with the shoulders of men, {S} put {his} to it; and it went the way that {he} pushed it.
There were hands on that gate from both sides, and the oak had been grown for a quieter purpose. {S} had the last of the shoving.
The thing with a gate is that somebody must be the one who is under it. {S} was. It groaned, and it did as {he} wanted.
[!v_held] They were calling the time for it, one, and then two; and at three {S} was in it up to the neck; and it moved like a tooth does.
What a gate knows is one thing, and {S} was at it with {his} back, and the whole of the war stood and waited to see if it knew it.
`),
  wall: L(`
{S} was up on the wall when it mattered. You could see the smoke of both kitchens from there, if you had any time to.
There’s a stone at the top of the wall that is worn to the shape of a hand. {S} put {his} in it. {He} wasn’t the first one, and wasn’t the last one.
A wall is a line that somebody drew, and said, “Mine”. And {S} stood on the line, and for some time it wasn’t so certain.
On top of the wall it is windy, and narrow, and nobody passes politely. {S} stood there; and those who came by there went down again, quicker.
`),
  ship_burned: L(`
{S} put the fire to it. Pitch wants to burn; it’s been waiting for years, in the seams, in the dark, to be asked to.
The ship took. The oars went up first, like a row of old men getting hurriedly onto their feet, and then she did.
A ship is a hillside of pine trees that somebody talked into swimming. It burned like a hillside. {S} stood with {his} hand up, against it.
And the eye on the prow of it looked at {S} through the smoke, till the paint of it blistered, and slid, and it seemed to be crying.
There went a man’s way home to his children, with resin, and crackling. {S} threw in the torch, and {he} did not feel cheerful or sorry.
`),
  ship_saved: L(`
{S} beat at the flames with a cloak, with {his} hands, with whatever there was; and the ship, black already, was no blacker after.
The ship was alight at the stern, and {S} got the sand on it, handful by handful, like someone who’s burying something {he} loves.
They made a long line to the water, with helmets for buckets. {S} was the end that was nearest the fire. When it went out it hissed at {him}.
She did not burn. There’s a plank that you still can put two fingers into, that {S} stood in front of. The rest of her’s sound.
`),
  rout: L(`
Then something went out of the {FOE}s. One man had looked over his shoulder; and then it was all of them looking; and then it was shoulders.
{S} shouted, and what had been men with their faces to {him} were men with their backs to {him}. No one could say who had started it.
They broke. It’s a sound, though there’s nothing that breaks: it is shields being dropped, and the breath of a great many people.
The {FOE}s were an army; and then they were hundreds of separate men, every one with a good reason to be elsewhere.
They ran, and {S} after them, whooping. {He} hadn’t known that {he} could make such a noise, and {he} didn’t much like it.
`),
  wounded: L(`
[who] {V} had marked {him} {AT}; and {he} wore it the rest of the time like a thing that {he} meant to return.
Something had hit {him} {AT}. {He} noticed it late, in the way that you notice it’s raining.
[who] {VF} got the {W} in, {AT}. It hurt about as much as {he}’d always supposed that it would, which was interesting.
{S} had a wound {AT}. {He} talked to it, low, through {his} teeth, as you talk to a mule, and it came along with {him}.
[who] The {W} of {VF} drew blood from {him}, {AT}. {S} looked at it, and it was {his}; you forget, with so much of it round, that you’ve some of your own.
They had opened {him}, {AT}. {He} stuffed in some wool, and some words, and stood up with the rest of them.
[who] {V} had got {him} {AT}, not deep, and they both of them seemed to be thinking the same thing: a little bit more, and that would have been it.
There was blood in {his} sandal by now, from a place {AT}, and each time {he} stepped {he} could hear it.
`),
  omen: L(`
There was a sign: {X}. And nobody wanted to be the first one to say whose it was.
And it was then that they saw it: {X}. The seers explained it all, after, and both sides had good ones.
{X}: that was all. But a man near {him} opened his hand, as you do for the first drop, and shut it.
Some of them looked up: {X}. And some never saw it. They all fought the same.
{S} saw {X}. {He} did not believe in such things; and {he} shifted {his} grip.
`),
  gift: L(`
Somebody gave {him} {X}. You would carry a thing like that, too, if you had been given it that day.
{S} had on {him} {X}. It weighed almost nothing. {He} touched it, from time to time, as your tongue goes to one tooth.
{S} had been given {X}. {He} said it was foolish, and put it away with great care.
{X}: that was what they had put in {his} hand. {He} did not ask why it was {him}; and they would not have told {him}.
`),
  funeral: L(`
They burned {VF}. {S} had to go twice round the pyre with the torch, since it was damp wood, and would not be hurried.
They gave {VF} to the fire, with oil, and a jar of the good wine, and stood where the smoke wasn’t; and it kept following.
There is a mound for {VF}. {S} carried stones for it, choosing them, turning them over, as though {ve} were likely to notice.
They called out the name of {VF} three times. It is so that {ve}’d know which was {vs} way. {S} had lost {his} voice, and just moved {his} mouth for it.
{S} combed the hair of {VF}, and combed it again. It had dust in, and some of it didn’t want ever to lie flat.
`),
  race: L(`
They had games. {S} ran, and was first round the post, with {his} mouth open, laughing; you’d have thought {he} was running from nothing whatever.
{S} won the race. It’s a queer thing, to run on that ground just for running, and leap over nothing, and come to a rope and be hugged there.
On the flat of the sand {he} ran as you do when you’re nine and it’s evening. {He} won it. They gave {him} a goat, and it bit {him}.
{S} was the quickest. {He} said {he}’d had practice. They all of them laughed at it, more than the joke would have warranted.
`),
  contest: L(`
There were games, and {S} won {X}. For the whole of an afternoon nobody died of it.
{S} won at {X}, and they gave {him} a cauldron with feet, which {he} had no idea what to do with, and slept with an arm round.
And there was a day when the worst that could happen was losing at {X}; and {S}, who did not lose it, was carried round, waving.
At {X} there was no one could touch {him}. Both of {his} hands were in front of {him}, open, with nobody’s blood on them.
`),
} as const;

/** How the man we follow dies. {V} is the killer. A line here leaves “he” meaning the dying man. */
export const FELL = L(`
[who] It was {VF} who did it, {aVN}, with {aW}, {AT}. {S} had been looking at somebody else.
[who !bow] Then there was something {AT}. {S} put down a hand to it. {V} had already gone on, and was shouting at somebody.
[who !bow] {VF} had been waiting, as you’d wait to get through a gateway. {S} stopped for a breath, and was struck {AT}.
[who !bow] {V} of {VT} came from the left. {S} had {his} mouth open to say so, and said it; it came out as breath, for the {W} had gone in {AT}.
[who] And then it was {Hs} turn. There’s no more to it. {VF} had the {W}, and it went in {AT}.
[who !bow] {S} knew. There’s a look that the other one has, and {VF} had it. The {W} went in {AT}. {S} said, “Well, then,” and knelt.
[who !v_hero !v_woman !bow] The one who killed {H} was {VF}, of {VT}. He was very young, and was sick after, holding on to the {W}.
[who bow !v_hero !v_woman] The one who killed {H} was {VF}, of {VT}. He was very young. When he saw where the arrow had gone, he looked round for somebody older.
[who !bow] {S} was tired. That’s all that it was: the guard had come down by the breadth of two fingers, and {VF} put the {W} there.
[who killer] What {S} had been doing to others, {VF} did to {him}; and it went in the same way, {AT}.
[who !v_hero] {VF} never knew who it was {ve} had killed. {vE} wiped off the {W}. It was {NF}, of {HT}. Somebody ought to have told {vm}.
[who] {VF} struck {him} {AT}; and {S} sat down with {his} back to a stone there, as if it were evening, and watched it go on for a little.
[who !bow] There were two of them. {S} took the one of them, as you must do; the other was {VF}, and the {W} went in {AT}.
[bow] It came from a long way away, out of no one: an arrow. {S} looked at the feathers, {AT}; and they were well made.
[bow who] {VF} had let go of an arrow, and had {vs} hand out for the next one. It’s there that this stops; for {S} had it, {AT}.
[bow who] {S} had got through all the edges there were. Someone, {VF}, standing well back, let go of a string; and it was {AT}.
[bow] {S} heard it. It’s wrong what they say, that you don’t. It said {his} name, almost; it was {AT}; and the rest was a long way below it.
[thrown who] It was thrown at another man. That’s how it goes. It was {H} that it came to, {AT}; and {VF} never claimed it.
[crush who] {VF} brought down the {W}, and it landed {AT}; and a great many things that {S} knew were not known any longer.
[hew who] The {W} came round wide, in the hands of {VF}, and {S} saw the light run the length of it; that was as far as {he} got. It was {AT}.
[nowho] Nobody saw who it was. There was dust, and then {S} was not standing; and when it had cleared there was still the place, and it was empty.
[nowho] How it was done no one told me. I asked, and was given a shrug and a cup, and the name of a man who might know, who was dead too.
[nowho] It was one of a number of blows, and the others had missed. It was {AT}. There’s no name goes with it. {S} stood for a moment, and didn’t.
[fire] It was fire. {S} had gone in to it once, and come out again. That would have done; no one asked for it. {He} went in again.
[fire] The smoke had {him} first, as a kindness; the fire came later, and found that there wasn’t much left there to argue with.
[fall] {S} went off the edge of it. People below there said {he} seemed to be taking {his} time, and that {he} didn’t call out.
[fall] It was height that had {him}, and nobody’s hand. There was air, for a time, and a great deal of light; and the ground, which is patient.
[water] The river had {him}, after it all. It came up round the bronze, and was stronger than {he} was, and had the whole mountain behind it.
[water] {S} went under. Bronze is no friend in the water. They saw a hand, open, and thought it was waving, and somebody waved to it.
[bow nowho] It was an arrow. There’s nobody’s name on an arrow. {S} sat down, as though {he} had been meaning to sit for some time now.
[bow nowho] Somebody loosed, over there, at the whole of them, not at a person. {S} was the person.
[fire] There was fire on both sides, and {S} went the way that looked shorter. It was, and there wasn’t a door there.
[fire] They could hear {him} in it. {He} wasn’t in pain, they decided. They’d all of them heard {him}, and that was what they had decided.
[fall] {S} put {his} foot where the wall was, and that was the end of the wall there. The sky had been leaning on nothing.
[fall] There’s a sound that comes up, from the bottom; the ones who were up there kept waiting to hear it, and heard it.
[water] They found {him} a long way down, where the river gets tired, with {his} hair going to and fro, gently, like weed there.
[water] {S} had crossed it so often. The river, that day, was not crossed; it was in a bad temper, and {he} was in armour.
[wheels] The horses were nobody’s then; they had lost him some way back, their driver; they went where the noise wasn’t; {S} was there.
[wheels] A chariot’s light. You can lift one yourself. But it’s two horses also, and all of the hill that they came down; and {S} was under it.
[wheels] It was wheels. There’s a noise, and you think it is somewhere else. {S} did; and the horses had no more to do with it, really, than {he} had.
[induel !bow] In the end it was {S} who was late, by the width of a breath. {VF} had the {W}; it was {AT}.
[induel] And then there was one on {vs} feet, and it wasn’t {H}. {V} stood there looking. It had gone in {AT}.
[induel !bow] {S} had the last stroke all ready, and {V} had the one that came just before it. The {W} went in {AT}.
[induel !bow] One of the two of them has to. They’d both of them known it. {VF} held {him} up for a moment, and lowered {him}.
[induel !bow] It was even, and even, and even; and then it was {H} on the ground there, and {VF} with the {W}, and both of them breathing.
[who] So it was {V} of {VT}. It might have been any of twenty. It was {AT}, with {aW}, on a day like the others.
[who !bow] {S} had just turned to say something. No one knows what. It was {VF}, and the {W} went in {AT}, and they never did hear it.
[who] What stopped {him} was small, when you saw it. {VF} had {aW}, and it went in {AT}; you could cover the place with a hand.
[who !bow] {VF} was not even the best of them. That’s how it is with it. {S} stepped on something that rolled, and the {W} went in {AT}.
[who !v_hero] {V} had been hanging back most of the day there, and came up at last, for shame; and the {W} went in {AT}, and there was {S}, kneeling.
[who !bow] {S} beat the first stroke down, and the second. {VF} had one more than {he} had. It went in {AT}.
[nowho] They found {him} there afterwards, one of a number, all lying the same way. Nobody could tell you which one of them went before which one.
[surge] It wasn’t a man, it was all of them. {S} was there, like a post in a flood, and the flood was still rising; and then there was only the flood.
`);
/** The one who will do it, before he does. What follows is told from his side of the spear. */
export const FELLER = L(`
The one who was coming was {VF}, {aVN}, out of {T}.|
And here came {VF}, {aVN}. {VT} had sent {vm}.|
I have to tell you of {VF} now. {vE} came out of {T}.|
There was {aVN} there, {VF}. {vE} wasn’t looking for anyone special.|
Somebody had to be facing {him}. It was {VF}, {aVN}.|
Look for a moment at {VF}, {aVN}, out of {T}.|
And on the far side was {VF}; and {ve} had a {vfa} as well, and a town, which was {VT}.|
{V} is the next name. {VF}. {vE} came out of {T}.|
The day had a {vman} in it called {VF}, {aVN}, and all of it seemed to be leading to {vm}.|
{VF} had been walking toward {him}, if you look at it, all of the way out of {VT}.|
[v_hero] It was {VF}. There were others in between, and they got out of the way of it.|
`);
/** Last things: one sentence or two after the blow. */
export const LASTLY = L(`
{S} thought about water. The dark had come up to {his} knees, and then it was over {his} head.
The last thing {he} saw was an ordinary thing: it was somebody’s hand, and a strap, and some grass.
{He} said a name. There are three who each swear that they heard it, and each of them gives you a different one.
They say that {he} asked who was winning. And nobody there could have told {him}. They told {him}, “We are.”
{He} tried to get up, as you do when you’ve slept past the time, and was told, “It’s all right. Lie still.”
There was something {he} still had to see to. You could see it go by in {his} face, and get smaller.
{His} breath went out as a guest does, who stops at the door to say one more thing, and then doesn’t.
{His} hand went on closing and opening, like a cat’s paw in its sleep; and then it had stopped it.
[killer] The dark that had covered the others for {him} had been keeping a piece of itself, and here it was.
[killer] And {he}, who had heard it so often, was hearing it now from the inside.
So {S} went down by the road that has so many footprints on it, and all of them going.
And {S}, who had never much liked being looked at, was looked at, and didn’t mind.
The ground came up, just as it comes to a child who’s been running, and held {him}.
{He} lay with {his} cheek on it, listening, just as you’d listen for horses.
{He} was rather polite to them, those who were kneeling there; {he} tried to move over, and make a bit more room.
It’s strange what the mouth does. It laughed. There was nobody near who had said anything.
The sky was all there, to the edges. {He} looked as you look at a house you are leaving.
{He} took hold of somebody’s wrist, and it wasn’t a friend’s, and they stayed like that.
The noise was still there, but it wasn’t {his} noise now; it was like hearing the neighbours.
{S} had thought it would be a much louder thing. It was like the moment when millstones are stopped, and you hear that they had been going.
“Is it bad?” {he} asked them. They told {him} it wasn’t. {He} thanked them. {He} always was easy to talk to.
Then {he} was heavy. Whoever was holding {him} noticed it, all of a sudden, as you do with a child that has gone off.
{He} did not say one thing worth the repeating. {He} asked for some water. They brought it; and stood there, with water.
There went, all at once, all the songs that {he} knew, and the way to the spring, and which board in the floor creaked.
You would have thought {he} was listening. Somebody bent, and spoke louder. And somebody else took the shoulder of that one.
[!woman] {He} wanted his mother. They nearly all do. It is left out of songs, and I’m putting it in one.
`);

/** From one life to the next. {H} is the one who has fallen. */
export const PASS = L(`
The gap was as wide as a {man} is. {QF}, of {QT}, had been standing behind it, and looked at it, and was in it.
Someone had to. {QF} was next. That is all that it means, to be chosen. {qE} came out of {QX}.
{QF} stepped over {H} as you step on a stair when a child is asleep on it, sideways, and carefully; then {qe} was facing the front.
No one gave {QF} an order. The shield on {qs} left wasn’t there now, the cold was; and {qe} moved up into the cold.
{QF}, of {QT}, hardly knew {H}, except to have borrowed some salt from. {qE} took up {his} place, and {his} quarrel.
“{NAME} is down,” someone said; and the one who was next to him, {QF}, from {QX}, said, “Yes, I can see that,” and moved up.
And the line closed. It does it the way that the sea does. The part of it closing was {QF}, who came out of {QX}.
The place did not stay empty as long as it takes to say “empty”. {QF}, of {QT}, had it, and all of {his} enemies with it.
{QF} had been counting, as everyone counts in the second rank: one more, and then me. Then {S} fell, and {qe} had come to the end of it.
Now it was {QF}, and {qe} came out of {QX}. {qE} had always supposed that there would be more warning.
They did not choose {QF}. {QF} was the one who was standing there. Afterwards they will call it some other thing.
{QF} had thought about this, in the night, all of it: what {qe} would do there, and shout. And {qe} stepped up, and shouted, and it was not words.
There was a place in the line with the warmth of {H} still in it. {QF}, of {QT}, got in, like the next in a bed.
{Q}, {QPs} {qson}, did not look down. It is what they had told {qm}. {qE} looked down. And then {qe} looked up, and was one of the front rank.
After {H}, it was {QF}, from {QX}, who’d been telling a story, and stopped it, and never went back to it.
“Mine,” said {QF}. {qE} meant the place. It was said in the same sort of voice as you’d use for a cup or a blanket.
{QF} came up in {his} room. It’s the rule of that place that it’s never let stand: there’s a {man} in it; then there’s a {qman} in it.
Nobody there had an hour to spare for {H}. The one who would mourn {him} was {QF}, and {qe} would do it tomorrow, and stepped into line.
That was the end of {H}, and so the beginning of {QF}, of {QX}, who’d have let it wait.
{QF} had hold of {his} cloak, to pull {him} away from there; then had to let go of it, since there was nobody else now in front of {qm}.
Behind everyone in the front there is someone who has a hand flat on his back. Now {QF} had the front, and a hand on {qs} own back.
[qhero] And then there was shouting, and men getting out of the way, left and right. It was {QF}.
[qhero] What {S} had been holding {Q} held; and it has to be said, held it easily. That’s what a hero is for. It was {NAME} who had held it till then.
[qsaved] {QF}, whom {S} had pulled out from under a blade not so long before, had {his} place now; and would have been happy to give it back.
[qsaved] It was {QF} who came up, that same {Q} whom {he} had saved. {qE} stood where {S} had stood. It was the only way there was to thank {him}.
`);

/** Threads: what one deed has to do with another. Sung just before the deed. */
export const KNOTS = {
  avenge: L(`
Now, it was {VF} who had put down {PREV}. {S} had not lost sight of {vm} since, any more than you lose sight of a boat with your son in it.
{S} went past two who were nearer, and both of them wondered at it. {He} wanted {V}; for {V} was the one who’d killed {PREV}.
You will remember {VF}, who had put an end to {PREV}. {S} did.
“That one is mine,” {S} had told them; and nobody asked {him} the reason, for all of them there had seen {V} standing over {PREV}.
There’s a debt that you pay, and it does no one good, and you pay it. {V} had killed {PREV}, and {S} had come for {vm}.
There was still some of {PREV} on {Vs} arms. {S} saw it. {V} saw {him} see it, and set {vs} feet for {him}.
{PREV} had been killed by {VF}. The song hasn’t forgotten it. Neither had {S}, who was coming now.
They will tell you that no one can find a man twice in a battle. {S} found {VF}, who’d killed {PREV}, by the way that {ve} walked.
{V} was tired. It is work, killing men; and one of them had been {PREV}. {vE} looked up, and there was somebody else in the same place.
`),
  forgive: L(`
It was {VF}, who had killed {PREV}. {S} knew it. There wasn’t a man there who would have said anything, either way.
Now, it was {V} who’d put down {PREV}; and {S} had been saying the name of {vm}, all day, like something to chew on.
`),
  settle: L(`
{V} had already drawn blood from {him} once. {S} had been looking for {vm}, to discuss it.
It was {VF}, the same one who’d marked {him} before. They both of them seemed to be pleased at it.
{Hs} wound knew {VF} before {he} did. It was {ve} who had given it to {him}.
There was {VF}, who had cut {him}. You’d think there’d be anger. It was more as when somebody’s borrowed a tool, and you see him.
{V} had hit {him} before, and had thought that was all there was to it. {S} had been thinking of it rather longer.
`),
  mercy_repaid: L(`
And it was {V}. Yes. The same one {he} had let up off the ground, and had told to go home. {vE} had not gone.
You have heard the name: {VF}. {S} had had {vm} under {his} foot, and had let {vm} stand up. It was {ve} now.
It would be better if it had been somebody else. It was {V}, whom {S} had let go. I’m not told if they knew one another.
`),
  mercy_wasted: L(`
{VF} had been told to go home. {S} had let {vm} off once. But {ve} had come back, as they do; and they met there.
There was {V} again; the one {S} had let live. It was like when you meet someone twice on one stair, and there’s nothing to say to them.
`),
  brothers: L(`
If you have heard {vs} {vfa}’s name in this song before, it’s because there were two of them. This was {VF}.
{VF} had come running to look for {vs} brother. {vE} found him. {S} was still there.
`),
  neighbours: L(`
{V} also was from {VT}. It is not a large place. They’d have drunk at one well, and thrown sticks for the same dogs.
That was a bad day for {VT}, when they heard. For here was another one: {VF}.
`),
  namesake: L(`
{V} was a {vson} of a {VP}. So was {S}; not the same one, of course. But they both would have looked round, if someone had called it.
`),
  hero_falls: L(`
And now I must tell you a thing that I shouldn’t have been believed in, if there had been fewer to see it.
There was a space round {V}, wherever {ve} went, that nobody walked into. {S} walked into it.
[!spared] You will not find it in any of theirs, how it was that {V} came to be killed, or what sort of a person had done it.
[!spared] It’s singers who kill men like {V}, as a rule, and with gods in it. This was a morning’s work. This was {H}.
{V} was a name that they frightened the recruits with. No one had said to the recruits that {ve} would be out of breath also.
Everyone there was looking at {V}. They had been all the time. So they all saw it.
`),
  hero_kills: L(`
It was {VF}; there’s some honour in that, so they say, who have not had it.
People got out of the way on both sides then; and there at the end of the lane that they made was {VF}.
When it is {V}, you have time to remember the things you have heard about {vm}. They were true.
`),
  former: L(`
It was {VF}, the same one whose place {S} was standing in.
{V} had held it before {him}, that place in the line; and was lying in front of it still.
`),
} as const;

/** The singer turns, and speaks to the dead man instead of about him. */
export const VOCATIVE = L(`
You, {V}, {VPs} {vson}, what were you doing there? {S} asked you that too, with the {W}, and you answered as well as you could.~
And you, {V}. I had hoped that the song would go round you. You came out of {T}. {S} struck you {AT}, and you said, “No,” quite reasonably.~
{V}, if I could put you one step to the left, I would do it. It isn’t a thing that a singer can do. The {W} went in {AT}.~
{V}, you had one foot on a stone, and you looked very much like somebody’s brother. {S} struck you {AT}. You still do.~
{V} of {VT}, I say it to you, since nobody else there had time to: you did it quite well. It was quick. It was {AT}. That was all of it.~
{V}, they have told your {vfa} by now; it took them till autumn. {S} struck you {AT}; and they told {VP} that it did not hurt you.~
What did you see, {V}, that made you look up then? The {W} was already there, {AT}. I have thought that it may have been swallows.~
You had the whole of the field to be in, {V}, {VPs} {vson}, and you chose that bit of it. {S} was there, and you had it {AT}.~
{V}, you don’t know me. I’ve not found a soul out of {VT} who’d tell me your colouring. I’ve put you down as you were: struck {AT}, falling forward.~
I would have left you out, {V}; there are plenty without you. But you had been given a name, and somebody called you it, mornings. {S} struck you {AT}.~
You were not even looking at {H}, {V}, {VPs} {vson}. You were watching the hill for some reason. The {W} went in {AT}, and the hill was still there.~
And {V}, you who had taken such trouble to come there from {VT}, {S} struck you {AT}; and it took no trouble at all.~
{V}, nobody’s going to say that you ran. You were struck {AT}, with your eyes open. {S} could have told them; and never did tell them.~
`);
