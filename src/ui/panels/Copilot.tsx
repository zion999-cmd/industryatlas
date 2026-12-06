import { useEffect, useMemo, useRef, useState } from 'react'
import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import { opsToActions, parseCopilotReply, validateOp, type CopilotOp } from '../../core/copilot'
import { localCopilot } from '../../core/copilot-local'
import type { AtlasAction, AtlasState } from '../../core/state'
import { askModel, fetchServerStatus, loadConfig, saveConfig, type CopilotConfig } from '../lib/copilotClient'
import { useLocale } from '../../i18n/locale'
import { useTr } from '../../i18n/ui'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  economicContext?: { modelId: string; values: Record<string, number>; output: unknown } | null
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  engine?: 'model' | 'local-rules'
  applied?: string[]
  rejected?: string[]
  pending?: boolean
  error?: boolean
}

const SUGGESTIONS = [
  '一部短剧如何诞生？',
  '观众充的 100 元去哪了？',
  '免费观众为什么值钱？',
  '9.9 元工具包怎么赚钱？',
]

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}

function MessageBody({ content }: { content: string }) {
  const lines = content.split('\n')
  return (
    <>
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} style={{ height: 6 }} />
        if (line.startsWith('- ')) {
          return (
            <div key={i} style={{ paddingLeft: 10 }}>
              · {renderInline(line.slice(2))}
            </div>
          )
        }
        if (line.startsWith('> ')) {
          return (
            <div key={i} style={{ color: '#7f92a8', fontSize: 10.5, marginTop: 4 }}>
              {renderInline(line.slice(2))}
            </div>
          )
        }
        return <div key={i}>{renderInline(line)}</div>
      })}
    </>
  )
}

