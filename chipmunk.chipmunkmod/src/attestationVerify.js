//@ts-check
import { ed25519Verify } from './crypto/ed25519.js'
import { sha3_224 } from './crypto/sha3.js'
import { ATTESTATION_CHANNEL } from './messaging.js'
import { getBot } from './output.js'
import { getBoolSetting, getStringSetting } from './settings.js'
import { base64ToBytes, bigIntToBytesBE, concatBytes, storageGet, storageSet } from './storage.js'

// ---------------------------------------------------------------------------
// chat-attestation verification
//
// Port of the receiver in My-new-repo's src/attest.js. A client signs its chat,
// the extras plugin relays the signature on `chat-attestation/v1:stream`, and a
// published manifest maps signing keys to the names they claim. A signature is
// only a verified name when the key is in the manifest AND claims the name the
// line came from; anything else is reported as what it is.
//
// The relay protocol (messaging-lib / extras):
//   1. the client registers `extras:register`, `extras:unregister` and
//      `extras:message` with the proxy (`minecraft:register`, NUL separated);
//   2. the client sends `extras:register` with the channel name, an ASCII string
//      whose last byte has 0x80 set;
//   3. the server sends `extras:message` = channel string, 16-byte sender UUID,
//      then the payload.
//
// The payload is [1B compressed length][zstd message when compressed]
// [64B signature][16B key hash][2B nonce][8B expiry], and the signature covers
// nonce, expiry and the message, in that order.
//
// Browser limits: there is no zstd, so a compressed payload is reported as
// unreadable rather than invalid, and the manifest endpoint has to allow CORS
// for the fetch to work (a cached copy is used when it does not).
// ---------------------------------------------------------------------------

const MINECRAFT_REGISTER = 'minecraft:register'
const EXTRAS_REGISTER = 'extras:register'
const EXTRAS_UNREGISTER = 'extras:unregister'
const EXTRAS_MESSAGE = 'extras:message'
const EXTRAS_CHANNELS = [EXTRAS_REGISTER, EXTRAS_UNREGISTER, EXTRAS_MESSAGE]

const DEFAULT_MANIFEST_URL = 'https://optmstc.dev/key-manifest-v1.json'
const MANIFEST_STORAGE_KEY = 'chipmunkmod:attestation-manifest'
const MANIFEST_TTL_MS = 10 * 60 * 1000

const HASH_BYTES = 16
const LINE_LIMIT = 800
const VERDICT_LIMIT = 80
const PENDING_TTL_MS = 60 * 1000
const REPLAY_TTL_MS = 60 * 60 * 1000

/** The verdicts `.attest verify` reports. */
export const STATUS = {
  VERIFIED: 'verified',
  UNCLAIMED: 'valid-but-unclaimed',
  UNKNOWN_KEY: 'unknown-key',
  INVALID: 'invalid-signature',
  EXPIRED: 'expired',
  REPLAYED: 'replayed',
}

export const verifier = {
  enabled: true,
  started: false,
  handshaked: false,
  registered: false,
  /** @type {any} */
  client: null,
  /** @type {any} */
  listener: null,
  /** content hash (hex) -> { text, username, at } */
  lines: new Map(),
  /** content hash (hex) -> { payload, hex, at }, waiting for its chat line */
  payloads: new Map(),
  /** key hash (hex) -> { raw, claims: Set<string> } */
  keys: new Map(),
  /** newest first */
  verdicts: [],
  /** signature id -> first seen, so a replay is recognised */
  used: new Map(),
  loading: null,
  lastLoad: null,
  stats: {
    payloads: 0,
    verified: 0,
    invalid: 0,
    unclaimed: 0,
    unknownKey: 0,
    expired: 0,
    replayed: 0,
    undecodable: 0,
  },
}

const encoder = new TextEncoder()

// ---------------------------------------------------------------------------
// bytes
// ---------------------------------------------------------------------------

const hexOf = (bytes) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')

const hash16 = (bytes) => sha3_224(bytes).slice(0, HASH_BYTES)

const asBytes = (value) => {
  if (value instanceof Uint8Array) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  if (Array.isArray(value)) return new Uint8Array(value)
  return new Uint8Array(0)
}

