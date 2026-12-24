// The game in a window of its own. Everything it needs is inside; it never opens a connection to anywhere.
const { app, BrowserWindow, Menu, protocol, net, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
protocol.registerSchemesAsPrivileged([{ scheme: 'kleos', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

const root = path.join(__dirname, '..', 'dist');
app.whenReady().then(() => {
  protocol.handle('kleos', (req) => { const p = path.normalize(decodeURIComponent(new URL(req.url).pathname)), file = path.join(root, p === path.sep ? 'index.html' : p); if (!file.startsWith(root)) return new Response('no', { status: 403 }); return net.fetch(pathToFileURL(file).href); });
  session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: /^(https?|wss?):/.test(d.url) }));
  session.defaultSession.setPermissionRequestHandler((_, what, done) => done(what === 'pointerLock' || what === 'fullscreen'));
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 1600, height: 900, minWidth: 640, minHeight: 400, fullscreen: !process.argv.includes('--windowed'), backgroundColor: '#15100d', title: 'KLEOS', show: false, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.once('ready-to-show', () => win.show()); win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('kleos://')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; if (i.key === 'F11' || (i.alt && i.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.loadURL('kleos://game/');
});
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.on('window-all-closed', () => app.quit());
