/** Generated OBS URL + copy/open actions (compact bottom bar). */

import { useEffect, useState } from 'react'

export default function UrlCard({ url, ready }: { url: string; ready: boolean }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // clipboard API unavailable (e.g. non-secure context) — fallback
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
  }

  return (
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
  )
}
