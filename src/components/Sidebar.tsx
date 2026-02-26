import React from 'react'
import {
  MessageSquare,
  CalendarDays,
  FolderOpen,
  Clipboard,
  Settings,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Bot,
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import type { SidebarTab } from '../types'

/** 侧边栏导航项 */
const NAV_ITEMS: { tab: SidebarTab; icon: React.ReactNode; label: string }[] = [
  { tab: 'chat', icon: <MessageSquare className="w-5 h-5" />, label: '对话' },
  { tab: 'calendar', icon: <CalendarDays className="w-5 h-5" />, label: '日历' },
  { tab: 'files', icon: <FolderOpen className="w-5 h-5" />, label: '文件' },
  { tab: 'clipboard', icon: <Clipboard className="w-5 h-5" />, label: '剪贴板' },
  { tab: 'settings', icon: <Settings className="w-5 h-5" />, label: '设置' },
]

const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    sidebarCollapsed,
    toggleSidebar,
    conversations,
    currentConversationId,
    createConversation,
    deleteConversation,
    setCurrentConversation,
  } = useAppStore()

  return (
    <div
      className={`flex flex-col h-full bg-dark-900 border-r border-dark-800 transition-all duration-300 ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* 顶部标题栏 */}
      <div className="flex items-center justify-between px-3 py-3 titlebar-drag">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2 titlebar-no-drag">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-dark-100">AI 助手</span>
          </div>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          className="p-1.5 rounded-md text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors titlebar-no-drag"
          aria-label={sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'}
          tabIndex={0}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* 导航按钮 */}
      <nav className="px-2 py-2 space-y-1" aria-label="主导航">
        {NAV_ITEMS.map(({ tab, icon, label }) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
              activeTab === tab
                ? 'bg-primary-600/10 text-primary-400 border border-primary-500/20'
                : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
            } ${sidebarCollapsed ? 'justify-center' : ''}`}
            aria-label={label}
            title={sidebarCollapsed ? label : undefined}
            tabIndex={0}
          >
            {icon}
            {!sidebarCollapsed && <span className="text-sm">{label}</span>}
          </button>
        ))}
      </nav>

      {/* 对话列表（仅在 chat tab 且非折叠时显示） */}
      {activeTab === 'chat' && !sidebarCollapsed && (
        <div className="flex-1 flex flex-col mt-2 border-t border-dark-800 overflow-hidden">
          {/* 新建对话按钮 */}
          <button
            type="button"
            onClick={() => createConversation()}
            className="flex items-center gap-2 mx-2 mt-2 px-3 py-2 rounded-lg border border-dashed border-dark-700 text-dark-400 hover:text-dark-200 hover:border-dark-500 transition-colors text-sm"
            aria-label="新建对话"
            tabIndex={0}
          >
            <Plus className="w-4 h-4" />
            <span>新建对话</span>
          </button>

          {/* 对话列表 */}
          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                onClick={() => setCurrentConversation(conv.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setCurrentConversation(conv.id)
                  }
                }}
                className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all ${
                  currentConversationId === conv.id
                    ? 'bg-dark-800 text-dark-100'
                    : 'text-dark-400 hover:bg-dark-800/50 hover:text-dark-300'
                }`}
                aria-label={`对话: ${conv.title}`}
              >
                <MessageSquare className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm truncate flex-1">{conv.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteConversation(conv.id)
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-dark-500 hover:text-red-400 transition-all"
                  aria-label={`删除对话: ${conv.title}`}
                  tabIndex={0}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Sidebar
