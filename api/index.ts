import { Hono } from 'hono'
import { handle } from 'hono/vercel'
import { statsHandler } from './routes/stats.js'
import { validateHandler } from './routes/validate.js'

export const app = new Hono()

app.get('/api/healthz', (c) => c.json({ ok: true, ts: Date.now() }))
app.get('/api/stats', statsHandler)
app.get('/api/validate', validateHandler)

app.notFound((c) => c.json({ error: 'NOT_FOUND', message: 'No such endpoint' }, 404))
app.onError((err, c) => {
  console.error('unhandled error', err)
  return c.json({ error: 'INTERNAL', message: 'Unexpected server error' }, 500)
})

// Vercel: this file (api/index.ts) is the serverless function entry.
export default handle(app)
