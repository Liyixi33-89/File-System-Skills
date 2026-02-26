import { useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useAppStore } from '../stores/appStore'
import type { Message, SkillAction, SkillType } from '../types'

/**
 * Agent 智能解析 Hook
 * 解析用户自然语言指令，识别意图并调用对应的 Agent 技能
 */
export const useAgent = () => {
  const {
    settings,
    addMessage,
    updateMessage,
    currentConversationId,
    conversations,
    setAgentThinking,
    addCalendarEvent,
    addMemory,
  } = useAppStore()

  /** 意图识别：根据用户输入判断要调用的技能 */
  const detectIntent = useCallback((input: string): { skill: SkillType; action: string; params: Record<string, unknown> } => {
    const lowerInput = input.toLowerCase()

    // 文件系统操作
    if (/搜索文件|查找文件|找文件|找到.*文件/.test(lowerInput)) {
      const match = input.match(/搜索文件[：:]\s*(.+)/) || input.match(/(?:搜索|查找|找)\s*(.+?)\s*文件/)
      return {
        skill: 'file-system',
        action: 'search',
        params: { pattern: match?.[1] || input },
      }
    }

    if (/(?:打开|浏览|查看).*(?:文件夹|目录|文件)/.test(lowerInput)) {
      const match = input.match(/(?:打开|浏览|查看)\s*(.+?)(?:文件夹|目录|文件)/)
      return {
        skill: 'file-system',
        action: 'open',
        params: { path: match?.[1]?.trim() || '' },
      }
    }

    if (/重命名|改名|rename/.test(lowerInput)) {
      return {
        skill: 'file-system',
        action: 'rename',
        params: { input },
      }
    }

    // Shell 命令
    if (/^(运行|执行|run|exec)\s/i.test(input) || /^[$>]\s/.test(input)) {
      const command = input.replace(/^(运行|执行|run|exec)\s+/i, '').replace(/^[$>]\s+/, '')
      return {
        skill: 'shell',
        action: 'execute',
        params: { command },
      }
    }

    if (/打开终端|打开命令行|open terminal/.test(lowerInput)) {
      return {
        skill: 'shell',
        action: 'execute',
        params: { command: navigator.platform?.toLowerCase().includes('win') ? 'start powershell' : 'open -a Terminal' },
      }
    }

    // 日历/日程
    if (/(?:添加|新建|创建|设置).*(?:日程|提醒|事件|待办)/.test(lowerInput)) {
      return {
        skill: 'calendar',
        action: 'add',
        params: { input },
      }
    }

    if (/(?:查看|显示|有什么).*(?:日程|提醒|事件|待办)/.test(lowerInput) || /今天.*(?:安排|计划)/.test(lowerInput)) {
      return {
        skill: 'calendar',
        action: 'list',
        params: {},
      }
    }

    // 剪贴板
    if (/剪贴板|粘贴板|clipboard/.test(lowerInput)) {
      return {
        skill: 'clipboard',
        action: 'history',
        params: {},
      }
    }

    if (/(?:复制|copy)\s/.test(lowerInput)) {
      const text = input.replace(/^(?:复制|copy)\s+/i, '')
      return {
        skill: 'clipboard',
        action: 'write',
        params: { text },
      }
    }

    // 记忆
    if (/(?:记住|记下|记录|remember)\s/.test(lowerInput)) {
      const content = input.replace(/^(?:记住|记下|记录|remember)\s+/i, '')
      return {
        skill: 'memory',
        action: 'add',
        params: { content },
      }
    }

    if (/(?:回忆|记得|还记得|recall)/.test(lowerInput)) {
      return {
        skill: 'memory',
        action: 'search',
        params: { query: input },
      }
    }

    // 通用对话
    return {
      skill: 'general',
      action: 'chat',
      params: { input },
    }
  }, [])

  /** 执行 Agent 技能 */
  const executeSkill = useCallback(async (
    skill: SkillType,
    action: string,
    params: Record<string, unknown>
  ): Promise<SkillAction> => {
    const skillAction: SkillAction = { skill, action, params }

    try {
      // 安全检查：确保 Electron API 可用
      if (!window.electronAPI && skill !== 'general') {
        skillAction.success = false
        skillAction.result = '⚠️ 当前环境不支持此操作（未检测到 Electron API）。请确保应用运行在 Electron 桌面环境中。'
        return skillAction
      }

      switch (skill) {
        case 'file-system': {
          if (action === 'search') {
            const result = await window.electronAPI.fs.searchFiles(
              params.dir as string || 'C:\\',
              params.pattern as string
            )
            skillAction.result = result.success
              ? `找到 ${result.data?.length || 0} 个文件:\n${result.data?.map(f => `📄 ${f.name} (${f.path})`).join('\n') || '无'}`
              : `搜索失败: ${result.error}`
            skillAction.success = result.success
          } else if (action === 'open') {
            const targetPath = params.path as string
            if (targetPath) {
              const result = await window.electronAPI.fs.openPath(targetPath)
              skillAction.result = result.success ? `已打开: ${targetPath}` : `打开失败: ${result.error}`
              skillAction.success = result.success
            }
          }
          break
        }

        case 'shell': {
          const result = await window.electronAPI.shell.execute(params.command as string)
          skillAction.result = result.success
            ? `命令执行成功:\n\`\`\`\n${result.data}\n\`\`\``
            : `命令执行失败: ${result.error}`
          skillAction.success = result.success
          break
        }

        case 'calendar': {
          if (action === 'add') {
            const input = params.input as string
            // 简单解析日程信息
            const event = parseCalendarInput(input)
            const result = await window.electronAPI.calendar.addEvent(event)
            if (result.success && result.data) {
              addCalendarEvent(result.data)
              skillAction.result = `✅ 已添加日程: ${result.data.title}`
            } else {
              skillAction.result = `添加日程失败: ${result.error}`
            }
            skillAction.success = result.success
          } else if (action === 'list') {
            const result = await window.electronAPI.calendar.getEvents()
            if (result.success && result.data) {
              const events = result.data
              skillAction.result = events.length > 0
                ? `📅 当前日程:\n${events.map(e => `• ${e.title} (${new Date(e.startTime).toLocaleString()})`).join('\n')}`
                : '📅 暂无日程安排'
            }
            skillAction.success = result.success
          }
          break
        }

        case 'clipboard': {
          if (action === 'history') {
            const result = await window.electronAPI.clipboard.getHistory()
            if (result.success && result.data) {
              const entries = result.data.slice(0, 5)
              skillAction.result = entries.length > 0
                ? `📋 最近剪贴板记录:\n${entries.map((e, i) => `${i + 1}. ${e.content.slice(0, 50)}...`).join('\n')}`
                : '📋 剪贴板历史为空'
            }
            skillAction.success = result.success
          } else if (action === 'write') {
            const result = await window.electronAPI.clipboard.write(params.text as string)
            skillAction.result = result.success ? '✅ 已复制到剪贴板' : `复制失败: ${result.error}`
            skillAction.success = result.success
          }
          break
        }

        case 'memory': {
          if (action === 'add') {
            const result = await window.electronAPI.memory.add({
              content: params.content as string,
              type: 'fact',
              createdAt: Date.now(),
            })
            if (result.success && result.data) {
              addMemory(result.data)
              skillAction.result = `🧠 已记住: "${params.content}"`
            }
            skillAction.success = result.success
          } else if (action === 'search') {
            const result = await window.electronAPI.memory.search(params.query as string)
            if (result.success && result.data) {
              skillAction.result = result.data.length > 0
                ? `🧠 找到相关记忆:\n${result.data.map(m => `• ${m.content}`).join('\n')}`
                : '🧠 没有找到相关的记忆'
            }
            skillAction.success = result.success
          }
          break
        }

        default:
          skillAction.result = ''
          skillAction.success = true
      }
    } catch (error: any) {
      skillAction.success = false
      skillAction.result = `执行失败: ${error.message}`
    }

    return skillAction
  }, [addCalendarEvent, addMemory])

  /** 发送消息并获取 Agent 回复 */
  const sendMessage = useCallback(async (content: string) => {
    let conversationId = currentConversationId
    if (!conversationId) {
      conversationId = useAppStore.getState().createConversation()
    }

    // 添加用户消息
    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content,
      timestamp: Date.now(),
    }
    addMessage(conversationId, userMessage)
    setAgentThinking(true)

    // 创建 AI 响应占位消息
    const aiMessageId = uuidv4()
    const aiMessage: Message = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isTyping: true,
      skillActions: [],
    }
    addMessage(conversationId, aiMessage)

    try {
      // 意图识别
      const intent = detectIntent(content)
      const skillActions: SkillAction[] = []

      // 如果不是通用对话，执行对应技能
      if (intent.skill !== 'general') {
        const action = await executeSkill(intent.skill, intent.action, intent.params)
        skillActions.push(action)
      }

      // 生成 AI 回复
      let responseContent = ''

      if (skillActions.length > 0 && skillActions[0].result) {
        responseContent = skillActions[0].result
      } else {
        // 通用对话 - 使用 AI API（如果配置了）或预设回复
        responseContent = await generateAIResponse(content, settings)
      }

      // 更新 AI 消息
      updateMessage(conversationId, aiMessageId, {
        content: responseContent,
        isTyping: false,
        skillActions,
      })
    } catch (error: any) {
      updateMessage(conversationId, aiMessageId, {
        content: `❌ 抱歉，处理您的请求时出现错误: ${error.message}`,
        isTyping: false,
      })
    } finally {
      setAgentThinking(false)
    }
  }, [currentConversationId, addMessage, updateMessage, setAgentThinking, detectIntent, executeSkill, settings])

  return { sendMessage, detectIntent, executeSkill }
}

