//@ts-check
import { sendAttestedChat, stripAttestationFromMessage } from './attestation.js'
import { bridgeBind, bridgeReset, bridgeSendCommand, bridgeShouldIntercept, bridgeStart } from './bridge.js'
import { verifierNoteLine, verifierStart, verifierStop } from './attestationVerify.js'
import { installMessageFilter, uninstallMessageFilter } from './chatFilter.js'
import { coreInit, coreResetIfNeeded, coreStop } from './commandCore.js'
import { runClientCommand } from './commands/registry.js'
import { sendCustomChat, shouldSendCustomChat } from './customChat.js'
import { clearLoops } from './loops.js'
import { stopMusic } from './music.js'
import { getBot } from './output.js'
import { stopRainbowName } from './rainbowName.js'
import { selfCareCleanup, selfCareTick } from './selfCare.js'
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
import { getBoolSetting, getCommandPrefix, getStringSetting } from './settings.js'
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

/**
 * SelfCare.chatMessageReceived: watch the server's own confirmations so the
 * module knows what still needs re-applying.
 * @param {string} message
 */
const onChatMessage = (message) => {
  // Verify before stripping: the inline `$$…$$` wrapper is still there.
  verifierNoteLine(message)
  stripAttestationFromMessage(message)

  const text = String(message ?? '')
  if (!text) return

  const skin = getStringSetting('autoSkinUsername', 'off')
  const prefix = getStringSetting('autoPrefix', 'off')

  if (text === 'Successfully enabled CommandSpy') state.selfCare.isCommandSpyEnabled = true
  else if (text === 'Successfully disabled CommandSpy') state.selfCare.isCommandSpyEnabled = false
  else if (text === `Successfully set your skin to ${skin}'s`) state.selfCare.hasSkin = true
  else if (text === 'Successfully removed your skin' || text.startsWith('Successfully set your skin to ')) state.selfCare.hasSkin = false
  else if (text === `You now have the tag: ${prefix}` || text === 'Something went wrong while saving the prefix. Please check console.') state.selfCare.hasPrefix = true
  else if (text.startsWith('You no longer have a tag') || text.startsWith('You now have the tag: ')) state.selfCare.hasPrefix = false
  else if (/you are now a server operator|you are now op|made .* a server operator/i.test(text)) state.opKnown = true
  else if (/you are no longer a server operator|you are no longer op/i.test(text)) state.opKnown = false
}

const onBotEnd = () => {
  verifierStop()
  bridgeReset()
  stopRainbowName()
  stopMusic()
  coreStop()
  selfCareCleanup()
  clearLoops()
  state.opKnown = false
  state.serverCommands = null
}

const patchedChat = function (message, ...args) {
  if (typeof message !== 'string') return state.originalChat.apply(this, [message, ...args])

  const commandMatch = /^\/gamemode\s+(\w+)/.exec(message)
  if (commandMatch) {
    const requested = commandMatch[1].toLowerCase()
    if (['creative', 'survival', 'adventure', 'spectator'].includes(requested)) state.selfCare.targetGameMode = requested
    return state.originalChat.apply(this, [message, ...args])
  }

  const prefix = getCommandPrefix()
  if (prefix && message.startsWith(prefix)) {
    if (message.startsWith(prefix + prefix)) return state.originalChat.apply(this, [message.slice(prefix.length), ...args])
    runClientCommand(message.slice(prefix.length))
    return
  }

  // A bot that answered the handshake told us which of its prefixes it takes.
  // The line goes to it over the plugin messenger, so it never appears in chat
  // and no tellraw is needed for the answer.
  if (bridgeShouldIntercept(message)) {
    void bridgeSendCommand(message)
    return
  }

  // Attestation rides on the server's plugin messaging (extras:message), so the chat line
  // itself stays the message: commands stay readable by bots and custom chat keeps its
  // format. The payload has to be on its way first, because the receiver matches it by the
  // hash of the chat line.
  if (getBoolSetting('chatAttestation', false) && !message.startsWith('/')) {
    const bot = this
    void sendAttestedChat(message)
      .catch((error) => console.warn('[chipmunkmod] chat attestation failed', error))
      .finally(() => {
        if (shouldSendCustomChat(message)) sendCustomChat(message)
        else state.originalChat?.apply(bot, [message, ...args])
      })
    return
  }

  if (shouldSendCustomChat(message)) {
    sendCustomChat(message)
    return
  }

  return state.originalChat.apply(this, [message, ...args])
}

export const detachFromBot = () => {
  for (const { bot, event, handler } of state.listeners) {
    try {
      bot.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[chipmunkmod] could not remove listener', event, error)
    }
  }
  state.listeners = []

  for (const { client, event, handler } of state.clientListeners) {
    try {
      client.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[chipmunkmod] could not remove client listener', event, error)
    }
  }
  state.clientListeners = []

  verifierStop()
  bridgeReset()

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

  // Command-set confirmations, rainbow nickname lines and the bot's suggestion
  // reply stay out of MCraft's chat (ClientPacketListenerMixin does the same).
  installMessageFilter(bot)

  addBotListener(bot, 'chipmunkmod:message', onChatMessage)
  addBotListener(bot, 'chipmunkmod:message', handleSuggestionsMessage)
  addBotListener(bot, 'spawn', verifierStart)
  addBotListener(bot, 'game', verifierStart)
  // The bridge listens at attach time (a hello may arrive right after login)
  // and registers its channel once the client is playing.
  bridgeBind(bot._client)
  addBotListener(bot, 'spawn', bridgeStart)
  addBotListener(bot, 'game', bridgeStart)
  addTimer(setInterval(() => {
    if (!state.bridge.registered) bridgeStart()
  }, 5000))
  addBotListener(bot, 'actionBar', handleActionBar)
  addBotListener(bot, 'end', onBotEnd)
  // LocalPlayerMixin: every client tick, move the core if it fell out of range.
  addBotListener(bot, 'physicsTick', coreResetIfNeeded)

  const client = bot._client
  if (client && typeof client.on === 'function') {
    client.on('declare_commands', handleDeclareCommands)
    state.clientListeners.push({ client, event: 'declare_commands', handler: handleDeclareCommands })
  }

  state.serverCommands = null
  resetSuggestions()
  installTabComplete(bot)
  state.core.enabled = getBoolSetting('commandCore', true)

  // ClientPacketListenerMixin: initialise the core on join and start self care.
  coreInit()
  selfCareCleanup()
  addTimer(setInterval(selfCareTick, 1000))
  // ChomeNSBotCommandSuggestions.forceRequest: retry until the bot answers.
  addTimer(setInterval(() => {
    if (!state.suggestions.received) requestSuggestions()
  }, suggestionsRetryInterval()))
  selfCareTick()
}
