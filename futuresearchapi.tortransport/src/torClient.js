//@ts-check
// Talking to the Tor egress proxy.
//
// MCraft reaches servers through a proxy server (a small HTTP/WebSocket relay that
// opens the TCP connection for the page). A browser cannot use a SOCKS proxy, so the
// Tor hop lives on that relay: it dials the game server through Tor, and it is also the
// only place that can rotate a circuit or report the exit node. This module speaks to
// the relay over the same origin MCraft connects through, on five small JSON routes:
//
//   GET  /tor/status                     -> a status object (shape below)
//   POST /tor/connect                    -> start the Tor session, same shape
//   POST /tor/disconnect                 -> stop it
//   POST /tor/new-identity               -> ask Tor for a new circuit (NEWNYM)
//   POST /tor/exit-location {"country"}  -> pin the exit to a country (empty = anywhere)
//
// A status object is `{ connected, exitIp, country, countryCode }`; the reader below is
// deliberately forgiving about the field names, because the relay is not ours.

import { setting, setState, state } from './state.js'

const REQUEST_TIMEOUT_MS = 8_000

/** @param {unknown} value */
export const normalizeEndpoint = (value) => String(value ?? '').trim().replace(/\/+$/, '')

/** @param {unknown} error */
export const describeError = (error) => {
  if (!error) return 'Unknown error'
  const message = /** @type {any} */ (error)?.message ?? String(error)
  if (message === 'The operation was aborted.') return 'The Tor proxy did not answer'
  return message
}

/** @param {any} json */
const readStatus = (json) => {
  if (!json || typeof json !== 'object') return { connected: false, exitIp: '', country: '', countryCode: '' }
  const exitIp = json.exitIp ?? json.exit_ip ?? json.ip ?? ''
  const countryCode = String(json.countryCode ?? json.country_code ?? json.cc ?? '').toUpperCase()
  const country = String(json.country ?? json.countryName ?? countryCode ?? '')
  const connected = json.connected ?? json.torConnected ?? Boolean(exitIp)
  return {
    connected: Boolean(connected),
    exitIp: String(exitIp || ''),
    country,
    countryCode,
  }
}

/** @param {any} status */
const fields = (status) => ({
  exitIp: status.exitIp,
  country: status.country,
  countryCode: status.countryCode,
})

/**
 * @param {string} path
 * @param {{ method?: string, body?: any }} [options]
 */
const request = async (path, { method = 'GET', body } = {}) => {
  const endpoint = normalizeEndpoint(setting('torEndpoint', ''))
  if (!endpoint) throw new Error('No Tor proxy URL is set in this mod\'s settings')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    let response
    try {
      response = await fetch(`${endpoint}${path}`, {
        method,
        signal: controller.signal,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch (error) {
      if (controller.signal.aborted) throw new Error('The Tor proxy did not answer')
      throw new Error(`Could not reach the Tor proxy (${describeError(error)})`)
    }
    if (!response.ok) throw new Error(`The Tor proxy answered ${response.status} for ${path}`)
    const text = await response.text()
    if (!text) return {}
    try {
      return JSON.parse(text)
    } catch {
      return {}
    }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Refresh the session state shown in the overlay.
 * @param {{ silent?: boolean }} [options]
 */
export const refreshStatus = async ({ silent = false } = {}) => {
  const endpoint = normalizeEndpoint(setting('torEndpoint', ''))
  setState({ endpoint })
  if (!endpoint) {
    setState({ phase: 'off', error: '' })
    return null
  }
  if (!silent) setState({ phase: 'checking', error: '' })
  try {
    const status = readStatus(await request('/tor/status'))
    setState({
      ...fields(status),
      phase: status.connected ? 'connected' : 'disconnected',
      error: '',
      checkedAt: Date.now(),
    })
    return status
  } catch (error) {
    setState({ phase: 'unreachable', error: describeError(error), checkedAt: Date.now() })
    return null
  }
}

/** Read the status, or throw: used by actions that must not act blind. */
const requireStatus = async () => {
  const status = readStatus(await request('/tor/status'))
  setState({ ...fields(status), phase: status.connected ? 'connected' : 'disconnected', error: '' })
  return status
}

/** Bring the Tor session up if it is not already. */
export const ensureSession = async () => {
  const status = await requireStatus()
  if (status.connected) return status
  await request('/tor/connect', { method: 'POST' })
  return requireStatus()
}

/** Connect first when needed, then ask for a fresh circuit. */
export const newIdentity = async () => {
  await ensureSession()
  await request('/tor/new-identity', { method: 'POST' })
  return refreshStatus()
}

/** Pin (or unpin, with an empty country) the exit location and rotate onto it. */
export const setExitCountry = async (country) => {
  await request('/tor/exit-location', { method: 'POST', body: { country: String(country ?? '') } })
  await request('/tor/new-identity', { method: 'POST' }).catch(() => {})
  return refreshStatus()
}

export const disconnectSession = async () => {
  await request('/tor/disconnect', { method: 'POST' })
  return refreshStatus()
}

/** Whether a connection attempt currently belongs to a game server. */
export const currentPhase = () => state.phase
