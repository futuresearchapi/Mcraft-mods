//@ts-check
/**
 * ChipmunkMod for MCraft
 *
 * Browser-client port of ChipmunkMod (https://code.chipmunk.land/ChomeNS/chipmunkmod),
 * the Fabric client mod used on chipmunk.land / Kaboom servers.
 *
 * Everything here is plain JS with no imports: MCraft loads `mainUnstable.js` as a blob
 * module, so no bare specifiers and no build step are allowed.
 *
 * Ported features
 *  - client-side commands with a configurable prefix (`.` by default): help, prefix, say,
 *    cloop, autoprefix, autoskin, selfcare, customchat, rainbowname, validate
 *  - custom chat (tellraw formatting of outgoing chat, legacy `&` codes, URL linkifying)
 *  - rainbow name (team prefix + essentials nick animation)
 *  - self care (op / gamemode / CommandSpy / skin / prefix upkeep)
 *  - command loops (`.cloop`)
 *  - bot command validation (`.validate hbot|sbot|chomens|nitori|qilk|nbot|kittycorp`)
 *
 * Not ported (see README.md for why)
 *  - CommandCore (command-block command execution) and everything built on it: `.music`,
 *    `.item`, `.eval`
 *  - `.username` (changing the session username requires a client reconnect)
 */

const DEFAULT_COMMAND_PREFIX = '.'

const LEGACY_COLORS = {
  0: 'black',
  1: 'dark_blue',
  2: 'dark_green',
  3: 'dark_aqua',
  4: 'dark_red',
  5: 'dark_purple',
  6: 'gold',
  7: 'gray',
  8: 'dark_gray',
  9: 'blue',
  a: 'green',
  b: 'aqua',
  c: 'red',
  d: 'light_purple',
  e: 'yellow',
  f: 'white',
}

const LEGACY_FORMATS = {
  k: 'obfuscated',
  l: 'bold',
  m: 'strikethrough',
  n: 'underlined',
  o: 'italic',
}

/**
 * ChipmunkMod's own custom chat format: the `§8[§7Chat§8] §aUSERNAME§8 › §7MESSAGE` line with
 * `Chat` renamed to `ChipmunkMod`, a hover and an open_url on the name, and a hover and
 * copy_to_clipboard on the message. It is far past the 256-character chat limit, which is why custom
 * chat is sent through the command core; without the core it falls back to plain chat.
 */
const DEFAULT_CUSTOM_CHAT_FORMAT = [
  { text: '[', color: 'dark_gray' },
  {
    text: 'ChipmunkMod',
    color: 'green',
    hoverEvent: {
      action: 'show_text',
      contents: { text: "Click here to open the ChipmunkMod source code (chayapak's fork)", color: 'green' },
    },
    clickEvent: { action: 'open_url', value: 'https://code.chipmunk.land/ChomeNS/chipmunkmod' },
  },
  { text: '] ', color: 'dark_gray' },
  { selector: '@s', color: 'green' },
  { text: ' › ', color: 'dark_gray' },
  {
    text: 'MESSAGE',
    color: 'gray',
    hoverEvent: { action: 'show_text', contents: { text: 'Click here to copy the message to your clipboard', color: 'green' } },
    clickEvent: { action: 'copy_to_clipboard', value: 'MESSAGE' },
  },
]

/** Vanilla reads chat commands with readUtf(256); longer ones kill the connection. */
const MAX_SERVER_COMMAND_LENGTH = 256

/** The 256 counts the packet string, which still has its leading slash. */
const commandFits = (command) => command.length + 1 <= MAX_SERVER_COMMAND_LENGTH

const URL_PATTERN = /((?:https?:\/\/|www\.)[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b(?:[-a-zA-Z0-9@:%_+.~#?&/=]*))/gi

const PERMISSION_ERROR_PATTERN = /unknown command|unknown or incomplete command|do not have permission|don't have permission|you must be (an? )?(server )?operator|no permission|not allowed to|illegal|can't use that|command not found/i

// ---------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------

/** @type {any} */
let state = null

const createState = () => ({
  mod: null,
  settings: {},
  attachedBot: null,
  originalChat: null,
  /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => void }>} */
  commands: new Map(),
  /** @type {Array<{ command: string, interval: number, timer: any }>} */
  loops: [],
  /** @type {Set<any>} */
  timers: new Set(),
  /** @type {Set<string> | null} */
  serverCommands: null,
  listeners: [],
  clientListeners: [],
  finished: false,
  opKnown: false,
  selfCare: {
    hasSkin: false,
    hasPrefix: false,
    isCommandSpyEnabled: false,
    targetGameMode: 'creative',
    failures: {},
  },
  rainbow: {
    enabled: false,
    team: null,
    displayName: null,
    startHue: 0,
  },
  tooLongWarned: false,
  customChat: {
    tellrawBlocked: false,
    warned: false,
    /** @type {{ message: string, until: number } | null} */
    pending: null,
  },
  attestation: {
    ready: false,
    /** @type {Uint8Array | null} */
    seed: null,
    /** @type {Uint8Array | null} */
    publicKey: null,
    /** @type {Uint8Array | null} */
    keyHash: null,
    warned: false,
  },
  /** @type {Set<string>} */
  filterKicked: new Set(),
  core: {
    enabled: true,
    ready: false,
    /** @type {Array<{ x: number, y: number, z: number }>} */
    blocks: [],
    /** @type {{ x: number, y: number, z: number } | null} */
    origin: null,
    index: 0,
    /** @type {string[]} */
    queue: [],
    busy: false,
    /** true when the row was placed by the client rather than by a chat /fill */
    placed: false,
    usedChat: false,
    /** @type {any} */
    timer: null,
  },
  music: {
    playing: false,
    /** @type {any} */
    song: null,
    /** @type {any} */
    timer: null,
    dropped: 0,
    loopsLeft: 0,
  },
  /** @type {string[]} */
  commandQueue: [],
  commandTimer: null,
  lastCommandAt: 0,
  lastCommandName: '',
})

// ---------------------------------------------------------------------------
// settings helpers
// ---------------------------------------------------------------------------

const getStringSetting = (key, fallback) => {
  const value = state?.settings?.[key]
  if (value === undefined || value === null || value === '') return fallback
  return String(value)
}

const getBoolSetting = (key, fallback) => {
  const value = state?.settings?.[key]
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'boolean') return value
  return /^(true|on|yes|1|enabled)$/i.test(String(value))
}

const getNumberSetting = (key, fallback, min, max) => {
  const parsed = Number.parseFloat(getStringSetting(key, String(fallback)))
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(parsed, min), max)
}

const getCommandPrefix = () => getStringSetting('commandPrefix', DEFAULT_COMMAND_PREFIX)

const getCommandInterval = () => getNumberSetting('commandInterval', 100, 0, 5000)

// ---------------------------------------------------------------------------
// legacy text -> chat components
// ---------------------------------------------------------------------------

const isColorCodeChar = (char) => /[0-9a-f]/i.test(char)

/**
 * Split a legacy-formatted string (`&a`, `&l`, `&x&f&f&0&0&0&0`, `§` variants) into
 * JSON chat component parts.
 * @param {string} raw
 */
