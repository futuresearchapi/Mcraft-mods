//@ts-check
// Making the next connection direct.
//
// MCraft has no "before connecting" hook, but it publishes the options of the
// connection it is starting on `window.lastConnectOptions`, a plain object on purpose:
//
//   connect(): lastConnectOptions.value = connectOptions   // first line of a connect
//              ... await ...
//              parseServerAddress(connectOptions.server)   // read later
//              connectOptions.proxy = bestProxy            // only when not a ws:// server
//              net.setProxy(...)
//
// The object assigned to `value` is the one read from afterwards, and it is read after
// awaits, so replacing the `value` property with an accessor lets this mod rewrite
// `server` on that very object first. Nothing else is touched: the mod does not set a
// proxy, does not change packets and does not touch singleplayer or replays.

import { directUrlFor } from './transport.js'
import { setState } from './state.js'
import { setting } from './state.js'

/** @type {any} */
let holder = null
/** @type {PropertyDescriptor | null} */
let descriptor = null
/** @type {any} */
let currentValue = null

/**
 * Only a real game server is worth rerouting: singleplayer, replays, peer connections
 * and already-direct `ws(s)://` addresses are left exactly as MCraft made them.
 * @param {any} options
 */
const isEligible = (options) => {
  if (!options || typeof options !== 'object') return false
  if (options.singleplayer || options.peerId || options.viewerWsConnect || options.worldStateFileContents) return false
  const server = typeof options.server === 'string' ? options.server : ''
  if (!server) return false
  if (/^wss?:\/\//i.test(server)) return false
  return true
}

/** `host`, `host:port` or `host:25565:1.20` → the address to dial. */
const splitAddress = (/** @type {string} */ address) => {
  const parts = address.split(':')
  const withVersion = parts.length > 2 && /^\d+\.\d+/.test(parts[parts.length - 1])
  if (withVersion) parts.pop()
  const port = parts.length > 1 ? Number(parts.pop()) : 25_565
  return {
    host: parts.join(':'),
    port: Number.isInteger(port) && port > 0 ? port : 25_565,
  }
}

/** @param {any} options */
const reroute = (options) => {
  if (!setting('directEnabled', true)) return
  if (!isEligible(options)) return
  const { host, port } = splitAddress(options.server)
  if (!host) return
  const direct = directUrlFor(host, port)
  if (options.server === direct) return
  options.server = direct
  // The address history should keep the server you meant, not this mod's URL.
  options.saveServerToHistory = false
  setState({ lastTarget: `${host}:${port}` })
}

/** Hook MCraft's connect options. False when the global is not there. */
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
        reroute(next)
      } catch (error) {
        console.warn('[directconnect] could not make this connection direct', error)
      }
    },
  })
  return true
}

/** Put MCraft's data property back exactly as it was. */
export const removeConnectHook = () => {
  if (!holder || !descriptor) return
  try {
    Object.defineProperty(holder, 'value', { ...descriptor, value: currentValue })
  } catch (error) {
    console.warn('[directconnect] could not restore lastConnectOptions', error)
  }
  holder = null
  descriptor = null
}
