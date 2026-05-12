import { ipcMain, dialog, BrowserWindow } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

export function registerIpcHandlers() {
  ipcMain.handle('dialog:save', async (event, options) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return { filePath: null };

    const result = await dialog.showSaveDialog(window, {
      title: '保存图',
      defaultPath: '未命名.dg',
      filters: [{ name: 'Directed Graph 文件', extensions: ['dg'] }],
      ...options,
    });

    if (result.canceled || !result.filePath) {
      return { filePath: null };
    }

    return { filePath: result.filePath };
  });

  ipcMain.handle('dialog:open', async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return { filePath: null, content: null };

    const result = await dialog.showOpenDialog(window, {
      title: '打开图',
      filters: [{ name: 'Directed Graph 文件', extensions: ['dg'] }],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { filePath: null, content: null };
    }

    const filePath = result.filePaths[0];
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return { filePath, content };
    } catch {
      return { filePath, content: null, error: '无法读取文件' };
    }
  });

  ipcMain.handle('file:write', async (_event, filePath: string, content: string) => {
    try {
      fs.writeFileSync(filePath, content, 'utf-8');
      return { success: true };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  });

  ipcMain.handle('file:read', async (_event, filePath: string) => {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return { content };
    } catch (err) {
      return { content: null, error: String(err) };
    }
  });

  ipcMain.handle('file:getName', (_event, filePath: string) => {
    return path.basename(filePath);
  });

  ipcMain.handle('window:setDirty', (event, dirty: boolean) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (window) {
      const base = window.getTitle().replace(/ \*$/, '');
      window.setTitle(dirty ? base + ' *' : base);
    }
  });

  ipcMain.handle('window:confirmClose', async (event, isEmpty: boolean, isDirty: boolean) => {
    if (isEmpty) return { action: 'close' };

    if (isDirty) {
      const window = BrowserWindow.fromWebContents(event.sender);
      if (!window) return { action: 'close' };

      const result = await dialog.showMessageBox(window, {
        type: 'warning',
        title: '未保存的修改',
        message: '当前画布有未保存的修改，是否保存？',
        buttons: ['保存', '丢弃', '取消'],
        defaultId: 0,
        cancelId: 2,
      });

      switch (result.response) {
        case 0: return { action: 'save' };
        case 1: return { action: 'discard' };
        case 2: return { action: 'cancel' };
      }
    }

    return { action: 'close' };
  });
}