const parseLegacyText = (raw) => {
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
const renderFormat = (format, context) => {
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
const compactComponent = (component) => {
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

// ---------------------------------------------------------------------------
// colors + chat output
// ---------------------------------------------------------------------------

/**
 * @param {number} hue 0-360
 * @param {number} saturation 0-100
 * @param {number} value 0-100
 */
const hsvToHex = (hue, saturation, value) => {
  const s = saturation / 100
  const v = value / 100
  const c = v * s
  const h = (((hue % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((h % 2) - 1))
  const m = v - c

  let rgb
  if (h < 1) rgb = [c, x, 0]
  else if (h < 2) rgb = [x, c, 0]
  else if (h < 3) rgb = [0, c, x]
  else if (h < 4) rgb = [0, x, c]
  else if (h < 5) rgb = [x, 0, c]
  else rgb = [c, 0, x]

  return rgb
    .map(channel => Math.round((channel + m) * 255).toString(16).padStart(2, '0'))
    .join('')
}

const getBot = () => {
  const bot = globalThis.bot
  return bot && typeof bot === 'object' ? bot : null
}

const getBotVersionMajorMinor = () => {
  const version = String(getBot()?.version ?? '')
  const match = /^(\d+)\.(\d+)/.exec(version)
  if (!match) return [1, 21]
  return [Number(match[1]), Number(match[2])]
}

/**
 * Print a message in the local chat, like ChipmunkMod's client command feedback.
 * @param {string | Record<string, any>} message
 */
const printChat = (message) => {
  const payload = typeof message === 'string' ? { text: message } : message
  const bot = getBot()
  try {
    const [major, minor] = getBotVersionMajorMinor()
    const formattedMessage = JSON.stringify(payload)
    if (major > 1 || (major === 1 && minor >= 19)) {
      bot?._client?.emit('systemChat', { formattedMessage, position: 0, sender: 'minecraft:chat' })
    } else {
      bot?._client?.emit('chat', { message: formattedMessage, position: 0, sender: 'minecraft:chat' })
    }
  } catch (error) {
    console.log('[chipmunkmod]', typeof payload === 'string' ? payload : JSON.stringify(payload))
  }
}

const printError = (message) => printChat({ text: message, color: 'red' })

/** Send a message exactly as the player would, bypassing custom chat and client commands. */
const sendPlainChat = (message) => {
  const bot = getBot()
  if (!bot || !state.originalChat) return
  state.originalChat.call(bot, message)
}

/** Queue a server command (without the leading slash). */
const warnCommandTooLong = (length) => {
  if (state.tooLongWarned) return
  state.tooLongWarned = true
  printError(`A ${length}-character command was not sent: servers only accept 256 characters and answer longer ones by disconnecting you.`)
}

const sendCommand = (command) => {
  if (!command) return false
  if (!commandFits(command)) {
    warnCommandTooLong(command.length + 1)
    return false
  }
  state.commandQueue.push(command)
  if (state.commandQueue.length > 100) state.commandQueue.shift()
  drainCommandQueue()
  return true
}

const drainCommandQueue = () => {
  if (state.finished || state.commandTimer) return

  while (state.commandQueue.length) {
    const interval = getCommandInterval()
    const wait = Math.max(0, state.lastCommandAt + interval - Date.now())

    if (wait > 0) {
      state.commandTimer = setTimeout(() => {
        state.commandTimer = null
        drainCommandQueue()
      }, wait)
      return
    }

    const command = state.commandQueue.shift()
    if (!command) return
    state.lastCommandAt = Date.now()
    state.lastCommandName = command.split(' ')[0]
    try {
      state.originalChat?.call(getBot(), `/${command}`)
    } catch (error) {
      console.warn('[chipmunkmod] failed to send command', command, error)
    }
  }
}

// ---------------------------------------------------------------------------
// custom chat
// ---------------------------------------------------------------------------

/**
 * @param {string} value
 * @returns {any}
 */
const parseJson = (value) => {
  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

const getCustomChatFormat = () => {
  const configured = parseJson(getStringSetting('customChatFormat', ''))
  if (configured === undefined || configured === null) return DEFAULT_CUSTOM_CHAT_FORMAT
  return configured
}

/** @param {string} message */
const isUnnecessaryCustomChat = (message) => {
  if (!getBoolSetting('customChatOnlyWhenNecessary', false)) return false
  if (!message || message.length > 256) return false
  for (const char of message) {
    if (char === '§' || char === '\u007f' || char < ' ') return false
  }
  return true
}

/** @param {string} message */
/**
 * CustomChat.shouldUsePlayerChat: plain player chat when custom chat is off, when the message needs no
 * formatting, or when the player cannot use game master blocks (so no command blocks either).
 * @param {string} message
 */
const shouldSendCustomChat = (message) => {
  if (!getBoolSetting('customChatEnabled', true)) return false
  if (state.customChat.tellrawBlocked) return false
  if (message.startsWith('/')) return false
  if (isUnnecessaryCustomChat(message)) return false
  if (!canUseGameMasterBlocks()) return false
  return true
}

/**
 * Kaboom needs the namespaced command; `KaboomLogic`/`KaboomCheck` treat a tree with `extras:prefix`
 * (or `minecraft:op`) as Kaboom.
 */
const isKaboomServer = () =>
  Boolean(state.serverCommands && (state.serverCommands.has('extras:prefix') || state.serverCommands.has('minecraft:op')))

/** @returns {string} the player's own UUID, the way CustomChat passes `player.getStringUUID()` */
const UUID_PATTERN = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i

const getOwnUuid = () => {
  const bot = getBot()
  const candidates = [
    bot?.player?.uuid,
    bot?.players?.[bot?.username]?.uuid,
    bot?.entity?.uuid,
    bot?._client?.uuid,
  ]
  for (const candidate of candidates) {
    if (candidate && UUID_PATTERN.test(String(candidate))) return String(candidate)
  }
  return ''
}

const buildTellrawCommand = (format, message) => {
  const bot = getBot()
  const component = compactComponent(renderFormat(format, {
    message: parseLegacyText(message),
    username: bot?.username ?? '',
    uuid: getOwnUuid(),
    rawMessage: message,
  }))
  return `${isKaboomServer() ? 'minecraft:tellraw' : 'tellraw'} @a ${JSON.stringify(component)}`
}

/**
 * Split a message into pieces whose tellraw command still fits in a chat command. Returns null when
 * the format alone is already too long (that needs the command core).
 * @param {any} format
 * @param {string} message
 * @returns {string[] | null}
 */
/** True when `text` ends in the middle of a `&`/`§` colour code, which splitting must not do. */
const endsWithPartialColorCode = (text) => {
  const index = Math.max(text.lastIndexOf('&'), text.lastIndexOf('§'))
  if (index === -1) return false
  const tail = text.slice(index + 1)
  if (tail.length === 0) return true
  if (tail[0] === 'x') return tail.length < 13
  return false
}

const splitForTellraw = (format, message) => {
  const chunks = []
  let rest = message
  while (rest.length > 0) {
    let take = Math.min(rest.length, MAX_SERVER_COMMAND_LENGTH)
    while (take > 0 && !commandFits(buildTellrawCommand(format, rest.slice(0, take)))) take--
    // Never end a part inside `&c` or `&x&f&f&0&0&0&0`: the next part would lose the colour.
    while (take > 0 && endsWithPartialColorCode(rest.slice(0, take))) take--
    if (take === 0) return null
    chunks.push(rest.slice(0, take))
    rest = rest.slice(take)
  }
  return chunks
}

/** @param {string} message */
const sendCustomChat = (message) => {
  const format = getCustomChatFormat()
  const full = buildTellrawCommand(format, message)

  // CustomChat.chat(): the core carries the tellraw, so the format may be any length and nothing goes
  // out as a chat message.
  if (coreRun(full)) {
    state.customChat.pending = null
    return
  }

  // The core is off or unusable (`.core off`, no creative). The Fabric mod has no such state, so fall
  // back to the chat box instead of dropping the message.
  state.customChat.pending = { message, until: Date.now() + 3000 }
  if (commandFits(full)) {
    sendCommand(full)
    return
  }
  const chunks = splitForTellraw(format, message)
  if (!chunks) {
    state.customChat.pending = null
    if (!state.customChat.warned) {
      state.customChat.warned = true
      printError('Your custom chat format is too long for a chat command and the core is unavailable (needs creative + op). Shorten .customchat format.')
    }
    sendPlainChat(message)
    return
  }

  for (const chunk of chunks) sendCommand(buildTellrawCommand(format, chunk))
}

/** @param {string} text */
const handleTellrawFailure = (text) => {
  const pending = state.customChat.pending
  if (!pending || Date.now() > pending.until) {
    state.customChat.pending = null
    return false
  }
  if (!PERMISSION_ERROR_PATTERN.test(text)) return false

  state.customChat.pending = null
  state.customChat.tellrawBlocked = true
  if (!state.customChat.warned) {
    state.customChat.warned = true
    printError('Custom chat is not available here (tellraw failed). Falling back to normal chat.')
  }
  sendPlainChat(pending.message)
  return true
}

// ---------------------------------------------------------------------------
// server command detection
// ---------------------------------------------------------------------------

/** @param {string} name */
const hasServerCommand = (name) => {
  if (!state.serverCommands) return true
  return state.serverCommands.has(name) || state.serverCommands.has(`minecraft:${name}`)
}

/** @param {any} packet */
const handleDeclareCommands = (packet) => {
  try {
    const nodes = packet?.nodes
    if (!Array.isArray(nodes)) return
    const root = nodes[packet.rootIndex ?? 0]
    const children = root?.children ?? []
    /** @type {Set<string>} */
    const names = new Set()
    for (const index of children) {
      const name = nodes[index]?.name
      if (typeof name === 'string' && name) names.add(name)
    }
    state.serverCommands = names
  } catch (error) {
    console.warn('[chipmunkmod] could not read the server command tree', error)
  }
}

// ---------------------------------------------------------------------------
// self care
// ---------------------------------------------------------------------------

const canUseGameMasterBlocks = () => state.opKnown || getBot()?.game?.gameMode === 'creative'

const selfCareTick = () => {
  const bot = getBot()
  if (!bot || !bot.entity || state.finished) return

  const failures = state.selfCare.failures
  const skin = getStringSetting('autoSkinUsername', 'off')
  const prefix = getStringSetting('autoPrefix', 'off')

  if (!state.opKnown && getBoolSetting('selfCareOp', true) && hasServerCommand('op') && (failures.op ?? 0) < 3) {
    sendCommand('op @s[type=player]')
  } else if (bot.game?.gameMode !== state.selfCare.targetGameMode && getBoolSetting('selfCareGameMode', true) && (failures.gamemode ?? 0) < 3) {
    sendCommand(`gamemode ${state.selfCare.targetGameMode}`)
  } else if (!state.selfCare.isCommandSpyEnabled && getBoolSetting('selfCareCspy', true) && hasServerCommand('c') && (failures.cspy ?? 0) < 3) {
    sendCommand('c on')
  } else if (!state.selfCare.hasSkin && hasServerCommand('skin') && skin !== '' && skin.toLowerCase() !== 'off' && (failures.skin ?? 0) < 3) {
    sendCommand(`skin ${skin}`)
  } else if (!state.selfCare.hasPrefix && hasServerCommand('prefix') && prefix !== '' && prefix.toLowerCase() !== 'off' && (failures.prefix ?? 0) < 3) {
    sendCommand(`prefix ${prefix}`)
  }
}

const selfCareCleanup = () => {
  state.selfCare.hasSkin = false
  state.selfCare.hasPrefix = false
  state.selfCare.isCommandSpyEnabled = false
  state.selfCare.failures = {}
}

// ---------------------------------------------------------------------------
// rainbow name
// ---------------------------------------------------------------------------

const RANDOM_STYLE_CODES = '0123456789abcdefklmnorx'.split('')
const TEAM_ALLOWED_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-.+'.split('')

const randomString = (charset, length) => {
  let result = ''
  for (let i = 0; i < length; i++) result += charset[Math.floor(Math.random() * charset.length)]
  return result
}

const emptyUsername = () => {
  let result = ''
  for (let i = 0; i < 16; i += 2) result += `&${RANDOM_STYLE_CODES[Math.floor(Math.random() * RANDOM_STYLE_CODES.length)]}`
  return result
}

const getPlayerUuid = () => {
  const bot = getBot()
  return bot?.entity?.uuid ?? bot?.player?.uuid ?? ''
}

/** `@p[nbt={UUID:[I;a,b,c,d]}]`, like `UUIDUtilities.selector`, so it also works from a command block. */
const uuidSelector = (uuid) => {
  const hex = String(uuid).replace(/-/g, '')
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) return '@s'
  const ints = []
  for (let i = 0; i < 32; i += 8) {
    const value = Number.parseInt(hex.slice(i, i + 8), 16)
    ints.push(value > 0x7fffffff ? value - 0x100000000 : value)
  }
  return `@p[nbt={UUID:[I;${ints.join(',')}]}]`
}

/**
 * Rainbow name commands run through the command core, exactly like `CommandCore.INSTANCE.run` in the
 * Fabric mod: the team prefix JSON is far longer than a chat command may be, and running them from a
 * command block means they never show up in chat. Without a core they fall back to chat commands.
 * @param {string} command
 */
const runRainbowCommand = (command) => {
  if (coreRun(command)) return
  sendCommand(command.startsWith('minecraft:') ? command.slice('minecraft:'.length) : command)
}

const startRainbowName = () => {
  const bot = getBot()
  if (!bot) return

  if (state.rainbow.enabled) stopRainbowName()

  state.rainbow.displayName ??= bot.username
  state.rainbow.team = randomString(TEAM_ALLOWED_CHARS, 16)
  state.rainbow.startHue = 0

  // An invisible username plus a team prefix: the prefix is what everyone reads as your name.
  runRainbowCommand(`extras:username ${emptyUsername()}`)
  runRainbowCommand(`minecraft:team add ${state.rainbow.team}`)
  runRainbowCommand(`minecraft:team join ${state.rainbow.team} ${uuidSelector(getPlayerUuid())}`)

  state.rainbow.enabled = true
  addTimer(setInterval(rainbowTick, getNumberSetting('rainbowInterval', 50, 20, 5000)))
}

const stopRainbowName = () => {
  const bot = getBot()
  state.rainbow.enabled = false

  if (!bot || !state.rainbow.team) {
    state.rainbow.team = null
    return
  }

  const uuid = getPlayerUuid()
  if (uuid) runRainbowCommand(`essentials:nick ${uuid} off`)
  runRainbowCommand(`minecraft:team remove ${state.rainbow.team}`)
  runRainbowCommand(`extras:username ${bot.username}`)
  state.rainbow.team = null
}

const rainbowTick = () => {
  const bot = getBot()
  if (state.finished || !state.rainbow.enabled || !state.rainbow.team) return
  if (!bot || !bot.entity) return

  // If the core is still working through the last update there is no point queueing more.
  if (state.core.enabled && state.core.queue.length > 4) return

  const displayName = state.rainbow.displayName ?? bot.username ?? ''
  const increment = (360 / Math.max(displayName.length, 20)) | 0
  let hue = state.rainbow.startHue

  /** @type {Array<Record<string, any>>} */
  const component = []
  let essentialsNick = ''

  for (const character of displayName) {
    const color = hsvToHex(hue, 100, 100)
    component.push({ text: character, color: `#${color}` })
    essentialsNick += `&#${color}${character === ' ' ? '_' : character}`
    hue = (hue + increment) % 360
  }

  const uuid = getPlayerUuid()
  runRainbowCommand(`minecraft:team modify ${state.rainbow.team} prefix ${JSON.stringify(component)}`)
  if (uuid) runRainbowCommand(`essentials:nick ${uuid} ${essentialsNick}`)

  state.rainbow.startHue = (state.rainbow.startHue + increment) % 360
}

// ---------------------------------------------------------------------------
// command loops
// ---------------------------------------------------------------------------

const addLoop = (command, interval) => {
  const id = state.loops.length
  const timer = setInterval(() => sendCommand(command), interval)
  state.loops.push({ command, interval, timer })
  addTimer(timer, false)
  return id
}

const removeLoop = (id) => {
  const loop = state.loops[id]
  if (!loop) return false
  clearInterval(loop.timer)
  state.loops.splice(id, 1)
  return true
}

const clearLoops = () => {
  for (const loop of state.loops) clearInterval(loop.timer)
  state.loops = []
}

// ---------------------------------------------------------------------------
// bot validation (port of BotValidationUtilities)
// ---------------------------------------------------------------------------

const stripColorCodes = (text) => text.replace(/&[0-9a-fklmnorx]/gi, '')

const encoder = new TextEncoder()

const sha256 = async (text) => {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('SHA-256 is unavailable in this browser context')
  const digest = await subtle.digest('SHA-256', encoder.encode(text))
  return new Uint8Array(digest)
}

/** RFC 1321 MD5, used by the sbot validation scheme. */
const md5 = (bytes) => {
  const shifts = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]
  const constants = new Uint32Array(64)
  for (let i = 0; i < 64; i++) constants[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32)

  const totalLength = (((bytes.length + 8) >> 6) + 1) * 64
  const buffer = new Uint8Array(totalLength)
  buffer.set(bytes)
  buffer[bytes.length] = 0x80

  const view = new DataView(buffer.buffer)
  const bitLength = bytes.length * 8
  view.setUint32(totalLength - 8, bitLength >>> 0, true)
  view.setUint32(totalLength - 4, Math.floor(bitLength / 2 ** 32), true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let offset = 0; offset < totalLength; offset += 64) {
    const words = new Uint32Array(16)
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, true)

    let a = a0
    let b = b0
    let c = c0
    let d = d0

    for (let i = 0; i < 64; i++) {
      let f
      let g
      if (i < 16) {
        f = (b & c) | (~b & d)
        g = i
      } else if (i < 32) {
        f = (d & b) | (~d & c)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = b ^ c ^ d
        g = (3 * i + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * i) % 16
      }
      f = (f + a + constants[i] + words[g]) >>> 0
      a = d
      d = c
      c = b
      b = (b + ((f << shifts[i]) | (f >>> (32 - shifts[i])))) >>> 0
    }

    a0 = (a0 + a) >>> 0
    b0 = (b0 + b) >>> 0
    c0 = (c0 + c) >>> 0
    d0 = (d0 + d) >>> 0
  }

  const digest = new Uint8Array(16)
  const digestView = new DataView(digest.buffer)
  digestView.setUint32(0, a0, true)
  digestView.setUint32(4, b0, true)
  digestView.setUint32(8, c0, true)
  digestView.setUint32(12, d0, true)
  return digest
}

const md5Bytes = (text) => md5(encoder.encode(text))

/** BigInteger(1, digest[0..4]).toString(36) */
const firstFourBytesToBase36 = (digest) => {
  let value = 0n
  for (let i = 0; i < 4; i++) value = (value << 8n) | BigInt(digest[i] ?? 0)
  return value.toString(36)
}

const toHex = (digest) => Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')

const BOT_SCHEMES = {
  async hbot (command) {
    const key = getStringSetting('hbotKey', '')
    requireKey(key, 'hbot')
    const time = String(Math.floor(Date.now() / 10000))
    const input = `#${stripColorCodes(command)};${getPlayerUuid()};${time};${key}`
    const digest = await sha256(input)
    sendPlainChat(`#${command} ${firstFourBytesToBase36(digest)}`)
  },

  async sbot (command) {
    const key = getStringSetting('sbotKey', '')
    requireKey(key, 'sbot')
    const time = String(Math.floor(Date.now() / 20000))
    const username = getBot()?.username ?? ''
    const input = `:${stripColorCodes(command)};${username};${time};${key}`
    const digest = md5Bytes(input)
    sendPlainChat(`:${command} ${firstFourBytesToBase36(digest)}`)
  },

  async chomens (command) {
    const key = getStringSetting('chomensKey', '')
    requireKey(key, 'chomens')
    const arguments_ = command.split(' ')
    const joinedInput = command.trim().split(/\s+/).join(' ')
    const digest = await sha256(`${getPlayerUuid()}${joinedInput}${String(Math.floor(Date.now() / 5000))}${key}`)
    let hash = toHex(digest).slice(0, 16)

    const sectionSign = getBoolSetting('customChatEnabled', true) && canUseGameMasterBlocks()
    if (sectionSign) hash = hash.split('').map(letter => `§${letter}`).join('')

    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`*${arguments_[0]} ${hash}${sectionSign ? '§r' : ''} ${rest}`)
  },

  async nitori (command) {
    const key = getStringSetting('nitoriKey', '')
    requireKey(key, 'nitori')
    const arguments_ = command.split(' ')
    const time = Math.floor(Date.now() / 2000)
    const digest = await sha256(`${time}${key}`)
    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`~${arguments_[0]} ${toHex(digest).slice(0, 16)} ${rest}`)
  },

  async qilk (command) {
    const key = getStringSetting('qilkKey', '')
    requireKey(key, 'qilk')
    const arguments_ = command.split(' ')
    const time = Math.floor(Date.now() / 2000)
    const input = `uwu:${key}:${getPlayerUuid()}:${arguments_[0]}:${time}`
    const digest = await sha256(input)
    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`>${arguments_[0]} ${toHex(digest)} ${rest}`)
  },

  async nbot (command) {
    const key = getStringSetting('nbotKey', '')
    requireKey(key, 'nbot')
    const arguments_ = command.split(' ')
    const time = Math.floor(Date.now() / 250)
    const digest = await sha256(`ThisCodeIsRaw;${getPlayerUuid()};${time};${key}`)
    const prefixed = new Uint8Array(digest.length + 1)
    prefixed.set(digest, 1)
    const base36 = BigInt(`0x${toHex(prefixed)}`).toString(36)
    const hash = base36.length > 16 ? base36.slice(0, 16) : base36
    const rest = arguments_.slice(1).join(' ')
    sendPlainChat(`?${arguments_[0]} ${hash} ${rest}`)
  },

  async kittycorp (command) {
    const key = getStringSetting('kittycorpKey', '')
    requireKey(key, 'kittycorp')
    const time = String(Math.floor(Date.now() / 10000))
    const input = `^${stripColorCodes(command)};${time};${key}`
    const digest = await sha256(input)
    sendPlainChat(`^${command} ${firstFourBytesToBase36(digest)}`)
  },
}

