import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type {
  Message,
  Conversation,
  CalendarEvent,
  ClipboardEntry,
  MemoryEntry,
  SidebarTab,
  AppSettings,
  FileInfo,
} from '../types'

// ============== 应用状态接口 ==============

interface AppState {
  // 侧边栏
  activeTab: SidebarTab
  setActiveTab: (tab: SidebarTab) => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void

  // 对话
  conversations: Conversation[]
  currentConversationId: string | null
  createConversation: () => string
  deleteConversation: (id: string) => void
  setCurrentConversation: (id: string) => void
  addMessage: (conversationId: string, message: Message) => void
  updateMessage: (conversationId: string, messageId: string, updates: Partial<Message>) => void

  // 日历事件
  calendarEvents: CalendarEvent[]
  setCalendarEvents: (events: CalendarEvent[]) => void
  addCalendarEvent: (event: CalendarEvent) => void
  updateCalendarEvent: (event: CalendarEvent) => void
  removeCalendarEvent: (id: string) => void

  // 剪贴板
  clipboardHistory: ClipboardEntry[]
  setClipboardHistory: (entries: ClipboardEntry[]) => void
  addClipboardEntry: (entry: ClipboardEntry) => void
  toggleClipboardPin: (id: string) => void

  // 记忆
  memories: MemoryEntry[]
  setMemories: (memories: MemoryEntry[]) => void
  addMemory: (memory: MemoryEntry) => void
  removeMemory: (id: string) => void

  // 文件浏览器
  currentPath: string
  fileList: FileInfo[]
  setCurrentPath: (path: string) => void
  setFileList: (files: FileInfo[]) => void

  // 设置
  settings: AppSettings
  updateSettings: (settings: Partial<AppSettings>) => void

  // Agent 状态
  isAgentThinking: boolean
  setAgentThinking: (thinking: boolean) => void
}

// ============== 默认设置 ==============

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  apiBaseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4',
  systemPrompt: `你是一个智能桌面助手，拥有以下技能：
1. 文件系统操作：搜索、浏览、重命名、删除文件
2. Shell 命令执行：运行系统命令
3. 日历管理：添加、查看、修改日程
4. 剪贴板管理：查看剪贴板历史
5. 记忆管理：记住重要信息

请根据用户的自然语言指令，选择合适的技能来完成任务。回复请使用中文。`,
  clipboardWatchEnabled: true,
  maxContextMessages: 20,
  useLocalOllama: true,
  ollamaBaseUrl: 'http://localhost:11434',
ollamaModel: 'qwen2.5:7b',
}

// ============== Store 定义 ==============

export const useAppStore = create<AppState>((set, get) => ({
  // ====== 侧边栏 ======
  activeTab: 'chat',
  setActiveTab: (tab) => set({ activeTab: tab }),
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  // ====== 对话管理 ======
  conversations: [],
  currentConversationId: null,

  createConversation: () => {
    const id = uuidv4()
    const conversation: Conversation = {
      id,
      title: '新对话',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    set((state) => ({
      conversations: [conversation, ...state.conversations],
      currentConversationId: id,
    }))
    return id
  },

  deleteConversation: (id) => {
    set((state) => {
      const conversations = state.conversations.filter((c) => c.id !== id)
      const currentConversationId =
        state.currentConversationId === id
          ? conversations[0]?.id || null
          : state.currentConversationId
      return { conversations, currentConversationId }
    })
  },

  setCurrentConversation: (id) => set({ currentConversationId: id }),

  addMessage: (conversationId, message) => {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== conversationId) return c
        const messages = [...c.messages, message]
        // 根据第一条用户消息自动更新标题
        const title =
          c.messages.length === 0 && message.role === 'user'
            ? message.content.slice(0, 30) + (message.content.length > 30 ? '...' : '')
            : c.title
        return { ...c, messages, title, updatedAt: Date.now() }
      }),
    }))
  },

  updateMessage: (conversationId, messageId, updates) => {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== conversationId) return c
        return {
          ...c,
          messages: c.messages.map((m) => (m.id === messageId ? { ...m, ...updates } : m)),
          updatedAt: Date.now(),
        }
      }),
    }))
  },

  // ====== 日历事件 ======
  calendarEvents: [],
  setCalendarEvents: (events) => set({ calendarEvents: events }),
  addCalendarEvent: (event) =>
    set((state) => ({ calendarEvents: [...state.calendarEvents, event] })),
  updateCalendarEvent: (event) =>
    set((state) => ({
      calendarEvents: state.calendarEvents.map((e) => (e.id === event.id ? event : e)),
    })),
  removeCalendarEvent: (id) =>
    set((state) => ({
      calendarEvents: state.calendarEvents.filter((e) => e.id !== id),
    })),

  // ====== 剪贴板 ======
  clipboardHistory: [],
  setClipboardHistory: (entries) => set({ clipboardHistory: entries }),
  addClipboardEntry: (entry) =>
    set((state) => ({
      clipboardHistory: [entry, ...state.clipboardHistory.filter((e) => e.content !== entry.content)].slice(0, 50),
    })),
  toggleClipboardPin: (id) =>
    set((state) => ({
      clipboardHistory: state.clipboardHistory.map((e) =>
        e.id === id ? { ...e, pinned: !e.pinned } : e
      ),
    })),

  // ====== 记忆 ======
  memories: [],
  setMemories: (memories) => set({ memories }),
  addMemory: (memory) => set((state) => ({ memories: [...state.memories, memory] })),
  removeMemory: (id) =>
    set((state) => ({ memories: state.memories.filter((m) => m.id !== id) })),

  // ====== 文件浏览器 ======
  // 渲染进程中无法直接访问 process，使用 navigator.platform 判断平台
  currentPath: navigator.platform?.toLowerCase().includes('win') ? 'C:\\' : '/',
  fileList: [],
  setCurrentPath: (path) => set({ currentPath: path }),
  setFileList: (files) => set({ fileList: files }),

  // ====== 设置 ======
  settings: DEFAULT_SETTINGS,
  updateSettings: (updates) =>
    set((state) => ({ settings: { ...state.settings, ...updates } })),

  // ====== Agent 状态 ======
  isAgentThinking: false,
  setAgentThinking: (thinking) => set({ isAgentThinking: thinking }),
}))
