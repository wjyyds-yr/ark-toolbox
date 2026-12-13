'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ark', {
  init: () => ipcRenderer.invoke('app:init'),
  getCfg: () => ipcRenderer.invoke('cfg:get'),
  setCfg: (patch) => ipcRenderer.invoke('cfg:set', patch),
  rconExec: (command) => ipcRenderer.invoke('rcon:exec', { command }),
  rconTest: () => ipcRenderer.invoke('rcon:test'),
  saves: {
    list: () => ipcRenderer.invoke('saves:list'),
    create: (note) => ipcRenderer.invoke('saves:create', { note }),
    restore: (id) => ipcRenderer.invoke('saves:restore', { id }),
    remove: (id) => ipcRenderer.invoke('saves:remove', { id }),
    rename: (id, note) => ipcRenderer.invoke('saves:rename', { id, note }),
  },
  pickFolder: (title) => ipcRenderer.invoke('dialog:pickFolder', { title }),
  openPath: (p) => ipcRenderer.invoke('shell:openPath', p),
});
