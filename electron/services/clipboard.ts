import { clipboard as electronClipboard } from 'electron'
import { v4 as uuidv4 } from 'uuid'
import type { ClipboardEntry, IpcResponse } from '../../src/types'

/**
 * 剪贴板监听与管理服务
 * 定时轮询剪贴板内容变化，维护剪贴板历史记录
 */
class ClipboardService {
  private history: ClipboardEntry[] = []
  private lastContent: string = ''
  private watchInterval: NodeJS.Timeout | null = null
  private onChange: ((entry: ClipboardEntry) => void) | null = null

  /** 最大历史记录数 */
  private readonly MAX_HISTORY = 50

  /** 轮询间隔（毫秒） */
  private readonly POLL_INTERVAL = 1500

  /** 读取当前剪贴板内容 */
  async read(): Promise<IpcResponse<string>> {
    try {
      const text = electronClipboard.readText()
      return { success: true, data: text }
    } catch (error: any) {
      return { success: false, error: `读取剪贴板失败: ${error.message}` }
    }
  }

  /** 写入剪贴板 */
  async write(text: string): Promise<IpcResponse<void>> {
    try {
      electronClipboard.writeText(text)
      this.lastContent = text
      return { success: true }
    } catch (error: any) {
      return { success: false, error: `写入剪贴板失败: ${error.message}` }
    }
  }

  /** 获取剪贴板历史 */
  async getHistory(): Promise<IpcResponse<ClipboardEntry[]>> {
    return { success: true, data: this.history }
  }

  /** 开始监听剪贴板变化 */
  startWatching(callback: (entry: ClipboardEntry) => void): void {
    this.onChange = callback
    this.lastContent = electronClipboard.readText()

    if (this.watchInterval) {
      clearInterval(this.watchInterval)
    }

    this.watchInterval = setInterval(() => {
      const currentContent = electronClipboard.readText()

      if (currentContent && currentContent !== this.lastContent) {
        this.lastContent = currentContent

        const entry: ClipboardEntry = {
          id: uuidv4(),
          content: currentContent,
          type: 'text',
          timestamp: Date.now(),
        }

        // 添加到历史记录（去重）
        const existingIndex = this.history.findIndex((h) => h.content === currentContent)
        if (existingIndex !== -1) {
          this.history.splice(existingIndex, 1)
        }

        this.history.unshift(entry)

        // 限制历史记录数量
        if (this.history.length > this.MAX_HISTORY) {
          this.history = this.history.slice(0, this.MAX_HISTORY)
        }

        // 通知渲染进程
        this.onChange?.(entry)
      }
    }, this.POLL_INTERVAL)
  }

  /** 停止监听 */
  stopWatching(): void {
    if (this.watchInterval) {
      clearInterval(this.watchInterval)
      this.watchInterval = null
    }
    this.onChange = null
  }
}

export const clipboardService = new ClipboardService()
