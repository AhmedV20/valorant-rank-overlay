# Contributing

Thanks for wanting to help!

## Setup

```bash
npm install
cp .env.example .env   # add your HENRIK_API_KEY
npm run dev
```

## Before opening a PR

```bash
npm run lint       # must pass
npm run typecheck  # must pass
npm test           # must pass
npm run build      # must pass
```

CI runs the same four steps on every PR.

## Guidelines

- Keep the overlay page (`src/pages/overlay/`) framework-free and flicker-free — it repaints the
  DOM in place and must never reload the page.
- Add or update tests for anything in `src/shared/` or `api/` — those are the pure, testable
  parts of the app.
- Match the existing code style (Prettier config is in the repo; run `npm run format`).
- New designs are welcome: add a `designN()` function in `src/pages/overlay/designs.ts`, its CSS
  in `overlay.css`, its size in `DESIGN_SIZES`, and a chip in the dashboard.
- Never commit API keys or `.env` files.
