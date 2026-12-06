import { memo } from 'react'
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react'
import type { Entity } from '../../core/types'
import { useTr } from '../../i18n/ui'

export interface AtlasNodeData extends Record<string, unknown> {
  entity: Entity
  color: string
  typeGlyph: string
  levelLabel: string
  isSelected: boolean
  isNeighbor: boolean
  isHighlight: boolean
  isDim: boolean
  step?: number
  isExtra?: boolean
}

export type AtlasFlowNode = Node<AtlasNodeData, 'atlas'>

function AtlasNodeInner({ data }: NodeProps<AtlasFlowNode>) {
  const t = useTr()
  const { entity, color, typeGlyph, levelLabel, isSelected, isNeighbor, isHighlight, isDim, step, isExtra } = data
  const classes = [
    'atlas-node',
    isSelected && 'is-selected',
    isNeighbor && 'is-neighbor',
    isHighlight && 'is-highlight',
    isDim && 'is-dim',
    entity.anchor && 'is-anchor',
    isExtra && 'is-extra',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} style={{ ['--node-color' as string]: color }} data-node-id={entity.id}>
      <span className="n-top">
        <span className="n-glyph">{typeGlyph}</span>
        <span>{levelLabel}</span>
        {step ? <span className="n-step">#{step}</span> : null}
        {isExtra ? <span className="n-extra">{t('视角外')}</span> : null}
        {entity.certainty === 'assumption' || entity.certainty === 'case_parameter' ? (
          <span className="n-badge" title={t('演示参数，不是行业数据')}>
            {t('假设')}
          </span>
        ) : null}
      </span>
      <span className="n-name">{entity.name}</span>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} isConnectable={false} />
    </div>
  )
}

export const AtlasNode = memo(AtlasNodeInner)

export interface GroupBoxData extends Record<string, unknown> {
  label: string
  hint?: string
  labelWidth?: number
}

export type GroupFlowNode = Node<GroupBoxData, 'groupBox'>

export function GroupBox({ data }: NodeProps<GroupFlowNode>) {
  return (
    <div className="group-box" style={{ width: '100%', height: '100%' }}>
      <span className="group-label" style={{ width: data.labelWidth ?? 168 }}>
        {data.label}
        {data.hint ? <span className="g-hint">{data.hint}</span> : null}
      </span>
    </div>
  )
}
