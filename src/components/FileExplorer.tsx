import React, { useEffect, useState } from 'react'
import {
  FolderOpen,
  File,
  ArrowUp,
  RefreshCw,
  Search,
  Trash2,
  ExternalLink,
  HardDrive,
  ChevronRight,
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import type { FileInfo } from '../types'

/** 判断是否为 Windows 平台 */
const isWindows = navigator.platform?.toLowerCase().includes('win')

/** 文件图标颜色映射 */
const FILE_ICON_COLORS: Record<string, string> = {
  '.ts': 'text-blue-400',
  '.tsx': 'text-blue-400',
  '.js': 'text-yellow-400',
  '.jsx': 'text-yellow-400',
  '.json': 'text-green-400',
  '.css': 'text-pink-400',
  '.html': 'text-orange-400',
  '.md': 'text-gray-400',
  '.png': 'text-purple-400',
  '.jpg': 'text-purple-400',
  '.svg': 'text-purple-400',
}

/** 格式化文件大小 */
const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`
}

const FileExplorer: React.FC = () => {
  const { currentPath, fileList, setCurrentPath, setFileList } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [pathInput, setPathInput] = useState(currentPath)

  // 加载目录内容
  const loadDirectory = async (dirPath: string) => {
    setIsLoading(true)
    try {
      const result = await window.electronAPI.fs.readDir(dirPath)
      if (result.success && result.data) {
        setFileList(result.data)
        setCurrentPath(dirPath)
        setPathInput(dirPath)
      }
    } catch {
      // 非 Electron 环境
    } finally {
      setIsLoading(false)
    }
  }

  // 搜索文件
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadDirectory(currentPath)
      return
    }
    setIsLoading(true)
    try {
      const result = await window.electronAPI.fs.searchFiles(currentPath, searchQuery)
      if (result.success && result.data) {
        setFileList(result.data)
      }
    } catch {
      // 忽略
    } finally {
      setIsLoading(false)
    }
  }

  // 打开文件或目录
  const handleOpen = async (file: FileInfo) => {
    if (file.isDirectory) {
      loadDirectory(file.path)
    } else {
      try {
        await window.electronAPI.fs.openPath(file.path)
      } catch {
        // 忽略
      }
    }
  }

  // 返回上级目录
  const handleGoUp = () => {
    const parentPath = currentPath.replace(/[\\/][^\\/]+$/, '') || (isWindows ? 'C:\\' : '/')
    loadDirectory(parentPath)
  }

  // 选择目录
  const handleSelectDirectory = async () => {
    try {
      const result = await window.electronAPI.fs.selectDirectory()
      if (result.success && result.data) {
        loadDirectory(result.data)
      }
    } catch {
      // 忽略
    }
  }

  // 删除文件
  const handleDelete = async (file: FileInfo) => {
    const confirmed = window.confirm(`确定要删除 "${file.name}" 吗？`)
    if (!confirmed) return

    try {
      const result = await window.electronAPI.fs.deleteFile(file.path)
      if (result.success) {
        loadDirectory(currentPath)
      }
    } catch {
      // 忽略
    }
  }

  // 路径导航
  const handlePathSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    loadDirectory(pathInput)
  }

  // 初始加载
  useEffect(() => {
    loadDirectory(currentPath)
  }, [])

  // 面包屑导航
  const pathSegments = currentPath.split(/[\\/]/).filter(Boolean)

  return (
    <div className="flex flex-col h-full p-6">
      {/* 顶部工具栏 */}
      <div className="flex items-center gap-2 mb-4">
        <button
          type="button"
          onClick={handleGoUp}
          className="p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
          aria-label="返回上级目录"
          tabIndex={0}
        >
          <ArrowUp className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => loadDirectory(currentPath)}
          className="p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
          aria-label="刷新"
          tabIndex={0}
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>

        {/* 路径输入 */}
        <form onSubmit={handlePathSubmit} className="flex-1">
          <input
            type="text"
            value={pathInput}
            onChange={(e) => setPathInput(e.target.value)}
            className="w-full bg-dark-800 border border-dark-700 rounded-lg px-3 py-1.5 text-sm text-dark-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
            aria-label="路径"
            tabIndex={0}
          />
        </form>

        <button
          type="button"
          onClick={handleSelectDirectory}
          className="p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
          aria-label="选择目录"
          tabIndex={0}
        >
          <HardDrive className="w-4 h-4" />
        </button>
      </div>

      {/* 搜索栏 */}
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="搜索文件..."
            className="w-full bg-dark-800 border border-dark-700 rounded-lg pl-9 pr-3 py-1.5 text-sm text-dark-200 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            aria-label="搜索文件"
            tabIndex={0}
          />
        </div>
        <button
          type="button"
          onClick={handleSearch}
          className="px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm hover:bg-primary-500 transition-colors"
          aria-label="搜索"
          tabIndex={0}
        >
          搜索
        </button>
      </div>

      {/* 面包屑 */}
      <div className="flex items-center gap-1 mb-3 text-xs text-dark-500 overflow-x-auto">
        {pathSegments.map((segment, index) => (
          <React.Fragment key={index}>
            {index > 0 && <ChevronRight className="w-3 h-3 flex-shrink-0" />}
            <button
              type="button"
              onClick={() => {
                const newPath = pathSegments.slice(0, index + 1).join(isWindows ? '\\' : '/')
                loadDirectory(isWindows ? newPath : '/' + newPath)
              }}
              className="hover:text-dark-300 transition-colors whitespace-nowrap"
              tabIndex={0}
            >
              {segment}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* 文件列表 */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <RefreshCw className="w-6 h-6 text-dark-500 animate-spin" />
          </div>
        ) : fileList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-dark-500">
            <FolderOpen className="w-8 h-8 mb-2" />
            <p className="text-sm">此目录为空</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {fileList.map((file) => (
              <div
                key={file.path}
                role="button"
                tabIndex={0}
                onClick={() => handleOpen(file)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleOpen(file)
                }}
                className="group flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-dark-800/50 cursor-pointer transition-all"
                aria-label={`${file.isDirectory ? '文件夹' : '文件'}: ${file.name}`}
              >
                {/* 图标 */}
                {file.isDirectory ? (
                  <FolderOpen className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                ) : (
                  <File className={`w-4 h-4 flex-shrink-0 ${FILE_ICON_COLORS[file.extension || ''] || 'text-dark-400'}`} />
                )}

                {/* 文件名 */}
                <span className="flex-1 text-sm text-dark-200 truncate">{file.name}</span>

                {/* 文件大小 */}
                {!file.isDirectory && (
                  <span className="text-xs text-dark-500 flex-shrink-0">{formatSize(file.size)}</span>
                )}

                {/* 操作按钮 */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      window.electronAPI.fs.openPath(file.path)
                    }}
                    className="p-1 rounded text-dark-500 hover:text-primary-400"
                    aria-label="外部打开"
                    tabIndex={0}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(file)
                    }}
                    className="p-1 rounded text-dark-500 hover:text-red-400"
                    aria-label="删除"
                    tabIndex={0}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default FileExplorer
