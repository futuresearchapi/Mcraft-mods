//@ts-check
import { saveConfig } from './config.js'
import { state } from './state.js'
import { categories, modulesIn, searchModules } from './systems/modules/modules.js'

// ---------------------------------------------------------------------------
// the module list
//
// Meteor's ClickGUI is a window per category with a row per module and a
// settings screen behind each one. MCraft's mod UI is the page itself, so the
// same list is drawn as a panel over the client - plain DOM, because a bundled
// mod has no React of its own.
// ---------------------------------------------------------------------------

const style = (element, rules) => {
  for (const [key, value] of Object.entries(rules)) element.style[key] = value
}

export const closePanel = () => {
  try {
    state.panel?.remove()
  } catch {
    // Already gone with the page.
  }
  state.panel = null
  state.panelRerender = null
}

/** Redraw the open panel, so a command keeps it in step. */
export const refreshPanel = () => state?.panelRerender?.()

const button = (doc, label, onClick, primary = false) => {
  const element = doc.createElement('button')
  element.textContent = label
  style(element, {
    background: primary ? '#3c8527' : '#4a4a4f',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    padding: '4px 10px',
    cursor: 'pointer',
    font: 'inherit',
    fontSize: '12px',
    minWidth: '44px',
  })
  element.addEventListener('click', (event) => {
    event.stopPropagation()
    onClick()
  })
  return element
}

const row = (doc, children, rules = {}) => {
  const element = doc.createElement('div')
  style(element, { display: 'flex', alignItems: 'center', gap: '8px', ...rules })
  element.append(...children)
  return element
}

/** The settings of one module, drawn under its row. */
const renderSettings = (doc, module, rerender) => {
  const container = doc.createElement('div')
  style(container, {
    padding: '8px 10px 12px 18px',
    borderBottom: '1px solid #2b2b2f',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  })

  if (!module.settings.list.length) {
    const empty = doc.createElement('div')
    empty.textContent = 'This module has no settings.'
    style(empty, { color: '#9a9a9a', fontSize: '12px' })
    container.append(empty)
    return container
  }

  for (const setting of module.settings.list) {
    const line = row(doc, [], { justifyContent: 'space-between', fontSize: '12px' })

    const label = doc.createElement('div')
    style(label, { display: 'flex', flexDirection: 'column', gap: '1px', maxWidth: '62%' })
    const name = doc.createElement('div')
    name.textContent = setting.name
    style(name, { color: '#e0e0e0' })
    label.append(name)
    if (setting.description) {
      const description = doc.createElement('div')
      description.textContent = setting.description
      style(description, { color: '#8a8a8a', fontSize: '11px' })
      label.append(description)
    }

    let control
    if (setting.kind === 'bool') {
      control = doc.createElement('input')
      control.type = 'checkbox'
      control.checked = Boolean(setting.get())
      control.addEventListener('change', () => {
        setting.set(control.checked)
        saveConfig()
      })
    } else {
      control = doc.createElement('input')
      control.type = 'text'
      control.value = setting.kind === 'list' ? (setting.get() ?? []).join(', ') : String(setting.get() ?? '')
      style(control, {
        background: '#2a2a2e',
        color: '#fff',
        border: '1px solid #3a3a3f',
        borderRadius: '4px',
        padding: '3px 6px',
        font: 'inherit',
        fontSize: '12px',
        width: '150px',
      })
      control.addEventListener('change', () => {
        setting.set(control.value)
        control.value = setting.kind === 'list' ? (setting.get() ?? []).join(', ') : String(setting.get() ?? '')
        saveConfig()
      })
    }

    line.append(label, control)
    container.append(line)
  }

  void rerender
  return container
}

