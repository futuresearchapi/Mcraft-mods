//@ts-check
// The overlay on MCraft's server list.
//
// MCraft's multiplayer screen is React and exposes injectable places for mods, so this
// is a real React component registered into `serversList` rather than a panel drawn over
// the page by hand: it sits inside the screen, and it disappears with it (the screen is
// rendered with `hidden` when another modal is on top). React itself comes from
// `window.mcraft.React`; a mod bundle carries none of its own.
//
// No chat commands: three controls, all buttons or a picker.

import { setting, setState, state, subscribe } from './state.js'
import {
  describeError,
  disconnectSession,
  newIdentity,
  normalizeEndpoint,
  refreshStatus,
  setExitCountry,
} from './torClient.js'

const PLACE = 'serversList'
const WRAPPER_ID = 'tor-transport'
const POLL_MS = 15_000
const NO_ENDPOINT = 'Set the Tor proxy URL in this mod\'s settings'

/** Common Tor exit countries; the relay decides which of them it can honour. */
const EXIT_COUNTRIES = [
  ['', 'Anywhere'],
  ['NL', 'Netherlands'],
  ['US', 'United States'],
  ['DE', 'Germany'],
  ['CH', 'Switzerland'],
  ['SE', 'Sweden'],
  ['NO', 'Norway'],
  ['FI', 'Finland'],
  ['DK', 'Denmark'],
  ['IS', 'Iceland'],
  ['FR', 'France'],
  ['GB', 'United Kingdom'],
  ['AT', 'Austria'],
  ['BE', 'Belgium'],
  ['CZ', 'Czechia'],
  ['PL', 'Poland'],
  ['RO', 'Romania'],
  ['ES', 'Spain'],
  ['IT', 'Italy'],
  ['LU', 'Luxembourg'],
  ['CA', 'Canada'],
  ['BR', 'Brazil'],
  ['JP', 'Japan'],
  ['SG', 'Singapore'],
  ['AU', 'Australia'],
]

// ---------------------------------------------------------------------------
// styles
// ---------------------------------------------------------------------------

const panel = {
  position: 'fixed',
  right: '16px',
  bottom: '16px',
  width: '236px',
  zIndex: '10001',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  padding: '10px',
  background: 'rgba(30, 30, 33, 0.97)',
  color: '#fff',
  border: '1px solid #3a3a3f',
  borderRadius: '6px',
  boxShadow: '0 8px 40px rgba(0, 0, 0, 0.5)',
  fontFamily: 'inherit',
  fontSize: '12px',
  lineHeight: '1.35',
}

const header = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }
const title = { fontSize: '13px', fontWeight: '600', letterSpacing: '0.02em' }
const dot = { width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block' }

const button = {
  width: '100%',
  padding: '6px 8px',
  border: 'none',
  borderRadius: '4px',
  color: '#fff',
  font: 'inherit',
  fontSize: '12px',
  cursor: 'pointer',
}

const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }
const picker = {
  flex: '1',
  minWidth: '0',
  padding: '4px 6px',
  background: '#2b2b2f',
  color: '#fff',
  border: '1px solid #3a3a3f',
  borderRadius: '4px',
  font: 'inherit',
  fontSize: '12px',
}
const status = { fontSize: '11px', wordBreak: 'break-word' }

// ---------------------------------------------------------------------------
// registration
// ---------------------------------------------------------------------------

export const registerOverlay = () => {
  const ui = globalThis.mcraft?.ui
  if (!ui || typeof ui.registerReactWrapper !== 'function') return false
  ui.registerReactWrapper(PLACE, WRAPPER_ID, TorOverlay)
  state.registered = true
  return true
}

export const unregisterOverlay = () => {
  const registered = globalThis.mcraft?.ui?.registeredReactWrappers
  if (registered?.[PLACE]) delete registered[PLACE][WRAPPER_ID]
  state.registered = false
}

// ---------------------------------------------------------------------------
// the component
// ---------------------------------------------------------------------------

/**
 * MCraft renders an injected place as (wrapper wrapping the original screen), so the
 * screen arrives as `children` and must be rendered as-is. `hidden` is the screen's own
 * prop: it is set while another modal is on top, and the overlay goes away with it.
 */
const TorOverlay = (props) => {
  const React = globalThis.mcraft?.React
  if (!React) return props?.children ?? null
  const children = props?.children ?? null
  if (props?.hidden) return children
  return React.createElement(React.Fragment, null, children, React.createElement(TorPanel))
}

