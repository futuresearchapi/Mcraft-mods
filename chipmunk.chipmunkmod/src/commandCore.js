//@ts-check
import { canUseGameMasterBlocks, getBot, hasInfiniteMaterials, printChat, printError, sendCommand } from './output.js'
import { state } from './state.js'
import { vec } from './vec.js'

// ---------------------------------------------------------------------------
// command core
//
// A line-by-line port of CommandCore.java from ChipmunkMod
// (https://code.chipmunk.land/ChomeNS/chipmunkmod).
//
// The core is a 16x1x16 box of command blocks placed next to the player. The
// client fills it with `command_block` through one creative-mode placement
// carrying a `/fill`, then writes commands into the blocks over
// `update_command_block` packets: mode AUTO with the always-active flag on
// Kaboom servers, and a redstone pulse (empty command, then the command) on
// anything else. No redstone, no chat message, up to 32767 characters.
// ---------------------------------------------------------------------------

/** CommandCore ticks every 50 ms. */
const CORE_TICK_MS = 50
/** `ready` turns true 75 ms after a move, like CommandCore.move's timer. */
const CORE_READY_MS = 75
/** Vanilla reads command blocks with readUtf(32767). */
const CORE_COMMAND_LIMIT = 32767
/** How long `.core runTracked` waits for the block's LastOutput. */
const CORE_QUERY_TIMEOUT_MS = 2000
/** How long to wait for the server to place the block before writing to it. */
const CORE_PLACE_SETTLE_MS = 50
/** How long to wait before deciding that a placed command block never filled the area. */
const CORE_VERIFY_MS = 800

/** Bumped by cleanup so timers from an old session stop touching the core. */
let coreGeneration = 0

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * ChipmunkMod's default `core.relativeArea`, in the config loader's format:
 * 16x1x16 starting at the chunk-aligned origin, at the box's own Y.
 */
export const CORE_RELATIVE_AREA = { minX: 0, minY: 0, minZ: 0, maxX: 15, maxY: 0, maxZ: 15 }

/** `CommandBlockEntity.Mode` ordinals, as the packet sends them: SEQUENCE, AUTO, REDSTONE, CHAIN. */
const MODE_AUTO = 1

/** `ServerboundSetCommandBlockPacket` flags: track output, conditional, automatic. */
const FLAG_TRACK_OUTPUT = 1
const FLAG_AUTOMATIC = 4

export const CORE_BLOCK_NAMES = new Set(['command_block', 'chain_command_block', 'repeating_command_block'])

// ---------------------------------------------------------------------------
// boxes and positions
// ---------------------------------------------------------------------------

/** @typedef {{ minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number }} Box */
/** @typedef {{ x: number, y: number, z: number }} Pos */

const boxLengthIsZero = (box) => box.minX === box.maxX && box.minY === box.maxY && box.minZ === box.maxZ

/** `BoundingBox.moved(x, y, z)`. @param {Box} box */
const moveBox = (box, x, y, z) => ({
  minX: box.minX + x,
  minY: box.minY + y,
  minZ: box.minZ + z,
  maxX: box.maxX + x,
  maxY: box.maxY + y,
  maxZ: box.maxZ + z,
})

/** `fill x y z x y z <block>` for a box. @param {Box} box */
const fillCommand = (box, blockName) =>
  `fill ${box.minX} ${box.minY} ${box.minZ} ${box.maxX} ${box.maxY} ${box.maxZ} ${blockName}`

/**
 * Whole-block coordinates. Returns a vec3: mineflayer hands positions to
 * prismarine-world, which calls `pos.floored()`, so a plain object throws there.
 */
const floorPos = (x, y, z) => vec(Math.floor(x), Math.floor(y), Math.floor(z))

// ---------------------------------------------------------------------------
// permissions and server type
// ---------------------------------------------------------------------------

/** Creative mode is what CommandCore's `player.hasInfiniteMaterials()` checks. */
export const coreCanUse = () => hasInfiniteMaterials() && canUseGameMasterBlocks()

