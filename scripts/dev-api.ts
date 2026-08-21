/**
 * Local API dev server (production runs on Vercel functions instead).
 *   npm run dev:api  →  http://localhost:3000
 * The Vite dev server (npm run dev:web) proxies /api here.
 */

import { serve } from '@hono/node-server'
import 'dotenv/config'
import { app } from '../api/index.js'

const port = Number(process.env.PORT ?? 3000)

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`API dev server listening on http://localhost:${info.port}`)
  if (!process.env.HENRIK_API_KEY) {
    console.warn('⚠ HENRIK_API_KEY is not set — copy .env.example to .env first')
  }
})
