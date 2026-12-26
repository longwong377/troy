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
  'morale+1': 'you go in with a lighter step: slower to tire', 'morale-1': 'it weighs on you: quicker to tire', whetted: 'your edge is keen for the next fight', mended: 'your armour is made good, and a little better than good', healed: 'the worst of your wounds is closed', bandaged: 'bleeding stopped, a little strength back',
  fed: 'you have eaten: full wind at the start', linen: 'four strips of clean linen to carry', arrows: 'a bow, and twelve arrows, used', lore: 'worth remembering: in the next fight you will see their blows coming a little sooner', rumour: 'you know something they would rather you didn’t: they begin the next fight uneasy', omen: 'a sign, and it was for you: the first blow that lands on you tomorrow lands lightly',
  'fame+1': 'the singer or the potter has your name', favour: 'a king will know you again', mercy: 'remembered of you when somebody asks for his life', careless: 'you have told a stranger too much: they will be ready for you', oath: 'you have promised to stand by someone', marked: 'you bear a mark that one people knows',
  'blessing:ares': 'the first blow of the next fight falls harder', 'blessing:athena': 'the first blow that gets past your guard tomorrow will find somebody else’s hand in the way', 'blessing:zeus': 'the first who meets you gives ground',
  'gift:cup': 'a king’s cup, leaking', 'gift:figs': 'a fig, saved for looking at', dice: 'sit down to a game of knucklebones', spar: 'step into the practice ring', wager: 'someone has money on you: win tomorrow, and it will be talked about', horse: 'a horse knows you now', watch: 'you keep the night watch with someone',
  name_cut: 'a name is put on the wall for you', 'secret:tunnel': 'you know of the low door behind the cistern',
  'errand:bronze': 'bring the smith helmets from the field', 'errand:fish': 'take a net down before light', 'errand:grain': 'find the night carts from Ida', 'errand:woman': 'ask along the ships for Clyte of Lyrnessus', 'errand:road': 'the fourth night, no moon: see someone past the sentries', 'errand:blue': 'carry a thread of blue to a weaver at the ships', 'errand:brothers': 'listen for news of Castor and Polydeuces',
} as const satisfies Record<string, string>;
export type TalkTag = keyof typeof TALK_TAGS;
export interface Reply { say: string; to: string; if: Cond[] }
export interface TalkNode { /** spoken; an entry in ( ) is something done */ lines: string[]; replies: Reply[]; tags: TalkTag[] }
/** Begins at `start`. A node without replies is the end. */
export interface Talk { id: string; role: Role; if: Cond[]; nodes: Record<string, TalkNode> }
export interface RoleLore { name: string; known: string; manner: string }

