//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError, sendCommand } from '../output.js'

export const registerKickCommand = () => {
  registerCommand('kick', '.kick <player|selector> [reason]', "Kick a player with the server's own /kick", (raw) => {
    const trimmed = raw.trim()
    if (!trimmed) return printError('Usage: .kick <player|selector> [reason]')
    const [target, ...reason] = trimmed.split(/\s+/)
    sendCommand(`kick ${target}${reason.length ? ` ${reason.join(' ')}` : ''}`)
    printChat(`Asked the server to kick ${target}`)
  })
}
