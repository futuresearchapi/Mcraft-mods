//@ts-check
// Making the next connection use the Tor proxy.
//
// MCraft has no mod hook for "before connecting", but it does keep the options of the
// connection it is starting on `window.lastConnectOptions`, a plain object on purpose
// (MCraft publishes it for mods and scripts):
//
//   connect(): lastConnectOptions.value = connectOptions   // first line of a connect
//              ... await ...                               // then, later in the same call:
//              connectOptions.proxy = bestProxy           // auto-select
//              net.setProxy(parse(connectOptions.proxy))  // the relay is dialled here
//
// The object assigned to `value` is the same object the proxy is read from, and it is
// read after awaits, so replacing the `value` property with an accessor lets this mod
// set `proxy` on that very object before MCraft ever looks at it. Nothing else about
// the connection is touched: no packets, no settings, no navigation.
//
// The accessor is removed again in `deactivate`, leaving MCraft's own data property.

import { setting, state } from './state.js'
import { normalizeEndpoint } from './torClient.js'

/** @type {any} */
let holder = null
/** @type {PropertyDescriptor | null} */
let descriptor = null
/** @type {any} */
let currentValue = null

/**
 * A connection is only worth redirecting when it is a real game server reached through
 * a proxy. Singleplayer, replays and direct WebSocket servers have no relay at all.
 * @param {any} options
 */
const isProxyEligible = (options) => {
  if (!options || typeof options !== 'object') return false
  if (options.singleplayer || options.peerId || options.viewerWsConnect || options.worldStateFileContents) return false
  const server = typeof options.server === 'string' ? options.server : ''
  if (!server) return false
  // A `wss://server` is joined directly: MCraft skips its proxy for those, so forcing
  // one on would break the connection instead of anonymising it.
  if (/^wss?:\/\//i.test(server)) return false
  return true
}

/** @param {any} options */
const applyTorProxy = (options) => {
  if (!setting('torEnabled', false)) return
  const endpoint = normalizeEndpoint(setting('torEndpoint', ''))
  if (!endpoint) return
  if (!isProxyEligible(options)) return
  if (options.proxy === endpoint) return
  options.proxy = endpoint
}

/** Hook MCraft's connect options. Returns false when the global is not there (yet). */
export const installConnectHook = () => {
  if (holder) return true
  const candidate = globalThis.lastConnectOptions
  if (!candidate || typeof candidate !== 'object') return false

  const existing = Object.getOwnPropertyDescriptor(candidate, 'value')
  // No descriptor, or one someone else already installed: do not fight over it.
  if (!existing || existing.get) return false

  holder = candidate
  descriptor = existing
  currentValue = existing.value ?? null

  Object.defineProperty(holder, 'value', {
    configurable: true,
    enumerable: true,
    get: () => currentValue,
    set: (next) => {
      currentValue = next
      try {
        applyTorProxy(next)
      } catch (error) {
        console.warn('[tortransport] could not point the connection at the Tor proxy', error)
      }
    },
  })
  state.hooked = true
  return true
}

/** Put MCraft's data property back exactly as it was. */
export const removeConnectHook = () => {
  if (!holder || !descriptor) return
  try {
    Object.defineProperty(holder, 'value', { ...descriptor, value: currentValue })
  } catch (error) {
    console.warn('[tortransport] could not restore lastConnectOptions', error)
  }
  holder = null
  descriptor = null
  state.hooked = false
}
