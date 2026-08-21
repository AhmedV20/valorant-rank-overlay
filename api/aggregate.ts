import type { MatchEntry, MatchResult } from '../src/shared/stats'

export interface RawHistoryEntry {
  mmr_change_to_last_game?: number
  last_change?: number
  date_raw?: number
}

export const HISTORY_PAGE_SIZE = 20
export const HISTORY_MAX_MATCHES = 60

export function toMatches(raw: RawHistoryEntry[], since?: number): MatchEntry[] {
  const filtered = since ? raw.filter((m) => (m.date_raw ?? 0) >= since) : raw
  return filtered
    .slice(0, HISTORY_MAX_MATCHES)
    .map((m) => {
      const delta = m.mmr_change_to_last_game ?? m.last_change ?? 0
      const result: MatchResult = delta > 0 ? 'win' : delta < 0 ? 'loss' : 'draw'
      return { result, rrChange: delta }
    })
}

export function recordOf(matches: MatchEntry[]): { wins: number; losses: number; draws: number; total: number } {
  return {
    wins: matches.filter((m) => m.result === 'win').length,
    losses: matches.filter((m) => m.result === 'loss').length,
    draws: matches.filter((m) => m.result === 'draw').length,
    total: matches.length,
  }
}
