//@ts-check
// The transport: a real TCP socket behind MCraft's `WebSocket`.
//
// MCraft opens a server connection one of two ways. Through its proxy (a WebSocket that
// the proxy turns into TCP), or — for addresses that already start with `ws://` or
// `wss://` — by wrapping a WebSocket in a stream itself, in
// `src/mineflayer/websocket-core.ts`:
//
//   const ws = new WebSocket(`wss://host/path?client_mcraft=`)
//   ws.addEventListener('open' | 'message' | 'close' | 'error', …)
//   ws.send(bytes)            // bytes in, bytes out
//
// So a WebSocket is all MCraft needs to be handed a usable connection, and this mod
// provides one that is not a WebSocket at all: `puter.net.Socket` is a real TCP socket
// (see `puter.js`), and `DirectSocket` below presents it with the WebSocket surface
// MCraft uses. The stream MCraft builds around it therefore carries the Minecraft
// protocol to the game server itself, with no proxy in between.
//
// Only URLs this mod builds are touched (`wss://direct.puter.invalid/?target=host:port`);
// every other WebSocket, MCraft's own included, goes to the browser untouched.

import { ensurePuter } from './puter.js'
import { setState } from './state.js'

/** A host that never resolves: a direct URL is recognised by it, and nothing dials it. */
export const DIRECT_HOST = 'direct.puter.invalid'

const DIRECT_ORIGIN = `wss://${DIRECT_HOST}/`

/** @param {string} host @param {string | number} port */
export const directUrlFor = (host, port) => `${DIRECT_ORIGIN}?target=${encodeURIComponent(`${host}:${port}`)}`

/** @param {unknown} url */
export const isDirectUrl = (url) => typeof url === 'string' && url.startsWith(DIRECT_ORIGIN)

/** The `host:port` a direct URL stands for. */
const targetOf = (url) => {
  try {
    return new URL(url).searchParams.get('target') ?? ''
  } catch {
    return ''
  }
}

/** @param {string} target */
const splitTarget = (target) => {
  const index = target.lastIndexOf(':')
  if (index === -1) return { host: target, port: 25_565 }
  const port = Number(target.slice(index + 1))
  return {
    host: target.slice(0, index),
    port: Number.isInteger(port) && port > 0 ? port : 25_565,
  }
}

/** @param {any} data */
const toArrayBuffer = (data) => {
  if (data instanceof ArrayBuffer) return data
  if (ArrayBuffer.isView(data)) return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
  if (typeof data === 'string') return new TextEncoder().encode(data).buffer
  return new ArrayBuffer(0)
}

/** @param {any} data */
const toBytes = (data) => {
  if (typeof data === 'string') return data
  if (data instanceof ArrayBuffer) return new Uint8Array(data)
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  return new Uint8Array(0)
}

const messageEvent = (/** @type {any} */ data) => {
  if (typeof MessageEvent === 'function') return new MessageEvent('message', { data })
  return Object.assign(new Event('message'), { data })
}

/**
 * The WebSocket MCraft thinks it has. Same four events, same `send`, backed by a
 * `puter.net.Socket` to the real game server.
 */
class DirectSocket extends EventTarget {
  /** @param {string} url */
  constructor (url) {
    super()
    this.url = url
    this.readyState = 0
    this.binaryType = 'arraybuffer'
    this.protocol = ''
    this.extensions = ''
    /** @type {any} */
    this._socket = null
    /** @type {any[]} */
    this._queue = []
    this._closed = false
    void this._start()
  }

  async _start () {
    const target = targetOf(this.url)
    const { host, port } = splitTarget(target)
    if (!host) {
      this._fail('The connection has no server address')
      return
    }
    let Socket
    try {
      Socket = await ensurePuter()
    } catch (error) {
      this._fail(error)
      return
    }
    if (this._closed) return

    setState({ lastTarget: `${host}:${port}`, error: '' })
    let socket
    try {
      // eslint-disable-next-line new-cap
      socket = new Socket(host, port)
    } catch (error) {
      this._fail(error)
      return
    }
    this._socket = socket

    socket.on('open', () => {
      if (this._closed) return
      this.readyState = 1
      this.dispatchEvent(new Event('open'))
      for (const chunk of this._queue.splice(0)) this._write(chunk)
    })
    socket.on('data', (/** @type {any} */ data) => {
      this.dispatchEvent(messageEvent(toArrayBuffer(data)))
    })
    socket.on('close', () => {
      if (this.readyState === 3) return
      this.readyState = 3
      this.dispatchEvent(new Event('close'))
    })
    socket.on('error', (/** @type {any} */ error) => {
      this._fail(error)
    })
  }

  /** @param {any} chunk */
  _write (chunk) {
    try {
      this._socket?.write(toBytes(chunk))
    } catch (error) {
      this._fail(error)
    }
  }

  /** @param {any} data */
  send (data) {
    if (this._closed) throw new Error('The direct connection is closed')
    const chunk = toBytes(data)
    if (this.readyState === 1) {
      this._write(chunk)
      return
    }
    this._queue.push(chunk)
  }

  /** @param {any} [reason] */
  _fail (reason) {
    if (this.readyState === 3) return
    const message = String(reason?.message ?? reason ?? 'connection failed')
    setState({ error: `Direct connection failed: ${message}` })
    this.readyState = 3
    this.dispatchEvent(new Event('error'))
    this.dispatchEvent(new Event('close'))
  }

  close () {
    if (this._closed) return
    this._closed = true
    this.readyState = 3
    try {
      this._socket?.close?.()
    } catch {
      // already gone
    }
    this.dispatchEvent(new Event('close'))
  }

  // The WebSocket surface MCraft and net-browserify reach for.
  addEventListener (/** @type {string} */ type, /** @type {any} */ listener, /** @type {any} */ options) {
    super.addEventListener(type, listener, options)
  }
}

/** @typedef {typeof globalThis.WebSocket} NativeWebSocketType */
/** @type {NativeWebSocketType | null} */
let native = null

export const installWebSocketPatch = () => {
  if (native) return true
  const Native = globalThis.WebSocket
  if (typeof Native !== 'function') return false
  native = Native

  const Patched = function (/** @type {any} */ url, /** @type {any} */ protocols) {
    if (isDirectUrl(url)) return new DirectSocket(String(url))
    return protocols === undefined ? new Native(url) : new Native(url, protocols)
  }
  Patched.prototype = Native.prototype
  for (const key of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) {
    // @ts-expect-error index access on the constructor
    Patched[key] = Native[key]
  }
  globalThis.WebSocket = /** @type {any} */ (Patched)
  setState({ patched: true })
  return true
}

export const removeWebSocketPatch = () => {
  if (!native) return
  globalThis.WebSocket = native
  native = null
  setState({ patched: false })
}
