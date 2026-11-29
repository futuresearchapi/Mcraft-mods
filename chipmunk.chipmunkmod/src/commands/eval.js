//@ts-check
import { coreClear, corePlaceArea, coreRun, coreStatus } from '../commandCore.js'
import { registerCommand } from './registry.js'
import { getBot, printChat, printError, sendCommand } from '../output.js'
import { state } from '../state.js'

export const registerEvalCommand = () => {
  registerCommand('eval', '.eval <javascript>', 'Evaluate JavaScript in this client (bot is in scope)', (raw) => {
    const code = raw.trim()
    if (!code) return printError('Usage: .eval <javascript>')
    const bot = getBot()
    const api = {
      bot,
      state,
      sendCommand,
      printChat,
      settings: state.settings,
      core: { run: coreRun, status: coreStatus, place: corePlaceArea, clear: coreClear },
    }

    let value
    try {
      // Expression first, so `.eval bot.entity.position` prints the position.
      value = new Function('api', 'bot', `return (${code})`)(api, bot)
    } catch (error) {
      if (!(error instanceof SyntaxError)) return printError(String(error?.message ?? error))
      try {
        new Function('api', 'bot', code)(api, bot)
        return printChat({ text: 'Executed.', color: 'green' })
      } catch (inner) {
        return printError(String(inner?.message ?? inner))
      }
    }

    Promise.resolve(value)
      .then(result => printChat({ text: String(result), color: 'green' }))
      .catch(error => printError(String(error?.message ?? error)))
  })
}
