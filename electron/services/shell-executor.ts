import { exec } from 'node:child_process'
import type { IpcResponse } from '../../src/types'

/** 危险命令黑名单 */
const DANGEROUS_COMMANDS = [
  'rm -rf /',
  'format c:',
  'del /f /s /q c:',
  'mkfs',
  ':(){:|:&};:',
  'dd if=/dev/zero',
]

/**
 * Shell/Terminal 执行服务
 * 提供安全的命令执行能力，带有危险命令过滤
 */
class ShellExecutorService {
  /** 最大执行超时（毫秒） */
  private readonly TIMEOUT = 30000

  /** 最大输出长度 */
  private readonly MAX_OUTPUT_LENGTH = 10000

  /** 执行 Shell 命令 */
  async execute(command: string): Promise<IpcResponse<string>> {
    // 安全检查：过滤危险命令
    const lowerCommand = command.toLowerCase().trim()
    for (const dangerous of DANGEROUS_COMMANDS) {
      if (lowerCommand.includes(dangerous)) {
        return {
          success: false,
          error: `安全警告：检测到危险命令 "${dangerous}"，已阻止执行`,
        }
      }
    }

    return new Promise((resolve) => {
      // Windows 下 PowerShell 默认输出 GBK 编码，需要先设置为 UTF-8 避免中文乱码
      const isWin = process.platform === 'win32'
      const finalCommand = isWin
        ? `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; ${command}`
        : command

      exec(
        finalCommand,
        {
          timeout: this.TIMEOUT,
          maxBuffer: 1024 * 1024, // 1MB
          encoding: 'utf8',
          shell: isWin ? 'powershell.exe' : '/bin/bash',
          env: { ...process.env, LANG: 'en_US.UTF-8' },
        },
        (error, stdout, stderr) => {
          if (error) {
            // 超时错误
            if (error.killed) {
              resolve({
                success: false,
                error: `命令执行超时（${this.TIMEOUT / 1000}秒）`,
              })
              return
            }

            resolve({
              success: false,
              error: stderr || error.message,
              data: stdout ? this.truncateOutput(stdout) : undefined,
            })
            return
          }

          const output = stdout || stderr || '命令执行成功（无输出）'
          resolve({
            success: true,
            data: this.truncateOutput(output),
          })
        }
      )
    })
  }

  /** 截断过长的输出 */
  private truncateOutput(output: string): string {
    if (output.length > this.MAX_OUTPUT_LENGTH) {
      return output.substring(0, this.MAX_OUTPUT_LENGTH) + '\n... (输出已截断)'
    }
    return output.trim()
  }
}

export const shellExecutorService = new ShellExecutorService()
