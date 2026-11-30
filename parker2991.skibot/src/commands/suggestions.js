//@ts-check
import { printChat } from '../output.js'
import { printSuggestionsStatus, requestSuggestions } from '../suggestions.js'
import { registerCommand } from './registry.js'

export const registerSuggestionsCommand = () => {
  registerCommand('suggestions', 'c.suggestions [status|request]', 'ChomeNS bot command list', (raw) => {
    const [subcommand] = raw.trim().split(/\s+/)
    if ((subcommand ?? 'status').toLowerCase() === 'request') {
      if (requestSuggestions()) return printChat('Asked the bot for its command list')
      return printChat('No bot selector yet: the ChomeNS bot has not spoken on this server.')
    }
    printSuggestionsStatus()
  })
}