// ============== 辅助函数 ==============

/** 简单解析日程输入 */
const parseCalendarInput = (input: string) => {
  // 尝试提取时间
  const timeMatch = input.match(/(\d{1,2})[:\s点](\d{0,2})/)
  const now = new Date()
  let startTime = now.getTime() + 60 * 60 * 1000 // 默认 1 小时后

  if (timeMatch) {
    const hours = parseInt(timeMatch[1])
    const minutes = parseInt(timeMatch[2] || '0')
    now.setHours(hours, minutes, 0, 0)
    startTime = now.getTime()
  }

  // 提取标题（去掉常见的指令词）
  const title = input
    .replace(/(?:添加|新建|创建|设置|提醒我?|日程|事件|待办)[：:]?\s*/g, '')
    .replace(/(\d{1,2})[:\s点](\d{0,2})\s*/g, '')
    .trim() || '新日程'

  return {
    title,
    startTime,
    reminderMinutes: 10,
    color: '#3b82f6',
  }
}

/** 调用本地 Ollama 模型生成回复 */
const generateOllamaResponse = async (
  input: string,
  settings: { ollamaBaseUrl: string; ollamaModel: string; systemPrompt: string }
): Promise<string> => {
  try {
    const response = await fetch(`${settings.ollamaBaseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: settings.ollamaModel,
        messages: [
          { role: 'system', content: settings.systemPrompt },
          { role: 'user', content: input },
        ],
        stream: false,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ollama 返回状态码 ${response.status}`)
    }

    const data = await response.json()
    return data.message?.content || '抱歉，Ollama 未能生成回复。'
  } catch (error: any) {
    return `🔴 本地 Ollama 调用失败: ${error.message}\n\n请确保：\n1. Ollama 已安装并正在运行（\`ollama serve\`）\n2. 模型已下载（\`ollama pull ${settings.ollamaModel}\`）\n3. API 地址配置正确（默认 http://localhost:11434）`
  }
}

