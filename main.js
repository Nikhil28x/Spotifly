const { app, BrowserWindow, ipcMain, Menu, Tray, screen } = require('electron');
const path = require('path');
const Store = require('electron-store');
const { startAuthServer, getAuthURL, refreshAccessToken } = require('./auth/server');

const store = new Store();

let mainWindow;
let isClickThrough = false;

function createWindow() {
  const { width: screenW, height: screenH } = screen.getPrimaryDisplay().workAreaSize;

  const savedBounds = store.get('windowBounds', {
    x: screenW - 400,
    y: 20,
    width: 380,
    height: 220
  });

  mainWindow = new BrowserWindow({
    ...savedBounds,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    resizable: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Save window position on move/resize
  const saveBounds = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      store.set('windowBounds', mainWindow.getBounds());
    }
  };
  mainWindow.on('moved', saveBounds);
  mainWindow.on('resized', saveBounds);

  // Context menu on right-click
  mainWindow.webContents.on('context-menu', () => {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Toggle Lyrics',
        click: () => mainWindow.webContents.send('toggle-lyrics')
      },
      {
        label: isClickThrough ? 'Disable Click-Through' : 'Enable Click-Through',
        click: () => {
          isClickThrough = !isClickThrough;
          mainWindow.setIgnoreMouseEvents(isClickThrough, { forward: true });
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => app.quit()
      }
    ]);
    contextMenu.popup(mainWindow);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// --- Auth flow ---

ipcMain.handle('get-tokens', () => {
  return {
    accessToken: store.get('spotifyAccessToken'),
    refreshToken: store.get('spotifyRefreshToken'),
    expiresAt: store.get('spotifyTokenExpiresAt'),
    clientId: store.get('spotifyClientId')
  };
});

ipcMain.handle('save-tokens', (event, { accessToken, refreshToken, expiresAt }) => {
  store.set('spotifyAccessToken', accessToken);
  store.set('spotifyRefreshToken', refreshToken);
  store.set('spotifyTokenExpiresAt', expiresAt);
});

ipcMain.handle('get-client-id', () => {
  return store.get('spotifyClientId');
});

ipcMain.handle('save-client-id', (event, clientId) => {
  store.set('spotifyClientId', clientId);
});

ipcMain.handle('start-auth', async (event, clientId) => {
  store.set('spotifyClientId', clientId);

  return new Promise((resolve, reject) => {
    startAuthServer(clientId, (err, tokens) => {
      if (err) return reject(err);

      store.set('spotifyAccessToken', tokens.accessToken);
      store.set('spotifyRefreshToken', tokens.refreshToken);
      store.set('spotifyTokenExpiresAt', tokens.expiresAt);

      resolve(tokens);
    });

    const authURL = getAuthURL(clientId);
    require('electron').shell.openExternal(authURL);
  });
});

ipcMain.handle('refresh-token', async () => {
  const refreshToken = store.get('spotifyRefreshToken');
  const clientId = store.get('spotifyClientId');
  if (!refreshToken || !clientId) return null;

  try {
    const tokens = await refreshAccessToken(clientId, refreshToken);
    store.set('spotifyAccessToken', tokens.accessToken);
    if (tokens.refreshToken) store.set('spotifyRefreshToken', tokens.refreshToken);
    store.set('spotifyTokenExpiresAt', tokens.expiresAt);
    return tokens;
  } catch (e) {
    console.error('Token refresh failed:', e);
    return null;
  }
});

// --- Click-through toggle on hover ---

ipcMain.on('mouse-enter', () => {
  if (isClickThrough && mainWindow) {
    mainWindow.setIgnoreMouseEvents(false);
  }
});

ipcMain.on('mouse-leave', () => {
  if (isClickThrough && mainWindow) {
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});
