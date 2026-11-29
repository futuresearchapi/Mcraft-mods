//@ts-check
import { printChat } from '../output.js'
import { registerCommand } from './registry.js'

export const registerTestCommand = () => {
  registerCommand('test', '.test', 'Print a test message', () => {
    printChat('Hello, world!')
  })
}
