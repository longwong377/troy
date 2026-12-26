// Short lines for the moment itself, for the dead, and for the black screen; and what came of it afterwards, for the ends of songs.
// Written to docs/WRITING.md: on the screen, short and clear; in the poem, plain epic verse.
// Marks as in verse_kills.ts. {S} may be “you”, so its verbs are written give{s}, {is}, {has}.
import type { DeedKind } from '../deeds.ts';
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

/** One line on the screen when it happens. */
export const SHOUTS: Record<DeedKind, readonly string[]> = {
  kill: L(`
{V} is dead.
{S} killed {V} of {VT}.
{V}, {VPs} {vson}, is dead.
{V} of {VT} is down.
{V} won’t get up again.
{S} struck {V} {AT}. {vE} is dead.
[nowho] Another one dead.`),
  behead: L(`
{S} cut off {Vs} head.
One blow, and {Vs} head is off.
{V} of {VT} is dead. One blow to the neck.
[nowho] One blow took the head off.`),
  sever: L(`
{Vs} {LIMB} is gone.
{S} cut off {Vs} {LIMB}.
{V} has lost {vs} {LIMB}. {vE}’s bleeding to death.
{V} is cut down, and bleeding to death.
[nowho] The {LIMB} is cut clean off.
[nowho] Cut down, and bleeding to death.`),
  gut: L(`
{S} cut {Vs} belly open.
{V} is down, holding {vs} belly.
{V} is cut open. {vE}’s finished.
[nowho] Cut open. Finished.`),
  impale: L(`
{S} ran {V} through.
The {W} went right through {V}.
{V} is run through. {vE}’s finished.
[nowho] Run right through.`),
  execute: L(`
{S} finished {V} on the ground.
{V} was down. {S} finished it.
{V} is dead. It’s over.
No mercy for {V}.
[nowho] Finished on the ground.`),
  leap: L(`
{S} came down on {V} from above.
{V} never saw it coming.
{S} leaped, and {V} is dead.
[nowho] Killed from above.`),
  throw: L(`
{S} killed {V} with the throw.
The {W} brought {V} down.
A long throw, and {V} is dead.
[nowho] The throw killed him.`),
  shot: L(`
The arrow hit {V} {AT}.
{S} shot {V} dead.
One arrow, and {V} is dead.
{V} of {VT} is down. The arrow killed {vm}.
[nowho] The arrow hit. He’s dead.`),
  riposte: L(`
{S} turned {Vs} blow and killed {vm}.
{V} struck first. {S} struck back.
{V} missed. {S} didn’t.
[nowho] Blocked, and struck back. He’s dead.`),
  disarm: L(`
{V} has lost {vs} {VW}.
{Vs} {VW} is gone. Strike now!
{V} is unarmed.
[nowho] He’s unarmed. Strike now!`),
  shieldkill: L(`
{S} killed {V} with the shield.
The edge of the shield killed {V}.
{V} is dead, crushed by the shield.
[nowho] Killed with the shield.`),
  barehands: L(`
{S} killed {V} with bare hands.
{S} beat {V} to death.
{V} is dead, and there was no weapon.
[nowho] Killed with bare hands.`),
  duel_won: L(`
{S} beat {V}.
{V} is beaten. Both armies saw it.
{V} of {VT} has lost the duel.
[nowho] The duel is won.`),
  spared: L(`
{S} let {V} live.
{V} will live.
“Go home.” {V} is leaving the field.
{V} of {VT} is free to go.
[nowho] He’s free to go.`),
  champion: L(`
Their champion {V} is beaten.
{S} beat {V}, the best they had.
{V} of {VT} is beaten. They’ve stopped shouting.
[nowho] Their champion is beaten.`),
  aristeia: L(`
Nobody can stand against {him} now.
The gods are with {him}. Attack!
{S} {is} stronger than any of them. Attack!`),
  streak: L(`
{Ncap} dead. They’re backing away.
{Ncap} killed. Keep going!
{Ncap} down, one after another.`),
  last_stand: L(`
{S} {is} alone.
{S} {is} the last one standing.
Nobody is left beside {him}.
Alone, and surrounded.`),
  saved: L(`
{S} saved {Vs} life.
{V} is alive because of {him}.
{V} is back on {vs} feet.
[nowho] He’s alive because of {him}.`),
  body_won: L(`
{S} brought back {Vs} body.
{V} will be buried by {vs} own people.
They let go. {Vs} body is ours.
[nowho] They let go. The body is ours.`),
  body_lost: L(`
They have {Vs} body.
They’re dragging {V} away.
{Vs} body is lost.
[nowho] They have the body.`),
  stripped: L(`
{S} {has} {Vs} armour.
{Vs} armour is {Hhs} now.
[nowho] The armour is {Hhs} now.`),
  gate: L(`
[!held] The gate is breaking!
[!held] The gate is open!
[!held] The bar has snapped. The gate is open!
[held] The gate is shut.
[held] The gate held.`),
  ship_burned: L(`
The ship is burning.
The fire has caught. The ship is lost.
The sail is alight. They can’t save her.`),
  ship_saved: L(`
The fire is out.
The ship is saved.
The fire is out. She’ll sail again.`),
  wall: L(`
{S} {is} on the wall!
We have the top of the wall!
The wall is ours!`),
  rout: L(`
They’re breaking. Push!
They’re running!
Their line is broken. After them!`),
  wounded: L(`
{V} hit {him} {AT}.
{S} {is} hit {AT}.
{S} {is} bleeding. Keep fighting.
A bad wound {AT}.`),
  omen: L(`
A sign from the gods: {X}.
The gods have sent a sign: {X}.
The men saw a sign: {X}.`),
  gift: L(`
{S} {has} been given {X}.
A gift: {X}.`),
  funeral: L(`
The pyre is lit for {V}.
{V} is buried with honour.
[nowho] The dead are buried.`),
  race_won: L(`
{S} won the race.
First to the post!`),
  contest_won: L(`
{S} won {X}.
First prize for {X}.`),
  fell: L(`
{V} of {VT} killed {him}.
{V} killed {him}.
{S} {is} dead. {V} struck the blow.
[bow] An arrow killed {him}.
[nowho] {S} {is} dead.`),
};

