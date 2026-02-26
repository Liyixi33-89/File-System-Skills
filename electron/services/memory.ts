import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { v4 as uuidv4 } from 'uuid'
import type { MemoryEntry, IpcResponse } from '../../src/types'

/**
 * Agent 记忆管理服务
 * 提供对话上下文记忆的持久化存储和简单的关键词搜索
 */
class MemoryService {
  private memories: MemoryEntry[] = []
  private readonly dataFilePath: string

  constructor() {
    const userDataPath = app?.getPath?.('userData') || path.join(process.cwd(), '.data')
    this.dataFilePath = path.join(userDataPath, 'agent-memory.json')
    this.loadMemories()
  }

  /** 从文件加载记忆 */
  private loadMemories(): void {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const data = fs.readFileSync(this.dataFilePath, 'utf-8')
        this.memories = JSON.parse(data)
      }
    } catch {
      this.memories = []
    }
  }

  /** 保存记忆到文件 */
  private saveMemories(): void {
    try {
      const dir = path.dirname(this.dataFilePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(this.dataFilePath, JSON.stringify(this.memories, null, 2), 'utf-8')
    } catch (error) {
      console.error('保存记忆失败:', error)
    }
  }

  /** 获取所有记忆 */
  async getAll(): Promise<IpcResponse<MemoryEntry[]>> {
    return { success: true, data: this.memories }
  }

  /** 添加新记忆 */
  async add(entry: Omit<MemoryEntry, 'id'>): Promise<IpcResponse<MemoryEntry>> {
    const memory: MemoryEntry = {
      ...entry,
      id: uuidv4(),
    }
    this.memories.push(memory)
    this.saveMemories()
    return { success: true, data: memory }
  }

  /** 删除记忆 */
  async remove(id: string): Promise<IpcResponse<void>> {
    const index = this.memories.findIndex((m) => m.id === id)
    if (index === -1) {
      return { success: false, error: '记忆条目不存在' }
    }
    this.memories.splice(index, 1)
    this.saveMemories()
    return { success: true }
  }

  /** 搜索记忆（简单关键词匹配） */
  async search(query: string): Promise<IpcResponse<MemoryEntry[]>> {
    const keywords = query.toLowerCase().split(/\s+/)
    const results = this.memories
      .map((memory) => {
        const content = memory.content.toLowerCase()
        let score = 0
        for (const keyword of keywords) {
          if (content.includes(keyword)) {
            score += 1
          }
        }
        return { ...memory, relevance: score / keywords.length }
      })
      .filter((m) => m.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)

    return { success: true, data: results }
  }
}

export const memoryService = new MemoryService()
