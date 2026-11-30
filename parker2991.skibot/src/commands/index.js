//@ts-check
import { registerCloopCommand } from './cloop.js'
import { registerCoreCommand } from './core.js'
import { registerEchoCommand } from './echo.js'
import { registerHelpCommand } from './help.js'
import { registerPrefixCommand } from './prefix.js'
import { registerRcCommand } from './rc.js'
import { registerReconnectCommand } from './reconnect.js'
import { registerSelfcareCommand } from './selfcare.js'
import { registerSuggestionsCommand } from './suggestions.js'
import { registerValidateCommand } from './validate.js'

/** SkiBot's CommandManagerModule list, plus the MCraft extras (help, prefix). */
export const registerCommands = () => {
  registerHelpCommand()
  registerPrefixCommand()
  registerEchoCommand()
  registerCloopCommand()
  registerCoreCommand()
  registerRcCommand()
  registerReconnectCommand()
  registerSelfcareCommand()
  registerValidateCommand()
  registerSuggestionsCommand()
}
