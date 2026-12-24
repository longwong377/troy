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
export const ENGAGEMENTS: readonly Engagement[] = `
ford | The Water | The ford of Scamander | the ford of Scamander | ford | water | dawn morning gold | spring summer autumn winter
Nestor | Whoever holds the water holds the day. I said so in the first year. | They have crossed in the night, and are sitting on our side of the river with their feet in it. The horses have had nothing since yesterday. Go down and move them back. It's knee-deep and slippery; nobody can get round you there, and you can't get round anybody. | Water for the horses, and the road to the city. | The horses drank until they had to be pulled off. | They hold both banks. We're drinking from the marsh, and it shows.
Hector | If they stay on their own side of it, I can sleep. Some of you might even join me. | The river is the only wall we have that they haven't insulted. Today they mean to come over it with their horses. Stand in the shallows, and don't be drawn across; on the far side there are more of them. Mind the stones, they're green. Your grandmothers washed shirts there. | Our side of the river, and tonight's sleep. | They went back over it quicker than they came, and wetter. | They're across. From the wall one can see what they're having for supper.
wood | Timber | Under the northern hills | the hills | hills | timber | morning noon storm | spring summer autumn winter
Odysseus | I've burned more friends this month than we have trees for. Somebody has to go up the hill. | There's no wood. The pyres have had it, and the ships want some, and nobody will burn the benches yet. Forty men with axes are going up under the northern hills. They can't hold an axe and a shield as well. You're to be the shield, until the carts are full. | Pine for the pyres, planks for the ships. | Nine carts. The whole camp smells of pine, and nobody has asked what it's for. | We left the axes behind. It'll be the benches, then.
Polydamas | Let them have the thorn. Not the pine. My father planted that pine. | You can hear them from here when the wind's right: axes, up under the hills. That is your great-grandfathers' wood. It was planted for roofs. Every tree that goes down up there comes back as a ladder, or as a ship that can go on staying. Go up quietly, and have a word with them. | No ladders this month. | They left the axes. They're good axes. | One can see the bare place from the tower, like a patch on a dog.
grain | Rags on the Wheels | The southern ford, by night | the southern ford | south | grain | night | autumn winter spring
Odysseus | Forty carts. How do I know? I walked beside one. | They've been getting it in past us for a year: barley, from the south, by night, with rags round the wheels. Tonight there are forty carts at the southern ford. Stop them. Nobody needs to be a hero about it; it is a robbery. The drivers are farmers. Let them run, if they'll run. | Bread for us, and none for them. | Barley bread, hot. Men ate it standing up, with their eyes shut. | They got in. We could smell the baking from here.
Antenor | There are people in this city who have begun to look at the doves. | Forty carts are coming up from the south with rags on their wheels. It's all the bread there is. They have got as far as the lower ford, and somebody has talked. Go down and walk beside them. The drivers haven't been told. They're only farmers. If they knew, they would stop. | A month's bread. | Thirty-one carts. The baker wept on the first of them. | No carts. The baker swept the floor, and has sieved what he swept.
ladders | Ladders | The wall by the fig tree | the fig tree | gate | wall | dawn noon storm | spring summer autumn
Menelaus | It's lower by the fig tree. My mother could get up it, if someone held her basket. | There's a place by the fig tree where the wall is a man's height lower, and they know that we know. Thirty ladders. The Cretans will keep their heads down for you. Don't stop on the rungs; everyone behind you has to stop too. Nobody has come back yet to tell us about the top. | A foot on the wall. | Eleven men stood on top of it for as long as it takes to say so. They haven't stopped saying so. | The ladders make good firewood. That's all one can say for today.
Andromache | By the fig tree. I've told him, and told him. I can see it from where I sew. | They're carrying ladders down to the fig tree. That stretch was never finished properly; ask any old man, and he'll tell you whose cousin built it. There are stones piled all along the walk. Take the forked poles. Push when there are five on it, not one. Five is when it goes. | The wall. There is only the one. | We kept four of the ladders. They're well made. Somebody's using one for the figs. | They've stood on it. It doesn't feel so high now.
ditch | The Ditch | The ditch before the ships | the ditch | ships | ships | gold dusk storm | spring summer autumn winter
Ajax | Behind me is my ship. I won't say it again. | They have come the whole way across the plain, and they haven't gone home for the night. Nobody likes that. They're in the ditch. Behind you are the huts, and behind the huts are the ships, and behind the ships it's rather deep. The cooks have got spits. Stand where you are. | The ships; every way home that there is. | They've gone. One prow is scorched. The shipwright has been seen stroking it. | They're this side of the ditch. We sleep in our armour, those who sleep.
Hector | We always go in at dark. Not tonight. | For nine years we've gone in at sundown, like hens. Tonight we stay out. There's the ditch, there's the fence, and behind it you can see their masts, as thick as reeds. They've nowhere to go but into the sea. Nobody need be cruel. Only push; and keep pushing until somebody's feet are wet. | An end to it. | We slept on their side of the ditch. At least, we lay down there. | Back over the ditch in the dark, and fewer. The hens have gone in.
body | Someone Left Out There | The ground below the wall | the plain | gate | heart | noon gold dusk | spring summer autumn winter
Antilochus | He owed everyone money. We want him back all the same. | He's lying out by the chariot, on his face, and they've seen him too. By tonight he'll be without his armour, and by tomorrow there'll be birds. Nobody is ordering anyone. But he was third oar, and he had a way of singing when it rained. Take a cloak to carry him in. | One man, and how the rest of us sleep. | We got him. Somebody washed his hair, and found that he'd gone grey. | They have him. It rained in the evening, and nobody sang.
A woman at the gate | He went out without his breakfast. | He fell a stone's throw from the wall, so his mother has seen. She has been up there since with her hands flat on the parapet. She hasn't said a word to anyone. The Achaeans are coming for his armour, which was his uncle's, and never fitted. Never mind the armour. Bring him in. | One man, and his mother. | He's in. She has done his strap up. It had always come undone. | She's still up there. Someone has put a shawl round her.
tomb | The King's Hill | The tomb of Ilos | the tomb of Ilos | plain | ground | dawn morning noon | spring summer autumn winter
Nestor | Stand on Ilos. He won't mind. I knew him slightly. | There's one hill on that whole plain, and it has a dead king in it. From the top you can see into both camps; and anyone up there has a slope in front of him. We've had it fourteen times. Get there first, and sit on it, and be sitting on it when the horn goes. | The one hill there is. | We're on it. The view is of a wall. | They're up there now. One of them waved.
Priam | He was my grandfather. Ask him to excuse your feet. | Ilos built the city, and asked to be put where he could look at it. He has had armies on his chest for nine years. The Achaeans are coming to take him again. Stand round the column. If you must break something, break them; and wipe your feet when it's over. The king will ask. | The founder's grave, and the view from it. | He is ours again. Somebody has stood his column up straight. | They have hung their washing on the column.
sleepers | Where Nobody Set a Watch | The end of the line, by night | the hills | hills | allies | night | spring summer autumn
Diomedes | I'm awake anyway. | A new lot has come to help them: Thracians, tired, camped at the end of the line where nobody's told them to set a watch. Their horses are white; you can see them from here. Blacken your faces. Go in on your bellies. It isn't the kind of thing that gets sung, so nobody need tell the singer. | White horses, and a friend the less for them. | White horses. They're very gentle. They look round at every sound. | They had set a watch after all. He was a light sleeper.
Hippocoon of Thrace | I told my cousin to post a sentry. "Against whom?" he said. "We only came today." | The Thracians came in at sunset, and lay down where they stopped. Nobody thought to tell them what it's like here. The dog has gone quiet at the end of the line. Get up, and don't shout. Go along it with your hand on each man's shoulder, and see which of them wake. | Friends, who came a long way to be here. | They're up, and very angry. They want to know if it is always like this. | Twelve of them never woke. We've had to explain it to the others in signs.
champion | One of Yours, One of Ours | Between the two armies | the plain | gate | heart | morning noon dusk | spring summer autumn winter
Agamemnon | It would be cheaper. One man. I'm told that you are one. | There's somebody walking up and down between the lines, shouting. He has a good voice. He says that we all have mothers, which is true, and other things, which aren't. The men have stopped laughing. One of us must go out to him, while the rest sit down. You looked up. That was a mistake. | What both armies will say tonight. | They carried you back. Somebody was sick on you. It was affection. | Nobody has said much. We sat and watched it, and it didn't take long.
Helenus | I've looked, and you don't die today. I'd have told you so in any case. | One of them has come out by himself and stuck his spear in the ground. He wants to know whether there's anybody in there, or if it is only walls. Half the city is up on the tower with something to eat. Go out by the small door. When they shut it behind you, don't look round. | What the wall thinks of itself. | The old men say that it was done better in their day. They said it on their feet, cheering. | They came down off the tower quietly. There was food left over.
springs | The Washing Troughs | The two springs under the wall | the springs | gate | water | dawn dusk night | summer autumn
Odysseus | No one has ever held a city with nothing to wash in. | Under the wall are two springs, and stone troughs where the women used to wash. They still creep out to them. There's one well inside, and it's low. So we stand on the springs. It's not much of a thing to be told to do. If there are women there, let them pick up their jars, and wait. | Their water. | We hold the springs. The men don't care to drink from them. They can't say why. | They have their water. One of them threw a jar at us, full.
Myrto the washerwoman | We'll want an hour. Sheets don't hurry. | The cistern's down to the green part. Sixty women are going out by the small gate to the old springs, with every jar in the city. They've asked for no help. They say that you clatter. Stand between them and the plain, and face outward; and when one of them tells you to move your feet, move them. | Ten days' water, and sixty women. | Every jar came back full but two, and those had been thrown. | We got the women in. The jars are still out there, standing in rows.
host | Everybody | The plain | the plain | plain | ground | morning noon gold | spring summer autumn
Agamemnon | All of them. All of us. I have had a dream about it. | The king's had a dream, and it told him today. So everyone is going; cooks, too. There's no ford to hold, and no hill. There's a great deal of grass, and at the other end of it are people who have been told the same by somebody. Keep your left-hand man. Come back with him, if you can. | Everything, the king says. He says so every year. | They broke. It went to and fro for so long that nobody can say which time was the last. | The king is not talking about his dream.
Priam | They've all come out. I counted as far as I could, and then sent for someone younger. | From the tower it looks like harvest, all that yellow, moving. It's bronze. They've come out with everything they have; so every man who can stand is going through the gate, and some who can't have asked to be leaned on something. There is nothing to hide behind. Be the thing that somebody else is hiding behind. | The plain, as far as the river. | They went back to their ships in three different directions. | The gate was shut too early, and then opened, and then shut. We don't discuss it.
road | A Month on Foot | The southern ford | the southern ford | south | allies | dawn morning gold | spring summer
Idomeneus | Lycians. They shoot very well. I'd rather they did it in Lycia. | Friends of theirs are coming up the southern road: Lycians, five hundred, with their own bread and a great many arrows. They have walked for a month. It would be a kindness to meet them before they've had a chance to sit down. Take the ford, and stay in it. Once they're inside, they'll be there for years. | Five hundred more bows on that wall, or none. | They've turned round. It's a long road back, and they left us the bread. | They're in. We heard the cheering, and then the tuning of the bows.
Sarpedon | I've come a month on foot to help you. You might meet me half-way. | The Lycians have come a month on foot, to a war that has nothing to do with them, since they said that they would. They're at the southern ford, and so are the Achaeans. Go and bring them in. There's supper on. It would be a poor thing if they died within sight of the lamp. | Five hundred friends. | They came in singing. Nobody knew the words, and everybody joined in. | Forty of them got here. We gave them all five hundred suppers.
barley | A Field in the Middle | The barley on the plain | the barley | plain | grain | morning noon gold | summer
Daetor the cook | Bring one thing in dry. That's all I ask. One. | It's ripe; and it's in the middle. Whoever sowed it is dead, or inside. Both sides have been looking at that field for a week, and pretending not to. Today there'll be men out there with sickles, and you in front of them. Try not to fight in it. Every time somebody falls down, that's a loaf. | Bread, if there's any left standing. | Half of it's in. The other half we fell on. | Beans.
Sito the baker | I've an oven, and a shovel, and a street full of faces. I only lack the one thing. | That's old Dresus's field. He put the seed in by moonlight, and didn't live to see it up. It's ready today, and tomorrow it will be on the ground. The reapers are his daughters, mostly. They've tied their skirts up, and they are not going to stop for anybody. Stay ahead of the sickles. | Bread until the winter. | All in by dark. Some Achaeans have been treated for sickles. The daughters won't discuss it. | They burned what they couldn't carry. For an hour it smelled exactly like bread.
cattle | Seventy Head | The northern hills | the hills | hills | grain | dawn morning storm | spring summer autumn
Ajax | Meat. | The cook's stew has had nothing in it since the new moon but the spoon. There are cattle up in the northern hills, sixty or seventy, the king's own. Go up, and be friendly to them, and bring them down. There will be herdsmen, who'll be less friendly. Don't run. If you run, they run. | Supper. | Fat ran down our arms. A man from Pylos wept, and said that it was the smoke. | No cattle. One of them chased us.
Aeneas | They did this to me in the first year. I was only minding my own cows. | There are seventy head left, up under the hills, and four old men and a dog to mind them. The Achaeans have gone up there with ropes. That isn't only beef. It's the plough, and the milk, and next year. Go round by the thorn, and get above them. The brown one is called Dawn; she'll follow you. | Milk, and next year's ploughing. | Dawn walked in at the gate ahead of everyone, like a queen. | One could smell it from the wall. The children asked what it was.
open_gate | Open | The Scaean Gate, at evening | the Scaean Gate | gate | wall | dusk gold | spring summer autumn winter
Diomedes | It's open. Look at it. It is standing open. | They were slow getting in tonight. The gate's still open, and there's a crowd in it, carts, wounded, somebody's bed; they can't shut it without shutting it on someone. In nine years there have been three evenings like this. Run. Don't stop for armour, don't stop for anyone. Get something in between those doors, if it's only you. | The gate. | We were under the arch, a dozen of us, before it shut. We know now how thick it is. | It shut. You could hear the bar go across from here to the ships.
Pylartes of the gate | I can shut it on the Achaeans. I can't shut it on Lampus and his cart. | There are two hundred still outside, and the gate can't be shut on them. Pylartes has told the king that he won't. So somebody must go out past the carts, and stand in the road, and be a gate until they're through. It's about as wide as twelve men. You're to be one. Listen for the bar; then run. | Two hundred people, and a gate. | Everyone's in. Pylartes let nobody else touch the bar. | It was shut on some of them. Pylartes did it himself. He hasn't spoken since.
fire | A Smell of Pitch | The ships, by night | the ships | ships | ships | night | summer autumn winter
Harmon the shipwright | Not her. I've built her four times. I haven't a fifth in me. | There's a smell of hot pitch, and it isn't ours. Somebody's in the ditch with something covered up. If one ship goes, the next goes; they're drawn up like loaves. Never mind the fine fighting. Put out the pot, and then the man. There are buckets at every stern. They are supposed to be full. | The way home. | Two scorched, none lost. The buckets were not full. That has been spoken of. | Nine ships. Nobody could look away from it, or at one another.
Hector | If they see you, throw it and run. If they don't see you, do the same, but later. | Coals, in a pot, in a wet hide. It isn't heavy. You will go across the whole plain on your belly; and on the far side are a thousand ships, full of pitch and old rope. Get the pot to a stern, and get it under. They will want very much to stop you. | A night that the children will be told about. | It was light enough on the wall to see one another's faces. Everyone looked younger. | The pots went out one after another, a long way off. We counted them from the tower.
wounded | The Ones Still Talking | Between the lines, on the plain | the plain | plain | heart | noon gold dusk | spring summer autumn winter
Patroclus | I've run out of thread. Bring them anyway. I'll use hair. | It stopped raining about noon, and since then we've been able to hear them. There are four who can still answer when somebody calls. The rest of the noise is birds. The others go round among them with short knives, looking for rings. Go out, and get them up. They'll say that they can't walk. They can walk. | Four men, and what the others lie awake thinking. | All in. One had been telling a joke since noon, and got to the end of it as they sat him down. | It's quiet out there. Nobody has said how quiet.
Hippothous the physician | I can do a great deal with a man who's here. | You can see them from the tower, if you've good eyes, and I would sooner that you hadn't. Four of them are moving. There's a woman up there who's been waving a cloth to one of them since the morning, and he waves back. He waves with the other hand, now. I'll put the water on. | Four men, and one cloth. | All of them. She's folded the cloth up, and put it away with the good ones. | She went on waving until it was dark. She said that you never know.
herald | A Man with a Stick | The road before the Scaean Gate | the road before the gate | gate | heart | dawn morning noon | spring summer autumn winter
Talthybius the herald | In my grandfather's day you could go through a battle with this stick, and come out clean. | I am to go across and ask them for one night: no fighting from the river to the oak, so that everyone can fetch what's theirs. A herald's sacred. He can't be touched. I'd like somebody beside me all the same, in case anyone over there came late to that lesson. I don't run. It looks bad. | One night, for picking them up. | They said yes. We were out there till it was light, both lots of us, with lamps. Somebody lent somebody a cart. | He went over by himself in the end, in a manner of speaking. They sent back the stick.
Idaeus the herald | The king says that I'm to ask nicely. I've been asking nicely for nine years. | I've done this eleven times, and I have always come back. Walk as if you were bringing somebody's dinner. I'm to ask them for a night, for the dead; I've been told not to mention Helen. If you would come with me as far as their fire, I'd be obliged. Stand on my left. That's the ear that works. | One night, for picking them up. | We've a night. He's asked to be woken for the end of it. | They have brought him home on a door. He had been told not to mention her, and he hadn't.
word | Three Men to Tell | The plain, all along the line | the plain | plain | ground | morning noon storm | spring summer autumn
Odysseus | A plan is a thing that three men know at the same time. We've never had one. | We push on the left, and the right hears of it at supper. Today I want everybody to go at once, when the horn goes twice. It can't be shouted; they'd hear. Ajax thinks that signals are cheating. So somebody has to run along the line and say it into three ears. They'll shoot at anyone who's running sideways. | One day on which we all did the same thing. | It went twice, and we went. All of us! Old men are asking to be told about it, and they were there. | It went twice. Some of us went. It's remarkable how few some is.
Polydamas | I have an idea. My brother isn't to be told that it was mine. | He leads from the middle, and thinks that the ends can see him. They can see dust. If all three went together, on a horn, only once, I believe that they would go over backward. I've drawn it on a tile. Take it to the three captains. Don't let them keep the tile; they'll start improving it. | One day on which we all did the same thing. | All of us, together. Hector says that it came to him in the night. | The horn went, and everybody looked at everybody. The tile has been found. Someone had drawn a horse on it.
bows | The Far-off Men | The slope under the hills | the hills | hills | heart | dawn morning gold | spring summer autumn
Diomedes | I've had this one in my foot. A man you couldn't see did that to me, and laughed. | There are five Lycians up on the shoulder of the hill, with baskets of the things. They've been there since the dew. Every time we get into line it comes down on us like somebody emptying a drawer; and three men sit down, and we begin again. Go round by the thorn. They don't like it close to. Who does? | A day without looking up. | It's stopped. We found out that there were larks. | They're still at it. We've begun to know the sound of each of them.
Pandarus of Zeleia | They have somebody who's almost as good as I am. I'd like it seen to. | Cretans. You can tell by the feathers: they use anything; there was a hen in one of them. Five men, up on the slope, and a great many hens. I've been trying to get them since sunrise, and they me, and everyone in between is becoming short with us. Go up there and be rude to them, with something heavy. | A day without looking up. | They ran, and left the baskets. We're using their hens. | They shoot whenever anybody stands up. We've been carrying the water about on our knees.
`.trim().split('\n').reduce<string[][]>((a, l, i) => { if (i % 3) a[a.length - 1].push(l); else a.push([l]); return a; }, []).map(([h, a, t]) => { const [id, title, place, where, ground, gain, hours, seasons] = h.split('|').map(q); return { id, title, place, where, ground: ground as Engagement['ground'], gain: gain as Gain, hours: hours.split(' ') as Hour[], seasons: seasons.split(' ') as Season[], duel: id === 'champion', achaean: pitch(a), trojan: pitch(t) }; });
export const engagementOf = (id: string): Engagement | undefined => ENGAGEMENTS.find((e) => e.id === id);

