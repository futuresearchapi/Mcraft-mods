//@ts-check
import { compactComponent, parseLegacyText, renderFormat } from './chatFormat.js'
import { coreRun } from './commandCore.js'
import { DEFAULT_CUSTOM_CHAT_FORMAT, MAX_SERVER_COMMAND_LENGTH, PERMISSION_ERROR_PATTERN, commandFits } from './constants.js'
import { getBot, printError, sendCommand, sendPlainChat } from './output.js'
import { canUseGameMasterBlocks } from './selfCare.js'
import { getBoolSetting, getStringSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// custom chat
// ---------------------------------------------------------------------------

/**
 * @param {string} value
 * @returns {any}
 */
export const parseJson = (value) => {
  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

const getCustomChatFormat = () => {
  const configured = parseJson(getStringSetting('customChatFormat', ''))
  if (configured === undefined || configured === null) return DEFAULT_CUSTOM_CHAT_FORMAT
  return configured
}

/** @param {string} message */
const isUnnecessaryCustomChat = (message) => {
  if (!getBoolSetting('customChatOnlyWhenNecessary', false)) return false
  if (!message || message.length > 256) return false
  for (const char of message) {
    if (char === '§' || char === '\u007f' || char < ' ') return false
  }
  return true
}

/** @param {string} message */
/**
 * CustomChat.shouldUsePlayerChat: plain player chat when custom chat is off, when the message needs no
 * formatting, or when the player cannot use game master blocks (so no command blocks either).
 * @param {string} message
 */
export const shouldSendCustomChat = (message) => {
  if (!getBoolSetting('customChatEnabled', true)) return false
  if (state.customChat.tellrawBlocked) return false
  if (message.startsWith('/')) return false
  if (isUnnecessaryCustomChat(message)) return false
  if (!canUseGameMasterBlocks()) return false
  return true
}

/**
 * Kaboom needs the namespaced command; `KaboomLogic`/`KaboomCheck` treat a tree with `extras:prefix`
 * (or `minecraft:op`) as Kaboom.
 */
const isKaboomServer = () =>
  Boolean(state.serverCommands && (state.serverCommands.has('extras:prefix') || state.serverCommands.has('minecraft:op')))

/** @returns {string} the player's own UUID, the way CustomChat passes `player.getStringUUID()` */
const UUID_PATTERN = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i

const getOwnUuid = () => {
  const bot = getBot()
  const candidates = [
    bot?.player?.uuid,
    bot?.players?.[bot?.username]?.uuid,
    bot?.entity?.uuid,
    bot?._client?.uuid,
  ]
  for (const candidate of candidates) {
    if (candidate && UUID_PATTERN.test(String(candidate))) return String(candidate)
  }
  return ''
}

const buildTellrawCommand = (format, message) => {
  const bot = getBot()
  const component = compactComponent(renderFormat(format, {
    message: parseLegacyText(message),
    username: bot?.username ?? '',
    uuid: getOwnUuid(),
    rawMessage: message,
  }))
  return `${isKaboomServer() ? 'minecraft:tellraw' : 'tellraw'} @a ${JSON.stringify(component)}`
}

/**
 * Split a message into pieces whose tellraw command still fits in a chat command. Returns null when
 * the format alone is already too long (that needs the command core).
 * @param {any} format
 * @param {string} message
 * @returns {string[] | null}
 */
/** True when `text` ends in the middle of a `&`/`§` colour code, which splitting must not do. */
const endsWithPartialColorCode = (text) => {
  const index = Math.max(text.lastIndexOf('&'), text.lastIndexOf('§'))
  if (index === -1) return false
  const tail = text.slice(index + 1)
  if (tail.length === 0) return true
  if (tail[0] === 'x') return tail.length < 13
  return false
}

const splitForTellraw = (format, message) => {
  const chunks = []
  let rest = message
  while (rest.length > 0) {
    let take = Math.min(rest.length, MAX_SERVER_COMMAND_LENGTH)
    while (take > 0 && !commandFits(buildTellrawCommand(format, rest.slice(0, take)))) take--
    // Never end a part inside `&c` or `&x&f&f&0&0&0&0`: the next part would lose the colour.
    while (take > 0 && endsWithPartialColorCode(rest.slice(0, take))) take--
    if (take === 0) return null
    chunks.push(rest.slice(0, take))
    rest = rest.slice(take)
  }
  return chunks
}

/** @param {string} message */
export const sendCustomChat = (message) => {
  const format = getCustomChatFormat()
  const full = buildTellrawCommand(format, message)

  // CustomChat.chat(): the core carries the tellraw, so the format may be any length and nothing goes
  // out as a chat message.
  if (coreRun(full)) {
    state.customChat.pending = null
    return
  }

  // The core is off or unusable (`.core off`, no creative). The Fabric mod has no such state, so fall
  // back to the chat box instead of dropping the message.
  state.customChat.pending = { message, until: Date.now() + 3000 }
  if (commandFits(full)) {
    sendCommand(full)
    return
  }
  const chunks = splitForTellraw(format, message)
  if (!chunks) {
    state.customChat.pending = null
    if (!state.customChat.warned) {
      state.customChat.warned = true
      printError('Your custom chat format is too long for a chat command and the core is unavailable (needs creative + op). Shorten .customchat format.')
    }
    sendPlainChat(message)
    return
  }

  for (const chunk of chunks) sendCommand(buildTellrawCommand(format, chunk))
}

/** @param {string} text */
export const handleTellrawFailure = (text) => {
  const pending = state.customChat.pending
  if (!pending || Date.now() > pending.until) {
    state.customChat.pending = null
    return false
  }
  if (!PERMISSION_ERROR_PATTERN.test(text)) return false

  state.customChat.pending = null
  state.customChat.tellrawBlocked = true
  if (!state.customChat.warned) {
    state.customChat.warned = true
    printError('Custom chat is not available here (tellraw failed). Falling back to normal chat.')
  }
  sendPlainChat(pending.message)
  return true
}
