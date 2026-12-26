// Lines for everything that is not simply a killing: duels, mercy, rescue, the fight over the fallen, fire and gates,
// wounds, signs, gifts, games; how the singer’s man dies, and how the next one steps into the gap.
// Same marks as verse_kills.ts, but here a line leaves “he” meaning the singer’s man unless it ends in | (the other) or ~ (no one).
// {Q} {QF} {QT} {QX} {qe} {qm} {qs} is the next in the line; {PREV} the one before; {X} a sign, gift or contest in words.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

export const DEEDS = {
  disarm: L(`
{S} struck at the wrist of {VF}, and the {VW} flew out of {vs} fingers, and rang on the stones.|
{S} caught the {VW} of {VF} on the shield-rim, and twisted, and tore it away from {vm}.|
{VF} struck, and {S} beat the {VW} down out of {vs} hand to the ground, and stood over it. {V} was weaponless.|
The {VW} of {VF} went spinning away through the dust. {vE} stood there with nothing to fight with but courage.|
`),
  duel: L(`
The fighting drew back, and it left them a space, and both of the armies stood watching: {H} alone, and against {him} {VF}.
Both armies sat down in their ranks with their spears fixed upright beside them, and out to the open ground went {H} and {VF}.
Between the two armies they met, and they walked round each other with shields up, {S} and {VF}, and each of them looked for an opening.
The spears were thrown first, and they stuck in the shields. Then {S} and {VF} drew nearer, and fought hand to hand.
They fought till the sweat ran down into their eyes, and their shields were in splinters, {S} and {VF}, and neither would give ground.
“Who are you?” {S} had called. And {V} called back {vs} name and {vs} {vfa}’s. Then each of them knew who would kill him, or die.
The heralds held up their staffs, and prayed to the gods, and stood back from between them. {S} and {VF} came forward to fight.
{V} fought hard for the honour of {VT}, and {S} for {HT}. The bronze struck sparks, and the men on both sides shouted for them.
{S} and {VF} came together like bulls on a hillside, forehead to forehead, and earth was torn up by the feet of them, shoving.
All of the shouting died down as {S} and {VF} came forward. Men could hear breathing, and bronze upon bronze, and nothing beside it.
`),
  duel_end: L(`
When it was over the {man} left standing was {H}, with {his} shield cut to pieces.
{S} stood over {V}, with {his} breath coming hard, and {his} arms red up to the elbows.
{V} lay still. On the one side the army was shouting, and on the other was silence.
Then {V} was down, and the whole of the one army roared, and beat on their shields for {H}.
{S} walked back to {his} ranks with the blood on {him}. Men put out their hands to touch {him}.
{S} stooped, and picked up {his} spear, and went back alone over the open ground.
`),
  spared: L(`
{S} had {VF} under {his} foot, and the {W} drawn back for the death-stroke, and held it, and said to {vm}, “Go home to your people.”|
{V} took hold of the knees of {H}, and begged for {vs} life. {S} looked down for a long time, and let {vm} get up from the ground, and go.|
{S} could have killed {VF}. {vE} lay with {vs} throat bare. “Get up,” said {H}. “There are enough dead here.” {V} went, and looked back once.|
{S} set the {W} to the throat of {VF}, and then drew it away again. “Live,” {he} said. “Tell them who gave you your life.”|
“My {vfa} is {VP},” {V} said. “He has no one but me left to feed him.” And {S} put the {W} up, and sent {vm} away to {vs} {vfa}.|
{VF} knelt, with {vs} hands empty, waiting to die. {S} passed by {vm}, and turned to the men who were fighting.|
Many had died on that day, and {S} had the killing of {VF} in {his} hand. {He} let {vm} go back to {vs} people.|
{S} beat {VF} to the ground, and then gave {vm} {his} hand up. “Go from the field,” {he} said, “and do not come against me.”|
[!v_woman !v_hero] {V} was a young man, and shook as he lay. {S} saw it. “Go home,” {he} said. “Let your father see you alive again.”|
{S} lowered the {W}. {V} of {VT} got up from the blood and the trampled ground, breathing, and ran for the lines of {vs} people.|
`),
  saved: L(`
{VF} was down, and a man stood above {vm} with sword lifted. {S} came between them, and struck him, and threw him back dying.
{S} put {his} own shield in front of {VF}, and two spears drove deep in the oxhide that would have gone into {vm}.
{VF} was cut off, with {vs} shield gone, and three men upon {vm}. {S} broke in through the ring of them, shouting, and brought {vm} away from it.
{S} dragged {VF} away by the straps of {vs} armour, with spears coming down on the ground all around them, and got {vm} to safety.
“Get up,” {S} said to {VF}, and hauled {vm} up onto {vs} feet, and stood in front of {vm} until {ve} had breath again.
{VF} lay wounded, and called for {vs} friends. It was {S} who went out for {vm}, and carried {vm} back on {his} shoulder.
[!v_doomed] {VF} lived to go home, with a scar on {vs} body to show for it. {S} had stood over {vm} when {ve} was helpless.|
{S} ran to the side of {VF}, where the line had been broken, and set {his} shield next to {vs} shield, and they held off the enemy.
Death was a hand’s breadth from {VF}. {S} struck down the spear that was meant for {vm}, and killed the man holding it.
`),
  body_won: L(`
The enemy had {VF} by the feet, and {vs} friends had {vm} by the shoulders. {S} cut at the hands on {vm}, and won {vm}.
{S} got the body of {VF} up onto {his} back, and walked out with it, under the spears, with the blood running down {him}.
They fought for the body of {VF}, and more men died there above {vm}. {S} brought {vm} back in {vs} armour.
{He} would not leave {VF} there for the dogs and the vultures. {S} went in among them, and carried {vm} out of the fighting.
{S} stood over {VF}, as a lion stands over its young ones, and turned to face each man who came for {vm}, and kept {vm}.
{S} laid {VF} down by {HOME}, and washed the dust from {vs} face, and closed {vs} eyes for {vm}.
{VF} was burned with {vs} honours, and wept for by friends, because {S} had gone back for {vm} into the spears.
All of one hour they fought for {VF}, till the dust hid the sunlight. {S} got both arms round the body, and dragged {vm} away from them.
`),
  body_lost: L(`
{S} had {VF} by the wrist, but too many were pulling against {him}. {He} felt the hand slide through {his} own, and they took {vm}.
They dragged {VF} away by the heels, with {vs} hair in the dust. {S} fought to get through to {vm}, and could not.
They lost {VF}. {S} took up dust from the ground where the body had lain, and {he} poured it upon {his} own head.
They stripped {VF} there in plain sight, and shouted, and held up {vs} armour. {S} saw it, and wept with rage at it.
Three times {S} went in for {VF}, and three times the spears drove {him} back again. They carried the body off with them.
{VF} was not brought back. {S} sat apart from the rest that night by the fire, and would not eat with them.
`),
  stripped: L(`
{S} knelt on the ground by {VF}, and unbuckled the straps of the corselet, and dragged off the armour, all bloody.
{S} stripped {VF}, and lifted the bronze up for both of the armies to look at, and gave it to friends to be carried away.
The armour that {VP} had given {vs} {vson} came off in the dirt. {S} took it from {VF}, and left {vm} uncovered.
{S} pulled off the helmet of {VF}, and took {vs} shield and {vs} corselet, a prize to be hung on the wall in {HT}.
`),
  champion: L(`
{VF} was the champion, the one that {vs} people sent out when they needed a victory. {S} went out against {vm}.|
The {FOE}s had been shouting the name of {VF} since the start of the battle. {S} came against {vm}, and the shouting went silent.|
Everyone knew {V} of {VT}. In nine years no man who had gone out to face {vm} had come back. {S} went out to face {vm}.|
{VF} stood out in front of the {FOE}s, and called for the best man against {vm}. {S} heard it, and answered {vm}.|
[!who] They called for a man to go out for them all, and the others looked down at the ground. {S} took up {his} shield, and stepped forward.
`),
  aristeia: L(`
Then Ares came into {him}. {S} blazed on the plain like the star that comes up at the harvest, and brings men the fever.
Then {his} great hour came to {him}. {His} arms had the strength of three men, and no one who stood in {his} way there could stop {him}.
[n] {S} went through {N} of them, one on another, and left them behind {him} in heaps, and the blood was splashed up to {his} belt.
A god put the strength in {his} limbs. The spears that were thrown at {him} fell short or glanced from {him}, and {he} came on through them.
{S} raged on the field, and {his} armour was fouled with the blood and the dust, and the men who had faced {him} were turning to run from {him}.
Wherever {S} went the line broke. {He} was like fire in the dry woods in summer, with the wind on it, leaping.
`),
  streak: L(`
{Ncap} men, one after the other, {S} killed, and did not draw back from the fighting to rest.
{N} fell to {him} without a pause, and {S} trod on the shields of the dead men to get at the others.
{Ncap} went down before {S}, and they lay on top of each other, the way that the corn lies.
{Ncap} died, and {S} was still standing, and shouted for more to come at {him}.
{S} killed {N} of them, face to face, and the rest drew away, and left open ground round {him}.
`),
  last_stand: L(`
All of {his} friends had been killed, or had run. {S} set {his} back to a rock, and held up {his} shield, and waited.
[n] {Ncap} came against {him}, and no one was left on {his} right or {his} left hand. “Come on, then,” said {S}, and lifted the bronze up.
{S} stood there alone with the dead of {his} company lying around {him}, and would not step back from the place they had died in.
[n] There were {N} of them round {him}. {S} turned to each one of them, striking, and none of them wanted to be the first at {him}.
{S} had been told {he} must hold. The others were dead. So {he} held it alone, with {his} shield almost hacked from {his} arm.
{S} looked for help, and saw none. Then {he} thought of {his} {parent}, and gripped {his} shield tighter, and faced them.
The rest had gone back to {HOME}. {S} stayed there to stop the pursuit, and {he} fought them alone on the pathway.
`),
  gate: L(`
{S} put {his} shoulder to the gate, with the arrows and stones coming down, and drove with {his} legs, and the great timbers shifted.
[!v_held] {S} heaved at the gate till the bar of it cracked, and the hinges were shrieking, and in through the gap went the army.
[held] They drove at the gate with a tree-trunk, and {S} had {his} back to the timbers, and dug in {his} heels, and it held.
[!v_held] The bolts of the gate broke, and light came between the two doors of it. {S} was the first through, with {his} shield up.
Men died at the gate in a heap. {S} was there in the thick of it, up to the knees in the dead, and did not give back from it.
[held] The gate shook. {S} and ten others threw all of their weight up against it, and got the bar home, and the city was shut.
`),
  wall: L(`
{S} stood on the top of the wall in the thick of it, stones flying round {him}, and hurled down the men who came up.
The ladders came up on the wall, and the dead fell back from them. {S} fought at the edge, with the drop at {his} heel.
{S} fought on the wall where the battlement broke, and {he} filled up the gap with {his} body and shield, and {he} held it.
Up on the wall there was no room to turn, and no way to go back from it. {S} fought, and the stones became slippery with blood.
`),
  ship_burned: L(`
{S} threw the torch, and the pitch in the seams of the ship caught, and fire ran the length of her, roaring.
The black ship was burning. The flame went up over the mast, and the ropes fell in fire. {S} had put the torch to her.
{S} climbed to the stern with the pine-torch, and thrust it in under the planking. The tar took, and smoke hid the beach.
The fire that {S} set took hold of the sail and the oars and the rowing-benches. The crew of that ship would not go home in her.
`),
  ship_saved: L(`
{S} beat at the flames with a cloak, and {his} hands were burned raw by it. Black at the stern, the ship stood, and she did not burn.
The ship was alight, and {S} was up on the deck of her, throwing down sand, with {his} hair singed, until it was smothered.
They passed up the water in helmets, from hand to hand. {S} stood the nearest the fire of them all, and the fire was put out.
{S} killed the man with the torch at the stern, and then turned on the burning, and tore away timbers alight, and {he} saved her.
`),
  rout: L(`
The {FOE}s broke. They threw down their shields, and ran from the field, and {S} ran behind them, and cut down the slowest.
{S} shouted, and charged, and the line of the {FOE}s was broken before {him}, and fear took them all, and they ran for their lives.
Then panic came down on the {FOE}s. First one man had turned, then a hundred, and {S} drove them on over the plain like cattle.
The {FOE}s gave way. Their captains were shouting to hold them, and no one was listening. {S} struck them down from behind.
They ran, and the ground shook beneath them. {S} followed the {FOE}s, and dead men marked all of the way that {he} followed.
`),
  wounded: L(`
[who] {VF} struck {him} {AT}, and blood ran on the armour. {S} did not go back from the front for it.
{S} was struck {AT}, and the pain of it darkened {his} sight for a moment, and then {he} went forward.
[who] {V} drove the {W} {IN}. {S} set {his} teeth, and pulled free of the bronze of it, bleeding, and fought on.
{S} had a wound {AT}. {He} tied it with cloth from {his} tunic, and took up {his} shield, and returned to the fighting.
[who] The {W} of {VF} drew blood from {him}, {AT}. {S} staggered, and then stood firm.
The bronze had gone deep in {him}, {AT}. “Leave it,” {S} said to {his} comrades, and would not be carried away from it.
[who] {VF} wounded {him} {AT}. Another thumb’s breadth, and that would have been the end of {him}.
{S} had been wounded {AT}, and the blood had run down to {his} sandals, and left a red footprint behind {him}.
`),
  omen: L(`
A sign was sent down to them: {X}. The seers looked up, and the men in the ranks there were silent.
Then the gods sent them a sign: {X}. And no man there doubted that Zeus had some purpose.
{X}: that was the sign. And men on both sides spoke the names of the gods, and took hold of their weapons.
Before all the army there came a sign: {X}. The old men remembered it after the battle.
{S} saw {X}. {He} prayed to the gods who were watching, and tightened {his} grip on the shield-strap.
`),
  gift: L(`
A comrade gave {him} {X}. {S} thanked him, and carried it with {him} from then on.
{S} carried {X}. The one who had given it asked for no payment.
{S} had been given {X}. {He} kept it, and always had it beside {him}.
{X}: that was the gift that they put in {his} hand. {He} did not forget who had given it.
`),
  funeral: L(`
They burned {VF}, with oil and with wine on the pyre. {S} held the torch to it, and stood there until it was ashes.
They heaped up the wood for {VF}, and laid {vm} upon it, and burned {vm}. {S} cut a lock of {his} hair for {vm}, and burned it beside {vm}.
There is a mound for {VF}. {S} carried the earth for it, all of one day, till men could see it from far off.
Three times they called on {VF} by name, so {vs} spirit would hear them. {S} poured out wine on the ground, and wept for {vm}.
{S} gathered the bones of {VF} from the ashes, and washed them in wine, and wrapped them in linen, and buried them.
`),
  race: L(`
They held games by the ships and the river. {S} ran with the best of them, passed them, and came to the turning-post first.
{S} won the race. {His} feet struck the dust from the track, and the men who were running behind {him} breathed it.
{S} was the swiftest. {He} went by the leaders like wind through the barley, and all of the army was shouting {his} name.
On the flat of the plain {S} ran, with no shield and no enemy near {him}, and won, and they gave {him} a tripod of bronze.
`),
  contest: L(`
There were games, and {S} won {X}, and the army shouted. For all of that day no one died.
{S} won at {X}, and they gave {him} a cauldron of bronze for a prize, and {his} friends bore it off on their shoulders.
At {X} there was no one who equalled {H}. Strong men came up to compete, and {S} beat every one of them.
They set out the prizes, and {S} won at {X}. The kings themselves stood up to praise {him}.
`),
} as const;

