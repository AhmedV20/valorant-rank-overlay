/** Player identity: Riot ID (name#tag) + region, with live account validation. */

import { useRef } from 'react'
import { REGIONS, type Region } from '../../../shared/overlay-config'
import type { Validation } from '../App'

const REGION_LABELS: Record<Region, string> = {
  eu: 'EU',
  na: 'NA',
  ap: 'AP',
  kr: 'KR',
  latam: 'LATAM',
  br: 'BR',
}

export default function PlayerForm({
  name,
  tag,
  region,
  onName,
  onTag,
  onRegion,
  validation,
}: {
  name: string
  tag: string
  region: Region
  onName: (v: string) => void
  onTag: (v: string) => void
  onRegion: (v: Region) => void
  validation: Validation
}) {
  const tagRef = useRef<HTMLInputElement>(null)

  function handleNameChange(value: string) {
    const hashIdx = value.indexOf('#')
    if (hashIdx !== -1) {
      onName(value.slice(0, hashIdx).trim())
      onTag(value.slice(hashIdx + 1).trim())
      setTimeout(() => {
        tagRef.current?.focus()
        tagRef.current?.select()
      }, 0)
    } else {
      onName(value)
    }
  }

  return (
    <div className="player-form">
      <div className="riot-id">
        <input
          className="field name"
          placeholder="Riot ID or Riot ID#TAG"
          value={name}
          maxLength={24}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => handleNameChange(e.target.value)}
        />
        <span className="hash">#</span>
        <input
          ref={tagRef}
          className="field tag"
          placeholder="TAG"
          value={tag}
          maxLength={8}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => onTag(e.target.value)}
        />
      </div>
      <select
        className="field region"
        value={region}
        onChange={(e) => onRegion(e.target.value as Region)}
        aria-label="Region"
      >
        {REGIONS.map((r) => (
          <option key={r} value={r}>
            {REGION_LABELS[r]}
          </option>
        ))}
      </select>
      <div className={`validate-status ${validation.state}`} aria-live="polite">
        {validation.state === 'idle' && <span>Enter your Riot ID to check the account.</span>}
        {validation.state === 'checking' && <span className="spinner" />}
        {validation.state === 'checking' && <span>Checking account…</span>}
        {validation.state === 'ok' && (
          <>
            <span className="ok-dot" /> Account found — Level {validation.level}
          </>
        )}
        {validation.state === 'notfound' && <span className="bad">Player not found — check the spelling and region.</span>}
        {validation.state === 'error' && <span className="bad">{validation.message}</span>}
      </div>
    </div>
  )
}
