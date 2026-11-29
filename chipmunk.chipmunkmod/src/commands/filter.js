//@ts-check
import { registerCommand } from './registry.js'
import { cleanPlayerName, emptyFilter, filterServerId, filterSweep, getFilter, isIpAddress, isUuid, loadFilterStore, normalizeFilter, saveFilterStore } from '../filter.js'
import { printChat, printError } from '../output.js'
import { getBoolSetting } from '../settings.js'

export const registerFilterCommand = () => {
  registerCommand('filter', '.filter <status|list|on|off|add|remove|clear|player|uuid|ip|regex|mute> ... [--all]', 'Manage the player filter for this server', (raw) => {
    const tokens = raw.trim().split(/\s+/).filter(Boolean)
    const all = tokens.includes('--all')
    const args = tokens.filter(token => token !== '--all')
    const sub = String(args[0] || 'status').toLowerCase()

    const preview = (items, empty = '(none)') => {
      if (!items?.length) return empty
      const shown = items.slice(0, 12).join(', ')
      return items.length > 12 ? `${shown} (+${items.length - 12} more)` : shown
    }

    const forEachTarget = (update) => {
      getFilter()
      const store = loadFilterStore()
      const ids = all ? Object.keys(store) : [filterServerId()]
      for (const id of ids) {
        store[id] = normalizeFilter(store[id])
        update(store[id])
      }
      saveFilterStore(store)
    }

    const addEntry = (key, value, reason) => {
      const text = String(reason ?? '').trim()
      forEachTarget(filter => {
        if (!filter[key].includes(value)) filter[key].push(value)
        if (text) filter.reasons[value] = text
        else delete filter.reasons[value]
      })
      printChat(`Added filtered ${key === 'players' ? 'player' : key.slice(0, -1)} ${value}${all ? ' on every server' : ''}`)
    }

    const removeEntry = (key, value) => {
      let removed = false
      forEachTarget(filter => {
        const index = filter[key].indexOf(value)
        if (index !== -1) {
          filter[key].splice(index, 1)
          removed = true
        }
        delete filter.reasons[value]
      })
      return removed
    }

    const clearKey = (key) => {
      forEachTarget(filter => {
        filter[key] = []
        if (key !== 'mutes') filter.reasons = {}
      })
      printChat(`Cleared filtered ${key}`)
    }

    const data = getFilter()

    if (sub === 'status') {
      return printChat(
        `filter ${data.enabled !== false ? 'on' : 'off'} | players:${data.players.length} uuids:${data.uuids.length} ips:${data.ips.length} regex:${data.regex ? 'set' : 'none'} mutes:${data.mutes.length} autoKick:${getBoolSetting('filterAutoKick', false) ? 'on' : 'off'}`
      )
    }

    if (sub === 'list') {
      printChat(`Filter ${data.enabled !== false ? 'on' : 'off'} on ${filterServerId()}`)
      printChat({ text: `Players: ${preview(data.players)}`, color: 'gray' })
      printChat({ text: `UUIDs: ${preview(data.uuids)}`, color: 'gray' })
      printChat({ text: `IPs: ${preview(data.ips)}`, color: 'gray' })
      printChat({ text: `Mutes: ${preview(data.mutes)}`, color: 'gray' })
      printChat({ text: `Regex: ${data.regex || '(none)'}`, color: 'gray' })
      return
    }

    if (sub === 'on' || sub === 'off') {
      forEachTarget(filter => { filter.enabled = sub === 'on' })
      return printChat(`Filter ${sub === 'on' ? 'enabled' : 'disabled'}.`)
    }

    if (sub === 'rescan' || sub === 'scan') {
      filterSweep()
      return printChat('Rescanned online players for filter matches.')
    }

    if (sub === 'clear' || sub === 'reset' || sub === 'clearall') {
      forEachTarget(filter => Object.assign(filter, emptyFilter()))
      return printChat('Cleared all filter data (players, uuids, ips, regex, mutes).')
    }

    if (sub === 'clear-uuid' || sub === 'clearuuid') return clearKey('uuids')
    if (sub === 'clear-ip' || sub === 'clearip') return clearKey('ips')
    if (sub === 'clear-mute' || sub === 'clearmute' || sub === 'clear-mutes' || sub === 'clearmutes') return clearKey('mutes')

    if (sub === 'add') {
      const target = String(args[1] ?? '').trim()
      const reason = args.slice(2).join(' ').trim()
      if (!target) return printError('Usage: .filter add <player|uuid|ip> [reason] [--all]')
      if (isUuid(target)) return addEntry('uuids', target, reason)
      if (isIpAddress(target)) return addEntry('ips', target, reason)
      return addEntry('players', cleanPlayerName(target), reason)
    }

    if (sub === 'remove' || sub === 'del' || sub === 'delete') {
      const target = args.slice(1).join(' ').trim()
      if (!target) return printError('Usage: .filter remove <player|uuid|ip>')
      const name = cleanPlayerName(target)
      const removed = removeEntry('players', name) || removeEntry('uuids', target) || removeEntry('ips', target.trim()) || removeEntry('mutes', target)
      return printChat(removed ? `Removed ${target} from filter.` : `Could not find ${target} in filter.`)
    }

    if (sub === 'add-uuid' || sub === 'adduuid') {
      const value = String(args[1] ?? '').trim()
      if (!isUuid(value)) return printError('Usage: .filter add-uuid <uuid> [reason] [--all]')
      return addEntry('uuids', value, args.slice(2).join(' ').trim())
    }
    if (sub === 'remove-uuid' || sub === 'removeuuid') {
      const value = args.slice(1).join(' ').trim()
      if (!value) return printError('Usage: .filter remove-uuid <uuid>')
      return printChat(removeEntry('uuids', value) ? `Removed filtered UUID ${value}` : 'UUID not found.')
    }

    if (sub === 'add-ip' || sub === 'addip') {
      const value = String(args[1] ?? '').trim()
      if (!isIpAddress(value)) return printError('Usage: .filter add-ip <ip> [reason] [--all]')
      return addEntry('ips', value, args.slice(2).join(' ').trim())
    }
    if (sub === 'remove-ip' || sub === 'removeip') {
      const value = args.slice(1).join(' ').trim()
      if (!value) return printError('Usage: .filter remove-ip <ip>')
      return printChat(removeEntry('ips', value) ? `Removed filtered IP ${value}` : 'IP not found.')
    }

    if (sub === 'mute' || sub === 'mutes' || sub === 'unmute' || sub === 'remove-mute') {
      if (sub === 'unmute' || sub === 'remove-mute') {
        const value = args.slice(1).join(' ').trim()
        if (!value) return printError('Usage: .filter unmute <target>')
        return printChat(removeEntry('mutes', value) ? `Removed filter mute ${value}` : 'Mute target not found.')
      }
      const operation = String(args[1] || 'list').toLowerCase()
      if (operation === 'add') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError('Usage: .filter mute add <target>')
        return addEntry('mutes', value, '')
      }
      if (operation === 'remove' || operation === 'del' || operation === 'delete') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError('Usage: .filter mute remove <target>')
        return printChat(removeEntry('mutes', value) ? `Removed filter mute ${value}` : 'Mute target not found.')
      }
      if (operation === 'clear') return clearKey('mutes')
      return printChat(`Filter mutes: ${preview(data.mutes)}`)
    }

    if (sub === 'player' || sub === 'players' || sub === 'name' || sub === 'names') {
      const operation = String(args[1] || 'list').toLowerCase()
      if (operation === 'add') {
        const value = String(args[2] ?? '').trim()
        if (!value) return printError('Usage: .filter player add <name> [reason] [--all]')
        return addEntry('players', cleanPlayerName(value), args.slice(3).join(' ').trim())
      }
      if (operation === 'remove' || operation === 'del' || operation === 'delete') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError('Usage: .filter player remove <name>')
        return printChat(removeEntry('players', cleanPlayerName(value)) ? `Removed filtered player ${cleanPlayerName(value)}` : 'Player not found.')
      }
      if (operation === 'clear') return clearKey('players')
      return printChat(`Filtered players: ${preview(data.players)}`)
    }

    if (sub === 'uuid' || sub === 'uuids' || sub === 'ip' || sub === 'ips') {
      const key = sub.startsWith('uuid') ? 'uuids' : 'ips'
      const operation = String(args[1] || 'list').toLowerCase()
      if (operation === 'add') {
        const value = String(args[2] ?? '').trim()
        if (!value) return printError(`Usage: .filter ${key === 'uuids' ? 'uuid' : 'ip'} add <value> [reason] [--all]`)
        if (key === 'uuids' && !isUuid(value)) return printError(`Not a UUID: ${value}`)
        if (key === 'ips' && !isIpAddress(value)) return printError(`Not an IP: ${value}`)
        return addEntry(key, value, args.slice(3).join(' ').trim())
      }
      if (operation === 'remove' || operation === 'del' || operation === 'delete') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError(`Usage: .filter ${key === 'uuids' ? 'uuid' : 'ip'} remove <value>`)
        return printChat(removeEntry(key, value) ? `Removed ${value}` : 'Not found.')
      }
      if (operation === 'clear') return clearKey(key)
      return printChat(`${key === 'uuids' ? 'Filtered UUIDs' : 'Filtered IPs'}: ${preview(data[key])}`)
    }

    if (sub === 'regex') {
      const operation = String(args[1] || 'show').toLowerCase()
      if (operation === 'set') {
        const pattern = args.slice(2).join(' ').trim()
        if (!pattern) return printError('Usage: .filter regex set <pattern>')
        try {
          new RegExp(pattern)
        } catch (error) {
          return printError('Invalid regex.')
        }
        forEachTarget(filter => { filter.regex = pattern })
        return printChat(`Filter regex set to ${pattern}`)
      }
      if (operation === 'remove' || operation === 'clear' || operation === 'off') {
        forEachTarget(filter => { filter.regex = null })
        return printChat('Filter regex removed.')
      }
      return printChat(`Filter regex: ${getFilter().regex || '(none)'}`)
    }

    return printError('Usage: .filter <status|list|on|off|add|remove|clear|player|uuid|ip|regex|mute> ... [--all]')
  })
}
