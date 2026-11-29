//@ts-check
import { LEGACY_COLORS, LEGACY_FORMATS, URL_PATTERN } from './constants.js'

// ---------------------------------------------------------------------------
// legacy text -> chat components
// ---------------------------------------------------------------------------

const isColorCodeChar = (char) => /[0-9a-f]/i.test(char)

/**
 * Split a legacy-formatted string (`&a`, `&l`, `&x&f&f&0&0&0&0`, `§` variants) into
 * JSON chat component parts.
 * @param {string} raw
 */
export const parseLegacyText = (raw) => {
  /** @type {Array<Record<string, any>>} */
  const parts = []
  /** @type {Record<string, any>} */
  let style = {}
  let buffer = ''

  const flush = () => {
    if (!buffer) return
    parts.push({ text: buffer, ...style })
    buffer = ''
  }

  for (let i = 0; i < raw.length; i++) {
    const char = raw[i]
    const isCode = (char === '&' || char === '§') && i + 1 < raw.length

    if (!isCode) {
      buffer += char
      continue
    }

    const code = raw[i + 1].toLowerCase()

    if (code === 'x') {
      const hex = /** @type {string[]} */ ([])
      let cursor = i + 2
      for (let pair = 0; pair < 6; pair++) {
        const prefixChar = raw[cursor]
        if ((prefixChar === '&' || prefixChar === '§') && isColorCodeChar(raw[cursor + 1] ?? '')) {
          hex.push(raw[cursor + 1])
          cursor += 2
        } else {
          break
        }
      }
      if (hex.length === 6) {
        flush()
        style = { color: `#${hex.join('')}` }
        i = cursor - 1
        continue
      }
    }

    if (LEGACY_COLORS[code]) {
      flush()
      style = { color: LEGACY_COLORS[code] }
      i++
      continue
    }
    if (LEGACY_FORMATS[code]) {
      flush()
      style = { ...style, [LEGACY_FORMATS[code]]: true }
      i++
      continue
    }
    if (code === 'r') {
      flush()
      style = {}
      i++
      continue
    }

    buffer += char
  }

  flush()
  if (!parts.length) parts.push({ text: '' })

  return linkify(parts)
}

/**
 * Turn URLs inside component parts into clickable, hoverable links.
 * @param {Array<Record<string, any>>} parts
 */
const linkify = (parts) => {
  /** @type {Array<Record<string, any>>} */
  const result = []

  for (const part of parts) {
    const text = String(part.text ?? '')
    let cursor = 0
    URL_PATTERN.lastIndex = 0

    for (const match of text.matchAll(URL_PATTERN)) {
      const index = match.index ?? 0
      if (index > cursor) result.push({ ...part, text: text.slice(cursor, index) })
      const url = match[0]
      result.push({
        ...part,
        text: url,
        color: 'blue',
        underlined: true,
        clickEvent: { action: 'open_url', value: /^www\./i.test(url) ? `https://${url}` : url },
        hoverEvent: { action: 'show_text', contents: { text: 'Click here to open the URL', color: 'blue' } },
      })
      cursor = index + url.length
    }

    if (cursor < text.length) result.push({ ...part, text: text.slice(cursor) })
  }

  return result
}

/**
 * @param {any} component
 * @param {Record<string, any>} style
 */
const withFallbackStyle = (component, style) => {
  if (Array.isArray(component)) return component.map(part => withFallbackStyle(part, style))
  if (typeof component === 'string') component = { text: component }
  const result = { ...component }
  for (const key of ['color', 'bold', 'italic', 'underlined', 'strikethrough', 'obfuscated']) {
    if (result[key] === undefined && style[key] !== undefined) result[key] = style[key]
  }
  if (result.clickEvent === undefined && style.clickEvent !== undefined) result.clickEvent = style.clickEvent
  if (result.hoverEvent === undefined && style.hoverEvent !== undefined) result.hoverEvent = style.hoverEvent
  return result
}

/**
 * Render a chat format component, replacing the `MESSAGE` / `USERNAME` placeholders.
 * Mirrors ChipmunkMod's CustomChatComponentRenderer.
 * @param {any} format
 * @param {{ message: any, username: string, rawMessage: string }} context
 * @returns {any}
 */
