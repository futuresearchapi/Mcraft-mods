//@ts-check
import {
  CACHE_KEY,
  CACHE_VERSION,
  DEFAULT_API,
  MAX_OWNER_LOOKUPS,
  OWNERS_KEY,
  OWNER_TTL_MS,
  SESSIONSERVER_PROFILE,
} from './constants.js'
import { getBoolSetting, getNumberSetting, getStringSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// the Kaboom server list
//
// Port of KaboomServerList.java: fetch the list every minute, drop servers that
// are down or answered no ping, and sort the rest by online players, newest
// first. The Java mod caches the JSON in the game directory and resolves owner
// UUIDs through Yggdrasil; here the cache is localStorage and owner names come
// from the session server, which a browser may refuse (CORS), in which case the
// owner is left unresolved instead of failing the refresh.
//
// The join address is `raw.address` as-is, exactly like the Java mod: Kaboom's
// `port` field is the forwarding port the API pings, not part of the address you
// type, so appending it builds a link to nowhere (`norat.pw:10169` instead of
// `norat.pw`).
// ---------------------------------------------------------------------------

export const apiUrl = () => getStringSetting('serverListApi', DEFAULT_API)

export const refreshIntervalMs = () => getNumberSetting('serverListRefreshMs', 60_000, 15_000, 3_600_000)

export const resolveOwnerNames = () => getBoolSetting('resolveOwnerNames', true)

/** `sortedAndFilteredEntries`: down and pingless entries are dropped, most players first. */
export const normalizeEntry = (raw) => {
  const address = raw?.raw?.address
  const metadata = raw?.metadata
  if (!address || !metadata || metadata.down) return null

  const data = metadata.ping?.data
  if (!data) return null

  return {
    name: String(metadata.name ?? address),
    // `raw.address` only; see the note on the port above.
    address: String(address),
    online: Number(data.players?.online ?? 0),
    owner: metadata.owner ?? null,
    version: data.version?.name ?? null,
    latency: Number(metadata.ping?.last_latency ?? 0),
  }
}

const readCache = () => {
  try {
    const raw = globalThis.localStorage?.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.version !== CACHE_VERSION || !Array.isArray(parsed.entries)) return null
    return parsed
  } catch {
    return null
  }
}

const writeCache = () => {
  try {
    globalThis.localStorage?.setItem(CACHE_KEY, JSON.stringify({
      version: CACHE_VERSION,
      at: state.loadedAt,
      entries: state.entries,
    }))
  } catch (error) {
    console.warn('[kaboomserverlist] could not save the cache', error)
  }
}

