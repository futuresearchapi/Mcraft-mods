//@ts-check

// ---------------------------------------------------------------------------
// settings
//
// Port of meteordevelopment.meteorclient.settings: a module owns a list of
// named, typed settings. The catalog says which settings each module declares
// and what it defaults to; this file gives them a value, parses the text form
// `.set` writes and prints it back.
// ---------------------------------------------------------------------------

const clone = (value) => (Array.isArray(value) ? [...value] : value)

const isBoolType = (type) => type === 'bool'
const isNumberType = (type) => type === 'int' || type === 'double' || type === 'long'
const isListType = (type) => type.endsWith('List') || type === 'statusEffectAmplifierMap' || type === 'blockData'

export const settingKind = (setting) => {
  if (isBoolType(setting.type)) return 'bool'
  if (isNumberType(setting.type)) return 'number'
  if (setting.type === 'color') return 'color'
  if (isListType(setting.type)) return 'list'
  if (setting.type === 'enum') return 'enum'
  if (setting.type === 'keybind') return 'keybind'
  return 'text'
}

const parseBool = (value) => {
  if (typeof value === 'boolean') return value
  return /^(true|on|yes|1|enabled)$/i.test(String(value).trim())
}

const parseNumber = (value, fallback) => {
  const parsed = Number.parseFloat(String(value).replace(/[^0-9.eE+-]/g, ''))
  return Number.isFinite(parsed) ? parsed : fallback
}

/** `#ff0000`, `0xff0000ff` or a number, like ColorSetting's default values. */
const parseColor = (value, fallback) => {
  const text = String(value ?? '').trim()
  if (/^#[0-9a-f]{6}$/i.test(text)) return 0x000000ff | Number.parseInt(text.slice(1), 16) * 0x100
  if (/^0x[0-9a-f]+$/i.test(text)) return Number.parseInt(text.slice(2), 16)
  const parsed = Number(text)
  return Number.isFinite(parsed) ? parsed : fallback
}

const parseList = (value, fallback) => {
  if (Array.isArray(value)) return [...value]
  const text = String(value ?? '').trim()
  if (!text || text === '[]') return []
  return text.replace(/^\[|\]$/g, '').split(',').map(part => part.trim()).filter(Boolean)
}

/** One setting. */
export class Setting {
  /** @param {{ type: string, name: string, description: string, default: any }} definition */
  constructor (definition) {
    this.type = definition.type
    this.name = definition.name
    this.description = definition.description ?? ''
    this.kind = settingKind(definition)
    this.defaultValue = clone(definition.default)
    this.value = clone(definition.default)
  }

  get () {
    return this.value
  }

  /** @param {any} value */
  set (value) {
    switch (this.kind) {
      case 'bool':
        this.value = parseBool(value)
        break
      case 'number':
        this.value = this.type === 'int' || this.type === 'long'
          ? Math.trunc(parseNumber(value, this.value ?? 0))
          : parseNumber(value, this.value ?? 0)
        break
      case 'color':
        this.value = parseColor(value, this.value ?? 0)
        break
      case 'list':
        this.value = parseList(value, this.value ?? [])
        break
      default:
        this.value = value === undefined || value === null ? this.defaultValue : String(value)
    }
    return this.value
  }

  reset () {
    this.value = clone(this.defaultValue)
  }

  /** `.settings` line: `keep-sprint (Whether to keep sprinting) = false` */
  toString () {
    const current = this.kind === 'bool'
      ? (this.value ? 'true' : 'false')
      : this.kind === 'list'
        ? `[${(this.value ?? []).join(', ')}]`
        : String(this.value)
    const differed = JSON.stringify(this.value) !== JSON.stringify(this.defaultValue) ? ' *' : ''
    return `${this.name} = ${current}${differed}`
  }
}

export class Settings {
  /** @param {Array<{ type: string, name: string, description: string, default: any }>} definitions */
  constructor (definitions = []) {
    /** @type {Setting[]} */
    this.list = definitions.map(definition => new Setting(definition))
    /** @type {Map<string, Setting>} */
    this.map = new Map(this.list.map(setting => [setting.name, setting]))
  }

  /** @param {string} name */
  get (name) {
    return this.map.get(name)?.value
  }

  /** @param {string} name */
  getSetting (name) {
    return this.map.get(name)
  }

  /** @param {string} name @param {any} fallback */
  bool (name, fallback = false) {
    const value = this.map.get(name)?.value
    return typeof value === 'boolean' ? value : fallback
  }

  /** @param {string} name @param {number} fallback */
  number (name, fallback = 0) {
    const value = this.map.get(name)?.value
    return typeof value === 'number' ? value : fallback
  }

  /** @param {string} name @param {string} fallback */
  string (name, fallback = '') {
    const value = this.map.get(name)?.value
    return typeof value === 'string' ? value : fallback
  }

  reset () {
    for (const setting of this.list) setting.reset()
  }

  /** @param {Array<any>} values serialized values, by name */
  load (values) {
    if (!values || typeof values !== 'object') return
    for (const setting of this.list) {
      if (!(setting.name in values)) continue
      setting.set(values[setting.name])
    }
  }

  /** @return {Record<string, any>} */
  toObject () {
    return Object.fromEntries(this.list.map(setting => [setting.name, setting.value]))
  }
}