/** How the man we follow dies. {V} is the killer. A line here leaves “he” meaning the dying man. */
export const FELL = L(`
[who] It was {VF} who killed {him}, {aVN}, with {aW}, {AT}. {S} fell in the front rank, with {his} face to {his} enemies.
[who !bow] {S} was fighting a man on {his} right, and {VF} came in from the left of {him}, struck with the {W}, and hit {him} {AT}, and killed {him}.
[who !bow] {S} beat down the first stroke, and beat down the second. The third one got past {him}. {VF} struck {him} {AT}, and {he} fell dying.
[who !bow] {S} had been fighting since daybreak. {His} shield-arm was tired, and dropped by a hand’s breadth. {VF} struck, and hit {him} {AT}, and {his} knees gave beneath {him}.
[who !bow] {VF} drove the {W} with the whole of {vs} strength, and it hit {him} {AT}. {S} held to {his} spear, and went down.
[who !v_hero !v_woman !bow] The one who killed {H} was {VF}, of {VT}, a young man, in his first battle. He struck {him} {AT}, and {he} died where {he} dropped.
[who bow !v_hero !v_woman] The one who killed {H} was {VF}, of {VT}. From far off he drew on {him}. The arrow struck {him} {AT}, and the life went out of {him}.
[who killer] What {S} had done to so many was done to {him}. {VF} came at {him}, struck with the {W}, and hit {him} {AT}, and killed {him}.
[who !v_hero] {VF} killed {him}, and did not know who {he} was: it was {NF}, of {HT}. The {W} struck {him} {AT}, and {he} fell dying.
[who] {VF} struck {him} {AT}. {S} got as far as a boulder, and set {his} back to it, bleeding, and there {he} died sitting.
[bow] The arrow came over the ranks, and it struck {him} {AT}. {S} took hold of the shaft of it, broke it, and fell to {his} knees.
[bow who] {VF} drew the bow, and the arrow flew through the smoke and the shouting, and struck {him} {AT}, and {S} fell.
[bow who] No one had matched {him} with spear or with sword. {VF} killed {him} from far off. The arrow struck {H} {AT}, and {his} knees gave beneath {him}.
[bow] {S} had lifted {his} shield-arm to call {his} men forward. The arrow came under it. It struck {him} {AT}, and {he} fell then.
[thrown who] {VF} threw from behind the front rank, and the {W} came down upon {H}, and struck {him} {AT}, and killed {him}.
[crush who] {VF} brought down the {W}. It landed {AT}, and it broke through the bone, and {S} fell without any outcry.
[hew who] {VF} swung the {W}, and it caught {him} {AT}, and cut deep into {him}, and {S} fell in {his} blood.
[nowho] The battle closed over {him}. No one could tell who had struck it. {S} was down in the dust when they came, and dead of it.
[fire] The fire took {him}. {S} had gone back through the smoke for the others, and there a beam fell, and {he} did not come out again.
[fire] The flames ran along the dry timber, and closed all the way out behind {him}. {S} died in the heart of the burning.
[fire] They could hear {him} shout in the fire, and could not get near for the heat of it. Afterwards nothing was left of {H} but the bronze.
[fall] {S} was thrown from the height, and {he} fell on the stones at the foot of it, broken, and there {he} lay lifeless.
[fall] The edge gave beneath {him}. {S} went down with the stones and the dust of it, down to the rocks, and it killed {him}.
[fall] {S} fell from the wall like a diver who drops from the cliff to the water, but under {him} there was no water.
[water] The river took {H}. The bronze that had kept {him} from death dragged {him} down in the flood, and the brown water covered {him}.
[water] {S} fought with the river. It beat on {his} shield, and it tore {his} feet from the bottom, and filled up {his} mouth, and it drowned {him}.
[water] They found {him} far down on a bank, where the river had left {him} at evening, with mud in {his} hair, and with weed wrapped around {him}.
[bow nowho] An arrow came down from the sky, and no man could say who had sent it. It struck {H}, and {he} fell with the feathers still shaking.
[bow nowho] The arrows came thick as a hailstorm. {S} had {his} shield up, and one of them passed by the edge of it, and killed {him}.
[wheels] The horses came down on {him}, mad, with no driver behind them. {S} went under the hooves, and the bronze-bound wheel broke {him}.
[wheels] The chariot ran {him} down, and the wheels went across {him}. {S} was left lying there in the ruts, with the blood in them.
[induel !bow] {S} was slow for the space of one breath, and it killed {him}. {VF} got past {his} guard with the {W}, and hit {him} {AT}, and {he} died where {he} dropped.
[induel] There in front of both armies {VF} struck {him} {AT}, and {S} went down. From {his} own side a groan rose.
[induel !bow] {S} struck, and {his} weapon was turned. {VF} struck, and {his} shield did not stop it. The {W} hit {him} {AT}, and the life went out of {him}.
[induel !bow] They were equal, and equal, and then {S} was down on the ground. {VF} stood over {him}, breathing, and red with {his} blood.
[who !v_hero] {V} had been hanging back all through the battle, ashamed of it. {vE} ran in at last with the {W}, and struck {H} {AT}, and killed {him}.
[who !bow] {S} trod on a shield that was slippery with blood, and {he} stumbled. {VF} was on {him}, and struck {him} {AT} with the {W}.
[nowho] They found {him} that evening in front of the line, with the dead men around {him}. {S} had been killed with {his} hand on {his} weapon.
[surge] They came on like surf on a beach, and one man could not hold them. {S} went down under the rush, and their feet passed above {him}.
`);
/** The one who will do it, before he does. What follows is told from his side of the spear. */
export const FELLER = L(`
Against {him} came {VF}, {aVN}, out of {T}.|
And now came {VF}, {aVN}, out of {T}, and looked for a man to kill.|
Death came to {him} by the hand of {VF}, out of {T}.|
In the front of the enemy ran {VF}, {aVN}.|
{VF} saw {him}, and turned from the others. {vE} came out of {T}.|
There was {aVN} who fought through the ranks to reach {him}: {VF}, out of {T}.|
{VF} had come out to win glory. {VT} was {vs} city, and {VP} was {vs} {vfa}.|
Across from {him}, fighting, was {VF}, {aVN}, a killer of many.|
[v_hero] Then {VF} came through the battle, and those who were nearest fell back from {vm}.|
`);
/** Last things: one sentence or two after the blow. */
export const LASTLY = L(`
{He} tried to get up, and {his} arms would not hold {him}. The dark came down over {him}.
The last thing {he} saw was the feet of {his} friends going forward.
{He} said {his} {parent}’s name, and then {he} said nothing.
“Who holds the field?” {he} asked. “We do,” they told {him}. Then {he} was silent.
{His} blood spread out on the ground, and the earth drank it.
{His} hand went on opening and closing, and looked for the spear, and then stopped.
[killer] The dark that {he} brought on so many was over {his} own eyes.
{S} went down the road to the house of the dead, where the men {he} had killed were before {him}.
{His} breath left {him} slowly, and {his} spirit went after it, down to the darkness.
{He} lay with {his} cheek on the ground, and {he} heard the feet and the horses go past {him}.
{He} thought of {HT}, and the house {he} was born in, and wept that {he} would not go back.
{His} friends stood over {him}, shield against shield, till {he} died.
{He} gripped the hand of the man who was kneeling beside {him}, and then the grip loosened.
{He} asked for some water. They ran for it. {He} was dead when they brought it.
“Do not let them take me,” {he} said to {his} friends, and {his} eyes closed.
{He} was not old. All the years that were owed {him} were lost in a moment.
{S} lay in the dust, and it covered the hair that {his} mother had combed once.
{His} armour was heavy upon {him}. They loosened the straps, and {he} breathed once, and no more.
[!woman] {He} cried for his mother, as many men do in that moment, and no one there blamed him.
{S} looked at the sky, and the light in it dimmed, and went out for {him}.
`);

