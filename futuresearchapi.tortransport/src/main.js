//@ts-check
/**
 * Tor Transport for MCraft
 *
 * Sends server connections through a Tor egress proxy, controlled from a panel on the
 * multiplayer screen: Tor on (green) / off (red), Change IP (a new circuit, connecting
 * the session first if it is not up yet), and the exit location.
 *
 * Where the Tor hop actually is: a page cannot dial a SOCKS proxy, so the Tor hop lives
 * on the relay MCraft already connects through. This mod points the connection at a
 * relay that dials the game server through Tor (see README, "Tor Transport"), and asks
 * that relay's `/tor/*` routes for the session state, a new circuit and the exit node.
 * With no relay configured the panel says so instead of pretending to be on Tor.
 *
 * What it changes in MCraft: only `proxy` in the connect options, and only while Tor is
 * on. Both effects are undone in deactivate().
 */

import { installConnectHook, removeConnectHook } from './connectHook.js'
import { registerOverlay, unregisterOverlay } from './overlay.js'
import { setState, state } from './state.js'
import { refreshStatus } from './torClient.js'

/**
 * Re-render the overlay when the settings panel (not the overlay) changes a setting.
 * MCraft's settings proxy is valtio, so this needs nothing but a subscription.
 */
const bindSettings = () => {
  const valtio = globalThis.mcraft?.valtio
  const settings = state.settings
  if (!valtio?.subscribe || !settings) return
  const unsubscribe = valtio.subscribe(settings, () => {
    setState({ settingsVersion: state.settingsVersion + 1 })
    void refreshStatus({ silent: true })
  })
  state.lifecycle.push(unsubscribe)
}

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function torTransport (mod, context) {
  if (state.active) torTransportDeactivate()

  state.active = true
  state.mod = mod
  state.settings = context?.settings ?? {}

  const hooked = installConnectHook()
  if (!hooked) console.warn('[tortransport] MCraft connect options not found, Tor cannot be applied yet')

  const registered = registerOverlay()
  if (!registered) console.warn('[tortransport] no React UI API on this MCraft build, skipping the overlay')

  bindSettings()
  void refreshStatus({ silent: true }).catch(() => {})
  console.log('[tortransport] loaded')
}

export function torTransportDeactivate () {
  if (!state.active) return
  for (const cleanup of state.lifecycle) {
    try {
      cleanup()
    } catch (error) {
      console.warn('[tortransport] cleanup failed', error)
    }
  }
  state.lifecycle = []
  unregisterOverlay()
  removeConnectHook()
  setState({
    active: false,
    settings: null,
    phase: 'off',
    endpoint: '',
    exitIp: '',
    country: '',
    countryCode: '',
    error: '',
    busy: false,
    checkedAt: 0,
  })
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { torTransportDeactivate as deactivate }
