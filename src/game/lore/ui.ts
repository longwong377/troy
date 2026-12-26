// Words for the frame round the game: menus, ways of playing, hardness, help, waiting, the first lesson, thanks.
import type { Hour, RunRecord, Side } from '../deeds.ts';
import type { Action } from '../input.ts';

const q = (s: string) => s.trim().replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');
const rows = <T extends string>(s: string): Record<T, Named> => Object.fromEntries(s.trim().split('\n').map((l) => { const [id, name, text] = l.split('|').map(q); return [id, { name, text }]; })) as Record<T, Named>;
export interface Named { name: string; text: string }

export const TITLE = { name: 'Kleos', sub: 'The Siege of Troy', line: 'Kleos: the glory of being remembered in song.' } as const;
export type ModeId = RunRecord['mode'] | 'lesson';
export const MODES = rows<ModeId>(`
song | Story | Play the story of the Trojan War in eighteen episodes, from both sides. Some of your choices change what happens.
long_war | Campaign | Fight the whole war, day by day. Your choices decide who wins. If you're killed, another soldier takes your place.
single_combat | Duel | One against one, against any soldier or hero.
ares | Quick Battle | One battle. You choose the side, the place, the size of the armies and the rules.
walk | Explore | Walk through the Greek camp or the city of Troy in peacetime. Talk to people, look around, and enter contests. There's no fighting unless you start it.
lesson | Tutorial | Learn to fight. An old soldier teaches you each move, one at a time.`);
export type MenuId = 'go_on' | 'jars' | 'settings' | 'controls' | 'credits' | 'back' | 'resume' | 'again' | 'leave' | 'keep' | 'forget' | 'quit';
export const MENU = rows<MenuId>(`
go_on | Continue | Pick up where you left off.
jars | Past Lives | See every battle and campaign you've finished. Each one is painted on a jar, with a poem about what you did.
settings | Settings | Difficulty, accessibility, controls, video and sound.
controls | Controls | The key for every action.
credits | Credits | Who made the game, and what it uses.
back | Back |
resume | Resume | Return to the game.
again | Restart | Start this again from the beginning.
leave | Leave the battle | End the battle now and see what you achieved.
keep | Keep the jar |
forget | Delete this jar | This can't be undone.
quit | Quit | Close the game. Your progress is saved.`);
export const SIDES: Readonly<Record<Side, Named>> = rows<Side>(`
achaean | The Greeks | They crossed the sea to take back Helen, and they've besieged Troy for ten years. They're camped on the beach beside their ships.
trojan | The Trojans | They're defending their city and their families. If the wall falls, they lose everything.`);
export const HOUR_NAMES: Readonly<Record<Hour, string>> = { dawn: 'Dawn', morning: 'Morning', noon: 'Noon', gold: 'Late afternoon', dusk: 'Dusk', night: 'Night', storm: 'Storm' };

/** `id` as in DIFFS (combat/war.ts); from merciful to merciless. */
export const DIFFICULTIES: readonly (Named & { id: 'rhapsode' | 'soldier' | 'veteran' | 'hero' | 'gods'; line: string })[] = Object.entries(rows(`
rhapsode | Easy / For players who want the story. | Enemies attack one at a time and give you time to react. Your wounds heal by themselves.
soldier | Normal / The standard challenge. | Up to two enemies attack you at once. Block, watch your stamina, and bandage your wounds.
veteran | Hard / For experienced players. | Up to two enemies attack at once. They use combinations, step out of kicks, and punish your mistakes.
hero | Very Hard / For experts. | Up to three enemies attack at once, and fast. You have little time to block, and you heal slowly.
gods | Merciless / No help at all. | There are no attack markers on the screen and no healing. One solid hit can kill you.`)).map(([id, r]) => { const [name, line] = r.name.split(' / '); return { id: id as 'soldier', name, line, text: r.text }; });

/** One line for each thing a hand can do; `move` stands for the four directions. */
export const CONTROLS = Object.fromEntries(Object.entries(rows<Exclude<Action, 'forward' | 'back' | 'left' | 'right'> | 'move'>(`
move | Walk.
attack | Strike. Move the mouse or stick to choose the direction. Hold for a heavier blow. With a bow, hold to draw.
block | Block. Aim your shield at the side the attack comes from. Block just before it lands to knock his weapon aside.
thrust | Thrust. Faster than a cut, with a longer reach.
over | Overhead strike. Slow, but it does heavy damage to helmets.
kick | Kick. Breaks an enemy's guard and pushes him back.
bash | Hit him with your shield. He can't attack for a moment.
sprint | Run. Uses stamina.
dodge | Dodge. Rolls if you're moving, and leaps if you're running.
crouch | Crouch. Lets you strike at the legs, and makes you harder to see.
lookLeft | Look left.
lookRight | Look right.
lookUp | Look up.
lookDown | Look down.
lock | Lock on to one enemy.
use | Talk, pick up or examine. Next to a beaten enemy, it kills him. Walk away to spare him.
throw | Throw the weapon in your hand.
swap | Switch to your other weapon.
map | Show the map and your tasks.
heal | Bandage your wounds. Hold until it's done.
cry | War cry. Raises the courage of the men near you.
orders | Tap to make nearby men follow you, and tap again to send them ahead. Hold, then choose a direction to order an advance, a shield wall or a retreat.
photo | Photo mode. Stops time and frees the camera.
pause | Pause the game.`)).map(([k, v]) => [k, v.name])) as Readonly<Record<Exclude<Action, 'forward' | 'back' | 'left' | 'right'> | 'move', string>>;

