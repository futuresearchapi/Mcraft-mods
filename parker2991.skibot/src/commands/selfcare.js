//@ts-check
import { printChat, printError } from '../output.js'
import { selfCareModules, setSelfCare } from '../selfCare.js'
import { registerCommand } from './registry.js'

export const registerSelfcareCommand = () => {
  registerCommand(
    'selfcare',
    'c.selfcare <op|gamemode|cspy|mute|god|nickname|prefix|username> [true|false]',
    'Toggle a self care module',
    (raw) => {
      const [module, value] = raw.trim().split(/\s+/)
      if (!module) return printError(`Self care modules: ${selfCareModules.join(', ')}`)

      const key = module.toLowerCase()
      const explicit = value === undefined ? null : /^(true|on|yes|1)$/i.test(value)
      const next = setSelfCare(key, explicit)
      if (next === null) return printError(`Unknown self care module: ${module}`)
      printChat(`The ${key} self care is now ${next ? 'enabled' : 'disabled'}`)
    },
  )
}
