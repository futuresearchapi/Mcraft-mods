//@ts-check

// ---------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------

/** @type {any} */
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
