//@ts-check
import { corePrintError, coreRun, coreStatus } from '../commandCore.js'
import { printChat, printError } from '../output.js'
import { registerCommand } from './registry.js'

export const registerCoreCommand = () => {
  registerCommand('core', 'c.core <command>', 'Run a command through the command core', (raw) => {
    const command = raw.trim()
    if (!command) {
      const status = coreStatus()
      printChat(
        `Core: ${status.enabled ? 'on' : 'off'} | usable: ${status.available ? 'yes' : 'no'}`
        + ` | kaboom: ${status.kaboom ? 'yes' : 'no'}`
        + ` | area: ${status.origin ? `${status.origin.x} ${status.origin.y} ${status.origin.z}` : 'none'}`,
      )
      corePrintError()
      return
    }
    if (!coreRun(command)) {
      return printError('The core could not run that command: it needs creative mode, op and a loaded position')
    }
  })
}
