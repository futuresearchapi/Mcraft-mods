//@ts-check
import { getBot, sendMessage } from './output.js'
import { getStringSetting } from './settings.js'

// ---------------------------------------------------------------------------
// bot validation
//
// Port of ValidationModule, SkiBot's two schemes:
//  - chomens: sha256(uuid + command + floor(now / 5000) + key), 16 hex chars,
//    sent as `*<command> <hash> <arguments>`;
//  - nitoribot: sha256(floor(now / 2000) + key), 16 hex chars, sent as
//    `~<command> <hash> <arguments>`.
// ---------------------------------------------------------------------------

const encoder = new TextEncoder()

const toHex = (bytes) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')

const sha256 = async (text) => {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('SHA-256 is unavailable in this browser context')
  const digest = await subtle.digest('SHA-256', encoder.encode(text))
  return toHex(new Uint8Array(digest))
}

const getUuid = () => {
  const bot = getBot()
  return bot?.player?.uuid ?? bot?.entity?.uuid ?? ''
}

const requireKey = (key, scheme) => {
  if (!key) throw new Error(`Set the "${scheme}" mod setting before using c.validate ${scheme}`)
}

/** Split `command …` into the command name and its arguments. */
const split = (command) => {
  const parts = String(command ?? '').trim().split(/\s+/).filter(Boolean)
  const [name, ...rest] = parts
  if (!name) throw new Error('Usage: c.validate <chomens|nitoribot> <command>')
  return { name, arguments: rest.join(' ') }
}

export const validateChomens = async (command) => {
  const key = getStringSetting('chomensValidationKey', '')
  requireKey(key, 'chomensValidationKey')
  const prefix = getStringSetting('chomensValidationPrefix', '*')
  const { name, arguments: rest } = split(command)

  const full = rest ? `${name} ${rest}` : name
  const time = Math.floor(Date.now() / 5000)
  const hash = (await sha256(`${getUuid()}${full}${time}${key}`)).slice(0, 16)

  sendMessage(`${prefix}${name} ${hash} ${rest}`.trimEnd())
}

export const validateNitoribot = async (command) => {
  const key = getStringSetting('nitoribotValidationKey', '')
  requireKey(key, 'nitoribotValidationKey')
  const prefix = getStringSetting('nitoribotValidationPrefix', '~')
  const { name, arguments: rest } = split(command)

  const time = Math.floor(Date.now() / 2000)
  const hash = (await sha256(`${time}${key}`)).slice(0, 16)

  sendMessage(`${prefix}${name} ${hash} ${rest}`.trimEnd())
}

export const VALIDATION_SCHEMES = {
  chomens: validateChomens,
  nitoribot: validateNitoribot,
}