const requireKey = (key, scheme) => {
  if (!key) throw new Error(`Set the "${scheme}Key" mod setting before using .validate ${scheme}`)
}

/**
 * Accept a 32-byte Ed25519 seed or a PKCS#8 private key (chat-attestation's
 * `chat-attestation.priv.key` file, base64 or with PEM headers).
 * @param {string} value
 */
const parseAttestationKey = (value) => {
  const cleaned = String(value).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  let bytes
  try {
    bytes = base64ToBytes(cleaned)
  } catch (error) {
    throw new Error('The key is not valid base64')
  }
  if (bytes.length === 32) return bytes
  // Ed25519 PKCS#8: 302e020100300506032b657004220420 || seed
  if (bytes.length === 48 && bytes[0] === 0x30 && bytes[1] === 0x2e) return bytes.slice(-32)
  throw new Error('Expected a 32-byte seed or an Ed25519 PKCS#8 private key')
}

// ---------------------------------------------------------------------------
// storage helpers
// ---------------------------------------------------------------------------

const storageGet = (key) => {
  try {
    return globalThis.localStorage?.getItem(key) ?? null
  } catch (error) {
    return null
  }
}

const storageSet = (key, value) => {
  try {
    globalThis.localStorage?.setItem(key, value)
  } catch (error) {
    console.warn('[chipmunkmod] could not save to localStorage', error)
  }
}

const storageRemove = (key) => {
  try {
    globalThis.localStorage?.removeItem(key)
  } catch (error) {
    console.warn('[chipmunkmod] could not remove from localStorage', error)
  }
}

const storageJson = (key, fallback) => {
  const raw = storageGet(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch (error) {
    return fallback
  }
}

const bytesToBase64 = (bytes) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return globalThis.btoa(binary)
}

const base64ToBytes = (text) => {
  const binary = globalThis.atob(String(text).replace(/[^A-Za-z0-9+/=]/g, ''))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

const concatBytes = (...arrays) => {
  const length = arrays.reduce((total, array) => total + array.length, 0)
  const result = new Uint8Array(length)
  let offset = 0
  for (const array of arrays) {
    result.set(array, offset)
    offset += array.length
  }
  return result
}

const bigIntToBytesBE = (value, length) => {
  const bytes = new Uint8Array(length)
  let remaining = value
  for (let i = length - 1; i >= 0; i--) {
    bytes[i] = Number(remaining & 0xffn)
    remaining >>= 8n
  }
  return bytes
}

const bigIntToBytesLE = (value, length) => {
  const bytes = new Uint8Array(length)
  let remaining = value
  for (let i = 0; i < length; i++) {
    bytes[i] = Number(remaining & 0xffn)
    remaining >>= 8n
  }
  return bytes
}

const bytesToBigIntLE = (bytes) => {
  let value = 0n
  for (let i = bytes.length - 1; i >= 0; i--) value = (value << 8n) | BigInt(bytes[i])
  return value
}

// ---------------------------------------------------------------------------
// SHA3-224 (WebCrypto has no SHA-3, and the key hash has to match chat-attestation)
// ---------------------------------------------------------------------------

const MASK_64 = 0xffffffffffffffffn

const KECCAK_ROUND_CONSTANTS = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
]

const KECCAK_ROTATION_OFFSETS = [
  0, 1, 62, 28, 27,
  36, 44, 6, 55, 20,
  3, 10, 43, 25, 39,
  41, 45, 15, 21, 8,
  18, 2, 61, 56, 14,
]

const rotateLeft64 = (value, shift) => {
  const amount = BigInt(shift)
  if (amount === 0n) return value
  return ((value << amount) | (value >> (64n - amount))) & MASK_64
}

/** @param {bigint[]} state */
const keccakF1600 = (state) => {
  for (let round = 0; round < 24; round++) {
    const columns = new Array(5)
    for (let x = 0; x < 5; x++) {
      columns[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20]
    }
    for (let x = 0; x < 5; x++) {
      const delta = columns[(x + 4) % 5] ^ rotateLeft64(columns[(x + 1) % 5], 1)
      for (let y = 0; y < 5; y++) state[x + 5 * y] ^= delta
    }

    const rotated = new Array(25).fill(0n)
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        rotated[y + 5 * ((2 * x + 3 * y) % 5)] = rotateLeft64(state[x + 5 * y], KECCAK_ROTATION_OFFSETS[x + 5 * y])
      }
    }

    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        state[x + 5 * y] = rotated[x + 5 * y] ^
          (~rotated[(x + 1) % 5 + 5 * y] & MASK_64 & rotated[(x + 2) % 5 + 5 * y])
      }
    }

    state[0] ^= KECCAK_ROUND_CONSTANTS[round]
  }
}

/** @param {Uint8Array} input @returns {Uint8Array} 28-byte digest */
const sha3_224 = (input) => {
  const rate = 144
  const state = new Array(25).fill(0n)
  const paddedLength = (Math.floor(input.length / rate) + 1) * rate
  const padded = new Uint8Array(paddedLength)
  padded.set(input)
  padded[input.length] = 0x06
  padded[paddedLength - 1] |= 0x80

  for (let offset = 0; offset < paddedLength; offset += rate) {
    for (let lane = 0; lane < rate / 8; lane++) {
      let value = 0n
      for (let byte = 7; byte >= 0; byte--) value = (value << 8n) | BigInt(padded[offset + lane * 8 + byte])
      state[lane] ^= value
    }
    keccakF1600(state)
  }

  const digest = new Uint8Array(28)
  for (let i = 0; i < 28; i++) {
    digest[i] = Number((state[Math.floor(i / 8)] >> BigInt(8 * (i % 8))) & 0xffn)
  }
  return digest
}

