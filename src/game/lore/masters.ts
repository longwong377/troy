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
  turn: 'Turn his blow aside at the last moment', answer: 'Turn a blow or slip it, and strike back at once', slip: 'Step out of the way of a blow', behind: 'Hit him while he’s looking the wrong way', hit: 'Hit him', cut: 'Reach him with a swing', thrust: 'Thrust, and reach him', over: 'Bring it down on him from above', held: 'Hit him with a blow you’ve held back', head: 'Hit his head or his neck', legs: 'Hit his legs', hand: 'Hit his arm or his hand', body: 'Hit his body', down: 'Put him on the ground', shield: 'Break his shield', open: 'Break his guard', flow: 'Keep the rhythm', stand: 'Stay on your feet', air: 'Hit him out of a leap', beat: 'Beat him',
};
/** How it's done, for somebody who has been trying for a while. */
export const HOW: Partial<Record<Need, string>> = {
  turn: 'Raise your guard with {block} just as the blow comes, not before. If the bronze sings, let that one go by.', answer: 'Turn his blow with a late {block}, or step out of it with {dodge}, and strike in the same breath.', slip: 'Step aside with {dodge} when his arm starts forward, not when it goes back.', behind: 'Step out of his blow and strike at once; or lift yours, and when he goes to meet it call it off with {block} and strike from the other side.',
  cut: 'Hold {attack} and flick wide. A spear is a long stick, if you swing it hard enough.', over: 'Press {over}.', held: 'Keep {attack} down until the arm is right back, and let go.', legs: 'Look right down, at the ground between his feet, and strike.', head: 'Look him in the face, and strike; or press {over}.', hand: 'Strike just after he has: his arm’s still out there.', down: 'Turn his blow or lie to him, and while he’s off his feet, {kick}.', shield: 'Heavy blows, held back, on the shield itself.', open: 'Hold a blow right back and put it on his guard, or {kick} it; or make him guard something that isn’t coming.', air: 'Run at him with {sprint}, and press {dodge} as you run.',
};
export const BAN: Record<Ban, string> = {
  hurt: 'Don’t be hit', guard: 'Don’t raise your guard', held: 'No held blows', miss: 'Don’t swing at nothing', step: 'Don’t dodge', kick: 'Keep your feet to yourself', down: 'Don’t fall', time: 'Before the sand runs out',
};
/** What each of them leaves you with when all three are done: something the long war will let you begin with. */
export const TAUGHT: Record<HeroId, { fate: string; line: string }> = {
  achilles: { fate: 'short_and_bright', line: 'You’ve seen it done as well as it can be. One can’t unsee it.' },
  patroclus: { fate: 'vinegar_and_wool', line: 'He showed you how to tie it off, afterwards, with your teeth.' },
  ajax: { fate: 'answering_rim', line: 'It’s all in the last hand’s breadth. The rest is only holding something heavy.' },
  odysseus: { fate: 'smoke', line: 'The trick is to be where you said that you’d be, but not for long.' },
  diomedes: { fate: 'barley', line: 'One goes through, he said. One doesn’t go up to.' },
  menelaus: { fate: 'fey', line: 'It’s worse for them when you’ve already been hit. He’d thought about that a good deal.' },
  agamemnon: { fate: 'they_know_you', line: 'Say who you are, and loudly. Half of them stop to think about it.' },
  hector: { fate: 'long_noon', line: 'He breathes out when he lifts it. It sounds like nothing. Try it for an hour.' },
  paris: { fate: 'second_string', line: 'He gave you the bow. He said that he had others.' },
  aeneas: { fate: 'left_alone', line: 'Some days nothing is going to hit you. He couldn’t tell you which, but he could tell you how he knew.' },
  sarpedon: { fate: 'wrestlers_son', line: 'The feet first. The rest of him will come along.' },
  penthesilea: { fate: 'grasshopper', line: 'Bend your knees when you land. It’s the whole secret of it.' },
  memnon: { fate: 'ash_from_pelion', line: 'He threw it back to you. That was how you learned to catch it.' },
};
const q = (s: string) => s.trim().replace(/'/g, '’').replace(/(^|[\s(])"/g, '$1“').replace(/"/g, '”');
const pairs = <T extends string>(s: string) => s.split(',').map((x) => x.trim()).filter((x) => x && x !== '-').map((x) => { const [k, n] = x.split(' '); return [k as T, +(n ?? 1)] as [T, number]; });
/** foe / title / you: arms / his arms / place hour / needs / bans / silver gold / skill / says / after */
const ROWS = `
achilles / The First Lesson / xiphos+aspis / longsword+- / beach morning / hit 3 / - / 60 25 / .5 / Three. I'll stand quite still for the first, if you like. No? Everybody says no. / That's three. My cousin took a morning over it.
achilles / Slower Than He Is / dory+aspis / dory+aspis / beach noon / answer 3 / - / 75 35 / .8 / Don't try to be fast. I'm fast. You be there when I arrive. / You were waiting for me. That's all that anybody has ever needed to do, and they will run.
achilles / Nobody Has / longsword+aspis+xiphos / longsword+aspis+dory / river gold / beat 1 / down 1 / 150 80 / 1 / Nobody has. I'm not boasting. I would rather like it if somebody did. / Oh, he said. He was sitting in the water. He looked about nineteen. "Oh," he said, "so that's what it's like."
patroclus / Both Ends / dory+aspis / dory+aspis / beach morning / thrust 2, cut 1 / - / 60 28 / .5 / There's a point on it, and there's a pole on it. People forget about the pole. / Good. Now do it with a horse shouting in your ear.
patroclus / A Physician's Hands / xiphos+aspis / xiphos+aspis / beach gold / hand 3 / held 0 / 90 45 / .7 / Only the arm. I shall have to bandage it, so I'd be grateful if you were neat. / Look, it's all in the one place. I hardly need any wool.
patroclus / In Someone Else's Bronze / longsword+aspis / dory+aspis+xiphos / between noon / flow 4, hit 6 / hurt 5 / 110 60 / 1 / Everyone's watching. Let them think that you're somebody. I do it all the time. / It's quite heavy, isn't it? All that being looked at.
ajax / The Wall / dory+aspis / mace+tower / beach morning / hit 3 / - / 90 45 / .5 / Go on. I'm told there's a way round. / There is a way round. I must tell Teucer.
ajax / What Comes Down / xiphos+aspis / mace+tower / beach dusk / turn 3 / step 0 / 80 40 / .8 / Don't hop about. Stand there. When it comes down, be under it, and be there late. / That made my arm ring. I haven't had that since I was a boy.
ajax / Felling / labrys+- / enchos+tower+mace / river storm / down 1, hit 4 / hurt 6 / 160 80 / 1 / Nobody has had me off my feet since Salamis. That was a cow. / He lay there and looked up at the rain. "It's quite nice down here," said Ajax.
odysseus / Not Where You Look / xiphos+buckler / xiphos+buckler / beach dusk / slip 3 / guard 6 / 70 35 / .5 / It's my left shoulder that lies. The right one's honest. Or I've got that the wrong way about. / You didn't believe either of them. Good. Who brought you up?
odysseus / Behind You / dagger+- / xiphos+buckler / between dusk / behind 3 / - / 100 50 / .7 / I'd like you to hit me when I'm not looking. I shall do my best not to look. / That's it. It's not very glorious. I'm still here, though, and I can think of some very glorious men.
odysseus / Many Turns / xiphos+buckler+javelin / xiphos+buckler+javelin / beach night / answer 3, behind 2 / miss 4 / 150 80 / 1 / Everything that you've got, and one thing that you haven't. Mind the rope. There, you see, there isn't one. / I'll have to go home soon, he said. You're beginning to do it before I do.
diomedes / Forward / longsword+aspis / longsword+aspis / between morning / hit 3 / guard 0 / 75 35 / .4 / Put that shield down. No, further. Now you'll have to do something, won't you? / There! One feels so much better, going forward.
diomedes / Never Told No / kopis+aspis / longsword+aspis / between noon / held 3 / - / 90 45 / .8 / Take it right back. Right back. Now make me wait. Everybody lets go too soon. / I heard that go by the whole way. Beautiful. Again some time.
diomedes / The God in It / longsword+aspis / longsword+aspis+dory / gate storm / flow 6 / hurt 6 / 120 60 / 1 / There's a kind of tune. I hit a god with it once. Don't think about that. / You had it. Didn't you have it? I saw you have it.
menelaus / An Honest Blow / dory+aspis / dory+aspis / between morning / body 3 / kick 0 / 70 35 / .5 / In the chest, where I can see it. I've had enough of the other kind. / That was fairly done. You've no idea how seldom I get to say so.
menelaus / After You've Been Hit / longsword+aspis / longsword+aspis / between gold / stand 45, hit 2 / - / 70 50 / .8 / I shall hit you, a good deal. Then we'll see what you're like. That's when one finds out. / You're worse-tempered than you look. So am I. My wife used to say so.
menelaus / By the Crest / fist+- / longsword+aspis / between noon / down 2 / - / 130 65 / 1 / I once had him by the helmet, and the strap broke. You've got no sword. I'd like to see how you do. / Did you see that? cried Menelaus, from the ground. "With nothing in their hands! Did everybody see?"
agamemnon / The King's Time / xiphos+aspis / rapier+tower / beach noon / hit 3 / time 60 / 40 20 / .4 / I can give you until that shadow gets to that rope. / Hm, he said. He looked at the rope. "You may tell people."
agamemnon / A Large Shield / axe+aspis / rapier+tower / beach gold / shield 1 / - / 90 45 / .7 / It's ox-hide, seven of them. It was my father's. I don't suppose that you could mark it. / He picked up the pieces himself. He wouldn't let anybody help him.
agamemnon / Lord of Men / dory+aspis+xiphos / rapier+tower+dagger / gate noon / beat 1 / hurt 7 / 130 65 / 1 / They tell me I'm only a king. They think that I don't hear. / It turned out that he'd been good at it all along. No one had liked to mention it.
hector / For the Boy / xiphos+aspis / longsword+aspis / gate morning / turn 2 / - / 60 28 / .5 / My son wants to see somebody do it properly. Late. Later than you'd like. There. / Up on the wall somebody very small was clapping, with somebody else's hands.
hector / The Helmet / dory+aspis / longsword+aspis / gate gold / head 3 / - / 100 50 / .8 / Go for the crest. It frightens the child, so I should be quite glad to lose it. / He took it off, and turned it round, and looked at the dents, and put it on the ground. "Good," he said. "Leave it there."
hector / The One Who Holds It Up / longsword+aspis+xiphos / longsword+aspis+dory / gate dusk / beat 1 / down 1 / 160 85 / 1 / If you can get past me you can get past the gate; so you'll understand that I have to try. / "Well," Hector said, on one knee. He looked round, at the gate, which was still there. "Well. It's just as well that it was you."
paris / Close the Distance / xiphos+aspis / bow+- / between morning / hit 4 / time 70 / 40 18 / .5 / I'll be over here. You'd be surprised how many people never get this far. / You came straight at me, Paris said. "Nobody told you not to? How marvellous."
paris / A Beautiful Day for It / xiphos+aspis / xiphos+- / gate noon / head 1, legs 1, hand 1 / - / 90 40 / .7 / You needn't look so serious. It's only a fight. Oh, not the face. / He asked for a mirror. Then he laughed, and it was hard not to like him, and one had been trying to.
paris / Stung / dory+- / bow+-+xiphos / between gold / hit 5 / hurt 3 / 100 50 / 1 / People say that I can't fight. I say it myself. It's so useful. / Don't tell my brother, said Paris. "He'd expect it of me."
aeneas / Not Today / longsword+aspis / longsword+dipylon / gate morning / stand 40 / - / 60 41 / .6 / All that you have to do today is be here tomorrow. It's most of what there is. / Still here? Good. Eat something.
aeneas / Carry Something Heavy / enchos+tower / longsword+dipylon / gate noon / over 2, hit 3 / step 0 / 100 50 / .8 / You get used to the weight. Then one day you aren't carrying it, and you walk strangely. / He took one end of it for you, going back, without saying anything.
aeneas / Whoever Is Left / longsword+dipylon / dory+dipylon+longsword / gate storm / answer 3, hit 3 / hurt 6 / 140 75 / 1 / I shan't be let off, you know. Someone has decided. So I had better be good at it; and so had you. / You'll do, Aeneas said. "If I have to leave in a hurry, I'll shout for you."
sarpedon / What the Fields Are For / kopis+aspis / kopis+aspis / between morning / held 2 / - / 70 32 / .5 / They give us the best land and the first cut. Well, this is what it's for. Hit it hard. / That was worth a vineyard, he said. "A small one."
sarpedon / The Rampart / club+aspis / kopis+aspis / river noon / open 3 / - / 100 50 / .8 / There's a wall. I put my hands on it and pulled, once, and some of it came. That's all. / There, it came down. They do, if you ask them properly.
sarpedon / If We Could Live Forever / kopis+aspis+xiphos / kopis+aspis+dory / river dusk / beat 1 / step 0 / 150 80 / 1 / If we could get out of this and never get old, I'd say go home. As it is, come on. / Nobody's going to live for ever, Sarpedon said. He said it very cheerfully. He had river-weed on his ear.
penthesilea / Off the Ground / sagaris+pelta / sagaris+pelta / gate morning / air 1, hit 2 / - / 70 32 / .5 / You all stand on the ground so hard. What do you think it's going to do? / There! And did it hurt? Well, that's because you shut your eyes.
penthesilea / Quicker / xiphos+buckler / sagaris+pelta / between noon / slip 4 / guard 0 / 90 45 / .8 / If you're holding that thing up you can't see me. I'd want to be able to see me. / You were laughing, she said. "You were! About half-way."
penthesilea / Her Own Kind / sagaris+pelta / sagaris+pelta+javelin / gate gold / beat 1 / hurt 7 / 140 70 / 1 / There were twelve of us. I'll tell you their names if you win. I'll tell you them anyhow. / She told you their names. You've still got them: Clonie, Polemusa, Derinoe. You can do all twelve.
memnon / From the South / dory+aspis / khopesh+eight / river morning / thrust 3 / - / 75 35 / .5 / At home we do this at sunrise, before it is too hot to be angry. / Very clean, said Memnon. "My uncle would have asked what you charge."
memnon / The Hook / khopesh+eight / khopesh+eight / river gold / open 2, legs 1 / miss 5 / 110 55 / .8 / It isn't for cutting. Well, it is. But first it's for asking the shield to move over. / He showed you his: there was a notch in it, near the hand. "That one was my brother's," he said.
memnon / Dawn's Son / khopesh+eight+xiphos / khopesh+eight+enchos / river dawn / answer 2, held 2, beat 1 / down 2 / 190 100 / 1 / My mother gets up early to watch. Don't look round. She doesn't like to be noticed. / It had got quite light. Everything had a drop on it. "She's pleased," he said. "She isn't always."
`;
const seen: Record<string, number> = {};
export const TRIALS: readonly Trial[] = ROWS.trim().split('\n').map((l) => { const [foe, title, you, his, at, need, ban, pars, k, says, after] = l.split(' / ').map((x) => x.trim()), n = (seen[foe] = (seen[foe] ?? 0) + 1), [place, hour] = at.split(' '), [silver, gold] = pars.split(' ').map(Number); return { id: `${foe}_${n}`, foe: foe as HeroId, n, title: q(title), says: q(says), after: q(after), you, his, place, hour: hour as Hour, need: pairs<Need>(need), ban: pairs<Ban>(ban), silver, gold, k: +k }; });
/** 0 not done, 1 bronze, 2 silver, 3 gold. */
export const markOf = (t: Trial, secs: number | undefined) => (!secs ? 0 : secs <= t.gold ? 3 : secs <= t.silver ? 2 : 1);
export const MARKS = ['Not yet', 'Bronze', 'Silver', 'Gold'] as const;
export const mastered = (m: Record<string, number> | undefined): HeroId[] => [...new Set(TRIALS.map((t) => t.foe))].filter((h) => TRIALS.filter((t) => t.foe === h).every((t) => m?.[t.id]));
