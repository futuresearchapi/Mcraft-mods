//@ts-check
import { md5 } from './crypto/md5.js'

const encoder = new TextEncoder()

/**
 * Java's `UUID.nameUUIDFromBytes`: an MD5 name-based (version 3) UUID, which is the UUID a server
 * in offline mode gives a player (`OfflinePlayer:<name>`).
 * @param {string} name
 */
export const offlineUuid = (name) => {
  const digest = md5(encoder.encode(`OfflinePlayer:${name}`))
  digest[6] = (digest[6] & 0x0f) | 0x30
  digest[8] = (digest[8] & 0x3f) | 0x80
  const hex = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * @param {any} uuid
 * @returns {string | null} the UUID in dashed lowercase form, or null when it is not a UUID
 */
export const normalizeUuid = (uuid) => {
  const hex = String(uuid ?? '').trim().toLowerCase().replace(/[^0-9a-f]/g, '')
  if (hex.length !== 32) return null
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
