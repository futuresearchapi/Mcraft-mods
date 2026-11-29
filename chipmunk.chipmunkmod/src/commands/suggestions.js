//@ts-check
import { printChat, printError } from '../output.js'
import { botPrefix, printSuggestionsStatus, requestSuggestions } from '../suggestions.js'
import { state } from '../state.js'
import { registerCommand } from './registry.js'

const USAGE = '.suggestions [status|request|list]'

export const registerSuggestionsCommand = () => {
  registerCommand('suggestions', USAGE, 'ChomeNS bot command suggestions (Tab completion)', (raw) => {
    const [subcommand] = raw.trim().split(/\s+/)

    switch ((subcommand || 'status').toLowerCase()) {
      case 'request': {
        if (!state.suggestions.botSelector) return printError('No ChomeNS bot selector yet: the bot has not spoken on this server.')
        if (!requestSuggestions()) return printError('Could not ask the bot for its commands')
        return printChat('Requested the bot command list')
      }
      case 'list': {
        const { commands } = state.suggestions
        if (!commands.length) return printError('No bot commands yet')
        for (const command of commands) {
          printChat({
            text: `${botPrefix()}${command.name} (${command.trustLevel}${command.aliases.length ? `, aliases: ${command.aliases.join(', ')}` : ''})`,
            color: 'gray',
          })
        }
        return
      }
      default:
        printSuggestionsStatus()
    }
  })
}
