import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import { registerIpcHandlers } from './ipc';
import { createAppMenu } from './menu';

let mainWindow: BrowserWindow | null = null;
let closeAfterSave = false;

async function handleWindowClose(e: Electron.Event) {
  if (!mainWindow || closeAfterSave) return;

  e.preventDefault();

  try {
    const state = await mainWindow.webContents.executeJavaScript('window.__electronGetState()');
    const { isEmpty, isDirty } = state as { isEmpty: boolean; isDirty: boolean };

    if (isEmpty || !isDirty) {
      closeAfterSave = true;
      mainWindow.close();
      return;
    }

    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      buttons: ['保存', '丢弃', '取消'],
      defaultId: 0,
      cancelId: 2,
      title: '未保存的修改',
      message: '当前画布有未保存的修改，是否保存？',
    });

    if (response === 0) {
      // Save — tell renderer to save, then it will call doClose
      mainWindow.webContents.send('window:do-save-and-close');
    } else if (response === 1) {
      // Discard
      closeAfterSave = true;
      mainWindow.close();
    }
    // response === 2: Cancel, do nothing
  } catch {
    closeAfterSave = true;
    mainWindow.close();
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'Directed Graph',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('close', handleWindowClose);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Listen for close confirmation from renderer
  ipcMain.on('window:do-close', () => {
    closeAfterSave = true;
    if (mainWindow) mainWindow.close();
  });
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createAppMenu();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
