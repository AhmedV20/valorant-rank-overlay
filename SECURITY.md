# Security

- **API keys**: the Henrik API key is only ever read from the `HENRIK_API_KEY` environment
  variable (Vercel env vars in production, `.env` locally — gitignored). If a key was ever
  committed, rotate it at henrikdev.xyz immediately.
- **No user data stored**: there is no database; overlay configuration lives entirely in URLs.
- **Input validation**: every API query parameter is validated and clamped before use; overlay
  URLs are parsed with the same shared codec.
- **Upstream isolation**: the Henrik key is only used server-side; browsers never see it.
- **Rate limits**: per-player server caching keeps upstream usage minimal.

Report a vulnerability by opening a security advisory
(GitHub → Security → Advisories) instead of a public issue.
