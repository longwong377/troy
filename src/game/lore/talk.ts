// What people say when you stop. Written as plain text below and read into small trees: a start, two or three things you
// could answer, and what comes of it. ' and " are turned into the proper marks; what stands in ( ) is done, not said.
import type { RunRecord, Side } from '../deeds.ts';
import { true_ } from './war.ts';
import { ROLES, type Role } from '../../world/things.ts';
import type { Rng } from '../../core/math.ts';

export interface TalkState {
  side: Side;
  /** days since the tenth year began, from 1; the longer stories move with it */
  day: number;
  hour: RunRecord['hour']; won_last?: boolean; lost_friends?: boolean;
  /** hero id, when you are one */
  hero?: string | null;
  kills: number; spared: number; famine?: boolean; omen?: boolean;
  /** ids of talks already had */
  seen?: ReadonlySet<string>;
  /** how the great days came out, and which part of the war it is */ facts?: Readonly<Record<string, string>>; act?: number;
  /** names that nobody can speak of as if they were still coming in to supper */ gone?: readonly string[];
}
export type Flag = 'side' | 'day' | 'won_last' | 'lost_friends' | 'hero' | 'hour' | 'kills' | 'spared' | 'famine' | 'omen' | 'fact';
export interface Cond { flag: Flag; op: 'is' | 'not' | '<' | '>'; value?: string | number }
/** What a talk can leave behind, and what the game may make of it. */
export const TALK_TAGS = {
  'morale+1': 'You feel stronger. You will tire more slowly in the next fight', 'morale-1': 'You are troubled. You will tire faster in the next fight', whetted: 'Your blade is sharp. It cuts better in the next fight', mended: 'Your armour is repaired and reinforced', healed: 'Your worst wound is closed', bandaged: 'The bleeding has stopped, and some strength is back',
  fed: 'You have eaten. You start the next fight at full strength', linen: 'You take four strips of clean linen for bandages', arrows: 'You take a used bow and twelve arrows', lore: 'You have learned something. In the next fight you will see their blows coming sooner', rumour: 'You know something about the enemy. They begin the next fight uneasy', omen: 'The sign was for you. The first blow that hits you tomorrow does less harm',
  'fame+1': 'Your name will be remembered', favour: 'The king will remember you', mercy: 'People will know that you showed mercy', careless: 'You told a stranger too much. The enemy will be ready for you', oath: 'You have sworn to stand by someone', marked: 'You carry a mark that the Thracians will honour',
  'blessing:ares': 'Your first blow in the next fight hits harder', 'blessing:athena': 'Athena will turn aside the first blow that gets past your guard tomorrow', 'blessing:zeus': 'The first man who faces you will give ground',
  'gift:cup': 'You receive a gold cup from the king', 'gift:figs': 'You receive a dried fig', dice: 'You sit down to play dice', spar: 'You step into the practice ring', wager: 'Someone has bet that you will live. Win tomorrow, and people will talk about it', horse: 'A horse trusts you now', watch: 'You keep the night watch',
  name_cut: 'The name is cut into the wall', 'secret:tunnel': 'You know about the low door behind the cistern',
  'errand:bronze': 'Bring the smith helmets from the battlefield', 'errand:fish': 'Bring in the fishing net before dawn', 'errand:grain': 'Find the grain carts that come from Ida at night', 'errand:woman': 'Ask along the ships for Clyte of Lyrnessus', 'errand:road': 'On the fourth night, get Nesaea past the sentries', 'errand:blue': 'Find the smuggler and give him the blue thread', 'errand:brothers': 'Find out what happened to Castor and Polydeuces',
} as const satisfies Record<string, string>;
export type TalkTag = keyof typeof TALK_TAGS;
export interface Reply { say: string; to: string; if: Cond[] }
export interface TalkNode { /** spoken; an entry in ( ) is something done */ lines: string[]; replies: Reply[]; tags: TalkTag[] }
/** Begins at `start`. A node without replies is the end. */
export interface Talk { id: string; role: Role; if: Cond[]; nodes: Record<string, TalkNode> }
export interface RoleLore { name: string; known: string; manner: string }

