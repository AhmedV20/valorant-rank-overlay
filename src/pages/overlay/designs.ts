/**
 * The three overlay designs. Each design mounts its static DOM once and then
 * repaints values in place — refreshes never rebuild the page, so OBS shows
 * zero flicker. The match pips only rebuild when the results actually change.
 */

import { DEFAULT_LAYOUT, LAYOUT_ELEMENTS, type Layout, type OverlayConfig } from '../../shared/overlay-config'
import type { MatchEntry, StatsPayload } from '../../shared/stats'
import { setBadge } from './badges'

export interface OverlayDesign {
  root: HTMLElement
  paint(data: StatsPayload, cfg: OverlayConfig): void
  setStatus(text: string): void
  /** design 4 only: live-apply a new block layout (builder → iframe) */
  applyLayout?(layout: Layout): void
}

export function createDesign(cfg: OverlayConfig, edit = false): OverlayDesign {
  switch (cfg.design) {
    case 2:
      return design2(cfg)
    case 3:
      return design3(cfg)
    case 4:
      return design4(cfg, edit)
    default:
      return design1(cfg)
  }
}

// ── helpers ──────────────────────────────────────────────────────────────────

/** Query an element annotated with data-el="..." inside the design root. */
function q(root: HTMLElement, name: string): HTMLElement {
  return root.querySelector(`[data-el="${name}"]`) as HTMLElement
}

function fmtSigned(n: number): string {
  return (n > 0 ? '+' : '') + n
}

function stripSignature(matches: MatchEntry[]): string {
  return matches.map((m) => `${m.result}:${m.rrChange}`).join('|')
}

/** Build the W/L/D pip strip; skips the rebuild if nothing changed.
 *  Matches fill first (oldest → newest), empty slots go last. */
function paintStrip(strip: HTMLElement, matches: MatchEntry[], max: number): void {
  const ordered = [...matches].slice(0, max).reverse()
  const sig = `${stripSignature(ordered)}#${max}`
  if ((strip as StripEl)._sig === sig) return
  ;(strip as StripEl)._sig = sig

  strip.replaceChildren()
  ordered.forEach((m, idx) => {
    const p = document.createElement('div')
    p.className = `pip ${m.result}`
    p.title = `${m.result.toUpperCase()} ${fmtSigned(m.rrChange)} RR`
    p.style.animationDelay = `${idx * 14}ms`
    strip.appendChild(p)
  })
  const filler = Math.max(0, max - ordered.length)
  for (let i = 0; i < filler; i++) {
    const p = document.createElement('div')
    p.className = 'pip empty'
    p.style.animationDelay = `${(ordered.length + i) * 14}ms`
    strip.appendChild(p)
  }
}

function winrateOf(matches: MatchEntry[]): number {
  const wins = matches.filter((m) => m.result === 'win').length
  const losses = matches.filter((m) => m.result === 'loss').length
  const decided = wins + losses
  return decided > 0 ? Math.round((wins / decided) * 100) : 0
}

function countsOf(matches: MatchEntry[]) {
  return {
    wins: matches.filter((m) => m.result === 'win').length,
    losses: matches.filter((m) => m.result === 'loss').length,
    draws: matches.filter((m) => m.result === 'draw').length,
  }
}

function fillName(root: HTMLElement, cfg: OverlayConfig) {
  const nameEl = q(root, 'player-name')
  const tagEl = q(root, 'player-tag')
  if (nameEl) nameEl.textContent = cfg.name
  if (tagEl) tagEl.textContent = `#${cfg.tag}`
}

interface StripEl extends HTMLElement {
  _sig?: string
}

// ── DESIGN 3 pip-grid geometry ───────────────────────────────────────────────
// The history grid must never overflow its zone: paint() measures the strip
// and caps the shown pips to how many whole cells actually fit.

export const PIP_W = 16
export const PIP_H = 20
export const PIP_GAP = 3

/** How many pip cells fit in a container of the given size. */
export function pipGridCapacity(width: number, height: number): { cols: number; rows: number; capacity: number } {
  const cols = width > 0 ? Math.max(1, Math.floor((width + PIP_GAP) / (PIP_W + PIP_GAP))) : 9
  const rows = height > 0 ? Math.max(1, Math.floor((height + PIP_GAP) / (PIP_H + PIP_GAP))) : 3
  return { cols, rows, capacity: cols * rows }
}

