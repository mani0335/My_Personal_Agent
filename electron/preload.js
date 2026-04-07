/* ==========================================
   ARIA – Preload Script (preload.js)
   Safely exposes Electron APIs to renderer
   ========================================== */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize:    ()           => ipcRenderer.send('window-minimize'),
  close:       ()           => ipcRenderer.send('window-close'),
  move:        (x, y)       => ipcRenderer.send('window-move', { x, y }),
  getPos:      ()           => ipcRenderer.sendSync('window-get-position'),
  toggleTop:   (val)        => ipcRenderer.send('window-toggle-top', val),
  // Open URL in system browser (Chrome)
  openExternal:(url)        => ipcRenderer.send('open-external', url),
  // Execute system commands (notepad, chrome, file write)
  executeCommand: (cmd, args) => ipcRenderer.invoke('execute-command', { cmd, args }),
  // Check if running in Electron
  isElectron: true,
});
