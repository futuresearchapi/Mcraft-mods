//@ts-check
import { coreRun, coreIsKaboom } from './commandCore.js'
import { chatSend, sendCommand, sendMessage } from './output.js'

// ---------------------------------------------------------------------------
// chat
//
// Port of SkiBot's ChatModule: one place to send a chat line, send a command, or
// send a tellraw through the command core (which is how SkiBot's own feedback is
// printed and how it asks the ChomeNS bot for its command list).
// ---------------------------------------------------------------------------

export const TELLRAW_COMMAND = 'minecraft:tellraw'

/** `ChatModule.send`: `/` means command, everything else is a chat message. */
export const send = chatSend

/** `ChatModule.message`: a plain chat message, never a command. */
export const message = (text) => sendMessage(text)

/** `ChatModule.command`: a server command, without the leading slash. */
export const command = (text) => sendCommand(String(text ?? '').replace(/^\//, ''))

/** `ChatModule.tellraw`: tellraw through the core, chat command as a fallback. */
export const tellraw = (selector, component) => {
  const prefix = coreIsKaboom() ? 'minecraft:tellraw' : 'tellraw'
  const text = `${prefix} ${selector} ${JSON.stringify(component)}`
  if (coreRun(text)) return true
  return sendCommand(text)
}
