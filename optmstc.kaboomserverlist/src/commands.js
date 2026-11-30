//@ts-check
import { printChat, printError } from './output.js'
import {
  addressEntry,
  apiUrl,
  displayEntries,
  entryLine,
  findEntry,
  join,
  refresh,
  searchEntries,
} from './serverList.js'
import { getCommandPrefix } from './settings.js'
import { state } from './state.js'
import { openPanel } from './ui.js'

// ---------------------------------------------------------------------------
// .ksl
// ---------------------------------------------------------------------------

const USAGE = 'ksl [list [count]|search <text>|join <number|address|name>|refresh|status|api <url>|ui]'

const ago = (ms) => {
  if (!ms) return 'never'
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (seconds < 90) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  return minutes < 90 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`
}

export const registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run })
}

export const runClientCommand = (input) => {
  const trimmed = input.trim()
  if (!trimmed) return
  const [name, ...rest] = trimmed.split(/\s+/)
  const command = state.commands.get(name.toLowerCase())
  if (!command) {
    printError(`Unknown client command: ${name}. Type ${getCommandPrefix()}ksl help for the command list`)
    return
  }
  try {
    const result = command.run(rest.join(' '), rest)
    if (result && typeof result.catch === 'function') {
      return result.catch(error => printError(String(error?.message ?? error)))
    }
    return result
  } catch (error) {
    printError(String(error?.message ?? error))
  }
}

const printList = (entries) => {
  if (!entries.length) return printChat('No servers are up right now')
  for (const entry of entries) printChat({ text: entryLine(entry), color: 'gray' })
}

export const registerCommands = () => {
  registerCommand('ksl', USAGE, 'Kaboom server list', async (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    const argument = rest.join(' ').trim()

    switch ((subcommand ?? 'status').toLowerCase()) {
      case 'status': {
        const updated = state.loadedAt ? `updated ${ago(state.loadedAt)}` : 'never updated'
        printChat(`Kaboom server list: ${state.entries.length} servers up, ${updated}`)
        printChat({ text: `API: ${apiUrl()}`, color: 'gray' })
        if (state.error) printError(`Last refresh failed: ${state.error}`)
        return printChat({ text: `Usage: ${getCommandPrefix()}${USAGE}`, color: 'gray' })
      }

      case 'list': {
        const count = Math.min(Math.max(Number.parseInt(argument, 10) || 10, 1), 50)
        const entries = displayEntries()
        if (!entries.length) return printChat('No servers are up right now')
        printChat(`Kaboom server list (${entries.length} up, showing ${Math.min(count, entries.length)}):`)
        printList(entries.slice(0, count))
        return
      }

      case 'search': {
        if (!argument) return printError(`Usage: ${getCommandPrefix()}ksl search <text>`)
        const matches = searchEntries(argument)
        if (!matches.length) return printChat(`No server matches "${argument}"`)
        printChat(`${matches.length} server(s) match "${argument}":`)
        return printList(matches.slice(0, 20))
      }

      case 'join': {
        if (!argument) return printError(`Usage: ${getCommandPrefix()}ksl join <number|address|name>`)
        const entry = findEntry(argument) ?? addressEntry(argument)
        if (!entry) return printError(`No server matches "${argument}". ${getCommandPrefix()}ksl list shows the numbers`)
        printChat(`Joining ${entry.name} at ${entry.address}`)
        if (!join(entry)) printError('This client cannot navigate to a server')
        return
      }

      case 'refresh': {
        printChat('Refreshing the Kaboom server list')
        const entries = await refresh()
        return printChat(`${entries.length} servers are up`)
      }

      case 'api': {
        if (!argument) return printChat({ text: `API: ${apiUrl()}`, color: 'gray' })
        state.settings.serverListApi = argument
        const entries = await refresh()
        return printChat(`Using ${argument}: ${entries.length} servers are up`)
      }

      case 'ui': {
        if (!openPanel()) return printError('This client has no page to put the panel in')
        return
      }

      case 'help':
        return printChat({ text: `Usage: ${getCommandPrefix()}${USAGE}`, color: 'gray' })

      default:
        return printError(`Usage: ${getCommandPrefix()}${USAGE}`)
    }
  })
}
