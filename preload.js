const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getTokens: () => ipcRenderer.invoke('get-tokens'),
  saveTokens: (tokens) => ipcRenderer.invoke('save-tokens', tokens),
  getClientId: () => ipcRenderer.invoke('get-client-id'),
  saveClientId: (id) => ipcRenderer.invoke('save-client-id', id),
  startAuth: (clientId) => ipcRenderer.invoke('start-auth', clientId),
  refreshToken: () => ipcRenderer.invoke('refresh-token'),
  onToggleLyrics: (callback) => ipcRenderer.on('toggle-lyrics', callback),
  mouseEnter: () => ipcRenderer.send('mouse-enter'),
  mouseLeave: () => ipcRenderer.send('mouse-leave')
});