const TEXT = `
== singer | Ligeus | a singer from Chios, paid by the kings to remember the war | tired; careful; wants the truth
-- singer_price
I make the songs about this war. The kings pay me to put their names in. This week a man offered me gold to say he fought at the ships. He was in his tent all day. I sent him away. The dead earned that song, and he didn't.
- What would I have to do? >a
- Do you ever lie in them? >b
a {rumour}: Be seen. Tomorrow both armies will be looking at the centre. The Trojans are short of men there. I heard the king say so.
b: I leave things out. I don't sing how long they take to die. Their mothers will hear these songs.
-- singer_kill [kills>4]
I heard about you today. Men say you killed more than anyone in your line. If I'm going to sing it, I want to hear it from you, and not from someone who was behind you. What do you remember about it? Tell me what you actually saw.
- One of them was younger than me. >a
- I don't remember any of it. >b
- Leave me out of it. >c
a {fame+1}: Then I'll say that he was young, and that he stood his ground. People should know what it cost. And I'll put your name to it.
b: That happens to most of you. It'll come back at night. When it does, don't sit alone with it. Come and find me, and talk.
c {morale+1}: All right. I'll sing about the man who fell next to you instead. Nobody has asked for his name yet. What was it?
-- singer_long [day>10]
I thought I'd be here for one summer. This is the tenth year. I have a list of our dead, and I sing some of it every night so that they aren't forgotten. It takes four nights now to get to the end. I need this war to be over.
- It ends when we go home. >a
- It ends when Troy falls. >b
a {morale+1}: Then stay alive until we do. I want to sing that one. I want to stand on a dock in Greece and read out the names of the men who came back.
b: I know. I've seen what we do to a city. I was at Lyrnessus the morning after. I couldn't sing for a month.

== smith | Damnon | a smith from Lemnos; he arms the whole camp | short sentences; practical; misses his son
-- smith_edge
Give me the sword. Look at this edge. You've been hitting armour with it. You'll never cut through a breastplate, so stop trying. Go for the neck, the armpit, the back of the knee. That's where the bronze ends, and that's how you kill a man who's wearing it.
- Can you sharpen it? >a
- How do I get past a shield? >b
a {whetted}: Yes. Hold the torch for me. (He works the blade along the stone.) There. That will cut. Bring it back to me after every fight.
b {lore}: Strike low, at his legs. He'll drop the shield to cover them. Then his face is open. Be fast, because yours will be open too.
-- smith_fish
I put a fish on every tenth blade I make. It's for my son. He was four years old when we sailed, and he used to draw them on the wall with charcoal. He'll be fourteen now. I don't know what he looks like. I'm not sure he'd know me.
- He'll know you. >a
- Why did you come here? >b
a {morale+1}: I hope so. I've saved everything I've earned for him. Here, take this one. It has the mark on it. Bring it home for me.
b: The king's men came to Lemnos and said they needed a smith for one summer. They paid in advance. That was ten years ago.
-- smith_tin [famine]
I've run out of tin. The supply ship is a month late, and without tin I can't make bronze. All I can do is melt down what comes back from the field. Every spearhead I make now is some dead man's helmet. It's the only metal we have left.
- Will it hold? >a
- I'll bring you what I find. >b
a: It will hold. The bronze is good. I check every piece before it leaves here. No man will die because I was careless.
b {errand:bronze}: Bring me helmets. They have the most metal in them. If there's a name scratched inside, tell the gravedigger first, so that he knows who it was.

== healer | Althaemenes | a surgeon from Tricca | exhausted; exact; honest with the wounded
-- healer_sit
Sit down and show me. Hold still. (He presses around the wound.) It's clean, and it missed the big vessel by the width of a finger. You were lucky. I had a man in here this morning with the same cut, a little deeper. He was dead before I could tie it.
- Will I be able to fight? >a
- Can you do something for the pain? >b
a {bandaged}: Yes, if you keep it bound and keep it dry. (He ties the bandage.) If it starts to smell, come to me at once. Don't wait.
b {healed}: Bite on this. (He washes it with wine and sews it shut.) It's done. The pain will be bad tonight, and then it will ease.
-- healer_friend [lost_friends]
Your friend died here this afternoon. I'm sorry. I think you'd want to know how. The spear wound wouldn't have killed him. He had an older cut that had gone bad, and he hadn't told anyone. He said he didn't want to miss the fight. I found it too late.
- Did he say anything? >a
- You should have checked him. >b
a: He asked if the line had held. I told him it had. He was calm after that. (He takes a breath.) Now show me every wound you've got.
b {morale-1}: Yes. I should have. I had forty men on the ground and I was alone. I'll think about him for a long time. Now let me look at you.
-- healer_holes
I've treated thousands of men here, and they all ask for the same things. First water. Then their mothers. Last month I had a Trojan on this table, a young man with an arrow in his lung. He asked for his mother in our language. He thought it would help him.
- What happened to him? >a
- You treat Trojans? >b
a: I took out the arrow, and he lived. I let him go at night, by the river. If the king hears about it, I'll be flogged. So don't talk.
b {mercy}: I treat whoever they carry in. Think about it when one of them puts his hands up in front of you. I've got enough work.

== seer | Calchas | the army's prophet; he said the war would last ten years | grave; regrets what his words have done
-- seer_sparrows
Before we sailed, a snake climbed a tree and killed nine birds. I told the army what it meant: nine years of war, and in the tenth we would take Troy. They cheered. I don't think they heard the nine years. Most of the men who cheered that day are dead.
- This is the tenth year. >a
- What do you see for me? >b
a {morale+1}: It is, and I still believe it. Troy will fall this year. Hold on a little longer. The men who died deserve to be right about it.
b {omen}: (He looks at you for a long time.) The gods are watching you. I saw an eagle over your tent this morning, on the right. You'll live through tomorrow.
-- seer_wind [night]
I can't sleep when the wind is in the north. The fleet was stuck at Aulis without a wind, and the king asked me what the goddess wanted. I told him she wanted his daughter. He gave the order. Iphigenia was a girl. She thought she had come to be married.
- You only told him the truth. >a
- You could have said nothing. >b
a: That's what everyone says. The goddess took her away from the altar, and nobody ever saw her again. I still gave the king the words. I live with that.
b {morale-1}: Yes. I could have. The fleet would have gone home, and all these men would be alive. You're the first who has had the courage to say it to me.
-- seer_sign [omen]
You saw it too. An eagle, flying low over the camp. Every captain has been to my tent to ask what it means. The men are frightened, and Agamemnon wants an answer before dawn. Tell me exactly what you saw. Which side did it pass you on, the right or the left?
- On the right. >a
- On the left. >b
a {blessing:zeus}: Then it's from Zeus, and it's good. Go in first tomorrow. The man who faces you will be afraid, and he'll give ground.
b: Then it's a warning. Tell no one. I'll say it was on the right, because frightened men die faster. Tomorrow, stay close to the men you trust.

== cook | Daetor | feeds four hundred men, and is running out of food | loud; blunt; worried
-- cook_beans
It's beans again. There's no meat, so don't ask. In the first year we killed an ox every third day. Now there are four hundred of you, and I've got six sacks left. Half the men I feed are too weak to march in full armour. The king knows. I've told him twice.
- I'll take whatever there is. >a
- What did the king say? >b
a {fed}: Here. (He fills the bowl to the top.) You're fighting tomorrow, so you get a full share. Eat it now, before the others see how much you've got.
b {morale+1}: He gave me his own ox. He didn't want it known, but I'm telling you. There'll be meat tonight for the men in the front rank. That's you.
-- cook_scoops [lost_friends]
I made food for the same number as this morning. Then they came back, and there were thirty bowls left over. I knew most of those men. I know who couldn't eat onions, and who gave half of his to his brother. I don't know what to do with all this food.
- I can't eat tonight. >a
- Give me his share. >b
a: You have to. You'll be fighting again tomorrow, and you'll die if you're weak. He'd tell you the same. Sit down. Eat half of it, and I'll leave you alone.
b {fed morale+1}: (He fills the bowl.) Good. He'd want it to go to you. Sit here with me for a minute, and tell me about him. I only knew his face.
-- cook_famine [famine]
Listen to me, and keep your voice down. The barley runs out at the new moon. After that there's nothing. The steward told me to keep quiet, because he's afraid that the men will take the ships and go home. I think he's right. I think some of them already want to.
- Have you anything at all? >a
- What about fish? >b
a {fed}: Horse. One of the chariot team died this morning, and I got to it first. Eat it here, where nobody can see you. There isn't enough for everyone.
b {errand:fish}: The bay's full of them, and nobody will go out, because Trojan archers watch the point. There's a net out there already. If you brought it in, you could feed fifty men.

== shipwright | Harmon | a shipwright from Aulis; it's his job to get the army home | steady; blunt; proud of his work
-- shipwright_1 [day<8]
That ship brought sixty men here. She's been out of the water for nine years, and her planks have rotted. I've replaced half of her. If the king gave the order to sail tomorrow, one ship in three would sink before we reached the islands. He doesn't like it when I tell him that.
- How long to make them ready? >a
- Do you think we'll go home? >b
a: A month, if I had the pitch and the timber. I have neither. The Trojans hold the hills where the pines are. We'd have to fight for every tree.
b {morale+1}: I have to think so. That's why I'm out here every day. When the order comes, there will be ships for you. I promise you that.
-- shipwright_2 [day>7 day<16]
Hector's men got within a hundred paces of these ships. If he burns them, nobody here goes home. We'd be trapped on this beach until they killed us or we starved. I've put water jars beside every hull. I sleep under this one, with an axe. I'm not a soldier. I'm frightened.
- We'll hold them at the ditch. >a
- What should we do if they come? >b
a: I hope so. Tell the men in your line what's behind them. They fight better when they remember that these ships are the only road home.
b {lore}: Look for the men with torches, and kill them first. Ignore the others. A spearman can't burn a ship. And hit them in the arm that's carrying the fire.
-- shipwright_3 [day>15]
The king's men took all my good timber this morning. Fir, long planks, everything that I'd saved to repair the ships. They've put up a fence at the end of the beach, and there are guards on it, day and night. I asked their captain what it was for, and he told me to go away.
- What are they building? >a
- Can you still repair the ships? >b
a {rumour}: They had to ask me about the joints, so I got inside. It's a horse, hollow, as high as a house. There's room in it for thirty men. Tell nobody.
b {morale+1}: I'll take planks from the ones that are too rotten to save. It'll be enough for most of us. The captain says that we'll need them soon. I believed him.

== groom | Celes | looks after the chariot horses | quiet; protective of the animals
-- groom_hand
Slowly. Let him smell your hand first. He's been in the line for nine years, and he's had three drivers killed behind him. He's still steady. Most of the others aren't. When they smell blood now they start to shake, and I have to hold them until it passes.
- Which is the best of them? >a
- Can I feed him? >b
a {lore}: The grey mare. If her driver falls, she stops and waits for him. Remember that about chariots. Kill the driver and the horses will usually stop.
b {horse}: Yes. Keep your hand flat. (He takes it.) He'll know you now. If you ever need a horse out there, he'll let you get up on him.
-- groom_night [night]
Keep your voice down. They're frightened tonight. They can hear the Trojans' horses across the plain, and they know what that means. So do I. Hector has brought his chariots down from the city and camped them in the open. He's never done that before. He means to attack at first light.
- Have you told the king? >a
- Are ours ready? >b
a {morale+1}: I sent a boy to him an hour ago. The whole line has been woken. You'll have warning this time. Try to sleep while you can.
b: They're fed and watered. Whether they're ready is another matter. Half of them are thin, and I've got more horses than men who can drive them.
-- groom_count [day>6]
Someone was in the horse lines last night. He didn't steal anything. He'd put a stone by every tenth peg, so he was counting them. It was a Trojan scout. By now Hector knows exactly how many chariots we can put on the field. I should have been awake. I fell asleep.
- How many do we have? >a
- I'll stand watch with you tonight. >b
a {rumour}: Two hundred that can run. From the wall it looks like twice that, because I've been harnessing the sick ones as well. Now they'll know.
b {watch morale+1}: Would you? Thank you. If he comes back, we'll take him alive. Sit over there, out of the light, and don't talk.

== captive | Nesaea | a weaver from Lyrnessus, which the Greeks burned; now a slave in the camp | angry; exact; proud
-- captive_1 [day<6]
Your army burned my town. Lyrnessus. My husband was killed at the gate, and my brothers were killed in the street. They made me a slave because I can weave. So I'm weaving it: every house, just as it was. Somebody has to remember what was there before you came.
- I wasn't at Lyrnessus. >a
- I'm sorry. >b
- What's your name? >c
a: Every man in this camp tells me that. Two thousand people lived there, and nobody was there when they died. Get out of my light.
b: You're sorry. And if they order you to burn the next one, you'll do it. Then you'll be sorry again. Leave me alone. I have work to do.
c {mercy}: Nesaea. Nobody here has asked me that before. They call me "girl". (She looks at you for the first time.) Remember it. Remember where I was from.
-- captive_2 [day>5 day<13]
I've finished the street where I lived. This woman at the window is my neighbour, Clyte. She was taken with me. On the beach they put us into two lines, and hers went to a different ship. I don't know if she's alive. She's the only person left who knew my family.
- I could ask for her, along the ships. >a
- Why do you put them all in? >b
a {errand:woman}: (She stops working.) You'd do that? Clyte, of Lyrnessus. She's about fifty. If you find her, tell her Nesaea is alive. Please. Just tell her that.
b: Because your king's clerk wrote it down as "one town, taken". There were people in it. When this is finished he'll have to look at every one of them.
-- captive_3 [day>12 day<21]
The town is finished. All that's left is the sky, and I can't decide. The last time I saw it, it was black with smoke, and you could see the fire from the sea. I have the red wool for that. I've sat here for three days, and I can't start.
- Show it as it was before. >a
- Show them what they did. >b
a {morale+1}: (She's quiet for a long time.) It was blue. It was an ordinary morning, and my mother was calling us in to eat. Yes. I'd rather remember that.
b: They know what they did. They were proud of it. (She puts the red wool down.) No. They've had everything else. They're not having this too.
-- captive_4 [day>20]
It's finished, and your high king wants it. He's going to hang it in his tent, above his table, because he thinks it's pretty. I made it so that my town would be remembered, and he's going to eat his dinner under it. He sends a man to take it tonight.
- I could stop him. >a
- I could help you to escape. >b
a: You can't. He'd have you flogged, and he'd take it anyway. Let him have it. One day someone will ask him what town it is. He'll have to say.
b {mercy errand:road}: They'd kill you for it. (She lowers her voice.) There'll be no moon on the fourth night from now. If someone got me past the sentries, I could reach the hills.

== veteran | Arneus | a spearman from Thespiae; he's been here since the landing | hard; dry; looks after the young ones
-- veteran_rules
I've been in the front rank since the landing, and I'll tell you how to stay alive. Eat whenever there's food. Never chase a man who runs, because his friends are waiting. And watch your left. Everybody watches the enemy in front, and the spear that kills them comes from the side.
- Who should I stand beside? >a
- Why the left? >b
a {lore}: Someone plain. Keep away from men with big crests and gold on them. Every archer in Troy aims at those, and half of them miss.
b {lore}: Your shield's on that side, so you think you're covered. You depend on the man next to you. If he falls and you don't notice, you're dead.
-- veteran_new [kills<3]
You're new. I can always tell. You keep checking your straps. I came in the first year with fifty men from my district. There are three of us left. I'm not saying it to frighten you. I'm saying it because you need to listen to me, and most of the new ones don't.
- How did you live so long? >a
- What's it like, out there? >b
a {lore}: I kept my shield up when I was tired. That's most of it. Men get killed at the end of a fight, when their arm drops. Yours will want to. Don't let it.
b {morale+1}: Loud. You can't see much, and you'll be afraid. Everyone is. Stay close to me, keep your shield against mine, and move when I tell you to.
-- veteran_street [lost_friends]
There were eleven of us from one street in Thespiae. We grew up together. I'm the last one now. I'll have to go to ten houses and tell ten families. I've been trying to work out what to say since the second winter, and I still don't know how to begin.
- Tell me about them. >a
- Tell them how they fought. >b
a {morale+1}: (He tells you all ten names, and how each of them died. It takes until the fire is low.) Thank you. I haven't said them aloud for years.
b: They won't ask that. They'll ask whether it was quick, and whether he was alone. For six of them I'll have to lie.

== recruit | Elpenor | twenty years old, from Ithaca; he arrived this spring | nervous at first; learns fast
-- recruit_1 [day<6]
I came on the spring ship. I'm in the second rank tomorrow, and I've never fought anyone. They told me that if the man in front of me goes down, I step into his place. That's all they told me. Is that really all there is to it? What if I can't move?
- You'll move. Everybody does. >a
- Hold your shield over the man in front. >b
a {morale-1}: You don't sound very sure. (He tries his strap again.) My mother's alone now. My father died here in the third year. I never found out where he's buried.
b {morale+1}: Over him, and someone's holding his over me. All right. I can do that. I can remember that. Thank you. Nobody had explained it.
-- recruit_2 [day>5 day<12]
I killed someone today. He ran at me, and I had my spear up, and he couldn't stop. He was looking right at me. It took him a long time to die, and I just stood there. Everyone's been congratulating me. I went behind the tents and I was sick.
- It was him or you. >a
- It was the same for me. >b
a: I know. I keep saying it to myself. It doesn't help yet. Does it later? (He looks at his hands.) I've washed them four times.
b: Was it? You don't look like it ever was. (He moves over to make room.) Would you sit here for a while? I don't want to talk. I just don't want to be alone.
-- recruit_3 [day>11 day<19]
I held the line today when the man beside me ran. I didn't think about it. I just closed the gap. Afterwards the captain asked me my name. At the start of the spring I couldn't even fasten my own shield. I've seen forty men from my ship die since then.
- You've done well. >a
- You've changed. >b
a {morale+1}: I had help. You talked to me when nobody else did. If it's bad tomorrow, look to your right. I'll be there, and I won't run.
b: I know. I tried to remember my mother's voice last night, and I couldn't. I don't get frightened now. I think I'd rather be frightened.
-- recruit_4 [day>18]
There's a new man over there, by the spears. He came yesterday, and he's in my rank. He asked me what he should do if he can't move. I told him to hold his shield over the man in front. Then I realised that the man in front is me.
- He's lucky to have you. >a
- Are you afraid? >b
a {morale+1}: I'll keep him alive if I can. That's what you did for me. I never thanked you for it, so I'm thanking you now.
b: Yes. More than in the spring. In the spring I only had myself to look after. (He picks up his shield.) I'd better show him how the strap goes.

== dicer | Tychon | a soldier who gambles away his pay | quick; friendly; hides his fear badly
-- dicer_throw
Sit down and play. It's better than lying awake and thinking about tomorrow. We're going at their wall in the morning, and everybody knows that the first men up the ladders won't come back. The captains will choose them at dawn. I'd rather lose my money than sit here counting my chances.
- I'll play. >a
- What are the others betting? >b
a {dice}: Good. Four bones, one throw each. If I lose, take my cloak. I don't think I'm going to need it.
b {rumour}: Their share of Troy. They're gambling with houses that we haven't taken. One of the king's guards bet a gold cup, and he says that the east gate's weakly held.
-- dicer_odds [day>4]
Men bet on who'll be killed. I don't like it, but it's how they cope. In the second year I took a bet against a friend of mine. It was a joke. He laughed about it too. He died that afternoon. I've still got the money, and I can't bring myself to spend it.
- Give it to his family. >a
- Bet on me to live. >b
a {morale+1}: He has a brother in the Phocian camp. I've been avoiding him for eight years. (He takes a purse out of his boot.) You're right. I'll go tonight.
b {wager}: That one I'd be glad to win. Done. Everything I own says that you come back tomorrow. So come back.
-- dicer_jar [won_last]
A spear went past my head today. It went into the man behind me. If I hadn't slipped, it would have been me. That's the fourth time this year. I keep thinking that a man only gets so much luck, and I must have used up nearly all of mine.
- Then stop gambling with it. >a
- You're alive. That's what counts. >b
a: I can't. If I stop, then I have to think about the man behind me. His name was Phocus. He'd asked me to change places with him.
b {morale+1}: Yes. You're right. We won, and I'm alive, and I'm sitting by a fire. (He pours you some wine.) Drink with me. To Phocus, who was standing behind me.

== wrestler | Epeius | a boxer and a carpenter; a poor soldier, and he admits it | gentle; ashamed of being afraid
-- wrestler_ring
I'm the best boxer in this army, and I'm no use in a battle. When the spears come out, I freeze. Everyone knows it. So I train the others. If I can teach a man to stay on his feet, then maybe I've saved him, and maybe that makes up for it.
- Then teach me. >a
- What's the most important thing? >b
a {spar}: Come into the ring. Don't hold back. I won't be gentle with you, because they won't be.
b {lore}: Balance. Watch which foot he puts his weight on, and hit him when he shifts it. A big man off balance is weaker than a boy.
-- wrestler_wood [day>7]
The king sent for me last night. He wants something built, and he made me swear on my life to keep it quiet. He says it will get us inside Troy. I'm a carpenter, and I can build it. But if it goes wrong, thirty of our best men will die inside something that I made.
- You're the right man for it. >a
- Is it the horse? >b
a: I hope so. I'll build it as well as I can. I've sat out ten years of fighting while my friends died. This is the one thing I can do.
b {rumour}: (He goes pale.) Who told you that? Lower your voice. If a word of this reaches the city, they'll burn it with everyone inside. Forget that you ever heard it.
-- wrestler_mule [lost_friends]
We held funeral games for the dead today, and I won the boxing. I hit a man I like in the face, and everyone cheered, and I started to cry. I couldn't stop. He'd lost his brother yesterday. He put his arms round me, and we stood there in front of everybody.
- What did you do with the prize? >a
- I'd have liked to see it. >b
a {morale+1}: I gave it to him. He's sending it home, to his brother's wife. It was a good mule. She can sell it, and eat this winter.
b {spar}: Then get in the ring with me now. I don't want to sit and think about him. Hit me as hard as you can.

== sentry | Nyctimus | stands guard at the ditch at night | whispers; alert; short of sleep
-- sentry_word
Stop there. What's the password? All right, I know your face. Two nights ago a man came up to this ditch and gave the right word in a good accent. He was a Trojan. He killed the sentry at the next post. So I'm asking everybody now, friends included.
- What's the word tonight? >a
- Have you seen anything? >b
a {lore}: "Mycenae." It changes at midnight. If you come back later without it, stand in the open and keep your hands up. We've got orders to shoot.
b {rumour}: Lights on the big tower, moving about. And there's been nobody on the south wall since dusk. Either they're short of men, or they want us to think so.
-- sentry_song [night]
Listen. There's a Trojan on the wall who sings every night at about this time. I've been hearing him for nine years. I know the song now. It's about a man who's waiting to go home. I don't know his face. I might have killed him already, except that he's still singing.
- Sing it back to him. >a
- He'd kill you if he could. >b
a {morale+1}: I did, once. He stopped. Then he sang the next verse, and left a gap for me to answer. I got a beating for it. I'd do it again.
b: I know he would. And I'd kill him. But tonight we're both cold, and we're both on watch. You should go in. It's late.
-- sentry_pebbles [lost_friends]
I count the men who go out in the morning, and I count them when they come back. I put a stone in this helmet for each one, and I take it out when he passes me. Today there are thirty-one stones left. I'll keep watch until dawn, in case someone's crawling in.
- Does anyone ever come? >a
- Was mine in there? >b
a {morale-1}: Sometimes. Last month a man crawled for two miles with a broken leg. Usually nobody does. I sit here and listen, and I hear some of them calling. I'm not allowed to go.
b {morale+1}: It was. You were one of the last in. I was glad to take it out. Come past me tomorrow as well.

== high_king | Agamemnon | king of Mycenae; he commands the whole army | commanding; proud; carries more guilt than he shows
-- king_nearly [!won_last]
You were in the front rank today. Stand up, and tell me the truth. My captains all say that we nearly won. They've been telling me that for nine years, while I burn our dead every evening. I need someone who was there. Did we come close to breaking them, or did we not?
- No, my lord. We were beaten. >a
- We came very close, my lord. >b
a {favour}: Thank you. (He sits down.) Then I'll change the plan, and fewer men will die tomorrow. Nobody else in this tent had the courage to tell me. I'll remember you.
b: You're lying, to be kind. I don't need kindness. I send men out on the strength of what I'm told in here. Get out, and think about that.
-- king_wind [night]
I don't sleep much. You'll have heard why. The fleet had no wind, and the priest said that the goddess wanted my daughter. Fifty thousand men were waiting for my answer. I gave the order. I've won twenty battles since, and I still see that beach every time I close my eyes.
- You did it for the army, my lord. >a
- What was her name? >b
a: That's what I tell myself. If we take this city, there was a reason for it. If we go home with nothing, then I did it for nothing.
b {morale-1}: (He stands up. For a moment you think he'll strike you.) Iphigenia. Nobody in this camp dares to say it. Leave me. Leave the lamp here.
-- king_tree [won_last]
We won today, and they'll say that it was my victory. I broke their centre in the morning. Then I took a spear in the arm, and men like you finished it. I know that. A king needs to know who actually holds his line. I've been told that you were there at the end.
- I was, my lord. >a
- So were many who died. >b
a {gift:cup}: Then take this. (He gives you a gold cup from his own table.) It belonged to my father. Let your captain see it, and tell him who gave it to you.
b {favour}: Four hundred and twelve. I have the steward read me the names. Their sons will have their share of the city. I've sworn it. You're right to remind me.

== old_king | Nestor | king of Pylos, the oldest man in the army | talks about the past to make a point; kind; shrewd
-- nestor_cattle
I had eleven brothers. When I was young, Heracles attacked our city, and he killed all of them in one afternoon. I was away from home, so I lived. I've fought in every war since then. The young captains think that I talk too much. I'm trying to tell them how men get killed.
- What did you learn from it? >a
- How do you beat a stronger army? >b
a: That you can lose everything in one afternoon, while you feel perfectly safe. We've been here for ten years. We've stopped being careful. The Trojans haven't.
b {lore}: Leave their best men alone. Go round the side, and hit the ones who are tired. When the back of a line starts to look over its shoulder, the front will break.
-- nestor_dog [day>3]
The kings are quarrelling again, and I can't make any of them listen. One wants honour, and another wants obedience. While they argue, men die. I told them today that if Priam could hear them, he'd be laughing. None of them has spoken to me since.
- What advice would you give me? >a
- What did you tell the council? >b
a {lore}: Drink before the fight, not after it. Don't chase anyone who runs. And when your captain gives a stupid order, do it slowly.
b {rumour}: That we'll never break that wall. Someone has to open it from the inside. Most of them went off to supper. One of the captains stayed, and he asked me to say it again.
-- nestor_son [lost_friends]
Sit down by me. I know you've lost someone. I have two sons in this army. Whenever I take my chariot out, the younger one, Antilochus, puts himself between me and the enemy. I'm eighty years old. I watch his back all day, and I think: it should be me in front.
- Order him to stay behind. >a
- He does it because he loves you. >b
a: I have ordered him. He says "Yes, Father," and the next day he's there again. I can command an army, and I can't command my own son.
b {morale+1}: I know he does. That's what frightens me. (He grips your arm.) Your friend did it for you, too. Don't waste it. Stay alive.

== quartermaster | Phaedimus | keeps the stores and the lists of men | brisk; strict; feels more than he says
-- steward_issue
Name and company. Quickly, there are eighty men behind you. We're short of everything, so I'll tell you now that there are no cloaks and no sandals. The last supply ship was taken off Tenedos, and every man on her was killed. You can have one thing. What do you need most?
- Bandages. >a
- Food. >b
- Arrows. >c
a {linen}: Four strips. They've been boiled. Use them on yourself or on the man beside you, and don't wait for the surgeons. They can't keep up.
b {fed}: One barley cake. It's a day's ration for a man in the line. Eat it here, so that I know you were the one who had it.
c {arrows}: Twelve, and a bow that's been used. We pulled these out of the ditch this morning. They're Trojan arrows. Send them back.
-- steward_clay [lost_friends]
I have to take your friend's name off the ration list. If I do it today, the clay's still soft, and I can wipe it smooth, as if he'd never been here. I don't like doing that. I've kept all the old lists. There are two thousand names on them that nobody else has.
- Keep his as well. >a
- What does it say about him? >b
a {morale+1}: I was going to. When we go home, I'll take them with me, and I'll write to every family. Someone should tell them. It may as well be me.
b: "One cloak, one belt. Asked for a new blanket." I told him that there weren't any. (He puts the tablet down.) There was one. I was keeping it for an officer.
-- steward_famine [famine]
I've done the count four times. We have nineteen days of food. After that, the army starves on this beach, or it goes home. I told the king this morning, and he said to keep it from the men. But you're fighting on half rations, and I think you've a right to know why.
- What can we do? >a
- Give my share to the wounded. >b
a {errand:grain}: Find out how the Trojans are eating. They've been shut in for ten years. Carts must be coming from Mount Ida at night. If we found that road, we could take them.
b {morale-1}: No. You're in the front rank. If you're too weak to hold a shield, then more men get wounded. That's how I have to think now. I hate it.

== digger | Charops | buries the army's dead | calm; plain; respectful
-- digger_vines
I dug vineyards before the war. Now I bury the men. I do about ten a day, more after a battle. I put a flat stone over each man's face, so that the earth doesn't fall on it. Nobody ordered me to. I'd want somebody to do it for me.
- How do you bear it? >a
- Do you know who they are? >b
a: I talk to them. I tell them who else is here, and which of their friends came to see them buried. It helps me. Perhaps it helps them.
b {lore}: Most of them. And I see how they died. It's nearly always the thigh or the throat. Cover those two, and I probably won't see you here.
-- digger_both [day>5]
There was a truce yesterday, so that both sides could bring in their dead. A Trojan was digging next to me, an old man. He'd come to bury his son. The ground was full of stones, and he couldn't get deep enough. So I went over and helped him. We didn't speak at first.
- What did he say to you? >a
- You helped a Trojan? >b
a {morale+1}: He asked if I had sons. I said two, at home. He said, "Then go home." He wasn't angry. He shook my hand before he left.
b {mercy}: I helped a father bury his son. If I'm ever in his place, I hope that somebody helps me. You'd have done the same.
-- digger_stone [lost_friends]
Your friend's at the end of the row, where the ground is dry. I washed his face, and I put his belt and his cup in with him. He had a small stone in his hand, and he was holding it tight. I left it there. Do you know what it was?
- It was from his home. >a
- I don't know. >b
a {morale+1}: Then I'm glad I left it. (He takes off his cap.) Go and sit with him. Take as long as you like. I'll keep the others away.
b: It must have mattered to him. It's still in his hand. You can say something to him, if you want to. Most men tell them they're sorry.

== gate_guard | Pylartes | one of the six men who open and shut the Scaean Gate | heavy; slow; carries a guilt
-- gate_knock
Six of us work this gate. When the enemy's close, we have to shut it, even if our own men are still outside. Last year I shut it on a man I knew. He was knocking and calling my name. The Greeks were thirty paces behind him. I kept the bar down, and I listened.
- You saved the city. >a
- Could you have opened it? >b
a {morale+1}: That's what his wife told me. She came here and said it to my face. (He puts his hand on the bar.) Tomorrow, come back early. Don't make me choose.
b: I opened it once, for someone else. They got inside, and we lost nine men closing it again. So I knew what it would cost. I still hear him.
-- gate_dust [won_last]
I watch the dust to see who's winning. When our men are running, it comes straight at the gate. Today it stood still, a long way out, and then it moved back towards the ships. I had the gate open before the horn sounded. I haven't seen you all come home walking since the spring.
- We lost good men out there. >a
- Have you got any water? >b
a: I know. I count you as you go through. There were twenty-three fewer than this morning. But the gate's still ours, and that's because of them.
b {fed morale+1}: Better than that. (He pulls a wineskin and a loaf from behind the bench.) The bakers sent it down for the men who held the ford. Take it. You've earned it.
-- gate_geese [famine]
Before the war, the farmers brought their sheep in through here every evening. Now nothing comes in. My wife gives our son her bread, and she tells me that she's already eaten. I pretend to believe her. I stand here in armour all day, guarding a city that has nothing left to eat.
- Food will get through. >a
- How long can you last? >b
a {morale+1}: From Ida, yes. The Dardanians have promised carts. If they come at night, I'll have this gate open before they reach it. We only have to hold on.
b: A month, on what they give us. After that people will start to die, the old ones first. It's begun already, in the street behind the temple.

== wall_guard | Polites | a son of Priam; the city's best lookout | watchful; never takes his eyes off the plain
-- wall_smoke
Look down there, at the south end of their camp. There were forty fires there in the spring. Now there are thirty. They're losing men to sickness, and they're hungry too. I count them every night, and I report it to my father. He says that my eyes are worth a hundred spearmen.
- What else have you seen? >a
- Do you ever rest? >b
a {rumour}: They've put a guard on the ford, and they go for water in groups of six. They're afraid of us at night. We should use that while we can.
b: No. Two years ago I looked away for a moment, and they got ladders up against the west wall. Forty people died. I don't look away now.
-- wall_stone [day>4]
If they come with ladders tomorrow, you'll be up here dropping stones. Listen to me. Lift it, lean out, let go, and get back behind the parapet. Don't look to see if you hit anyone. I've lost two men this month, because they leaned over to look, and an archer was waiting.
- Where's the wall weakest? >a
- I'll remember. >b
a {lore}: By the fig tree. It's lower there, and they've tried it three times. If you hear shouting from the west side, run there first. Don't wait for orders.
b {morale-1}: Good. The last one said that too. He was nineteen, and he was my cousin. (He looks away for the first time.) I had to tell his mother.
-- wall_brother [won_last !hector]
I watched Hector come in today. He's my brother, and I can always find him in the line. He was limping, and he hid it as soon as he got near the gate, so that people wouldn't see. He's exhausted. If we lose him, we lose the city, and everyone up here knows it.
- He'll never rest while they're here. >a
- Does he know that you see it? >b
a: No, he won't. So stand near him tomorrow, and watch his left side. That's the leg that's hurt. Don't tell him I sent you.
b {morale+1}: He always looks up at this tower before he goes through the gate. I raise my hand, and he raises his. As long as he does that, I know we'll hold.

== old_man_wall | Ucalegon | a city elder; he has lost five sons to the war | tired; honest; speaks his mind
-- oldman_1 [day<7]
We were the generals once. Now we sit on the wall and watch. Helen walked past us in the spring. We'd all agreed to tell her that she should go home to her husband, and that she's killing our city. Then she sat down with us, and she wept. None of us said it.
- Should she be sent back? >a
- Is she worth a war? >b
a: Yes. She'd go. But the king's given her his protection, and he won't take it back. So other men's sons go out through that gate every morning.
b {rumour}: No woman is worth this. And the Greeks don't want only her now. They want the gold, and the city. Antenor has proof. He says that giving her back is no longer enough.
-- oldman_2 [day>6 day<15]
I watched you fight yesterday. From up here we see everything. You were in the ditch by the ford, and there were three of them around you, and I thought you were dead. I've watched my own sons die from this same seat. It's a hard thing to do. I still come every day.
- Why do you come? >a
- What did you see me do wrong? >b
a {morale+1}: Because somebody should see it. If you'd died down there, I would have known your name, and I'd have gone to your family. That's all I can do now.
b {lore}: You let them get behind you. When there are three, keep moving sideways, so that they get in each other's way. Fight one at a time. That's how we did it.
-- oldman_3 [day>14]
That was Thymoetes's place. He died in his sleep on the third night of the month. We'd sat on this wall together since we were too old to fight. He gave up eating in the winter. He told us he wasn't hungry. We found out afterwards that he'd been giving it to his neighbours.
- He was a good man. >a
- How many others are doing that? >b
a {morale+1}: He was. He used to say that this city would outlast every one of them. I argued with him about it for years. I hope that he was right.
b: Most of the old ones, I think. Nobody says it. If you see an old man giving away his bread, don't thank him. Make him eat it.
-- oldman_stick
I had five sons, and all of them were killed on that plain. I've got one grandson left. He's nine years old, and he wants to be a soldier like his father. He asked me yesterday how old he has to be before they'll let him on the wall. What should I tell him?
- That it'll be over by then. >a
- The truth about it. >b
a {morale+1}: Then you'd better make it true. (He grips your hand.) I mean it. I can't bury another one. End it before he's grown.
b: I told my first two the truth. They went anyway. The others went because the first two were dead. I don't think that the truth stops anyone.

== cloth_seller | Mattan | a merchant from Sidon, trapped here since the siege began | polite; anxious; far from home
-- cloth_month
I'm not a Trojan. I'm from Sidon. I came here to sell cloth, and I meant to stay for a month. Then I looked out of the window at breakfast and saw a thousand ships. That was nine years ago. My wife must think that I'm dead. The only cloth I sell now is for burying people.
- Couldn't you get out? >a
- How do you live? >b
a {rumour}: I tried once, by the river, at night. I got as far as the reeds. The Greeks watch the coast road now, but they've got nobody on the path to Ida.
b: I let them pay whatever they can. A woman came this morning for her second son. I couldn't take her money. My father would've been ashamed of me. I'm not.
-- cloth_blue [day>5]
This is the last blue thread in the city. A message came to me from the Greek camp. There's a slave there, a weaver from Lyrnessus. She's making a picture of her town, the way it was before they burned it, and she needs blue for the sky. I knew that town. I had friends in it.
- Send it to her. >a
- That's dangerous. >b
a {errand:blue}: I want to. There's a smuggler who crosses the ford at night. He sleeps somewhere in this quarter. Find him, and give it to him. Her name is Nesaea.
b: I know it is. A man could be killed carrying it. (He folds the thread away.) It's only wool. But I keep taking it out and looking at it.
-- cloth_roof [famine]
A man came in today and offered me his house for one jar of barley. He has a good house, with three rooms. I gave him the barley, and I told him to keep the house. I've got enough for two weeks. After that I'll be the one who goes round knocking on doors.
- That was a good thing to do. >a
- Could you spare me anything? >b
a {morale+1}: I think I'd forgotten that I could. Nine years ago I'd have taken the house. (He almost smiles.) Come back tomorrow, and tell me if the line held.
b {gift:figs}: You're going out there to fight for us. Yes. (He takes two dried figs out of a cloth, and gives you one.) Eat it before you go to the gate.

== fishwife | Halia | sells the fish that her family smuggles into the city | loud; tough; frightened for her family
-- fish_how
Fresh fish. My brother rows out from the point at night, right past their ships. He muffles the oars with rags. If they catch him, they'll kill him, and half this street won't eat. He's done it every night for a year. I don't sleep until I hear him on the stair.
- What does he see out there? >a
- He should stop. >b
a {rumour}: Their boats, rotting on the beach. And hungry men. One of the sentries bought fish from him and let him go. They're as badly off as we are.
b: I've told him. He says there are thirty families who depend on it, and he asks me which of them I'd like him to tell. I haven't got an answer.
-- fish_rain
My husband was killed in the spring. We'd had a stupid quarrel that morning, about money, and he went out without saying goodbye. That night his captain came to the door. I'd been waiting to say I was sorry. I've got two children to feed, so I open this stall every day. What do you want?
- He knew that you loved him. >a
- Give me whatever you have. >b
a {morale+1}: I hope he did. (She wipes her face with her arm.) Is there someone at home waiting for you? Then say it before you go out tomorrow. Don't leave it.
b {fed}: Take this one. It's the last good one. Don't pay me now. Pay me when you come back. Then I'll know you're alive.
-- fish_eel [day>6]
The king came down here this morning, by himself. Priam. He bought a fish like anyone else, and he paid for it. Then he asked me how many people in my street had died this winter. I told him. He wrote it down. He had the names of the last street on the same tablet.
- What did he say? >a
- Do you blame him? >b
a: He said, "Thank you for telling me the truth." He was shaking. He's lost most of his own sons, you know. He didn't mention it.
b {rumour}: I did, until this morning. He told me that he'd offered them everything in the treasury to go home. They refused it. So now I know that it isn't his choice.

== potter | Ceramus | a potter; he paints the war on his jars | thoughtful; observant; plain
-- potter_elbow
I used to paint gods. Now families come to me and ask for a jar with their son on it, so that they'll have something to look at. They tell me what he looked like, and I do my best. I've painted sixty this year. Most of them were about your age. Let me draw your face.
- Put my name beside it. >a
- I'm not dead yet. >b
a {fame+1}: I will. (He scratches it into the wet clay.) If you live, you can come and collect it. If you don't, there'll be something with your name on it.
b: No. I'd like to paint one man who came back. Just one. I'll keep it here on the shelf until the war's over. Then you can break it.
-- potter_under
A stone came over the wall and hit the house next door. The family was in the back room, so they lived. The mother brought me all her broken jars in a cloth. She doesn't need them. There's nothing to put in them. She said that she wants one thing in that house to be whole.
- Can you mend them? >a
- Will the wall hold? >b
a {mended}: Most of them. I drill the pieces and I tie them together. Give me that strap, too, it's nearly torn through. (He works on it for a while.) That'll hold.
b: The wall will. It's stood for a hundred years. My father told me that no army could ever break it, only fools who open the gate. I still believe him.
-- potter_gap [day>9]
This jar shows both armies, ours and theirs, about to fight. I've never finished it. I left a gap in the middle, where the first two men should meet. My son was one of the first two men. I know exactly what goes in that gap. I was on the wall, and I saw it.
- You should finish it. >a
- Leave it as it is. >b
a: I've tried. I pick up the brush, and I can't do it. If I paint it, then it's happened. (He turns the jar to the wall.) Perhaps next year.
b {morale+1}: Yes. I think so. In this one they haven't reached each other yet. He's still standing there. I come and look at him every morning.

== baker | Sito | bakes the bread ration for her street | brisk; practical; close to breaking
-- baker_oven
I get one sack of barley a day, for forty houses. It used to be five. I mix it with beans, and with ground acorns, and I don't tell people about the acorns. It fills them up. The children have stopped growing. I see them every morning, so I notice. What can I do for you?
- Is there anything I can do? >a
- Let me carry the wood. >b
a: Keep the road to Ida open. That's where the barley comes from. When that road's cut, I'll have to stand at this door and tell forty houses there's nothing.
b {fed morale+1}: Thank you. My sons used to do that. (She gives you a loaf, hot from the oven.) Take it. You need your strength more than I do.
-- baker_thumb
I make one loaf for each house, and I mark it with the number of people who live there. This morning a little girl came in and told me, "It's three now, not four." Her father was killed at the ford. She'd been sent to tell me, so that we wouldn't waste any bread.
- What did you do? >a
- How many are there in your house? >b
a {morale+1}: I gave her the loaf for four. I'll do it tomorrow as well. The steward can shout at me if he likes. I'll tell him why.
b: One. It used to be five. (She turns back to the oven.) Go on. There are people waiting, and I can't talk about that and work.
-- baker_altar [famine]
The king's steward wants a loaf from me every day, for Athena's altar. There are people starving in this street. I told him that the goddess has never been hungry in her life. He said that if we stop the offerings, she'll abandon us. I look round this street, and I think that she already has.
- Feed the people first. >a
- What did he say to that? >b
a {morale+1}: I do. I put the loaf on the altar, and I say the prayer, and then I give it to the widow next door. The goddess hasn't complained.
b {rumour}: He broke down. He told me there's food for five weeks in the storehouse, and that the king has cut his own table first. He's as frightened as the rest of us.

== washerwoman | Myrto | washes the soldiers' clothes and the bandages | direct; kind; plans ahead
-- wash_front
Give me the cloak. It's blood. It's always blood. When they bring in the dead, I wash their clothes, so that the families don't have to see them like that. I've got a pile here from yesterday. I know some of them by the cloth, because I washed it for them last week.
- Thank you for doing it. >a
- Whose is that one? >b
a {morale+1}: Nobody ever thanks me. (She stops for a moment.) I'll mend that tear for you as well. Come back and collect it yourself. Don't make me send it.
b: A boy from the potters' street, eighteen. He asked me on market day if it would be ready by the feast. It's ready. His mother's coming for it at noon.
-- wash_door [day>6]
Listen to me. If the Greeks ever get inside, don't go to the main gate. Everyone will run there, and they'll be trapped. Go to the cistern behind the potter's yard. There's a low door behind it. A passage leads out to the river. Bring anyone you can, and bring the children first.
- Does the king know about it? >a
- Why are you telling me? >b
a {secret:tunnel}: No. If the council knew, they'd brick it up. I've left a lamp there, and some bread. I hope that nobody ever needs it. I think we will.
b {secret:tunnel}: Because someone has to hold that door while the rest of them get out, and you're a soldier. I've told eleven others. Not all of you will be alive.
-- wash_song
There used to be thirty of us, washing at the springs outside the walls. We sang the whole day. Then the Greeks came, and two of my friends were killed on the way home. Now I do it here, in a tub, with water that we have to ration. I still sing. It stops me thinking.
- Sing something. >a
- You'll go back there. >b
a {morale+1}: (She sings quietly. At a window across the street, another woman joins in, and then a third.) There. That's the first time this month that anyone has answered.
b: Will I? I can see the springs from the wall. That's where Achilles waters his horses now. Drive him away, and I'll go back tomorrow.

== weaver | Damo | runs the queen's weaving room | careful; tired; sees everything in the palace
-- weaver_ribbon
We're making a robe for Athena. Twelve of us, working day and night. The queen's going to lay it on the goddess's knees and beg her to save the city. Every girl in this room has lost a father or a brother. They're putting everything they have into it. I hope that she's listening.
- What will you ask for? >a
- Do you think that it'll help? >b
a: My son. He was taken prisoner in the summer. Nobody knows if he's alive. I've sewn his name inside the hem, so that she can't say she wasn't told.
b {blessing:athena}: She's answered me before. Put your hand on the cloth. (She lays her own hand over yours.) Now she knows you too. Go carefully tomorrow.
-- weaver_mistake
Where did you get that cloak? I made it. I know the border. I made it for an archer called Leon, last winter. He was going to marry one of my girls. They gave it to you from the stores, didn't they? That's what they do with them, afterwards. Nobody told us that he was dead.
- Take it back. Give it to her. >a
- I'm sorry. I didn't know. >b
a {morale+1}: No. You'll need it. It's good wool, and it kept him warm. (She fastens it properly at your shoulder.) Wear it. I'll be the one who tells her.
b: How could you? (She holds the edge of it for a moment.) Was there blood on it when you got it? No. Don't tell me. I'll have to ask someone else.
-- weaver_helen [day>4]
Helen comes and works with us every morning. Nobody will sit next to her. My girls have lost brothers because of her, and she knows it. Yesterday one of them called her a murderer, to her face. Helen put down her work and said, "Yes. I think so too." Then she went on weaving.
- Do you hate her? >a
- What do the others say? >b
a: I want to. I lost my brother in the third year. But I've heard her crying when she thinks that the room is empty. It's hard to hate someone after that.
b {rumour}: That she'd go back tonight, if they'd let her. That she's asked the king to send her. He told her it was too late, and that they'd burn us anyway.

== priestess | Theano | priestess of Athena, and wife of the counsellor Antenor | dignified; brave; losing her faith
-- priestess_step
Everyone who comes here asks me for the same thing: bring him home alive. I ask the goddess for them every night. But the Greeks pray to Athena too. I know that they do. Every time I ask her to save one of ours, someone over there is asking her to help kill him.
- Ask her to help me tomorrow. >a
- Why does she favour them? >b
a {blessing:athena}: Kneel down. (She puts oil on your forehead.) Athena, see this one. Turn the spear aside. There. Go out with a clear head. She helps those who think.
b {morale-1}: Because a prince of Troy insulted her. He judged her second to Aphrodite, and she's never forgiven the city that he came from. I've served her for thirty years. I don't think she's going to.
-- priestess_robe [day>8]
We gave Athena the finest robe in the palace. All the women of the city knelt behind me, and I begged her to spare us. I've stood in front of that statue every day of my life. Today I felt nothing at all. I told the women that she'd heard us. I lied to them.
- What will you do now? >a
- They needed to hear it. >b
a {omen}: I've started finding out where the children sleep, in every street, in case we have to get them out. I'll keep praying. But I'm going to plan as well.
b {morale+1}: They did. They went home and they slept. If the goddess won't give them courage, then I'll have to do it. Don't tell anyone what I've said.
-- priestess_table [day>5]
My husband stands up in the council every year and tells them to give Helen back. They call him a traitor. Last night somebody threw a stone through our window. We have a son on the wall and another in the ground. How much more do we have to give before we're allowed to say it?
- Will they ever listen? >a
- Would the Greeks leave? >b
a: Not while Priam protects her. And they've lost too many sons. If they gave her back now, they'd have to admit that those men died for nothing.
b {rumour}: Menelaus might. Agamemnon won't. Antenor has met them both. He says that one came for his wife, and the other came for our gold.

== beggar | Aethon | says that he's a shipwrecked sailor from Crete | humble; asks too many questions; strong hands
-- beggar_gate
Spare something for a sailor, captain? My ship went down off the point, and I've had nothing to eat for two days. This is a strong city. I feel safe behind that gate. How many men do you have guarding it at night? I only ask because I sleep near there, and I'm afraid.
- Six, and they change at midnight. >a
- Why do you want to know? >b
- Here. Take this bread. >c
a {careless}: At midnight. Thank you, captain. That's a comfort to me. (He bows, and he goes away quickly, down the street towards the gate.)
b: (For a moment he looks at you like a man who's used to giving orders.) No reason, captain. A frightened man asks questions. (He lowers his head again.) I'll leave you alone.
c {mercy}: (He takes it. His hands are hard and scarred, like a soldier's.) You're the only one who's stopped today. I won't forget it. Where do you live, captain? I'd like to remember the house.
-- beggar_doors [day>6]
I've slept in every corner of this city, and I've found something that your captains don't know about. There's a way out under the wall. I haven't told the guards, because they'd arrest me and call me a spy. You've got a kind face. Would you want to know where it is, captain?
- I'd have to report it. >a
- Show me. >b
a {morale-1}: Then I must have been mistaken. (He steps back.) I hope for your sake that you never need it, captain. When a city falls, it falls in one night.
b {secret:tunnel}: Behind the cistern. A low door, and then a passage to the river. If this city ever burns, take your family that way. Don't go near the gate. I mean that.
-- beggar_dog [night]
I can't sleep, captain. I was thinking about my son. He was a baby when I left home. He'll be ten now. I had to choose between him and the war. They laid him on the ground in front of my plough, and I couldn't go on pretending. So here I am.
- He'll be waiting for you. >a
- You said that you were a sailor. >b
a {morale+1}: I hope so. His mother's stronger than I am. (He's silent for a while.) You've been good to me. When this ends, stay away from the main gate. Promise me.
b: I was. I've been a number of things. (He stands up, quickly, and pulls his hood over his face.) I talk nonsense when I'm tired. Good night, captain.

== horse_tamer | Damasippus | trains the chariot horses, as he did for Priam's father | slow; steady; grieving for his animals
-- tamer_bucket
This one's driver was killed yesterday. He came back through the gate on his own, dragging the car, with blood all down his side. It wasn't his. He won't let anyone near him now. I've been sitting here since dawn, so that he gets used to me. He has to go out again tomorrow.
- How do you calm them? >a
- Can I help? >b
a {lore}: You don't rush at them. It's the same with a man who's holding a spear. If you go straight in, he'll strike. Come from the side, slowly, and he'll hesitate.
b {horse}: Yes. Hold out your hand, and stand still. (The horse comes to you, and puts his head down.) Good. He trusts you. Take the third stall. He's yours if you need him.
-- tamer_honey [famine]
The king has ordered me to kill the horses for food, four a week. I raised every one of them. I said I'd do it myself, because I didn't want them to be frightened. They know me. They come when I call. I walk them round behind the stable, and I hold their heads, and I do it.
- People are eating because of you. >a
- Which one is next? >b
a {morale-1}: I know. I tell myself that. There were three hundred here when the war began. There are sixty now. Troy was famous for its horses.
b: I was supposed to do it today. I told them I'd lost count. (He strokes the horse's neck.) I can give him one more day. No more than that.
-- tamer_hector [day>3 !hector]
I taught Hector to ride. He was a serious boy, and he always saw to the horse before himself. He came in last night after the fighting, and he brushed down his own team, all four of them, with a wound in his shoulder. I told him to go home to his wife. He wouldn't.
- Why not? >a
- He's carrying too much. >b
a: He said that he couldn't let her see him yet. He was shaking. He stood here with his face against the horse until it stopped. Then he went home.
b {morale+1}: He is, and he won't put any of it down. So take some of it from him. When he goes forward tomorrow, go with him. Don't make him look round for you.

== ally_lycian | Atymnius | a Lycian; he marched here with Sarpedon | proud; homesick; loyal
-- lycian_cups
We're from Lycia, a month's march to the south. The Greeks never did us any harm. Our king told us that Troy had asked for help, and that men who take the best land in peacetime have to fight when they're called. So we came. Two thousand of us. There are fewer than nine hundred now.
- You don't owe us this. >a
- Troy is grateful to you. >b
a: No. I had a wife when I left, and I don't know if I still do. But I gave my king my word. I'm not going to go home without him.
b {morale+1}: Then tell your quartermaster. We were given half rations again today. We'll still be in the line tomorrow. We said that we would be, and we will.
-- lycian_mothers [lost_friends]
My friend was killed today. In Lycia we name a man after his mother. There's a widow here who cuts the names of the dead into a wall, and I asked her to write his the way we do it. She did. It's the only grave he'll have. We couldn't get his body back.
- What was his name? >a
- We'll get him back. >b
a {morale+1}: Tlepo, son of Arina. (You say it after him.) Yes. Like that. If I'm killed as well, somebody else has to know it. Now you do.
b: There's to be a truce at noon, they say. I'll go out and look for him then. Come with me, if you can. He was a heavy man, and I'll need help.
-- lycian_rain [day>7 !sarpedon]
Sarpedon is a son of Zeus. I've fought beside him for nine years, and I believe it. He's the first one over every wall. But last night he gave me his ring to take to his wife. He's never done anything like that before. I think he knows something. I think he's going to be killed.
- Can you keep him out of the fight? >a
- What will you do if he falls? >b
a: Nobody could. He'd say that his men are in it, so he has to be. All we can do is stay close, and keep them off his back.
b {oath}: Bring his body home, whatever it costs. All of us have sworn it. We need more men who'd do the same. (He holds out his hand.) Will you swear?

== ally_thracian | Hippocoon | a Thracian; his cousin King Rhesus was murdered in the camp at night | haunted; blames himself; drinks
-- thracian_grass [day<12]
My cousin Rhesus was our king. We arrived late, and we camped at the end of the line, and he said that we didn't need a guard for one night. I woke up before dawn. Thirteen men were dead in their blankets, and he was one of them. Their throats had been cut. I'd slept through it.
- Who did it? >a
- It wasn't your fault. >b
a {rumour}: Two men. Diomedes did the killing, and Odysseus untied the horses. They knew exactly where to come. Someone had told them. They still use that path at night, by the tamarisks.
b: I was the captain of his guard. (He drinks.) Whose fault was it? He asked me if I thought it was safe, and I was tired. I said yes.
-- thracian_skin
You're looking at my arms. In Thrace we mark our skin, so that nobody can forget what we've done. This one's for my first battle. This one's for my brother. The new one is for my cousin Rhesus. When I find the man who killed him, I'll put a line through it. Not before.
- Who are you looking for? >a
- Give me one too. >b
a: Diomedes. He drives my cousin's white horses now. I see them every day across the plain. If you get to him first, tell him why. Tell him it's for Rhesus.
b {marked blessing:ares}: You'd carry our mark? (He takes out a needle and soot.) Then hold still. It hurts. Now you're one of us, and any Thracian in this army will fight for you.
-- thracian_wind [night]
That wind comes from the north, from my country. We lost four hundred men on the march here, and I've lost a hundred since. Tonight I have to decide whether to take the rest home. They want to go. Our king's dead, and Troy can't feed us. What would you do, if you were me?
- Stay. We need you. >a
- I'd take them home. >b
a {morale+1}: I thought you'd say that. (He's silent for some time.) Priam came to our fire last night, on foot, and asked us himself. He didn't make promises. We'll stay. I'll tell them.
b {fed}: You're honest. Nobody else here has been. Sit down and eat with us. (He cuts you some meat.) I won't go yet. I want Diomedes first. But I'll remember that you said it.

== piper | Hyagnis | a Phrygian; plays the army out to battle, and plays at the funerals | quiet; short sentences
-- piper_breath
I play the men out through the gate every morning. The tune keeps them in step, and it stops them thinking until they reach the line. I see all their faces as they go past me. Then I play for the ones who are carried back. It's the same men. I never get used to it.
- What do you look for in them? >a
- What if you stopped playing? >b
a: Someone walking out of step. He's usually the one who's going to run. I play louder as he goes by. Sometimes it's enough to get him there.
b {morale-1}: I did, once. I couldn't get my breath. Four hundred men stopped dead under the arch, and I could see that they didn't want to go on. So I started again.
-- piper_wedding [won_last]
They asked for something cheerful tonight, because we won. I haven't played a wedding tune for two years. I wasn't sure that I could remember one. Then I started, and people came out of their houses. There was a woman dancing who buried her husband last week. She was crying and she didn't stop.
- They needed it. >a
- Play it again tonight. >b
a {morale+1}: So did I. For a little while it was like before the war. You should have seen the street. Go down there now. There's still some wine.
b: There's a wedding on the bakers' roof at sunset. He's an archer, and he goes back to the wall at midnight. I said I'd play until he has to leave.
-- piper_down [lost_friends]
They want me to play for your friend at the burial. I need to know something about him first. I always ask. I've played for six hundred men, and I don't want it to be the same every time. So tell me. What was he like? What should people think about while they're listening?
- He was brave. Play for that. >a
- I can't talk about him yet. >b
a {morale+1}: Then I'll begin with the march, and I'll play it slowly. (He plays a few bars.) Stand at the front tomorrow, where I can see you. I'll play it to you.
b: That's all right. Come and sit here until you can. I'll wait with the burial until tonight. I'll tell them that my pipe is broken.

== widow | Melite | cuts the names of the dead into a wall | plain; steady; has stopped crying
-- widow_1 [day<7]
My husband was called Eucles. He was killed in the fourth year, and he has no grave, because we never got his body. So I cut his name in the wall by our door. Then my neighbour asked me to do her husband. Now there are three hundred names. People come here because there's nowhere else to go.
- Why do you go on with it? >a
- Would you do one for me? >b
a: Because the king's clerks write down how many. They don't write down who. If this city falls, I want them to find a wall with all of us on it.
b {name_cut}: Yes. Tell me his name, and say it slowly. (She cuts it, letter by letter.) It's done. He's next to Eucles. You can come here whenever you want to.
-- widow_2 [day>6 day<15]
The king's steward came to have the wall painted over. He said that it was bad for morale. He brought a man with a bucket of whitewash. The man started to read the names, and then he stopped, and he said, "That's my brother." Nobody had told him. He'd thought that his brother was still at the ford.
- What did the steward do? >a
- What did you do? >b
a {rumour}: He sent the bucket away. Then he read the whole wall, and it took him until dark. He told me the true number. It's twice what they announced.
b: I gave him the nail, and I let him deepen the letters himself. He was there until night. He comes every evening now, and he brings oil for my lamp.
-- widow_3 [day>14]
A soldier came last night and asked me to cut a name. It was a Greek's. He'd killed the man himself, at the ford, and the man had told him his name while he was dying. He said that he couldn't sleep. He said he was the only person in the world who knew.
- I'd have sent him away. >a
- Did you do it? >b
a: I almost did. They killed my husband. Then I thought that some woman over there doesn't know, and she's still waiting. I waited too. So I cut it.
b {mercy morale+1}: Yes. It's low down, where people won't see it. Afterwards I slept through the night. I haven't done that since Eucles was killed.
-- widow_lamp
Hold the lamp closer for me, please. Three more today. I have to finish before morning, because the mothers will come. This one was my neighbour's youngest, and I'm the one who taught him to count. Tell me something, while I'm working. Is it true that they're going to attack again tomorrow?
- Yes. At dawn. >a
- We'll hold them. >b
a: Then I'd better sharpen the nail tonight. (She doesn't look round.) Go and get some sleep. I don't want to cut yours.
b {morale+1}: Good. Say it as if you believe it, when you go past the mothers. It helps them. (She moves along to the next name.) It helps me as well.

== king_priam | Priam | king of Troy; most of his sons are dead | dignified; courteous; exhausted
-- priam_geese [!hero]
I know your face. Your father served me, and I can't find his name. Forgive me. I used to know every man who carried a spear for this city. There have been so many new ones, and they're gone before I've learned who they are. Tell me your name. I'll make sure that I remember it.
- My father died for you, my lord. >a
- I'm proud to serve you, my lord. >b
a {favour}: Then I owe your house more than I can pay. (He bows his head to you.) If you ever need anything from me, come to the palace. They'll let you in.
b {morale+1}: And I'm proud of you. All of you. I watch every fight from the tower. I want you to know that. I've never once looked away.
-- priam_guest [!paris]
My council wants me to send Helen back. Some of them say it to my face now. When she came here, she was frightened and she had nowhere to go, and I gave her my protection. A king who breaks his word to a guest isn't worth much. But I've buried so many sons for it.
- It cost you your sons, my lord. >a
- You kept your word, my lord. >b
a: Yes. I count them every night. If I'd turned her away at the door, they would be alive. I know that. I have to go on, knowing that.
b {morale+1}: I did. I hope that it was right. If the city lives, people will say that it was honour. If it falls, they'll say I was an old fool.
-- priam_doors [night !hero]
You're awake as well. I walk through the palace at night. I built fifty rooms on this side, one for each of my sons, for them and their wives. There used to be so much noise here. Now I go past one empty room after another, and I still stop at every door.
- How many are left, my lord? >a
- Let me carry the lamp for you. >b
a: Nine. This morning I had ten. (He puts his hand on the door beside him.) This was his room. I haven't been able to go in. His mother's there.
b {favour morale+1}: Thank you. (He walks slowly beside you, and he tells you the name of each son as you pass his door.) You've been patient with an old man. I won't forget it.

== helen | Helen | the wife of Menelaus, who left him for Paris; the war is being fought over her | precise; ashamed; self-critical
-- helen_window [!paris]
You can stare. Everybody does. You're wondering if I was worth it, and I can tell you that I wasn't. Every morning I hear the gate open and I hear you all go out. I know that you're going because of me. Some of the women spit when I walk past them. I don't blame them.
- Why did you leave Sparta? >a
- The kings wanted this war, not you. >b
a: I was unhappy, and Paris was kind to me, and I thought it would only hurt one man. I had a daughter there, and I left her. I walked out by myself. Nobody forced me.
b {morale+1}: That's generous of you. I'd like to believe it. (She looks at you carefully.) Please come back tonight. I'd rather not have to count one more.
-- helen_brothers [day>3]
The king asks me to stand on the wall and name the Greek captains for him. I grew up with those men. I can see all of them from here, except my two brothers. Castor and Polydeuces would never have stayed at home. I've been looking for them for nine years. Nobody will tell me anything.
- Perhaps they never came. >a
- I could ask a prisoner. >b
a: Perhaps. When I ask, people go quiet, and they change the subject. (She looks out over the plain.) I think I know what that means. I'd still like someone to say it.
b {errand:brothers}: Would you? They're twins. Everyone in Greece knows them. If they're dead, don't be gentle with me. Just come here and tell me. I'd rather know.
-- helen_red [day>6 !paris !menelaus]
I saw Menelaus today from the wall. He was my husband for ten years. He's older, and he's got thin. He was standing over a wounded man and keeping the others off him. He was always like that. He was never cruel to me, not once. I'd told myself that he was. It made it easier.
- Would you go back to him? >a
- Do you love Paris? >b
a: He might kill me. He'd have the right. But yes. If it ended this, I'd walk out through that gate tonight. I've asked them to let me. They won't.
b: I did. I left everything for him. Now I hear him explaining why he can't go out today, and I hear Hector going out instead. (She turns away.) I chose him. That's what I've got.

== andromache | Andromache | Hector's wife; Achilles killed her whole family | direct; clear-eyed; terrified for her husband and son
-- andromache_tooth [!hector]
You serve with my husband. Sit down, and tell me the truth, because he won't. Is he wounded? He came home last night and slept in his tunic, so that I wouldn't see. He told me that everything's going well. I can hear the fighting from here. It's closer than it was a month ago.
- He took a cut on the shoulder. >a
- He told me not to say. >b
a {fed}: I thought so. Thank you. (She puts bread and cheese in front of you.) Eat. You look worse than he does. Is somebody looking after you?
b {oath}: Then it's bad. (She takes hold of your arm.) Stay beside him tomorrow. If he goes too far forward, bring him back, even if he orders you not to. Swear it.
-- andromache_shoes [day>4 !hector]
My father was the king of Thebe. Achilles came there with his army, and in one day he killed my father and all seven of my brothers. My mother died afterwards. So I know what happens when a city falls. I've been through it once. Hector is all the family I have, apart from my son.
- What should people do, if it happens? >a
- It won't happen here. >b
a {lore}: Move at once. Don't pack anything. The ones who went back for their things were the ones who were caught. And stay off the wide streets. They come that way.
b {morale+1}: They said that in Thebe too. (She looks at the cradle.) But I believe you mean it. Go and stand next to my husband, and make it true.
-- andromache_water [!hector]
I heat the water for his bath every afternoon, before he comes home. My servants say I should wait until I see him at the gate, because we're short of wood. I can't do that. If I waited, it would mean that I thought he might not come. So I light the fire at the same time every day.
- He'll come home. >a
- I'll bring you some wood. >b
a: One day he won't. He knows that as well as I do. He told me so on the wall, with our son in his arms. And then he went out.
b {morale+1}: Thank you. (She watches you stack it.) He does it for me when he can. He's done it only twice this month. Stay with him tomorrow, please.
-- andromache_hector [hector]
You're bleeding. No, don't tell me that it's someone else's. Sit down and let me see it. Your son stood up by himself today. I wanted you to be here. You go out through that gate every morning, and I go up on the tower, and I watch for your helmet. If I lose sight of it, I can't breathe.
- I have to go out there. >a
- Come here. Both of you. >b
a {morale+1}: I know. If you didn't, you wouldn't be the man I married. (She ties the bandage tight.) But stay near the wall tomorrow. By the fig tree. Do that for me.
b: (She brings the boy, and he reaches for your face.) He was frightened of the helmet last time. He isn't frightened of you. Stay with us until it gets dark. Please.

== cassandra | Cassandra | Priam's daughter; she sees the future, and nobody believes her | calm; clear; desperate underneath
-- cassandra_dog
I can see what's going to happen. Apollo gave me that. Then I refused him, and he made sure that nobody would ever believe me. I told them this war was coming. I told my brothers how they would die. They patted my hand. I've been right every time, and it hasn't saved anyone.
- I believe you. >a
- What do you see for me? >b
a: You want to. That's kind. But in an hour you'll tell yourself that I'm ill. You won't even notice yourself doing it. Everyone does. I'm used to it.
b {morale+1}: A spear, low down, on your left side. You'll see it in time. (She touches your shield.) You'll forget that I told you. But you'll lower this, and you won't know why.
-- cassandra_carpentry [day>9]
They're going to leave. One morning the beach will be empty, and there'll be a wooden horse standing on it, as high as a house. My father will bring it into the city. There'll be singing. There are armed men inside it. I've told the council, and I've told the king. They called for a doctor.
- Why would they leave a horse? >a
- What happens after that? >b
a: As an offering to Athena. That's what they'll say. Everyone will be so tired of the war that they'll want it to be true. That's why it'll work.
b {rumour}: Fire. They'll come out at night and open the gate. (You feel yourself starting to doubt her, and you can't say why.) There. It's happened to you too. I can see it.
-- cassandra_hills [night]
I had a dream about you. The city was burning. You were in a passage under the wall, and the water was up to your knees, and there was a child on your back. She wasn't yours. You'd stopped to pick her up. I woke up crying, and I was happy. I'm never happy.
- Then I live. >a
- Where was the passage? >b
a {morale+1}: You do. You and sixty others. It's the only good thing I've ever seen. I haven't told anyone, in case that changes it. I had to tell you.
b {secret:tunnel}: Behind the cistern, by the potter's yard. There's a low door. You won't believe me tomorrow. But when the time comes, you'll go there. I saw you do it.

== armourer | Chalcon | makes and repairs armour in the lower city | gruff; careful; takes every death personally
-- armourer_string
Come here. Who tied this strap? It's half torn through. If that goes in the middle of a fight, the whole plate drops, and you're dead. I had a man in here yesterday with a strap like that. I told him to leave it with me. He said he'd come back after the battle.
- Can you mend it now? >a
- Where's the armour weakest? >b
a {mended}: Take it off. (He works fast, and he checks every other strap while he's doing it.) It's sound. I've beaten out the dent as well. Don't go out in bad armour. Ever.
b {lore}: Under the arm, at the throat, and behind the knee. Theirs is the same as yours. If he lifts his arm to strike, that's where you hit him.
-- armourer_leaf [day>4]
I put my mark inside every breastplate I make. When they strip the dead, the armour comes back here to be repaired. I turn it over, and I see my mark, and I see the hole. Then I know that I made something for a man, and that it didn't save him. Four hundred so far.
- You've saved many more than that. >a
- Nothing would've stopped some of those. >b
a: Perhaps. Those ones don't come back to me, so I never see them. (He picks up his hammer.) You could tell me when one of them works. I'd like that.
b {morale+1}: No. That's true. This one was an axe. I couldn't have stopped that. (He hands you your own.) But I've doubled the plate over your heart. Just in case.
-- armourer_plough [won_last !hector]
Hector brought me his helmet last night. There was a dent in it as deep as my thumb. Another blow in the same place would have killed him. I told him he needs to rest. He asked me how long the repair would take, and he sat on the floor and waited. He was asleep in a moment.
- Did you mend it? >a
- He never stops. >b
a {whetted}: I made it stronger than it was. Give me your sword as well, while I've got the fire hot. (He sharpens it.) You fight next to him. You need it too.
b: No. I let him sleep for an hour, and I told him that the work was slow. It's the only help I could give him. He thanked me and went back to the wall.
`;

