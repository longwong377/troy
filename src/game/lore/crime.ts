// What is said when somebody draws a sword among people who haven’t got one, and what is said about it afterwards. Always two lists: by the ships, and in the city.
type Two = readonly [readonly string[], readonly string[]];

/** {block} and the like are keys. */
export const HOLD = {
  how: 'Hold {block} for a breath to draw in earnest.', soon: 'Keep holding {block}, and it’s out, and it’s meant.', fists: 'Keep holding {block}, and your fists are up, and it’s meant.',
  out: 'It’s out. Anybody here can be hurt now. Stand still and hold {block} to put it away.', back: 'Keep holding {block} to put it away.', near: 'You can’t put it away with them so close. Lay it down, or fight.', away: 'You’ve put it away.',
  knees: '{use} kill. {heal} rob. {lock} take. Or walk away, and it’s mercy.', knees_robbed: '{use} kill. {lock} take. Or walk away.', full: 'You’ve only two hands. You can’t drive any more of them.',
  drive: 'Walk, and your captive goes in front of you. Once you’re both out, that’s that.',
} as const;
export const USE = { lay: 'Lay it down', go: 'Go with them', bar: 'Lift the bar', free: 'Let him go', freeW: 'Let her go' } as const;
export const GOAL = { told: 'Somebody has run for the watch', order: 'Lay it down, or don’t', fight: 'Get away from the watch', search: 'Stay out of their sight', out: ['Past the ditch', 'The gate'], note: { told: 'They’ll be coming.', order: 'They’re waiting to see.', fight: 'Out, or out of sight.', search: 'They’re looking.' } } as const;

/** as it is drawn */
export const DRAWN: Two = [
  ['The talk stops, nearest first, like a fire going out.', 'Somebody puts down a bowl very carefully.', 'It makes the noise it makes. Everybody here knows that noise.', 'Nobody asks what it’s for. They’re looking at which way you’re facing.'],
  ['A shutter goes, and then all the shutters.', 'The street has got very wide, with you in the middle of it.', 'The children are gone before you’ve quite got it out. They’ve been taught.', 'A woman says a name, not loudly, and somebody comes in off a doorstep.'],
];
export const PUT_UP: Two = [['You put it away. It takes a while for anybody to pick up his spoon.', 'It’s away. They go on looking at the place where it was.'], ['You put it away. One shutter opens, by a hand’s breadth.', 'It’s away. Nobody thanks you for that.']];
/** what the first ones shout */
export const SEEN: Two = [
  ['He’s drawn on us! On us!', 'Get the watch! Get anybody!', 'Not here! Not in here, man!', 'It’s one of ours. Run. It’s one of ours!', 'He’s gone wrong. Get back. Get back from him!', 'Over the ropes! Go on, over!', 'The sentries! Where are the sentries?', 'I knew it. I said so. I said so at supper!'],
  ['In! In! Bar the door!', 'He’s got a sword! In the street!', 'Get the watch! Run to the gate!', 'Where’s your brother? Leave the basket. Leave it!', 'They’re in the city! No. No, he’s one of ours!', 'Mother of us all, he means it.', 'Don’t run past him! Round! Go round!', 'Is there nobody with a spear in this street?'],
];
export const PLEAD: Two = [
  ['I mend nets. That’s all I do. I mend nets.', 'I’ve been here nine years. Don’t let it be you.', 'What did I do? Tell me, and I’ll stop doing it.', 'Not the hands. Please. I need them.', 'Look, it’s down. Everything’s down. Look.', 'My ship’s the fourth one along. They’re waiting for me.', 'You don’t want me. Nobody wants me. Ask them.', 'All right. All right. All right.'],
  ['I’ve bread in the oven. It’ll burn.', 'There’s somebody waiting for me upstairs. She can’t walk.', 'I gave your men water. In the spring. I gave them all water.', 'Take the house. Take what’s in it. I’ll show you where.', 'I haven’t seen your face. I’m not looking at it.', 'We’re on the same side. Aren’t we on the same side?', 'Wait. Only wait. I can’t think of anything, but wait.', 'My son’s on the wall. He’ll ask you why.'],
];
/** the few who don’t run */
export const BRAVE: Two = [
  ['Come on, then. I’ve hit harder things than you, all day long.', 'You’ll go through me. I’m quite wide.', 'Nobody else? Fine. Nobody else.', 'I was at the landing, boy. Where were you?', 'That’s enough of that. Give it here.', 'I’ve cut up bigger, for soup.'],
  ['Not in my street.', 'I’ve waited ten years for one of you to come close enough. I hadn’t thought it’d be you.', 'Get behind me, all of you. Behind me, I said.', 'You want somebody? Here’s somebody.', 'I’ve buried two. I’m not afraid of the third.', 'Put it down, or I’ll put you down with it.'],
];
export const ROBBED: Two = [['That was my brother’s. Keep it dry.', 'You could have asked. I’d have said no; but you could have asked.', 'Nine years, that took me.', 'And tomorrow we’re to stand in a line together.'], ['The Achaeans at least have to climb a wall for it.', 'It isn’t worth anything. It’s only mine.', 'Is that all? Good. Then go.', 'I hope that it’s heavy.']];
export const TAKEN: Two = [['Where? Where are we going?', 'I can walk. You needn’t push.', 'They’ll come after me. Somebody will. I think that they will.', 'Is it far?'], ['Let me shut the door, at least.', 'Who’ll tell them where I am?', 'I can walk by myself. I’ve done it all my life.', 'Not that way. People will see me.']];
export const FREED: Two = [['Is this a game? Is it over?', 'I’ll go, then. I’m going to go now.'], ['You’re not right in the head. Thank you.', 'Which way? Any way? Any way.']];
export const LED_OUT: Two = [['You bring {n} out past the ditch, hands tied. {n} doesn’t look back at the ships. You do.', '{n} goes out before you between the stakes, and the sentry counts you both, and says nothing.'], ['You bring {n} out by the gate. Nobody had a basket ready, or a word.', '{n} goes out before you under the arch. It’s the first time in ten years, and it’s like this.']];
/** the one who comes round the corner afterwards */
export const FOUND: Two = [
  ['Here! Over here! There’s a man down!', 'Who did this? Which of you did this?', 'That’s blood. That’s all blood. Oh, no. No.', 'He owes me a cloak. Get up. Get up, you owe me a cloak.', 'It wasn’t Trojans. How could it be Trojans? Look where we are.'],
  ['Help! Somebody! Help here!', 'He’s warm. He’s still warm. Who was here?', 'Don’t let her see. Somebody stop her at the corner.', 'Inside the wall. Inside the wall!', 'I spoke to him. Just now. I just now spoke to him.'],
];
export const MOURN: Two = [['He never got to see it finished.', 'He’d a mother in Iolcus. I’ll have to find somebody who can write.', 'You were no good at dice. You were no good at all.', 'Give me a hand with him. Not by the feet.'], ['Ten years he got through. Ten years.', 'Somebody shut his eyes. I can’t.', 'He was only going for water.', 'We’ll want the good cloth. No. Yes. The good one.']];

