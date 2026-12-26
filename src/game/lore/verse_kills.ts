// The killing lines. One entry per line; [tags] in front say when it may be used (“!” forbids), a closing ^ leaves “he” meaning the singer’s man, ~ no one.
// Tokens: {S} the man we follow, by name or pronoun; {H} the same, always named; {he} {him} {his}; {V} the other man, {VF} with his father, {ve} {vm} {vs};
// {W} the weapon, {AT} {IN} the place of the wound, {T} the town with its note.
const L = (s: string): readonly string[] => s.trim().split('\n').map((x) => x.trim());

/** Spear, narrow sword, knife: the point. */
export const THRUST = L(`
[spear] {S} drove the {W} {IN}, and {V} took hold of the shaft with both hands, and sank to {vs} knees, and died with it under {vs} fingers.
{V} shouted {vs} name, and the name of {vs} {vfa}, and ran at the shield-wall. {S} struck {vm} {AT}, and silenced the shouting.
{VF} rushed in with {vs} shield carried wide, and {S} saw the opening, put all {his} weight in the thrust, and struck {vm} {AT}, and killed {vm}.
[v_far] Far from {VT}, where {vs} kindred were waiting, {VF} stood facing {H}. The bronze went {IN}, and {ve} died among strangers.
First in the rank there was {VF}. {S} struck {vm} {AT}, and {ve} fell on the men who were pressing behind {vm}, and scattered them.
[spear chest] {S} drove the {W} {IN}, and struck to the heart, and the ash of it shook in the air with the last of {Vs} heartbeats.
{V} set {vs} feet and struck hard, but the blow slid away from the bronze of the shield-rim. {S} drove the {W} {IN}.
[trunk] {S} looked for the place where the corselet had parted. The {W} went {IN}, and {V} coughed blood on the hands of {vs} killer.
[high] {S} struck {VF} {AT}, and the point broke the bone, and the night came down on {vs} eyes, and {ve} dropped where {ve} stood.
[limb] {S} struck {VF} {AT}, and opened a great vein. The blood ran out fast through {vs} fingers, and {vs} life ran out with it.
{VF} drew back {vs} arm for the throw, and uncovered {vs} side as {ve} did it. {S} was upon {vm} at once, and the {W} went {IN}.
{V} had turned to call up {vs} men, and {S} came against {vm} running, and drove the {W} {IN}, and {vs} shout broke off in the middle.
{S} feinted, and {Vs} shield moved, and past the rim of it, fast as a snake from a wall, came the {W}, and struck {vm} {AT}, and {ve} fell dying.
{V} called on {vs} friends, but the battle had carried them from {vm}. Alone {ve} met {H}, and the {W} went {IN}.
{VF} fought hard, and gave blow for blow, till the sweat ran and blinded {vm}. Then {S} stepped inside {vs} guard, and the {W} went {IN}.
[!limb] The shields came together with all of their weight, and the bosses were ringing. {S} stabbed over the rim, and struck {VF} {AT}, and {vs} knees gave beneath {vm}.
[trunk] Neither the bronze nor the oxhide saved {VF}. {S} drove the {W} through them both, and it went {IN}, and {ve} fell with a groan.
{V} saw {vs} death in the point as it came, and did not turn away from it. {S} struck {vm} {AT}, and {ve} fell with {vs} face to {vs} enemies.
[!v_late !v_young] Nine years {V} had stood in the fighting, and come home alive every evening. {S} struck {vm} {AT}, and ended it.
[spear] {VF} came on at a run. {S} planted {his} heel and stood under it. {Vs} own weight drove the {W} {IN}.
{S} struck {VF} {AT}, and set a foot on {vm}, and dragged out the {W}, and the breath and the blood came together.
Twice {S} struck, and twice {V} turned it. The third time the {W} went {IN}, and the bronze of {vs} armour crashed down on {vm}.
[!v_hero] {S} struck {VF} {AT}, and {ve} fell in the blood and the horse-dung. {VP}, in {VT}, had one {vson} the fewer.
`);

