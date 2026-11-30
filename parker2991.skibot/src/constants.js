//@ts-check

/** SkiBot's console prefix is `c.`, and its client commands keep it. */
export const DEFAULT_COMMAND_PREFIX = 'c.'

/**
 * `CommandCoreModule`'s area from SkiBot's default config: 16x1x16, placed on the
 * player's chunk.
 */
export const CORE_AREA = {
  start: { x: 0, y: 0, z: 0 },
  end: { x: 15, y: 0, z: 15 },
}

/** Vanilla reads a command block's command with readUtf(32767). */
export const CORE_COMMAND_LIMIT = 32767

/** Vanilla reads a chat command with readUtf(256); longer ones kill the connection. */
export const MAX_SERVER_COMMAND_LENGTH = 256

/** The 256 counts the packet string, which still has its leading slash. */
export const commandFits = (command) => command.length + 1 <= MAX_SERVER_COMMAND_LENGTH

/** `CommandBlockEntity.Mode`: SEQUENCE, AUTO, REDSTONE, CHAIN. */
export const MODE_AUTO = 1

/** `ServerboundSetCommandBlockPacket` flags: track output, conditional, automatic. */
export const FLAG_TRACK_OUTPUT = 1
export const FLAG_AUTOMATIC = 4

/**
 * `advMode.setCommand.success` is what every command block write prints
 * ("Command set: …"); SkiBot hides it in ChatModule, and so does this port.
 */
export const HIDDEN_TRANSLATION_KEYS = new Set([
  'advMode.setCommand.success',
  'advMode.notAllowed',
  'multiplayer.message_not_delivered',
])
