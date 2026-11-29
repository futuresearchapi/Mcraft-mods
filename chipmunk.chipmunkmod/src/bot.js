//@ts-check
import { sendAttestedChat, stripAttestationFromMessage } from './attestation.js'
import { coreReset, coreStop } from './commandCore.js'
import { runClientCommand } from './commands/registry.js'
import { PERMISSION_ERROR_PATTERN } from './constants.js'
import { handleTellrawFailure, sendCustomChat, shouldSendCustomChat } from './customChat.js'
import { filterSweep } from './filter.js'
import { clearLoops } from './loops.js'
import { stopMusic } from './music.js'
import { printError } from './output.js'
import { stopRainbowName } from './rainbowName.js'
import { selfCareCleanup, selfCareTick } from './selfCare.js'
import { handleDeclareCommands } from './serverCommands.js'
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
 * @param {string} text
 */
const onChatMessage = (message) => {
  stripAttestationFromMessage(message)

  const text = String(message ?? '')
  if (!text) return

  if (handleTellrawFailure(text)) return
  if (recordProbeFailure(text)) return

  if (text === 'Successfully enabled CommandSpy') state.selfCare.isCommandSpyEnabled = true
  else if (text === 'Successfully disabled CommandSpy') state.selfCare.isCommandSpyEnabled = false
  else if (text === `Successfully set your skin to ${getStringSetting('autoSkinUsername', 'off')}'s`) state.selfCare.hasSkin = true
  else if (text === 'Successfully removed your skin' || text.startsWith('Successfully set your skin to ')) state.selfCare.hasSkin = false
  else if (text === `You now have the tag: ${getStringSetting('autoPrefix', 'off')}` || text === 'Something went wrong while saving the prefix. Please check console.') state.selfCare.hasPrefix = true
  else if (text.startsWith('You no longer have a tag') || text.startsWith('You now have the tag: ')) state.selfCare.hasPrefix = false
  else if (/you are now a server operator|you are now op|made .* a server operator/i.test(text)) state.opKnown = true
  else if (/you are no longer a server operator|you are no longer op/i.test(text)) state.opKnown = false
}

const PROBE_LABELS = { op: 'op', gamemode: 'gamemode', c: 'cspy', skin: 'skin', prefix: 'prefix' }

/**
 * Count failures of self care probes so an unsupported server does not get spammed forever.
 * @param {string} text
 */
const recordProbeFailure = (text) => {
  if (!PERMISSION_ERROR_PATTERN.test(text)) return false
  const name = state.lastCommandName
  if (Date.now() - state.lastCommandAt > 3000) return false
  const label = PROBE_LABELS[name]
  if (!label) return false

  const failures = state.selfCare.failures
  failures[label] = (failures[label] ?? 0) + 1
  if (failures[label] === 3) {
    printError(`Self care "${label}" does not work on this server, disabling it for this session.`)
  }
  return true
}

const onBotEnd = () => {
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

  // Attestation has to carry the real chat message, so it wins over custom chat when enabled.
  if (getBoolSetting('chatAttestation', false) && !message.startsWith('/')) {
    void sendAttestedChat(message)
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

  addBotListener(bot, 'message', onChatMessage)
  addBotListener(bot, 'end', onBotEnd)

  const client = bot._client
  if (client && typeof client.on === 'function') {
    client.on('declare_commands', handleDeclareCommands)
    state.clientListeners.push({ client, event: 'declare_commands', handler: handleDeclareCommands })
  }

  state.serverCommands = null
  state.filterKicked.clear()
  // A new session means the old command blocks are gone; the core places a fresh row when needed.
  coreReset()
  state.core.enabled = getBoolSetting('commandCore', true)
  selfCareCleanup()
  addTimer(setInterval(selfCareTick, 1000))
  addTimer(setInterval(filterSweep, 2000))
  selfCareTick()
  filterSweep()
}