export function Copilot({ atlas, state, dispatch, economicContext }: Props) {
  const t = useTr()
  const [locale] = useLocale()
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'system',
      content:
        '我可以解释产业概念、追踪资金流、定位节点，并直接把你带到地图上的位置。没有配置模型时，我会用本地知识规则回答（明确标注），地图功能不受影响。',
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [config, setConfig] = useState<CopilotConfig>(() => loadConfig())
  const [serverKey, setServerKey] = useState(false)
  const [serverSource, setServerSource] = useState<'env' | 'pi' | null>(null)
  const [serverInfo, setServerInfo] = useState<{ model: string | null; baseUrlHost: string | null; provider: string | null }>({
    model: null,
    baseUrlHost: null,
    provider: null,
  })
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    fetchServerStatus().then((status) => {
      if (!alive) return
      setServerKey(status.serverKeyConfigured)
      setServerSource(status.source)
      setServerInfo({ model: status.model, baseUrlHost: status.baseUrlHost, provider: status.provider })
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  // 两种模式互斥：自带凭证需要地址+模型；否则依赖服务端配置
  const userModeReady = Boolean(config.apiKey && config.baseUrl && config.model)
  const modelReady = useMemo(() => userModeReady || serverKey, [userModeReady, serverKey])

  const runOps = (ops: unknown[]): { applied: string[]; rejected: string[] } => {
    const valid: CopilotOp[] = []
    const rejected: string[] = []
    for (const raw of ops) {
      const result = validateOp(atlas, raw, locale)
      if (result.ok) valid.push(result.op)
      else rejected.push(result.reason)
    }
    if (valid.length > 0) {
      const { actions, applied, rejected: capped } = opsToActions(atlas, state, valid, locale)
      actions.forEach((action) => dispatch(action))
      dispatch({ type: 'notice', message: t('Copilot 已联动地图：{list}', { list: applied.join('; ') }) })
      // 超额操作的拒绝原因同样要在对话里明确展示，不能静默丢弃
      return { applied, rejected: [...rejected, ...capped] }
    }
    return { applied: [], rejected }
  }

  const send = async (rawQuestion: string) => {
    const question = rawQuestion.trim()
    if (!question || busy) return
    setInput('')
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: question }
    const pendingId = `a-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: pendingId, role: 'assistant', content: t('正在查知识库与地图…'), pending: true },
    ])
    setBusy(true)

    const history = messages
      .filter((m) => m.role !== 'system' && !m.pending)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

    try {
      if (modelReady) {
        const economicText = economicContext
        ? `${economicContext.modelId}\n${Object.entries(economicContext.values)
            .map(([key, value]) => `${key}=${value}`)
            .join(', ')}\n${JSON.stringify((economicContext.output as { results?: unknown })?.results ?? {})}`
        : ''
      const result = await askModel(atlas, state, question, history, config, locale, economicText)
        if (!result.ok || result.content === undefined) {
          const local = localCopilot(atlas, state, question, locale)
          const { applied, rejected } = runOps(local.ops)
          setMessages((prev) =>
            prev.map((m) =>
              m.id === pendingId
                ? {
                    id: pendingId,
                    role: 'assistant',
                    content: `${local.reply}\n\n> ${t('模型调用失败：{error}。已自动降级为本地规则回答，地图仍可正常使用。', { error: result.error ?? t('未知错误') })}`,
                    engine: 'local-rules',
                    applied,
                    rejected,
                    error: true,
                  }
                : m,
            ),
          )
          return
        }

        const parsed = parseCopilotReply(result.content)
        const { applied, rejected } = runOps(parsed.ops)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingId
              ? {
                  id: pendingId,
                  role: 'assistant',
                  content: parsed.reply || t('（模型没有返回文字内容）'),
                  engine: 'model',
                  applied,
                  rejected,
                }
              : m,
          ),
        )
      } else {
        const local = localCopilot(atlas, state, question, locale)
        const { applied, rejected } = runOps(local.ops)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingId
              ? { id: pendingId, role: 'assistant', content: local.reply, engine: 'local-rules', applied, rejected }
              : m,
          ),
        )
      }
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingId
            ? {
                id: pendingId,
                role: 'assistant',
                error: true,
                content: t('出错了：{error}。地图功能不受影响，可以继续手动探索。', { error: (error as Error).message }),
              }
            : m,
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  const updateConfig = (patch: Partial<CopilotConfig>) => {
    const next = { ...config, ...patch }
    setConfig(next)
    saveConfig(next)
  }

  return (
    <div className="copilot">
      <div className="chat-scroll" ref={scrollRef}>
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.role} ${m.pending ? 'pending' : ''} ${m.error ? 'error' : ''}`}>
            <MessageBody content={m.id === 'welcome' ? t(m.content) : m.content} />
            {m.applied?.length || m.rejected?.length ? (
              <div className="msg-meta">
                {m.applied?.map((a) => (
                  <span className="op-badge" key={a}>
                    ✓ {a}
                  </span>
                ))}
                {m.rejected?.map((r) => (
                  <span className="op-badge rejected" key={r}>
                    ✗ {r}
                  </span>
                ))}
              </div>
            ) : null}
            {m.engine ? (
              <div className="msg-meta">
                {m.engine === 'model' ? t('模型回答') : t('本地规则回答（未连接模型）')}
              </div>
            ) : null}
          </div>
        ))}

        {showSettings ? (
          <div className="settings">
            <strong style={{ fontSize: 12 }}>{t('模型服务设置')}</strong>
            {serverKey ? (
              <div className="server-config" data-testid="server-config">
                <div className="server-config-head">
                  <span className="tag accent">{t('服务端已配置')}</span>
                  <span className="tag">{serverSource === 'pi' ? t('本机 Pi') : t('环境变量')}</span>
                </div>
                <dl>
                  {serverInfo.provider ? (
                    <>
                      <dt>Provider</dt>
                      <dd>{serverInfo.provider}</dd>
                    </>
                  ) : null}
                  {serverInfo.model ? (
                    <>
                      <dt>{t('模型')}</dt>
                      <dd>{serverInfo.model}</dd>
                    </>
                  ) : null}
                  {serverInfo.baseUrlHost ? (
                    <>
                      <dt>{t('地址')}</dt>
                      <dd>{serverInfo.baseUrlHost}</dd>
                    </>
                  ) : null}
                  <dt>{t('凭证')}</dt>
                  <dd>{t('已配置（仅服务端，不显示）')}</dd>
                </dl>
                <div className="hint">
                  {t('下面的输入框留空即使用这套配置；如果要换成你自己的模型，请同时填写地址、模型和你的 Key。')}
                </div>
              </div>
            ) : (
              <div className="hint">{t('当前没有服务端模型配置，填写下面的地址、模型和 Key 即可使用自己的模型。')}</div>
            )}
            <label>
              {t('服务地址（OpenAI 兼容）')}
              <input
                placeholder={serverKey ? t('留空则使用服务端配置') : 'https://api.openai.com/v1'}
                value={config.baseUrl}
                onChange={(e) => updateConfig({ baseUrl: e.target.value })}
                data-testid="copilot-base-url"
              />
            </label>
            <label>
              {t('模型名称')}
              <input
                placeholder={serverKey ? t('留空则使用服务端模型') : 'gpt-4o-mini'}
                value={config.model}
                onChange={(e) => updateConfig({ model: e.target.value })}
                data-testid="copilot-model"
              />
            </label>
            <label>
              {t('API Key（默认只存在当前标签页，不进代码与仓库）')}
              <input
                type="password"
                placeholder={serverKey ? t('留空则使用服务端凭证') : 'sk-...'}
                value={config.apiKey}
                onChange={(e) => updateConfig({ apiKey: e.target.value })}
                data-testid="copilot-api-key"
              />
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(config.remember)}
                onChange={(e) => updateConfig({ remember: e.target.checked })}
                data-testid="copilot-remember"
              />
              <span className="hint">{t('记住凭证（仅本机浏览器，明示后才会持久化）')}</span>
            </label>
            <div className="row">
              <span className="hint">
                {t('请求经由本地最小代理转发（/api/copilot）。服务端凭证只会发往服务端配置的地址，自定义地址必须同时使用你自己的 Key。')}
              </span>
            </div>
            <div className="row">
              <button className="chip" onClick={() => setShowSettings(false)}>
                {t('收起')}
              </button>
              <span className="hint">
                {t('当前状态：')}{modelReady ? t('已配置模型服务') : t('未配置 → 使用本地规则')}
                {serverKey
                  ? serverSource === 'pi'
                    ? t('（复用本机 Pi{model}，凭证只在服务端）', { model: serverInfo.model ? ` · ${serverInfo.model}` : '' })
                    : t('（服务端已有凭证{model}）', { model: serverInfo.model ? ` · ${serverInfo.model}` : '' })
                  : ''}
              </span>
            </div>
          </div>
        ) : null}

        {messages.length <= 1 ? (
          <div className="settings" style={{ background: 'transparent', borderStyle: 'dashed' }}>
            <span className="hint">{t('可以试着问：')}</span>
            <div className="chain-links">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="node-link" onClick={() => send(t(s))}>
                  {t(s)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="chat-input">
        <textarea
          value={input}
          placeholder={t('问点什么，例如：9.9 元工具包怎么实现后端变现？')}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send(input)
            }
          }}
          data-testid="copilot-input"
        />
        <div className="chat-actions">
          <button className="send-btn" disabled={busy || !input.trim()} onClick={() => void send(input)} data-testid="copilot-send">
            {busy ? t('思考中…') : t('提问')}
          </button>
          <button className="link-btn" onClick={() => setShowSettings((v) => !v)} data-testid="copilot-settings">
            {t('模型设置')}
          </button>
          <span className="engine-note">
            {modelReady
              ? serverKey && !config.apiKey
                ? t('使用服务端模型{model}', { model: serverInfo.model ? `（${serverInfo.model}）` : '' })
                : t('使用你填写的模型')
              : t('未配置模型：用本地规则回答，地图照常可用')}
          </span>
        </div>
        {state.selectedId ? (
          <div className="engine-note" style={{ maxWidth: 'none', textAlign: 'left', marginTop: 4 }}>
            {t('上下文已带入：')}{entityName(atlas, state.selectedId)}
            {state.pathId ? ` · ${t('路径')} ${atlas.pathById.get(state.pathId)?.title ?? ''}` : ''}
          </div>
        ) : null}
      </div>
    </div>
  )
}
