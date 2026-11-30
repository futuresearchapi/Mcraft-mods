//@ts-check
import { printError } from '../output.js'
import { VALIDATION_SCHEMES } from '../validation.js'
import { registerCommand } from './registry.js'

export const registerValidateCommand = () => {
  registerCommand('validate', 'c.validate <chomens|nitoribot> <command>', 'Send a hash-signed bot command', (raw) => {
    const [schemeName, ...rest] = raw.trim().split(/\s+/)
    const scheme = VALIDATION_SCHEMES[String(schemeName ?? '').toLowerCase()]
    const command = rest.join(' ')
    if (!scheme || !command) return printError('Usage: c.validate <chomens|nitoribot> <command>')
    Promise.resolve()
      .then(() => scheme(command))
      .catch(error => printError(String(error?.message ?? error)))
  })
}