/** the watch */
export const WATCH = {
  coming: [['There are men running, in step. That’s the watch.', 'Bronze, coming along the ships at a run.', 'More of them. Somebody has woken a captain.', 'All the tents are open. They’re coming from both ends.'], ['There are men running, in step. That’s the watch.', 'Hobnails, coming down the street.', 'More of them. They’ve sent up to the citadel.', 'Every gate in the place has sent somebody.']] as Two,
  order: [['Put it down. On the ground. Do it slowly, and I’ll have seen you do it.', 'That’s enough! Down with it, and step away.', 'You there. Lay it down. I won’t ask you nicely again; this was it.', 'We’ve all had bad days. Put it down.', 'Drop it. I’ve eaten with you. Don’t make me.'], ['Lay it down, soldier. There are people living here.', 'On the ground with it! On the ground, now!', 'Stand where you are, and open your hand.', 'It’s over. You can walk out of this street, or not.', 'Put that down. My sister lives in this house.']] as Two,
  plain: [['You. Come with us. Hands where they are.', 'That’s him. That’s the one. You’re to come along.'], ['You, there. Stand still. You answer to somebody’s description.', 'That’s the face. Come along with us, quietly.']] as Two,
  charge: [['Right. Take him.', 'He’s had his chance. In!', 'Round him! Round both sides!'], ['Take him! Mind the walls!', 'He’s made up his mind. So have I. In!', 'Shields up! Now!']] as Two,
  look: [['He was here. Look under the boats.', 'You go that way. Shout, if you’re dead.', 'Try the tents. All of them. Knock first.'], ['He was here. Try the yards.', 'Look on the roofs. They always go on the roofs.', 'You two, the well. We’ll take the stairs.']] as Two,
  lost: [['Leave it. He’s got to eat some time.', 'He’ll be in the line tomorrow. We’ll know him.'], ['Enough. He can’t get out; and we’ve a wall to mind.', 'Let him go. I’ve seen his face now.']] as Two,
  up: [['Good. Now go and lie down somewhere.', 'Thank you. I’d have hated that.'], ['There. That wasn’t so hard. Keep it like that.', 'Good. Next time I shan’t have the breath to ask.']] as Two,
  known: [['Wait. I know you. Stay there.', 'That’s him! From before! That’s him!'], ['It’s you. It’s him! Here, here!', 'Don’t move. Don’t you move. I know that face.']] as Two,
} as const;
export const LED: Two = [
  ['They take it out of your hand, and you’re walked along the ships between two of them, past everybody. Nobody throws anything. You’d rather that they had.', 'You’re sat on an upturned boat until it gets light. “We need the men,” says somebody over your head. “That’s the only reason. We need the men.”'],
  ['They take it out of your hand, and see you to the gate, down the middle of the street. People have come out to look. It’s a long street.', 'You sit in the gatehouse until it gets light. Somebody gives you water, and doesn’t give you his name. “We need the men,” he says.'],
];
export const CLEAR: Two = [['The stakes, and then the dark, and nobody behind you. They’ve stopped at the ditch. They’re counting who’s left.', 'You’re out on the plain. Behind you they are calling names, and waiting after each.'], ['You’re through. Behind you they’re swinging the gate to, and somebody is crying on the other side of it.', 'You’re out. The road’s white, and there’s nobody on it. Behind the wall a bell has started.']];

