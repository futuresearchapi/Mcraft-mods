//@ts-check
import { printChat, printError } from '../output.js'
import { getCommandPrefix } from '../settings.js'
import { state } from '../state.js'
import { registerCommand } from './registry.js'

export const registerHelpCommand = () => {
  registerCommand('help', 'c.help [command]', 'List the SkiBot client commands', (raw) => {
    const prefix = getCommandPrefix()
    const search = raw.trim().toLowerCase()
    if (search) {
      const command = state.commands.get(search)
      if (!command) return printError(`Unknown client command: ${search}`)
      return printChat({ text: `${command.usage} — ${command.description}`, color: 'gray' })
    }
    printChat({ text: 'SkiBot client commands (prefix: ' + prefix + '):', color: 'green' })
    for (const [, command] of [...state.commands.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      printChat({ text: `${command.usage} — ${command.description}`, color: 'gray' })
    }
  })
}