/** Plugin message payloads go out as a Buffer when the client has one. */
const asBuffer = (bytes) => (typeof Buffer === 'undefined' ? bytes : Buffer.from(bytes))

/** extras' string format: ASCII bytes with the MSB of the last byte set. */
const encodeString = (value) => {
  const text = String(value)
  const bytes = new Uint8Array(text.length)
  for (let index = 0; index < text.length; index++) bytes[index] = text.charCodeAt(index) & 0x7f
  bytes[text.length - 1] |= 0x80
  return bytes
}

/** extras' string format, read back: the first byte with the MSB set ends it. */
const readString = (bytes, offset = 0) => {
  const read = []
  for (let index = offset; index < bytes.length; index++) {
    const byte = bytes[index]
    read.push(byte & 0x7f)
    if (byte & 0x80) return { value: String.fromCharCode(...read), offset: index + 1 }
    if (read.length > 255) break
  }
  return null
}

/** `minecraft:register` for the extras channels: NUL separated, no trailing NUL. */
const proxyRegisterData = () => encoder.encode(EXTRAS_CHANNELS.join('\0'))

const readUInt64BE = (bytes, offset) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, 8)
  return Number(view.getBigUint64(0, false))
}

/**
 * [1B compressed length][compressed message][64B signature][16B key hash]
 * [2B nonce][8B expiry]. Without zstd a compressed payload cannot be read.
 * @param {Uint8Array} bytes
 */
const parsePayload = (bytes) => {
  if (bytes.length < 91) return null

  let offset = 0
  const compressedLength = bytes[offset++]
  if (compressedLength > 0) {
    if (offset + compressedLength > bytes.length - 90) return null
    return null
  }

  const signature = bytes.slice(offset, offset + 64)
  offset += 64
  const keyHash = bytes.slice(offset, offset + 16)
  offset += 16
  const nonce = bytes.slice(offset, offset + 2)
  offset += 2
  const expiry = readUInt64BE(bytes, offset)
  if (!Number.isFinite(expiry)) return null

  return { message: null, signature, keyHash, nonce, expiry }
}

// ---------------------------------------------------------------------------
// connection: registering the channels that carry the payloads
// ---------------------------------------------------------------------------

const sendPluginMessage = (channel, data) => {
  const client = getBot()?._client
  if (!client || typeof client.write !== 'function') return false
  try {
    client.write('custom_payload', { channel, data: asBuffer(data) })
    return true
  } catch (error) {
    console.warn('[chipmunkmod] could not send a plugin message', error)
    return false
  }
}

/** `extras:register` for the attestation channel, no length limit. */
export const verifierRegister = () => {
  if (!verifier.enabled || !verifier.handshaked) return false
  if (!sendPluginMessage(EXTRAS_REGISTER, encodeString(ATTESTATION_CHANNEL))) return false
  verifier.registered = true
  return true
}

/**
 * `minecraft:register` for the extras set, then `extras:register` for the
 * attestation channel. Only once the client is logged in: a plugin message sent
 * during the configuration phase is dropped.
 */
export const verifierHandshake = () => {
  if (!verifier.enabled || !verifier.started || verifier.handshaked) return false
  verifier.handshaked = true
  sendPluginMessage(MINECRAFT_REGISTER, proxyRegisterData())
  verifierRegister()
  return true
}

/** @param {any} client */
export const verifierStop = () => {
  if (verifier.client && verifier.listener) {
    try {
      verifier.client.removeListener?.('custom_payload', verifier.listener)
    } catch (error) {
      console.warn('[chipmunkmod] could not remove the attestation listener', error)
    }
  }
  verifier.client = null
  verifier.listener = null
  verifier.started = false
  verifier.handshaked = false
  verifier.registered = false
}

/** Listen before anything is sent, so an early relay is not missed. */
/** @param {any} client */
export const verifierBind = (client) => {
  if (!client || typeof client.on !== 'function') return false
  if (verifier.client === client && verifier.listener) return true

  verifierStop()
  verifier.client = client
  verifier.listener = (packet) => { void verifierOnCustomPayload(packet) }
  client.on('custom_payload', verifier.listener)
  verifier.started = true
  verifier.enabled = getBoolSetting('attestationVerify', true)
  return true
}