const TorPanel = () => {
  const React = globalThis.mcraft?.React
  const h = React.createElement
  const [, bump] = React.useState(0)

  const endpoint = normalizeEndpoint(setting('torEndpoint', ''))
  const enabled = Boolean(setting('torEnabled', false))
  const exitCountry = String(setting('torExitCountry', '') || '').toUpperCase()
  const busy = state.busy

  React.useEffect(() => subscribe(() => bump((value) => value + 1)), [])

  // The overlay is only mounted with the server list, so this is also the poll window.
  React.useEffect(() => {
    void refreshStatus({ silent: true })
    if (!endpoint) return undefined
    const timer = setInterval(() => {
      void refreshStatus({ silent: true })
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [endpoint, enabled])

  const toggle = async () => {
    if (!state.settings) return
    if (!endpoint) {
      setState({ error: NO_ENDPOINT })
      return
    }
    const next = !enabled
    state.settings.torEnabled = next
    setState({ settingsVersion: state.settingsVersion + 1, error: '', phase: next ? state.phase : 'off' })
    if (!next) {
      // Leaving it running costs nothing and dropping it mid-session would end the game
      // connection, so only shut the session down when nobody is playing.
      if (!globalThis.bot?.player) await disconnectSession().catch(() => {})
      return
    }
    await refreshStatus().catch(() => {})
  }

  const changeIp = async () => {
    if (!endpoint || busy) return
    setState({ busy: true, error: '' })
    try {
      await newIdentity()
    } catch (error) {
      setState({ error: describeError(error), phase: 'unreachable' })
    } finally {
      setState({ busy: false })
    }
  }

  const changeExit = async (next) => {
    if (!state.settings) return
    state.settings.torExitCountry = next
    setState({ settingsVersion: state.settingsVersion + 1, error: '', busy: Boolean(endpoint) })
    if (!endpoint) {
      setState({ busy: false })
      return
    }
    try {
      await setExitCountry(next)
    } catch (error) {
      setState({ error: describeError(error) })
    } finally {
      setState({ busy: false })
    }
  }

  const line = () => {
    if (!endpoint) return { text: NO_ENDPOINT, color: '#e0b341' }
    if (state.error) return { text: state.error, color: '#ff8f8f' }
    if (busy) return { text: 'Working…', color: '#d0d0d0' }
    switch (state.phase) {
      case 'connected': {
        const place = state.country || state.countryCode
        return {
          text: `Exit ${state.exitIp || 'unknown'}${place ? ` · ${place}` : ''}`,
          color: '#8ce07a',
        }
      }
      case 'checking':
        return { text: 'Checking the Tor proxy…', color: '#d0d0d0' }
      case 'disconnected':
        return { text: 'Tor session not connected · Change IP connects it', color: '#e0b341' }
      case 'unreachable':
        return { text: 'Tor proxy unreachable', color: '#ff8f8f' }
      default:
        return { text: enabled ? 'On for new connections' : 'Off: connections go direct', color: '#9a9a9a' }
    }
  }
  const current = line()

  return h(
    'div',
    { style: panel, 'data-test-id': 'tor-transport-panel' },
    h('div', { style: header }, h('span', { style: title }, 'Tor'),
      h('span', { style: { ...dot, background: enabled ? '#4caf50' : '#e05252' }, 'aria-hidden': true })),
    h(
      'button',
      {
        type: 'button',
        style: { ...button, background: enabled ? '#2f7d32' : '#a33a3a' },
        title: enabled ? 'Send the next connection through the Tor proxy' : 'Stop using the Tor proxy',
        onClick: toggle,
      },
      enabled ? 'Tor: on' : 'Tor: off',
    ),
    h(
      'button',
      {
        type: 'button',
        style: { ...button, background: '#4a4a4f', opacity: !endpoint || busy ? 0.6 : 1, cursor: !endpoint || busy ? 'default' : 'pointer' },
        title: 'New Tor circuit, and connect the session first if it is not up yet',
        disabled: !endpoint || busy,
        onClick: changeIp,
      },
      busy ? 'Changing IP…' : 'Change IP',
    ),
    h(
      'label',
      { style: row },
      h('span', null, 'Exit location'),
      h(
        'select',
        {
          style: { ...picker, opacity: !endpoint || busy ? 0.6 : 1 },
          value: exitCountry,
          disabled: !endpoint || busy,
          onChange: (event) => void changeExit(event.target.value),
          title: 'Preferred Tor exit country',
        },
        EXIT_COUNTRIES.map(([code, label]) => h('option', { key: code || 'any', value: code }, label)),
      ),
    ),
    h('div', { style: { ...status, color: current.color } }, current.text),
  )
}
