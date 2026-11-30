//@ts-check
import { sendAttestedChat, stripAttestationFromMessage } from './attestation.js'
import { verifierNoteLine, verifierStart, verifierStop } from './attestationVerify.js'
import { installMessageFilter, uninstallMessageFilter } from './chatFilter.js'
import { coreInit, coreMove, coreStop } from './commandCore.js'
import { runClientCommand } from './commands/registry.js'
import { clearLoops } from './loops.js'
import { getBot } from './output.js'
import {
  selfCareCleanup,
  selfCareTick,
  trackGameMode,
  trackSelfCareMessage,
  trackUsername,
  updateDisplayName,
} from './selfCare.js'
import { handleDeclareCommands } from './serverCommands.js'
import {
  handleActionBar,
  handleSuggestionsMessage,
  installTabComplete,
  requestSuggestions,
  resetSuggestions,
  suggestionsRetryInterval,
  uninstallTabComplete,
} from './suggestions.js'
import { getBoolSetting, getCommandPrefix } from './settings.js'
import { state } from './state.js'
import { addTimer } from './timers.js'

// ---------------------------------------------------------------------------
// bot wiring
// ---------------------------------------------------------------------------

/** @param {any} bot @param {string} event @param {(...args: any[]) => any} handler */
const addBotListener = (bot, event, handler) => {
  if (typeof bot.on !== 'function') return
  bot.on(event, handler)
  state.listeners.push({ bot, event, handler })
}

/** @param {any} message */
const messageText = (message) => {
  try {
    return String(message ?? '')
  } catch {
    return ''
  }
}

/** `ChatModule` + the self care modules watch the server's own lines. */
/** @param {any} message */
const onChatMessage = (message) => {
  // Verify before stripping: the inline `$$…$$` wrapper is still there.
  verifierNoteLine(message)
  stripAttestationFromMessage(message)
  trackSelfCareMessage(messageText(message))
  handleSuggestionsMessage(message)
  trackGameMode(getBot())
}

/** @param {any} player */
const onPlayerSeen = (player) => {
  const bot = getBot()
  if (!bot || !player) return
  trackUsername(bot)
  if (player.username && player.username === bot.username) {
    updateDisplayName(player.displayName, bot.username)
  }
}

const onForcedMove = () => {
  const position = getBot()?.entity?.position
  if (position) coreMove(position)
}

const onGame = () => {
  const bot = getBot()
  trackGameMode(bot)
}

const onBotEnd = () => {
  verifierStop()
  coreStop()
  selfCareCleanup()
  clearLoops()
  state.serverCommands = null
  resetSuggestions()
}

/** `CommandManagerModule`: a chat line starting with the prefix is a client command. */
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

  // The attestation rides on the server's plugin messaging, so the chat line
  // stays the message itself and receivers find the payload by its hash.
  if (getBoolSetting('chatAttestation', false) && !message.startsWith('/')) {
    const bot = this
    void sendAttestedChat(message)
      .catch(error => console.warn('[skidbot] chat attestation failed', error))
      .finally(() => state.originalChat?.apply(bot, [message, ...args]))
    return
  }

  return state.originalChat.apply(this, [message, ...args])
}

export const detachFromBot = () => {
  for (const { bot, event, handler } of state.listeners) {
    try {
      bot.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[skidbot] could not remove listener', event, error)
    }
  }
  state.listeners = []

  for (const { client, event, handler } of state.clientListeners) {
    try {
      client.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[skidbot] could not remove client listener', event, error)
    }
  }
  state.clientListeners = []

  verifierStop()

  const bot = state.attachedBot
  if (bot) uninstallTabComplete(bot)
  if (bot) uninstallMessageFilter(bot)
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

  // Command block confirmations and the bot's suggestion reply stay out of chat.
  installMessageFilter(bot)

  addBotListener(bot, 'skidbot:message', onChatMessage)
  addBotListener(bot, 'spawn', verifierStart)
  addBotListener(bot, 'game', verifierStart)
  addBotListener(bot, 'actionBar', handleActionBar)
  addBotListener(bot, 'playerJoined', onPlayerSeen)
  addBotListener(bot, 'playerUpdated', onPlayerSeen)
  addBotListener(bot, 'forcedMove', onForcedMove)
  addBotListener(bot, 'game', onGame)
  addBotListener(bot, 'end', onBotEnd)

  const client = bot._client
  if (client && typeof client.on === 'function') {
    client.on('declare_commands', handleDeclareCommands)
    state.clientListeners.push({ client, event: 'declare_commands', handler: handleDeclareCommands })
  }

  state.serverCommands = null
  resetSuggestions()
  installTabComplete(bot)

  const coreEnabled = getBoolSetting('commandCoreEnabled', true)
  state.core.enabled = coreEnabled
  trackGameMode(bot)
  selfCareCleanup()
  if (coreEnabled) coreInit()

  addTimer(setInterval(selfCareTick, 1000))
  addTimer(setInterval(() => {
    if (!state.suggestions.received) requestSuggestions()
  }, suggestionsRetryInterval()))
  selfCareTick()
}
