/** Theme, custom accent color and background style. */

import { useState } from 'react'
import {
  THEME_ACCENTS,
  THEMES,
  type BackgroundStyle,
  type ThemeId,
} from '../../../shared/overlay-config'
import { normalizeHex } from '../../../shared/colors'
import { Chip, RowLabel } from './ui'

const THEME_LABELS: Record<ThemeId, string> = {
  red: 'Red',
  cyber: 'Cyber',
  glass: 'Glass',
  purple: 'Purple',
  toxic: 'Toxic',
  gold: 'Gold',
}

export default function ThemeControls({
  theme,
  accent,
  bg,
  onTheme,
  onAccent,
  onBg,
}: {
  theme: ThemeId
  /** 6-digit hex without '#', or null = use the theme default */
  accent: string | null
  bg: BackgroundStyle
  onTheme: (v: ThemeId) => void
  onAccent: (v: string | null) => void
  onBg: (v: BackgroundStyle) => void
}) {
  const effective = accent ?? THEME_ACCENTS[theme]
  const [hexText, setHexText] = useState('')

  return (
    <>
      <RowLabel>Theme</RowLabel>
      <div className="opt-group">
        {THEMES.map((t) => (
          <Chip key={t} on={theme === t} onClick={() => onTheme(t)}>
            <span className="theme-dot" style={{ background: `#${THEME_ACCENTS[t]}` }} />
            {THEME_LABELS[t]}
          </Chip>
        ))}
      </div>

      <RowLabel>Accent color</RowLabel>
      <div className="color-row">
        <input
          type="color"
          className="color-input"
          value={`#${effective}`}
          aria-label="Accent color"
          onChange={(e) => onAccent(normalizeHex(e.target.value))}
        />
        <input
          type="text"
          className="field hex-input"
          placeholder={`#${effective}`}
          value={hexText}
          spellCheck={false}
          maxLength={7}
          onChange={(e) => setHexText(e.target.value)}
          onBlur={() => {
            const n = normalizeHex(hexText)
            if (n) onAccent(n)
            setHexText('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          }}
        />
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => onAccent(null)}
          disabled={accent === null}
        >
          Theme default
        </button>
      </div>

      <RowLabel>Background</RowLabel>
      <div className="opt-group">
        <Chip on={bg === 'transparent'} onClick={() => onBg('transparent')}>
          Transparent
        </Chip>
        <Chip on={bg === 'solid'} onClick={() => onBg('solid')}>
          Solid
        </Chip>
      </div>
    </>
  )
}
