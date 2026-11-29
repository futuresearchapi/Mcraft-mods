//@ts-check
import { coreReloadFromConfig } from '../commandCore.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'
import { registerCommand } from './registry.js'

/**
 * ReloadConfigCommand: re-read the core's area and the custom chat settings.
 * MCraft settings arrive with the mod, so a reload asks the host for them again
 * when it can and otherwise just re-applies what is already in state.
 */
export const registerReloadConfigCommand = () => {
  registerCommand('reloadconfig', '.reloadconfig', 'Reload the core area and the custom chat settings', () => {
    try {
      const settings = state.mod?.settings ?? state.mod?.getSettings?.()
      if (settings && typeof settings === 'object') state.settings = settings
      coreReloadFromConfig()
      state.customChat.tellrawBlocked = false
      state.customChat.warned = false
      printChat('Successfully reloaded the config')
    } catch (error) {
      printError('Could not load config, check the console for the stacktrace')
      console.error('[chipmunkmod] could not reload the config', error)
    }
  })
}
