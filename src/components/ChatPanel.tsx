import React, { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Mic, Paperclip } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import { useAgent } from '../hooks/useAgent'
import MessageBubble from './MessageBubble'

const ChatPanel: React.FC = () => {
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const { conversations, currentConversationId, isAgentThinking } = useAppStore()
  const { sendMessage } = useAgent()

  const currentConversation = conversations.find((c) => c.id === currentConversationId)
  const messages = currentConversation?.messages || []

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 自动聚焦输入框
  useEffect(() => {
    inputRef.current?.focus()
  }, [currentConversationId])

  const handleSend = async () => {
    const trimmedInput = inputValue.trim()
    if (!trimmedInput || isAgentThinking) return

    setInputValue('')
    await sendMessage(trimmedInput)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // 自动调整文本框高度
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
    const textarea = e.target
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`
  }

  return (
    <div className="flex flex-col h-full">
      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div role="list" aria-label="对话消息列表">
            {messages.map((message) => (
              <div key={message.id} className="mb-4">
                <MessageBubble message={message} />
              </div>
            ))}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="border-t border-dark-800 bg-dark-900/50 backdrop-blur-sm px-6 py-4">
        <div className="flex items-end gap-3 max-w-3xl mx-auto">
          {/* 附件按钮 */}
          <button
            type="button"
            className="flex-shrink-0 p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
            aria-label="添加附件"
            tabIndex={0}
          >
            <Paperclip className="w-5 h-5" />
          </button>

          {/* 输入框 */}
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="输入你的指令... (Shift+Enter 换行)"
              rows={1}
              className="w-full resize-none bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 pr-12 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all"
              aria-label="消息输入框"
              tabIndex={0}
            />

            {/* 语音按钮 */}
            <button
              type="button"
              className="absolute right-3 bottom-2.5 p-1 rounded-md text-dark-500 hover:text-dark-300 transition-colors"
              aria-label="语音输入"
              tabIndex={0}
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>

          {/* 发送按钮 */}
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputValue.trim() || isAgentThinking}
            className="flex-shrink-0 p-3 rounded-xl bg-primary-600 text-white hover:bg-primary-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
            aria-label="发送消息"
            tabIndex={0}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>

        {/* 提示条 */}
        <div className="flex items-center justify-center gap-2 mt-2 text-xs text-dark-600">
          <Sparkles className="w-3 h-3" />
          <span>支持自然语言指令：搜索文件、执行命令、管理日程、操作剪贴板</span>
        </div>
      </div>
    </div>
  )
}

/** 空状态组件 */
const EmptyState: React.FC = () => {
  const { sendMessage } = useAgent()

  const quickActions = [
    { icon: '🔍', label: '搜索文件', command: '搜索文件 package.json' },
    { icon: '💻', label: '查看系统信息', command: '运行 systeminfo' },
    { icon: '📅', label: '查看日程', command: '查看今天的日程' },
    { icon: '📋', label: '查看剪贴板', command: '查看剪贴板历史' },
    { icon: '🧠', label: '帮助', command: '你能做什么？' },
  ]

  return (
    <div className="flex flex-col items-center justify-center h-full animate-fade-in">
      {/* Logo */}
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-400 flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
        <Sparkles className="w-10 h-10 text-white" />
      </div>

      <h2 className="text-2xl font-bold text-dark-100 mb-2">AI 桌面助手</h2>
      <p className="text-dark-400 text-sm mb-8 text-center max-w-md">
        我是你的智能桌面助理，可以帮你操作文件、执行命令、管理日程等。
        <br />
        试试用自然语言跟我对话吧！
      </p>

      {/* 快捷操作 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-lg">
        {quickActions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={() => sendMessage(action.command)}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:bg-dark-800 hover:border-dark-600 transition-all text-left group"
            aria-label={action.label}
            tabIndex={0}
          >
            <span className="text-lg">{action.icon}</span>
            <span className="text-sm text-dark-300 group-hover:text-dark-100 transition-colors">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default ChatPanel