// ---------------------------------------------------------------------------
// Ed25519 (RFC 8032, signing only)
// ---------------------------------------------------------------------------

const ED_P = 2n ** 255n - 19n
const ED_N = 2n ** 252n + 27742317777372353535851937790883648493n
const ED_D = 37095705934669439343138083508754565189542113879843219016388785533085940283555n
const ED_GX = 15112221349535400772501151409588531511454012693041857206046113283949847762202n
const ED_GY = 46316835694926478169428394003475163141307993866256225615783033603165251855960n
const ED_G = [ED_GX, ED_GY, 1n, (ED_GX * ED_GY) % ED_P]

const edMod = (value) => {
  const result = value % ED_P
  return result >= 0n ? result : result + ED_P
}

const edPow = (base, exponent) => {
  let result = 1n
  let b = edMod(base)
  let e = exponent
  while (e > 0n) {
    if (e & 1n) result = (result * b) % ED_P
    b = (b * b) % ED_P
    e >>= 1n
  }
  return result
}

const edInv = (value) => edPow(value, ED_P - 2n)

/** @param {bigint[]} left @param {bigint[]} right */
const edAdd = (left, right) => {
  const [x1, y1, z1, t1] = left
  const [x2, y2, z2, t2] = right
  const a = edMod((y1 - x1) * (y2 - x2))
  const b = edMod((y1 + x1) * (y2 + x2))
  const c = edMod(t1 * 2n * ED_D * t2)
  const d = edMod(z1 * 2n * z2)
  const e = b - a
  const f = d - c
  const g = d + c
  const h = b + a
  return [edMod(e * f), edMod(g * h), edMod(f * g), edMod(e * h)]
}

/** @param {bigint[]} point @param {bigint} scalar */
const edMul = (point, scalar) => {
  let result = [0n, 1n, 1n, 0n]
  let addend = point
  let remaining = scalar
  while (remaining > 0n) {
    if (remaining & 1n) result = edAdd(result, addend)
    addend = edAdd(addend, addend)
    remaining >>= 1n
  }
  return result
}

/** @param {bigint[]} point */
const edEncodePoint = (point) => {
  const [x, y, z] = point
  const inverse = edInv(z)
  const px = edMod(x * inverse)
  const py = edMod(y * inverse)
  const bytes = bigIntToBytesLE(py, 32)
  if (px & 1n) bytes[31] |= 0x80
  return bytes
}

const sha512 = async (bytes) => new Uint8Array(await globalThis.crypto.subtle.digest('SHA-512', bytes))

/** @param {Uint8Array} seed 32-byte private key seed */
const ed25519PublicKey = async (seed) => {
  const hash = await sha512(seed)
  const scalarBytes = hash.slice(0, 32)
  scalarBytes[0] &= 248
  scalarBytes[31] &= 127
  scalarBytes[31] |= 64
  return edEncodePoint(edMul(ED_G, bytesToBigIntLE(scalarBytes)))
}

/** @param {Uint8Array} seed @param {Uint8Array} message */
const ed25519Sign = async (seed, message) => {
  const hash = await sha512(seed)
  const scalarBytes = hash.slice(0, 32)
  scalarBytes[0] &= 248
  scalarBytes[31] &= 127
  scalarBytes[31] |= 64
  const scalar = bytesToBigIntLE(scalarBytes)
  const publicKey = edEncodePoint(edMul(ED_G, scalar))
  const prefix = hash.slice(32)
  const r = bytesToBigIntLE(await sha512(concatBytes(prefix, message))) % ED_N
  const encodedR = edEncodePoint(edMul(ED_G, r))
  const k = bytesToBigIntLE(await sha512(concatBytes(encodedR, publicKey, message))) % ED_N
  const s = (r + k * scalar) % ED_N
  return concatBytes(encodedR, bigIntToBytesLE(s, 32))
}

// ---------------------------------------------------------------------------
// chat attestation (port of code.chipmunk.land/opt/chat-attestation)
// ---------------------------------------------------------------------------

const ATTESTATION_SEED_KEY = 'chipmunkmod:attestation-seed'
const ATTESTATION_PERIOD_MS = 10_000
const ATTESTATION_MESSAGE_LIMIT = 256
// 64 signature + 16 key hash + 8 exp + 2 nonce + 1 payload header
const ATTESTATION_FIXED_PAYLOAD_LENGTH = 91

// chat-attestation's ChatEncoding: 256 printable codepoints, no `&` and no `§`.
const CHAT_ENCODING = (() => {
  const table = []
  for (let codepoint = 0x21; codepoint < 0x7e && table.length < 256; codepoint++) {
    if (codepoint !== 0x26 && codepoint !== 0xa7) table.push(codepoint)
  }
  for (let codepoint = 0xa1; table.length < 256; codepoint++) {
    if (codepoint !== 0xa7) table.push(codepoint)
  }
  return table
})()

/** @param {Uint8Array} bytes */
const encodeChatPayload = (bytes) => {
  let result = ''
  for (const byte of bytes) result += String.fromCodePoint(CHAT_ENCODING[byte])
  return result
}

const getAttestation = async () => {
  if (state.attestation.ready) return state.attestation
  if (!globalThis.crypto?.subtle) throw new Error('WebCrypto is not available, chat attestation is off')

  const stored = storageGet(ATTESTATION_SEED_KEY)
  let seed
  if (stored) {
    seed = base64ToBytes(stored)
  } else {
    seed = globalThis.crypto.getRandomValues(new Uint8Array(32))
    storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed))
  }
  if (seed.length !== 32) throw new Error('The stored attestation key is not a 32-byte Ed25519 seed')

  const publicKey = await ed25519PublicKey(seed)
  state.attestation = {
    ready: true,
    seed,
    publicKey,
    keyHash: sha3_224(publicKey).slice(0, 16),
  }
  return state.attestation
}

/**
 * Build chat-attestation's fallback form: `$$<message>$$<payload>`.
 * The signature covers nonce + exp + message, and the payload carries the
 * signature, the key hash, the nonce and the expiry.
 * @param {string} content
 */
const attestChatMessage = async (content) => {
  const attestation = await getAttestation()
  if (content.length + ATTESTATION_FIXED_PAYLOAD_LENGTH + 4 > ATTESTATION_MESSAGE_LIMIT) return null

  const messageBytes = encoder.encode(content)
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(2))
  const expiry = bigIntToBytesBE(BigInt(Date.now() + ATTESTATION_PERIOD_MS), 8)
  const signature = await ed25519Sign(attestation.seed, concatBytes(nonce, expiry, messageBytes))

  const payload = concatBytes(
    new Uint8Array([0]), // not compressed
    signature,
    attestation.keyHash,
    nonce,
    expiry
  )
  return `$$${content}$$${encodeChatPayload(payload)}`
}

const warnAttestationOnce = (message) => {
  if (state.attestation.warned) return
  state.attestation.warned = true
  printError(message)
}

/** @param {string} message */
const sendAttestedChat = async (message) => {
  try {
    const wrapped = await attestChatMessage(message)
    if (!wrapped) {
      warnAttestationOnce('This message is too long to attest, sending it unattested.')
      sendPlainChat(message)
      return
    }
    if (getBot()) state.originalChat.call(getBot(), wrapped)
  } catch (error) {
    warnAttestationOnce(`Chat attestation failed: ${error?.message ?? error}`)
    sendPlainChat(message)
  }
}

/** Remove the `$$message$$payload` wrapper from a received chat line, best effort. */
const stripAttestationText = (text) => {
  const match = /\$\$([\s\S]*?)\$\$([\s\S]*)$/.exec(text)
  if (!match) return text
  return match[1] || '[attested message]'
}

/** @param {any} jsonMsg */
const stripAttestationFromMessage = (jsonMsg) => {
  try {
    const json = jsonMsg?.json
    if (!json) return
    if (!String(jsonMsg.toString?.() ?? '').includes('$$')) return

    /** @param {any} node */
    const walk = (node) => {
      if (Array.isArray(node)) {
        for (const child of node) walk(child)
        return
      }
      if (!node || typeof node !== 'object') return
      if (typeof node.text === 'string') node.text = stripAttestationText(node.text)
      if (Array.isArray(node.extra)) walk(node.extra)
      if (Array.isArray(node.with)) walk(node.with)
    }

    walk(json)
  } catch (error) {
    // Display-only nicety: never break chat over it.
  }
}

// ---------------------------------------------------------------------------
// filter (port of the player filter, without the punishment engine)
// ---------------------------------------------------------------------------

const FILTER_STORAGE_KEY = 'chipmunkmod:filter'

