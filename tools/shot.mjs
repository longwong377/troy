// Screenshot harness. node tools/shot.mjs '<json jobs>' or a path to a .json/.mjs file exporting jobs.
// job: { url, size:[w,h], steps:[ {eval, out, wait} ] }   Every page exposes window.lab.ready (a promise).
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
const { chromium } = createRequire('/')('playwright');
const arg = process.argv[2];
const jobs = arg.endsWith('.mjs') ? (await import(arg.startsWith('/') ? arg : process.cwd() + '/' + arg)).default : JSON.parse(existsSync(arg) ? readFileSync(arg, 'utf8') : arg);
const base = process.env.BASE || 'http://127.0.0.1:5173/';
const par = +(process.env.PAR || 2);
const list = Array.isArray(jobs) ? jobs : [jobs];
let bad = 0;
async function run(job) {
  const b = await chromium.launch({ env: { ...process.env, CHROMIUM_WEBGL_RENDERER: 'lavapipe-patched' }, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const [w, h] = job.size || [1280, 720];
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const seen = new Set();
  p.on('console', (m) => { const t = m.text(); if (['error', 'warning', 'log'].includes(m.type()) && !/GPU stall|ReadPixels|\[vite\]/.test(t) && !seen.has(t)) { seen.add(t); console.log(`[${m.type()}] ${t.slice(0, 1800)}`); if (m.type() === 'error') bad++; } });
  p.on('pageerror', (e) => { bad++; console.log('[pageerror]', (e.stack || e.message).slice(0, 1500)); });
  try {
    await p.goto(base + job.url);
    await p.waitForFunction(() => window.lab && window.lab.ready, null, { timeout: 90000 });
    await p.evaluate(() => window.lab.ready);
    for (const s of job.steps || [{ out: job.out }]) {
      const t = Date.now();
      if (s.eval) { const r = await p.evaluate(s.eval); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); }
      if (s.wait) await p.waitForTimeout(s.wait);
      if (s.out) { await p.screenshot({ path: s.out, timeout: 60000 }); console.log('->', s.out, Date.now() - t, 'ms'); }
    }
  } catch (e) { bad++; console.log('[harness]', e.message.slice(0, 600)); }
  await b.close();
}
const q = [...list];
await Promise.all(Array.from({ length: Math.min(par, q.length) }, async () => { while (q.length) await run(q.shift()); }));
process.exit(bad ? 1 : 0);
