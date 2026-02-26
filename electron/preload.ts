import { contextBridge, ipcRenderer } from 'electron'
import type { CalendarEvent, ClipboardEntry, MemoryEntry } from '../src/types'

contextBridge.exposeInMainWorld('electronAPI', {
  // 文件系统操作
  fs: {
    readDir: (dirPath: string) => ipcRenderer.invoke('fs:readDir', dirPath),
    searchFiles: (dir: string, pattern: string) => ipcRenderer.invoke('fs:searchFiles', dir, pattern),
    renameFile: (oldPath: string, newPath: string) => ipcRenderer.invoke('fs:renameFile', oldPath, newPath),
    deleteFile: (filePath: string) => ipcRenderer.invoke('fs:deleteFile', filePath),
    getFileInfo: (filePath: string) => ipcRenderer.invoke('fs:getFileInfo', filePath),
    openPath: (filePath: string) => ipcRenderer.invoke('fs:openPath', filePath),
    selectDirectory: () => ipcRenderer.invoke('fs:selectDirectory'),
  },

  // Shell 执行
  shell: {
    execute: (command: string) => ipcRenderer.invoke('shell:execute', command),
  },

  // 日历
  calendar: {
    getEvents: () => ipcRenderer.invoke('calendar:getEvents'),
    addEvent: (event: Omit<CalendarEvent, 'id'>) => ipcRenderer.invoke('calendar:addEvent', event),
    updateEvent: (event: CalendarEvent) => ipcRenderer.invoke('calendar:updateEvent', event),
    deleteEvent: (id: string) => ipcRenderer.invoke('calendar:deleteEvent', id),
  },

  // 剪贴板
  clipboard: {
    read: () => ipcRenderer.invoke('clipboard:read'),
    write: (text: string) => ipcRenderer.invoke('clipboard:write', text),
    getHistory: () => ipcRenderer.invoke('clipboard:getHistory'),
    startWatching: () => ipcRenderer.invoke('clipboard:startWatching'),
    stopWatching: () => ipcRenderer.invoke('clipboard:stopWatching'),
    onClipboardChange: (callback: (entry: ClipboardEntry) => void) => {
      ipcRenderer.on('clipboard:changed', (_event, entry) => callback(entry))
    },
  },

  // 记忆
  memory: {
    getAll: () => ipcRenderer.invoke('memory:getAll'),
    add: (entry: Omit<MemoryEntry, 'id'>) => ipcRenderer.invoke('memory:add', entry),
    remove: (id: string) => ipcRenderer.invoke('memory:remove', id),
    search: (query: string) => ipcRenderer.invoke('memory:search', query),
  },

  // 系统
  system: {
    showNotification: (title: string, body: string) => ipcRenderer.invoke('system:showNotification', title, body),
    getSystemInfo: () => ipcRenderer.invoke('system:getSystemInfo'),
  },
})
