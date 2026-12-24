// Short lines for the moment itself, for the dead, and for the black screen; and what came of it afterwards, for the ends of songs.
// Marks as in verse_kills.ts. {S} may be “you”, so its verbs are written give{s}, {is}, {has}.
import type { DeedKind } from '../deeds.ts';
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

/** One line on the screen when it happens. */
export const SHOUTS: Record<DeedKind, readonly string[]> = {
  kill: L(`
{V} of {VT} is down.
{V}, {VPs} {vson}, will not get up.
That was {V}. {vE} had come from {VT}.
{V} has it {AT}, and is quiet.
{VT} has one {vman} the fewer.
{V} folds up, like a tent with the pole gone.
There was {V}, and now there is a place in the grass.
{V} says one word, and it is not a word.
One the fewer to answer when they call the names.`),
  behead: L(`
{Vs} head goes one way, and {V} the other.
There goes the head of {V}.
{V} of {VT} is two things now.
{V} has no more use for a helmet.
The grass is not used to being looked at like that.`),
  sever: L(`
The {LIMB} is {Vs}. It does not know yet.
{V} will be lopsided among the shades.
That was {Vs}, that {LIMB}. {vE} had plans for it.
Bronze through the {LIMB}. {V} sits down to think.`),
  gut: L(`
{V} is holding {vself} together with both hands.
It is out in the light now, all that was dark in {V}.
Everyone can see what {V} had for breakfast.
Under the ribs, and along. {V} kneels.`),
  impale: L(`
In at the front of {V}, and out at the back.
{V} is pinned like a hide to a door.
There is daylight in {V}.
Through. {V} looks along the {W} to see who is there.`),
  execute: L(`
{V} looks up. That is the last of it.
The ground had {V} already.
It is over for {V}. {S} {is} still standing there.
A thing you do for a horse. {V} had asked with {vs} eyes.`),
  leap: L(`
Down out of the air, onto {V}.
Nobody looks up. {V} did not.
For a breath {S} {is} higher than all of them.
{S} land{s}, and {V} is underneath.`),
  throw: L(`
The {W} goes over a great many heads to reach {V}.
A long throw. {V} watched the whole of it.
{V} thought that was far enough back.
It leans on the air, and comes down on {V}.`),
  shot: L(`
Reed, goose, bronze; and {V} at the end of it.
{V} looks round to see who did it.
One breath let go, and {V} drops.
The string hums. Over there, {V} sits down.`),
  riposte: L(`
{S} give{s} {V} {vs} own blow back.
{V} struck first. It is not the same as well.
Caught, and turned, and returned. {V} is down.
It was {Vs} stroke. {S} only finished it.`),
  disarm: L(`
{V} looks at {vs} empty hand.
The {VW} goes ringing away over the stones.
{V} has nothing left now but the stance.
{Vs} {VW} is anyone’s.`),
  shieldkill: L(`
The rim does it. {V} is down.
A shield is a door. {V} was in the way of it.
Oak and hide, and {V} under them.
There was no room for a blade. There was room for that.`),
  barehands: L(`
There was no bronze in it. {V} is quiet.
{V} has stopped. The hands go on for a while.
As close as brothers, and then only the one.
It will be hard to break bread with them tonight.`),
  duel_won: L(`
Two went out. One walks back.
Both armies get up off the grass.
[who] It was {V}. It might as well have been {S}.
[who] {V} was the better, until {ve} was not.
Forty paces back. They make a lane for it.`),
  spared: L(`
[who] {V} stands up, and does not believe it.
[who] One the fewer to bury. {V} is running.
[who] “Go home.” {V} is going.
[who] Tonight somebody can set out a bowl for {V}.
The blow that was not struck. Keep that one.`),
  champion: L(`
[who] That was the one they sent for: {V} of {VT}.
[who] They had been shouting {Vs} name. They have stopped.
[who] There was {V}, like a cliff. There is sky there now.
[!who] They called for somebody, and {S} answered.`),
  aristeia: L(`
There is light round {Hs} hands.
Everything is clear, and there is plenty of time.
They give {him} room, as men give it to a fire.
A god has put {him} on like a glove.`),
  streak: L(`
That is {N}, and not one whole breath between them.
{Ncap}. They have begun to leave a space there.
{Ncap} of them. {S} did not count. Somebody did.`),
  last_stand: L(`
There is nobody on the left.
{S} {is} what remains of the line.
When there is no going back, the front is simple.
They stop. One against all of them was not the agreement.`),
  saved: L(`
[who] {V} gets up. {vE} will say that {ve} had not needed it.
[who] That one had {Vs} name on it. It went by.
[who] {V} is alive, and cross about it.
Someone will go home because someone looked round.`),
  body_won: L(`
[who] {V} is coming home, on somebody’s back.
[who] The dogs will not have {V}.
[who] They let go. {V} is ours.
So heavy, for somebody so quiet.`),
  body_lost: L(`
[who] They have {V}. {S} had {vm} by the wrist.
[who] {V} goes away through the stubble, heels last.
Look where it was, so as to know where to ask.`),
  stripped: L(`
[who] {Vs} bronze is still warm.
[who] Good knots. {V} was careful this morning.
It fits. {S} tr{y} not to think about it.`),
  gate: L(`
[!held] The gate moves.
[!held] Oak, and a hundred shoulders, and it goes.
[!held] The bar cracks like a knuckle.
[held] The bar drops home. The gate is shut.
[held] It holds. They are on the other side of it.`),
  ship_burned: L(`
The pitch takes. She was a hillside once.
There goes somebody’s way home.
The painted eye looks out through the smoke.`),
  ship_saved: L(`
She hisses, and is only wet.
The fire is out. There is a hole you could put two fingers in.
One ship more. That is fifty men’s road home.`),
  wall: L(`
On the wall, and you can see the smoke of both kitchens.
The top stone is worn to the shape of a hand.
It is windy up here, and narrow, and ours.`),
  rout: L(`
They have turned. Look at all those backs.
One looked over his shoulder, and then all of them did.
They run. It is a sound like a hillside of loose stone.`),
  wounded: L(`
[who] {V} got in, {AT}.
{S} {is} hit {AT}. Talk to it. Keep moving.
There is blood in {his} sandal.
Not deep. A little more would have been all of it.`),
  omen: L(`
A sign: {X}.
Look: {X}.
There was {X}, and nobody says whose it is.`),
  gift: L(`
It weighs almost nothing: {X}.
{S} {has} {X} now. Somebody meant something by it.
A thing to carry: {X}.`),
  funeral: L(`
The wood is damp. It takes its time.
[who] Three times they call for {V}, so {ve} knows the way.
[who] There is a mound now, for {V}.`),
  race_won: L(`
First to the post, and nobody chasing.
They give {him} a goat. It bites.
To run like that, for nothing at all.`),
  contest_won: L(`
{S} {has} won at {X}. Nobody died of it.
They give {him} a cauldron. It has feet.
A whole afternoon, and no one to bury.`),
  fell: L(`
[who] It was {V} of {VT}. {vE} does not know {Hs} name.
[who] It was {V}. {S} had been looking at someone else.
And then it was {Hs} turn.
The gap is as wide as a {man} is.`),
};