/** Sword and axe: the edge. */
export const CUT = L(`
{S} caught {VF} {AT}, and the bronze bit deep, and the blow spun {vm} round, and {ve} fell on {vs} shield with a clatter.
{S} swung with the strength of both shoulders, and cut {VF} {AT}, and the blood sprang out over the arm to the elbow.
{V} got {vs} shield up too late, and the {W} came over the rim of it, down, with {Hs} whole weight, and took {vm} {AT}, and {ve} died where {ve} dropped.
{VF} gave ground, step by step, till {vs} heel struck a body behind {vm}. {S} cut {vm} {AT}, and {ve} lay down on top of the other.
Two strokes {V} turned, and the sparks flew up, and the bronze was notched by them. {S} struck the third time, and hit {vm} {AT}, and the life went out of {vm}.
Where the bronze ended {S} cut, where a hand’s breadth of skin was uncovered. The {W} struck {VF} {AT}, and bit to the bone.
{V} had blood in {vs} eyes from a cut on the forehead, and struck out half blinded. {S} moved to the side of {vm}, and cut {vm} {AT}, and felled {vm}.
Round one another they circled, {S} and {V}, with their shields up, till {S} sprang in with the {W}, and laid {vm} open {AT}, and {ve} fell, and lay silent.
Someone cried out to warn {V}. {vE} turned, and the {W} was already descending, and struck {vm} {AT}, and the warning was wasted.
As the axe falls on oak, with the whole of the back in it, {S} brought the {W} down, and hewed {VF} {AT}, and killed {vm}.
{S} beat down {vs} sword-arm, and stepped in close till they breathed the same breath, and cut {VF} {AT}, and threw the dead weight off.
The first blow split open the shield, and {VF} was left holding the half of it. {S} struck {vm} {AT} with the second, and killed {vm}.
{VF} prayed to {vs} god, and by name, with {vs} hand up. No god came to help {vm}. {S} struck {vm} {AT}, and {vs} knees gave.
[!limb] The {W} went in {AT}, and it lodged in the bone. {S} put a foot upon {VF}, and dragged at it twice, and wrenched it out, dripping.
{V} was the quickest of all who had come out of {VT}, but {S} was before {vm}. The {W} came down {AT}, and {vs} quickness was ended.
{VF} leaped to the left, but the {W} came round after {vm} whistling, and struck {vm} {AT}, and {vs} feet went from under {vm}.
{V} swung for the neck, and {S} bent beneath it, and felt the wind of it pass, and came up again striking, and cut {vm} {AT}, and {ve} fell dying.
Bronze screamed upon bronze, and the edge slid down off the plate, and found flesh. {S} had struck {VF} {AT}, and {ve} staggered, and went down.
{S} cut down {VF}, and struck {vm} {AT}, and the dark blood poured over the bronze, and the men who were next to {vm} fell back.
{V} stood over a friend who had fallen, and would not be moved from him. {S} cut {vm} {AT}, and {ve} fell with {vs} arm on the dead man.
[!v_hero] {VF} was a strong {vman}, and proud of {vs} strength. The {W} struck {vm} {AT}, and {vs} strength ran out on the ground.
Hard {S} came on, and hewed at the shield till the oxhide was hanging, and hewed through the arm-strap, and then struck {VF} {AT}, and {vs} knees gave beneath {vm}.
`);

