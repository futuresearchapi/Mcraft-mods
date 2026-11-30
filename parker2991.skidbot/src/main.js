//@ts-check
/**
 * SkidBot for MCraft
 *
 * Browser-client port of SkiBot (https://code.chipmunk.land/Parker2991/SkiBot),
 * Parker2991's Minecraft Java client bot for kaboom.pw.
 *
 * MCraft loads `mainUnstable.js` as a single blob module, so the mod is
 * developed as many files under `src/` and bundled into `mainUnstable.js` with
 * esbuild (`npm run build`). Never edit `mainUnstable.js` by hand.
 *
 * Ported features
 *  - the console command list as chat commands with a configurable prefix
 *    (`c.` by default): echo, cloop, core, rc, reconnect, selfcare, validate,
 *    plus help, prefix and suggestions for a browser client
 *  - the command core (commands written into a 16x1x16 command block area)
 *  - self care: op, gamemode, mute, CommandSpy, username, prefix, nickname, god
 *  - command loops through the core
 *  - bot validation (chomens, nitoribot)
 *  - ChomeNS bot command suggestions and Tab completion
 *  - chat attestation (chat-attestation's Ed25519 signatures), self-contained
 *  - the chat lines SkiBot hides (command block confirmations, suggestion reply)
 *
 * Not ported (see README.md)
 *  - the proxy list, the YAML config and the console: MCraft owns the
 *    connection and the settings panel replaces SkiBot's config file
 *  - `itemRefill`: the core refills with SkiBot's `/fill` path instead
 */

import { attachToBot, detachFromBot } from './bot.js'
import { coreStop } from './commandCore.js'
import { registerCommands } from './commands/index.js'
import { clearLoops } from './loops.js'
import { getBot } from './output.js'
import { createState, setState, state } from './state.js'
import { clearTimers } from './timers.js'

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function skidbot (mod, context) {
  if (state) skidbotDeactivate()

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
    const onBotCreated = () => tryAttach()
    customEvents.on('mineflayerBotCreated', onBotCreated)
    state.lifecycleListeners.push({ customEvents, event: 'mineflayerBotCreated', handler: onBotCreated })
    const onGameLoaded = () => tryAttach()
    customEvents.on('gameLoaded', onGameLoaded)
    state.lifecycleListeners.push({ customEvents, event: 'gameLoaded', handler: onGameLoaded })
  }

  tryAttach()
  console.log('[skidbot] loaded')
}

export function skidbotDeactivate () {
  if (!state) return
  state.finished = true
  try {
    coreStop()
  } catch (error) {
    console.warn('[skidbot] core cleanup failed', error)
  }
  clearLoops()
  clearTimers()
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[skidbot] could not remove lifecycle listener', event, error)
    }
  }
  state.lifecycleListeners = []
  detachFromBot()
  state.commandQueue = []
  setState(null)
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { skidbotDeactivate as deactivate }
