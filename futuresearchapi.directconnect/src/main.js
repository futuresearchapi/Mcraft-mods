//@ts-check
/**
 * Direct Connect for MCraft
 *
 * Connects the client to a Minecraft server through a real TCP socket instead of
 * MCraft's HTTP proxy, from the multiplayer screen, with nothing to configure.
 *
 * How it can work in a page at all: a browser has no TCP API, so the socket is
 * `puter.net.Socket` (https://docs.puter.com/Networking/Socket), a raw TCP socket that
 * Puter's relay opens for the page. That is the only part that is not the browser's
 * own networking — there is no proxy of ours involved, and it dials any host and port.
 *
 * How it gets into MCraft: a `ws://`/`wss://` server in MCraft is connected by wrapping
 * a WebSocket in a stream (`mineflayer/websocket-core.ts`). The mod rewrites the
 * connection's `server` to a direct URL of its own and patches `WebSocket` so that
 * exactly those URLs return a Puter socket with the same events. Everything else about
 * the connection, and every other WebSocket on the page, is untouched.
 *
 * `deactivate` restores both globals.
 */

import { installConnectHook, removeConnectHook } from './connectHook.js'
import { registerOverlay, unregisterOverlay } from './overlay.js'
import { warmUp } from './puter.js'
import { setState, state } from './state.js'
import { installWebSocketPatch, removeWebSocketPatch } from './transport.js'

/** Re-render the overlay when the settings panel (not the overlay) changes a setting. */
const bindSettings = () => {
  const valtio = globalThis.mcraft?.valtio
  const settings = state.settings
  if (!valtio?.subscribe || !settings) return
  const unsubscribe = valtio.subscribe(settings, () => {
    setState({ settingsVersion: state.settingsVersion + 1 })
  })
  state.lifecycle.push(unsubscribe)
}

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function directConnect (mod, context) {
  if (state.active) directConnectDeactivate()

  state.active = true
  state.mod = mod
  state.settings = context?.settings ?? {}

  const patched = installWebSocketPatch()
  if (!patched) console.warn('[directconnect] no WebSocket in this environment, direct connections are unavailable')

  const hooked = installConnectHook()
  if (!hooked) console.warn('[directconnect] MCraft connect options not found, connections cannot be rerouted yet')

  const registered = registerOverlay()
  if (!registered) console.warn('[directconnect] no React UI API on this MCraft build, skipping the overlay')

  bindSettings()
  warmUp()
  console.log('[directconnect] loaded')
}

export function directConnectDeactivate () {
  if (!state.active) return
  for (const cleanup of state.lifecycle) {
    try {
      cleanup()
    } catch (error) {
      console.warn('[directconnect] cleanup failed', error)
    }
  }
  state.lifecycle = []
  unregisterOverlay()
  removeConnectHook()
  removeWebSocketPatch()
  setState({
    active: false,
    settings: null,
    puter: 'idle',
    lastTarget: '',
    error: '',
  })
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { directConnectDeactivate as deactivate }
