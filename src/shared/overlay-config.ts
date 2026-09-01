/**
 * Single source of truth for the overlay URL format.
 * Used by the builder (generates URLs), the overlay page (reads its config)
 * and the API (derives the stats query). Keep this framework-free.
 */

import { normalizeHex } from './colors.js'

export const REGIONS = ['eu', 'na', 'ap', 'kr', 'latam', 'br'] as const
export type Region = (typeof REGIONS)[number]

export type DesignId = 1 | 2 | 3 | 4
export type BackgroundStyle = 'transparent' | 'solid'

export const THEMES = ['red', 'cyber', 'glass', 'purple', 'toxic', 'gold'] as const
export type ThemeId = (typeof THEMES)[number]

/** Each theme's signature accent (6-digit hex, no '#') — used for the
 *  color-picker default and for solid backgrounds without a custom accent. */
export const THEME_ACCENTS: Record<ThemeId, string> = {
  red: 'ff2f3d',
  cyber: '00d2ff',
  glass: 'ffffff',
  purple: 'b78cff',
  toxic: '3dffa0',
  gold: 'f2c94c',
}

export function isThemeId(v: string): v is ThemeId {
  return (THEMES as readonly string[]).includes(v)
}

export type IconStyle = 'svg' | 'real'

/** OBS browser-source canvas size per design. */
/** OBS browser-source canvas size per design (measured in-browser). */
export const DESIGN_SIZES: Record<DesignId, { width: number; height: number }> = {
  1: { width: 520, height: 226 },
  2: { width: 240, height: 520 },
  3: { width: 640, height: 150 },
  4: { width: 640, height: 150 },
}

// ── Design 4 free-form layout ────────────────────────────────────────────────

/** Blocks the user can place anywhere on the design-4 card. */
export const LAYOUT_ELEMENTS = ['badge', 'rank', 'rr', 'peak', 'wld', 'wr', 'history', 'name'] as const
export type LayoutElementId = (typeof LAYOUT_ELEMENTS)[number]

/** Block positions as card-area percentages (0–100), an optional size
 *  multiplier (1 = default, range 0.5–2.5) and an optional off flag
 *  (block removed from the card by the user). */
export type Layout = Partial<Record<LayoutElementId, { x: number; y: number; s?: number; off?: boolean }>>

/** The starting arrangement for a fresh design-4 overlay (mimics design 3). */
export const DEFAULT_LAYOUT: Layout = {
  badge: { x: 3, y: 32 },
  rank: { x: 13, y: 22 },
  rr: { x: 13, y: 44 },
  peak: { x: 13, y: 78 },
  wld: { x: 37, y: 34 },
  wr: { x: 62, y: 34 },
  history: { x: 71, y: 20 },
  name: { x: 3, y: 82 },
}

export function parseLayout(raw: string | null): Layout {
  if (!raw) return {}
  const out: Layout = {}
  for (const part of raw.split(';')) {
    const [id, xy] = part.split(':')
    if (!id || !xy) continue
    if (!(LAYOUT_ELEMENTS as readonly string[]).includes(id)) continue
    const coords = xy.split(',')
    const x = Math.round(Number(coords[0]))
    const y = Math.round(Number(coords[1]))
    const sRaw = coords.length >= 3 ? Number(coords[2]) : 1
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const s = Math.max(0.5, Math.min(2.5, Math.round((Number.isFinite(sRaw) ? sRaw : 1) * 100) / 100))
    // 4th field is the visible flag: "0" = removed from the card
    const off = coords[3] === '0'
    out[id as LayoutElementId] = {
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
      s,
      ...(off ? { off: true } : {}),
    }
  }
  return out
}

export function encodeLayout(l: Layout): string {
  return LAYOUT_ELEMENTS.filter((id) => l[id])
    .map((id) => {
      const p = l[id]!
      // hidden entries always carry an explicit scale so the visible flag
      // stays in 4th position even when the scale is 1
      const scale = (p.s && p.s !== 1) || p.off ? `,${p.s ?? 1}` : ''
      const hidden = p.off ? ',0' : ''
      return `${id}:${p.x},${p.y}${scale}${hidden}`
    })
    .join(';')
}

export const MATCHES_MIN = 1
export const MATCHES_MAX = 24
export const REFRESH_MIN = 30
export const REFRESH_MAX = 300
export const REFRESH_DEFAULT = 120

