//@ts-check
import { registerAttestCommand } from './attest.js'
import { registerAutoprefixCommand } from './autoprefix.js'
import { registerAutoskinCommand } from './autoskin.js'
import { registerCloopCommand } from './cloop.js'
import { registerCoreCommand } from './core.js'
import { registerCustomchatCommand } from './customchat.js'
import { registerEvalCommand } from './eval.js'
import { registerHelpCommand } from './help.js'
import { registerItemCommand } from './item.js'
import { registerMusicCommand } from './music.js'
import { registerPrefixCommand } from './prefix.js'
import { registerRainbownameCommand } from './rainbowname.js'
import { registerReloadConfigCommand } from './reloadconfig.js'
import { registerRtpCommand } from './rtp.js'
import { registerSayCommand } from './say.js'
import { registerSelfcareCommand } from './selfcare.js'
import { registerSitCommand } from './sit.js'
import { registerSuggestionsCommand } from './suggestions.js'
import { registerTestCommand } from './test.js'
import { registerUuidCommand } from './uuid.js'
import { registerValidateCommand } from './validate.js'

export const registerCommands = () => {
  registerHelpCommand()
  registerPrefixCommand()
  registerSayCommand()
  registerCloopCommand()
  registerAutoprefixCommand()
  registerAutoskinCommand()
  registerSelfcareCommand()
  registerCustomchatCommand()
  registerRainbownameCommand()
  registerAttestCommand()
  registerMusicCommand()
  registerCoreCommand()
  registerEvalCommand()
  registerItemCommand()
  registerSitCommand()
  registerRtpCommand()
  registerUuidCommand()
  registerValidateCommand()
  registerSuggestionsCommand()
  registerTestCommand()
  registerReloadConfigCommand()
}
