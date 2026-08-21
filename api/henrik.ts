/**
 * Typed client for the Henrik Dev Valorant API (https://docs.henrikdev.xyz).
 * The API key is read from the environment — never hardcoded.
 *
 * fetch is injectable so tests can pass a stub.
 */

import { HISTORY_PAGE_SIZE, type RawHistoryEntry } from './aggregate.js'

const BASE = 'https://api.henrikdev.xyz'

/** Official competitive-tier icon CDN (public, no key needed). */
export const TIER_ICON_BASE =
  'https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04'

export function tierIconUrl(tierId: number): string {
  return `${TIER_ICON_BASE}/${tierId}/largeicon.png`
}

export class HenrikError extends Error {
  constructor(
    message: string,
    /** status our API should return */
    readonly status: 400 | 404 | 429 | 500 | 502,
    readonly code: string,
  ) {
    super(message)
    this.name = 'HenrikError'
  }
}

export interface MmrData {
  currentTierId: number
  currentTierName: string
  currentRr: number
  peakTierId: number
  peakTierName: string
  peakRr: number
}

export interface AccountData {
  name: string
  tag: string
  region: string
  level: number
  cardUrl: string | null
}

type FetchLike = typeof fetch

function apiKey(): string {
  const key = process.env.HENRIK_API_KEY
  if (!key) throw new HenrikError('Server is missing HENRIK_API_KEY', 500, 'SERVER_CONFIG')
  return key
}

async function henrikFetch(path: string, fetchImpl: FetchLike): Promise<unknown> {
  // resolve the key before the try-block so a SERVER_CONFIG error isn't
  // mistaken for a network failure below
  const key = apiKey()

  let res: Response
  try {
    res = await fetchImpl(`${BASE}${path}`, { headers: { Authorization: key } })
  } catch {
    throw new HenrikError('Could not reach the Valorant API', 502, 'UPSTREAM_UNREACHABLE')
  }

  if (res.status === 404) throw new HenrikError('Player not found', 404, 'PLAYER_NOT_FOUND')
  if (res.status === 429) throw new HenrikError('Valorant API rate limit hit', 429, 'UPSTREAM_RATE_LIMIT')
  if (res.status === 401 || res.status === 403)
    throw new HenrikError('Valorant API rejected the server key', 500, 'SERVER_CONFIG')
  if (!res.ok) throw new HenrikError(`Valorant API error (${res.status})`, 502, 'UPSTREAM_ERROR')

  return res.json()
}

export async function fetchMmr(
  name: string,
  tag: string,
  region: string,
  fetchImpl: FetchLike = fetch,
): Promise<MmrData> {
  const json = (await henrikFetch(
    `/valorant/v3/mmr/${region}/pc/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`,
    fetchImpl,
  )) as {
    data?: {
      current?: { tier?: { id?: number; name?: string }; rr?: number }
      peak?: { tier?: { id?: number; name?: string }; rr?: number }
    }
  }

  const current = json.data?.current ?? {}
  const peak = json.data?.peak ?? {}
  return {
    currentTierId: current.tier?.id ?? 0,
    currentTierName: current.tier?.name ?? 'Unranked',
    currentRr: current.rr ?? 0,
    peakTierId: peak.tier?.id ?? 0,
    peakTierName: peak.tier?.name ?? '',
    peakRr: peak.rr ?? 0,
  }
}

/**
 * v1 history — 20 entries per page. When `since` is set we paginate (max 3
 * pages) until we cover the requested window, matching the old behaviour.
 */
export async function fetchMmrHistory(
  name: string,
  tag: string,
  region: string,
  since: number | undefined,
  fetchImpl: FetchLike = fetch,
): Promise<RawHistoryEntry[]> {
  const base = `/valorant/v1/mmr-history/${region}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`
  const maxPages = since ? 3 : 1
  const all: RawHistoryEntry[] = []

  for (let page = 1; page <= maxPages; page++) {
    const json = (await henrikFetch(page > 1 ? `${base}?page=${page}` : base, fetchImpl)) as {
      data?: RawHistoryEntry[]
    }
    const entries = Array.isArray(json.data) ? json.data : []
    if (entries.length === 0) break
    all.push(...entries)
    const oldest = entries[entries.length - 1]?.date_raw ?? 0
    if (since && oldest < since) break
    if (entries.length < HISTORY_PAGE_SIZE) break
  }

  return all
}

export async function fetchAccount(
  name: string,
  tag: string,
  fetchImpl: FetchLike = fetch,
): Promise<AccountData> {
  const json = (await henrikFetch(
    `/valorant/v2/account/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`,
    fetchImpl,
  )) as {
    data?: { name?: string; tag?: string; region?: string; account_level?: number; card?: { small?: string } }
  }

  const d = json.data ?? {}
  return {
    name: d.name ?? name,
    tag: d.tag ?? tag,
    region: d.region ?? '',
    level: d.account_level ?? 0,
    cardUrl: d.card?.small ?? null,
  }
}