/** For the black screen. */
export const DARK = L(`
[p] {NAME}, {son} of {HP}, is dead.
[p] {NAME} of {HT} is dead.
[p] {NAME} will not go home to {HT}.
[p] {HP} has lost a {son}.
[p] They will send word to {HT}.
You are dead.
The wound was too deep.
You fell in the front rank.
You fell, and the line closed over the gap.
Your friends couldn’t reach you in time.
You can’t get up. The fighting goes on past you.
There is dust in your mouth. You can’t breathe.
You called for help. Nobody could come.
Your shield is down. Another man will have to hold the line.
They’ll carry you off the field tonight.
You hear them shouting your name. Then nothing.
The noise stops. Everything goes dark.
[who] {V} killed you.
[who] {V} of {VT} killed you.
[who] The last thing you see is {V}.
[bow] An arrow killed you.
[bow] The arrow went deep. You never saw the archer.
[water] The river took you.
[fire] You died in the fire.
[fall] The fall killed you.
[wheels] A chariot ran you down.
`);

/** One or two sentences about someone who has died. {home} is the thing they left. */
export const OBITS = L(`
{NAME} of {HT} is dead. {home}
{NAME}, {HPs} {son}, is dead. {home}
{NF}, of {HT}. {home}
{NF}, {aHN}, out of {HX}. {home}
{NF}, who came from {HX}. {home}
{NAME}, {HPs} {son}. {home}
`);