/** For the black screen. */
export const DARK = L(`
The dark comes down like the lid on a jar.
[p] That was {NAME}, {HPs} {son}.
[p] {HP} had a {son}.
[p] In {HT} it is an ordinary day.
[p] Someone will have to tell {HT}.
[p] {NAME}. Say it out loud, somebody. That is all there is to do.
[p] {NAME} of {HT} was going to see to the roof.
[p] {NAME} is only as far off as the next one will carry the name.
It is quiet. Somebody else has the noise now.
Someone behind had a hand on your back. Now he has the front.
The grass is very close, and very well made.
“It’s all right,” somebody says. “Lie still.”
There was something you still had to see to.
You had always supposed there would be more warning.
You can hear the war from here. It is like hearing the neighbours.
Somebody shuts your eyes, and wipes his thumb on his cloak.
Nobody ran. Put that in, somebody.
The ground, which is patient, has you.
Count off again. There is one number missing.
They will share the bread tonight by one fewer.
Your place at the fire is still warm. Sit, somebody.
The shield is still good. Give it to the next man.
What was it about? There was a woman. No: there was a guest.
The last thing is a strap, and a hand, and some grass.
You have stopped being cold.
They will say that you did not feel it. They always say so.
The next man is already doing up his sandal.
The sky is all there, right to the edges.
The bowl is turned over, and set with the others.
How wide a gap it is, for one who took up so little room.
All the straps are loose at last.
It is not dark, exactly. It is that there is nobody looking.
The lentils will be ready about now.
Nine winters, and then one morning.
It was not where you had been going.
A great many feet go by, and none of them stops.
The sea goes on turning its pebbles over.
Somebody bore you. Somebody cut the cord. Somebody else cut this one.
They are calling a name. It is a good name. Whose was it?
[who] It was {V}. {vE} is looking at somebody else already.
[who] {V} of {VT} did it, and will be sick, and will eat.
[bow] An arrow. Reed, goose, bronze. You never met.
[water] The river has you, and the whole mountain behind it.
[fire] Fire. It was somebody’s pine tree once.
[fall] The wall is a long time going by.
[wheels] The horses did not mean it.
`);

