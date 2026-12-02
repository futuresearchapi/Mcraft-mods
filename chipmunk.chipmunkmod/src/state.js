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
  /** `customEvents` hooks for MCraft's lifecycle; kept out of `listeners` so detach does not remove them. */
  lifecycleListeners: [],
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
  /** bridge.js: the bot command bridge (see src/bridge.js). */
  bridge: {
    enabled: true,
    started: false,
    registered: false,
    /** @type {any} */
    client: null,
    /** @type {any} */
    listener: null,
    /** the bot said `ready`: prefixes below are captured locally */
    active: false,
    /** @type {string | null} */
    id: null,
    /** @type {any} */
    key: null,
    /** @type {any} */
    previousKey: null,
    /** @type {string[]} */
    prefixes: [],
    /** challenge id -> { key, prefixes }, waiting for the bot's `ready` */
    /** @type {Map<string, { key: any, prefixes: string[] }>} */
    pending: new Map(),
    /** reply group -> { parts: string[], total: number, at: number } */
    /** @type {Map<string, { parts: string[], total: number, at: number }>} */
    chunks: new Map(),
    warned: false,
  },
  /** chatFilter.js: the wrapped bot.emit that hides command-set messages. */
  /** @type {{ installed: boolean, bot: any, originalEmit: any, wrappedEmit: any } | null} */
  chatFilter: null,
  /** ChomeNSBotCommandSuggestions state */
  suggestions: {
    /** @type {string | null} */
    botSelector: null,
    /** @type {Array<{ name: string, trustLevel: string, aliases: string[] }>} */
    commands: [],
    received: false,
    /** @type {any} */
    originalTabComplete: null,
    /** @type {any} */
    wrappedTabComplete: null,
  },
  /** CommandCore state: see commandCore.js, this mirrors CommandCore.java's fields. */
  core: {
    enabled: true,
    ready: false,
    running: false,
    /** ChipmunkMod's `core.relativeArea` */
    noPos: { minX: 0, minY: 0, minZ: 0, maxX: 15, maxY: 0, maxZ: 15 },
    /** @type {{ minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number } | null} */
    withPos: null,
    /** @type {{ x: number, y: number, z: number } | null} */
    origin: null,
    /** @type {{ x: number, y: number, z: number } | null} */
    block: null,
    isSingleBlock: false,
    alreadyFilled: false,
    shouldRefill: false,
    refillTries: 0,
    runFillCommand: true,
    logCommands: false,
    /** @type {string[]} */
    queue: [],
    /** @type {any} */
    timer: null,
    placing: false,
    /** @type {string | null} */
    oldDimension: null,
    refillCooldown: 0,
    chatFillCooldown: 0,
    /** 'auto' (always-active) or 'redstone' (pulse); calibrated against the server. */
    executionMode: 'auto',
    modeVerified: false,
    placingArea: false,
    /** @type {string} */
    lastError: '',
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
