// ============== 消息相关类型 ==============

export type MessageRole = 'user' | 'assistant' | 'system'

export type SkillType =
  | 'file-system'
  | 'shell'
  | 'calendar'
  | 'clipboard'
  | 'memory'
  | 'general'

export interface SkillAction {
  /** 技能类型 */
  skill: SkillType
  /** 动作名称 */
  action: string
  /** 动作参数 */
  params: Record<string, unknown>
  /** 执行结果 */
  result?: string
  /** 是否执行成功 */
  success?: boolean
}

export interface Message {
  id: string
  role: MessageRole
  content: string
  timestamp: number
  /** Agent 执行的技能动作 */
  skillActions?: SkillAction[]
  /** 是否正在打字 */
  isTyping?: boolean
}

// ============== 对话相关类型 ==============

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: number
  updatedAt: number
}

// ============== 日历/日程相关类型 ==============

export interface CalendarEvent {
  id: string
  title: string
  description?: string
  startTime: number
  endTime?: number
  /** 是否全天事件 */
  allDay?: boolean
  /** 提醒时间（事件开始前 N 分钟） */
  reminderMinutes?: number
  /** 是否已完成 */
  completed?: boolean
  /** 标签颜色 */
  color?: string
}

// ============== 剪贴板相关类型 ==============

export interface ClipboardEntry {
  id: string
  content: string
  type: 'text' | 'image' | 'file'
  timestamp: number
  /** AI 分析摘要 */
  summary?: string
  /** 是否已收藏 */
  pinned?: boolean
}

// ============== 文件系统相关类型 ==============

export interface FileInfo {
  name: string
  path: string
  isDirectory: boolean
  size: number
  modifiedTime: number
  extension?: string
}

// ============== Agent 记忆相关类型 ==============

export interface MemoryEntry {
  id: string
  /** 记忆内容 */
  content: string
  /** 记忆类型: fact=事实, preference=用户偏好, context=上下文 */
  type: 'fact' | 'preference' | 'context'
  /** 创建时间 */
  createdAt: number
  /** 相关性评分 */
  relevance?: number
}

// ============== 应用状态相关类型 ==============

export type SidebarTab = 'chat' | 'calendar' | 'files' | 'clipboard' | 'settings'

export interface AppSettings {
  /** AI API Key */
  apiKey: string
  /** AI API Base URL */
  apiBaseUrl: string
  /** AI 模型名称 */
  model: string
  /** 系统提示词 */
  systemPrompt: string
  /** 是否启用剪贴板监听 */
  clipboardWatchEnabled: boolean
  /** 最大上下文消息数 */
  maxContextMessages: number
  /** 是否使用本地 Ollama 模型（默认开启） */
  useLocalOllama: boolean
  /** Ollama API Base URL */
  ollamaBaseUrl: string
  /** Ollama 模型名称 */
  ollamaModel: string
}

// ============== IPC 通信类型 ==============

export interface IpcResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

/** Electron 主进程暴露给渲染进程的 API */
export interface ElectronAPI {
  // 文件系统操作
  fs: {
    readDir: (dirPath: string) => Promise<IpcResponse<FileInfo[]>>
    searchFiles: (dir: string, pattern: string) => Promise<IpcResponse<FileInfo[]>>
    renameFile: (oldPath: string, newPath: string) => Promise<IpcResponse<void>>
    deleteFile: (filePath: string) => Promise<IpcResponse<void>>
    getFileInfo: (filePath: string) => Promise<IpcResponse<FileInfo>>
    openPath: (filePath: string) => Promise<IpcResponse<void>>
    selectDirectory: () => Promise<IpcResponse<string>>
  }
  // Shell 执行
  shell: {
    execute: (command: string) => Promise<IpcResponse<string>>
  }
  // 日历
  calendar: {
    getEvents: () => Promise<IpcResponse<CalendarEvent[]>>
    addEvent: (event: Omit<CalendarEvent, 'id'>) => Promise<IpcResponse<CalendarEvent>>
    updateEvent: (event: CalendarEvent) => Promise<IpcResponse<CalendarEvent>>
    deleteEvent: (id: string) => Promise<IpcResponse<void>>
  }
  // 剪贴板
  clipboard: {
    read: () => Promise<IpcResponse<string>>
    write: (text: string) => Promise<IpcResponse<void>>
    getHistory: () => Promise<IpcResponse<ClipboardEntry[]>>
    startWatching: () => Promise<IpcResponse<void>>
    stopWatching: () => Promise<IpcResponse<void>>
    onClipboardChange: (callback: (entry: ClipboardEntry) => void) => void
  }
  // 记忆
  memory: {
    getAll: () => Promise<IpcResponse<MemoryEntry[]>>
    add: (entry: Omit<MemoryEntry, 'id'>) => Promise<IpcResponse<MemoryEntry>>
    remove: (id: string) => Promise<IpcResponse<void>>
    search: (query: string) => Promise<IpcResponse<MemoryEntry[]>>
  }
  // 系统
  system: {
    showNotification: (title: string, body: string) => Promise<void>
    getSystemInfo: () => Promise<IpcResponse<Record<string, string>>>
  }
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
