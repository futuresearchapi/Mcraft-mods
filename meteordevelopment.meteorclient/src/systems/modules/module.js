//@ts-check
import { saveConfig } from '../../config.js'
import { printChat } from '../../output.js'
import { getBoolSetting } from '../../settings.js'
import { Settings } from '../settings/settings.js'
import { behaviourFor } from './behaviour.js'

// ---------------------------------------------------------------------------
// Module
//
// Port of meteordevelopment.meteorclient.systems.modules.Module: a category, a
// name, a description, settings, and an on/off state with chat feedback.
// Meteor's event bus becomes `tick()`: the mod's timer calls it for every active
// module, and the behaviour for that module does the work.
// ---------------------------------------------------------------------------

export class Module {
  /**
   * @param {{ className: string, category: string, name: string, title: string, description: string, aliases: string[], settings: Array<any> }} definition
   */
  constructor (definition) {
    this.className = definition.className
    this.category = definition.category
    this.name = definition.name
    this.title = definition.title
    this.description = definition.description
    this.aliases = definition.aliases ?? []
    this.settings = new Settings(definition.settings ?? [])
    this.behaviour = behaviourFor(this)
    this.available = Boolean(this.behaviour)
    this.active = false
    this.keybind = 'none'
    this.chatFeedback = true
    this.favorite = false
    /** @type {Record<string, any>} */
    this.runtime = {}
  }

  /** Meteor's `Module#toggle`. */
  toggle () {
    if (this.active) return this.disable()
    return this.enable()
  }

  enable () {
    if (this.active) return false
    this.active = true
    if (this.behaviour?.onActivate) this.behaviour.onActivate(this)
    this.sendToggledMsg()
    saveConfig()
    return true
  }

  disable () {
    if (!this.active) return false
    this.active = false
    if (this.behaviour?.onDeactivate) this.behaviour.onDeactivate(this)
    this.sendToggledMsg()
    saveConfig()
    return true
  }

  /** Meteor's `sendToggledMsg`, with the (highlight) colour codes left out. */
  sendToggledMsg () {
    if (!getBoolSetting('chatFeedback', true) || !this.chatFeedback) return
    printChat({
      text: `${this.title} `,
      color: 'gray',
      extra: [
        { text: this.active ? 'enabled' : 'disabled', color: this.active ? 'green' : 'red' },
        { text: this.available ? '' : ' (this client has no hook for it)', color: 'dark_gray' },
      ],
    })
  }

  /** Called every client tick while the module is active. */
  tick () {
    if (!this.active || !this.behaviour?.onTick) return
    this.behaviour.onTick(this)
  }

  /** Meteor's `Module#info`. */
  info (message) {
    printChat({
      text: `[${this.title}] `,
      color: 'gray',
      extra: [{ text: String(message), color: 'white' }],
    })
  }

  getSetting (name) {
    return this.settings.getSetting(name)
  }

  /** `.settings <module>` - the module's settings, one per line. */
  describeSettings () {
    if (!this.settings.list.length) return []
    return this.settings.list.map(setting => setting.toString())
  }
}
