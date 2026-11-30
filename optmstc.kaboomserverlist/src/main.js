//@ts-check
/**
 * Kaboom Server List for MCraft
 *
 * Browser-client port of
 * https://code.chipmunk.land/opt/kaboom-server-list-mod: it fetches Kaboom's
 * public server list, drops servers that are down or answered no ping, sorts the
 * rest by online players, resolves owners to names, and lets you join one.
 *
 * MCraft has no multiplayer-screen hook for a mod (its server list is its own
 * React screen), so instead of adding rows to it the port adds `.ksl` and a
 * panel over the client (`.ksl ui`): the same list, same order, one click to
 * join. MCraft connects from its own page, so joining navigates the client to
 * the same URL with `ip` (and `autoConnect`) set - with `allowAutoConnect` off
 * MCraft opens its prefilled connect screen instead of connecting immediately.
 *
 * Not ported: the address-check bypass (the browser client talks to servers
 * through its proxy, which has no such check), the Yggdrasil resolver (the
 * session server sends no CORS headers, so owners show as `???` unless the
 * browser allows it), and the file cache (localStorage instead).
 */

import { attachToBot, detachFromBot } from './bot.js'
import { registerCommands } from './commands.js'
import { getBot } from './output.js'
import { loadCache, refresh, startRefreshTimer, stopRefreshTimer } from './serverList.js'
import { createState, setState, state } from './state.js'
import { closePanel } from './ui.js'

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function kaboomServerList (mod, context) {
  if (state) kaboomServerListDeactivate()

  setState(createState())
  state.mod = mod
  state.settings = context?.settings ?? {}

  registerCommands()
  loadCache()

  // The list is useful before a connection exists, so it is fetched right away.
  void refresh().catch(() => {})
  startRefreshTimer()

  const tryAttach = () => {
    if (state.finished) return
    const bot = getBot()
    if (bot) attachToBot(bot)
  }

  const customEvents = globalThis.customEvents
  if (customEvents && typeof customEvents.on === 'function') {
    const onBotCreated = () => tryAttach()
    customEvents.on('mineflayerBotCreated', onBotCreated)
    state.lifecycleListeners.push({ customEvents, event: 'mineflayerBotCreated', handler: onBotCreated })
    const onGameLoaded = () => tryAttach()
    customEvents.on('gameLoaded', onGameLoaded)
    state.lifecycleListeners.push({ customEvents, event: 'gameLoaded', handler: onGameLoaded })
  }

  tryAttach()
  console.log('[kaboomserverlist] loaded')
}

export function kaboomServerListDeactivate () {
  if (!state) return
  state.finished = true
  stopRefreshTimer()
  closePanel()
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[kaboomserverlist] could not remove lifecycle listener', event, error)
    }
  }
  state.lifecycleListeners = []
  detachFromBot()
  setState(null)
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { kaboomServerListDeactivate as deactivate }
