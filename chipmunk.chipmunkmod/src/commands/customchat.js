//@ts-check
import { registerCommand } from './registry.js'
import { parseJson } from '../customChat.js'
import { printChat, printError } from '../output.js'
import { state } from '../state.js'

export const registerCustomchatCommand = () => {
  registerCommand('customchat', '.customchat enabled|onlyUseWhenNecessary <true|false> | format <json>', 'Configure custom chat', (raw) => {
    const [option, ...rest] = raw.trim().split(/\s+/)
    switch ((option ?? '').toLowerCase()) {
      case 'enabled': {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
        state.settings.customChatEnabled = enabled
        state.customChat.tellrawBlocked = false
        return printChat(`Custom chat is now ${enabled ? 'on' : 'off'}`)
      }
      case 'onlyusewhennecessary': {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
        state.settings.customChatOnlyWhenNecessary = enabled
        return printChat(enabled ? 'Custom chat now only gets used when necessary' : 'Custom chat now always get used')
      }
      case 'format': {
        const format = rest.join(' ')
        if (parseJson(format) === undefined) return printError('The format must be a JSON text component')
        state.settings.customChatFormat = format
        return printChat({ text: 'Set the custom chat format to:', color: 'gray' })
      }
      default:
        return printError('Usage: .customchat enabled|onlyUseWhenNecessary <true|false> | format <json>')
    }
  })
}
