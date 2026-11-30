//@ts-check
import { registerCommand } from './registry.js'
import { getBot, printChat, printError } from '../output.js'
import { normalizeUuid, offlineUuid } from '../uuid.js'

const NAME = /^[A-Za-z0-9_]{1,16}$/

/**
 * The UUID the client knows for a player: your own from the session, anyone else from the tab
 * list. Without a server-side player store (a browser mod has none) an offline-mode UUID can only
 * be derived.
 * @param {string} name
 */
const findPlayer = (name) => {
  const bot = getBot()
  const lower = name.toLowerCase()
  if (String(bot?.username ?? '').toLowerCase() === lower) {
    return bot?.player ?? bot?.players?.[bot?.username] ?? null
  }
  for (const [playerName, player] of Object.entries(bot?.players ?? {})) {
    if (playerName.toLowerCase() === lower) return player
  }
  return null
}

export const registerUuidCommand = () => {
  registerCommand('uuid', '.uuid [name]', 'Resolve a player name to its known and offline-mode UUIDs', (raw, args) => {
    const name = (args[0] ?? '').trim() || getBot()?.username || ''
    if (!name) return printError('Usage: .uuid [name]')
    if (!NAME.test(name)) return printError('That is not a Minecraft name.')

    const known = normalizeUuid(findPlayer(name)?.uuid)
    const derived = offlineUuid(name)

    const parts = [`known: ${known ?? 'unknown'}`, `offline: ${derived}`]
    if (known && known !== derived) parts.push('(online-mode account: offline UUID differs)')
    printChat(`${name} — ${parts.join(' | ')}`)
  })
}