/** 生成 AI 回复 */
const generateAIResponse = async (
  input: string,
  settings: {
    apiKey: string
    apiBaseUrl: string
    model: string
    systemPrompt: string
    useLocalOllama: boolean
    ollamaBaseUrl: string
    ollamaModel: string
  }
): Promise<string> => {
  // 优先使用本地 Ollama 模型
  if (settings.useLocalOllama) {
    return generateOllamaResponse(input, settings)
  }

  // 如果配置了 API Key，调用 OpenAI API
  if (settings.apiKey) {
    try {
      const response = await fetch(`${settings.apiBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.apiKey}`,
        },
        body: JSON.stringify({
          model: settings.model,
          messages: [
            { role: 'system', content: settings.systemPrompt },
            { role: 'user', content: input },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      })

      const data = await response.json()
      return data.choices?.[0]?.message?.content || '抱歉，我无法生成回复。'
    } catch (error: any) {
      return `AI 接口调用失败: ${error.message}\n\n请检查 API Key 和网络连接设置。`
    }
  }

  // 没有配置 API Key 时的智能预设回复
  return getPresetResponse(input)
}

/** 预设回复（无 API Key 时的降级方案） */
const getPresetResponse = (input: string): string => {
  const lowerInput = input.toLowerCase()

  if (/你好|hi|hello|嗨/.test(lowerInput)) {
    return '👋 你好！我是你的 AI 桌面助手。我可以帮你：\n\n' +
      '📁 **文件操作** - 搜索文件、浏览目录\n' +
      '💻 **执行命令** - 运行 Shell 命令（输入 `运行 <命令>`）\n' +
      '📅 **日程管理** - 添加/查看日程提醒\n' +
      '📋 **剪贴板** - 查看剪贴板历史\n' +
      '🧠 **记忆** - 记住重要信息\n\n' +
      '试试对我说："搜索文件 package.json" 或 "添加日程 下午3点开会"'
  }

  if (/谢谢|感谢|thank/.test(lowerInput)) {
    return '不客气！有需要随时找我 😊'
  }

  if (/能做什么|功能|帮助|help/.test(lowerInput)) {
    return '我是一个智能桌面助手，拥有以下技能：\n\n' +
      '1. 🔍 **文件搜索** - 说 "搜索文件 xxx"\n' +
      '2. 💻 **Shell 命令** - 说 "运行 dir" 或 "执行 ls"\n' +
      '3. 📅 **日程管理** - 说 "添加日程 明天下午开会"\n' +
      '4. 📋 **剪贴板** - 说 "查看剪贴板"\n' +
      '5. 🧠 **记忆** - 说 "记住 XXX" 或 "还记得 XXX 吗"\n\n' +
      '💡 提示：在设置中配置 OpenAI API Key 后，我就能进行更智能的对话了！'
  }

  return '💡 我理解了你的问题。不过目前我还没配置 AI 对话能力。\n\n' +
    '你可以试试以下指令：\n' +
    '• "运行 systeminfo" - 查看系统信息\n' +
    '• "搜索文件 .txt" - 搜索文本文件\n' +
    '• "添加日程 下午3点团队会议"\n' +
    '• "记住 项目截止日期是下周五"\n\n' +
    '在设置中配置 API Key 后即可开启智能对话！'
}
