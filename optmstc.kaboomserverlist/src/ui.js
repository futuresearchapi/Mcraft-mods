//@ts-check
import { API_FAILURE_HINT } from './uiText.js'
import { displayEntries, join, refresh } from './serverList.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// the server list panel
//
// The Fabric mod adds its servers to the multiplayer screen. MCraft's server
// list is its own React screen with no hook for a mod, so the closest port is a
// panel over the client: the same list, the same order, one click to join.
// Plain DOM on purpose - a mod bundle has no React of its own.
// ---------------------------------------------------------------------------

const CLOSE_LABEL = 'Close'
const REFRESH_LABEL = 'Refresh'

const style = (element, rules) => {
  for (const [key, value] of Object.entries(rules)) element.style[key] = value
}

const ago = (ms) => {
  if (!ms) return 'never'
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (seconds < 90) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  return minutes < 90 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`
}

export const closePanel = () => {
  try {
    state.panel?.remove()
  } catch {
    // Already gone with the page.
  }
  state.panel = null
}

const button = (doc, label, onClick, primary = false) => {
  const element = doc.createElement('button')
  element.textContent = label
  style(element, {
    background: primary ? '#3c8527' : '#4a4a4f',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    padding: '6px 12px',
    cursor: 'pointer',
    font: 'inherit',
    fontSize: '13px',
  })
  element.addEventListener('click', onClick)
  return element
}

const render = (doc, panel, list) => {
  list.textContent = ''

  const entries = displayEntries()
  if (!entries.length) {
    const empty = doc.createElement('div')
    empty.textContent = state.error ? `${state.error}. ${API_FAILURE_HINT}` : 'No servers are up right now.'
    style(empty, { color: '#d0d0d0', padding: '12px', fontSize: '13px' })
    list.append(empty)
    return
  }

  for (const entry of entries) {
    const row = doc.createElement('div')
    style(row, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
      padding: '8px 10px',
      borderBottom: '1px solid #2b2b2f',
    })

    const label = doc.createElement('div')
    style(label, { display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '13px' })
    const title = doc.createElement('div')
    title.textContent = `${entry.name}${entry.ownerName ? ` (owned by ${entry.ownerName})` : ''}`
    const detail = doc.createElement('div')
    detail.textContent = `${entry.online} online — ${entry.address}`
    style(detail, { color: '#9a9a9a', fontSize: '12px' })
    label.append(title, detail)

    row.append(label, button(doc, 'Join', () => join(entry), true))
    list.append(row)
  }
}

/** Open (or re-render) the panel. Returns false when there is no DOM to draw in. */
export const openPanel = () => {
  const doc = globalThis.document
  if (!doc?.body) return false

  closePanel()

  const overlay = doc.createElement('div')
  style(overlay, {
    position: 'fixed',
    inset: '0',
    background: 'rgba(0, 0, 0, 0.6)',
    zIndex: '10000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  })

  const panel = doc.createElement('div')
  style(panel, {
    background: '#1e1e21',
    color: '#fff',
    width: 'min(560px, 92vw)',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '6px',
    border: '1px solid #3a3a3f',
    fontFamily: 'inherit',
    boxShadow: '0 8px 40px rgba(0, 0, 0, 0.5)',
  })

  const header = doc.createElement('div')
  style(header, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '12px 14px',
    borderBottom: '1px solid #3a3a3f',
  })

  const heading = doc.createElement('div')
  const title = doc.createElement('div')
  title.textContent = 'Kaboom Server List'
  style(title, { fontSize: '15px', fontWeight: '600' })
  const status = doc.createElement('div')
  status.textContent = `${state.entries.length} servers, updated ${ago(state.loadedAt)}`
  style(status, { color: '#9a9a9a', fontSize: '12px' })
  heading.append(title, status)

  const actions = doc.createElement('div')
  style(actions, { display: 'flex', gap: '8px' })
  const list = doc.createElement('div')
  style(list, { overflowY: 'auto', padding: '4px 14px 14px' })

  const refreshButton = button(doc, REFRESH_LABEL, () => {
    refreshButton.disabled = true
    refreshButton.textContent = 'Refreshing...'
    return refresh()
      .catch(() => {})
      .finally(() => {
        refreshButton.disabled = false
        refreshButton.textContent = REFRESH_LABEL
        status.textContent = `${state.entries.length} servers, updated ${ago(state.loadedAt)}`
        render(doc, panel, list)
      })
  })
  actions.append(refreshButton, button(doc, CLOSE_LABEL, closePanel))
  header.append(heading, actions)

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closePanel()
  })

  panel.append(header, list)
  overlay.append(panel)
  doc.body.append(overlay)
  state.panel = overlay
  render(doc, panel, list)
  return true
}
