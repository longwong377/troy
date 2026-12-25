// What you did comes back. Every choice in the Song is heard of again in a later part, from somebody who has no idea that it was you.
import { EPISODES } from './episodes.ts';

export interface Echo { mark: string; ep: string; beat: string; /** nobody: the singer says it */ who: string; say: string }
export const ECHOES: Echo[] = `
horn_spared | fire | ditch | The man beside you | It was me who blew the horn, the day they came. One of them had me by the neck, and he let me run. I've never understood it.
horn_killed | games | spear | A boy | What's that horn you've got? Can you play it? Go on. Play it.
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
