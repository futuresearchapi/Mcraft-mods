//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerSelfcareCommand = () => {
  registerCommand('selfcare', '.selfcare op|gamemode|cspy <true|false>', 'Toggle self care modules', (raw) => {
    const [module, value] = raw.trim().split(/\s+/)
    if (!module) return printError('Usage: .selfcare op|gamemode|cspy <true|false>')
    const enabled = /^(true|on|yes|1)$/i.test(value ?? '')
    const key = { op: 'selfCareOp', gamemode: 'selfCareGameMode', cspy: 'selfCareCspy' }[module.toLowerCase()]
    if (!key) return printError(`Unknown self care module: ${module}`)
    state.settings[key] = enabled
    printChat(`The ${module.toLowerCase()} self care is now ${enabled ? 'enabled' : 'disabled'}`)
  })
}