/** Where the war stands this morning. A "day" is a day on which something happened; there are some eight to a season. */
export interface WarDay { side: Side; day: number; /** the last engagement, how it went, and how many of ours it cost */ last?: { id: string; won: boolean; dead?: number }; /** little left to eat */ hungry?: boolean; /** battles won or lost in a row: 3, -2 */ run?: number }
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const seasonOf = (day: number): Season => SEASONS[Math.floor(Math.max(0, day - 1) / 8) % 4];
type When = 'first' | 'won' | 'lost' | 'dear' | 'hungry' | 'late' | 'quiet';
type Note = { side?: Side; text: string };
const notes = (s: string): Note[] => s.trim().split('\n').map((l) => (l[0] === '<' ? { side: 'achaean', text: q(l.slice(1)) } : l[0] === '>' ? { side: 'trojan', text: q(l.slice(1)) } : { text: q(l) }));
const of = (l: readonly Note[], side: Side) => l.filter((n) => !n.side || n.side === side).map((n) => n.text);
/** How the day begins. < is said in the camp, > in the city. */
export const DAY_REPORTS: Readonly<Record<When, readonly Note[]>> = {
  first: notes(`
<The tenth spring. Nobody said anything about it. There was a new notch in the post, that's all, and the knife left sticking in the wood.
>The tenth spring. The storks have come back to the gate tower. They had to look for it; there's less of it than there was.`),
  won: notes(`
<We're half a mile further on than yesterday. It looks just the same, but people keep walking out to stand on it.
<There was meat. Nobody asked the king what he was sorry about.
>They opened the gate for an hour, and let the children out as far as the fig tree. None of them had ever seen it from below.
>There was music in the street of the potters, until somebody came and asked, very politely, if it could stop. They had one laid out next door.
Everybody's kind this morning. Men keep giving one another things. It won't last.
We won, they say. One man has been going round asking what it was that we won. He isn't being funny.
The young ones can't stop talking about it, and the old ones can't start.`),
  lost: notes(`
It's quiet. Everyone is being careful how he puts things down.
There's a deal of mending to do. It's a mercy, in its way; everybody has something in his hands.
Somebody went round in the night and covered the faces. No one will say who it was.
<Three men were found this morning sitting in their ship with the oars out. They only wanted to see what it was like, they said.
<The king has sent to say that he's proud of us. We had wondered whether he was up.
>The women were on the wall before it was light, to count. They do it on their fingers, under their shawls, so as not to be seen.
>They haven't rung the bell for it. When they don't ring the bell, everyone knows.`),
  dear: notes(`
There are more cloaks than men this morning. Take one. He would have wanted you to; he'd have wanted it back as well.
They've closed up the benches so that the gaps don't show. We all know where the gaps are.
There's one fire where there used to be four. We sit rather close.`),
  hungry: notes(`
<The bread's half beans. The other half is a secret.
<Somebody caught a gull. It was shared out among nineteen, and there was a speech.
>There isn't a dove left on the temple roof. The priestess has said nothing; but she has counted them.
>The baker has baked bricks, to have the smell of the oven. People came and stood in the street.`),
  late: notes(`
Somebody asked at the fire how long it had been; and somebody told him, and that was the end of the evening.
The song about the first year has nine more verses than it had. Four of the men in it were never here.`),
  quiet: notes(`
Rain, and nobody came out. Both armies lay and listened to it, and for once it was falling on everybody.
There's a dog that goes between the two sides. It's fat. No one will say that he has been feeding it.
Nobody died yesterday. The man who digs went about all evening not knowing what to do with himself.
A sentry has reported an owl. He reported it again at midnight. He's been told that owls needn't be reported.
<Somebody's mother has sent a cheese. It has been eight months at sea. There was a guard on it all night.
>A child was born in the gate tower, in the middle of the shouting. They've called her Irene, which is Peace. The neighbours think that it's asking for trouble.`),
};
export const SEASON_NOTES: Readonly<Record<Season, readonly Note[]>> = {
  spring: notes(`
The swallows are back. If you hang your helmet up, they'll be in it.
Every grave on the plain has flowers on it that nobody planted.
In another year, this would be the week for the lambs.
<It's the sailing season. No one has said so.`),
  summer: notes(`
The river's down to its stones. You can see what has been in it.
By noon you can't lay a hand on the bronze. Both armies are looking for the same tree.
Dust until dark. You know your friends by their coughs.
>The figs are ripe on the tree below the wall. Men have died for one. They're good figs.`),
  autumn: notes(`
The cranes went over, going south, for most of a day. Everyone stopped, and looked up, on both sides.
The evenings are drawing in, and the fighting stops sooner. Nobody has complained.
The first rain has washed the plain, and some things have come up that we'd put away.
<They'll be treading the grapes at home. One's feet remember.`),
  winter: notes(`
Snow on the plain, and not a mark on it but the dog's.
The wine froze, and split the jar; so each man had a piece of it, to suck.
<The ships are under hides. So are the men.
>They're burning the doors of the empty houses. There are enough of them.`),
};
export const RUMOURS: readonly Note[] = notes(`
It's all been settled, they say, and nobody has the heart to tell the heralds.
The river has a grudge, they say, and it is keeping a list.
There's a way in under the wall. They say so of every wall.
The gods have gone to a dinner in Ethiopia, and there's nobody minding us.
Nine days to the end of it. That's what they said on the ninth day of the first year.
There's a ship on her way with new sandals for everyone. She has been on her way since the second summer.
<Achilles is packing. His man was seen greasing the ropes.
<The queen in Mycenae has sent word to Agamemnon that all's well, and he's to take his time.
<Odysseus hasn't been in his bed for two nights; and there's a new beggar in Troy.
<There's a boy coming, from Scyros. They say that he has his father's shoulders, and no beard yet.
<Calchas has seen something, and won't say what. He asked for his washing early.
<They're boiling harness in there. A man smelled it.
<Any night after the new moon the wind's fair to Euboea. Everybody knows that; and nobody's said it.
<There's something being built behind the huts. It's got legs.
<If you put your ear to that wall, they say, you can hear someone singing to a child.
>There's a queen coming, from beyond Phrygia, with twelve women. They don't stop for anything.
>The Achaeans have drawn lots for our houses. Mine fell to a man from Pylos. I hope that he likes steps.
>They sit and look at the sea, all of them together, in the evenings. The wall guard says that it's hard to watch.
>Paris is going to give her back. Paris has been going to give her back since he got here.
>Cassandra says that... Well. Nobody stayed to hear.
>The old image has been moved out of the temple. It hasn't been moved. Nobody's to ask.
>There's a low door somewhere. The women know. Ask your wife; she'll tell you that there isn't.
>Their ships are rotten. A child could put her thumb through one. No one has sent a child.
>The king's been selling the gold cups to a man from Sidon, one at a time, and drinking out of his hand.
`);
/** What is said of the price: cheap or dear, won or lost. */
export const COSTS: Readonly<Record<'wonCheap' | 'wonDear' | 'lostNear' | 'lostBad', readonly string[]>> = {
  wonCheap: [`We've all come back. We keep counting, to hear it.`, `It cost six men. People keep saying "only".`, `Hardly a scratch. Everyone's looking round for what's wrong.`].map(q), wonDear: [`There were more of us this morning, to be glad about it.`, `It cost more than it was worth; but that isn't how they'll tell it.`, `We won. Would somebody go and tell the tents?`].map(q),
  lostNear: [`It was very near. That's worse, if anything.`, `One more push would have done it. They'll be saying the same over there.`, `Nobody ran. We walked. It ought to count for something.`].map(q), lostBad: [`Don't ask tonight. Ask in a week or so; and ask somebody else.`, `Whoever can still stand is carrying whoever can't.`, `It'll have a name, this one. We'll all be asked if we were there.`].map(q),
};
/** What it is like at the council when you come in. */
export const COUNCILS: readonly Note[] = notes(`
<The kings have been at it since supper. There are three pebbles left on the sand table, and somebody has to pick one up.
<Agamemnon says one thing, and Odysseus another, and Nestor is telling them about Pylos. It comes down to three.
<Nobody wanted to be the first to speak, so they have asked you. You had only come in to hold the lamp.
<Somebody's drawn the plain in spilt wine. It's drying. You had better be quick.
>Hector has the plain laid out in flour on his mother's table. He's wiped it clean twice. There are three marks left.
>The old men have said no to everything, and gone to bed. That leaves three things which one could actually do.
>The king asks what you think. It has gone very quiet. He's holding up three fingers.
>Antenor thinks that we should talk to them. He's been thanked. Now: which?`);

