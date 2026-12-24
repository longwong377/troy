import assert from 'node:assert/strict';
import { test } from 'node:test';

// A stand-in for the window's own files, so that writes can be made to fail.
let ok = true, disk = ''; (globalThis as Record<string, unknown>).kleosHost = { read: () => null, write: (_k: string, v: string) => { if (ok) disk = v; return ok; }, quit() {} };
test('a write that fails costs nothing', async () => {
  const { mend, storeSave } = await import('../src/game/settings.ts'), s = mend({}); s.jars = Array.from({ length: 20 }, (_, i) => ({ rec: { lives: [], deeds: [] }, poem: {}, art: '', at: i, hands: '' })) as never;
  ok = false; for (let i = 0; i < 60; i++) assert.equal(storeSave(s), 'failed'); assert.equal(s.jars.length, 20); ok = true; assert.equal(storeSave(s), 'kept'); assert.equal(JSON.parse(disk).jars.length, 20);
});
