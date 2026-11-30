//@ts-check
import { CORE_COMMAND_LIMIT, FLAG_AUTOMATIC, MODE_AUTO } from './constants.js'
import { canUseGameMasterBlocks, getBot, hasInfiniteMaterials, printError, sendCommand } from './output.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// command core
//
// Port of SkiBot's CommandCoreModule: a 16x1x16 box of command blocks on the
// player's chunk, refilled with `/fill … repeating_command_block`, into which
// commands are written over `ServerboundSetCommandBlockPacket` so they are never
// a chat message (up to 32767 characters, and nothing shows in chat).
//
// Differences from the Java module, all because MCraft is a browser client:
//  - the area sits on the player's chunk at the player's feet' Y instead of
//    SkiBot's config Y=0, so it is next to the player without a config file;
//  - the refill is SkiBot's `chatRefill` (`/fill`); its `itemRefill` writes a
//    block with a creative slot and a use-item packet, which mineflayer does
//    differently and which is not worth guessing without a live server;
//  - on a server that runs an updated block every tick (anything not Kaboom) the
//    command is cleared one tick later, like ChipmunkMod's core does, so a
//    repeating command block cannot turn into a chat flood.
// ---------------------------------------------------------------------------

/** How long to wait before clearing a command on a non-Kaboom server. */
const CLEAR_DELAY_MS = 150

/** `KaboomCheck`: a server whose command tree knows these runs an updated block once. */
export const coreIsKaboom = () => {
  const commands = state.serverCommands
  if (!commands) return false
  return ['extras:prefix', 'extras:username', 'minecraft:op'].some(
    name => commands.has(name) || commands.has(`minecraft:${name}`),
  )
}

/** SkiBot's CommandCoreModule needs creative mode (and op for command blocks). */
export const coreCanUse = () => hasInfiniteMaterials() && canUseGameMasterBlocks()

/** @param {{ x: number, y: number, z: number }} position */
const writeCommandBlock = (position, command, mode, flags) => {
  const bot = getBot()
  if (!bot?._client?.write) throw new Error('this client cannot send command block packets')
  bot._client.write('update_command_block', {
    location: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
    command,
    mode,
    flags,
  })
}

const originBlock = () => {
  const origin = state.core.origin
  if (!origin) return null
  return {
    x: origin.x + state.core.currentBlockRelative.x,
    y: origin.y + state.core.currentBlockRelative.y,
    z: origin.z + state.core.currentBlockRelative.z,
  }
}

/** `CommandCoreModule.incrementCurrentBlock`: next block, X then Z then Y. */
export const coreIncrementCurrentBlock = () => {
  const relative = state.core.currentBlockRelative
  relative.x++
  if (relative.x > state.core.areaEnd.x) {
    relative.x = state.core.areaStart.x
    relative.z++
  }
  if (relative.z > state.core.areaEnd.z) {
    relative.z = state.core.areaStart.z
    relative.y++
  }
  if (relative.y > state.core.areaEnd.y) {
    relative.y = state.core.areaStart.y
  }
}

const areaCommand = (blockName) => {
  const origin = state.core.origin
  if (!origin) return null
  const start = state.core.areaStart
  const end = state.core.areaEnd
  return `fill ${origin.x + start.x} ${origin.y + start.y} ${origin.z + start.z}`
    + ` ${origin.x + end.x} ${origin.y + end.y} ${origin.z + end.z} ${blockName}`
}

/** `CommandCoreModule.chatRefill`: fill the area as a chat command. */
export const coreChatRefill = () => {
  const command = areaCommand('repeating_command_block')
  if (!command) return false
  if (!sendCommand(command)) return false
  return true
}

/** `CommandCoreModule.move`: put the area on the player's chunk and refill it. */
export const coreMove = (position) => {
  if (!position) return false
  state.core.origin = {
    x: Math.floor(position.x / 16) * 16,
    y: Math.floor(position.y),
    z: Math.floor(position.z / 16) * 16,
  }
  state.core.itemPosition = {
    x: Math.floor(position.x),
    y: Math.floor(position.y) - 1,
    z: Math.floor(position.z),
  }
  state.core.currentBlockRelative = { ...state.core.areaStart }
  return coreRefill()
}

/** `CommandCoreModule`: fill the area with command blocks. */
export const coreRefill = () => {
  state.core.lastError = ''
  if (!state.core.enabled) {
    state.core.lastError = 'the core is off'
    return false
  }
  if (!state.core.origin) {
    state.core.lastError = 'the core has no position yet'
    return false
  }
  if (!hasInfiniteMaterials() || !canUseGameMasterBlocks()) {
    state.core.lastError = '/fill needs creative mode and op'
    return false
  }
  if (!state.core.runFillCommand) {
    state.core.lastError = 'fill commands are disabled'
    return false
  }
  if (!coreChatRefill()) {
    state.core.lastError = 'the fill command does not fit in a chat message'
    return false
  }
  return true
}

/**
 * `CommandCoreModule.runCommand`: write a command into the next block of the
 * area, or fall back to a chat command when the core cannot be used.
 * @param {string} command
 */
export const coreRun = (command) => {
  const text = String(command ?? '').replace(/^\//, '')
  if (!text || text.length > CORE_COMMAND_LIMIT) return false
  if (!state.core.enabled || !coreCanUse() || !state.core.origin) return false

  const position = originBlock()
  if (!position) return false

  try {
    writeCommandBlock(position, text, MODE_AUTO, FLAG_AUTOMATIC)
  } catch (error) {
    console.warn('[skidbot] could not write the command block', error)
    return false
  }

  if (!coreIsKaboom()) {
    setTimeout(() => {
      if (state.finished) return
      try {
        writeCommandBlock(position, '', MODE_AUTO, 0)
      } catch {
        // The area went away with the world; nothing left to stop.
      }
    }, CLEAR_DELAY_MS)
  }

  coreIncrementCurrentBlock()
  return true
}

/** Run through the core, and as a chat command when that is not possible. */
export const coreRunOrChat = (command) => coreRun(command) || sendCommand(command)

/** `CommandCoreModule`: clear the area, then forget it. */
export const coreClear = () => {
  const command = areaCommand('air')
  if (command) {
    if (!coreRun(command)) sendCommand(command)
  }
  state.core.origin = null
  state.core.itemPosition = null
  state.core.currentBlockRelative = { ...state.core.areaStart }
}

/** Public view of the core, for `c.core` without arguments. */
export const coreStatus = () => ({
  enabled: state.core.enabled,
  available: coreCanUse(),
  kaboom: coreIsKaboom(),
  origin: state.core.origin,
  area: {
    start: state.core.areaStart,
    end: state.core.areaEnd,
  },
  lastError: state.core.lastError,
})

/** `CommandCoreModule`: start on the bot's current position, if it has one. */
export const coreInit = () => {
  const bot = getBot()
  state.core.enabled = true
  state.core.currentBlockRelative = { ...state.core.areaStart }
  if (!bot?.entity?.position) return
  coreMove(bot.entity.position)
}

/** `CommandCoreModule.cleanup`. */
export const coreStop = () => {
  state.core.origin = null
  state.core.itemPosition = null
  state.core.currentBlockRelative = { ...state.core.areaStart }
  state.core.lastError = ''
}

export const corePrintError = () => {
  if (state.core.lastError) printError(`Core: ${state.core.lastError}`)
}
