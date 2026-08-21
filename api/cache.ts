/**
 * Tiny per-key TTL cache. Vercel may reuse a function instance between
 * requests, which makes this an effective first layer in front of the
 * Henrik API (the CDN's s-maxage header is the second layer).
 */

interface Entry {
  value: unknown
  expiresAt: number
}

const store = new Map<string, Entry>()

export function clearCache(): void {
  store.clear()
}

export async function cached<T>(key: string, ttlMs: number, producer: () => Promise<T>): Promise<T> {
  const now = Date.now()
  const hit = store.get(key)
  if (hit && hit.expiresAt > now) return hit.value as T

  // Drop expired entries once in a while so the map can't grow forever
  if (store.size > 200) {
    for (const [k, v] of store) if (v.expiresAt <= now) store.delete(k)
  }

  const value = await producer()
  store.set(key, { value, expiresAt: now + ttlMs })
  return value
}
