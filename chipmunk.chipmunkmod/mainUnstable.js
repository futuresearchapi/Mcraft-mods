// GENERATED FILE: do not edit. Built from chipmunk.chipmunkmod/src by `npm run build`.

// chipmunk.chipmunkmod/src/constants.js
var DEFAULT_COMMAND_PREFIX = ".";
var LEGACY_COLORS = {
  0: "black",
  1: "dark_blue",
  2: "dark_green",
  3: "dark_aqua",
  4: "dark_red",
  5: "dark_purple",
  6: "gold",
  7: "gray",
  8: "dark_gray",
  9: "blue",
  a: "green",
  b: "aqua",
  c: "red",
  d: "light_purple",
  e: "yellow",
  f: "white"
};
var LEGACY_FORMATS = {
  k: "obfuscated",
  l: "bold",
  m: "strikethrough",
  n: "underlined",
  o: "italic"
};
var DEFAULT_CUSTOM_CHAT_FORMAT = [
  { text: "[", color: "dark_gray" },
  {
    text: "SkidMod",
    color: "red",
    hoverEvent: {
      action: "show_text",
      contents: { text: "Click here to open the SkidMor source code", color: "green" }
    },
    clickEvent: { action: "open_url", value: "https://sus.red/SkidMod" }
  },
  { text: "] ", color: "dark_gray" },
  { selector: "@s", color: "red" },
  { text: " \u203A\u203A\u203A ", color: "dark_gray" },
  {
    text: "MESSAGE",
    color: "gray",
    hoverEvent: { action: "show_text", contents: { text: "Click here to copy the message to your clipboard", color: "green" } },
    clickEvent: { action: "copy_to_clipboard", value: "MESSAGE" }
  }
];
var MAX_SERVER_COMMAND_LENGTH = 256;
var commandFits = (command) => command.length + 1 <= MAX_SERVER_COMMAND_LENGTH;
var URL_PATTERN = /((?:https?:\/\/|www\.)[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,63}\b(?:[-a-zA-Z0-9@:%_+.~#?&/=]*))/gi;

// chipmunk.chipmunkmod/src/state.js
var state = null;
var setState = (value) => {
  state = value;
};
var createState = () => ({
  mod: null,
  settings: {},
  attachedBot: null,
  originalChat: null,
  /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => void }>} */
  commands: /* @__PURE__ */ new Map(),
  /** @type {Array<{ command: string, interval: number, timer: any }>} */
  loops: [],
  /** @type {Set<any>} */
  timers: /* @__PURE__ */ new Set(),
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
    targetGameMode: "creative",
    failures: {}
  },
  rainbow: {
    enabled: false,
    team: null,
    displayName: null,
    startHue: 0
  },
  tooLongWarned: false,
  customChat: {
    tellrawBlocked: false,
    warned: false,
    /** @type {{ message: string, until: number } | null} */
    pending: null
  },
  attestation: {
    ready: false,
    /** @type {Uint8Array | null} */
    seed: null,
    /** @type {Uint8Array | null} */
    publicKey: null,
    /** @type {Uint8Array | null} */
    keyHash: null,
    warned: false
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
    pending: /* @__PURE__ */ new Map(),
    /** reply group -> { parts: string[], total: number, at: number } */
    /** @type {Map<string, { parts: string[], total: number, at: number }>} */
    chunks: /* @__PURE__ */ new Map(),
    warned: false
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
    wrappedTabComplete: null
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
    executionMode: "auto",
    modeVerified: false,
    placingArea: false,
    /** @type {string} */
    lastError: ""
  },
  music: {
    playing: false,
    /** @type {any} */
    song: null,
    /** @type {any} */
    timer: null,
    dropped: 0,
    loopsLeft: 0
  },
  /** @type {string[]} */
  commandQueue: [],
  commandTimer: null,
  lastCommandAt: 0,
  lastCommandName: ""
});

// chipmunk.chipmunkmod/src/settings.js
var getStringSetting = (key, fallback) => {
  const value = state?.settings?.[key];
  if (value === void 0 || value === null || value === "") return fallback;
  return String(value);
};
var getBoolSetting = (key, fallback) => {
  const value = state?.settings?.[key];
  if (value === void 0 || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  return /^(true|on|yes|1|enabled)$/i.test(String(value));
};
var getNumberSetting = (key, fallback, min, max) => {
  const parsed = Number.parseFloat(getStringSetting(key, String(fallback)));
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
};
var getCommandPrefix = () => getStringSetting("commandPrefix", DEFAULT_COMMAND_PREFIX);
var getCommandInterval = () => getNumberSetting("commandInterval", 100, 0, 5e3);

// chipmunk.chipmunkmod/src/output.js
var hsvToHex = (hue, saturation, value) => {
  const s = saturation / 100;
  const v = value / 100;
  const c = v * s;
  const h = (hue % 360 + 360) % 360 / 60;
  const x = c * (1 - Math.abs(h % 2 - 1));
  const m = v - c;
  let rgb;
  if (h < 1) rgb = [c, x, 0];
  else if (h < 2) rgb = [x, c, 0];
  else if (h < 3) rgb = [0, c, x];
  else if (h < 4) rgb = [0, x, c];
  else if (h < 5) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, "0")).join("");
};
var getBot = () => {
  const bot = globalThis.bot;
  return bot && typeof bot === "object" ? bot : null;
};
var hasInfiniteMaterials = () => {
  const bot = getBot();
  const gameMode = bot?.game?.gameMode ?? bot?.player?.gamemode;
  return gameMode === "creative" || gameMode === 1;
};
var canUseGameMasterBlocks = () => {
  if (hasInfiniteMaterials()) return true;
  if (state.opKnown) return true;
  const bot = getBot();
  const opLevel = bot?.player?.opLevel ?? bot?.game?.opLevel;
  return typeof opLevel === "number" && opLevel >= 2;
};
var getBotVersionMajorMinor = () => {
  const version = String(getBot()?.version ?? "");
  const match = /^(\d+)\.(\d+)/.exec(version);
  if (!match) return [1, 21];
  return [Number(match[1]), Number(match[2])];
};
var printChat = (message) => {
  const payload = typeof message === "string" ? { text: message } : message;
  const bot = getBot();
  try {
    const [major, minor] = getBotVersionMajorMinor();
    const formattedMessage = JSON.stringify(payload);
    if (major > 1 || major === 1 && minor >= 19) {
      bot?._client?.emit("systemChat", { formattedMessage, position: 0, sender: "minecraft:chat" });
    } else {
      bot?._client?.emit("chat", { message: formattedMessage, position: 0, sender: "minecraft:chat" });
    }
  } catch (error) {
    console.log("[chipmunkmod]", typeof payload === "string" ? payload : JSON.stringify(payload));
  }
};
var printError = (message) => printChat({ text: message, color: "red" });
var sendPlainChat = (message) => {
  const bot = getBot();
  if (!bot || !state.originalChat) return;
  state.originalChat.call(bot, message);
};
var warnCommandTooLong = (length) => {
  if (state.tooLongWarned) return;
  state.tooLongWarned = true;
  printError(`A ${length}-character command was not sent: servers only accept 256 characters and answer longer ones by disconnecting you.`);
};
var sendCommand = (command) => {
  if (!command) return false;
  if (!commandFits(command)) {
    warnCommandTooLong(command.length + 1);
    return false;
  }
  state.commandQueue.push(command);
  if (state.commandQueue.length > 100) state.commandQueue.shift();
  drainCommandQueue();
  return true;
};
var drainCommandQueue = () => {
  if (state.finished || state.commandTimer) return;
  while (state.commandQueue.length) {
    const interval = getCommandInterval();
    const wait = Math.max(0, state.lastCommandAt + interval - Date.now());
    if (wait > 0) {
      state.commandTimer = setTimeout(() => {
        state.commandTimer = null;
        drainCommandQueue();
      }, wait);
      return;
    }
    const command = state.commandQueue.shift();
    if (!command) return;
    state.lastCommandAt = Date.now();
    state.lastCommandName = command.split(" ")[0];
    try {
      state.originalChat?.call(getBot(), `/${command}`);
    } catch (error) {
      console.warn("[chipmunkmod] failed to send command", command, error);
    }
  }
};

