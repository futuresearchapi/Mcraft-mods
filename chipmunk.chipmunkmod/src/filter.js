//@ts-check
import { getBot, printError, sendCommand } from './output.js'
import { getBoolSetting } from './settings.js'
import { state } from './state.js'
import { storageJson, storageSet } from './storage.js'

// ---------------------------------------------------------------------------
// filter (port of the player filter, without the punishment engine)
// ---------------------------------------------------------------------------

const FILTER_STORAGE_KEY = 'chipmunkmod:filter'

export const cleanPlayerName = (name) => String(name ?? '').replace(/\u00a7[0-9a-fk-or]/gi, '').trim().toLowerCase()
export const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) || /^[0-9a-f]{32}$/i.test(value)
export const isIpAddress = (value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(String(value ?? '').trim())

export const filterServerId = () => {
  const bot = getBot()
  return String(bot?._client?.host ?? bot?._client?.serverHost ?? globalThis.location?.hostname ?? 'default')
}

export const loadFilterStore = () => storageJson(FILTER_STORAGE_KEY, {})
export const saveFilterStore = (store) => storageSet(FILTER_STORAGE_KEY, JSON.stringify(store))

export const emptyFilter = () => ({ enabled: true, players: [], uuids: [], ips: [], regex: null, mutes: [], reasons: {} })

export const normalizeFilter = (data) => {
  const filter = data && typeof data === 'object' ? data : emptyFilter()
  if (typeof filter.enabled !== 'boolean') filter.enabled = true
  for (const key of ['players', 'uuids', 'ips', 'mutes']) if (!Array.isArray(filter[key])) filter[key] = []
  if (!filter.reasons || typeof filter.reasons !== 'object') filter.reasons = {}
  if (filter.regex !== null && typeof filter.regex !== 'string') filter.regex = null
  return filter
}

export const getFilter = () => {
  const store = loadFilterStore()
  const id = filterServerId()
  if (!store[id]) {
    store[id] = emptyFilter()
    saveFilterStore(store)
  }
  store[id] = normalizeFilter(store[id])
  return store[id]
}

/** @param {(filter: any) => void} update */
const updateFilter = (update) => {
  const store = loadFilterStore()
  const id = filterServerId()
  store[id] = normalizeFilter(store[id])
  update(store[id])
  saveFilterStore(store)
  return store[id]
}

const filterReasonFor = (player) => {
  const data = getFilter()
  const reasons = data.reasons ?? {}
  if (player?.uuid && reasons[player.uuid]) return String(reasons[player.uuid])
  const name = cleanPlayerName(player?.name ?? player?.username)
  if (name && reasons[name]) return String(reasons[name])
  return 'filtered'
}

const isFilteredPlayer = (player) => {
  const data = getFilter()
  if (data.enabled === false) return false
  const name = cleanPlayerName(player?.name ?? player?.username)
  const self = cleanPlayerName(getBot()?.username)
  if (!name || name === self) return false
  if (data.players.some(entry => cleanPlayerName(entry) === name)) return true
  if (player?.uuid && data.uuids.some(entry => String(entry) === String(player.uuid))) return true
  if (data.regex) {
    try {
      return new RegExp(data.regex, 'i').test(name)
    } catch (error) {
      return false
    }
  }
  return false
}

export const filterSweep = () => {
  if (!getBoolSetting('filterAutoKick', false)) return
  const bot = getBot()
  if (!bot?.players) return
  for (const player of Object.values(bot.players)) {
    if (!player?.username || !isFilteredPlayer(player)) continue
    if (state.filterKicked.has(player.username)) continue
    state.filterKicked.add(player.username)
    sendCommand(`kick ${player.username} ${filterReasonFor(player)}`)
    printError(`Kicked filtered player ${player.username}`)
  }
}
