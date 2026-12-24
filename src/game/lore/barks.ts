// What is shouted, muttered and begged for on a battlefield. Lines are parted by |; ' and " become the proper marks.
import type { Side } from '../deeds.ts';
import type { Rng } from '../../core/math.ts';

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

/** What each of them says when half his blood is on the ground and he stops being careful. */
export const TURNS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(`
achilles | Good. Somebody has been practising. | I was told about this day. I don't think you're it.
patroclus | He'd have had you by now. I'm slower. | Not in his armour. I won't fall in his armour.
ajax | That's my blood. I'll want that back. | Now I'm awake.
odysseus | You're better than I'd heard. That's a pity. | I have a wife, and a dog. Excuse me.
diomedes | Is that it? I've cut a god worse than that. | More. Come on. More.
menelaus | Ten years I've waited for one of you to stand still. | I'm not clever. I just don't stop.
agamemnon | You'd raise your hand to me? To me? | Every man on that beach is watching this.
hector | My son is watching, somewhere up there. | Then we'll both be late home.
paris | Not the face. | All right. All right! You've made your point.
aeneas | I've an old man to carry. I can't lie down here. | Something always gets me up again. I've stopped asking what.
sarpedon | They'll plant my name with vines on it. Not yet. | My men are looking. So, then.
penthesilea | Now you've made me quick. | I came a long way for this. Do it properly.
memnon | The dawn's my mother. She'll see how I did. | It's a long walk home from here. I'd better win.`.trim().split('\n').map((l) => { const [id, ...q] = l.replaceAll("'", '’').split('|').map((x) => x.trim()); return [id, q]; }));
