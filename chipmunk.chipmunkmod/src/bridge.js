//@ts-check
import { EXTRAS_MESSAGE_CHANNEL } from './messaging.js'
import { getBot, printChat, printError } from './output.js'
import { getBoolSetting } from './settings.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// bot command bridge
//
// ChipmunkMod's counterpart to the bot's src/bridge.js. The bot announces
// itself over the extras plugin messenger together with the prefixes it
// answers to; from the moment it says `ready`, anything the player types
// starting with one of those prefixes is sent to the bot over the messenger
// instead of to chat, and the bot's answer is printed here without tellraw.
//
//   vbot/bridge/v1:control   bot -> client   hello, ready, replies
//   vbot/bridge/v1:commands  client -> bot   identify, commands
//
// Both directions are encrypted with AES-256-GCM under a key derived from an
// ephemeral P-256 ECDH exchange (HKDF-SHA256), so the relay only sees bytes.
// The handshake itself is plaintext: it carries only public keys and prefixes.
//
// Nothing is captured before `ready`: a bot that does not speak this protocol
// (or a server without the extras plugin) leaves chat exactly as it was.
// ---------------------------------------------------------------------------

const MINECRAFT_REGISTER = 'minecraft:register'
const EXTRAS_REGISTER = 'extras:register'
const EXTRAS_UNREGISTER = 'extras:unregister'
const EXTRAS_MESSAGE = 'extras:message'
const EXTRAS_CHANNELS = [EXTRAS_REGISTER, EXTRAS_UNREGISTER, EXTRAS_MESSAGE]

const CONTROL_CHANNEL = 'vbot/bridge/v1:control'
const COMMANDS_CHANNEL = 'vbot/bridge/v1:commands'

const PROTOCOL = 1
const MOD_ID = 'chipmunkmod'
const VERSION = '0.8.10'
const HKDF_INFO = 'vbot-bridge/v1'
const CHUNK_LIMIT = 512 * 1024

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// ---------------------------------------------------------------------------
// bytes
// ---------------------------------------------------------------------------

/** extras' string format: ASCII bytes with the MSB of the last byte set. */
const encodeString = (value) => {
  const bytes = new Uint8Array(value.length)
  for (let index = 0; index < value.length; index++) bytes[index] = value.charCodeAt(index) & 0x7f
  bytes[value.length - 1] |= 0x80
  return bytes
}

/** extras' string format, read back. */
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

const asBytes = (value) => {
  if (value instanceof Uint8Array) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  if (Array.isArray(value)) return new Uint8Array(value)
  return new Uint8Array(0)
}

const asBuffer = (bytes) => (typeof Buffer === 'undefined' ? bytes : Buffer.from(bytes))

