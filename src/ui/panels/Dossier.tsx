import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { type Entity, type Profile } from '../../core/types'
import { useTr, certaintyLabel, evidenceLabel } from '../../i18n/ui'
import { useLocale } from '../../i18n/locale'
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
  marketEvidence: '市场证据',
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

const HIDDEN_FIELDS: (keyof Profile)[] = ['relatedConcepts', 'cases', 'chain', 'marketEvidence']

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenEconomicModel?: (id: string) => void
}

function fieldValue(key: keyof Profile, value: unknown): string | null {
  void key
  if (Array.isArray(value)) return value.filter(Boolean).join('; ')
  if (typeof value === 'string' && value.trim()) return value
  return null
}

function EntityDossier({
  atlas,
  entity,
  state,
  dispatch,
  onOpenEconomicModel,
}: {
  atlas: AtlasIndex
  entity: Entity
  state: AtlasState
  dispatch: (a: AtlasAction) => void
  onOpenEconomicModel?: (id: string) => void
}) {
  const t = useTr()
  const [locale] = useLocale()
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
  const catalogEntries = (atlas.domain.productCatalog ?? []).filter((entry) =>
    entry.entityIds.includes(entity.id),
  )
  // profile.cases 是结构化的案例引用：用实体名展示，点击按稳定 ID 跳转
  const relatedModels = atlas.domain.economicModelDefs.filter((model) => model.entities.includes(entity.id))
  const caseEntities = [...new Set(entity.profile?.cases ?? [])]
    .map((id) => atlas.entityById.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  return (
    <div data-testid="dossier">
      <div className="dossier-head">
        <div className="eyebrow">
          <span className="tag">{level ? `${level.id} ${level.label}` : t('横切')}</span>
          <span className="tag">{cluster?.label ?? entity.clusterId}</span>
          <span className="tag">{typeMeta?.label ?? entity.type}</span>
          <span className={`tag ${entity.certainty === 'fact' ? 'accent' : 'warn'}`}>
            {certaintyLabel(entity.certainty, locale)}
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
                <dt>{t(FIELD_LABELS[f])}</dt>
                <dd>{value}</dd>
              </div>
            )
          })}
        </dl>

        {entity.profile?.chain ? (
          <>
            <h4 className="sub-title">
              {t('经营链路解剖')}
              <span className="tag warn">{certaintyLabel(entity.profile.chain.certainty, locale)}</span>
            </h4>
            <div className="chain">
              {entity.profile.chain.stages.map((stage) => (
                <div className="chain-stage" key={stage.stage}>
                  <span className="cs-name">{STAGE_LABELS[stage.stage] ? t(STAGE_LABELS[stage.stage]) : stage.stage}</span>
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
                <dt>{t('可能缺失')}</dt>
                <dd>{entity.profile.chain.gaps.join('; ')}</dd>
                {entity.profile.chain.extensions?.length ? (
                  <>
                    <dt>{t('能力延伸')}</dt>
                    <dd>{entity.profile.chain.extensions.join('; ')}</dd>
                  </>
                ) : null}
              </dl>
            ) : null}
          </>
        ) : null}

        {entity.profile?.relatedConcepts?.length ? (
          <>
            <h4 className="sub-title">{t('关联概念')}</h4>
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

        {catalogEntries.length > 0 ? (
          <>
            <h4 className="sub-title">{t('商品档案（产业商品图谱）')}</h4>
            {catalogEntries.map((entry) => {
              const family = atlas.domain.productFamilies.find((f) => f.id === entry.familyId)
              const samples = (entry.sampleIds ?? [])
                .map((id) => atlas.domain.marketSamples.find((m) => m.id === id))
                .filter((m): m is NonNullable<typeof m> => Boolean(m))
              const refs = (entry.sourceIds ?? [])
                .map((id) => atlas.domain.sources.find((s) => s.id === id))
                .filter((s): s is NonNullable<typeof s> => Boolean(s))
              return (
                <div className="product-card" key={entry.id} data-testid={`product-${entry.id}`}>
                  <div className="product-head">
                    <span className="tag accent">{entry.id}</span>
                    <span className="tag">{family?.label ?? entry.familyId}</span>
                    <span className={`tag ${entry.grade === 'S' ? 'accent' : 'warn'}`}>
                      {evidenceLabel(entry.grade, locale)}
                    </span>
                  </div>
                  <div className="product-offering">{t('交易标的：')}{entry.offering}</div>
                  {entry.note ? <div className="product-note">{entry.note}</div> : null}
                  {samples.length > 0 ? (
                    <div className="product-samples">
                      <div className="product-sub">
                        {entry.evidenceScope === 'technology'
                          ? t('上游技术证据（证明可被封装的技术基础存在，不证明任何商家已采用、已获许可或已盈利）')
                          : entry.evidenceScope === 'business'
                            ? t('经营行为证据（媒体报道的经营行为，未独立核实其收入与利润）')
                            : t('市场存在证据（同类商品/服务在公开渠道被观察到，不证明该商家效果、销量或利润）')}
                      </div>
                      {samples.map((sample) => (
                        <div className="product-sample" key={sample.id}>
                          <span className="tag">{sample.id}</span>
                          <div>
                            <div className="product-sample-channel">{sample.channel}</div>
                            <div className="product-sample-text">{sample.observed}</div>
                            <div className="product-sample-meta">{t('支持：')}{sample.supports}</div>
                            <div className="product-sample-meta">{t('仍未知：')}{sample.unknown}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="product-sub">{t('没有对应的公开样本：这是机制性商品类型，不能当作在售 SKU 统计。')}</div>
                  )}
                  {refs.length > 0 ? (
                    <div className="product-sources">
                      {refs.map((source) => (
                        <a
                          key={source.id}
                          className="source-link"
                          href={source.url}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {source.id} · {source.name}
                        </a>
                      ))}
                    </div>
                  ) : null}
                  <div className="product-cannot">
                    {t('不能推出：')}
                    {entry.evidenceScope === 'technology'
                      ? t('技术可获取不等于某商家使用了它；也不证明许可义务已履行或存在真实收入。')
                      : entry.evidenceScope === 'business'
                        ? t('报道中的经营行为不等于已核实收入、利润或可持续性，也不代表所有从业者。')
                        : entry.evidenceScope === 'market'
                          ? t('同类商品存在或页面标价不代表效果、销量、实际成交价或商家利润。')
                          : t('这是机制性描述，不代表真实商家已实施或已盈利。')}
                  </div>
                </div>
              )
            })}
          </>
        ) : null}

        {relatedModels.length > 0 ? (
          <>
            <h4 className="sub-title">{t('相关经济模型')}</h4>
            <div className="case-links">
              {relatedModels.map((model) => (
                <button
                  key={model.id}
                  className="case-link"
                  data-testid={`entity-econ-${model.id}`}
                  onClick={() => onOpenEconomicModel?.(model.id)}
                >
                  <span className="econ-id">{model.id}</span>
                  <span className="case-link-name">{model.name}</span>
                </button>
              ))}
            </div>
          </>
        ) : null}

        {caseEntities.length > 0 ? (
          <>
            <h4 className="sub-title">{t('关联案例')}</h4>
            <div className="case-links">
              {caseEntities.map((item) => (
                <button
                  key={item.id}
                  className="case-link"
                  data-testid={`case-link-${item.id}`}
                  onClick={() => focusNode(atlas, state, dispatch, item.id)}
                >
                  <span className="case-link-name">{item.name}</span>
                  <span className={`tag ${item.certainty === 'fact' ? 'accent' : 'warn'}`}>
                    {certaintyLabel(item.certainty, locale)}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : null}

        {relatedContrasts.length > 0 ? (
          <>
            <h4 className="sub-title">{t('与相近概念的区别')}</h4>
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
          {t('关系')} <span className="tag">{relations.length}</span>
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
            {t('来源状态：')}{entity.source}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function CompareView({ atlas, ids, dispatch }: { atlas: AtlasIndex; ids: string[]; dispatch: (a: AtlasAction) => void }) {
  const t = useTr()
  const entities = ids.map((id) => atlas.entityById.get(id)).filter((e): e is Entity => Boolean(e))
  return (
    <div>
      <h4 className="sub-title">
        {t('节点对比')}
        <button className="link-btn" onClick={() => dispatch({ type: 'clearCompare' })}>
          {t('退出对比')}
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
                  <dt>{t('谁在付费')}</dt>
                  <dd>{e.profile.whoPays}</dd>
                </>
              ) : null}
              {e.profile?.pricing ? (
                <>
                  <dt>{t('如何收费')}</dt>
                  <dd>{e.profile.pricing}</dd>
                </>
              ) : null}
              {e.profile?.economics ? (
                <>
                  <dt>{t('经济性')}</dt>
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

export function Dossier({ atlas, state, dispatch, onOpenEconomicModel }: Props) {
  const t = useTr()
  const entity = state.selectedId ? atlas.entityById.get(state.selectedId) : undefined

  if (state.compareIds.length >= 2) {
    return <CompareView atlas={atlas} ids={state.compareIds} dispatch={dispatch} />
  }

  if (!entity) {
    return (
      <div className="empty-hint">
        <p>
          <strong>{t('先点一个节点。')}</strong>
        </p>
        <p>
          {t('这里是节点档案：它是什么、为什么存在、谁在付费、怎么收费、和谁有关系。左边选一条「问题探索路径」，地图会一步步带你走。')}
        </p>
        <p>
          {t('不知道怎么开始？试试这四个问题：一部短剧如何诞生？观众充的 100 元去哪了？免费观众为什么值钱？9.9 元工具包怎么赚钱？')}
        </p>
      </div>
    )
  }

  return <EntityDossier atlas={atlas} entity={entity} state={state} dispatch={dispatch} onOpenEconomicModel={onOpenEconomicModel} />
}