export interface Offer { engagement: Engagement; hour: Hour; pitch: Pitch }
export interface Council { opening: string; offers: [Offer, Offer, Offer] }
/** Three things that could be done today: different grounds and different stakes, none of them what was done yesterday. */
export function council(w: WarDay, rng: Rng, avoid: readonly string[] = []): Council {
  const season = seasonOf(w.day), bar = new Set([...avoid, w.last?.id ?? '']), all = rng.shuffle(ENGAGEMENTS.filter((e) => e.seasons.includes(season))), out: Engagement[] = [];
  for (const strict of [2, 1, 0]) for (const e of all) if (out.length < 3 && !out.includes(e) && (strict < 1 || !bar.has(e.id)) && (strict < 2 || !out.some((o) => o.gain === e.gain || o.ground === e.ground))) out.push(e);
  if (w.hungry && !out.some((e) => e.gain === 'grain')) { const f = all.find((e) => e.gain === 'grain' && !bar.has(e.id)); if (f) out[2] = f; }
  return { opening: rng.pick(of(COUNCILS, w.side)), offers: out.slice(0, 3).map((e) => ({ engagement: e, hour: rng.pick(e.hours), pitch: e[w.side] })) as Council['offers'] };
}
/** The morning, in two or three sentences: how yesterday sits with everyone, and what time of year it is. */
export function dayReport(w: WarDay, rng: Rng): string {
  const l = w.last, w0: When = w.day <= 1 ? 'first' : w.hungry && rng.chance(0.45) ? 'hungry' : l && (l.dead ?? 0) > 60 && rng.chance(0.6) ? 'dear' : w.day > 16 && rng.chance(0.12) ? 'late' : l && rng.chance(0.78) ? (l.won ? 'won' : 'lost') : 'quiet', a = rng.pick(of(DAY_REPORTS[w0], w.side)); return rng.chance(0.55) && w0 !== 'first' ? `${a} ${rng.pick(of(SEASON_NOTES[seasonOf(w.day)], w.side))}` : a;
}
export const rumour = (side: Side, rng: Rng): string => rng.pick(of(RUMOURS, side));
/** After it: what came of that engagement, and what it cost. `dear` when many of ours are dead. */
export const result = (e: Engagement, side: Side, won: boolean, dear: boolean, rng: Rng): [string, string] => [e[side][won ? 'won' : 'lost'], rng.pick(COSTS[won ? (dear ? 'wonDear' : 'wonCheap') : dear ? 'lostBad' : 'lostNear'])];

