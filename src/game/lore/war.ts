// Words for the Long War: what the captains offer each day, what is said about it before and after, and how it can end.
import type { Hour, Side } from '../deeds.ts';
import type { Rng } from '../../core/math.ts';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
/** What an engagement is about, and so what moves when it is won or lost. */
export const GAINS = {
  water: 'the river and the springs', timber: 'wood for ships, ladders and pyres', grain: 'bread', wall: 'the strength of the wall', ships: 'the ships on the beach', heart: 'what the men think of their chances', allies: 'friends from far away', ground: 'how much of the plain is ours',
} as const;
export type Gain = keyof typeof GAINS;
/** One side's view of it. `by` is who proposes it in the council, and `line` is what he, or she, says. */
export interface Pitch { by: string; line: string; brief: string; stake: string; won: string; lost: string }
export interface Engagement { id: string; title: string; place: string; /** for the poem */ where: string; /** a key of GROUNDS in battle.ts */ ground: 'gate' | 'plain' | 'ford' | 'ships' | 'hills' | 'south'; gain: Gain; hours: Hour[]; seasons: Season[]; /** one man against one */ duel: boolean; achaean: Pitch; trojan: Pitch }

const q = (s: string) => s.trim().replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');
const pitch = (l: string): Pitch => { const [by, line, brief, stake, won, lost] = l.split('|').map(q); return { by, line, brief, stake, won, lost }; };
export const engagements = (s: string): Engagement[] => s.trim().split('\n').reduce<string[][]>((a, l, i) => { if (i % 3) a[a.length - 1].push(l); else a.push([l]); return a; }, []).map(([h, a, t]) => { const [id, title, place, where, ground, gain, hours, seasons] = h.split('|').map(q); return { id, title, place, where, ground: ground as Engagement['ground'], gain: gain as Gain, hours: hours.split(' ') as Hour[], seasons: seasons.split(' ') as Season[], duel: id === 'champion', achaean: pitch(a), trojan: pitch(t) }; });
export const ENGAGEMENTS: readonly Engagement[] = engagements(`
ford | Hold the River Crossing | The ford of the Scamander | the ford of Scamander | ford | water | dawn morning gold | spring summer autumn winter
Nestor | Whoever holds the water holds the plain. | The Trojans crossed the river in the night and took our bank. Our horses have had no water since yesterday. Go down to the ford and drive them back over. The water is knee-deep and slippery, so keep your footing. | Drive the Trojans off the ford and win back the water. | We took the ford. The Trojans are back on their own side of the river. | We lost the ford. The Trojans hold both banks.
Hector | The river is our first wall. Hold it. | The Achaeans are trying to bring horses across the river. If they get over, they can raid right up to the city. Hold the shallows. Don't chase them to the far bank. There are more of them waiting there. | Stop the Achaeans crossing the river. | We held the river. The Achaeans turned back. | The Achaeans are across the river. They can reach our walls now.
wood | Cut the Timber | The forest under the northern hills | the hills | hills | timber | morning noon storm | spring summer autumn winter
Odysseus | No timber, no ladders. No ladders, no Troy. | We need wood for ships, ladders and siege engines. Forty men are going up to the forest with axes. The Trojans will try to stop them. Guard the woodcutters until the wagons are loaded. | Protect the woodcutters. We need timber to break the siege. | The wagons are loaded. We have timber to build with. | The woodcutters were killed or driven off. We came back with nothing.
Hector | Every tree they cut becomes a ladder against our wall. | The Achaeans are cutting down the forest under the hills. They'll build siege engines from it. Get up there, break through their guards and stop the cutting. | Drive off the woodcutters before they get their timber. | The woodcutters ran. They left their axes and their timber behind. | They got the timber. We'll see it again, as ladders.
grain | Ambush the Supply Convoy | The southern road, at night | the southern ford | south | grain | night | autumn winter spring
Diomedes | They eat because we let these wagons through. Not tonight. | Troy is being fed at night by wagons from the south. Forty of them are crossing the southern ford in the dark. Kill the escort and burn the grain. If we cut this road, the city goes hungry. | Destroy the grain wagons and starve the city. | The grain is burning. Troy will go hungry this week. | The wagons got through. Troy eats for another month.
Aeneas | If these wagons don't arrive, people starve. It's that simple. | Forty wagons of grain are coming up from the south tonight. It's all the food the city has left. The Achaeans know the road. Meet the wagons at the ford and get them through alive. | Get the grain wagons safely into the city. | The wagons are inside. The city eats tonight. | We lost the wagons. There will be no bread this week.
ladders | Storm the Wall | The low wall by the fig tree | the fig tree | gate | wall | dawn noon storm | spring summer autumn
Menelaus | There's one weak place in that wall. Today we climb it. | The wall is lowest by the fig tree. We have thirty ladders. Our archers will keep the defenders' heads down while you climb. Get to the top, hold it, and let the others follow. | Get up the ladders and take the wall. | We were on the wall. We tore down part of it before they pushed us back. | They threw us off the wall. The ladders are broken.
Hector | If they take that wall, they're in the city. Hold it. | The Achaeans are bringing ladders to the low wall by the fig tree. Throw the ladders down, and kill anyone who reaches the top. Your families are right behind you. | Keep the Achaeans off the wall. | The wall held. Their dead are lying at the foot of it. | They got onto the wall and broke part of it before we stopped them.
ditch | Defend the Ships | The trench in front of the ships | the ditch | ships | ships | gold dusk storm | spring summer autumn winter
Agamemnon | If the ships burn, none of us goes home. | The Trojans have crossed the whole plain and are attacking our trench. Behind it are the camp and the ships. There is nowhere left to retreat to. Hold the trench. | Hold the trench and save the fleet. | The trench held. The ships are safe. | They broke through and burned some of the ships before we pushed them out.
Hector | Tonight we don't go back behind the wall. Tonight we burn their ships. | We've driven the Achaeans back to their trench. Behind it are their ships. If we break through and burn them, the war is over. Take the trench. | Break through the trench and burn the ships. | We broke through. Ships are burning on the beach. | The trench stopped us. The ships are still there.
body | Recover the Body | The ground below the wall | the plain | gate | heart | noon gold dusk | spring summer autumn winter
Antilochus | He was my friend. I'm not leaving him to them. | One of our captains was killed close to the wall. The Trojans want his armour, and they'll leave his body for the dogs. Get to him first and carry him home. | Bring our dead captain home before the Trojans strip him. | We brought him home. He'll have a proper funeral. | They took his armour and his body. The men are ashamed.
Hector | His mother is watching from the wall. Bring him back. | One of our captains fell just outside the wall. The Achaeans are coming for his armour. Get to him first and carry him back through the gate. | Bring our dead captain home before the Achaeans strip him. | We carried him in through the gate. His family has him back. | The Achaeans dragged him away. The whole city saw it.
tomb | Take the Hill | The burial mound of King Ilos | the tomb of Ilos | plain | ground | dawn morning noon | spring summer autumn winter
Nestor | From that hill you can see everything they do. | There's only one hill on the plain, an old king's burial mound. Whoever holds it can see the whole battlefield. The Trojans are on it now. Take it from them. | Capture the only high ground on the plain. | The hill is ours. We can see every move they make. | We couldn't take the hill. They're still watching us from it.
Polydamas | Our first king is buried in that hill. They will not have it. | The Achaeans want the burial mound of King Ilos. It's the only high ground on the plain. Hold the top and throw them back down. | Hold the only high ground on the plain. | We held the hill. | The Achaeans hold the hill. They can see into the city from there.
sleepers | Night Raid | The Thracian camp, at the end of the Trojan line | the hills | hills | allies | night | spring summer autumn
Diomedes | They've just arrived, they're exhausted, and they've posted no guards. | New allies have come to help Troy: Thracians. They're asleep at the far end of the enemy line with no sentries. Go in quietly in the dark and kill as many as you can. Get out when the alarm goes up. | Kill Troy's new allies in their sleep. | We cut through their camp before they could arm. Troy has lost an ally. | They woke too soon. We lost good men getting out.
Hector | Somebody is moving out there. Wake them, now. | The Thracians arrived at sunset and went to sleep without posting sentries. The Achaeans are already on their way. Get to the camp, wake our allies and hold until they're armed. | Save our new allies from a night attack. | We woke them in time. The Thracians are grateful, and they're with us. | Half the Thracians died in their blankets. The rest are leaving.
champion | Duel Between the Armies | Between the two armies | the plain | gate | heart | morning noon dusk | spring summer autumn winter
Menelaus | One of them wants a fight. Give him one. | A Trojan champion has come out in front of both armies and challenged any one of us to single combat. Everyone is watching. Go out and kill him. | Beat their champion in single combat. Both armies are watching. | You killed their champion in front of both armies. The men are shouting your name. | Their champion won. The Trojans are cheering.
Hector | He has insulted the whole city. Answer him. | An Achaean champion has come out alone and challenged any one of us to single combat. The whole city is on the wall, watching. Go out and kill him. | Beat their champion in single combat. The whole city is watching. | You killed their champion. They can hear the cheering in the camp. | Their champion won. The wall has gone silent.
springs | Cut Off the Water | The two springs under the wall | the springs | gate | water | dawn dusk night | summer autumn
Odysseus | A city can live a month without bread. Not without water. | Troy's wells are running dry, so people come out to the two springs below the wall. Take the springs from the soldiers who guard them. Leave the water-carriers alone if you can. | Take the springs and cut off Troy's water. | The springs are ours. Troy is thirsty. | They held the springs. The city still has water.
Andromache | The wells are almost dry. Please, get them there and back. | The wells inside the city are nearly dry. Sixty people are going out to the springs with every jar we have. The Achaeans will come. Protect them until the jars are full. | Protect the water-carriers at the springs. | They all got back, and the jars are full. | We lost the springs. The city is drinking mud.
host | All-Out Battle | The plain | the plain | plain | ground | morning noon gold | spring summer autumn
Agamemnon | Every man who can hold a spear. Today. | No raids and no tricks. The whole army is marching out to fight the whole Trojan army on open ground. Hold your place in the line, break theirs, and keep going. | Beat the whole Trojan army in open battle. | We broke their line. They ran for the gates. | They broke our line. We ran for the ships.
Hector | They've all come out. So will we. | The whole Achaean army is on the plain. We're going out to meet it. Hold the line, stay with the men beside you, and break them before they reach the city. | Beat the whole Achaean army in open battle. | We broke them. They ran all the way back to their ships. | They broke us. We barely got the gates closed.
road | Stop the Reinforcements | The southern ford | the southern ford | south | allies | dawn morning gold | spring summer
Ajax | Five hundred men are coming to help them. Stop them at the water. | Five hundred Lycians are marching up the southern road to join Troy. They've walked for a month and they're tired. Catch them as they cross the ford, before Troy can send help. | Stop the Lycian army from reaching Troy. | The Lycians turned back. Troy fights without them. | The Lycians got through. Troy has five hundred more men.
Sarpedon | My people walked a month to fight for you. Open the road. | Five hundred Lycians are coming to help us, and the Achaeans are waiting for them at the southern ford. Go out, hit the Achaeans from this side and bring our allies in. | Open the road for five hundred allies. | The Lycians are in the city. We have five hundred more spears. | The Lycians were turned back at the ford.
barley | Fight for the Harvest | The barley field on the plain | the barley | plain | grain | morning noon gold | summer
Odysseus | That field will feed someone this winter. Us, or them. | There's a ripe barley field halfway between the camp and the city. Both sides need it. Hold the field while our men cut and load the crop. | Hold the field and take the harvest. | We brought in the whole harvest. Troy gets none of it. | The Trojans have the harvest.
Aeneas | There's enough in that field to last us till spring. | The barley on the plain is ripe, and the city needs it. The Achaeans want it too. Hold them off while our people cut it and carry it in. | Hold the field and bring the harvest home. | The harvest is inside the walls. We can last the winter. | The Achaeans took the harvest. The storehouses are empty.
cattle | Raid the Trojan Herds | The northern hills | the hills | hills | grain | dawn morning storm | spring summer autumn
Achilles | They still have cattle. Take them. | Troy keeps its last herd in the northern hills, seventy cattle with a small guard. Kill or drive off the guards and bring the herd back to camp. We need the meat, and they'll miss it. | Steal the last of Troy's cattle. | We took the herd. The army eats tonight, and Troy won't. | They drove us off. Troy still has its cattle.
Paris | That herd is the last meat the city has. | Our last seventy cattle are grazing in the northern hills. An Achaean raiding party is on its way to take them. Reach the herdsmen first and hold the raiders off. | Protect the last of the city's cattle. | The herd is safe. | The Achaeans took the herd. There's no meat left in Troy.
open_gate | Rush the Open Gate | The Scaean Gate, at evening | the Scaean Gate | gate | wall | dusk gold | spring summer autumn winter
Diomedes | The gate's still open. Run! | The Trojans were slow getting back inside. The gate is still open and jammed with carts and wounded men. Get there before they can close it. If we get in, the war could end tonight. | Reach the gate before it closes. | We got into the gateway and wrecked the gate before they forced us out. | The gate closed in our faces.
Hector | There are two hundred of our people out there. I'm not shutting that gate. | Two hundred of our people are still outside, and the Achaeans are charging the open gate. Hold the gateway until everyone is in. Then we shut it. | Hold the gate until our people are inside. | Everyone got in, and the gate is shut. | They reached the gate. We got it shut, but it's badly damaged and people died outside.
fire | Burn the Ships | The Achaean ships, at night | the ships | ships | ships | night | summer autumn winter
Ajax | Smell that? Pitch. They're coming for the ships. | Trojans with torches are creeping towards the ships in the dark. The ships stand close together. If one burns, they all could. Find the torch-bearers and kill them. | Stop the Trojans setting fire to the fleet. | The fires are out. The ships are safe. | Several ships burned before we could stop it.
Hector | Every ship you burn is fifty men who can't fight. | The Achaeans are asleep. Take a small group across the plain in the dark, get past the trench and set fire to the ships. Then run. | Sneak in and set fire to the enemy fleet. | The ships are burning. You can see it from the wall. | They caught us before we could light the fires.
wounded | Save the Wounded | Between the lines, on the plain | the plain | plain | heart | noon gold dusk | spring summer autumn winter
Machaon | Four of them are still alive. I can hear them calling. | The fighting has moved on, but four of our wounded are still lying out on the plain. The Trojans are out there finishing off anyone they find. Reach our men, and guard them while the stretchers come. | Rescue four wounded men before the enemy finds them. | The wounded are home. The healers are working on them. | We were too late. The men heard it happen.
Helenus | Four of ours are still moving out there. | Four of our wounded are lying outside the wall. The Achaeans are killing anyone they find alive. Reach our men, and guard them while the stretchers come. | Rescue four wounded men before the enemy finds them. | The wounded are inside. Their families are with them. | We were too late. People watched it from the wall.
herald | Escort the Herald | The road to the Scaean Gate | the road before the gate | gate | heart | dawn morning noon | spring summer autumn winter
Talthybius the herald | No one should hurt a herald. Someone will try. | I'm going to ask Troy for one night's truce so both sides can bury their dead. There are men on both sides who don't want a truce. Walk with me, and keep me alive until I've spoken. | Protect our herald and win a truce to bury the dead. | There will be a truce tonight. Everyone can bury their dead. | The herald was killed. There will be no truce.
Idaeus the herald | I carry no weapon. That's why I need you. | I'm going to ask the Achaeans for one night's truce so both sides can bury their dead. There are men who want me dead before I can speak. Walk with me, and keep me alive. | Protect our herald and win a truce to bury the dead. | There will be a truce tonight. Everyone can bury their dead. | The herald was killed. There will be no truce.
word | Carry the Orders | Along the battle line | the plain | plain | ground | morning noon storm | spring summer autumn
Agamemnon | The whole line has to charge at once, or it fails. | Our attacks fail because the three wings never charge together. Run along the line during the battle and give the order to all three captains. Then we attack as one. | Reach three captains and launch a joint attack. | The whole line charged together, and theirs broke. | The order never reached them. We attacked in pieces, and lost.
Polydamas | Hector can't be everywhere. You'll be his voice. | The two ends of our line can't see what the middle is doing. Run along the line during the battle and give Hector's order to all three captains. Then we attack as one. | Reach three captains and launch a joint attack. | The whole line charged together, and theirs broke. | The order never reached them. We attacked in pieces, and lost.
bows | Kill the Archers | The slope under the hills | the hills | hills | heart | dawn morning gold | spring summer autumn
Teucer | Five archers. We've lost thirty men to them this week. | Five Lycian archers are shooting at us from the hillside, out of our range. Every attack we make costs us men before it starts. Go round, climb the slope and kill them. | Kill five archers who are breaking up our attacks. | The archers are dead. The men can advance again. | The archers are still up there, and still killing us.
Paris | I know good archers when I see them. Get rid of these. | Five Cretan archers are on the hillside, shooting down into our line. We can't hold formation under it. Go round, climb the slope and kill them. | Kill five archers who are breaking up our line. | The archers are dead. The line can hold. | The archers are still up there, and still killing us.
`);
/** Days that come once in a war, and are talked about afterwards. In the order in which they are likely to come. */
export const GREAT_DAYS: readonly Engagement[] = engagements(`
thirty | Thirty Against Thirty | A field between the armies | the field of the Thirty | plain | ground | morning noon gold | spring summer autumn winter
Menelaus | Thirty of us, thirty of them. No one helps. | Both armies have agreed to settle who owns this ground with a fight of thirty against thirty. Everyone else watches. Halfway through there's a truce for water. After it, fight until one side is finished. | Win a fight of thirty against thirty. | We won it, thirty against thirty, with both armies watching. | Our thirty lost, and the army watched it happen.
Hector | Thirty of us, thirty of them. No one helps. | Both armies have agreed to settle who owns this ground with a fight of thirty against thirty. Everyone else watches. Halfway through there's a truce for water. After it, fight until one side is finished. | Win a fight of thirty against thirty. | We won it, thirty against thirty, with both armies watching. | Our thirty lost, and the city watched it happen.
pen | Free the Prisoners | Behind the enemy camp | the fold under the hills | hills | allies | night | spring summer autumn winter
Odysseus | Eight of our men are being sold as slaves. I know where they are. | The Trojans are holding eight of our men behind their camp and mean to sell them overseas. We'll attack in front as a distraction. You go round the back, kill the guards, cut the ropes and bring them home. | Free eight prisoners from behind the enemy camp. | All the prisoners we could reach are home. | We couldn't get to them. They'll be sold as slaves.
Polydamas | Eight of our people are being sold as slaves. | The Achaeans are holding eight of our people behind their camp and mean to sell them overseas. We'll attack in front as a distraction. You go round the back, kill the guards, cut the ropes and bring them home. | Free eight prisoners from behind the enemy camp. | All the prisoners we could reach are home. | We couldn't get to them. They'll be sold as slaves.
grass | Wildfire | The dry barley field | the burning field | plain | grain | noon gold | spring summer autumn winter
Nestor | The field will burn today. Make sure we're not in it. | The barley is bone dry and the wind is strong. Once a torch falls in it, the fire will run faster than a man. Burn two patches before it reaches us, then get our men to stand on the burnt ground, where the fire can't follow. | Burn safe ground before the fire reaches our men. | Our men stood on the burnt ground, and the fire went round them. | The fire caught us in the open.
Aeneas | The field will burn today. Make sure we're not in it. | The barley is bone dry and the wind is strong. Once a torch falls in it, the fire will run faster than a man. Burn two patches before it reaches us, then get our men to stand on the burnt ground, where the fire can't follow. | Burn safe ground before the fire reaches our men. | Our men stood on the burnt ground, and the fire went round them. | The fire caught us in the open.
truce | The Truce | Between the two armies | the ground between the hosts | plain | heart | morning gold | spring summer autumn winter
Talthybius the herald | One day without fighting, to bury our dead. Don't let anyone break it. | Both sides have agreed to one day of peace to collect their dead. Go out and bring ours back. Some men on both sides have lost brothers and want revenge. Watch them. If anyone attacks, the truce is over. | Bring back our dead and stop anyone breaking the truce. | The truce held. The dead have been buried. | Somebody broke the truce. The dead are still lying out there.
Idaeus the herald | One day without fighting, to bury our dead. Don't let anyone break it. | Both sides have agreed to one day of peace to collect their dead. Go out and bring ours back. Some men on both sides have lost brothers and want revenge. Watch them. If anyone attacks, the truce is over. | Bring back our dead and stop anyone breaking the truce. | The truce held. The dead have been buried. | Somebody broke the truce. The dead are still lying out there.
dark | The Eclipse | The plain, at noon | the plain, in the dark | plain | heart | noon morning gold | spring summer autumn winter
Calchas | The sun will go out today. I've seen the signs. | There will be an eclipse in the middle of the battle. In the dark, no one will know friend from enemy, and our men will panic. Listen for their voices, find them and lead them back to our line. | Find our men in the dark and bring them back to the line. | You brought them back, one by one. When the light returned, our line was whole. | When the light came back, our men were scattered across the plain.
Cassandra | The sun will go out today. No one believes me. | There will be an eclipse in the middle of the battle. In the dark, no one will know friend from enemy, and our men will panic. Listen for their voices, find them and lead them back to our line. | Find our men in the dark and bring them back to the line. | You brought them back, one by one. When the light returned, our line was whole. | When the light came back, our men were scattered across the plain.
tower | The Siege Tower | The low wall by the fig tree | the tower at the fig tree | gate | wall | dawn morning storm | spring summer autumn winter
Epeius the carpenter | Get it to the wall and we can walk into Troy. | I've built a siege tower taller than the wall. Six men push it from behind. Walk in front and keep the Trojans off them. They'll try to burn it. If it catches fire, put it out fast. | Get the siege tower to the wall. | The tower reached the wall, and we fought our way onto it. | They burned the tower before it reached the wall.
Andromache | It's taller than the wall. If it gets here, they walk in. | The Achaeans are pushing a siege tower towards the low wall. The front is covered with wet hides and won't burn. Set fire to it from behind or below, or kill the men who are pushing it. | Destroy the siege tower before it reaches the wall. | The tower burned on the plain. It never touched the wall. | The tower reached the wall. We threw them back, but the wall is damaged.
cars | Chariot Battle | The flat ground in the middle of the plain | the flat ground | plain | ground | morning noon gold | spring summer autumn
Nestor | Stay wide, throw as you pass, and don't stop. | Both sides are sending out every chariot they have. You have a driver, so all you have to do is fight. Throw your spears as you pass the enemy. Stay on the outside of their line. If you stop moving, you're dead. | Win a battle of chariots. | We broke their chariots. The middle of the plain is ours. | They broke our chariots. The wrecks are all over the plain.
Hector | Stay wide, throw as you pass, and don't stop. | Both sides are sending out every chariot they have. You have a driver, so all you have to do is fight. Throw your spears as you pass the enemy. Stay on the outside of their line. If you stop moving, you're dead. | Win a battle of chariots. | We broke their chariots. The middle of the plain is ours. | They broke our chariots. The wrecks are all over the plain.
`);
/** The days that could go either way, which put themselves here: see moments.ts. */
export const MORE: Engagement[] = [];
export const engagementOf = (id: string): Engagement | undefined => ENGAGEMENTS.find((e) => e.id === id) ?? GREAT_DAYS.find((e) => e.id === id) ?? MORE.find((e) => e.id === id);

