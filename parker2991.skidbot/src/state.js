//@ts-check
import { CORE_AREA } from './constants.js'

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
  attachedBot: null,
  originalChat: null,
  /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => void }>} */
  commands: new Map(),
  /** @type {Array<{ command: string, interval: number, timer: any }>} */
  loops: [],
  /** @type {Set<any>} */
  timers: new Set(),
  /** @type {Array<{ bot: any, event: string, handler: (...args: any[]) => any }>} */
  listeners: [],
  /** @type {Array<{ client: any, event: string, handler: (...args: any[]) => any }>} */
  clientListeners: [],
  /** `customEvents` hooks for MCraft's lifecycle. */
  lifecycleListeners: [],
  finished: false,
  /** @type {Set<string> | null} */
  serverCommands: null,
  tooLongWarned: false,
  /** @type {string[]} */
  commandQueue: [],
  commandTimer: null,
  lastCommandAt: 0,

  /** `CommandCoreModule` */
  core: {
    enabled: true,
    /** @type {{ x: number, y: number, z: number } | null} */
    origin: null,
    /** @type {{ x: number, y: number, z: number } | null} */
    itemPosition: null,
    runFillCommand: true,
    areaStart: { ...CORE_AREA.start },
    areaEnd: { ...CORE_AREA.end },
    currentBlockRelative: { x: CORE_AREA.start.x, y: CORE_AREA.start.y, z: CORE_AREA.start.z },
    /** @type {string} */
    lastError: '',
  },

  /** `SelfcareModule` and the modules it watches. */
  selfCare: {
    opLevel: 0,
    muted: false,
    commandSpy: false,
    god: false,
    nicknameChanged: false,
    rankChanged: false,
    usernameChanged: false,
    /** @type {Record<string, number>} */
    cooldowns: {},
  },

  /** `ChomeNSBotCommandSuggestionsModule` */
  suggestions: {
    /** @type {string | null} */
    selector: null,
    /** @type {Array<{ name: string, trustLevel: string, aliases: string[] }>} */
    commands: [],
    received: false,
    /** @type {any} */
    originalTabComplete: null,
    /** @type {any} */
    wrappedTabComplete: null,
  },

  /** `chatFilter.js`: the wrapped bot.emit that hides command-block chatter. */
  /** @type {{ installed: boolean, bot: any, originalEmit: any, wrappedEmit: any } | null} */
  chatFilter: null,

  /** Game mode as reported by the server, for the gamemode self care. */
  /** @type {string | null} */
  gameMode: null,

  /** chat attestation: the loaded Ed25519 identity and its key hash. */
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
})