export const renderFormat = (format, context) => {
  // String fields (click events, hover texts) get the raw message, like ChipmunkMod's context args.
  const substitutes = { MESSAGE: context.rawMessage, USERNAME: context.username }

  /** @param {any} node */
  const render = (node) => {
    if (Array.isArray(node)) {
      // Chat component lists cannot be nested, so flatten the rendered message parts in.
      /** @type {any[]} */
      const list = []
      for (const child of node) {
        const rendered = render(child)
        if (Array.isArray(rendered)) list.push(...rendered)
        else list.push(rendered)
      }
      return list
    }
    if (node === null || typeof node !== 'object') return node

    if (typeof node.text === 'string' && node.text === 'MESSAGE') {
      return renderMessage(withFallbackStyle(context.message, node))
    }

    /** @type {Record<string, any>} */
    const result = {}
    for (const [key, value] of Object.entries(node)) {
      if (key === 'text' && value === 'USERNAME') {
        result.text = context.username
        continue
      }
      if (key === 'extra' && Array.isArray(value)) {
        /** @type {any[]} */
        const extra = []
        for (const child of value) {
          const rendered = render(child)
          if (Array.isArray(rendered)) extra.push(...rendered)
          else extra.push(rendered)
        }
        result.extra = extra
        continue
      }
      if (key === 'clickEvent' && value && typeof value === 'object') {
        /** @type {Record<string, any>} */
        const clickEvent = { ...value }
        if (typeof clickEvent.value === 'string') clickEvent.value = substitutePlaceholders(clickEvent.value, substitutes)
        result.clickEvent = clickEvent
        continue
      }
      if (key === 'hoverEvent' && value && typeof value === 'object') {
        result.hoverEvent = renderHoverEvent(value, context, substitutes)
        continue
      }
      if (key === 'selector' && value === '@s') {
        // CustomChatComponentRenderer.renderSelector: `@s` becomes the player's own UUID. The command
        // core runs this from a command block where a literal `@s` is the block itself (which renders
        // as "@" instead of your name), so fall back to the username if no UUID is known.
        result.selector = context.uuid || context.username || value
        continue
      }
      if (Array.isArray(value)) {
        result[key] = value.map(render)
        continue
      }
      if (value && typeof value === 'object') {
        result[key] = render(value)
        continue
      }
      if (typeof value === 'string') {
        result[key] = substitutePlaceholders(value, substitutes)
        continue
      }
      result[key] = value
    }

    return result
  }

    /**
     * Substitute placeholders in the click/hover payloads of an already styled message part.
     * @param {any} message
     */
    const renderMessage = (message) => {
      /** @param {any} part */
      const apply = (part) => {
        if (!part || typeof part !== 'object') return part
        /** @type {Record<string, any>} */
        const result = { ...part }
        if (result.clickEvent && typeof result.clickEvent.value === 'string') {
          result.clickEvent = {
            ...result.clickEvent,
            value: substitutePlaceholders(result.clickEvent.value, substitutes),
          }
        }
        if (result.hoverEvent && typeof result.hoverEvent === 'object') {
          result.hoverEvent = renderHoverEvent(result.hoverEvent, context, substitutes)
        }
        return result
      }
      return Array.isArray(message) ? message.map(apply) : apply(message)
    }

  return render(structuredClone(format))
}

/** True when two text components carry the same style, so compact() can merge them. */
const sameComponentStyle = (a, b) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  keys.delete('text')
  keys.delete('extra')
  for (const key of keys) {
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) return false
  }
  return true
}

/**
 * Merge neighbouring text parts that share a style, like Adventure's `Component.compact()`, so the
 * tellraw JSON stays as short as the Fabric module's.
 * @param {any} component
 * @returns {any}
 */
export const compactComponent = (component) => {
  if (Array.isArray(component)) {
    /** @type {any[]} */
    const result = []
    for (const child of component) {
      const node = compactComponent(child)
      if (Array.isArray(node)) {
        result.push(...node)
        continue
      }
      if (node === undefined || node === null) continue
      const last = result.at(-1)
      if (
        last && typeof last === 'object' && typeof node === 'object'
        && typeof last.text === 'string' && typeof node.text === 'string'
        && last.extra === undefined && node.extra === undefined
        && sameComponentStyle(last, node)
      ) {
        last.text += node.text
        continue
      }
      result.push(node)
    }
    return result
  }
  if (!component || typeof component !== 'object') return component
  /** @type {Record<string, any>} */
  const result = {}
  for (const [key, value] of Object.entries(component)) {
    result[key] = key === 'extra' && Array.isArray(value) ? compactComponent(value) : value
  }
  return result
}

/**
 * @param {string} value
 * @param {Record<string, any>} substitutes
 */
const substitutePlaceholders = (value, substitutes) => {
  let result = value
  for (const [placeholder, replacement] of Object.entries(substitutes)) {
    if (typeof replacement !== 'string') continue
    result = result.split(placeholder).join(replacement)
  }
  return result
}


/**
 * @param {Record<string, any>} hoverEvent
 * @param {{ message: any, username: string, rawMessage: string }} context
 * @param {Record<string, any>} substitutes
 */
const renderHoverEvent = (hoverEvent, context, substitutes) => {
  /** @type {Record<string, any>} */
  const result = { ...hoverEvent }
  if (typeof result.value === 'string') result.value = substitutePlaceholders(result.value, substitutes)
  if (result.contents && typeof result.contents === 'object') {
    const contents = renderFormat(result.contents, context)
    result.contents = contents
  }
  return result
}
