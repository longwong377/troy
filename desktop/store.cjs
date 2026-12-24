// Saves as files, so that Steam can carry them from one machine to another. Written beside, then swapped in; the last good one is kept.
const fs = require('node:fs');
const path = require('node:path');
const NAMES = { 'kleos.save': 'save.json', 'kleos.settings': 'settings.json' };
const whole = (f) => { const s = fs.readFileSync(f, 'utf8'); JSON.parse(s); return s; };
exports.store = (dir) => ({
  read(k) { const n = Object.hasOwn(NAMES, k) && NAMES[k]; if (!n) return null; for (const f of [n, n + '.old']) try { return whole(path.join(dir, f)); } catch { /* the one before it, then */ } return null; },
  write(k, v) {
    const n = Object.hasOwn(NAMES, k) && NAMES[k]; if (!n || typeof v !== 'string' || v.length > 64e6) return false; const f = path.join(dir, n), t = f + '.new';
    try { fs.mkdirSync(dir, { recursive: true }); const h = fs.openSync(t, 'w'); try { fs.writeFileSync(h, v); fs.fsyncSync(h); } finally { fs.closeSync(h); } try { whole(f); fs.copyFileSync(f, f + '.old'); } catch { /* there was none, or it was torn: then the older one is worth more */ } fs.renameSync(t, f); return true; } catch { return false; }
  },
});
