//@ts-check
import { getBot, printChat, printError } from '../output.js'
import { registerCommand } from './registry.js'

export const registerReconnectCommand = () => {
  registerCommand('reconnect', 'c.reconnect', 'Disconnect; MCraft reconnects with its own setting', () => {
    const bot = getBot()
    if (!bot || typeof bot.quit !== 'function') return printError('This client cannot reconnect the bot')
    printChat('Reconnecting')
    bot.quit('Reconnect Command')
  })
}