/** Arrows, and whatever is thrown. */
export const FLIGHT = L(`
[bow] The string sang out once, and the arrow leaped over the front ranks. {VF}, who was shouting an order, was struck by it {AT}, and {ve} died where {ve} dropped.
[bow] {S} drew the string to {his} breast, till the horns of the bow bent together, and loosed, and the arrow struck {VF} {AT}, and the life went out of {vm}.
[bow] {VF} never saw who had killed {vm}. The arrow came out of the dust and the shouting, and struck {vm} {AT}, and felled {vm}.
[bow] Over the shields went the arrow, and down through the dust, and it struck {VF} {AT}, and drank up {vs} life.
[bow] {S} allowed for the wind, and held {his} breath, and let go of the bowstring. Across the whole width of the fighting the arrow hit {V} {AT}, and {ve} fell, and lay silent.
[bow] The bronze-headed arrow flew hissing. {VF} heard it, and lifted {vs} shield, but too late, and it went {IN}.
[bow] {V} had bent down to a man who was wounded. {vE} rose, and the arrow was there, and it struck {vm} {AT}, and {ve} fell on the man {ve} had knelt by.
[bow] The arrow went {IN}, to the feathers. {V} caught at the shaft of it, broke it, and fell with the end in {vs} fingers.
[bow] {S} chose {VF} out of the many, and drew, and aimed for the skin between helmet and shield-rim, and loosed, and the bronze struck {vm} {AT}, and killed {vm}.
[bow] {VF} stood high on the bank to encourage {vs} people. {S} sent an arrow against {vm}. It struck {vm} {AT}, and {ve} toppled.
[bow] Bitter and swift the arrow went {IN}. {VF} cried aloud, and {vs} friends saw {vm} sway, and no one could reach {vm}.
[thrown] {S} threw. Over the heads of the front rank the {W} went, and struck {VF} {AT}, and hurled {vm} down backward.
[thrown] {V} saw it coming, and crouched down behind {vs} shield. It was not enough. The {W} struck {vm} {AT}, and {ve} did not rise from it.
[thrown spear] {S} poised the {W}, and leaned back, and threw it. The long shaft flew shadowing over the ground, and went {IN} into {VF}.
[thrown] {S} hurled the {W} with a shout. It struck {VF} {AT}, and the bronze rang loud on {vm} as {ve} fell.
[thrown spear] The {W} struck {VF} {AT}, and stood in {vm}, swaying. {vS} friends tried to draw it, and {vs} life came out with the bronze of it.
[thrown] {VF} turned to run, and {S} ran three steps, and threw after {vm}. The {W} overtook {vm}, and struck {vm} {AT}, and {ve} fell dying.
[thrown spear v_far] {VF} had left {VT} with the ships and the banners. The {W} came down through the dust, and it struck {vm} {AT}, and {ve} never went home.
[thrown stone] {S} caught up a stone from the field, as big as a man’s head, and rough-edged, and threw it, and struck {VF} {AT}, and {vs} knees gave beneath {vm}.
{V} was struck {AT}, and reached for the shoulder of the man next to {vm}, and slid down the length of his arm to the ground.
{V} stood well back from the front, and believed {ve} was safe from the fighting. Death crossed all the distance at once, and it struck {vm} {AT}, and {ve} died where {ve} dropped.
`);