// ── DESIGN 1 — horizontal HUD ────────────────────────────────────────────────

function design1(cfg: OverlayConfig): OverlayDesign {
  const root = document.createElement('div')
  root.id = 'd1'
  root.innerHTML = `
    <div id="stage1">
      <div class="hud">
        <div class="stripes"></div>
        <div class="top-row">
          <div class="tagbox">
            <span class="live-pill"><span class="live-dot"></span>COMPETITIVE</span>
            <span class="comp-name"><span data-el="player-name"></span><span class="tag" data-el="player-tag"></span></span>
            <div class="peak-row">
              <div class="peak-badge" data-el="peak-badge"></div>
              <span class="peak-text" data-el="peak-name">Peak —</span>
              <span class="peak-rr" data-el="peak-rr"></span>
            </div>
          </div>
          <div class="rank-block">
            <div class="rank-badge" data-el="rank-badge"></div>
            <div class="rank-text">
              <div class="rank-name" data-el="rank-name">LOADING...</div>
              <div class="rr-line"><span class="rr-value" data-el="rr-val">—</span><span class="rr-unit">RR</span></div>
              <div class="rr-track"><div class="rr-fill" data-el="rr-fill"></div></div>
            </div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="stat-row">
          <div class="record-block">
            <div class="record-figure"><span class="record-num win" data-el="wins">—</span><span class="record-label">Wins</span></div>
            <div class="record-sep"></div>
            <div class="record-figure"><span class="record-num loss" data-el="losses">—</span><span class="record-label">Losses</span></div>
            <div class="record-sep"></div>
            <div class="record-figure"><span class="record-num draw" data-el="draws">—</span><span class="record-label">Draws</span></div>
          </div>
          <div class="winrate-chip" data-el="wr-chip">
            <span class="winrate-num" data-el="wr">—%</span>
            <span class="winrate-label">Winrate</span>
          </div>
        </div>
        <div class="history-wrap">
          <div class="history-heading">
            <span class="history-title" data-el="hist-title">Last 24 Matches</span>
            <span class="history-count" data-el="hist-count">— / 24</span>
          </div>
          <div class="history-strip" data-el="strip"></div>
        </div>
      </div>
      <div class="grain"></div>
      <div class="upd" data-el="upd"></div>
    </div>`

  fillName(root, cfg)
  const slice = (data: StatsPayload) => data.matches.slice(0, cfg.matches)
  const histTitle = q(root, 'hist-title')

  return {
    root,
    paint(data, c) {
      const { rank } = data
      const s = slice(data)
      const { wins, losses, draws } = countsOf(s)

      setBadge(q(root, 'rank-badge'), rank.rankTier, rank.iconUrl, 54, c.icon === 'real')
      setBadge(q(root, 'peak-badge'), rank.peakRankTier, rank.peakIconUrl, 20, c.icon === 'real')
      q(root, 'rank-name').textContent = (rank.rankTier || 'Unranked').toUpperCase()
      q(root, 'rr-val').textContent = String(rank.rr ?? 0)
      ;(q(root, 'rr-fill') as HTMLElement).style.width = `${Math.max(0, Math.min(100, rank.rr ?? 0))}%`
      q(root, 'peak-name').textContent = `Peak — ${rank.peakRankTier || '—'}`
      q(root, 'peak-rr').textContent = rank.peakRR > 0 ? `${rank.peakRR} RR` : ''
      q(root, 'wins').textContent = String(wins)
      q(root, 'losses').textContent = String(losses)
      q(root, 'draws').textContent = String(draws)
      if (c.winrate) q(root, 'wr').textContent = `${winrateOf(s)}%`
      histTitle.textContent = `Last ${c.matches} Matches`
      q(root, 'hist-count').textContent = `${s.length} / ${c.matches}`
      paintStrip(q(root, 'strip'), data.matches, c.matches)
    },
    setStatus(text) {
      q(root, 'upd').textContent = text
    },
  }
}

// ── DESIGN 2 — vertical card ─────────────────────────────────────────────────

