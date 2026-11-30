//@ts-check

import { CACHE_VERSION } from './constants.js'

// ---------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------

/** @type {any} */
export let state = null

/** @param {any} value */
export const setState = (value) => {
  state = value
}

export const createState = () => ({
  mod: null,
  settings: {},
  /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => void }>} */
  commands: new Map(),
  /** @type {Array<{ name: string, address: string, online: number, owner: string | null, version: string | null }>} */
  entries: [],
  /** When the entries list was last fetched. */
  loadedAt: 0,
  /** The last fetch error, shown by `.ksl status`. */
  error: '',
  /** @type {Promise<any> | null} */
  refreshing: null,
  /** owner uuid -> { name, at } */
  owners: new Map(),
  /** @type {any} */
  refreshTimer: null,
  /** @type {any} */
  panel: null,
  attachedBot: null,
  originalChat: null,
  /** @type {Array<{ bot: any, event: string, handler: (...args: any[]) => any }>} */
  listeners: [],
  /** @type {Array<{ customEvents: any, event: string, handler: (...args: any[]) => any }>} */
  lifecycleListeners: [],
  finished: false,
  cacheVersion: CACHE_VERSION,
})