/** what is found on people: the thing, and what comes of it */
export interface Find { id: 'purse' | 'ring' | 'bread' | 'linen' | 'wine' | 'charm' | 'nothing'; say: string }
export const FINDS: Record<Find['id'], readonly string[]> = {
  purse: ['A purse. Eleven bits of bronze, and a button.', 'A purse, with a knot in it that somebody else tied.', 'Silver, a little, sewn into a hem. It has been there for years.'], ring: ['A ring. It doesn’t want to come off, and then it does.', 'A ring on a string, round the neck. It’s too small for the finger.', 'A thin gold ring, worn flat on one side.'],
  bread: ['Bread, still warm. You eat it standing up.', 'Half a loaf, in a cloth. It was for two, by the way it’s cut.', 'Barley cake and an onion. You’re hungry. It’s good. That’s the worst of it.'], linen: ['A roll of clean linen. That’ll do for bandages.', 'A folded cloth, washed so often that it’s soft. It’ll tie up an arm.'],
  wine: ['A skin of wine, a third full. It takes the edge off.', 'Wine, and not the bad sort. You finish it.'], charm: ['A clay horse as long as your thumb. You take it, and don’t know why.', 'A bronze owl, for luck.', 'A lock of hair in a bit of cloth. You’ve taken that now, too.'], nothing: ['Nothing. Lint. Half a dried fig.', 'There’s nothing here but what a person stands up in.'],
};
/** what somebody of a trade is sure to have on him */
export const CARRIES: Partial<Record<string, readonly Find['id'][]>> = { baker: ['bread'], cook: ['bread'], fishwife: ['purse', 'bread'], cloth_seller: ['purse', 'linen'], weaver: ['linen'], washerwoman: ['linen'], healer: ['linen'], dicer: ['purse', 'charm'], beggar: ['nothing', 'charm'], captive: ['nothing'], high_king: ['ring'], old_king: ['ring', 'wine'], king_priam: ['ring'], helen: ['ring'], andromache: ['ring', 'charm'], cassandra: ['charm'], priestess: ['ring', 'charm'], quartermaster: ['purse'], armourer: ['purse'], smith: ['purse'], widow: ['ring'], piper: ['wine', 'purse'], old_man_wall: ['ring', 'charm'] };

