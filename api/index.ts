import { Hono } from 'hono'
import { statsHandler } from './routes/stats.js'
import { validateHandler } from './routes/validate.js'
import { twitchStatusHandler } from './routes/twitch.js'

export const runtime = 'nodejs'

export const app = new Hono()

app.get('/api/healthz', (c) => c.json({ ok: true, ts: Date.now() }))
app.get('/api/stats', statsHandler)
app.get('/api/validate', validateHandler)
app.get('/api/twitch-status', twitchStatusHandler)

app.notFound((c) => c.json({ error: 'NOT_FOUND', message: 'No such endpoint' }, 404))
app.onError((err, c) => {
  console.error('unhandled error', err)
  return c.json({ error: 'INTERNAL', message: 'Unexpected server error' }, 500)
})

// Vercel Functions API — named HTTP-method exports (Web fetch style).
// The vercel.json rewrite sends /api/* here with the original path intact.
export const GET = (request: Request) => app.fetch(request)
export const POST = GET
export const HEAD = GET
export const OPTIONS = GET