export interface OverlayConfig {
  name: string
  tag: string
  region: Region
  design: DesignId
  theme: ThemeId
  /** custom accent color, 6-digit hex without '#' — overrides the theme accent */
  accent?: string
  /** transparent (OBS default) or solid panel background */
  bg: BackgroundStyle
  icon: IconStyle
  matches: number
  winrate: boolean
  /** seconds between data refreshes */
  refresh: number
  /** session mode: unix seconds — matches before this are excluded */
  since?: number
  /** design-4 free-form block positions */
  layout?: Layout
  /** Twitch channel name for auto-session detection */
  twitch?: string
}

export type ParseResult = { ok: true; config: OverlayConfig } | { ok: false; error: string }

/** Riot ID character rules — shared by the builder, overlay and API. */
export const NAME_RE = /^[\p{L}\p{N} _.'-]{1,24}$/u
export const TAG_RE = /^[\p{L}\p{N}-]{1,8}$/u
function clampInt(raw: string | null, min: number, max: number, fallback: number): number {
  const n = parseInt(raw ?? '', 10)
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export function parseOverlayConfig(query: URLSearchParams): ParseResult {
  const name = (query.get('name') ?? '').trim()
  const tag = (query.get('tag') ?? '').trim()

  if (!name) return { ok: false, error: 'Missing player name' }
  if (!NAME_RE.test(name)) return { ok: false, error: 'Invalid player name' }
  if (!tag) return { ok: false, error: 'Missing player tag' }
  if (!TAG_RE.test(tag)) return { ok: false, error: 'Invalid player tag' }

  const region = (query.get('region') ?? 'eu') as Region
  if (!REGIONS.includes(region)) return { ok: false, error: `Invalid region (use: ${REGIONS.join(', ')})` }

  const design = clampInt(query.get('design'), 1, 4, 1) as DesignId
  const themeRaw = query.get('theme') ?? 'red'
  const theme: ThemeId = isThemeId(themeRaw) ? themeRaw : 'red'
  const icon: IconStyle = query.get('icon') === 'svg' ? 'svg' : 'real'
  const bg: BackgroundStyle = query.get('bg') === 'solid' ? 'solid' : 'transparent'
  const accent = normalizeHex(query.get('accent') ?? '')

  const sinceRaw = parseInt(query.get('since') ?? '', 10)
  const since = Number.isFinite(sinceRaw) && sinceRaw > 0 ? sinceRaw : undefined

  const layout = parseLayout(query.get('layout'))

  return {
    ok: true,
    config: {
      name,
      tag,
      region,
      design,
      theme,
      accent: accent ?? undefined,
      bg,
      icon,
      matches: clampInt(query.get('matches'), MATCHES_MIN, MATCHES_MAX, MATCHES_MAX),
      winrate: query.get('winrate') !== '0',
      refresh: clampInt(query.get('refresh'), REFRESH_MIN, REFRESH_MAX, REFRESH_DEFAULT),
      since,
      layout: Object.keys(layout).length > 0 ? layout : undefined,
      twitch: query.get('twitch')?.trim().toLowerCase() || undefined,
    },
  }
}

/** Serialise a config to the query part of an overlay URL (no leading '?'). */
export function encodeOverlayConfig(c: OverlayConfig): string {
  const p = new URLSearchParams()
  p.set('name', c.name)
  p.set('tag', c.tag)
  p.set('region', c.region)
  p.set('design', String(c.design))
  p.set('theme', c.theme)
  if (c.accent) p.set('accent', c.accent)
  if (c.bg === 'solid') p.set('bg', 'solid')
  p.set('icon', c.icon)
  p.set('matches', String(c.matches))
  if (!c.winrate) p.set('winrate', '0')
  p.set('refresh', String(c.refresh))
  if (c.since !== undefined) p.set('since', String(c.since))
  if (c.layout) p.set('layout', encodeLayout(c.layout))
  if (c.twitch) p.set('twitch', c.twitch)
  return p.toString()
}

/** Query string for the stats API (only the fields it needs). */
export function statsQueryString(name: string, tag: string, region: Region, since?: number): string {
  const p = new URLSearchParams()
  p.set('name', name)
  p.set('tag', tag)
  p.set('region', region)
  if (since !== undefined) p.set('since', String(since))
  return p.toString()
}
