/**
 * Color math for custom theming. Pure functions, shared by the overlay page.
 * Everything works on 6-digit hex strings WITHOUT the '#' (URL-friendly).
 */

export interface Rgb {
  r: number
  g: number
  b: number
}

export function parseHex(hex: string): Rgb | null {
  let h = hex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(h)) h = h.split('').map((c) => c + c).join('')
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

/** Normalise any hex input to a 6-digit lowercase string without '#', or null. */
export function normalizeHex(hex: string): string | null {
  const rgb = parseHex(hex)
  return rgb ? toHex(rgb).slice(1) : null
}

export function toHex({ r, g, b }: Rgb): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

/** Linear mix; t is the weight of `b` (0 = a, 1 = b). */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  }
}

export function withAlpha(hex6: string, alpha: number): string {
  const rgb = parseHex(hex6)
  if (!rgb) return `rgba(255,255,255,${alpha})`
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${alpha})`
}

/**
 * Full set of CSS custom-property overrides for a custom accent color.
 * Replaces the theme's accent/glow/gradients so one color re-skins everything.
 */
export function accentVars(hex6: string): Record<string, string> {
  const rgb = parseHex(hex6) ?? { r: 255, g: 47, b: 61 }
  const main = toHex(rgb)
  const dark = toHex(mix(rgb, { r: 0, g: 0, b: 0 }, 0.3))
  const light = toHex(mix(rgb, { r: 255, g: 255, b: 255 }, 0.35))
  return {
    '--accent1': main,
    '--accent2': dark,
    '--ember': light,
    '--glow': withAlpha(hex6, 0.5),
    '--stripe': withAlpha(hex6, 0.1),
    '--left-bar': `linear-gradient(180deg, ${main}, ${dark} 60%, transparent)`,
    '--bar': `linear-gradient(90deg, ${dark}, ${main})`,
  }
}

/**
 * Opaque panel colors derived from an accent — used when bg=solid so the
 * card stops showing the stream behind it while still matching the theme.
 */
export function solidBgVars(hex6: string): Record<string, string> {
  const rgb = parseHex(hex6) ?? { r: 255, g: 47, b: 61 }
  return {
    '--bg-a': toHex(mix({ r: 10, g: 12, b: 16 }, rgb, 0.12)),
    '--bg-b': toHex(mix({ r: 5, g: 6, b: 8 }, rgb, 0.07)),
    '--border': withAlpha(hex6, 0.3),
  }
}