/** Called on join: register the channels and load the manifest. */
export const verifierStart = () => {
  verifier.enabled = getBoolSetting('attestationVerify', true)
  if (!verifier.enabled) return false
  const client = getBot()?._client
  if (!client) return false
  if (verifier.client !== client) verifierBind(client)
  verifier.started = true
  verifierHandshake()
  void verifierLoad()
  return true
}

// ---------------------------------------------------------------------------
// payloads
// ---------------------------------------------------------------------------

/** @param {any} packet */
const verifierOnCustomPayload = async (packet) => {
  if (!verifier.enabled || !packet?.channel) return
  const data = asBytes(packet.data)

  if (packet.channel === MINECRAFT_REGISTER) return
  if (packet.channel === EXTRAS_MESSAGE) return verifierOnExtrasMessage(data)
  if (packet.channel === ATTESTATION_CHANNEL) return verifierOnBlob(data, null)
}

/** extras:message = channel string, sender UUID, payload. */
/** @param {Uint8Array} data */
const verifierOnExtrasMessage = (data) => {
  const inner = readString(data, 0)
  if (!inner || inner.value !== ATTESTATION_CHANNEL) return
  if (inner.offset + 16 > data.length) return
  return verifierOnBlob(data.slice(inner.offset + 16), data.slice(inner.offset, inner.offset + 16))
}

/** @param {Uint8Array} data @param {Uint8Array | null} sender */
const verifierOnBlob = async (data, sender) => {
  if (!verifier.enabled || data.length < HASH_BYTES + 2) return

  const contentHash = data.slice(0, HASH_BYTES)
  const payload = parsePayload(data.slice(HASH_BYTES))
  if (!payload) {
    if (data[HASH_BYTES] > 0) verifier.stats.undecodable++
    else verifier.stats.invalid++
    return
  }

  verifier.stats.payloads++
  payload.sender = sender
  const hex = hexOf(contentHash)

  const cached = verifier.lines.get(hex)
  if (cached) return verifierFinish(payload, cached, hex)

  verifier.payloads.set(hex, { payload, hex, at: Date.now() })
}

// ---------------------------------------------------------------------------
// chat lines
// ---------------------------------------------------------------------------

/** The line's own text plus the message body after the usual decorations. */
const lineCandidates = (text) => {
  const clean = text.trim()
  const candidates = new Set([clean])

  const named = /^(?:<([A-Za-z0-9_]{3,16})>\s*|([A-Za-z0-9_]{3,16})\s*(?:›+|»+|>|:)\s*)([\s\S]+)$/.exec(clean)
  if (named?.[3]) candidates.add(named[3].trim())

  const arrow = clean.lastIndexOf('›')
  if (arrow !== -1) candidates.add(clean.slice(arrow + 1).replace(/^›+\s*/, '').trim())

  return candidates
}

/** The name the line is from: a visible player name, or a name the manifest claims. */
const extractUsername = (text) => {
  const trimmed = text.trim()
  const bot = getBot()
  for (const name of Object.keys(bot?.players ?? {})) {
    if (name && trimmed.startsWith(name)) return name
  }
  const named = /^(?:<([A-Za-z0-9_]{3,16})>|([A-Za-z0-9_]{3,16})\s*(?:›+|»+|>|:))/.exec(trimmed)
  if (named) return named[1] ?? named[2] ?? ''

  const lower = trimmed.toLowerCase()
  for (const entry of verifier.keys.values()) {
    for (const claim of entry.claims) {
      if (claim && lower.includes(claim)) return claim
    }
  }
  return ''
}

/**
 * Cache a chat line under the hashes a payload can carry. Called before the
 * `$$…$$` wrapper is stripped, so an inline fallback line can still be matched.
 * @param {any} message prismarine-chat message or plain text
 */
