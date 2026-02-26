import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// ESM 环境下获取 __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        entry: 'electron/main.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              output: {
                // 确保输出为 ESM 格式
                format: 'es',
              },
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        onstart(options) {
          options.reload()
        },
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: ['electron'],
              output: {
                format: 'cjs',
                entryFileNames: '[name].cjs',
              },
            },
          },
          plugins: [
            {
              name: 'force-cjs-electron-import',
              // 后处理：将 electron 的 ESM import 强制替换为 CJS require
              generateBundle(_options, bundle) {
                for (const [, chunk] of Object.entries(bundle)) {
                  if (chunk.type === 'chunk' && chunk.code) {
                    // 替换 import { xxx } from "electron" 为 const { xxx } = require("electron")
                    chunk.code = chunk.code.replace(
                      /import\s*\{([^}]+)\}\s*from\s*["']electron["'];?/g,
                      (_match, imports: string) => {
                        // 将 ESM 的 "as" 别名语法转换为 CJS 解构的 ":" 语法
                        const cjsImports = imports.replace(/\s+as\s+/g, ': ')
                        return `const {${cjsImports}} = require("electron");`
                      }
                    )
                    // 替换 export default xxx 为 module.exports = xxx
                    chunk.code = chunk.code.replace(
                      /export\s+default\s+/g,
                      'module.exports = '
                    )
                  }
                }
              },
            },
          ],
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
