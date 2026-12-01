//@ts-check
// Shared runtime state for the mod, plus a one-line subscription the overlay uses.
//
// A plain object on purpose: the bundle has no React or valtio of its own, and the
// mod also has to load in the node smoke test, where neither `window.mcraft` nor a
// DOM exists. Everything here is process-local.

/** @typedef {'off' | 'checking' | 'connected' | 'disconnected' | 'unreachable'} Phase */

export const state = {
  active: false,
  /** the mod definition MCraft passed in */
  mod: null,
  /** MCraft's settings proxy for this mod; the loader persists writes to it */
  settings: null,
  /** bumped when the settings proxy changes, so the overlay re-renders */
  settingsVersion: 0,
  /** @type {Phase} */
  phase: 'off',
  endpoint: '',
  exitIp: '',
  country: '',
  countryCode: '',
  error: '',
  busy: false,
  checkedAt: 0,
  /** true once the lastConnectOptions hook is in place */
  hooked: false,
  /** true once the serversList overlay is registered */
  registered: false,
  /** cleanup callbacks collected during activation */
  lifecycle: /** @type {Array<() => void>} */ ([]),
}

const listeners = new Set()

/** @param {() => void} listener */
export const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const notify = () => {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch (error) {
      console.warn('[tortransport] overlay listener failed', error)
    }
  }
}

/** @param {Record<string, any>} patch */
export const setState = (patch) => {
  Object.assign(state, patch)
  notify()
}

/** Read one of this mod's settings, tolerating a missing settings proxy. */
export const setting = (name, fallback) => {
  const value = state.settings?.[name]
  return value === undefined || value === null ? fallback : value
}