/** Club, maul, mace, stone in the hand; the shield; bare hands. */
export const WEIGHT = L(`
[swung] {S} lifted the {W} in both of {his} hands, and brought it down hard on {VF}, and struck {vm} {AT}, and the bone broke.
[swung] The {W} struck {V} {AT}, and those who were standing in three ranks behind {vm} heard the bone crack like a branch.
[swung trunk] {VF} had good armour. The {W} did not pierce it. It drove in the plate {AT}, and broke what was under it.
[swung trunk] There was no wound to be seen when they stripped {vm}. The {W} had struck {VF} {AT}, and crushed out the life in {vm}.
[head swung] {S} struck {VF} on the helmet. The bronze and the skull broke together, and {ve} dropped as an ox drops, forward, without any outcry.
[stone !thrown] {S} snatched up a stone from the ground, and with that in {his} fist struck {VF} {AT}, and struck again, till {ve} lay silent.
[swung] Down came the {W}, and {V} threw an arm up, and that arm was broken. Down it came after that, {AT}, and {ve} fell and lay still.
[swung !v_woman] {VF} was a huge man, and stood like a tower. {S} struck him {AT}, and he rocked, and then all the length of him fell.
[swung] {VF} held up {vs} shield, and the {W} broke the frame of it, broke through the oxhide, and struck {vm} {AT}, and killed {vm}.
[swung] {S} swung from the hips, and the {W} caught {VF} {AT}, and lifted {vm} off {vs} feet, and flung {vm} down among corpses.
[shield] {S} put {his} shoulder in under the shield, and ran, and drove {VF} back over the dead men, and crushed {vm} against the wrecked chariots.
[shield high] {S} struck up with the rim of the shield. It caught {VF} under the jaw, and {vs} teeth broke, and {vs} neck snapped back.
[shield] {VF} leaned on {vs} shield with {vs} strength, and {S} gave a step, and then drove {his} own forward, and struck {vm} {AT} with the bronze rim.
[shield] {VF} was down on one knee. {S} brought the edge of the shield down, with both hands behind it, and struck {vm} {AT}, and {ve} moved no more.
[shield] Breast against breast they stood, shoving, and shield ground on shield. Then {S} turned the rim over, and struck {VF} {AT}, and broke {vm}.
[hands] {S} had no weapon. {He} went in under the guard of {VF}, and took {vm} by the throat, and both of them fell, and {S} did not let go.
[hands] They went down together in blood and in dust, and rolled over and over. The one who got up from the ground there was {H}. {VF} lay still.~
[hands] {S} caught {VF} from behind, with an arm round {vs} neck, and bent {vm} back, straining, until the bone broke, and laid {vm} down lifeless.
[hands] {S} knelt on the chest of {VF}, with {his} thumbs on the windpipe. The heels beat the earth for a time, and grew slower, and stopped.
[hands] Weaponless, {S} seized {V} by the helmet-strap, twisted, and dragged {vm} along by it, choking, until {ve} had stopped fighting.
[hands] {VF} had lost {vs} sword, and {S} had lost {hs}. With bare hands {S} killed {vm}, close, with {his} face to {vs} face, and felt {vm} go slack.
[swung] {S} struck {VF} {AT}, and all the breath left {vm}. The next blow came down upon {vm} before {ve} could draw any other.
[stone] The stone was as much as two men could have carried. {S} heaved it up, and {VF} went down under it, crushed in {vs} armour.
`);

/** Heads and limbs. */
export const REAP = L(`
[behead] The {W} went in at the one side and out at the other. The head of {VF} fell down in the dust, and the body fell after it.
[behead] {S} struck through the neck. For a breath {VF} stood headless, and blood leaped up from {vm} high as a spear’s length, and then {vs} knees gave way.
[behead !v_woman !v_young] Off came the head of {VF}, with the beard and the helmet, and rolled through the ranks, and the men sprang away from it, shouting.
[behead] {S} cut off the head of {VF}. It rolled to a stop with its open eyes turned to the men {ve} had led, and none of them stood then.
[behead] {V} was still crying {vs} war-cry. The {W} went through the neck of {vm}. Dust filled the mouth, and the cry was cut short.
[behead] {S} swung flat, with {his} heel dug in, and the {W} sheared through sinew and bone, and the head of {VF} dropped at {vs} own feet.
[behead] When they came with the litter for {VF}, they searched for the head among dead men, and found it by torchlight, and washed it, and wept.~
[behead] {S} took {VF} by the plume of the helmet, and dragged back {vs} head till the throat was stretched open, and struck, and the head came away in {his} hand.
[behead] {S} hewed off the head of {VF}, and lifted it up by the hair for the armies to look at, and one of them groaned, and one shouted.~
[behead] Between the two shoulders of {VF} the {W} passed cleanly. The helmet struck ground with the head still inside it, and rang.
[behead] {VF} bent down to pull out {vs} spear from a body. {S} brought the {W} down on the back of {vs} neck, and the head fell before {vm}.
[behead] The {W} caught {V} where the neck meets the shoulders, and took off {vs} head. {vS} hand kept its hold on the sword, and the fingers still tightened.
[sever upper] The {W} sheared through the {PL} of {VF}, and the {LIMB} fell away in its armour, and lay with its fingers still gripping.
[sever] {S} hewed off the {LIMB} of {VF}. {vE} stared at the blood as it leaped, and {vs} face became grey, and {ve} fell down beside it.
[sever] Through sinew and bone at a stroke went the {W}, and the {LIMB} of {VF} dropped down on the ground, and the life went out after it.
[sever upper] {VF} raised {vs} arm for the blow, and {S} struck through it. The {LIMB} fell, and {V} clutched at the stump, and bled into {vs} shield.
[sever lower] The {W} took the {LIMB} out from under {VF}. {vE} crashed like a tree that is cut at the root, and bled out on the trampled earth.
[sever] {S} hewed at the {PL}, and the second stroke went through. {V} cried out once, very loudly, and then the blood took {vs} voice from {vm}.
[sever] The {LIMB} of {VF} was struck off at the {PL}. {vS} friends dragged {vm} back, and tied leather above it, and still they could not hold the life in.
[sever] The {W} came down at the {PL}, and bit through it. {VF} crawled from the place on the earth, and left {vs} {LIMB} lying, and died.
`);

