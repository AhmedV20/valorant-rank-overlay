/**
 * Overlay entry point.
 *
 * Loads its config from the URL, mounts the chosen design, then keeps the
 * data fresh: fetch → repaint in place every `refresh` seconds (default 120).
 * The page NEVER reloads itself, so OBS shows no flicker and no manual F5 is
 * ever needed. On failure the last good paint stays up and it retries sooner.
 */

import '../styles/overlay.css'
import { accentVars, solidBgVars } from '../../shared/colors'
import {
  parseOverlayConfig,
  statsQueryString,
  THEME_ACCENTS,
  type Layout,
} from '../../shared/overlay-config'
import type { StatsPayload } from '../../shared/stats'
import { createDesign } from './designs'

const RETRY_OFFLINE_MS = 30_000
const RETRY_NOT_FOUND_MS = 60_000

const parsed = parseOverlayConfig(new URLSearchParams(location.search))

if (!parsed.ok) {
  const panel = document.createElement('div')
  panel.className = 'fatal'
  panel.innerHTML = `<h1>Overlay error</h1><p>${parsed.error}.<br/>Open the builder page, pick your settings and use the generated URL in OBS.</p>`
  document.getElementById('overlay-root')!.replaceChildren(panel)
} else {
  const cfg = parsed.config
  const EDIT = new URLSearchParams(location.search).get('edit') === '1'
  document.title = `${cfg.name}#${cfg.tag} — Valorant Rank Overlay`
  document.documentElement.dataset.theme = cfg.theme

  // custom accent overrides the theme's colors (gradients included)
  if (cfg.accent) {
    for (const [k, v] of Object.entries(accentVars(cfg.accent))) {
      document.documentElement.style.setProperty(k, v)
    }
  }
  // solid background: opaque panel colors derived from the accent
  if (cfg.bg === 'solid') {
    for (const [k, v] of Object.entries(solidBgVars(cfg.accent ?? THEME_ACCENTS[cfg.theme]))) {
      document.documentElement.style.setProperty(k, v)
    }
  }

  const design = createDesign(cfg, EDIT)
  document.getElementById('overlay-root')!.replaceChildren(design.root)

  // builder preview (edit mode): receive layout updates, announce readiness
  if (EDIT) {
    window.addEventListener('message', (ev) => {
      const d = ev.data as { type?: string; layout?: Layout } | null
      if (d && d.type === 'set-layout' && d.layout) design.applyLayout?.(d.layout)
    })
    window.parent?.postMessage({ type: 'overlay-ready' }, '*')
  }

  if (!cfg.winrate) {
    design.root
      .querySelectorAll('[data-el="wr-chip"], [data-el="wr-wrap"], [data-el="blk-wr"]')
      .forEach((el) => {
        el.classList.add('hidden')
      })
  }

  function schedule(ms: number) {
    setTimeout(tick, ms)
  }

  async function fetchStats(): Promise<StatsPayload> {
    const res = await fetch(`/api/stats?${statsQueryString(cfg.name, cfg.tag, cfg.region, cfg.since)}`, {
      cache: 'no-store',
    })
    const body = (await res.json()) as StatsPayload & { message?: string }
    if (!res.ok) {
      throw Object.assign(new Error(body.message ?? `HTTP ${res.status}`), {
        status: res.status,
      })
    }
    return body
  }

  async function tick() {
    try {
      const data = await fetchStats()
      design.paint(data, cfg)
      const ts = new Date(data.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      design.setStatus(`UPDATED ${ts}`)
      schedule(cfg.refresh * 1000)
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 404) {
        design.setStatus('PLAYER NOT FOUND')
        schedule(RETRY_NOT_FOUND_MS)
      } else {
        design.setStatus('OFFLINE — RETRYING')
        schedule(RETRY_OFFLINE_MS)
      }
    }
  }

  tick()
}
