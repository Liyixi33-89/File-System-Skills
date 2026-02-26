import React from 'react'
import Sidebar from './components/Sidebar'
import ChatPanel from './components/ChatPanel'
import CalendarWidget from './components/CalendarWidget'
import FileExplorer from './components/FileExplorer'
import ClipboardPanel from './components/ClipboardPanel'
import SettingsPanel from './components/SettingsPanel'
import { useAppStore } from './stores/appStore'

const App: React.FC = () => {
  const { activeTab } = useAppStore()

  /** 根据激活的 Tab 渲染对应面板 */
  const renderMainPanel = () => {
    switch (activeTab) {
      case 'chat':
        return <ChatPanel />
      case 'calendar':
        return <CalendarWidget />
      case 'files':
        return <FileExplorer />
      case 'clipboard':
        return <ClipboardPanel />
      case 'settings':
        return <SettingsPanel />
      default:
        return <ChatPanel />
    }
  }

  return (
    <div className="flex h-screen bg-dark-950 text-dark-100 overflow-hidden">
      {/* 侧边栏 */}
      <Sidebar />

      {/* 主内容区域 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部标题栏拖拽区域 */}
        <div className="h-9 flex-shrink-0 titlebar-drag" />

        {/* 内容面板 */}
        <div className="flex-1 overflow-hidden">
          {renderMainPanel()}
        </div>
      </main>
    </div>
  )
}

export default App
