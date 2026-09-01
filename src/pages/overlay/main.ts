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
const TWITCH_POLL_MS = 30_000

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

  function getStage(): HTMLElement | null {
    return design.root.querySelector('[id^="stage"]')
  }

  // Build the offline banner once — icon on top, OFFLINE text below
  const offlineBanner = document.createElement('div')
  offlineBanner.className = 'twitch-offline-banner'
  offlineBanner.innerHTML = `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- camera body -->
      <rect x="6" y="18" width="36" height="26" rx="5" stroke="white" stroke-width="3.5"/>
      <!-- lens -->
      <circle cx="24" cy="31" r="8" stroke="white" stroke-width="3"/>
      <circle cx="24" cy="31" r="3" fill="white"/>
      <!-- viewfinder bump -->
      <rect x="42" y="24" width="6" height="12" rx="3" fill="white"/>
      <!-- signal arcs -->
      <path d="M54 22 Q60 31 54 40" stroke="white" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M58 16 Q68 31 58 46" stroke="white" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.45"/>
      <!-- X cross over the whole icon -->
      <line x1="4" y1="8" x2="60" y2="56" stroke="white" stroke-width="4" stroke-linecap="round"/>
      <line x1="60" y1="8" x2="4" y2="56" stroke="white" stroke-width="4" stroke-linecap="round"/>
    </svg>
    <span>OFFLINE</span>
  `

  function setOffline(offline: boolean) {
    const stage = getStage()
    if (!stage) return
    if (offline) {
      stage.classList.add('twitch-offline')
      if (!offlineBanner.parentElement) stage.appendChild(offlineBanner)
    } else {
      stage.classList.remove('twitch-offline')
      offlineBanner.remove()
    }
  }

  async function twitchTick() {
    try {
      const res = await fetch(`/api/twitch-status?channel=${encodeURIComponent(cfg.twitch!)}`, {
        cache: 'no-store',
      })
      if (!res.ok) return

      const data = (await res.json()) as { live: boolean; startedAt: number | null }

      if (data.live && data.startedAt !== null && data.startedAt !== lastSeenStartedAt) {
        lastSeenStartedAt = data.startedAt
        cfg.since = data.startedAt
        setOffline(false)
        design.setStatus('AUTO SESSION RESET')
        tick()
      } else {
        setOffline(!data.live)
      }
    } catch {
      // Network error — wait for next poll
    } finally {
      setTimeout(twitchTick, TWITCH_POLL_MS)
    }
  }

  tick()

  // Start Twitch polling only when the channel param is present
  if (cfg.twitch) {
    // First poll after 10 s so the initial stats tick can complete first,
    // then every 90 s afterwards.
    setTimeout(twitchTick, 1_000)
  }
}
