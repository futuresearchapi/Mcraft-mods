//@ts-check
import { commandFits } from './constants.js'
import { getCommandInterval } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// colors + chat output
// ---------------------------------------------------------------------------

/**
 * @param {number} hue 0-360
 * @param {number} saturation 0-100
 * @param {number} value 0-100
 */
export const hsvToHex = (hue, saturation, value) => {
  const s = saturation / 100
  const v = value / 100
  const c = v * s
  const h = (((hue % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((h % 2) - 1))
  const m = v - c

  let rgb
  if (h < 1) rgb = [c, x, 0]
  else if (h < 2) rgb = [x, c, 0]
  else if (h < 3) rgb = [0, c, x]
  else if (h < 4) rgb = [0, x, c]
  else if (h < 5) rgb = [x, 0, c]
  else rgb = [c, 0, x]

  return rgb
    .map(channel => Math.round((channel + m) * 255).toString(16).padStart(2, '0'))
    .join('')
}

export const getBot = () => {
  const bot = globalThis.bot
  return bot && typeof bot === 'object' ? bot : null
}

/** `LocalPlayer.hasInfiniteMaterials()`: creative mode. */
export const hasInfiniteMaterials = () => {
  const bot = getBot()
  const gameMode = bot?.game?.gameMode ?? bot?.player?.gamemode
  return gameMode === 'creative' || gameMode === 1
}

/** `LocalPlayer.canUseGameMasterBlocks()`: creative, op, or a server that gave us permission. */
export const canUseGameMasterBlocks = () => {
  if (hasInfiniteMaterials()) return true
  if (state.opKnown) return true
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
 * Print a message in the local chat, like ChipmunkMod's client command feedback.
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
    console.log('[chipmunkmod]', typeof payload === 'string' ? payload : JSON.stringify(payload))
  }
}

export const printError = (message) => printChat({ text: message, color: 'red' })

/** Send a message exactly as the player would, bypassing custom chat and client commands. */
export const sendPlainChat = (message) => {
  const bot = getBot()
  if (!bot || !state.originalChat) return
  state.originalChat.call(bot, message)
}

/** Queue a server command (without the leading slash). */
const warnCommandTooLong = (length) => {
  if (state.tooLongWarned) return
  state.tooLongWarned = true
  printError(`A ${length}-character command was not sent: servers only accept 256 characters and answer longer ones by disconnecting you.`)
}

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
    state.lastCommandName = command.split(' ')[0]
    try {
      state.originalChat?.call(getBot(), `/${command}`)
    } catch (error) {
      console.warn('[chipmunkmod] failed to send command', command, error)
    }
  }
}
