//@ts-check
// Puter.js, the only way a page can open a real TCP socket.
//
// Browsers have no TCP API, so a client has to borrow one. Puter's `puter.net.Socket`
// is a raw TCP socket the page opens through Puter's relay (the Wisp protocol over a
// single WebSocket), documented at https://docs.puter.com/Networking/Socket — no
// account setup, no server of ours, and it can dial any host and port.
//
// The script is loaded on demand, once: MCraft pages do not include it.

import { setState, state } from './state.js'

const SCRIPT_URL = 'https://js.puter.com/v2/'

/** @type {Promise<any> | null} */
let loading = null

/** Resolve to `puter.net.Socket`, loading Puter.js the first time. */
export const ensurePuter = () => {
  loading ??= load()
  return loading
}

const load = async () => {
  setState({ puter: 'loading' })
  if (!globalThis.puter) await injectScript()
  const Socket = globalThis.puter?.net?.Socket
  if (typeof Socket !== 'function') {
    setState({ puter: 'unsupported', error: 'Puter.js loaded without puter.net.Socket' })
    throw new Error('puter.net.Socket is not available')
  }
  setState({ puter: 'ready', error: '' })
  return Socket
}

const injectScript = () => new Promise((resolve, reject) => {
  const existing = document.querySelector(`script[src="${SCRIPT_URL}"]`)
  if (existing) {
    existing.addEventListener('load', () => resolve(undefined))
    existing.addEventListener('error', () => reject(new Error('Puter.js failed to load')))
    return
  }
  const script = document.createElement('script')
  script.src = SCRIPT_URL
  script.async = true
  script.addEventListener('load', () => resolve(undefined))
  script.addEventListener('error', () => reject(new Error('Puter.js failed to load')))
  document.head.append(script)
})

/** Show what the transport is waiting for, before the first connection needs it. */
export const warmUp = () => {
  if (state.puter === 'ready' || state.puter === 'loading') return
  void ensurePuter().catch((error) => {
    setState({ error: String(error?.message ?? error) })
  })
}
