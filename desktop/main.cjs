// The game in a window of its own. Everything it needs is inside; it never opens a connection to anywhere.
const { app, BrowserWindow, ipcMain, Menu, protocol, net, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { store } = require('./store.cjs');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
for (const s of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(s); // the engine under it is not to call home either
protocol.registerSchemesAsPrivileged([{ scheme: 'kleos', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'Kleos')); // a fixed place, so that Steam Cloud can be told of it
if (!app.requestSingleInstanceLock()) app.quit();

const root = path.join(__dirname, '..', 'dist');
app.whenReady().then(() => {
  const S = store(path.join(app.getPath('userData'), 'saves')); ipcMain.on('kleos:read', (e, k) => { e.returnValue = S.read(k); }); ipcMain.on('kleos:write', (e, k, v) => { e.returnValue = S.write(k, v); }); ipcMain.on('kleos:quit', () => app.quit());
  // Steam, if this copy came from there: a steam_appid.txt beside the game says so. Without it the honours are only kept in the save.
  let steam = null; try { const by = path.dirname(app.getPath('exe')), id = Number(require('node:fs').readFileSync(path.join(by, 'steam_appid.txt'), 'utf8')); if (id > 0) steam = require(app.isPackaged ? path.join(process.resourcesPath, 'steamworks.js') : 'steamworks.js').init(id); } catch { /* not from Steam, or Steam is not running */ }
  ipcMain.on('kleos:honour', (_, id) => { try { if (typeof id === 'string' && /^[a-z_]{1,32}$/.test(id)) steam?.achievement.activate(id); } catch { /* it stays in the save */ } });
  const log = path.join(app.getPath('userData'), 'trouble.log'), fs = require('node:fs'), note = (s) => { try { if (fs.existsSync(log) && fs.statSync(log).size > 262144) fs.renameSync(log, log + '.old'); fs.appendFileSync(log, String(s).slice(0, 1200) + '\n'); } catch { /* a full disk */ } }; ipcMain.on('kleos:trouble', (_, s) => note(s)); app.on('render-process-gone', (_, w, d) => { note(`${new Date().toISOString()} picture gone: ${d.reason} ${d.exitCode}`); if (d.reason !== 'clean-exit') w.reload(); }); app.on('child-process-gone', (_, d) => note(`${new Date().toISOString()} ${d.type} gone: ${d.reason} ${d.exitCode}`));
  protocol.handle('kleos', (req) => { const p = path.normalize(decodeURIComponent(new URL(req.url).pathname)), file = path.join(root, p === path.sep ? 'index.html' : p); if (!file.startsWith(root)) return new Response('no', { status: 403 }); return net.fetch(pathToFileURL(file).href); });
  session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: /^(https?|wss?):/.test(d.url) }));
  session.defaultSession.setPermissionRequestHandler((_, what, done) => done(what === 'pointerLock' || what === 'fullscreen'));
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 1600, height: 900, minWidth: 640, minHeight: 400, fullscreen: !process.argv.includes('--windowed'), backgroundColor: '#15100d', title: 'KLEOS', show: false, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.once('ready-to-show', () => win.show()); win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('kleos://')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; if (i.key === 'F11' || (i.alt && i.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.loadURL('kleos://game/');
});
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.on('window-all-closed', () => app.quit());
