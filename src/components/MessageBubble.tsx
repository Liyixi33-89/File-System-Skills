import React from 'react'
import type { Message } from '../types'
import {
  Bot,
  User,
  FileSearch,
  Terminal,
  CalendarDays,
  Clipboard,
  Brain,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react'

interface MessageBubbleProps {
  message: Message
}

/** 技能图标映射 */
const SKILL_ICONS: Record<string, React.ReactNode> = {
  'file-system': <FileSearch className="w-3.5 h-3.5" />,
  shell: <Terminal className="w-3.5 h-3.5" />,
  calendar: <CalendarDays className="w-3.5 h-3.5" />,
  clipboard: <Clipboard className="w-3.5 h-3.5" />,
  memory: <Brain className="w-3.5 h-3.5" />,
}

/** 技能名称映射 */
const SKILL_NAMES: Record<string, string> = {
  'file-system': '文件系统',
  shell: 'Shell 命令',
  calendar: '日历管理',
  clipboard: '剪贴板',
  memory: '记忆',
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user'

  return (
    <div
      className={`flex gap-3 animate-slide-in-up ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
      role="listitem"
      aria-label={`${isUser ? '用户' : 'AI 助手'}的消息`}
    >
      {/* 头像 */}
      <div
        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser
            ? 'bg-primary-600 text-white'
            : 'bg-gradient-to-br from-purple-500 to-blue-500 text-white'
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      {/* 消息内容 */}
      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* 技能动作标签 */}
        {message.skillActions && message.skillActions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            {message.skillActions.map((action, index) => (
              <span
                key={index}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  action.success
                    ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                    : action.success === false
                    ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                    : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                }`}
              >
                {SKILL_ICONS[action.skill]}
                {SKILL_NAMES[action.skill] || action.skill}
                {action.success === true && <CheckCircle2 className="w-3 h-3" />}
                {action.success === false && <XCircle className="w-3 h-3" />}
              </span>
            ))}
          </div>
        )}

        {/* 消息气泡 */}
        <div
          className={`rounded-2xl px-4 py-2.5 message-content ${
            isUser
              ? 'bg-primary-600 text-white rounded-tr-sm'
              : 'bg-dark-800 text-dark-100 rounded-tl-sm border border-dark-700'
          }`}
        >
          {message.isTyping ? (
            <div className="flex items-center gap-1.5 py-1">
              <Loader2 className="w-4 h-4 animate-spin text-primary-400" />
              <span className="text-sm text-dark-400">思考中...</span>
            </div>
          ) : (
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              {message.content}
            </div>
          )}
        </div>

        {/* 时间戳 */}
        <div
          className={`text-xs text-dark-500 mt-1 ${isUser ? 'text-right' : 'text-left'}`}
        >
          {new Date(message.timestamp).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  )
}

export default MessageBubble
