/**
 * Proxy for Twitch Helix /streams so credentials never reach the browser.
 * Uses the client-credentials grant (no user login needed).
 * Token is cached in memory and auto-refreshed when it expires.
 */

import type { Context } from 'hono'
import { cached } from '../cache.js'

const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token'
const TWITCH_STREAMS_URL = 'https://api.twitch.tv/helix/streams'

interface TokenResponse {
  access_token: string
  expires_in: number
}

interface TwitchStream {
  id: string
  started_at: string // ISO 8601
}

interface StreamsResponse {
  data: TwitchStream[]
}

// Module-level token cache (survives across requests in the same Vercel instance)
let cachedToken: string | null = null
let tokenExpiresAt = 0

function clientId(): string {
  const v = process.env.TWITCH_CLIENT_ID
  if (!v) throw new Error('Missing TWITCH_CLIENT_ID')
  return v
}

function clientSecret(): string {
  const v = process.env.TWITCH_CLIENT_SECRET
  if (!v) throw new Error('Missing TWITCH_CLIENT_SECRET')
  return v
}

async function getAppToken(): Promise<string> {
  const now = Date.now()
  // Refresh 60 s before actual expiry
  if (cachedToken && tokenExpiresAt - 60_000 > now) return cachedToken

  const res = await fetch(TWITCH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId(),
      client_secret: clientSecret(),
      grant_type: 'client_credentials',
    }),
  })

  if (!res.ok) throw new Error(`Twitch token request failed (${res.status})`)
  const json = (await res.json()) as TokenResponse
  cachedToken = json.access_token
  tokenExpiresAt = now + json.expires_in * 1000
  return cachedToken
}

async function fetchStreamStatus(channel: string): Promise<{ live: boolean; startedAt: number | null }> {
  const token = await getAppToken()
  const url = `${TWITCH_STREAMS_URL}?user_login=${encodeURIComponent(channel)}`

  const res = await fetch(url, {
    headers: {
      'Client-ID': clientId(),
      Authorization: `Bearer ${token}`,
    },
  })

  if (!res.ok) throw new Error(`Twitch streams request failed (${res.status})`)
  const json = (await res.json()) as StreamsResponse

  if (!json.data || json.data.length === 0) return { live: false, startedAt: null }

  const stream = json.data[0]
  const startedAt = Math.floor(new Date(stream.started_at).getTime() / 1000)
  return { live: true, startedAt }
}

const CHANNEL_RE = /^[a-zA-Z0-9_]{1,25}$/

export async function twitchStatusHandler(c: Context) {
  const channel = (c.req.query('channel') ?? '').trim().toLowerCase()

  if (!channel || !CHANNEL_RE.test(channel)) {
    return c.json({ error: 'BAD_REQUEST', message: 'Invalid or missing channel name' }, 400)
  }

  if (!process.env.TWITCH_CLIENT_ID || !process.env.TWITCH_CLIENT_SECRET) {
    return c.json({ error: 'SERVER_CONFIG', message: 'Twitch credentials not configured' }, 500)
  }

  try {
    // Cache per channel for 60 s to avoid hammering Twitch
    const result = await cached(`twitch:${channel}`, 60_000, () => fetchStreamStatus(channel))
    c.header('Cache-Control', 'no-store')
    return c.json(result)
  } catch (err) {
    console.error('twitch-status handler failed', err)
    return c.json({ error: 'UPSTREAM_ERROR', message: 'Could not reach Twitch API' }, 502)
  }
}
