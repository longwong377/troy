// What you did comes back. Every choice in the Song is heard of again in a later part, from somebody who has no idea that it was you.
import { EPISODES } from './episodes.ts';

export interface Echo { mark: string; ep: string; beat: string; /** nobody: the singer says it */ who: string; say: string }
export const ECHOES: Echo[] = `
told | fire | gate |  | Two Greeks in front of you are leading white horses. They're the Thracian king's. The enemy found his camp because you told them where it was.
lied | fire | gate | The man beside you | One of our scouts lied to Odysseus last night. Sent him straight into Aeneas's men. I'd like to thank that scout.
silent | fire | ditch | The man beside you | They killed the Thracian king and his men last night, in their sleep. They caught one of our scouts. He told them nothing.
shouted | sheep | vote | Nestor | My son called me an old fool, to make me leave him and save myself. Those were his last words to me.
asked | sheep | vote | Nestor | My son sent me to fetch help. He knew it would come too late. He only wanted me out of there.
waved | sheep | morning |  | Nestor's mare is wandering loose among the sheep. Antilochus died holding off Memnon so that she could carry his father to safety.
water | bad_foot | trail | Odysseus | Your father didn't die alone. One of the Trojans gave him water. I never learned who. I'd thank him if I could.
sat | bad_foot | trail | Odysseus | Your father didn't die alone. One of the Trojans sat with him by the gate until it was over.
sorry | bad_foot | trail | Odysseus | Your father talked with a Trojan before he died. About Hector, they say. There was no hatred left in him.
took | wooden_goddess | beggar | A beggar | Ajax shook my hand, though he hated me for beating him. By morning he'd lost his mind. I should have seen it coming.
walked | wooden_goddess | beggar | A beggar | I once held out my hand to a brave man, and he walked past it. That night he lost his mind. I did that to him.
spoke | wooden_goddess | beggar | A beggar | I beat a better man once, because I could talk and he couldn't. It drove him out of his mind.
given | bad_foot | ship | Philoctetes | Ajax gave his sword to his wife? Then he knew what he might have done with it. That took courage.
sat_down | bad_foot | ship | Philoctetes | Ajax held the ships for a whole day, alone? And the kings let him think that he was worth nothing?
teucer | bad_foot | ship | Philoctetes | Ajax sent for his brother that morning. He had someone to send for. I had ten years here with nobody.
lied_home | horse | still | A man in the dark | Philoctetes won't sit near us. Achilles' son told him he was going home, and brought him here instead.
told_him | horse | still | A man in the dark | Achilles' son told Philoctetes the truth, and he came anyway. He's outside with the army now, with his bow.
half_true | horse | still | A man in the dark | Achilles' son tricked Philoctetes into coming here. He hasn't slept well since.
stayed | horse | mouth |  | Achilles' son puts a hand on your shoulder to steady you. He did the same for Philoctetes on the island.
took_bow | horse | mouth |  | Achilles' son sits at the back, alone. The men know that he took a sick man's bow and left him lying there.
fed | horse | street | Odysseus | One of the temple guards shared his food with me when I came here as a beggar. If you see him, let him live. That's an order.
turned | horse | street | Odysseus | A temple guard sent me away when I came here as a beggar. He never looked at me twice. Keep your head down, and they won't look at you either.
asked_scar | horse | street | Odysseus | If a guard stops you, say as little as you can. One of them asked about my scar, and I nearly gave myself away.
rang | sack_out | arms |  | People are already coming out with weapons. They've slept in their clothes since you warned them that the goddess was stolen.
carved | sack_out | arms | A woman | I'm going back for the goddess! She has always protected us! I can't leave her!
kept | sack_out | arms | A neighbour | The goddess is still in her temple! The city can't fall while she's there!
horn_spared | fire | ditch | The man beside you | I blew the horn the day they landed. One of them caught me, and let me go. I've never known why.
horn_killed | games | spear | A soldier | That's the horn you took from the old man on the first day, isn't it? He never had a chance.
gave_sword | games | wrestle | Ajax | Hector gave me this sword after we fought. Now Hector's dead, and I'm still carrying it.
kept_sword | gate | stand | Hector | Ajax and I fought until dark, and then we both went home. It won't be like that with you, will it?
husband_drag | borrowed_armour | ditch | A Greek | Don't let them get away! Drag them back, like Menelaus did with Paris!
husband_sword | borrowed_armour | ditch | A Greek | Don't stop to finish them off! That's how Menelaus lost Paris!
woke_rower | games | race | An old rower | I was asleep on the ship when the Trojans set fire to it. One of them woke me and let me run. He saved my life.
left_rower | games | bow |  | An oar stands over a grave on the dune. An old rower is buried there. He was asleep on the ship when the Trojans burned it.
kept_promise | gate | call | Automedon | Patroclus kept his promise. He'd turned back when Hector caught him. I thought you should know.
broke_promise | gate | call | Automedon | Patroclus was at the wall when he died. He thought he could take the city by himself. I should have stopped him.
pulled_enemy | sack_out | street | A Myrmidon | You! You pulled me out of the river. ... That street's blocked. Go by the potters' quarter. Go, before they see you!
let_sink | sack_out | cistern |  | The sound of the water brings it back. The Myrmidon held out his hand to you in the river, and you let him drown.
body_dragged | old_king | camp |  | Chariot tracks run round and round a burial mound. This is where Achilles drags your son's body, every morning.
body_left | old_king | camp | A man at a fire | Achilles hasn't touched Hector's body. He goes out every morning and stands over it. He won't talk to anyone.
spoke_father | queen | him | Achilles | My father is old, and he'll never see me again. You have people waiting for you. Go home to them.
kissed_hands | queen | him |  | Achilles hesitates before he picks up his spear. An old man kissed those hands, and begged him for his son's body.
freed_dove | horse | light |  | A white dove is asleep on the gatehouse roof, with a cut thread on its foot. It's the one you set free at the games.
shot_dove | horse | street | A drunken man | It's over! They've gone! Ten years, and we're still alive!
queen_unhelmed | horse | still | A man in the dark | Achilles was never the same after he killed the Amazon queen. He'd seen her face.
queen_fought | horse | still | A man in the dark | The Amazon queen nearly killed Achilles, you know. She fought him to the end. She never asked for mercy.
bound_guard | sack_in | bell |  | The gate guard runs past you with a cut rope on his wrist, leading a child to safety. You're the one who let him live.
killed_guard | sack_in | bell | A Greek | There's an old guard dead under the gate. Somebody cut his throat while he slept. That's how we got in.
door_shut | sack_out | reeds | A woman | One of them opened my door and saw us. He told the others that the house was empty. He saved my children.
door_held | sack_out | reeds | A woman | One of them stood in front of my door and wouldn't let the others in. My children are alive because of him.
door_passed | sack_out | reeds | An old man | Has anyone seen the woman from the corner house? She had four children with her. Please, has anyone seen them?
`.trim().split('\n').map((l) => { const [mark, ep, beat, who, ...s] = l.split(' | ').map((x) => x.trim()); return { mark, ep, beat, who, say: s.join(' | ').replace(/'/g, '’') }; });

/** Where a thing was done: the title of the part it happened in. */
export const whence = (mark: string): string => EPISODES.find((e) => e.choices.some((c) => c.options.some((o) => o.id === mark)))?.title ?? '';
export const echoesOf = (ep: string, beat: string, marks: ReadonlySet<string>): Echo[] => ECHOES.filter((e) => e.ep === ep && e.beat === beat && marks.has(e.mark));
