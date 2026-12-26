// What is remembered about the player rather than about any one life. Each is a plain question put to the save, so that none can be missed or given twice.
import { markOf, mastered, TRIALS } from './lore/masters.ts';
import { EPISODES } from './lore/episodes.ts';
import type { DeedKind, RunRecord } from './deeds.ts';
import type { Save } from './settings.ts';

export interface Honour { id: string; name: string; /** how it is come by */ line: string; /** nothing is said of it until it is won */ hidden?: boolean; ok: (s: Save, r: RunRecord | null) => boolean }
const did = (r: RunRecord | null, k: DeedKind, n = 1) => !!r && r.deeds.filter((d) => d.kind === k).length >= n, any = (s: Save, r: RunRecord | null, k: DeedKind, n = 1) => did(r, k, n) || s.jars.some((j) => did(j.rec, k, n)), won = (s: Save, r: RunRecord | null, f: (r: RunRecord) => boolean) => [r, ...s.jars.map((j) => j.rec)].some((q) => !!q && q.won === true && f(q)), sung = (s: Save, id: string) => id in s.song;
const DEAR = ['veteran', 'hero', 'gods'];
export const HONOURS: Honour[] = [
  { id: 'lesson', name: 'First Lessons', line: 'Finish the tutorial.', ok: (s) => s.lesson },
  { id: 'first_blood', name: 'First Blood', line: 'Kill an enemy.', ok: (s) => s.kills >= 1 },
  { id: 'hundred', name: 'A Hundred Dead', line: 'Kill a hundred enemies.', ok: (s) => s.kills >= 100 },
  { id: 'thousand', name: 'A Thousand Dead', line: 'Kill a thousand enemies.', ok: (s) => s.kills >= 1000 },
  { id: 'fallen', name: 'The Next Man', line: 'Die, and take the place of another soldier.', ok: (s) => s.deaths >= 1 },
  { id: 'answer', name: 'Counterattack', line: 'Block at the last moment and kill with your next blow.', ok: (s, r) => any(s, r, 'riposte') },
  { id: 'answers', name: 'Master of the Counter', line: 'Kill five enemies with counterattacks in one game.', ok: (s, r) => any(s, r, 'riposte', 5) },
  { id: 'leap', name: 'Death from Above', line: 'Kill an enemy from a leap.', ok: (s, r) => any(s, r, 'leap') },
  { id: 'throw', name: 'A Good Throw', line: 'Kill an enemy with a thrown weapon.', ok: (s, r) => any(s, r, 'throw') },
  { id: 'shot', name: 'Archer', line: 'Kill an enemy with an arrow.', ok: (s, r) => any(s, r, 'shot') },
  { id: 'hands', name: 'Bare Hands', line: 'Kill an enemy with your bare hands.', ok: (s, r) => any(s, r, 'barehands') },
  { id: 'rim', name: 'Shield and All', line: 'Kill an enemy with your shield.', ok: (s, r) => any(s, r, 'shieldkill') },
  { id: 'mercy', name: 'Mercy', line: 'Spare an enemy who has surrendered.', ok: (s, r) => any(s, r, 'spared') },
  { id: 'mercies', name: 'Merciful', line: 'Spare three enemies in one game.', ok: (s, r) => any(s, r, 'spared', 3) },
  { id: 'duel', name: 'Champion', line: 'Win a duel in front of both armies.', ok: (s, r) => any(s, r, 'duel_won') },
  { id: 'glory', name: 'Aristeia', line: 'Fill your courage and unleash it with a war cry.', ok: (s, r) => any(s, r, 'aristeia') },
  { id: 'body', name: 'Leave No One Behind', line: 'Bring a fallen friend’s body back.', ok: (s, r) => any(s, r, 'body_won') },
  { id: 'host', name: 'Victory', line: 'Win a Quick Battle.', ok: (s, r) => won(s, r, (q) => q.mode === 'ares') },
  { id: 'whole', name: 'Survivor', line: 'Win a Quick Battle without dying.', ok: (s, r) => won(s, r, (q) => q.mode === 'ares' && q.lives.length === 1) },
  { id: 'ten', name: 'Five in a Row', line: 'Defeat five challengers in a row in Duel mode.', ok: (s) => s.best.duels >= 5 },
  { id: 'hard', name: 'Hard Won', line: 'Win a Quick Battle on Hard, Very Hard or Merciless.', ok: (s, r) => won(s, r, (q) => DEAR.includes(q.difficulty) && q.mode === 'ares') },
  { id: 'wine', name: 'Listener', line: 'Talk to twelve different people.', ok: (s) => s.met.length >= 12 },
  { id: 'look', name: 'Observer', line: 'Examine twenty things.', ok: (s) => s.seen.length >= 20 },
  { id: 'contest', name: 'Funeral Games', line: 'Win a race or a contest.', ok: (s, r) => any(s, r, 'race_won') || any(s, r, 'contest_won') },
  { id: 'shelf', name: 'Ten Lives', line: 'Collect ten jars in Past Lives.', ok: (s) => s.jars.length >= 10 },
  { id: 'sand', name: 'The Landing', line: 'Finish the landing on the beach in the story.', ok: (s) => sung(s, 'landing') },
  { id: 'armour', name: 'The Borrowed Armour', line: 'Finish the episode of Patroclus and Achilles’ armour in the story.', ok: (s) => sung(s, 'borrowed_armour') },
  { id: 'gate', name: 'Hector and Achilles', line: 'Finish the duel at the gate in the story.', ok: (s) => sung(s, 'gate') },
  { id: 'king', name: 'A Father’s Plea', line: 'Finish the episode in which Priam comes to Achilles.', ok: (s) => sung(s, 'old_king') },
  { id: 'horse', name: 'The Wooden Horse', line: 'Finish the episode of the wooden horse in the story.', ok: (s) => sung(s, 'horse') },
  { id: 'all', name: 'The Whole Story', line: 'Finish every episode of the story.', ok: (s) => EPISODES.every((e) => e.id === 'sack_in' || e.id === 'sack_out' || e.id in s.song) && (sung(s, 'sack_in') || sung(s, 'sack_out')) },
  { id: 'both', name: 'Both Sides of the Wall', line: 'See Troy fall both as a Greek and as a Trojan.', ok: (s) => sung(s, 'sack_in') && sung(s, 'sack_out') },
  { id: 'war', name: 'Ten Days of War', line: 'Survive ten days in a campaign.', ok: (s) => s.best.days >= 10 },
  { id: 'war_end', name: 'The War Is Over', line: 'Finish a campaign.', ok: (s) => (s.wars ?? 0) >= 1 },
  { id: 'war_ends', name: 'Many Endings', line: 'See five different campaign endings.', ok: (s) => (s.ends ?? []).length >= 5 },
  { id: 'peace', name: 'Peace', line: 'End a campaign in peace, with no winner.', hidden: true, ok: (s) => (s.ends ?? []).some((q) => q.startsWith('oak')) },
  { id: 'debt', name: 'Debt Paid', line: 'Fulfil a dead man’s oath in a campaign.', ok: (s) => (s.debts ?? 0) >= 1 },
  { id: 'burdens', name: 'Against the Odds', line: 'Win a campaign with three burdens switched on.', ok: (s) => (s.best.burden ?? 0) >= 3 },
  { id: 'master', name: 'Student', line: 'Complete all three trials of one master.', ok: (s) => mastered(s.masters).length >= 1 },
  { id: 'masters', name: 'Master of Arms', line: 'Complete all thirty-nine trials.', ok: (s) => mastered(s.masters).length >= 13 },
  { id: 'gold', name: 'Ten Golds', line: 'Win gold in ten of the masters’ trials.', ok: (s) => TRIALS.filter((t) => markOf(t, s.masters?.[t.id]) === 3).length >= 10 },
  { id: 'all_burdens', name: 'Impossible Odds', line: 'Win a campaign with all ten burdens switched on.', ok: (s) => (s.best.burden ?? 0) >= 10 },
];
/** Whatever is newly deserved, written down as it is found. */
export function earned(s: Save, r: RunRecord | null): Honour[] { const o: Honour[] = []; for (const h of HONOURS) if (!s.honours.includes(h.id)) { let ok = false; try { ok = h.ok(s, r); } catch { /* a record from an older game */ } if (ok) { s.honours.push(h.id); o.push(h); } } return o; }