const cleanPlayerName = (name) => String(name ?? '').replace(/\u00a7[0-9a-fk-or]/gi, '').trim().toLowerCase()
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) || /^[0-9a-f]{32}$/i.test(value)
const isIpAddress = (value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(String(value ?? '').trim())

const filterServerId = () => {
  const bot = getBot()
  return String(bot?._client?.host ?? bot?._client?.serverHost ?? globalThis.location?.hostname ?? 'default')
}

const loadFilterStore = () => storageJson(FILTER_STORAGE_KEY, {})
const saveFilterStore = (store) => storageSet(FILTER_STORAGE_KEY, JSON.stringify(store))

const emptyFilter = () => ({ enabled: true, players: [], uuids: [], ips: [], regex: null, mutes: [], reasons: {} })

const normalizeFilter = (data) => {
  const filter = data && typeof data === 'object' ? data : emptyFilter()
  if (typeof filter.enabled !== 'boolean') filter.enabled = true
  for (const key of ['players', 'uuids', 'ips', 'mutes']) if (!Array.isArray(filter[key])) filter[key] = []
  if (!filter.reasons || typeof filter.reasons !== 'object') filter.reasons = {}
  if (filter.regex !== null && typeof filter.regex !== 'string') filter.regex = null
  return filter
}

const getFilter = () => {
  const store = loadFilterStore()
  const id = filterServerId()
  if (!store[id]) {
    store[id] = emptyFilter()
    saveFilterStore(store)
  }
  store[id] = normalizeFilter(store[id])
  return store[id]
}

/** @param {(filter: any) => void} update */
const updateFilter = (update) => {
  const store = loadFilterStore()
  const id = filterServerId()
  store[id] = normalizeFilter(store[id])
  update(store[id])
  saveFilterStore(store)
  return store[id]
}

const filterReasonFor = (player) => {
  const data = getFilter()
  const reasons = data.reasons ?? {}
  if (player?.uuid && reasons[player.uuid]) return String(reasons[player.uuid])
  const name = cleanPlayerName(player?.name ?? player?.username)
  if (name && reasons[name]) return String(reasons[name])
  return 'filtered'
}

const isFilteredPlayer = (player) => {
  const data = getFilter()
  if (data.enabled === false) return false
  const name = cleanPlayerName(player?.name ?? player?.username)
  const self = cleanPlayerName(getBot()?.username)
  if (!name || name === self) return false
  if (data.players.some(entry => cleanPlayerName(entry) === name)) return true
  if (player?.uuid && data.uuids.some(entry => String(entry) === String(player.uuid))) return true
  if (data.regex) {
    try {
      return new RegExp(data.regex, 'i').test(name)
    } catch (error) {
      return false
    }
  }
  return false
}

const filterSweep = () => {
  if (!getBoolSetting('filterAutoKick', false)) return
  const bot = getBot()
  if (!bot?.players) return
  for (const player of Object.values(bot.players)) {
    if (!player?.username || !isFilteredPlayer(player)) continue
    if (state.filterKicked.has(player.username)) continue
    state.filterKicked.add(player.username)
    sendCommand(`kick ${player.username} ${filterReasonFor(player)}`)
    printError(`Kicked filtered player ${player.username}`)
  }
}

// ---------------------------------------------------------------------------
// music (NBS songs, played with /playsound)
// ---------------------------------------------------------------------------

// NBS instrument ids, in the note block order NBS uses.
const NBS_INSTRUMENTS = [
  'harp', 'bass', 'basedrum', 'snare', 'hat', 'guitar', 'flute', 'bell', 'chime', 'xylophone',
  'iron_xylophone', 'cow_bell', 'didgeridoo', 'bit', 'banjo', 'pling',
  'trumpet', 'trumpet_exposed', 'trumpet_weathered', 'trumpet_oxidized',
]

const MUSIC_SELECTOR = '@a[tag=!nomusic,tag=!chipmunkmod_nomusic]'

const readNbsString = (view, bytes, cursor) => {
  const length = view.getInt32(cursor.offset, true)
  cursor.offset += 4
  const text = new TextDecoder().decode(bytes.subarray(cursor.offset, cursor.offset + length))
  cursor.offset += length
  return text
}

/**
 * Parse an NBS (Note Block Studio) file. Mirrors ChipmunkMod's NBSConverter.
 * @param {Uint8Array} bytes
 * @param {string} fileName
 */
const parseNbs = (bytes, fileName) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const cursor = { offset: 0 }
  const readByte = () => view.getUint8(cursor.offset++)
  const readShort = () => {
    const value = view.getInt16(cursor.offset, true)
    cursor.offset += 2
    return value
  }
  const readUnsignedShort = () => {
    const value = view.getUint16(cursor.offset, true)
    cursor.offset += 2
    return value
  }
  const readInt = () => {
    const value = view.getInt32(cursor.offset, true)
    cursor.offset += 4
    return value
  }

  let songLength = readShort()
  let format = 0
  let vanillaInstrumentCount = 10
  if (songLength === 0) format = readByte()
  if (format >= 1) vanillaInstrumentCount = readByte()
  if (format >= 3) songLength = readShort()

  const layerCount = readShort()
  const songName = readNbsString(view, bytes, cursor)
  readNbsString(view, bytes, cursor) // song author
  readNbsString(view, bytes, cursor) // original author
  readNbsString(view, bytes, cursor) // description
  const tempo = readShort()
  readByte() // auto saving
  readByte() // auto saving duration
  readByte() // time signature
  readInt() // minutes spent
  readInt() // left clicks
  readInt() // right clicks
  readInt() // blocks added
  readInt() // blocks removed
  readNbsString(view, bytes, cursor) // original file name

  let loop = 0
  let maxLoopCount = 0
  let loopStartTick = 0
  if (format >= 4) {
    loop = readByte()
    maxLoopCount = readByte()
    loopStartTick = readShort()
  }

  const nbsNotes = []
  let tick = -1
  while (cursor.offset + 4 <= bytes.length) {
    const tickJumps = readUnsignedShort()
    if (tickJumps === 0) break
    tick += tickJumps

    let layer = -1
    for (;;) {
      const layerJumps = readShort()
      if (layerJumps === 0) break
      layer += layerJumps
      const instrument = readByte()
      const key = readByte()
      let velocity = 100
      let panning = 100
      let finePitch = 0
      if (format >= 4) {
        velocity = readByte()
        panning = readByte()
        finePitch = readShort()
      }
      nbsNotes.push({ tick, layer, instrument, key, velocity, panning, finePitch })
    }
  }

  const layers = []
  if (cursor.offset < bytes.length) {
    for (let i = 0; i < layerCount; i++) {
      const name = readNbsString(view, bytes, cursor)
      if (format >= 4) readByte() // lock
      const volume = readByte()
      let stereo = 100
      if (format >= 2) stereo = readByte()
      layers.push({ name, volume, stereo })
    }
  }

  const milliTime = (noteTick) => Math.floor((1000 * noteTick * 100) / tempo)
  const notes = []

  for (const nbsNote of nbsNotes) {
    if (nbsNote.instrument >= vanillaInstrumentCount) continue // custom sounds are not vanilla
    const instrument = NBS_INSTRUMENTS[nbsNote.instrument]
    if (!instrument) continue

    let key = (nbsNote.key * 100 + nbsNote.finePitch) / 100
    while (key < 33) key += 12
    while (key > 57) key -= 12
    const pitch = key - 33

    const layer = layers[nbsNote.layer] ?? { volume: 100, stereo: 100 }
    const volume = (nbsNote.velocity * layer.volume) / 10000

    let panning = nbsNote.panning
    if (layer.stereo === 100 && panning !== 100) panning = panning
    else if (panning === 100 && layer.stereo !== 100) panning = layer.stereo
    else panning = (layer.stereo + panning) / 2
    const x = (100 - panning) / 100

    notes.push({ time: milliTime(nbsNote.tick), instrument, volume, pitch, x })
  }

  notes.sort((a, b) => a.time - b.time)

  return {
    name: songName.trim() || fileName,
    tempo,
    notes,
    length: notes.length ? notes[notes.length - 1].time + 50 : 0,
    loop: loop > 0,
    loopCount: maxLoopCount,
    loopPosition: milliTime(loopStartTick),
  }
}

const musicNoteCommand = (note) => {
  const sound = `block.note_block.${note.instrument}`
  const pitch = Math.min(Math.max(0.5 * 2 ** (note.pitch / 12), 0.5), 2)
  const volume = Math.max(0, Math.min(note.volume, 1))
  return `execute as ${MUSIC_SELECTOR} at @s run playsound ${sound} record @s ^${note.x.toFixed(2)} ^0 ^0 ${volume.toFixed(2)} ${pitch.toFixed(2)}`
}

const stopMusic = () => {
  state.music.playing = false
  if (state.music.timer) clearTimeout(state.music.timer)
  state.music.timer = null
}

/** Send a note right away: the command queue's spacing would ruin the timing. */
const sendMusicCommand = (command) => {
  try {
    state.originalChat?.call(getBot(), `/${command}`)
  } catch (error) {
    console.warn('[chipmunkmod] music command failed', error)
  }
}

const startMusic = (song) => {
  stopMusic()
  state.music.playing = true
  state.music.song = song
  state.music.dropped = 0

  // The server kicks connections that send more than ~20 commands a second, and
  // a song can ask for far more than that, so the notes past the budget drop.
  const maxPerSecond = getNumberSetting('musicNoteRate', 18, 1, 20)
  let loopsDone = song.loop ? 0 : 1
  const maxLoops = song.loop ? (song.loopCount === 0 ? Number.POSITIVE_INFINITY : song.loopCount) : 1

  const playPass = (fromTime) => {
    const notes = fromTime > 0
      ? song.notes.filter(note => note.time >= fromTime)
      : song.notes
    const startedAt = performance.now()
    let index = 0
    let windowStart = 0
    let sentInWindow = 0

    const schedule = () => {
      if (!state.music.playing) return
      const elapsed = performance.now() - startedAt

      if (elapsed - windowStart >= 1000) {
        windowStart = elapsed
        sentInWindow = 0
      }

      while (index < notes.length && notes[index].time - (fromTime > 0 ? fromTime : 0) <= elapsed) {
        const note = notes[index++]
        if (sentInWindow >= maxPerSecond) {
          state.music.dropped++
          continue
        }
        sendMusicCommand(musicNoteCommand(note))
        sentInWindow++
      }

      if (index >= notes.length) {
        loopsDone++
        if (song.loop && loopsDone < maxLoops) {
          return playPass(song.loopPosition)
        }
        state.music.playing = false
        state.music.song = null
        return
      }

      state.music.timer = setTimeout(schedule, 15)
    }

    schedule()
  }

  playPass(0)
}

const loadSongFromUrl = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not download the song: ${response.status} ${response.statusText}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  return parseNbs(bytes, url.split('/').pop() || 'song')
}

// ---------------------------------------------------------------------------
// command core
//
// The same idea as ChipmunkMod's CommandCore: command blocks are written over
// `update_command_block` with mode AUTO (repeating) and the always-active flag,
// so they need no redstone and no chat message. The blocks themselves are
// created with one creative-mode placement carrying a `/fill`, which is how the
// Fabric mod does it (`runPlaceBlock`); chat is only used when the client cannot
// place a block.
// ---------------------------------------------------------------------------

const CORE_COMMAND_LIMIT = 32767
const CORE_WIDTH = 4
/** ChipmunkMod writes one core command per tick. */
const CORE_TICK_MS = 50

/** Packet flags: 4 = always active, so an auto command block never needs redstone. */
const CORE_MODE_AUTO = 1
const CORE_FLAGS_ALWAYS_ACTIVE = 4

const coreCanUse = () => {
  const bot = getBot()
  if (!bot?.entity) return false
  const gameMode = bot.game?.gameMode ?? bot.player?.gamemode
  return gameMode === 'creative' || gameMode === 1
}

const coreStatus = () => ({
  available: coreCanUse(),
  enabled: state.core.enabled,
  ready: state.core.ready,
  blocks: state.core.blocks.length,
  origin: state.core.origin,
  queued: state.core.queue.length,
  placed: state.core.placed,
})

/** `fill x y z x y z <block>` for a block list. */
const coreFillCommand = (blocks, blockName) => {
  const first = blocks[0]
  const last = blocks[blocks.length - 1]
  return `fill ${first.x} ${first.y} ${first.z} ${last.x} ${last.y} ${last.z} ${blockName}`
}

const coreAreaFor = (origin) => {
  const blocks = []
  for (let i = 0; i < CORE_WIDTH; i++) blocks.push({ x: origin.x + i, y: origin.y, z: origin.z })
  return blocks
}

const coreWriteCommand = (position, command) => {
  const bot = getBot()
  if (!bot?._client?.write) throw new Error('this client cannot send command block packets')
  bot._client.write('update_command_block', {
    location: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
    command,
    mode: CORE_MODE_AUTO,
    flags: CORE_FLAGS_ALWAYS_ACTIVE,
  })
}

/**
 * A free block spot next to the player with something solid underneath to place against.
 * Mirrors ChipmunkMod's findBlockLocation: close by, never inside the player.
 */
const coreFindSpot = () => {
  const bot = getBot()
  const feet = bot?.entity?.position
  if (!feet) return null
  const base = bot.blockAt(feet)
  if (!base?.position) return null

  const offsets = [
    [0, 2, 0], [1, 2, 0], [-1, 2, 0], [0, 2, 1], [0, 2, -1],
    [0, 1, 0], [1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1],
    [2, 2, 0], [-2, 2, 0], [0, 2, 2], [0, 2, -2],
  ]

  for (const [dx, dy, dz] of offsets) {
    const position = base.position.offset(dx, dy, dz)
    const block = bot.blockAt(position)
    if (!block) continue
    if (block.name !== 'air' && block.name !== 'cave_air' && block.name !== 'water') continue
    const reference = bot.blockAt(position.offset(0, -1, 0))
    if (!reference || !reference.boundingBox) continue
    // The face offset needs to be a Vec3; derive one from a position so no module is imported.
    const face = reference.position.offset(0, 1, 0).minus(reference.position)
    return { position, reference, face }
  }
  return null
}

/**
 * Place one command block at `spot` in creative mode, the way ChipmunkMod's runPlaceBlock does, and
 * give it `command`. Returns false when the client cannot place a block (then the caller falls back
 * to chat).
 */
const corePlaceBlockAt = async (spot, command) => {
  const bot = getBot()
  if (!bot?.creative?.setInventorySlot || typeof bot.placeBlock !== 'function') return false

  const itemType = bot.registry?.itemsByName?.command_block?.id
  if (!itemType) return false

  const hotbarIndex = bot.quickBarSlot ?? 0
  const windowSlot = (bot.inventory?.hotbarStart ?? 36) + hotbarIndex
  const ItemClass = bot.inventory?.slots?.find(item => item)?.constructor
  const item = ItemClass ? new ItemClass(itemType, 1) : { type: itemType, count: 1 }

  try {
    await bot.creative.setInventorySlot(windowSlot, item)
    bot.setQuickBarSlot?.(hotbarIndex)
    await bot.placeBlock(spot.reference, spot.face)
  } catch (error) {
    console.warn('[chipmunkmod] core placement failed, falling back to chat', error)
    return false
  }

  coreWriteCommand(spot.position, command)
  return true
}

