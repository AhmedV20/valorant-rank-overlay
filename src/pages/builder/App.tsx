/**
 * Builder dashboard — one screen, no page scroll:
 * compact hero on top · options left · live preview + URL right ·
 * floating help button bottom-right opens the instructions modal.
 * The dashboard accent follows the selected overlay theme/color.
 */

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { mix, parseHex, toHex } from '../../shared/colors'
import {
  DEFAULT_LAYOUT,
  encodeOverlayConfig,
  NAME_RE,
  REGIONS,
  TAG_RE,
  THEME_ACCENTS,
  type BackgroundStyle,
  type DesignId,
  type IconStyle,
  type Layout,
  type OverlayConfig,
  type Region,
  type ThemeId,
  isThemeId,
} from '../../shared/overlay-config'
import DesignControls from './components/DesignControls'
import InstructionsModal from './components/InstructionsModal'
import LivePreview from './components/LivePreview'
import OptionsControls from './components/OptionsControls'
import PlayerForm from './components/PlayerForm'
import SessionControls from './components/SessionControls'
import ThemeControls from './components/ThemeControls'
import UrlCard from './components/UrlCard'
import { SectionCard } from './components/ui'

export type Validation =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'ok'; level: number; region: string }
  | { state: 'notfound' }
  | { state: 'error'; message: string }

const SINCE_STORAGE_KEY = 'overlay_since'
const WHITE = { r: 255, g: 255, b: 255 }

