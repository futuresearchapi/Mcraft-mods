//@ts-check
import { getBot, sendPlainChat } from './output.js'
import { getPlayerUuid } from './rainbowName.js'
import { canUseGameMasterBlocks } from './selfCare.js'
import { getBoolSetting, getStringSetting } from './settings.js'
import { base64ToBytes } from './storage.js'

// ---------------------------------------------------------------------------
// bot validation (port of BotValidationUtilities)
// ---------------------------------------------------------------------------

const stripColorCodes = (text) => text.replace(/&[0-9a-fklmnorx]/gi, '')

export const encoder = new TextEncoder()

const sha256 = async (text) => {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('SHA-256 is unavailable in this browser context')
  const digest = await subtle.digest('SHA-256', encoder.encode(text))
  return new Uint8Array(digest)
}

/** RFC 1321 MD5, used by the sbot validation scheme. */
const md5 = (bytes) => {
  const shifts = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]
  const constants = new Uint32Array(64)
  for (let i = 0; i < 64; i++) constants[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32)

  const totalLength = (((bytes.length + 8) >> 6) + 1) * 64
  const buffer = new Uint8Array(totalLength)
  buffer.set(bytes)
  buffer[bytes.length] = 0x80

  const view = new DataView(buffer.buffer)
  const bitLength = bytes.length * 8
  view.setUint32(totalLength - 8, bitLength >>> 0, true)
  view.setUint32(totalLength - 4, Math.floor(bitLength / 2 ** 32), true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let offset = 0; offset < totalLength; offset += 64) {
    const words = new Uint32Array(16)
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, true)

    let a = a0
    let b = b0
    let c = c0
    let d = d0

    for (let i = 0; i < 64; i++) {
      let f
      let g
      if (i < 16) {
        f = (b & c) | (~b & d)
        g = i
      } else if (i < 32) {
        f = (d & b) | (~d & c)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = b ^ c ^ d
        g = (3 * i + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * i) % 16
      }
      f = (f + a + constants[i] + words[g]) >>> 0
      a = d
      d = c
      c = b
      b = (b + ((f << shifts[i]) | (f >>> (32 - shifts[i])))) >>> 0
    }

    a0 = (a0 + a) >>> 0
    b0 = (b0 + b) >>> 0
    c0 = (c0 + c) >>> 0
    d0 = (d0 + d) >>> 0
  }

  const digest = new Uint8Array(16)
  const digestView = new DataView(digest.buffer)
  digestView.setUint32(0, a0, true)
  digestView.setUint32(4, b0, true)
  digestView.setUint32(8, c0, true)
  digestView.setUint32(12, d0, true)
  return digest
}

const md5Bytes = (text) => md5(encoder.encode(text))

/** BigInteger(1, digest[0..4]).toString(36) */
const firstFourBytesToBase36 = (digest) => {
  let value = 0n
  for (let i = 0; i < 4; i++) value = (value << 8n) | BigInt(digest[i] ?? 0)
  return value.toString(36)
}

const toHex = (digest) => Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')

export const BOT_SCHEMES = {
  async hbot (command) {
    const key = getStringSetting('hbotKey', '')
    requireKey(key, 'hbot')
    const time = String(Math.floor(Date.now() / 10000))
    const input = `#${stripColorCodes(command)};${getPlayerUuid()};${time};${key}`
    const digest = await sha256(input)
    sendPlainChat(`#${command} ${firstFourBytesToBase36(digest)}`)
  },

  async sbot (command) {
    const key = getStringSetting('sbotKey', '')
    requireKey(key, 'sbot')
    const time = String(Math.floor(Date.now() / 20000))
    const username = getBot()?.username ?? ''
    const input = `:${stripColorCodes(command)};${username};${time};${key}`
    const digest = md5Bytes(input)
    sendPlainChat(`:${command} ${firstFourBytesToBase36(digest)}`)
  },

  async chomens (command) {
    const key = getStringSetting('chomensKey', '')
    requireKey(key, 'chomens')
    const arguments_ = command.split(' ')
    const joinedInput = command.trim().split(/\s+/).join(' ')
    const digest = await sha256(`${getPlayerUuid()}${joinedInput}${String(Math.floor(Date.now() / 5000))}${key}`)
    let hash = toHex(digest).slice(0, 16)

    const sectionSign = getBoolSetting('customChatEnabled', true) && canUseGameMasterBlocks()
    if (sectionSign) hash = hash.split('').map(letter => `§${letter}`).join('')

    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`*${arguments_[0]} ${hash}${sectionSign ? '§r' : ''} ${rest}`)
  },

  async nitori (command) {
    const key = getStringSetting('nitoriKey', '')
    requireKey(key, 'nitori')
    const arguments_ = command.split(' ')
    const time = Math.floor(Date.now() / 2000)
    const digest = await sha256(`${time}${key}`)
    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`~${arguments_[0]} ${toHex(digest).slice(0, 16)} ${rest}`)
  },

  async qilk (command) {
    const key = getStringSetting('qilkKey', '')
    requireKey(key, 'qilk')
    const arguments_ = command.split(' ')
    const time = Math.floor(Date.now() / 2000)
    const input = `uwu:${key}:${getPlayerUuid()}:${arguments_[0]}:${time}`
    const digest = await sha256(input)
    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`>${arguments_[0]} ${toHex(digest)} ${rest}`)
  },

  async nbot (command) {
    const key = getStringSetting('nbotKey', '')
    requireKey(key, 'nbot')
    const arguments_ = command.split(' ')
    const time = Math.floor(Date.now() / 250)
    const digest = await sha256(`ThisCodeIsRaw;${getPlayerUuid()};${time};${key}`)
    const prefixed = new Uint8Array(digest.length + 1)
    prefixed.set(digest, 1)
    const base36 = BigInt(`0x${toHex(prefixed)}`).toString(36)
    const hash = base36.length > 16 ? base36.slice(0, 16) : base36
    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`?${arguments_[0]} ${hash} ${rest}`)
  },

  async kittycorp (command) {
    const key = getStringSetting('kittycorpKey', '')
    requireKey(key, 'kittycorp')
    const time = String(Math.floor(Date.now() / 10000))
    const input = `^${stripColorCodes(command)};${time};${key}`
    const digest = await sha256(input)
    sendPlainChat(`^${command} ${firstFourBytesToBase36(digest)}`)
  },
}

const requireKey = (key, scheme) => {
  if (!key) throw new Error(`Set the "${scheme}Key" mod setting before using .validate ${scheme}`)
}

/**
 * Accept a 32-byte Ed25519 seed or a PKCS#8 private key (chat-attestation's
 * `chat-attestation.priv.key` file, base64 or with PEM headers).
 * @param {string} value
 */
export const parseAttestationKey = (value) => {
  const cleaned = String(value).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  let bytes
  try {
    bytes = base64ToBytes(cleaned)
  } catch (error) {
    throw new Error('The key is not valid base64')
  }
  if (bytes.length === 32) return bytes
  // Ed25519 PKCS#8: 302e020100300506032b657004220420 || seed
  if (bytes.length === 48 && bytes[0] === 0x30 && bytes[1] === 0x2e) return bytes.slice(-32)
  throw new Error('Expected a 32-byte seed or an Ed25519 PKCS#8 private key')
}