// chipmunk.chipmunkmod/src/vec.js
var Vec3 = class _Vec3 {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  clone() {
    return new _Vec3(this.x, this.y, this.z);
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  /** vec3's mutating helpers, used by prismarine/mineflayer code. */
  add(other) {
    this.x += other.x;
    this.y += other.y;
    this.z += other.z;
    return this;
  }
  subtract(other) {
    this.x -= other.x;
    this.y -= other.y;
    this.z -= other.z;
    return this;
  }
  multiply(other) {
    this.x *= other.x;
    this.y *= other.y;
    this.z *= other.z;
    return this;
  }
  divide(other) {
    this.x /= other.x;
    this.y /= other.y;
    this.z /= other.z;
    return this;
  }
  floor() {
    this.x = Math.floor(this.x);
    this.y = Math.floor(this.y);
    this.z = Math.floor(this.z);
    return this;
  }
  round() {
    this.x = Math.round(this.x);
    this.y = Math.round(this.y);
    this.z = Math.round(this.z);
    return this;
  }
  update(other) {
    this.x = other.x ?? this.x;
    this.y = other.y ?? this.y;
    this.z = other.z ?? this.z;
    return this;
  }
  /** @param {number} x @param {number} y @param {number} z */
  offset(x = 0, y = 0, z = 0) {
    return new _Vec3(this.x + x, this.y + y, this.z + z);
  }
  plus(other) {
    return new _Vec3(this.x + other.x, this.y + other.y, this.z + other.z);
  }
  minus(other) {
    return new _Vec3(this.x - other.x, this.y - other.y, this.z - other.z);
  }
  scaled(scalar) {
    return new _Vec3(this.x * scalar, this.y * scalar, this.z * scalar);
  }
  translate(x = 0, y = 0, z = 0) {
    this.x += x;
    this.y += y;
    this.z += z;
    return this;
  }
  floored() {
    return new _Vec3(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z));
  }
  abs() {
    return new _Vec3(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z));
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  distanceTo(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dz = this.z - other.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  equals(other) {
    return this.x === other.x && this.y === other.y && this.z === other.z;
  }
  dot(other) {
    return this.x * other.x + this.y * other.y + this.z * other.z;
  }
  toArray() {
    return [this.x, this.y, this.z];
  }
  toString() {
    return `(${this.x}, ${this.y}, ${this.z})`;
  }
};
var vec = (x = 0, y = 0, z = 0) => new Vec3(x, y, z);

// chipmunk.chipmunkmod/src/commandCore.js
var CORE_TICK_MS = 50;
var CORE_READY_MS = 75;
var CORE_COMMAND_LIMIT = 32767;
var CORE_QUERY_TIMEOUT_MS = 2e3;
var CORE_PLACE_SETTLE_MS = 50;
var CORE_VERIFY_MS = 800;
var coreGeneration = 0;
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var CORE_RELATIVE_AREA = { minX: 0, minY: 0, minZ: 0, maxX: 15, maxY: 0, maxZ: 15 };
var MODE_AUTO = 1;
var FLAG_TRACK_OUTPUT = 1;
var FLAG_AUTOMATIC = 4;
var CORE_BLOCK_NAMES = /* @__PURE__ */ new Set(["command_block", "chain_command_block", "repeating_command_block"]);
var boxLengthIsZero = (box) => box.minX === box.maxX && box.minY === box.maxY && box.minZ === box.maxZ;
var moveBox = (box, x, y, z) => ({
  minX: box.minX + x,
  minY: box.minY + y,
  minZ: box.minZ + z,
  maxX: box.maxX + x,
  maxY: box.maxY + y,
  maxZ: box.maxZ + z
});
var fillCommand = (box, blockName) => `fill ${box.minX} ${box.minY} ${box.minZ} ${box.maxX} ${box.maxY} ${box.maxZ} ${blockName}`;
var floorPos = (x, y, z) => vec(Math.floor(x), Math.floor(y), Math.floor(z));
var coreCanUse = () => hasInfiniteMaterials() && canUseGameMasterBlocks();
var coreIsKaboom = () => {
  const commands = state.serverCommands;
  if (!commands) return false;
  return ["extras:prefix", "extras:username", "minecraft:op"].some(
    (name) => commands.has(name) || commands.has(`/${name}`)
  );
};
var coreIsSingleBlock = () => Boolean(state.core?.isSingleBlock);
var coreStatus = () => ({
  available: coreCanUse(),
  kaboom: coreIsKaboom(),
  enabled: state.core.enabled,
  ready: state.core.ready,
  runFillCommand: state.core.runFillCommand,
  isSingleBlock: state.core.isSingleBlock,
  blocks: state.core.withPos ? (state.core.withPos.maxX - state.core.withPos.minX + 1) * (state.core.withPos.maxY - state.core.withPos.minY + 1) * (state.core.withPos.maxZ - state.core.withPos.minZ + 1) : 0,
  origin: state.core.origin,
  block: state.core.block,
  withPos: state.core.withPos,
  queued: state.core.queue.length,
  refillTries: state.core.refillTries,
  areaFilled: coreAreaHasBlocks(),
  lastError: state.core.lastError
});
var coreWriteCommandBlock = (position, command, mode, flags) => {
  const bot = getBot();
  if (!bot?._client?.write) throw new Error("this client cannot send command block packets");
  bot._client.write("update_command_block", {
    location: floorPos(position.x, position.y, position.z),
    command,
    mode,
    flags
  });
};
var coreSendCommand = (position, command, trackOutput) => {
  coreWriteCommandBlock(
    position,
    command,
    MODE_AUTO,
    (trackOutput ? FLAG_TRACK_OUTPUT : 0) | FLAG_AUTOMATIC
  );
  if (coreIsKaboom()) return;
  const delay = Math.max(150, CORE_TICK_MS + coreNextTickWaitTime());
  setTimeout(() => {
    if (state.finished) return;
    try {
      coreWriteCommandBlock(position, "", MODE_AUTO, trackOutput ? FLAG_TRACK_OUTPUT : 0);
    } catch {
    }
  }, delay);
};
var coreSetInventorySlot = async (slot, item) => {
  const bot = getBot();
  if (!bot?.creative?.setInventorySlot) return false;
  await bot.creative.setInventorySlot(slot, item);
  return true;
};
var coreBreakBlock = (position) => {
  const bot = getBot();
  if (!bot) return;
  const block = bot.blockAt(floorPos(position.x, position.y, position.z));
  if (block && typeof bot.dig === "function") {
    void Promise.resolve(bot.dig(block)).catch(() => {
    });
    return;
  }
  bot._client?.write?.("block_dig", {
    status: 0,
    location: floorPos(position.x, position.y, position.z),
    face: 1,
    sequence: 0
  });
};
var coreReloadFromConfig = () => {
  state.core.noPos = { ...CORE_RELATIVE_AREA };
  state.core.isSingleBlock = boxLengthIsZero(state.core.noPos);
};
var coreInit = () => {
  const bot = getBot();
  if (state.core.timer) coreCleanup();
  if (!bot) return;
  coreReloadFromConfig();
  state.core.running = true;
  state.core.timer = setInterval(coreTick, CORE_TICK_MS);
  if (!bot.entity?.position) return;
  coreMove(bot.entity.position);
};
var coreTick = () => {
  const bot = getBot();
  if (!bot?._client || state.finished) {
    coreCleanup();
    return;
  }
  coreReloadFromConfig();
  coreTimeUpdate();
};
var coreTimeUpdate = () => {
  if (state.core.alreadyFilled) {
    state.core.alreadyFilled = false;
    return;
  }
  coreCheck();
  if (!state.core.shouldRefill) {
    state.core.refillTries = 0;
    if (!state.core.queue.length) return;
    const commands = state.core.queue.splice(0, state.core.queue.length);
    for (const command of commands) coreExecute(command);
    return;
  }
  void coreRefill();
  state.core.shouldRefill = false;
};
var coreCheck = () => {
  if (state.core.isSingleBlock) return;
  const bot = getBot();
  if (!bot || typeof bot.blockAt !== "function" || !state.core.withPos || !state.core.ready) return;
  const player = bot.entity;
  if (!player) return;
  const dimension = coreDimensionId();
  if (state.core.oldDimension !== null && state.core.oldDimension !== dimension) {
    coreMove(player.position);
  }
  state.core.oldDimension = dimension;
  const box = state.core.withPos;
  try {
    for (let x = box.minX; x <= box.maxX; x++) {
      for (let y = box.minY; y <= box.maxY; y++) {
        for (let z = box.minZ; z <= box.maxZ; z++) {
          const block = bot.blockAt(vec(x, y, z));
          if (block && CORE_BLOCK_NAMES.has(block.name)) continue;
          state.core.shouldRefill = true;
          return;
        }
      }
    }
  } catch (error) {
    console.warn("[chipmunkmod] error while checking if the core needs refilling", error);
  }
};
var coreDimensionId = () => {
  const bot = getBot();
  return String(bot?.game?.dimension ?? bot?.dimension ?? "minecraft:overworld");
};
var coreDimensionBounds = () => {
  const bot = getBot();
  const minY = Number.isFinite(bot?.game?.minY) ? Number(bot.game.minY) : -64;
  const height = Number.isFinite(bot?.game?.height) ? Number(bot.game.height) : 384;
  return { minY, maxY: minY + height - 1 };
};
var coreMove = (position) => {
  const bot = getBot();
  if (!bot || !state.core.noPos) return;
  if (state.core.withPos && !state.core.isSingleBlock) {
    state.core.queue.push(fillCommand(state.core.withPos, "air"));
  }
  const { minY: dimMinY, maxY: dimMaxY } = coreDimensionBounds();
  const noPos = state.core.noPos;
  let yOffset = 0;
  if (noPos.minY < dimMinY) yOffset = dimMinY - noPos.minY;
  else if (noPos.maxY > dimMaxY) yOffset = dimMaxY - noPos.maxY;
  const origin = {
    x: Math.floor(position.x / 16) * 16,
    y: noPos.minY + yOffset,
    z: Math.floor(position.z / 16) * 16
  };
  state.core.origin = origin;
  state.core.withPos = moveBox(noPos, origin.x, yOffset, origin.z);
  state.core.block = {
    x: state.core.withPos.minX,
    y: state.core.withPos.minY,
    z: state.core.withPos.minZ
  };
  void coreRefill();
  setTimeout(() => {
    if (state.finished) return;
    state.core.ready = true;
  }, CORE_READY_MS);
  const generation = coreGeneration;
  setTimeout(() => {
    if (state.finished || generation !== coreGeneration) return;
    void coreVerifyArea(generation);
  }, CORE_VERIFY_MS);
};
var coreVerifyArea = async (generation = coreGeneration) => {
  if (state.core.placingArea) return;
  state.core.placingArea = true;
  try {
    await sleep(CORE_VERIFY_MS);
    if (!state.core.running || generation !== coreGeneration || !state.core.withPos) return;
    if (coreAreaHasBlocks()) return;
    if (!coreFillThroughChat()) {
      state.core.lastError = "the fill command does not fit in a chat message";
      return;
    }
    await sleep(CORE_VERIFY_MS);
    if (generation !== coreGeneration) return;
    if (!coreAreaHasBlocks()) {
      state.core.lastError = "the area is still empty: /fill needs op and creative";
    }
  } finally {
    state.core.placingArea = false;
  }
};
var coreAreaHasBlocks = () => {
  const bot = getBot();
  const box = state.core.withPos;
  if (!bot || typeof bot.blockAt !== "function" || !box) return false;
  const positions = [
    vec(box.minX, box.minY, box.minZ),
    vec(box.maxX, box.maxY, box.maxZ),
    vec(box.minX + Math.floor((box.maxX - box.minX) / 2), box.minY, box.minZ)
  ];
  return positions.some((position) => CORE_BLOCK_NAMES.has(bot.blockAt(position)?.name));
};
var coreFillThroughChat = () => {
  const box = state.core.withPos;
  if (!box) return false;
  if (Date.now() < state.core.chatFillCooldown) return false;
  if (!sendCommand(fillCommand(box, "command_block"))) return false;
  state.core.chatFillCooldown = Date.now() + 2e3;
  return true;
};
var coreResetIfNeeded = () => {
  const bot = getBot();
  if (!bot?.entity || !state.core.running) return;
  if (!state.core.origin) {
    coreMove(bot.entity.position);
    return;
  }
  const originChunk = {
    x: Math.floor(state.core.origin.x / 16),
    z: Math.floor(state.core.origin.z / 16)
  };
  const playerChunk = {
    x: Math.floor(bot.entity.position.x / 16),
    z: Math.floor(bot.entity.position.z / 16)
  };
  const dx = playerChunk.x - originChunk.x;
  const dz = playerChunk.z - originChunk.z;
  const distance = Math.trunc(Math.sqrt(Math.abs(dx * dx + dz * dz)));
  const simulationDistance = Number(bot.game?.serverSimulationDistance ?? 10);
  if (distance >= simulationDistance) {
    state.core.alreadyFilled = true;
    coreMove(bot.entity.position);
  }
};
var coreRefill = async () => {
  const bot = getBot();
  if (!state.core.runFillCommand || state.core.isSingleBlock) return;
  if (!state.core.withPos) return;
  if (!hasInfiniteMaterials() || !canUseGameMasterBlocks()) return;
  if (!bot?._client || !bot.entity) return;
  if (Date.now() < state.core.refillCooldown) return;
  const command = fillCommand(state.core.withPos, "command_block");
  if (state.core.refillTries > 5) {
    coreFillThroughChat();
    state.core.refillTries = 0;
    return;
  }
  if (state.core.placing) return;
  state.core.refillTries++;
  const placed = await coreRunPlaceBlock(command, false, true);
  if (!placed) state.core.refillCooldown = Date.now() + 1e3;
};
var coreIncrementCurrentBlock = () => {
  if (!state.core.withPos || !state.core.block) return;
  const box = state.core.withPos;
  let { x, y, z } = state.core.block;
  x++;
  if (x > box.maxX) {
    x = box.minX;
    z++;
    if (z > box.maxZ) {
      z = box.minZ;
      y++;
      if (y > box.maxY) y = box.minY;
    }
  }
  state.core.block = { x, y, z };
};
var coreRun = (command) => {
  const text = String(command ?? "").replace(/^\//, "");
  if (!text || text.length > CORE_COMMAND_LIMIT) return false;
  if (!state.core.enabled) return false;
  if (!coreCanUse()) return false;
  if (state.core.isSingleBlock) {
    void coreRunPlaceBlock(text, false, true);
    return true;
  }
  if (!state.core.block) return false;
  return coreExecute(text);
};
var coreExecute = (command) => {
  if (!state.core.block) return false;
  try {
    coreSendCommand(state.core.block, String(command).replace(/^\//, ""), false);
  } catch (error) {
    printError(error instanceof Error ? error.message : String(error));
    return false;
  }
  coreIncrementCurrentBlock();
  return true;
};
var nextTransactionId = 1;
var coreNextTickWaitTime = () => {
  const bot = getBot();
  const ping = Number(bot?.player?.ping ?? bot?.entity?.ping ?? 50);
  if (!Number.isFinite(ping) || ping < 0) return 0;
  return Math.min(Math.round(ping), 5e3);
};
var coreRunTracked = async (command) => {
  const bot = getBot();
  const text = String(command ?? "").replace(/^\//, "");
  if (!bot?._client || !text) return null;
  let position = state.core.block;
  if (state.core.isSingleBlock) {
    position = await coreRunPlaceBlock(text, false, false);
  } else {
    if (!position) return null;
    coreSendCommand(position, text, true);
    coreIncrementCurrentBlock();
  }
  if (!position) return null;
  return new Promise((resolve) => {
    const transactionId = nextTransactionId++;
    const client = bot._client;
    if (!client) return resolve(null);
    const finish = (value) => {
      clearTimeout(timeout);
      client.removeListener?.("nbt_query_response", handler);
      client.removeListener?.("query_nbt", handler);
      resolve(value);
    };
    const handler = (packet) => {
      if (!packet) return;
      if (packet.transactionId !== void 0 && packet.transactionId !== transactionId) return;
      finish(packet.nbt ?? packet.tag ?? null);
    };
    const timeout = setTimeout(() => finish(null), CORE_QUERY_TIMEOUT_MS);
    client.on?.("nbt_query_response", handler);
    client.on?.("query_nbt", handler);
    setTimeout(() => {
      try {
        client.write("query_block_nbt", {
          location: floorPos(position.x, position.y, position.z),
          transactionId
        });
      } catch {
        finish(null);
      }
    }, CORE_TICK_MS + coreNextTickWaitTime());
  });
};
var coreFindBlockLocation = () => {
  const bot = getBot();
  const player = bot?.entity;
  if (!bot || !player?.position) return null;
  const feet = floorPos(player.position.x, player.position.y, player.position.z);
  const insidePlayer = (position) => {
    const height = Number(player.height ?? 1.8);
    const width = 0.6;
    return position.x + 1 > player.position.x - width && position.x < player.position.x + width && position.y + 1 > player.position.y - 0.1 && position.y < player.position.y + height && position.z + 1 > player.position.z - width && position.z < player.position.z + width;
  };
  for (let x = feet.x - 2; x <= feet.x + 2; x++) {
    for (let y = feet.y - 2; y <= feet.y + 2; y++) {
      for (let z = feet.z - 2; z <= feet.z + 2; z++) {
        const position = vec(x, y, z);
        if (insidePlayer(position)) continue;
        const dx = x + 0.5 - player.position.x;
        const dy = y + 0.5 - (player.position.y + Number(player.eyeHeight ?? 1.62));
        const dz = z + 0.5 - player.position.z;
        if (dx * dx + dy * dy + dz * dz > 45) continue;
        const block = bot.blockAt(position);
        if (!block) continue;
        if (CORE_BLOCK_NAMES.has(block.name)) continue;
        if (block.name.includes("falling") || block.name === "sand" || block.name === "gravel") continue;
        if (block.boundingBox !== "empty") continue;
        const below = bot.blockAt(vec(x, y - 1, z));
        if (!below || below.boundingBox === "empty") continue;
        return { position, reference: vec(x, y - 1, z) };
      }
    }
  }
  return null;
};
var coreRestoreBlockCommand = (position, block) => {
  let name = block.name.includes(":") ? block.name : `minecraft:${block.name}`;
  const properties = typeof block.getProperties === "function" ? block.getProperties() : block._properties;
  if (properties && typeof properties === "object") {
    const entries = Object.entries(properties);
    if (entries.length) name += `[${entries.map(([key, value]) => `${key}=${value}`).join(",")}]`;
  }
  return `setblock ${position.x} ${position.y} ${position.z} ${name}`;
};
var coreFreeHotbarSlot = () => {
  const bot = getBot();
  const slots = bot?.inventory?.slots ?? [];
  const hotbarStart = bot?.inventory?.hotbarStart ?? 36;
  for (let index = 0; index < 9; index++) {
    if (!slots[hotbarStart + index]) return index;
  }
  return -1;
};
var coreRunPlaceBlock = async (command, fallbackToChat, replaceOldBlock) => {
  const bot = getBot();
  if (!bot?._client?.write || !bot.entity) return null;
  if (!hasInfiniteMaterials()) return null;
  const spot = coreFindBlockLocation();
  if (!spot) {
    if (fallbackToChat) sendCommand(command);
    return null;
  }
  const hotbarSlot = coreFreeHotbarSlot();
  if (hotbarSlot === -1) {
    if (fallbackToChat) sendCommand(command);
    return null;
  }
  const bot_ = bot;
  const windowSlot = (bot_.inventory?.hotbarStart ?? 36) + hotbarSlot;
  const type = bot_.registry?.itemsByName?.command_block?.id ?? bot_.registry?.itemsByName?.command_block;
  if (!type) {
    if (fallbackToChat) sendCommand(command);
    return null;
  }
  const oldSelectedSlot = bot_.quickBarSlot ?? 0;
  const oldStack = bot_.inventory?.slots?.[windowSlot] ?? null;
  const ItemClass = bot_.inventory?.slots?.find((item2) => item2)?.constructor;
  const item = ItemClass ? new ItemClass(type, 1) : { type, count: 1 };
  const oldBlock = bot_.blockAt(spot.position) ?? null;
  state.core.placing = true;
  try {
    await coreSetInventorySlot(windowSlot, item);
    if (oldSelectedSlot !== hotbarSlot) await bot_.setQuickBarSlot?.(hotbarSlot);
    const reference = bot_.blockAt(spot.reference);
    const face = vec(0, 1, 0);
    if (reference && typeof bot_.placeBlock === "function") {
      await bot_.placeBlock(reference, face);
    } else {
      throw new Error("no block to place against");
    }
    await new Promise((resolve) => setTimeout(resolve, CORE_PLACE_SETTLE_MS));
    if (!CORE_BLOCK_NAMES.has(bot_.blockAt(spot.position)?.name)) {
      throw new Error("the server did not place the command block");
    }
    coreWriteCommandBlock(spot.position, command, MODE_AUTO, FLAG_AUTOMATIC);
  } catch (error) {
    console.warn("[chipmunkmod] core placement failed, falling back to chat", error);
    if (fallbackToChat) sendCommand(command);
    return null;
  } finally {
    state.core.placing = false;
    try {
      if (oldSelectedSlot !== hotbarSlot) await bot_.setQuickBarSlot?.(oldSelectedSlot);
      await coreSetInventorySlot(windowSlot, oldStack);
    } catch {
    }
  }
  if (!replaceOldBlock) return spot.position;
  if (state.core.isSingleBlock) {
    setTimeout(() => {
      if (!state.finished) coreBreakBlock(spot.position);
    }, CORE_TICK_MS + coreNextTickWaitTime());
  } else if (oldBlock) {
    state.core.queue.push(coreRestoreBlockCommand(spot.position, oldBlock));
  }
  return spot.position;
};
var coreCleanup = () => {
  coreGeneration++;
  if (state.core.timer) clearInterval(state.core.timer);
  state.core.timer = null;
  state.core.running = false;
  state.core.withPos = null;
  state.core.block = null;
  state.core.origin = null;
  state.core.ready = false;
  state.core.placing = false;
  state.core.shouldRefill = false;
  state.core.alreadyFilled = false;
  state.core.refillTries = 0;
  state.core.queue = [];
};
var coreStop = () => {
  const commands = state.core.queue.splice(0, state.core.queue.length);
  for (const command of commands) coreExecute(command);
  coreCleanup();
};
var corePlaceArea = async () => {
  await coreRefill();
  return coreStatus();
};
var coreClear = () => {
  if (state.core.withPos && state.core.ready) {
    const command = fillCommand(state.core.withPos, "air");
    if (!coreRun(command)) sendCommand(command);
  }
  coreCleanup();
};
var coreLastOutputText = (tag) => {
  if (tag === null || tag === void 0) return null;
  const output = tag.LastOutput ?? tag.lastOutput;
  if (output === void 0) return JSON.stringify(tag);
  if (typeof output === "string") {
    try {
      const component = JSON.parse(output);
      return componentText(component);
    } catch {
      return output;
    }
  }
  return componentText(output);
};
var componentText = (component) => {
  if (component === null || component === void 0) return "";
  if (typeof component === "string") return component;
  let text = "";
  if (typeof component.text === "string") text += component.text;
  if (typeof component.translate === "string") text += component.translate;
  if (Array.isArray(component.extra)) text += component.extra.map(componentText).join("");
  if (Array.isArray(component.with)) text += ` ${component.with.map(componentText).join(" ")}`;
  return text;
};
var corePrintLastOutput = (tag) => {
  const text = coreLastOutputText(tag);
  if (text === null) return;
  printChat({ text, color: "green" });
};

// chipmunk.chipmunkmod/src/timers.js
var addTimer = (timer, track = true) => {
  if (track) state.timers.add(timer);
  return timer;
};
var clearTimers = () => {
  for (const timer of state.timers) clearInterval(timer);
  state.timers.clear();
  if (state.commandTimer) clearTimeout(state.commandTimer);
  state.commandTimer = null;
};

// chipmunk.chipmunkmod/src/rainbowName.js
var RANDOM_STYLE_CODES = "0123456789abcdefklmnorx".split("");
var TEAM_ALLOWED_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-.+".split("");
var randomString = (charset, length) => {
  let result = "";
  for (let i = 0; i < length; i++) result += charset[Math.floor(Math.random() * charset.length)];
  return result;
};
var emptyUsername = () => {
  let result = "";
  for (let i = 0; i < 16; i += 2) {
    result += `&${RANDOM_STYLE_CODES[Math.floor(Math.random() * RANDOM_STYLE_CODES.length)]}`;
  }
  return result;
};
var getPlayerUuid = () => {
  const bot = getBot();
  return bot?.player?.uuid ?? bot?.entity?.uuid ?? "";
};
var uuidSelector = (uuid) => {
  const hex = String(uuid).replace(/-/g, "");
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) return "@s";
  const ints = [];
  for (let i = 0; i < 32; i += 8) {
    const value = Number.parseInt(hex.slice(i, i + 8), 16);
    ints.push(value > 2147483647 ? value - 4294967296 : value);
  }
  return `@p[nbt={UUID:[I;${ints.join(",")}]}]`;
};
var runRainbowCommand = (command) => {
  if (coreRun(command)) return;
  sendCommand(command.startsWith("minecraft:") ? command.slice("minecraft:".length) : command);
};
var startRainbowName = () => {
  const bot = getBot();
  if (!bot) return;
  if (state.rainbow.enabled) stopRainbowName();
  state.rainbow.displayName ??= bot.username;
  state.rainbow.team = randomString(TEAM_ALLOWED_CHARS, 16);
  state.rainbow.startHue = 0;
  const uuid = getPlayerUuid();
  const selfSelector = uuid ? uuidSelector(uuid) : "@s";
  runRainbowCommand(`extras:username ${emptyUsername()}`);
  runRainbowCommand(`minecraft:team add ${state.rainbow.team}`);
  runRainbowCommand(`minecraft:team join ${state.rainbow.team} ${selfSelector}`);
  state.rainbow.enabled = true;
  addTimer(setInterval(rainbowTick, 50));
};
var stopRainbowName = () => {
  const bot = getBot();
  state.rainbow.enabled = false;
  if (!bot || !state.rainbow.team) {
    state.rainbow.team = null;
    return;
  }
  const uuid = getPlayerUuid();
  if (uuid) runRainbowCommand(`essentials:nick ${uuid} off`);
  runRainbowCommand(`minecraft:team remove ${state.rainbow.team}`);
  runRainbowCommand(`extras:username ${bot.username}`);
  state.rainbow.team = null;
};
var rainbowTick = () => {
  const bot = getBot();
  if (state.finished) return;
  if (!bot || !bot.entity) {
    state.rainbow.enabled = false;
    return;
  }
  if (!state.rainbow.enabled || !state.rainbow.team) return;
  const displayName = state.rainbow.displayName ?? bot.username ?? "";
  const increment = Math.trunc(360 / Math.max(displayName.length, 20));
  let hue = state.rainbow.startHue;
  const component = [];
  let essentialsNick = "";
  for (const character of displayName) {
    const color = hsvToHex(hue, 100, 100);
    component.push({ text: character, color: `#${color}` });
    essentialsNick += `&#${color}${character === " " ? "_" : character}`;
    hue = (hue + increment) % 360;
  }
  const uuid = getPlayerUuid();
  runRainbowCommand(`minecraft:team modify ${state.rainbow.team} prefix ${JSON.stringify(component)}`);
  if (uuid) runRainbowCommand(`essentials:nick ${uuid} ${essentialsNick}`);
  state.rainbow.startHue = (state.rainbow.startHue + increment) % 360;
};

// chipmunk.chipmunkmod/src/serverCommands.js
var hasServerCommand = (name) => {
  if (!state.serverCommands) return true;
  return state.serverCommands.has(name) || state.serverCommands.has(`minecraft:${name}`);
};
var handleDeclareCommands = (packet) => {
  try {
    const nodes = packet?.nodes;
    if (!Array.isArray(nodes)) return;
    const root = nodes[packet.rootIndex ?? 0];
    const children = root?.children ?? [];
    const names = /* @__PURE__ */ new Set();
    for (const index of children) {
      const name = nodes[index]?.name;
      if (typeof name === "string" && name) names.add(name);
    }
    state.serverCommands = names;
  } catch (error) {
    console.warn("[chipmunkmod] could not read the server command tree", error);
  }
};

// chipmunk.chipmunkmod/src/selfCare.js
var selfCareTick = () => {
  const bot = getBot();
  if (!bot || !bot.entity || state.finished) return;
  const skin = getStringSetting("autoSkinUsername", "off");
  const prefix = getStringSetting("autoPrefix", "off");
  const uuid = bot.player?.uuid ?? bot.entity.uuid ?? "";
  if (!state.opKnown && getBoolSetting("selfCareOp", true) && hasServerCommand("op")) {
    sendCommand("op @s[type=player]");
  } else if (bot.game?.gameMode !== state.selfCare.targetGameMode && getBoolSetting("selfCareGameMode", true)) {
    sendCommand(`gamemode ${state.selfCare.targetGameMode}`);
  } else if (!state.selfCare.isCommandSpyEnabled && getBoolSetting("selfCareCspy", true) && hasServerCommand("c")) {
    if (coreIsSingleBlock() || !coreStatus().ready || !state.core.runFillCommand || !canUseGameMasterBlocks()) {
      sendCommand("c on");
    } else {
      coreRun(`c ${uuid} on`);
    }
  } else if (!state.selfCare.hasSkin && hasServerCommand("skin") && skin && skin.toLowerCase() !== "off") {
    sendCommand(`skin ${skin}`);
  } else if (!state.selfCare.hasPrefix && hasServerCommand("prefix") && prefix && prefix.toLowerCase() !== "off") {
    sendCommand(`prefix ${prefix}`);
  }
};
var selfCareCleanup = () => {
  state.selfCare.hasSkin = false;
  state.selfCare.hasPrefix = false;
  state.selfCare.isCommandSpyEnabled = false;
  state.selfCare.failures = {};
};

// chipmunk.chipmunkmod/src/storage.js
var storageGet = (key) => {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch (error) {
    return null;
  }
};
var storageSet = (key, value) => {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch (error) {
    console.warn("[chipmunkmod] could not save to localStorage", error);
  }
};
var bytesToBase64 = (bytes) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary);
};
var base64ToBytes = (text) => {
  const binary = globalThis.atob(String(text).replace(/[^A-Za-z0-9+/=]/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};
var concatBytes = (...arrays) => {
  const length = arrays.reduce((total, array) => total + array.length, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const array of arrays) {
    result.set(array, offset);
    offset += array.length;
  }
  return result;
};
var bigIntToBytesBE = (value, length) => {
  const bytes = new Uint8Array(length);
  let remaining = value;
  for (let i = length - 1; i >= 0; i--) {
    bytes[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }
  return bytes;
};
var bigIntToBytesLE = (value, length) => {
  const bytes = new Uint8Array(length);
  let remaining = value;
  for (let i = 0; i < length; i++) {
    bytes[i] = Number(remaining & 0xffn);
    remaining >>= 8n;
  }
  return bytes;
};
var bytesToBigIntLE = (bytes) => {
  let value = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) value = value << 8n | BigInt(bytes[i]);
  return value;
};

// chipmunk.chipmunkmod/src/botValidation.js
var stripColorCodes = (text) => text.replace(/&[0-9a-fklmnorx]/gi, "");
var encoder = new TextEncoder();
var sha256 = async (text) => {
  const subtle2 = globalThis.crypto?.subtle;
  if (!subtle2) throw new Error("SHA-256 is unavailable in this browser context");
  const digest = await subtle2.digest("SHA-256", encoder.encode(text));
  return new Uint8Array(digest);
};
var md5 = (bytes) => {
  const shifts = [
    7,
    12,
    17,
    22,
    7,
    12,
    17,
    22,
    7,
    12,
    17,
    22,
    7,
    12,
    17,
    22,
    5,
    9,
    14,
    20,
    5,
    9,
    14,
    20,
    5,
    9,
    14,
    20,
    5,
    9,
    14,
    20,
    4,
    11,
    16,
    23,
    4,
    11,
    16,
    23,
    4,
    11,
    16,
    23,
    4,
    11,
    16,
    23,
    6,
    10,
    15,
    21,
    6,
    10,
    15,
    21,
    6,
    10,
    15,
    21,
    6,
    10,
    15,
    21
  ];
  const constants = new Uint32Array(64);
  for (let i = 0; i < 64; i++) constants[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32);
  const totalLength = ((bytes.length + 8 >> 6) + 1) * 64;
  const buffer = new Uint8Array(totalLength);
  buffer.set(bytes);
  buffer[bytes.length] = 128;
  const view = new DataView(buffer.buffer);
  const bitLength = bytes.length * 8;
  view.setUint32(totalLength - 8, bitLength >>> 0, true);
  view.setUint32(totalLength - 4, Math.floor(bitLength / 2 ** 32), true);
  let a0 = 1732584193;
  let b0 = 4023233417;
  let c0 = 2562383102;
  let d0 = 271733878;
  for (let offset = 0; offset < totalLength; offset += 64) {
    const words = new Uint32Array(16);
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, true);
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let i = 0; i < 64; i++) {
      let f;
      let g;
      if (i < 16) {
        f = b & c | ~b & d;
        g = i;
      } else if (i < 32) {
        f = d & b | ~d & c;
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = 7 * i % 16;
      }
      f = f + a + constants[i] + words[g] >>> 0;
      a = d;
      d = c;
      c = b;
      b = b + (f << shifts[i] | f >>> 32 - shifts[i]) >>> 0;
    }
    a0 = a0 + a >>> 0;
    b0 = b0 + b >>> 0;
    c0 = c0 + c >>> 0;
    d0 = d0 + d >>> 0;
  }
  const digest = new Uint8Array(16);
  const digestView = new DataView(digest.buffer);
  digestView.setUint32(0, a0, true);
  digestView.setUint32(4, b0, true);
  digestView.setUint32(8, c0, true);
  digestView.setUint32(12, d0, true);
  return digest;
};
var md5Bytes = (text) => md5(encoder.encode(text));
var firstFourBytesToBase36 = (digest) => {
  let value = 0n;
  for (let i = 0; i < 4; i++) value = value << 8n | BigInt(digest[i] ?? 0);
  return value.toString(36);
};
var toHex = (digest) => Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
var BOT_SCHEMES = {
  async hbot(command) {
    const key = getStringSetting("hbotKey", "");
    requireKey(key, "hbot");
    const time = String(Math.floor(Date.now() / 1e4));
    const input = `#${stripColorCodes(command)};${getPlayerUuid()};${time};${key}`;
    const digest = await sha256(input);
    sendPlainChat(`#${command} ${firstFourBytesToBase36(digest)}`);
  },
  async sbot(command) {
    const key = getStringSetting("sbotKey", "");
    requireKey(key, "sbot");
    const time = String(Math.floor(Date.now() / 2e4));
    const username = getBot()?.username ?? "";
    const input = `:${stripColorCodes(command)};${username};${time};${key}`;
    const digest = md5Bytes(input);
    sendPlainChat(`:${command} ${firstFourBytesToBase36(digest)}`);
  },
  async chomens(command) {
    const key = getStringSetting("chomensKey", "");
    requireKey(key, "chomens");
    const arguments_ = command.split(" ");
    const joinedInput = command.trim().split(/\s+/).join(" ");
    const digest = await sha256(`${getPlayerUuid()}${joinedInput}${String(Math.floor(Date.now() / 5e3))}${key}`);
    let hash = toHex(digest).slice(0, 16);
    const sectionSign = getBoolSetting("customChatEnabled", true) && canUseGameMasterBlocks();
    if (sectionSign) hash = hash.split("").map((letter) => `\xA7${letter}`).join("");
    const rest = arguments_.slice(1).join(" ");
    sendPlainChat(`*${arguments_[0]} ${hash}${sectionSign ? "\xA7r" : ""} ${rest}`);
  },
  async nitori(command) {
    const key = getStringSetting("nitoriKey", "");
    requireKey(key, "nitori");
    const arguments_ = command.split(" ");
    const time = Math.floor(Date.now() / 2e3);
    const digest = await sha256(`${time}${key}`);
    const rest = arguments_.slice(1).join(" ");
    sendPlainChat(`~${arguments_[0]} ${toHex(digest).slice(0, 16)} ${rest}`);
  },
  async qilk(command) {
    const key = getStringSetting("qilkKey", "");
    requireKey(key, "qilk");
    const arguments_ = command.split(" ");
    const time = Math.floor(Date.now() / 2e3);
    const input = `uwu:${key}:${getPlayerUuid()}:${arguments_[0]}:${time}`;
    const digest = await sha256(input);
    const rest = arguments_.slice(1).join(" ");
    sendPlainChat(`>${arguments_[0]} ${toHex(digest)} ${rest}`);
  },
  async nbot(command) {
    const key = getStringSetting("nbotKey", "");
    requireKey(key, "nbot");
    const arguments_ = command.split(" ");
    const time = Math.floor(Date.now() / 250);
    const digest = await sha256(`ThisCodeIsRaw;${getPlayerUuid()};${time};${key}`);
    const prefixed = new Uint8Array(digest.length + 1);
    prefixed.set(digest, 1);
    const base36 = BigInt(`0x${toHex(prefixed)}`).toString(36);
    const hash = base36.length > 16 ? base36.slice(0, 16) : base36;
    const rest = arguments_.slice(1).join(" ");
    sendPlainChat(`?${arguments_[0]} ${hash} ${rest}`);
  },
  async kittycorp(command) {
    const key = getStringSetting("kittycorpKey", "");
    requireKey(key, "kittycorp");
    const time = String(Math.floor(Date.now() / 1e4));
    const input = `^${stripColorCodes(command)};${time};${key}`;
    const digest = await sha256(input);
    sendPlainChat(`^${command} ${firstFourBytesToBase36(digest)}`);
  }
};
var requireKey = (key, scheme) => {
  if (!key) throw new Error(`Set the "${scheme}Key" mod setting before using .validate ${scheme}`);
};
var parseAttestationKey = (value) => {
  const cleaned = String(value).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  let bytes;
  try {
    bytes = base64ToBytes(cleaned);
  } catch (error) {
    throw new Error("The key is not valid base64");
  }
  if (bytes.length === 32) return bytes;
  if (bytes.length === 48 && bytes[0] === 48 && bytes[1] === 46) return bytes.slice(-32);
  throw new Error("Expected a 32-byte seed or an Ed25519 PKCS#8 private key");
};

// chipmunk.chipmunkmod/src/crypto/ed25519.js
var ED_P = 2n ** 255n - 19n;
var ED_N = 2n ** 252n + 27742317777372353535851937790883648493n;
var ED_D = 37095705934669439343138083508754565189542113879843219016388785533085940283555n;
var ED_GX = 15112221349535400772501151409588531511454012693041857206046113283949847762202n;
var ED_GY = 46316835694926478169428394003475163141307993866256225615783033603165251855960n;
var ED_G = [ED_GX, ED_GY, 1n, ED_GX * ED_GY % ED_P];
var edMod = (value) => {
  const result = value % ED_P;
  return result >= 0n ? result : result + ED_P;
};
var edPow = (base, exponent) => {
  let result = 1n;
  let b = edMod(base);
  let e = exponent;
  while (e > 0n) {
    if (e & 1n) result = result * b % ED_P;
    b = b * b % ED_P;
    e >>= 1n;
  }
  return result;
};
var edInv = (value) => edPow(value, ED_P - 2n);
var edAdd = (left, right) => {
  const [x1, y1, z1, t1] = left;
  const [x2, y2, z2, t2] = right;
  const a = edMod((y1 - x1) * (y2 - x2));
  const b = edMod((y1 + x1) * (y2 + x2));
  const c = edMod(t1 * 2n * ED_D * t2);
  const d = edMod(z1 * 2n * z2);
  const e = b - a;
  const f = d - c;
  const g = d + c;
  const h = b + a;
  return [edMod(e * f), edMod(g * h), edMod(f * g), edMod(e * h)];
};
var edMul = (point, scalar) => {
  let result = [0n, 1n, 1n, 0n];
  let addend = point;
  let remaining = scalar;
  while (remaining > 0n) {
    if (remaining & 1n) result = edAdd(result, addend);
    addend = edAdd(addend, addend);
    remaining >>= 1n;
  }
  return result;
};
var edEncodePoint = (point) => {
  const [x, y, z] = point;
  const inverse = edInv(z);
  const px = edMod(x * inverse);
  const py = edMod(y * inverse);
  const bytes = bigIntToBytesLE(py, 32);
  if (px & 1n) bytes[31] |= 128;
  return bytes;
};
var sha512 = async (bytes) => new Uint8Array(await globalThis.crypto.subtle.digest("SHA-512", bytes));
var ed25519PublicKey = async (seed) => {
  const hash = await sha512(seed);
  const scalarBytes = hash.slice(0, 32);
  scalarBytes[0] &= 248;
  scalarBytes[31] &= 127;
  scalarBytes[31] |= 64;
  return edEncodePoint(edMul(ED_G, bytesToBigIntLE(scalarBytes)));
};
var ED_SQRT_M1 = 19681161376707505956807079304988542015446066515923890162744021073123829784752n;
var edDecodePoint = (bytes) => {
  if (!(bytes instanceof Uint8Array) || bytes.length !== 32) return null;
  const sign = (bytes[31] & 128) !== 0;
  const y = bytesToBigIntLE(bytes) & (1n << 255n) - 1n;
  if (y >= ED_P) return null;
  const y2 = y * y % ED_P;
  const numerator = edMod(y2 - 1n);
  const denominator = edMod(ED_D * y2 % ED_P + 1n);
  if (denominator === 0n) return null;
  const v3 = edPow(denominator, 3n);
  const v7 = edPow(denominator, 7n);
  let x = edMod(edMod(numerator * v3) * edPow(edMod(numerator * v7), (ED_P - 5n) / 8n));
  if (edMod(denominator * x % ED_P * x) !== numerator) x = edMod(x * ED_SQRT_M1);
  if (edMod(denominator * x % ED_P * x) !== numerator) return null;
  if (x === 0n && sign) return null;
  if ((x & 1n) !== (sign ? 1n : 0n)) x = edMod(-x);
  return [x, y, 1n, x * y % ED_P];
};
var edBytesEqual = (left, right) => {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index++) if (left[index] !== right[index]) return false;
  return true;
};
var ed25519Verify = async (publicKey, message, signature) => {
  if (!(publicKey instanceof Uint8Array) || publicKey.length !== 32) return false;
  if (!(signature instanceof Uint8Array) || signature.length !== 64) return false;
  const s = bytesToBigIntLE(signature.slice(32));
  if (s >= ED_N) return false;
  const encodedR = signature.slice(0, 32);
  const pointA = edDecodePoint(publicKey);
  const pointR = edDecodePoint(encodedR);
  if (!pointA || !pointR) return false;
  const k = bytesToBigIntLE(await sha512(concatBytes(encodedR, publicKey, message))) % ED_N;
  const left = edEncodePoint(edMul(ED_G, s));
  const right = edEncodePoint(edAdd(pointR, edMul(pointA, k)));
  return edBytesEqual(left, right);
};
var ed25519Sign = async (seed, message) => {
  const hash = await sha512(seed);
  const scalarBytes = hash.slice(0, 32);
  scalarBytes[0] &= 248;
  scalarBytes[31] &= 127;
  scalarBytes[31] |= 64;
  const scalar = bytesToBigIntLE(scalarBytes);
  const publicKey = edEncodePoint(edMul(ED_G, scalar));
  const prefix = hash.slice(32);
  const r = bytesToBigIntLE(await sha512(concatBytes(prefix, message))) % ED_N;
  const encodedR = edEncodePoint(edMul(ED_G, r));
  const k = bytesToBigIntLE(await sha512(concatBytes(encodedR, publicKey, message))) % ED_N;
  const s = (r + k * scalar) % ED_N;
  return concatBytes(encodedR, bigIntToBytesLE(s, 32));
};

// chipmunk.chipmunkmod/src/crypto/sha3.js
var MASK_64 = 0xffffffffffffffffn;
var KECCAK_ROUND_CONSTANTS = [
  0x0000000000000001n,
  0x0000000000008082n,
  0x800000000000808an,
  0x8000000080008000n,
  0x000000000000808bn,
  0x0000000080000001n,
  0x8000000080008081n,
  0x8000000000008009n,
  0x000000000000008an,
  0x0000000000000088n,
  0x0000000080008009n,
  0x000000008000000an,
  0x000000008000808bn,
  0x800000000000008bn,
  0x8000000000008089n,
  0x8000000000008003n,
  0x8000000000008002n,
  0x8000000000000080n,
  0x000000000000800an,
  0x800000008000000an,
  0x8000000080008081n,
  0x8000000000008080n,
  0x0000000080000001n,
  0x8000000080008008n
];
var KECCAK_ROTATION_OFFSETS = [
  0,
  1,
  62,
  28,
  27,
  36,
  44,
  6,
  55,
  20,
  3,
  10,
  43,
  25,
  39,
  41,
  45,
  15,
  21,
  8,
  18,
  2,
  61,
  56,
  14
];
var rotateLeft64 = (value, shift) => {
  const amount = BigInt(shift);
  if (amount === 0n) return value;
  return (value << amount | value >> 64n - amount) & MASK_64;
};
var keccakF1600 = (state2) => {
  for (let round = 0; round < 24; round++) {
    const columns = new Array(5);
    for (let x = 0; x < 5; x++) {
      columns[x] = state2[x] ^ state2[x + 5] ^ state2[x + 10] ^ state2[x + 15] ^ state2[x + 20];
    }
    for (let x = 0; x < 5; x++) {
      const delta = columns[(x + 4) % 5] ^ rotateLeft64(columns[(x + 1) % 5], 1);
      for (let y = 0; y < 5; y++) state2[x + 5 * y] ^= delta;
    }
    const rotated = new Array(25).fill(0n);
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        rotated[y + 5 * ((2 * x + 3 * y) % 5)] = rotateLeft64(state2[x + 5 * y], KECCAK_ROTATION_OFFSETS[x + 5 * y]);
      }
    }
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        state2[x + 5 * y] = rotated[x + 5 * y] ^ ~rotated[(x + 1) % 5 + 5 * y] & MASK_64 & rotated[(x + 2) % 5 + 5 * y];
      }
    }
    state2[0] ^= KECCAK_ROUND_CONSTANTS[round];
  }
};
var sha3_224 = (input) => {
  const rate = 144;
  const state2 = new Array(25).fill(0n);
  const paddedLength = (Math.floor(input.length / rate) + 1) * rate;
  const padded = new Uint8Array(paddedLength);
  padded.set(input);
  padded[input.length] = 6;
  padded[paddedLength - 1] |= 128;
  for (let offset = 0; offset < paddedLength; offset += rate) {
    for (let lane = 0; lane < rate / 8; lane++) {
      let value = 0n;
      for (let byte = 7; byte >= 0; byte--) value = value << 8n | BigInt(padded[offset + lane * 8 + byte]);
      state2[lane] ^= value;
    }
    keccakF1600(state2);
  }
  const digest = new Uint8Array(28);
  for (let i = 0; i < 28; i++) {
    digest[i] = Number(state2[Math.floor(i / 8)] >> BigInt(8 * (i % 8)) & 0xffn);
  }
  return digest;
};

