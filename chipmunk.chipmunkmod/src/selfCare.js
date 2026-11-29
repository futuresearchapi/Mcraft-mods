//@ts-check
import { coreIsSingleBlock, coreRun, coreStatus } from './commandCore.js'
import { canUseGameMasterBlocks, getBot, sendCommand } from './output.js'
import { hasServerCommand } from './serverCommands.js'
import { getBoolSetting, getStringSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// self care
//
// Port of SelfCare.java: every client tick, re-apply what the server forgot —
// op, gamemode, CommandSpy, skin and prefix — in that order.
// ---------------------------------------------------------------------------

export { canUseGameMasterBlocks }

export const selfCareTick = () => {
  const bot = getBot()
  if (!bot || !bot.entity || state.finished) return

  const skin = getStringSetting('autoSkinUsername', 'off')
  const prefix = getStringSetting('autoPrefix', 'off')
  const uuid = bot.player?.uuid ?? bot.entity.uuid ?? ''

  if (!state.opKnown && getBoolSetting('selfCareOp', true) && hasServerCommand('op')) {
    sendCommand('op @s[type=player]')
  } else if (bot.game?.gameMode !== state.selfCare.targetGameMode && getBoolSetting('selfCareGameMode', true)) {
    // ViaVersion turns the gamemode command into `/gamemode <mode>` for the server.
    sendCommand(`gamemode ${state.selfCare.targetGameMode}`)
  } else if (!state.selfCare.isCommandSpyEnabled && getBoolSetting('selfCareCspy', true) && hasServerCommand('c')) {
    // CommandSpy through the core shows other players' commands without a chat command.
    if (
      coreIsSingleBlock()
      || !coreStatus().ready
      || !state.core.runFillCommand
      || !canUseGameMasterBlocks()
    ) {
      sendCommand('c on')
    } else {
      coreRun(`c ${uuid} on`)
    }
  } else if (!state.selfCare.hasSkin && hasServerCommand('skin') && skin && skin.toLowerCase() !== 'off') {
    sendCommand(`skin ${skin}`)
  } else if (!state.selfCare.hasPrefix && hasServerCommand('prefix') && prefix && prefix.toLowerCase() !== 'off') {
    sendCommand(`prefix ${prefix}`)
  }
}

export const selfCareCleanup = () => {
  state.selfCare.hasSkin = false
  state.selfCare.hasPrefix = false
  state.selfCare.isCommandSpyEnabled = false
  state.selfCare.failures = {}
}
