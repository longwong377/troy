// What is remembered about the player rather than about any one life. Each is a plain question put to the save, so that none can be missed or given twice.
import { markOf, mastered, TRIALS } from './lore/masters.ts';
import { EPISODES } from './lore/episodes.ts';
import type { DeedKind, RunRecord } from './deeds.ts';
import type { Save } from './settings.ts';

export interface Honour { id: string; name: string; /** how it is come by */ line: string; /** nothing is said of it until it is won */ hidden?: boolean; ok: (s: Save, r: RunRecord | null) => boolean }
const did = (r: RunRecord | null, k: DeedKind, n = 1) => !!r && r.deeds.filter((d) => d.kind === k).length >= n, any = (s: Save, r: RunRecord | null, k: DeedKind, n = 1) => did(r, k, n) || s.jars.some((j) => did(j.rec, k, n)), won = (s: Save, r: RunRecord | null, f: (r: RunRecord) => boolean) => [r, ...s.jars.map((j) => j.rec)].some((q) => !!q && q.won === true && f(q)), sung = (s: Save, id: string) => id in s.song;
const DEAR = ['veteran', 'hero', 'gods'];
export const HONOURS: Honour[] = [
  { id: 'lesson', name: 'Ten things', line: 'Learn what Arneus has to teach.', ok: (s) => s.lesson },
  { id: 'first_blood', name: 'Somebody’s son', line: 'Kill a man.', ok: (s) => s.kills >= 1 },
  { id: 'hundred', name: 'The names run together', line: 'Kill a hundred.', ok: (s) => s.kills >= 100 },
  { id: 'thousand', name: 'The river complains', line: 'Kill a thousand.', ok: (s) => s.kills >= 1000 },
  { id: 'fallen', name: 'Who comes next', line: 'Die, and be somebody else.', ok: (s) => s.deaths >= 1 },
  { id: 'answer', name: 'That one', line: 'Turn a blow and kill with the answer.', ok: (s, r) => any(s, r, 'riposte') },
  { id: 'answers', name: 'A conversation', line: 'Do it five times in one life’s telling.', ok: (s, r) => any(s, r, 'riposte', 5) },
  { id: 'leap', name: 'From above', line: 'Kill a man out of a leap.', ok: (s, r) => any(s, r, 'leap') },
  { id: 'throw', name: 'It flew, and was glad', line: 'Kill a man with something thrown.', ok: (s, r) => any(s, r, 'throw') },
  { id: 'shot', name: 'A long way off', line: 'Kill a man with an arrow.', ok: (s, r) => any(s, r, 'shot') },
  { id: 'hands', name: 'Nothing in them', line: 'Kill a man with your bare hands.', ok: (s, r) => any(s, r, 'barehands') },
  { id: 'rim', name: 'What a shield is for', line: 'Kill a man with your shield.', ok: (s, r) => any(s, r, 'shieldkill') },
  { id: 'mercy', name: 'He was somebody’s guest once', line: 'Let a man live who had given up.', ok: (s, r) => any(s, r, 'spared') },
  { id: 'mercies', name: 'Enough', line: 'Let three men live in one day.', ok: (s, r) => any(s, r, 'spared', 3) },
  { id: 'duel', name: 'Between the lines', line: 'Win a fight that both hosts stopped to watch.', ok: (s, r) => any(s, r, 'duel_won') },
  { id: 'glory', name: 'Aristeia', line: 'Have your hour.', ok: (s, r) => any(s, r, 'aristeia') },
  { id: 'body', name: 'Not to the dogs', line: 'Bring a friend’s body back.', ok: (s, r) => any(s, r, 'body_won') },
  { id: 'host', name: 'They ran', line: 'Break a host in the open field.', ok: (s, r) => won(s, r, (q) => q.mode === 'ares') },
  { id: 'whole', name: 'One man, one morning', line: 'Win a battle without dying in it.', ok: (s, r) => won(s, r, (q) => q.mode === 'ares' && q.lives.length === 1) },
  { id: 'ten', name: 'Whoever comes next', line: 'Win five single combats, one after another.', ok: (s) => s.best.duels >= 5 },
  { id: 'hard', name: 'Without a god', line: 'Win a battle at one of the three hardest settings.', ok: (s, r) => won(s, r, (q) => DEAR.includes(q.difficulty) && q.mode === 'ares') },
  { id: 'wine', name: 'Everyone has a story', line: 'Speak with twelve different people.', ok: (s) => s.met.length >= 12 },
  { id: 'look', name: 'Things left lying', line: 'Look closely at twenty things.', ok: (s) => s.seen.length >= 20 },
  { id: 'contest', name: 'For the dead man’s sake', line: 'Win a race or a contest.', ok: (s, r) => any(s, r, 'race_won') || any(s, r, 'contest_won') },
  { id: 'shelf', name: 'A shelf of them', line: 'Keep ten jars.', ok: (s) => s.jars.length >= 10 },
  { id: 'sand', name: 'Over the side', line: 'Sing of the landing.', ok: (s) => sung(s, 'landing') },
  { id: 'armour', name: 'It fitted him', line: 'Sing of the borrowed armour.', ok: (s) => sung(s, 'borrowed_armour') },
  { id: 'gate', name: 'Three times round', line: 'Sing of the gate.', ok: (s) => sung(s, 'gate') },
  { id: 'king', name: 'The old man’s hands', line: 'Sing of the king who came at night.', ok: (s) => sung(s, 'old_king') },
  { id: 'horse', name: 'It was hollow', line: 'Sing of the horse.', ok: (s) => sung(s, 'horse') },
  { id: 'all', name: 'The whole song', line: 'Sing every part of it.', ok: (s) => EPISODES.every((e) => e.id === 'sack_in' || e.id === 'sack_out' || e.id in s.song) && (sung(s, 'sack_in') || sung(s, 'sack_out')) },
  { id: 'both', name: 'From both sides of the wall', line: 'See the city fall from inside, and from outside.', ok: (s) => sung(s, 'sack_in') && sung(s, 'sack_out') },
  { id: 'war', name: 'Ten days of it', line: 'Live through ten days of the long war.', ok: (s) => s.best.days >= 10 },
  { id: 'war_end', name: 'It stopped', line: 'See the end of a long war.', ok: (s) => (s.wars ?? 0) >= 1 },
  { id: 'war_ends', name: 'Ways to stop', line: 'See five different ends of the long war.', ok: (s) => (s.ends ?? []).length >= 5 },
  { id: 'peace', name: 'Under the oak', line: 'End the long war without anyone winning it.', hidden: true, ok: (s) => (s.ends ?? []).some((q) => q.startsWith('oak')) },
  { id: 'debt', name: 'Paid', line: 'Finish what a dead man left you to do.', ok: (s) => (s.debts ?? 0) >= 1 },
  { id: 'burdens', name: 'Mule', line: 'Win a long war with three burdens.', ok: (s) => (s.best.burden ?? 0) >= 3 },
  { id: 'master', name: 'Shown', line: 'Do all three of one master’s trials.', ok: (s) => mastered(s.masters).length >= 1 },
  { id: 'masters', name: 'Nobody left to ask', line: 'Do all thirty-nine.', ok: (s) => mastered(s.masters).length >= 13 },
  { id: 'gold', name: 'Before the shadow got there', line: 'Do ten of the masters’ trials in gold.', ok: (s) => TRIALS.filter((t) => markOf(t, s.masters?.[t.id]) === 3).length >= 10 },
  { id: 'all_burdens', name: 'Ten Years of It', line: 'Win a long war with all ten.', ok: (s) => (s.best.burden ?? 0) >= 10 },
];
/** Whatever is newly deserved, written down as it is found. */
export function earned(s: Save, r: RunRecord | null): Honour[] { const o: Honour[] = []; for (const h of HONOURS) if (!s.honours.includes(h.id)) { let ok = false; try { ok = h.ok(s, r); } catch { /* a record from an older game */ } if (ok) { s.honours.push(h.id); o.push(h); } } return o; }