/**
 * KaboomCheck: a server whose command tree knows `extras:prefix` (older Kaboom
 * servers), `extras:username` (used by rainbow name) or `minecraft:op` is
 * Kaboom. There an updated command block runs once, so the core can leave the
 * block always-active (ChipmunkMod's AUTO path).
 *
 * When the tree is unknown the answer is no: the core then clears the command
 * after a tick, which works on every server and never repeats forever.
 */
export const coreIsKaboom = () => {
  const commands = state.serverCommands
  if (!commands) return false
  return ['extras:prefix', 'extras:username', 'minecraft:op'].some(
    name => commands.has(name) || commands.has(`/${name}`),
  )
}

export const coreIsSingleBlock = () => Boolean(state.core?.isSingleBlock)

/** Public view of the core, used by `.core status` and `.eval api.core.status()`. */
export const coreStatus = () => ({
  available: coreCanUse(),
  kaboom: coreIsKaboom(),
  enabled: state.core.enabled,
  ready: state.core.ready,
  runFillCommand: state.core.runFillCommand,
  isSingleBlock: state.core.isSingleBlock,
  blocks: state.core.withPos ? (state.core.withPos.maxX - state.core.withPos.minX + 1) * (state.core.withPos.maxY - state.core.withPos.minY + 1) * (state.core.withPos.maxZ - state.core.withPos.minZ + 1) : 0,
  origin: state.core.origin,
  block: state.core.block,
  withPos: state.core.withPos,
  queued: state.core.queue.length,
  refillTries: state.core.refillTries,
  areaFilled: coreAreaHasBlocks(),
  lastError: state.core.lastError,
})

// ---------------------------------------------------------------------------
// packets
// ---------------------------------------------------------------------------

/**
 * `ServerboundSetCommandBlockPacket`.
 * @param {Pos} position
 * @param {string} command
 * @param {number} mode
 * @param {number} flags
 */
const coreWriteCommandBlock = (position, command, mode, flags) => {
  const bot = getBot()
  if (!bot?._client?.write) throw new Error('this client cannot send command block packets')
  bot._client.write('update_command_block', {
    location: floorPos(position.x, position.y, position.z),
    command,
    mode,
    flags,
  })
}

/**
 * Write a command into a block and make it run once.
 *
 * The block is set to AUTO (repeating) with the always-active flag, so it runs
 * on the next server tick everywhere — `CommandCore.run`'s Kaboom path. On a
 * server that does not run updated blocks once (anything that is not Kaboom) a
 * repeating block would keep running the command every tick, so the command is
 * cleared one tick later; that keeps the core from spamming chat, at the price
 * of a command possibly running twice on a high-latency connection.
 */
const coreSendCommand = (position, command, trackOutput) => {
  coreWriteCommandBlock(
    position,
    command,
    MODE_AUTO,
    (trackOutput ? FLAG_TRACK_OUTPUT : 0) | FLAG_AUTOMATIC,
  )

  if (coreIsKaboom()) return

  const delay = Math.max(150, CORE_TICK_MS + coreNextTickWaitTime())
  setTimeout(() => {
    if (state.finished) return
    try {
      coreWriteCommandBlock(position, '', MODE_AUTO, trackOutput ? FLAG_TRACK_OUTPUT : 0)
    } catch {
      // The block went away with the area; nothing left to stop.
    }
  }, delay)
}

/** `ServerboundSetCreativeModeSlotPacket` through mineflayer's creative plugin. */
const coreSetInventorySlot = async (slot, item) => {
  const bot = getBot()
  if (!bot?.creative?.setInventorySlot) return false
  await bot.creative.setInventorySlot(slot, item)
  return true
}

/** `ServerboundPlayerActionPacket` START_DESTROY_BLOCK, used to clear a single-block core. */
const coreBreakBlock = (position) => {
  const bot = getBot()
  if (!bot) return
  const block = bot.blockAt(floorPos(position.x, position.y, position.z))
  if (block && typeof bot.dig === 'function') {
    void Promise.resolve(bot.dig(block)).catch(() => {})
    return
  }
  bot._client?.write?.('block_dig', {
    status: 0,
    location: floorPos(position.x, position.y, position.z),
    face: 1,
    sequence: 0,
  })
}

// ---------------------------------------------------------------------------
// tick
// ---------------------------------------------------------------------------