/** Through and through; and the belly. */
export const THROUGH = L(`
[impale !back] The {W} went in at the front and stood out at the back, and {S} drove on, and {VF} was borne backward before {him}.
[impale spear] It went through {VF} and into the earth, and it pinned {vm}. {vE} strained up against it, and could not get free, and {ve} died.
[impale spear] {S} ran {VF} through, till the hand on the shaft touched the corselet, and all of the length of the {W} stood red out behind {vm}.
[impale] Clean through {VF} went the {W}, through plate and through backbone, and {ve} hung upon it, and dragged {Hs} arm down with {vs} dying.
[impale] {V} dragged {vself} up the {W}, hand after hand, to get at {vs} killer, and reached out for {Hs} throat, and died with {vs} arm out.
[impale] They had to put feet on {VF} to wrench out the {W}, two men hauling. It came with a rush, and a great gout of blood followed after.
[impale spear] The {W} stood up out of {VF} like a mast from a wrecked ship. It stood there till dark, and the men fought around it.~
[impale] {S} set {his} teeth, and lifted, and {VF} went up from the ground on the bronze, and kicked, and then was flung down from it.
[impale !spear] The {W} went in to the hilt, and the hilt struck {vs} breastbone. {S} and {V} stood breast against breast, and {V} died standing.
[impale] {S} struck {VF} from below, and {vs} own weight bore {vm} down on it. Blood ran from {vs} mouth, and {vs} fingers were loosened.
[impale] Through shield and through corselet and through {VF} the {W} went. Three layers of bronze and the {vman} were nailed there together.
[gut] {S} opened {VF} under the ribs with the {W}, and the bowels poured out on the ground. {vE} sank to {vs} knees, and {ve} fell on them.
[gut] The {W} went across {vs} belly. {VF} caught at the wound with both arms, and the entrails slid out through {vs} fingers.
[gut] {S} tore open the belly of {VF}, and dragged the {W} upward. {vS} life came out steaming into the air, and {ve} groaned, and lay over.
[gut] It is a slow death, and the cruellest that Ares can give to a fighter. {V} had it from {H}, and lay till the evening and screamed.
[gut] {S} ripped {VF} from hip-bone to hip-bone. {vE} walked three steps holding {vself} together, and then {ve} fell forward.
[gut] {S} struck {VF} low, by the belt, where the plate stops, and laid {vm} wide open, and all that was in {vm} came out in the dust.
[gut] {VF} bent double, and pressed both {vs} hands on the wound, and called on {vs} mother. {S} had cut through the wall of {vs} belly.
[gut] The {W} split the belt and the belly behind it. {VF} looked down at {vs} death as it spilled, and {ve} knew, and {ve} knelt.
[gut] {S} drew the {W} hard across {vm}, and {VF} was opened like cattle at slaughter, and lay with {vs} knees drawn up, dying.
`);

