// Words for the frame round the game: menus, ways of playing, hardness, help, waiting, the first lesson, thanks.
import type { Hour, RunRecord, Side } from '../deeds.ts';
import type { Action } from '../input.ts';

const q = (s: string) => s.trim().replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');
const rows = <T extends string>(s: string): Record<T, Named> => Object.fromEntries(s.trim().split('\n').map((l) => { const [id, name, text] = l.split('|').map(q); return [id, { name, text }]; })) as Record<T, Named>;
export interface Named { name: string; text: string }

export const TITLE = { name: 'Kleos', sub: 'The Siege of Troy', line: 'Kleos: the glory of being remembered in song.' } as const;
export type ModeId = RunRecord['mode'] | 'lesson';
export const MODES = rows<ModeId>(`
song | The Song | Eighteen episodes, from the ships and from the wall by turns, as an old man remembers them. Some of what happens is up to you.
long_war | The Long War | One year at Troy, day by day. When you're killed you are the next man in the line, who had a name already. See how long the line is.
single_combat | Single Combat | You, and one other. Both armies sit down.
ares | One Battle | Choose the ground, the hour and the side, and nothing else. It will not mean anything. That can be a relief.
walk | An Hour of Peace | The camp by the sea, or the city. Nobody will hurt you. Look at things; talk to people; run a race.
lesson | The Lesson | A house without a roof, two sticks, and an old soldier who would like you to live.`);
export type MenuId = 'go_on' | 'jars' | 'settings' | 'controls' | 'credits' | 'back' | 'resume' | 'again' | 'leave' | 'keep' | 'forget' | 'quit';
export const MENU = rows<MenuId>(`
go_on | Go on | Where you left it.
jars | The Shelf | Every life you've had here, fired and painted, with its song inside.
settings | Settings | Difficulty, comfort, controls, video, sound.
controls | Controls | What each finger is for.
credits | Credits | Who else was at the oars.
back | Back |
resume | Resume | Get up. Back to it.
again | Start again | The same morning, from the beginning.
leave | Leave the field | The song will say how far you got.
keep | Put it on the shelf |
forget | Break it | The potter will understand.
quit | Quit | Go home. The war will keep.`);
export const SIDES: Readonly<Record<Side, Named>> = rows<Side>(`
achaean | The Achaeans | They came for a woman, or for the bronze, or because the man next to them did. They live in huts, and have a view of home with a sea in it.
trojan | The Trojans | They live here. So do their mothers. From the wall one can see everything that happens, and who it happens to.`);
export const HOUR_NAMES: Readonly<Record<Hour, string>> = { dawn: 'First light', morning: 'Morning', noon: 'Noon', gold: 'Late sun', dusk: 'Dusk', night: 'Night', storm: 'Storm' };

/** `id` as in DIFFS (combat/war.ts); from merciful to merciless. */
export const DIFFICULTIES: readonly (Named & { id: 'rhapsode' | 'soldier' | 'veteran' | 'hero' | 'gods'; line: string })[] = Object.entries(rows(`
rhapsode | Rhapsode / For those who came for the song. | They come at you one at a time, and take a while to make up their minds. Your wounds close. You'll be killed all the same, now and then; it's Troy.
soldier | Soldier / As it was for most of them. | Two at once, if you let them. Guard, breathe, bind what bleeds, and you may well see the evening.
veteran | Veteran / You have done this before, and so have they. | Two at once, and they string their blows together. They step out of a kick, and make you pay for a miss. A tired man dies here.
hero | Hero / They have heard of you. | Three at once, and quick. There is little time to turn a blow, and wounds are slow to mend. Stay near your friends.
gods | The gods are against you / No marks, no mending. | Nothing is written on the air to help you, and one good blow is enough. That's how it was. Those who said otherwise had lived.`)).map(([id, r]) => { const [name, line] = r.name.split(' / '); return { id: id as 'soldier', name, line, text: r.text }; });

