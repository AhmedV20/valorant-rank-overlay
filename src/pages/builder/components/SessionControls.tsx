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
  twitchChannel,
  onSessionOn,
  onCustomOn,
  onCustomDt,
  onTwitchChannel,
  onStart,
  onEnd,
}: {
  sessionOn: boolean
  customOn: boolean
  customDt: string
  bakedSince: number | null
  twitchChannel: string
  onSessionOn: (v: boolean) => void
  onCustomOn: (v: boolean) => void
  onCustomDt: (v: string) => void
  onTwitchChannel: (v: string) => void
  onStart: () => void
  onEnd: () => void
}) {
  const autoMode = twitchChannel.trim().length > 0

  return (
    <>
      <div className={`session-bar${bakedSince ? ' live' : ''}`}>
        <span className={`dot${bakedSince ? ' live' : ''}`} />
        <span className="sess-txt">
          {autoMode
            ? `AUTO • ${twitchChannel.trim().toLowerCase()}`
            : bakedSince
              ? 'SESSION LIVE'
              : 'NO ACTIVE SESSION'}
        </span>
        {bakedSince && !autoMode ? <span className="sess-since">since {fmt(bakedSince)}</span> : null}
      </div>

      {/* Twitch auto-session */}
      <div className="twitch-row">
        <label className="twitch-label" htmlFor="twitch-input">
          Twitch channel
          <span className="twitch-hint">Auto-resets session when you go live</span>
        </label>
        <input
          id="twitch-input"
          type="text"
          className="twitch-input"
          placeholder="your_channel"
          value={twitchChannel}
          maxLength={25}
          onChange={(e) => onTwitchChannel(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
        />
      </div>

      {/* Manual controls — hidden when auto mode is active */}
      {!autoMode && (
        <>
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
      )}

      {autoMode && (
        <p className="twitch-note">
          The overlay detects when you go live on Twitch and resets the session automatically — no dashboard visit needed.
        </p>
      )}
    </>
  )
}