const TEXT = `
== singer | Ligeus | from Chios, he says; from Smyrna, when he has been drinking | mild; greedy for details; never takes a side
-- singer_price
Sit, there's room on the lee side. I was offered a gold cup this week to put a man into the song of the ships, and he wasn't even on one. He came overland, with mules. What could I do? I put in the mules. People will like the mules.
- And what would I cost? >a
- So none of it is true. >b
a {rumour}: You? Nothing. Do something, and tell me before you've had time to make it better. I will make it better. That's the trade.
b: It is all true. It just didn't all happen to the people I say. A man did hold that ford. I've only given him a better name, and a father.
-- singer_kill [kills>4]
They tell me you've been busy. I need the small things. Anyone can sing that a man fell. Did he say something? Was there a dog? When you struck the last of them, what were you looking at?
- His sandal. It was untied. >a
- I don't remember. >b
- Leave me out of it. >c
a {fame+1}: (He is quiet.) Untied. Yes. You've been carrying that about all day. Give it to me. It will be lighter for you, and I'll see that it is kept dry.
b: No. It will come when you're falling asleep. Don't shout. Bring it to me in the morning, and I'll put it with the others.
c {morale+1}: I can do that. There are so many that I've left out. I could sing you the whole war with only them in it, and it would be a better song, and I'd starve.
-- singer_long [day>10]
I am in a difficulty. I thought, nine evenings, with the weddings. Now it's the tenth year, and I have a thousand lines of men getting up in the morning. A song wants to end. I look at the wall, and I look at you all, and I wonder who is going to be so kind.
- End it with us going home. >a
- End it with the wall coming down. >b
a {morale+1}: That's another song. I have started it. It is mostly water, and it's about a man whom nobody recognises. (He plays a little.) That's as far as I've got. He is on a raft.
b: I've tried. I can do the fire, and the horses. Then there's a child on a stair, and my hand goes flat on the strings. You do it. I'll come along after, with the harp.

== smith | Damnon | a Lemnian; one shoulder bigger than the other | short sentences; likes only questions about bronze
-- smith_edge
Give it here. Who's been at this? You've been chopping at the bronze again. Bronze doesn't want chopping at. You find where it stops: the neck, the armpit, behind the knee. Armour is like a house. You don't break in through the wall.
- Can you put an edge on it? >a
- How do I get through a shield? >b
a {whetted}: On that, yes. I can't put one on you. (He works. It takes no time.) There. It would take the down off a quince. Bring it before you need it, for once, and not after.
b {lore}: You don't. You get it to move. Hit low, he drops it, there's his face. Or an axe: hook the rim, and pull. Then be quick. You've opened your own door as well.
-- smith_fish
That's one of mine, with a fish on it. My boy liked fish. He was four when we sailed, so now he's... (He counts on the tongs.) He will be shaving. I stamp every tenth one. I used to think I'd tell him: there's a bit of you in every wall in Asia.
- He'll be a smith himself by now. >a
- What if he's stopped liking fish? >b
a {morale+1}: He had the hands. He'd take hold of a thing and you couldn't get it back. (He stamps another, though it isn't a tenth.) Take that. That's from the pair of us.
b: Then he has stopped, and I'll go on stamping them, and he will have to explain it to people. That is what a father's for. Mind the trough.
-- smith_tin [famine]
No tin. It's nine of copper to one of tin, and tin comes from the edge of the world in a boat, and the boat's not coming. So I melt what you bring me from the field. It's good metal. It remembers how. Some of these I have made three times.
- What was this one before? >a
- I'll bring you what I find. >b
a: A greave. And before that, a basin. Feet were washed in it. Small ones. (He looks at it.) You are carrying a bath into battle. I wouldn't think about it.
b {errand:bronze}: Helmets, by choice; there's good thickness at the brow. If there is a name inside, say it to the digger before you throw it on the heap. He likes to know.

== healer | Althaemenes | from Tricca, where they teach it | tired; exact; funny only by accident
-- healer_sit
Sit there. No, there; that one's wet. Show me. (He looks at your face and not at the wound.) Clean, and lucky. A finger to the left, and we would not be talking. I begin to think that the whole of this war is a finger to the left.
- Will it leave a mark? >a
- Can you give me something for it? >b
a {bandaged}: A very good one. Girls will ask. You may say what you like; I never contradict a patient. Keep it dry, and keep it away from people with spears.
b {healed}: Fig sap to close it, wine to wash it, the spoon to bite. (He pours.) They think that the wine's for drinking. It's how I know who will live: he is annoyed at the waste.
-- healer_friend [lost_friends]
I had your friend here. You will want to know, so I'll tell you, and then you'll know. It wasn't the big wound. It was a small one, two days old, that he hadn't mentioned. He hadn't wanted to be a trouble. I could have done that one with a thumb.
- Did he say anything? >a
- You should have looked. >b
a: He asked if it was raining. It wasn't. I said that it was, since he seemed to be hoping for it. (He washes his hands.) Now show me yours. All of them. The small ones.
b {morale-1}: I should have looked. There were forty. I'll be looking at it for a good many years, don't be afraid of that. Now take off your shirt. I am not going to ask you if there is anything.
-- healer_holes
Do you know what they shout for? Everyone wonders, and they don't like to ask. Not glory. Not the king. Water first, and then their mothers; both sides. I had a Trojan in here last month, and I'd have sworn that he was from my own valley, until he said his name.
- What did you do with him? >a
- You treat Trojans? >b
a: I sewed him up. Then I went out to look at the sea, for rather a long time, and when I came back he had gone, and so had my good sandals. I hope they fit.
b {mercy}: I treat holes. A hole doesn't say where it is from. If you ever have one of theirs under your foot with his hands up, you might think of me. I've enough to do.

== seer | Calchas | son of Thestor, who said ten years | speaks last; dislikes being right
-- seer_sparrows
You want to know if it will be soon. There was a snake at Aulis, under the plane tree. It ate eight young sparrows, and then it ate the mother. I counted, and I said, nine years, and in the tenth the city. How they cheered! I was the only one thinking about the sparrows.
- This is the tenth. >a
- And what do you see for me? >b
a {morale+1}: It is. I said that we would take it. I did not say who "we" would be. People never hear that part. They're usually cheering.
b {omen}: (He looks at you for some time.) You will eat tonight. You'll hear a bird, and think that you know what it is. I stop there. I always stop there now. It is the kindest place.
-- seer_wind [night]
You're awake as well. It's the wind. When it goes round to the north I am at Aulis again, with the whole fleet looking at me. I said what the goddess wanted for a wind. I said it correctly. She was as high as that tent-pole, and had dressed for a wedding.
- You only read the signs. >a
- You could have said nothing. >b
a: That's so. I say it to myself, in just that voice. (He pulls his cloak in.) All the same, when I see a bird on the left these days, I look for a moment at something else.
b {morale-1}: I could. In ten years you are the first to tell me so. The others say that I had no choice. Good night. No, stay a while. It's better with a man who says it.
-- seer_sign [omen]
So you saw it too. They've all been in to ask. The king wants it to mean the gate, and the cook wants it to mean rain. A sign is like a tablet that has been left out in the wet. You can see that it meant something. On which hand was it?
- On the right. >a
- On the left. >b
a {blessing:zeus}: Good. Then I needn't lower my voice. Go in early tomorrow, while he is still thinking of you. He has a great many things to look at.
b: (He nods.) Then we'll say that it was on the right. They fight better. And you, tomorrow, stand next to a man you like.

== cook | Daetor | feeds four hundred, hears everything | loud; insulted by hunger
-- cook_beans
Don't look into it. No man's the better for looking into it. It is beans. It was beans. There's a rumour of onion. When we landed I had a heifer every third day, and men complained of the cut. I'd like to have those men here now, and walk them round this pot.
- I'll have some, all the same. >a
- What's the best thing you ever cooked? >b
a {fed}: There's a good soldier. (He fills it, and puts in one more spoon, from the bottom, where the beans are.) You didn't get that. If anyone asks, you're ill.
b {morale+1}: A sow, stuffed with quail, stuffed with apples. My sister's wedding. Six hours, over vine cuttings. The bridegroom cried. Listen to yourself swallow! That's a bowl of beans improved, and it cost me nothing.
-- cook_scoops [lost_friends]
I still cook for the number I had this morning. You'd think I would learn. One scoop a head, and then they come home, and I've thirty scoops over, and everyone has as much as he wants. That's how you can tell. It's the good dinners here that are the bad days.
- I can't eat it. >a
- I'll eat his. >b
a: You can. Pick up the spoon, that's half of it. You're not taking it from him. He'd have had yours by now, and be asking was there salt. (He stands there until you do.)
b {fed morale+1}: Good. That's what it's for. Eat it, and tell me something stupid that he did, and I'll sit down for a minute. I don't sit down much.
-- cook_famine [famine]
You'll hear that I am hiding meat. I'm not hiding meat. I'm hiding that there's no barley after the new moon. The steward told me not to tell. So now you know, and I have said nothing. Have a bit of this. Don't ask what it was called.
- What was it called? >a
- Is there no fish? >b
a {fed}: Thunder. (He looks over at the horse lines.) He was a good age. I explained it to him first. Chew it slowly, and say something respectful.
b {errand:fish}: There's a whole sea of it, and four hundred heroes who would sooner starve than be seen with a line. If you went down with a net before it's light, I'd see to it that you weren't hungry.

== shipwright | Harmon | from Aulis; has built the same ship four times | speaks of timber as of relatives
-- shipwright_1 [day<8]
That's her. I've built her four times. Once at Aulis, with people cheering. Then the worm had her. Then a cook's fire. Then the king wanted planks for a palisade, and gave her back to me as splinters. A ship on land dies from the bottom up. She's meant to be going somewhere.
- Would she float? >a
- Why go on building her? >b
a: As well as a sieve would, if you spoke to it kindly. Give me a month, and pitch, and eleven good pines. (He pats her.) She heard that. She doesn't like it said in front of her.
b {morale+1}: Because one day a herald's going to come running down this beach, shouting, and there will be fifty thousand men who want to sit in something. I'd like to be able to say, "Wipe your feet."
-- shipwright_2 [day>7 day<16]
I was thinking, last night. I've changed her ribs, and all the strakes, and the mast, and the benches. We burnt the old ones. There was only the keel, and this morning I found a soft place in the keel. So when I have done that: is she the ship that we came in?
- She has the same name. >a
- You burnt the ship you came in. >b
a: That's what I mean to say to my wife, about me. I had hair, then. (A pause.) I've been changed all through, a plank at a time. She'll have to look at the eyes, and take my word for the rest.
b {morale-1}: A bit at a time, yes. We cooked on her. (He goes back to the adze.) Don't tell the men. They think that she's waiting for them.
-- shipwright_3 [day>15]
They've had my planks. The king's man came with a list: fir, long, and none of your patches. They took the lot, down to the end there, behind the fence. I said, is it a ship? "In a manner of speaking," he said. I've a keel left, and a very good pair of eyes.
- What are they making? >a
- You'll build her again. >b
a {rumour}: I've been in, to show them how to scarf a joint. It has legs. That's all I'll say. It has legs, and it's hollow, and I am to make the door so that it doesn't show. I make a good door. I wish I hadn't been asked.
b {morale+1}: Five times. (He looks at the eyes.) I've explained to her that she is to go into the city first, and home after. She didn't like it. She would sooner have done it by water.
-- shipwright_plank
I can tell you what a man was at home from the way he picks up a plank. That one's a farmer: he looks for the end to put in the ground. Pick that one up for me. (He watches.) No. Don't tell me.
- Well? What was I? >a
- I wasn't anything yet. >b
a: An eldest son. You looked to see if there was room for the others to take hold. It's a good way to be. You will always be at the heavy end. Put it down there. Thank you.
b {morale+1}: Then you are ahead of us. We've got to go home and be what we were, and we have forgotten how. You can just go home and start. Take the other one, while you're thinking about it.

== groom | Celes | sleeps in the straw, smells of it, is proud of both | talks to you as he would to a nervous animal
-- groom_hand
Easy. Stand where he can see you. Give him the back of your hand, and let him do the deciding. He was four at the landing, and he's had three men shot out of the car behind him. He thinks it's a thing that men do. He is very patient about it, I must say.
- Which is the best of them? >a
- Can I give him something? >b
a {lore}: The grey mare. Not for speed. But if her man goes over the rail she stops, and stands there, with the whole war going past. You can't teach that. I've tried to teach it to people.
b {horse}: Flat hand, thumb in. (The lips go over your palm like a very thorough old lady.) There, he knows you now. If you're ever on your back out there, and it's him that's coming, lie still.
-- groom_night [night]
Keep your voice down. They sleep standing, all but one. There's always one stays awake, and they take it in turns. I didn't teach them that. When the old lead mare died they stood round her all night. In the morning there was a new one in front, and there hadn't been a speech.
- Kings should do it like that. >a
- Do they know there's a war? >b
a {morale+1}: (He laughs into his sleeve.) I'll tell him you said so. No, I won't. You could give it to the singer, though. He'd stand you a drink for that.
b: They know there's a noise. They know that some who go out aren't on the rope at night. They look at the gap, and then they look at me. I'm the one with the barley. I think they think that I arrange it.
-- groom_count [day>6]
There was a stranger in the lines last night. Nothing's gone. They had only been counted: a pebble at the foot of every tenth peg. A thief would have cut them loose. This one wanted to know how many we've got left. I would sooner have been robbed.
- How many have we got left? >a
- I'll sit up with you tonight. >b
a {rumour}: Enough, if anyone asks. If you're asking, I've harness for two hundred, and I've got some of it on barrels. It looks very well from the wall.
b {watch morale+1}: Would you? There's a dry place behind the bay. He will lean on you, about the middle of the night. Let him. It's not affection, it's his hip. I've never told him that I know.

== captive | Nesaea | of Lyrnessus; they call her something shorter, and she doesn't turn round for it | exact; angry; owes you nothing
-- captive_1 [day<6]
You're in my light. That is the gate, since you are looking, and that's the street up from it. Eighteen steps. I am doing all of them. Your friends went up them in about the time it takes to say so. I was at the top. They asked me for a cloak. I'm making this.
- I was not there. >a
- It is beautiful work. >b
- What is your name? >c
a: No. I've asked everybody, and none of you was there. It must have been some other ten thousand men with ships. Move to the left, please. I have a door to do.
b: It is accurate. People who say "beautiful" would like me to thank them. (The shuttle goes across.) You may go on looking. I'd rather it was looked at than worn.
c {mercy}: Nesaea. You won't use it. But you asked, and that makes three of you. I'm keeping count of that as well.
-- captive_2 [day>5 day<13]
I've come to the fig tree by the baker's. I have put the woman in at her window. She was always at that window; we used to say that she'd been built in. I don't know where she is. I saw her as far as the beach. They were sorting us by height.
- I could ask for her, along the ships. >a
- Why put them all in? >b
a {errand:woman}: (She stops, for the first time.) Clyte. She will be fifty, and complaining of the bread. If you find her, tell her that I have put her in. Tell her I've done her hair properly.
b: Because a clerk made a list, and wrote down: one town. I can count too. I'm a weaver, it is all counting. Four hundred and six, and the dogs. When it's done they'll be able to see what they took.
-- captive_3 [day>12 day<21]
I've done the roofs. It wants a sky now, and I've sat here for three days. I know what was in it the last time I looked. I've the wool for that; I have black, and a very good red. I dyed the red myself. I pick it up, and I put it down.
- Put in how it looked before. >a
- Put in what they did. >b
a {morale+1}: (She says nothing for a long time.) There were swallows. It was the most ordinary blue. I would have to beg some blue. Go away now, please. I want to think about swallows.
b: So that you'll all remember? But none of you was there. (She takes up the red, and looks at it.) No. I'm not giving them that one. They have had it already.
-- captive_4 [day>20]
It's finished. That is blue. Don't ask where I got it. They came for it this morning, to hang up in the king's tent. I said it isn't done, there's still a road to put in. So there it is, do you see? Out by the upper gate, and over the hill, and off the edge.
- Where does the road go? >a
- I could help you to take it. >b
a: Off the edge. I have just told you. (And then, not to you:) There's a spring, up there, where you would sit down and eat something, and look back at it. I've left room.
b {mercy errand:road}: You'd be flogged for it. (She folds it, and it goes smaller than you'd have thought a town could.) There's no moon on the fourth night from now. I only mention it because weavers keep count of things.

== veteran | Arneus | from Thespiae; came with the first ships | has a rule for everything, and has broken most of them
-- veteran_rules
Three rules. Eat when there's food. Don't stand next to anyone with a crest. And when it's going well, look to your left, because that is where it isn't. I had a fourth. It was the best of them. A man from Phocis taught me it, and then he broke it.
- What's wrong with a crest? >a
- Why the left? >b
a {lore}: He wants to be seen, and he's going to be; and there you are beside him in your nice plain helmet. They throw at the feathers. They are not good throwers.
b {lore}: Your shield's on that arm, so you feel safe there, so you don't look. And one day the man on your left isn't there. Look left. Say something to him. It needn't be clever.
-- veteran_new [kills<3]
You're new. No, it's nothing; you still have both your cheek-plates, and you said good morning. I came in the first year. We had a wager on, would it be done by the vintage. I said no. I've never been paid. They're all dead who'd have paid me. I never won anything so thoroughly.
- How have you lived so long? >a
- Tell me what it's like. >b
a {lore}: I was careful, and I was lucky, and only one of them was any use. Keep the shield up when you're tired. They don't kill you when you're brave. They kill you when your arm hurts.
b {morale+1}: Like carrying a table down a dark stair with a man you can't see, who is shouting. And then it stops, and you're so pleased with everything: grass, your feet. Stand near me, and lift when I say.
-- veteran_street [lost_friends]
There were eleven of us out of one street. At night I used to go down it in my head, house by house, who would be lighting the lamp. There are so many now that I've got to go past. I have begun to walk down it faster. Mine's the last house. It was always the noisiest.
- Go slowly, and tell me them. >a
- You'll be the one who tells the street. >b
a {morale+1}: (It takes until the fire's low: the one with the goose, the one with the twins, the one who owed everybody.) There. It is better with two. One to walk, and one to hold the lamp.
b: That's what I am afraid of. Not spears. Ten doors, and I've got to knock. I've been thinking what I'll say since the second winter, and I've only got as far as "Good evening."

== recruit | Elpenor | from Ithaca, twenty; sleeps on top of things | asks
-- recruit_1 [day<6]
Is it true that you don't feel it? They said you don't. I came with the spring boat. My mother packed me two cloaks, and the cook has had one. I'm in the second rank. They told me, just do what the man in front does. What does he do?
- He falls, and you step up. >a
- He holds his shield over you. >b
a {morale-1}: Oh. (He thinks about it.) I had thought there would be more running. Could you show me the thing with the strap again? Mine is on, but I think it's on some other way.
b {morale+1}: Does he? That's good of him. Does he know he's doing it? Then I'll hold mine over the next man. Is there anyone behind me? I never thought of that, that there'd be someone worse than me.
-- recruit_2 [day>5 day<12]
I've killed someone. I am only saying it because I haven't said it yet. He ran on to it. I was just holding it, the way you do. He said "Oh," like a man who has left the door open. I keep thinking of all the things he might have left open.
- It was him or you. >a
- What did you do then? >b
a: That's what they all say. It was, too. Only it wasn't like that. It was him; and then it was me, still standing there. (He wipes his nose.) Do you want half of this? I'm not hungry.
b: I said, "Sorry." To a Trojan! And the man beside me said, "Step," and I stepped. I've been stepping all day. I think I am still doing it. Can I sit here? I needn't talk.
-- recruit_3 [day>11 day<19]
I've got it all worked out. I sleep up on the bales, since the rats can't climb, and you get the air. I've a shield with a crab. I know eleven songs, and I know which of the jars is which. The cook says that I'm a natural. He didn't say at what. Did I really ask you if it hurts?
- Every day. >a
- You've grown. >b
a {morale+1}: And does it? (He grins. He has lost a tooth since the spring.) Come up and look at the stars from the bales. There's room for two, if neither turns over.
b: Everything else has got shorter, that's how it feels. I thought about my mother last night, and I had to look down at her. I don't like that. I'll put some of it back when we're home.
-- recruit_4 [day>18]
There's a new one come. He's over there by the rack, with his helmet on back to front. He asked me if you feel it. I thought that I would laugh. I told him, no, you don't. I told him there's a man in front who holds his shield over you. He looked at me as if I was somebody.
- You are somebody. >a
- And who is the man in front? >b
a {morale+1}: Don't, I'll fall off something. (He has gone red.) I'm going to turn his helmet round for him. Somebody did mine. It was you, wasn't it? I never said.
b: I am. (He says it lightly; and then he hears it.) I am, aren't I. Well. I'd better see to this strap.

== dicer | Tychon | has won and lost the same cloak forty times | quick; friendly; watches your hands
-- dicer_throw
Sit, sit. Four bones, one throw. I don't cheat; I've been accused by experts. When the gods wanted to talk to us, all that they had to hand was a sheep's knee. What have you got on you? I'll take beads. I'll take a secret. I'll take your turn at digging the latrine.
- I'll play. >a
- What do the others stake? >b
a {dice}: Blow on them first. It isn't for luck, there's sand in them. (He has his sleeves rolled already, to show you his arms.) Say something to them. Everyone does. The king says please.
b {rumour}: Their share in the city. I own a street in there. I've half a bath-house, and a necklace that I've only heard described. If they'd just open the gate, I could walk to dinner on my own property.
-- dicer_odds [day>4]
I'll give you threes on the big one with the tower shield to see the new moon. I won't take money on you. It isn't a compliment. I took a bet on a friend once, a bit of fun, against. I won. I've still got it. It's in the toe of that boot. I can't seem to spend it.
- Give it to his people. >a
- Then bet on me to live. >b
a {morale+1}: (He looks at the boot for some time.) There's a boy from his village, with the Phocians. Take it to him. Say that it's back pay. If he asks who from, say the army; then he'll know that you are joking.
b {wager}: To live? You'll have the shirt off me, and I shall have to look at you walking about in it. (He spits in his palm.) Done. Look to your left tomorrow. I've an interest now.
-- dicer_jar [won_last]
Did you see me out there? I stepped over a root, that's all, and something went through the place where I'd been. I've worked it out. You're given so much luck, in a jar, like oil, and you can't see down into it. And here am I, who have been lighting lamps with it for nine years.
- Then stop playing. >a
- Perhaps losing fills it up. >b
a: That's just what I can't do. What if it's not a jar? What if it's a spring, and playing is what keeps it open? You see my trouble. (He shakes the bones.) One throw. It is for my health.
b {morale+1}: (He stares at you.) Then I'm the safest man in Asia. I must be owed a hundred years. Sit down. Win something off me. Win a lot.

== wrestler | Epeius | son of Panopeus; boxes, wrestles, planes wood; no use in a battle, and says so | gentle; enormous
-- wrestler_ring
I'm no good out there. I'd sooner tell you myself. It's all points. But in here, with a line drawn, and two people, and nobody dead at the end of it, I am very good. Do you want to learn something? Then give me your wrist. Not like that. As though you wanted it back.
- Show me a throw. >a
- What is the trick of it? >b
a {spar}: Then come at me. Harder. I'll put you down where it's soft. I was out here before it was light, and raked it.
b {lore}: He wants to stand up. That's all that anyone wants. You find out which foot he's fondest of, and take an interest in that one. It's the same with a shield, they tell me. I wouldn't know.
-- wrestler_wood [day>7]
Look at those hands. That's not from hitting people. I'm a joiner. I made a chest once that you couldn't find the lid of. Now I'm to make a thing for the king, and not say what. Tell me: what's the most dangerous thing you can think of that you'd still let in by the front door?
- A guest. >a
- A horse. >b
a: (He is so pleased that he forgets to let go of your arm.) That's what I told them! It should be like a guest: too big to leave out in the rain, and a little sad. You've a feeling for this.
b {rumour}: (He goes white.) Who told you? No, you weren't told. You like horses. Everybody does, that's the... Come here and be thrown again. Then we will both forget it.
-- wrestler_mule [lost_friends]
We held the games for him. I won the boxing. I won a mule. You stand there and hit some man whom you like, and they all shout; and it's the one time that a man's died and you know what to do with your arms. I carried the other one home. He was crying, and so was I.
- What did you do with the mule? >a
- I wish I'd seen it. >b
a {morale+1}: I gave her to the one I hit. It seemed polite. She bit him. (He begins to laugh, and can't stop, and has to sit down.) Oh, he'd have liked that. He would have made me tell it twice.
b {spar}: Then stand in the ring a minute. I'll show you how he used to come: always with the left, and always looking surprised. Put your feet here. This is where he stood.

== sentry | Nyctimus | at the ditch; ears like a hare | whispers, even at noon
-- sentry_word
Stand. What's the word? No, don't tell me, you will only say last night's. I know your walk. I know everybody's. Forty men come out this way in a night to make water, and I could draw you every one of them. It's the ones who tread quietly who want watching.
- What is the word? >a
- Have you seen anything? >b
a {lore}: "Bread." They let the cook choose. If you forget it, say that you're hungry, and sound annoyed, and I'll know that you are one of ours.
b {rumour}: A fox. She looked at the city, and she looked at us, and she lay down halfway. And a light on the big tower, going to and fro. They can't sleep either.
-- sentry_song [night]
Hush. Listen. No, past the frogs. There's one of theirs sings on the wall, about now, every night. He's no voice at all. It's the one about the girl and the ferryman, only in theirs she gets across. Nine years I've heard it. I'd know his cough anywhere, and I wouldn't know his face.
- Sing it back to him. >a
- He may be the one who kills you. >b
a {morale+1}: I did, once. I gave him our verse. It went dead quiet; and then there was a noise along the whole wall, and I believe that they were clapping. I got three nights extra for it. It was cheap.
b: I've thought of that. Then he'd have to do both parts. (He settles his spear.) You go in now. You are standing in front of the river, and I like to hear it.
-- sentry_pebbles [lost_friends]
I count them out, and I count them in. It isn't orders. A pebble goes in this helmet when a man crosses the bridge, and I take one out when he comes home. What's left at sundown I used to throw in the ditch. Then one evening I looked, and I thought, that's a good part of a wall.
- How many were left today? >a
- Is there one for me? >b
a {morale-1}: (He tilts the helmet to show you. It takes a time to stop rattling.) One man came in by the beach, though, long after dark. I've never been so happy to be wrong.
b {morale+1}: The white one. I always do you in a white one, so that I can see it in the dark. Don't make anything of it. Just be back before I need the lamp.

== high_king | Agamemnon | son of Atreus, lord of Mycenae | used to being waited for; more tired than he lets you see
-- king_nearly [!won_last]
You were one of the ones in front. Don't kneel, or I shall have to talk to the top of your head. Everyone who comes in here tells me that it was nearly ours. I have paid for nine years of "nearly". You were there. Was it nearly?
- No, my lord. >a
- Very nearly, my lord. >b
a {favour}: (He puts down the cup.) Thank you. My brother can't say it, and the old man tells me about his youth. Go and get something hot, and say that I said so. Come back the next time that we lose.
b: You're kind. It costs nothing. You will go far. You'll end in here, saying it to me every evening. (He turns back to the sand table.) Shut the flap behind you. I'm told there is a draught.
-- king_wind [night]
Sit, since you're here. I don't sleep. When I do, I'm on a beach, and there isn't any wind, and a thousand ships are being very polite about it. My wife sends me word of the olives. Ten years of olives, and the roof. She has never once put in... Have you any daughters?
- No, my lord. >a
- What was her name? >b
a: No. Well, it's cold. That is the wind. I own it. I paid a good deal for it. You'd think that they might let me have it when I wanted it, and not every night.
b {morale-1}: (For a moment you think that he will kill you.) Iphigenia. Nobody has said it in this tent for nine years. You may go. Take the lamp. I would as soon not have it.
-- king_tree [won_last]
You'll have heard that it was I who broke their centre. I did break it. I was also hit in the arm, and sat under a tree for the rest, while people like you finished it. But it's put down to me. Fifty kingdoms came here behind one man. They wouldn't have come behind a tree.
- I'll say that I saw you, my lord. >a
- And the ones who are under the grass? >b
a {gift:cup}: You did see me. It is true as far as it goes. Take that cup. No, the good one. It leaks. But you'll have had it from my hand.
b {favour}: (A long breath.) Their sons will have a share. And I do know how many, if that's what you are asking me. The steward comes in at night when the rest have gone, and I have him say it twice.

== old_king | Nestor | of Pylos; on his third generation | every answer starts sixty years ago, and gets there
-- nestor_cattle
When I was your age I took fifty herds of cattle off the men of Elis in one night. Yes, yes, everyone has heard about the cattle. Do you know why I go on telling it? There were twelve of us, brothers, and I am the one who is here to.
- What happened to the others? >a
- How do you take cattle in the dark? >b
a: Heracles, one afternoon. I was away, learning to ride. (He lifts the cup that it takes another man two hands to lift.) So I've had their years as well as mine. I try to talk for all twelve. You may have noticed.
b {lore}: From behind, slowly, and smelling like a cow. Everyone goes for the bull, and then they've got one bull. It is the same with a line of men. Leave the brave one. Get round him, and make the old ones turn their heads.
-- nestor_dog [day>3]
They bring me in when they have already decided, and I say what I would have done, and they look at me as you'd look at a nice old dog. I don't mind it. One time in ten they do it. That is about the same as prayer, and I'm easier to find.
- What would you tell me? >a
- What did you tell them today? >b
a {lore}: Drink before, not after. Don't chase. And send word to your father. He will say he never had it. He'll have it under his pillow.
b {rumour}: That a wall is as strong as the most foolish thing the people inside would open it for. They went off to think about supper. Odysseus stayed where he was, with his mouth a little open.
-- nestor_son [lost_friends]
Sit by me. You needn't say it. I've a son here, Antilochus. Every time I go out in that ridiculous chariot he puts himself in front of me, and I see his back. I've seen so many backs. When you pray for a long life, nobody tells you what you'll be looking at.
- Order him to stay out of it. >a
- He does it because he loves you. >b
a: I have. I've commanded kings, and he says, "Yes, Father," and there's his back. (He drinks.) His mother does it too. "Yes, Nestor."
b {morale+1}: I know. That's what is the matter. (He pats your arm twice, as one does a horse.) So did yours. They don't do it for Helen, you know. It is for whoever is standing next to them.

== quartermaster | Phaedimus | has the tablets | counts while you talk
-- steward_issue
Name. Town. I know you, it's for the tablet. One cloak, had. One pair of sandals, had; and that's your second, and the first pair has not been returned. "Worn out" isn't a return. What is it this time? Quickly. I've eighty behind you, and one of them wants a horse.
- Bandages. >a
- Something to eat. >b
- Arrows, or anything that flies. >c
a {linen}: Three strips, boiled. Bring them back, and I'll boil them again. (He looks up.) Are they for you? Then four.
b {fed}: Barley cake, one. It isn't bread, so don't tell me what is wrong with it as bread. Make your mark. No, that is a fish. The smith does the fish.
c {arrows}: Twelve. They're ones that came over from their side. We send them back, they send them back. There's one with a blue thread that I have issued nine times.
-- steward_clay [lost_friends]
I have to take him off the tablet. It's clay. If you do it the same day you can smooth it with a thumb, and he never drew a ration. If you leave it, it dries, and then he stays. I leave it. I've two thousand men who have eaten nothing since the third year. Don't tell the king.
- Where do you keep them? >a
- What does it say for him? >b
a {morale+1}: At the back, under the good linen. Sometimes I call the roll, very low. The mice are used to it. (He gives you a clean cloth to hold, so as to have done something.)
b: "One cloak. One belt. Asked for blue, given brown." (He reads it again.) I had blue. It was underneath. I was going to surprise him with it.
-- steward_famine [famine]
You want to know how long. They all do. They come in, and talk about sandals. I have worked it four ways. It is nineteen days if we lose, and twelve if we win, because of the prisoners. If half of you were killed tomorrow, it would be forty. I have not said that to the king.
- What can be done? >a
- I can do with less. >b
a {errand:grain}: Someone could find out where the Trojans get theirs. There must be carts, at night, from Ida. I'm not a soldier. But I know what a loaded axle does to a road, and I have been to look.
b {morale-1}: Don't be noble at me, I should only have to write it down. (He pushes the cake back.) You'll eat what you are down for. If men start giving me theirs, it will never come out right.

== digger | Charops | digs; used to dig vineyards | in no hurry; the calmest man in the camp
-- digger_vines
It's the same tool. People don't like that. I dug vineyards for twenty years. You go down to the elbow, and put something in that looks dead, and firm it with your foot, and then you wait. It's only the waiting that is different here. They don't tell you how long.
- Does it trouble you? >a
- Are they deep enough? >b
a: It did. Then one night I was late with one, and I sat with him and had my supper. He was no trouble at all. I tell them what the weather's doing. You would want to know.
b {lore}: Deeper than they need. I don't care for dogs. And I lay a flat stone over the face, so that there's no earth in his eyes. I wasn't asked to. It's what you would do.
-- digger_both [day>5]
There was a truce, noon yesterday, to bring them in. I was digging at my end, and there was one of theirs digging at his, an old man with a good spade. We got closer, as you do. He had a stone that he couldn't shift. So I got down in with him, and we shifted it.
- What did you talk about? >a
- You helped a Trojan? >b
a {morale+1}: Backs. His is bad low down, and mine's up here. He said to sleep on a board. (He straightens, to show you.) He was right. I would like to let him know.
b {mercy}: I helped a hole. (He spits, politely, to one side.) There were eleven to go in it. He asked me did I mind if two of them were ours. I said, they look to be getting on.
-- digger_stone [lost_friends]
He's at the end there, by the thistle, where it's dry. I put in his cup and his belt. He had a stone in his hand, just an ordinary brown one. I took it out. And then I thought, no, he will have had a reason; and I put it back. Would you know what it was?
- It's from home. >a
- I don't know. >b
a {morale+1}: There. I thought that it might be. (He takes his cap off.) Then he has got it under his hand. That's more than I will have. Take your time. I'll go and lean on something over there.
b: Well, he did. That will have to do for the two of us. Say whatever you want to. I've heard them all, and I don't repeat any. Mostly people are sorry about some money.

== gate_guard | Pylartes | opens the Scaean Gate, and shuts it | heavy; careful with words, as with the bar
-- gate_knock
Mind your feet. Six of us to the bar, and I've had the left end since I was twenty. That's my whole war: open, shut. I have never struck anyone. But I've stood here with the bar down, and heard a man I knew knock on the other side, and known what was behind him.
- Did you open? >a
- No one could blame you. >b
a: (He takes a long time.) Once I did, and once I didn't. The time that I did, we lost nine, and they tell me about it. The other was only himself. He had a very particular knock.
b {morale+1}: No. His wife says that too. She brought me a cake. (He tries the bar with the flat of his hand, though it's down.) When you go out tomorrow, look at me, so that I'll know you. Come back early.
-- gate_dust [won_last]
I can tell by the dust. If they're running it is low and wide, and it's coming at you. This time it stood straight up, and stayed where it was, and I said, lads, get the wine out. I had the gate open before the horn went. I wanted to hear you come in singing.
- What were we singing? >a
- Did you keep us any wine? >b
a: I couldn't tell you. You'd all got different words. (He is grinning.) But it came in under the arch like something being poured. They built this gate for weddings, you know. You could hear that they had.
b {fed morale+1}: Behind the third stone, and don't shout about it. (It's thin, and sour, and has been in the shade all day.) That's from the king's own jars. I told him the hinges needed it.
-- gate_geese [famine]
They used to come in by themselves at this time of the evening. You'd just stand back. Sheep, from the Ida side, and a woman with geese, and you couldn't hear yourself. Now I open for forty men and an empty cart. I still stand back. I'm letting past a great many geese that aren't there.
- They'll come again. >a
- What do you live on? >b
a {morale+1}: The same geese? (He thinks about it quite seriously.) No. But geese. There's something in that. A gate doesn't mind how long it is.
b: Barley and talk, the same as you. I've a boy who has never tasted goose. I told him what it was like. He listened to the end, and then he asked me if there was a war in it.

== wall_guard | Polites | a son of Priam; the best eyes in the city | never looks at you; he is looking at the plain
-- wall_smoke
Stand there. What do you see? Smoke. Everyone says smoke. Look under it. Thirty fires at the south end, and there were forty in the spring; and two of the ships there have grass growing up them. You don't count the men. You count what they've stopped doing.
- And what have they stopped doing? >a
- Don't you ever tire of it? >b
a {rumour}: Singing, at that end. Going for water alone; it is six together now. And there's a fence by the furthest ships that wasn't there before. You don't put a fence round nothing.
b: I dream it. I dream that there's one ship less, and I count again, and I'm so happy; and it has only gone behind another. (He still hasn't turned round.) Your strap is loose, by the way. I can hear it.
-- wall_stone [day>4]
Two hands, lean, let go. I'm supposed to tell that to everyone who is put on the wall. What I tell them besides is, don't look after it. They all do. They look over, to see if they hit. I lost the last two like that, one to an arrow, and one to looking.
- What did he see? >a
- I'll remember. >b
a {morale-1}: The children paint faces on them. He saw it going down, with its eyebrows; and at the bottom there was somebody looking up. He drives the water-mules now. He's very good with them.
b {lore}: Good. And keep off the corner by the fig tree when it's dry, for it is loose there. I've told my father. He says that his grandfather was told.
-- wall_brother [won_last !hector]
I saw Hector come in. You're all so small from up here, like spilled beans, and I can pick him out at once. He walks as if he were carrying something for someone. At the gate he takes off his helmet, and wipes his face, and puts on the other one. I don't mean helmet.
- What is the other one? >a
- Does he know that you watch? >b
a: The one that says it was nothing. There's a stair inside the gate, nineteen steps, and he has until the top of it. I've never told him that you can see that from here.
b {morale+1}: He looks up. He can't make out anyone against the light; but he looks to where I would be, and I put my hand up. Ten years we've been doing that. Neither of us has ever mentioned it.

== old_man_wall | Ucalegon | sits on the left; has buried two kings and a great many opinions | talks like a cricket; falls asleep in the middle
-- oldman_1 [day<7]
Sit down, you're in the way of the war. That is Clytius, and that's Thymoetes, who is asleep. We used to be generals. We talk about Helen, mostly. She came along here in the spring, in white, and each of us had got ready what he was going to say to her. We none of us said it.
- What were you going to say? >a
- Is she worth it? >b
a: That she should go home. It was very well put. It had an eagle in it. And she sat down, just there, and asked Clytius about his knees. (He looks at the ships.) Nobody asks about his knees.
b {rumour}: No. Nobody is. That's what is so annoying. You look at her, and for as long as it takes to breathe in, you understand both armies. Then you breathe out, and you've still got to live here.
-- oldman_2 [day>6 day<15]
We've a game. Every morning each of us picks a man, down there, out of the whole lot of you, and if he is on his feet at sundown you don't have to carry the cushions. I had you, the other day. You gave me a very bad afternoon. What were you doing in that ditch?
- Keeping my head down. >a
- Did you win? >b
a {morale+1}: Quite right. I said so. I said, he's no fool, he is tying his sandal. You were at it so long that Thymoetes thought you had moved in. Do it again tomorrow. I've a cushion on you.
b: I always win. I pick the ones who look round. (He pokes the sleeper with his stick.) He picks the handsome ones. He has been carrying my cushion since the autumn, and he's eighty-one.
-- oldman_3 [day>14]
That was Thymoetes' place. You can sit there. It was in his sleep. He always said that he'd see the end of it, and we told him he would sleep through it. There is his elbow, in the stone. Clytius won't talk. I've no one to disagree with, and I find that I don't know what I think.
- Thymoetes was right about you. >a
- What would he say now? >b
a {morale+1}: He was not! (He has sat up.) He never was right in his life. He said that it would be over by the vintage. He said... (He wipes his eyes with the end of his beard.) Thank you. Come tomorrow, and say something else that's wrong.
b: "Are they still there?" He'd wake up and ask it. And I'd say, "No, they have all gone home," and he'd say, "Good," and be off again. (He looks at the ships for a time.) Yes. They're still there.
-- oldman_stick
I had five sons. It's no secret, they are on the wall by the widow's door, she has a nice even hand. There's one grandson. He's nine, and he comes up here with a stick to show me how he is going to do it. I say, very good, keep your elbow in. What should I say to him?
- Say that, and walk him home. >a
- Tell him what it's like. >b
a {morale+1}: And give him his supper. Yes. (He takes you by the sleeve.) You come too, some evening. There's room on the bench. There is a great deal of room on it.
b: I told the first two that. I told the third that it was glorious. They all went at about the same pace. It doesn't seem to be a thing that you do with words. I'm thinking of hiding the stick.

== cloth_seller | Mattan | of Sidon; came for a month | offers, sighs, offers again
-- cloth_month
I came for a month. It was wool, and a little purple. I told my wife to leave the washing out. I was sitting at breakfast up there, and a man said, "What a lot of sails." That was nine years ago. I have learned the language. I've learned to sell cloth to people who want only the one kind.
- Which kind? >a
- You could have got out. >b
a: Undyed; for wrapping. (He smooths a bolt of it with his hand.) I let it go for what it cost me. It turns out that there's a limit to what a merchant is. I'd always wondered.
b {rumour}: I tried it. There is a way, I'm told, by the river, if you're thin. I got as far as the reeds, with a bale on my back, and I thought, who is going to give the widow credit? So I came back. The bale was soaked. I'm selling it as a new pattern.
-- cloth_blue [day>5]
Look, don't touch. That's the last of the blue, the true one; there is no more this side of Egypt. The princess has been about it twice. And last week, if you please, I had a message from the ships. The enemy's ships! Some weaving woman, one of ours, from Lyrnessus. She wants it for a sky.
- Send it to her. >a
- Sell it to the princess. >b
a {errand:blue}: It's very bad business. (He has it wrapped already, very small.) It's three threads, a hand's breadth of sky. You would know someone who goes near the ford at night. Everyone does, and won't say so.
b: She would look well in it. And there would be a grey place, over some roofs that I've never seen, and I'd know that it was there. It is a terrible thing for a merchant, to know where things go.
-- cloth_roof [famine]
Barley, for cloth! Yesterday I had a man who wanted to give me his roof, tiles and all, for what is in that jar. I said, my friend, what will you keep the rain off with? He said, "It isn't going to be the rain." I gave him a cupful. My father would have put me out of the house.
- Your father was never here. >a
- Could you spare me any? >b
a {morale+1}: (He weighs that, as he does everything, to the last duck.) No, he never was. A thing's worth what it is worth, in that place, on that day. He taught me so himself. I thought I had lost my head for prices. I have only moved.
b {gift:figs}: I have two figs. I was keeping them to look at. Take the bigger one. (He watches you eat it with the closest attention.) Thank you. That was very nearly as good.

== fishwife | Halia | gets fish into a besieged city; don't ask how | loud; shrewd; unsentimental
-- fish_how
Fresh! Never you mind how. The king's man wants to know how. They've a whole sea, and they sit on the one beach of it looking the wrong way. My sister's boy goes out from the point in the dark, with rags on his oars. He's eleven. They stopped him once. He sold them a mullet.
- He sold fish to the Achaeans? >a
- Look after him. >b
a {rumour}: For a better price than I get here. They are hungry too. He says you could play a tune on their ribs. Now that's worth more than fish, that is, and you can have it for nothing. The next one will cost you.
b: I've told him, if you're caught, cry. He can do it to order. (She slaps a fish down.) And he comes home, and eats like a horse, and I go round behind the stall and have mine. I can't do it to order.
-- fish_rain
I had a husband. He's still about: he is on that wall, by the third door, between a groom and a baker's uncle. He used to say that I'd talk him into his grave, and then he goes and does it without me. Twenty years, and we never finished one single argument. What are you buying?
- What was the last one about? >a
- I'll take the small one. >b
a {morale+1}: Whether it was going to rain. (She has a surprising laugh. Pigeons go up.) And it did! It poured! I ran to tell him, and they had shut the gate. He'll have had it running down his neck. I like to think he knew.
b {fed}: That is a sprat. Take the other, you look like a broom. (It's cold and bright, and has rather her expression.) Half now, and half if you're alive. You'd be amazed how many come back to pay.
-- fish_eel [day>6]
He was down here this morning. The king; by himself, with a basket. He wanted an eel. I said, you've people for that. He said he has, but they bring him what he ought to have. So I gutted it, and he held the head. They'd never believe me, up at that house.
- Did you charge him? >a
- What did he talk about? >b
a: The price of two. He looked so pleased! I don't believe that anyone has cheated him for years. He went off up the hill with it dripping down his good robe, like a man coming home from a fair.
b {rumour}: Fish. The queen used to like them. And then he said, what do they say about my son? I said, which? That wasn't kind. He said, "Begin with the one they like."

== potter | Ceramus | paints what he's asked for, and something else in the corner | looks at your face as though it were round
-- potter_elbow
Turn your head. The other way. Hold that. People think that I draw warriors. I draw elbows. If you get the elbow right, they'll see the spear. You have a good line, from there to there. I'll put you on the shoulder of a jar if you like, going left, with your mouth shut. I need the practice.
- Put my name beside it. >a
- Why going left? >b
a {fame+1}: They all want that. It used to be that they wanted it to look like them. (He scratches it into the wet, and blows off the crumbs.) There. That will see us both out.
b: The ones who go left are going home. I've never told anyone. You take hold of the jar, and your thumb comes just behind him, like his wife giving him a push.
-- potter_under
Most of my trade is pieces. A grandmother's jar, and a stone has come over the wall and sat in it. I peg them together. I tell them that it will never hold water, and they say never mind, there isn't any water. They only want it back on the shelf, with the crack to the wall.
- Can a thing be made good again? >a
- What is the oldest you've had? >b
a {mended}: It can be made whole. It isn't the same, but you'd be surprised how long it goes on. Let me see that strap of yours. That's all it is: a hole, a peg, and don't look at it too hard.
b: A bit that they dug up, sinking the jars, out of the city underneath. There's a city underneath. There's another under that. (He shows you: red clay, with a thumbprint in it.) He pressed just where I do. I said good morning to him.
-- potter_gap [day>9]
That one's not for sale. I had some clay over, and I thought I'd do both lots, us and them, the same size, going for one another. When I came to the middle I had run out of black. So there is a gap. It's as wide as my thumb. They've been standing there all year, just not touching.
- Get some more black. >a
- Leave it as it is. >b
a: I have more. It's behind the door. I have had it since the spring. (He wipes his hands, one finger at a time.) You've found me out. Don't tell my wife. She thinks that it's to do with the glaze.
b {morale+1}: Yes. It's the best thing I have done, and there is nothing in it. (He turns it, so that the light goes into the gap.) When it's all broken up, and some ploughman finds that piece, I hope that he wonders.

== baker | Sito | up before everyone; her oven was her mother's | brisk; floury; keeps accounts in her head
-- baker_oven
You're up early, or else you're up late. I've stopped asking soldiers which. Hold that. It's a third barley, a third bean, and a third I'm not saying. This was my mother's oven. She used to put her arm in and count. Nine, and it was bread. Five, and it was cake. I've still no hair on this one.
- What's the third you're not saying? >a
- Let me carry the wood. >b
a: Acorns. (She waits to see your face.) They are off the god's own oak, so you may say that you eat from his hand. Three days, I boil them. Two, and you'd know all about it.
b {fed morale+1}: Your mother brought you up. (The oven opens on a red room, with loaves sitting round in it like a family.) Take the end one. It's burnt. Everyone wants the burnt one. It's the only one that tastes of anything.
-- baker_thumb
I do a loaf for each house, and I put my thumb in it for the number. Two for two, five for five. I could do our street in the dark. And then a little girl comes in and says, "It's four now, please." And I say, that's right, so it is, I'd forgotten. I have never forgotten one.
- What number are you? >a
- You could leave it at the old number. >b
a: One. (She dusts the thumb off on her apron.) I still make mine the same size as the rest. That's how I come to have some over, if you should happen to be passing.
b {morale+1}: I did, with the smith's house. I just went on with six. She sends the odd one back to me in the evening, wrapped in a cloth, and says there's been a mistake. That has been two years.
-- baker_altar [famine]
There's no more white. And here's the king's steward come to tell me that a loaf must be kept back for the goddess, daily. I said, is she eating better? He didn't like that. She's made of wood, I said. There are children in this street who look more like her every week.
- Give it to the children. >a
- What did he say? >b
a {morale+1}: I put it on the altar, and I say the words, and I turn my back for as long as it takes to say them again. The gods are so quick. There's never a crumb. (Under the table something small is trying not to breathe.)
b {rumour}: That we must trust in her. I do, I said, I only don't think that she's hungry. He ate two while he was telling me. They haven't got any up there either. I could hear him chew.

== washerwoman | Myrto | had the second trough from the end | says what she thinks; sings without noticing
-- wash_front
Give it here. It's blood; it's always blood. Cold water and salt. Never hot, or it stays. I can tell you who's doing well in this war from the washing. The captains' I get once a week, and it is wine. Yours is all down the front. It's the ones with it down the back that I don't like doing.
- Thank you for it. >a
- Does it come out? >b
a {morale+1}: (She looks at you as if you'd dropped a coin.) You're the third in nine years. They'd lovely manners as well, the other two. I am going to put a stitch in that collar, and I want to see it again.
b: Out of the shirt. (She wrings it till it squeaks.) And into the tub, and out of the tub, and down to the river; and it is all the one river. They'll do their washing in it tomorrow. It never comes clean.
-- wash_door [day>6]
If anything should happen. I don't say that it will. But if there was shouting one night, and it came from inside, don't go to the gate. Everyone will go to the gate. Go behind the cistern, where it's wet, and mind your head. And bring any children there are. Never mind whose.
- What is behind the cistern? >a
- Why do you tell me? >b
a {secret:tunnel}: A cupboard. (She folds a shirt, and folds it again.) It is a long one. It comes out in the reeds. I had it from the beggar, and he had it from the rats. I've put a lamp there, and I change the bread.
b {secret:tunnel}: Because you've blood on your front, and you said good morning. I have to go by something. You're the twelfth. I try to pick the ones who would stop to pick up somebody else's.
-- wash_song
Was I singing? It's the work that does it. It has four beats: dip, and slap, and turn, and wring. There used to be thirty of us at it, out there in the sun, and they could hear us at the gate. You couldn't be sad, you'd no breath for it. In here I've a bucket. It only goes three, and I keep coming in wrong.
- Sing it. I'll do the fourth. >a
- You'll go out there again. >b
a {morale+1}: You? (But she has begun; and you bring your hand down flat on the stone, in the gap, and she nods, and goes on. Over the street, at a window, an old woman comes in with the top part.) There. That's how it went.
b: Someone will. It's good stone. It will be some girl who never heard of us, and she will find a worn place just the right size to stand in, and not think anything of it. That'll be me.

== weaver | Damo | in the queen's workroom, with eleven girls under her | speaks with pins in her mouth
-- weaver_ribbon
Mind the edge. It's for the goddess. She has a new one every year: stars, and a border. They carry it up to her, and lay it on her knees, and ask. I was a girl when I worked on my first. I asked for a ribbon. I got it, too. That's what the matter is, I think. I used mine up on a ribbon.
- What do you ask her for now? >a
- Does she listen? >b
a: I've sewn it in the hem, where the priestess won't see, in white on white. It is only a name. If she doesn't know what I want done with it, she was never anybody's mother; and I believe that she never was.
b {blessing:athena}: She is made of wood. But last year when I was pinning it on her I stuck her by mistake, and I said, "Oh, I do beg your pardon"; and the lamp went down, and came up again. Put your hand here. Quick.
-- weaver_mistake
Whose cloak is that? I know that border. That's mine, with a mistake in it, there by your knee. I made it for a boy in the archers. No, don't tell me. They give them out again. It is good wool, and it would be wicked not to.
- You can have it back. >a
- What is the mistake? >b
a {morale+1}: And have you stand on the wall in your shirt? Come to the light. (She kneels, and takes the hem up by two fingers.) He was taller. There, now it's yours. Now I have got two of you to look out for.
b: It goes over two, under two. He came in while I was doing it, and he said something, he was always saying something, and I laughed, and went over three. I left it in. That's him, there, by your knee: what he said.
-- weaver_helen [day>4]
She comes in of a morning, and sits down, and asks for the purple, and they all stop talking. They're good girls. They have each lost someone. She goes on threading, with a back like a post. I never saw such hands. I could hate her a great deal better if she were clumsy.
- Do you hate her? >a
- What do the girls say? >b
a: On the stairs I do. I have it all ready. Then she holds up a bit of my own work, and says, "How did you turn that corner?" and she really wants to know. I haven't been asked that in this house in thirty years.
b {rumour}: That she cries at night, in Greek. That she doesn't cry. One of them called her something last week, out loud. She said, "Yes, I've often thought so. Would you pass me the white?"

== priestess | Theano | priestess of Athena, wife of Antenor | courteous; dry; unafraid
-- priestess_step
You may come as far as the step. Most of them ask to come home, and I pass it on. But I have noticed that there are as many men over there asking it as there are here, and it's the same goddess. I wonder sometimes what her mornings are like.
- I would ask her for luck. >a
- Why does she help them? >b
a {blessing:athena}: She isn't luck. She is the moment when you see what to do. Ask for that. (A touch of oil, cold, between the eyes.) It doesn't last. You will find that it doesn't need to.
b {morale-1}: There were three goddesses, and a shepherd with a prize, and he didn't choose her. He was one of ours. You wouldn't think that anyone could burn a city for that. I have trimmed her lamps for thirty years. She could.
-- priestess_robe [day>8]
We took her the best robe in the house, and laid it on her knees, and all the women held up their hands, and I asked. I don't expect her to nod. But this time I would have said that she looked away. I told the women that the light was bad.
- What does it mean? >a
- You lied to them. >b
a {omen}: That I've begun to notice where the children sleep. I count them, going home. A priestess is not meant to make arrangements. I have made one or two.
b {morale+1}: I did. It was she who taught me not to. (She trims a lamp that doesn't need it.) And I felt better than I have for a year. It may be that she looked away so that I could.
-- priestess_table [day>5]
Every year my husband stands up in the council and says that we should give Helen back, and every year they call him a traitor. Then they come home with him to supper. I have brought up another woman's son at my table with my own. One gets used to sitting down with things.
- What if it came to a vote? >a
- Would the Achaeans leave, if we did? >b
a: We have been voting for nine years. It's the young who'd have to stop dying, and the old who would have to say, "I was wrong." It's only three words. I've seen men lift a horse more easily.
b {rumour}: Some would. Two of them dined with us before it began, the red-haired one and the clever one. They were tired even then. The clever one looked at my store-jars for a long time. I thought he was admiring them.

== beggar | Aethon | a Cretan, he says | too well informed; bows too low; has a rower's hands
-- beggar_gate
Something for a poor man, captain? From Crete. My ship went down; they always do. I've held my hand out all round the world, and I will say this for Troy, it's well built. What would that gate be, now? Four fingers? My! And is it the same men who stand there the whole night, or do they change?
- They change at midnight. >a
- You ask a lot, for a beggar. >b
- Here. Take this. >c
a {careless}: Do they! Well, that is sense, a man gets tired. (He is studying his feet.) The gods keep you, captain. You've a kind heart. It's just what I'd look for in a city, if I were looking.
b: (For the length of a breath he looks straight at you, and it's like finding a knife in a loaf.) Do I? It's hunger, captain. It goes to the tongue. (And he's old again.) I'll not trouble you.
c {mercy}: (His palm is as hard as a bench, in two lines, just where an oar would go.) You are the first today. I shall remember it. I'm known for that. Which is your house? In case I am ever passing.
-- beggar_doors [day>6]
I know all the doors. You do, when you've been moved on from them. There's one where they give you bread, and one where they give you the dog; and there's one that isn't there. I showed the washing woman, and she cried, and gave me a shirt. But you're a soldier. You would have to report it.
- I would have to report it. >a
- Report what? >b
a {morale-1}: Then it isn't there. (He's already further off than you'd have expected.) A poor man gets confused. It was some other city. There is always a door, though, captain. Ask anyone who has built a wall.
b {secret:tunnel}: (He looks at you with real interest.) And they told me you were all fools in here. It's behind the cistern, and it comes out at the river. If I were you I would learn it with my eyes shut. You might not have a light. Or you might have too much.
-- beggar_dog [night]
Sit in, captain, out of the wind. I was thinking of a dog. I left him a pup; I'd had him about a week. Argus, I called him, because he saw everything. He will have forgotten me. Ten years! That's a dog's whole life. He'll have spent it looking at a gate.
- Dogs don't forget. >a
- I thought you'd been shipwrecked. >b
a {morale+1}: No? (It's dark, and you can only hear him.) Then I shall have to go back, shan't I, if only to tell him that he can stop. You're a decent man, for a Trojan. It's getting to be a nuisance.
b: That was after. (It comes so quickly that you nearly miss what was wrong with it.) A man has a number of lives, captain, and I only ever wanted the one. Good night. Sleep light.

== horse_tamer | Damasippus | broke horses for Priam's father | slow hands; talks of men as of colts
-- tamer_bucket
Everyone thinks that it's the rope. You see the young ones hanging on, being pulled through the thistles like washing. I go in with nothing. I sit down on a bucket, with my back to him, and eat an apple. He can stand it for an hour. Then he has got to know.
- Is it the same with men? >a
- What do you do when he comes? >b
a {lore}: Worse. A man comes with a spear. But he comes. If you want one to step out of his line, don't go at him. Turn your shoulder, and look as if you had seen something better.
b {horse}: Give him the apple, and don't make a speech. (He puts one in your hand. It's wrinkled, and smells of a whole autumn.) That's the last but two. Third stall. Walk as if you'd come about something else.
-- tamer_honey [famine]
They want me to choose: so many a week, for the pot. I said, send someone else. Then I thought, he wouldn't know how. So I take them round the back, one at a time, and I've a bit of honeycomb, and I stand on the side that he's used to. He never knows a thing. I can't smell honey any more.
- Somebody has to do it. >a
- Which is next? >b
a {morale-1}: That's a thing that people say. It has no handle on it. (He rubs the nearest nose hard with his knuckles, just where it itches.) The city of fine horses, they used to call us. That was me.
b: Nobody, today. I told them that I'd lost count. (He isn't smiling.) I'm an old man, and there are a lot of them, and they will keep moving about. I can lose count for a week, I think. Hold his head.
-- tamer_hector [day>3 !hector]
I put Hector up, the first time he was ever on anything. He was three. He had hold of the ears. The others all laugh; he looked down at me, very grave, and said, "Is it heavy for him?" He's the only one who ever asked me that. They have all been sitting on him ever since.
- He carries it well. >a
- He could put it down. >b
a {morale+1}: The good ones do, and you have to watch them for it. That kind never goes lame. They only go quiet. (He clicks his tongue, and the horse picks up its foot for him.) See that he eats. You're near him, and I'm not.
b: Where? It isn't the strap that holds him. It's that the cart would run away downhill with everyone in it. I saw him look behind him once, as a horse does. Then he leaned into it again.

== ally_lycian | Atymnius | came with Sarpedon, a month on foot | proud; homesick; polite about the food
-- lycian_cups
You would like to know why we are here, and you're too polite to ask. My wife wasn't taken. No Achaean ever drove off a cow of mine. But he stood up at a dinner, and said that if people always give you the best seat and the full cup, then one day it has to be paid for. And we all looked at our cups.
- You owe us nothing. >a
- I'm glad you came. >b
a: That's what my wife said. She had her arms folded. (He turns a ring round.) I told her I'd be back for the grapes. I didn't say which year. I thought that was rather neat, at the time.
b {morale+1}: So are we, on the days when we're not sorry. (He makes you a small, formal bow, and spoils it by scratching.) If you are ever in Xanthus, say my name at the gate. They'll feed you until you ask them to stop.
-- lycian_mothers [lost_friends]
With us you are your mother's son. I can tell you mine for eleven mothers back. Here they put the father. So when one of ours goes on the widow's wall, she has to ask me; and I give her the mother, and she looked at me, the first time, and wrote it, and said, "That's the right way round."
- What was your friend's name? >a
- She is right. >b
a {morale+1}: Tlepo, child of Arina. You needn't try to remember it. (You say it.) Well, you've got it quite wrong. But she would have known that you meant him.
b: Of course she's right. A father says, "My son is at the war." It's a thing to say. The mother knows what he weighed.
-- lycian_rain [day>7 !sarpedon]
He's the son of Zeus. I don't mean it as you'd say that a man is lucky. He simply is, and you get used to it. But I've seen him look up, in the middle of a fight, just quickly, like a boy in a race who wants to see if his father has come. And then go on.
- And has he? >a
- What if he falls? >b
a: There was rain once, out of a clear sky, two or three drops, and warm. He looked at his hand, and closed it. I told no one. They would want to know what it meant. I think that it only meant that.
b {oath}: Then we carry him home. We've sworn it. It's a month, and uphill, and there are eleven of us who could do it. (He looks you over as one does a mule.) We could use a twelfth.

== ally_thracian | Hippocoon | cousin of Rhesus; tattooed to the wrists | sleeps badly; drinks his wine unmixed, and apologises
-- thracian_grass [day<12]
White, they were, and they ran like wind over standing corn. My cousin brought them. We came late, and camped at the far end, and he said, "Never mind a watch, we fight tomorrow." I woke because it was quiet. You know that horses never are. There was only grass, with the shape of them in it.
- Who was it? >a
- It was not your fault. >b
a {rumour}: Two men. I've worked it out from the feet. One killed, and the other untied. That one had pulled our dead aside first, so that the horses shouldn't shy at them. I think of him more. I would like to meet the careful one.
b: No. I was asleep. That's what I tell people, "I was asleep," and you'd be surprised how it sounds, the oftener you say it. (He holds out the cup.) It isn't mixed. I'm sorry. I used to have a joke for that.
-- thracian_skin
You're looking at my arms. Everyone does; there's no need to be shy. The deer was my first. The snake's a river, where I was nearly drowned. With us, if a man has nothing on his skin, it is as if he had told you nothing. You all look so blank! I have to ask people who they are.
- What's that one, on the wrist? >a
- Give me one. >b
a: That is only a line. It's for my cousin. I've the rest of him still to do, and I can't think what he'd want. He liked horses, and being looked at. I have left room, up to the elbow.
b {marked blessing:ares}: Truly? Sit. (He has the needle and the soot out already, and for once his hands are steady.) It will hurt. It ought to, a little; that's how you know that you were there. Hold on to the post, and tell me something true.
-- thracian_wind [night]
That's the north wind. He's one of ours. He lives in a cave, not a day from my mother's house. Snow and dogs: I always know that smell. Your people all swear and pull up their collars, and I come out here in my shirt. It's as though they'd opened the door at home, and forgotten to call me in.
- What would they be doing now? >a
- Come in, you'll freeze. >b
a {morale+1}: Now? My uncle is lying about a bear. Everybody has got a dog on his feet, and the cup's going round, and before you drink you must say something good of someone. (He thinks. He lifts it to you.) You asked.
b {fed}: In a moment. (He breathes in as much of it as there is.) There. That will do me. Is there soup? I'll tell you about the wolf. It's very long, and the wolf gets away.

== piper | Hyagnis | a Phrygian; plays them out, and plays them home | speaks in short breaths
-- piper_breath
Two pipes and one breath. You keep your cheeks full, and breathe in while you're still going out. I play them to the gate at a walk. Too quick, and they get there tired. Too slow, and they begin to think. For four hundred paces I've the whole army on the end of my breath.
- And coming home? >a
- What if you stopped? >b
a: I look for the first of them, and take the time from his feet. I never go faster than that one. Sometimes it's hardly a tune. It is just so that there's something to walk on.
b {morale-1}: I did once. I had a cough. They all stopped, four hundred of them, with the left foot out. You could hear the swallows. I thought, if I don't begin again... (He wets the reed.) The captain looked at me. So I began.
-- piper_wedding [won_last]
They wanted something cheerful. I know six for marching, and three for the dead. I used to know forty for weddings. I stood there with the pipes up, and there was nothing in them. Then my fingers did it. I had to look the other way. Some old woman got up; and then they were all up.
- Teach me one. >a
- Play it again tonight. >b
a {morale+1}: Clap, and leave out the third. No; leave it out. (You leave it out.) That is all dancing is. There's a hole in it, and everyone falls in together. You've not been to many weddings. You will go to some.
b: It's like a cat, it won't come if it's called. But there is a girl in the street of the bakers who's marrying an archer, on the roof, without any wine. I am going to sit there, and look the other way.
-- piper_down [lost_friends]
There's one that goes down at the end, and doesn't come up. You've heard me play it. They ask for it by the name of the last man it was played for, so it has always got a new name. They've asked me for your friend's. I said that I know it. I have known it since I was nine.
- Play it now. >a
- Not yet. >b
a {morale+1}: (It is short. It goes down like a man going down to a cellar with a lamp, and stays there. After a time you notice that he has stopped.) It's his now, until the next one. I'll try to make it last.
b: No. It keeps. (He puts first one pipe and then the other in the bag, and draws the string.) You come to me. I'll know what you want. No one has ever had to say.

== widow | Melite | scratches the names | plain; has stopped crying, and gets on with it
-- widow_1 [day<7]
It was only mine to begin with: there, by the door. I can't write. The potter showed me. I learned it for the one word. And then she came from across the way, and could I do hers? I said, I only know how to do Eucles. So I went and learned another. I've most of the letters now. There is one that I haven't needed.
- Which one? >a
- Would you do one for me? >b
a: It looks like a fork. The potter says there are hardly any names with it. (She tries the nail on her thumb.) I'm in no hurry. I would as soon stay ignorant.
b {name_cut}: Say it slowly. (She says it after you three times, so that it can get used to her.) I'll put him at the turn, where there's sun in the evening. Did he like company? Then he can go by the twins.
-- widow_2 [day>6 day<15]
The king's man came. It was spoiling the plaster, he said. He had a boy with him, and a bucket of white. I stood there with my nail, and I thought, now we'll see what I do. But the boy had started to read it. He got to there, and put down the bucket, and he said, "That's my brother. You've spelled him wrong."
- What did the king's man do? >a
- Had you? >b
a {rumour}: He took off his cap, and then he didn't know where to put it. He read the whole of it, both sides. It was dark when he had done. He said that he would tell them the plaster was sound.
b: One letter. I let the boy put it right. He leaned so hard that it went through to the stone. You can feel it. That's the deepest on the whole wall, and it's the one that I got wrong.
-- widow_3 [day>14]
A man came last night with his hood up, and wanted a name done. I told him to say it slowly. It was one of theirs. He had killed him, he said; and the man had told him his name, dying, and now he was the only one who'd got it, and he couldn't sleep. What would you have done?
- Sent him away. >a
- Cut the name. >b
a: I had my hand on the door. Then I thought, that's some woman's Eucles. (She lowers the lamp. It's near the ground, and very neat.) I put him in with ours. He isn't doing them any harm.
b {mercy morale+1}: Yes. (She breathes out.) I've told no one else. It's down there, behind the grass. And then I went to bed, and I slept, and I hadn't noticed until then that I hadn't been. It had that letter in it. The fork.
-- widow_lamp
Hold the lamp. Not so near, you'll smoke him. You put the nail in straight, and you turn it; if you scratch, it comes away. They all want me to be quick. But it's the only thing we will ever do for him that's slow. How old was he? I don't put it down. I just like to know how deep.
- Nineteen. >a
- Older than me. >b
a: Then we'll go right in. (She does. The white dust runs down, and she doesn't blow it away.) There. Some child will come along here, trailing a finger, all down the wall, and it will drop into that. That's what I think about.
b {morale+1}: And looked after you, did he? They do. (She moves over.) Then you do the last letter. Go on. They're never straight, the first one. He would know it anywhere.

== king_priam | Priam | king of Troy, father of fifty | courteous to everyone, like a host whose house is on fire
-- priam_geese [!hero]
Forgive me. I know your father's face, and I cannot find the name that goes with it. I used to know every man in the city, and now they go past so quickly. No, don't tell me, it's good for me. There were geese in it. He laughed like a gate.
- That was my uncle, my lord. >a
- That is him exactly. >b
a {favour}: So it was! And your father was the quiet one who stood behind him, and paid. You see, it is all in there. It's only that they have piled so much on top of it. Go carefully tomorrow. I've only just got you back.
b {morale+1}: I am so glad. (He holds your hand a little longer than a king would.) One likes to get a face right. Give him my... Ah. No. It was at the ditch. Yes. I was on the tower. I believe I saw it.
-- priam_guest [!paris]
They would like me to hate her. I have tried, in the evenings, for the sake of the others. She came in at that door with my foolish boy, and she was shaking; and I thought, she is somebody's daughter, and it's a long way. A guest is a guest. It's the whole of what we are.
- It has cost you your sons. >a
- You did right, my lord. >b
a: Yes. (Nothing moves in his face.) I go through it at night, as one tries the doors. If I'd shut mine, I should have them all; and they'd be the sons of a man who shuts it. I don't say that that's an answer.
b {morale+1}: I was very likely wrong. But I should do it again, and it's restful to know that about oneself. Will you have some of this? It's eel. I bought it myself. I believe that I was cheated!
-- priam_doors [night !hero]
You can't sleep either. Come along, I am doing the rounds. Fifty rooms, all down this side, and the lamps lit; my wife used to say that it was like keeping an inn. One listens at a door for breathing, you know, when they're small. And then one goes on listening. Stone is very quiet.
- How many are left, my lord? >a
- Let me carry the lamp. >b
a: Nine. (He hasn't had to think.) I was going to say, nine at home tonight. As if the rest were out somewhere. Do mind the step, it's worn just there. They would all run.
b {favour morale+1}: Would you? One's arm gets tired. (You go the length of the passage at his pace. At each door he lifts his hand, and doesn't knock.) Thank you. That was very good company. You walk just like somebody.

== helen | Helen | of Sparta; of Troy; she answers to either | precise; mocks herself; notices everything
-- helen_window [!paris]
You may stare. Everyone has to get it over with, and I find that it's best near a window. There. It's usually the nose that surprises them. When I was nine a priest told me that I would be the death of a great many men. He meant it kindly. One ought to be so careful, with children.
- You're not what I thought. >a
- Do you blame yourself? >b
a {morale+1}: No. I am smaller, and I've got a cold. (She blows her nose, with great distinction.) I'm so pleased. They always have me finished before they come in. Tell me, what is it like out? Not the war. Out.
b: Every morning, while I do my hair. There's a goddess in it, and a boy with a nice voice. But I knew where the door was, and I had my sandals in my hand. I should like that remembered. They will say I was carried.
-- helen_brothers [day>3]
I go up to the tower, and the old men make room, and I do the names for them. That one's Ajax. That's Idomeneus; he used to stay with us; he is a great eater. I look for my two brothers every time. There's nobody rides like them. They haven't come. I expect that they are ashamed of me.
- Perhaps they stayed at home. >a
- I could ask a prisoner. >b
a: They never stayed at home in their lives. (She is looking west, and a little upward.) People go quiet when I speak of it. I've noticed, of course. I don't ask. I am keeping it for when I'm old.
b {errand:brothers}: Castor, and Polydeuces, with the broken nose. They'll be together. (She stops.) No, don't ask. If you should happen to hear something, come and tell me that it's raining. I shall know.
-- helen_red [day>6 !paris !menelaus]
I saw Menelaus from the wall. He has got stout. I used to find him standing in a room with his hands out, like that, trying to think what he'd come in for. And there he was in the middle of a battle, just the same. I laughed. And then I had to sit down on the stairs.
- Would you go back? >a
- And Paris? >b
a: I've not been asked that. They ask if I'd be taken. (She winds the wool round and round two fingers.) I had a daughter. She was nine. I would go back to see how tall she is, from the other side of the road.
b: Paris is lying down. He has been very brave, and he's got a scratch. No, I'm not being fair. He makes me laugh. It's what he's for. It is a pity that it should have come so dear.

== andromache | Andromache | of Thebe under Placus; Hector's wife | direct; has added it all up already
-- andromache_tooth [!hector]
Is he with you? No, you'd have said. Come in out of the wind, and don't wake the boy. You're one of the ones who stand next to my husband. I wanted to see what you looked like. I can tell from his feet on the stair how many of you there are left. Sit. You'll eat something.
- He talks about you both. >a
- What shall I tell him? >b
a {fed}: What does he say? He'll have said that there's a tooth. (She is cutting the bread against her chest.) There is. On the left, and none of us has slept for it. That's what I should like to be at war with. Teeth.
b {oath}: That by the fig tree the wall is low, and they've tried it three times. He could stand there and be just as brave, forty paces from his own door. I've told him. You tell him. Say that you thought of it.
-- andromache_shoes [day>4 !hector]
My father had seven sons and a town, with a wood behind it. It was one man who did it, in one day. I could show you him from the wall. He burned my father in his armour, very properly, and I'm told there are elms there now. So I have done this once. I know what you do first.
- What do you do first? >a
- It won't happen here. >b
a {lore}: You find your shoes. Nobody tells you. I walked two days behind a cart, on stones. There's a pair by every door in this house now, and a small pair in a basket, somewhere else. He keeps growing out of them. I keep changing them.
b {morale+1}: You're a good boy. (She says it just as she would to the one in the cradle.) Then stand near my husband, and see that it doesn't. Take that with you. There's an egg in it.
-- andromache_water [!hector]
I've the water on. He'll want it hot, though he never says so. I put it on at noon, and I let it go off, and I put it on again. The girls think that I'm mad. But if there's a bath hot, then he is somebody who is coming home to it. You wouldn't do it for a man who... You see. It makes sense.
- He'll be here before it boils. >a
- Let me bring you some wood. >b
a: He won't. He stops on the stair. There's a stone by the turn that he sits on, to put his face right. He thinks that I don't know. I give him until I've counted forty, and then I drop something.
b {morale+1}: The big pieces go at the back. (You kneel, and build it up; and for a while she only stands there, holding the jug.) That's nice. That's how he does it. He does it badly, too.
-- andromache_hector [hector]
You've blood in your hair. Don't touch him with those. Wash. (She doesn't turn round until you have done it.) He stood up today. By himself, by the chest, for as long as it takes to say so. And then he sat down, and looked round to see who had done that to him.
- Did he cry? >a
- Come up on the wall with me. >b
a {morale+1}: He laughed. He thinks it's a thing the floor does. (She has your hand, and is getting something out of it with a pin.) Stay in tonight. I am not asking. I'm saying it, so that it has been said.
b: To look at them? I look at them all day. (But she puts on a shawl, and lifts the boy; and he takes hold of your beard with his whole weight, like a man going up a rope.) There. He does that for both of us.

== cassandra | Cassandra | daughter of Priam; tells the truth | calm; courteous; funny; without hope
-- cassandra_dog
You're going to ask me if you will live, and I'll tell you, and you'll think, poor thing. Everyone is so kind. He gave me the truth, you see, and then he spat in my mouth, so that nobody should believe it. You will see a brown dog tomorrow. That's how I always start. It never helps.
- I believe you. >a
- What colour was the dog? >b
a: No, you don't. But you said it nicely. (She puts a finger on your sleeve, where there's a loose thread.) That is where it goes in. It isn't deep. You'll think, how strange, she said so; and then you'll think that I must have guessed.
b {morale+1}: Brown. (Then she hears what you have done, and laughs, and it quite changes her.) Oh, nobody does that. They only want to argue. Tell me something. Tell me something that isn't true at all. I would like a turn.
-- cassandra_carpentry [day>9]
I dreamed about carpentry. Shavings; a lovely smell. A big gentle man was making a stair, on the inside of something, and singing. I told my father. He said, "A ship?" I told the council, and one of the old men gave me a honey cake. Do you know what a horse has inside it?
- Hay. >a
- Tell me. >b
a: That is what they said. (She's breaking up the honey cake for the birds, and putting the crumbs in a line.) Hay. Yes. Thirty or so pieces of hay with their knees up, trying not to cough.
b {rumour}: Men. (She waits. You feel the word come in at your ear, and find that all the seats are taken.) There, it's gone. What did I say? You see? You thought it was something about the weather.
-- cassandra_hills [night]
Oh, it's you. I have just been talking to you. You were much older; you had a stick, and a girl with you who wouldn't hold your hand. You were telling her how you came out by the river, in the wet, with a stranger's child on your back. You had some of it wrong.
- Then I live. >a
- Who was the child? >b
a {morale+1}: You needn't listen to me. Nobody does. (But she straightens your collar, as one does for a child who's setting out.) It was raining there. I was so pleased to see you that I forgot to ask what had become of me.
b {secret:tunnel}: I don't know. She had her thumb in her mouth. You'd picked her up because she was there. (She listens.) It's a low door, behind the cistern. You'll forget that I said so. But your feet won't.

== armourer | Chalcon | in the lower city; half his customers are dents | grumbles tenderly at bronze
-- armourer_string
Hold still, let me look at you. What's this, string? Who does up a breastplate with string? And stand a bit side-on. It's made like a bell, do you see, so that things slide off it. If you face them square you are only a door, and they're all knocking.
- Can you mend it? >a
- Where is it thinnest? >b
a {mended}: I knock it out from behind. It's the same with people. (Tap, tap, with his tongue between his teeth.) It'll always remember where it was. But it will stop arguing with your ribs.
b {lore}: Under the arm, and the throat, and the backs of the legs. The same as his. So don't look at his eyes. Look at his straps. When a strap moves, there's going to be a hole.
-- armourer_leaf [day>4]
I put a mark inside each one, a leaf, on the left, where it would be warm. I've made eleven hundred, and I have had four hundred back. I put my hand in, and I feel for the leaf, and I say, ah, it's you, and what was the matter? And I put my finger through, and I say, oh. I see.
- You do good work. >a
- It wasn't the bronze that failed. >b
a: I did good work on the seven hundred that I've never seen again. They could be hanging on a nail somewhere. (He's threading a new strap, by feel.) They could be at the bottom of the river. I say, a nail.
b {morale+1}: No. That was a big man with an axe, and there isn't a leaf for that. (He looks at the dent almost fondly.) Put it on. Arm up. Bend. Are you in there? Good. Stay in there.
-- armourer_plough [won_last !hector]
Hector was in last night. He puts it down on the bench, and he says, "There's a bit of a knock." You could keep an egg in it! And he sits on my anvil and eats an onion, and asks about my knee, and I look at the thing, and I think, I have made a shirt for a man to be hit in.
- What does he ask you for? >a
- What would you sooner make him? >b
a {whetted}: Lighter. They all want it lighter, so as to run. He wants it so that the boy can lift the helmet. (While he's talking he has taken your blade, and done something to it, and given it back.) There.
b: A plough. I've done a drawing. There is a curve to it here, for stones; there's nothing like it. It's on that shelf, behind the greaves. He saw it. He never said anything, but he ran his thumb down it to the end.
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