// chipmunk.chipmunkmod/src/messaging.js
var EXTRAS_MESSAGE_CHANNEL = "extras:message";
var ATTESTATION_CHANNEL = "chat-attestation/v1:stream";
var END_OF_NAME_MASK = 128;
var encodeChannelName = (name) => {
  const bytes = Buffer.alloc(name.length);
  for (let index = 0; index < name.length; index++) bytes[index] = name.charCodeAt(index) & 127;
  bytes[name.length - 1] |= END_OF_NAME_MASK;
  return bytes;
};
var sendMessagingPayload = (channelName, data) => {
  const bot = getBot();
  const client = bot?._client;
  if (!client || typeof client.write !== "function") return false;
  if (typeof Buffer === "undefined") return false;
  if (channelName.length === 0 || channelName.length > 255) return false;
  for (let index = 0; index < channelName.length; index++) {
    if (channelName.charCodeAt(index) > 126) return false;
  }
  try {
    const packet = Buffer.concat([encodeChannelName(channelName), Buffer.from(data)]);
    client.write("custom_payload", { channel: EXTRAS_MESSAGE_CHANNEL, data: packet });
    return true;
  } catch (error) {
    console.warn("[chipmunkmod] could not send a messaging payload", error);
    return false;
  }
};

// chipmunk.chipmunkmod/src/attestation.js
var ATTESTATION_SEED_KEY = "chipmunkmod:attestation-seed";
var ATTESTATION_PERIOD_MS = 1e4;
var getAttestation = async () => {
  if (state.attestation.ready) return state.attestation;
  if (!globalThis.crypto?.subtle) throw new Error("WebCrypto is not available, chat attestation is off");
  const stored = storageGet(ATTESTATION_SEED_KEY);
  let seed;
  if (stored) {
    seed = base64ToBytes(stored);
  } else {
    seed = globalThis.crypto.getRandomValues(new Uint8Array(32));
    storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed));
  }
  if (seed.length !== 32) throw new Error("The stored attestation key is not a 32-byte Ed25519 seed");
  const publicKey = await ed25519PublicKey(seed);
  state.attestation = {
    ready: true,
    seed,
    publicKey,
    keyHash: sha3_224(publicKey).slice(0, 16)
  };
  return state.attestation;
};
var buildAttestationPayload = async (content) => {
  const attestation = await getAttestation();
  const messageBytes = encoder.encode(content);
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(2));
  const expiry = bigIntToBytesBE(BigInt(Date.now() + ATTESTATION_PERIOD_MS), 8);
  const signature = await ed25519Sign(attestation.seed, concatBytes(nonce, expiry, messageBytes));
  const payload = concatBytes(
    new Uint8Array([0]),
    // not compressed
    signature,
    attestation.keyHash,
    nonce,
    expiry
  );
  return { payload, contentHash: sha3_224(messageBytes).slice(0, 16) };
};
var warnAttestationOnce = (message) => {
  if (state.attestation.warned) return;
  state.attestation.warned = true;
  printError(message);
};
var sendAttestedChat = async (message) => {
  if (!sendMessagingAvailable()) {
    warnAttestationOnce("Chat attestation needs the server to run the extras messaging plugin; sending it unattested.");
    return false;
  }
  let attesting;
  try {
    attesting = await buildAttestationPayload(message);
  } catch (error) {
    warnAttestationOnce(`Chat attestation failed: ${error?.message ?? error}`);
    return false;
  }
  if (!sendMessagingPayload(ATTESTATION_CHANNEL, concatBytes(attesting.contentHash, attesting.payload))) {
    warnAttestationOnce("Chat attestation could not be sent; sending the message unattested.");
    return false;
  }
  return true;
};
var sendMessagingAvailable = () => {
  const bot = globalThis.bot;
  return Boolean(bot && typeof bot._client?.write === "function");
};
var stripAttestationText = (text) => {
  const match = /\$\$([\s\S]*?)\$\$([\s\S]*)$/.exec(text);
  if (!match) return text;
  return match[1] || "[attested message]";
};
var stripAttestationNode = (node) => {
  if (Array.isArray(node)) {
    for (const child of node) stripAttestationNode(child);
    return;
  }
  if (!node || typeof node !== "object") return;
  if (typeof node.text === "string") node.text = stripAttestationText(node.text);
  if (Array.isArray(node.extra)) stripAttestationNode(node.extra);
  if (Array.isArray(node.with)) stripAttestationNode(node.with);
  if (node.json && node.json !== node && typeof node.json === "object") stripAttestationNode(node.json);
};
var stripAttestationFromMessage = (jsonMsg) => {
  try {
    if (!jsonMsg || typeof jsonMsg !== "object") return;
    const signed = String(jsonMsg.toString?.() ?? "");
    const unsigned = String(jsonMsg.unsigned?.toString?.() ?? "");
    if (!signed.includes("$$") && !unsigned.includes("$$")) return;
    stripAttestationNode(jsonMsg);
    stripAttestationNode(jsonMsg.unsigned);
  } catch (error) {
  }
};

