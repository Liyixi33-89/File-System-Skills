import fs from 'node:fs'
import path from 'node:path'
import type { FileInfo, IpcResponse } from '../../src/types'

/**
 * 文件系统操作服务
 * 提供文件搜索、读取目录、重命名、删除等能力
 */
class FileSystemService {
  /** 读取目录内容 */
  async readDir(dirPath: string): Promise<IpcResponse<FileInfo[]>> {
    try {
      const entries = await fs.promises.readdir(dirPath, { withFileTypes: true })
      const files: FileInfo[] = []

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name)
        try {
          const stats = await fs.promises.stat(fullPath)
          files.push({
            name: entry.name,
            path: fullPath,
            isDirectory: entry.isDirectory(),
            size: stats.size,
            modifiedTime: stats.mtimeMs,
            extension: entry.isDirectory() ? undefined : path.extname(entry.name).toLowerCase(),
          })
        } catch {
          // 跳过无法访问的文件
        }
      }

      // 目录优先，然后按名称排序
      files.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1
        if (!a.isDirectory && b.isDirectory) return 1
        return a.name.localeCompare(b.name)
      })

      return { success: true, data: files }
    } catch (error: any) {
      return { success: false, error: `读取目录失败: ${error.message}` }
    }
  }

  /** 递归搜索文件 */
  async searchFiles(dir: string, pattern: string): Promise<IpcResponse<FileInfo[]>> {
    try {
      const results: FileInfo[] = []
      const regex = new RegExp(pattern, 'i')
      await this.searchRecursive(dir, regex, results, 0, 5) // 最多递归 5 层
      return { success: true, data: results.slice(0, 100) } // 最多返回 100 个结果
    } catch (error: any) {
      return { success: false, error: `搜索文件失败: ${error.message}` }
    }
  }

  private async searchRecursive(
    dir: string,
    regex: RegExp,
    results: FileInfo[],
    depth: number,
    maxDepth: number
  ): Promise<void> {
    if (depth > maxDepth || results.length >= 100) return

    try {
      const entries = await fs.promises.readdir(dir, { withFileTypes: true })

      for (const entry of entries) {
        if (results.length >= 100) break

        const fullPath = path.join(dir, entry.name)

        // 跳过隐藏文件和 node_modules
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue

        if (regex.test(entry.name)) {
          try {
            const stats = await fs.promises.stat(fullPath)
            results.push({
              name: entry.name,
              path: fullPath,
              isDirectory: entry.isDirectory(),
              size: stats.size,
              modifiedTime: stats.mtimeMs,
              extension: entry.isDirectory() ? undefined : path.extname(entry.name).toLowerCase(),
            })
          } catch {
            // 跳过
          }
        }

        if (entry.isDirectory()) {
          await this.searchRecursive(fullPath, regex, results, depth + 1, maxDepth)
        }
      }
    } catch {
      // 跳过无法访问的目录
    }
  }

  /** 重命名文件 */
  async renameFile(oldPath: string, newPath: string): Promise<IpcResponse<void>> {
    try {
      await fs.promises.rename(oldPath, newPath)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: `重命名失败: ${error.message}` }
    }
  }

  /** 删除文件 */
  async deleteFile(filePath: string): Promise<IpcResponse<void>> {
    try {
      const stats = await fs.promises.stat(filePath)
      if (stats.isDirectory()) {
        await fs.promises.rm(filePath, { recursive: true })
      } else {
        await fs.promises.unlink(filePath)
      }
      return { success: true }
    } catch (error: any) {
      return { success: false, error: `删除失败: ${error.message}` }
    }
  }

  /** 获取文件信息 */
  async getFileInfo(filePath: string): Promise<IpcResponse<FileInfo>> {
    try {
      const stats = await fs.promises.stat(filePath)
      const name = path.basename(filePath)
      return {
        success: true,
        data: {
          name,
          path: filePath,
          isDirectory: stats.isDirectory(),
          size: stats.size,
          modifiedTime: stats.mtimeMs,
          extension: stats.isDirectory() ? undefined : path.extname(name).toLowerCase(),
        },
      }
    } catch (error: any) {
      return { success: false, error: `获取文件信息失败: ${error.message}` }
    }
  }
}

export const fileSystemService = new FileSystemService()
