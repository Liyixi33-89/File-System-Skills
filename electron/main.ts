import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification, dialog, shell } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { fileSystemService } from './services/file-system'
import { shellExecutorService } from './services/shell-executor'
import { calendarService } from './services/calendar'
import { clipboardService } from './services/clipboard'
import { memoryService } from './services/memory'

// ESM 环境下获取 __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 环境变量
process.env.DIST_ELECTRON = path.join(__dirname)
process.env.DIST = path.join(process.env.DIST_ELECTRON, '../dist')
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? path.join(process.env.DIST_ELECTRON, '../public')
  : process.env.DIST

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    transparent: false,
    backgroundColor: '#020617',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#020617',
      symbolColor: '#94a3b8',
      height: 36,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(process.env.VITE_PUBLIC!, 'icon.png'),
  })

  // 加载页面
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(process.env.DIST!, 'index.html'))
  }

  // 窗口关闭时隐藏到托盘
  mainWindow.on('close', (event) => {
    event.preventDefault()
    mainWindow?.hide()
  })
}

// 创建系统托盘
const createTray = () => {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => mainWindow?.show(),
    },
    {
      label: '退出',
      click: () => {
        mainWindow?.destroy()
        app.quit()
      },
    },
  ])

  tray.setToolTip('AI 桌面助手')
  tray.setContextMenu(contextMenu)
  tray.on('double-click', () => mainWindow?.show())
}

// 注册所有 IPC 处理器
const registerIpcHandlers = () => {
  // ====== 文件系统操作 ======
  ipcMain.handle('fs:readDir', async (_event, dirPath: string) => {
    return fileSystemService.readDir(dirPath)
  })

  ipcMain.handle('fs:searchFiles', async (_event, dir: string, pattern: string) => {
    return fileSystemService.searchFiles(dir, pattern)
  })

  ipcMain.handle('fs:renameFile', async (_event, oldPath: string, newPath: string) => {
    return fileSystemService.renameFile(oldPath, newPath)
  })

  ipcMain.handle('fs:deleteFile', async (_event, filePath: string) => {
    return fileSystemService.deleteFile(filePath)
  })

  ipcMain.handle('fs:getFileInfo', async (_event, filePath: string) => {
    return fileSystemService.getFileInfo(filePath)
  })

  ipcMain.handle('fs:openPath', async (_event, filePath: string) => {
    try {
      await shell.openPath(filePath)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('fs:selectDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory'],
    })
    if (result.canceled) {
      return { success: false, error: '用户取消了选择' }
    }
    return { success: true, data: result.filePaths[0] }
  })

  // ====== Shell 执行 ======
  ipcMain.handle('shell:execute', async (_event, command: string) => {
    return shellExecutorService.execute(command)
  })

  // ====== 日历 ======
  ipcMain.handle('calendar:getEvents', async () => {
    return calendarService.getEvents()
  })

  ipcMain.handle('calendar:addEvent', async (_event, eventData) => {
    return calendarService.addEvent(eventData)
  })

  ipcMain.handle('calendar:updateEvent', async (_event, eventData) => {
    return calendarService.updateEvent(eventData)
  })

  ipcMain.handle('calendar:deleteEvent', async (_event, id: string) => {
    return calendarService.deleteEvent(id)
  })

  // ====== 剪贴板 ======
  ipcMain.handle('clipboard:read', async () => {
    return clipboardService.read()
  })

  ipcMain.handle('clipboard:write', async (_event, text: string) => {
    return clipboardService.write(text)
  })

  ipcMain.handle('clipboard:getHistory', async () => {
    return clipboardService.getHistory()
  })

  ipcMain.handle('clipboard:startWatching', async () => {
    clipboardService.startWatching((entry) => {
      mainWindow?.webContents.send('clipboard:changed', entry)
    })
    return { success: true }
  })

  ipcMain.handle('clipboard:stopWatching', async () => {
    clipboardService.stopWatching()
    return { success: true }
  })

  // ====== 记忆 ======
  ipcMain.handle('memory:getAll', async () => {
    return memoryService.getAll()
  })

  ipcMain.handle('memory:add', async (_event, entry) => {
    return memoryService.add(entry)
  })

  ipcMain.handle('memory:remove', async (_event, id: string) => {
    return memoryService.remove(id)
  })

  ipcMain.handle('memory:search', async (_event, query: string) => {
    return memoryService.search(query)
  })

  // ====== 系统 ======
  ipcMain.handle('system:showNotification', async (_event, title: string, body: string) => {
    new Notification({ title, body }).show()
  })

  ipcMain.handle('system:getSystemInfo', async () => {
    return {
      success: true,
      data: {
        platform: process.platform,
        arch: process.arch,
        nodeVersion: process.version,
        electronVersion: process.versions.electron,
        appVersion: app.getVersion(),
      },
    }
  })
}

// 应用就绪
app.whenReady().then(() => {
  createWindow()
  createTray()
  registerIpcHandlers()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// macOS 下关闭所有窗口不退出
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
