// The one thing the game may ask of the machine: to keep its save and its settings in a file, to pass on an honour, to write down what went wrong, and to be shut.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('kleosHost', { read: (k) => ipcRenderer.sendSync('kleos:read', k), write: (k, v) => ipcRenderer.sendSync('kleos:write', k, v), quit: () => ipcRenderer.send('kleos:quit'), honour: (id) => ipcRenderer.send('kleos:honour', id), trouble: (s) => ipcRenderer.send('kleos:trouble', s) });