// chipmunk.chipmunkmod/src/bridge.js
var MINECRAFT_REGISTER = "minecraft:register";
var EXTRAS_REGISTER = "extras:register";
var EXTRAS_UNREGISTER = "extras:unregister";
var EXTRAS_MESSAGE = "extras:message";
var EXTRAS_CHANNELS = [EXTRAS_REGISTER, EXTRAS_UNREGISTER, EXTRAS_MESSAGE];
var CONTROL_CHANNEL = "vbot/bridge/v1:control";
var COMMANDS_CHANNEL = "vbot/bridge/v1:commands";
var PROTOCOL = 1;
var MOD_ID = "chipmunkmod";
var VERSION = "0.8.10";
var HKDF_INFO = "vbot-bridge/v1";
var CHUNK_LIMIT = 512 * 1024;
var encoder2 = new TextEncoder();
var decoder = new TextDecoder();
var encodeString = (value) => {
  const bytes = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index++) bytes[index] = value.charCodeAt(index) & 127;
  bytes[value.length - 1] |= 128;
  return bytes;
};
var readString = (bytes, offset = 0) => {
  const read = [];
  for (let index = offset; index < bytes.length; index++) {
    const byte = bytes[index];
    read.push(byte & 127);
    if (byte & 128) return { value: String.fromCharCode(...read), offset: index + 1 };
    if (read.length > 255) break;
  }
  return null;
};
var asBytes = (value) => {
  if (value instanceof Uint8Array) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (Array.isArray(value)) return new Uint8Array(value);
  return new Uint8Array(0);
};
var asBuffer = (bytes) => typeof Buffer === "undefined" ? bytes : Buffer.from(bytes);
var concat = (...parts) => {
  const total = parts.reduce((size, part) => size + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};
var toBase64 = (bytes) => {
  if (typeof btoa === "function") {
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
    return btoa(text);
  }
  return Buffer.from(bytes).toString("base64");
};
var fromBase64 = (value) => {
  if (typeof atob === "function") {
    const text = atob(String(value ?? ""));
    const bytes = new Uint8Array(text.length);
    for (let index = 0; index < text.length; index++) bytes[index] = text.charCodeAt(index);
    return bytes;
  }
  return new Uint8Array(Buffer.from(String(value ?? ""), "base64"));
};
var sendPluginMessage = (channel, data) => {
  const client = getBot()?._client;
  if (!client || typeof client.write !== "function") return false;
  try {
    client.write("custom_payload", { channel, data: asBuffer(data) });
    return true;
  } catch (error) {
    console.warn("[chipmunkmod] bridge: could not send a plugin message", error);
    return false;
  }
};
var registerChannels = () => {
  const bridge = state?.bridge;
  if (!bridge || !bridge.started || bridge.registered) return false;
  bridge.registered = true;
  sendPluginMessage(MINECRAFT_REGISTER, encoder2.encode(EXTRAS_CHANNELS.join("\0")));
  sendPluginMessage(EXTRAS_REGISTER, encodeString(CONTROL_CHANNEL));
  return true;
};
var warnOnce = (message) => {
  if (!state?.bridge || state.bridge.warned) return;
  state.bridge.warned = true;
  printError(message);
};
var subtle = () => globalThis.crypto?.subtle ?? null;
var createKeyPair = () => subtle().generateKey({
  name: "ECDH",
  namedCurve: "P-256"
}, true, ["deriveBits"]);
var deriveKey = async (keyPair, peerRaw, id) => {
  const peer = await subtle().importKey("raw", peerRaw, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = await subtle().deriveBits({ name: "ECDH", public: peer }, keyPair.privateKey, 256);
  const hkdf = await subtle().importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  return subtle().deriveKey({
    name: "HKDF",
    hash: "SHA-256",
    salt: encoder2.encode(String(id)),
    info: encoder2.encode(HKDF_INFO)
  }, hkdf, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
};
var encrypt = async (key, bytes) => {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await subtle().encrypt({ name: "AES-GCM", iv }, key, bytes));
  return toBase64(concat(iv, body));
};
var decrypt = async (key, encoded) => {
  const sealed = fromBase64(encoded);
  if (sealed.length < 12 + 16) return null;
  try {
    const plain = await subtle().decrypt(
      { name: "AES-GCM", iv: sealed.slice(0, 12) },
      key,
      sealed.slice(12)
    );
    return decoder.decode(plain);
  } catch {
    return null;
  }
};
var decryptWithSession = async (session, encoded) => {
  for (const key of [session.key, session.previousKey]) {
    if (!key) continue;
    const plain = await decrypt(key, encoded);
    if (plain !== null) return plain;
  }
  return null;
};
var componentToJson = (component) => {
  if (Array.isArray(component)) return component.map(componentToJson);
  if (!component || typeof component !== "object") return component;
  const out = {};
  if (component.text !== void 0) out.text = String(component.text);
  if (component.color) out.color = component.color;
  for (const flag of ["bold", "italic", "underlined", "strikethrough", "obfuscated"]) {
    if (component[flag]) out[flag] = true;
  }
  if (component.insertion) out.insertion = String(component.insertion);
  if (component.click && typeof component.click.value === "string") {
    out.clickEvent = { action: component.click.action, value: component.click.value };
  }
  if (component.hover && component.hover.text !== void 0) {
    out.hoverEvent = { action: "show_text", contents: { text: String(component.hover.text) } };
  }
  if (Array.isArray(component.extra)) out.extra = component.extra.map(componentToJson);
  return out;
};
var renderReply = (component) => {
  if (component === null || component === void 0) return;
  try {
    printChat(componentToJson(component));
  } catch (error) {
    console.warn("[chipmunkmod] bridge: could not render a reply", error);
  }
};
var collectReply = (frame, text) => {
  const bridge = state.bridge;
  const group = String(frame.g ?? "");
  const total = Number(frame.n) || 1;
  const index = Number(frame.i) || 0;
  let entry = bridge.chunks.get(group);
  if (!entry) {
    entry = { parts: new Array(total), at: Date.now(), total };
    bridge.chunks.set(group, entry);
  }
  entry.parts[index] = text;
  if (entry.parts.filter((part) => typeof part === "string").length < entry.total) return;
  bridge.chunks.delete(group);
  const joined = entry.parts.join("");
  if (joined.length > CHUNK_LIMIT) return;
  try {
    const payload = JSON.parse(joined);
    renderReply(payload?.component);
  } catch (error) {
    console.warn("[chipmunkmod] bridge: could not parse a reply", error);
  }
};
var pruneChunks = () => {
  const bridge = state.bridge;
  if (!bridge) return;
  const now = Date.now();
  for (const [group, entry] of bridge.chunks) {
    if (now - entry.at > 6e4) bridge.chunks.delete(group);
  }
};
var sendFrame = (frame) => sendPluginMessage(COMMANDS_CHANNEL, encoder2.encode(JSON.stringify(frame)));
var onHello = async (frame) => {
  const bridge = state.bridge;
  if (!bridge || !bridge.enabled) return;
  if (!subtle()) {
    warnOnce("The bot bridge needs WebCrypto, which this client does not have.");
    return;
  }
  const id = String(frame.id ?? "");
  if (!id) return;
  const prefixes = Array.isArray(frame.prefixes) ? frame.prefixes.map((prefix) => String(prefix)).filter(Boolean) : [];
  if (!prefixes.length) return;
  try {
    const keyPair = await createKeyPair();
    const raw = new Uint8Array(await subtle().exportKey("raw", keyPair.publicKey));
    const key = await deriveKey(keyPair, fromBase64(frame.key), id);
    bridge.pending.set(id, { key, prefixes });
    sendFrame({
      v: PROTOCOL,
      t: "identify",
      id,
      mod: MOD_ID,
      version: VERSION,
      key: toBase64(raw),
      prefixes
    });
  } catch (error) {
    warnOnce(`The bot bridge handshake failed: ${error?.message ?? error}`);
  }
};
var onReady = (frame) => {
  const bridge = state.bridge;
  if (!bridge) return;
  const id = String(frame.id ?? "");
  const pending = bridge.pending.get(id);
  if (!pending) return;
  bridge.pending.delete(id);
  bridge.previousKey = bridge.key;
  bridge.key = pending.key;
  bridge.prefixes = pending.prefixes;
  bridge.active = true;
  bridge.id = id;
  console.log("[chipmunkmod] bot bridge ready:", pending.prefixes.join(" "));
};
var onReplyFrame = async (frame) => {
  const bridge = state.bridge;
  if (!bridge || !bridge.active || !bridge.key) return;
  const text = await decryptWithSession(bridge, frame.d);
  if (text === null) return;
  collectReply(frame, text);
  pruneChunks();
};
var onControlFrame = async (frame) => {
  if (!frame || frame.v !== PROTOCOL) return;
  if (frame.t === "hello") return onHello(frame);
  if (frame.t === "ready") return onReady(frame);
  if (frame.t === "reply") return onReplyFrame(frame);
};
var onCustomPayload = (packet) => {
  const bridge = state?.bridge;
  if (!bridge || !bridge.enabled || !packet?.channel) return;
  if (packet.channel !== EXTRAS_MESSAGE) return;
  const data = asBytes(packet.data);
  const inner = readString(data, 0);
  if (!inner || inner.value !== CONTROL_CHANNEL) return;
  let frame;
  try {
    frame = JSON.parse(decoder.decode(data.slice(inner.offset)));
  } catch {
    return;
  }
  void onControlFrame(frame);
};
var bridgeBind = (client) => {
  const bridge = state?.bridge;
  if (!bridge || !client || typeof client.on !== "function") return false;
  if (bridge.client === client && bridge.listener) return true;
  bridgeUnbind();
  bridge.client = client;
  bridge.listener = (packet) => onCustomPayload(packet);
  client.on("custom_payload", bridge.listener);
  bridge.started = true;
  return true;
};
var bridgeUnbind = () => {
  const bridge = state?.bridge;
  if (!bridge) return;
  if (bridge.client && bridge.listener) {
    try {
      bridge.client.removeListener?.("custom_payload", bridge.listener);
    } catch (error) {
      console.warn("[chipmunkmod] bridge: could not remove the listener", error);
    }
  }
  bridge.client = null;
  bridge.listener = null;
  bridge.started = false;
  bridge.registered = false;
};
var bridgeStop = () => {
  bridgeUnbind();
  const bridge = state?.bridge;
  if (!bridge) return;
  bridge.active = false;
  bridge.id = null;
  bridge.key = null;
  bridge.previousKey = null;
  bridge.pending.clear();
  bridge.chunks.clear();
};
var bridgeStart = () => {
  const bridge = state?.bridge;
  if (!bridge) return false;
  bridge.enabled = getBoolSetting("botBridge", true);
  if (!bridge.enabled) return false;
  const client = getBot()?._client;
  if (!client) return false;
  if (bridge.client !== client) bridgeBind(client);
  bridge.started = true;
  registerChannels();
  return true;
};
var bridgeReset = () => {
  bridgeStop();
  const bridge = state?.bridge;
  if (!bridge) return;
  bridge.warned = false;
  bridge.prefixes = [];
};
var bridgeShouldIntercept = (message) => {
  const bridge = state?.bridge;
  if (!bridge || !bridge.active || !bridge.key) return false;
  if (typeof message !== "string" || !message) return false;
  if (message.startsWith("/")) return false;
  return bridge.prefixes.some((prefix) => message.startsWith(prefix));
};
var bridgeSendCommand = async (message) => {
  const bridge = state?.bridge;
  if (!bridge || !bridge.active || !bridge.key) return false;
  try {
    const sealed = await encrypt(bridge.key, encoder2.encode(JSON.stringify({ text: message, at: Date.now() })));
    if (!sealed) return false;
    const sent = sendFrame({ v: PROTOCOL, t: "cmd", d: sealed });
    if (!sent) warnOnce("The command could not reach the bot; is the extras plugin running?");
    return sent;
  } catch (error) {
    warnOnce(`The command could not be sent to the bot: ${error?.message ?? error}`);
    return false;
  }
};

// chipmunk.chipmunkmod/src/attestationVerify.js
var MINECRAFT_REGISTER2 = "minecraft:register";
var EXTRAS_REGISTER2 = "extras:register";
var EXTRAS_UNREGISTER2 = "extras:unregister";
var EXTRAS_MESSAGE2 = "extras:message";
var EXTRAS_CHANNELS2 = [EXTRAS_REGISTER2, EXTRAS_UNREGISTER2, EXTRAS_MESSAGE2];
var DEFAULT_MANIFEST_URL = "https://optmstc.dev/key-manifest-v1.json";
var MANIFEST_STORAGE_KEY = "chipmunkmod:attestation-manifest";
var MANIFEST_TTL_MS = 10 * 60 * 1e3;
var HASH_BYTES = 16;
var LINE_LIMIT = 800;
var VERDICT_LIMIT = 80;
var PENDING_TTL_MS = 60 * 1e3;
var REPLAY_TTL_MS = 60 * 60 * 1e3;
var STATUS = {
  VERIFIED: "verified",
  UNCLAIMED: "valid-but-unclaimed",
  UNKNOWN_KEY: "unknown-key",
  INVALID: "invalid-signature",
  EXPIRED: "expired",
  REPLAYED: "replayed"
};
var verifier = {
  enabled: true,
  started: false,
  handshaked: false,
  registered: false,
  /** @type {any} */
  client: null,
  /** @type {any} */
  listener: null,
  /** content hash (hex) -> { text, username, at } */
  lines: /* @__PURE__ */ new Map(),
  /** content hash (hex) -> { payload, hex, at }, waiting for its chat line */
  payloads: /* @__PURE__ */ new Map(),
  /** key hash (hex) -> { raw, claims: Set<string> } */
  keys: /* @__PURE__ */ new Map(),
  /** newest first */
  verdicts: [],
  /** signature id -> first seen, so a replay is recognised */
  used: /* @__PURE__ */ new Map(),
  loading: null,
  lastLoad: null,
  stats: {
    payloads: 0,
    verified: 0,
    invalid: 0,
    unclaimed: 0,
    unknownKey: 0,
    expired: 0,
    replayed: 0,
    undecodable: 0
  }
};
var encoder3 = new TextEncoder();
var hexOf = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
var hash16 = (bytes) => sha3_224(bytes).slice(0, HASH_BYTES);
var asBytes2 = (value) => {
  if (value instanceof Uint8Array) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (Array.isArray(value)) return new Uint8Array(value);
  return new Uint8Array(0);
};
var asBuffer2 = (bytes) => typeof Buffer === "undefined" ? bytes : Buffer.from(bytes);
var encodeString2 = (value) => {
  const text = String(value);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index++) bytes[index] = text.charCodeAt(index) & 127;
  bytes[text.length - 1] |= 128;
  return bytes;
};
var readString2 = (bytes, offset = 0) => {
  const read = [];
  for (let index = offset; index < bytes.length; index++) {
    const byte = bytes[index];
    read.push(byte & 127);
    if (byte & 128) return { value: String.fromCharCode(...read), offset: index + 1 };
    if (read.length > 255) break;
  }
  return null;
};
var proxyRegisterData = () => encoder3.encode(EXTRAS_CHANNELS2.join("\0"));
var readUInt64BE = (bytes, offset) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, 8);
  return Number(view.getBigUint64(0, false));
};
var parsePayload = (bytes) => {
  if (bytes.length < 91) return null;
  let offset = 0;
  const compressedLength = bytes[offset++];
  if (compressedLength > 0) {
    if (offset + compressedLength > bytes.length - 90) return null;
    return null;
  }
  const signature = bytes.slice(offset, offset + 64);
  offset += 64;
  const keyHash = bytes.slice(offset, offset + 16);
  offset += 16;
  const nonce = bytes.slice(offset, offset + 2);
  offset += 2;
  const expiry = readUInt64BE(bytes, offset);
  if (!Number.isFinite(expiry)) return null;
  return { message: null, signature, keyHash, nonce, expiry };
};
var sendPluginMessage2 = (channel, data) => {
  const client = getBot()?._client;
  if (!client || typeof client.write !== "function") return false;
  try {
    client.write("custom_payload", { channel, data: asBuffer2(data) });
    return true;
  } catch (error) {
    console.warn("[chipmunkmod] could not send a plugin message", error);
    return false;
  }
};
var verifierRegister = () => {
  if (!verifier.enabled || !verifier.handshaked) return false;
  if (!sendPluginMessage2(EXTRAS_REGISTER2, encodeString2(ATTESTATION_CHANNEL))) return false;
  verifier.registered = true;
  return true;
};
var verifierHandshake = () => {
  if (!verifier.enabled || !verifier.started || verifier.handshaked) return false;
  verifier.handshaked = true;
  sendPluginMessage2(MINECRAFT_REGISTER2, proxyRegisterData());
  verifierRegister();
  return true;
};
var verifierStop = () => {
  if (verifier.client && verifier.listener) {
    try {
      verifier.client.removeListener?.("custom_payload", verifier.listener);
    } catch (error) {
      console.warn("[chipmunkmod] could not remove the attestation listener", error);
    }
  }
  verifier.client = null;
  verifier.listener = null;
  verifier.started = false;
  verifier.handshaked = false;
  verifier.registered = false;
};
var verifierBind = (client) => {
  if (!client || typeof client.on !== "function") return false;
  if (verifier.client === client && verifier.listener) return true;
  verifierStop();
  verifier.client = client;
  verifier.listener = (packet) => {
    void verifierOnCustomPayload(packet);
  };
  client.on("custom_payload", verifier.listener);
  verifier.started = true;
  verifier.enabled = getBoolSetting("attestationVerify", true);
  return true;
};
var verifierStart = () => {
  verifier.enabled = getBoolSetting("attestationVerify", true);
  if (!verifier.enabled) return false;
  const client = getBot()?._client;
  if (!client) return false;
  if (verifier.client !== client) verifierBind(client);
  verifier.started = true;
  verifierHandshake();
  void verifierLoad();
  return true;
};
var verifierOnCustomPayload = async (packet) => {
  if (!verifier.enabled || !packet?.channel) return;
  const data = asBytes2(packet.data);
  if (packet.channel === MINECRAFT_REGISTER2) return;
  if (packet.channel === EXTRAS_MESSAGE2) return verifierOnExtrasMessage(data);
  if (packet.channel === ATTESTATION_CHANNEL) return verifierOnBlob(data, null);
};
var verifierOnExtrasMessage = (data) => {
  const inner = readString2(data, 0);
  if (!inner || inner.value !== ATTESTATION_CHANNEL) return;
  if (inner.offset + 16 > data.length) return;
  return verifierOnBlob(data.slice(inner.offset + 16), data.slice(inner.offset, inner.offset + 16));
};
var verifierOnBlob = async (data, sender) => {
  if (!verifier.enabled || data.length < HASH_BYTES + 2) return;
  const contentHash = data.slice(0, HASH_BYTES);
  const payload = parsePayload(data.slice(HASH_BYTES));
  if (!payload) {
    if (data[HASH_BYTES] > 0) verifier.stats.undecodable++;
    else verifier.stats.invalid++;
    return;
  }
  verifier.stats.payloads++;
  payload.sender = sender;
  const hex = hexOf(contentHash);
  const cached = verifier.lines.get(hex);
  if (cached) return verifierFinish(payload, cached, hex);
  verifier.payloads.set(hex, { payload, hex, at: Date.now() });
};
var lineCandidates = (text) => {
  const clean = text.trim();
  const candidates = /* @__PURE__ */ new Set([clean]);
  const named = /^(?:<([A-Za-z0-9_]{3,16})>\s*|([A-Za-z0-9_]{3,16})\s*(?:›+|»+|>|:)\s*)([\s\S]+)$/.exec(clean);
  if (named?.[3]) candidates.add(named[3].trim());
  const arrow = clean.lastIndexOf("\u203A");
  if (arrow !== -1) candidates.add(clean.slice(arrow + 1).replace(/^›+\s*/, "").trim());
  return candidates;
};
var extractUsername = (text) => {
  const trimmed = text.trim();
  const bot = getBot();
  for (const name of Object.keys(bot?.players ?? {})) {
    if (name && trimmed.startsWith(name)) return name;
  }
  const named = /^(?:<([A-Za-z0-9_]{3,16})>|([A-Za-z0-9_]{3,16})\s*(?:›+|»+|>|:))/.exec(trimmed);
  if (named) return named[1] ?? named[2] ?? "";
  const lower = trimmed.toLowerCase();
  for (const entry of verifier.keys.values()) {
    for (const claim of entry.claims) {
      if (claim && lower.includes(claim)) return claim;
    }
  }
  return "";
};
var verifierNoteLine = (message) => {
  if (!verifier.enabled) return;
  let text;
  try {
    text = typeof message === "string" ? message : String(message ?? "");
  } catch {
    return;
  }
  if (!text) return;
  const username = extractUsername(text);
  const now = Date.now();
  if (verifier.payloads.size) {
    const suffixes = /* @__PURE__ */ new Set([text.trim()]);
    for (let index = 0; index < text.length; index++) {
      const suffix = text.slice(index).trim();
      if (suffix) suffixes.add(suffix);
    }
    for (const suffix of suffixes) {
      const hex = hexOf(hash16(encoder3.encode(suffix)));
      const pending = verifier.payloads.get(hex);
      if (!pending) continue;
      verifier.payloads.delete(hex);
      void verifierFinish(pending.payload, { text: suffix, username, at: now }, hex);
    }
  }
  for (const candidate of lineCandidates(text)) {
    if (!candidate) continue;
    const hex = hexOf(hash16(encoder3.encode(candidate)));
    verifier.lines.set(hex, { text: candidate, username, at: now });
    const pending = verifier.payloads.get(hex);
    if (pending) {
      verifier.payloads.delete(hex);
      void verifierFinish(pending.payload, { text: candidate, username, at: now }, hex);
    }
  }
  verifierPrune();
};
var verifierPrune = () => {
  const now = Date.now();
  if (verifier.lines.size > LINE_LIMIT) {
    const oldest = [...verifier.lines.entries()].sort((a, b) => a[1].at - b[1].at);
    for (const [key] of oldest.slice(0, verifier.lines.size - LINE_LIMIT)) verifier.lines.delete(key);
  }
  for (const [key, entry] of verifier.payloads) {
    if (now - entry.at > PENDING_TTL_MS) verifier.payloads.delete(key);
  }
  for (const [key, at] of verifier.used) {
    if (now - at > REPLAY_TTL_MS) verifier.used.delete(key);
  }
};
var verifierVerdict = async (payload, senderName) => {
  const keyHex = hexOf(payload.keyHash);
  if (Date.now() > payload.expiry) return { status: STATUS.EXPIRED, claimed: null };
  const signatureId = `${keyHex}:${hexOf(payload.signature)}`;
  if (verifier.used.has(signatureId)) return { status: STATUS.REPLAYED, claimed: null };
  const entry = verifier.keys.get(keyHex);
  if (!entry) return { status: STATUS.UNKNOWN_KEY, claimed: null };
  const signed = concatBytes(payload.nonce, bigIntToBytesBE(BigInt(payload.expiry), 8), payload.message);
  let valid = false;
  try {
    valid = await ed25519Verify(entry.raw, signed, payload.signature);
  } catch {
    valid = false;
  }
  if (!valid) return { status: STATUS.INVALID, claimed: null };
  verifier.used.set(signatureId, Date.now());
  const claimed = [...entry.claims];
  const named = Boolean(senderName) && claimed.includes(String(senderName).toLowerCase());
  return { status: named ? STATUS.VERIFIED : STATUS.UNCLAIMED, claimed: claimed.length ? claimed : null };
};
var verifierFinish = async (payload, record, hex) => {
  if (!payload.message) payload.message = encoder3.encode(record.text);
  const verdict = await verifierVerdict(payload, record.username);
  const text = new TextDecoder().decode(payload.message);
  verifier.verdicts.unshift({
    at: Date.now(),
    status: verdict.status,
    text,
    key: hexOf(payload.keyHash),
    claimed: verdict.claimed,
    expiry: payload.expiry,
    senderName: record.username || null,
    hash: hex
  });
  if (verifier.verdicts.length > VERDICT_LIMIT) verifier.verdicts.length = VERDICT_LIMIT;
  const stats = verifier.stats;
  if (verdict.status === STATUS.VERIFIED) stats.verified++;
  else if (verdict.status === STATUS.INVALID) stats.invalid++;
  else if (verdict.status === STATUS.UNCLAIMED) stats.unclaimed++;
  else if (verdict.status === STATUS.UNKNOWN_KEY) stats.unknownKey++;
  else if (verdict.status === STATUS.EXPIRED) stats.expired++;
  else if (verdict.status === STATUS.REPLAYED) stats.replayed++;
};
var applyManifest = (manifest) => {
  verifier.keys.clear();
  const claims = manifest?.key_to_claims;
  if (!claims || typeof claims !== "object") return;
  for (const [encoded, names] of Object.entries(claims)) {
    let raw;
    try {
      raw = base64ToBytes(String(encoded));
    } catch {
      continue;
    }
    if (raw.length !== 32) continue;
    const hex = hexOf(hash16(raw));
    const entry = verifier.keys.get(hex) ?? { raw, claims: /* @__PURE__ */ new Set() };
    for (const name of Array.isArray(names) ? names : []) {
      if (typeof name === "string" && name) entry.claims.add(name.toLowerCase());
    }
    verifier.keys.set(hex, entry);
  }
};
var verifierLoad = async (force = false) => {
  if (verifier.loading) return verifier.loading;
  const url = getStringSetting("attestationManifestUrl", DEFAULT_MANIFEST_URL);
  if (!force && verifier.keys.size && verifier.lastLoad && Date.now() - verifier.lastLoad < MANIFEST_TTL_MS) {
    return verifier.keys.size;
  }
  verifier.loading = (async () => {
    let cached = null;
    try {
      const raw = storageGet(MANIFEST_STORAGE_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch {
      cached = null;
    }
    let manifest = null;
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      manifest = await response.json();
      storageSet(MANIFEST_STORAGE_KEY, JSON.stringify({ url, at: Date.now(), manifest }));
    } catch (error) {
      if (cached?.url === url && cached.manifest) {
        manifest = cached.manifest;
        console.warn("[chipmunkmod] using the cached attestation manifest:", error?.message ?? error);
      } else {
        console.warn("[chipmunkmod] could not load the attestation manifest:", error?.message ?? error);
      }
    }
    applyManifest(manifest);
    return verifier.keys.size;
  })().finally(() => {
    verifier.loading = null;
    verifier.lastLoad = Date.now();
  });
  return verifier.loading;
};
var verifierSummary = () => ({
  enabled: verifier.enabled,
  started: verifier.started,
  handshaked: verifier.handshaked,
  registered: verifier.registered,
  keys: verifier.keys.size,
  loadedAt: verifier.lastLoad,
  pending: verifier.payloads.size,
  ...verifier.stats
});
var verifierRecentFor = (name, limit = 4) => {
  const key = String(name || "").toLowerCase();
  if (!key) return [];
  return verifier.verdicts.filter((record) => (record.claimed || []).includes(key) || record.senderName?.toLowerCase() === key).slice(0, limit);
};
var verifierKeys = (filter = "") => {
  const needle = filter.trim().toLowerCase();
  return [...verifier.keys.entries()].map(([hex, entry]) => ({ hex, claims: [...entry.claims] })).filter((entry) => !needle || entry.claims.some((name) => name.includes(needle)) || entry.hex.includes(needle));
};
var verifierManifestUrl = () => getStringSetting("attestationManifestUrl", DEFAULT_MANIFEST_URL);

// chipmunk.chipmunkmod/src/suggestions.js
var BOT_SELECTOR_ID = "chomens_bot_selector";
var REQUEST_SUGGESTIONS_ID = "chomens_bot_request_command_suggestion";
var REQUEST_RETRY_MS = 5e3;
var plainOrNull = (component) => {
  if (typeof component === "string") return component;
  if (!component || typeof component !== "object") return null;
  if (typeof component.text !== "string") return null;
  return component.text;
};
var componentJson = (message) => {
  if (typeof message === "string") {
    try {
      return JSON.parse(message);
    } catch {
      return null;
    }
  }
  if (!message || typeof message !== "object") return null;
  if (message.json && typeof message.json === "object") return message.json;
  return message;
};
var siblingsOf = (component) => {
  if (!component || typeof component !== "object") return [];
  if (Array.isArray(component.extra)) return component.extra;
  if (Array.isArray(component.with)) return component.with;
  return [];
};
var findTranslatable = (component) => {
  if (!component || typeof component !== "object") return null;
  if (typeof component.translate === "string") return component;
  for (const child of siblingsOf(component)) {
    const found = findTranslatable(child);
    if (found) return found;
  }
  return null;
};
var handleActionBar = (packet) => {
  const component = findTranslatable(componentJson(packet));
  if (!component) return;
  if (component.translate !== "") return;
  const args = Array.isArray(component.with) ? component.with : [];
  if (args.length !== 2) return;
  const id = plainOrNull(args[0]);
  const selector = plainOrNull(args[1]);
  if (id !== BOT_SELECTOR_ID || !selector) return;
  const changed = state.suggestions.botSelector !== selector;
  state.suggestions.botSelector = selector;
  if (changed && !state.suggestions.received) requestSuggestions();
};
var parseBotCommand = (component) => {
  const name = plainOrNull(component);
  if (name === null) return null;
  const children = siblingsOf(component);
  if (children.length < 2) return null;
  const trustLevel = plainOrNull(children[0]);
  if (!trustLevel) return null;
  if (!["PUBLIC", "TRUSTED", "ADMIN", "OWNER"].includes(trustLevel)) return null;
  const hasAliasesString = plainOrNull(children[1]);
  if (hasAliasesString === null) return null;
  const aliases = hasAliasesString === "true" ? children.slice(2).map(plainOrNull).filter(Boolean) : [];
  return { name, trustLevel, aliases };
};
var isSuggestionsReply = (message) => {
  const json = componentJson(message);
  if (!json) return false;
  const children = siblingsOf(json);
  if (children.length < 2) return false;
  return plainOrNull(children[0]) === REQUEST_SUGGESTIONS_ID;
};
var handleSuggestionsMessage = (message) => {
  const json = componentJson(message);
  if (!json) return false;
  const children = siblingsOf(json);
  if (!children.length) return false;
  if (plainOrNull(children[0]) !== REQUEST_SUGGESTIONS_ID) return false;
  state.suggestions.commands = children.slice(1).map(parseBotCommand).filter(Boolean);
  state.suggestions.received = true;
  return true;
};
var requestSuggestions = () => {
  const bot = getBot();
  const selector = state.suggestions.botSelector;
  if (!bot || !selector) return false;
  const uuid = bot.player?.uuid ?? bot.entity?.uuid ?? "";
  const component = { text: REQUEST_SUGGESTIONS_ID, extra: [{ text: uuid ? uuidSelector(uuid) : "@s" }] };
  const command = `${coreIsKaboom() ? "minecraft:tellraw" : "tellraw"} ${selector} ${JSON.stringify(component)}`;
  if (coreRun(command)) return true;
  return sendCommand(command);
};
var suggestionsFor = (text) => {
  const value = String(text ?? "");
  if (value.includes(" ")) return null;
  const botPrefix2 = getStringSetting("chomensPrefix", "*");
  if (botPrefix2 && value.startsWith(botPrefix2)) {
    const names = state.suggestions.commands.map((command) => botPrefix2 + command.name);
    if (!names.length) return null;
    return names.filter((name) => name.toLowerCase().startsWith(value.toLowerCase()));
  }
  const clientPrefix = getCommandPrefix();
  if (clientPrefix && value.startsWith(clientPrefix)) {
    const names = [...state.commands.keys()].map((name) => clientPrefix + name);
    return names.filter((name) => name.toLowerCase().startsWith(value.toLowerCase()));
  }
  return null;
};
var botPrefix = () => getStringSetting("chomensPrefix", "*");
var installTabComplete = (bot) => {
  if (!bot || typeof bot.tabComplete !== "function") return;
  if (state.suggestions.wrappedTabComplete) return;
  const original = bot.tabComplete;
  const wrapped = function(text, ...rest) {
    const completions = suggestionsFor(String(text ?? ""));
    if (completions) return Promise.resolve(completions);
    return original.apply(this, [text, ...rest]);
  };
  state.suggestions.originalTabComplete = original;
  state.suggestions.wrappedTabComplete = wrapped;
  bot.tabComplete = wrapped;
};
var uninstallTabComplete = (bot) => {
  const wrapped = state.suggestions.wrappedTabComplete;
  if (!wrapped || !bot) return;
  if (bot.tabComplete === wrapped) bot.tabComplete = state.suggestions.originalTabComplete;
  state.suggestions.wrappedTabComplete = null;
  state.suggestions.originalTabComplete = null;
};
var suggestionsRetryInterval = () => REQUEST_RETRY_MS;
var resetSuggestions = () => {
  state.suggestions.botSelector = null;
  state.suggestions.commands = [];
  state.suggestions.received = false;
};
var printSuggestionsStatus = () => {
  const { botSelector, commands, received } = state.suggestions;
  if (!botSelector) return printError("No ChomeNS bot selector yet: the bot has not spoken on this server.");
  printChat({ text: `Bot selector: ${botSelector}`, color: "gray" });
  if (!received) return printError("No command list yet: waiting for the bot to answer.");
  printChat({
    text: `${commands.length} bot commands: ${commands.map((command) => botPrefix() + command.name).join(", ")}`,
    color: "gray"
  });
};

// chipmunk.chipmunkmod/src/chatFilter.js
var SECTION_SIGN = /§./g;
var componentText2 = (component) => {
  if (component === null || component === void 0) return "";
  if (typeof component === "string") return component;
  if (typeof component !== "object") return "";
  let text = "";
  if (typeof component.text === "string") text += component.text;
  if (typeof component.translate === "string") text += component.translate;
  if (Array.isArray(component.with)) text += component.with.map(componentText2).join("");
  if (Array.isArray(component.extra)) text += component.extra.map(componentText2).join("");
  return text;
};
var plainText = (jsonMsg) => {
  if (jsonMsg === null || jsonMsg === void 0) return "";
  if (typeof jsonMsg === "string") return jsonMsg.replace(SECTION_SIGN, "");
  if (jsonMsg.json && typeof jsonMsg.json === "object") return componentText2(jsonMsg.json).replace(SECTION_SIGN, "");
  try {
    return String(jsonMsg.toString()).replace(SECTION_SIGN, "");
  } catch {
    return "";
  }
};
var COMMAND_SET_KEYS = /* @__PURE__ */ new Set(["advMode.setCommand.success", "\u0642\u064A\u0627\u062F\u0629 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629: %s"]);
var COMMAND_SET_PATTERNS = [/^Command set: /, /^قيادة المجموعة: /];
var hasTranslateKey = (node) => {
  if (Array.isArray(node)) return node.some(hasTranslateKey);
  if (!node || typeof node !== "object") return false;
  if (typeof node.translate === "string" && COMMAND_SET_KEYS.has(node.translate)) return true;
  return hasTranslateKey(node.with) || hasTranslateKey(node.extra);
};
var shouldHideMessage = (jsonMsg) => {
  if (isSuggestionsReply(jsonMsg)) return true;
  const json = jsonMsg?.json ?? jsonMsg;
  if (hasTranslateKey(json)) return true;
  const text = plainText(jsonMsg);
  if (!text) return false;
  if (COMMAND_SET_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (state.rainbow?.enabled && (text.startsWith("Your nickname is now ") || text.startsWith("Nickname changed."))) {
    return true;
  }
  return false;
};
var installMessageFilter = (bot) => {
  if (!bot || typeof bot.emit !== "function") return;
  const current = state.chatFilter;
  if (current?.installed && current.bot === bot) return;
  if (current?.installed) uninstallMessageFilter();
  const original = bot.emit;
  const wrapped = function(event, ...args) {
    if (event !== "message") return original.apply(this, [event, ...args]);
    original.call(this, "chipmunkmod:message", ...args);
    if (shouldHideMessage(args[0])) return false;
    return original.apply(this, [event, ...args]);
  };
  state.chatFilter = { installed: true, bot, originalEmit: original, wrappedEmit: wrapped };
  bot.emit = wrapped;
};
var uninstallMessageFilter = (bot) => {
  const filter = state.chatFilter;
  if (!filter?.installed) return;
  const target = filter.bot ?? bot;
  if (!target) return;
  if (target.emit === filter.wrappedEmit) target.emit = filter.originalEmit;
  state.chatFilter = null;
};

// chipmunk.chipmunkmod/src/commands/registry.js
var registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run });
};
var runClientCommand = (input) => {
  const trimmed = input.trim();
  if (!trimmed) return;
  const [name, ...rest] = trimmed.split(/\s+/);
  const command = state.commands.get(name.toLowerCase());
  if (!command) {
    return printError(`Unknown client command: ${name}. Type ${getCommandPrefix()}help for the command list`);
  }
  try {
    const result = command.run(rest.join(" "), rest);
    if (result && typeof result.catch === "function") result.catch((error) => printError(String(error?.message ?? error)));
  } catch (error) {
    printError(String(error?.message ?? error));
  }
};

