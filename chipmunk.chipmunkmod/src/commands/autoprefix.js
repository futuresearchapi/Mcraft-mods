//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerAutoprefixCommand = () => {
  registerCommand('autoprefix', '.autoprefix <prefix|off>', 'Keep a server prefix tag on your name', (raw) => {
    const prefix = raw.trim()
    if (!prefix) return printError('Usage: .autoprefix <prefix|off>')
    state.settings.autoPrefix = prefix
    if (prefix.toLowerCase() === 'off') return printChat('Successfully disabled auto prefix')
    state.selfCare.hasPrefix = false
    printChat(`Set your prefix to: ${prefix}`)
  })
}