/** Where the war stands this morning. A "day" is a day on which something happened; there are some eight to a season. */
export interface WarDay { side: Side; day: number; /** the last engagement, how it went, and how many of ours it cost */ last?: { id: string; won: boolean; dead?: number }; /** little left to eat */ hungry?: boolean; /** battles won or lost in a row: 3, -2 */ run?: number; /** a day that comes once, if this is the day for it */ great?: string; /** which part of the war, what has come of the great days, and ordinary days that can't come any more */ act?: number; facts?: Record<string, string>; bar?: readonly string[]; /** the names of those who can't be talked about as if they were still here */ gone?: readonly string[] }
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const seasonOf = (day: number): Season => SEASONS[Math.floor(Math.max(0, day - 1) / 8) % 4];
type When = 'first' | 'won' | 'lost' | 'dear' | 'hungry' | 'late' | 'quiet';
type Note = { side?: Side; text: string; /** only if this is so: `act=1`, `act>1`, `rhesus`, `!rhesus`, `glaucus=friends`, `!glaucus=friends` */ if?: string[] };
/** Does what a line is about agree with what has happened? */
export const true_ = (l: readonly string[] | undefined, act = 3, facts: Record<string, string> = {}): boolean => (l ?? []).every((c) => { const m = /^act([=<>])(\d)$/.exec(c); if (m) return m[1] === '=' ? act === +m[2] : m[1] === '<' ? act < +m[2] : act > +m[2]; const no = c[0] === '!', [k, v] = (no ? c.slice(1) : c).split('='); return (v === undefined ? facts[k] !== undefined : (facts[k] ?? '').split(':')[0] === v) !== no; });
const notes = (s: string): Note[] => s.trim().split('\n').map((l) => { const m = /^([<>]?)(?:\{([^}]*)\} ?)?(.*)$/.exec(l)!, n: Note = { text: q(m[3]) }; if (m[1]) n.side = m[1] === '<' ? 'achaean' : 'trojan'; if (m[2]) n.if = m[2].split(' '); return n; });
/** What fits; and what's about something that has really happened goes first, as often as not. */
const of = (l: readonly Note[], side: Side, gone: readonly string[] = [], act = 3, facts?: Record<string, string>, rng?: Rng) => { const a = l.filter((n) => (!n.side || n.side === side) && true_(n.if, act, facts)), b = a.filter((n) => !gone.some((g) => n.text.includes(g))), c = b.length ? b : a, now = rng ? c.filter((n) => n.if?.some((k) => k[0] !== '!' && !k.startsWith('act'))) : []; return (now.length && rng!.chance(0.55) ? now : c).map((n) => n.text); };
/** How the day begins. < is said in the camp, > in the city. */
export const DAY_REPORTS: Readonly<Record<When, readonly Note[]>> = {
  first: notes(`
<Ten years we've been here. Troy still stands. This year, one way or the other, it ends.
>Ten years they've been outside our walls. This year, one way or the other, it ends.`),
  won: notes(`
We won yesterday. The men are in good spirits.
Yesterday went our way. Hit them again before they recover.
<The Trojans are shut up behind their walls this morning. Good.
>The Achaeans are staying close to their ships this morning. Good.`),
  lost: notes(`
We lost yesterday. The men are quiet.
Yesterday went badly. We can't afford another day like it.
<The Trojans were cheering on the wall all night.
>You could hear the Achaeans celebrating all night.`),
  dear: notes(`
We lost a lot of men yesterday. There are gaps in every company.
The healers worked all night. Many of the wounded didn't live till morning.
We burned our dead before dawn. There were too many to count.`),
  hungry: notes(`
Food is running out. The men are fighting on half rations.
<There's been no meat for a week. Men are getting weak.
>There's a line outside the bakery before dawn, and not enough bread for half of it.
>People are eating the horses.`),
  late: notes(`
The men are worn out. Some of them have been fighting since they were nineteen.
Nobody talks about going home any more.`),
  quiet: notes(`
Neither side attacked yesterday. The men got some sleep.
It was quiet yesterday. It won't last.
Scouts say the enemy is getting ready to move.`),
};
export const SEASON_NOTES: Readonly<Record<Season, readonly Note[]>> = {
  spring: notes(`
The ground is dry enough to fight on again.
<The sea is open. Supplies are coming in.`),
  summer: notes(`
It's too hot to wear bronze by midday. Fight early.
The river is low. It can be crossed almost anywhere.`),
  autumn: notes(`
The rain has started. The plain is turning to mud.
<Winter is coming, and we're still in tents.`),
  winter: notes(`
There's snow on the plain. The nights are killing the wounded.
>There's no firewood left. People are burning their furniture.`),
};
export const RUMOURS: readonly Note[] = notes(`
They say peace talks have started. They say that every month.
They say there's a hidden way in under the wall.
The priests say the war ends this year. They won't say who wins.
<{act<3}They say Achilles is ready to sail home.
<They say Odysseus has been inside Troy, dressed as a beggar.
<They say Achilles has a son, and that he's coming here.
<{act>2 !gift}Something big is being built behind the huts. No one's allowed near it.
<They say Troy is almost out of food.
>{act>1 !penthesilea}They say the Amazons are riding to help us.
>They say the Achaeans have already divided up our houses.
>They say Paris offered to give Helen back, and the king refused.
>Cassandra says the city will burn. No one wants to hear it.
>They say Achilles and Agamemnon hate each other more than they hate us.
>They say the king is melting down gold to pay our allies.
`);
/** What is said of the price: cheap or dear, won or lost. */
export const COSTS: Readonly<Record<'wonCheap' | 'wonDear' | 'lostNear' | 'lostBad', readonly string[]>> = {
  wonCheap: [`We lost very few men.`, `Almost everyone came back.`, `It was a clean victory.`].map(q), wonDear: [`We won, but it cost us badly.`, `We can't win many more battles like that one.`, `There were too many dead to celebrate.`].map(q),
  lostNear: [`It was close. One more push would have done it.`, `We pulled back in good order.`, `We lost, but they paid for it.`].map(q), lostBad: [`It was a massacre.`, `Half the men who went out didn't come back.`, `We left our dead behind. There was no time.`].map(q),
};
/** What it is like at the council when you come in. */
export const COUNCILS: readonly Note[] = notes(`
<Agamemnon has called the captains together. There are three ways to hit Troy today.
<The kings can't agree on a plan. They want to hear yours.
>Hector has the map laid out. There are three threats, and enough men to meet one of them.
>King Priam wants a decision. Where do we fight today?`);