/** From one life to the next. {H} is the one who has fallen. */
export const PASS = L(`
{QF}, of {QT}, had been standing behind {him}, and saw {him} go down, and stepped over the body, and lifted {qs} shield up.
Someone must stand in the place of {H}. It was {QF} who came forward. {qE} came out of {QX}.
{QF} took up the spear that had fallen from {Hs} hand, and stood over the body, and shouted defiance. {qE} came out of {QX}.
The line had a gap where {S} had been killed. {QF}, of {QT}, ran into it, and locked {qs} shield with the shields on the two sides.
“{NAME} is down!” someone shouted. {QF} heard it, from {QX}, and {qe} pushed to the front.
The shields closed over the gap. In the place where {S} had been standing stood {QF}, who came out of {QX}.
{QF} saw {H} die, and grief and then anger took hold of {qm}. {qE} strode to the front rank. {qE} came out of {QX}.
{QF} was afraid, and {qe} went up in spite of it. {S} was dead. There was nobody else left to hold.
{QF}, of {QT}, knelt by {H} for a moment, and closed {his} eyes. Then {qe} rose, and went on in {his} place.
No order was given. {QF}, of {QT}, stepped into the place that was empty, and stood in the blood of the dead man.
After {H} it was {QF}, from {QX}, who stood in the front, and {qe} called to the men, and they rallied.
They carried the body of {H} to the rear. {QF}, of {QT}, took {his} place, and swore {qe} would pay them for {him}.
{Q}, {QPs} {qson}, had fought at {his} side since the morning. Now {qe} fought on alone in the place that {S} had defended.
{S} was dead, and the enemy came on to take {him}. {QF}, from {QX}, stood over {him}, and drove them away from {him}.
[qhero] Then there was shouting, and men fell away to the left and the right. It was {QF}, coming on like a lion.
[qhero] {S} was dead, and the line was near breaking. Then {QF} came up, and the men saw the plume of {qs} helmet, and stood firm.
[qsaved] {QF}, whom {S} had saved from the spears, saw {him} fall, and {qe} stepped to the front to avenge {him}.
[qsaved] It was {QF} who came up, that same {Q} whom {he} had saved. {qE} stood over {his} body, and fought in {his} place.
`);

