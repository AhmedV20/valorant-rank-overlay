import type { Context } from 'hono'
import { recordOf, toMatches } from '../aggregate.js'
import { cached } from '../cache.js'
import { fetchMmr, fetchMmrHistory, HenrikError, tierIconUrl } from '../henrik.js'
import type { StatsPayload } from '../../src/shared/stats.js'
import { NAME_RE, TAG_RE } from '../validate-params.js'

const CACHE_TTL_MS = 60_000

export async function statsHandler(c: Context) {
  const name = (c.req.query('name') ?? '').trim()
  const tag = (c.req.query('tag') ?? '').trim()
  const region = c.req.query('region') ?? 'eu'
  const sinceRaw = parseInt(c.req.query('since') ?? '', 10)
  const since = Number.isFinite(sinceRaw) && sinceRaw > 0 ? sinceRaw : undefined

  if (!name || !NAME_RE.test(name)) return badRequest(c, 'Invalid or missing name')
  if (!tag || !TAG_RE.test(tag)) return badRequest(c, 'Invalid or missing tag')
  if (!/^[a-z]{2,5}$/.test(region)) return badRequest(c, 'Invalid region')

  try {
    const payload = await cached(`stats:${region}:${name.toLowerCase()}:${tag.toLowerCase()}:${since ?? 0}`, CACHE_TTL_MS, () =>
      buildStats(name, tag, region, since),
    )

    c.header(
      'Cache-Control',
      // browsers/our client always revalidate; Vercel's CDN keeps one snapshot per URL for 60s
      'public, max-age=0, must-revalidate, s-maxage=60, stale-while-revalidate=120',
    )
    return c.json(payload)
  } catch (err) {
    if (err instanceof HenrikError) {
      return c.json({ error: err.code, message: err.message }, err.status)
    }
    console.error('stats handler failed', err)
    return c.json({ error: 'INTERNAL', message: 'Unexpected server error' }, 500)
  }
}

async function buildStats(name: string, tag: string, region: string, since: number | undefined): Promise<StatsPayload> {
  const [mmr, history] = await Promise.all([
    fetchMmr(name, tag, region),
    fetchMmrHistory(name, tag, region, since),
  ])

  const matches = toMatches(history, since)
  return {
    rank: {
      rankTier: mmr.currentTierName,
      tierId: mmr.currentTierId,
      rr: mmr.currentRr,
      peakRankTier: mmr.peakTierName || null,
      peakTierId: mmr.peakTierId,
      peakRR: mmr.peakRr,
      iconUrl: tierIconUrl(mmr.currentTierId),
      peakIconUrl: tierIconUrl(mmr.peakTierId),
    },
    record: recordOf(matches),
    matches,
    sessionActive: since !== undefined,
    sessionStart: since ?? null,
    updatedAt: Date.now(),
  }
}

function badRequest(c: Context, message: string) {
  return c.json({ error: 'BAD_REQUEST', message }, 400)
}
