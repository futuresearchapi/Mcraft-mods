//@ts-check
import { registerCommand } from './registry.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerHelpCommand = () => {
  registerCommand('help', '.help [command]', 'List client commands', (raw) => {
    const search = raw.trim().toLowerCase()
    if (search) {
      const command = state.commands.get(search)
      if (!command) return printError(`Unknown client command: ${search}`)
      return printChat({ text: `${command.usage} — ${command.description}`, color: 'gray' })
    }
    printChat({ text: 'ChipmunkMod client commands:', color: 'green' })
    for (const [, command] of [...state.commands.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      printChat({ text: `${command.usage} — ${command.description}`, color: 'gray' })
    }
  })
}
