// What you did comes back. Every choice in the Song is heard of again in a later part, from somebody who has no idea that it was you.
import { EPISODES } from './episodes.ts';

export interface Echo { mark: string; ep: string; beat: string; /** nobody: the singer says it */ who: string; say: string }
export const ECHOES: Echo[] = `
told | fire | gate |  | Two of the men in front of you are leading white horses, as though they'd bought them. You know whose they were. You find that you're looking at your belt.
lied | fire | gate | The man beside you | Somebody sent the clever one off to the fig tree, last night! In the dark! Straight into Aeneas! I'd like to shake that man's hand.
silent | fire | ditch | The man beside you | They got the Thracians, last night, every one. Some boy talked. Well, I'd have talked.
shouted | sheep | vote | Nestor | You're too patient, all of you. My boy would have told them that they were old fools. He told me.
asked | sheep | vote | Nestor | He asked me to go for help. He was always very considerate. I've been thinking about that.
waved | sheep | morning |  | A mare is standing among the sheep, quite calm. Someone has let her out. She's looking up the beach, as if there might be somebody.
water | bad_foot | trail | Odysseus | Your father? They say that somebody gave him a drink, at the end. One of theirs. We never learned who. I'd have liked to thank him.
sat | bad_foot | trail | Odysseus | Your father? They say he was sitting by the gate, talking to somebody about birds. I thought that you'd like to have that.
sorry | bad_foot | trail | Odysseus | Your father? He'd been laughing, they say. His face had. I've seen a good many, and I'd not seen that.
took | wooden_goddess | beggar | A beggar | I knew a man who took my hand when he'd sooner have broken it. I think about that hand. Is there any more of that cheese?
walked | wooden_goddess | beggar | A beggar | Nobody looks at a beggar's hand. You hold it out, and they go by. I had some practice, before.
spoke | wooden_goddess | beggar | A beggar | It isn't the ones who talk well, sir. I talk well. Look at me.
given | bad_foot | ship | Philoctetes | Teucer's woman, is it? No: Ajax's. She threw it in the sea? With her own hands? I'd like to meet her.
sat_down | bad_foot | ship | Philoctetes | He held them for a day, you say. All of them? Was it heavy? Well, somebody ought to have asked him.
teucer | bad_foot | ship | Philoctetes | So he sent for his brother. That's sense. I shouted for mine for a year or two, when the wind was right.
lied_home | horse | still | A man in the dark | Old Bad-foot's outside with the others. He won't come in with us. He says he's been in the dark with Odysseus before.
told_him | horse | still | A man in the dark | Is it true he told him to his face that he'd got fat? Move over. It's true.
half_true | horse | still | A man in the dark | Is that Achilles' son at the back? Why does he keep wiping his hands?
stayed | horse | mouth |  | Somebody's hand comes out of the dark, and finds your shoulder, and stays there. It's the boy's, Achilles' son's. He's done it before for somebody, you'd say.
took_bow | horse | mouth |  | Achilles' son is at the back, by himself. There's room for another man on each side of him, and nobody has taken it.
fed | horse | street | Odysseus | If you see a guard up there with a plain sort of face, who offers you cheese: you're to let him alone. That's an order.
turned | horse | street | Odysseus | Go close to the wall, and groan. No one stops a man who's groaning. I've tried it.
asked_scar | horse | street | Odysseus | If anyone asks you anything, don't tell him the truth, not even a bit at the front. I nearly died of it.
rang | sack_out | arms |  | People are coming out of their doors already dressed. They've slept like that ever since the bell. They look at one another, and nod.
carved | sack_out | arms | A woman | I'm going up for the goddess. Don't be silly. She weighs nothing, she's only wood.
kept | sack_out | arms | A neighbour | It's all right. It's all right, we've got the goddess! Haven't we?
horn_spared | fire | ditch | The man beside you | It was me who blew the horn, the day they came. One of them had me by the neck, and he let me run. I've never understood it.
horn_killed | games | spear | A child, behind the rope | What's that horn you've got? Can you play it? Go on. Play it.
gave_sword | games | wrestle | Ajax | That's a good sword he gave me. I don't like to wear it, now. I don't like to leave it at home, either.
kept_sword | gate | stand | Hector | I fought the big one until it was dark, and we went home to supper. I would have liked it to be like that.
husband_drag | borrowed_armour | ditch | An Achaean | Do it the way Menelaus did! Get hold of the hat, and pull!
husband_sword | borrowed_armour | ditch | An Achaean | Don't stop to make a neat end of it! Menelaus stopped!
woke_rower | games | race | An old rower | One of them kicked me awake, the night of the fire. I look for his feet, you know. I'd know him by the sandals.
left_rower | games | bow |  | There is an oar standing on the dune, with nobody's name on it. He had been asleep, they say. You were told about it at supper, and passed the bread.
kept_promise | gate | call | Automedon | He was on his way back to you. I want you to know that. He had turned round.
broke_promise | gate | call | Automedon | Three times he had his hand on the top of it. I thought that somebody should tell you.
pulled_enemy | sack_out | street | A Myrmidon | You. From the river. ...That end's shut. Go down by the potter's. Go on, I haven't seen you.
let_sink | sack_out | cistern |  | There is water down here, a good way below, being busy. You find that you've stopped to listen to it.
body_dragged | old_king | camp |  | In the sand there are two ruts, going round and round a mound. You don't ask anybody what made them.
body_left | old_king | camp | A man at a fire | Never laid a hand on him, after. He only goes and looks. I'd sooner he shouted.
spoke_father | queen | him | Achilles | I've a father who goes out in the evening to look at the road. Hasn't yours?
kissed_hands | queen | him |  | Before he picks up the spear he looks at his own hands, back and front, as if somebody had left something on them.
freed_dove | horse | light |  | On the roof of the gate-house something white is asleep, with a bit of thread round its foot.
shot_dove | horse | street | A drunken man | There were doves on that roof. All these years there were doves. Who'd eat a dove?
queen_unhelmed | horse | still | A man in the dark | He'd have come with us, if he'd lived. He was never right again, after she took that helmet off.
queen_fought | horse | still | A man in the dark | I'd rather have the Amazon back. You could see her coming.
bound_guard | sack_in | bell |  | A man with big hands goes by you, against the crowd, with a cut rope on his wrist and a child on his arm. He knows you. He doesn't stop.
killed_guard | sack_in | bell | An Achaean | Did you see the old fellow under the gate? Somebody had put a cloak over him. Like putting a child to bed.
door_shut | sack_out | reeds | A woman | One of them opened my door, and looked at us, and told the others there was nobody. And afterwards he knocked. Twice.
door_held | sack_out | reeds | A woman | One of them stood in front of my door until it was quiet. I only ever saw his back.
door_passed | sack_out | reeds | An old man | Has anybody seen the woman from the corner house? She had four with her. Anybody?
`.trim().split('\n').map((l) => { const [mark, ep, beat, who, ...s] = l.split(' | ').map((x) => x.trim()); return { mark, ep, beat, who, say: s.join(' | ').replace(/'/g, '’') }; });

/** Where a thing was done: the title of the part it happened in. */
export const whence = (mark: string): string => EPISODES.find((e) => e.choices.some((c) => c.options.some((o) => o.id === mark)))?.title ?? '';
export const echoesOf = (ep: string, beat: string, marks: ReadonlySet<string>): Echo[] => ECHOES.filter((e) => e.ep === ep && e.beat === beat && marks.has(e.mark));
