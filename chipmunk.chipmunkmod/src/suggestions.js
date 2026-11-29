//@ts-check
import { coreIsKaboom, coreRun } from './commandCore.js'
import { getBot, printChat, printError, sendCommand } from './output.js'
import { uuidSelector } from './rainbowName.js'
import { getCommandPrefix, getStringSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// ChomeNS bot command suggestions
//
// Port of ChomeNSBotCommandSuggestions.java. The ChomeNS bot answers two
// messages: it advertises its selector on the action bar, and it replies to a
// tellraw request with a chat component whose first sibling is the request id
// and whose other siblings are its commands (name, trust level, alias boolean,
// aliases).
//
// The Fabric module shows those commands by replacing Brigadier's pending
// suggestions in a mixin. MCraft has no client dispatcher for the chat box: it
// asks `bot.tabComplete` for completions and renders them itself, so this port
// wraps that method. Completing therefore happens on Tab (and whenever MCraft
// asks for completions), not live while typing a non-slash message.
// ---------------------------------------------------------------------------

const BOT_SELECTOR_ID = 'chomens_bot_selector'
const REQUEST_SUGGESTIONS_ID = 'chomens_bot_request_command_suggestion'
const REQUEST_RETRY_MS = 5000

/** `ComponentUtilities.plainOrNull`: only plain text contents count. */
const plainOrNull = (component) => {
  if (typeof component === 'string') return component
  if (!component || typeof component !== 'object') return null
  if (typeof component.text !== 'string') return null
  return component.text
}

/** Accepts a prismarine-chat message, a JSON string or a plain component object. */
const componentJson = (message) => {
  if (typeof message === 'string') {
    try {
      return JSON.parse(message)
    } catch {
      return null
    }
  }
  if (!message || typeof message !== 'object') return null
  if (message.json && typeof message.json === 'object') return message.json
  return message
}

/** Children of a component, i.e. `Component.getSiblings()`. */
const siblingsOf = (component) => {
  if (!component || typeof component !== 'object') return []
  if (Array.isArray(component.extra)) return component.extra
  if (Array.isArray(component.with)) return component.with
  return []
}

/** Breadth-first search for a translatable component, as the action bar nests it. */
const findTranslatable = (component) => {
  if (!component || typeof component !== 'object') return null
  if (typeof component.translate === 'string') return component
  for (const child of siblingsOf(component)) {
    const found = findTranslatable(child)
    if (found) return found
  }
  return null
}

/**
 * `overlayMessageReceived`: the bot advertises its selector as the translatable
 * component `{"translate":"","with":["chomens_bot_selector","<selector>"]}`.
 * @param {any} packet action bar packet, a chat component or a chat message
 */
export const handleActionBar = (packet) => {
  const component = findTranslatable(componentJson(packet))
  if (!component) return
  if (component.translate !== '') return

  const args = Array.isArray(component.with) ? component.with : []
  if (args.length !== 2) return

  const id = plainOrNull(args[0])
  const selector = plainOrNull(args[1])
  if (id !== BOT_SELECTOR_ID || !selector) return

  const changed = state.suggestions.botSelector !== selector
  state.suggestions.botSelector = selector
  if (changed && !state.suggestions.received) requestSuggestions()
}

/** `ChomeNSBotCommand.fromText`: one command entry from the bot's reply. */
const parseBotCommand = (component) => {
  const name = plainOrNull(component)
  if (name === null) return null

  const children = siblingsOf(component)
  if (children.length < 2) return null

  const trustLevel = plainOrNull(children[0])
  if (!trustLevel) return null
  if (!['PUBLIC', 'TRUSTED', 'ADMIN', 'OWNER'].includes(trustLevel)) return null

  const hasAliasesString = plainOrNull(children[1])
  if (hasAliasesString === null) return null

  const aliases = hasAliasesString === 'true'
    ? children.slice(2).map(plainOrNull).filter(Boolean)
    : []

  return { name, trustLevel, aliases }
}

/** True when the message is the bot's suggestion reply, so chat can hide it. */
export const isSuggestionsReply = (message) => {
  const json = componentJson(message)
  if (!json) return false
  const children = siblingsOf(json)
  if (children.length < 2) return false
  return plainOrNull(children[0]) === REQUEST_SUGGESTIONS_ID
}

/**
 * `chatMessageReceived`: the reply's first sibling is the request id, the rest
 * are commands.
 * @param {any} message
 * @returns {boolean} true when the message was the bot's reply
 */
export const handleSuggestionsMessage = (message) => {
  const json = componentJson(message)
  if (!json) return false

  const children = siblingsOf(json)
  if (!children.length) return false

  if (plainOrNull(children[0]) !== REQUEST_SUGGESTIONS_ID) return false

  state.suggestions.commands = children.slice(1).map(parseBotCommand).filter(Boolean)
  state.suggestions.received = true
  return true
}

/**
 * `forceRequest`: ask the bot for its command list through the core, or as a
 * chat command when the core is not usable.
 */
export const requestSuggestions = () => {
  const bot = getBot()
  const selector = state.suggestions.botSelector
  if (!bot || !selector) return false

  const uuid = bot.player?.uuid ?? bot.entity?.uuid ?? ''
  const component = { text: REQUEST_SUGGESTIONS_ID, extra: [{ text: uuid ? uuidSelector(uuid) : '@s' }] }
  const command = `${coreIsKaboom() ? 'minecraft:tellraw' : 'tellraw'} ${selector} ${JSON.stringify(component)}`

  if (coreRun(command)) return true
  return sendCommand(command)
}

/**
 * The Fabric mixin's condition: no space in the text, and the text starts with
 * either the bot prefix or the client command prefix.
 * @param {string} text
 * @returns {string[] | null} completions, or null to let the server answer
 */
export const suggestionsFor = (text) => {
  const value = String(text ?? '')
  if (value.includes(' ')) return null

  const botPrefix = getStringSetting('chomensPrefix', '*')
  if (botPrefix && value.startsWith(botPrefix)) {
    const names = state.suggestions.commands.map(command => botPrefix + command.name)
    if (!names.length) return null
    return names.filter(name => name.toLowerCase().startsWith(value.toLowerCase()))
  }

  const clientPrefix = getCommandPrefix()
  if (clientPrefix && value.startsWith(clientPrefix)) {
    const names = [...state.commands.keys()].map(name => clientPrefix + name)
    return names.filter(name => name.toLowerCase().startsWith(value.toLowerCase()))
  }

  return null
}

/** Completing a bot command also fills in the bot prefix, like the bot's own names. */
export const botPrefix = () => getStringSetting('chomensPrefix', '*')

/**
 * `CommandSuggestionsMixin`: answer completions locally instead of asking the
 * server. MCraft reads this through `bot.tabComplete`.
 * @param {any} bot
 */
export const installTabComplete = (bot) => {
  if (!bot || typeof bot.tabComplete !== 'function') return
  if (state.suggestions.wrappedTabComplete) return

  const original = bot.tabComplete
  const wrapped = function (text, ...rest) {
    const completions = suggestionsFor(String(text ?? ''))
    if (completions) return Promise.resolve(completions)
    return original.apply(this, [text, ...rest])
  }

  state.suggestions.originalTabComplete = original
  state.suggestions.wrappedTabComplete = wrapped
  bot.tabComplete = wrapped
}

/** @param {any} bot */
export const uninstallTabComplete = (bot) => {
  const wrapped = state.suggestions.wrappedTabComplete
  if (!wrapped || !bot) return
  if (bot.tabComplete === wrapped) bot.tabComplete = state.suggestions.originalTabComplete
  state.suggestions.wrappedTabComplete = null
  state.suggestions.originalTabComplete = null
}

export const suggestionsRetryInterval = () => REQUEST_RETRY_MS

export const resetSuggestions = () => {
  state.suggestions.botSelector = null
  state.suggestions.commands = []
  state.suggestions.received = false
}

/** Report what was found, for `.suggestions status`. */
export const printSuggestionsStatus = () => {
  const { botSelector, commands, received } = state.suggestions
  if (!botSelector) return printError('No ChomeNS bot selector yet: the bot has not spoken on this server.')
  printChat({ text: `Bot selector: ${botSelector}`, color: 'gray' })
  if (!received) return printError('No command list yet: waiting for the bot to answer.')
  printChat({
    text: `${commands.length} bot commands: ${commands.map(command => botPrefix() + command.name).join(', ')}`,
    color: 'gray',
  })
}
