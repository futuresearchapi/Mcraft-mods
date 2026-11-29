//@ts-check
import { registerCommand } from './registry.js'
import { addLoop, clearLoops, removeLoop } from '../loops.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerCloopCommand = () => {
  registerCommand('cloop', '.cloop add <interval> <command> | remove <id> | clear | list', 'Loop a server command', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand ?? 'list').toLowerCase()) {
      case 'add': {
        const interval = Number.parseInt(rest.shift() ?? '', 10)
        const command = rest.join(' ')
        if (!Number.isFinite(interval) || interval <= 0 || !command) {
          return printError('Usage: .cloop add <interval in ms> <command>')
        }
        const clamped = Math.min(Math.max(interval, 50), 3600000)
        const id = addLoop(command.replace(/^\//, ''), clamped)
        return printChat(`Successfully created a loop for command '${command}' with id ${id}`)
      }
      case 'remove': {
        const id = Number.parseInt(rest[0] ?? '', 10)
        if (!Number.isInteger(id) || id < 0 || id >= state.loops.length) return printError(`Invalid cloop id: ${rest[0]}`)
        removeLoop(id)
        return printChat(`Successfully removed loop with id ${id}`)
      }
      case 'clear':
        clearLoops()
        return printChat('Successfully cleared all command loops')
      case 'list': {
        if (!state.loops.length) return printChat('No command loops are currently running')
        for (const [id, loop] of state.loops.entries()) {
          printChat({ text: `${id}: ${loop.command} (${loop.interval})`, color: 'gray' })
        }
        return
      }
      default:
        return printError('Usage: .cloop add <interval> <command> | remove <id> | clear | list')
    }
  })
}
