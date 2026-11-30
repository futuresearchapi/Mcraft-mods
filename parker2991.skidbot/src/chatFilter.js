//@ts-check
import { HIDDEN_TRANSLATION_KEYS } from './constants.js'
import { isSuggestionsReply } from './suggestions.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// chat filter
//
// SkiBot's ChatModule drops three system messages before they reach the console:
// the command block's `advMode.setCommand.success` ("Command set: …"), the
// not-allowed reply and undelivered-message notices, plus the ChomeNS bot's
// suggestion reply, which only exists for the module to parse.
//
// MCraft renders every `message` event, so the filter wraps `bot.emit`: the
// mod's own handler gets the line under `skidbot:message`, and hidden lines are
// not re-emitted to chat.
// ---------------------------------------------------------------------------

const SECTION_SIGN = /§./g

/** @param {any} component */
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

/** The line arrives as a translation key, so check the key like the Java module does. */
/** @param {any} node */
const hasHiddenKey = (node) => {
  if (Array.isArray(node)) return node.some(hasHiddenKey)
  if (!node || typeof node !== 'object') return false
  if (typeof node.translate === 'string' && HIDDEN_TRANSLATION_KEYS.has(node.translate)) return true
  return hasHiddenKey(node.with) || hasHiddenKey(node.extra)
}

/** @param {any} jsonMsg @returns {boolean} */
export const shouldHideMessage = (jsonMsg) => {
  if (isSuggestionsReply(jsonMsg)) return true
  const json = jsonMsg?.json ?? jsonMsg
  if (hasHiddenKey(json)) return true
  return /^Command set: /.test(plainText(jsonMsg))
}

/** @param {any} bot */
export const installMessageFilter = (bot) => {
  if (!bot || typeof bot.emit !== 'function') return

  const current = state.chatFilter
  if (current?.installed && current.bot === bot) return
  if (current?.installed) uninstallMessageFilter()

  const original = bot.emit
  const wrapped = function (event, ...args) {
    if (event !== 'message') return original.apply(this, [event, ...args])

    original.call(this, 'skidbot:message', ...args)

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