/** `CommandCore.reloadFromConfig`. */
export const coreReloadFromConfig = () => {
  state.core.noPos = { ...CORE_RELATIVE_AREA }
  state.core.isSingleBlock = boxLengthIsZero(state.core.noPos)
}

/** `CommandCore.init`: start the 50 ms timer and move the core to the player. */
export const coreInit = () => {
  const bot = getBot()
  if (state.core.timer) coreCleanup()
  if (!bot) return

  coreReloadFromConfig()
  state.core.running = true
  state.core.timer = setInterval(coreTick, CORE_TICK_MS)

  if (!bot.entity?.position) return
  coreMove(bot.entity.position)
}

/** `CommandCore.tick`: shut down without a connection, otherwise reload the config. */
const coreTick = () => {
  const bot = getBot()
  if (!bot?._client || state.finished) {
    coreCleanup()
    return
  }
  coreReloadFromConfig()
  coreTimeUpdate()
}

/** `CommandCore.timeUpdate`: check the area, then refill or drain the pending queue. */
const coreTimeUpdate = () => {
  if (state.core.alreadyFilled) {
    state.core.alreadyFilled = false
    return
  }

  coreCheck()

  if (!state.core.shouldRefill) {
    state.core.refillTries = 0
    if (!state.core.queue.length) return
    const commands = state.core.queue.splice(0, state.core.queue.length)
    for (const command of commands) coreExecute(command)
    return
  }

  void coreRefill()
  state.core.shouldRefill = false
}

/** `CommandCore.check`: any block in the area that is not a command block means refill. */
export const coreCheck = () => {
  if (state.core.isSingleBlock) return
  const bot = getBot()
  if (!bot || typeof bot.blockAt !== 'function' || !state.core.withPos || !state.core.ready) return

  const player = bot.entity
  if (!player) return

  // `oldDimension` tracking moves the core when the dimension changes.
  const dimension = coreDimensionId()
  if (state.core.oldDimension !== null && state.core.oldDimension !== dimension) {
    coreMove(player.position)
  }
  state.core.oldDimension = dimension

  const box = state.core.withPos
  try {
    // ChipmunkMod iterates X, then Y, then Z.
    for (let x = box.minX; x <= box.maxX; x++) {
      for (let y = box.minY; y <= box.maxY; y++) {
        for (let z = box.minZ; z <= box.maxZ; z++) {
          const block = bot.blockAt(vec(x, y, z))
          if (block && CORE_BLOCK_NAMES.has(block.name)) continue
          state.core.shouldRefill = true
          return
        }
      }
    }
  } catch (error) {
    console.warn('[chipmunkmod] error while checking if the core needs refilling', error)
  }
}

const coreDimensionId = () => {
  const bot = getBot()
  return String(bot?.game?.dimension ?? bot?.dimension ?? 'minecraft:overworld')
}

/** The loaded dimension's Y range, so the area can be kept inside the world. */
const coreDimensionBounds = () => {
  const bot = getBot()
  const minY = Number.isFinite(bot?.game?.minY) ? Number(bot.game.minY) : -64
  const height = Number.isFinite(bot?.game?.height) ? Number(bot.game.height) : 384
  return { minY, maxY: minY + height - 1 }
}

// ---------------------------------------------------------------------------
// moving and refilling
// ---------------------------------------------------------------------------

/**
 * `CommandCore.move`: put the area on the player's chunk, at the relative area's
 * Y, and say the core is ready 75 ms later.
 * @param {Pos} position
 */
export const coreMove = (position) => {
  const bot = getBot()
  if (!bot || !state.core.noPos) return

  // Delete the old core through the core itself.
  if (state.core.withPos && !state.core.isSingleBlock) {
    state.core.queue.push(fillCommand(state.core.withPos, 'air'))
  }

  const { minY: dimMinY, maxY: dimMaxY } = coreDimensionBounds()
  const noPos = state.core.noPos
  let yOffset = 0
  if (noPos.minY < dimMinY) yOffset = dimMinY - noPos.minY
  else if (noPos.maxY > dimMaxY) yOffset = dimMaxY - noPos.maxY

  const origin = {
    x: Math.floor(position.x / 16) * 16,
    y: noPos.minY + yOffset,
    z: Math.floor(position.z / 16) * 16,
  }

  state.core.origin = origin
  state.core.withPos = moveBox(noPos, origin.x, yOffset, origin.z)
  state.core.block = {
    x: state.core.withPos.minX,
    y: state.core.withPos.minY,
    z: state.core.withPos.minZ,
  }

  void coreRefill()

  setTimeout(() => {
    if (state.finished) return
    state.core.ready = true
  }, CORE_READY_MS)

  const generation = coreGeneration
  setTimeout(() => {
    if (state.finished || generation !== coreGeneration) return
    void coreVerifyArea(generation)
  }, CORE_VERIFY_MS)
}