// chipmunk.chipmunkmod/src/chatFormat.js
var isColorCodeChar = (char) => /[0-9a-f]/i.test(char);
var parseLegacyText = (raw) => {
  const parts = [];
  let style = {};
  let buffer = "";
  const flush = () => {
    if (!buffer) return;
    parts.push({ text: buffer, ...style });
    buffer = "";
  };
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i];
    const isCode = (char === "&" || char === "\xA7") && i + 1 < raw.length;
    if (!isCode) {
      buffer += char;
      continue;
    }
    const code = raw[i + 1].toLowerCase();
    if (code === "x") {
      const hex = (
        /** @type {string[]} */
        []
      );
      let cursor = i + 2;
      for (let pair = 0; pair < 6; pair++) {
        const prefixChar = raw[cursor];
        if ((prefixChar === "&" || prefixChar === "\xA7") && isColorCodeChar(raw[cursor + 1] ?? "")) {
          hex.push(raw[cursor + 1]);
          cursor += 2;
        } else {
          break;
        }
      }
      if (hex.length === 6) {
        flush();
        style = { color: `#${hex.join("")}` };
        i = cursor - 1;
        continue;
      }
    }
    if (LEGACY_COLORS[code]) {
      flush();
      style = { color: LEGACY_COLORS[code] };
      i++;
      continue;
    }
    if (LEGACY_FORMATS[code]) {
      flush();
      style = { ...style, [LEGACY_FORMATS[code]]: true };
      i++;
      continue;
    }
    if (code === "r") {
      flush();
      style = {};
      i++;
      continue;
    }
    buffer += char;
  }
  flush();
  if (!parts.length) parts.push({ text: "" });
  return linkify(parts);
};
var linkify = (parts) => {
  const result = [];
  for (const part of parts) {
    const text = String(part.text ?? "");
    let cursor = 0;
    URL_PATTERN.lastIndex = 0;
    for (const match of text.matchAll(URL_PATTERN)) {
      const index = match.index ?? 0;
      if (index > cursor) result.push({ ...part, text: text.slice(cursor, index) });
      const url = match[0];
      result.push({
        ...part,
        text: url,
        color: "blue",
        underlined: true,
        clickEvent: { action: "open_url", value: /^www\./i.test(url) ? `https://${url}` : url },
        hoverEvent: { action: "show_text", contents: { text: "Click here to open the URL", color: "blue" } }
      });
      cursor = index + url.length;
    }
    if (cursor < text.length) result.push({ ...part, text: text.slice(cursor) });
  }
  return result;
};
var withFallbackStyle = (component, style) => {
  if (Array.isArray(component)) return component.map((part) => withFallbackStyle(part, style));
  if (typeof component === "string") component = { text: component };
  const result = { ...component };
  for (const key of ["color", "bold", "italic", "underlined", "strikethrough", "obfuscated"]) {
    if (result[key] === void 0 && style[key] !== void 0) result[key] = style[key];
  }
  if (result.clickEvent === void 0 && style.clickEvent !== void 0) result.clickEvent = style.clickEvent;
  if (result.hoverEvent === void 0 && style.hoverEvent !== void 0) result.hoverEvent = style.hoverEvent;
  return result;
};
var renderFormat = (format, context) => {
  const substitutes = { MESSAGE: context.rawMessage, USERNAME: context.username };
  const render = (node) => {
    if (Array.isArray(node)) {
      const list = [];
      for (const child of node) {
        const rendered = render(child);
        if (Array.isArray(rendered)) list.push(...rendered);
        else list.push(rendered);
      }
      return list;
    }
    if (node === null || typeof node !== "object") return node;
    if (typeof node.text === "string" && node.text === "MESSAGE") {
      return renderMessage(withFallbackStyle(context.message, node));
    }
    const result = {};
    for (const [key, value] of Object.entries(node)) {
      if (key === "text" && value === "USERNAME") {
        result.text = context.username;
        continue;
      }
      if (key === "extra" && Array.isArray(value)) {
        const extra = [];
        for (const child of value) {
          const rendered = render(child);
          if (Array.isArray(rendered)) extra.push(...rendered);
          else extra.push(rendered);
        }
        result.extra = extra;
        continue;
      }
      if (key === "clickEvent" && value && typeof value === "object") {
        const clickEvent = { ...value };
        if (typeof clickEvent.value === "string") clickEvent.value = substitutePlaceholders(clickEvent.value, substitutes);
        result.clickEvent = clickEvent;
        continue;
      }
      if (key === "hoverEvent" && value && typeof value === "object") {
        result.hoverEvent = renderHoverEvent(value, context, substitutes);
        continue;
      }
      if (key === "selector" && value === "@s") {
        result.selector = context.uuid || context.username || value;
        continue;
      }
      if (Array.isArray(value)) {
        result[key] = value.map(render);
        continue;
      }
      if (value && typeof value === "object") {
        result[key] = render(value);
        continue;
      }
      if (typeof value === "string") {
        result[key] = substitutePlaceholders(value, substitutes);
        continue;
      }
      result[key] = value;
    }
    return result;
  };
  const renderMessage = (message) => {
    const apply = (part) => {
      if (!part || typeof part !== "object") return part;
      const result = { ...part };
      if (result.clickEvent && typeof result.clickEvent.value === "string") {
        result.clickEvent = {
          ...result.clickEvent,
          value: substitutePlaceholders(result.clickEvent.value, substitutes)
        };
      }
      if (result.hoverEvent && typeof result.hoverEvent === "object") {
        result.hoverEvent = renderHoverEvent(result.hoverEvent, context, substitutes);
      }
      return result;
    };
    return Array.isArray(message) ? message.map(apply) : apply(message);
  };
  return render(structuredClone(format));
};
var sameComponentStyle = (a, b) => {
  const keys = /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.delete("text");
  keys.delete("extra");
  for (const key of keys) {
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) return false;
  }
  return true;
};
var compactComponent = (component) => {
  if (Array.isArray(component)) {
    const result2 = [];
    for (const child of component) {
      const node = compactComponent(child);
      if (Array.isArray(node)) {
        result2.push(...node);
        continue;
      }
      if (node === void 0 || node === null) continue;
      const last = result2.at(-1);
      if (last && typeof last === "object" && typeof node === "object" && typeof last.text === "string" && typeof node.text === "string" && last.extra === void 0 && node.extra === void 0 && sameComponentStyle(last, node)) {
        last.text += node.text;
        continue;
      }
      result2.push(node);
    }
    return result2;
  }
  if (!component || typeof component !== "object") return component;
  const result = {};
  for (const [key, value] of Object.entries(component)) {
    result[key] = key === "extra" && Array.isArray(value) ? compactComponent(value) : value;
  }
  return result;
};
var substitutePlaceholders = (value, substitutes) => {
  let result = value;
  for (const [placeholder, replacement] of Object.entries(substitutes)) {
    if (typeof replacement !== "string") continue;
    result = result.split(placeholder).join(replacement);
  }
  return result;
};
var renderHoverEvent = (hoverEvent, context, substitutes) => {
  const result = { ...hoverEvent };
  if (typeof result.value === "string") result.value = substitutePlaceholders(result.value, substitutes);
  if (result.contents && typeof result.contents === "object") {
    const contents = renderFormat(result.contents, context);
    result.contents = contents;
  }
  return result;
};

