//@ts-check
import { getCommandPrefix } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// chat wiring
// ---------------------------------------------------------------------------

const patchedChat = function (message, ...args) {
  if (typeof message !== 'string' || !state.originalChat) {
    return state.originalChat?.apply(this, [message, ...args])
  }

  const prefix = getCommandPrefix()
  if (prefix && message.startsWith(prefix)) {
    if (message.startsWith(prefix + prefix)) {
      return state.originalChat.apply(this, [message.slice(prefix.length), ...args])
    }
    // Only swallow the line when it is one of ours: another mod's command keeps
    // going down the chain.
    const handled = runClientCommand(message.slice(prefix.length))
    if (handled) return
  }

  return state.originalChat.apply(this, [message, ...args])
}

// Imported lazily to keep the command table out of this module's top level.
let runCommand = () => false
export const setCommandRunner = (runner) => {
  runCommand = runner
}
const runClientCommand = (input) => runCommand(input)

export const detachFromBot = () => {
  for (const { bot, event, handler } of state.listeners) {
    try {
      bot.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[meteorclient] could not remove listener', event, error)
    }
  }
  state.listeners = []

  const bot = state.attachedBot
  if (bot && state.originalChat && bot.chat === patchedChat) bot.chat = state.originalChat
  state.attachedBot = null
  state.originalChat = null
}

/** @param {any} bot */
export const attachToBot = (bot) => {
  if (!bot || typeof bot.chat !== 'function') return
  if (state.attachedBot === bot) return

  detachFromBot()
  state.attachedBot = bot
  state.originalChat = bot.chat
  bot.chat = patchedChat
}