/**
 * CommandCore's check() only knows what the client can see, so after a move the
 * port also makes sure the area really became command blocks. A creative
 * placement can silently fail (no slot, an unexpected server, a block that got
 * replaced); in that case the fill goes out as a chat command instead, which is
 * the one fallback ChipmunkMod has too.
 * @param {number} generation
 */
export const coreVerifyArea = async (generation = coreGeneration) => {
  if (state.core.placingArea) return
  state.core.placingArea = true

  try {
    await sleep(CORE_VERIFY_MS)
    if (!state.core.running || generation !== coreGeneration || !state.core.withPos) return
    if (coreAreaHasBlocks()) return

    if (!coreFillThroughChat()) {
      state.core.lastError = 'the fill command does not fit in a chat message'
      return
    }

    await sleep(CORE_VERIFY_MS)
    if (generation !== coreGeneration) return
    if (!coreAreaHasBlocks()) {
      state.core.lastError = 'the area is still empty: /fill needs op and creative'
    }
  } finally {
    state.core.placingArea = false
  }
}

/** True when at least one block of the area is a command block. */
export const coreAreaHasBlocks = () => {
  const bot = getBot()
  const box = state.core.withPos
  if (!bot || typeof bot.blockAt !== 'function' || !box) return false
  const positions = [
    vec(box.minX, box.minY, box.minZ),
    vec(box.maxX, box.maxY, box.maxZ),
    vec(box.minX + Math.floor((box.maxX - box.minX) / 2), box.minY, box.minZ),
  ]
  return positions.some(position => CORE_BLOCK_NAMES.has(bot.blockAt(position)?.name))
}

/** Send the fill as a chat command, the last resort when placement did not work. */
const coreFillThroughChat = () => {
  const box = state.core.withPos
  if (!box) return false
  if (Date.now() < state.core.chatFillCooldown) return false
  if (!sendCommand(fillCommand(box, 'command_block'))) return false
  state.core.chatFillCooldown = Date.now() + 2000
  return true
}

/** `CommandCore.resetIfNeeded`: move once the core is outside the simulation distance. */
export const coreResetIfNeeded = () => {
  const bot = getBot()
  if (!bot?.entity || !state.core.running) return

  if (!state.core.origin) {
    coreMove(bot.entity.position)
    return
  }

  const originChunk = {
    x: Math.floor(state.core.origin.x / 16),
    z: Math.floor(state.core.origin.z / 16),
  }
  const playerChunk = {
    x: Math.floor(bot.entity.position.x / 16),
    z: Math.floor(bot.entity.position.z / 16),
  }
  const dx = playerChunk.x - originChunk.x
  const dz = playerChunk.z - originChunk.z
  const distance = Math.trunc(Math.sqrt(Math.abs(dx * dx + dz * dz)))

  const simulationDistance = Number(bot.game?.serverSimulationDistance ?? 10)

  if (distance >= simulationDistance) {
    state.core.alreadyFilled = true
    coreMove(bot.entity.position)
  }
}

/** `CommandCore.refill`: fill the area with command blocks. */
export const coreRefill = async () => {
  const bot = getBot()
  if (!state.core.runFillCommand || state.core.isSingleBlock) return
  if (!state.core.withPos) return
  if (!hasInfiniteMaterials() || !canUseGameMasterBlocks()) return
  if (!bot?._client || !bot.entity) return

  if (Date.now() < state.core.refillCooldown) return

  const command = fillCommand(state.core.withPos, 'command_block')

  if (state.core.refillTries > 5) {
    // Five failed placements: let the server run the fill instead.
    coreFillThroughChat()
    state.core.refillTries = 0
    return
  }

  if (state.core.placing) return
  state.core.refillTries++
  const placed = await coreRunPlaceBlock(command, false, true)
  // Do not hammer the server with placements while the spot is unusable;
  // coreVerifyArea() sends the one /fill fallback.
  if (!placed) state.core.refillCooldown = Date.now() + 1000
}

