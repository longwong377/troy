// The Masters. On days of truce the best of them would take on anyone, with the edges bound in cloth, and each had a thing that he couldn't help teaching.
import type { Hour } from '../deeds.ts';
import type { HeroId } from './names.ts';

export type Need = 'turn' | 'answer' | 'slip' | 'behind' | 'hit' | 'cut' | 'thrust' | 'over' | 'held' | 'head' | 'legs' | 'hand' | 'body' | 'down' | 'shield' | 'open' | 'flow' | 'stand' | 'air' | 'beat';
export type Ban = 'hurt' | 'guard' | 'held' | 'miss' | 'step' | 'kick' | 'down' | 'time';
export interface Trial {
  id: string; foe: HeroId; n: number; title: string; /** what he tells you first */ says: string; /** what he tells you after */ after: string; you: string; his: string; place: string; hour: Hour;
  need: [Need, number][]; ban: [Ban, number][]; /** seconds: bronze is doing it at all */ silver: number; gold: number; /** his share of his skill, 0..1 */ k: number;
}
export const NEED: Record<Need, string> = {
  turn: 'Block his blow at the last moment', answer: 'Block or dodge a blow, then strike back at once', slip: 'Dodge his blow', behind: 'Hit him from the side or behind', hit: 'Hit him', cut: 'Hit him with a swing', thrust: 'Hit him with a thrust', over: 'Hit him with an overhead blow', held: 'Hit him with a held blow', head: 'Hit him in the head or neck', legs: 'Hit him in the legs', hand: 'Hit him in the arm or hand', body: 'Hit him in the body', down: 'Knock him down', shield: 'Break his shield', open: 'Break his guard', flow: 'Land blows in rhythm', stand: 'Stay on your feet', air: 'Hit him while leaping', beat: 'Beat him',
};
/** How it's done, for somebody who has been trying for a while. */
export const HOW: Partial<Record<Need, string>> = {
  turn: 'Press {block} just as the blow lands, not before. If his weapon rings as he draws it back, don’t block: that blow can’t be stopped.', answer: 'Block at the last moment with {block}, or dodge with {dodge}, then strike at once.', slip: 'Press {dodge} when his arm starts forward, not when he draws it back.', behind: 'Dodge his blow, then strike at once. Or start a blow, cancel it with {block} when he raises his guard, and strike from the other side.',
  cut: 'Hold {attack} and flick sideways to swing. You can swing a spear too.', over: 'Press {over} for an overhead blow.', held: 'Hold {attack} until your arm is all the way back, then let go.', legs: 'Aim at the ground between his feet, then strike.', head: 'Aim at his face and strike, or press {over}.', hand: 'Strike just after he does, while his arm is still stretched out.', down: 'Block at the last moment or feint to unbalance him. While he’s off balance, press {kick}.', shield: 'Aim held blows at the shield itself.', open: 'Land a fully held blow on his guard, or kick it with {kick}. You can also feint to draw his guard out of place.', air: 'Run at him with {sprint}, then press {dodge} while running to leap.',
};
export const BAN: Record<Ban, string> = {
  hurt: 'Don’t get hit', guard: 'Don’t raise your guard', held: 'No held blows', miss: 'Don’t miss', step: 'Don’t dodge', kick: 'Don’t kick', down: 'Don’t fall', time: 'Finish before time runs out',
};
/** What each of them leaves you with when all three are done: something the long war will let you begin with. */
export const TAUGHT: Record<HeroId, { fate: string; line: string }> = {
  achilles: { fate: 'short_and_bright', line: 'Achilles has taught you to strike at once after a block.' },
  patroclus: { fate: 'vinegar_and_wool', line: 'Patroclus has taught you to treat your own wounds.' },
  ajax: { fate: 'answering_rim', line: 'Ajax has taught you to throw a man back off your shield.' },
  odysseus: { fate: 'smoke', line: 'Odysseus has taught you to slip a blow and strike back harder.' },
  diomedes: { fate: 'barley', line: 'Diomedes has taught you to cut through one man into the next.' },
  menelaus: { fate: 'fey', line: 'Menelaus has taught you to fight hardest when you’re badly hurt.' },
  agamemnon: { fate: 'they_know_you', line: 'Agamemnon has taught you to make the enemy know your name.' },
  hector: { fate: 'long_noon', line: 'Hector has taught you to last through a long day’s fighting.' },
  paris: { fate: 'second_string', line: 'Paris has taught you to shoot, and given you a bow.' },
  aeneas: { fate: 'left_alone', line: 'Aeneas has taught you to survive with few men at your side.' },
  sarpedon: { fate: 'wrestlers_son', line: 'Sarpedon has taught you to take a man’s legs from under him.' },
  penthesilea: { fate: 'grasshopper', line: 'Penthesilea has taught you to fight from a leap.' },
  memnon: { fate: 'ash_from_pelion', line: 'Memnon has taught you to throw a spear with all your strength.' },
};
const q = (s: string) => s.trim().replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');
const pairs = <T extends string>(s: string) => s.split(',').map((x) => x.trim()).filter((x) => x && x !== '-').map((x) => { const [k, n] = x.split(' '); return [k as T, +(n ?? 1)] as [T, number]; });
/** foe / title / you: arms / his arms / place hour / needs / bans / silver gold / skill / says / after */
const ROWS = `
achilles / The First Lesson / xiphos+aspis / longsword+- / beach morning / hit 3 / - / 60 25 / .5 / Hit me three times. That's all I ask. Most men can't do it once. / Three. You're quicker than most Trojans I've met.
achilles / Strike Back / dory+aspis / dory+aspis / beach noon / answer 3 / - / 75 35 / .8 / You'll never be faster than me. So wait. Stop my blow, then strike before I can recover. / Good. Let them come to you, and make them pay for it.
achilles / Beat Achilles / longsword+aspis+xiphos / longsword+aspis+dory / river gold / beat 1 / down 1 / 150 80 / 1 / Nobody has ever beaten me. I won't hold back. Neither should you. / So this is what it's like to lose. Tell no one. Or tell everyone. You've earned it.
patroclus / Point and Shaft / dory+aspis / dory+aspis / beach morning / thrust 2, cut 1 / - / 60 28 / .5 / A spear isn't only for stabbing. You can swing it too. Show me both. / Good. In a crowd, that swing will save your life.
patroclus / Disarming Blows / xiphos+aspis / xiphos+aspis / beach gold / hand 3 / held 0 / 90 45 / .7 / Go for my arm. Quick blows only. A man who can't lift his sword is out of the fight, and he may live. / That's it. I've treated many wounds like that. Those men went home.
patroclus / Under Their Eyes / longsword+aspis / dory+aspis+xiphos / between noon / flow 4, hit 6 / hurt 5 / 110 60 / 1 / Both armies are watching. Don't think about them. Keep striking, and keep your rhythm. / You kept your head with all of them shouting. That matters more than strength.
ajax / Get Past the Shield / dory+aspis / mace+tower / beach morning / hit 3 / - / 90 45 / .5 / Nobody gets past this shield. Try. / You got round it. I'll watch that side from now on.
ajax / Stand Your Ground / xiphos+aspis / mace+tower / beach dusk / turn 3 / step 0 / 80 40 / .8 / Don't dodge. Stand there and block me. Wait until the mace is almost on you. / You stopped it cold. My arm still hurts.
ajax / Bring Down Ajax / labrys+- / enchos+tower+mace / river storm / down 1, hit 4 / hurt 6 / 160 80 / 1 / No man has ever knocked me down. You're welcome to try. / You put me on my back. No one has ever done that. Give me your hand.
odysseus / Read the Blow / xiphos+buckler / xiphos+buckler / beach dusk / slip 3 / guard 6 / 70 35 / .5 / I'll feint before I strike. Watch my arm, not my face. When the blow is real, get out of its way. / Good. You waited for the real one. Most men flinch at the first.
odysseus / Behind You / dagger+- / xiphos+buckler / between dusk / behind 3 / - / 100 50 / .7 / You've only got a knife. Don't meet me head-on. Get round me and strike from the side. / That's how you beat a man in heavier armour. Remember it, but don't use it on me tomorrow.
odysseus / Everything You Have / xiphos+buckler+javelin / xiphos+buckler+javelin / beach night / answer 3, behind 2 / miss 4 / 150 80 / 1 / Use everything you know: block, dodge, feint. Don't waste a blow. I won't. / I've nothing left to teach you. I hope we don't meet when the truce ends.
diomedes / Attack / longsword+aspis / longsword+aspis / between morning / hit 3 / guard 0 / 75 35 / .4 / Keep that shield down. No blocking. You win by attacking, so attack. / That's it! Keep them on the back foot and they can't hurt you.
diomedes / Heavy Blows / kopis+aspis / longsword+aspis / between noon / held 3 / - / 90 45 / .8 / Draw your arm all the way back before you let go. Everyone strikes too soon. / I felt every one of those. Strike like that and no guard will hold.
diomedes / Without a Pause / longsword+aspis / longsword+aspis+dory / gate storm / flow 6 / hurt 6 / 120 60 / 1 / One blow leads into the next. Find the rhythm and don't stop. Don't let me breathe. / That was it! You never gave me a moment. I'll have to be careful of you tomorrow.
menelaus / A Fair Fight / dory+aspis / dory+aspis / between morning / body 3 / kick 0 / 70 35 / .5 / In the chest, face to face. No kicking. I've had enough of men who cheat. / That was an honest fight. I don't get many.
menelaus / Take the Pain / longsword+aspis / longsword+aspis / between gold / stand 45, hit 2 / - / 70 50 / .8 / I'm going to hurt you. Stay standing and hit back. That's what this war is. / You didn't fall. I've been standing up to it for ten years. It doesn't get easier.
menelaus / Bare Hands / fist+- / longsword+aspis / between noon / down 2 / - / 130 65 / 1 / My sword broke when I had Paris at my mercy. I went at him with my hands, and nearly had him. Show me what you can do without a weapon. / Twice, with nothing in your hands. If I'd done that to Paris, this war would be over.
agamemnon / Quickly / xiphos+aspis / rapier+tower / beach noon / hit 3 / time 60 / 40 20 / .4 / I have an army to command. You have one minute. Hit me three times. / You've done it in time. Tell your king that his men are better than I thought.
agamemnon / Break the Shield / axe+aspis / rapier+tower / beach gold / shield 1 / - / 90 45 / .7 / This shield was my father's. Seven layers of hide. Break it, if you can. / You've broken it. Very well. I'll have a stronger one made before I meet Hector.
agamemnon / Fight the King / dory+aspis+xiphos / rapier+tower+dagger / gate noon / beat 1 / hurt 7 / 130 65 / 1 / My men say that I send others to fight for me. Come here and find out. / You've beaten the king of kings. Come over to our side and I'd make you rich.
hector / Block Late / xiphos+aspis / longsword+aspis / gate morning / turn 2 / - / 60 28 / .5 / Wait until the last moment, then block. It takes nerve. Hold on until you're afraid, and then a little longer. / Good. You didn't lose your nerve. That's most of it.
hector / Aim High / dory+aspis / longsword+aspis / gate gold / head 3 / - / 100 50 / .8 / Aim for the helmet. Even good bronze won't save a man from three of those. / Three clean blows. If I'd been any other man, you'd have killed me.
hector / Beat Hector / longsword+aspis+xiphos / longsword+aspis+dory / gate dusk / beat 1 / down 1 / 160 85 / 1 / Whoever beats me can reach that gate, and my wife and son are behind it. I won't make this easy. / You've won. Next time there'll be no truce, and I'll fight harder. I have to.
paris / Reach the Archer / xiphos+aspis / bow+- / between morning / hit 4 / time 70 / 40 18 / .5 / I'm the best archer in Troy. Reach me before I put an arrow in you. / You ran straight at me. Most men stop to hide, and I shoot them.
paris / Head, Legs, Hand / xiphos+aspis / xiphos+- / gate noon / head 1, legs 1, hand 1 / - / 90 40 / .7 / Hit me once in the head, once in the legs, once in the arm. And look as if you enjoy it. / Not bad at all. You almost made me look slow.
paris / Beat the Bow / dory+- / bow+-+xiphos / between gold / hit 5 / hurt 3 / 100 50 / 1 / Everyone says that I'm a coward who hides behind his bow. Prove it. / You beat me. Don't tell Hector. He's ashamed enough of me already.
aeneas / Survive / longsword+aspis / longsword+dipylon / gate morning / stand 40 / - / 60 41 / .6 / You don't have to beat me. You only have to be standing at the end. In this war that's what counts. / Still on your feet. Good. A living man can fight again tomorrow.
aeneas / Heavy Armour / enchos+tower / longsword+dipylon / gate noon / over 2, hit 3 / step 0 / 100 50 / .8 / That shield is too heavy to dodge with, so don't try. Stand behind it and strike over the top. / You held your ground. I wish you were in our line, not theirs.
aeneas / The Last Man Standing / longsword+dipylon / dory+dipylon+longsword / gate storm / answer 3, hit 3 / hurt 6 / 140 75 / 1 / If Troy falls, someone has to get our people out. I mean to live that long. Show me that you can. / You'll do. I hope it isn't you I have to get past when that day comes.
sarpedon / Hit Hard / kopis+aspis / kopis+aspis / between morning / held 2 / - / 70 32 / .5 / My people give me their best land. They expect me to fight in the front rank for it. Hit me as hard as you can. / That was a real blow. You belong in the front rank.
sarpedon / Break the Guard / club+aspis / kopis+aspis / river noon / open 3 / - / 100 50 / .8 / I pulled down part of your wall with my own hands. A guard is no different. Keep hitting until it gives. / It gave way. Everything does, if you hit it hard enough.
sarpedon / Beat Sarpedon / kopis+aspis+xiphos / kopis+aspis+dory / river dusk / beat 1 / step 0 / 150 80 / 1 / We all die one day, whether we fight or not. So let's fight well. No dodging. / You've beaten me. I'd rather lose to a brave enemy than beat a coward.
penthesilea / Leap Attack / sagaris+pelta / sagaris+pelta / gate morning / air 1, hit 2 / - / 70 32 / .5 / Run at me, jump, and strike before you land. They never expect it. / That's how we fight. No man on foot is ready for it.
penthesilea / Too Fast to Hit / xiphos+buckler / sagaris+pelta / between noon / slip 4 / guard 0 / 90 45 / .8 / Lower the shield. You won't need it. Move when I strike and I can't touch you. / You were moving before I'd finished the blow. You've learned it.
penthesilea / Beat the Queen / sagaris+pelta / sagaris+pelta+javelin / gate gold / beat 1 / hurt 7 / 140 70 / 1 / I came to Troy with twelve warriors, to kill Achilles. If you can beat me, maybe I'm not ready. / You've won. I'll still face Achilles. But I'll face him better for this.
memnon / Three Thrusts / dory+aspis / khopesh+eight / river morning / thrust 3 / - / 75 35 / .5 / I marched my army here from the far south to fight for my uncle Priam. Show me how the Greeks use a spear. / Clean and quick. My own guard could learn from you.
memnon / The Hooked Sword / khopesh+eight / khopesh+eight / river gold / open 2, legs 1 / miss 5 / 110 55 / .8 / This is a sword of my country. The curve pulls a shield aside. Then you cut low. / You learn fast. It took my brother a year.
memnon / Beat Memnon / khopesh+eight+xiphos / khopesh+eight+enchos / river dawn / answer 2, held 2, beat 1 / down 2 / 190 100 / 1 / This is the last trial, and I'm the hardest man here to beat. Use everything that you've learned. / You've beaten me. There's nobody left who can teach you anything.
`;
const seen: Record<string, number> = {};
export const TRIALS: readonly Trial[] = ROWS.trim().split('\n').map((l) => { const [foe, title, you, his, at, need, ban, pars, k, says, after] = l.split(' / ').map((x) => x.trim()), n = (seen[foe] = (seen[foe] ?? 0) + 1), [place, hour] = at.split(' '), [silver, gold] = pars.split(' ').map(Number); return { id: `${foe}_${n}`, foe: foe as HeroId, n, title: q(title), says: q(says), after: q(after), you, his, place, hour: hour as Hour, need: pairs<Need>(need), ban: pairs<Ban>(ban), silver, gold, k: +k }; });
/** 0 not done, 1 bronze, 2 silver, 3 gold. */
export const markOf = (t: Trial, secs: number | undefined) => (!secs ? 0 : secs <= t.gold ? 3 : secs <= t.silver ? 2 : 1);
export const MARKS = ['Not yet', 'Bronze', 'Silver', 'Gold'] as const;
export const mastered = (m: Record<string, number> | undefined): HeroId[] => [...new Set(TRIALS.map((t) => t.foe))].filter((h) => TRIALS.filter((t) => t.foe === h).every((t) => m?.[t.id]));
