//@ts-check
import { registerAttestCommand } from './attest.js'
import { registerAutoprefixCommand } from './autoprefix.js'
import { registerAutoskinCommand } from './autoskin.js'
import { registerCloopCommand } from './cloop.js'
import { registerCoreCommand } from './core.js'
import { registerCustomchatCommand } from './customchat.js'
import { registerEvalCommand } from './eval.js'
import { registerFilterCommand } from './filter.js'
import { registerHelpCommand } from './help.js'
import { registerItemCommand } from './item.js'
import { registerKickCommand } from './kick.js'
import { registerMusicCommand } from './music.js'
import { registerPrefixCommand } from './prefix.js'
import { registerRainbownameCommand } from './rainbowname.js'
import { registerReloadConfigCommand } from './reloadconfig.js'
import { registerSayCommand } from './say.js'
import { registerSelfcareCommand } from './selfcare.js'
import { registerSuggestionsCommand } from './suggestions.js'
import { registerTestCommand } from './test.js'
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
  registerKickCommand()
  registerFilterCommand()
  registerValidateCommand()
  registerSuggestionsCommand()
  registerTestCommand()
  registerReloadConfigCommand()
}