export interface Offer { engagement: Engagement; hour: Hour; pitch: Pitch }
export interface Council { opening: string; offers: [Offer, Offer, Offer] }
/** Three things that could be done today: different grounds and different stakes, none of them what was done yesterday. */
export function council(w: WarDay, rng: Rng, avoid: readonly string[] = []): Council {
  const season = seasonOf(w.day), bar = new Set([...avoid, w.last?.id ?? '']), all = rng.shuffle(ENGAGEMENTS.filter((e) => e.seasons.includes(season) && !w.bar?.includes(e.id))), out: Engagement[] = [];
  for (const strict of [2, 1, 0]) for (const e of all) if (out.length < 3 && !out.includes(e) && (strict < 1 || !bar.has(e.id)) && (strict < 2 || !out.some((o) => o.gain === e.gain || o.ground === e.ground))) out.push(e);
  if (w.hungry && !out.some((e) => e.gain === 'grain')) { const f = all.find((e) => e.gain === 'grain' && !bar.has(e.id)); if (f) out[2] = f; }
  const great = w.great && [...GREAT_DAYS, ...MORE].find((e) => e.id === w.great); if (great) out.unshift(great);
  return { opening: rng.pick(of(COUNCILS, w.side, w.gone, w.act, w.facts, rng)), offers: out.slice(0, 3).map((e) => ({ engagement: e, hour: rng.pick(e.hours), pitch: e[w.side] })) as Council['offers'] };
}
/** The morning, in two or three sentences: how yesterday sits with everyone, and what time of year it is. */
export function dayReport(w: WarDay, rng: Rng): string {
  const l = w.last, w0: When = w.day <= 1 ? 'first' : w.hungry && rng.chance(0.45) ? 'hungry' : l && (l.dead ?? 0) > 60 && rng.chance(0.6) ? 'dear' : w.day > 16 && rng.chance(0.12) ? 'late' : l && rng.chance(0.78) ? (l.won ? 'won' : 'lost') : 'quiet', a = rng.pick(of(DAY_REPORTS[w0], w.side, w.gone, w.act, w.facts, rng)); return rng.chance(0.55) && w0 !== 'first' ? `${a} ${rng.pick(of(SEASON_NOTES[seasonOf(w.day)], w.side))}` : a;
}
export const rumour = (side: Side, rng: Rng, gone: readonly string[] = [], act = 3, facts?: Record<string, string>): string => rng.pick(of(RUMOURS, side, gone, act, facts, rng));
/** After it: what came of that engagement, and what it cost. `dear` when many of ours are dead. */
export const result = (e: Engagement, side: Side, won: boolean, dear: boolean, rng: Rng): [string, string] => [e[side][won ? 'won' : 'lost'], rng.pick(COSTS[won ? (dear ? 'wonDear' : 'wonCheap') : dear ? 'lostBad' : 'lostNear'])];

