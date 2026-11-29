//@ts-check
import { encoder } from './botValidation.js'
import { ed25519PublicKey, ed25519Sign } from './crypto/ed25519.js'
import { sha3_224 } from './crypto/sha3.js'
import { getBot, printError, sendPlainChat } from './output.js'
import { getBoolSetting } from './settings.js'
import { state } from './state.js'
import { base64ToBytes, bigIntToBytesBE, bytesToBase64, concatBytes, storageGet, storageSet } from './storage.js'

// ---------------------------------------------------------------------------
// chat attestation (port of code.chipmunk.land/opt/chat-attestation)
// ---------------------------------------------------------------------------

export const ATTESTATION_SEED_KEY = 'chipmunkmod:attestation-seed'
const ATTESTATION_PERIOD_MS = 10_000
const ATTESTATION_MESSAGE_LIMIT = 256
// messaging-lib channel chat-attestation broadcasts its payloads on.
const ATTESTATION_CHANNEL = 'chat-attestation/v1:stream'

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
 * Build chat-attestation's payload: the signature covers nonce + exp + message, and the
 * payload carries the signature, the key hash, the nonce and the expiry.
 * @param {string} content
 */
const buildAttestationPayload = async (content) => {
  const attestation = await getAttestation()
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
  return { payload, contentHash: sha3_224(messageBytes).slice(0, 16) }
}

/**
 * chat-attestation sends the payload over its messaging-lib channel, keyed by the content hash,
 * while the chat line itself stays plain. Servers without the channel simply ignore it.
 * @param {Uint8Array} payload
 * @param {Uint8Array} contentHash
 */
const sendPayloadOverChannel = (payload, contentHash) => {
  const client = getBot()?._client
  if (!client || typeof client.write !== 'function') return false
  try {
    client.write('custom_payload', {
      channel: ATTESTATION_CHANNEL,
      data: concatBytes(contentHash, payload),
    })
    return true
  } catch (error) {
    return false
  }
}

const warnAttestationOnce = (message) => {
  if (state.attestation.warned) return
  state.attestation.warned = true
  printError(message)
}

/** @param {string} message */
export const sendAttestedChat = async (message) => {
  try {
    const { payload, contentHash } = await buildAttestationPayload(message)

    // chat-attestation sends plain content plus the payload over its messaging channel. The
    // inline `$$message$$payload` form is only its fallback (off by default upstream) and is
    // visible to clients without the mod, so it has to be opted into here as well.
    const inline = getBoolSetting('chatAttestationFallback', false)
      ? `$$${message}$$${encodeChatPayload(payload)}`
      : null

    if (inline && inline.length > ATTESTATION_MESSAGE_LIMIT) {
      warnAttestationOnce('This message is too long to attest, sending it unattested.')
      sendPlainChat(message)
      return
    }
    if (!inline) sendPayloadOverChannel(payload, contentHash)

    const bot = getBot()
    if (bot) state.originalChat.call(bot, inline ?? message)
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

/**
 * prismarine-chat copies a component into its own `text`/`extra`/`with` fields when the message
 * is built, and MCraft renders those (plus `unsigned`, which is the copy players actually see),
 * so the wrapper has to be removed from the fields and not just from the raw `json`.
 * @param {any} node
 */
const stripAttestationNode = (node) => {
  if (Array.isArray(node)) {
    for (const child of node) stripAttestationNode(child)
    return
  }
  if (!node || typeof node !== 'object') return
  if (typeof node.text === 'string') node.text = stripAttestationText(node.text)
  if (Array.isArray(node.extra)) stripAttestationNode(node.extra)
  if (Array.isArray(node.with)) stripAttestationNode(node.with)
  if (node.json && node.json !== node && typeof node.json === 'object') stripAttestationNode(node.json)
}

/** @param {any} jsonMsg */
export const stripAttestationFromMessage = (jsonMsg) => {
  try {
    if (!jsonMsg || typeof jsonMsg !== 'object') return
    const signed = String(jsonMsg.toString?.() ?? '')
    const unsigned = String(jsonMsg.unsigned?.toString?.() ?? '')
    if (!signed.includes('$$') && !unsigned.includes('$$')) return

    stripAttestationNode(jsonMsg)
    stripAttestationNode(jsonMsg.unsigned)
  } catch (error) {
    // Display-only nicety: never break chat over it.
  }
}
