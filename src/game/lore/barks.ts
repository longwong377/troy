// What is shouted, muttered and begged for on a battlefield. Lines are parted by |; ' and " become the proper marks.
import type { Side } from '../deeds.ts';
import type { Rng } from '../../core/math.ts';
import type { Role } from '../../world/things.ts';
import { type Cond, holds, readCond, type Talk, type TalkState } from './talk.ts';

const say = (s: string) => s.split('|').map((x) => x.trim().replace(/'/g, '’').replace(/^"/, '“').replace(/"$/, '”'));
export interface Barks { both: string[]; achaean: string[]; trojan: string[] }
const B = (both: string, achaean: string, trojan: string): Barks => ({ both: say(both), achaean: say(achaean), trojan: say(trojan) });

export const BARKS = {
  advance: B(`Forward. Keep together.|With me. Walk. Don't run.|Shields up, and walk.|Not so fast. Dress the line.|Left foot. Left.|Step, and step.|Keep your shoulder to mine.|Nobody stops to look.|On. That ground's ours.`,
    `To the wall, sons of Achaeans!|Argos! Forward!|There's supper behind that gate.`, `Out, for Ilion!|Push them into the sea!|For the city. Forward.`),
  brace: B(`Brace! Brace!|Here they come. Feet!|Set your feet!|Lean in. Lean.|Let them come to us.|Butts down, points up!|Shoulder in the bowl!|Breathe out when it hits.|Wait for it. Wait.`,
    `Stand, Danaans! Stand!|The ships are behind us. Stand.|Think of the beach. Hold.`, `Stand, Troy! Stand!|The wall's watching. Hold.|Your street's behind you. Stand.`),
  shield_wall: B(`Close up! Rim to rim!|Lock shields!|Cover your left!|No daylight. Close it.|Fill that gap!|Somebody step up. You.|Tighter. Like a door.|Overlap, you shepherds!|Heads down, rims up.`,
    `Make it a wall, Achaeans.|Tower shields to the front!|Stand like ships on a beach.`, `We know about walls. Make one.|Horse-tamers, close up!|Close up. They can see us from home.`),
  arrows: B(`Arrows! Heads down!|Up shields! Up!|Here comes the rain.|Don't look up!|Get under! Under!|Count three, then move.|Listen. That's bowstrings.|Cover your throat!|It's the running ones they aim at.`,
    `That's Paris. Mind your heels.|Lycians! Shields high!|From the wall! Shields!`, `Cretans! Get under!|Teucer's out. Heads down.|Salamis bows! Cover!`),
  flank: B(`On the left! Left!|They're round us!|Behind! Look behind!|Turn the end! Turn it!|Our right side's open!|Face about, back ranks!|Watch that hollow!|Someone's in the reeds.|Where did those come from?`,
    `Chariots, from the ford!|Thracians on the right!|They've come out by the other gate!`, `Myrmidons, on the left!|They've come round by the tomb!|Achaeans, behind the fig tree!`),
  fear: B(`I can't feel my hands.|There are too many.|I want to go home.|Is that my blood?|Don't leave me here.|I can't see anything.|Mother. Oh, mother.|My legs won't.|What was that? What was it?`,
    `We'll never see the ships.|Ten years. Not today. Please.|Nobody said it would be like this.`, `They'll have the gate.|Who's with the children?|I can see my house.`),
  rout: B(`Run! Run!|It's lost. Go. Go!|Drop it and run!|Let go of me!|They're through! They're through!|Don't stop. Don't look.|Wait! Wait for me!|Throw the shield away!|Get off! I can't carry you!`,
    `Back to the ships!|To the ditch! The ditch!|The bridge! Make for the bridge!`, `The gate! Make for the gate!|Inside! Get inside!|Don't shut it! Don't shut it!`),
  rally: B(`Turn round! They're tired too!|To me! To me!|Here. This is far enough.|Who's left? Stand by me.|Pick that up. Stand.|Once more. Come on.|They've stopped. Look! Turn!|Are you hurt? No? Then turn.|Make a line. Any line.`,
    `Will you swim to Argos? Turn!|Ajax is still standing! Turn!|There's only sea that way.`, `Your mother's on that wall. Turn!|Hector's there! To Hector!|There's nowhere behind us. Turn!`),
  taunt: B(`Is that all of you?|Did your mother pack that shield?|Come closer. I'm hard of hearing.|You hold it like a broom.|I've had worse from geese.|Who dressed you?|Tell the ferryman I sent you.|Mind the grass. You'll be under it.|Were you looking for someone?`,
    `Knock, knock, Trojan.|Come out from behind your wall!|We've drunk your wine. It's thin.`, `It's a long way to come to die.|How are the beans?|Your wife has stopped asking.`),
  see_hero: B(`Look who it is.|Don't look at him.|Nobody told me he was out.|Get out of his way.|He's looking at us.|He's only a man, they say.|Spread out. Not me. You.|I know that crest.|Let someone famous see to it.`,
    `Hector! It's Hector!|The tall plume. That's the one.|He's got room round him. Look.`, `Achilles. It's Achilles.|It's Ajax. Bring a ladder.|That's him from the river.`),
  hero_falls: B(`He's down! He's down!|It can't be him.|Somebody's killed him. Somebody did.|Get to him! Get him out!|Did you see? Did you see that?|He bleeds. Look. He bleeds.|Who's going to tell them?|Cover him up. Cover him.|If he can die, then.`,
    `Tell the king. No. You.|There goes half the army.|Get him to the ships!`, `The city's heard. Listen.|Keep them off him! Troy!|Don't let his father see.`),
  victory: B(`They're going! Look at them go!|Is it over? Is that it?|We did it. We did something.|Sit down before you fall down.|I'm alive. Feel. I'm alive.|Let them run. Let them.|Has anyone any water?|Don't cheer yet. All right. Cheer.|Count. Who's here? Count.`,
    `That's for nine winters!|Tell the cook. Double.|Nearly home. Nearly.`, `They'll hear that on the wall!|Open the gate! Open it wide!|Go home. Kiss somebody.`),
  comrade_dies: B(`No. No, no. Get up.|He was just talking to me.|Leave him. Leave him. Step.|Shut his eyes, somebody.|He owed me a cloak.|That one was for me.|Say his name. Quick.|Don't tread on him!|Take his shield. Take it.`,
    `He never saw the sea again.|His brother's with the ships.|Nine years, and now?`, `His mother bakes our bread.|I'll tell his wife. I'll go.|He lived in our street.`),
  parley: B(`Hold! They've a green branch.|Points down. Talk.|Nobody throws. Nobody.|Say it from there.|We only want our dead.|Till the sun's behind the oak.|Let the heralds through.|You talk. I'll count.|Who speaks for you?`,
    `The king will hear it.|Is it about the woman?|Come as far as the stone.`, `The old man offers terms.|Leave your spears at the tomb.|Say it so the wall hears.`),
  champion: B(`One of yours, one of ours.|Make a ring. Back. Back!|Who'll go? Who'll go out?|Don't look at me.|Send your best. We've time.|No one helps. No one throws.|Sit down, both armies!|Let it be settled here.|He's out there by himself.`,
    `Draw lots. Use my helmet.|Not the boy. Let it not be the boy.|Come out, horse-tamer!`, `Come out, bronze-shirt!|Which of you isn't tired?|He's asking for one of us.`),
  spare_me: B(`Don't. Please. Don't.|I've got a boy.|My father will pay. Bronze. Gold.|I'll stay down. I'll stay down.|Take it. Take all of it.|You don't have to.|Wait. Let me tell you my name.|I never wanted to come.|I'm only the cook.`,
    `There's a farm. It's yours.|I've half a ship. Have it.|My mother's in Argos. Please.`, `I live just there. Look.|I've only just married.|My children can see us.`),
  thanks: B(`I won't forget that.|You could have. You didn't.|I'll tell them. At home.|What's your name? I'll say it.|I'm going. I'm gone.|May someone do it for you.|I owe you a life.|Why? No. Never mind. Thank you.|I thought that was me finished.`,
    `There'll be wine for you, somewhere.|I'll pour for you at sea.|If you're ever in Argos.`, `My mother will light a lamp.|If you're ever at our door.|I'll look the other way, too.`),
  night_watch: B(`Who's there? Say the word.|Only an owl. I think.|Something moved. No. Yes.|Keep your feet moving.|Don't let me sleep.|There's a light. There. Gone.|All quiet. I don't like it.|Your turn. It's cold. Enjoy it.|What was that? Oh. It's you.`,
    `Their fires are nearer tonight.|Listen. They're singing up there.|Same stars as at home.`, `Count the ships. Still there.|The river's loud tonight.|Keep the lamp off the wall.`),
  morning: B(`Up. It's light. Up.|Somebody's had my sandal.|Is there anything hot?|Same again, then.|What did you dream? Don't say.|Look at that sky.|Tighten that. No, that one.|Eat. You'll want it later.|Who's missing? Oh.`,
    `Another fine day in Asia.|The wind's gone round. Smell it.|Ten years, and still beans.`, `Still here. So are they.|We used to have a cock that crew.|Kiss them, and come on.`),
  by_day: B(`Who's moved my stool?|It'll rain. My knee says so.|I had it in my hand just now.|Mind, that's hot.|One of these days I'll sit down.|Not that rope. The good rope.|If I'm asked, I went that way.|Flies. They're the only ones winning.|Hold this. No, don't ask. Hold it.`,
    `That sail will never see wind again.|Sand in the bread. Sand in everything.|Somebody owes me a cup of oil.|Nestor's started. Pass by, quickly.|Is that my spear you're leaning on?`, `Shake that out of the other window!|Careful on the step. It's been washed.|Two for one, and they're nearly fresh.|He'd argue with a well, that man.|Who let the goose out?`),
  coward: B(`Your shield's on the wrong side.|The war's that way.|Are you lost, or only leaving?|Mind you don't trip on it.|You've a clean spear. Why?|I'll tell your father you were quick.|Run, then. Have my cloak too.|Look, he's guarding the baggage.|Your shadow's braver. It's in front.`,
    `The ships aren't going anywhere.|Swim for it, rabbit.|Paris has more stomach.`, `The gate's shut, hero.|Is there room behind that loom?|Your sister would have held it.`),
  over_body: B(`Get him back! Get him back!|Pull! Take the feet!|They shan't have him!|Let go of him!|Stand over him. Both sides.|Not the armour. Him. Him!|Mind his head.|Get under his arm, somebody.|He isn't yours!`,
    `Home to the ships with him!|He'll burn on our beach.|Not to the dogs. Not him.`, `His mother's waiting. Pull!|Inside with him! Inside!|He goes home through the gate.`),
  ships_burning: B(`Look at that. Look at it.|It's in the pitch!|Mind the mast!|The sail's gone up!|I can feel it from here.|Listen to it.`,
    `Fire! Fire on the ships!|Buckets! Helmets! Anything!|Push her off! Push her off!|That's our way home!|Wet the next one! Wet her!|Not the ships. Oh, not the ships.|Get that torch off him!`,
    `Burn them! Burn them all!|More fire! Pass it up!|Nobody's going home in that!|Nine years! Can they see it?|Another! There are a thousand more.|Let them swim!|Up the side! Give me your hand!`),
  gate_breaks: B(`It's going! The bar's going!|Again! Again!|Listen to that wood.|Stand clear of the hinge!|There's light through it!|It's down! It's down!`,
    `Once more! Heave!|We're in! We're in!|Mind the stones!|After nine years! In! In!|Keep together in the street!|Find the stair to the tower!|Heave, you oxen!`,
    `Wedge it! Carts! Anything!|Backs to it! Everyone!|Get the children up the hill!|Ring it! Ring the bell!|They're in the lower street!|Hold the arch! Only the arch!|Not the gate. Please. Hold.`),
} as const satisfies Record<string, Barks>;
export type BarkKind = keyof typeof BARKS;
/** Everything that side may shout then. */
export const barksFor = (kind: BarkKind, side: Side): readonly string[] => [...BARKS[kind].both, ...BARKS[kind][side]];
/** One of them, and not the one just heard. */
export function bark(kind: BarkKind, side: Side, rng: Rng, last?: string): string { const l = barksFor(kind, side); let s = rng.pick(l); for (let i = 0; i < 4 && s === last; i++) s = rng.pick(l); return s; }

/** Before two men fight alone. `from` is the side of the one who speaks first, where it matters. */
export interface Challenge { say: string; answer: string; from?: Side }
export const CHALLENGES: readonly Challenge[] = `
I've killed nineteen today, and I have not had breakfast. / Then you're tired, and you're hungry. Thank you for telling me.
Go home. I have nothing against you. / Nor I you. You happen to be standing in front of it.
Tell me your father's name, so that I can send word. / He's dead. You'll see him first. Say that I'm well.
I dreamed of you. You were lying down. / I dreamed of you as well. You were talking.
That is good bronze. I'll try not to mark it. / The last one said that. That's his mark, there.
Are you afraid? / Yes. It makes me quick.
Look round. There's nobody behind you. / I sent them off. I wanted you to know that it was only me.
They will make a song about this. / Then hold your tongue, and let them have it tidy.
You may have the first throw. / You may have the last word. Take your time over it.
You're very young. / You're very old. We had both better hurry.
>That's my wife, up on the wall. She'll see it. / Mine is nine years off. You're standing on the road to her.
<I've come a long way to meet you. / I came down the street.
Your people say that you're the best of them. / They're being kind. The best of us is still asleep.
Put it down, and I'll see that you're fed. / I've smelled your cooking. No.
What do you want done with you, after? / A tree, if there is one. And you?
You killed a friend of mine at the ford. / I may have. I was looking at my feet. I'm sorry for it. Come on.
The gods have weighed it already. / Then they won't mind if I lean on the scale.
I can see your hand shaking. / It has somewhere to be.
>We have been fighting on your grave all day. / I paced it out this morning. It's more your length.
Say when. / When you like. I'm here until dark.
<It's a fine wall. A pity about whoever is left outside it. / I was thinking the same of your ships.
Let's not hurt one another more than we need to. / No. Let us be good at it.
If it's me, there's a ring on this hand. It goes to my sister. / I'll see to it. Mine's a knife. It goes to whoever asks for me.
I'd heard that you were taller. / I was, in the first year.
Nobody has stood where you are and gone home. / Somebody has to be the first. I've the whole afternoon.
Drop it, and run. I'll look the other way. / People have been looking the other way for nine years. Look here.
`.trim().split('\n').map((l) => { const from = l[0] === '>' ? 'trojan' : l[0] === '<' ? 'achaean' : undefined, [a, b] = say((from ? l.slice(1) : l).replace(' / ', '|')); return { say: a, answer: b, ...(from ? { from: from as Side } : {}) }; });
/** A challenge that a man of that side could make. */
export const challenge = (from: Side, rng: Rng): Challenge => rng.pick(CHALLENGES.filter((c) => !c.from || c.from === from));

/** What each of them says as he stands back and changes how he fights: the first time, and the second. */
export const TURNS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(`
achilles | Good. Somebody has been practising. | I was told about this day. I don't think you're it.
patroclus | He'd have had you by now. Look at me, then. I'm only Patroclus. | Not in his armour. I won't fall in his armour.
ajax | That's my blood. I'll want that back. | Now I'm awake. Somebody mind my shield.
odysseus | You're better than I'd heard. That's a pity. | I have a wife, and a dog. Excuse me.
diomedes | Is that it? I've cut a god worse than that. | More. Come on. More.
menelaus | Ten years I've waited for one of you to stand still. | I'm not clever. I just don't stop.
agamemnon | You'd raise your hand to me? To me? | Every man on that beach is watching this.
hector | My son is watching, somewhere up there. | He never liked this helmet. There. Now we'll both be late home.
paris | Not the face. | All right. All right! You've made your point.
aeneas | I've an old man to carry. I can't lie down here. | Something always gets me up again. I've stopped asking what.
sarpedon | They'll plant my name with vines on it. Not yet. | My men are looking. So, then.
penthesilea | Now you've made me quick. | I came a long way for this. Do it properly.
memnon | The dawn's my mother. She'll see how I did. | It's a long walk home from here. I'd better win.`.trim().split('\n').map((l) => { const [id, ...q] = l.replaceAll("'", '’').split('|').map((x) => x.trim()); return [id, q]; }));

// ---------------------------------------------------------------- when nobody is fighting: what is said over the player's shoulder, and to his face
/** A scrap of talk between two or three people, overheard. `if` is what must be so for them to say it. */
export interface Scrap { if: Cond[]; say: string[] }
const scraps = (s: string): Scrap[] => s.trim().split('\n').map((l) => { const m = /^(?:\[([^\]]+)\] )?(.*)$/.exec(l.trim())!; return { if: m[1] ? m[1].split(' ').map(readCond) : [], say: say(m[2].replaceAll(' / ', '|')) }; });
/** [when] one / the other / the first again */
export const OVERHEARD: readonly Scrap[] = scraps(`
[achaean] What did you do, before? / Bees. / And did they sting? / Not once they knew me. I think of that, here.
[achaean] My boy will be ten. He was a lump under her belt when I left. / What's he called? / I don't know. I told her to choose.
[achaean] There's a crab in your boot. / I know. We have an understanding.
[achaean] That's my bowl. / It has my teeth in the rim. / Then it's ours, I suppose. Pass it.
[achaean] Which was your ship? / That one. The one with a fig growing out of her. / You could moor a goat to that. / I have.
[achaean] He's written his name on every plank of her. / Who has? / Everybody. That's how you know they're frightened.
[achaean] If the wind's fair it's eleven days home. / And if it isn't? / Ask me in eleven days.
[achaean] Do you still count the days? / I used knots. I ran out of rope in the fourth year.
[achaean] What does she look like, this Helen? / Far off. / That's all? / That's all anyone's got.
[achaean] I had land by the river. / Had? / My brother's been minding it for nine years. So, had.
[achaean] They say that the king's changed the plan. / What was the plan? / I liked it better when we didn't know.
[achaean] Your turn for water. / I went at noon. / That was yesterday. / It was a long way.
[achaean] What's in this? / Barley. / And the thing looking at me? / More barley. Shut your eyes.
[achaean] Lend me your cloak. / What happened to yours? / I lent it to a man. / And him? / He's still wearing it. We put stones on top.
[achaean] Can you swim? / No. Can you? / No. / We came by sea, you and I. We must have been mad.
[achaean] I dreamed of my own door. / Was it open? / I couldn't find which side I was on.
[achaean night] Is that a star, or a fire? / If it moves, it's a star. If it sings, it's Trojans.
[achaean night] Can't you sleep? / It's too quiet. I keep listening for who isn't snoring.
[achaean early] You were talking in your sleep. / What did I say? / You were buying a cow. You got a good price.
[achaean early] Whose turn is it to wake him? / He hits. / That's why I asked.
[achaean won_last] Did you see them go? / I saw their heels. Good sandals, some of them. / I know. I'm wearing one.
[achaean won_last] They'll sing tonight. / Let them. I'd sing, but I've a cut lip. / Hum, then. You've earned a hum.
[achaean !won_last] We went back over ground I'd paid for. / What did you pay? / My cousin.
[achaean !won_last] Don't sit there. That's Leucus's place. / Leucus is dead. / I know. Sit here, by me.
[achaean lost_friends] Count again. / I've counted. / Count again anyway. Go slower.
[achaean lost_friends] There's too much bread. / There can't be. / They bake for the number we were.
[achaean kills>4] See that one, walking? He was at the front of it. / Him? He's shorter than I'd heard. / They all are, afterwards.
[achaean kills>12] Don't stare. / What does he do with his hands, when he's not at it? / The same as you. He drops things.
[achaean spared>0] He let one go, you know. Out there. / What for? / I asked. He didn't seem to follow the question.
[achaean hero] Stand up straight. / Why? / Because I'd like to tell my grandson that I was standing.
[achaean achilles] There goes the best of us. / He looks tired. / Don't say so. If he's tired, what are we?
[achaean odysseus] Whatever he asks you, say no. / And if he only asks how I am? / Then say that you'll think about it.
[achaean ajax] Move. He's coming through. / There's plenty of room. / There was.
[achaean agamemnon] Look busy. / I am busy. / Then look busier. He counts it.
[achaean diomedes] He put a spear in a goddess. / What did she say? / What anybody says. Then she went home to her father.
[achaean patroclus] That's the one who does the bandages. / A lord, doing bandages? / He asked my name, and he used it the next day.
[achaean famine] Is that a rat? / It was. It's supper now. Mind the tail. / I've had worse at weddings.
[trojan] They've put the price of onions up. / It's the war. / It's Mydon. He'd have done it in peace.
[trojan] What does your husband say? / He says hold the gate. I say hold the baby. We take turns.
[trojan] Who taught you to carry that? / Nobody. / I can see. Put it on your hip, girl, not on your heart.
[trojan] Was it always this loud, before? / Before, it was sheep.
[trojan] My daughter's asked me what the sea is like. / It's just there. / She's seen it. She wants to know what it's like with your feet in it.
[trojan] He's gone and got married. / In the middle of this? / He said he'd rather be in the middle of it with her.
[trojan] That's a good pot. / It's a cracked pot. / That's how you know it's lived here.
[trojan] They're using my door for the barricade. / And what have you got? / A curtain, and very polite neighbours.
[trojan] I had cousins in every town along that coast. / And now? / Now I have a large house.
[trojan] Another of Priam's boys went by. / Which? / I've stopped asking. I bow to anything with a clean hem.
[trojan] Have you been to see the queen's weaving? / I took her the thread. / And what's it of? / Us. We come out better than you'd think.
[trojan] The well's low. / It's always low in summer. / It's not summer that's drinking it. We're four to a bed on this street.
[trojan] My mother won't leave the house. / Is she afraid? / She's cooking. She says that they can wait.
[trojan] You've salted this twice. / I was thinking of something else. / Of what? / Of whether I'd salted it.
[trojan] He asked me if I'd wait for him. / And will you? / Where does he think I'm going?
[trojan] I'm teaching the little one to count. / How far? / Ships. She does very well until dinner.
[trojan night] Bring the lamp in. / It's only the one. / They've had nine years to learn which window is ours.
[trojan night] There's somebody on the stair. / It's my father. He walks the house. He's counting the doors.
[trojan early] Is it warm, that bread? / It's bread. Don't ask it for favours.
[trojan early] You're up. / The cart woke me. / The dead cart? / The bread cart. They've the same wheel. I wish they'd mend it.
[trojan won_last] They got as far as the river! / And came back? / Most of them came back. Don't shout. She's at her window.
[trojan won_last] We could go down to the troughs, one day soon. / With the washing? / With anything. I only want to stand there.
[trojan !won_last] They shut the gate early. / Was everybody in? / They shut it early, I said.
[trojan !won_last] My uncle's gone up on the wall with a roasting spit. / He's seventy! / The spit's older. They'll do each other good.
[trojan lost_friends] I set out five cups. / There are three of you. / I know how many there are. My hand doesn't, yet.
[trojan lost_friends] What do I say to her? / Take the child off her for an hour. You needn't say anything.
[trojan kills>4] That's one who was outside today. / How can you tell? / By the way he's looking at the bread.
[trojan kills>12] Is it true, what they say he's done? / Half. / Which half? / I didn't like to ask. I gave him an apple.
[trojan spared>0] He held his hand, that one. He had a boy down, and he held his hand. / His mother must be proud. / Somebody's is.
[trojan hero] Don't point. / I'm not pointing. I'm showing the baby. / The baby's asleep. / She'll be sorry when I tell her.
[trojan hector] Get the child up on your shoulder. Quickly. / He's seen Hector. / I know he has. I want Hector to see him.
[trojan paris] Oh, look. It's our reason. / Hush. He'll hear. / He's heard. He's fixing his hair about it.
[trojan aeneas] How's his father? / Heavy, they say. / You'd carry yours. / I would. I'd complain the whole way.
[trojan sarpedon] That's the Lycian. / He didn't have to come. / No. That's why I've left the door open.
[trojan penthesilea] Is that a woman, under all that? / It is. / And do they let her? / I don't think that she's asked.
[trojan famine] What did you pay for that? / My earrings. / For one fish? / It's a very serious fish.
[omen] Did you see the bird? / I saw a bird. / On the left, or on the right? / I was facing the other way by then. I was running.
You're limping. / It's my old leg. / Which is that? / Whichever I stood on last.
Did you hear what the singer's done with us? / Are we in it? / We're among the many others. / That's not bad. My father was only dust.
What would you eat, if you could have anything? / Say nothing. Say nothing. / A pear. / Oh, that was cruel.
The seer says it ends this year. / He said that last year. / He was right about last year ending.
Who won, in the end, about the goat? / The goat.
`);
/** What the children call out, to one another and to anyone who is taller. */
export const CHILDREN = say(`You're dead! You have to lie down!|I'm Hector. You were Hector yesterday.|Last one to the well's an Achaean!|Is that a real sword? Is it heavy? Can I?|He's got a scar! Show us! He's got one!|I can hold my breath for a whole street.|My father's bigger than you. He is. Ask him.|Wait for me! I've only one sandal!|You can't kill me, I'm in the temple!|If you see my mother, we weren't here.|We're looking for the goose. It isn't our goose.|Do they have children, in the ships?`);
/** Said to the player as he goes by, by somebody who knows what he has done. */
export const REMARKS: readonly Scrap[] = scraps(`
[kills>4] That's him. Go on, say something to him. No, you.
[kills>4 !hero] You've a name now. I heard it from someone I'd never met.
[kills>12] Sit down a moment. You look like a man carrying a door.
[kills>12] I've kept a place for you, by the wall. Nobody will be behind you.
[kills>24] The children have a game with you in it. They argue about who has to be you.
[kills<1] You're new. Drink before you're thirsty. That's all I know.
[kills<1] Clean straps. Don't worry. It passes.
[spared>0] You're the one who let him up. I've been wanting to look at you.
[spared>1] More than one, they tell me. That makes it a habit. Keep it.
[won_last achaean] I saw you come in, singing. You've no voice at all. It was lovely.
[won_last trojan] They rang for you today. Did you hear, out there?
[!won_last achaean] You came back. That's the part I'd tell them at home.
[!won_last trojan] Nobody blames you. Eat something. Nobody blames you.
[lost_friends] I'm sorry about your friends. I won't say more. I'm only sorry.
[lost_friends] He owed me a drink, your friend. I'll pour it out for him tonight.
[hero achaean] My lord. It's nothing, my lord. I only wanted to have said it.
[hero trojan] The gods keep you. And if they're busy, wear the helmet.
[hector] Tell your wife that her boy waved to me. I waved back. I've told everyone.
[achilles] We burned one for you, last night. A small one. It was all the goat we had.
[odysseus] I'm not buying anything, my lord, and I've never heard of it.
[ajax] Six of us had our dinner in the shade of that shield. I never thanked you.
[paris] Prince. My sister says to say good morning. I say to keep walking.
[menelaus] She's well, they say. I thought that you'd want somebody to tell you.
[aeneas] I knew your father when he could still dance. Ask him about the wine jar.
[night achaean] Go round by the ships, if you can't sleep. The boards creak like a house.
[night trojan] You'll want to be off the street. No? Then walk with me as far as the corner.
[early] You've straw in your hair. Leave it. It suits the times.
[achaean] Does this look mended to you? Be kind.
[achaean] If you're going by the cook, you never saw me.
[achaean] Good legs, those. Bring them back with you.
[trojan] There's blood on your sleeve. Give it here. I've spit, and a cloth.
[trojan] My son's about your height. If you see him, tell him you're about his height.
[trojan] Take an onion. Go on. I can't sell it, it looks like my husband.
`);
/** From somebody who has told you all that he had to tell. */
const AGAIN = scraps(`
[kills>4] (A nod, and a longer look than last time.) You again. Good. Every time that I see you, that's one more that I was wrong about.
[kills>12] They talk about you when you've gone past. I thought that you should know. It's mostly numbers.
[kills>24] I don't ask any more how it went. I look at your eyes. You could sleep more. That's all I'll say.
[spared>0] Somebody was asking after you. He wouldn't give a name. He said only that he was alive, and that you'd know why.
[won_last] You're walking differently since the last one. Lighter. Don't be ashamed of it. It won't last, so have it now.
[!won_last] I heard. Everybody heard. (A hand on your arm, and off again.) There's nothing clever to say about it, so I've not looked for anything.
[lost_friends] There were more of you, the last time you came by. I noticed. I didn't want you to think that nobody had.
[hero] You'll have had speeches enough today. I've nothing to ask you for. You might find that a rest.
[night] It's late to be going round talking to people. Or it's the right time. Stay a little, if you like. I shan't say anything.
[early] You're about early. So am I. It's the only hour that I get to keep.
[achaean] Nothing new since you were here. The wind's the same, and so is the soup. (A shrug.) I find that I don't mind it.
[achaean] I've told you all of mine. Go and see something, and come and tell me yours.
[trojan] Still standing, the both of us, and the house as well. I count that every evening, like money.
[trojan] You've had all my news. Go round by the market. If they've none, they'll make you some.
(The work goes on.) I can talk and do this, or I can listen and do this. Today it's listening that I'm better at.
You needn't have a reason to stop. Most people think that they do.
Come by tomorrow. I say that to everybody. I'd like one of you, some time, to notice that I mean it.
`);
/** What fits, now. The nearer it touches him, the likelier it is to be said; what was said before waits until all the rest has been. */
const told = new Set<Scrap>();
export function overhear(l: readonly Scrap[], s: TalkState, rng: Rng): Scrap | null {
  const fit = l.filter((q) => q.if.every((c) => (c.flag !== 'won_last' || s.won_last !== undefined) && holds(c, s))); if (!fit.length) return null; let fresh = fit.filter((q) => !told.has(q)); if (!fresh.length) { for (const q of fit) told.delete(q); fresh = fit; }
  const q = rng.weighted(fresh.map((q) => [q, 1 + 2 * q.if.filter((c) => c.flag !== 'side' && c.op !== 'not').length + (q.if.some((c) => c.flag === 'won_last') ? 2 : 0)] as const)); told.add(q); return q;
}
/** A word from a person whose stories you have had. */
export function again(role: Role, s: TalkState, rng: Rng): Talk { const q = overhear(AGAIN, s, rng)!; return { id: `${role}_again`, role, if: [], nodes: { start: { lines: q.say.flatMap((l) => l.split(/\s*(\([^)]*\))\s*/).filter(Boolean)), replies: [], tags: [] } } }; }
