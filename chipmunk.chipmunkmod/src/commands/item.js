//@ts-check
import { registerCommand } from './registry.js'
import { getBot, printChat, printError, sendCommand } from '../output.js'

export const registerItemCommand = () => {
  registerCommand('item', '.item <item> [count]', 'Replace your held item', (raw) => {
    const [spec, count] = raw.trim().split(/\s+/)
    if (!spec) return printError('Usage: .item <item[with components]> [count]')
    const slot = getBot()?.quickBarSlot ?? 0
    const amount = Number.parseInt(count ?? '1', 10)
    const total = Number.isFinite(amount) && amount > 0 ? Math.min(amount, 64) : 1
    sendCommand(`item replace entity @s hotbar.${slot} with ${spec} ${total}`)
    printChat(`Replaced your held item with ${total} ${spec}`)
  })
}
