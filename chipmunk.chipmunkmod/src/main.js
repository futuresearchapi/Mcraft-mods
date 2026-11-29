//@ts-check
/**
 * ChipmunkMod for MCraft
 *
 * Browser-client port of ChipmunkMod (https://code.chipmunk.land/ChomeNS/chipmunkmod),
 * the Fabric client mod used on chipmunk.land / Kaboom servers.
 *
 * MCraft loads `mainUnstable.js` as a single blob module, so the mod is developed as many
 * files under `src/` and bundled into `mainUnstable.js` with esbuild (`npm run build`).
 * Never edit `mainUnstable.js` by hand: CI rebuilds it from `src/`.
 *
 * Ported features
 *  - client-side commands with a configurable prefix (`.` by default): help, prefix, say,
 *    cloop, autoprefix, autoskin, selfcare, customchat, rainbowname, validate
 *  - custom chat (tellraw formatting of outgoing chat, legacy `&` codes, URL linkifying)
 *  - rainbow name (team prefix + essentials nick animation)
 *  - self care (op / gamemode / CommandSpy / skin / prefix upkeep)
 *  - command loops (`.cloop`)
 *  - bot command validation (`.validate hbot|sbot|chomens|nitori|qilk|nbot|kittycorp`)
 *  - the command core (`CommandCore.java`) and everything built on it: `.core`,
 *    custom chat, rainbow name, CommandSpy and `.cloop`
 *
 * Not ported (see README.md for why)
 *  - `.username` (changing the session username requires a client reconnect)
 */

import { attachToBot, detachFromBot } from './bot.js'
import { coreStop } from './commandCore.js'
import { registerCommands } from './commands/index.js'
import { clearLoops } from './loops.js'
import { stopMusic } from './music.js'
import { getBot } from './output.js'
import { stopRainbowName } from './rainbowName.js'
import { createState, setState, state } from './state.js'
import { clearTimers } from './timers.js'

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function chipmunkmod (mod, context) {
  if (state) chipmunkmodDeactivate()

  setState(createState())
  state.mod = mod
  state.settings = context?.settings ?? {}

  registerCommands()

  const tryAttach = () => {
    if (state.finished) return
    const bot = getBot()
    if (bot) attachToBot(bot)
  }

  const customEvents = globalThis.customEvents
  if (customEvents && typeof customEvents.on === 'function') {
    const onBotCreated = () => {
      // A fresh bot object is created per connection; attachToBot detaches from the old one first.
      tryAttach()
    }
    customEvents.on('mineflayerBotCreated', onBotCreated)
    state.lifecycleListeners.push({ customEvents, event: 'mineflayerBotCreated', handler: onBotCreated })
    const onGameLoaded = () => tryAttach()
    customEvents.on('gameLoaded', onGameLoaded)
    state.lifecycleListeners.push({ customEvents, event: 'gameLoaded', handler: onGameLoaded })
  }

  tryAttach()
  console.log('[chipmunkmod] loaded')
}

export function chipmunkmodDeactivate () {
  if (!state) return
  state.finished = true
  try {
    stopRainbowName()
  } catch (error) {
    console.warn('[chipmunkmod] rainbow cleanup failed', error)
  }
  try {
    stopMusic()
  } catch (error) {
    console.warn('[chipmunkmod] music cleanup failed', error)
  }
  try {
    coreStop()
  } catch (error) {
    console.warn('[chipmunkmod] core cleanup failed', error)
  }
  clearLoops()
  clearTimers()
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[chipmunkmod] could not remove lifecycle listener', event, error)
    }
  }
  state.lifecycleListeners = []
  detachFromBot()
  state.commandQueue = []
  setState(null)
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { chipmunkmodDeactivate as deactivate }
