//@ts-check
import { registerCommand } from './registry.js'
import { getBot, printChat, printError, sendCommand } from '../output.js'

// Random teleport, the same range and height as the reference bot's `rtp`: it needs op, and it
// drops you far enough away that the world around you is freshly generated.

const RANGE = 10000000
const HEIGHT = 100

export const registerRtpCommand = () => {
  registerCommand('rtp', '.rtp', 'Teleport yourself to a random spot far away', () => {
    const target = getBot()?.username
    if (!target) return printError('No target.')

    const x = Math.floor(Math.random() * RANGE)
    const z = Math.floor(Math.random() * RANGE)

    printChat(`Teleporting ${target} to ${x} ${HEIGHT} ${z}`)
    sendCommand(`tp ${target} ${x} ${HEIGHT} ${z}`)
  })
}
