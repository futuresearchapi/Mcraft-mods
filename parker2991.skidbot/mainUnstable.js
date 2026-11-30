// GENERATED FILE: do not edit. Built from parker2991.skidbot/src by `npm run build`.

// parker2991.skidbot/src/storage.js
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

// parker2991.skidbot/src/crypto/ed25519.js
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

// parker2991.skidbot/src/crypto/sha3.js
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

// parker2991.skidbot/src/constants.js
var DEFAULT_COMMAND_PREFIX = "c.";
var CORE_AREA = {
  start: { x: 0, y: 0, z: 0 },
  end: { x: 15, y: 0, z: 15 }
};
var CORE_COMMAND_LIMIT = 32767;
var MAX_SERVER_COMMAND_LENGTH = 256;
var commandFits = (command) => command.length + 1 <= MAX_SERVER_COMMAND_LENGTH;
var MODE_AUTO = 1;
var FLAG_AUTOMATIC = 4;
var HIDDEN_TRANSLATION_KEYS = /* @__PURE__ */ new Set([
  "advMode.setCommand.success",
  "advMode.notAllowed",
  "multiplayer.message_not_delivered"
]);

// parker2991.skidbot/src/state.js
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
    lastError: ""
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
    cooldowns: {}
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
    wrappedTabComplete: null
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
    warned: false
  }
});

// parker2991.skidbot/src/settings.js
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

// parker2991.skidbot/src/output.js
var getBot = () => {
  const bot = globalThis.bot;
  return bot && typeof bot === "object" ? bot : null;
};
var hasInfiniteMaterials = () => {
  const bot = getBot();
  const gameMode = bot?.game?.gameMode ?? state.gameMode;
  return gameMode === "creative" || gameMode === 1;
};
var canUseGameMasterBlocks = () => {
  if (hasInfiniteMaterials()) return true;
  if (state.selfCare.opLevel >= 2) return true;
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
    console.log("[skidbot]", typeof payload === "string" ? payload : JSON.stringify(payload));
  }
};
var printError = (message) => printChat({ text: message, color: "red" });
var sendMessage = (message) => {
  const bot = getBot();
  if (!bot || !state.originalChat) return false;
  try {
    state.originalChat.call(bot, message);
    return true;
  } catch (error) {
    console.warn("[skidbot] failed to send chat", error);
    return false;
  }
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
    try {
      state.originalChat?.call(getBot(), `/${command}`);
    } catch (error) {
      console.warn("[skidbot] failed to send command", command, error);
    }
  }
};
var chatSend = (message) => {
  if (!message) return false;
  if (message.startsWith("/")) return sendCommand(message.slice(1));
  return sendMessage(message);
};

// parker2991.skidbot/src/messaging.js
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
    console.warn("[skidbot] could not send a messaging payload", error);
    return false;
  }
};

// parker2991.skidbot/src/attestation.js
var encoder = new TextEncoder();
var ATTESTATION_SEED_KEY = "chipmunkmod:attestation-seed";
var ATTESTATION_PERIOD_MS = 1e4;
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

