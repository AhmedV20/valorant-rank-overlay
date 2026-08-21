/**
 * Live preview: the real overlay page, scaled to fit a checkerboard stage.
 * For Design 4 the preview doubles as a layout editor — the user drags blocks
 * inside the iframe and the resulting layout is reported back via postMessage.
 */

import { useEffect, useRef, useState } from 'react'
import {
  DEFAULT_LAYOUT,
  DESIGN_SIZES,
  LAYOUT_ELEMENTS,
  type DesignId,
  type Layout,
  type LayoutElementId,
} from '../../../shared/overlay-config'

const BLOCK_LABELS: Record<LayoutElementId, string> = {
  badge: 'Icon',
  rank: 'Rank',
  rr: 'RR',
  peak: 'Peak',
  wld: 'W/L/D',
  wr: 'Winrate',
  history: 'History',
  name: 'Name',
}

export default function LivePreview({
  url,
  design,
  editMode,
  layout,
  onLayoutChange,
  onResetLayout,
}: {
  url: string
  design: DesignId
  editMode: boolean
  layout: Layout
  onLayoutChange: (l: Layout) => void
  onResetLayout: () => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [scale, setScale] = useState(1)
  const { width, height } = DESIGN_SIZES[design]

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const fit = () => {
      const availW = wrap.clientWidth - 48
      const availH = wrap.clientHeight - 48
      setScale(Math.max(0.1, Math.min(availW / width, availH / height, 1)))
    }
    fit()
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(fit)
      ro.observe(wrap)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [width, height])

  // iframe ⇆ builder messaging (design 4 editor)
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const d = ev.data as { type?: string; layout?: Layout } | null
      if (!d) return
      const frame = frameRef.current
      if (d.type === 'overlay-ready' && frame?.contentWindow) {
        frame.contentWindow.postMessage({ type: 'set-layout', layout }, '*')
      }
      if (d.type === 'layout-changed' && d.layout) onLayoutChange(d.layout)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [layout, onLayoutChange])

  // programmatic layout changes (e.g. Reset) are pushed into the iframe
  useEffect(() => {
    if (editMode) {
      frameRef.current?.contentWindow?.postMessage({ type: 'set-layout', layout }, '*')
    }
  }, [layout, editMode])

  const toggleBlock = (id: LayoutElementId) => {
    const entry = layout[id] ?? DEFAULT_LAYOUT[id]
    if (!entry) return
    onLayoutChange({ ...layout, [id]: { ...entry, off: !entry.off } })
  }

  return (
    <div className="preview-col">
      <div className="preview-hdr">
        <h2>{editMode ? 'Layout editor — drag the blocks' : 'Live preview'}</h2>
        {editMode && (
          <button type="button" className="btn btn-ghost btn-small" onClick={onResetLayout}>
            Reset layout
          </button>
        )}
        <span className="preview-dim">
          {width} × {height} · {(scale * 100).toFixed(0)}%
        </span>
      </div>
      <div className="preview-wrap" ref={wrapRef}>
        <iframe
          ref={frameRef}
          title="Overlay preview"
          src={url}
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `translate(-50%, -50%) scale(${scale})`,
          }}
        />
      </div>
      {editMode && (
        <div className="blocks-bar">
          <span className="blocks-label">Blocks:</span>
          {LAYOUT_ELEMENTS.map((id) => {
            const entry = layout[id] ?? DEFAULT_LAYOUT[id]
            const off = !!entry?.off
            return (
              <button
                key={id}
                type="button"
                className={`chip tiny${off ? ' off' : ' on'}`}
                onClick={() => toggleBlock(id)}
              >
                {BLOCK_LABELS[id]}
              </button>
            )
          })}
        </div>
      )}
      <div className="preview-note">
        {editMode
          ? 'Drag blocks · corner dots resize · × removes — your OBS link updates live.'
          : 'Real live data — the checkerboard is OBS transparency.'}
      </div>
    </div>
  )
}