/** One or two sentences about someone who has died. {home} is the thing they left. */
export const OBITS = L(`
{NF}, of {HT}. {home}
{NF}, {aHN}, out of {HX}. {home}
That was {NF}, who came from {HX}. {home}
{NAME}, {HPs} {son}. {home}
{home} {NAME} came out of {HX}.
{home} That was {NAME}, of {HT}.
{NAME} of {HT} is dead. {home}
{home} That was {NAME}. {HP} will have to be told.
`);

/** How it came home. About “{he}”: friend or enemy, after a death. */
export const NEWS = L(`
[!city] The word came to {HT} with the salt, in the spring, with a man who’d been told to remember it, and had three others to tell of.
[!city !amazon] In {HT} they had it from sailors. {HP} had asked them to say it again, and they said it; and he thanked them, and gave them their supper.
[!amazon] They tell you, in {HT}, {HP} goes out to the gate still, at evening, and says he is looking at weather.
[!city !amazon] {HP} was mending a hurdle when somebody came up the path to him, slowly; and he went on mending, until he had got there.
[!city] It was a year before anyone told them, in {HT}. They kept {him} {his} place, and complained of {him}: never a word from {him}.
They had a new child, in {HT}, that same year, and they gave it {his} name, since nobody else had a use for it.
[!city] News got to {HT}, in the end. It had everything wrong but the one thing.
[!amazon] {HP} did not say anything. He went out to the yard, and cut wood until there was none left to cut there.
In {HT} there’s a woman who always has said, “No news is good news.” She says it still. She looks hard at you while she is saying it.
[!city] They built {him} a mound there, in {HT}, with nothing inside it. The grass is quite good on it. Sheep like it.
[city !amazon] {HP} had seen it himself, from the wall. He went home, and he took down a bowl, and then put it back up again.
[city] They brought {him} up home by the street {he} had run in, and past every doorway {he} ever was sent for by name from.
[far] {His} dog heard a step like {his} step on the path, and got up; and it wasn’t.
`);
/** What became of the one who was let go. {V} is he. */
export const AFTER_SPARED = L(`
As for {V}: they say {ve} got home. {vE} tells it at shearings; and stops, every time, where the {W} was; and somebody pours for {vm}.~
{V}, I have heard, has a wall with a gate in it. Every so often {ve} opens and shuts it, for nothing, and looks at {vs} hands.~
And {V}? {vE} is somewhere, and cross about something: a drain, or the price of a heifer; and does not know that {ve} is the song’s happy ending.~
They say there’s a child, now, in {VT}, and what it is called isn’t anyone’s name in the family; {V} would not tell them.~
It may be that somewhere tonight {V} of {VT} is lying awake, with {vs} neck in one piece, and is wondering who that was.~
And {V} went home, and grew old, and was rude to {vs} neighbours, and all of it, every bad-tempered morning of it, was a gift.~
`);
export const AFTER_SAVED = L(`
{V} tells it wrong. {vE} was there, and {ve} tells it wrong: more of them, bigger; and never says out loud what {ve} was doing.~
And {V}, whom {he} pulled out of it, has sat with {vs} back to that wall every night since then, so as to face the way in.~
There is a place at the fire where {V} always puts down a second cup, and says it’s for flies.~
{V} is alive. {vE} complains of the food. If you want a memorial, listen to that for a while.~
`);
/** A name that stuck. {epi} from epithetFor. */
export const NAMED = L(`
[alive] After that day they had something to call {him}: {NAME}, {epi}.
[alive] It is how you get names in an army. They called {him}, from then on, {epi}. {He} did not answer.
[alive] Then somebody called {him} {epi}, and somebody laughed, and it stuck to {him}.
[dead] They speak of {him} now as {NAME}, {epi}. {He} would not have known who was meant by it.
[dead] When they have need of {him}, telling it, {he} is called {epi}. Really {he} mostly was hungry.
`);
export const UNNAMED = L(`
[many] And there were {N} more. I have asked, and nobody knew. I leave them a space here, as wide as a breath.~
[many] There were {N} besides, and I don’t have the names of them. Somebody has them. They’re said every evening.~
[many] {Ncap} others went into the dust there with nobody writing it down; and I’m sorry; I’d put them in if I could.~
[one] There was one more, and I never could find who it was. I have left him a place in the line here.~
[one] And one that I haven’t a name for. He had one. He turned when they called it.~
`);
/** Going back to the morning, when the song has begun with the evening. */
export const BACK = L(`
But that is the end of it. Nobody ever will tell you the end first, and so I have told you. Go back.~
That was the evening. You know now. So look at the morning, and see if you see it.~
I’ve put that part first, so that you can stop listening for it. Now for the day.~
So much for how it came out. It is not how it felt, going in to it.~
You will have to forget that, to hear it as they did, who didn’t know. Listen.~
Keep hold of that end. I am going round now to the other end, and will come back to you with it.~
It is quiet there; I would have stopped there. But somebody always will ask how they came to it.~
That was what there was left of it. This is the whole of it, new, as it came from the morning.~
`);
/** Deeds done to someone whose name nobody took down. */
export const ANON: Partial<Record<DeedKind, readonly string[]>> = {
  spared: L(`
There was one whom {he} let get up. No one asked him his name, and he ran before anyone thought of it.~
{S} let one of them go. There’s no name for him here. If he’s living, he knows who I’m speaking of.~`),
  saved: L(`
{S} got a man out from under it, somebody; neither thought, then, to ask what the other was called.~
There was somebody down, and {S} stood over him till he was up. It was too loud for names there.~`),
  body_won: L(`
{S} brought in a man who was dead, and whom nobody there could put name to; and they washed him as if they could.~`),
  body_lost: L(`
They lost one who was lying out there. {S} had had hold of his belt; and I don’t know whose belt it was.~`),
  duel_won: L(`
{S} met with a man there, alone, in the space between armies, and walked back. The other one’s name never got to us.~`),
  stripped: L(`
{S} took the bronze off a dead man, and somebody’s name had been cut on the inside. It had been rubbed at.~`),
  disarm: L(`
{S} struck a man’s blade from his hand, and it went away over the stones; and the man went away after it.~`),
  funeral: L(`
They burned those they had, all together. {S} carried up wood for it, standing it on its end, so it would draw well.~`),
};
