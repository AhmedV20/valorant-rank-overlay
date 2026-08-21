import { describe, expect, it } from 'vitest'
import {
  DESIGN_SIZES,
  encodeLayout,
  encodeOverlayConfig,
  parseLayout,
  parseOverlayConfig,
  statsQueryString,
} from '../src/shared/overlay-config'

function qs(entries: Record<string, string | undefined>): URLSearchParams {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(entries)) if (v !== undefined) p.set(k, v)
  return p
}

const BASE = { name: 'ShaDowZa', tag: '911' }

describe('parseOverlayConfig', () => {
  it('applies defaults for missing optional params', () => {
    const r = parseOverlayConfig(qs(BASE))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config).toMatchObject({
      design: 1,
      theme: 'red',
      accent: undefined,
      bg: 'transparent',
      icon: 'real',
      matches: 24,
      winrate: true,
      refresh: 120,
      since: undefined,
    })
  })

  it('parses every explicit option', () => {
    const r = parseOverlayConfig(
      qs({
        ...BASE,
        region: 'na',
        design: '3',
        theme: 'cyber',
        icon: 'svg',
        matches: '12',
        winrate: '0',
        refresh: '300',
        since: '1700000000',
      }),
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config).toEqual({
      name: 'ShaDowZa',
      tag: '911',
      region: 'na',
      design: 3,
      theme: 'cyber',
      accent: undefined,
      bg: 'transparent',
      icon: 'svg',
      matches: 12,
      winrate: false,
      refresh: 300,
      since: 1700000000,
    })
  })

  it('parses the custom accent (normalising hex) and solid background', () => {
    const r = parseOverlayConfig(qs({ ...BASE, accent: '#F2C', bg: 'solid' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config.accent).toBe('ff22cc')
    expect(r.config.bg).toBe('solid')
  })

  it('ignores an invalid accent and defaults the background to transparent', () => {
    const r = parseOverlayConfig(qs({ ...BASE, accent: 'notahex', bg: 'whatever' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config.accent).toBeUndefined()
    expect(r.config.bg).toBe('transparent')
  })

  it('falls back to the red theme for an unknown theme id', () => {
    const r = parseOverlayConfig(qs({ ...BASE, theme: 'hotdog' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config.theme).toBe('red')
  })

  it('clamps out-of-range numbers', () => {
    const r = parseOverlayConfig(qs({ ...BASE, matches: '99', refresh: '5', design: '7' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config.matches).toBe(24)
    expect(r.config.refresh).toBe(30)
    expect(r.config.design).toBe(4)
  })

  it('rejects a missing or invalid name/tag', () => {
    expect(parseOverlayConfig(qs({ tag: '911' })).ok).toBe(false)
    expect(parseOverlayConfig(qs({ name: 'x' })).ok).toBe(false)
    expect(parseOverlayConfig(qs({ name: '<script>', tag: '911' })).ok).toBe(false)
    expect(parseOverlayConfig(qs({ name: 'ok', tag: 'a b' })).ok).toBe(false)
  })

  it('rejects an unknown region but accepts all valid ones', () => {
    expect(parseOverlayConfig(qs({ ...BASE, region: 'moon' })).ok).toBe(false)
    for (const region of ['eu', 'na', 'ap', 'kr', 'latam', 'br']) {
      expect(parseOverlayConfig(qs({ ...BASE, region })).ok).toBe(true)
    }
  })

  it('ignores a non-numeric or negative since', () => {
    const r = parseOverlayConfig(qs({ ...BASE, since: 'yesterday' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config.since).toBeUndefined()
  })
})

describe('encodeOverlayConfig', () => {
  it('round-trips through parseOverlayConfig', () => {
    const parsed = parseOverlayConfig(
      qs({
        ...BASE,
        region: 'ap',
        design: '4',
        theme: 'toxic',
        accent: '3dffa0',
        bg: 'solid',
        matches: '8',
        since: '1700000000',
        layout: 'badge:10,20;wr:50,60',
      }),
    )
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return

    const encoded = encodeOverlayConfig(parsed.config)
    const again = parseOverlayConfig(new URLSearchParams(encoded))
    expect(again).toEqual(parsed)
  })

  it('omits winrate=0, accent and bg only when set', () => {
    const q1 = encodeOverlayConfig({
      name: 'a',
      tag: '1',
      region: 'eu',
      design: 1,
      theme: 'red',
      bg: 'transparent',
      icon: 'svg',
      matches: 24,
      winrate: true,
      refresh: 120,
    })
    expect(q1).not.toContain('winrate')
    expect(q1).not.toContain('since')
    expect(q1).not.toContain('accent')
    expect(q1).not.toContain('bg=')

    const q2 = encodeOverlayConfig({
      name: 'a',
      tag: '1',
      region: 'eu',
      design: 1,
      theme: 'purple',
      accent: 'b78cff',
      bg: 'solid',
      icon: 'svg',
      matches: 24,
      winrate: false,
      refresh: 120,
      since: 5,
    })
    expect(q2).toContain('winrate=0')
    expect(q2).toContain('since=5')
    expect(q2).toContain('accent=b78cff')
    expect(q2).toContain('bg=solid')
  })
})

describe('statsQueryString', () => {
  it('includes only the fields the API needs', () => {
    expect(statsQueryString('ShaDowZa', '911', 'eu')).toBe('name=ShaDowZa&tag=911&region=eu')
    expect(statsQueryString('ShaDowZa', '911', 'eu', 123)).toBe('name=ShaDowZa&tag=911&region=eu&since=123')
  })
})

describe('DESIGN_SIZES', () => {
  it('covers every design id', () => {
    expect(Object.keys(DESIGN_SIZES).sort()).toEqual(['1', '2', '3', '4'])
    for (const s of Object.values(DESIGN_SIZES)) {
      expect(s.width).toBeGreaterThan(0)
      expect(s.height).toBeGreaterThan(0)
    }
  })
})

describe('design-4 layout codec', () => {
  it('parses valid entries and drops unknown or malformed ids', () => {
    expect(parseLayout('badge:10,20;wr:50,60;hacker:1,1;rr:zz;:5,5')).toEqual({
      badge: { x: 10, y: 20, s: 1 },
      wr: { x: 50, y: 60, s: 1 },
    })
  })

  it('clamps positions to 0–100 and rounds them', () => {
    expect(parseLayout('badge:-20,120.6')).toEqual({ badge: { x: 0, y: 100, s: 1 } })
  })

  it('parses an optional size multiplier, clamped to 0.5–2.5', () => {
    expect(parseLayout('badge:10,20,1.5')).toEqual({ badge: { x: 10, y: 20, s: 1.5 } })
    expect(parseLayout('badge:10,20,5')).toEqual({ badge: { x: 10, y: 20, s: 2.5 } })
    expect(parseLayout('badge:10,20,0.1')).toEqual({ badge: { x: 10, y: 20, s: 0.5 } })
    expect(parseLayout('badge:10,20,zz')).toEqual({ badge: { x: 10, y: 20, s: 1 } })
  })

  it('returns an empty layout for null or garbage input', () => {
    expect(parseLayout(null)).toEqual({})
    expect(parseLayout('')).toEqual({})
    expect(parseLayout(';;;;')).toEqual({})
  })

  it('round-trips through encodeLayout in a fixed element order', () => {
    const layout = parseLayout('wr:50,60;badge:10,20')
    expect(encodeLayout(layout)).toBe('badge:10,20;wr:50,60')
    expect(parseLayout(encodeLayout(layout))).toEqual(layout)
  })

  it('encodes the scale only when it differs from 1', () => {
    expect(encodeLayout({ badge: { x: 10, y: 20, s: 1 } })).toBe('badge:10,20')
    expect(encodeLayout({ badge: { x: 10, y: 20, s: 1.4 } })).toBe('badge:10,20,1.4')
  })

  it('parses the removed flag (4th field) and keeps coordinates', () => {
    expect(parseLayout('name:3,82,1.51,0')).toEqual({ name: { x: 3, y: 82, s: 1.51, off: true } })
    expect(parseLayout('name:3,82,1,0')).toEqual({ name: { x: 3, y: 82, s: 1, off: true } })
    expect(parseLayout('name:3,82,0,1')).toEqual({ name: { x: 3, y: 82, s: 0.5 } })
  })

  it('encodes removed blocks with an explicit scale so field order is safe', () => {
    expect(encodeLayout({ name: { x: 3, y: 82, s: 1.51, off: true } })).toBe('name:3,82,1.51,0')
    expect(encodeLayout({ name: { x: 3, y: 82, s: 1, off: true } })).toBe('name:3,82,1,0')
    expect(encodeLayout({ name: { x: 3, y: 82, off: true } })).toBe('name:3,82,1,0')
    // round-trip keeps the flag
    expect(parseLayout(encodeLayout({ name: { x: 3, y: 82, s: 1.2, off: true } }))).toEqual({
      name: { x: 3, y: 82, s: 1.2, off: true },
    })
  })

  it('is wired into the overlay config', () => {
    const r = parseOverlayConfig(qs({ ...BASE, design: '4', layout: 'name:0,90,1.25' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.config.design).toBe(4)
    expect(r.config.layout).toEqual({ name: { x: 0, y: 90, s: 1.25 } })

    const noLayout = parseOverlayConfig(qs({ ...BASE }))
    expect(noLayout.ok).toBe(true)
    if (!noLayout.ok) return
    expect(noLayout.config.layout).toBeUndefined()
  })
})
