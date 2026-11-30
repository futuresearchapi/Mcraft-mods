//@ts-check
import { commandFits } from './constants.js'
import { getCommandInterval } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// bot lookup and chat output
// ---------------------------------------------------------------------------

export const getBot = () => {
  const bot = globalThis.bot
  return bot && typeof bot === 'object' ? bot : null
}

/** `LocalPlayer.hasInfiniteMaterials()`: creative mode. */
export const hasInfiniteMaterials = () => {
  const bot = getBot()
  const gameMode = bot?.game?.gameMode ?? state.gameMode
  return gameMode === 'creative' || gameMode === 1
}

/** `LocalPlayer.canUseGameMasterBlocks()`: creative, op, or a permission the server granted. */
export const canUseGameMasterBlocks = () => {
  if (hasInfiniteMaterials()) return true
  if (state.selfCare.opLevel >= 2) return true
  const bot = getBot()
  const opLevel = bot?.player?.opLevel ?? bot?.game?.opLevel
  return typeof opLevel === 'number' && opLevel >= 2
}

const getBotVersionMajorMinor = () => {
  const version = String(getBot()?.version ?? '')
  const match = /^(\d+)\.(\d+)/.exec(version)
  if (!match) return [1, 21]
  return [Number(match[1]), Number(match[2])]
}

/**
 * Print a message in the local chat, like SkiBot's console output.
 * @param {string | Record<string, any>} message
 */
export const printChat = (message) => {
  const payload = typeof message === 'string' ? { text: message } : message
  const bot = getBot()
  try {
    const [major, minor] = getBotVersionMajorMinor()
    const formattedMessage = JSON.stringify(payload)
    if (major > 1 || (major === 1 && minor >= 19)) {
      bot?._client?.emit('systemChat', { formattedMessage, position: 0, sender: 'minecraft:chat' })
    } else {
      bot?._client?.emit('chat', { message: formattedMessage, position: 0, sender: 'minecraft:chat' })
    }
  } catch (error) {
    console.log('[skidbot]', typeof payload === 'string' ? payload : JSON.stringify(payload))
  }
}

export const printError = (message) => printChat({ text: message, color: 'red' })

/** Send a chat message exactly as typed, bypassing client commands. */
export const sendMessage = (message) => {
  const bot = getBot()
  if (!bot || !state.originalChat) return false
  try {
    state.originalChat.call(bot, message)
    return true
  } catch (error) {
    console.warn('[skidbot] failed to send chat', error)
    return false
  }
}

const warnCommandTooLong = (length) => {
  if (state.tooLongWarned) return
  state.tooLongWarned = true
  printError(`A ${length}-character command was not sent: servers only accept 256 characters and answer longer ones by disconnecting you.`)
}

/** Queue a server command (without the leading slash). */
export const sendCommand = (command) => {
  if (!command) return false
  if (!commandFits(command)) {
    warnCommandTooLong(command.length + 1)
    return false
  }
  state.commandQueue.push(command)
  if (state.commandQueue.length > 100) state.commandQueue.shift()
  drainCommandQueue()
  return true
}

const drainCommandQueue = () => {
  if (state.finished || state.commandTimer) return

  while (state.commandQueue.length) {
    const interval = getCommandInterval()
    const wait = Math.max(0, state.lastCommandAt + interval - Date.now())

    if (wait > 0) {
      state.commandTimer = setTimeout(() => {
        state.commandTimer = null
        drainCommandQueue()
      }, wait)
      return
    }

    const command = state.commandQueue.shift()
    if (!command) return
    state.lastCommandAt = Date.now()
    try {
      state.originalChat?.call(getBot(), `/${command}`)
    } catch (error) {
      console.warn('[skidbot] failed to send command', command, error)
    }
  }
}

/** `ChatModule.send`: a leading slash makes it a command, anything else is chat. */
export const chatSend = (message) => {
  if (!message) return false
  if (message.startsWith('/')) return sendCommand(message.slice(1))
  return sendMessage(message)
}