const HOUR_WORDS = { night: ['night', 'dusk'], early: ['dawn', 'morning'] } as const;
export function readCond(s: string): Cond {
  const cmp = /^(day|kills|spared)([<>])(\d+)$/.exec(s); if (cmp) return { flag: cmp[1] as Flag, op: cmp[2] as '<' | '>', value: Number(cmp[3]) };
  if (/^!?(act[=<>]\d|fact:.+)$/.test(s)) return { flag: 'fact', op: s[0] === '!' ? 'not' : 'is', value: s.replace(/^!/, '').replace('fact:', '') };
  const no = s[0] === '!', k = no ? s.slice(1) : s, op = no ? 'not' : 'is'; if (/^(won_last|lost_friends|famine|omen|hero)$/.test(k)) return { flag: k as Flag, op }; if (k in HOUR_WORDS) return { flag: 'hour', op, value: k };
  return k === 'achaean' || k === 'trojan' ? { flag: 'side', op, value: k } : { flag: 'hero', op, value: k };
}
/** Does it hold? */
export function holds(c: Cond, s: TalkState): boolean {
  if (c.flag === 'fact') return true_([String(c.value)], s.act ?? 1, s.facts as Record<string, string>) === (c.op === 'is');
  if (c.op === '<') return Number(s[c.flag as 'day']) < Number(c.value); if (c.op === '>') return Number(s[c.flag as 'day']) > Number(c.value);
  const v = s[c.flag as Exclude<Flag, 'fact'>], yes = c.flag === 'hour' ? (HOUR_WORDS[c.value as keyof typeof HOUR_WORDS] as readonly string[]).includes(s.hour) : c.value === undefined ? !!v : v === c.value; return yes === (c.op === 'is');
}
const quote = (s: string) => s.replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');
/** Speech and gesture, apart. */
const parts = (s: string) => quote(s).split(/\s*(\([^)]*\))\s*/).filter(Boolean);
function read(text: string): { roles: Record<Role, RoleLore>; talks: Talk[] } {
  const roles = {} as Record<Role, RoleLore>, talks: Talk[] = []; let role = '' as Role, talk: Talk | null = null, node: TalkNode | null = null; const conds = (s?: string) => (s ? s.split(' ').map(readCond) : []);
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line) continue; let m: RegExpExecArray | null;
    if ((m = /^== (\w+) \| (.*?) \| (.*?) \| (.*)$/.exec(line))) { role = m[1] as Role; roles[role] = { name: m[2], known: quote(m[3]), manner: quote(m[4]) }; talk = null; continue; }
    if ((m = /^-- (\w+)(?: \[([^\]]+)\])?$/.exec(line))) { talk = { id: m[1], role, if: conds(m[2]), nodes: {} }; talks.push(talk); node = null; continue; }
    if (!talk) throw new Error(`talk: ${line}`);
    if ((m = /^- (?:\[([^\]]+)\] )?(.*) >(\w+)$/.exec(line))) { node!.replies.push({ say: quote(m[2]), to: m[3], if: conds(m[1]) }); continue; }
    m = /^([a-z]\d?)(?: \{([^}]*)\})?: (.*)$/.exec(line); node = { lines: parts(m ? m[3] : line), replies: [], tags: (m?.[2]?.split(' ') ?? []) as TalkTag[] }; talk.nodes[m ? m[1] : 'start'] = node;
  }
  return { roles, talks };
}
const READ = read(TEXT);
/** Who they are: a name, how they are known, and their manner (for whoever gives them a voice). */
export const ROLE_LORE: Record<Role, RoleLore> = READ.roles;
export const TALKS: readonly Talk[] = READ.talks;
export const talkOf = (id: string): Talk | undefined => TALKS.find((t) => t.id === id);
export const isRole = (s: string): s is Role => s in ROLES;
/** The answers open to you here. */
export const repliesFor = (n: TalkNode, s: TalkState): Reply[] => n.replies.filter((r) => r.if.every((c) => holds(c, s)));
/** Something for this person to say to you now: first what fits the day best and you haven't heard. Never empty-handed. */
/** Has anybody of this kind something to say that has not been said? */
/** does somebody in it talk about a dead man as if he were alive? */ const stale = (t: Talk, s: TalkState) => !!s.gone?.length && Object.values(t.nodes).some((n) => s.gone!.some((g) => JSON.stringify(n).includes(g)));
export const unheard = (role: Role, s: TalkState): boolean => TALKS.some((t) => t.role === role && !stale(t, s) && !s.seen?.has(t.id) && t.if.every((c) => holds(c, s)));
export function pickTalk(role: Role, s: TalkState, rng: Rng): Talk {
  const all = TALKS.filter((t) => t.role === role), now = all.filter((t) => !stale(t, s)), mine = now.length ? now : all, fit = mine.filter((t) => t.if.every((c) => holds(c, s))), pool = fit.length ? fit : mine.filter((t) => !t.if.some((c) => c.flag === 'hero' && c.op === 'is')), fresh = pool.filter((t) => !s.seen?.has(t.id));
  return rng.weighted((fresh.length ? fresh : pool).map((t) => [t, (1 + t.if.filter((c) => c.op !== 'not').length * 1.5) * (t.if.some((c) => c.flag === 'fact' && c.op === 'is') ? 4 : 1)] as const));
}
