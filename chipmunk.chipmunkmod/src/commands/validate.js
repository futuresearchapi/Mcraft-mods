//@ts-check
import { BOT_SCHEMES } from '../botValidation.js'
import { registerCommand } from './registry.js'
import { printError } from '../output.js'

export const registerValidateCommand = () => {
  registerCommand('validate', '.validate hbot|sbot|chomens|nitori|qilk|nbot|kittycorp <command>', 'Validate a bot command', (raw) => {
    const [schemeName, ...rest] = raw.trim().split(/\s+/)
    const scheme = BOT_SCHEMES[String(schemeName).toLowerCase()]
    const command = rest.join(' ')
    if (!scheme || !command) return printError('Usage: .validate <bot> <command>')
    Promise.resolve()
      .then(() => scheme(command))
      .catch(error => printError(String(error?.message ?? error)))
  })
}
