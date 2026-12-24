// node --test tests/save.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map<string, string>(); let full = false;
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { if (full && v.length > 400) throw Object.assign(new Error('no room'), { name: 'QuotaExceededError' }); store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
const { defaults, loadSettings, loadSave, mend, storeSave } = await import('../src/game/settings.ts');

test('a torn or foreign save never stops the game', () => {
  for (const bad of [null, undefined, 3, 'x', [], {}, { jars: 'no', song: [], seen: {}, best: 4, war: 'x', at: { id: 9 } }, { jars: [null, 1, {}, { rec: {} }], kills: 'many', deaths: NaN }]) { const s = mend(bad as never); assert.ok(Array.isArray(s.jars) && s.jars.length === 0); assert.ok(Array.isArray(s.seen) && Array.isArray(s.met) && Array.isArray(s.lines)); assert.equal(typeof s.kills, 'number'); assert.ok(Number.isFinite(s.kills) && Number.isFinite(s.deaths) && Number.isFinite(s.best.days)); assert.equal(s.war, null); assert.equal(s.at, null); }
  store.set('kleos.save', '{"jars":[{'); assert.equal(loadSave().jars.length, 0);
});
test('what was good in a save is kept', () => {
  const s = mend({ kills: 12, song: { landing: 'won', x: 3 as never }, seen: ['a', 4 as never], at: { id: 'river', beat: 2 }, lesson: true }); assert.equal(s.kills, 12); assert.deepEqual(s.song, { landing: 'won' }); assert.deepEqual(s.seen, ['a']); assert.deepEqual(s.at, { id: 'river', beat: 2 }); assert.equal(s.lesson, true);
});
test('settings of the wrong kind fall back one by one', () => {
  const d = defaults(); store.set('kleos.settings', JSON.stringify({ v: d.v, fov: 'wide', gore: 0, master: 0.3, marks: 'yes' })); const s = loadSettings(); assert.equal(s.fov, d.fov); assert.equal(s.gore, 0); assert.equal(s.master, 0.3); assert.equal(s.marks, d.marks); store.set('kleos.settings', '¿'); assert.equal(loadSettings().fov, d.fov);
});
test('the oldest jars go when there is no room, and the rest is saved', () => {
  const jar = (i: number) => ({ rec: { lives: [], deeds: [], n: i, pad: 'x'.repeat(120) }, poem: {} }), s = mend({ kills: 5 }); s.jars = Array.from({ length: 12 }, (_, i) => jar(i)) as never; full = true; assert.equal(storeSave(s), 'full'); full = false; assert.equal(s.jars.length, 12, 'what is in hand is not touched'); const back = loadSave(); assert.equal(back.kills, 5); assert.ok(back.jars.length < 12);
});
test('the desktop keeps the last good file when a new one is torn', async () => {
  const { createRequire } = await import('node:module'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kleos-')), S = createRequire(import.meta.url)('../desktop/store.cjs').store(dir);
  try { assert.equal(S.read('kleos.save'), null); assert.ok(S.write('kleos.save', '{"kills":1}')); assert.ok(S.write('kleos.save', '{"kills":2}')); assert.equal(S.read('kleos.save'), '{"kills":2}'); fs.writeFileSync(path.join(dir, 'save.json'), '{"kil'); assert.equal(S.read('kleos.save'), '{"kills":1}'); assert.ok(S.write('kleos.save', '{"kills":3}')); fs.writeFileSync(path.join(dir, 'save.json'), ''); assert.equal(S.read('kleos.save'), '{"kills":1}'); assert.equal(S.write('../x', '{}'), false); assert.equal(S.read('constructor'), null); } finally { fs.rmSync(dir, { recursive: true }); }
});