export default function App() {
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [region, setRegion] = useState<Region>('eu')
  const [design, setDesign] = useState<DesignId>(1)
  const [theme, setTheme] = useState<ThemeId>('red')
  const [accent, setAccent] = useState<string | null>(null)
  const [bg, setBg] = useState<BackgroundStyle>('transparent')
  const [icon, setIcon] = useState<IconStyle>('real')
  const [matches, setMatches] = useState(24)
  const [winrate, setWinrate] = useState(true)
  const [refresh, setRefresh] = useState(120)
  const [layout, setLayout] = useState<Layout>({})
  const [sessionOn, setSessionOn] = useState(false)
  const [customOn, setCustomOn] = useState(false)
  const [customDt, setCustomDt] = useState('')
  const [bakedSince, setBakedSince] = useState<number | null>(null)
  const [twitchChannel, setTwitchChannel] = useState('')
  const [validation, setValidation] = useState<Validation>({ state: 'idle' })
  const [helpOpen, setHelpOpen] = useState(false)

  // restore an active session after a page reload
  useEffect(() => {
    const saved = localStorage.getItem(SINCE_STORAGE_KEY)
    if (saved && Number(saved) > 0) setBakedSince(Number(saved))
  }, [])

  // escape closes the instructions modal
  useEffect(() => {
    if (!helpOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [helpOpen])

  // live account validation (debounced)
  useEffect(() => {
    const n = name.trim()
    const t = tag.trim()
    if (!n || !t) {
      setValidation({ state: 'idle' })
      return
    }
    if (!NAME_RE.test(n) || !TAG_RE.test(t)) {
      setValidation({ state: 'error', message: 'That name/tag contains invalid characters.' })
      return
    }
    setValidation({ state: 'checking' })
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/validate?${new URLSearchParams({ name: n, tag: t })}`)
        if (res.status === 404) {
          setValidation({ state: 'notfound' })
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = (await res.json()) as { level: number; region: string }
        setValidation({ state: 'ok', level: data.level, region: data.region })
        // Henrik reports the account's real region — follow it automatically
        if (data.region && (REGIONS as readonly string[]).includes(data.region)) {
          setRegion(data.region as Region)
        }
      } catch {
        setValidation({ state: 'error', message: 'Could not reach the server — try again.' })
      }
    }, 500)
    return () => clearTimeout(id)
  }, [name, tag])

  const activeSince = useMemo(() => {
    if (customOn && customDt) return Math.floor(new Date(customDt).getTime() / 1000)
    if (sessionOn && bakedSince) return bakedSince
    return null
  }, [customOn, customDt, sessionOn, bakedSince])

  const config: OverlayConfig = useMemo(
    () => ({
      name: name.trim(),
      tag: tag.trim(),
      region,
      design,
      theme,
      accent: accent ?? undefined,
      bg,
      icon,
      matches,
      winrate,
      refresh,
      since: activeSince ?? undefined,
      layout: design === 4 ? { ...DEFAULT_LAYOUT, ...layout } : undefined,
      twitch: twitchChannel.trim().toLowerCase() || undefined,
    }),
    [name, tag, region, design, theme, accent, bg, icon, matches, winrate, refresh, activeSince, layout, twitchChannel],
  )

  const overlayUrl = useMemo(() => `${location.origin}/overlay.html?${encodeOverlayConfig(config)}`, [config])

  /** Preview src — layout is deliberately EXCLUDED so dragging blocks never
   *  reloads the iframe; layout reaches it via postMessage instead. */
  const previewSrc = useMemo(() => {
    const q = encodeOverlayConfig({ ...config, layout: undefined })
    return `${location.origin}/overlay.html?${q}${design === 4 ? '&edit=1' : ''}`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.name, config.tag, config.region, config.design, config.theme, config.accent, config.bg, config.icon, config.matches, config.winrate, config.refresh, config.since])

  // debounce the preview iframe so quick option changes don't spam reloads
  const [previewUrl, setPreviewUrl] = useState(previewSrc)
  useEffect(() => {
    const t = setTimeout(() => setPreviewUrl(previewSrc), 250)
    return () => clearTimeout(t)
  }, [previewSrc])

  const playerReady = config.name.length > 0 && config.tag.length > 0

  function startSession() {
    const since =
      customOn && customDt
        ? Math.floor(new Date(customDt).getTime() / 1000)
        : sessionOn
          ? Math.floor(Date.now() / 1000)
          : null
    if (since === null) return
    setBakedSince(since)
    localStorage.setItem(SINCE_STORAGE_KEY, String(since))
  }

  function endSession() {
    setBakedSince(null)
    localStorage.removeItem(SINCE_STORAGE_KEY)
  }

  function handleImport(c: OverlayConfig) {
    setName(c.name)
    setTag(c.tag)
    setRegion(c.region)
    setDesign(c.design)
    setTheme(isThemeId(c.theme) ? c.theme : 'red')
    setAccent(c.accent ?? null)
    setBg(c.bg)
    setIcon(c.icon)
    setMatches(c.matches)
    setWinrate(c.winrate)
    setRefresh(c.refresh)
    setTwitchChannel(c.twitch ?? '')
    if (c.layout) setLayout(c.layout)
    if (c.since !== undefined) {
      setBakedSince(c.since)
      localStorage.setItem(SINCE_STORAGE_KEY, String(c.since))
    }
  }

  // the dashboard re-skins itself to the selected overlay theme / custom color
  const accentHex = accent ?? THEME_ACCENTS[theme]
  const rgb = parseHex(accentHex) ?? { r: 255, g: 47, b: 61 }
  const pageVars = {
    '--accent': `#${accentHex}`,
    '--accent-hi': toHex(mix(rgb, WHITE, 0.35)),
    '--accent-glow': `rgba(${rgb.r},${rgb.g},${rgb.b},0.5)`,
    '--accent-soft': `rgba(${rgb.r},${rgb.g},${rgb.b},0.14)`,
    '--accent-faint': `rgba(${rgb.r},${rgb.g},${rgb.b},0.07)`,
    '--accent-line': `rgba(${rgb.r},${rgb.g},${rgb.b},0.26)`,
  } as CSSProperties

  return (
    <div className="landing" style={pageVars}>
      <header className="hero">
        <div className="hero-inner">
          <div className="hero-text">
            <div className="hero-row">
              <span className="hero-badge">
                <span className="live-dot" /> FREE &amp; OPEN SOURCE
              </span>
              <h1>
                VALORANT RANK <span className="accent">OVERLAY</span>
              </h1>
            </div>
            <p>
              Live rank, RR, peak, winrate and match history for any Riot ID — pick a design, copy
              one link into OBS.
            </p>
          </div>
          <span className="hero-sep" aria-hidden="true" />
          <div className="help-wrap">
            <span className="help-label">Need instructions? Click here</span>
            <button
              type="button"
              className="help-btn"
              onClick={() => setHelpOpen(true)}
              aria-label="How to add the overlay to OBS"
            >
              ?
            </button>
          </div>
        </div>
      </header>

      <main className="shell">
        <div className="controls">
          <SectionCard title="1 · Your account">
            <PlayerForm
              name={name}
              tag={tag}
              region={region}
              onName={setName}
              onTag={setTag}
              onRegion={setRegion}
              validation={validation}
            />
          </SectionCard>

          <SectionCard title="2 · Design">
            <DesignControls design={design} icon={icon} onDesign={setDesign} onIcon={setIcon} />
            <div className="design-sep" />
            <ThemeControls
              theme={theme}
              accent={accent}
              bg={bg}
              onTheme={setTheme}
              onAccent={setAccent}
              onBg={setBg}
            />
          </SectionCard>

          <SectionCard title="3 · Options">
            <OptionsControls
              matches={matches}
              winrate={winrate}
              refresh={refresh}
              onMatches={setMatches}
              onWinrate={setWinrate}
              onRefresh={setRefresh}
            />
          </SectionCard>

          <SectionCard title="Session" hint="optional">
            <SessionControls
              sessionOn={sessionOn}
              customOn={customOn}
              customDt={customDt}
              bakedSince={bakedSince}
              twitchChannel={twitchChannel}
              onSessionOn={setSessionOn}
              onCustomOn={setCustomOn}
              onCustomDt={setCustomDt}
              onTwitchChannel={setTwitchChannel}
              onStart={startSession}
              onEnd={endSession}
            />
          </SectionCard>
        </div>

        <div className="right-col">
          <LivePreview
            url={playerReady ? previewUrl : 'about:blank'}
            design={design}
            editMode={design === 4 && playerReady}
            layout={{ ...DEFAULT_LAYOUT, ...layout }}
            onLayoutChange={setLayout}
            onResetLayout={() => setLayout({})}
          />
          <UrlCard url={overlayUrl} ready={playerReady} onImport={handleImport} />
        </div>
      </main>

      {helpOpen && <InstructionsModal design={design} onClose={() => setHelpOpen(false)} />}
    </div>
  )
}