/**
 * Create the core: one placed command block runs a `/fill` for the whole row (ChipmunkMod's refill).
 * The row starts at the placed block, so the fill replaces it and nothing is left behind. Chat is
 * only used when the client cannot place a block itself.
 */
const corePlaceArea = async () => {
  const bot = getBot()
  const position = bot?.entity?.position
  if (!position) throw new Error('the core needs a loaded world position')
  if (!coreCanUse()) throw new Error('the core needs creative mode')

  const spot = coreFindSpot()
  if (spot) {
    const origin = { x: Math.floor(spot.position.x), y: Math.floor(spot.position.y), z: Math.floor(spot.position.z) }
    const blocks = coreAreaFor(origin)
    const fill = coreFillCommand(blocks, 'minecraft:command_block')
    const placed = await corePlaceBlockAt(spot, fill)
    if (placed) {
      state.core.blocks = blocks
      state.core.origin = origin
      state.core.index = 0
      state.core.placed = true
      state.core.ready = true
      return
    }
  }

  const origin = { x: Math.floor(position.x), y: Math.floor(position.y) + 2, z: Math.floor(position.z) }
  const blocks = coreAreaFor(origin)
  const fill = coreFillCommand(blocks, 'minecraft:command_block')
  if (!sendCommand(fill)) throw new Error('the core could not be placed here (no room, or the command is too long to send)')
  state.core.blocks = blocks
  state.core.origin = origin
  state.core.index = 0
  state.core.placed = false
  state.core.usedChat = true
  state.core.ready = true
}

const coreClear = () => {
  if (state.core.blocks.length && state.core.ready) {
    const fill = coreFillCommand(state.core.blocks, 'minecraft:air')
    // ChipmunkMod cleans up through the core itself, so no chat message is needed.
    if (!coreRun(fill)) sendCommand(fill)
  }
  coreReset()
}

const coreReset = () => {
  if (state.core.timer) clearTimeout(state.core.timer)
  state.core.timer = null
  state.core.blocks = []
  state.core.origin = null
  state.core.ready = false
  state.core.placed = false
  state.core.queue = []
  state.core.busy = false
  state.core.index = 0
}

const coreDrain = () => {
  if (state.core.busy || state.core.timer || !state.core.enabled) return

  const run = async () => {
    try {
      if (!state.core.ready) await corePlaceArea()
      while (state.core.queue.length && state.core.enabled) {
        const command = state.core.queue.shift()
        if (command === undefined) break
        const blocks = state.core.blocks
        if (!blocks.length) break
        const block = blocks[state.core.index % blocks.length]
        state.core.index++
        coreWriteCommand(block, command)
        // One command per tick, like the Fabric mod's core.
        await new Promise(resolve => setTimeout(resolve, CORE_TICK_MS))
      }
    } catch (error) {
      printError(`Core: ${error?.message ?? error}`)
      state.core.queue = []
    } finally {
      state.core.busy = false
      if (state.core.queue.length && state.core.enabled) coreDrain()
    }
  }

  state.core.busy = true
  void run()
}

/** Run a command through the core. Anything up to 32,000 characters, without a chat message. */
const coreRun = (command) => {
  const text = String(command ?? '').trim().replace(/^\//, '')
  if (!text) return false
  if (text.length > CORE_COMMAND_LIMIT) return false
  if (!state.core.enabled) return false
  if (!coreCanUse()) return false
  state.core.queue.push(text)
  coreDrain()
  return true
}

const coreStop = () => {
  coreReset()
}

// ---------------------------------------------------------------------------
// client commands
// ---------------------------------------------------------------------------

/**
 * @param {string} name
 * @param {string} usage
 * @param {string} description
 * @param {(raw: string, args: string[]) => any} run
 */
const registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run })
}

