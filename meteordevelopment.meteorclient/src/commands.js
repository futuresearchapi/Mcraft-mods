//@ts-check
import { printChat, printError } from './output.js'
import { getCommandPrefix } from './settings.js'
import { state } from './state.js'
import { categories, getModule, activeModules, modulesIn, searchModules } from './systems/modules/modules.js'
import { openPanel, refreshPanel } from './ui.js'

// ---------------------------------------------------------------------------
// client commands
//
// MeteorClient's chat commands, as far as they still have a meaning here:
// toggle / enable / disable a module, list the modules, read and write a
// module's settings, and open the module list (Meteor's ClickGUI).
// ---------------------------------------------------------------------------

const USAGE = 'help [command] | toggle <module> | enable <module> | disable <module> | modules [category|search <text>] | settings <module> | set <module> <setting> <value> | reset <module> [setting] | gui'

export const registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run })
}

/**
 * Run one client command. Returns false when the name is not one of ours, so
 * another mod's chat wrapper can take it.
 */
export const runClientCommand = (input) => {
  const trimmed = input.trim()
  if (!trimmed) return false
  const [name, ...rest] = trimmed.split(/\s+/)
  const command = state.commands.get(name.toLowerCase())
  if (!command) return false

  try {
    const result = command.run(rest.join(' ').trim(), rest)
    if (result && typeof result.catch === 'function') result.catch(error => printError(String(error?.message ?? error)))
  } catch (error) {
    printError(String(error?.message ?? error))
  }
  return true
}

const printModules = (modules) => {
  if (!modules.length) return printChat('No modules match')
  let category = ''
  for (const module of modules) {
    if (module.category !== category) {
      category = module.category
      printChat({ text: `${category}:`, color: 'aqua' })
    }
    printChat({ text: `  ${module.name}${module.active ? ' [on]' : ''}${module.available ? '' : '  (no hook on this client)'}`, color: module.active ? 'green' : module.available ? 'gray' : 'dark_gray' })
  }
}

export const registerCommands = () => {
  registerCommand('help', USAGE, 'List Meteor Client commands', () => {
    printChat({ text: 'Meteor Client', color: 'aqua' })
    for (const [name, command] of [...state.commands].sort()) {
      printChat({ text: `  ${getCommandPrefix()}${name} - ${command.description}`, color: 'gray' })
    }
    printChat({ text: `Usage: ${getCommandPrefix()}${USAGE}`, color: 'dark_gray' })
  })

  registerCommand('toggle', 'toggle <module>', 'Toggle a module', (raw) => {
    if (!raw) return printError(`Usage: ${getCommandPrefix()}toggle <module>`)
    const module = getModule(raw)
    if (!module) return printError(`No module named "${raw}"`)
    module.toggle()
    refreshPanel()
    return true
  })

  registerCommand('enable', 'enable <module>', 'Enable a module', (raw) => {
    const module = getModule(raw)
    if (!module) return printError(`No module named "${raw}"`)
    module.enable()
    refreshPanel()
  })

  registerCommand('disable', 'disable <module>', 'Disable a module', (raw) => {
    const module = getModule(raw)
    if (!module) return printError(`No module named "${raw}"`)
    module.disable()
    refreshPanel()
  })

  registerCommand('modules', 'modules [category|search <text>]', 'List modules, grouped by category', (raw) => {
    const argument = raw.trim()
    if (!argument) {
      for (const category of categories()) {
        printChat({ text: `${category} (${modulesIn(category).length})`, color: 'aqua' })
        printChat({ text: `  ${modulesIn(category).map(module => module.name).join(', ')}`, color: 'gray' })
      }
      const active = activeModules()
      printChat({ text: `Active: ${active.length ? active.map(module => module.name).join(', ') : 'none'}`, color: 'yellow' })
      return
    }
    if (/^search\s+/i.test(argument)) return printModules(searchModules(argument.replace(/^search\s+/i, '')))
    const category = argument.toLowerCase()
    const known = categories().find(entry => entry.toLowerCase() === category)
    if (known) return printModules(modulesIn(known))
    return printModules(searchModules(argument))
  })

  registerCommand('settings', 'settings <module> [setting]', "A module's settings", (raw) => {
    const [moduleName, settingName] = raw.split(/\s+/)
    const module = getModule(moduleName)
    if (!module) return printError(`No module named "${moduleName ?? ''}"`)
    if (!module.settings.list.length) return printChat({ text: `${module.name} has no settings`, color: 'gray' })

    if (settingName) {
      const setting = module.settings.getSetting(settingName)
      if (!setting) return printError(`No setting "${settingName}" on ${module.name}`)
      printChat({ text: `${module.name}.${setting.name} = ${setting.toString().replace(/^.*= /, '')}`, color: 'gray' })
      if (setting.description) printChat({ text: setting.description, color: 'dark_gray' })
      return
    }

    printChat({ text: `${module.title} - ${module.description}`, color: 'aqua' })
    for (const setting of module.settings.list) {
      printChat({ text: `  ${setting.toString()}`, color: 'gray' })
      if (setting.description) printChat({ text: `    ${setting.description}`, color: 'dark_gray' })
    }
  })

  registerCommand('set', 'set <module> <setting> <value>', 'Change a setting', (raw) => {
    const match = /^(\S+)\s+(\S+)\s+([\s\S]+)$/.exec(raw.trim())
    if (!match) return printError(`Usage: ${getCommandPrefix()}set <module> <setting> <value>`)
    const [, moduleName, settingName, value] = match
    const module = getModule(moduleName)
    if (!module) return printError(`No module named "${moduleName}"`)
    const setting = module.settings.getSetting(settingName)
    if (!setting) return printError(`No setting "${settingName}" on ${module.name}`)
    setting.set(value)
    return import('./config.js').then(({ saveConfig }) => {
      saveConfig()
      printChat({ text: `${module.name}.${setting.name} = ${setting.toString().replace(/^.*= /, '')}`, color: 'gray' })
    })
  })

  registerCommand('reset', 'reset <module> [setting]', 'Reset a module or one of its settings', (raw) => {
    const [moduleName, settingName] = raw.split(/\s+/)
    const module = getModule(moduleName)
    if (!module) return printError(`No module named "${moduleName ?? ''}"`)
    if (settingName) {
      const setting = module.settings.getSetting(settingName)
      if (!setting) return printError(`No setting "${settingName}" on ${module.name}`)
      setting.reset()
    } else {
      module.settings.reset()
    }
    return import('./config.js').then(({ saveConfig }) => {
      saveConfig()
      printChat({ text: `Reset ${module.name}${settingName ? `.${settingName}` : ''}`, color: 'gray' })
    })
  })

  registerCommand('gui', 'gui', 'Open the module list', () => {
    if (!openPanel()) printError('This client has no page to put the panel in')
  })

  registerCommand('meteor', USAGE, 'Shortcut for help', () => {
    state.commands.get('help')?.run('', [])
  })

  // MeteorClient also answers to `.h` and `.t` for help and toggle.
  const aliases = { h: 'help', t: 'toggle', m: 'modules' }
  for (const [alias, target] of Object.entries(aliases)) {
    const command = state.commands.get(target)
    if (command) state.commands.set(alias, command)
  }
}