export const verifierNoteLine = (message) => {
  if (!verifier.enabled) return
  let text
  try {
    text = typeof message === 'string' ? message : String(message ?? '')
  } catch {
    return
  }
  if (!text) return

  const username = extractUsername(text)
  const now = Date.now()

  // A payload that arrived first is keyed by content hash, so every suffix of
  // the line (a custom chat format only prepends to the message) is checked
  // against it. A 128-bit hash makes a coincidental match negligible.
  if (verifier.payloads.size) {
    const suffixes = new Set([text.trim()])
    for (let index = 0; index < text.length; index++) {
      const suffix = text.slice(index).trim()
      if (suffix) suffixes.add(suffix)
    }
    for (const suffix of suffixes) {
      const hex = hexOf(hash16(encoder.encode(suffix)))
      const pending = verifier.payloads.get(hex)
      if (!pending) continue
      verifier.payloads.delete(hex)
      void verifierFinish(pending.payload, { text: suffix, username, at: now }, hex)
    }
  }

  for (const candidate of lineCandidates(text)) {
    if (!candidate) continue
    const hex = hexOf(hash16(encoder.encode(candidate)))
    verifier.lines.set(hex, { text: candidate, username, at: now })
    const pending = verifier.payloads.get(hex)
    if (pending) {
      verifier.payloads.delete(hex)
      void verifierFinish(pending.payload, { text: candidate, username, at: now }, hex)
    }
  }

  verifierPrune()
}

const verifierPrune = () => {
  const now = Date.now()
  if (verifier.lines.size > LINE_LIMIT) {
    const oldest = [...verifier.lines.entries()].sort((a, b) => a[1].at - b[1].at)
    for (const [key] of oldest.slice(0, verifier.lines.size - LINE_LIMIT)) verifier.lines.delete(key)
  }
  for (const [key, entry] of verifier.payloads) {
    if (now - entry.at > PENDING_TTL_MS) verifier.payloads.delete(key)
  }
  for (const [key, at] of verifier.used) {
    if (now - at > REPLAY_TTL_MS) verifier.used.delete(key)
  }
}

// ---------------------------------------------------------------------------
// verification
// ---------------------------------------------------------------------------

/**
 * @param {{ message: Uint8Array | null, signature: Uint8Array, keyHash: Uint8Array, nonce: Uint8Array, expiry: number }} payload
 * @param {string} senderName
 */
const verifierVerdict = async (payload, senderName) => {
  const keyHex = hexOf(payload.keyHash)

  if (Date.now() > payload.expiry) return { status: STATUS.EXPIRED, claimed: null }

  const signatureId = `${keyHex}:${hexOf(payload.signature)}`
  if (verifier.used.has(signatureId)) return { status: STATUS.REPLAYED, claimed: null }

  const entry = verifier.keys.get(keyHex)
  if (!entry) return { status: STATUS.UNKNOWN_KEY, claimed: null }

  const signed = concatBytes(payload.nonce, bigIntToBytesBE(BigInt(payload.expiry), 8), payload.message)
  let valid = false
  try {
    valid = await ed25519Verify(entry.raw, signed, payload.signature)
  } catch {
    valid = false
  }
  if (!valid) return { status: STATUS.INVALID, claimed: null }

  verifier.used.set(signatureId, Date.now())
  const claimed = [...entry.claims]
  // A valid signature is not a verified name: the key has to claim the name the
  // line came from, which is what the manifest is for.
  const named = Boolean(senderName) && claimed.includes(String(senderName).toLowerCase())
  return { status: named ? STATUS.VERIFIED : STATUS.UNCLAIMED, claimed: claimed.length ? claimed : null }
}

/** @param {any} payload @param {{ text: string, username: string, at: number }} record @param {string} hex */
const verifierFinish = async (payload, record, hex) => {
  if (!payload.message) payload.message = encoder.encode(record.text)

  const verdict = await verifierVerdict(payload, record.username)
  const text = new TextDecoder().decode(payload.message)

  verifier.verdicts.unshift({
    at: Date.now(),
    status: verdict.status,
    text,
    key: hexOf(payload.keyHash),
    claimed: verdict.claimed,
    expiry: payload.expiry,
    senderName: record.username || null,
    hash: hex,
  })
  if (verifier.verdicts.length > VERDICT_LIMIT) verifier.verdicts.length = VERDICT_LIMIT

  const stats = verifier.stats
  if (verdict.status === STATUS.VERIFIED) stats.verified++
  else if (verdict.status === STATUS.INVALID) stats.invalid++
  else if (verdict.status === STATUS.UNCLAIMED) stats.unclaimed++
  else if (verdict.status === STATUS.UNKNOWN_KEY) stats.unknownKey++
  else if (verdict.status === STATUS.EXPIRED) stats.expired++
  else if (verdict.status === STATUS.REPLAYED) stats.replayed++
}

