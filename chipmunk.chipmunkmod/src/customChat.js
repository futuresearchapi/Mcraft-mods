//@ts-check
import { compactComponent, parseLegacyText, renderFormat } from './chatFormat.js'
import { coreIsKaboom, coreRun } from './commandCore.js'
import { DEFAULT_CUSTOM_CHAT_FORMAT } from './constants.js'
import { canUseGameMasterBlocks, getBot, printError, sendPlainChat } from './output.js'
import { getBoolSetting, getStringSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// custom chat
//
// Port of CustomChat.java: outgoing chat is rendered through the configured
// format and sent as `tellraw @a <json>` *through the command core*, so the
// message never appears as a normal chat message and the format may be far
// longer than 256 characters.
//
// The format itself is the one configured in this port (constants.js /
// settings), not ChipmunkMod's built-in one.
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

/** `CustomChat.isUnnecessary`: plain chat is fine when nothing needs styling. */
const isUnnecessaryCustomChat = (message) => {
  if (!getBoolSetting('customChatOnlyWhenNecessary', false)) return false
  if (!message || message.length > 256) return false
  for (const char of message) {
    // StringUtil.isAllowedChatCharacter
    if (char === '§' || char === '\u007f' || char < ' ') return false
  }
  return true
}

/**
 * `CustomChat.shouldUsePlayerChat`: plain player chat when custom chat is off,
 * when the message needs no formatting, or when the player cannot use game
 * master blocks (so no command blocks either).
 * @param {string} message
 */
export const shouldSendCustomChat = (message) => {
  if (!getBoolSetting('customChatEnabled', true)) return false
  if (message.startsWith('/')) return false
  if (isUnnecessaryCustomChat(message)) return false
  if (!canUseGameMasterBlocks()) return false
  return true
}

/** @returns {string} the player's own UUID, as `player.getStringUUID()` */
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

/** `minecraft:tellraw @a <json>` on Kaboom, `tellraw @a <json>` elsewhere. */
const buildTellrawCommand = (format, message) => {
  const bot = getBot()
  const component = compactComponent(renderFormat(format, {
    message: parseLegacyText(message),
    username: bot?.username ?? '',
    uuid: getOwnUuid(),
    rawMessage: message,
  }))
  return `${coreIsKaboom() ? 'minecraft:tellraw' : 'tellraw'} @a ${JSON.stringify(component)}`
}

/** @param {string} message */
export const sendCustomChat = (message) => {
  const command = buildTellrawCommand(getCustomChatFormat(), message)

  // CustomChat.chat(): the core carries the tellraw. This port additionally
  // falls back to plain chat when the core is unavailable, so a message is
  // never silently dropped.
  if (coreRun(command)) return

  if (!state.customChat.warned) {
    state.customChat.warned = true
    printError('Custom chat needs the command core (creative + op). Sending plain chat instead.')
  }
  sendPlainChat(message)
}
