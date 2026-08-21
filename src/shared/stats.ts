/** Shape of GET /api/stats responses — shared by the API and the overlay page. */

export type MatchResult = 'win' | 'loss' | 'draw'

export interface MatchEntry {
  result: MatchResult
  rrChange: number
}

export interface RankInfo {
  rankTier: string
  tierId: number
  rr: number
  peakRankTier: string | null
  peakTierId: number
  peakRR: number
  iconUrl: string
  peakIconUrl: string
}

export interface RecordInfo {
  wins: number
  losses: number
  draws: number
  total: number
}

export interface StatsPayload {
  rank: RankInfo
  record: RecordInfo
  matches: MatchEntry[]
  sessionActive: boolean
  sessionStart: number | null
  updatedAt: number
}

export interface AccountInfo {
  name: string
  tag: string
  region: string
  level: number
  cardUrl: string | null
}

export interface ApiError {
  error: string
  message: string
}