const registerCommands = () => {
  registerCommand('help', '.help [command]', 'List client commands', (raw) => {
    const search = raw.trim().toLowerCase()
    if (search) {
      const command = state.commands.get(search)
      if (!command) return printError(`Unknown client command: ${search}`)
      return printChat({ text: `${command.usage} — ${command.description}`, color: 'gray' })
    }
    printChat({ text: 'ChipmunkMod client commands:', color: 'green' })
    for (const [, command] of [...state.commands.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      printChat({ text: `${command.usage} — ${command.description}`, color: 'gray' })
    }
  })

  registerCommand('prefix', '.prefix <newPrefix>', 'Change the client command prefix', (raw) => {
    const prefix = raw.trim()
    if (!prefix) return printError('Usage: .prefix <newPrefix>')
    state.settings.commandPrefix = prefix
    printChat(`Set the command prefix to: ${prefix}`)
  })

  registerCommand('say', '.say <message>', 'Send a chat message without custom chat', (raw) => {
    if (!raw) return printError('Usage: .say <message>')
    sendPlainChat(raw)
  })

  registerCommand('cloop', '.cloop add <interval> <command> | remove <id> | clear | list', 'Loop a server command', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand ?? 'list').toLowerCase()) {
      case 'add': {
        const interval = Number.parseInt(rest.shift() ?? '', 10)
        const command = rest.join(' ')
        if (!Number.isFinite(interval) || interval <= 0 || !command) {
          return printError('Usage: .cloop add <interval in ms> <command>')
        }
        const clamped = Math.min(Math.max(interval, 50), 3600000)
        const id = addLoop(command.replace(/^\//, ''), clamped)
        return printChat(`Successfully created a loop for command '${command}' with id ${id}`)
      }
      case 'remove': {
        const id = Number.parseInt(rest[0] ?? '', 10)
        if (!Number.isInteger(id) || id < 0 || id >= state.loops.length) return printError(`Invalid cloop id: ${rest[0]}`)
        removeLoop(id)
        return printChat(`Successfully removed loop with id ${id}`)
      }
      case 'clear':
        clearLoops()
        return printChat('Successfully cleared all command loops')
      case 'list': {
        if (!state.loops.length) return printChat('No command loops are currently running')
        for (const [id, loop] of state.loops.entries()) {
          printChat({ text: `${id}: ${loop.command} (${loop.interval})`, color: 'gray' })
        }
        return
      }
      default:
        return printError('Usage: .cloop add <interval> <command> | remove <id> | clear | list')
    }
  })

  registerCommand('autoprefix', '.autoprefix <prefix|off>', 'Keep a server prefix tag on your name', (raw) => {
    const prefix = raw.trim()
    if (!prefix) return printError('Usage: .autoprefix <prefix|off>')
    state.settings.autoPrefix = prefix
    if (prefix.toLowerCase() === 'off') return printChat('Successfully disabled auto prefix')
    state.selfCare.hasPrefix = false
    printChat(`Set your prefix to: ${prefix}`)
  })

  registerCommand('autoskin', '.autoskin <username|off>', 'Keep a skin applied through /skin', (raw) => {
    const username = raw.trim()
    if (!username) return printError('Usage: .autoskin <username|off>')
    state.settings.autoSkinUsername = username
    if (username.toLowerCase() === 'off') return printChat('Successfully disabled auto skin')
    state.selfCare.hasSkin = false
    printChat(`Set your auto skin username to: ${username}`)
  })

  registerCommand('selfcare', '.selfcare op|gamemode|cspy <true|false>', 'Toggle self care modules', (raw) => {
    const [module, value] = raw.trim().split(/\s+/)
    if (!module) return printError('Usage: .selfcare op|gamemode|cspy <true|false>')
    const enabled = /^(true|on|yes|1)$/i.test(value ?? '')
    const key = { op: 'selfCareOp', gamemode: 'selfCareGameMode', cspy: 'selfCareCspy' }[module.toLowerCase()]
    if (!key) return printError(`Unknown self care module: ${module}`)
    state.settings[key] = enabled
    printChat(`The ${module.toLowerCase()} self care is now ${enabled ? 'enabled' : 'disabled'}`)
  })

  registerCommand('customchat', '.customchat enabled|onlyUseWhenNecessary <true|false> | format <json>', 'Configure custom chat', (raw) => {
    const [option, ...rest] = raw.trim().split(/\s+/)
    switch ((option ?? '').toLowerCase()) {
      case 'enabled': {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
        state.settings.customChatEnabled = enabled
        state.customChat.tellrawBlocked = false
        return printChat(`Custom chat is now ${enabled ? 'on' : 'off'}`)
      }
      case 'onlyusewhennecessary': {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
        state.settings.customChatOnlyWhenNecessary = enabled
        return printChat(enabled ? 'Custom chat now only gets used when necessary' : 'Custom chat now always get used')
      }
      case 'format': {
        const format = rest.join(' ')
        if (parseJson(format) === undefined) return printError('The format must be a JSON text component')
        state.settings.customChatFormat = format
        return printChat({ text: 'Set the custom chat format to:', color: 'gray' })
      }
      default:
        return printError('Usage: .customchat enabled|onlyUseWhenNecessary <true|false> | format <json>')
    }
  })

  registerCommand('rainbowname', '.rainbowname enabled <true|false> | setName <name>', 'Animate your name colors', (raw) => {
    const [option, ...rest] = raw.trim().split(/\s+/)
    switch ((option ?? '').toLowerCase()) {
      case 'enabled': {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? '')
        if (enabled) {
          startRainbowName()
          return printChat('Rainbow name is now enabled')
        }
        stopRainbowName()
        return printChat('Rainbow name is now disabled')
      }
      case 'setname': {
        const name = rest.join(' ')
        if (!name) return printError('Usage: .rainbowname setName <name>')
        state.rainbow.displayName = name
        return printChat(`Set the display name to: ${name}`)
      }
      default:
        return printError('Usage: .rainbowname enabled <true|false> | setName <name>')
    }
  })

  registerCommand('attest', '.attest [status|enable|disable|key <base64>|reset]', 'Sign your chat like chat-attestation does', async (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand || 'status').toLowerCase()) {
      case 'status': {
        const enabled = getBoolSetting('chatAttestation', false)
        const attestation = await getAttestation()
        printChat(`Chat attestation is ${enabled ? 'on' : 'off'}`)
        printChat({ text: `Public key: ${bytesToBase64(attestation.publicKey)}`, color: 'gray' })
        printChat({ text: 'Publish it in a key manifest (key_to_claims) so other clients can verify you.', color: 'gray' })
        return
      }
      case 'enable':
        state.settings.chatAttestation = true
        return printChat('Chat attestation is now on')
      case 'disable':
        state.settings.chatAttestation = false
        return printChat('Chat attestation is now off')
      case 'key': {
        const value = rest.join(' ').trim()
        if (!value) return printError('Usage: .attest key <base64 seed or PKCS#8 private key>')
        const seed = parseAttestationKey(value)
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed))
        state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false }
        const attestation = await getAttestation()
        state.settings.chatAttestation = true
        return printChat({ text: `Imported attestation key. Public key: ${bytesToBase64(attestation.publicKey)}`, color: 'green' })
      }
      case 'reset': {
        if (!storageGet(ATTESTATION_SEED_KEY)) return printChat('There is no attestation key stored yet')
        const seed = globalThis.crypto.getRandomValues(new Uint8Array(32))
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed))
        state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false }
        const attestation = await getAttestation()
        return printChat({ text: `Generated a new attestation key: ${bytesToBase64(attestation.publicKey)}`, color: 'green' })
      }
      default:
        return printError('Usage: .attest [status|enable|disable|key <base64>|reset]')
    }
  })

  registerCommand('music', '.music play <url> | stop | status', 'Play an NBS song with /playsound', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    switch ((subcommand || 'status').toLowerCase()) {
      case 'play': {
        const url = rest.join(' ').trim()
        if (!url) return printError('Usage: .music play <nbs url>')
        printChat(`Loading ${url}...`)
        return loadSongFromUrl(url)
          .then(song => {
            if (!song.notes.length) throw new Error('The song has no playable notes')
            startMusic(song)
            printChat(`Now playing ${song.name} (${song.notes.length} notes)`)
          })
          .catch(error => printError(`Failed to play song: ${error?.message ?? error}`))
      }
      case 'stop':
        if (!state.music.playing) return printChat('Nothing is playing')
        stopMusic()
        return printChat('Stopped the song')
      case 'status':
        if (!state.music.playing) return printChat('Nothing is playing')
        return printChat(`Playing ${state.music.song?.name ?? 'a song'} (${state.music.dropped} notes dropped for rate limiting)`)
      default:
        return printError('Usage: .music play <url> | stop | status')
    }
  })

  registerCommand('core', '.core <on|off|status|run <command>|clear>', 'Run commands longer than chat allows through command blocks', (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/)
    const argument = rest.join(' ').trim()

    switch ((subcommand || 'status').toLowerCase()) {
      case 'on': {
        if (!coreCanUse()) return printError('The core needs creative mode (and op for command blocks)')
        state.core.enabled = true
        if (!state.core.ready) {
          void corePlaceArea().catch(error => printError(`Core: ${error?.message ?? error}`))
        }
        return printChat({ text: 'Core on: command blocks are placed when they are first needed.', color: 'green' })
      }
      case 'off':
        coreClear()
        state.core.enabled = false
        return printChat('Core off')
      case 'clear':
        coreClear()
        return printChat('Core cleared')
      case 'run': {
        if (!argument) return printError('Usage: .core run <command>')
        if (!state.core.enabled) return printError('The core is off: run .core on first')
        if (!coreRun(argument)) return printError('The core could not run that command')
        return printChat({ text: `Queued for the core (${state.core.queue.length} waiting)`, color: 'gray' })
      }
      case 'status': {
        const status = coreStatus()
        printChat(`Core: ${status.enabled ? 'on' : 'off'} | ready: ${status.ready ? 'yes' : 'no'} | blocks: ${status.blocks} | queued: ${status.queued}`)
        printChat({ text: `Creative: ${status.available ? 'yes' : 'no'} | placed by: ${status.placed ? 'creative slot' : status.ready ? 'chat /fill' : 'nothing yet'} | origin: ${status.origin ? `${status.origin.x} ${status.origin.y} ${status.origin.z}` : 'none'}`, color: 'gray' })
        return
      }
      default:
        return printError('Usage: .core <on|off|status|run <command>|clear>')
    }
  })

  registerCommand('eval', '.eval <javascript>', 'Evaluate JavaScript in this client (bot is in scope)', (raw) => {
    const code = raw.trim()
    if (!code) return printError('Usage: .eval <javascript>')
    const bot = getBot()
    const api = {
      bot,
      state,
      sendCommand,
      printChat,
      settings: state.settings,
      core: { run: coreRun, status: coreStatus, place: corePlaceArea, clear: coreClear },
    }

    let value
    try {
      // Expression first, so `.eval bot.entity.position` prints the position.
      value = new Function('api', 'bot', `return (${code})`)(api, bot)
    } catch (error) {
      if (!(error instanceof SyntaxError)) return printError(String(error?.message ?? error))
      try {
        new Function('api', 'bot', code)(api, bot)
        return printChat({ text: 'Executed.', color: 'green' })
      } catch (inner) {
        return printError(String(inner?.message ?? inner))
      }
    }

    Promise.resolve(value)
      .then(result => printChat({ text: String(result), color: 'green' }))
      .catch(error => printError(String(error?.message ?? error)))
  })

  registerCommand('item', '.item <item> [count]', 'Replace your held item', (raw) => {
    const [spec, count] = raw.trim().split(/\s+/)
    if (!spec) return printError('Usage: .item <item[with components]> [count]')
    const slot = getBot()?.quickBarSlot ?? 0
    const amount = Number.parseInt(count ?? '1', 10)
    const total = Number.isFinite(amount) && amount > 0 ? Math.min(amount, 64) : 1
    sendCommand(`item replace entity @s hotbar.${slot} with ${spec} ${total}`)
    printChat(`Replaced your held item with ${total} ${spec}`)
  })

  registerCommand('kick', '.kick <player|selector> [reason]', "Kick a player with the server's own /kick", (raw) => {
    const trimmed = raw.trim()
    if (!trimmed) return printError('Usage: .kick <player|selector> [reason]')
    const [target, ...reason] = trimmed.split(/\s+/)
    sendCommand(`kick ${target}${reason.length ? ` ${reason.join(' ')}` : ''}`)
    printChat(`Asked the server to kick ${target}`)
  })

  registerCommand('filter', '.filter <status|list|on|off|add|remove|clear|player|uuid|ip|regex|mute> ... [--all]', 'Manage the player filter for this server', (raw) => {
    const tokens = raw.trim().split(/\s+/).filter(Boolean)
    const all = tokens.includes('--all')
    const args = tokens.filter(token => token !== '--all')
    const sub = String(args[0] || 'status').toLowerCase()

    const preview = (items, empty = '(none)') => {
      if (!items?.length) return empty
      const shown = items.slice(0, 12).join(', ')
      return items.length > 12 ? `${shown} (+${items.length - 12} more)` : shown
    }

    const forEachTarget = (update) => {
      getFilter()
      const store = loadFilterStore()
      const ids = all ? Object.keys(store) : [filterServerId()]
      for (const id of ids) {
        store[id] = normalizeFilter(store[id])
        update(store[id])
      }
      saveFilterStore(store)
    }

    const addEntry = (key, value, reason) => {
      const text = String(reason ?? '').trim()
      forEachTarget(filter => {
        if (!filter[key].includes(value)) filter[key].push(value)
        if (text) filter.reasons[value] = text
        else delete filter.reasons[value]
      })
      printChat(`Added filtered ${key === 'players' ? 'player' : key.slice(0, -1)} ${value}${all ? ' on every server' : ''}`)
    }

    const removeEntry = (key, value) => {
      let removed = false
      forEachTarget(filter => {
        const index = filter[key].indexOf(value)
        if (index !== -1) {
          filter[key].splice(index, 1)
          removed = true
        }
        delete filter.reasons[value]
      })
      return removed
    }

    const clearKey = (key) => {
      forEachTarget(filter => {
        filter[key] = []
        if (key !== 'mutes') filter.reasons = {}
      })
      printChat(`Cleared filtered ${key}`)
    }

    const data = getFilter()

    if (sub === 'status') {
      return printChat(
        `filter ${data.enabled !== false ? 'on' : 'off'} | players:${data.players.length} uuids:${data.uuids.length} ips:${data.ips.length} regex:${data.regex ? 'set' : 'none'} mutes:${data.mutes.length} autoKick:${getBoolSetting('filterAutoKick', false) ? 'on' : 'off'}`
      )
    }

    if (sub === 'list') {
      printChat(`Filter ${data.enabled !== false ? 'on' : 'off'} on ${filterServerId()}`)
      printChat({ text: `Players: ${preview(data.players)}`, color: 'gray' })
      printChat({ text: `UUIDs: ${preview(data.uuids)}`, color: 'gray' })
      printChat({ text: `IPs: ${preview(data.ips)}`, color: 'gray' })
      printChat({ text: `Mutes: ${preview(data.mutes)}`, color: 'gray' })
      printChat({ text: `Regex: ${data.regex || '(none)'}`, color: 'gray' })
      return
    }

    if (sub === 'on' || sub === 'off') {
      forEachTarget(filter => { filter.enabled = sub === 'on' })
      return printChat(`Filter ${sub === 'on' ? 'enabled' : 'disabled'}.`)
    }

    if (sub === 'rescan' || sub === 'scan') {
      filterSweep()
      return printChat('Rescanned online players for filter matches.')
    }

    if (sub === 'clear' || sub === 'reset' || sub === 'clearall') {
      forEachTarget(filter => Object.assign(filter, emptyFilter()))
      return printChat('Cleared all filter data (players, uuids, ips, regex, mutes).')
    }

    if (sub === 'clear-uuid' || sub === 'clearuuid') return clearKey('uuids')
    if (sub === 'clear-ip' || sub === 'clearip') return clearKey('ips')
    if (sub === 'clear-mute' || sub === 'clearmute' || sub === 'clear-mutes' || sub === 'clearmutes') return clearKey('mutes')

    if (sub === 'add') {
      const target = String(args[1] ?? '').trim()
      const reason = args.slice(2).join(' ').trim()
      if (!target) return printError('Usage: .filter add <player|uuid|ip> [reason] [--all]')
      if (isUuid(target)) return addEntry('uuids', target, reason)
      if (isIpAddress(target)) return addEntry('ips', target, reason)
      return addEntry('players', cleanPlayerName(target), reason)
    }

    if (sub === 'remove' || sub === 'del' || sub === 'delete') {
      const target = args.slice(1).join(' ').trim()
      if (!target) return printError('Usage: .filter remove <player|uuid|ip>')
      const name = cleanPlayerName(target)
      const removed = removeEntry('players', name) || removeEntry('uuids', target) || removeEntry('ips', target.trim()) || removeEntry('mutes', target)
      return printChat(removed ? `Removed ${target} from filter.` : `Could not find ${target} in filter.`)
    }

    if (sub === 'add-uuid' || sub === 'adduuid') {
      const value = String(args[1] ?? '').trim()
      if (!isUuid(value)) return printError('Usage: .filter add-uuid <uuid> [reason] [--all]')
      return addEntry('uuids', value, args.slice(2).join(' ').trim())
    }
    if (sub === 'remove-uuid' || sub === 'removeuuid') {
      const value = args.slice(1).join(' ').trim()
      if (!value) return printError('Usage: .filter remove-uuid <uuid>')
      return printChat(removeEntry('uuids', value) ? `Removed filtered UUID ${value}` : 'UUID not found.')
    }

    if (sub === 'add-ip' || sub === 'addip') {
      const value = String(args[1] ?? '').trim()
      if (!isIpAddress(value)) return printError('Usage: .filter add-ip <ip> [reason] [--all]')
      return addEntry('ips', value, args.slice(2).join(' ').trim())
    }
    if (sub === 'remove-ip' || sub === 'removeip') {
      const value = args.slice(1).join(' ').trim()
      if (!value) return printError('Usage: .filter remove-ip <ip>')
      return printChat(removeEntry('ips', value) ? `Removed filtered IP ${value}` : 'IP not found.')
    }

    if (sub === 'mute' || sub === 'mutes' || sub === 'unmute' || sub === 'remove-mute') {
      if (sub === 'unmute' || sub === 'remove-mute') {
        const value = args.slice(1).join(' ').trim()
        if (!value) return printError('Usage: .filter unmute <target>')
        return printChat(removeEntry('mutes', value) ? `Removed filter mute ${value}` : 'Mute target not found.')
      }
      const operation = String(args[1] || 'list').toLowerCase()
      if (operation === 'add') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError('Usage: .filter mute add <target>')
        return addEntry('mutes', value, '')
      }
      if (operation === 'remove' || operation === 'del' || operation === 'delete') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError('Usage: .filter mute remove <target>')
        return printChat(removeEntry('mutes', value) ? `Removed filter mute ${value}` : 'Mute target not found.')
      }
      if (operation === 'clear') return clearKey('mutes')
      return printChat(`Filter mutes: ${preview(data.mutes)}`)
    }

    if (sub === 'player' || sub === 'players' || sub === 'name' || sub === 'names') {
      const operation = String(args[1] || 'list').toLowerCase()
      if (operation === 'add') {
        const value = String(args[2] ?? '').trim()
        if (!value) return printError('Usage: .filter player add <name> [reason] [--all]')
        return addEntry('players', cleanPlayerName(value), args.slice(3).join(' ').trim())
      }
      if (operation === 'remove' || operation === 'del' || operation === 'delete') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError('Usage: .filter player remove <name>')
        return printChat(removeEntry('players', cleanPlayerName(value)) ? `Removed filtered player ${cleanPlayerName(value)}` : 'Player not found.')
      }
      if (operation === 'clear') return clearKey('players')
      return printChat(`Filtered players: ${preview(data.players)}`)
    }

    if (sub === 'uuid' || sub === 'uuids' || sub === 'ip' || sub === 'ips') {
      const key = sub.startsWith('uuid') ? 'uuids' : 'ips'
      const operation = String(args[1] || 'list').toLowerCase()
      if (operation === 'add') {
        const value = String(args[2] ?? '').trim()
        if (!value) return printError(`Usage: .filter ${key === 'uuids' ? 'uuid' : 'ip'} add <value> [reason] [--all]`)
        if (key === 'uuids' && !isUuid(value)) return printError(`Not a UUID: ${value}`)
        if (key === 'ips' && !isIpAddress(value)) return printError(`Not an IP: ${value}`)
        return addEntry(key, value, args.slice(3).join(' ').trim())
      }
      if (operation === 'remove' || operation === 'del' || operation === 'delete') {
        const value = args.slice(2).join(' ').trim()
        if (!value) return printError(`Usage: .filter ${key === 'uuids' ? 'uuid' : 'ip'} remove <value>`)
        return printChat(removeEntry(key, value) ? `Removed ${value}` : 'Not found.')
      }
      if (operation === 'clear') return clearKey(key)
      return printChat(`${key === 'uuids' ? 'Filtered UUIDs' : 'Filtered IPs'}: ${preview(data[key])}`)
    }

    if (sub === 'regex') {
      const operation = String(args[1] || 'show').toLowerCase()
      if (operation === 'set') {
        const pattern = args.slice(2).join(' ').trim()
        if (!pattern) return printError('Usage: .filter regex set <pattern>')
        try {
          new RegExp(pattern)
        } catch (error) {
          return printError('Invalid regex.')
        }
        forEachTarget(filter => { filter.regex = pattern })
        return printChat(`Filter regex set to ${pattern}`)
      }
      if (operation === 'remove' || operation === 'clear' || operation === 'off') {
        forEachTarget(filter => { filter.regex = null })
        return printChat('Filter regex removed.')
      }
      return printChat(`Filter regex: ${getFilter().regex || '(none)'}`)
    }

    return printError('Usage: .filter <status|list|on|off|add|remove|clear|player|uuid|ip|regex|mute> ... [--all]')
  })

  registerCommand('validate', '.validate hbot|sbot|chomens|nitori|qilk|nbot|kittycorp <command>', 'Validate a bot command', (raw) => {
    const [schemeName, ...rest] = raw.trim().split(/\s+/)
    const scheme = BOT_SCHEMES[String(schemeName).toLowerCase()]
    const command = rest.join(' ')
    if (!scheme || !command) return printError('Usage: .validate <bot> <command>')
    Promise.resolve()
      .then(() => scheme(command))
      .catch(error => printError(String(error?.message ?? error)))
  })
}