function design2(cfg: OverlayConfig): OverlayDesign {
  const root = document.createElement('div')
  root.id = 'd2'
  root.innerHTML = `
    <div id="stage2">
      <div class="card">
        <div class="top-accent"></div>
        <div class="label-pill"><span class="live-dot"></span>COMPETITIVE</div>
        <div class="player-name"><span data-el="player-name"></span><span class="tag" data-el="player-tag"></span></div>
        <div class="rank-icon-wrap" data-el="rank-badge"></div>
        <div class="rank-tier" data-el="rank-name">LOADING...</div>
        <div class="rr-big" data-el="rr-val">—</div>
        <div class="rr-label">RANKING RATING</div>
        <div class="rr-track"><div class="rr-fill" data-el="rr-fill"></div></div>
        <div class="peak-block">
          <div class="peak-icon" data-el="peak-badge"></div>
          <div class="peak-info">
            <div class="peak-name" data-el="peak-name">Peak —</div>
            <div class="peak-rr-val" data-el="peak-rr"></div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="stats-grid">
          <div class="stat-cell"><span class="stat-num win" data-el="wins">—</span><span class="stat-lbl">Wins</span></div>
          <div class="stat-cell"><span class="stat-num loss" data-el="losses">—</span><span class="stat-lbl">Losses</span></div>
          <div class="stat-cell"><span class="stat-num draw" data-el="draws">—</span><span class="stat-lbl">Draws</span></div>
        </div>
        <div class="wr-line" data-el="wr-wrap"><span data-el="wr">—%</span> <span class="wr-sub">Winrate</span></div>
        <div class="history-strip" data-el="strip"></div>
        <div class="upd upd-in-card" data-el="upd"></div>
      </div>
      <div class="grain"></div>
    </div>`

  fillName(root, cfg)
  const slice = (data: StatsPayload) => data.matches.slice(0, cfg.matches)

  return {
    root,
    paint(data, c) {
      const { rank } = data
      const s = slice(data)
      const { wins, losses, draws } = countsOf(s)

      setBadge(q(root, 'rank-badge'), rank.rankTier, rank.iconUrl, 96, c.icon === 'real')
      setBadge(q(root, 'peak-badge'), rank.peakRankTier, rank.peakIconUrl, 24, c.icon === 'real')
      q(root, 'rank-name').textContent = (rank.rankTier || 'Unranked').toUpperCase()
      q(root, 'rr-val').textContent = String(rank.rr ?? 0)
      ;(q(root, 'rr-fill') as HTMLElement).style.width = `${Math.max(0, Math.min(100, rank.rr ?? 0))}%`
      q(root, 'peak-name').textContent = `Peak: ${rank.peakRankTier || '—'}`
      q(root, 'peak-rr').textContent = rank.peakRR > 0 ? `${rank.peakRR} RR` : ''
      q(root, 'wins').textContent = String(wins)
      q(root, 'losses').textContent = String(losses)
      q(root, 'draws').textContent = String(draws)
      if (c.winrate) q(root, 'wr').textContent = `${winrateOf(s)}%`
      paintStrip(q(root, 'strip'), data.matches, c.matches)
    },
    setStatus(text) {
      q(root, 'upd').textContent = text
    },
  }
}

// ── DESIGN 3 — split bar for under the webcam ────────────────────────────────