/** The list for one category (or a search result). */
const renderList = (doc, list, category, query, rerender) => {
  list.textContent = ''

  const modules = query
    ? searchModules(query)
    : category === 'Active'
      ? [...state.modules.values()].filter(module => module.active)
      : modulesIn(category)

  if (!modules.length) {
    const empty = doc.createElement('div')
    empty.textContent = query ? `No module matches "${query}"` : 'No modules active'
    style(empty, { color: '#9a9a9a', padding: '14px', fontSize: '13px' })
    list.append(empty)
    return
  }

  for (const module of modules) {
    const item = doc.createElement('div')
    style(item, { borderBottom: '1px solid #2b2b2f' })

    const header = row(doc, [], { padding: '8px 12px', cursor: 'pointer' })
    const info = doc.createElement('div')
    style(info, { display: 'flex', flexDirection: 'column', gap: '2px', flex: '1', minWidth: '0' })

    const title = doc.createElement('div')
    title.textContent = `${module.title}${module.active ? ' (on)' : ''}`
    style(title, {
      fontSize: '13px',
      fontWeight: '600',
      color: module.active ? '#7ee787' : module.available ? '#ffffff' : '#8a8a8a',
    })
    const description = doc.createElement('div')
    description.textContent = module.available ? module.description : `${module.description} — not available: this client has no hook for it.`
    style(description, { color: '#9a9a9a', fontSize: '11px' })
    info.append(title, description)

    const toggle = button(doc, module.active ? 'Disable' : 'Enable', () => {
      module.toggle()
      rerender()
    }, !module.active)

    const settingsButton = button(doc, 'Settings', () => {
      const existing = item.querySelector('[data-settings="1"]')
      if (existing) {
        existing.remove()
        return
      }
      const panel = renderSettings(doc, module, rerender)
      panel.dataset.settings = '1'
      item.append(panel)
    })

    header.append(info, settingsButton, toggle)
    item.append(header)
    list.append(item)
  }
}

/** Open (or redraw) the panel. Returns false when there is no DOM to draw in. */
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
    width: 'min(760px, 94vw)',
    maxHeight: '82vh',
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '6px',
    border: '1px solid #3a3a3f',
    fontFamily: 'inherit',
    boxShadow: '0 8px 40px rgba(0, 0, 0, 0.5)',
  })

  const header = row(doc, [], {
    justifyContent: 'space-between',
    padding: '12px 14px',
    borderBottom: '1px solid #3a3a3f',
  })

  const heading = doc.createElement('div')
  const title = doc.createElement('div')
  title.textContent = 'Meteor Client'
  style(title, { fontSize: '15px', fontWeight: '600' })
  const status = doc.createElement('div')
  const active = [...state.modules.values()].filter(module => module.active).length
  status.textContent = `${state.modules.size} modules, ${active} active`
  style(status, { color: '#9a9a9a', fontSize: '12px' })
  heading.append(title, status)
  header.append(heading, button(doc, 'Close', closePanel))

  const body = row(doc, [], { alignItems: 'stretch', minHeight: '0', flex: '1' })

  const sidebar = doc.createElement('div')
  style(sidebar, {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '10px',
    borderRight: '1px solid #3a3a3f',
    minWidth: '130px',
  })

  const list = doc.createElement('div')
  style(list, { overflowY: 'auto', flex: '1' })

  const search = doc.createElement('input')
  search.type = 'text'
  search.placeholder = 'Search'
  search.value = ''
  style(search, {
    background: '#2a2a2e',
    color: '#fff',
    border: '1px solid #3a3a3f',
    borderRadius: '4px',
    padding: '4px 6px',
    font: 'inherit',
    fontSize: '12px',
    marginBottom: '6px',
  })

  let selected = categories()[0]

  const rerender = () => {
    renderList(doc, list, selected, (search.value ?? '').trim(), rerender)
    const count = [...state.modules.values()].filter(module => module.active).length
    status.textContent = `${state.modules.size} modules, ${count} active`
    for (const element of sidebar.querySelectorAll('button')) {
      const isSelected = element.textContent === selected
      element.style.background = isSelected ? '#3c8527' : '#4a4a4f'
    }
  }

  const tabs = ['Active', ...categories()]
  for (const category of tabs) {
    const tab = doc.createElement('button')
    tab.textContent = category
    style(tab, {
      background: '#4a4a4f',
      color: '#fff',
      border: 'none',
      borderRadius: '4px',
      padding: '5px 8px',
      cursor: 'pointer',
      font: 'inherit',
      fontSize: '12px',
      textAlign: 'left',
    })
    tab.addEventListener('click', () => {
      selected = category
      search.value = ''
      rerender()
    })
    sidebar.append(tab)
  }

  search.addEventListener('input', rerender)
  sidebar.append(search)

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closePanel()
  })

  body.append(sidebar, list)
  panel.append(header, body)
  overlay.append(panel)
  doc.body.append(overlay)
  state.panel = overlay
  state.panelRerender = rerender
  rerender()
  return true
}
