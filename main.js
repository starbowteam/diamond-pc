const { app, BrowserWindow, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

let mainWindow;
let updateWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 400,
    minHeight: 600,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');
  mainWindow.setMenuBarVisibility(false);

  // Проверяем обновления сразу при запуске
  autoUpdater.checkForUpdates();
}

// Окошко с модалкой обновления
function showUpdateModal(version) {
  if (updateWindow) {
    updateWindow.close();
  }
  updateWindow = new BrowserWindow({
    width: 450,
    height: 280,
    parent: mainWindow,
    modal: true,
    show: false,
    frame: false,
    resizable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  updateWindow.loadFile('updater.html');
  updateWindow.once('ready-to-show', () => {
    updateWindow.show();
    updateWindow.webContents.send('update-available', version);
  });
  updateWindow.on('closed', () => {
    updateWindow = null;
  });
}

// ---------- События autoUpdater ----------
autoUpdater.on('update-available', (info) => {
  showUpdateModal(info.version);
});

autoUpdater.on('download-progress', (progressObj) => {
  if (updateWindow) {
    updateWindow.webContents.send('download-progress', progressObj.percent);
  }
});

autoUpdater.on('update-downloaded', () => {
  if (updateWindow) {
    updateWindow.webContents.send('update-ready');
  }
});

// ---------- Команды из модалки ----------
ipcMain.on('start-update', () => {
  autoUpdater.downloadUpdate();
});

ipcMain.on('restart-and-install', () => {
  autoUpdater.quitAndInstall();
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});