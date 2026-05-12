import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  showSaveDialog: (options?: any) => ipcRenderer.invoke('dialog:save', options),
  showOpenDialog: (options?: any) => ipcRenderer.invoke('dialog:open', options),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('file:write', filePath, content),
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  getFileName: (filePath: string) => ipcRenderer.invoke('file:getName', filePath),
  setDirty: (dirty: boolean) => ipcRenderer.invoke('window:setDirty', dirty),

  onMenuAction: (callback: (action: string) => void) => {
    ipcRenderer.on('menu:action', (_event, action) => callback(action));
  },
  removeMenuActionListener: () => {
    ipcRenderer.removeAllListeners('menu:action');
  },

  onQueryClose: (callback: () => void) => {
    ipcRenderer.on('window:query-close', () => callback());
  },
  removeQueryCloseListener: () => {
    ipcRenderer.removeAllListeners('window:query-close');
  },

  onDoSaveAndClose: (callback: () => void) => {
    ipcRenderer.on('window:do-save-and-close', () => callback());
  },
  removeDoSaveAndCloseListener: () => {
    ipcRenderer.removeAllListeners('window:do-save-and-close');
  },

  doClose: () => {
    ipcRenderer.send('window:do-close');
  },
});
