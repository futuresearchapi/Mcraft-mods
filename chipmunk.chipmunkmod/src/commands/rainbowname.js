//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { startRainbowName, stopRainbowName } from '../rainbowName.js'
import { state } from '../state.js'

export const registerRainbownameCommand = () => {
  registerCommand('rainbowname', '.rainbowname enabled <true|false> | setName <name>', 'Animate your name colors', (raw) => {
    const [option, ...rest] = raw.trim().split(/\s+/)
    switch ((option ?? '').toLowerCase()) {
      case 'enabled': {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
        if (enabled) {
          startRainbowName()
          return printChat('Rainbow name is now enabled')
        }
        stopRainbowName()
        return printChat('Rainbow name is now disabled')
      }
      case 'setname': {
        const name = rest.join(' ')
        if (!name) return printError('Usage: .rainbowname setName <name>')
        state.rainbow.displayName = name
        return printChat(`Set the display name to: ${name}`)
      }
      default:
        return printError('Usage: .rainbowname enabled <true|false> | setName <name>')
    }
  })
}
