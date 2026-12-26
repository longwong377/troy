// What is said when one of the great ones doesn't come back: first by his own side, and then by the other.
import type { HeroId } from './names.ts';
import type { Side } from '../deeds.ts';
type Pair = readonly [own: string, other: string];
export const DEATHS: Partial<Record<HeroId, Pair>> = {
  achilles: ['Achilles is dead. Men wept in the open when they heard it. We’ve lost the best fighter we had, and nobody can take his place.', 'Achilles is dead. For ten years we were afraid of him, and now he’s gone. People came out into the streets to thank the gods.'],
  patroclus: ['Patroclus is dead. He was kind to everyone, and the whole camp is grieving. Those who loved him want blood for it.', 'Patroclus is dead. He fought bravely, and he was a decent man. The Greeks will want revenge.'],
  ajax: ['Ajax is dead. When the line broke, he was the one who held it. We don’t know who can do that now.', 'Ajax is dead. We could never break the Greek line while he stood in it. Now we can.'],
  odysseus: ['Odysseus is dead. We’ve lost the man who planned this war. If he had a way into Troy, he took it with him.', 'Odysseus is dead. He was the most dangerous mind they had. The guards on the gate have been doubled, in case it’s a trick.'],
  diomedes: ['Diomedes is dead. He was the youngest of the kings, and he never once stepped back. The men are shaken.', 'Diomedes is dead. He killed more of us than anyone but Achilles. Tonight our widows have some justice.'],
  menelaus: ['Menelaus is dead. We came here to win back his wife. The men are asking what we’re fighting for now.', 'Menelaus is dead. Helen wept when they told her. Some people hoped that the Greeks would go home, but their fires are still burning.'],
  agamemnon: ['Agamemnon is dead. The army has no commander tonight, and the kings are already arguing over who will lead it.', 'Agamemnon is dead. We killed the king who brought this army here. But his army is still outside the wall.'],
  hector: ['Hector is dead. The whole city is mourning. He led us for ten years, and he kept us alive. We don’t know how we’ll stand without him.', 'Hector is dead. The Trojans have lost their commander and their best man. Troy can fall now.'],
  paris: ['Paris is dead. Many people blamed him for this war. His family is mourning him all the same.', 'Paris is dead. He started this war, and he won’t see the end of it. Not many of us are sorry.'],
  aeneas: ['Aeneas is lost. We saw him fall, and we can’t find his body. The Dardanians have lost their leader.', 'Aeneas has fallen. We saw him go down, but the Trojans got to him before we could take his armour.'],
  sarpedon: ['Sarpedon is dead. He came from Lycia to help us when he didn’t have to. His men are washing his body. They’ll take him home.', 'Sarpedon is dead. The Lycians have lost their king. They were the best of Troy’s allies.'],
  penthesilea: ['Penthesilea is dead. Her women carried her in through the gate. She came here to help us, and it cost her life.', 'Penthesilea is dead. She killed a lot of our men before she fell. We gave her body back with honour.'],
  memnon: ['Memnon is dead. He marched across the world to help us. His men sang for him all night.', 'Memnon is dead. Troy’s last great ally is gone. His army will go home now.'],
};
/** They fall between one part of the war and the next, and not in front of you. */
export const WINTER: Readonly<Record<Side, string>> = { achaean: 'Others were killed in fighting that you didn’t see.', trojan: 'Others were killed in fighting that you didn’t see.' };
export const YOU: readonly string[] = ['You killed him. Everyone knows it.', 'You’re the one who killed him. The men make way for you.', 'You killed him with your own hand. The enemy will remember your name.'];
export const LAID: readonly string[] = ['{n} was badly wounded and carried off the field. He’ll be back in a few days.', '{n} was cut down, but his men got him away alive. He’ll fight again.', '{n} was wounded today. The healers say that he’ll live, but he can’t fight for some days.'];
/** Somebody has to say what the dead man would have said. */
export const INSTEAD: Readonly<Record<Side, readonly (readonly [by: string, line: string])[]>> = {
  achaean: [['Nestor', 'This was {n}’s plan. He’s dead, but the plan is still good. Will you do it?'], ['Talthybius the herald', '{n} should be asking you this. He’s dead, so I’m asking.'], ['Idomeneus', 'With {n} dead, somebody has to give the orders. I’m giving this one to you.'], ['Thersites', '{n} is dead, and you’re all standing about. The work still has to be done.']],
  trojan: [['Polydamas', '{n} planned this before he died. I think he was right. We should do it.'], ['Antenor', '{n} would have asked you himself. He can’t, so I’m asking you.'], ['Deiphobus', 'I’m not {n}. I know that. But this has to be done, and I need you.'], ['Helenus', '{n} trusted you. So do I. This has to be done today.']],
};