const readOwners = () => {
  try {
    const raw = globalThis.localStorage?.getItem(OWNERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? Object.entries(parsed) : []
  } catch {
    return []
  }
}

const writeOwners = () => {
  try {
    const object = Object.fromEntries(state.owners)
    globalThis.localStorage?.setItem(OWNERS_KEY, JSON.stringify(object))
  } catch (error) {
    console.warn('[kaboomserverlist] could not save owner names', error)
  }
}

/** Load the last answer before the first request finishes, like the Java static block. */
export const loadCache = () => {
  for (const [uuid, entry] of readOwners()) {
    if (entry && typeof entry.name === 'string') state.owners.set(uuid, entry)
  }
  const cache = readCache()
  if (!cache) return false
  state.entries = cache.entries
  state.loadedAt = Number(cache.at ?? 0)
  return true
}

/** `YggdrasilUtil.getProfileById`, best effort: the browser may block the response. */
const resolveOwners = async (entries) => {
  if (!resolveOwnerNames()) return
  const uuidPattern = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i
  const pending = [...new Set(entries.map(entry => entry.owner).filter(Boolean))]
    .filter(uuid => uuidPattern.test(uuid))
    .filter((uuid) => {
      const cached = state.owners.get(uuid)
      return !cached || Date.now() - Number(cached.at ?? 0) > OWNER_TTL_MS
    })
    .slice(0, MAX_OWNER_LOOKUPS)

  for (const uuid of pending) {
    try {
      const response = await fetch(`${SESSIONSERVER_PROFILE}${uuid.replace(/-/g, '')}`, { cache: 'force-cache' })
      if (!response.ok) continue
      const profile = await response.json()
      if (typeof profile?.name === 'string' && profile.name) {
        state.owners.set(uuid, { name: profile.name, at: Date.now() })
        writeOwners()
      }
    } catch {
      // The session server sends no Access-Control-Allow-Origin, so the browser
      // refuses it; an unresolved owner shows as `???`, like the Java mod.
    }
  }
}

/** Fetch the list. The old entries stay when the request fails. */
export const refresh = async () => {
  if (state.refreshing) return state.refreshing

  state.refreshing = (async () => {
    try {
      const response = await fetch(apiUrl(), { cache: 'no-store' })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      const body = await response.json()
      if (!Array.isArray(body)) throw new Error('the server list answer is not a list')

      state.entries = body
        .map(normalizeEntry)
        .filter(Boolean)
        .sort((left, right) => right.online - left.online)
      state.loadedAt = Date.now()
      state.error = ''
      writeCache()
      void resolveOwners(state.entries)
      return state.entries
    } catch (error) {
      state.error = String(error?.message ?? error)
      throw error
    } finally {
      state.refreshing = null
    }
  })()

  return state.refreshing
}

export const startRefreshTimer = () => {
  stopRefreshTimer()
  state.refreshTimer = setInterval(() => {
    if (state.finished) return
    void refresh().catch(() => {})
  }, refreshIntervalMs())
}

export const stopRefreshTimer = () => {
  if (state.refreshTimer) clearInterval(state.refreshTimer)
  state.refreshTimer = null
}

/** The owner's name, or `???` until it is resolved (the Java mod's placeholder). */
export const ownerName = (uuid) => (uuid ? state.owners.get(uuid)?.name ?? '???' : null)

/** The server list as it is shown: sorted, with owner names resolved. */
export const displayEntries = () => state.entries.map((entry, index) => ({
  ...entry,
  index,
  ownerName: ownerName(entry.owner),
}))

export const searchEntries = (query) => {
  const needle = String(query ?? '').trim().toLowerCase()
  if (!needle) return displayEntries()
  return displayEntries().filter(entry =>
    entry.name.toLowerCase().includes(needle)
    || entry.address.toLowerCase().includes(needle)
    || (entry.ownerName ?? '').toLowerCase().includes(needle))
}

export const findEntry = (value) => {
  const needle = String(value ?? '').trim()
  if (!needle) return null
  const entries = displayEntries()

  if (/^\d+$/.test(needle)) return entries.find(entry => entry.index === Number(needle)) ?? null

  const lower = needle.toLowerCase()
  return entries.find(entry => entry.address.toLowerCase() === lower)
    ?? entries.find(entry => entry.name.toLowerCase() === lower)
    ?? entries.find(entry => entry.name.toLowerCase().includes(lower))
    ?? null
}

/**
 * `.ksl join <address>` also takes an address that is not in the list: a domain
 * or a raw IPv4, with or without a port (`91.99.119.210`,
 * `91.99.119.210:25565`, `norat.pw`, `https://norat.pw/`). Null when the
 * argument is not address-shaped, so names still go through `findEntry`.
 */
export const addressEntry = (value) => {
  const address = String(value ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?$/i.test(address)) return null

  const known = displayEntries().find(entry => entry.address.toLowerCase() === address.toLowerCase())
  if (known) return known

  return {
    index: -1,
    name: address,
    address,
    online: 0,
    owner: null,
    ownerName: null,
    version: null,
    latency: 0,
  }
}

/**
 * `ServerSelectionList`'s join, as far as a browser mod can do it: MCraft
 * connects from its own page, so this navigates to the same client with the
 * server prefilled (`ip`), asking it to connect straight away (`autoConnect`).
 * Without `allowAutoConnect` MCraft opens the prefilled connect screen instead.
 */
export const join = (entry) => {
  const location = globalThis.location
  if (!entry) return false
  if (!location?.assign) return false

  try {
    const target = new URL(location.href)
    target.searchParams.set('ip', entry.address)
    target.searchParams.set('name', entry.name)
    target.searchParams.set('autoConnect', '1')
    location.assign(target.toString())
    return true
  } catch (error) {
    console.warn('[kaboomserverlist] could not open the join link', error)
    return false
  }
}

export const entryLine = (entry) => {
  const owner = entry.owner ? ` (owned by ${entry.ownerName ?? '???'})` : ''
  return `${entry.index}. ${entry.name}${owner} — ${entry.online} online — ${entry.address}`
}
