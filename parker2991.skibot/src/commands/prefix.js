//@ts-check
import { printChat, printError } from '../output.js'
import { state } from '../state.js'
import { registerCommand } from './registry.js'

export const registerPrefixCommand = () => {
  registerCommand('prefix', 'c.prefix <newPrefix>', 'Change the client command prefix', (raw) => {
    const prefix = raw.trim()
    if (!prefix) return printError('Usage: c.prefix <newPrefix>')
    state.settings.commandPrefix = prefix
    printChat(`Set the command prefix to: ${prefix}`)
  })
}
