//@ts-check
import { getBot, sendCommand } from './output.js'
import { hasServerCommand } from './serverCommands.js'
import { getBoolSetting, getStringSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// self care
// ---------------------------------------------------------------------------

export const canUseGameMasterBlocks = () => state.opKnown || getBot()?.game?.gameMode === 'creative'

export const selfCareTick = () => {
  const bot = getBot()
  if (!bot || !bot.entity || state.finished) return

  const failures = state.selfCare.failures
  const skin = getStringSetting('autoSkinUsername', 'off')
  const prefix = getStringSetting('autoPrefix', 'off')

  if (!state.opKnown && getBoolSetting('selfCareOp', true) && hasServerCommand('op') && (failures.op ?? 0) < 3) {
    sendCommand('op @s[type=player]')
  } else if (bot.game?.gameMode !== state.selfCare.targetGameMode && getBoolSetting('selfCareGameMode', true) && (failures.gamemode ?? 0) < 3) {
    sendCommand(`gamemode ${state.selfCare.targetGameMode}`)
  } else if (!state.selfCare.isCommandSpyEnabled && getBoolSetting('selfCareCspy', true) && hasServerCommand('c') && (failures.cspy ?? 0) < 3) {
    sendCommand('c on')
  } else if (!state.selfCare.hasSkin && hasServerCommand('skin') && skin !== '' && skin.toLowerCase() !== 'off' && (failures.skin ?? 0) < 3) {
    sendCommand(`skin ${skin}`)
  } else if (!state.selfCare.hasPrefix && hasServerCommand('prefix') && prefix !== '' && prefix.toLowerCase() !== 'off' && (failures.prefix ?? 0) < 3) {
    sendCommand(`prefix ${prefix}`)
  }
}

export const selfCareCleanup = () => {
  state.selfCare.hasSkin = false
  state.selfCare.hasPrefix = false
  state.selfCare.isCommandSpyEnabled = false
  state.selfCare.failures = {}
}
