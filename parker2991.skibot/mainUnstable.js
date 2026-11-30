// GENERATED FILE: do not edit. Built from parker2991.skibot/src by `npm run build`.

// parker2991.skibot/src/constants.js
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

// parker2991.skibot/src/state.js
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
  gameMode: null
});

// parker2991.skibot/src/settings.js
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

// parker2991.skibot/src/output.js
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
    console.log("[skibot]", typeof payload === "string" ? payload : JSON.stringify(payload));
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
    console.warn("[skibot] failed to send chat", error);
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
      console.warn("[skibot] failed to send command", command, error);
    }
  }
};
var chatSend = (message) => {
  if (!message) return false;
  if (message.startsWith("/")) return sendCommand(message.slice(1));
  return sendMessage(message);
};

// parker2991.skibot/src/commandCore.js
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
    console.warn("[skibot] could not write the command block", error);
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

// parker2991.skibot/src/chat.js
var tellraw = (selector, component) => {
  const prefix = coreIsKaboom() ? "minecraft:tellraw" : "tellraw";
  const text = `${prefix} ${selector} ${JSON.stringify(component)}`;
  if (coreRun(text)) return true;
  return sendCommand(text);
};

// parker2991.skibot/src/suggestions.js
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

// parker2991.skibot/src/chatFilter.js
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
    original.call(this, "skibot:message", ...args);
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

// parker2991.skibot/src/commands/registry.js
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

// parker2991.skibot/src/timers.js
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

// parker2991.skibot/src/loops.js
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

// parker2991.skibot/src/serverCommands.js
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
    console.warn("[skibot] could not read the server command tree", error);
  }
};

// parker2991.skibot/src/selfCare.js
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

// parker2991.skibot/src/bot.js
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
  return state.originalChat.apply(this, [message, ...args]);
};
var detachFromBot = () => {
  for (const { bot: bot2, event, handler } of state.listeners) {
    try {
      bot2.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[skibot] could not remove listener", event, error);
    }
  }
  state.listeners = [];
  for (const { client, event, handler } of state.clientListeners) {
    try {
      client.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[skibot] could not remove client listener", event, error);
    }
  }
  state.clientListeners = [];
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
  addBotListener(bot, "skibot:message", onChatMessage);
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

// parker2991.skibot/src/commands/cloop.js
var USAGE = "c.cloop add <interval ms> <command> | remove <id> | clear | list";
var registerCloopCommand = () => {
  registerCommand("cloop", USAGE, "Loop a command through the command core", (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/);
    switch ((subcommand ?? "list").toLowerCase()) {
      case "add": {
        const interval = Number.parseInt(rest.shift() ?? "", 10);
        const command = rest.join(" ");
        if (!Number.isFinite(interval) || interval <= 0 || !command) {
          return printError(`Usage: ${USAGE}`);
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
        return printError(`Usage: ${USAGE}`);
    }
  });
};

// parker2991.skibot/src/commands/core.js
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

// parker2991.skibot/src/commands/echo.js
var registerEchoCommand = () => {
  registerCommand("echo", "c.echo <message>", "Send a message, or a command when it starts with /", (raw) => {
    const message = raw.trim();
    if (message) chatSend(message);
  });
};

// parker2991.skibot/src/commands/help.js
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

// parker2991.skibot/src/commands/prefix.js
var registerPrefixCommand = () => {
  registerCommand("prefix", "c.prefix <newPrefix>", "Change the client command prefix", (raw) => {
    const prefix = raw.trim();
    if (!prefix) return printError("Usage: c.prefix <newPrefix>");
    state.settings.commandPrefix = prefix;
    printChat(`Set the command prefix to: ${prefix}`);
  });
};

// parker2991.skibot/src/commands/rc.js
var registerRcCommand = () => {
  registerCommand("rc", "c.rc", "Refill the command core area", () => {
    const position = getBot()?.entity?.position;
    if (!position) return printError("The core needs a loaded world position");
    if (!coreMove(position)) return printError("The core could not refill: /fill needs creative mode and op");
    printChat("Successfully refilled core");
  });
};

// parker2991.skibot/src/commands/reconnect.js
var registerReconnectCommand = () => {
  registerCommand("reconnect", "c.reconnect", "Disconnect; MCraft reconnects with its own setting", () => {
    const bot = getBot();
    if (!bot || typeof bot.quit !== "function") return printError("This client cannot reconnect the bot");
    printChat("Reconnecting");
    bot.quit("Reconnect Command");
  });
};

// parker2991.skibot/src/commands/selfcare.js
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

// parker2991.skibot/src/commands/suggestions.js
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

// parker2991.skibot/src/validation.js
var encoder = new TextEncoder();
var toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
var sha256 = async (text) => {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("SHA-256 is unavailable in this browser context");
  const digest = await subtle.digest("SHA-256", encoder.encode(text));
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

// parker2991.skibot/src/commands/validate.js
var registerValidateCommand = () => {
  registerCommand("validate", "c.validate <chomens|nitoribot> <command>", "Send a hash-signed bot command", (raw) => {
    const [schemeName, ...rest] = raw.trim().split(/\s+/);
    const scheme = VALIDATION_SCHEMES[String(schemeName ?? "").toLowerCase()];
    const command = rest.join(" ");
    if (!scheme || !command) return printError("Usage: c.validate <chomens|nitoribot> <command>");
    Promise.resolve().then(() => scheme(command)).catch((error) => printError(String(error?.message ?? error)));
  });
};

// parker2991.skibot/src/commands/index.js
var registerCommands = () => {
  registerHelpCommand();
  registerPrefixCommand();
  registerEchoCommand();
  registerCloopCommand();
  registerCoreCommand();
  registerRcCommand();
  registerReconnectCommand();
  registerSelfcareCommand();
  registerValidateCommand();
  registerSuggestionsCommand();
};

// parker2991.skibot/src/main.js
function skibot(mod, context) {
  if (state) skibotDeactivate();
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
  console.log("[skibot] loaded");
}
function skibotDeactivate() {
  if (!state) return;
  state.finished = true;
  try {
    coreStop();
  } catch (error) {
    console.warn("[skibot] core cleanup failed", error);
  }
  clearLoops();
  clearTimers();
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[skibot] could not remove lifecycle listener", event, error);
    }
  }
  state.lifecycleListeners = [];
  detachFromBot();
  state.commandQueue = [];
  setState(null);
}
export {
  skibotDeactivate as deactivate,
  skibot as default,
  skibotDeactivate
};
