//@ts-check
import {
  coreCanUse,
  coreClear,
  coreInit,
  coreMove,
  corePlaceArea,
  corePrintLastOutput,
  coreRefill,
  coreRun,
  coreRunTracked,
  coreStatus,
} from '../commandCore.js'
import { getBot, printChat, printError } from '../output.js'
import { state } from '../state.js'
import { registerCommand } from './registry.js'

const USAGE = '.core run|runTracked <command> | refill | move | runFillCommand <true|false> | status | on | off | clear'

export const registerCoreCommand = () => {
  registerCommand(
    'core',
    USAGE,
    'Run commands longer than chat allows through command blocks',
    (raw) => {
      const [subcommand, ...rest] = raw.trim().split(/\s+/)
      const argument = rest.join(' ').trim()

      switch ((subcommand || 'status').toLowerCase()) {
        // CoreCommand.run
        case 'run': {
          if (!argument) return printError('Usage: .core run <command>')
          if (!state.core.enabled) return printError('The core is off: run .core on first')
          if (!coreRun(argument)) return printError('The core could not run that command (needs creative + op)')
          return
        }

        // CoreCommand.runTracked: print the command block's LastOutput
        case 'runtracked': {
          if (!argument) return printError('Usage: .core runTracked <command>')
          if (!state.core.enabled) return printError('The core is off: run .core on first')
          void coreRunTracked(argument).then(corePrintLastOutput)
          return
        }

        // CoreCommand.refill
        case 'refill':
          void coreRefill()
          return

        // CoreCommand.move
        case 'move': {
          const position = getBot()?.entity?.position
          if (!position) return printError('The core needs a loaded world position')
          coreMove(position)
          return
        }

        // CoreCommand.runFillCommand
        case 'runfillcommand': {
          const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
          state.core.runFillCommand = enabled
          return printChat(`Running fill commands is now ${enabled ? 'enabled' : 'disabled'}`)
        }

        // MCraft extras for this port
        case 'on': {
          if (!coreCanUse()) return printError('The core needs creative mode (and op for command blocks)')
          state.core.enabled = true
          coreInit()
          return printChat('Core on')
        }
        case 'off':
          coreClear()
          state.core.enabled = false
          return printChat('Core off')
        case 'clear':
          coreClear()
          return printChat('Core cleared')
        case 'status': {
          const status = coreStatus()
          printChat(
            `Core: ${status.enabled ? 'on' : 'off'} | ready: ${status.ready ? 'yes' : 'no'} | blocks: ${status.blocks}`
            + ` | queued: ${status.queued} | kaboom: ${status.kaboom ? 'yes' : 'no'}`,
          )
          printChat({
            text: `Creative: ${status.available ? 'yes' : 'no'} | fill commands: ${status.runFillCommand ? 'on' : 'off'}`
              + ` | area filled: ${status.areaFilled ? 'yes' : 'no'}`
              + ` | origin: ${status.origin ? `${status.origin.x} ${status.origin.y} ${status.origin.z}` : 'none'}`,
            color: 'gray',
          })
          if (status.lastError) printError(`Core: ${status.lastError}`)
          return
        }
        case 'place':
          void corePlaceArea().catch(error => printError(`Core: ${error?.message ?? error}`))
          return
        default:
          return printError(`Usage: ${USAGE}`)
      }
    },
  )
}