// chipmunk.chipmunkmod/src/customChat.js
var parseJson = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return void 0;
  }
};
var getCustomChatFormat = () => {
  const configured = parseJson(getStringSetting("customChatFormat", ""));
  if (configured === void 0 || configured === null) return DEFAULT_CUSTOM_CHAT_FORMAT;
  return configured;
};
var isUnnecessaryCustomChat = (message) => {
  if (!getBoolSetting("customChatOnlyWhenNecessary", false)) return false;
  if (!message || message.length > 256) return false;
  for (const char of message) {
    if (char === "\xA7" || char === "\x7F" || char < " ") return false;
  }
  return true;
};
var shouldSendCustomChat = (message) => {
  if (!getBoolSetting("customChatEnabled", true)) return false;
  if (message.startsWith("/")) return false;
  if (isUnnecessaryCustomChat(message)) return false;
  if (!canUseGameMasterBlocks()) return false;
  return true;
};
var UUID_PATTERN = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
var getOwnUuid = () => {
  const bot = getBot();
  const candidates = [
    bot?.player?.uuid,
    bot?.players?.[bot?.username]?.uuid,
    bot?.entity?.uuid,
    bot?._client?.uuid
  ];
  for (const candidate of candidates) {
    if (candidate && UUID_PATTERN.test(String(candidate))) return String(candidate);
  }
  return "";
};
var buildTellrawCommand = (format, message) => {
  const bot = getBot();
  const component = compactComponent(renderFormat(format, {
    message: parseLegacyText(message),
    username: bot?.username ?? "",
    uuid: getOwnUuid(),
    rawMessage: message
  }));
  return `${coreIsKaboom() ? "minecraft:tellraw" : "tellraw"} @a ${JSON.stringify(component)}`;
};
var sendCustomChat = (message) => {
  const command = buildTellrawCommand(getCustomChatFormat(), message);
  if (coreRun(command)) return;
  if (!state.customChat.warned) {
    state.customChat.warned = true;
    printError("Custom chat needs the command core (creative + op). Sending plain chat instead.");
  }
  sendPlainChat(message);
};

// chipmunk.chipmunkmod/src/loops.js
var addLoop = (command, interval) => {
  const text = command.replace(/^\//, "");
  const id = state.loops.length;
  const timer = setInterval(() => {
    if (state.finished) return;
    if (coreRun(text)) return;
    sendCommand(text);
  }, interval);
  state.loops.push({ command: text, interval, timer });
  addTimer(timer, false);
  return id;
};
var removeLoop = (id) => {
  const loop = state.loops[id];
  if (!loop) return false;
  clearInterval(loop.timer);
  state.loops.splice(id, 1);
  return true;
};
var clearLoops = () => {
  for (const loop of state.loops) clearInterval(loop.timer);
  state.loops = [];
};

// chipmunk.chipmunkmod/src/music.js
var NBS_INSTRUMENTS = [
  "harp",
  "bass",
  "basedrum",
  "snare",
  "hat",
  "guitar",
  "flute",
  "bell",
  "chime",
  "xylophone",
  "iron_xylophone",
  "cow_bell",
  "didgeridoo",
  "bit",
  "banjo",
  "pling",
  "trumpet",
  "trumpet_exposed",
  "trumpet_weathered",
  "trumpet_oxidized"
];
var MUSIC_SELECTOR = "@a[tag=!nomusic,tag=!chipmunkmod_nomusic]";
var readNbsString = (view, bytes, cursor) => {
  const length = view.getInt32(cursor.offset, true);
  cursor.offset += 4;
  const text = new TextDecoder().decode(bytes.subarray(cursor.offset, cursor.offset + length));
  cursor.offset += length;
  return text;
};
var parseNbs = (bytes, fileName) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const cursor = { offset: 0 };
  const readByte = () => view.getUint8(cursor.offset++);
  const readShort = () => {
    const value = view.getInt16(cursor.offset, true);
    cursor.offset += 2;
    return value;
  };
  const readUnsignedShort = () => {
    const value = view.getUint16(cursor.offset, true);
    cursor.offset += 2;
    return value;
  };
  const readInt = () => {
    const value = view.getInt32(cursor.offset, true);
    cursor.offset += 4;
    return value;
  };
  let songLength = readShort();
  let format = 0;
  let vanillaInstrumentCount = 10;
  if (songLength === 0) format = readByte();
  if (format >= 1) vanillaInstrumentCount = readByte();
  if (format >= 3) songLength = readShort();
  const layerCount = readShort();
  const songName = readNbsString(view, bytes, cursor);
  readNbsString(view, bytes, cursor);
  readNbsString(view, bytes, cursor);
  readNbsString(view, bytes, cursor);
  const tempo = readShort();
  readByte();
  readByte();
  readByte();
  readInt();
  readInt();
  readInt();
  readInt();
  readInt();
  readNbsString(view, bytes, cursor);
  let loop = 0;
  let maxLoopCount = 0;
  let loopStartTick = 0;
  if (format >= 4) {
    loop = readByte();
    maxLoopCount = readByte();
    loopStartTick = readShort();
  }
  const nbsNotes = [];
  let tick = -1;
  while (cursor.offset + 4 <= bytes.length) {
    const tickJumps = readUnsignedShort();
    if (tickJumps === 0) break;
    tick += tickJumps;
    let layer = -1;
    for (; ; ) {
      const layerJumps = readShort();
      if (layerJumps === 0) break;
      layer += layerJumps;
      const instrument = readByte();
      const key = readByte();
      let velocity = 100;
      let panning = 100;
      let finePitch = 0;
      if (format >= 4) {
        velocity = readByte();
        panning = readByte();
        finePitch = readShort();
      }
      nbsNotes.push({ tick, layer, instrument, key, velocity, panning, finePitch });
    }
  }
  const layers = [];
  if (cursor.offset < bytes.length) {
    for (let i = 0; i < layerCount; i++) {
      const name = readNbsString(view, bytes, cursor);
      if (format >= 4) readByte();
      const volume = readByte();
      let stereo = 100;
      if (format >= 2) stereo = readByte();
      layers.push({ name, volume, stereo });
    }
  }
  const milliTime = (noteTick) => Math.floor(1e3 * noteTick * 100 / tempo);
  const notes = [];
  for (const nbsNote of nbsNotes) {
    if (nbsNote.instrument >= vanillaInstrumentCount) continue;
    const instrument = NBS_INSTRUMENTS[nbsNote.instrument];
    if (!instrument) continue;
    let key = (nbsNote.key * 100 + nbsNote.finePitch) / 100;
    while (key < 33) key += 12;
    while (key > 57) key -= 12;
    const pitch = key - 33;
    const layer = layers[nbsNote.layer] ?? { volume: 100, stereo: 100 };
    const volume = nbsNote.velocity * layer.volume / 1e4;
    let panning = nbsNote.panning;
    if (layer.stereo === 100 && panning !== 100) panning = panning;
    else if (panning === 100 && layer.stereo !== 100) panning = layer.stereo;
    else panning = (layer.stereo + panning) / 2;
    const x = (100 - panning) / 100;
    notes.push({ time: milliTime(nbsNote.tick), instrument, volume, pitch, x });
  }
  notes.sort((a, b) => a.time - b.time);
  return {
    name: songName.trim() || fileName,
    tempo,
    notes,
    length: notes.length ? notes[notes.length - 1].time + 50 : 0,
    loop: loop > 0,
    loopCount: maxLoopCount,
    loopPosition: milliTime(loopStartTick)
  };
};
var musicNoteCommand = (note) => {
  const sound = `block.note_block.${note.instrument}`;
  const pitch = Math.min(Math.max(0.5 * 2 ** (note.pitch / 12), 0.5), 2);
  const volume = Math.max(0, Math.min(note.volume, 1));
  return `execute as ${MUSIC_SELECTOR} at @s run playsound ${sound} record @s ^${note.x.toFixed(2)} ^0 ^0 ${volume.toFixed(2)} ${pitch.toFixed(2)}`;
};
var stopMusic = () => {
  state.music.playing = false;
  if (state.music.timer) clearTimeout(state.music.timer);
  state.music.timer = null;
};
var sendMusicCommand = (command) => {
  try {
    state.originalChat?.call(getBot(), `/${command}`);
  } catch (error) {
    console.warn("[chipmunkmod] music command failed", error);
  }
};
var startMusic = (song) => {
  stopMusic();
  state.music.playing = true;
  state.music.song = song;
  state.music.dropped = 0;
  const maxPerSecond = getNumberSetting("musicNoteRate", 18, 1, 20);
  let loopsDone = song.loop ? 0 : 1;
  const maxLoops = song.loop ? song.loopCount === 0 ? Number.POSITIVE_INFINITY : song.loopCount : 1;
  const playPass = (fromTime) => {
    const notes = fromTime > 0 ? song.notes.filter((note) => note.time >= fromTime) : song.notes;
    const startedAt = performance.now();
    let index = 0;
    let windowStart = 0;
    let sentInWindow = 0;
    const schedule = () => {
      if (!state.music.playing) return;
      const elapsed = performance.now() - startedAt;
      if (elapsed - windowStart >= 1e3) {
        windowStart = elapsed;
        sentInWindow = 0;
      }
      while (index < notes.length && notes[index].time - (fromTime > 0 ? fromTime : 0) <= elapsed) {
        const note = notes[index++];
        if (sentInWindow >= maxPerSecond) {
          state.music.dropped++;
          continue;
        }
        sendMusicCommand(musicNoteCommand(note));
        sentInWindow++;
      }
      if (index >= notes.length) {
        loopsDone++;
        if (song.loop && loopsDone < maxLoops) {
          return playPass(song.loopPosition);
        }
        state.music.playing = false;
        state.music.song = null;
        return;
      }
      state.music.timer = setTimeout(schedule, 15);
    };
    schedule();
  };
  playPass(0);
};
var loadSongFromUrl = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download the song: ${response.status} ${response.statusText}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  return parseNbs(bytes, url.split("/").pop() || "song");
};