// ---------------------------------------------------------------------------
// manifest
// ---------------------------------------------------------------------------

/** `key_to_claims`: base64 raw Ed25519 key -> names it claims. */
const applyManifest = (manifest) => {
  verifier.keys.clear()
  const claims = manifest?.key_to_claims
  if (!claims || typeof claims !== 'object') return
  for (const [encoded, names] of Object.entries(claims)) {
    let raw
    try {
      raw = base64ToBytes(String(encoded))
    } catch {
      continue
    }
    if (raw.length !== 32) continue
    const hex = hexOf(hash16(raw))
    const entry = verifier.keys.get(hex) ?? { raw, claims: new Set() }
    for (const name of Array.isArray(names) ? names : []) {
      if (typeof name === 'string' && name) entry.claims.add(name.toLowerCase())
    }
    verifier.keys.set(hex, entry)
  }
}

export const verifierLoad = async (force = false) => {
  if (verifier.loading) return verifier.loading

  const url = getStringSetting('attestationManifestUrl', DEFAULT_MANIFEST_URL)
  if (!force && verifier.keys.size && verifier.lastLoad && Date.now() - verifier.lastLoad < MANIFEST_TTL_MS) {
    return verifier.keys.size
  }

  verifier.loading = (async () => {
    let cached = null
    try {
      const raw = storageGet(MANIFEST_STORAGE_KEY)
      if (raw) cached = JSON.parse(raw)
    } catch {
      cached = null
    }

    let manifest = null
    try {
      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      manifest = await response.json()
      storageSet(MANIFEST_STORAGE_KEY, JSON.stringify({ url, at: Date.now(), manifest }))
    } catch (error) {
      if (cached?.url === url && cached.manifest) {
        manifest = cached.manifest
        console.warn('[chipmunkmod] using the cached attestation manifest:', error?.message ?? error)
      } else {
        console.warn('[chipmunkmod] could not load the attestation manifest:', error?.message ?? error)
      }
    }

    applyManifest(manifest)
    return verifier.keys.size
  })().finally(() => {
    verifier.loading = null
    verifier.lastLoad = Date.now()
  })
  return verifier.loading
}

// ---------------------------------------------------------------------------
// reporting
// ---------------------------------------------------------------------------

export const verifierSummary = () => ({
  enabled: verifier.enabled,
  started: verifier.started,
  handshaked: verifier.handshaked,
  registered: verifier.registered,
  keys: verifier.keys.size,
  loadedAt: verifier.lastLoad,
  pending: verifier.payloads.size,
  ...verifier.stats,
})

/** The newest verdicts for a player: by claimed name, or by the name on the line. */
export const verifierRecentFor = (name, limit = 4) => {
  const key = String(name || '').toLowerCase()
  if (!key) return []
  return verifier.verdicts
    .filter(record => (record.claimed || []).includes(key) || record.senderName?.toLowerCase() === key)
    .slice(0, limit)
}

/** Manifest keys, optionally filtered by claimed name or key hash. */
export const verifierKeys = (filter = '') => {
  const needle = filter.trim().toLowerCase()
  return [...verifier.keys.entries()]
    .map(([hex, entry]) => ({ hex, claims: [...entry.claims] }))
    .filter(entry => !needle || entry.claims.some(name => name.includes(needle)) || entry.hex.includes(needle))
}

export const verifierManifestUrl = () => getStringSetting('attestationManifestUrl', DEFAULT_MANIFEST_URL)

export const verifierReset = () => {
  verifierStop()
  verifier.lines.clear()
  verifier.payloads.clear()
  verifier.keys.clear()
  verifier.verdicts = []
  verifier.used.clear()
  verifier.loading = null
  verifier.lastLoad = null
  verifier.stats = {
    payloads: 0,
    verified: 0,
    invalid: 0,
    unclaimed: 0,
    unknownKey: 0,
    expired: 0,
    replayed: 0,
    undecodable: 0,
  }
}
