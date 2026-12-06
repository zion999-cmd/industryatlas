import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { CERTAINTY_LABEL, type Entity, type Profile } from '../../core/types'
import { focusNode } from '../lib/navigate'

const FIELD_LABELS: Record<keyof Profile, string> = {
  what: '是什么',
  why: '为什么存在',
  whoProduces: '谁在生产',
  whoUses: '谁在使用',
  whoPays: '谁在付费',
  inputs: '输入',
  outputs: '输出',
  upstream: '上游',
  downstream: '下游',
  pricing: '如何收费',
  economics: '收益与成本',
  businessModel: '商业模式',
  risks: '风险',
  relatedConcepts: '关联概念',
  cases: '典型案例',
  chain: '经营链路',
}

const STAGE_LABELS: Record<string, string> = {
  upstream: '上游资源',
  offering: '产品与服务',
  acquisition: '获客',
  customer: '客户',
  revenue: '收入来源',
  cost: '成本',
  retention: '复购与后端',
}

const HIDDEN_FIELDS: (keyof Profile)[] = ['relatedConcepts', 'cases', 'chain']

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
}

function fieldValue(key: keyof Profile, value: unknown): string | null {
  void key
  if (Array.isArray(value)) return value.filter(Boolean).join('；')
  if (typeof value === 'string' && value.trim()) return value
  return null
}