function design3(cfg: OverlayConfig): OverlayDesign {
  const root = document.createElement('div')
  root.id = 'd3'
  root.innerHTML = `
    <div id="stage3">
      <div class="bar">
        <div class="zone-left">
          <div class="rank-badge3" data-el="rank-badge"></div>
          <div class="rank-info">
            <span class="pill3"><span class="live-dot"></span>RANKED</span>
            <div class="r-name" data-el="rank-name">LOADING...</div>
            <div class="r-rr"><span class="r-rr-val" data-el="rr-val">—</span><span class="r-rr-unit">RR</span></div>
            <div class="r-track"><div class="r-fill" data-el="rr-fill"></div></div>
            <div class="peak3">
              <div class="peak3-icon" data-el="peak-badge"></div>
              <span class="peak3-txt" data-el="peak-name">Peak —</span>
              <span class="peak3-rr" data-el="peak-rr"></span>
            </div>
          </div>
        </div>
        <div class="zone-mid">
          <div class="stat3"><span class="s-num win" data-el="wins">—</span><span class="s-lbl">W</span></div>
          <div class="sep3"></div>
          <div class="stat3"><span class="s-num loss" data-el="losses">—</span><span class="s-lbl">L</span></div>
          <div class="sep3"></div>
          <div class="stat3"><span class="s-num draw" data-el="draws">—</span><span class="s-lbl">D</span></div>
          <div class="sep3"></div>
          <div class="wr3" data-el="wr-chip"><span class="wr3-num" data-el="wr">—%</span><span class="wr3-lbl">WR</span></div>
        </div>
        <div class="zone-right">
          <div class="hist3-head">
            <span class="hist3-title" data-el="hist-title">Last 24</span>
            <span class="hist3-count" data-el="hist-count">— / 24</span>
          </div>
          <div class="hist3-strip" data-el="strip"></div>
        </div>
      </div>
      <div class="name-bar">
        <span class="name-txt"><span data-el="player-name"></span><span data-el="player-tag"></span></span>
        <span class="upd3" data-el="upd"></span>
      </div>
      <div class="grain"></div>
    </div>`

  fillName(root, cfg)

  let lastData: StatsPayload | null = null

  /** Size the grid to whole cells and repaint everything that depends on it.
   *  Re-run whenever the zone resizes (fonts loading, WR toggle, theme change). */
  function layoutGrid(): number {
    const strip = q(root, 'strip') as HTMLElement
    const { cols, capacity } = pipGridCapacity(strip.clientWidth, strip.clientHeight)
    const shown = Math.max(1, Math.min(cfg.matches, capacity))
    strip.style.gridTemplateColumns = `repeat(${cols}, ${PIP_W}px)`
    if (lastData) {
      const slice = lastData.matches.slice(0, shown)
      const { wins, losses, draws } = countsOf(slice)
      q(root, 'wins').textContent = String(wins)
      q(root, 'losses').textContent = String(losses)
      q(root, 'draws').textContent = String(draws)
      if (cfg.winrate) q(root, 'wr').textContent = `${winrateOf(slice)}%`
      q(root, 'hist-title').textContent = `Last ${cfg.matches}`
      q(root, 'hist-count').textContent = `${slice.length} / ${shown}`
      paintStrip(strip, lastData.matches, shown)
    }
    return shown
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => layoutGrid()).observe(q(root, 'strip'))
  }
  // web fonts change zone widths after the first paint — re-fit the grid
  if (document.fonts) {
    document.fonts.ready.then(() => layoutGrid()).catch(() => {})
  }

  return {
    root,
    paint(data, c) {
      const { rank } = data
      lastData = data

      setBadge(q(root, 'rank-badge'), rank.rankTier, rank.iconUrl, 58, c.icon === 'real')
      setBadge(q(root, 'peak-badge'), rank.peakRankTier, rank.peakIconUrl, 15, c.icon === 'real')
      q(root, 'rank-name').textContent = (rank.rankTier || 'Unranked').toUpperCase()
      q(root, 'rr-val').textContent = String(rank.rr ?? 0)
      ;(q(root, 'rr-fill') as HTMLElement).style.width = `${Math.max(0, Math.min(100, rank.rr ?? 0))}%`
      q(root, 'peak-name').textContent = `Peak ${rank.peakRankTier || '—'}`
      q(root, 'peak-rr').textContent = rank.peakRR > 0 ? `${rank.peakRR} RR` : ''
      layoutGrid()
    },
    setStatus(text) {
      q(root, 'upd').textContent = text
    },
  }
}

// ── DESIGN 4 — custom horizontal card, drag-and-drop blocks inside ──────────