/** One line for each thing a hand can do; `move` stands for the four directions. */
export const CONTROLS = Object.fromEntries(Object.entries(rows<Exclude<Action, 'forward' | 'back' | 'left' | 'right'> | 'move'>(`
move | Walk. Backwards, too; there's no shame in it.
attack | Strike. The cut goes the way that your hand is going; hold it back for weight. A bow is drawn by holding.
block | Guard. It leans the way that your hand goes. Raised at the last moment, it throws his arm aside.
thrust | The point: quicker than the edge, and it reaches further.
over | Overhead: slow, plain to see, and hard on helmets.
kick | A foot in his shield, or his knee. Best near water, and stairs.
bash | Your shield, in his face. He can't strike while he's blinking.
sprint | Run. You pay for it in breath.
dodge | A step aside. A roll, if you're moving; a leap, if you are running.
crouch | Go low. There are feet under every shield.
lookLeft | Turn your head to the left, for a hand without a mouse.
lookRight | Turn your head to the right.
lookUp | Look up. There are archers on most walls.
lookDown | Look down. Mind what you're standing in.
lock | Look at one man. The others won't stop.
use | Talk, take, look closer. Over a beaten man, it ends him. Walk away, and it doesn't.
throw | Throw what's in your hand. Have something else to hold.
swap | The other weapon.
map | Where you are, what was asked of you, and who lives where.
heal | Bind a wound. Keep holding, and hope that nobody comes.
cry | Shout. Your own side stands up straighter.
orders | A tap: men near you follow, and again, they go in ahead. Hold it, and lean a way: push, lock shields, fall back.
photo | Stop the sun, and walk round it.
pause | Put it down for a moment.`)).map(([k, v]) => [k, v.name])) as Readonly<Record<Exclude<Action, 'forward' | 'back' | 'left' | 'right'> | 'move', string>>;

/** While the ships are being drawn up: things that are so, things that are said, things to do. */
export const LOADING: readonly string[] = `
Bronze is nine parts copper and one part tin, and the tin came further than the soldiers did.
A bronze sword bends before it breaks, and can be straightened over a knee.
The ships were black because they were tarred, and tarred because they leaked.
There were nine cities on that hill, one on top of another, and none of them expected the next.
Ships bound for the strait would wait below Troy for weeks for the wind to change; the city lived on it.
It took some forty boars to make one helmet of tusks, and a very patient uncle.
Nobody in the old songs rides into battle; a chariot is a way of arriving.
Greaves were worn as much against one's own shield as against the enemy.
Kleos, the glory of being sung about, comes from a word for hearing.
The bow was thought a low way to kill a man, until it killed Achilles.
They raised the mounds high enough to be seen from the sea, and some still can be.
The great shield hung on a strap, so that a man could walk away with it on his back, and be glad of it.
The first singers were said to be blind; it saved people from asking what they had seen.
The sea has no back door.
Everyone praises a wall from the inside.
The wind that brought you isn't the wind that will take you home.
Never lend a cloak to a man who is looking at the gate.
Count the ships, by all means; then count the men who can row them.
What you can't carry, you don't own.
It's hard to be brave on an empty stomach, and easy to be stupid on a full one.
The scar tells it better than the man does.
Old soldiers sit near the door.
Mend the strap before the shield.
A long spear is no use to a short breath.
The horse remembers the ditch.
Ask the river, and it will say that it was only passing.
Your shield is for the man on your left; his is for the next man; and somebody, at the end, has none.
You will be told that nobody dies on the last day.
Breathe out when you strike; you'll remember this when you can't.
A guard that is always up is an arm that is always tired.
Watch his hips: hands tell lies.
It's the blow after the blow that does it.
If three of them want you at once, see that they have to come through a doorway.
All of a shield is at the front, so go and stand somewhere else.
When a man hides behind his shield, kick it.
An axe goes through a shield, and a spear goes over it; a sword has to wait to be let in.
Throw your spear only if you could be happy without it.
A captain holds his line together, so begin with him.
If the line breaks, run to somebody, and not away from somebody.
A man on his knees has finished fighting; what happens next is about you.
How a man ends is up to your feet: press in on him, or across him, or draw back from him, as you do it.
Everything lying on that field was somebody's, and most of it still cuts.
There's no shame in being saved; only remember his name.
Walk through the camp of an evening, since they won't all be there tomorrow.
Look up, in the city: somebody may be waving.
The next man in the line is called something, too.
You will die here; the song only asks how, and next to whom.
`.trim().split('\n').map(q);

