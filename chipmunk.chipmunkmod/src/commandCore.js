//@ts-check
import { getBot, printError, sendCommand } from './output.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// command core
//
// The same idea as ChipmunkMod's CommandCore: command blocks are written over
// `update_command_block` with mode AUTO (repeating) and the always-active flag,
// so they need no redstone and no chat message. The blocks themselves are
// created with one creative-mode placement carrying a `/fill`, which is how the
// Fabric mod does it (`runPlaceBlock`); chat is only used when the client cannot
// place a block.
// ---------------------------------------------------------------------------

const CORE_COMMAND_LIMIT = 32767
const CORE_WIDTH = 4
/** ChipmunkMod writes one core command per tick. */
const CORE_TICK_MS = 50

/** Packet flags: 4 = always active, so an auto command block never needs redstone. */
const CORE_MODE_AUTO = 1
const CORE_FLAGS_ALWAYS_ACTIVE = 4

export const coreCanUse = () => {
  const bot = getBot()
  if (!bot?.entity) return false
  const gameMode = bot.game?.gameMode ?? bot.player?.gamemode
  return gameMode === 'creative' || gameMode === 1
}

export const coreStatus = () => ({
  available: coreCanUse(),
  enabled: state.core.enabled,
  ready: state.core.ready,
  blocks: state.core.blocks.length,
  origin: state.core.origin,
  queued: state.core.queue.length,
  placed: state.core.placed,
})

/** `fill x y z x y z <block>` for a block list. */
const coreFillCommand = (blocks, blockName) => {
  const first = blocks[0]
  const last = blocks[blocks.length - 1]
  return `fill ${first.x} ${first.y} ${first.z} ${last.x} ${last.y} ${last.z} ${blockName}`
}

const coreAreaFor = (origin) => {
  const blocks = []
  for (let i = 0; i < CORE_WIDTH; i++) blocks.push({ x: origin.x + i, y: origin.y, z: origin.z })
  return blocks
}

const coreWriteCommand = (position, command) => {
  const bot = getBot()
  if (!bot?._client?.write) throw new Error('this client cannot send command block packets')
  bot._client.write('update_command_block', {
    location: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
    command,
    mode: CORE_MODE_AUTO,
    flags: CORE_FLAGS_ALWAYS_ACTIVE,
  })
}

/**
 * A free block spot next to the player with something solid underneath to place against.
 * Mirrors ChipmunkMod's findBlockLocation: close by, never inside the player.
 */
const coreFindSpot = () => {
  const bot = getBot()
  const feet = bot?.entity?.position
  if (!feet) return null
  const base = bot.blockAt(feet)
  if (!base?.position) return null

  const offsets = [
    [0, 2, 0], [1, 2, 0], [-1, 2, 0], [0, 2, 1], [0, 2, -1],
    [0, 1, 0], [1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1],
    [2, 2, 0], [-2, 2, 0], [0, 2, 2], [0, 2, -2],
  ]

  for (const [dx, dy, dz] of offsets) {
    const position = base.position.offset(dx, dy, dz)
    const block = bot.blockAt(position)
    if (!block) continue
    if (block.name !== 'air' && block.name !== 'cave_air' && block.name !== 'water') continue
    const reference = bot.blockAt(position.offset(0, -1, 0))
    if (!reference || !reference.boundingBox) continue
    // The face offset needs to be a Vec3; derive one from a position so no module is imported.
    const face = reference.position.offset(0, 1, 0).minus(reference.position)
    return { position, reference, face }
  }
  return null
}

/**
 * Place one command block at `spot` in creative mode, the way ChipmunkMod's runPlaceBlock does, and
 * give it `command`. Returns false when the client cannot place a block (then the caller falls back
 * to chat).
 */
