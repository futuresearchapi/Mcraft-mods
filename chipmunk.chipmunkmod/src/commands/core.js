//@ts-check
import { coreCanUse, coreClear, corePlaceArea, coreRun, coreStatus } from '../commandCore.js'
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerCoreCommand = () => {
  registerCommand('core', '.core <on|off|status|run <command>|clear>', 'Run commands longer than chat allows through command blocks', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    const argument = rest.join(' ').trim()

    switch ((subcommand || 'status').toLowerCase()) {
      case 'on': {
        if (!coreCanUse()) return printError('The core needs creative mode (and op for command blocks)')
        state.core.enabled = true
        if (!state.core.ready) {
          void corePlaceArea().catch(error => printError(`Core: ${error?.message ?? error}`))
        }
        return printChat({ text: 'Core on: command blocks are placed when they are first needed.', color: 'green' })
      }
      case 'off':
        coreClear()
        state.core.enabled = false
        return printChat('Core off')
      case 'clear':
        coreClear()
        return printChat('Core cleared')
      case 'run': {
        if (!argument) return printError('Usage: .core run <command>')
        if (!state.core.enabled) return printError('The core is off: run .core on first')
        if (!coreRun(argument)) return printError('The core could not run that command')
        return printChat({ text: `Queued for the core (${state.core.queue.length} waiting)`, color: 'gray' })
      }
      case 'status': {
        const status = coreStatus()
        printChat(`Core: ${status.enabled ? 'on' : 'off'} | ready: ${status.ready ? 'yes' : 'no'} | blocks: ${status.blocks} | queued: ${status.queued}`)
        printChat({ text: `Creative: ${status.available ? 'yes' : 'no'} | placed by: ${status.placed ? 'creative slot' : status.ready ? 'chat /fill' : 'nothing yet'} | origin: ${status.origin ? `${status.origin.x} ${status.origin.y} ${status.origin.z}` : 'none'}`, color: 'gray' })
        return
      }
      default:
        return printError('Usage: .core <on|off|status|run <command>|clear>')
    }
  })
}
