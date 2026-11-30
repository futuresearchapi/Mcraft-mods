//@ts-check
import { coreRunOrChat } from './commandCore.js'
import { getBot, sendCommand } from './output.js'
import { getBoolSetting } from './settings.js'
import { hasServerCommand } from './serverCommands.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// self care
//
// Port of SelfcareModule: once a second, re-apply the first thing the server
// forgot, in SkiBot's order — op, gamemode, mute, CommandSpy, username, prefix,
// nickname, god.
//
// The one change: SkiBot fires its chain every second unconditionally, so a
// server that ignores one of these commands is asked again every second. This
// port keeps a 10-second per-action cooldown so a refused action cannot turn
// into a command flood (and a kick).
// ---------------------------------------------------------------------------

const ACTION_COOLDOWN_MS = 10_000

const MODULE_SETTINGS = {
  op: 'selfCareOp',
  gamemode: 'selfCareGameMode',
  cspy: 'selfCareCspy',
  mute: 'selfCareMute',
  god: 'selfCareGod',
  nickname: 'selfCareNickname',
  prefix: 'selfCarePrefix',
  username: 'selfCareUsername',
}

export const selfCareModules = Object.keys(MODULE_SETTINGS)

/**
 * Turn a module on or off. SkiBot's `c.selfcare <module>` toggles; pass a value
 * to set it explicitly.
 * @param {string} module
 * @param {boolean | null} [value]
 */
export const setSelfCare = (module, value = null) => {
  const key = MODULE_SETTINGS[module]
  if (!key) return null
  const next = value === null ? !getBoolSetting(key, true) : value
  state.settings[key] = next
  return next
}

const canAct = (action) => {
  const last = state.selfCare.cooldowns[action] ?? 0
  return Date.now() - last >= ACTION_COOLDOWN_MS
}

const act = (action) => {
  state.selfCare.cooldowns[action] = Date.now()
}

/** SkiBot's `core.runCommand(...)` calls, with a chat fallback this client needs. */
const run = (command) => coreRunOrChat(command)

export const selfCareTick = () => {
  const bot = getBot()
  if (!bot || !bot.entity || state.finished) return

  const uuid = bot.player?.uuid ?? bot.entity?.uuid ?? ''
  const name = bot.username ?? ''
  const selfCare = state.selfCare
  const gameMode = bot.game?.gameMode ?? state.gameMode

  if (selfCare.opLevel < 2 && getBoolSetting('selfCareOp', true) && canAct('op')) {
    act('op')
    sendCommand('op @s[type=player]')
  } else if (gameMode !== 'creative' && getBoolSetting('selfCareGameMode', true) && canAct('gamemode')) {
    act('gamemode')
    sendCommand('gamemode creative')
  } else if (selfCare.muted && getBoolSetting('selfCareMute', true) && canAct('mute')) {
    act('mute')
    run(`essentials:unmute ${uuid}`)
  } else if (!selfCare.commandSpy && getBoolSetting('selfCareCspy', true) && canAct('cspy')) {
    act('cspy')
    run(`commandspy ${uuid} on`)
  } else if (selfCare.usernameChanged && getBoolSetting('selfCareUsername', true) && canAct('username')) {
    act('username')
    sendCommand(`username ${name}`)
  } else if (selfCare.rankChanged && getBoolSetting('selfCarePrefix', true) && canAct('prefix')) {
    act('prefix')
    sendCommand('prefix off')
  } else if (selfCare.nicknameChanged && getBoolSetting('selfCareNickname', true) && canAct('nickname')) {
    act('nickname')
    run(`essentials:nick ${uuid} off`)
  } else if (!selfCare.god && getBoolSetting('selfCareGod', true) && canAct('god')) {
    act('god')
    run(`essentials:god ${name} on`)
  }
}

// ---------------------------------------------------------------------------
// what the modules watch
// ---------------------------------------------------------------------------

const OP_NOW = /you are now (a server operator|op)/i
const OP_GONE = /you are no longer (a server operator|op)/i

/** `PermissionSelfcare` / `MuteSelfcare` / `CommandSpySelfcare` / `GodSelfcare`. */
/** @param {string} text */
export const trackSelfCareMessage = (text) => {
  const value = String(text ?? '')
  if (!value) return

  if (value.startsWith('You have been muted')) state.selfCare.muted = true
  else if (value === 'You have been unmuted.') state.selfCare.muted = false
  else if (value === 'Successfully enabled CommandSpy') state.selfCare.commandSpy = true
  else if (value === 'Successfully disabled CommandSpy') state.selfCare.commandSpy = false
  else if (value === 'God mode enabled.') state.selfCare.god = true
  else if (value === 'God mode disabled.') state.selfCare.god = false
  else if (OP_NOW.test(value)) state.selfCare.opLevel = 4
  else if (OP_GONE.test(value)) state.selfCare.opLevel = 0
}

const SECTION_SIGN = /§./g
const OP_PREFIX = '[OP]'
const DEOP_PREFIX = '[DeOP]'

/** @param {any} component */
const componentText = (component) => {
  if (component === null || component === undefined) return ''
  if (typeof component === 'string') return component
  if (typeof component !== 'object') return ''
  let text = ''
  if (typeof component.text === 'string') text += component.text
  if (Array.isArray(component.extra)) text += component.extra.map(componentText).join('')
  return text
}

const plain = (component) => componentText(component).replace(SECTION_SIGN, '').trim()

/**
 * `DisplayNameSelfcare`: the tab-list display name is `[OP] nickname`; a DeOP
 * prefix or the plain username means nothing to fix. The nickname is the last
 * child and counts as changed when it is not the username.
 * @param {string} displayName
 * @param {string} username
 */
export const updateDisplayName = (displayName, username) => {
  if (!displayName || !username) return
  const json = displayName.json ?? displayName
  const children = Array.isArray(json.extra) ? json.extra : []
  const prefix = children.length ? plain(children[0]) : ''
  const nickname = children.length ? plain(children[children.length - 1]) : plain(json)

  if (prefix === DEOP_PREFIX || nickname === username) {
    state.selfCare.rankChanged = false
    state.selfCare.nicknameChanged = false
    return
  }

  state.selfCare.rankChanged = prefix !== OP_PREFIX
  state.selfCare.nicknameChanged = nickname !== username
}

/** `GamemodeSelfcare`: keep the game mode in step with the game event. */
/** @param {any} bot */
export const trackGameMode = (bot) => {
  const gameMode = bot?.game?.gameMode
  if (typeof gameMode === 'string') state.gameMode = gameMode
}

/**
 * `UsernameSelfcare`: the tab-list name differs from the login profile name.
 * An MCraft mod cannot change the session username, so this stays false unless
 * the server itself renamed the bot.
 * @param {any} bot
 */
export const trackUsername = (bot) => {
  const profileName = bot?.profile?.name ?? bot?.username
  state.selfCare.usernameChanged = Boolean(profileName && bot?.username && profileName !== bot.username)
}

export const selfCareCleanup = () => {
  state.selfCare.opLevel = 0
  state.selfCare.muted = false
  state.selfCare.commandSpy = false
  state.selfCare.god = false
  state.selfCare.nicknameChanged = false
  state.selfCare.rankChanged = false
  state.selfCare.usernameChanged = false
  state.selfCare.cooldowns = {}
  state.gameMode = null
}

export { hasServerCommand }
