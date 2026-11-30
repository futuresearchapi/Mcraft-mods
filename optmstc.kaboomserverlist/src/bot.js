//@ts-check
import { runClientCommand } from './commands.js'
import { getCommandPrefix } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// chat wiring
//
// The list works without a connection (it is a server list, after all), so the
// bot is only wrapped to catch `.ksl` typed in chat.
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
    runClientCommand(message.slice(prefix.length))
    return
  }

  return state.originalChat.apply(this, [message, ...args])
}

export const detachFromBot = () => {
  for (const { bot, event, handler } of state.listeners) {
    try {
      bot.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[kaboomserverlist] could not remove listener', event, error)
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
