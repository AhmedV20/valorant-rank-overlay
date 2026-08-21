import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearCache } from '../api/cache'
import { app } from '../api/index'

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } })
}

function mmrBody() {
  return {
    data: {
      current: { tier: { id: 20, name: 'Immortal 2' }, rr: 44 },
      peak: { tier: { id: 21, name: 'Immortal 3' }, rr: 12 },
    },
  }
}

function historyBody() {
  return {
    data: [
      { mmr_change_to_last_game: 18, date_raw: 300 },
      { mmr_change_to_last_game: -12, date_raw: 200 },
      { mmr_change_to_last_game: 0, date_raw: 100 },
    ],
  }
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  clearCache()
  process.env.HENRIK_API_KEY = 'test-key'
  fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/valorant/v3/mmr/')) return json(mmrBody())
    if (url.includes('/valorant/v1/mmr-history/')) return json(historyBody())
    if (url.includes('/valorant/v2/account/'))
      return json({ data: { name: 'ShaDowZa', tag: '911', region: 'eu', account_level: 250 } })
    return json({ error: 'not found' }, 404)
  })
  vi.stubGlobal('fetch', fetchMock as unknown as typeof fetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
  clearCache()
})

describe('GET /api/healthz', () => {
  it('returns ok', async () => {
    const res = await app.request('/api/healthz')
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true })
  })
})

describe('GET /api/stats', () => {
  it('returns the mapped payload', async () => {
    const res = await app.request('/api/stats?name=ShaDowZa&tag=911&region=eu')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.rank).toMatchObject({
      rankTier: 'Immortal 2',
      tierId: 20,
      rr: 44,
      peakRankTier: 'Immortal 3',
      peakTierId: 21,
      peakRR: 12,
    })
    expect(body.rank.iconUrl).toContain('/20/largeicon.png')
    expect(body.record).toEqual({ wins: 1, losses: 1, draws: 1, total: 3 })
    expect(body.sessionActive).toBe(false)
    expect(body.updatedAt).toBeGreaterThan(0)
  })

  it('filters matches by since', async () => {
    const res = await app.request('/api/stats?name=ShaDowZa&tag=911&region=eu&since=150')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.record).toEqual({ wins: 1, losses: 1, draws: 0, total: 2 })
    expect(body.sessionActive).toBe(true)
    expect(body.sessionStart).toBe(150)
  })

  it('caches upstream calls per player for 60s', async () => {
    await app.request('/api/stats?name=ShaDowZa&tag=911&region=eu')
    await app.request('/api/stats?name=ShaDowZa&tag=911&region=eu')
    const mmrCalls = fetchMock.mock.calls.filter((c) => String(c[0]).includes('/v3/mmr/'))
    expect(mmrCalls).toHaveLength(1)
  })

  it('rejects invalid params with 400', async () => {
    const res = await app.request('/api/stats?name=&tag=911&region=eu')
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('BAD_REQUEST')
  })

  it('maps an upstream 404 to PLAYER_NOT_FOUND', async () => {
    fetchMock.mockImplementation(async () => json({}, 404))
    const res = await app.request('/api/stats?name=ghost&tag=000&region=eu')
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('PLAYER_NOT_FOUND')
  })

  it('maps an upstream 429 to UPSTREAM_RATE_LIMIT', async () => {
    fetchMock.mockImplementation(async () => json({}, 429))
    const res = await app.request('/api/stats?name=ShaDowZa&tag=911&region=eu')
    expect(res.status).toBe(429)
    expect((await res.json()).error).toBe('UPSTREAM_RATE_LIMIT')
  })

  it('returns 500 when the server key is missing', async () => {
    clearCache()
    const saved = process.env.HENRIK_API_KEY
    process.env.HENRIK_API_KEY = ''
    const res = await app.request('/api/stats?name=nobody&tag=0001&region=eu')
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBe('SERVER_CONFIG')
    process.env.HENRIK_API_KEY = saved
  })
})

describe('GET /api/validate', () => {
  it('returns account info for a real player', async () => {
    const res = await app.request('/api/validate?name=ShaDowZa&tag=911')
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ name: 'ShaDowZa', tag: '911', region: 'eu', level: 250 })
  })

  it('returns 404 for an unknown player', async () => {
    fetchMock.mockImplementation(async () => json({}, 404))
    const res = await app.request('/api/validate?name=ghost&tag=000')
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('PLAYER_NOT_FOUND')
  })

  it('rejects invalid params with 400', async () => {
    const res = await app.request('/api/validate?name=x&tag=')
    expect(res.status).toBe(400)
  })
})

describe('unknown routes', () => {
  it('returns a JSON 404', async () => {
    const res = await app.request('/api/nope')
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('NOT_FOUND')
  })
})
