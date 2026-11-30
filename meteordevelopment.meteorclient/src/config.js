//@ts-check
import { CONFIG_KEY, CONFIG_VERSION } from './constants.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// config
//
// MeteorClient saves active modules and their settings to
// `.minecraft/meteor-client/config`; a browser mod saves them to localStorage.
// ---------------------------------------------------------------------------

export const saveConfig = () => {
  try {
    const active = []
    const settings = {}
    for (const module of state?.modules?.values() ?? []) {
      if (module.active) active.push(module.name)
      settings[module.name] = module.settings.toObject()
    }
    globalThis.localStorage?.setItem(CONFIG_KEY, JSON.stringify({ version: CONFIG_VERSION, active, settings }))
  } catch (error) {
    console.warn('[meteorclient] could not save the config', error)
  }
}

const read = () => {
  try {
    const raw = globalThis.localStorage?.getItem(CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.version !== CONFIG_VERSION) return null
    return parsed
  } catch {
    return null
  }
}

/**
 * Restore settings and the active modules. `enable` is passed in because
 * activating a module talks to the bot, which may not exist yet.
 */
export const loadConfig = (enable) => {
  const config = read()
  if (!config) return 0
  let restored = 0
  for (const module of state?.modules?.values() ?? []) {
    module.settings.load(config.settings?.[module.name])
    if (Array.isArray(config.active) && config.active.includes(module.name)) {
      enable(module)
      restored++
    }
  }
  return restored
}