/** The leap, the answer to a blow, the end of one already down. */
export const ART = L(`
[leap] {S} sprang from the ground, and came over the shields with the {W} raised above {him}, and struck down on {VF}, and killed {vm}.
[leap] Up over the front rank leaped {H}, and {VF}, who was guarding {vs} breast from the spears, was struck from above and beaten to earth.
[leap] Three running strides, and {S} leaped from the back of a dead horse, and all of {his} weight and the {W} came down upon {VF}.
[leap] {VF} looked up, and saw {H} above {vm}, black on the sky, and had time for one cry before the {W} struck {vm} {AT}, and the life went out of {vm}.
[leap] {S} cleared the rim of the shield with a bound, and struck {VF} {AT}, and landed astride of {vm}, crushing {vm} down in the dust.
[leap] As a lion leaps over the fence at the cattle, so {S} went in over the shields, and the {W} struck {VF} {AT}, and felled {vm}.
[leap] {S} sprang, and the {W} came down with {him}. It broke through the guard of {VF}, and {ve} went to the earth with {vs} enemy on {vm}.
[riposte] {V} struck first, and struck hard. {S} caught it, and turned it aside, and brought the {W} round in the same breath, and hit {vm} {AT}, and {ve} fell, and lay silent.
[riposte] {VF} put {vs} strength in the stroke, and it glanced off the bronze, and {vs} arm was flung wide. {S} struck {vm} {AT} before {ve} recovered.
[riposte] Bronze rang upon bronze. While the sound was still ringing {S} had turned from the parry, and struck {VF} {AT}, and felled {vm}.
[riposte] {S} read the blow in the shoulder of {V} as it started, and met it, and slid down the length of it, striking, and hit {vm} {AT}, and killed {vm}.
[riposte] The stroke came that should have killed {H}. It rang on the shield-boss, and slid from it. {VF} was struck {AT} in answer, and fell.
[riposte] {S} gave back a step, and {VF} came after, too eager to kill, and struck at the air, and the {W} came and met {vm} {AT}, and {ve} fell dying.
[riposte] {S} beat down the weapon of {VF}, and trod on it. Then, while {V} was still dragging to free it, {S} struck {vm} {AT}, and {vs} knees gave beneath {vm}.
[riposte] Blade locked upon blade, and they strained. Then {S} twisted the guard of {V} open, and hit {vm} {AT}, and so finished it.
[execute] {VF} was already down, and {vs} shield lay beyond {vm}. {S} stood above {vm}, and drove the {W} down, and killed {vm}.
[execute] {VF} threw up a hand to hold death off. {S} struck past it, and struck to the life, and the hand fell back open.
[execute] {VF} caught {Hs} knees, and offered bronze, and gold from {vs} {vfa}’s house. {S} gave {vm} no answer, and killed {vm}.
[execute] {VF} was hurt past healing, and begged for the end of it. {S} set the {W} to {vs} throat, and gave it, and closed {vs} eyes for {vm}.
[execute] {V} got as far as {vs} knees, and was groping for {vs} spear in the bloody grass. {S} brought down the {W}, and {ve} never took hold of it.
[execute] “Do it,” said {VF}, and lifted {vs} chin to the bronze, and {S} did it. {vE} did not cry out, and they talked of it after.
[execute] {V} tried to crawl back to {vs} people, and left a broad blood-trail behind {vm}. {S} walked down the length of it after {vm}, and killed {vm}.
[execute] {S} put a foot on the breast of {VF}, and drove the {W} down, and the earth drank the blood that came up round the bronze.
[execute] “{VP} will pay for my life,” cried {V}, “with gold, and with iron.” {S} said, “There’s no price for it now,” and {he} killed {vm}.
[execute] {S} stood over {VF} on the ground, and remembered the friends who had died, and struck, and no pity was in {him}.
`);

