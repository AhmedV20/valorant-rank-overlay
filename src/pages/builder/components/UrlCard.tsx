/** Generated OBS URL + copy/open actions + import-link restore. */

import { useEffect, useRef, useState } from 'react'
import { parseOverlayConfig, type OverlayConfig } from '../../../shared/overlay-config'

export default function UrlCard({
  url,
  ready,
  onImport,
}: {
  url: string
  ready: boolean
  onImport: (config: OverlayConfig) => void
}) {
  const [copied, setCopied] = useState(false)
  const [importVal, setImportVal] = useState('')
  const [importError, setImportError] = useState('')
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
  }

  function handleImport() {
    const raw = importVal.trim()
    if (!raw) return

    // accept a full URL, a ?query string, or raw params
    let search: string
    try {
      const qIdx = raw.indexOf('?')
      search = qIdx !== -1 ? raw.slice(qIdx + 1) : raw
    } catch {
      search = raw
    }

    const result = parseOverlayConfig(new URLSearchParams(search))
    if (!result.ok) {
      setImportError(`Invalid link — ${result.error}`)
      return
    }

    setImportError('')
    setImportVal('')
    onImport(result.config)
  }

  function handleImportKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleImport()
    if (e.key === 'Escape') {
      setImportVal('')
      setImportError('')
    }
  }

  return (
    <div className="url-card">
      <div className="url-row">
        <div className="url-box" title={ready ? url : undefined}>
          {ready ? url : 'Enter your Riot ID to generate the URL…'}
        </div>
        <button type="button" className="btn btn-copy" onClick={copy} disabled={!ready}>
          {copied ? '✓ Copied!' : 'Copy'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => window.open(url, '_blank')}
          disabled={!ready}
        >
          Open ↗
        </button>
      </div>

      <div className="import-row">
        <input
          ref={importRef}
          type="text"
          className="field import-input"
          placeholder="Paste overlay link to restore settings…"
          value={importVal}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => {
            setImportVal(e.target.value)
            setImportError('')
          }}
          onKeyDown={handleImportKeyDown}
        />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleImport}
          disabled={!importVal.trim()}
        >
          Import
        </button>
      </div>
      {importError && <p className="import-error">{importError}</p>}
    </div>
  )
}
