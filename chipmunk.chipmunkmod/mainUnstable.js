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
  customChat: {
    tellrawBlocked: false,
    warned: false,
    /** @type {{ message: string, until: number } | null} */
    pending: null,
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
const sendCommand = (command) => {
  if (!command) return
  state.commandQueue.push(command)
  if (state.commandQueue.length > 100) state.commandQueue.shift()
  drainCommandQueue()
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
const shouldSendCustomChat = (message) => {
  if (!getBoolSetting('customChatEnabled', true)) return false
  if (state.customChat.tellrawBlocked) return false
  if (message.startsWith('/')) return false
  if (isUnnecessaryCustomChat(message)) return false
  return true
}

/** @param {string} message */
const sendCustomChat = (message) => {
  const bot = getBot()
  const styledMessage = parseLegacyText(message)
  const component = renderFormat(getCustomChatFormat(), {
    message: styledMessage,
    username: bot?.username ?? '',
    rawMessage: message,
  })

  state.customChat.pending = { message, until: Date.now() + 3000 }
  sendCommand(`tellraw @a ${JSON.stringify(component)}`)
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

const startRainbowName = () => {
  const bot = getBot()
  if (!bot) return

  if (state.rainbow.enabled) stopRainbowName()

  state.rainbow.displayName ??= bot.username
  state.rainbow.team = randomString(TEAM_ALLOWED_CHARS, 16)
  state.rainbow.startHue = 0

  sendCommand(`extras:username ${emptyUsername()}`)
  sendCommand(`team add ${state.rainbow.team}`)
  sendCommand(`team join ${state.rainbow.team} @s`)

  state.rainbow.enabled = true
  addTimer(setInterval(rainbowTick, getNumberSetting('rainbowInterval', 100, 20, 5000)))
}

const stopRainbowName = () => {
  const bot = getBot()
  state.rainbow.enabled = false

  if (!bot || !state.rainbow.team) {
    state.rainbow.team = null
    return
  }

  const uuid = getPlayerUuid()
  if (uuid) sendCommand(`essentials:nick ${uuid} off`)
  sendCommand(`team remove ${state.rainbow.team}`)
  sendCommand(`extras:username ${bot.username}`)
  state.rainbow.team = null
}

const rainbowTick = () => {
  const bot = getBot()
  if (state.finished || !state.rainbow.enabled || !state.rainbow.team) return
  if (!bot || !bot.entity) return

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
  sendCommand(`team modify ${state.rainbow.team} prefix ${JSON.stringify(component)}`)
  if (uuid) sendCommand(`essentials:nick ${uuid} ${essentialsNick}`)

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
  selfCareCleanup()
  addTimer(setInterval(selfCareTick, 1000))
  selfCareTick()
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
  clearLoops()
  clearTimers()
  detachFromBot()
  state.commandQueue = []
  state = null
}

// MCraft calls `module.deactivate()` on the module namespace when a mod is disabled.
export { chipmunkmodDeactivate as deactivate }
