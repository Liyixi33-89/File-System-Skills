import React, { useState } from 'react'
import {
  Settings,
  Key,
  Globe,
  Bot,
  Brain,
  ClipboardList,
  Save,
  Eye,
  EyeOff,
  RotateCcw,
  Info,
  Trash2,
  Server,
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const SettingsPanel: React.FC = () => {
  const { settings, updateSettings, memories, removeMemory } = useAppStore()
  const [showApiKey, setShowApiKey] = useState(false)
  const [localSettings, setLocalSettings] = useState(settings)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    updateSettings(localSettings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReset = () => {
    const defaultSettings = {
      apiKey: '',
      apiBaseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4',
      systemPrompt: `你是一个智能桌面助手，拥有以下技能：
1. 文件系统操作：搜索、浏览、重命名、删除文件
2. Shell 命令执行：运行系统命令
3. 日历管理：添加、查看、修改日程
4. 剪贴板管理：查看剪贴板历史
5. 记忆管理：记住重要信息

请根据用户的自然语言指令，选择合适的技能来完成任务。回复请使用中文。`,
      clipboardWatchEnabled: true,
      maxContextMessages: 20,
      useLocalOllama: true,
      ollamaBaseUrl: 'http://localhost:11434',
ollamaModel: 'qwen2.5:7b',
    }
    setLocalSettings(defaultSettings)
    updateSettings(defaultSettings)
  }

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      <div className="max-w-2xl mx-auto w-full space-y-8">
        {/* 标题 */}
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary-400" />
          <h2 className="text-xl font-bold text-dark-100">设置</h2>
        </div>

        {/* AI 配置 */}
        <section className="space-y-4">
          <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider flex items-center gap-2">
            <Bot className="w-4 h-4" />
            AI 模型配置
          </h3>

          <div className="space-y-3 p-4 rounded-xl bg-dark-800/50 border border-dark-700/50">
            {/* 本地 Ollama 开关 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-green-400" />
                <div>
                  <p className="text-sm text-dark-200">使用本地 Ollama 模型</p>
                  <p className="text-xs text-dark-500">启用后将优先使用本地 Ollama 进行 AI 对话</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLocalSettings({
                    ...localSettings,
                    useLocalOllama: !localSettings.useLocalOllama,
                  })
                }
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  localSettings.useLocalOllama ? 'bg-green-600' : 'bg-dark-600'
                }`}
                role="switch"
                aria-checked={localSettings.useLocalOllama}
                aria-label="本地 Ollama 模型开关"
                tabIndex={0}
              >
                <div
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    localSettings.useLocalOllama ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Ollama 配置（仅在开启时显示） */}
            {localSettings.useLocalOllama && (
              <div className="space-y-3 pl-6 border-l-2 border-green-600/30">
                {/* Ollama API 地址 */}
                <div>
                  <label className="block text-sm text-dark-300 mb-1.5" htmlFor="ollamaBaseUrl">
                    <Globe className="w-3.5 h-3.5 inline mr-1" />
                    Ollama API 地址
                  </label>
                  <input
                    id="ollamaBaseUrl"
                    type="text"
                    value={localSettings.ollamaBaseUrl}
                    onChange={(e) => setLocalSettings({ ...localSettings, ollamaBaseUrl: e.target.value })}
                    placeholder="http://localhost:11434"
                    className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    tabIndex={0}
                  />
                </div>

                {/* Ollama 模型名称 */}
                <div>
                  <label className="block text-sm text-dark-300 mb-1.5" htmlFor="ollamaModel">
                    <Bot className="w-3.5 h-3.5 inline mr-1" />
                    Ollama 模型
                  </label>
                  <input
                    id="ollamaModel"
                    type="text"
                    value={localSettings.ollamaModel}
                    onChange={(e) => setLocalSettings({ ...localSettings, ollamaModel: e.target.value })}
                    placeholder="llama3"
                    className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    tabIndex={0}
                  />
                  <p className="text-xs text-dark-500 mt-1">
                    输入已下载的 Ollama 模型名称，如 llama3、qwen2、mistral 等
                  </p>
                </div>

                {/* Ollama 提示信息 */}
                <div className="flex items-start gap-2 p-3 rounded-lg bg-green-600/5 border border-green-500/10">
                  <Info className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-dark-400">
                    使用本地 Ollama 无需 API Key，数据完全私密。请确保已安装
                    <a href="https://ollama.com" target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline mx-1">Ollama</a>
                    并运行 <code className="text-green-400 bg-dark-900 px-1 rounded">ollama serve</code>。
                  </p>
                </div>
              </div>
            )}

            {/* 分割线 */}
            {!localSettings.useLocalOllama && (
              <div className="border-t border-dark-700/50 pt-3 mt-3" />
            )}

            {/* 远程 API 配置（仅在关闭 Ollama 时显示） */}
            {!localSettings.useLocalOllama && (
              <>
                {/* API Key */}
                <div>
                  <label className="block text-sm text-dark-300 mb-1.5" htmlFor="apiKey">
                    <Key className="w-3.5 h-3.5 inline mr-1" />
                    API Key
                  </label>
                  <div className="relative">
                    <input
                      id="apiKey"
                      type={showApiKey ? 'text' : 'password'}
                      value={localSettings.apiKey}
                      onChange={(e) => setLocalSettings({ ...localSettings, apiKey: e.target.value })}
                      placeholder="sk-..."
                      className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 pr-10 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      tabIndex={0}
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-500 hover:text-dark-300"
                      aria-label={showApiKey ? '隐藏 API Key' : '显示 API Key'}
                      tabIndex={0}
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* API Base URL */}
                <div>
                  <label className="block text-sm text-dark-300 mb-1.5" htmlFor="apiBaseUrl">
                    <Globe className="w-3.5 h-3.5 inline mr-1" />
                    API Base URL
                  </label>
                  <input
                    id="apiBaseUrl"
                    type="text"
                    value={localSettings.apiBaseUrl}
                    onChange={(e) => setLocalSettings({ ...localSettings, apiBaseUrl: e.target.value })}
                    placeholder="https://api.openai.com/v1"
                    className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    tabIndex={0}
                  />
                </div>

                {/* 模型选择 */}
                <div>
                  <label className="block text-sm text-dark-300 mb-1.5" htmlFor="model">
                    <Bot className="w-3.5 h-3.5 inline mr-1" />
                    模型
                  </label>
                  <select
                    id="model"
                    value={localSettings.model}
                    onChange={(e) => setLocalSettings({ ...localSettings, model: e.target.value })}
                    className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    tabIndex={0}
                  >
                    <option value="gpt-4">GPT-4</option>
                    <option value="gpt-4-turbo">GPT-4 Turbo</option>
                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                    <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                    <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
                  </select>
                </div>

                {/* 提示信息 */}
                <div className="flex items-start gap-2 p-3 rounded-lg bg-primary-600/5 border border-primary-500/10">
                  <Info className="w-4 h-4 text-primary-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-dark-400">
                    配置 API Key 后，AI 助手将支持智能对话、多轮推理等高级功能。
                    未配置时仅支持基础的技能命令执行。
                  </p>
                </div>
              </>
            )}
          </div>
        </section>

        {/* 系统提示词 */}
        <section className="space-y-4">
          <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider flex items-center gap-2">
            <Brain className="w-4 h-4" />
            系统提示词
          </h3>

          <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/50">
            <textarea
              value={localSettings.systemPrompt}
              onChange={(e) => setLocalSettings({ ...localSettings, systemPrompt: e.target.value })}
              rows={6}
              className="w-full bg-dark-900 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
              placeholder="输入系统提示词..."
              aria-label="系统提示词"
              tabIndex={0}
            />
          </div>
        </section>

        {/* 功能开关 */}
        <section className="space-y-4">
          <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider flex items-center gap-2">
            <ClipboardList className="w-4 h-4" />
            功能设置
          </h3>

          <div className="space-y-3 p-4 rounded-xl bg-dark-800/50 border border-dark-700/50">
            {/* 剪贴板监听 */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-dark-200">剪贴板自动监听</p>
                <p className="text-xs text-dark-500">自动记录剪贴板变化历史</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLocalSettings({
                    ...localSettings,
                    clipboardWatchEnabled: !localSettings.clipboardWatchEnabled,
                  })
                }
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  localSettings.clipboardWatchEnabled ? 'bg-primary-600' : 'bg-dark-600'
                }`}
                role="switch"
                aria-checked={localSettings.clipboardWatchEnabled}
                aria-label="剪贴板自动监听开关"
                tabIndex={0}
              >
                <div
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    localSettings.clipboardWatchEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* 最大上下文消息数 */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-dark-200">最大上下文消息数</p>
                <p className="text-xs text-dark-500">发送给 AI 的历史消息数量</p>
              </div>
              <select
                value={localSettings.maxContextMessages}
                onChange={(e) =>
                  setLocalSettings({
                    ...localSettings,
                    maxContextMessages: Number(e.target.value),
                  })
                }
                className="bg-dark-900 border border-dark-600 rounded-lg px-2 py-1 text-sm text-dark-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
                tabIndex={0}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </section>

        {/* Agent 记忆管理 */}
        <section className="space-y-4">
          <h3 className="text-sm font-medium text-dark-300 uppercase tracking-wider flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Agent 记忆 ({memories.length})
          </h3>

          <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/50">
            {memories.length === 0 ? (
              <p className="text-sm text-dark-500 text-center py-4">
                暂无记忆条目。对我说"记住 xxx"即可添加。
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {memories.map((memory) => (
                  <div
                    key={memory.id}
                    className="flex items-start gap-2 p-2 rounded-lg bg-dark-900/50 group"
                  >
                    <Brain className="w-3.5 h-3.5 text-purple-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-dark-200">{memory.content}</p>
                      <p className="text-xs text-dark-500 mt-0.5">
                        {new Date(memory.createdAt).toLocaleDateString('zh-CN')}
                        {' · '}
                        {memory.type === 'fact' ? '事实' : memory.type === 'preference' ? '偏好' : '上下文'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMemory(memory.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-dark-500 hover:text-red-400 transition-all"
                      aria-label="删除记忆"
                      tabIndex={0}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 保存按钮 */}
        <div className="flex items-center gap-3 pt-4 border-t border-dark-800">
          <button
            type="button"
            onClick={handleSave}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              saved
                ? 'bg-green-600 text-white'
                : 'bg-primary-600 text-white hover:bg-primary-500'
            }`}
            aria-label="保存设置"
            tabIndex={0}
          >
            <Save className="w-4 h-4" />
            {saved ? '已保存 ✓' : '保存设置'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-dark-400 hover:text-dark-200 hover:bg-dark-800 transition-colors"
            aria-label="重置设置"
            tabIndex={0}
          >
            <RotateCcw className="w-4 h-4" />
            重置默认
          </button>
        </div>
      </div>
    </div>
  )
}

export default SettingsPanel
