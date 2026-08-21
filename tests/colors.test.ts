import { describe, expect, it } from 'vitest'
import { accentVars, mix, normalizeHex, parseHex, solidBgVars, toHex, withAlpha } from '../src/shared/colors'

describe('parseHex / normalizeHex / toHex', () => {
  it('parses 6-digit and 3-digit forms with or without #', () => {
    expect(parseHex('#ff2f3d')).toEqual({ r: 255, g: 47, b: 61 })
    expect(parseHex('ff2f3d')).toEqual({ r: 255, g: 47, b: 61 })
    expect(parseHex('#f00')).toEqual({ r: 255, g: 0, b: 0 })
  })

  it('rejects garbage', () => {
    expect(parseHex('nope')).toBeNull()
    expect(parseHex('#12345')).toBeNull()
    expect(parseHex('#1234567')).toBeNull()
    expect(normalizeHex('zzz')).toBeNull()
  })

  it('normalises to 6-digit lowercase without #', () => {
    expect(normalizeHex('#F2C')).toBe('ff22cc')
    expect(normalizeHex('#FF2F3D')).toBe('ff2f3d')
  })

  it('round-trips through toHex', () => {
    expect(toHex({ r: 255, g: 47, b: 61 })).toBe('#ff2f3d')
  })
})

describe('mix / withAlpha', () => {
  it('mixes toward the second color by weight t', () => {
    expect(mix({ r: 0, g: 0, b: 0 }, { r: 100, g: 100, b: 100 }, 0.5)).toEqual({ r: 50, g: 50, b: 50 })
    expect(mix({ r: 0, g: 0, b: 0 }, { r: 100, g: 100, b: 100 }, 0)).toEqual({ r: 0, g: 0, b: 0 })
  })

  it('clamps channel values', () => {
    expect(toHex(mix({ r: 0, g: 0, b: 0 }, { r: 300, g: -5, b: 0 }, 1))).toBe('#ff0000')
  })

  it('builds rgba strings from a 6-digit hex', () => {
    expect(withAlpha('ff2f3d', 0.5)).toBe('rgba(255,47,61,0.5)')
  })
})

describe('accentVars', () => {
  it('produces every accent-driven CSS variable', () => {
    const vars = accentVars('ff2f3d')
    expect(Object.keys(vars).sort()).toEqual(
      ['--accent1', '--accent2', '--bar', '--ember', '--glow', '--left-bar', '--stripe'].sort(),
    )
    expect(vars['--accent1']).toBe('#ff2f3d')
    expect(vars['--accent2']).toMatch(/^#/)
    expect(vars['--glow']).toBe('rgba(255,47,61,0.5)')
    expect(vars['--left-bar']).toContain('linear-gradient')
  })

  it('falls back to the house red on invalid input instead of throwing', () => {
    expect(accentVars('zzz')['--accent1']).toBe('#ff2f3d')
  })
})

describe('solidBgVars', () => {
  it('produces opaque dark panel colors tinted by the accent', () => {
    const vars = solidBgVars('ff2f3d')
    expect(vars['--bg-a']).toMatch(/^#[0-9a-f]{6}$/)
    expect(vars['--bg-b']).toMatch(/^#[0-9a-f]{6}$/)
    expect(vars['--border']).toBe('rgba(255,47,61,0.3)')
    // opaque = darker than a mid color
    const bg = parseHex(vars['--bg-a'])!
    expect(bg.r + bg.g + bg.b).toBeLessThan(255)
  })
})
