//@ts-check
import { chatSend } from '../output.js'
import { registerCommand } from './registry.js'

export const registerEchoCommand = () => {
  registerCommand('echo', 'c.echo <message>', 'Send a message, or a command when it starts with /', (raw) => {
    const message = raw.trim()
    if (message) chatSend(message)
  })
}