/**
 * @param {string} input
 */
const runClientCommand = (input) => {
  const trimmed = input.trim()
  if (!trimmed) return
  const [name, ...rest] = trimmed.split(/\s+/)
  const command = state.commands.get(name.toLowerCase())
  if (!command) {
    return printError(`Unknown client command: ${name}. Type ${getCommandPrefix()}help for the command list`)
  }
  try {
    const result = command.run(rest.join(' '), rest)
    if (result && typeof result.catch === 'function') result.catch(error => printError(String(error?.message ?? error)))
  } catch (error) {
    printError(String(error?.message ?? error))
  }
}

// ---------------------------------------------------------------------------
// bot wiring
// ---------------------------------------------------------------------------

/** @param {any} bot @param {string} event @param {(...args: any[]) => any} handler */
const addBotListener = (bot, event, handler) => {
  if (typeof bot.on !== 'function') return
  bot.on(event, handler)
  state.listeners.push({ bot, event, handler })
}

/**
 * @param {string} text
 */
const onChatMessage = (message) => {
  stripAttestationFromMessage(message)

  const text = String(message ?? '')
  if (!text) return

  if (handleTellrawFailure(text)) return
  if (recordProbeFailure(text)) return

  if (text === 'Successfully enabled CommandSpy') state.selfCare.isCommandSpyEnabled = true
  else if (text === 'Successfully disabled CommandSpy') state.selfCare.isCommandSpyEnabled = false
  else if (text === `Successfully set your skin to ${getStringSetting('autoSkinUsername', 'off')}'s`) state.selfCare.hasSkin = true
  else if (text === 'Successfully removed your skin' || text.startsWith('Successfully set your skin to ')) state.selfCare.hasSkin = false
  else if (text === `You now have the tag: ${getStringSetting('autoPrefix', 'off')}` || text === 'Something went wrong while saving the prefix. Please check console.') state.selfCare.hasPrefix = true
  else if (text.startsWith('You no longer have a tag') || text.startsWith('You now have the tag: ')) state.selfCare.hasPrefix = false
  else if (/you are now a server operator|you are now op|made .* a server operator/i.test(text)) state.opKnown = true
  else if (/you are no longer a server operator|you are no longer op/i.test(text)) state.opKnown = false
}

const PROBE_LABELS = { op: 'op', gamemode: 'gamemode', c: 'cspy', skin: 'skin', prefix: 'prefix' }

/**
 * Count failures of self care probes so an unsupported server does not get spammed forever.
 * @param {string} text
 */
const recordProbeFailure = (text) => {
  if (!PERMISSION_ERROR_PATTERN.test(text)) return false
  const name = state.lastCommandName
  if (Date.now() - state.lastCommandAt > 3000) return false
  const label = PROBE_LABELS[name]
  if (!label) return false

  const failures = state.selfCare.failures
  failures[label] = (failures[label] ?? 0) + 1
  if (failures[label] === 3) {
    printError(`Self care "${label}" does not work on this server, disabling it for this session.`)
  }
  return true
}

const onBotEnd = () => {
  stopRainbowName()
  stopMusic()
  coreStop()
  selfCareCleanup()
  clearLoops()
  state.opKnown = false
  state.serverCommands = null
}

const patchedChat = function (message, ...args) {
  if (typeof message !== 'string') return state.originalChat.apply(this, [message, ...args])

  const commandMatch = /^\/gamemode\s+(\w+)/.exec(message)
  if (commandMatch) {
    const requested = commandMatch[1].toLowerCase()
    if (['creative', 'survival', 'adventure', 'spectator'].includes(requested)) state.selfCare.targetGameMode = requested
    return state.originalChat.apply(this, [message, ...args])
  }

  const prefix = getCommandPrefix()
  if (prefix && message.startsWith(prefix)) {
    if (message.startsWith(prefix + prefix)) return state.originalChat.apply(this, [message.slice(prefix.length), ...args])
    runClientCommand(message.slice(prefix.length))
    return
  }

  // Attestation has to carry the real chat message, so it wins over custom chat when enabled.
  if (getBoolSetting('chatAttestation', false) && !message.startsWith('/')) {
    void sendAttestedChat(message)
    return
  }

  if (shouldSendCustomChat(message)) {
    sendCustomChat(message)
    return
  }

  return state.originalChat.apply(this, [message, ...args])
}

const detachFromBot = () => {
  for (const { bot, event, handler } of state.listeners) {
    try {
      bot.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[chipmunkmod] could not remove listener', event, error)
    }
  }
  state.listeners = []

  for (const { client, event, handler } of state.clientListeners) {
    try {
      client.removeListener?.(event, handler)
    } catch (error) {
      console.warn('[chipmunkmod] could not remove client listener', event, error)
    }
  }
  state.clientListeners = []

  const bot = state.attachedBot
  if (bot && state.originalChat && bot.chat === patchedChat) bot.chat = state.originalChat
  state.attachedBot = null
  state.originalChat = null
}

/** @param {any} bot */
const attachToBot = (bot) => {
  if (!bot || typeof bot.chat !== 'function') return
  if (state.attachedBot === bot) return

  detachFromBot()
  state.attachedBot = bot
  state.originalChat = bot.chat
  bot.chat = patchedChat

  addBotListener(bot, 'message', onChatMessage)
  addBotListener(bot, 'end', onBotEnd)

  const client = bot._client
  if (client && typeof client.on === 'function') {
    client.on('declare_commands', handleDeclareCommands)
    state.clientListeners.push({ client, event: 'declare_commands', handler: handleDeclareCommands })
  }

  state.serverCommands = null
  state.filterKicked.clear()
  // A new session means the old command blocks are gone; the core places a fresh row when needed.
  coreReset()
  state.core.enabled = getBoolSetting('commandCore', true)
  selfCareCleanup()
  addTimer(setInterval(selfCareTick, 1000))
  addTimer(setInterval(filterSweep, 2000))
  selfCareTick()
  filterSweep()
}

// ---------------------------------------------------------------------------
// timers
// ---------------------------------------------------------------------------

/**
 * @param {any} timer
 * @param {boolean} [track] false for loops that own their own lifetime
 */
const addTimer = (timer, track = true) => {
  if (track) state.timers.add(timer)
  return timer
}

const clearTimers = () => {
  for (const timer of state.timers) clearInterval(timer)
  state.timers.clear()
  if (state.commandTimer) clearTimeout(state.commandTimer)
  state.commandTimer = null
}

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

/**
 * @param {any} mod
 * @param {{ settings?: Record<string, any> }} [context]
 */
export default function chipmunkmod (mod, context) {
  if (state) chipmunkmodDeactivate()

  state = createState()
  state.mod = mod
  state.settings = context?.settings ?? {}

  registerCommands()

  const tryAttach = () => {
    if (state.finished) return
    const bot = getBot()
    if (bot) attachToBot(bot)
  }

  const customEvents = globalThis.customEvents
  if (customEvents && typeof customEvents.on === 'function') {
    const onBotCreated = () => {
      // A fresh bot object is created per connection.
      state.attachedBot = null
      tryAttach()
    }
    customEvents.on('mineflayerBotCreated', onBotCreated)
    state.listeners.push({
      bot: { removeListener: (event, handler) => customEvents.removeListener?.(event, handler) },
      event: 'mineflayerBotCreated',
      handler: onBotCreated,
    })
    const onGameLoaded = () => tryAttach()
    customEvents.on('gameLoaded', onGameLoaded)
    state.listeners.push({
      bot: { removeListener: (event, handler) => customEvents.removeListener?.(event, handler) },
      event: 'gameLoaded',
      handler: onGameLoaded,
    })
  }

  tryAttach()
  console.log('[chipmunkmod] loaded')
}

export function chipmunkmodDeactivate () {
  if (!state) return
  state.finished = true
  try {
    stopRainbowName()
  } catch (error) {
    console.warn('[chipmunkmod] rainbow cleanup failed', error)
  }
  try {
    stopMusic()
  } catch (error) {
    console.warn('[chipmunkmod] music cleanup failed', error)
  }
  try {
    coreStop()
  } catch (error) {
    console.warn('[chipmunkmod] core cleanup failed', error)
  }
  clearLoops()
  clearTimers()
  detachFromBot()
  state.commandQueue = []
  state = null
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { chipmunkmodDeactivate as deactivate }
