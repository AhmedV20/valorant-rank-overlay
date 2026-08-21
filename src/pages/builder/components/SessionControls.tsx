/** Session mode: count W/L/D from stream start instead of the last N games. */

import { Toggle } from './ui'

function fmt(ts: number): string {
  return new Date(ts * 1000).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function SessionControls({
  sessionOn,
  customOn,
  customDt,
  bakedSince,
  onSessionOn,
  onCustomOn,
  onCustomDt,
  onStart,
  onEnd,
}: {
  sessionOn: boolean
  customOn: boolean
  customDt: string
  bakedSince: number | null
  onSessionOn: (v: boolean) => void
  onCustomOn: (v: boolean) => void
  onCustomDt: (v: string) => void
  onStart: () => void
  onEnd: () => void
}) {
  return (
    <>
      <div className={`session-bar${bakedSince ? ' live' : ''}`}>
        <span className={`dot${bakedSince ? ' live' : ''}`} />
        <span className="sess-txt">{bakedSince ? 'SESSION LIVE' : 'NO ACTIVE SESSION'}</span>
        {bakedSince ? <span className="sess-since">since {fmt(bakedSince)}</span> : null}
      </div>

      <div className="toggles">
        <Toggle
          checked={sessionOn}
          onChange={onSessionOn}
          label="Session mode"
          sub="Count wins/losses from stream start"
        />
        <Toggle
          checked={customOn}
          onChange={onCustomOn}
          label="Started earlier?"
          sub="Set a custom past time"
        />
      </div>

      {customOn && (
        <input
          type="datetime-local"
          className="dt-input"
          value={customDt}
          onChange={(e) => onCustomDt(e.target.value)}
        />
      )}

      {bakedSince ? (
        <button type="button" className="btn btn-ghost" onClick={onEnd}>
          End session
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-start"
          onClick={onStart}
          disabled={!(customOn ? customDt : sessionOn)}
        >
          &#9654;&nbsp; Start session
        </button>
      )}
    </>
  )
}