/** The first lesson. {attack} and the like stand for whatever key that is: see `hint`. `wants` is what the pupil has to do. */
export interface LessonStep { id: string; wants: Action[]; say: string; hint: string; well: string; again: string }
export const LESSON: { friend: string; place: string; open: string[]; steps: LessonStep[]; idle: string[]; close: string[]; slower: string[]; far: string[]; passed: string[] } = {
  friend: 'Arneus', place: 'A house by the river, without a roof',
  open: [`Here will do. Nobody comes here. There's bread, for after; I've brought two sticks for before.`, `I've had nine years of this, and I know perhaps ten things. They won't take long.`].map(q),
  steps: `
walk | forward left right | Walk round me. Round. Keep the wall behind you, and me in front. | Keep him in the middle of the picture, and walk round him: {forward} {left} {back} {right}. | Good. You'd be surprised how many never learn that. | You've got your back to me. It's a nice back. Turn round.
sides | attack | Hit me. From the right; now from the left. Let your hand go across, and the stick goes after it. | Flick your hand sideways and strike: {attack}. | There. One, and the other. Like cutting barley. | You're hitting me where I'm wood. Go round it.
heavy | attack | Now hold it back until it wants to go. Then let it. | Hold {attack}, and let go. | That would have gone through a door. So would I. | Too soon. You're spending it before you've saved it.
point | thrust | Edges are for people you're angry with. The point's quicker. | Thrust: {thrust}. | Yes. In and out. Don't leave it there to be admired. | Straight. It's a stick, not a spoon.
guard | block | My turn. Put the shield where the stick's going, not where it is. | Hold {block}, and lean it toward the blow. | You kept your eyes open. That's most of it. | It went in at the side you weren't on. They always do.
turn | block | That's hiding. Now wait. Wait until it's nearly landed, and then meet it. | Raise your guard just as the blow lands: {block}. | Feel that? For one breath, my arm's not mine. | Early. You flinched. So did I, for about three years.
answer | block attack | And that breath is yours. Don't stand there being pleased with it. | Turn his blow, and strike at once: {block}, then {attack}. | Ow. Yes. That one. If you forget all the rest, keep that one. | You turned it, and then you went away. Stay in.
beat | attack | Now three together. Not faster: closer. The second begins where the first one ends. | Strike, and strike again just as the blade comes to rest: {attack}. Three, without a gap. | There it is. Like rowing. You stop thinking, and it goes. | Too soon, or too late. Listen to it. It has a beat like anything else.
shield | kick bash | I'm not coming out. Look: nothing but shield. What will you do about it? | Kick his shield with {kick}, or push with your own: {bash}. | Down I go. There was a perfectly good floor here once. | It's a shield. It doesn't mind being hit. That's what it is for.
feint | attack block | Tell me a lie. Not with your mouth. Lift it as if you mean it, and wait till my shield has gone to look. | Hold {attack} until his shield goes up; then flick it the other way, or call it off with {block} and strike again. | You weren't there! I was, though, all of me. Don't do it to the same man twice running; tell him the truth in between. | You told me before I'd listened. Wait for the shield. It's the shield that you're lying to.
aside | dodge | If it's an axe, don't guard. An axe has no respect. Be somewhere else. | Slip aside as it falls: {dodge}. | And I've cut the floor in half. Well done, you. | You were nearly somewhere else. Nearly's no good.
low | crouch attack | Everyone's brave down to the knee. | Go low with {crouch}, and strike at his legs. | My shin will remember you. | Lower. You're not bowing to me.
gap | attack thrust | I've put my old bronze on. Hit the bronze all you like; it's what it's for. Then find where it stops. | Strike him where there is no metal: the neck, the arms, the thighs. Two different places. | There, and there. Every man you meet is wearing his own map of where to do it. | That was the plate. You'll break the stick before you break that.
bow | attack | You'll not always have a stick. Somebody's dropped a bow. The post, over there: call it Paris. | Draw with {attack}, wait for your hand to be still, and let go. Three in the post. | Poor Paris. Now remember that he's doing it, too, from behind something. | You let go before you'd finished looking.
orders | orders | One more, and it isn't for your arm. You'll have men beside you. They'd like to be told. Tell me. | Hold {orders} and choose With me ({right}); then walk, and see whether I come. | You see? Nobody's told me anything sensible since the spring. I'd have followed you into the river. | Say it, and then go. A man can't follow somebody who's standing still.
throw | throw use | Throw it. Go on, at the post. | Throw with {throw}. Pick something up again with {use}. | Very fine. And now you have nothing in your hand. That's the lesson. | You missed the post. The post's relieved.
bind | heal | You're bleeding. No, that one's real. I'm sorry. Hold the end in your teeth. | Bind it: hold {heal}. | Neat. Your mother's work? It looks like somebody's mother. | Don't stop half-way. Half a knot's a decoration.
shout | cry | Now shout. It isn't to frighten them. It's so that we'll know you are still there. | War cry: {cry}. | They'll have heard that on the wall. Good evening to them. | That's what one says to a cat. Again.
mercy | use | I'm down. Look at me. You've time, now, and there's nobody who'll tell you what to do with it. | Stand over him. {use} would end it; or step back, and let him up. | That's all right. Either of those is a thing that people do. You'll want to have thought about it before. | Take as long as you like. The next one won't be able to tell you so.
`.trim().split('\n').map((l) => { const [id, wants, say, hint, well, again] = l.split('|').map(q); return { id, wants: wants.split(' ') as Action[], say, hint, well, again }; }),
  far: [`You're killing the air. Come in a step; closer than you'd like.`, `Two paces nearer. You should be able to smell the onions.`].map(q),
  slower: [`Slower, then. Watch my shoulder. It goes before the stick does.`, `I'll hold it a while longer at the top. Wait for me.`, `Everyone's early. Count one more than you want to.`].map(q),
  passed: [`Leave that one. It comes with the first real morning, or it doesn't.`, `Never mind it. I couldn't, either, until I had to.`].map(q),
  idle: `
That was the kitchen. You can see where the pot stood.
I used to be quicker. Everyone was. It's the beans.
Mind the well. It hasn't got a lid.
A man taught me this who'd been taught it by a man who was dead.
Don't look at the stick. Look at me. I'm the one who's cross with you.
You're holding your breath. You'll need that.
If it gets dark, we stop. I'm not walking back through that lot by ear.
There's a swallow in that corner who has seen all this before.`.trim().split('\n').map(q),
  close: [`That'll do. You'll forget it all the first morning; and then your hands will remember some.`, `See the door-post? Somebody has cut lines in it. Children's heights. They come up as far as about there, and stop. No, I don't know. They'll have gone up to the city.`, `The top one's just your size. Come on. Eat your bread.`].map(q),
};
/** Puts the names of the keys into a hint. */
export const hint = (text: string, name: (a: Action) => string): string => text.replace(/\{(\w+)\}/g, (_, a: string) => name(a as Action)).replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();

export const CREDITS = `Motion: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."; dm_control (Apache-2.0) for the motion description.`;
