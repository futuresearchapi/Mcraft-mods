//@ts-check
import { coreRun } from './commandCore.js'
import { getBot, hsvToHex, sendCommand } from './output.js'
import { state } from './state.js'
import { addTimer } from './timers.js'

// ---------------------------------------------------------------------------
// rainbow name
//
// Port of RainbowName.java: hide the real username behind `extras:username`,
// create a scoreboard team, and every 50 ms rewrite the team prefix with a
// gradient and the essentials nickname with matching `&#rrggbb` colors.
// Everything goes through the command core, so nothing shows up in chat.
// ---------------------------------------------------------------------------

const RANDOM_STYLE_CODES = '0123456789abcdefklmnorx'.split('')
const TEAM_ALLOWED_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-.+'.split('')

const randomString = (charset, length) => {
  let result = ''
  for (let i = 0; i < length; i++) result += charset[Math.floor(Math.random() * charset.length)]
  return result
}

/** `RandomUtilities.emptyUsername`: sixteen `&` style codes and nothing else. */
const emptyUsername = () => {
  let result = ''
  for (let i = 0; i < 16; i += 2) {
    result += `&${RANDOM_STYLE_CODES[Math.floor(Math.random() * RANDOM_STYLE_CODES.length)]}`
  }
  return result
}

export const getPlayerUuid = () => {
  const bot = getBot()
  return bot?.player?.uuid ?? bot?.entity?.uuid ?? ''
}

/** `@p[nbt={UUID:[I;a,b,c,d]}]`, like `UUIDUtilities.selector`, so it also works from a command block. */
export const uuidSelector = (uuid) => {
  const hex = String(uuid).replace(/-/g, '')
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) return '@s'
  const ints = []
  for (let i = 0; i < 32; i += 8) {
    const value = Number.parseInt(hex.slice(i, i + 8), 16)
    ints.push(value > 0x7fffffff ? value - 0x100000000 : value)
  }
  return `@p[nbt={UUID:[I;${ints.join(',')}]}]`
}

/**
 * `CommandCore.INSTANCE.run`, with a chat fallback for when the core is not
 * usable on this server, so rainbow name degrades instead of failing silently.
 * @param {string} command
 */
const runRainbowCommand = (command) => {
  if (coreRun(command)) return
  sendCommand(command.startsWith('minecraft:') ? command.slice('minecraft:'.length) : command)
}

/** `RainbowName.enable`. */
export const startRainbowName = () => {
  const bot = getBot()
  if (!bot) return

  if (state.rainbow.enabled) stopRainbowName()

  state.rainbow.displayName ??= bot.username
  state.rainbow.team = randomString(TEAM_ALLOWED_CHARS, 16)
  state.rainbow.startHue = 0

  const uuid = getPlayerUuid()
  const selfSelector = uuid ? uuidSelector(uuid) : '@s'

  // An invisible username plus a team prefix: the prefix is what everyone reads as your name.
  runRainbowCommand(`extras:username ${emptyUsername()}`)
  runRainbowCommand(`minecraft:team add ${state.rainbow.team}`)
  runRainbowCommand(`minecraft:team join ${state.rainbow.team} ${selfSelector}`)

  state.rainbow.enabled = true
  addTimer(setInterval(rainbowTick, 50))
}

/** `RainbowName.disable`. */
export const stopRainbowName = () => {
  const bot = getBot()
  state.rainbow.enabled = false

  if (!bot || !state.rainbow.team) {
    state.rainbow.team = null
    return
  }

  const uuid = getPlayerUuid()
  if (uuid) runRainbowCommand(`essentials:nick ${uuid} off`)
  runRainbowCommand(`minecraft:team remove ${state.rainbow.team}`)
  runRainbowCommand(`extras:username ${bot.username}`)
  state.rainbow.team = null
}

/** `RainbowName.tick`. */
const rainbowTick = () => {
  const bot = getBot()
  if (state.finished) return
  if (!bot || !bot.entity) {
    state.rainbow.enabled = false
    return
  }
  if (!state.rainbow.enabled || !state.rainbow.team) return

  const displayName = state.rainbow.displayName ?? bot.username ?? ''
  const increment = Math.trunc(360 / Math.max(displayName.length, 20))
  let hue = state.rainbow.startHue

  /** @type {Array<Record<string, any>>} */
  const component = []
  let essentialsNick = ''

  for (const character of displayName) {
    const color = hsvToHex(hue, 100, 100)
    component.push({ text: character, color: `#${color}` })
    essentialsNick += `&#${color}${character === ' ' ? '_' : character}`
    hue = (hue + increment) % 360
  }

  const uuid = getPlayerUuid()
  runRainbowCommand(`minecraft:team modify ${state.rainbow.team} prefix ${JSON.stringify(component)}`)
  if (uuid) runRainbowCommand(`essentials:nick ${uuid} ${essentialsNick}`)

  state.rainbow.startHue = (state.rainbow.startHue + increment) % 360
}