const concat = (...parts) => {
  const total = parts.reduce((size, part) => size + part.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}

const toBase64 = (bytes) => {
  if (typeof btoa === 'function') {
    let text = ''
    for (const byte of bytes) text += String.fromCharCode(byte)
    return btoa(text)
  }
  return Buffer.from(bytes).toString('base64')
}

const fromBase64 = (value) => {
  if (typeof atob === 'function') {
    const text = atob(String(value ?? ''))
    const bytes = new Uint8Array(text.length)
    for (let index = 0; index < text.length; index++) bytes[index] = text.charCodeAt(index)
    return bytes
  }
  return new Uint8Array(Buffer.from(String(value ?? ''), 'base64'))
}

// ---------------------------------------------------------------------------
// connection
// ---------------------------------------------------------------------------

const sendPluginMessage = (channel, data) => {
  const client = getBot()?._client
  if (!client || typeof client.write !== 'function') return false
  try {
    client.write('custom_payload', { channel, data: asBuffer(data) })
    return true
  } catch (error) {
    console.warn('[chipmunkmod] bridge: could not send a plugin message', error)
    return false
  }
}

/** `minecraft:register` for the extras set, then `extras:register` for control. */
const registerChannels = () => {
  const bridge = state?.bridge
  if (!bridge || !bridge.started || bridge.registered) return false
  bridge.registered = true
  sendPluginMessage(MINECRAFT_REGISTER, encoder.encode(EXTRAS_CHANNELS.join('\0')))
  sendPluginMessage(EXTRAS_REGISTER, encodeString(CONTROL_CHANNEL))
  return true
}

const warnOnce = (message) => {
  if (!state?.bridge || state.bridge.warned) return
  state.bridge.warned = true
  printError(message)
}

// ---------------------------------------------------------------------------
// crypto
// ---------------------------------------------------------------------------

const subtle = () => globalThis.crypto?.subtle ?? null

/** One ephemeral key pair per handshake. */
const createKeyPair = () => subtle().generateKey({
  name: 'ECDH',
  namedCurve: 'P-256',
}, true, ['deriveBits'])

/** peer's raw uncompressed point -> AES-256-GCM key bound to the challenge id. */
const deriveKey = async (keyPair, peerRaw, id) => {
  const peer = await subtle().importKey('raw', peerRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const shared = await subtle().deriveBits({ name: 'ECDH', public: peer }, keyPair.privateKey, 256)
  const hkdf = await subtle().importKey('raw', shared, 'HKDF', false, ['deriveKey'])
  return subtle().deriveKey({
    name: 'HKDF',
    hash: 'SHA-256',
    salt: encoder.encode(String(id)),
    info: encoder.encode(HKDF_INFO),
  }, hkdf, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

const encrypt = async (key, bytes) => {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const body = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, bytes))
  return toBase64(concat(iv, body))
}

const decrypt = async (key, encoded) => {
  const sealed = fromBase64(encoded)
  if (sealed.length < 12 + 16) return null
  try {
    const plain = await subtle().decrypt(
      { name: 'AES-GCM', iv: sealed.slice(0, 12) },
      key,
      sealed.slice(12)
    )
    return decoder.decode(plain)
  } catch {
    return null
  }
}

/** Tries the current key and the one it replaced, in case a hello crossed a reply. */
const decryptWithSession = async (session, encoded) => {
  for (const key of [session.key, session.previousKey]) {
    if (!key) continue
    const plain = await decrypt(key, encoded)
    if (plain !== null) return plain
  }
  return null
}

// ---------------------------------------------------------------------------
// rendering
// ---------------------------------------------------------------------------

/**
 * The bot sends the neutral component shape (the one tellraw.js takes); the
 * client needs real chat JSON. Style the client already understands is kept.
 * @param {any} component
 */
const componentToJson = (component) => {
  if (Array.isArray(component)) return component.map(componentToJson)
  if (!component || typeof component !== 'object') return component

  const out = {}
  if (component.text !== undefined) out.text = String(component.text)
  if (component.color) out.color = component.color
  for (const flag of ['bold', 'italic', 'underlined', 'strikethrough', 'obfuscated']) {
    if (component[flag]) out[flag] = true
  }
  if (component.insertion) out.insertion = String(component.insertion)
  if (component.click && typeof component.click.value === 'string') {
    out.clickEvent = { action: component.click.action, value: component.click.value }
  }
  if (component.hover && component.hover.text !== undefined) {
    out.hoverEvent = { action: 'show_text', contents: { text: String(component.hover.text) } }
  }
  if (Array.isArray(component.extra)) out.extra = component.extra.map(componentToJson)
  return out
}

const renderReply = (component) => {
  if (component === null || component === undefined) return
  try {
    printChat(componentToJson(component))
  } catch (error) {
    console.warn('[chipmunkmod] bridge: could not render a reply', error)
  }
}

/** Chunks of one reply, keyed by group: { parts, at }. */
const collectReply = (frame, text) => {
  const bridge = state.bridge
  const group = String(frame.g ?? '')
  const total = Number(frame.n) || 1
  const index = Number(frame.i) || 0

  let entry = bridge.chunks.get(group)
  if (!entry) {
    entry = { parts: new Array(total), at: Date.now(), total }
    bridge.chunks.set(group, entry)
  }
  entry.parts[index] = text
  if (entry.parts.filter(part => typeof part === 'string').length < entry.total) return

  bridge.chunks.delete(group)
  const joined = entry.parts.join('')
  if (joined.length > CHUNK_LIMIT) return
  try {
    const payload = JSON.parse(joined)
    renderReply(payload?.component)
  } catch (error) {
    console.warn('[chipmunkmod] bridge: could not parse a reply', error)
  }
}

const pruneChunks = () => {
  const bridge = state.bridge
  if (!bridge) return
  const now = Date.now()
  for (const [group, entry] of bridge.chunks) {
    if (now - entry.at > 60_000) bridge.chunks.delete(group)
  }
}

// ---------------------------------------------------------------------------
// frames
// ---------------------------------------------------------------------------

const sendFrame = (frame) => sendPluginMessage(COMMANDS_CHANNEL, encoder.encode(JSON.stringify(frame)))

/**
 * The bot introduced itself and stated the prefixes it answers to. Derive the
 * session key, answer with the public half, and wait to be told `ready`.
 * @param {any} frame
 */
const onHello = async (frame) => {
  const bridge = state.bridge
  if (!bridge || !bridge.enabled) return
  if (!subtle()) {
    warnOnce('The bot bridge needs WebCrypto, which this client does not have.')
    return
  }

  const id = String(frame.id ?? '')
  if (!id) return

  const prefixes = Array.isArray(frame.prefixes)
    ? frame.prefixes.map(prefix => String(prefix)).filter(Boolean)
    : []
  if (!prefixes.length) return

  try {
    const keyPair = await createKeyPair()
    const raw = new Uint8Array(await subtle().exportKey('raw', keyPair.publicKey))
    // The bot's hello carries its own ephemeral point, so the shared secret is
    // computable here without another round trip.
    const key = await deriveKey(keyPair, fromBase64(frame.key), id)
    bridge.pending.set(id, { key, prefixes })
    sendFrame({
      v: PROTOCOL,
      t: 'identify',
      id,
      mod: MOD_ID,
      version: VERSION,
      key: toBase64(raw),
      prefixes,
    })
  } catch (error) {
    warnOnce(`The bot bridge handshake failed: ${error?.message ?? error}`)
  }
}

/** The bot accepted our identify: from here on the prefix is captured locally. */
const onReady = (frame) => {
  const bridge = state.bridge
  if (!bridge) return

  const id = String(frame.id ?? '')
  const pending = bridge.pending.get(id)
  if (!pending) return

  bridge.pending.delete(id)
  bridge.previousKey = bridge.key
  bridge.key = pending.key
  bridge.prefixes = pending.prefixes
  bridge.active = true
  bridge.id = id
  console.log('[chipmunkmod] bot bridge ready:', pending.prefixes.join(' '))
}

const onReplyFrame = async (frame) => {
  const bridge = state.bridge
  if (!bridge || !bridge.active || !bridge.key) return
  const text = await decryptWithSession(bridge, frame.d)
  if (text === null) return
  collectReply(frame, text)
  pruneChunks()
}

/** @param {any} frame */
const onControlFrame = async (frame) => {
  if (!frame || frame.v !== PROTOCOL) return
  if (frame.t === 'hello') return onHello(frame)
  if (frame.t === 'ready') return onReady(frame)
  if (frame.t === 'reply') return onReplyFrame(frame)
}

/** @param {any} packet */
const onCustomPayload = (packet) => {
  const bridge = state?.bridge
  if (!bridge || !bridge.enabled || !packet?.channel) return
  if (packet.channel !== EXTRAS_MESSAGE) return

  const data = asBytes(packet.data)
  const inner = readString(data, 0)
  if (!inner || inner.value !== CONTROL_CHANNEL) return

  let frame
  try {
    frame = JSON.parse(decoder.decode(data.slice(inner.offset)))
  } catch {
    return
  }
  void onControlFrame(frame)
}

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/** @param {any} client */
export const bridgeBind = (client) => {
  const bridge = state?.bridge
  if (!bridge || !client || typeof client.on !== 'function') return false
  if (bridge.client === client && bridge.listener) return true

  bridgeUnbind()
  bridge.client = client
  bridge.listener = (packet) => onCustomPayload(packet)
  client.on('custom_payload', bridge.listener)
  bridge.started = true
  return true
}

const bridgeUnbind = () => {
  const bridge = state?.bridge
  if (!bridge) return
  if (bridge.client && bridge.listener) {
    try {
      bridge.client.removeListener?.('custom_payload', bridge.listener)
    } catch (error) {
      console.warn('[chipmunkmod] bridge: could not remove the listener', error)
    }
  }
  bridge.client = null
  bridge.listener = null
  bridge.started = false
  bridge.registered = false
}

export const bridgeStop = () => {
  bridgeUnbind()
  const bridge = state?.bridge
  if (!bridge) return
  bridge.active = false
  bridge.id = null
  bridge.key = null
  bridge.previousKey = null
  bridge.pending.clear()
  bridge.chunks.clear()
}

/** Called on join: register the channel, then wait for the bot's hello. */
export const bridgeStart = () => {
  const bridge = state?.bridge
  if (!bridge) return false
  bridge.enabled = getBoolSetting('botBridge', true)
  if (!bridge.enabled) return false
  const client = getBot()?._client
  if (!client) return false
  if (bridge.client !== client) bridgeBind(client)
  bridge.started = true
  registerChannels()
  return true
}

/** Reset the session when the connection goes away. */
export const bridgeReset = () => {
  bridgeStop()
  const bridge = state?.bridge
  if (!bridge) return
  bridge.warned = false
  bridge.prefixes = []
}

// ---------------------------------------------------------------------------
// outgoing commands
// ---------------------------------------------------------------------------

/** True when this chat line belongs to the bot rather than to the server. */
export const bridgeShouldIntercept = (message) => {
  const bridge = state?.bridge
  if (!bridge || !bridge.active || !bridge.key) return false
  if (typeof message !== 'string' || !message) return false
  if (message.startsWith('/')) return false
  return bridge.prefixes.some(prefix => message.startsWith(prefix))
}

/** Sends the line to the bot, encrypted, and shows nothing in chat. */
export const bridgeSendCommand = async (message) => {
  const bridge = state?.bridge
  if (!bridge || !bridge.active || !bridge.key) return false

  try {
    const sealed = await encrypt(bridge.key, encoder.encode(JSON.stringify({ text: message, at: Date.now() })))
    if (!sealed) return false
    const sent = sendFrame({ v: PROTOCOL, t: 'cmd', d: sealed })
    if (!sent) warnOnce('The command could not reach the bot; is the extras plugin running?')
    return sent
  } catch (error) {
    warnOnce(`The command could not be sent to the bot: ${error?.message ?? error}`)
    return false
  }
}

export const bridgeSummary = () => {
  const bridge = state?.bridge
  if (!bridge) return { enabled: false }
  return {
    enabled: bridge.enabled,
    started: bridge.started,
    registered: bridge.registered,
    active: bridge.active,
    prefixes: bridge.prefixes,
    pending: bridge.pending.size,
  }
}
