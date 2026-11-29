//@ts-check
import { isSuggestionsReply } from './suggestions.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// chat filter
//
// ClientPacketListenerMixin.handleSystemChat cancels a few messages before they
// reach the chat HUD: the command block's "Command set: …" confirmation
// (`advMode.setCommand.success`, including the mistranslated key the Fabric mod
// also hides), the rainbow nickname updates, and the ChomeNS bot's suggestion
// reply (which only exists for the mod to parse).
//
// MCraft renders every `message` event, so the port has to drop those events
// before its chat listener sees them: `bot.emit` is wrapped, the mod's own
// handlers get the raw message under `chipmunkmod:message`, and the event is
// not re-emitted when it should stay out of chat.
// ---------------------------------------------------------------------------

const SECTION_SIGN = /§./g

/** Text of a chat component, without looking at its style. @param {any} component */
const componentText = (component) => {
  if (component === null || component === undefined) return ''
  if (typeof component === 'string') return component
  if (typeof component !== 'object') return ''
  let text = ''
  if (typeof component.text === 'string') text += component.text
  if (typeof component.translate === 'string') text += component.translate
  if (Array.isArray(component.with)) text += component.with.map(componentText).join('')
  if (Array.isArray(component.extra)) text += component.extra.map(componentText).join('')
  return text
}

/** @param {any} jsonMsg */
const plainText = (jsonMsg) => {
  if (jsonMsg === null || jsonMsg === undefined) return ''
  if (typeof jsonMsg === 'string') return jsonMsg.replace(SECTION_SIGN, '')
  if (jsonMsg.json && typeof jsonMsg.json === 'object') return componentText(jsonMsg.json).replace(SECTION_SIGN, '')
  try {
    return String(jsonMsg.toString()).replace(SECTION_SIGN, '')
  } catch {
    return ''
  }
}

/** `advMode.setCommand.success` and the mistranslated key the Fabric mod also hides. */
const COMMAND_SET_KEYS = new Set(['advMode.setCommand.success', 'قيادة المجموعة: %s'])
/** Servers/languages that send the line already rendered instead of as a translation key. */
const COMMAND_SET_PATTERNS = [/^Command set: /, /^قيادة المجموعة: /]

/**
 * The message arrives as a translation key (`advMode.setCommand.success`) that MCraft
 * resolves against the language file, so check the key itself, like the Fabric mixin.
 * @param {any} node
 * @returns {boolean}
 */
const hasTranslateKey = (node) => {
  if (Array.isArray(node)) return node.some(hasTranslateKey)
  if (!node || typeof node !== 'object') return false
  if (typeof node.translate === 'string' && COMMAND_SET_KEYS.has(node.translate)) return true
  return hasTranslateKey(node.with) || hasTranslateKey(node.extra)
}

/**
 * @param {any} jsonMsg
 * @returns {boolean} true when the message must not be shown in chat
 */
export const shouldHideMessage = (jsonMsg) => {
  if (isSuggestionsReply(jsonMsg)) return true

  const json = jsonMsg?.json ?? jsonMsg
  if (hasTranslateKey(json)) return true

  const text = plainText(jsonMsg)
  if (!text) return false

  if (COMMAND_SET_PATTERNS.some(pattern => pattern.test(text))) return true

  // RainbowName: the server's nickname confirmations are noise while it runs.
  if (state.rainbow?.enabled && (text.startsWith('Your nickname is now ') || text.startsWith('Nickname changed.'))) {
    return true
  }

  return false
}

/**
 * Wrap `bot.emit` so hidden messages never reach MCraft's chat, while the mod's
 * own handlers still see every message.
 * @param {any} bot
 */
export const installMessageFilter = (bot) => {
  if (!bot || typeof bot.emit !== 'function') return

  const current = state.chatFilter
  if (current?.installed && current.bot === bot) return
  // A reconnect creates a fresh bot; move the filter instead of leaving it on the old one.
  if (current?.installed) uninstallMessageFilter()

  const original = bot.emit
  const wrapped = function (event, ...args) {
    if (event !== 'message') return original.apply(this, [event, ...args])

    // Internal listeners use their own event name so they also see hidden lines.
    original.call(this, 'chipmunkmod:message', ...args)

    if (shouldHideMessage(args[0])) return false

    return original.apply(this, [event, ...args])
  }

  state.chatFilter = { installed: true, bot, originalEmit: original, wrappedEmit: wrapped }
  bot.emit = wrapped
}

/** @param {any} [bot] */
export const uninstallMessageFilter = (bot) => {
  const filter = state.chatFilter
  if (!filter?.installed) return
  const target = filter.bot ?? bot
  if (!target) return
  if (target.emit === filter.wrappedEmit) target.emit = filter.originalEmit
  state.chatFilter = null
}
