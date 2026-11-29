//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerAutoskinCommand = () => {
  registerCommand('autoskin', '.autoskin <username|off>', 'Keep a skin applied through /skin', (raw) => {
    const username = raw.trim()
    if (!username) return printError('Usage: .autoskin <username|off>')
    state.settings.autoSkinUsername = username
    if (username.toLowerCase() === 'off') return printChat('Successfully disabled auto skin')
    state.selfCare.hasSkin = false
    printChat(`Set your auto skin username to: ${username}`)
  })
}
