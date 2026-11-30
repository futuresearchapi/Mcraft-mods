//@ts-check
import { coreMove } from '../commandCore.js'
import { getBot, printChat, printError } from '../output.js'
import { registerCommand } from './registry.js'

export const registerRcCommand = () => {
  registerCommand('rc', 'c.rc', 'Refill the command core area', () => {
    const position = getBot()?.entity?.position
    if (!position) return printError('The core needs a loaded world position')
    if (!coreMove(position)) return printError('The core could not refill: /fill needs creative mode and op')
    printChat('Successfully refilled core')
  })
}