// ---------------------------------------------------------------- the next time you come by
/** said to you, or near you, or only done. What stands in ( ) is done. */
export const AFTER: Record<'thanked' | 'wary' | 'feared' | 'hated', Two> = {
  thanked: [
    ['You’re the one who let him go. I heard. Good.', 'There’s soup. No, sit. Somebody said that you’d put it away again.', 'My cousin’s alive. He says it was you who didn’t.', 'He told us you’d the point at his neck, and then you hadn’t. I’d like to shake that hand.', '(He moves up on the bench, and says nothing about it.)', 'They say you walked off. It’s not nothing, walking off.'],
    ['You could have, and you didn’t. She told the whole street.', 'Here. Take one. No, they’re only figs. Take two.', 'My mother lights a lamp for you. She doesn’t know your name, so she says “that one”.', 'He’s back at his bench. He shakes a little. He’s back at his bench.', '(A woman touches your sleeve as you go by, and is gone.)', 'You’ll be the one. I’d thought you’d be taller.'],
  ],
  wary: [
    ['(He goes on with what he was doing, on the other side of the fire.)', 'I’m not saying it was you.', 'You’re all right, are you? Today?', '(Somebody moves his bowl away from the edge, and himself.)', 'Hands where I can see them. I’m joking. I’m not.', 'There was some trouble. You’ll have heard. You’d have been there.', '(Two of them stop talking until you’re past.)', 'Keep it on your belt, eh? There’s a good man.'],
    ['(She calls the children in. It isn’t late.)', 'We’ve had somebody going about with a sword. You’ll want to be careful.', 'You won’t take that out in here, will you?', '(He steps back into his doorway to let you by. The street’s quite wide enough.)', 'I don’t know anything. I didn’t see anything.', '(Somebody crosses over.)', 'Good day. Good day. Go on by. Good day.', 'It’s only that one doesn’t know, any more, does one?'],
  ],
  feared: [
    ['(He gets up, and leaves his supper.)', 'Take what you like. I’m not stopping you. Nobody’s stopping you.', '(It goes quiet along the ropes, one fire after another.)', 'Don’t look at him. Look at the pot. Look at the pot.', 'I’ve told them that I never saw your face. I haven’t. Have I?', '(Somebody’s hand goes to a tent-pole, and stays there.)', 'He was going home. He’d drawn the lot for it. You’re not to know that.', '(They’ve set a man to sleep across the door.)'],
    ['(The bolt goes home before you reach the step.)', 'We’re shut. We’re shut. We’ve nothing left.', '(A shutter closes; and behind it somebody goes on breathing.)', 'Not me. I’ve two little ones. Please.', 'That’s him. Don’t point.', '(She picks up her basket, and leaves the oil.)', 'He was at the well every morning. I still look for him.', '(They have washed the stones. You can see where.)'],
  ],
  hated: [
    ['(He spits. It lands a hand from your foot; he took care over that.)', 'I’ll be next to you in the line, one day. I’ll be just behind you.', 'That’s his cup you’re standing by. Get away from it.', 'We came here to kill Trojans. What did you come for?', '(Nobody gets up. They all just turn, a little, so that you’ve only backs.)', 'You’ve a nerve. I’ll say that. You’ve a nerve.', '(A stone comes over the ropes. It isn’t a big one.)', 'His brother’s been asking which tent’s yours. I told him.', 'Sleep well. I should think you don’t.', 'If you’re hurt out there, don’t shout. That’s all. Don’t shout.'],
    ['(She spits, and pulls the cloth across her face, and stands her ground.)', 'The other ones have to get over a wall to do it.', 'There’s his mother. Go on. Go and say good day to her.', '(Somebody has scratched something on the wall. You know the name.)', 'I hope they come in. I do. I hope they come in, and find you first.', 'You’ll not buy so much as an onion in this street.', '(A pot comes down from a roof, and bursts beside you. Nobody’s up there when you look.)', 'My boy asked me who you were. I told him: look well.', '(They don’t run now. They stand in the doors, and count you.)', 'Priam should know what he’s keeping behind his wall.'],
  ],
};
/** from behind the counter */
export const SHUT: Two = [['Not for you.', 'I’m closed. The fire’s lit, and I’m closed.', 'I’ve lost my voice. Try somebody that you haven’t been near.', '(He turns the pot round, so that the handle’s on his side.)', 'I’d sooner feed the dog; and I don’t like the dog.', 'You’ve had all the talk out of me that you’ll get.'], ['We’re shut.', 'I’ve nothing for you. That there is for people.', '(She lays a cloth over the things, and her hands on the cloth.)', 'Your money’s good. It’s the rest of you.', 'Go and ask somebody who wasn’t here.', 'I’ll have to ask you to step away from the bread.']];
/** when somebody’s place is empty */
export const EMPTY: Two = [['Nobody’s taken his place by the fire. His things are still there, in a row.', 'There’s a gap here, where somebody used to talk to you.'], ['There’s a cloth over the stall, and a lamp on the cloth.', 'Somebody has swept this doorstep, and nobody’s sitting on it.']];
/** The same said of a woman. */
export const ofHer = (s: string) => s.replace(/\b(He|he|Him|him|His|his|man)\b/g, (w) => ({ He: 'She', he: 'she', Him: 'Her', him: 'her', His: 'Her', his: 'her', man: 'woman' })[w]!);