// ---------------------------------------------------------------------------
// block cycling
// ---------------------------------------------------------------------------

/** `CommandCore.incrementCurrentBlock`: next block, x then z then y. */
export const coreIncrementCurrentBlock = () => {
  if (!state.core.withPos || !state.core.block) return
  const box = state.core.withPos
  let { x, y, z } = state.core.block

  x++
  if (x > box.maxX) {
    x = box.minX
    z++
    if (z > box.maxZ) {
      z = box.minZ
      y++
      if (y > box.maxY) y = box.minY
    }
  }

  state.core.block = { x, y, z }
}

// ---------------------------------------------------------------------------
// running commands
// ---------------------------------------------------------------------------

/** `CommandCore.run`: execute a command through the core, right now. */
export const coreRun = (command) => {
  const text = String(command ?? '').replace(/^\//, '')
  if (!text || text.length > CORE_COMMAND_LIMIT) return false
  // `enabled` is a port extra: `.core off` takes the core out of the loop.
  if (!state.core.enabled) return false
  if (!coreCanUse()) return false

  if (state.core.isSingleBlock) {
    void coreRunPlaceBlock(text, false, true)
    return true
  }

  if (!state.core.block) return false
  return coreExecute(text)
}

const coreExecute = (command) => {
  if (!state.core.block) return false
  try {
    coreSendCommand(state.core.block, String(command).replace(/^\//, ''), false)
  } catch (error) {
    printError((error instanceof Error ? error.message : String(error)))
    return false
  }
  coreIncrementCurrentBlock()
  return true
}

let nextTransactionId = 1

/** How long to wait for the server to tick, from the player's ping. */
const coreNextTickWaitTime = () => {
  const bot = getBot()
  const ping = Number(bot?.player?.ping ?? bot?.entity?.ping ?? 50)
  if (!Number.isFinite(ping) || ping < 0) return 0
  return Math.min(Math.round(ping), 5000)
}

/**
 * `CommandCore.runTracked`: run a command with track-output on and wait for the
 * block's NBT, so callers can read `LastOutput`.
 * @param {string} command
 * @returns {Promise<any>}
 */
export const coreRunTracked = async (command) => {
  const bot = getBot()
  const text = String(command ?? '').replace(/^\//, '')
  if (!bot?._client || !text) return null

  let position = state.core.block
  if (state.core.isSingleBlock) {
    position = await coreRunPlaceBlock(text, false, false)
  } else {
    if (!position) return null
    coreSendCommand(position, text, true)
    coreIncrementCurrentBlock()
  }
  if (!position) return null

  return new Promise((resolve) => {
    const transactionId = nextTransactionId++
    const client = bot._client
    if (!client) return resolve(null)

    const finish = (value) => {
      clearTimeout(timeout)
      client.removeListener?.('nbt_query_response', handler)
      client.removeListener?.('query_nbt', handler)
      resolve(value)
    }

    /** @param {any} packet */
    const handler = (packet) => {
      if (!packet) return
      if (packet.transactionId !== undefined && packet.transactionId !== transactionId) return
      finish(packet.nbt ?? packet.tag ?? null)
    }

    const timeout = setTimeout(() => finish(null), CORE_QUERY_TIMEOUT_MS)

    client.on?.('nbt_query_response', handler)
    client.on?.('query_nbt', handler)

    setTimeout(() => {
      try {
        client.write('query_block_nbt', {
          location: floorPos(position.x, position.y, position.z),
          transactionId,
        })
      } catch {
        finish(null)
      }
    }, CORE_TICK_MS + coreNextTickWaitTime())
  })
}

// ---------------------------------------------------------------------------
// placing the core by hand
// ---------------------------------------------------------------------------

/**
 * `CommandCore.findBlockLocation`: a replaceable or diggable block within
 * reach, never inside the player, that can be replaced by a command block.
 * @returns {{ position: Pos, reference: Pos } | null}
 */
export const coreFindBlockLocation = () => {
  const bot = getBot()
  const player = bot?.entity
  if (!bot || !player?.position) return null

  const feet = floorPos(player.position.x, player.position.y, player.position.z)
  /** @param {Pos} position */
  const insidePlayer = (position) => {
    const height = Number(player.height ?? 1.8)
    const width = 0.6
    return (
      position.x + 1 > player.position.x - width && position.x < player.position.x + width &&
      position.y + 1 > player.position.y - 0.1 && position.y < player.position.y + height &&
      position.z + 1 > player.position.z - width && position.z < player.position.z + width
    )
  }

  for (let x = feet.x - 2; x <= feet.x + 2; x++) {
    for (let y = feet.y - 2; y <= feet.y + 2; y++) {
      for (let z = feet.z - 2; z <= feet.z + 2; z++) {
        const position = vec(x, y, z)
        if (insidePlayer(position)) continue

        // Within block interaction range (~4.5 blocks from the eyes).
        const dx = x + 0.5 - player.position.x
        const dy = y + 0.5 - (player.position.y + Number(player.eyeHeight ?? 1.62))
        const dz = z + 0.5 - player.position.z
        if (dx * dx + dy * dy + dz * dz > 45) continue

        const block = bot.blockAt(position)
        if (!block) continue
        if (CORE_BLOCK_NAMES.has(block.name)) continue
        if (block.name.includes('falling') || block.name === 'sand' || block.name === 'gravel') continue
        // mineflayer places *against* a block, so the target must be replaceable (air).
        if (block.boundingBox !== 'empty') continue

        const below = bot.blockAt(vec(x, y - 1, z))
        if (!below || below.boundingBox === 'empty') continue

        return { position, reference: vec(x, y - 1, z) }
      }
    }
  }

  return null
}

/** Restore a block through the core once the command block is done with it. */
const coreRestoreBlockCommand = (position, block) => {
  let name = block.name.includes(':') ? block.name : `minecraft:${block.name}`
  const properties = typeof block.getProperties === 'function' ? block.getProperties() : block._properties
  if (properties && typeof properties === 'object') {
    const entries = Object.entries(properties)
    if (entries.length) name += `[${entries.map(([key, value]) => `${key}=${value}`).join(',')}]`
  }
  return `setblock ${position.x} ${position.y} ${position.z} ${name}`
}

/** A free hotbar slot, 0-8, like `player.getInventory().getFreeSlot()`. */
const coreFreeHotbarSlot = () => {
  const bot = getBot()
  const slots = bot?.inventory?.slots ?? []
  const hotbarStart = bot?.inventory?.hotbarStart ?? 36
  for (let index = 0; index < 9; index++) {
    if (!slots[hotbarStart + index]) return index
  }
  return -1
}

/**
 * `CommandCore.runPlaceBlock`: put a command block into the world with a
 * creative-mode slot swap, give it `command`, then (optionally) put the old
 * block back.
 * @param {string} command
 * @param {boolean} fallbackToChat
 * @param {boolean} replaceOldBlock
 * @returns {Promise<Pos | null>}
 */
export const coreRunPlaceBlock = async (command, fallbackToChat, replaceOldBlock) => {
  const bot = getBot()
  if (!bot?._client?.write || !bot.entity) return null

  if (!hasInfiniteMaterials()) return null

  const spot = coreFindBlockLocation()
  if (!spot) {
    if (fallbackToChat) sendCommand(command)
    return null
  }

  const hotbarSlot = coreFreeHotbarSlot()
  if (hotbarSlot === -1) {
    if (fallbackToChat) sendCommand(command)
    return null
  }

  const bot_ = bot
  const windowSlot = (bot_.inventory?.hotbarStart ?? 36) + hotbarSlot
  const type = bot_.registry?.itemsByName?.command_block?.id ?? bot_.registry?.itemsByName?.command_block
  if (!type) {
    if (fallbackToChat) sendCommand(command)
    return null
  }

  const oldSelectedSlot = bot_.quickBarSlot ?? 0
  const oldStack = bot_.inventory?.slots?.[windowSlot] ?? null
  const ItemClass = bot_.inventory?.slots?.find(item => item)?.constructor
  const item = ItemClass ? new ItemClass(type, 1) : { type, count: 1 }

  const oldBlock = bot_.blockAt(spot.position) ?? null

  state.core.placing = true
  try {
    await coreSetInventorySlot(windowSlot, item)
    if (oldSelectedSlot !== hotbarSlot) await bot_.setQuickBarSlot?.(hotbarSlot)

    const reference = bot_.blockAt(spot.reference)
    const face = vec(0, 1, 0)
    if (reference && typeof bot_.placeBlock === 'function') {
      await bot_.placeBlock(reference, face)
    } else {
      throw new Error('no block to place against')
    }

    // Give the just-placed block its command; the fill replaces it moments later.
    await new Promise(resolve => setTimeout(resolve, CORE_PLACE_SETTLE_MS))
    if (!CORE_BLOCK_NAMES.has(bot_.blockAt(spot.position)?.name)) {
      throw new Error('the server did not place the command block')
    }
    coreWriteCommandBlock(spot.position, command, MODE_AUTO, FLAG_AUTOMATIC)
  } catch (error) {
    console.warn('[chipmunkmod] core placement failed, falling back to chat', error)
    if (fallbackToChat) sendCommand(command)
    return null
  } finally {
    state.core.placing = false
    try {
      if (oldSelectedSlot !== hotbarSlot) await bot_.setQuickBarSlot?.(oldSelectedSlot)
      await coreSetInventorySlot(windowSlot, oldStack)
    } catch {
      // Restoring the old item is best effort; the server owns the slot anyway.
    }
  }

  if (!replaceOldBlock) return spot.position

  if (state.core.isSingleBlock) {
    setTimeout(() => {
      if (!state.finished) coreBreakBlock(spot.position)
    }, CORE_TICK_MS + coreNextTickWaitTime())
  } else if (oldBlock) {
    state.core.queue.push(coreRestoreBlockCommand(spot.position, oldBlock))
  }

  return spot.position
}

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/** `CommandCore.cleanup`. */
export const coreCleanup = () => {
  coreGeneration++
  if (state.core.timer) clearInterval(state.core.timer)
  state.core.timer = null
  state.core.running = false
  state.core.withPos = null
  state.core.block = null
  state.core.origin = null
  state.core.ready = false
  state.core.placing = false
  state.core.shouldRefill = false
  state.core.alreadyFilled = false
  state.core.refillTries = 0
  state.core.queue = []
}

/** Stop the core and take the area down, e.g. when the mod is disabled. */
export const coreStop = () => {
  const commands = state.core.queue.splice(0, state.core.queue.length)
  for (const command of commands) coreExecute(command)
  coreCleanup()
}

/** `.eval api.core.place()`: fill the area by hand. */
export const corePlaceArea = async () => {
  await coreRefill()
  return coreStatus()
}

/** `.eval api.core.clear()`: remove the area and stop the timer. */
export const coreClear = () => {
  if (state.core.withPos && state.core.ready) {
    const command = fillCommand(state.core.withPos, 'air')
    if (!coreRun(command)) sendCommand(command)
  }
  coreCleanup()
}

/** Human-readable LastOutput from a tracked command, for `.core runTracked`. */
export const coreLastOutputText = (tag) => {
  if (tag === null || tag === undefined) return null
  const output = tag.LastOutput ?? tag.lastOutput
  if (output === undefined) return JSON.stringify(tag)
  if (typeof output === 'string') {
    try {
      const component = JSON.parse(output)
      return componentText(component)
    } catch {
      return output
    }
  }
  return componentText(output)
}

/** @param {any} component */
const componentText = (component) => {
  if (component === null || component === undefined) return ''
  if (typeof component === 'string') return component
  let text = ''
  if (typeof component.text === 'string') text += component.text
  if (typeof component.translate === 'string') text += component.translate
  if (Array.isArray(component.extra)) text += component.extra.map(componentText).join('')
  if (Array.isArray(component.with)) text += ` ${component.with.map(componentText).join(' ')}`
  return text
}

export const corePrintLastOutput = (tag) => {
  const text = coreLastOutputText(tag)
  if (text === null) return
  printChat({ text, color: 'green' })
}
