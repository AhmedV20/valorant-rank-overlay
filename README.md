# Valorant Rank Overlay

Free, open-source **Valorant rank overlay for OBS** — live rank, RR, peak, winrate and match
history for **any Riot ID**. Pick a design, copy one link into OBS, done. The data refreshes by
itself — no F5, no OBS refresh, ever.

<p align="center">
  <em>screenshots coming soon — add a PNG/GIF of the dashboard and each design here</em>
</p>

## Features

- **Any account** — enter your Riot ID (`name#tag`) and region; the account is validated live.
- **4 designs** — Wide HUD · vertical Card · under-cam Bar · and **Custom**: a horizontal card
  where you drag, resize (corner handles) and remove (×) every block yourself — the layout is
  saved straight into your OBS link.
- **6 themes** (red, cyber, glass, purple, toxic, gold) **+ any custom accent color** — and the
  dashboard re-skins itself to match your choice.
- **Transparent or solid background** per overlay.
- **Real Valorant rank icons** (with a clean SVG fallback).
- **Auto-refresh** — the overlay refetches and repaints in place (default every 2 min, 30 s–5 min
  configurable). No page reload, zero flicker in OBS.
- **Session mode** — count W/L/D from your stream start (or any custom time), not the last N games.
- **One-screen dashboard** — everything fits without scrolling; instructions live behind the
  **?** button in the header.
- No accounts, no tracking, no database — your overlay config lives in the URL.

## Quick start (streamers)

1. Open the site and type your Riot ID + region.
2. Pick a design and options — the preview updates live.
3. Copy the generated URL. In OBS: **Sources → + → Browser**, paste the URL, set the size:

| Design           | Width × Height |
| ---------------- | -------------- |
| Design 1 · Wide  | 520 × 226      |
| Design 2 · Card  | 240 × 520      |
| Design 3 · Bar   | 640 × 150      |
| Design 4 · Custom| 640 × 150      |

That's it. Leave the source running — the overlay keeps itself up to date. Need help? The **?**
button in the site header opens the full OBS instructions.

## Tech stack

**TypeScript** everywhere · **Hono** API on **Vercel Functions** · **Vite + React** dashboard · a
**zero-dependency** overlay page (repaints in place, no flicker) · **Vitest** tests ·
**GitHub Actions** CI (lint → typecheck → test → build) · deploys via Vercel.

### Project layout

```
api/        Hono API (Vercel functions): /api/stats, /api/validate, /api/healthz
src/shared  config codec, color engine and types shared by API and pages
src/pages   builder/ (React dashboard) · overlay/ (vanilla TS, flicker-free repaint)
tests/      vitest specs (config codec, aggregation, cache, colors, API routes)
```

## Self-hosting / development

```bash
npm install
cp .env.example .env        # add your HENRIK_API_KEY (free key at henrikdev.xyz)
npm run dev                 # dashboard on http://localhost:5173, API on :3000
```

Other scripts: `npm test` · `npm run lint` · `npm run typecheck` · `npm run build`

### Deploy

Deployments happen through **Vercel** (GitHub Actions only runs checks — see CI):

1. **Rotate your Henrik API key if it was ever committed anywhere.** Then create a key at
   [henrikdev.xyz](https://henrikdev.xyz) — the free tier is enough.
2. Import this repo in the [Vercel dashboard](https://vercel.com/new) (Root Directory = repo
   root). Vercel reads `vercel.json` — no other configuration needed.
3. In the Vercel project settings add the environment variable `HENRIK_API_KEY`
   (Production + Preview), then **Redeploy** once so it takes effect.

From then on Vercel deploys automatically on every push to `main` (and gives each pull request a
preview URL). You can also trigger a deploy manually anytime from the Vercel dashboard
(**Deployments → … → Redeploy**).

Releases: push a tag (`v1.0.0`) and GitHub creates a Release with auto-generated notes.

### How the auto-refresh works

The overlay page never reloads. It fetches `/api/stats` with `cache: 'no-store'` every
`refresh` seconds and repaints the DOM in place. The API keeps a 60-second per-player cache in
front of the Henrik API (plus the CDN's `s-maxage=60`), so many viewers/instances of one player
cost ~1 upstream call per minute and everyone's data is at most ~1–3 minutes old.

## Credits & legal

- Match data: [Henrik Dev API](https://henrikdev.xyz) — this project is not affiliated with it.
- Valorant and rank icons © Riot Games, Inc. This project is not affiliated with Riot Games and
  is not endorsed by Riot Games.
- MIT licensed — see [LICENSE](LICENSE).