function design4(cfg: OverlayConfig, edit: boolean): OverlayDesign {
  const root = document.createElement('div')
  root.id = 'd4'
  if (edit) root.classList.add('editing')
  root.innerHTML = `
    <div id="stage4">
      <div class="card4">
        <div class="blk blk-badge" data-el="blk-badge"><span data-el="rank-badge"></span></div>
        <div class="blk blk-rank" data-el="blk-rank"><div class="rank-name4" data-el="rank-name">LOADING...</div></div>
        <div class="blk blk-rr" data-el="blk-rr">
          <div class="rr4-line"><span class="rr4-val" data-el="rr-val">—</span><span class="rr4-unit">RR</span></div>
          <div class="rr4-bar"><div class="rr-fill" data-el="rr-fill"></div></div>
        </div>
        <div class="blk blk-peak" data-el="blk-peak">
          <div class="peak4-icon" data-el="peak-badge"></div>
          <span class="peak4-txt" data-el="peak-name">Peak —</span>
          <span class="peak4-rr" data-el="peak-rr"></span>
        </div>
        <div class="blk blk-wld" data-el="blk-wld">
          <div class="wld4">
            <div class="wld4-cell"><span class="wld4-num win" data-el="wins">—</span><span class="wld4-lbl">W</span></div>
            <div class="wld4-cell"><span class="wld4-num loss" data-el="losses">—</span><span class="wld4-lbl">L</span></div>
            <div class="wld4-cell"><span class="wld4-num draw" data-el="draws">—</span><span class="wld4-lbl">D</span></div>
          </div>
        </div>
        <div class="blk blk-wr" data-el="wr-chip"><span class="wr4" data-el="wr">—%</span></div>
        <div class="blk blk-history" data-el="blk-history">
          <div class="hist4-title" data-el="hist-title">LAST 24</div>
          <div class="hist4-strip" data-el="strip"></div>
        </div>
        <div class="blk blk-name" data-el="blk-name">
          <span class="name4"><span data-el="player-name"></span><span class="dim" data-el="player-tag"></span></span>
        </div>
        ${edit ? '<div class="edit-hint">Drag the blocks to build your layout</div>' : ''}
        <div class="upd upd4" data-el="upd"></div>
      </div>
    </div>`

  fillName(root, cfg)

  const card = root.querySelector('.card4') as HTMLElement
  let lastData: StatsPayload | null = null
  const current: Layout = { ...DEFAULT_LAYOUT, ...cfg.layout }

  /** Position every block from a layout (percentages of the card + scale);
   *  blocks flagged `off` are removed from the card entirely. */
  function placeBlocks(l: Layout) {
    const merged = { ...DEFAULT_LAYOUT, ...l }
    for (const id of LAYOUT_ELEMENTS) {
      const blk = root.querySelector(`[data-el="blk-${id}"]`) as HTMLElement | null
      const pos = merged[id]
      if (!blk || !pos) continue
      blk.style.display = pos.off ? 'none' : ''
      blk.style.left = `${pos.x}%`
      blk.style.top = `${pos.y}%`
      blk.style.transform = pos.s && pos.s !== 1 ? `scale(${pos.s})` : ''
    }
  }
  placeBlocks(current)

  /** history grid inside its block — same whole-cell capacity rule as design 3 */
  function layoutGrid(): number {
    const strip = q(root, 'strip') as HTMLElement
    const { cols, capacity } = pipGridCapacity(strip.clientWidth, strip.clientHeight)
    const shown = Math.max(1, Math.min(cfg.matches, capacity))
    strip.style.gridTemplateColumns = `repeat(${cols}, ${PIP_W}px)`
    if (lastData) {
      const slice = lastData.matches.slice(0, shown)
      const { wins, losses, draws } = countsOf(slice)
      q(root, 'wins').textContent = String(wins)
      q(root, 'losses').textContent = String(losses)
      q(root, 'draws').textContent = String(draws)
      if (cfg.winrate) q(root, 'wr').textContent = `${winrateOf(slice)}%`
      paintStrip(strip, lastData.matches, shown)
    }
    return shown
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => layoutGrid()).observe(q(root, 'strip'))
  }
  if (document.fonts) {
    document.fonts.ready.then(() => layoutGrid()).catch(() => {})
  }

  // ── drag editing (only when the builder preview sends edit=1) ──
  function postLayout() {
    window.parent?.postMessage({ type: 'layout-changed', layout: { ...current } }, '*')
  }

  if (edit) {
    let lastPost = 0
    const postThrottled = () => {
      const now = Date.now()
      if (now - lastPost > 150) {
        lastPost = now
        postLayout()
      }
    }

    root.querySelectorAll<HTMLElement>('.blk').forEach((blk) => {
      const id = (blk.dataset.el ?? '').replace('blk-', '') as (typeof LAYOUT_ELEMENTS)[number]

      // ── move: drag the block itself ──
      blk.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).classList.contains('handle')) return
        e.preventDefault()
        blk.setPointerCapture(e.pointerId)
        blk.classList.add('dragging')

        const startX = e.clientX
        const startY = e.clientY
        const startLeft = blk.offsetLeft
        const startTop = blk.offsetTop
        const cw = card.clientWidth
        const ch = card.clientHeight
        const s = current[id]?.s ?? 1

        const move = (ev: PointerEvent) => {
          // clamp so the block always stays inside the card (visual size = scale × layout size)
          const x = Math.max(0, Math.min(cw - blk.offsetWidth * s, startLeft + ev.clientX - startX))
          const y = Math.max(0, Math.min(ch - blk.offsetHeight * s, startTop + ev.clientY - startY))
          const px = Math.round((x / cw) * 100)
          const py = Math.round((y / ch) * 100)
          blk.style.left = `${px}%`
          blk.style.top = `${py}%`
          current[id] = { x: px, y: py, s: current[id]?.s }
          postThrottled()
        }
        const up = () => {
          blk.classList.remove('dragging')
          blk.removeEventListener('pointermove', move)
          blk.removeEventListener('pointerup', up)
          blk.removeEventListener('pointercancel', up)
          postLayout()
        }
        blk.addEventListener('pointermove', move)
        blk.addEventListener('pointerup', up)
        blk.addEventListener('pointercancel', up)
      })

      // ── remove: × button removes the block from the card ──
      const rm = document.createElement('button')
      rm.type = 'button'
      rm.className = 'remove-btn'
      rm.textContent = '×'
      rm.title = 'Remove from card'
      rm.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        e.stopPropagation()
      })
      rm.addEventListener('click', (e) => {
        e.stopPropagation()
        current[id] = {
          x: current[id]?.x ?? 0,
          y: current[id]?.y ?? 0,
          s: current[id]?.s,
          off: true,
        }
        blk.style.display = 'none'
        postLayout()
      })
      blk.appendChild(rm)

      // ── resize: drag a corner handle (Photoshop-style) ──
      for (const corner of ['tr', 'bl']) {
        const handle = document.createElement('div')
        handle.className = `handle handle-${corner}`
        blk.appendChild(handle)

        handle.addEventListener('pointerdown', (e) => {
          e.preventDefault()
          e.stopPropagation()
          handle.setPointerCapture(e.pointerId)
          blk.classList.add('dragging')

          // transform-origin is the block's top-left → it stays fixed while scaling
          const r = blk.getBoundingClientRect()
          const anchorX = r.left
          const anchorY = r.top
          const startDist = Math.max(8, Math.hypot(e.clientX - anchorX, e.clientY - anchorY))
          const startS = current[id]?.s ?? 1

          const move = (ev: PointerEvent) => {
            const dist = Math.hypot(ev.clientX - anchorX, ev.clientY - anchorY)
            const ns = Math.max(0.5, Math.min(2.5, Math.round(startS * (dist / startDist) * 100) / 100))
            current[id] = { x: current[id]?.x ?? 0, y: current[id]?.y ?? 0, s: ns }
            blk.style.transform = `scale(${ns})`
            postThrottled()
          }
          const up = () => {
            blk.classList.remove('dragging')
            handle.removeEventListener('pointermove', move)
            handle.removeEventListener('pointerup', up)
            handle.removeEventListener('pointercancel', up)
            postLayout()
          }
          handle.addEventListener('pointermove', move)
          handle.addEventListener('pointerup', up)
          handle.addEventListener('pointercancel', up)
        })
      }
    })
  }

  return {
    root,
    paint(data, c) {
      const { rank } = data
      lastData = data

      setBadge(q(root, 'rank-badge'), rank.rankTier, rank.iconUrl, 52, c.icon === 'real')
      setBadge(q(root, 'peak-badge'), rank.peakRankTier, rank.peakIconUrl, 15, c.icon === 'real')
      q(root, 'rank-name').textContent = (rank.rankTier || 'Unranked').toUpperCase()
      q(root, 'rr-val').textContent = String(rank.rr ?? 0)
      ;(q(root, 'rr-fill') as HTMLElement).style.width = `${Math.max(0, Math.min(100, rank.rr ?? 0))}%`
      q(root, 'peak-name').textContent = `Peak ${rank.peakRankTier || '—'}`
      q(root, 'peak-rr').textContent = rank.peakRR > 0 ? `${rank.peakRR} RR` : ''
      q(root, 'hist-title').textContent = `LAST ${c.matches}`
      layoutGrid()
    },
    setStatus(text) {
      q(root, 'upd').textContent = text
    },
    applyLayout(layout) {
      Object.assign(current, layout)
      placeBlocks(current)
    },
  }
}