function EntityDossier({
  atlas,
  entity,
  state,
  dispatch,
}: {
  atlas: AtlasIndex
  entity: Entity
  state: AtlasState
  dispatch: (a: AtlasAction) => void
}) {
  const typeMeta = atlas.typeById.get(entity.type)
  const cluster = atlas.clusterById.get(entity.clusterId)
  const level = entity.levelId ? atlas.levelById.get(entity.levelId) : undefined
  const fields = (typeMeta?.dossierFields ?? []).filter(
    (f) => !HIDDEN_FIELDS.includes(f) && fieldValue(f, entity.profile?.[f]) !== null,
  )
  const extraFields = (Object.keys(FIELD_LABELS) as (keyof Profile)[])
    .filter((f) => !HIDDEN_FIELDS.includes(f) && !fields.includes(f))
    .filter((f) => fieldValue(f, entity.profile?.[f]) !== null)

  const relations = [...(atlas.outgoing.get(entity.id) ?? []), ...(atlas.incoming.get(entity.id) ?? [])]
  const relatedContrasts = (atlas.domain.contrasts ?? []).filter((contrast) =>
    contrast.items.some((item) => item.entityId === entity.id),
  )

  return (
    <div data-testid="dossier">
      <div className="dossier-head">
        <div className="eyebrow">
          <span className="tag">{level ? `${level.id} ${level.label}` : '横切'}</span>
          <span className="tag">{cluster?.label ?? entity.clusterId}</span>
          <span className="tag">{typeMeta?.label ?? entity.type}</span>
          <span className={`tag ${entity.certainty === 'fact' ? 'accent' : 'warn'}`}>
            {CERTAINTY_LABEL[entity.certainty]}
          </span>
        </div>
        <h3>{entity.name}</h3>
        <div className="en">{entity.en}</div>

        <div className="plain-box">{entity.plain}</div>
        <p className="pro-box">{entity.pro}</p>

        <dl className="field-grid">
          {[...fields, ...extraFields].map((f) => {
            const value = fieldValue(f, entity.profile?.[f])
            if (!value) return null
            return (
              <div key={f} style={{ display: 'contents' }}>
                <dt>{FIELD_LABELS[f]}</dt>
                <dd>{value}</dd>
              </div>
            )
          })}
        </dl>

        {entity.profile?.chain ? (
          <>
            <h4 className="sub-title">
              经营链路解剖
              <span className="tag warn">{CERTAINTY_LABEL[entity.profile.chain.certainty]}</span>
            </h4>
            <div className="chain">
              {entity.profile.chain.stages.map((stage) => (
                <div className="chain-stage" key={stage.stage}>
                  <span className="cs-name">{STAGE_LABELS[stage.stage] ?? stage.stage}</span>
                  <div>
                    <span className="cs-note">{stage.note}</span>
                    <div className="chain-links">
                      {stage.nodeIds.map((id) => (
                        <button
                          key={id}
                          className="node-link"
                          onClick={() => focusNode(atlas, state, dispatch, id)}
                        >
                          {entityName(atlas, id)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {entity.profile.chain.gaps?.length ? (
              <dl className="field-grid">
                <dt>可能缺失</dt>
                <dd>{entity.profile.chain.gaps.join('；')}</dd>
                {entity.profile.chain.extensions?.length ? (
                  <>
                    <dt>能力延伸</dt>
                    <dd>{entity.profile.chain.extensions.join('；')}</dd>
                  </>
                ) : null}
              </dl>
            ) : null}
          </>
        ) : null}

        {entity.profile?.relatedConcepts?.length ? (
          <>
            <h4 className="sub-title">关联概念</h4>
            <div className="chain-links">
              {entity.profile.relatedConcepts.map((id) => (
                <button
                  key={id}
                  className="node-link"
                  onClick={() => focusNode(atlas, state, dispatch, id)}
                >
                  {entityName(atlas, id)}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {relatedContrasts.length > 0 ? (
          <>
            <h4 className="sub-title">与相近概念的区别</h4>
            <div className="contrast-list">
              {relatedContrasts.map((contrast) => (
                <div className="contrast-card" key={contrast.id}>
                  <div className="contrast-title">{contrast.title}</div>
                  <div className="contrast-question">{contrast.question}</div>
                  {contrast.items.map((item) => (
                    <div
                      className={`contrast-item ${item.entityId === entity.id ? 'is-self' : ''}`}
                      key={`${contrast.id}-${item.label}`}
                    >
                      {item.entityId && item.entityId !== entity.id ? (
                        <button
                          className="contrast-label"
                          onClick={() => focusNode(atlas, state, dispatch, item.entityId!)}
                        >
                          {item.label}
                        </button>
                      ) : (
                        <span className="contrast-label">{item.label}</span>
                      )}
                      <span className="contrast-text">{item.distinction}</span>
                    </div>
                  ))}
                  {contrast.summary ? <div className="contrast-summary">{contrast.summary}</div> : null}
                </div>
              ))}
            </div>
          </>
        ) : null}

        <h4 className="sub-title">
          关系 <span className="tag">{relations.length}</span>
        </h4>
        <div className="relation-list">
          {relations.map((rel, index) => {
            const outgoing = rel.from === entity.id
            const otherId = outgoing ? rel.to : rel.from
            const kind = atlas.kindById.get(rel.kind)
            return (
              <button
                key={`${rel.from}-${rel.to}-${rel.kind}-${index}`}
                className="relation-row"
                onClick={() => focusNode(atlas, state, dispatch, otherId)}
                data-testid="relation-row"
              >
                <span>
                  <span className="r-kind" style={{ color: kind?.color }}>
                    {outgoing ? '→' : '←'} {kind?.label ?? rel.kind}
                  </span>
                  <span className="r-plain" style={{ display: 'block' }}>
                    {rel.plain}
                  </span>
                </span>
                <span className="r-target">{entityName(atlas, otherId)}</span>
              </button>
            )
          })}
        </div>

        {entity.source ? (
          <p className="rail-note" style={{ marginTop: 12 }}>
            来源状态：{entity.source}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function CompareView({ atlas, ids, dispatch }: { atlas: AtlasIndex; ids: string[]; dispatch: (a: AtlasAction) => void }) {
  const entities = ids.map((id) => atlas.entityById.get(id)).filter((e): e is Entity => Boolean(e))
  return (
    <div>
      <h4 className="sub-title">
        节点对比
        <button className="link-btn" onClick={() => dispatch({ type: 'clearCompare' })}>
          退出对比
        </button>
      </h4>
      <div className="compare-grid">
        {entities.map((e) => (
          <div className="compare-card" key={e.id}>
            <h4>{e.name}</h4>
            <p className="pro-box" style={{ marginTop: 2 }}>
              {e.plain}
            </p>
            <dl className="field-grid">
              {e.profile?.whoPays ? (
                <>
                  <dt>谁在付费</dt>
                  <dd>{e.profile.whoPays}</dd>
                </>
              ) : null}
              {e.profile?.pricing ? (
                <>
                  <dt>如何收费</dt>
                  <dd>{e.profile.pricing}</dd>
                </>
              ) : null}
              {e.profile?.economics ? (
                <>
                  <dt>经济性</dt>
                  <dd>{e.profile.economics}</dd>
                </>
              ) : null}
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Dossier({ atlas, state, dispatch }: Props) {
  const entity = state.selectedId ? atlas.entityById.get(state.selectedId) : undefined

  if (state.compareIds.length >= 2) {
    return <CompareView atlas={atlas} ids={state.compareIds} dispatch={dispatch} />
  }

  if (!entity) {
    return (
      <div className="empty-hint">
        <p>
          <strong>先点一个节点。</strong>
        </p>
        <p>
          这里是节点档案：它是什么、为什么存在、谁在付费、怎么收费、和谁有关系。左边选一条「问题探索路径」，地图会一步步带你走。
        </p>
        <p>
          不知道怎么开始？试试这四个问题：一部短剧如何诞生？观众充的 100 元去哪了？免费观众为什么值钱？9.9 元工具包怎么赚钱？
        </p>
      </div>
    )
  }

  return <EntityDossier atlas={atlas} entity={entity} state={state} dispatch={dispatch} />
}