// chipmunk.chipmunkmod/src/bot.js
var addBotListener = (bot, event, handler) => {
  if (typeof bot.on !== "function") return;
  bot.on(event, handler);
  state.listeners.push({ bot, event, handler });
};
var onChatMessage = (message) => {
  verifierNoteLine(message);
  stripAttestationFromMessage(message);
  const text = String(message ?? "");
  if (!text) return;
  const skin = getStringSetting("autoSkinUsername", "off");
  const prefix = getStringSetting("autoPrefix", "off");
  if (text === "Successfully enabled CommandSpy") state.selfCare.isCommandSpyEnabled = true;
  else if (text === "Successfully disabled CommandSpy") state.selfCare.isCommandSpyEnabled = false;
  else if (text === `Successfully set your skin to ${skin}'s`) state.selfCare.hasSkin = true;
  else if (text === "Successfully removed your skin" || text.startsWith("Successfully set your skin to ")) state.selfCare.hasSkin = false;
  else if (text === `You now have the tag: ${prefix}` || text === "Something went wrong while saving the prefix. Please check console.") state.selfCare.hasPrefix = true;
  else if (text.startsWith("You no longer have a tag") || text.startsWith("You now have the tag: ")) state.selfCare.hasPrefix = false;
  else if (/you are now a server operator|you are now op|made .* a server operator/i.test(text)) state.opKnown = true;
  else if (/you are no longer a server operator|you are no longer op/i.test(text)) state.opKnown = false;
};
var onBotEnd = () => {
  verifierStop();
  bridgeReset();
  stopRainbowName();
  stopMusic();
  coreStop();
  selfCareCleanup();
  clearLoops();
  state.opKnown = false;
  state.serverCommands = null;
};
var patchedChat = function(message, ...args) {
  if (typeof message !== "string") return state.originalChat.apply(this, [message, ...args]);
  const commandMatch = /^\/gamemode\s+(\w+)/.exec(message);
  if (commandMatch) {
    const requested = commandMatch[1].toLowerCase();
    if (["creative", "survival", "adventure", "spectator"].includes(requested)) state.selfCare.targetGameMode = requested;
    return state.originalChat.apply(this, [message, ...args]);
  }
  const prefix = getCommandPrefix();
  if (prefix && message.startsWith(prefix)) {
    if (message.startsWith(prefix + prefix)) return state.originalChat.apply(this, [message.slice(prefix.length), ...args]);
    runClientCommand(message.slice(prefix.length));
    return;
  }
  if (bridgeShouldIntercept(message)) {
    void bridgeSendCommand(message);
    return;
  }
  if (getBoolSetting("chatAttestation", false) && !message.startsWith("/")) {
    const bot = this;
    void sendAttestedChat(message).catch((error) => console.warn("[chipmunkmod] chat attestation failed", error)).finally(() => {
      if (shouldSendCustomChat(message)) sendCustomChat(message);
      else state.originalChat?.apply(bot, [message, ...args]);
    });
    return;
  }
  if (shouldSendCustomChat(message)) {
    sendCustomChat(message);
    return;
  }
  return state.originalChat.apply(this, [message, ...args]);
};
var detachFromBot = () => {
  for (const { bot: bot2, event, handler } of state.listeners) {
    try {
      bot2.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[chipmunkmod] could not remove listener", event, error);
    }
  }
  state.listeners = [];
  for (const { client, event, handler } of state.clientListeners) {
    try {
      client.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[chipmunkmod] could not remove client listener", event, error);
    }
  }
  state.clientListeners = [];
  verifierStop();
  bridgeReset();
  const bot = state.attachedBot;
  if (bot) uninstallTabComplete(bot);
  if (bot) uninstallMessageFilter(bot);
  if (bot && state.originalChat && bot.chat === patchedChat) bot.chat = state.originalChat;
  state.attachedBot = null;
  state.originalChat = null;
};
var attachToBot = (bot) => {
  if (!bot || typeof bot.chat !== "function") return;
  if (state.attachedBot === bot) return;
  detachFromBot();
  state.attachedBot = bot;
  state.originalChat = bot.chat;
  bot.chat = patchedChat;
  installMessageFilter(bot);
  addBotListener(bot, "chipmunkmod:message", onChatMessage);
  addBotListener(bot, "chipmunkmod:message", handleSuggestionsMessage);
  addBotListener(bot, "spawn", verifierStart);
  addBotListener(bot, "game", verifierStart);
  bridgeBind(bot._client);
  addBotListener(bot, "spawn", bridgeStart);
  addBotListener(bot, "game", bridgeStart);
  addTimer(setInterval(() => {
    if (!state.bridge.registered) bridgeStart();
  }, 5e3));
  addBotListener(bot, "actionBar", handleActionBar);
  addBotListener(bot, "end", onBotEnd);
  addBotListener(bot, "physicsTick", coreResetIfNeeded);
  const client = bot._client;
  if (client && typeof client.on === "function") {
    client.on("declare_commands", handleDeclareCommands);
    state.clientListeners.push({ client, event: "declare_commands", handler: handleDeclareCommands });
  }
  state.serverCommands = null;
  resetSuggestions();
  installTabComplete(bot);
  state.core.enabled = getBoolSetting("commandCore", true);
  coreInit();
  selfCareCleanup();
  addTimer(setInterval(selfCareTick, 1e3));
  addTimer(setInterval(() => {
    if (!state.suggestions.received) requestSuggestions();
  }, suggestionsRetryInterval()));
  selfCareTick();
};

