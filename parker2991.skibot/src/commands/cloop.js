//@ts-check
import { addLoop, clearLoops, removeLoop } from '../loops.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'
import { registerCommand } from './registry.js'

const USAGE = 'c.cloop add <interval ms> <command> | remove <id> | clear | list'

export const registerCloopCommand = () => {
  registerCommand('cloop', USAGE, 'Loop a command through the command core', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand ?? 'list').toLowerCase()) {
      case 'add': {
        const interval = Number.parseInt(rest.shift() ?? '', 10)
        const command = rest.join(' ')
        if (!Number.isFinite(interval) || interval <= 0 || !command) {
          return printError(`Usage: ${USAGE}`)
        }
        const clamped = Math.min(Math.max(interval, 50), 3600000)
        const id = addLoop(command.replace(/^\//, ''), clamped)
        return printChat(`added ${command} to the cloops with the interval ${clamped}`)
      }
      case 'remove': {
        const id = Number.parseInt(rest[0] ?? '', 10)
        if (!Number.isInteger(id) || id < 0 || id >= state.loops.length) {
          return printError(`Invalid cloop id: ${rest[0]}`)
        }
        removeLoop(id)
        return printChat(`removed ${id} from the cloops`)
      }
      case 'clear':
        clearLoops()
        return printChat('Cleared the cloops')
      case 'list': {
        if (!state.loops.length) return printChat('Cloops (0):')
        printChat(`Cloops (${state.loops.length}):`)
        for (const [id, loop] of state.loops.entries()) {
          printChat({ text: `${id} › ${loop.command} (${loop.interval})`, color: 'gray' })
        }
        return
      }
      default:
        return printError(`Usage: ${USAGE}`)
    }
  })
}
