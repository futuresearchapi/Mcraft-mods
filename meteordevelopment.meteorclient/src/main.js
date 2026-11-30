//@ts-check
/**
 * Meteor Client for MCraft
 *
 * Browser-client port of https://github.com/MeteorDevelopment/meteor-client:
 * the same categories, the same 169 modules, each with the name, description,
 * aliases and settings its Java source declares, plus Meteor's commands
 * (`toggle`, `modules`, `settings`, `set`, `reset`, `gui`) and its module list.
 *
 * MCraft runs the game through a mineflayer-style bot, not a Fabric client, so a
 * module can only use what that bot exposes. Modules with a ported behaviour
 * (sprint, kill-aura, auto-eat, auto-shear, ...) work; every other module is
 * still registered and keeps its settings, but reports that this client has no
 * hook for it - see behaviour.js for the event and mixin surface Meteor has and
 * this client does not.
 */

import { attachToBot, detachFromBot, setCommandRunner } from './bot.js'
import { registerCommands, runClientCommand } from './commands.js'
import { loadConfig, saveConfig } from './config.js'
import { TICK_MS } from './constants.js'
import { getBot } from './output.js'
import { createState, setState, state } from './state.js'
import { initModules, tickModules } from './systems/modules/modules.js'
import { closePanel } from './ui.js'

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function meteorClient (mod, context) {
  if (state) meteorClientDeactivate()

  setState(createState())
  state.mod = mod
  state.settings = context?.settings ?? {}

  initModules()
  setCommandRunner(runClientCommand)
  registerCommands()

  // Restore what was on last time, exactly like Meteor loads its config.
  loadConfig(module => module.enable())

  const tryAttach = () => {
    if (state.finished) return
    const bot = getBot()
    if (bot) attachToBot(bot)
  }

  const customEvents = globalThis.customEvents
  if (customEvents && typeof customEvents.on === 'function') {
    for (const event of ['mineflayerBotCreated', 'gameLoaded']) {
      const handler = () => tryAttach()
      customEvents.on(event, handler)
      state.lifecycleListeners.push({ customEvents, event, handler })
    }
  }

  tryAttach()

  // MeteorClient ticks its modules on every client tick; so does this.
  state.tickTimer = setInterval(() => {
    if (state.finished) return
    tryAttach()
    tickModules()
  }, TICK_MS)

  console.log(`[meteorclient] loaded ${state.modules.size} modules`)
}

export function meteorClientDeactivate () {
  if (!state) return
  state.finished = true
  if (state.tickTimer) clearInterval(state.tickTimer)
  state.tickTimer = null
  saveConfig()
  closePanel()
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[meteorclient] could not remove lifecycle listener', event, error)
    }
  }
  state.lifecycleListeners = []
  detachFromBot()
  setState(null)
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { meteorClientDeactivate as deactivate }
