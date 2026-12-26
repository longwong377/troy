// What is shouted, muttered and begged for on a battlefield. Lines are parted by |; ' and " become the proper marks.
import type { Side } from '../deeds.ts';
import type { Rng } from '../../core/math.ts';
import type { Role } from '../../world/things.ts';
import { type Cond, holds, readCond, type Talk, type TalkState } from './talk.ts';

const say = (s: string) => s.split('|').map((x) => x.trim().replace(/'/g, '’').replace(/^"/, '“').replace(/"$/, '”'));
export interface Barks { both: string[]; achaean: string[]; trojan: string[] }
const B = (both: string, achaean: string, trojan: string): Barks => ({ both: say(both), achaean: say(achaean), trojan: say(trojan) });

export const BARKS = {
  advance: B(`Forward! Keep together!|With me! Move up!|Shields up! Keep moving!|Hold the line straight!|Stay close! Stay close!|Don't fall behind!|Keep pace! Don't break up!|Push on! Don't stop!|Take that ground!`,
    `To the walls, Greeks!|Forward! For Argos!|Drive them back to their gate!`, `Forward, for Troy!|Push them into the sea!|Drive them back to their ships!`),
  brace: B(`Brace! Brace!|Here they come!|Set your feet!|Hold steady!|Let them come to us!|Spears up! Points forward!|Get ready!|Don't back away!|Wait for it! Wait!`,
    `Hold, Greeks! Hold!|The ships are behind us! Hold!|Don't let them reach the ships!`, `Hold, Trojans! Hold!|The city's behind us! Hold!|They don't reach the gate!`),
  shield_wall: B(`Close up! Close up!|Lock shields!|Cover the man beside you!|Close that gap!|Fill the line!|You! Step up! Fill in!|Tighter! Get closer!|Shields together! Now!|Heads down! Shields up!`,
    `Greeks! Form a wall!|Big shields to the front!|Shield wall! Protect the ships!`, `Trojans! Form a wall!|Close ranks! They're not getting through!|Shield wall! Protect the gate!`),
  arrows: B(`Arrows! Get down!|Shields up! Up!|Archers! Take cover!|Keep your head down!|Get under your shield!|Don't stand in the open!|More arrows! Look out!|Cover yourselves!|He's hit! Keep your shields up!`,
    `Paris is shooting! Take cover!|Trojan archers! Shields up!|They're shooting from the wall!`, `Greek archers! Take cover!|It's Teucer! Heads down!|They're shooting from the ships!`),
  flank: B(`On the left! The left!|They're behind us!|Look behind you!|They're getting round us!|Our flank's open!|Back ranks, turn round!|We're surrounded!|They're on both sides!|Watch the flank!`,
    `Trojan chariots on the flank!|Trojans on the right!|They're between us and the ships!`, `Myrmidons on the left!|Greeks behind us!|They're between us and the gate!`),
  fear: B(`There are too many of them!|We're going to die here!|I can't do this!|I'm bleeding! Help me!|Don't leave me here!|I can't see! I can't see!|Oh gods, help me!|I can't move my legs!|They're everywhere!`,
    `We'll never get home!|We'll never reach the ships!|They're going to kill us all!`, `They'll get into the city!|We can't hold them!|My family's in there!`),
  rout: B(`Run! Run!|It's lost! Go!|Drop it and run!|Let me go!|They're through! They're through!|Don't stop! Keep running!|Wait! Wait for me!|Get out of my way!|Fall back! Fall back!`,
    `Back to the ships!|Get back over the ditch!|The bridge! Get to the bridge!`, `Back to the gate!|Get inside the walls!|Don't shut the gate! Wait!`),
  rally: B(`Turn and fight!|To me! To me!|Stop running! Stand here!|Who's still with me?|Pick up your spear! Stand!|We can still win this!|They've stopped! Turn round!|On your feet! Fight!|Form a line! Here!`,
    `Turn! Protect the ships!|Ajax is still fighting! Turn!|If the ships burn, we all die!`, `Turn! Protect the city!|Hector's still fighting! To Hector!|Your families are behind you! Turn!`),
  taunt: B(`Is that all you've got?|Come on! Fight me!|You're dead! You hear me?|I'll kill you all!|Come closer, coward!|You should've stayed at home!|Who wants to die next?|Look at them! They're scared!|You can't hide behind that shield!`,
    `Come out and fight, Trojan!|Your walls won't save you!|We'll burn your city!`, `You'll never see home again!|You'll die on this beach!|We'll burn your ships!`),
  see_hero: B(`Look! Look who it is!|Don't let him get close!|Stay away from him!|He's coming this way!|Get back! Get back from him!|Shields up! It's him!|Don't fight him alone!|He'll kill us all!|All of us together! Now!`,
    `It's Hector! Hector's here!|Hector's coming! Hold the line!|Somebody get Ajax!`, `It's Achilles! Fall back!|It's Ajax! Look out!|Somebody get Hector!`),
  hero_falls: B(`He's down! He's down!|He can't be dead!|They've killed him!|Get to him! Get him out!|Did you see that? He's dead!|Protect his body!|Don't let them take him!|What do we do now?|He's dead! He's dead!`,
    `Tell the king! He's dead!|Get him back to the ships!|Greeks! Stand over him!`, `Get him back to the city!|Trojans! Protect him!|Somebody tell King Priam!`),
  victory: B(`They're running! Look at them run!|We've won! We've won!|Is it over?|We did it!|I'm alive! I'm still alive!|Let them go! It's over!|Water! Has anyone got water?|We beat them! We beat them!|See to the wounded!`,
    `They're running for the walls!|We're one step nearer home!|That's for all our dead!`, `They're running for their ships!|The city's safe! Open the gate!|Troy! Troy! Troy!`),
  comrade_dies: B(`No! No! Get up!|He's dead! Oh gods, he's dead!|Leave him! Keep fighting!|They've killed my friend!|Help him! Somebody help him!|He was right beside me!|You'll pay for that!|Man down! Close the gap!|Don't die! Look at me!`,
    `Somebody help me carry him!|He only wanted to go home!|Ten years, and he dies here!`, `He has a family in there!|I'll have to tell his wife!|He was my neighbour!`),
  parley: B(`Stop! They want to talk!|Lower your spears!|Nobody throw anything!|Lower your bows! It's a truce!|Let us collect our dead!|Let the heralds through!|Say what you came to say!|Stay where you are! Talk!|Who speaks for you?`,
    `King Agamemnon will hear you!|Give Helen back, and we'll leave!|No closer! Talk from there!`, `King Priam sends his terms!|Leave your weapons there!|Go home, and nobody else dies!`),
  champion: B(`One man from each side!|Make room! Get back!|Who'll fight him?|Send out your best man!|Nobody interferes!|Everybody stand back!|Let the two of them settle it!|He's challenging us!|Somebody has to face him!`,
    `Come out and fight, Trojan!|Which Greek will face him?|Send us Hector!`, `Come out and fight, Greek!|Which Trojan will face him?|Send us Ajax!`),
  spare_me: B(`Please! Don't kill me!|I have a son!|My father will pay for me!|I give up! I give up!|Take my armour! Take everything!|You don't have to do this!|Wait! Please, wait!|I don't want to die!|I've dropped my sword! Look!`,
    `I just want to go home!|My family will pay you in gold!|I never wanted this war!`, `My family's in the city! Please!|I've only just got married!|My children can see us!`),
  thanks: B(`Thank you! Thank you!|You let me live. I won't forget it.|I won't fight you again.|Tell me your name.|I'm going! I'm going!|I owe you my life.|Gods protect you.|You could have killed me.|I thought I was dead.`,
    `My family will hear about this.|I'll get to see my home.|I'll tell the others what you did.`, `My children will hear your name.|I'll get to see my wife.|I'll tell them in the city.`),
  night_watch: B(`Who's there? Give the password!|Stop! Who are you?|Did you hear that?|Something's moving out there.|Stay awake. They could come tonight.|I saw a light. Over there.|It's quiet. Too quiet.|Wake me if you hear anything.|It's only you. Pass.`,
    `Their fires are closer tonight.|They could attack the ships tonight.|Keep watch on the ditch.`, `Their campfires are still burning.|If they come, ring the bell.|Keep watch on the gate.`),
  morning: B(`Get up! It's morning!|Get your armour on!|Eat something. There won't be time later.|Everybody up! Form up outside!|Check your straps. Check them again.|How many are still missing?|Did you sleep? Neither did I.|Get ready. They'll be coming.|Bring the wounded some water.`,
    `Ten years, and we're still here.|The king wants every man today.|Get those ships guarded!`, `They're still out there. Get ready.|Say goodbye to your family. Quickly.|Hector wants every man at the gate.`),
  by_day: B(`Has anybody heard any news?|Make way! Wounded man coming through!|We need more spears.|I'm on watch again tonight.|How many did we lose today?|There's less food every week.|That shield won't last another fight.|Get some rest while you can.|Do you think this will ever end?`,
    `I haven't seen my family in years.|If the ships rot, we're stuck here.|The king says one more push.`, `Stay away from the walls!|Have you seen my husband? Is he back?|The gate's shut. Nobody's going out.`),
  coward: B(`Where are you going? Get back here!|Coward! Come back!|You left them to die!|Stand and fight!|You ran! We all saw you!|Pick up your spear and turn round!|Your friends are dying back there!|Get back in line!|Run, and I'll kill you myself!`,
    `The ships won't save you! Turn!|You'd leave us here, would you?|Tell the king that you ran!`, `The gate's shut! Turn and fight!|You'd let them into the city?|Tell Hector that you ran!`),
  over_body: B(`Get him back! Get him back!|Pull him out! Take his feet!|Don't let them take him!|Let go of him!|Stand over him! Don't move!|They want his armour! Stop them!|Help me lift him!|We're not leaving him here!|Keep them off his body!`,
    `Get him back to the ships!|Greeks! To the body!|They won't throw him to the dogs!`, `Get him back to the gate!|Trojans! To the body!|He's going home to his family!`),
  ships_burning: B(`The ship's on fire!|It's spreading! It's spreading!|Look out! The mast's coming down!|The sail's caught!|Get back from the fire!|There are men on board!`,
    `Fire! Fire on the ships!|Water! Get water!|Push her into the sea!|That's our only way home!|Save the next one! Quickly!|They're burning our ships!|Kill the men with torches!`,
    `Burn them! Burn them all!|More torches! Bring more torches!|They'll never go home now!|The next ship! Burn the next one!|Don't let them put it out!|This ends today!|Climb up! Get on board!`),
  gate_breaks: B(`The bar's breaking!|Again! Again!|The gate's cracking!|Stand clear of the gate!|It won't hold much longer!|It's down! The gate's down!`,
    `Once more! Push!|We're in! We're in!|Watch out for stones!|Ten years! Get in there!|Stay together in the streets!|Take the tower!|Harder! Hit it harder!`,
    `Block it! Use anything!|Everyone push! Hold it shut!|Get the children up the hill!|Ring the bell! Ring the bell!|They're in the city!|Hold the gateway! Don't let them through!|Hold it! Please, hold it!`),
} as const satisfies Record<string, Barks>;
export type BarkKind = keyof typeof BARKS;
/** Everything that side may shout then. */
export const barksFor = (kind: BarkKind, side: Side): readonly string[] => [...BARKS[kind].both, ...BARKS[kind][side]];
/** One of them, and not the one just heard. */
export function bark(kind: BarkKind, side: Side, rng: Rng, last?: string): string { const l = barksFor(kind, side); let s = rng.pick(l); for (let i = 0; i < 4 && s === last; i++) s = rng.pick(l); return s; }

/** Before two men fight alone. `from` is the side of the one who speaks first, where it matters. */
export interface Challenge { say: string; answer: string; from?: Side }
export const CHALLENGES: readonly Challenge[] = `
I've killed better men than you today. / Then you're tired. Good.
Go home. I don't want to kill you. / I can't. You're standing between me and home.
What's your name? Your family should know who killed you. / Keep it. You're the one who's going to die.
Are you afraid? / Yes. It won't stop me.
Nobody's coming to help you. / I don't need them.
They'll sing about this. / They'll sing about the one who lives.
You can still walk away. / So can you.
You're too young to die here. / Then don't make me kill you.
>My wife is watching from that wall. / Then she'll see you lose.
>You came here to burn my home. / I came here to end this war.
>You'll never leave this beach. / You'll never see that gate again.
<Give Helen back, and nobody else has to die. / You didn't sail here for Helen. You came for our gold.
<I've waited ten years for this. / You've wasted ten years.
<Your walls can't help you out here. / I came out here to face you. I don't need them.
They say you're the best they have. / Come and find out.
Put down your sword, and I'll let you live. / Would you, in my place?
You killed my friend. / And you killed mine.
The gods are with me. / We'll see.
Your hand's shaking. / Come closer and see how steady it is.
It ends here. / For one of us.
I'll send your body home. / I'll do the same for you.
I've been looking for you. / You've found me.
No one has ever beaten me. / You've never fought me.
Run now, and I'll let you go. / I'm done with running.
You should have stayed behind your shield wall. / I'm not hiding from you.
`.trim().split('\n').map((l) => { const from = l[0] === '>' ? 'trojan' : l[0] === '<' ? 'achaean' : undefined, [a, b] = say((from ? l.slice(1) : l).replace(' / ', '|')); return { say: a, answer: b, ...(from ? { from: from as Side } : {}) }; });
/** A challenge that a man of that side could make. */
export const challenge = (from: Side, rng: Rng): Challenge => rng.pick(CHALLENGES.filter((c) => !c.from || c.from === from));

/** What each of them says as he stands back and changes how he fights: the first time, and the second. */
export const TURNS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(`
achilles | You're better than I thought. I'll stop holding back. | They told me I'd die at Troy. It won't be by your hand.
patroclus | You think I'm only his friend. I've fought as long as he has. | I won't fall in his armour. I won't do that to him.
ajax | You've drawn blood. Not many do. | Enough. Now I'll finish this.
odysseus | Good. But I know how you fight now. | I have a wife and a son waiting. I'm not dying here.
diomedes | Is that all? I've wounded gods. | Come on! Don't stop now!
menelaus | I've lost ten years to this war. I won't lose to you. | You'll have to kill me. I won't stop.
agamemnon | You'd strike a king? You'll die for that. | I gave up my own daughter for this war. I won't lose it to you!
hector | My family is behind that gate. You won't get past me. | If I fall, Troy falls. I'm not going to fall!
paris | You've hurt me. I'll make you sorry for it. | They all think I'm a coward. I'll show them. I'll show you!
aeneas | My father and my son need me alive. I won't die here. | You'll have to do better than that. I've survived worse.
sarpedon | A good blow. Here's mine. | My men are watching. I won't let them see me fall.
penthesilea | Good. Now I'll stop being careful. | I came here to die in battle. But I'll take you with me!
memnon | I marched for months to fight here. You won't stop me now. | My mother is a goddess. She's watching. I won't fail in front of her!
`.trim().split('\n').map((l) => { const [id, ...q] = l.replaceAll("'", '’').split('|').map((x) => x.trim()); return [id, q]; }));

// ---------------------------------------------------------------- when nobody is fighting: what is said over the player's shoulder, and to his face
/** A scrap of talk between two or three people, overheard. `if` is what must be so for them to say it. */
export interface Scrap { if: Cond[]; say: string[] }
const scraps = (s: string): Scrap[] => s.trim().split('\n').map((l) => { const m = /^(?:\[([^\]]+)\] )?(.*)$/.exec(l.trim())!; return { if: m[1] ? m[1].split(' ').map(readCond) : [], say: say(m[2].replaceAll(' / ', '|')) }; });
/** [when] one / the other / the first again */
export const OVERHEARD: readonly Scrap[] = scraps(`
[achaean] What did you do before the war? / I was a farmer. / Do you still have the farm? / I don't know. Nobody's written in years.
[achaean] My son was born after I left. He'll be ten now. / What's his name? / I don't know.
[achaean] Which is your ship? / That one. / The hull's rotten. / I know. I look at it every day.
[achaean] How long is the voyage home? / Eleven days, with a good wind. / Is that all? / That's all. Ten years, and it's eleven days away.
[achaean] Have you ever seen Helen? / Once, on the wall. Too far away to see her face. / And we're dying for her.
[achaean] My brother is looking after my land. / After ten years, it's his land.
[achaean] They say the king has a new plan. / Will it work? / The last three didn't.
[achaean] Is that your cloak? / It was my friend's. He was killed at the ford. / I'm sorry.
[achaean] Do you think we'll ever go home? / Some of us.
[achaean] There's less in the pot every day. / The hunters won't go out. The Trojans are watching the woods.
[achaean night] Are those fires theirs? / Yes. / There are more than last night.
[achaean night] Can't you sleep? / I keep seeing his face. The one I killed this morning.
[achaean early] You were shouting in your sleep. / What did I say? / Your wife's name.
[achaean early] Are we fighting today? / We fight every day. Get your armour on.
[achaean won_last] They ran. Did you see them run? / They'll be back. / Let me have tonight, will you?
[achaean won_last] If we win like that again, we could be at the gate. / We've said that before.
[achaean !won_last] We lost all that ground. / Men died to take it. / I know. My cousin was one of them.
[achaean !won_last] Don't sit there. That's Leucus' place. / Leucus is dead. / I know. Sit here, by me.
[achaean lost_friends] How many came back? / I counted twice. Not enough.
[achaean lost_friends] They're cooking for the whole company. / Half the company's dead. / Nobody's told the cooks.
[achaean kills>4] That's the one who was at the front today. / I saw him. I'm glad he's with us.
[achaean kills>12] Don't stare at him. / How many has he killed? / More than anyone else in this camp, this week.
[achaean spared>0] He let one of them live, you know. / Why? / Ask him. I think I'd have done the same.
[achaean hero] Stand up. It's one of the captains. / Does he know our names? / No. Stand up anyway.
[achaean achilles] That's Achilles. / Will he fight for us? / If he does, we'll win. If he doesn't, we'll die.
[achaean odysseus] Odysseus got us out of that ambush. / They say he never wanted to come here. / Who did?
[achaean ajax] That's Ajax. He held the line by himself yesterday. / I know. I was behind him.
[achaean agamemnon] Get up. It's the king. / He's the reason we're here. / Keep your voice down.
[achaean diomedes] They say Diomedes wounded a god. / I believe it. I've seen him fight.
[achaean patroclus] Patroclus bandaged my arm himself. / A lord did that? / He asked my name. He remembered it, too.
[achaean famine] When did you last eat? / Yesterday. / Here. Have half of mine.
[trojan] The price of bread has gone up again. / There's hardly any grain left. / What will we do in winter?
[trojan] Is your husband still on the wall? / Every night. He's asleep on his feet. / So is mine.
[trojan] My daughter has never been outside the gate. / Not once? / She was born the year they came.
[trojan] They got married yesterday. / In the middle of a siege? / He goes out to fight tomorrow.
[trojan] They took my door for the barricade. / Will it hold? / It had better.
[trojan] I had family in every town on that coast. / And now? / The Greeks burned those towns.
[trojan] King Priam has lost another son. / How many is that now? / I've stopped counting.
[trojan] The well is getting low. / There are too many people in the city. / There's nowhere else for them to go.
[trojan] Did you ask your mother to leave? / She says she was born in this house, and she'll die in it.
[trojan] Why don't they just give Helen back? / It's too late for that. They want the city now.
[trojan] He asked me to wait for him. / What did you say? / I said yes. What else could I say?
[trojan night] Put out that lamp. / I can't sleep in the dark. / The archers can see it. Put it out.
[trojan night] Did you hear that? / It's only the guards changing. / Are you sure?
[trojan early] The carts are going out. / For grain? / For the dead.
[trojan won_last] We pushed them back to the river! / Did your brother come home? / Yes. Thank the gods, yes.
[trojan won_last] If they leave, I'm going to walk down to the sea. / If they leave.
[trojan !won_last] They shut the gate early. / Did everyone get in? / No.
[trojan !won_last] My uncle's gone up on the wall to fight. / He's seventy! / There's nobody else left to send.
[trojan lost_friends] I still lay a place for him at supper. / Come and eat with us tonight.
[trojan lost_friends] What can I say to her? / Nothing. Sit with her. That's enough.
[trojan kills>4] That's one of the men who fought outside today. / Without him they'd have reached the gate.
[trojan kills>12] Is it true what they say about him? / I saw it from the wall. It's true.
[trojan spared>0] He let a Greek go today. A boy's father, they say. / Good. Somebody has to stop killing.
[trojan hero] Look. That's one of the king's captains. / My son wants to be like him. / I hope he never has to be.
[trojan hector] Look, it's Hector. / As long as he's alive, we're safe. / Don't say that. Don't tempt the gods.
[trojan paris] That's Paris. / All this is because of him. / My husband died because of him.
[trojan aeneas] Aeneas carried two wounded men back today. / He'd carry us all out, if he could.
[trojan sarpedon] That's Sarpedon, from Lycia. / Why is he fighting for us? / He gave Priam his word.
[trojan penthesilea] Is that the Amazon queen? / Yes. She says she'll kill Achilles. / I hope she can.
[trojan famine] When did your children last eat? / This morning. I gave them mine.
[omen] Did you see that sign in the sky? / Everyone saw it. / What does it mean? / Nobody will say.
You're limping. / It's an old wound. It's worse in the cold. / Stay behind me tomorrow.
The seer says that the war ends this year. / Does he say who wins?
What will you do when it's over? / Sleep. / And after that? / I haven't thought further than that.
`);
/** What the children call out, to one another and to anyone who is taller. */
export const CHILDREN = say(`I'm going to be a soldier like you!|Is that a real sword?|Did you see Hector today?|Is the war going to end soon?|My father's a soldier. Have you seen him?|Mother says to stay away from the wall.|I'm not scared of them!|Are they going to get in?|Wait for me! Wait!|When can we go outside again?|I can see their fires from my window.|My brother's gone to fight.`);
/** Said to the player as he goes by, by somebody who knows what he has done. */
export const REMARKS: readonly Scrap[] = scraps(`
[kills>4] I saw you fight today. I'm glad you're on our side.
[kills>4 !hero] People are talking about you. They know your name now.
[kills>12] You look tired. Sit down for a while. Nobody will bother you here.
[kills>12] You've killed more of them than anybody. How do you sleep?
[kills>24] The men say that you can't be killed. Don't start to believe it.
[kills<1] You're new. Stay close to the others, and keep your shield up.
[kills<1] First battle? Everyone's afraid. Don't let it stop you.
[spared>0] You let that man live. That took courage.
[spared>1] You've spared more than one of them. They'll remember that. So will we.
[won_last achaean] You did well out there. We might get home after all.
[won_last trojan] You held them back today. My family's safe because of you.
[!won_last achaean] We lost, but you came back alive. That matters.
[!won_last trojan] It wasn't your fault. There were too many of them.
[lost_friends] I'm sorry about your friends. They were good men.
[lost_friends] I heard who you lost. If you need anything, ask me.
[hero achaean] My lord. The men will fight harder if you're with them.
[hero trojan] Gods protect you, my lord. We need you.
[hector] My lord Hector. Please be careful out there. We can't lose you.
[achilles] Achilles. When you fight, we win. We need you out there.
[odysseus] Lord Odysseus. If there's a way to end this, you'll find it.
[ajax] You saved six of us with that shield. Thank you.
[paris] I lost two brothers in this war, Prince Paris. I hope she's worth it.
[menelaus] We'll get her back, my lord. We've come too far not to.
[aeneas] Your father asked me to look out for you. He worries.
[night achaean] You should be asleep. We fight again in the morning.
[night trojan] It isn't safe to be out this late. Go home.
[early] You're up early. Is there news?
[achaean] Any word on when we attack?
[achaean] Get some food while there is any.
[trojan] Is the gate holding? Are we safe?
[trojan] My son's out there with the army. If you see him, tell him to come home.
[trojan] Take this bread. You need it more than I do.
`);
/** From somebody who has told you all that he had to tell. */
const AGAIN = scraps(`
[kills>4] You again. I'm glad you're still alive. Not everyone I talked to last week is.
[kills>12] People talk about you when you've gone by. They say that you've killed more men than the plague did. Some of them are afraid of you.
[kills>24] I won't ask how it went. I can see it in your face. Get some sleep.
[spared>0] A man came asking about you. He wouldn't give his name. He said you'd let him live.
[won_last] We needed that victory. I'd almost forgotten what it feels like.
[!won_last] I heard about the battle. I'm sorry. I don't know what else to say.
[lost_friends] There were more of you the last time you came by. I'm sorry.
[hero] You've been giving orders all day, my lord. You don't have to talk to me. Sit down, if you like.
[night] It's late. If you can't sleep either, you're welcome to stay.
[early] You're up early. So am I. I can't sleep past dawn any more.
[achaean] Nothing's changed since you were here. We wait, we fight, and we bury people.
[achaean] I've told you everything I know. If you hear any news from the king, tell me.
[trojan] We're still here, and so is the wall. That's all I ask for, every morning.
[trojan] I've no more news. Ask in the market. They hear things first.
I have to keep working. But stay, if you want company.
You're always welcome here. Come back when you can.
Be careful out there. I'd like to see you again.
`);
/** What fits, now. The nearer it touches him, the likelier it is to be said; what was said before waits until all the rest has been. */
const told = new Set<Scrap>();
export function overhear(l: readonly Scrap[], s: TalkState, rng: Rng): Scrap | null {
  const fit = l.filter((q) => q.if.every((c) => (c.flag !== 'won_last' || s.won_last !== undefined) && holds(c, s))); if (!fit.length) return null; let fresh = fit.filter((q) => !told.has(q)); if (!fresh.length) { for (const q of fit) told.delete(q); fresh = fit; }
  const q = rng.weighted(fresh.map((q) => [q, 1 + 2 * q.if.filter((c) => c.flag !== 'side' && c.op !== 'not').length + (q.if.some((c) => c.flag === 'won_last') ? 2 : 0)] as const)); told.add(q); return q;
}
/** A word from a person whose stories you have had. */
export function again(role: Role, s: TalkState, rng: Rng): Talk { const q = overhear(AGAIN, s, rng)!; return { id: `${role}_again`, role, if: [], nodes: { start: { lines: q.say.flatMap((l) => l.split(/\s*(\([^)]*\))\s*/).filter(Boolean)), replies: [], tags: [] } } }; }
