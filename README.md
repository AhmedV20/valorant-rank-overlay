<div align="center">

# Valorant Rank Overlay

**Free & open-source Valorant overlay for OBS** — live rank, RR, peak, winrate and match
history for **any Riot ID**. Pick a design, copy one link into OBS, done. The data refreshes
itself — no F5, no OBS refresh, ever.

[![CI](https://github.com/AhmedV20/valorant-rank-overlay/actions/workflows/ci.yml/badge.svg)](https://github.com/AhmedV20/valorant-rank-overlay/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-ff2f3d.svg)](LICENSE)
[![Live demo](https://img.shields.io/website?url=https%3A%2F%2Fvalorant-rank-overlay-eight.vercel.app%2F&label=live%20demo)](https://valorant-rank-overlay-eight.vercel.app/)

![Dashboard](overlay-site.png)

</div>

---

## ✨ Features

- **Any account** — type a Riot ID (`name#tag`) + region; the account is validated live before
  you ever copy a link.
- **4 designs** —
  - **Design 1 · Wide** — horizontal HUD
  - **Design 2 · Card** — vertical sidebar card
  - **Design 3 · Bar** — compact bar made to sit under your webcam
  - **Design 4 · Custom** — a horizontal card where **you** drag, resize (corner handles) and
    remove (×) every block; the layout is saved straight into your OBS link
- **6 themes** (red · cyber · glass · purple · toxic · gold) **+ any custom accent color** — and
  the dashboard itself re-skins to match your pick.
- **Transparent or solid background** on every overlay.
- **Real Valorant rank icons** (with a clean SVG fallback).
- **Auto-refresh** — the overlay refetches and repaints in place (30 s – 5 min, 2 min default).
  No page reloads, zero flicker, works forever in OBS.
- **Session mode** — count W/L/D from your stream start (or any custom time) instead of the
  last N games.
- **Twitch auto-session** — enter your Twitch channel once in the dashboard; the overlay detects
  when you go live, resets the session to your exact stream start time automatically, and shows
  an **OFFLINE** state on the card while you're not streaming. Zero dashboard visits needed per
  stream. *(Requires `TWITCH_CLIENT_ID` + `TWITCH_CLIENT_SECRET` env vars — see [Deploy](#️-deploy).)*
- **One-screen dashboard** — everything visible without scrolling; OBS instructions live behind
  the **?** button in the header.
- **No accounts, no tracking, no database** — your whole overlay config lives in the URL.

---

## 🚀 Quick start (streamers)

1. Open the [live demo](https://valorant-rank-overlay-eight.vercel.app/) (or your own deploy)
   and enter your Riot ID + region.
2. Pick a design and options — the preview updates live with your real data.
3. *(Optional)* Enter your **Twitch channel** in the Session section to enable auto-session.
4. Hit **Copy**, then in OBS: **Sources → + → Browser** → paste the URL → set the size:

| Design            | Width × Height |
| ----------------- | -------------- |
| Design 1 · Wide   | 520 × 226      |
| Design 2 · Card   | 240 × 520      |
| Design 3 · Bar    | 640 × 150      |
| Design 4 · Custom | 640 × 150      |

Leave the source running — the overlay keeps itself up to date for the whole stream.

---

## 🟣 Twitch Auto-Session

The biggest quality-of-life feature for streamers. Without it you must open the dashboard,
click **End session** and **Start session** before every stream. With it, you never touch the
dashboard again.

**How it works:**

1. Enter your Twitch channel name in the **Session** section of the dashboard.
2. It gets baked into your OBS URL as `&twitch=yourchannel`.
3. The overlay polls `/api/twitch-status` every **30 seconds**.
4. The moment a new stream is detected the overlay resets `since` to the exact
   `started_at` timestamp Twitch returns and immediately re-fetches stats — only that
   stream's matches are shown.
5. While your channel is **offline** the card hides all data and shows a pulsing
   **OFFLINE** badge (broadcast icon + crossed out) so viewers know the stream hasn't
   started yet.
6. When you end the stream and come back live later (same day or next day), the overlay
   auto-resets again — a fresh session every time, forever.

**Rate limits** — the server caches Twitch responses for 60 seconds per channel, so
even thousands of concurrent overlay tabs for the same channel only produce one Twitch
API call per minute. The Twitch rate limit is 800 req/min so there's no realistic
risk of hitting it.

---

## 🛠 Tech stack

| Layer        | Tech                                                             |
| ------------ | ---------------------------------------------------------------- |
| Language     | TypeScript everywhere                                            |
| API          | [Hono](https://hono.dev) on Vercel Functions — `/api/stats`, `/api/validate`, `/api/twitch-status`, `/api/healthz` |
| Dashboard    | Vite + React — one screen, live preview, drag-and-drop editor    |
| Overlay page | Zero-dependency vanilla TS — repaints in place, never reloads    |
| Tests        | Vitest (57 specs: config codec, colors, API routes, caching)     |
| Quality      | ESLint · Prettier · strict TypeScript                            |
| CI           | GitHub Actions — lint → typecheck → test → build                 |
| Hosting      | Vercel (free tier)                                               |

```
api/        Hono API (Vercel functions)
src/shared  config codec, color engine and types shared by API and pages
src/pages   builder/ (React dashboard) · overlay/ (vanilla TS overlay page)
tests/      vitest specs
```

---

## 💻 Development

```bash
npm install
cp .env.example .env        # add your HENRIK_API_KEY and optionally TWITCH_* keys
npm run dev                 # dashboard on http://localhost:5173, API on :3000
```

| Script              | What it does                   |
| ------------------- | ------------------------------ |
| `npm run dev`       | Dashboard + local API together |
| `npm test`          | Run the test suite             |
| `npm run lint`      | ESLint                         |
| `npm run typecheck` | Strict TypeScript check        |
| `npm run build`     | Production build               |

---

## ☁️ Deploy

Deployments run through **Vercel** — GitHub Actions only runs checks:

1. **Rotate your Henrik API key if it was ever committed anywhere**, then create a fresh key at
   [henrikdev.xyz](https://henrikdev.xyz) (the free tier is enough).
2. Import the repo in the [Vercel dashboard](https://vercel.com/new) — Root Directory = repo
   root. `vercel.json` handles the rest.
3. Add environment variables (**Settings → Environment Variables**):

| Variable               | Required | Where to get it |
| ---------------------- | -------- | --------------- |
| `HENRIK_API_KEY`       | Yes      | [henrikdev.xyz](https://henrikdev.xyz) |
| `TWITCH_CLIENT_ID`     | For auto-session | [dev.twitch.tv/console](https://dev.twitch.tv/console) |
| `TWITCH_CLIENT_SECRET` | For auto-session | Same app as above |

4. **Redeploy** once after adding variables.

From then on Vercel deploys every push to `main` and gives each pull request a preview URL.
Push a tag (`v1.0.0`) to publish a GitHub Release with auto-generated notes.

### Registering a Twitch app

1. Go to [dev.twitch.tv/console](https://dev.twitch.tv/console) → **Register Your Application**
2. Name: anything · Category: **Website Integration** · Redirect URI: `http://localhost`
3. Copy the **Client ID** and generate a **Client Secret**
4. Add both to your `.env` locally and to Vercel environment variables

No user OAuth is needed — the overlay uses the client credentials grant (app-level token only).

### How the auto-refresh works

The overlay page never reloads. It fetches `/api/stats` with `cache: 'no-store'` every
`refresh` seconds and repaints the DOM in place. The API keeps a 60-second per-player cache in
front of the Henrik API (plus the CDN's `s-maxage=60`), so any number of viewers and instances
of one player cost about one upstream call per minute — and everyone's data stays at most
~1–3 minutes old without a single manual refresh.

---

## 🗺 Roadmap

- [ ] More designs and themes
- [ ] Agent/rank-change alerts for viewers
- [ ] More games (Legends of Runeterra, LoL via the same Henrik API)

Ideas are welcome — open an issue!

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). PRs pass the same CI checks you see in the badge above.

---

## ⚖️ Credits & legal

- Match data: [Henrik Dev API](https://henrikdev.xyz) — this project is not affiliated with it.
- Valorant and rank icons © Riot Games, Inc. This project is not affiliated with Riot Games and
  is not endorsed by Riot Games.
- MIT licensed — see [LICENSE](LICENSE).