/** How it came home. About “{he}”: friend or enemy, after a death. */
export const NEWS = L(`
[!city] The news came to {HT} in spring, and they heard it in silence, and then all the women cried out in the street.
[!city !amazon] In {HT} the old man was told who was dead, and he sat in the ashes, and no one could make him get up from the hearth.
[!amazon] {HP} did not speak when they told him. He took down his spear from the wall, and he wanted to go to the war.
[!city !amazon] {HP} went out every evening, and stood by the road into {HT}, for he would not believe that his {son} was dead.
[!city] It was a year before anyone told them in {HT}. All of that year they had prayed to the gods for {his} life.
[!city] They built {him} a mound out in {HT}, with nothing inside it, and burned {his} old cloak there, and poured out the wine.
In {HT} they called out {his} name at the grave, and they called it three times, so {his} shade in the darkness should hear them.
[!amazon] {HP} cut off his hair when they told him, and stood at the door of his house, with the hair in his hands.
[city !amazon] {HP} had seen it himself, from the wall. He cried out, and he ran for the gate, and it took three to hold him.
[city] They carried {him} up through the streets of the city. The women came out of the houses, and beat on their breasts.
[city] They laid {him} out in the house, and the women sat round {him}, and sang the lament for {him} until the morning.
[far] {His} people would never see where {he} was buried. They asked every stranger who came if he’d been there, and seen it.
`);
/** What became of the one who was let go. {V} is he. */
export const AFTER_SPARED = L(`
{V} went back home to {VT} in the end, and grew old there; and {ve} told {vs} children of {H}, who had spared {vm}.~
{V} of {VT} goes to the altar each spring with a lamb, and gives thanks to the gods; and the name in {vs} prayer is {Hhs}.~
{V} did not take up a weapon again. {vE} went back to {VT}, to {vs} fields and {vs} people, and lived.~
{V} has a scar on the throat, from that day, and {ve} touches it often. {vE} knows that {ve} lives by the mercy of {H}.~
`);
export const AFTER_SAVED = L(`
{V} was alive that night. {vE} sat by the fire, and {ve} said to the others, “If it weren’t for {NAME}, I’d be lying out there.”~
{V} never forgot it. {vE} told all {vs} company how in the thick of the spears {ve} was down, and {H} had stood over {vm}.~
{V} lived, and went back to the line with {vs} shield; and {ve} swore by the gods that {ve} owed {vs} own life now to {H}.~
`);
export const UNNAMED = L(`
[many] And {N} more were killed there whose names no one knew. They were stripped of their bronze, and were left in the dust.~
[many] There were {N} others who fell in that fighting. I do not know what they were called, or what fathers had lost them.~
[many] {Ncap} others lay dead on the field, with no friend near to name them, and strangers put earth on their bodies.~
[one] There was one more who was killed there, and no one could tell me his name, or the city he came from.~
[one] One other fell in the press, and his name was not known to the men who had killed him.~
`);
/** Going back to the morning, when the song has begun with the evening. */
export const BACK = L(`
That was how it all ended. Now hear how the battle began, and who was alive then.~
That was the end of it. I will go back to the start, and will tell how they came to it.~
Sing, Muse, how it came about: who was the first to strike, and who it was fell there.~
So it was after the battle. Before it, the armies were standing, and no one had fallen.~
That was when all had been done. Go back to the hour when the ranks were first forming.~
But first came the shouts of the captains, and shields being lifted, and men who were living.~
`);
/** Deeds done to someone whose name nobody took down. */
export const ANON: Partial<Record<DeedKind, readonly string[]>> = {
  spared: L(`
One of them knelt in the dust there, and begged for his life; and {S} let him go, and he ran to his people.~
{S} stood over one of them, ready to kill him, and then stepped away, and the man got up living.~`),
  saved: L(`
{S} pulled a man out from under the spears, and they stood back to back till the others had reached them.~
One of {his} own had gone down, and {S} stood over the man with {his} shield till he got to his feet.~`),
  body_won: L(`
{S} brought in the body of one of {his} own, though the {FOE}s had hold of the feet, and were pulling against {him}.~`),
  body_lost: L(`
{S} had a dead friend by the belt, but the {FOE}s were too many. They dragged off the body, and stripped it.~`),
  duel_won: L(`
{S} fought with a man there, alone, in the space between armies, and beat him, with all of them watching.~`),
  stripped: L(`
{S} stripped off the bronze from a dead man, the helmet and corselet, and gave them to friends to take back.~`),
  disarm: L(`
{S} struck a man’s blade from his hand, and it rang on the stones, and the man turned and ran for his life.~`),
  funeral: L(`
They burned all their dead men together. {S} carried the wood for the pyre, and stood by it, weeping.~`),
};
