// keepopen.mjs [quality] : one browser that stays open with the game loaded (loading takes a minute), on port 9333. shoot.mjs sends it pictures. Restart it after freeze.sh.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch({ args: ['--remote-debugging-port=9333'] }), p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
await p.goto(`http://127.0.0.1:5182/index.html?dev&q=${process.argv[2] ?? 'medium'}`); await p.waitForFunction(() => window.lab?.ready, null, { timeout: 300000 }); await p.evaluate(() => window.lab.ready); console.log('ready'); setInterval(() => {}, 1e6);
