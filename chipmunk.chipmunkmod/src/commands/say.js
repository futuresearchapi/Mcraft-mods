//@ts-check
import { registerCommand } from './registry.js'
import { printError, sendPlainChat } from '../output.js'

export const registerSayCommand = () => {
  registerCommand('say', '.say <message>', 'Send a chat message without custom chat', (raw) => {
    if (!raw) return printError('Usage: .say <message>')
    sendPlainChat(raw)
  })
}