/** Short strokes for the long way round: strike, wound, fall. */
export const STRIKE = L(`
[pierce !flying] {S} struck {VF} {AT}.
[pierce !flying] {S} ran at {VF}, and drove the {W} {IN}.
[pierce !flying] Next was {VF}. The {W} went {IN}.
[pierce !flying] {VF}, {aVN}, took the point of the {W} {AT}.
[pierce !flying] {VF} came against {him}, and the {W} went {IN}.
[hew !flying] {S} hewed at {VF}, and cut {vm} {AT}.
[hew !flying] The {W} came down on {VF}, {aVN}, {AT}.
[crush !hands !shield !flying] {S} swung, and the {W} caught {VF} {AT}.
[crush !hands !shield !flying] The {W} fell on {VF}, {AT}, and broke bone.
[bow] {S} loosed, and the arrow took {VF} {AT}.
[bow] An arrow of {Hhs} struck {VF}, {AT}.
[thrown] {S} threw, and the {W} took {VF} {AT}.
[close] {S} killed {VF}, {aVN} from {T}.
[close] Then {S} brought down {VF}, struck {AT}.
[close] {VF} stood in {his} way, and was struck {AT}.
`);
/** What the wound was, by place. */
export const WOUND: Record<string, readonly string[]> = {
  head: L(`The skull broke, and darkness came over {vs} eyes in an instant.
The helmet was split, and the blood ran down inside the cheek-guards.`),
  face: L(`{vS} teeth were smashed in, and {vs} mouth and {vs} nostrils were streaming with blood.
{vS} own mother would not have known {vs} face when they brought {vm}.
The bronze drove the bone in, and both of {vs} eyes filled with darkness.`),
  neck: L(`{vE} tried to cry out, and the blood came instead of the crying.
The windpipe was cut, and the breath bubbled red from the wound.
{vS} head dropped down to the side like a poppy when rain weighs upon it.`),
  shoulder: L(`The sinews were cut, and the shield fell away from {vs} fingers.
The bone was laid bare, and {vs} arm hung useless beside {vm}.
The arm was near torn from the body, and blood soaked the baldric.`),
  chest: L(`The heart was pierced through, and it stopped, and {vs} knees gave beneath {vm}.
{vE} fought for one breath, and blood filled {vs} lungs, and it drowned {vm}.`),
  belly: L(`Black blood welled up, and {ve} bent like a man with a burden.
{vE} doubled over {vs} wound, and the pain of it tore out a scream.
{vE} pressed both {vs} hands to the place, and the life ran between them.`),
  groin: L(`No wound that Ares gives men in their misery hurts them more cruelly.
The blood ran in streams down {vs} thighs, and {ve} fell with a scream there.`),
  arm: L(`The bone was cut through, and the blood ran in streams from {vs} fingers.
{vS} weapon fell out of {vs} hand, and the next blow found nothing to stop it.`),
  hand: L(`{vS} fingers were gone, and the weapon they held rolled away from {vm}.
{vE} could not grip any weapon, and stood there disarmed, and was cut down.`),
  thigh: L(`The great vein was cut, and the blood leaped out black on the ground.
{vE} fell on {vs} side, and grew pale, and the earth was dark under {vm}.`),
  knee: L(`The tendons were cut, and the leg went from under {vm}. Then others were on {vm}.
{vE} dropped on one knee, and could not rise again when they came for {vm}.`),
  shin: L(`The bone snapped across, and {ve} fell, and the spears came down on {vm}.
{vE} could not stand, and could not run, and they killed {vm} there where {ve} lay.`),
  foot: L(`The bones of the foot were shattered. {vE} could not get back to {vs} friends, and was killed there.
{vE} stumbled, lamed, from the line, and the crush of the battle went over {vm}.`),
  back: L(`{vE} fell on {vs} face, with {vs} arms stretched out to the friends who had left {vm}.
The backbone was broken. {vE} dropped, and {vs} legs did not move under {vm}.`),
};
/** How a man falls. */
export const FALL = L(`
{vE} fell full length in the dust, and {vs} fingers clawed at the earth.
{vE} went down as a tower goes down, and {vs} armour rang over {vm}.
[sunny] The sun was still bright on the field, and the dark came down over {vs} eyelids.
{vE} lay on {vs} back in the trampled earth, with {vs} eyes to the sky.
The dust settled down on {vs} hair, and the blood turned it dark.
{vS} strength was undone, and {vs} breath went out of {vm}, groaning.
[!v_lightly] The bronze crashed upon {vm}, and those who were next to {vm} heard it.
The wheels and the horses went over the place where {ve} lay.
{vS} friends could not reach {vm}. The fighting closed over {vs} body.
The dark rose up round {vm}, and covered {vm}, there in the front rank.
{vE} died with the noise of the battle still going on over {vm}.
{vS} spirit went down to the house of the dead, and the light was behind it.
{vS} teeth closed hard in {vs} death, and the ground was made mud with the blood.
[sand] The sand all around {vm} was black with {vs} blood, and still it was spreading.
{vE} did not rise again. They fought over {vm} and round {vm}.
{vS} hand let go of the spear, and the light went out of {vs} eyes.
`);
