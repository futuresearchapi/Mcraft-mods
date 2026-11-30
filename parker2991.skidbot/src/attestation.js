//@ts-check
import { ed25519PublicKey, ed25519Sign } from './crypto/ed25519.js'
import { sha3_224 } from './crypto/sha3.js'
import { ATTESTATION_CHANNEL, sendMessagingPayload } from './messaging.js'
import { printError } from './output.js'
import { state } from './state.js'
import { base64ToBytes, bigIntToBytesBE, bytesToBase64, concatBytes, storageGet, storageSet } from './storage.js'

// ---------------------------------------------------------------------------
// chat attestation (port of code.chipmunk.land/opt/chat-attestation)
//
// The same implementation the ChipmunkMod package carries, so this mod is
// usable on its own. Both mods read the same seed, so the key you already
// published in a key manifest stays your key whichever mod you install; enable
// attestation in only one of them, or one message would carry two signatures.
// ---------------------------------------------------------------------------

const encoder = new TextEncoder()

/** ChipmunkMod's key name, deliberately shared: one identity across both ports. */
export const ATTESTATION_SEED_KEY = 'chipmunkmod:attestation-seed'
const ATTESTATION_PERIOD_MS = 10_000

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
 * payload carries the signature, the key hash, the nonce and the expiry. Byte 0 is the
 * compression header; 0 means the message is not compressed, so it is not repeated in the
 * payload and the receiver takes it from the chat line it is verifying.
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

const warnAttestationOnce = (message) => {
  if (state.attestation.warned) return
  state.attestation.warned = true
  printError(message)
}

/**
 * chat-attestation hands its payload to messaging-lib, which sends it over the server's
 * plugin-message transport (`extras:message` on Kaboom servers). The chat line stays the
 * message itself, and the receiver looks the payload up by the SHA3-224 hash of that line,
 * so the text has to be sent exactly as it was signed.
 *
 * @param {string} message the text that will be shown in chat (custom chat included)
 * @returns {Promise<boolean>} whether the payload went out
 */
export const sendAttestedChat = async (message) => {
  if (!sendMessagingAvailable()) {
    warnAttestationOnce('Chat attestation needs the server to run the extras messaging plugin; sending it unattested.')
    return false
  }

  let attesting
  try {
    attesting = await buildAttestationPayload(message)
  } catch (error) {
    warnAttestationOnce(`Chat attestation failed: ${error?.message ?? error}`)
    return false
  }

  if (!sendMessagingPayload(ATTESTATION_CHANNEL, concatBytes(attesting.contentHash, attesting.payload))) {
    warnAttestationOnce('Chat attestation could not be sent; sending the message unattested.')
    return false
  }

  return true
}

/** `sendMessagingPayload` needs a bot; this only avoids a pointless signing pass. */
const sendMessagingAvailable = () => {
  const bot = globalThis.bot
  return Boolean(bot && typeof bot._client?.write === 'function')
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
