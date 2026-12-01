//@ts-check
// The overlay on MCraft's server list.
//
// MCraft's multiplayer screen is React and exposes injectable places for mods, so this
// is a real React component registered into `serversList` rather than a panel drawn over
// the page by hand: it sits inside the screen and disappears with it (the screen is
// rendered with `hidden` while another modal is on top). React itself comes from
// `window.mcraft.React`; a mod bundle carries none of its own.
//
// One control: direct connections on or off.

import { setState, setting, state, subscribe } from './state.js'

const PLACE = 'serversList'
const WRAPPER_ID = 'direct-connect'

const panel = {
  position: 'fixed',
  right: '16px',
  bottom: '16px',
  width: '244px',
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
const status = { fontSize: '11px', wordBreak: 'break-word' }

export const registerOverlay = () => {
  const ui = globalThis.mcraft?.ui
  if (!ui || typeof ui.registerReactWrapper !== 'function') return false
  ui.registerReactWrapper(PLACE, WRAPPER_ID, DirectOverlay)
  state.registered = true
  return true
}

export const unregisterOverlay = () => {
  const registered = globalThis.mcraft?.ui?.registeredReactWrappers
  if (registered?.[PLACE]) delete registered[PLACE][WRAPPER_ID]
  state.registered = false
}

/**
 * MCraft renders an injected place as (wrapper wrapping the original screen), so the
 * screen arrives as `children` and must be rendered as-is. `hidden` is the screen's own
 * prop: it is set while another modal is on top, and the overlay goes away with it.
 */
const DirectOverlay = (props) => {
  const React = globalThis.mcraft?.React
  if (!React) return props?.children ?? null
  const children = props?.children ?? null
  if (props?.hidden) return children
  return React.createElement(React.Fragment, null, children, React.createElement(DirectPanel))
}

const DirectPanel = () => {
  const React = globalThis.mcraft?.React
  const h = React.createElement
  const [, bump] = React.useState(0)

  React.useEffect(() => subscribe(() => bump((value) => value + 1)), [])

  const enabled = Boolean(setting('directEnabled', true))

  const toggle = () => {
    if (!state.settings) return
    state.settings.directEnabled = !enabled
    setState({ settingsVersion: state.settingsVersion + 1, error: '' })
  }

  const line = () => {
    if (!state.patched) return { text: 'This MCraft build has no WebSocket to take over', color: '#ff8f8f' }
    if (state.error) return { text: state.error, color: '#ff8f8f' }
    if (state.puter === 'loading') return { text: 'Loading the TCP transport…', color: '#d0d0d0' }
    if (state.puter === 'unsupported') return { text: 'The TCP transport is unavailable', color: '#ff8f8f' }
    if (!enabled) return { text: 'Off: connections use MCraft\'s proxy', color: '#9a9a9a' }
    if (state.lastTarget) return { text: `Direct · ${state.lastTarget}`, color: '#8ce07a' }
    return { text: 'On: the next connection goes straight to the server', color: '#8ce07a' }
  }
  const current = line()

  return h(
    'div',
    { style: panel, 'data-test-id': 'direct-connect-panel' },
    h('div', { style: header },
      h('span', { style: title }, 'Direct connect'),
      h('span', { style: { ...dot, background: enabled ? '#4caf50' : '#e05252' }, 'aria-hidden': true })),
    h(
      'button',
      {
        type: 'button',
        style: {
          width: '100%',
          padding: '6px 8px',
          border: 'none',
          borderRadius: '4px',
          color: '#fff',
          font: 'inherit',
          fontSize: '12px',
          cursor: 'pointer',
          background: enabled ? '#2f7d32' : '#a33a3a',
        },
        title: enabled ? 'Connect through a real TCP socket instead of the proxy' : 'Use MCraft\'s proxy again',
        onClick: toggle,
      },
      enabled ? 'Direct: on' : 'Direct: off',
    ),
    h('div', { style: { ...status, color: current.color } }, current.text),
  )
}
