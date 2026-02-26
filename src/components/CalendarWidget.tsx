import React, { useState, useEffect } from 'react'
import { Plus, Check, Trash2, CalendarDays, Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import type { CalendarEvent } from '../types'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'

const CalendarWidget: React.FC = () => {
  const { calendarEvents, addCalendarEvent, updateCalendarEvent, removeCalendarEvent } = useAppStore()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showAddForm, setShowAddForm] = useState(false)
  const [newEventTitle, setNewEventTitle] = useState('')
  const [newEventTime, setNewEventTime] = useState('09:00')

  // 初始加载日历事件
  useEffect(() => {
    const loadEvents = async () => {
      try {
        const result = await window.electronAPI.calendar.getEvents()
        if (result.success && result.data) {
          useAppStore.getState().setCalendarEvents(result.data)
        }
      } catch {
        // 非 Electron 环境忽略
      }
    }
    loadEvents()
  }, [])

  // 生成月历网格
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

  // 选中日期的事件
  const selectedDayEvents = calendarEvents.filter((event) =>
    isSameDay(new Date(event.startTime), selectedDate)
  )

  const handleAddEvent = async () => {
    if (!newEventTitle.trim()) return

    const [hours, minutes] = newEventTime.split(':').map(Number)
    const startTime = new Date(selectedDate)
    startTime.setHours(hours, minutes, 0, 0)

    const eventData = {
      title: newEventTitle.trim(),
      startTime: startTime.getTime(),
      color: '#3b82f6',
      reminderMinutes: 10,
    }

    try {
      const result = await window.electronAPI.calendar.addEvent(eventData)
      if (result.success && result.data) {
        addCalendarEvent(result.data)
      }
    } catch {
      // 非 Electron 环境直接添加
      addCalendarEvent({ ...eventData, id: Date.now().toString() })
    }

    setNewEventTitle('')
    setShowAddForm(false)
  }

  const handleToggleComplete = async (event: CalendarEvent) => {
    const updated = { ...event, completed: !event.completed }
    try {
      await window.electronAPI.calendar.updateEvent(updated)
    } catch {
      // 忽略
    }
    updateCalendarEvent(updated)
  }

  const handleDeleteEvent = async (id: string) => {
    try {
      await window.electronAPI.calendar.deleteEvent(id)
    } catch {
      // 忽略
    }
    removeCalendarEvent(id)
  }

  const weekDays = ['一', '二', '三', '四', '五', '六', '日']

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {/* 月份切换 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-dark-100">
          {format(currentMonth, 'yyyy年 M月', { locale: zhCN })}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-1.5 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
            aria-label="上个月"
            tabIndex={0}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date())}
            className="px-3 py-1 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
            aria-label="回到今天"
            tabIndex={0}
          >
            今天
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-1.5 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
            aria-label="下个月"
            tabIndex={0}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 日历网格 */}
      <div className="mb-6">
        {/* 星期头 */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {weekDays.map((day) => (
            <div key={day} className="text-center text-xs text-dark-500 py-1">
              {day}
            </div>
          ))}
        </div>

        {/* 日期网格 */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const hasEvent = calendarEvents.some((e) => isSameDay(new Date(e.startTime), day))
            const isSelected = isSameDay(day, selectedDate)
            const isCurrentMonth = isSameMonth(day, currentMonth)

            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={`relative p-2 rounded-lg text-sm transition-all ${
                  isSelected
                    ? 'bg-primary-600 text-white'
                    : isToday(day)
                    ? 'bg-primary-600/10 text-primary-400 border border-primary-500/30'
                    : isCurrentMonth
                    ? 'text-dark-200 hover:bg-dark-800'
                    : 'text-dark-600 hover:bg-dark-800/50'
                }`}
                aria-label={format(day, 'yyyy年M月d日', { locale: zhCN })}
                tabIndex={0}
              >
                {format(day, 'd')}
                {hasEvent && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary-400" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* 选中日期的事件列表 */}
      <div className="flex-1">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-dark-200">
            <CalendarDays className="w-4 h-4 inline mr-1.5" />
            {format(selectedDate, 'M月d日 EEEE', { locale: zhCN })}
          </h3>
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="p-1.5 rounded-lg text-dark-400 hover:text-primary-400 hover:bg-dark-800 transition-colors"
            aria-label="添加日程"
            tabIndex={0}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* 添加日程表单 */}
        {showAddForm && (
          <div className="mb-3 p-3 rounded-xl bg-dark-800 border border-dark-700 animate-slide-in-up">
            <input
              type="text"
              value={newEventTitle}
              onChange={(e) => setNewEventTitle(e.target.value)}
              placeholder="输入日程标题..."
              className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500 mb-2"
              onKeyDown={(e) => e.key === 'Enter' && handleAddEvent()}
              aria-label="日程标题"
              tabIndex={0}
            />
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-dark-500" />
              <input
                type="time"
                value={newEventTime}
                onChange={(e) => setNewEventTime(e.target.value)}
                className="bg-dark-900 border border-dark-600 rounded-lg px-3 py-1.5 text-sm text-dark-100 focus:outline-none focus:ring-1 focus:ring-primary-500"
                aria-label="日程时间"
                tabIndex={0}
              />
              <button
                type="button"
                onClick={handleAddEvent}
                className="ml-auto px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm hover:bg-primary-500 transition-colors"
                aria-label="确认添加"
                tabIndex={0}
              >
                添加
              </button>
            </div>
          </div>
        )}

        {/* 事件列表 */}
        <div className="space-y-2">
          {selectedDayEvents.length === 0 ? (
            <p className="text-sm text-dark-500 text-center py-4">暂无日程安排</p>
          ) : (
            selectedDayEvents.map((event) => (
              <div
                key={event.id}
                className={`flex items-center gap-3 p-3 rounded-xl bg-dark-800/50 border border-dark-700/50 group transition-all ${
                  event.completed ? 'opacity-50' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleComplete(event)}
                  className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    event.completed
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-dark-500 hover:border-primary-400'
                  }`}
                  aria-label={event.completed ? '标记未完成' : '标记完成'}
                  tabIndex={0}
                >
                  {event.completed && <Check className="w-3 h-3" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${event.completed ? 'line-through text-dark-500' : 'text-dark-200'}`}>
                    {event.title}
                  </p>
                  <p className="text-xs text-dark-500">
                    {format(new Date(event.startTime), 'HH:mm')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(event.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-dark-500 hover:text-red-400 transition-all"
                  aria-label={`删除日程: ${event.title}`}
                  tabIndex={0}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default CalendarWidget
