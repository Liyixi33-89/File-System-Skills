import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { v4 as uuidv4 } from 'uuid'
import type { CalendarEvent, IpcResponse } from '../../src/types'

/**
 * 日历/日程管理服务
 * 使用本地 JSON 文件持久化存储日程事件
 */
class CalendarService {
  private events: CalendarEvent[] = []
  private readonly dataFilePath: string

  constructor() {
    // 数据存储在用户数据目录
    const userDataPath = app?.getPath?.('userData') || path.join(process.cwd(), '.data')
    this.dataFilePath = path.join(userDataPath, 'calendar-events.json')
    this.loadEvents()
  }

  /** 从文件加载事件 */
  private loadEvents(): void {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const data = fs.readFileSync(this.dataFilePath, 'utf-8')
        this.events = JSON.parse(data)
      }
    } catch {
      this.events = []
    }
  }

  /** 保存事件到文件 */
  private saveEvents(): void {
    try {
      const dir = path.dirname(this.dataFilePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(this.dataFilePath, JSON.stringify(this.events, null, 2), 'utf-8')
    } catch (error) {
      console.error('保存日历事件失败:', error)
    }
  }

  /** 获取所有事件 */
  async getEvents(): Promise<IpcResponse<CalendarEvent[]>> {
    return { success: true, data: this.events }
  }

  /** 添加事件 */
  async addEvent(eventData: Omit<CalendarEvent, 'id'>): Promise<IpcResponse<CalendarEvent>> {
    const event: CalendarEvent = {
      ...eventData,
      id: uuidv4(),
    }
    this.events.push(event)
    this.saveEvents()
    return { success: true, data: event }
  }

  /** 更新事件 */
  async updateEvent(eventData: CalendarEvent): Promise<IpcResponse<CalendarEvent>> {
    const index = this.events.findIndex((e) => e.id === eventData.id)
    if (index === -1) {
      return { success: false, error: '事件不存在' }
    }
    this.events[index] = eventData
    this.saveEvents()
    return { success: true, data: eventData }
  }

  /** 删除事件 */
  async deleteEvent(id: string): Promise<IpcResponse<void>> {
    const index = this.events.findIndex((e) => e.id === id)
    if (index === -1) {
      return { success: false, error: '事件不存在' }
    }
    this.events.splice(index, 1)
    this.saveEvents()
    return { success: true }
  }
}

export const calendarService = new CalendarService()
