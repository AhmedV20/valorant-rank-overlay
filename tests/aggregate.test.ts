import { describe, expect, it } from 'vitest'
import { recordOf, toMatches, type RawHistoryEntry } from '../api/aggregate'

function entry(delta: number, dateRaw: number): RawHistoryEntry {
  return { mmr_change_to_last_game: delta, date_raw: dateRaw }
}

describe('toMatches', () => {
  it('classifies win / loss / draw from the RR delta', () => {
    const raw = [entry(20, 3), entry(-15, 2), entry(0, 1)]
    expect(toMatches(raw)).toEqual([
      { result: 'win', rrChange: 20 },
      { result: 'loss', rrChange: -15 },
      { result: 'draw', rrChange: 0 },
    ])
  })

  it('treats a missing delta as a draw', () => {
    expect(toMatches([{ date_raw: 1 }])).toEqual([{ result: 'draw', rrChange: 0 }])
  })

  it('filters by since using date_raw (unix seconds)', () => {
    const raw = [entry(10, 300), entry(-5, 200), entry(7, 100)]
    expect(toMatches(raw, 150)).toEqual([
      { result: 'win', rrChange: 10 },
      { result: 'loss', rrChange: -5 },
    ])
  })

  it('caps the result at HISTORY_MAX_MATCHES', () => {
    const raw = Array.from({ length: 100 }, (_, i) => entry(1, 1000 - i))
    expect(toMatches(raw).length).toBe(60)
  })
})

describe('recordOf', () => {
  it('counts wins, losses, draws and total', () => {
    const matches = toMatches([entry(1, 3), entry(1, 2), entry(-1, 1), entry(0, 0)])
    expect(recordOf(matches)).toEqual({ wins: 2, losses: 1, draws: 1, total: 4 })
  })

  it('returns zeroes for an empty list', () => {
    expect(recordOf([])).toEqual({ wins: 0, losses: 0, draws: 0, total: 0 })
  })
})