/** Threads: what one deed has to do with another. Sung just before the deed. */
export const KNOTS = {
  avenge: L(`
It was {VF} who had killed {PREV}. {S} had seen it, and looked for {vm} all through the fighting.
{S} went past two who were nearer. {He} wanted {V}, for {V} was the killer of {PREV}.
“That one is mine,” {S} called to {his} friends. It was {V}, who had stood over {PREV}, and shouted.
{V} had the blood of {PREV} still wet on {vs} hands. {S} saw it, and came for {vm}.
“You killed {PREV},” said {H}, “and for that you will die here.” {V} heard {him}, and turned with {vs} shield up.
Blood was still owed for {PREV}, and {VF} was the one who must pay it. {S} had sworn it, and found {vm}.
{S} saw {VF}, and remembered {PREV} dying, and rage took {him} by the throat.
`),
  forgive: L(`
It was {VF}, who had killed {PREV}. {S} knew it. No man there would have blamed {him} for killing.
It was {V} who had killed {PREV}, and {S} had been hunting {vm} all through the battle.
`),
  settle: L(`
{V} had already drawn blood from {him} once. {S} had not forgotten.
It was {VF}, the same who had wounded {him}. {S} came at {vm} with the wound still bleeding.
{S} knew {VF} when {he} saw {vm}. That was the one who had cut {him}.
“You marked me before,” said {H} to {VF}. “Now I will repay you.”
`),
  mercy_repaid: L(`
It was {V}, whom {S} had held at the point of the bronze, and had spared. {vE} had come back to the battle.
{S} had had {VF} at {his} mercy, and let {vm} go free. It was {ve} who came against {him}.
It was {V}, the one {S} had let go. {vE} owed {him} a life, and {ve} took {his}.
`),
  mercy_wasted: L(`
{S} had let {VF} go free once. {vE} took up {vs} weapons again, and the two of them met.
There was {V} again, whom {S} had told to go home. This time there would be no mercy.
`),
  brothers: L(`
{V} had a brother who had died on that field in the same fight. This was {VF}.
{VF} had come through the ranks there to look for {vs} brother, and there lay the body, and {H} above it.
`),
  neighbours: L(`
{V} also was from {VT}, and had seen {vs} own countryman killed.
{VT} lost a second one then. For here was another one: {VF}.
`),
  hero_falls: L(`
No one had thought to see {V} brought down. Whole companies ran when they saw {vm}. {S} stood {his} ground.
All round {V} there was space, for the men who came near {vm} were dead men. {S} walked into it.
[!spared] Kings had gone out against {V}, and {ve} killed them. Now {H} went out, with no king’s name, against {vm}.
[!spared] {V} was greater than {he} was, and stronger, and everyone knew it. {S} went against {vm}.
The armies drew back from {V}, as men draw back from a fire. {S} did not go back with them.
`),
  hero_kills: L(`
It was {VF}. The best man of all the two armies had come for {him}.
The ranks opened up on both sides, and there at the end of the space that they left was {VF}.
When {V} came on, there were brave men who ran from {vm}. {S} stood, and awaited {vm}.
`),
  former: L(`
It was {VF}, the same one whose place {S} was standing in.
{V} had held that place in the line, and had died. {S} did not forget {vm}.
`),
} as const;

/** The singer turns, and speaks to the dead man instead of about him. */
export const VOCATIVE = L(`
And you, {VF}: {S} struck you {AT}, and the light left your eyes, and you fell in the trampled earth.~
Then death came for you, {V}, {VPs} {vson}. {S} was upon you, and struck you {AT}, and your knees were unstrung.~
{V}, what god drove you forward that day to the front of the battle? {S} was there, and struck you {AT}, and killed you.~
{V} of {VT}, you stood when the others were running. {S} struck you {AT}, and you died in your place in the battle.~
You should have stayed back in the ranks, {VF}. You came out alone, and {S} struck you {AT}, and no one could help you.~
{VF}, you prayed in the morning for glory, and evening found you in the dust. {S} had struck you {AT}.~
You called on your friends, {VF}, and they heard, and could not get near you. {S} struck you {AT}, and it silenced you.~
Your {vfa} will wait for you, {V}, {VPs} {vson}, and wait for a long time. {S} struck you {AT}, far in front of your comrades.~
You did not turn back, {VF}, though you saw who was coming against you. {S} struck you {AT}, and you fell with your wounds in the front of you.~
`);