const corePlaceBlockAt = async (spot, command) => {
  const bot = getBot()
  if (!bot?.creative?.setInventorySlot || typeof bot.placeBlock !== 'function') return false

  const itemType = bot.registry?.itemsByName?.command_block?.id
  if (!itemType) return false

  const hotbarIndex = bot.quickBarSlot ?? 0
  const windowSlot = (bot.inventory?.hotbarStart ?? 36) + hotbarIndex
  const ItemClass = bot.inventory?.slots?.find(item => item)?.constructor
  const item = ItemClass ? new ItemClass(itemType, 1) : { type: itemType, count: 1 }

  try {
    await bot.creative.setInventorySlot(windowSlot, item)
    bot.setQuickBarSlot?.(hotbarIndex)
    await bot.placeBlock(spot.reference, spot.face)
  } catch (error) {
    console.warn('[chipmunkmod] core placement failed, falling back to chat', error)
    return false
  }

  coreWriteCommand(spot.position, command)
  return true
}

/**
 * Create the core: one placed command block runs a `/fill` for the whole row (ChipmunkMod's refill).
 * The row starts at the placed block, so the fill replaces it and nothing is left behind. Chat is
 * only used when the client cannot place a block itself.
 */
export const corePlaceArea = async () => {
  const bot = getBot()
  const position = bot?.entity?.position
  if (!position) throw new Error('the core needs a loaded world position')
  if (!coreCanUse()) throw new Error('the core needs creative mode')

  const spot = coreFindSpot()
  if (spot) {
    const origin = { x: Math.floor(spot.position.x), y: Math.floor(spot.position.y), z: Math.floor(spot.position.z) }
    const blocks = coreAreaFor(origin)
    const fill = coreFillCommand(blocks, 'minecraft:command_block')
    const placed = await corePlaceBlockAt(spot, fill)
    if (placed) {
      state.core.blocks = blocks
      state.core.origin = origin
      state.core.index = 0
      state.core.placed = true
      state.core.ready = true
      return
    }
  }

  const origin = { x: Math.floor(position.x), y: Math.floor(position.y) + 2, z: Math.floor(position.z) }
  const blocks = coreAreaFor(origin)
  const fill = coreFillCommand(blocks, 'minecraft:command_block')
  if (!sendCommand(fill)) throw new Error('the core could not be placed here (no room, or the command is too long to send)')
  state.core.blocks = blocks
  state.core.origin = origin
  state.core.index = 0
  state.core.placed = false
  state.core.usedChat = true
  state.core.ready = true
}

export const coreClear = () => {
  if (state.core.blocks.length && state.core.ready) {
    const fill = coreFillCommand(state.core.blocks, 'minecraft:air')
    // ChipmunkMod cleans up through the core itself, so no chat message is needed.
    if (!coreRun(fill)) sendCommand(fill)
  }
  coreReset()
}

export const coreReset = () => {
  if (state.core.timer) clearTimeout(state.core.timer)
  state.core.timer = null
  state.core.blocks = []
  state.core.origin = null
  state.core.ready = false
  state.core.placed = false
  state.core.queue = []
  state.core.busy = false
  state.core.index = 0
}

const coreDrain = () => {
  if (state.core.busy || state.core.timer || !state.core.enabled) return

  const run = async () => {
    try {
      if (!state.core.ready) await corePlaceArea()
      while (state.core.queue.length && state.core.enabled) {
        const command = state.core.queue.shift()
        if (command === undefined) break
        const blocks = state.core.blocks
        if (!blocks.length) break
        const block = blocks[state.core.index % blocks.length]
        state.core.index++
        coreWriteCommand(block, command)
        // One command per tick, like the Fabric mod's core.
        await new Promise(resolve => setTimeout(resolve, CORE_TICK_MS))
      }
    } catch (error) {
      printError(`Core: ${error?.message ?? error}`)
      state.core.queue = []
    } finally {
      state.core.busy = false
      if (state.core.queue.length && state.core.enabled) coreDrain()
    }
  }

  state.core.busy = true
  void run()
}

/** Run a command through the core. Anything up to 32,000 characters, without a chat message. */
export const coreRun = (command) => {
  const text = String(command ?? '').trim().replace(/^\//, '')
  if (!text) return false
  if (text.length > CORE_COMMAND_LIMIT) return false
  if (!state.core.enabled) return false
  if (!coreCanUse()) return false
  state.core.queue.push(text)
  coreDrain()
  return true
}

export const coreStop = () => {
  coreReset()
}
