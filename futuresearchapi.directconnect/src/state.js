//@ts-check
// Shared runtime state for the mod, plus the one-line subscription the overlay uses.
//
// A plain object on purpose: the bundle has no React of its own, and the mod also has
// to load in the node smoke test, where there is no DOM.

export const state = {
  active: false,
  /** the mod definition MCraft passed in */
  mod: null,
  /** MCraft's settings proxy for this mod; the loader persists writes to it */
  settings: null,
  /** bumped when a setting changes, so the overlay re-renders */
  settingsVersion: 0,
  /** 'idle' | 'loading' | 'ready' | 'unsupported' — the Puter.js script */
  puter: 'idle',
  /** the last connection this mod rerouted, as `host:port` */
  lastTarget: '',
  /** set when the transport cannot be used, so the panel can say why */
  error: '',
  /** true once the WebSocket patch is in place */
  patched: false,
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

/** @param {Record<string, any>} patch */
export const setState = (patch) => {
  Object.assign(state, patch)
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch (error) {
      console.warn('[directconnect] overlay listener failed', error)
    }
  }
}

/** Read one of this mod's settings, tolerating a missing settings proxy. */
export const setting = (name, fallback) => {
  const value = state.settings?.[name]
  return value === undefined || value === null ? fallback : value
}
