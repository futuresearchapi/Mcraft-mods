//@ts-check

// ---------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------

/** @type {any} */
export let state = null

/** @param {any} value */
export const setState = (value) => {
  state = value
}

export const createState = () => ({
  mod: null,
  settings: {},
  /** @type {Map<string, any>} name -> Module */
  modules: new Map(),
  /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => any }>} */
  commands: new Map(),
  /** Meteor's category order (Categories.java). */
  categories: ['Combat', 'Player', 'Movement', 'Render', 'World', 'Misc'],
  /** @type {any} */
  panel: null,
  /** @type {(() => void) | null} redraws the open panel */
  panelRerender: null,
  /** @type {any} */
  tickTimer: null,
  attachedBot: null,
  originalChat: null,
  /** @type {Array<{ bot: any, event: string, handler: (...args: any[]) => any }>} */
  listeners: [],
  /** @type {Array<{ customEvents: any, event: string, handler: (...args: any[]) => any }>} */
  lifecycleListeners: [],
  finished: false,
})
