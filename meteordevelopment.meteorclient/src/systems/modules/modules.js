//@ts-check
import { state } from '../../state.js'
import { CATALOG } from './catalog.js'
import { Module } from './module.js'

// ---------------------------------------------------------------------------
// Modules
//
// Port of meteordevelopment.meteorclient.systems.modules.Modules: the registry
// of every module Meteor ships, by category, looked up by name or alias.
// ---------------------------------------------------------------------------

export const CATEGORY_ORDER = ['Combat', 'Player', 'Movement', 'Render', 'World', 'Misc']

export const initModules = () => {
  state.modules = new Map()
  for (const definition of CATALOG) {
    const module = new Module(definition)
    state.modules.set(module.name, module)
  }
  return state.modules
}

export const allModules = () => [...(state?.modules?.values() ?? [])]

export const modulesIn = (category) => allModules().filter(module =>
  module.category.toLowerCase() === String(category ?? '').toLowerCase())

export const categories = () => CATEGORY_ORDER.filter(category => modulesIn(category).length > 0)

/** Meteor's `Modules.get().get(name)`, aliases included. */
export const getModule = (value) => {
  const needle = String(value ?? '').trim().toLowerCase()
  if (!needle) return null
  const modules = allModules()
  return modules.find(module => module.name === needle)
    ?? modules.find(module => module.aliases.some(alias => alias.toLowerCase() === needle))
    ?? modules.find(module => module.name.replace(/-/g, ' ') === needle)
    ?? null
}

export const searchModules = (text) => {
  const needle = String(text ?? '').trim().toLowerCase()
  if (!needle) return []
  return allModules().filter(module =>
    module.name.includes(needle)
    || module.title.toLowerCase().includes(needle)
    || module.description.toLowerCase().includes(needle))
}

export const activeModules = () => allModules().filter(module => module.active)

export const tickModules = () => {
  for (const module of allModules()) {
    if (module.active) module.tick()
  }
}

/** Meteor's `Modules#onGameLeft`-like reset: stop everything that talks to the bot. */
export const disableAll = () => {
  for (const module of allModules()) {
    if (module.active) module.disable()
  }
}
