import { describe, expect, it } from 'vitest'
import { PIP_GAP, PIP_H, PIP_W, pipGridCapacity } from '../src/pages/overlay/designs'

describe('pipGridCapacity (design 3 history grid)', () => {
  it('computes whole cells only for a typical zone', () => {
    // 200px wide, 84px tall zone
    const g = pipGridCapacity(200, 84)
    expect(g.cols).toBe(Math.floor((200 + PIP_GAP) / (PIP_W + PIP_GAP)))
    expect(g.rows).toBe(Math.floor((84 + PIP_GAP) / (PIP_H + PIP_GAP)))
    expect(g.capacity).toBe(g.cols * g.rows)
  })

  it('never returns zero cells for a usable zone', () => {
    expect(pipGridCapacity(PIP_W, PIP_H)).toEqual({ cols: 1, rows: 1, capacity: 1 })
    // two cells per axis need exactly 2 cells + 1 gap of space
    expect(pipGridCapacity(2 * PIP_W + PIP_GAP, 2 * PIP_H + PIP_GAP)).toEqual({
      cols: 2,
      rows: 2,
      capacity: 4,
    })
  })

  it('falls back to the default grid when the zone has no size yet', () => {
    expect(pipGridCapacity(0, 0)).toEqual({ cols: 9, rows: 3, capacity: 27 })
  })

  it('never overflows: capacity × cell footprint always fits the zone', () => {
    for (const [w, h] of [
      [120, 60],
      [188, 84],
      [260, 100],
      [40, 25],
    ]) {
      const g = pipGridCapacity(w, h)
      expect(g.cols * (PIP_W + PIP_GAP) - PIP_GAP).toBeLessThanOrEqual(w)
      expect(g.rows * (PIP_H + PIP_GAP) - PIP_GAP).toBeLessThanOrEqual(h)
    }
  })
})
