import { afterEach, describe, expect, it, vi } from 'vitest'
import { cached, clearCache } from '../api/cache'

afterEach(() => {
  clearCache()
  vi.useRealTimers()
})

describe('cached', () => {
  it('calls the producer once per key within the TTL', async () => {
    const producer = vi.fn(async () => 'value')
    await cached('k', 60_000, producer)
    await cached('k', 60_000, producer)
    expect(producer).toHaveBeenCalledTimes(1)
    expect(await cached('k', 60_000, producer)).toBe('value')
  })

  it('calls the producer again after the TTL expires', async () => {
    vi.useFakeTimers()
    const producer = vi.fn(async () => 'value')
    await cached('k', 1000, producer)
    vi.advanceTimersByTime(1500)
    expect(await cached('k', 1000, producer)).toBe('value')
    expect(producer).toHaveBeenCalledTimes(2)
  })

  it('caches different keys independently', async () => {
    const a = vi.fn(async () => 1)
    const b = vi.fn(async () => 2)
    expect(await cached('a', 60_000, a)).toBe(1)
    expect(await cached('b', 60_000, b)).toBe(2)
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
  })
})
