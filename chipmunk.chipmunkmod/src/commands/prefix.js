//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerPrefixCommand = () => {
  registerCommand('prefix', '.prefix <newPrefix>', 'Change the client command prefix', (raw) => {
    const prefix = raw.trim()
    if (!prefix) return printError('Usage: .prefix <newPrefix>')
    state.settings.commandPrefix = prefix
    printChat(`Set the command prefix to: ${prefix}`)
  })
}