/** While the ships are being drawn up: things that are so, things that are said, things to do. */
export const LOADING: readonly string[] = `
Bronze is made from about nine parts copper and one part tin, and the tin came from far away.
A bronze sword bends before it breaks, and a soldier could straighten it on the field.
Greek ships were painted black with pitch to keep the water out.
Nine cities were built on the hill of Troy, one on top of the ruins of another.
Troy stood near the strait that leads to the Black Sea, and grew rich from the ships that passed.
It took the tusks of thirty or forty boars to make a single boar's tusk helmet.
In the old poems, chariots carry warriors to the battle, and most of the fighting is done on foot.
Greaves protected the shins from the enemy and from the rim of a man's own shield.
Kleos is a Greek word that means glory, the kind that lives on in song.
Achilles, the greatest of the Greek warriors, is said to have been killed by an arrow.
The burial mounds near Troy were built high enough to be seen from the sea.
The largest shields covered a man from his neck to his ankles.
The Greeks remembered Homer, the poet of the Trojan War, as a blind man.
Hector was the eldest son of King Priam and commanded the army of Troy.
The war began when Paris, a prince of Troy, took Helen from her husband Menelaus.
Agamemnon, king of Mycenae, led the Greek army at Troy.
Many peoples fought for Troy, and some of them marched for weeks to reach it.
Odysseus, king of Ithaca, was known more for his plans than for his strength.
Achilles led the Myrmidons, the most feared soldiers in the Greek army.
The Trojans met the Greeks on the open plain between the river and the wall.
Both armies stopped fighting at times so that they could bury their dead.
A warrior's armour was worth a fortune, and men died trying to take it.
Leaving a man unburied was the worst thing an enemy could do to him.
Block just before a blow lands to knock the attacker's weapon aside.
Strike straight after a well-timed block, while the enemy can't defend himself.
Attack again just as your weapon comes to rest, and your blows will get faster.
A guard that is always raised will drain your stamina.
Hold your attack for a heavier blow, but expect a quick enemy to strike first.
If three enemies come at you, fight them in a doorway or a narrow street.
A shield covers only the front, so attack from the side when you can.
Kick an enemy who hides behind his shield.
Axes can break shields, and spears can reach over them.
Make sure you have another weapon before you throw your spear.
Kill the enemy captain, and the men around him will lose heart.
If your line breaks, fall back to your own men and fight beside them.
An enemy on his knees has surrendered, and you can kill him or spare him.
Sparing enemies in the campaign makes peace easier to reach.
You can pick up the weapons and shields that dead men have dropped.
Aim for the neck, the arms and the thighs, where there is no armour.
Bandage a bleeding wound before it weakens you.
Your war cry gives courage to the men near you.
Your shield protects the man on your left as well as you.
If you die in the campaign, one of your companions can take your place.
Crouch and strike low to get under a shield.
`.trim().split('\n').map(q);

