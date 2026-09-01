/**
 * Overlay entry point.
 *
 * Loads its config from the URL, mounts the chosen design, then keeps the
 * data fresh: fetch → repaint in place every `refresh` seconds (default 120).
 * The page NEVER reloads itself, so OBS shows no flicker and no manual F5 is
 * ever needed. On failure the last good paint stays up and it retries sooner.
 *
 * When cfg.twitch is set, a second loop polls /api/twitch-status every 90 s.
 * If a new stream is detected (started_at changed), cfg.since is updated in
 * place and stats are re-fetched immediately — no dashboard visit needed.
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
const TWITCH_POLL_MS = 90_000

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

  function scheduleStats(ms: number) {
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
      scheduleStats(cfg.refresh * 1000)
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 404) {
        design.setStatus('PLAYER NOT FOUND')
        scheduleStats(RETRY_NOT_FOUND_MS)
      } else {
        design.setStatus('OFFLINE — RETRYING')
        scheduleStats(RETRY_OFFLINE_MS)
      }
    }
  }

  // ── Twitch auto-session ──────────────────────────────────────────────────
  // Tracks the last stream start time we acted on so we only reset once per
  // stream, not on every poll.
  let lastSeenStartedAt: number | null = cfg.since ?? null

  async function twitchTick() {
    try {
      const res = await fetch(`/api/twitch-status?channel=${encodeURIComponent(cfg.twitch!)}`, {
        cache: 'no-store',
      })
      if (!res.ok) return // silently skip on API error, retry next poll

      const data = (await res.json()) as { live: boolean; startedAt: number | null }

      if (data.live && data.startedAt !== null && data.startedAt !== lastSeenStartedAt) {
        // New stream detected — reset session to the moment the stream started
        lastSeenStartedAt = data.startedAt
        cfg.since = data.startedAt
        design.setStatus('AUTO SESSION RESET')
        // Immediately re-fetch stats with the new since value
        tick()
      }
    } catch {
      // Network error — just wait for next poll
    } finally {
      setTimeout(twitchTick, TWITCH_POLL_MS)
    }
  }

  tick()

  // Start Twitch polling only when the channel param is present
  if (cfg.twitch) {
    // First poll after 10 s so the initial stats tick can complete first,
    // then every 90 s afterwards.
    setTimeout(twitchTick, 10_000)
  }
}