// parker2991.skidbot/src/attestationVerify.js
var MINECRAFT_REGISTER = "minecraft:register";
var EXTRAS_REGISTER = "extras:register";
var EXTRAS_UNREGISTER = "extras:unregister";
var EXTRAS_MESSAGE = "extras:message";
var EXTRAS_CHANNELS = [EXTRAS_REGISTER, EXTRAS_UNREGISTER, EXTRAS_MESSAGE];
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
var encoder2 = new TextEncoder();
var hexOf = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
var hash16 = (bytes) => sha3_224(bytes).slice(0, HASH_BYTES);
var asBytes = (value) => {
  if (value instanceof Uint8Array) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (Array.isArray(value)) return new Uint8Array(value);
  return new Uint8Array(0);
};
var asBuffer = (bytes) => typeof Buffer === "undefined" ? bytes : Buffer.from(bytes);
var encodeString = (value) => {
  const text = String(value);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index++) bytes[index] = text.charCodeAt(index) & 127;
  bytes[text.length - 1] |= 128;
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
var proxyRegisterData = () => encoder2.encode(EXTRAS_CHANNELS.join("\0"));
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
var sendPluginMessage = (channel, data) => {
  const client = getBot()?._client;
  if (!client || typeof client.write !== "function") return false;
  try {
    client.write("custom_payload", { channel, data: asBuffer(data) });
    return true;
  } catch (error) {
    console.warn("[skidbot] could not send a plugin message", error);
    return false;
  }
};
var verifierRegister = () => {
  if (!verifier.enabled || !verifier.handshaked) return false;
  if (!sendPluginMessage(EXTRAS_REGISTER, encodeString(ATTESTATION_CHANNEL))) return false;
  verifier.registered = true;
  return true;
};
var verifierHandshake = () => {
  if (!verifier.enabled || !verifier.started || verifier.handshaked) return false;
  verifier.handshaked = true;
  sendPluginMessage(MINECRAFT_REGISTER, proxyRegisterData());
  verifierRegister();
  return true;
};
var verifierStop = () => {
  if (verifier.client && verifier.listener) {
    try {
      verifier.client.removeListener?.("custom_payload", verifier.listener);
    } catch (error) {
      console.warn("[skidbot] could not remove the attestation listener", error);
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
  const data = asBytes(packet.data);
  if (packet.channel === MINECRAFT_REGISTER) return;
  if (packet.channel === EXTRAS_MESSAGE) return verifierOnExtrasMessage(data);
  if (packet.channel === ATTESTATION_CHANNEL) return verifierOnBlob(data, null);
};
var verifierOnExtrasMessage = (data) => {
  const inner = readString(data, 0);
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
      const hex = hexOf(hash16(encoder2.encode(suffix)));
      const pending = verifier.payloads.get(hex);
      if (!pending) continue;
      verifier.payloads.delete(hex);
      void verifierFinish(pending.payload, { text: suffix, username, at: now }, hex);
    }
  }
  for (const candidate of lineCandidates(text)) {
    if (!candidate) continue;
    const hex = hexOf(hash16(encoder2.encode(candidate)));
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
  if (!payload.message) payload.message = encoder2.encode(record.text);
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
        console.warn("[skidbot] using the cached attestation manifest:", error?.message ?? error);
      } else {
        console.warn("[skidbot] could not load the attestation manifest:", error?.message ?? error);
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

// parker2991.skidbot/src/commandCore.js
var CLEAR_DELAY_MS = 150;
var coreIsKaboom = () => {
  const commands = state.serverCommands;
  if (!commands) return false;
  return ["extras:prefix", "extras:username", "minecraft:op"].some(
    (name) => commands.has(name) || commands.has(`minecraft:${name}`)
  );
};
var coreCanUse = () => hasInfiniteMaterials() && canUseGameMasterBlocks();
var writeCommandBlock = (position, command, mode, flags) => {
  const bot = getBot();
  if (!bot?._client?.write) throw new Error("this client cannot send command block packets");
  bot._client.write("update_command_block", {
    location: { x: Math.floor(position.x), y: Math.floor(position.y), z: Math.floor(position.z) },
    command,
    mode,
    flags
  });
};
var originBlock = () => {
  const origin = state.core.origin;
  if (!origin) return null;
  return {
    x: origin.x + state.core.currentBlockRelative.x,
    y: origin.y + state.core.currentBlockRelative.y,
    z: origin.z + state.core.currentBlockRelative.z
  };
};
var coreIncrementCurrentBlock = () => {
  const relative = state.core.currentBlockRelative;
  relative.x++;
  if (relative.x > state.core.areaEnd.x) {
    relative.x = state.core.areaStart.x;
    relative.z++;
  }
  if (relative.z > state.core.areaEnd.z) {
    relative.z = state.core.areaStart.z;
    relative.y++;
  }
  if (relative.y > state.core.areaEnd.y) {
    relative.y = state.core.areaStart.y;
  }
};
var areaCommand = (blockName) => {
  const origin = state.core.origin;
  if (!origin) return null;
  const start = state.core.areaStart;
  const end = state.core.areaEnd;
  return `fill ${origin.x + start.x} ${origin.y + start.y} ${origin.z + start.z} ${origin.x + end.x} ${origin.y + end.y} ${origin.z + end.z} ${blockName}`;
};
var coreChatRefill = () => {
  const command = areaCommand("repeating_command_block");
  if (!command) return false;
  if (!sendCommand(command)) return false;
  return true;
};
var coreMove = (position) => {
  if (!position) return false;
  state.core.origin = {
    x: Math.floor(position.x / 16) * 16,
    y: Math.floor(position.y),
    z: Math.floor(position.z / 16) * 16
  };
  state.core.itemPosition = {
    x: Math.floor(position.x),
    y: Math.floor(position.y) - 1,
    z: Math.floor(position.z)
  };
  state.core.currentBlockRelative = { ...state.core.areaStart };
  return coreRefill();
};
var coreRefill = () => {
  state.core.lastError = "";
  if (!state.core.enabled) {
    state.core.lastError = "the core is off";
    return false;
  }
  if (!state.core.origin) {
    state.core.lastError = "the core has no position yet";
    return false;
  }
  if (!hasInfiniteMaterials() || !canUseGameMasterBlocks()) {
    state.core.lastError = "/fill needs creative mode and op";
    return false;
  }
  if (!state.core.runFillCommand) {
    state.core.lastError = "fill commands are disabled";
    return false;
  }
  if (!coreChatRefill()) {
    state.core.lastError = "the fill command does not fit in a chat message";
    return false;
  }
  return true;
};
var coreRun = (command) => {
  const text = String(command ?? "").replace(/^\//, "");
  if (!text || text.length > CORE_COMMAND_LIMIT) return false;
  if (!state.core.enabled || !coreCanUse() || !state.core.origin) return false;
  const position = originBlock();
  if (!position) return false;
  try {
    writeCommandBlock(position, text, MODE_AUTO, FLAG_AUTOMATIC);
  } catch (error) {
    console.warn("[skidbot] could not write the command block", error);
    return false;
  }
  if (!coreIsKaboom()) {
    setTimeout(() => {
      if (state.finished) return;
      try {
        writeCommandBlock(position, "", MODE_AUTO, 0);
      } catch {
      }
    }, CLEAR_DELAY_MS);
  }
  coreIncrementCurrentBlock();
  return true;
};
var coreRunOrChat = (command) => coreRun(command) || sendCommand(command);
var coreStatus = () => ({
  enabled: state.core.enabled,
  available: coreCanUse(),
  kaboom: coreIsKaboom(),
  origin: state.core.origin,
  area: {
    start: state.core.areaStart,
    end: state.core.areaEnd
  },
  lastError: state.core.lastError
});
var coreInit = () => {
  const bot = getBot();
  state.core.enabled = true;
  state.core.currentBlockRelative = { ...state.core.areaStart };
  if (!bot?.entity?.position) return;
  coreMove(bot.entity.position);
};
var coreStop = () => {
  state.core.origin = null;
  state.core.itemPosition = null;
  state.core.currentBlockRelative = { ...state.core.areaStart };
  state.core.lastError = "";
};
var corePrintError = () => {
  if (state.core.lastError) printError(`Core: ${state.core.lastError}`);
};

// parker2991.skidbot/src/chat.js
var tellraw = (selector, component) => {
  const prefix = coreIsKaboom() ? "minecraft:tellraw" : "tellraw";
  const text = `${prefix} ${selector} ${JSON.stringify(component)}`;
  if (coreRun(text)) return true;
  return sendCommand(text);
};

// parker2991.skidbot/src/suggestions.js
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
  const changed = state.suggestions.selector !== selector;
  state.suggestions.selector = selector;
  if (changed && !state.suggestions.received) requestSuggestions();
};
var parseBotCommand = (component) => {
  const name = plainOrNull(component);
  if (name === null) return null;
  const children = siblingsOf(component);
  if (children.length < 2) return null;
  const trustLevel = plainOrNull(children[0]);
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
  const selector = state.suggestions.selector;
  if (!bot || !selector) return false;
  const uuid = bot.player?.uuid ?? bot.entity?.uuid ?? "";
  const self = uuid ? `@a[nbt={UUID:uuid("${uuid}")}]` : "@s";
  return tellraw(selector, { text: REQUEST_SUGGESTIONS_ID, extra: [{ text: self }] });
};
var suggestionsFor = (text) => {
  const value = String(text ?? "");
  if (value.includes(" ")) return null;
  const botPrefix = getStringSetting("botCommandPrefix", "*");
  if (botPrefix && value.startsWith(botPrefix)) {
    const names = state.suggestions.commands.map((command) => botPrefix + command.name);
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
  state.suggestions.selector = null;
  state.suggestions.commands = [];
  state.suggestions.received = false;
};
var printSuggestionsStatus = () => {
  const { selector, commands, received } = state.suggestions;
  const botPrefix = getStringSetting("botCommandPrefix", "*");
  if (!selector) return printError("No ChomeNS bot selector yet: the bot has not spoken on this server.");
  printChat({ text: `Bot selector: ${selector}`, color: "gray" });
  if (!received) return printError("No command list yet: waiting for the bot to answer.");
  printChat({
    text: `${commands.length} bot commands: ${commands.map((command) => botPrefix + command.name).join(", ")}`,
    color: "gray"
  });
};

// parker2991.skidbot/src/chatFilter.js
var SECTION_SIGN = /§./g;
var componentText = (component) => {
  if (component === null || component === void 0) return "";
  if (typeof component === "string") return component;
  if (typeof component !== "object") return "";
  let text = "";
  if (typeof component.text === "string") text += component.text;
  if (typeof component.translate === "string") text += component.translate;
  if (Array.isArray(component.with)) text += component.with.map(componentText).join("");
  if (Array.isArray(component.extra)) text += component.extra.map(componentText).join("");
  return text;
};
var plainText = (jsonMsg) => {
  if (jsonMsg === null || jsonMsg === void 0) return "";
  if (typeof jsonMsg === "string") return jsonMsg.replace(SECTION_SIGN, "");
  if (jsonMsg.json && typeof jsonMsg.json === "object") return componentText(jsonMsg.json).replace(SECTION_SIGN, "");
  try {
    return String(jsonMsg.toString()).replace(SECTION_SIGN, "");
  } catch {
    return "";
  }
};
var hasHiddenKey = (node) => {
  if (Array.isArray(node)) return node.some(hasHiddenKey);
  if (!node || typeof node !== "object") return false;
  if (typeof node.translate === "string" && HIDDEN_TRANSLATION_KEYS.has(node.translate)) return true;
  return hasHiddenKey(node.with) || hasHiddenKey(node.extra);
};
var shouldHideMessage = (jsonMsg) => {
  if (isSuggestionsReply(jsonMsg)) return true;
  const json = jsonMsg?.json ?? jsonMsg;
  if (hasHiddenKey(json)) return true;
  return /^Command set: /.test(plainText(jsonMsg));
};
var installMessageFilter = (bot) => {
  if (!bot || typeof bot.emit !== "function") return;
  const current = state.chatFilter;
  if (current?.installed && current.bot === bot) return;
  if (current?.installed) uninstallMessageFilter();
  const original = bot.emit;
  const wrapped = function(event, ...args) {
    if (event !== "message") return original.apply(this, [event, ...args]);
    original.call(this, "skidbot:message", ...args);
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

// parker2991.skidbot/src/commands/registry.js
var registerCommand = (name, usage, description, run2) => {
  state.commands.set(name, { usage, description, run: run2 });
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

// parker2991.skidbot/src/timers.js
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

// parker2991.skidbot/src/loops.js
var addLoop = (command, interval) => {
  const text = command.replace(/^\//, "");
  const id = state.loops.length;
  const timer = setInterval(() => {
    if (state.finished) return;
    coreRunOrChat(text);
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

// parker2991.skidbot/src/serverCommands.js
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
    console.warn("[skidbot] could not read the server command tree", error);
  }
};

// parker2991.skidbot/src/selfCare.js
var ACTION_COOLDOWN_MS = 1e4;
var MODULE_SETTINGS = {
  op: "selfCareOp",
  gamemode: "selfCareGameMode",
  cspy: "selfCareCspy",
  mute: "selfCareMute",
  god: "selfCareGod",
  nickname: "selfCareNickname",
  prefix: "selfCarePrefix",
  username: "selfCareUsername"
};
var selfCareModules = Object.keys(MODULE_SETTINGS);
var setSelfCare = (module, value = null) => {
  const key = MODULE_SETTINGS[module];
  if (!key) return null;
  const next = value === null ? !getBoolSetting(key, true) : value;
  state.settings[key] = next;
  return next;
};
var canAct = (action) => {
  const last = state.selfCare.cooldowns[action] ?? 0;
  return Date.now() - last >= ACTION_COOLDOWN_MS;
};
var act = (action) => {
  state.selfCare.cooldowns[action] = Date.now();
};
var run = (command) => coreRunOrChat(command);
var selfCareTick = () => {
  const bot = getBot();
  if (!bot || !bot.entity || state.finished) return;
  const uuid = bot.player?.uuid ?? bot.entity?.uuid ?? "";
  const name = bot.username ?? "";
  const selfCare = state.selfCare;
  const gameMode = bot.game?.gameMode ?? state.gameMode;
  if (selfCare.opLevel < 2 && getBoolSetting("selfCareOp", true) && canAct("op")) {
    act("op");
    sendCommand("op @s[type=player]");
  } else if (gameMode !== "creative" && getBoolSetting("selfCareGameMode", true) && canAct("gamemode")) {
    act("gamemode");
    sendCommand("gamemode creative");
  } else if (selfCare.muted && getBoolSetting("selfCareMute", true) && canAct("mute")) {
    act("mute");
    run(`essentials:unmute ${uuid}`);
  } else if (!selfCare.commandSpy && getBoolSetting("selfCareCspy", true) && canAct("cspy")) {
    act("cspy");
    run(`commandspy ${uuid} on`);
  } else if (selfCare.usernameChanged && getBoolSetting("selfCareUsername", true) && canAct("username")) {
    act("username");
    sendCommand(`username ${name}`);
  } else if (selfCare.rankChanged && getBoolSetting("selfCarePrefix", true) && canAct("prefix")) {
    act("prefix");
    sendCommand("prefix off");
  } else if (selfCare.nicknameChanged && getBoolSetting("selfCareNickname", true) && canAct("nickname")) {
    act("nickname");
    run(`essentials:nick ${uuid} off`);
  } else if (!selfCare.god && getBoolSetting("selfCareGod", true) && canAct("god")) {
    act("god");
    run(`essentials:god ${name} on`);
  }
};
var OP_NOW = /you are now (a server operator|op)/i;
var OP_GONE = /you are no longer (a server operator|op)/i;
var trackSelfCareMessage = (text) => {
  const value = String(text ?? "");
  if (!value) return;
  if (value.startsWith("You have been muted")) state.selfCare.muted = true;
  else if (value === "You have been unmuted.") state.selfCare.muted = false;
  else if (value === "Successfully enabled CommandSpy") state.selfCare.commandSpy = true;
  else if (value === "Successfully disabled CommandSpy") state.selfCare.commandSpy = false;
  else if (value === "God mode enabled.") state.selfCare.god = true;
  else if (value === "God mode disabled.") state.selfCare.god = false;
  else if (OP_NOW.test(value)) state.selfCare.opLevel = 4;
  else if (OP_GONE.test(value)) state.selfCare.opLevel = 0;
};
var SECTION_SIGN2 = /§./g;
var OP_PREFIX = "[OP]";
var DEOP_PREFIX = "[DeOP]";
var componentText2 = (component) => {
  if (component === null || component === void 0) return "";
  if (typeof component === "string") return component;
  if (typeof component !== "object") return "";
  let text = "";
  if (typeof component.text === "string") text += component.text;
  if (Array.isArray(component.extra)) text += component.extra.map(componentText2).join("");
  return text;
};
var plain = (component) => componentText2(component).replace(SECTION_SIGN2, "").trim();
var updateDisplayName = (displayName, username) => {
  if (!displayName || !username) return;
  const json = displayName.json ?? displayName;
  const children = Array.isArray(json.extra) ? json.extra : [];
  const prefix = children.length ? plain(children[0]) : "";
  const nickname = children.length ? plain(children[children.length - 1]) : plain(json);
  if (prefix === DEOP_PREFIX || nickname === username) {
    state.selfCare.rankChanged = false;
    state.selfCare.nicknameChanged = false;
    return;
  }
  state.selfCare.rankChanged = prefix !== OP_PREFIX;
  state.selfCare.nicknameChanged = nickname !== username;
};
var trackGameMode = (bot) => {
  const gameMode = bot?.game?.gameMode;
  if (typeof gameMode === "string") state.gameMode = gameMode;
};
var trackUsername = (bot) => {
  const profileName = bot?.profile?.name ?? bot?.username;
  state.selfCare.usernameChanged = Boolean(profileName && bot?.username && profileName !== bot.username);
};
var selfCareCleanup = () => {
  state.selfCare.opLevel = 0;
  state.selfCare.muted = false;
  state.selfCare.commandSpy = false;
  state.selfCare.god = false;
  state.selfCare.nicknameChanged = false;
  state.selfCare.rankChanged = false;
  state.selfCare.usernameChanged = false;
  state.selfCare.cooldowns = {};
  state.gameMode = null;
};

// parker2991.skidbot/src/bot.js
var addBotListener = (bot, event, handler) => {
  if (typeof bot.on !== "function") return;
  bot.on(event, handler);
  state.listeners.push({ bot, event, handler });
};
var messageText = (message) => {
  try {
    return String(message ?? "");
  } catch {
    return "";
  }
};
var onChatMessage = (message) => {
  verifierNoteLine(message);
  stripAttestationFromMessage(message);
  trackSelfCareMessage(messageText(message));
  handleSuggestionsMessage(message);
  trackGameMode(getBot());
};
var onPlayerSeen = (player) => {
  const bot = getBot();
  if (!bot || !player) return;
  trackUsername(bot);
  if (player.username && player.username === bot.username) {
    updateDisplayName(player.displayName, bot.username);
  }
};
var onForcedMove = () => {
  const position = getBot()?.entity?.position;
  if (position) coreMove(position);
};
var onGame = () => {
  const bot = getBot();
  trackGameMode(bot);
};
var onBotEnd = () => {
  verifierStop();
  coreStop();
  selfCareCleanup();
  clearLoops();
  state.serverCommands = null;
  resetSuggestions();
};
var patchedChat = function(message, ...args) {
  if (typeof message !== "string" || !state.originalChat) {
    return state.originalChat?.apply(this, [message, ...args]);
  }
  const prefix = getCommandPrefix();
  if (prefix && message.startsWith(prefix)) {
    if (message.startsWith(prefix + prefix)) {
      return state.originalChat.apply(this, [message.slice(prefix.length), ...args]);
    }
    runClientCommand(message.slice(prefix.length));
    return;
  }
  if (getBoolSetting("chatAttestation", false) && !message.startsWith("/")) {
    const bot = this;
    void sendAttestedChat(message).catch((error) => console.warn("[skidbot] chat attestation failed", error)).finally(() => state.originalChat?.apply(bot, [message, ...args]));
    return;
  }
  return state.originalChat.apply(this, [message, ...args]);
};
var detachFromBot = () => {
  for (const { bot: bot2, event, handler } of state.listeners) {
    try {
      bot2.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[skidbot] could not remove listener", event, error);
    }
  }
  state.listeners = [];
  for (const { client, event, handler } of state.clientListeners) {
    try {
      client.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[skidbot] could not remove client listener", event, error);
    }
  }
  state.clientListeners = [];
  verifierStop();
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
  addBotListener(bot, "skidbot:message", onChatMessage);
  addBotListener(bot, "spawn", verifierStart);
  addBotListener(bot, "game", verifierStart);
  addBotListener(bot, "actionBar", handleActionBar);
  addBotListener(bot, "playerJoined", onPlayerSeen);
  addBotListener(bot, "playerUpdated", onPlayerSeen);
  addBotListener(bot, "forcedMove", onForcedMove);
  addBotListener(bot, "game", onGame);
  addBotListener(bot, "end", onBotEnd);
  const client = bot._client;
  if (client && typeof client.on === "function") {
    client.on("declare_commands", handleDeclareCommands);
    state.clientListeners.push({ client, event: "declare_commands", handler: handleDeclareCommands });
  }
  state.serverCommands = null;
  resetSuggestions();
  installTabComplete(bot);
  const coreEnabled = getBoolSetting("commandCoreEnabled", true);
  state.core.enabled = coreEnabled;
  trackGameMode(bot);
  selfCareCleanup();
  if (coreEnabled) coreInit();
  addTimer(setInterval(selfCareTick, 1e3));
  addTimer(setInterval(() => {
    if (!state.suggestions.received) requestSuggestions();
  }, suggestionsRetryInterval()));
  selfCareTick();
};

// parker2991.skidbot/src/commands/attest.js
var USAGE = "c.attest [status|enable|disable|key <base64>|reset|verify [player]|keys [filter]|reload|manifest <url>]";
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
var resetKey = () => {
  state.attestation = { ready: false, seed: null, publicKey: null, keyHash: null, warned: false };
};
var registerAttestCommand = () => {
  registerCommand("attest", USAGE, "Sign your chat, and check other players' signatures", async (raw) => {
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
        if (!value) return printError(`Usage: ${USAGE} \u2014 key <base64 seed or PKCS#8 private key>`);
        const seed = parseAttestationKey(value);
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed));
        resetKey();
        const attestation = await getAttestation();
        state.settings.chatAttestation = true;
        return printChat({ text: `Imported attestation key. Public key: ${bytesToBase64(attestation.publicKey)}`, color: "green" });
      }
      case "reset": {
        if (!storageGet(ATTESTATION_SEED_KEY)) return printChat("There is no attestation key stored yet");
        const seed = globalThis.crypto.getRandomValues(new Uint8Array(32));
        storageSet(ATTESTATION_SEED_KEY, bytesToBase64(seed));
        resetKey();
        const attestation = await getAttestation();
        return printChat({ text: `Generated a new attestation key: ${bytesToBase64(attestation.publicKey)}`, color: "green" });
      }
      case "verify": {
        const name = rest.join(" ").trim();
        if (!name) return printVerifierSummary();
        const records = verifierRecentFor(name);
        if (!records.length) {
          return printChat({ text: `No signed lines from ${name} yet. ${USAGE.split(" ")[0]} verify shows the counters.`, color: "gray" });
        }
        printChat(`Signed lines from ${name}:`);
        for (const record of records) printChat(verdictLine(record));
        return;
      }
      case "keys": {
        const keys = verifierKeys(rest.join(" "));
        if (!keys.length) {
          return printChat({ text: "No manifest keys loaded. c.attest reload fetches them.", color: "gray" });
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
        return printError(`Usage: ${USAGE}`);
    }
  });
};

// parker2991.skidbot/src/commands/cloop.js
var USAGE2 = "c.cloop add <interval ms> <command> | remove <id> | clear | list";
var registerCloopCommand = () => {
  registerCommand("cloop", USAGE2, "Loop a command through the command core", (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/);
    switch ((subcommand ?? "list").toLowerCase()) {
      case "add": {
        const interval = Number.parseInt(rest.shift() ?? "", 10);
        const command = rest.join(" ");
        if (!Number.isFinite(interval) || interval <= 0 || !command) {
          return printError(`Usage: ${USAGE2}`);
        }
        const clamped = Math.min(Math.max(interval, 50), 36e5);
        const id = addLoop(command.replace(/^\//, ""), clamped);
        return printChat(`added ${command} to the cloops with the interval ${clamped}`);
      }
      case "remove": {
        const id = Number.parseInt(rest[0] ?? "", 10);
        if (!Number.isInteger(id) || id < 0 || id >= state.loops.length) {
          return printError(`Invalid cloop id: ${rest[0]}`);
        }
        removeLoop(id);
        return printChat(`removed ${id} from the cloops`);
      }
      case "clear":
        clearLoops();
        return printChat("Cleared the cloops");
      case "list": {
        if (!state.loops.length) return printChat("Cloops (0):");
        printChat(`Cloops (${state.loops.length}):`);
        for (const [id, loop] of state.loops.entries()) {
          printChat({ text: `${id} \u203A ${loop.command} (${loop.interval})`, color: "gray" });
        }
        return;
      }
      default:
        return printError(`Usage: ${USAGE2}`);
    }
  });
};

// parker2991.skidbot/src/commands/core.js
var registerCoreCommand = () => {
  registerCommand("core", "c.core <command>", "Run a command through the command core", (raw) => {
    const command = raw.trim();
    if (!command) {
      const status = coreStatus();
      printChat(
        `Core: ${status.enabled ? "on" : "off"} | usable: ${status.available ? "yes" : "no"} | kaboom: ${status.kaboom ? "yes" : "no"} | area: ${status.origin ? `${status.origin.x} ${status.origin.y} ${status.origin.z}` : "none"}`
      );
      corePrintError();
      return;
    }
    if (!coreRun(command)) {
      return printError("The core could not run that command: it needs creative mode, op and a loaded position");
    }
  });
};

// parker2991.skidbot/src/commands/echo.js
var registerEchoCommand = () => {
  registerCommand("echo", "c.echo <message>", "Send a message, or a command when it starts with /", (raw) => {
    const message = raw.trim();
    if (message) chatSend(message);
  });
};

// parker2991.skidbot/src/commands/help.js
var registerHelpCommand = () => {
  registerCommand("help", "c.help [command]", "List the SkiBot client commands", (raw) => {
    const prefix = getCommandPrefix();
    const search = raw.trim().toLowerCase();
    if (search) {
      const command = state.commands.get(search);
      if (!command) return printError(`Unknown client command: ${search}`);
      return printChat({ text: `${command.usage} \u2014 ${command.description}`, color: "gray" });
    }
    printChat({ text: "SkiBot client commands (prefix: " + prefix + "):", color: "green" });
    for (const [, command] of [...state.commands.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      printChat({ text: `${command.usage} \u2014 ${command.description}`, color: "gray" });
    }
  });
};

// parker2991.skidbot/src/commands/prefix.js
var registerPrefixCommand = () => {
  registerCommand("prefix", "c.prefix <newPrefix>", "Change the client command prefix", (raw) => {
    const prefix = raw.trim();
    if (!prefix) return printError("Usage: c.prefix <newPrefix>");
    state.settings.commandPrefix = prefix;
    printChat(`Set the command prefix to: ${prefix}`);
  });
};

// parker2991.skidbot/src/commands/rc.js
var registerRcCommand = () => {
  registerCommand("rc", "c.rc", "Refill the command core area", () => {
    const position = getBot()?.entity?.position;
    if (!position) return printError("The core needs a loaded world position");
    if (!coreMove(position)) return printError("The core could not refill: /fill needs creative mode and op");
    printChat("Successfully refilled core");
  });
};

// parker2991.skidbot/src/commands/reconnect.js
var registerReconnectCommand = () => {
  registerCommand("reconnect", "c.reconnect", "Disconnect; MCraft reconnects with its own setting", () => {
    const bot = getBot();
    if (!bot || typeof bot.quit !== "function") return printError("This client cannot reconnect the bot");
    printChat("Reconnecting");
    bot.quit("Reconnect Command");
  });
};

// parker2991.skidbot/src/commands/selfcare.js
var registerSelfcareCommand = () => {
  registerCommand(
    "selfcare",
    "c.selfcare <op|gamemode|cspy|mute|god|nickname|prefix|username> [true|false]",
    "Toggle a self care module",
    (raw) => {
      const [module, value] = raw.trim().split(/\s+/);
      if (!module) return printError(`Self care modules: ${selfCareModules.join(", ")}`);
      const key = module.toLowerCase();
      const explicit = value === void 0 ? null : /^(true|on|yes|1)$/i.test(value);
      const next = setSelfCare(key, explicit);
      if (next === null) return printError(`Unknown self care module: ${module}`);
      printChat(`The ${key} self care is now ${next ? "enabled" : "disabled"}`);
    }
  );
};

// parker2991.skidbot/src/commands/suggestions.js
var registerSuggestionsCommand = () => {
  registerCommand("suggestions", "c.suggestions [status|request]", "ChomeNS bot command list", (raw) => {
    const [subcommand] = raw.trim().split(/\s+/);
    if ((subcommand ?? "status").toLowerCase() === "request") {
      if (requestSuggestions()) return printChat("Asked the bot for its command list");
      return printChat("No bot selector yet: the ChomeNS bot has not spoken on this server.");
    }
    printSuggestionsStatus();
  });
};

// parker2991.skidbot/src/validation.js
var encoder3 = new TextEncoder();
var toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
var sha256 = async (text) => {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("SHA-256 is unavailable in this browser context");
  const digest = await subtle.digest("SHA-256", encoder3.encode(text));
  return toHex(new Uint8Array(digest));
};
var getUuid = () => {
  const bot = getBot();
  return bot?.player?.uuid ?? bot?.entity?.uuid ?? "";
};
var requireKey = (key, scheme) => {
  if (!key) throw new Error(`Set the "${scheme}" mod setting before using c.validate ${scheme}`);
};
var split = (command) => {
  const parts = String(command ?? "").trim().split(/\s+/).filter(Boolean);
  const [name, ...rest] = parts;
  if (!name) throw new Error("Usage: c.validate <chomens|nitoribot> <command>");
  return { name, arguments: rest.join(" ") };
};
var validateChomens = async (command) => {
  const key = getStringSetting("chomensValidationKey", "");
  requireKey(key, "chomensValidationKey");
  const prefix = getStringSetting("chomensValidationPrefix", "*");
  const { name, arguments: rest } = split(command);
  const full = rest ? `${name} ${rest}` : name;
  const time = Math.floor(Date.now() / 5e3);
  const hash = (await sha256(`${getUuid()}${full}${time}${key}`)).slice(0, 16);
  sendMessage(`${prefix}${name} ${hash} ${rest}`.trimEnd());
};
var validateNitoribot = async (command) => {
  const key = getStringSetting("nitoribotValidationKey", "");
  requireKey(key, "nitoribotValidationKey");
  const prefix = getStringSetting("nitoribotValidationPrefix", "~");
  const { name, arguments: rest } = split(command);
  const time = Math.floor(Date.now() / 2e3);
  const hash = (await sha256(`${time}${key}`)).slice(0, 16);
  sendMessage(`${prefix}${name} ${hash} ${rest}`.trimEnd());
};
var VALIDATION_SCHEMES = {
  chomens: validateChomens,
  nitoribot: validateNitoribot
};

// parker2991.skidbot/src/commands/validate.js
var registerValidateCommand = () => {
  registerCommand("validate", "c.validate <chomens|nitoribot> <command>", "Send a hash-signed bot command", (raw) => {
    const [schemeName, ...rest] = raw.trim().split(/\s+/);
    const scheme = VALIDATION_SCHEMES[String(schemeName ?? "").toLowerCase()];
    const command = rest.join(" ");
    if (!scheme || !command) return printError("Usage: c.validate <chomens|nitoribot> <command>");
    Promise.resolve().then(() => scheme(command)).catch((error) => printError(String(error?.message ?? error)));
  });
};

// parker2991.skidbot/src/commands/index.js
var registerCommands = () => {
  registerHelpCommand();
  registerPrefixCommand();
  registerAttestCommand();
  registerEchoCommand();
  registerCloopCommand();
  registerCoreCommand();
  registerRcCommand();
  registerReconnectCommand();
  registerSelfcareCommand();
  registerValidateCommand();
  registerSuggestionsCommand();
};

// parker2991.skidbot/src/main.js
function skidbot(mod, context) {
  if (state) skidbotDeactivate();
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
    const onBotCreated = () => tryAttach();
    customEvents.on("mineflayerBotCreated", onBotCreated);
    state.lifecycleListeners.push({ customEvents, event: "mineflayerBotCreated", handler: onBotCreated });
    const onGameLoaded = () => tryAttach();
    customEvents.on("gameLoaded", onGameLoaded);
    state.lifecycleListeners.push({ customEvents, event: "gameLoaded", handler: onGameLoaded });
  }
  tryAttach();
  console.log("[skidbot] loaded");
}
function skidbotDeactivate() {
  if (!state) return;
  state.finished = true;
  try {
    coreStop();
  } catch (error) {
    console.warn("[skidbot] core cleanup failed", error);
  }
  clearLoops();
  clearTimers();
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[skidbot] could not remove lifecycle listener", event, error);
    }
  }
  state.lifecycleListeners = [];
  detachFromBot();
  state.commandQueue = [];
  setState(null);
}
export {
  skidbotDeactivate as deactivate,
  skidbot as default,
  skidbotDeactivate
};