// chipmunk.chipmunkmod/src/commands/attest.js
var VERDICT_COLOURS = {
  [STATUS.VERIFIED]: "green",
  [STATUS.UNCLAIMED]: "yellow",
  [STATUS.UNKNOWN_KEY]: "gold",
  [STATUS.INVALID]: "red",
  [STATUS.EXPIRED]: "red",
  [STATUS.REPLAYED]: "red"
};
var ago = (ms) => {
  if (!ms) return "never";
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1e3));
  if (seconds < 90) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  return minutes < 90 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`;
};
var verdictLine = (record) => {
  const who = record.claimed?.length ? record.claimed[0] : "nobody";
  const text = record.text.length > 70 ? `${record.text.slice(0, 70)}...` : record.text;
  return { text: `${record.status} (${who}) ${ago(record.at)}: ${text}`, color: VERDICT_COLOURS[record.status] ?? "gray" };
};
var printVerifierSummary = () => {
  const summary = verifierSummary();
  printChat(`Attestation verification: ${summary.enabled ? "on" : "off"}`);
  printChat({
    text: `Channel: chat-attestation/v1:stream, ${summary.registered ? "registered" : "not registered"} | manifest keys: ${summary.keys} (loaded ${ago(summary.loadedAt)})`,
    color: "gray"
  });
  printChat({
    text: `Payloads: ${summary.payloads} | verified ${summary.verified} | unclaimed ${summary.unclaimed} | unknown key ${summary.unknownKey} | invalid ${summary.invalid} | expired ${summary.expired} | replayed ${summary.replayed} | unreadable ${summary.undecodable}`,
    color: "gray"
  });
  if (!summary.handshaked) {
    printChat({ text: "The extras channels were not registered on this connection, so nothing can be relayed.", color: "red" });
  } else if (!summary.payloads) {
    printChat({ text: "Channel registered, but this server relays no payloads: every line is unsigned here.", color: "gray" });
  } else if (summary.keys && summary.verified === 0) {
    printChat({ text: "Payloads arrive but none verify: the manifest does not carry these keys.", color: "yellow" });
  }
  printChat({ text: `Manifest: ${verifierManifestUrl()}`, color: "gray" });
};
var registerAttestCommand = () => {
  registerCommand("attest", ".attest [status|enable|disable|key <base64>|reset|verify [player]|keys [filter]|reload|manifest <url>]", "Sign your chat, and check other players' signatures", async (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/);
    switch ((subcommand || "status").toLowerCase()) {
      case "status": {
        const enabled = getBoolSetting("chatAttestation", false);
        const attestation = await getAttestation();
        printChat(`Chat attestation is ${enabled ? "on" : "off"}`);
        printChat({
          text: "Delivery: extras:message over chat-attestation/v1:stream (chat text stays as typed)",
          color: "gray"
        });
        printChat({ text: `Public key: ${bytesToBase64(attestation.publicKey)}`, color: "gray" });
        printChat({ text: "Publish it in a key manifest (key_to_claims) so other clients can verify you.", color: "gray" });
        return;
      }
      case "enable":
        state.settings.chatAttestation = true;
        return printChat("Chat attestation is now on");
      case "disable":
        state.settings.chatAttestation = false;
        return printChat("Chat attestation is now off");
      case "key": {
        const value = rest.join(" ").trim();
        if (!value) return printError("Usage: .attest key <base64 seed or PKCS#8 private key>");
        const seed = parseAttestationKey(value);
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed));
        state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false };
        const attestation = await getAttestation();
        state.settings.chatAttestation = true;
        return printChat({ text: `Imported attestation key. Public key: ${bytesToBase64(attestation.publicKey)}`, color: "green" });
      }
      case "reset": {
        if (!storageGet(ATTESTATION_SEED_KEY)) return printChat("There is no attestation key stored yet");
        const seed = globalThis.crypto.getRandomValues(new Uint8Array(32));
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed));
        state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false };
        const attestation = await getAttestation();
        return printChat({ text: `Generated a new attestation key: ${bytesToBase64(attestation.publicKey)}`, color: "green" });
      }
      case "verify": {
        const name = rest.join(" ").trim();
        if (!name) return printVerifierSummary();
        const records = verifierRecentFor(name);
        if (!records.length) {
          return printChat({ text: `No signed lines from ${name} yet. .attest verify shows the counters.`, color: "gray" });
        }
        printChat(`Signed lines from ${name}:`);
        for (const record of records) printChat(verdictLine(record));
        return;
      }
      case "keys": {
        const keys = verifierKeys(rest.join(" "));
        if (!keys.length) {
          return printChat({ text: "No manifest keys loaded. .attest reload fetches them.", color: "gray" });
        }
        printChat(`Manifest keys (${keys.length}):`);
        for (const entry of keys.slice(0, 12)) {
          printChat({ text: `${entry.hex.slice(0, 8)} ${entry.claims.join(", ") || "(no name claimed)"}`, color: "aqua" });
        }
        if (keys.length > 12) printChat({ text: `... and ${keys.length - 12} more`, color: "gray" });
        return;
      }
      case "reload": {
        const loaded = await verifierLoad(true);
        return printChat(loaded ? `Reloaded ${loaded} key(s) from ${verifierManifestUrl()}` : "No manifest could be read");
      }
      case "manifest": {
        const url = rest.join(" ").trim();
        if (!url) return printChat({ text: `Manifest: ${verifierManifestUrl()}`, color: "gray" });
        state.settings.attestationManifestUrl = url;
        const loaded = await verifierLoad(true);
        return printChat(loaded ? `Reloaded ${loaded} key(s) from ${url}` : `Could not read ${url}`);
      }
      default:
        return printError("Usage: .attest [status|enable|disable|key <base64>|reset|verify [player]|keys [filter]|reload|manifest <url>]");
    }
  });
};

// chipmunk.chipmunkmod/src/commands/autoprefix.js
var registerAutoprefixCommand = () => {
  registerCommand("autoprefix", ".autoprefix <prefix|off>", "Keep a server prefix tag on your name", (raw) => {
    const prefix = raw.trim();
    if (!prefix) return printError("Usage: .autoprefix <prefix|off>");
    state.settings.autoPrefix = prefix;
    if (prefix.toLowerCase() === "off") return printChat("Successfully disabled auto prefix");
    state.selfCare.hasPrefix = false;
    printChat(`Set your prefix to: ${prefix}`);
  });
};

// chipmunk.chipmunkmod/src/commands/autoskin.js
var registerAutoskinCommand = () => {
  registerCommand("autoskin", ".autoskin <username|off>", "Keep a skin applied through /skin", (raw) => {
    const username = raw.trim();
    if (!username) return printError("Usage: .autoskin <username|off>");
    state.settings.autoSkinUsername = username;
    if (username.toLowerCase() === "off") return printChat("Successfully disabled auto skin");
    state.selfCare.hasSkin = false;
    printChat(`Set your auto skin username to: ${username}`);
  });
};

// chipmunk.chipmunkmod/src/commands/cloop.js
var registerCloopCommand = () => {
  registerCommand("cloop", ".cloop add <interval> <command> | remove <id> | clear | list", "Loop a server command", (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/);
    switch ((subcommand ?? "list").toLowerCase()) {
      case "add": {
        const interval = Number.parseInt(rest.shift() ?? "", 10);
        const command = rest.join(" ");
        if (!Number.isFinite(interval) || interval <= 0 || !command) {
          return printError("Usage: .cloop add <interval in ms> <command>");
        }
        const clamped = Math.min(Math.max(interval, 50), 36e5);
        const id = addLoop(command.replace(/^\//, ""), clamped);
        return printChat(`Successfully created a loop for command '${command}' with id ${id}`);
      }
      case "remove": {
        const id = Number.parseInt(rest[0] ?? "", 10);
        if (!Number.isInteger(id) || id < 0 || id >= state.loops.length) return printError(`Invalid cloop id: ${rest[0]}`);
        removeLoop(id);
        return printChat(`Successfully removed loop with id ${id}`);
      }
      case "clear":
        clearLoops();
        return printChat("Successfully cleared all command loops");
      case "list": {
        if (!state.loops.length) return printChat("No command loops are currently running");
        for (const [id, loop] of state.loops.entries()) {
          printChat({ text: `${id}: ${loop.command} (${loop.interval})`, color: "gray" });
        }
        return;
      }
      default:
        return printError("Usage: .cloop add <interval> <command> | remove <id> | clear | list");
    }
  });
};

// chipmunk.chipmunkmod/src/commands/core.js
var USAGE = ".core run|runTracked <command> | refill | move | runFillCommand <true|false> | status | on | off | clear";
var registerCoreCommand = () => {
  registerCommand(
    "core",
    USAGE,
    "Run commands longer than chat allows through command blocks",
    (raw) => {
      const [subcommand, ...rest] = raw.trim().split(/\s+/);
      const argument = rest.join(" ").trim();
      switch ((subcommand || "status").toLowerCase()) {
        // CoreCommand.run
        case "run": {
          if (!argument) return printError("Usage: .core run <command>");
          if (!state.core.enabled) return printError("The core is off: run .core on first");
          if (!coreRun(argument)) return printError("The core could not run that command (needs creative + op)");
          return;
        }
        // CoreCommand.runTracked: print the command block's LastOutput
        case "runtracked": {
          if (!argument) return printError("Usage: .core runTracked <command>");
          if (!state.core.enabled) return printError("The core is off: run .core on first");
          void coreRunTracked(argument).then(corePrintLastOutput);
          return;
        }
        // CoreCommand.refill
        case "refill":
          void coreRefill();
          return;
        // CoreCommand.move
        case "move": {
          const position = getBot()?.entity?.position;
          if (!position) return printError("The core needs a loaded world position");
          coreMove(position);
          return;
        }
        // CoreCommand.runFillCommand
        case "runfillcommand": {
          const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? "");
          state.core.runFillCommand = enabled;
          return printChat(`Running fill commands is now ${enabled ? "enabled" : "disabled"}`);
        }
        // MCraft extras for this port
        case "on": {
          if (!coreCanUse()) return printError("The core needs creative mode (and op for command blocks)");
          state.core.enabled = true;
          coreInit();
          return printChat("Core on");
        }
        case "off":
          coreClear();
          state.core.enabled = false;
          return printChat("Core off");
        case "clear":
          coreClear();
          return printChat("Core cleared");
        case "status": {
          const status = coreStatus();
          printChat(
            `Core: ${status.enabled ? "on" : "off"} | ready: ${status.ready ? "yes" : "no"} | blocks: ${status.blocks} | queued: ${status.queued} | kaboom: ${status.kaboom ? "yes" : "no"}`
          );
          printChat({
            text: `Creative: ${status.available ? "yes" : "no"} | fill commands: ${status.runFillCommand ? "on" : "off"} | area filled: ${status.areaFilled ? "yes" : "no"} | origin: ${status.origin ? `${status.origin.x} ${status.origin.y} ${status.origin.z}` : "none"}`,
            color: "gray"
          });
          if (status.lastError) printError(`Core: ${status.lastError}`);
          return;
        }
        case "place":
          void corePlaceArea().catch((error) => printError(`Core: ${error?.message ?? error}`));
          return;
        default:
          return printError(`Usage: ${USAGE}`);
      }
    }
  );
};

// chipmunk.chipmunkmod/src/commands/customchat.js
var registerCustomchatCommand = () => {
  registerCommand("customchat", ".customchat enabled|onlyUseWhenNecessary <true|false> | format <json>", "Configure custom chat", (raw) => {
    const [option, ...rest] = raw.trim().split(/\s+/);
    switch ((option ?? "").toLowerCase()) {
      case "enabled": {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? "");
        state.settings.customChatEnabled = enabled;
        state.customChat.tellrawBlocked = false;
        return printChat(`Custom chat is now ${enabled ? "on" : "off"}`);
      }
      case "onlyusewhennecessary": {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? "");
        state.settings.customChatOnlyWhenNecessary = enabled;
        return printChat(enabled ? "Custom chat now only gets used when necessary" : "Custom chat now always get used");
      }
      case "format": {
        const format = rest.join(" ");
        if (parseJson(format) === void 0) return printError("The format must be a JSON text component");
        state.settings.customChatFormat = format;
        return printChat({ text: "Set the custom chat format to:", color: "gray" });
      }
      default:
        return printError("Usage: .customchat enabled|onlyUseWhenNecessary <true|false> | format <json>");
    }
  });
};

// chipmunk.chipmunkmod/src/commands/eval.js
var registerEvalCommand = () => {
  registerCommand("eval", ".eval <javascript>", "Evaluate JavaScript in this client (bot is in scope)", (raw) => {
    const code = raw.trim();
    if (!code) return printError("Usage: .eval <javascript>");
    const bot = getBot();
    const api = {
      bot,
      state,
      sendCommand,
      printChat,
      settings: state.settings,
      core: { run: coreRun, status: coreStatus, place: corePlaceArea, clear: coreClear }
    };
    let value;
    try {
      value = new Function("api", "bot", `return (${code})`)(api, bot);
    } catch (error) {
      if (!(error instanceof SyntaxError)) return printError(String(error?.message ?? error));
      try {
        new Function("api", "bot", code)(api, bot);
        return printChat({ text: "Executed.", color: "green" });
      } catch (inner) {
        return printError(String(inner?.message ?? inner));
      }
    }
    Promise.resolve(value).then((result) => printChat({ text: String(result), color: "green" })).catch((error) => printError(String(error?.message ?? error)));
  });
};

// chipmunk.chipmunkmod/src/commands/help.js
var registerHelpCommand = () => {
  registerCommand("help", ".help [command]", "List client commands", (raw) => {
    const search = raw.trim().toLowerCase();
    if (search) {
      const command = state.commands.get(search);
      if (!command) return printError(`Unknown client command: ${search}`);
      return printChat({ text: `${command.usage} \u2014 ${command.description}`, color: "gray" });
    }
    printChat({ text: "ChipmunkMod client commands:", color: "green" });
    for (const [, command] of [...state.commands.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      printChat({ text: `${command.usage} \u2014 ${command.description}`, color: "gray" });
    }
  });
};

// chipmunk.chipmunkmod/src/commands/item.js
var registerItemCommand = () => {
  registerCommand("item", ".item <item> [count]", "Replace your held item", (raw) => {
    const [spec, count] = raw.trim().split(/\s+/);
    if (!spec) return printError("Usage: .item <item[with components]> [count]");
    const slot = getBot()?.quickBarSlot ?? 0;
    const amount = Number.parseInt(count ?? "1", 10);
    const total = Number.isFinite(amount) && amount > 0 ? Math.min(amount, 64) : 1;
    sendCommand(`item replace entity @s hotbar.${slot} with ${spec} ${total}`);
    printChat(`Replaced your held item with ${total} ${spec}`);
  });
};

// chipmunk.chipmunkmod/src/commands/music.js
var registerMusicCommand = () => {
  registerCommand("music", ".music play <url> | stop | status", "Play an NBS song with /playsound", (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/);
    switch ((subcommand || "status").toLowerCase()) {
      case "play": {
        const url = rest.join(" ").trim();
        if (!url) return printError("Usage: .music play <nbs url>");
        printChat(`Loading ${url}...`);
        return loadSongFromUrl(url).then((song) => {
          if (!song.notes.length) throw new Error("The song has no playable notes");
          startMusic(song);
          printChat(`Now playing ${song.name} (${song.notes.length} notes)`);
        }).catch((error) => printError(`Failed to play song: ${error?.message ?? error}`));
      }
      case "stop":
        if (!state.music.playing) return printChat("Nothing is playing");
        stopMusic();
        return printChat("Stopped the song");
      case "status":
        if (!state.music.playing) return printChat("Nothing is playing");
        return printChat(`Playing ${state.music.song?.name ?? "a song"} (${state.music.dropped} notes dropped for rate limiting)`);
      default:
        return printError("Usage: .music play <url> | stop | status");
    }
  });
};

// chipmunk.chipmunkmod/src/commands/prefix.js
var registerPrefixCommand = () => {
  registerCommand("prefix", ".prefix <newPrefix>", "Change the client command prefix", (raw) => {
    const prefix = raw.trim();
    if (!prefix) return printError("Usage: .prefix <newPrefix>");
    state.settings.commandPrefix = prefix;
    printChat(`Set the command prefix to: ${prefix}`);
  });
};

// chipmunk.chipmunkmod/src/commands/rainbowname.js
var registerRainbownameCommand = () => {
  registerCommand("rainbowname", ".rainbowname enabled <true|false> | setName <name>", "Animate your name colors", (raw) => {
    const [option, ...rest] = raw.trim().split(/\s+/);
    switch ((option ?? "").toLowerCase()) {
      case "enabled": {
        const enabled = /^(true|on|yes|1)$/i.test(rest[0] ?? "");
        if (enabled) {
          startRainbowName();
          return printChat("Rainbow name is now enabled");
        }
        stopRainbowName();
        return printChat("Rainbow name is now disabled");
      }
      case "setname": {
        const name = rest.join(" ");
        if (!name) return printError("Usage: .rainbowname setName <name>");
        state.rainbow.displayName = name;
        return printChat(`Set the display name to: ${name}`);
      }
      default:
        return printError("Usage: .rainbowname enabled <true|false> | setName <name>");
    }
  });
};

// chipmunk.chipmunkmod/src/commands/reloadconfig.js
var registerReloadConfigCommand = () => {
  registerCommand("reloadconfig", ".reloadconfig", "Reload the core area and the custom chat settings", () => {
    try {
      const settings = state.mod?.settings ?? state.mod?.getSettings?.();
      if (settings && typeof settings === "object") state.settings = settings;
      coreReloadFromConfig();
      state.customChat.tellrawBlocked = false;
      state.customChat.warned = false;
      printChat("Successfully reloaded the config");
    } catch (error) {
      printError("Could not load config, check the console for the stacktrace");
      console.error("[chipmunkmod] could not reload the config", error);
    }
  });
};

// chipmunk.chipmunkmod/src/commands/rtp.js
var RANGE = 1e7;
var HEIGHT = 100;
var registerRtpCommand = () => {
  registerCommand("rtp", ".rtp", "Teleport yourself to a random spot far away", () => {
    const target = getBot()?.username;
    if (!target) return printError("No target.");
    const x = Math.floor(Math.random() * RANGE);
    const z = Math.floor(Math.random() * RANGE);
    printChat(`Teleporting ${target} to ${x} ${HEIGHT} ${z}`);
    sendCommand(`tp ${target} ${x} ${HEIGHT} ${z}`);
  });
};

// chipmunk.chipmunkmod/src/commands/say.js
var registerSayCommand = () => {
  registerCommand("say", ".say <message>", "Send a chat message without custom chat", (raw) => {
    if (!raw) return printError("Usage: .say <message>");
    sendPlainChat(raw);
  });
};

// chipmunk.chipmunkmod/src/commands/selfcare.js
var registerSelfcareCommand = () => {
  registerCommand("selfcare", ".selfcare op|gamemode|cspy <true|false>", "Toggle self care modules", (raw) => {
    const [module, value] = raw.trim().split(/\s+/);
    if (!module) return printError("Usage: .selfcare op|gamemode|cspy <true|false>");
    const enabled = /^(true|on|yes|1)$/i.test(value ?? "");
    const key = { op: "selfCareOp", gamemode: "selfCareGameMode", cspy: "selfCareCspy" }[module.toLowerCase()];
    if (!key) return printError(`Unknown self care module: ${module}`);
    state.settings[key] = enabled;
    printChat(`The ${module.toLowerCase()} self care is now ${enabled ? "enabled" : "disabled"}`);
  });
};

// chipmunk.chipmunkmod/src/commands/sit.js
var NAME = /^[A-Za-z0-9_]{1,16}$/;
var tagFor = (name) => `chipmunkmod_sit_${name.toLowerCase()}`;
var registerSitCommand = () => {
  registerCommand("sit", ".sit [player|stop]", "Sit on an invisible interaction entity", (raw, args) => {
    const asked = (args[0] ?? "").trim();
    const stop = asked.toLowerCase() === "stop";
    const target = stop ? (args[1] ?? "").trim() || getBot()?.username || "" : asked || getBot()?.username || "";
    if (!target) return printError("No target.");
    if (!NAME.test(target)) return printError("That is not a Minecraft name.");
    const tag = tagFor(target);
    if (stop) {
      sendCommand(`ride ${target} dismount`);
      sendCommand(`execute at ${target} run kill @e[type=minecraft:interaction,tag=${tag},limit=1,sort=nearest]`);
      return printChat(`${target} is up.`);
    }
    sendCommand(`execute at ${target} run summon minecraft:interaction ~ ~ ~ {Tags:["${tag}"],width:0.0f,height:0.0f}`);
    sendCommand(`execute at ${target} run ride ${target} mount @e[type=minecraft:interaction,tag=${tag},limit=1,sort=nearest]`);
    return printChat(`${target} sits.`);
  });
};

// chipmunk.chipmunkmod/src/commands/suggestions.js
var USAGE2 = ".suggestions [status|request|list]";
var registerSuggestionsCommand = () => {
  registerCommand("suggestions", USAGE2, "ChomeNS bot command suggestions (Tab completion)", (raw) => {
    const [subcommand] = raw.trim().split(/\s+/);
    switch ((subcommand || "status").toLowerCase()) {
      case "request": {
        if (!state.suggestions.botSelector) return printError("No ChomeNS bot selector yet: the bot has not spoken on this server.");
        if (!requestSuggestions()) return printError("Could not ask the bot for its commands");
        return printChat("Requested the bot command list");
      }
      case "list": {
        const { commands } = state.suggestions;
        if (!commands.length) return printError("No bot commands yet");
        for (const command of commands) {
          printChat({
            text: `${botPrefix()}${command.name} (${command.trustLevel}${command.aliases.length ? `, aliases: ${command.aliases.join(", ")}` : ""})`,
            color: "gray"
          });
        }
        return;
      }
      default:
        printSuggestionsStatus();
    }
  });
};

// chipmunk.chipmunkmod/src/commands/test.js
var registerTestCommand = () => {
  registerCommand("test", ".test", "Print a test message", () => {
    printChat("Hello, world!");
  });
};

// chipmunk.chipmunkmod/src/crypto/md5.js
var SHIFTS = [
  7,
  12,
  17,
  22,
  7,
  12,
  17,
  22,
  7,
  12,
  17,
  22,
  7,
  12,
  17,
  22,
  5,
  9,
  14,
  20,
  5,
  9,
  14,
  20,
  5,
  9,
  14,
  20,
  5,
  9,
  14,
  20,
  4,
  11,
  16,
  23,
  4,
  11,
  16,
  23,
  4,
  11,
  16,
  23,
  4,
  11,
  16,
  23,
  6,
  10,
  15,
  21,
  6,
  10,
  15,
  21,
  6,
  10,
  15,
  21,
  6,
  10,
  15,
  21
];
var CONSTANTS = new Int32Array(64);
for (let i = 0; i < 64; i += 1) {
  CONSTANTS[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
}
var rotateLeft = (value, count) => value << count | value >>> 32 - count;
var md52 = (bytes) => {
  const bitLength = bytes.length * 8;
  const padded = new Uint8Array(((bytes.length + 8 >>> 6) + 1) * 64);
  padded.set(bytes);
  padded[bytes.length] = 128;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, bitLength >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bitLength / 4294967296), true);
  let a0 = 1732584193;
  let b0 = 4023233417 | 0;
  let c0 = 2562383102 | 0;
  let d0 = 271733878;
  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = new Int32Array(16);
    for (let i = 0; i < 16; i += 1) words[i] = view.getInt32(offset + i * 4, true);
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;
    for (let i = 0; i < 64; i += 1) {
      let f;
      let g;
      if (i < 16) {
        f = b & c | ~b & d;
        g = i;
      } else if (i < 32) {
        f = d & b | ~d & c;
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = 7 * i % 16;
      }
      const temp = d;
      d = c;
      c = b;
      const sum = a + f + CONSTANTS[i] + words[g] | 0;
      b = b + rotateLeft(sum, SHIFTS[i]) | 0;
      a = temp;
    }
    a0 = a0 + a | 0;
    b0 = b0 + b | 0;
    c0 = c0 + c | 0;
    d0 = d0 + d | 0;
  }
  const digest = new Uint8Array(16);
  const digestView = new DataView(digest.buffer);
  digestView.setInt32(0, a0, true);
  digestView.setInt32(4, b0, true);
  digestView.setInt32(8, c0, true);
  digestView.setInt32(12, d0, true);
  return digest;
};

// chipmunk.chipmunkmod/src/uuid.js
var encoder4 = new TextEncoder();
var offlineUuid = (name) => {
  const digest = md52(encoder4.encode(`OfflinePlayer:${name}`));
  digest[6] = digest[6] & 15 | 48;
  digest[8] = digest[8] & 63 | 128;
  const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
var normalizeUuid = (uuid) => {
  const hex = String(uuid ?? "").trim().toLowerCase().replace(/[^0-9a-f]/g, "");
  if (hex.length !== 32) return null;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

// chipmunk.chipmunkmod/src/commands/uuid.js
var NAME2 = /^[A-Za-z0-9_]{1,16}$/;
var findPlayer = (name) => {
  const bot = getBot();
  const lower = name.toLowerCase();
  if (String(bot?.username ?? "").toLowerCase() === lower) {
    return bot?.player ?? bot?.players?.[bot?.username] ?? null;
  }
  for (const [playerName, player] of Object.entries(bot?.players ?? {})) {
    if (playerName.toLowerCase() === lower) return player;
  }
  return null;
};
var registerUuidCommand = () => {
  registerCommand("uuid", ".uuid [name]", "Resolve a player name to its known and offline-mode UUIDs", (raw, args) => {
    const name = (args[0] ?? "").trim() || getBot()?.username || "";
    if (!name) return printError("Usage: .uuid [name]");
    if (!NAME2.test(name)) return printError("That is not a Minecraft name.");
    const known = normalizeUuid(findPlayer(name)?.uuid);
    const derived = offlineUuid(name);
    const parts = [`known: ${known ?? "unknown"}`, `offline: ${derived}`];
    if (known && known !== derived) parts.push("(online-mode account: offline UUID differs)");
    printChat(`${name} \u2014 ${parts.join(" | ")}`);
  });
};

// chipmunk.chipmunkmod/src/commands/validate.js
var registerValidateCommand = () => {
  registerCommand("validate", ".validate hbot|sbot|chomens|nitori|qilk|nbot|kittycorp <command>", "Validate a bot command", (raw) => {
    const [schemeName, ...rest] = raw.trim().split(/\s+/);
    const scheme = BOT_SCHEMES[String(schemeName).toLowerCase()];
    const command = rest.join(" ");
    if (!scheme || !command) return printError("Usage: .validate <bot> <command>");
    Promise.resolve().then(() => scheme(command)).catch((error) => printError(String(error?.message ?? error)));
  });
};

// chipmunk.chipmunkmod/src/commands/index.js
var registerCommands = () => {
  registerHelpCommand();
  registerPrefixCommand();
  registerSayCommand();
  registerCloopCommand();
  registerAutoprefixCommand();
  registerAutoskinCommand();
  registerSelfcareCommand();
  registerCustomchatCommand();
  registerRainbownameCommand();
  registerAttestCommand();
  registerMusicCommand();
  registerCoreCommand();
  registerEvalCommand();
  registerItemCommand();
  registerSitCommand();
  registerRtpCommand();
  registerUuidCommand();
  registerValidateCommand();
  registerSuggestionsCommand();
  registerTestCommand();
  registerReloadConfigCommand();
};

// chipmunk.chipmunkmod/src/main.js
function chipmunkmod(mod, context) {
  if (state) chipmunkmodDeactivate();
  setState(createState());
  state.mod = mod;
  state.settings = context?.settings ?? {};
  registerCommands();
  const tryAttach = () => {
    if (state.finished) return;
    const bot = getBot();
    if (bot) attachToBot(bot);
  };
  const customEvents = globalThis.customEvents;
  if (customEvents && typeof customEvents.on === "function") {
    const onBotCreated = () => {
      tryAttach();
    };
    customEvents.on("mineflayerBotCreated", onBotCreated);
    state.lifecycleListeners.push({ customEvents, event: "mineflayerBotCreated", handler: onBotCreated });
    const onGameLoaded = () => tryAttach();
    customEvents.on("gameLoaded", onGameLoaded);
    state.lifecycleListeners.push({ customEvents, event: "gameLoaded", handler: onGameLoaded });
  }
  tryAttach();
  console.log("[chipmunkmod] loaded");
}
function chipmunkmodDeactivate() {
  if (!state) return;
  state.finished = true;
  try {
    stopRainbowName();
  } catch (error) {
    console.warn("[chipmunkmod] rainbow cleanup failed", error);
  }
  try {
    stopMusic();
  } catch (error) {
    console.warn("[chipmunkmod] music cleanup failed", error);
  }
  try {
    coreStop();
  } catch (error) {
    console.warn("[chipmunkmod] core cleanup failed", error);
  }
  clearLoops();
  clearTimers();
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[chipmunkmod] could not remove lifecycle listener", event, error);
    }
  }
  state.lifecycleListeners = [];
  detachFromBot();
  state.commandQueue = [];
  setState(null);
}
export {
  chipmunkmodDeactivate,
  chipmunkmodDeactivate as deactivate,
  chipmunkmod as default
};
