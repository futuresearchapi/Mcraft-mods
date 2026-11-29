//@ts-check
import { printError } from '../output.js'
import { getCommandPrefix } from '../settings.js'
import { state } from '../state.js'

export const registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run })
}


/**
 * @param {string} input
 */
export const runClientCommand = (input) => {
  const trimmed = input.trim()
  if (!trimmed) return
  const [name, ...rest] = trimmed.split(/\s+/)
  const command = state.commands.get(name.toLowerCase())
  if (!command) {
    return printError(`Unknown client command: ${name}. Type ${getCommandPrefix()}help for the command list`)
  }
  try {
    const result = command.run(rest.join(' '), rest)
    if (result && typeof result.catch === 'function') result.catch(error => printError(String(error?.message ?? error)))
  } catch (error) {
    printError(String(error?.message ?? error))
  }
}
