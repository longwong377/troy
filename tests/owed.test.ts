import assert from 'node:assert/strict';
import test from 'node:test';
import { dueToday, enter, friendAt, reckon } from '../src/game/owed.ts';
import { GATE, HOW, KIN, LET } from '../src/game/lore/owed.ts';
import type { WarState } from '../src/game/longwar.ts';
import type { RunRecord } from '../src/game/deeds.ts';

const man = (name: string, side = 'trojan') => ({ name, parent: 'Eumelus', town: 'Thebe', side, people: 'Trojan', weapon: 'spear' });
const war = (day = 3) => ({ side: 0, day, seed: 5, spared: 0, you: man('Medon', 'achaean') }) as unknown as WarState;
test('the ones who come back are the ones worth remembering', () => {
  const w = war(), deeds = [{ kind: 'kill', who: man('A') }, { kind: 'behead', who: man('B') }, { kind: 'execute', who: man('C') }, { kind: 'spared', who: man('D') }, { kind: 'execute', who: man('E', 'achaean') }, { kind: 'behead', who: { ...man('Hector'), hero: true } }]; enter(w, { deeds, where: 'the ford' } as unknown as RunRecord);
  assert.deepEqual(w.owed!.map((q) => q.who.name), ['D', 'C', 'B']); assert.match(friendAt(w)!, /^D is one of the guards/); assert.equal(dueToday(w), null, 'nobody hears of it the next day'); let n = 0; for (w.day = 6; w.day < 60; w.day++) if (dueToday(w)) n++; assert.ok(n > 12 && n < 40, `${n}`); for (let i = 0; i < 9; i++) enter(w, { deeds, where: 'the ford' } as unknown as RunRecord); assert.ok(w.owed!.length <= 14); assert.equal(typeof reckon, 'function');
});
test('and what they say is in order', () => { const all: string[] = []; const walk = (o: unknown): void => { if (typeof o === 'string') all.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; [HOW, KIN, LET, GATE].forEach(walk); for (const t of all) { assert.ok(!/['"]|undefined/.test(t), t); assert.ok(!t.replace(/%[nywhdk]/g, '').includes('%'), t); } });