/** The first lesson. {attack} and the like stand for whatever key that is: see `hint`. `wants` is what the pupil has to do. */
export interface LessonStep { id: string; wants: Action[]; say: string; hint: string; well: string; again: string }
export const LESSON: { friend: string; place: string; open: string[]; steps: LessonStep[]; idle: string[]; close: string[]; slower: string[]; far: string[]; passed: string[] } = {
  friend: 'Arneus', place: 'A ruined house by the river',
  open: [`I'm Arneus. I've fought here for nine years, and I'm still alive. I'll teach you how.`, `We'll use sticks today. Tomorrow it'll be bronze. Listen carefully.`].map(q),
  steps: `
walk | forward left right | Walk around me. Keep facing me the whole time. | Walk around him: {forward} {left} {back} {right}. | Good. Never let a man get behind you. | You've turned your back on me. Do that out there, and you're dead.
sides | attack | Now hit me. Strike from the right, then from the left. | Move the mouse or stick sideways and strike: {attack}. Do it from both sides. | Good. Change sides, and he can't guess where to block. | I've blocked that side. Hit me from the other one.
heavy | attack | Now a heavy blow. Hold it back, then let go. | Hold {attack}, then release it. | That would have broken a shield. It's slow, so choose your moment. | Too soon. Hold it longer before you let go.
point | thrust | A thrust is faster than a cut, and it reaches further. Use it. | Thrust: {thrust}. | Good. Get in and out quickly. | Straight at me. Don't swing it.
guard | block | My turn. Block me. Put your shield where the blow is coming from. | Hold {block}, and aim the shield at the side he attacks from. | Good. You kept your eyes open. | You guarded the wrong side. Watch my arm.
turn | block | Now wait. Raise your shield just before I hit you, and you'll knock my weapon away. | Press {block} just before the blow lands. | That's it. For a moment I can't defend myself. | Too early. Wait for the blow.
answer | block attack | When you knock my weapon away, hit me at once. | Block just before the blow lands with {block}, then strike with {attack}. | Good! That will save your life more than anything else I teach you. | You blocked it, but you didn't hit back. Strike at once.
beat | attack | Now strike three times in a row. Start each blow as the last one ends. | Strike again just as your weapon comes to rest: {attack}. Do it three times. | Good. Keep that rhythm, and he'll never get the chance to hit back. | Your timing is off. Wait for the blow to end, then strike.
shield | kick bash | I'm hiding behind my shield. You can't cut through it, so break my guard. | Kick his shield with {kick}, or hit it with your own: {bash}. | Good. When he's off balance, finish him. | You're only hitting the shield. Kick it.
feint | attack block | Now fool me. Start a blow, wait until I move my shield, and strike from the other side. | Hold {attack} until he raises his shield, then switch to the other side. Or cancel with {block} and strike again. | I went the wrong way. It won't work twice on the same man, so don't rely on it. | You struck too soon. Wait until my shield moves.
aside | dodge | Don't try to block a heavy axe. Get out of its way. | Dodge as the blow falls: {dodge}. | Good. Now he's open, and you're not. | Too slow. Move when it starts to fall.
low | crouch attack | A man's shield doesn't cover his legs. Go low and hit them. | Crouch with {crouch} and strike at his legs. | Good. A man who can't stand can't fight. | Lower. Aim for my legs.
gap | attack thrust | I've put on my armour. You won't cut through it. Hit me where there isn't any. | Hit him where he has no armour: the neck, the arms or the thighs. Hit two different places. | Good. Look for those gaps on every man you fight. | That's bronze. Hit me where there isn't any.
bow | attack | You may need a bow one day. Put three arrows in that post. | Draw with {attack}, wait until your aim is steady, then release. Hit the post three times. | Good. Remember that their archers can do the same to you. | You let go too soon. Wait until your aim is steady.
orders | orders | You'll have men beside you, and they'll need orders. Order me to follow you. | Hold {orders} and choose With me ({right}). Then walk, and he'll follow. | Good. Men will follow you if you lead them. | Give the order, then walk. I can't follow you if you stand still.
throw | throw use | Now throw your spear at the post. | Throw with {throw}. Pick up a weapon with {use}. | Good. But now your hand is empty. Always have another weapon. | You missed. Try again.
bind | heal | You're bleeding. Bandage it now, before you lose too much blood. | Hold {heal} until the wound is bandaged. | Good. Do that as soon as you're clear of the fighting. | Don't stop halfway. Keep the pressure on it.
shout | cry | Shout your war cry. Your own men need to hear that you're still fighting. | War cry: {cry}. | Good. Men stand longer when they hear that. | Louder. They have to hear you over a battle.
mercy | use | I'm down, and I've surrendered. You'll have to decide this many times. Kill me, or let me live? | Stand over him and press {use} to kill him, or step back to spare him. | Remember this. When it's real, you'll have to live with what you choose. | Take your time. Out there you won't have any.
`.trim().split('\n').map((l) => { const [id, wants, say, hint, well, again] = l.split('|').map(q); return { id, wants: wants.split(' ') as Action[], say, hint, well, again }; }),
  far: [`You're too far away. Step closer.`, `You can't reach me from there. Come closer.`].map(q),
  slower: [`I'll go slower. Watch my shoulder. It moves before the weapon does.`, `You're early. Wait until the blow is almost on you.`, `Again. Wait a moment longer this time.`].map(q),
  passed: [`We'll leave that one. Practise it when you can.`, `Never mind. You'll learn it in time.`].map(q),
  idle: `
Keep going. There'll be a battle tomorrow, ready or not.
I've taught a lot of men in this house. Most of them are dead.
Look at me, not at the weapon.
Breathe. You're holding your breath, and you'll tire.
A family lived here before the war.
I had a son your age. He didn't have anyone to teach him.`.trim().split('\n').map(q),
  close: [`That's enough for today. You can fight now. The rest is courage.`, `See the marks on that door? A family measured their children there. They fled to the city when we landed.`, `Stay close to your friends tomorrow, and come back alive.`].map(q),
};
/** Puts the names of the keys into a hint. */
export const hint = (text: string, name: (a: Action) => string): string => text.replace(/\{(\w+)\}/g, (_, a: string) => name(a as Action)).replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();

export const CREDITS = `Motion: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."; dm_control (Apache-2.0) for the motion description.`;
