import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { useTr } from '../../i18n/ui'
import { clampPanelWidth, DEFAULT_PANEL_WIDTH, MIN_PANEL_WIDTH } from '../lib/panelWidth'

interface Props {
  width: number
  workbenchRef: RefObject<HTMLDivElement | null>
  onChange: (width: number) => void
  onCommit: (width: number) => void
}

/** 地图与右侧面板之间的垂直分隔条：拖动调宽、双击恢复默认。 */
export function PanelResizer({ width, workbenchRef, onChange, onCommit }: Props) {
  const t = useTr()
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ startX: number; startWidth: number; lastWidth: number; pointerId: number } | null>(null)
  const latestWidth = useRef(width)
  latestWidth.current = width

  const workbenchWidth = useCallback(
    () => workbenchRef.current?.clientWidth ?? window.innerWidth,
    [workbenchRef],
  )

  const finish = useCallback(
    (event?: ReactPointerEvent<HTMLDivElement>) => {
      const current = drag.current
      if (!current) return
      drag.current = null
      setDragging(false)
      document.body.classList.remove('resizing-panel')
      if (event && event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      onCommit(current.lastWidth)
    },
    [onCommit],
  )

  useEffect(() => {
    if (!dragging) return
    const cancel = () => {
      drag.current = null
      setDragging(false)
      document.body.classList.remove('resizing-panel')
    }
    window.addEventListener('blur', cancel)
    return () => window.removeEventListener('blur', cancel)
  }, [dragging])

  useEffect(() => () => document.body.classList.remove('resizing-panel'), [])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      startX: event.clientX,
      startWidth: latestWidth.current,
      lastWidth: latestWidth.current,
      pointerId: event.pointerId,
    }
    setDragging(true)
    document.body.classList.add('resizing-panel')
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    // 分隔条在面板左侧：向左拖 → 面板变宽
    const next = clampPanelWidth(current.startWidth + (current.startX - event.clientX), workbenchWidth())
    current.lastWidth = next
    onChange(next)
  }

  const reset = () => {
    const next = clampPanelWidth(DEFAULT_PANEL_WIDTH, workbenchWidth())
    onChange(next)
    onCommit(next)
  }

  return (
    <div
      className={`panel-resizer ${dragging ? 'dragging' : ''}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={t('调整右侧面板宽度')}
      aria-valuemin={MIN_PANEL_WIDTH}
      aria-valuemax={Math.round(Math.max(MIN_PANEL_WIDTH, workbenchWidth() * 0.6))}
      aria-valuenow={Math.round(width)}
      title={t('拖动调整右侧面板宽度，双击恢复默认')}
      data-testid="panel-resizer"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onDoubleClick={reset}
      onDragStart={(event) => event.preventDefault()}
    >
      <span className="panel-resizer-grip" aria-hidden />
    </div>
  )
}
