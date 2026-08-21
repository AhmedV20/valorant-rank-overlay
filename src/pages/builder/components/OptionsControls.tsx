/** Match count, winrate visibility and refresh interval. */

import { MATCHES_MAX, MATCHES_MIN, REFRESH_MAX, REFRESH_MIN } from '../../../shared/overlay-config'
import { RowLabel, Toggle } from './ui'

const REFRESH_OPTIONS = [
  { value: 30, label: '30s' },
  { value: 60, label: '1 min' },
  { value: 120, label: '2 min' },
  { value: 180, label: '3 min' },
  { value: 300, label: '5 min' },
]

export default function OptionsControls({
  matches,
  winrate,
  refresh,
  onMatches,
  onWinrate,
  onRefresh,
}: {
  matches: number
  winrate: boolean
  refresh: number
  onMatches: (v: number) => void
  onWinrate: (v: boolean) => void
  onRefresh: (v: number) => void
}) {
  return (
    <>
      <RowLabel>Matches shown — {matches}</RowLabel>
      <div className="range-row">
        <input
          type="range"
          min={MATCHES_MIN}
          max={MATCHES_MAX}
          value={matches}
          onChange={(e) => onMatches(Number(e.target.value))}
        />
        <span className="range-val">{matches}</span>
      </div>

      <RowLabel>Data refresh interval</RowLabel>
      <div className="opt-group">
        {REFRESH_OPTIONS.filter((o) => o.value >= REFRESH_MIN && o.value <= REFRESH_MAX).map((o) => (
          <button
            type="button"
            key={o.value}
            className={`chip${refresh === o.value ? ' on' : ''}`}
            onClick={() => onRefresh(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="toggles">
        <Toggle checked={winrate} onChange={onWinrate} label="Winrate" sub="Show the W/L percentage" />
      </div>
    </>
  )
}
