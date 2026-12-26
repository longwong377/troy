// The words that go with two horses and a floor made of straps.
type Look = { paint?: [number, number, number]; device?: string; coat?: 'bay' | 'black' | 'grey' | 'dun'; gilt?: boolean };
interface Side { todo: string; yours: Look; looks: Look[]; spilt: string; another: string; more: string; one: string[]; done: string }
export const CARS: { achaean: Side; trojan: Side } = {
  achaean: { todo: 'Destroy the Trojan chariots', yours: { paint: [1.3, 0.5, 0.35], device: 'boar', coat: 'bay' }, looks: [{ paint: [0.55, 0.75, 1.1], device: 'horse', coat: 'grey' }, { paint: [1.3, 1.1, 0.6], device: 'sun', coat: 'black' }, { paint: [0.8, 0.5, 0.9], device: 'horse', coat: 'dun' }],
    spilt: 'Your chariot has crashed. You’re on foot, and theirs are still out there.', another: 'One of our men is bringing you another chariot. Get to it.', more: 'More Trojan chariots are coming.', one: ['One chariot destroyed.', 'Another one down. Keep at them.', 'That one’s finished.'], done: 'All their chariots are destroyed. The Trojans have nothing left to run us down with.' },
  trojan: { todo: 'Destroy the Greek chariots', yours: { paint: [0.6, 0.75, 1.1], device: 'horse', coat: 'grey' }, looks: [{ paint: [1.3, 0.5, 0.35], device: 'boar', coat: 'bay' }, { paint: [1.2, 1, 0.7], device: 'lion', coat: 'black' }, { paint: [0.7, 0.9, 0.6], device: 'boar', coat: 'dun' }],
    spilt: 'Your chariot has crashed. You’re on foot, and theirs are still out there.', another: 'One of our men is bringing you another chariot. Get to it.', more: 'More Greek chariots are coming from the ships.', one: ['One chariot destroyed.', 'Another one down. Keep at them.', 'That one’s finished.'], done: 'All their chariots are destroyed. They’re cheering you from the wall.' },
};
interface Man { name: string; say: string; look: Look; bold: number }
export const RACE = {
  name: 'Chariot Race', line: 'Two laps. Turn left round each post.', text: 'Race three other chariots, twice round two posts. The track narrows in the middle, where only one chariot can pass at a time.', first: 'You’ve set the first time. Now beat it.', spilt: 'You were thrown from your chariot. The time doesn’t count.',
  todo: 'Finish first',
  passed: ['Get out of my way!', 'Hold your horses back! There’s no room here!', 'I’ll catch you at the post!', 'You’re going too fast! You’ll crash at the turn!'],
  men: [[
    { name: 'Antilochus', say: 'My horses aren’t the fastest here. I’ll beat you at the turns.', look: { paint: [0.9, 1, 0.6], coat: 'bay' }, bold: 1.0 }, { name: 'Eumelus', say: 'I have the best horses in the army. Try to keep up.', look: { paint: [1.2, 1.1, 0.9], coat: 'grey', gilt: true }, bold: 1.07 }, { name: 'Meriones', say: 'I’m no charioteer. But I won’t make it easy for you.', look: { paint: [0.7, 0.7, 0.8], coat: 'dun' }, bold: 0.9 }, { name: 'Menelaus', say: 'Stay out of my lane. I won’t be cheated again.', look: { paint: [1.3, 0.6, 0.4], coat: 'black' }, bold: 0.97 }, { name: 'Diomedes', say: 'I took these horses from Aeneas in battle. They’ve never lost.', look: { paint: [1.2, 0.5, 0.35], coat: 'grey' }, bold: 1.05 },
  ], [
    { name: 'Cebriones', say: 'I drive for my brother Hector. You won’t get past me.', look: { paint: [0.6, 0.75, 1.1], coat: 'grey' }, bold: 1.05 }, { name: 'Archeptolemus', say: 'I’ve driven through worse than this. Don’t fall behind.', look: { paint: [1.2, 1, 0.6], coat: 'bay' }, bold: 0.97 }, { name: 'Pandarus', say: 'I’m an archer, not a driver. I still mean to win.', look: { paint: [0.9, 0.6, 1], coat: 'dun' }, bold: 0.9 }, { name: 'Rhesus’ man', say: 'My king bred these horses. He’d have wanted them to win.', look: { paint: [1.3, 1.2, 1], coat: 'grey', gilt: true }, bold: 1.07 }, { name: 'Asius', say: 'I won’t slow down for the turn. Will you?', look: { paint: [1.3, 0.55, 0.4], coat: 'black' }, bold: 1.0 },
  ]] as Man[][],
};
