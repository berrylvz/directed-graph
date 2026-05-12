export const IPC_CHANNELS = {
  SHOW_SAVE_DIALOG: 'dialog:save',
  SHOW_OPEN_DIALOG: 'dialog:open',
  WRITE_FILE: 'file:write',
  READ_FILE: 'file:read',
  GET_FILE_NAME: 'file:getName',
  SET_DIRTY: 'window:setDirty',
  ON_MENU_ACTION: 'menu:action',
  ON_BEFORE_CLOSE: 'window:before-close',
} as const;
