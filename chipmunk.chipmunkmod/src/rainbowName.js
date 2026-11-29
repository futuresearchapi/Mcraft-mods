//@ts-check
import { coreRun } from './commandCore.js'
import { getBot, hsvToHex, sendCommand } from './output.js'
import { getNumberSetting } from './settings.js'
import { state } from './state.js'
import { addTimer } from './timers.js'

// ---------------------------------------------------------------------------
// rainbow name
// ---------------------------------------------------------------------------

const RANDOM_STYLE_CODES = '0123456789abcdefklmnorx'.split('')
const TEAM_ALLOWED_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-.+'.split('')

const randomString = (charset, length) => {
  let result = ''
  for (let i = 0; i < length; i++) result += charset[Math.floor(Math.random() * charset.length)]
  return result
}

const emptyUsername = () => {
  let result = ''
  for (let i = 0; i < 16; i += 2) result += `&${RANDOM_STYLE_CODES[Math.floor(Math.random() * RANDOM_STYLE_CODES.length)]}`
  return result
}

export const getPlayerUuid = () => {
  const bot = getBot()
  return bot?.entity?.uuid ?? bot?.player?.uuid ?? ''
}

/** `@p[nbt={UUID:[I;a,b,c,d]}]`, like `UUIDUtilities.selector`, so it also works from a command block. */
const uuidSelector = (uuid) => {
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
 * Rainbow name commands run through the command core, exactly like `CommandCore.INSTANCE.run` in the
 * Fabric mod: the team prefix JSON is far longer than a chat command may be, and running them from a
 * command block means they never show up in chat. Without a core they fall back to chat commands.
 * @param {string} command
 */
const runRainbowCommand = (command) => {
  if (coreRun(command)) return
  sendCommand(command.startsWith('minecraft:') ? command.slice('minecraft:'.length) : command)
}

export const startRainbowName = () => {
  const bot = getBot()
  if (!bot) return

  if (state.rainbow.enabled) stopRainbowName()

  state.rainbow.displayName ??= bot.username
  state.rainbow.team = randomString(TEAM_ALLOWED_CHARS, 16)
  state.rainbow.startHue = 0

  // An invisible username plus a team prefix: the prefix is what everyone reads as your name.
  runRainbowCommand(`extras:username ${emptyUsername()}`)
  runRainbowCommand(`minecraft:team add ${state.rainbow.team}`)
  runRainbowCommand(`minecraft:team join ${state.rainbow.team} ${uuidSelector(getPlayerUuid())}`)

  state.rainbow.enabled = true
  addTimer(setInterval(rainbowTick, getNumberSetting('rainbowInterval', 50, 20, 5000)))
}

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

const rainbowTick = () => {
  const bot = getBot()
  if (state.finished || !state.rainbow.enabled || !state.rainbow.team) return
  if (!bot || !bot.entity) return

  // If the core is still working through the last update there is no point queueing more.
  if (state.core.enabled && state.core.queue.length > 4) return

  const displayName = state.rainbow.displayName ?? bot.username ?? ''
  const increment = (360 / Math.max(displayName.length, 20)) | 0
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