/** Ways for the war to be over. `victor` is who may be said to have won, if one may. */
export interface Ending { id: string; title: string; when: string; victor: Side | null; achaean: string; trojan: string }
export const ENDINGS: readonly Ending[] = `
wall | The Wall Falls | Troy's walls gave way. | achaean | The wall by the fig tree collapses, and ten years of waiting go through the gap at a run. By nightfall the city is burning. Priam is dead. Helen is brought down to the ships. You won the war, and most of the men who came here with you didn't live to see it. | The wall by the fig tree collapses and the Achaeans pour in. Every street becomes a battle. Priam dies at his own altar. You fight until there is nothing left behind you to defend. Troy has fallen.
horse | The Wooden Horse | The Achaeans finished the wooden horse. | achaean | The Trojans pull the horse inside the walls themselves. You wait in the dark, packed in with thirty others, until the city is asleep. Then you climb down and open the gates. The whole army is waiting outside. Troy burns before morning. | The Achaeans were gone, and they had left a great wooden horse. We dragged it through the gate and celebrated all night. While we slept, men climbed out of it and opened the gates. We woke to fire in the streets. Troy has fallen.
hunger | The City Starves | Troy ran out of food. | achaean | The gates open and the people of Troy walk out, starving, with nothing in their hands. There is no last battle. Agamemnon has his city and Menelaus has his wife. The men stand and look at the people they've been killing for ten years. | There is no bread left, and no horses. People are dying in the streets. Priam gives the order himself: open the gates. We walk out to surrender. The walls were never broken. We were.
burned | The Fleet Burns | The Achaean ships were destroyed. | trojan | The ships burn from one end of the beach to the other. A thousand of them came here. There's no way home now, and no way to go on fighting. Agamemnon sends to Priam to ask for terms. The war is lost. | The whole beach is on fire. The Achaeans stand in the surf and watch their ships burn. By morning they're asking for terms. Hector rides back through the gate, and the city comes out to meet him. Troy has won.
oars | The Achaeans Go Home | The Achaean army would not fight any longer. | trojan | It starts with one crew pushing its ship into the water. By noon half the army has followed. Agamemnon shouts orders and no one listens. We sail home without Helen and without Troy, and leave ten years of our dead behind us. | The wall guard sees it first: sails, hundreds of them, heading west. People run out of the gates and down to the empty beach. After ten years, it's over. Troy still stands.
oak | Peace | Both sides chose to end the war. | | Priam and Agamemnon meet between the armies and make peace. Helen may go where she chooses. The dead are given back, and Troy will pay for the ships. You came here to take a city. Instead you're going home alive. | Priam and Agamemnon meet between the armies and make peace. The gates stand open for the first time in ten years. Men who tried to kill you last month are buying bread in your street. It's over, and you're alive.
held | Troy Survives the Horse | The gate was shut again and the palace held. | trojan | The trick almost worked. We were inside the city, but the Trojans shut the gate behind us and held the palace. Those of us who could climb got out over the wall. The rest are dead. There's no other plan. The army is going home. | They were inside the walls and it still wasn't enough. We shut the gate, held the palace and hunted them through the streets until dawn. A third of the city is ash. But Troy is still here, and the Achaeans are leaving.
eleventh | The War Goes On | A year of fighting settled nothing. | | Another year is over. The wall still stands, the ships are still here, and thousands more are dead. New men arrive from home and ask how long it will last. No one can tell them. Tomorrow we fight again. | Another year is over. They haven't broken the wall, and we haven't driven them into the sea. We've buried thousands more. Tomorrow they'll come again, and we'll be waiting.
`.trim().split('\n').map((l) => { const [id, title, when, victor, achaean, trojan] = l.split('|').map(q); return { id, title, when, victor: (victor || null) as Side | null, achaean, trojan }; });
