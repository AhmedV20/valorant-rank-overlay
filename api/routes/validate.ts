import type { Context } from 'hono'
import { cached } from '../cache.js'
import { fetchAccount, HenrikError } from '../henrik.js'
import type { AccountInfo } from '../../src/shared/stats.js'
import { NAME_RE, TAG_RE } from '../validate-params.js'

const CACHE_TTL_MS = 60 * 60_000 // accounts rarely change

export async function validateHandler(c: Context) {
  const name = (c.req.query('name') ?? '').trim()
  const tag = (c.req.query('tag') ?? '').trim()

  if (!name || !NAME_RE.test(name)) return c.json({ error: 'BAD_REQUEST', message: 'Invalid or missing name' }, 400)
  if (!tag || !TAG_RE.test(tag)) return c.json({ error: 'BAD_REQUEST', message: 'Invalid or missing tag' }, 400)

  try {
    const account = await cached(`account:${name.toLowerCase()}:${tag.toLowerCase()}`, CACHE_TTL_MS, () =>
      fetchAccount(name, tag),
    )
    const payload: AccountInfo = {
      name: account.name,
      tag: account.tag,
      region: account.region,
      level: account.level,
      cardUrl: account.cardUrl,
    }
    c.header('Cache-Control', 'public, max-age=0, must-revalidate, s-maxage=3600')
    return c.json(payload)
  } catch (err) {
    if (err instanceof HenrikError) {
      return c.json({ error: err.code, message: err.message }, err.status)
    }
    console.error('validate handler failed', err)
    return c.json({ error: 'INTERNAL', message: 'Unexpected server error' }, 500)
  }
}