/** Ways for the war to be over. `victor` is who may be said to have won, if one may. */
export interface Ending { id: string; title: string; when: string; victor: Side | null; achaean: string; trojan: string }
export const ENDINGS: readonly Ending[] = `
wall | The Place by the Fig Tree | The wall has no strength left. | achaean | It isn't a gate that goes, in the end, or a tower. It is an old place by the fig tree, where somebody had once been careless with the mortar; and then you're standing on the wrong side of it, and there is a street. Everyone has stopped. Ten years; and not one man can think, for a moment, what it was that he'd wanted to do first. | There's a gap by the fig tree with the evening in it. You can see straight out to the sea. People come and stand behind you, with pans, with loom-weights, with the leg of a table. Nobody gives an order. The old king has come down, in his armour, and asks you where you would like him to stand.
horse | The Gift | The Achaeans have timber enough, and nothing else has worked. | achaean | It's only wood. You've been telling yourself so all night with your knees in your ears. Then a latch, and a rope, and a street with garlands; and the man beside you, who has not spoken since noon, says, "It's just like anywhere." It is. That's what none of you will ever manage to explain to the people at home. | Everybody had a hand on the rope. That's what you will all remember, those who remember. It came in as if it weighed nothing. The children had hung its legs with flowers; and you slept that night, for the first time in ten years, right through, until the light woke you, and it wasn't the light.
hunger | The Last Loaf | There is nothing left to eat in the city. | achaean | They came out by themselves, in the end, with nothing in their hands: first the old, and then the rest, very slowly; and they sat down in front of us on the grass. We had waited ten years to see their faces. The cook came up with his pot, without being told to, and stood there. Then he began at the left. | The baker brought the last loaf up to the palace himself, on the shovel, with a cloth over it. The king looked at it for some time, and asked how many there were in the city. Then he told Pylartes to lift the bar. "Both doors," he said. "We may as well go out like people."
burned | A Thousand Ribs | The ships are gone. | trojan | They burn from the middle of the line out to both ends, and it's as bright as a feast. Men stand in the sea up to their chests, and watch. After a time someone says that there's good land up the coast. Someone else says that his wife will have married again. We had always supposed that it would be decided by fighting. | In the morning there are a thousand black ribs on the beach, and men sitting among them with their hands between their knees. Nobody had thought about what came next. It's the old king who says it. "Well, they can't stay there," he says. "Take them some bread."
oars | The Oars | The Achaeans have no heart left for it. | trojan | No one gave the order. A man from Euboea went down to his ship, and put his shoulder to her; and the man next to him, after a time, put his. By noon there were forty in the water. When the wall had gone down behind the sea somebody began to sing, and it turned out that we had all forgotten the words. | One morning there's no smoke. You send a boy, and then a man, and then everybody goes. There's the ditch, and a great many post-holes, and a dog. People walk about in it, touching things. Nobody cheers. An old woman sits down on the sand, and takes off her sandals, and puts her feet in the sea.
oak | Under the Oak | Both sides have given back their dead, and spared the living, and are tired. | | It was done under the oak, by two old men, in an afternoon. She's to go home, if she likes. There's to be so much bronze, and so much oil. "Is that all?" somebody says. It had been all, ten years ago. We've begun to pack. People keep sitting down. | They've opened both leaves of the gate, and put stones against them to keep them so. There are Achaeans in the street, in their shirts, looking at jars. Nobody knew what to say to them. Then the potter said that it was a fleece for two; and a man with a scar right down his face said that that was robbery; and it had begun.
eleventh | The Eleventh Year | Four seasons are gone, and nothing is decided. | | Somebody has cut another notch. There was no room left at the front of the post, and he's had to begin again at the back. The ships have been tarred. The stew is on. A new lot came in yesterday, boys, with clean straps, and one of them asked what it was about. He was given a bowl, and somebody moved up. | The storks have come back to the tower. There is barley in, somehow; there's been a wedding in the lower town. They are still there, and so are we. The children don't say "when the war is over." They say "when I'm on the wall." Tonight somebody will light the lamp, as always, and say good night, and mean the whole plain.
`.trim().split('\n').map((l) => { const [id, title, when, victor, achaean, trojan] = l.split('|').map(q); return { id, title, when, victor: (victor || null) as Side | null, achaean, trojan }; });
