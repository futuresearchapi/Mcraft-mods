//@ts-check
import { encoder } from './botValidation.js'
import { ed25519PublicKey, ed25519Sign } from './crypto/ed25519.js'
import { sha3_224 } from './crypto/sha3.js'
import { getBot, printError, sendPlainChat } from './output.js'
import { state } from './state.js'
import { base64ToBytes, bigIntToBytesBE, bytesToBase64, concatBytes, storageGet, storageSet } from './storage.js'

// ---------------------------------------------------------------------------
// chat attestation (port of code.chipmunk.land/opt/chat-attestation)
// ---------------------------------------------------------------------------

export const ATTESTATION_SEED_KEY = 'chipmunkmod:attestation-seed'
const ATTESTATION_PERIOD_MS = 10_000
const ATTESTATION_MESSAGE_LIMIT = 256
// 64 signature + 16 key hash + 8 exp + 2 nonce + 1 payload header
const ATTESTATION_FIXED_PAYLOAD_LENGTH = 91

// chat-attestation's ChatEncoding: 256 printable codepoints, no `&` and no `§`.
const CHAT_ENCODING = (() => {
  const table = []
  for (let codepoint = 0x21; codepoint < 0x7e && table.length < 256; codepoint++) {
    if (codepoint !== 0x26 && codepoint !== 0xa7) table.push(codepoint)
  }
  for (let codepoint = 0xa1; table.length < 256; codepoint++) {
    if (codepoint !== 0xa7) table.push(codepoint)
  }
  return table
})()

/** @param {Uint8Array} bytes */
const encodeChatPayload = (bytes) => {
  let result = ''
  for (const byte of bytes) result += String.fromCodePoint(CHAT_ENCODING[byte])
  return result
}

export const getAttestation = async () => {
  if (state.attestation.ready) return state.attestation
  if (!globalThis.crypto?.subtle) throw new Error('WebCrypto is not available, chat attestation is off')

  const stored = storageGet(ATTESTATION_SEED_KEY)
  let seed
  if (stored) {
    seed = base64ToBytes(stored)
  } else {
    seed = globalThis.crypto.getRandomValues(new Uint8Array(32))
    storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed))
  }
  if (seed.length !== 32) throw new Error('The stored attestation key is not a 32-byte Ed25519 seed')

  const publicKey = await ed25519PublicKey(seed)
  state.attestation = {
    ready: true,
    seed,
    publicKey,
    keyHash: sha3_224(publicKey).slice(0, 16),
  }
  return state.attestation
}

/**
 * Build chat-attestation's fallback form: `$$<message>$$<payload>`.
 * The signature covers nonce + exp + message, and the payload carries the
 * signature, the key hash, the nonce and the expiry.
 * @param {string} content
 */
const attestChatMessage = async (content) => {
  const attestation = await getAttestation()
  if (content.length + ATTESTATION_FIXED_PAYLOAD_LENGTH + 4 > ATTESTATION_MESSAGE_LIMIT) return null

  const messageBytes = encoder.encode(content)
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(2))
  const expiry = bigIntToBytesBE(BigInt(Date.now() + ATTESTATION_PERIOD_MS), 8)
  const signature = await ed25519Sign(attestation.seed, concatBytes(nonce, expiry, messageBytes))

  const payload = concatBytes(
    new Uint8Array([0]), // not compressed
    signature,
    attestation.keyHash,
    nonce,
    expiry
  )
  return `$$${content}$$${encodeChatPayload(payload)}`
}

const warnAttestationOnce = (message) => {
  if (state.attestation.warned) return
  state.attestation.warned = true
  printError(message)
}

/** @param {string} message */
export const sendAttestedChat = async (message) => {
  try {
    const wrapped = await attestChatMessage(message)
    if (!wrapped) {
      warnAttestationOnce('This message is too long to attest, sending it unattested.')
      sendPlainChat(message)
      return
    }
    if (getBot()) state.originalChat.call(getBot(), wrapped)
  } catch (error) {
    warnAttestationOnce(`Chat attestation failed: ${error?.message ?? error}`)
    sendPlainChat(message)
  }
}

/** Remove the `$$message$$payload` wrapper from a received chat line, best effort. */
const stripAttestationText = (text) => {
  const match = /\$\$([\s\S]*?)\$\$([\s\S]*)$/.exec(text)
  if (!match) return text
  return match[1] || '[attested message]'
}

/** @param {any} jsonMsg */
export const stripAttestationFromMessage = (jsonMsg) => {
  try {
    const json = jsonMsg?.json
    if (!json) return
    if (!String(jsonMsg.toString?.() ?? '').includes('$$')) return

    /** @param {any} node */
    const walk = (node) => {
      if (Array.isArray(node)) {
        for (const child of node) walk(child)
        return
      }
      if (!node || typeof node !== 'object') return
      if (typeof node.text === 'string') node.text = stripAttestationText(node.text)
      if (Array.isArray(node.extra)) walk(node.extra)
      if (Array.isArray(node.with)) walk(node.with)
    }

    walk(json)
  } catch (error) {
    // Display-only nicety: never break chat over it.
  }
}
