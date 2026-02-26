import React, { useEffect } from 'react'
import { Clipboard, Pin, PinOff, Copy, Trash2, Clock } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const ClipboardPanel: React.FC = () => {
  const { clipboardHistory, addClipboardEntry, toggleClipboardPin } = useAppStore()

  // 初始化剪贴板监听
  useEffect(() => {
    const initClipboard = async () => {
      try {
        // 获取历史记录
        const result = await window.electronAPI.clipboard.getHistory()
        if (result.success && result.data) {
          useAppStore.getState().setClipboardHistory(result.data)
        }

        // 开始监听
        await window.electronAPI.clipboard.startWatching()

        // 监听变化事件
        window.electronAPI.clipboard.onClipboardChange((entry) => {
          addClipboardEntry(entry)
        })
      } catch {
        // 非 Electron 环境忽略
      }
    }

    initClipboard()

    return () => {
      try {
        window.electronAPI.clipboard.stopWatching()
      } catch {
        // 忽略
      }
    }
  }, [addClipboardEntry])

  // 复制到剪贴板
  const handleCopy = async (content: string) => {
    try {
      await window.electronAPI.clipboard.write(content)
    } catch {
      // 降级到浏览器 API
      await navigator.clipboard.writeText(content)
    }
  }

  // 固定/置顶的条目
  const pinnedEntries = clipboardHistory.filter((e) => e.pinned)
  const unpinnedEntries = clipboardHistory.filter((e) => !e.pinned)

  return (
    <div className="flex flex-col h-full p-6">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Clipboard className="w-5 h-5 text-primary-400" />
          <h2 className="text-xl font-bold text-dark-100">剪贴板历史</h2>
        </div>
        <span className="text-xs text-dark-500">{clipboardHistory.length} 条记录</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        {/* 固定条目 */}
        {pinnedEntries.length > 0 && (
          <div>
            <h3 className="text-xs text-dark-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Pin className="w-3 h-3" />
              已固定
            </h3>
            <div className="space-y-2">
              {pinnedEntries.map((entry) => (
                <ClipboardItem
                  key={entry.id}
                  entry={entry}
                  onCopy={handleCopy}
                  onTogglePin={toggleClipboardPin}
                />
              ))}
            </div>
          </div>
        )}

        {/* 普通条目 */}
        {unpinnedEntries.length > 0 ? (
          <div>
            {pinnedEntries.length > 0 && (
              <h3 className="text-xs text-dark-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                最近
              </h3>
            )}
            <div className="space-y-2">
              {unpinnedEntries.map((entry) => (
                <ClipboardItem
                  key={entry.id}
                  entry={entry}
                  onCopy={handleCopy}
                  onTogglePin={toggleClipboardPin}
                />
              ))}
            </div>
          </div>
        ) : (
          pinnedEntries.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-dark-500">
              <Clipboard className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-sm">剪贴板历史为空</p>
              <p className="text-xs mt-1">复制内容后会自动记录在这里</p>
            </div>
          )
        )}
      </div>
    </div>
  )
}

/** 剪贴板条目组件 */
interface ClipboardItemProps {
  entry: {
    id: string
    content: string
    timestamp: number
    pinned?: boolean
  }
  onCopy: (content: string) => void
  onTogglePin: (id: string) => void
}

const ClipboardItem: React.FC<ClipboardItemProps> = ({ entry, onCopy, onTogglePin }) => {
  const timeAgo = formatDistanceToNow(new Date(entry.timestamp), {
    addSuffix: true,
    locale: zhCN,
  })

  return (
    <div className="group p-3 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:bg-dark-800 hover:border-dark-700 transition-all">
      {/* 内容预览 */}
      <p className="text-sm text-dark-200 line-clamp-3 mb-2 break-all selectable">
        {entry.content}
      </p>

      {/* 底部操作栏 */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-dark-500">{timeAgo}</span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onCopy(entry.content)}
            className="p-1 rounded text-dark-500 hover:text-primary-400 transition-colors"
            aria-label="复制"
            tabIndex={0}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onTogglePin(entry.id)}
            className={`p-1 rounded transition-colors ${
              entry.pinned ? 'text-yellow-400 hover:text-yellow-300' : 'text-dark-500 hover:text-yellow-400'
            }`}
            aria-label={entry.pinned ? '取消固定' : '固定'}
            tabIndex={0}
          >
            {entry.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ClipboardPanel
