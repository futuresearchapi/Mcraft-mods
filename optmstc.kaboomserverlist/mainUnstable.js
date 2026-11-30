// GENERATED FILE: do not edit. Built from optmstc.kaboomserverlist/src by `npm run build`.

// optmstc.kaboomserverlist/src/output.js
var getBot = () => {
  const bot = globalThis.bot;
  return bot && typeof bot === "object" ? bot : null;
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
    console.log("[kaboomserverlist]", typeof payload === "string" ? payload : JSON.stringify(payload));
  }
};
var printError = (message) => printChat({ text: message, color: "red" });

// optmstc.kaboomserverlist/src/constants.js
var DEFAULT_COMMAND_PREFIX = ".";
var DEFAULT_API = "https://api.optmstc.dev/server-list/v1/servers";
var CACHE_KEY = "kaboomserverlist:cache";
var CACHE_VERSION = 3;
var OWNERS_KEY = "kaboomserverlist:owners";
var OWNER_TTL_MS = 6 * 60 * 60 * 1e3;
var MAX_OWNER_LOOKUPS = 8;
var SESSIONSERVER_PROFILE = "https://sessionserver.mojang.com/session/minecraft/profile/";

// optmstc.kaboomserverlist/src/state.js
var state = null;
var setState = (value) => {
  state = value;
};
var createState = () => ({
  mod: null,
  settings: {},
  /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => void }>} */
  commands: /* @__PURE__ */ new Map(),
  /** @type {Array<{ name: string, address: string, online: number, owner: string | null, version: string | null }>} */
  entries: [],
  /** When the entries list was last fetched. */
  loadedAt: 0,
  /** The last fetch error, shown by `.ksl status`. */
  error: "",
  /** @type {Promise<any> | null} */
  refreshing: null,
  /** owner uuid -> { name, at } */
  owners: /* @__PURE__ */ new Map(),
  /** @type {any} */
  refreshTimer: null,
  /** @type {any} */
  panel: null,
  attachedBot: null,
  originalChat: null,
  /** @type {Array<{ bot: any, event: string, handler: (...args: any[]) => any }>} */
  listeners: [],
  /** @type {Array<{ customEvents: any, event: string, handler: (...args: any[]) => any }>} */
  lifecycleListeners: [],
  finished: false,
  cacheVersion: CACHE_VERSION
});

// optmstc.kaboomserverlist/src/settings.js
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

// optmstc.kaboomserverlist/src/serverList.js
var apiUrl = () => getStringSetting("serverListApi", DEFAULT_API);
var refreshIntervalMs = () => getNumberSetting("serverListRefreshMs", 6e4, 15e3, 36e5);
var resolveOwnerNames = () => getBoolSetting("resolveOwnerNames", true);
var normalizeEntry = (raw) => {
  const address = raw?.raw?.address;
  const metadata = raw?.metadata;
  if (!address || !metadata || metadata.down) return null;
  const data = metadata.ping?.data;
  if (!data) return null;
  return {
    name: String(metadata.name ?? address),
    // `raw.address` only; see the note on the port above.
    address: String(address),
    online: Number(data.players?.online ?? 0),
    owner: metadata.owner ?? null,
    version: data.version?.name ?? null,
    latency: Number(metadata.ping?.last_latency ?? 0)
  };
};
var readCache = () => {
  try {
    const raw = globalThis.localStorage?.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== CACHE_VERSION || !Array.isArray(parsed.entries)) return null;
    return parsed;
  } catch {
    return null;
  }
};
var writeCache = () => {
  try {
    globalThis.localStorage?.setItem(CACHE_KEY, JSON.stringify({
      version: CACHE_VERSION,
      at: state.loadedAt,
      entries: state.entries
    }));
  } catch (error) {
    console.warn("[kaboomserverlist] could not save the cache", error);
  }
};
var readOwners = () => {
  try {
    const raw = globalThis.localStorage?.getItem(OWNERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? Object.entries(parsed) : [];
  } catch {
    return [];
  }
};
var writeOwners = () => {
  try {
    const object = Object.fromEntries(state.owners);
    globalThis.localStorage?.setItem(OWNERS_KEY, JSON.stringify(object));
  } catch (error) {
    console.warn("[kaboomserverlist] could not save owner names", error);
  }
};
var loadCache = () => {
  for (const [uuid, entry] of readOwners()) {
    if (entry && typeof entry.name === "string") state.owners.set(uuid, entry);
  }
  const cache = readCache();
  if (!cache) return false;
  state.entries = cache.entries;
  state.loadedAt = Number(cache.at ?? 0);
  return true;
};
var resolveOwners = async (entries) => {
  if (!resolveOwnerNames()) return;
  const uuidPattern = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
  const pending = [...new Set(entries.map((entry) => entry.owner).filter(Boolean))].filter((uuid) => uuidPattern.test(uuid)).filter((uuid) => {
    const cached = state.owners.get(uuid);
    return !cached || Date.now() - Number(cached.at ?? 0) > OWNER_TTL_MS;
  }).slice(0, MAX_OWNER_LOOKUPS);
  for (const uuid of pending) {
    try {
      const response = await fetch(`${SESSIONSERVER_PROFILE}${uuid.replace(/-/g, "")}`, { cache: "force-cache" });
      if (!response.ok) continue;
      const profile = await response.json();
      if (typeof profile?.name === "string" && profile.name) {
        state.owners.set(uuid, { name: profile.name, at: Date.now() });
        writeOwners();
      }
    } catch {
    }
  }
};
var refresh = async () => {
  if (state.refreshing) return state.refreshing;
  state.refreshing = (async () => {
    try {
      const response = await fetch(apiUrl(), { cache: "no-store" });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const body = await response.json();
      if (!Array.isArray(body)) throw new Error("the server list answer is not a list");
      state.entries = body.map(normalizeEntry).filter(Boolean).sort((left, right) => right.online - left.online);
      state.loadedAt = Date.now();
      state.error = "";
      writeCache();
      void resolveOwners(state.entries);
      return state.entries;
    } catch (error) {
      state.error = String(error?.message ?? error);
      throw error;
    } finally {
      state.refreshing = null;
    }
  })();
  return state.refreshing;
};
var startRefreshTimer = () => {
  stopRefreshTimer();
  state.refreshTimer = setInterval(() => {
    if (state.finished) return;
    void refresh().catch(() => {
    });
  }, refreshIntervalMs());
};
var stopRefreshTimer = () => {
  if (state.refreshTimer) clearInterval(state.refreshTimer);
  state.refreshTimer = null;
};
var ownerName = (uuid) => uuid ? state.owners.get(uuid)?.name ?? "???" : null;
var displayEntries = () => state.entries.map((entry, index) => ({
  ...entry,
  index,
  ownerName: ownerName(entry.owner)
}));
var searchEntries = (query) => {
  const needle = String(query ?? "").trim().toLowerCase();
  if (!needle) return displayEntries();
  return displayEntries().filter((entry) => entry.name.toLowerCase().includes(needle) || entry.address.toLowerCase().includes(needle) || (entry.ownerName ?? "").toLowerCase().includes(needle));
};
var findEntry = (value) => {
  const needle = String(value ?? "").trim();
  if (!needle) return null;
  const entries = displayEntries();
  if (/^\d+$/.test(needle)) return entries.find((entry) => entry.index === Number(needle)) ?? null;
  const lower = needle.toLowerCase();
  return entries.find((entry) => entry.address.toLowerCase() === lower) ?? entries.find((entry) => entry.name.toLowerCase() === lower) ?? entries.find((entry) => entry.name.toLowerCase().includes(lower)) ?? null;
};
var addressEntry = (value) => {
  const address = String(value ?? "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?$/i.test(address)) return null;
  const known = displayEntries().find((entry) => entry.address.toLowerCase() === address.toLowerCase());
  if (known) return known;
  return {
    index: -1,
    name: address,
    address,
    online: 0,
    owner: null,
    ownerName: null,
    version: null,
    latency: 0
  };
};
var join = (entry) => {
  const location = globalThis.location;
  if (!entry) return false;
  if (!location?.assign) return false;
  try {
    const target = new URL(location.href);
    target.searchParams.set("ip", entry.address);
    target.searchParams.set("name", entry.name);
    target.searchParams.set("autoConnect", "1");
    location.assign(target.toString());
    return true;
  } catch (error) {
    console.warn("[kaboomserverlist] could not open the join link", error);
    return false;
  }
};
var entryLine = (entry) => {
  const owner = entry.owner ? ` (owned by ${entry.ownerName ?? "???"})` : "";
  return `${entry.index}. ${entry.name}${owner} \u2014 ${entry.online} online \u2014 ${entry.address}`;
};

// optmstc.kaboomserverlist/src/uiText.js
var API_FAILURE_HINT = "Kaboom's server list API may be down, or the browser blocked the request.";

// optmstc.kaboomserverlist/src/ui.js
var CLOSE_LABEL = "Close";
var REFRESH_LABEL = "Refresh";
var style = (element, rules) => {
  for (const [key, value] of Object.entries(rules)) element.style[key] = value;
};
var ago = (ms) => {
  if (!ms) return "never";
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1e3));
  if (seconds < 90) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  return minutes < 90 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`;
};
var closePanel = () => {
  try {
    state.panel?.remove();
  } catch {
  }
  state.panel = null;
};
var button = (doc, label, onClick, primary = false) => {
  const element = doc.createElement("button");
  element.textContent = label;
  style(element, {
    background: primary ? "#3c8527" : "#4a4a4f",
    color: "#fff",
    border: "none",
    borderRadius: "4px",
    padding: "6px 12px",
    cursor: "pointer",
    font: "inherit",
    fontSize: "13px"
  });
  element.addEventListener("click", onClick);
  return element;
};
var render = (doc, panel, list) => {
  list.textContent = "";
  const entries = displayEntries();
  if (!entries.length) {
    const empty = doc.createElement("div");
    empty.textContent = state.error ? `${state.error}. ${API_FAILURE_HINT}` : "No servers are up right now.";
    style(empty, { color: "#d0d0d0", padding: "12px", fontSize: "13px" });
    list.append(empty);
    return;
  }
  for (const entry of entries) {
    const row = doc.createElement("div");
    style(row, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "12px",
      padding: "8px 10px",
      borderBottom: "1px solid #2b2b2f"
    });
    const label = doc.createElement("div");
    style(label, { display: "flex", flexDirection: "column", gap: "2px", fontSize: "13px" });
    const title = doc.createElement("div");
    title.textContent = `${entry.name}${entry.ownerName ? ` (owned by ${entry.ownerName})` : ""}`;
    const detail = doc.createElement("div");
    detail.textContent = `${entry.online} online \u2014 ${entry.address}`;
    style(detail, { color: "#9a9a9a", fontSize: "12px" });
    label.append(title, detail);
    row.append(label, button(doc, "Join", () => join(entry), true));
    list.append(row);
  }
};
var openPanel = () => {
  const doc = globalThis.document;
  if (!doc?.body) return false;
  closePanel();
  const overlay = doc.createElement("div");
  style(overlay, {
    position: "fixed",
    inset: "0",
    background: "rgba(0, 0, 0, 0.6)",
    zIndex: "10000",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  });
  const panel = doc.createElement("div");
  style(panel, {
    background: "#1e1e21",
    color: "#fff",
    width: "min(560px, 92vw)",
    maxHeight: "80vh",
    display: "flex",
    flexDirection: "column",
    borderRadius: "6px",
    border: "1px solid #3a3a3f",
    fontFamily: "inherit",
    boxShadow: "0 8px 40px rgba(0, 0, 0, 0.5)"
  });
  const header = doc.createElement("div");
  style(header, {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    padding: "12px 14px",
    borderBottom: "1px solid #3a3a3f"
  });
  const heading = doc.createElement("div");
  const title = doc.createElement("div");
  title.textContent = "Kaboom Server List";
  style(title, { fontSize: "15px", fontWeight: "600" });
  const status = doc.createElement("div");
  status.textContent = `${state.entries.length} servers, updated ${ago(state.loadedAt)}`;
  style(status, { color: "#9a9a9a", fontSize: "12px" });
  heading.append(title, status);
  const actions = doc.createElement("div");
  style(actions, { display: "flex", gap: "8px" });
  const list = doc.createElement("div");
  style(list, { overflowY: "auto", padding: "4px 14px 14px" });
  const refreshButton = button(doc, REFRESH_LABEL, () => {
    refreshButton.disabled = true;
    refreshButton.textContent = "Refreshing...";
    return refresh().catch(() => {
    }).finally(() => {
      refreshButton.disabled = false;
      refreshButton.textContent = REFRESH_LABEL;
      status.textContent = `${state.entries.length} servers, updated ${ago(state.loadedAt)}`;
      render(doc, panel, list);
    });
  });
  actions.append(refreshButton, button(doc, CLOSE_LABEL, closePanel));
  header.append(heading, actions);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closePanel();
  });
  panel.append(header, list);
  overlay.append(panel);
  doc.body.append(overlay);
  state.panel = overlay;
  render(doc, panel, list);
  return true;
};

// optmstc.kaboomserverlist/src/commands.js
var USAGE = "ksl [list [count]|search <text>|join <number|address|name>|refresh|status|api <url>|ui]";
var ago2 = (ms) => {
  if (!ms) return "never";
  const seconds = Math.max(0, Math.round((Date.now() - ms) / 1e3));
  if (seconds < 90) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  return minutes < 90 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`;
};
var registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run });
};
var runClientCommand = (input) => {
  const trimmed = input.trim();
  if (!trimmed) return;
  const [name, ...rest] = trimmed.split(/\s+/);
  const command = state.commands.get(name.toLowerCase());
  if (!command) {
    printError(`Unknown client command: ${name}. Type ${getCommandPrefix()}ksl help for the command list`);
    return;
  }
  try {
    const result = command.run(rest.join(" "), rest);
    if (result && typeof result.catch === "function") {
      return result.catch((error) => printError(String(error?.message ?? error)));
    }
    return result;
  } catch (error) {
    printError(String(error?.message ?? error));
  }
};
var printList = (entries) => {
  if (!entries.length) return printChat("No servers are up right now");
  for (const entry of entries) printChat({ text: entryLine(entry), color: "gray" });
};
var registerCommands = () => {
  registerCommand("ksl", USAGE, "Kaboom server list", async (raw) => {
    const [subcommand, ...rest] = raw.trim().split(/\s+/);
    const argument = rest.join(" ").trim();
    switch ((subcommand ?? "status").toLowerCase()) {
      case "status": {
        const updated = state.loadedAt ? `updated ${ago2(state.loadedAt)}` : "never updated";
        printChat(`Kaboom server list: ${state.entries.length} servers up, ${updated}`);
        printChat({ text: `API: ${apiUrl()}`, color: "gray" });
        if (state.error) printError(`Last refresh failed: ${state.error}`);
        return printChat({ text: `Usage: ${getCommandPrefix()}${USAGE}`, color: "gray" });
      }
      case "list": {
        const count = Math.min(Math.max(Number.parseInt(argument, 10) || 10, 1), 50);
        const entries = displayEntries();
        if (!entries.length) return printChat("No servers are up right now");
        printChat(`Kaboom server list (${entries.length} up, showing ${Math.min(count, entries.length)}):`);
        printList(entries.slice(0, count));
        return;
      }
      case "search": {
        if (!argument) return printError(`Usage: ${getCommandPrefix()}ksl search <text>`);
        const matches = searchEntries(argument);
        if (!matches.length) return printChat(`No server matches "${argument}"`);
        printChat(`${matches.length} server(s) match "${argument}":`);
        return printList(matches.slice(0, 20));
      }
      case "join": {
        if (!argument) return printError(`Usage: ${getCommandPrefix()}ksl join <number|address|name>`);
        const entry = findEntry(argument) ?? addressEntry(argument);
        if (!entry) return printError(`No server matches "${argument}". ${getCommandPrefix()}ksl list shows the numbers`);
        printChat(`Joining ${entry.name} at ${entry.address}`);
        if (!join(entry)) printError("This client cannot navigate to a server");
        return;
      }
      case "refresh": {
        printChat("Refreshing the Kaboom server list");
        const entries = await refresh();
        return printChat(`${entries.length} servers are up`);
      }
      case "api": {
        if (!argument) return printChat({ text: `API: ${apiUrl()}`, color: "gray" });
        state.settings.serverListApi = argument;
        const entries = await refresh();
        return printChat(`Using ${argument}: ${entries.length} servers are up`);
      }
      case "ui": {
        if (!openPanel()) return printError("This client has no page to put the panel in");
        return;
      }
      case "help":
        return printChat({ text: `Usage: ${getCommandPrefix()}${USAGE}`, color: "gray" });
      default:
        return printError(`Usage: ${getCommandPrefix()}${USAGE}`);
    }
  });
};

// optmstc.kaboomserverlist/src/bot.js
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
      console.warn("[kaboomserverlist] could not remove listener", event, error);
    }
  }
  state.listeners = [];
  const bot = state.attachedBot;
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
};

// optmstc.kaboomserverlist/src/main.js
function kaboomServerList(mod, context) {
  if (state) kaboomServerListDeactivate();
  setState(createState());
  state.mod = mod;
  state.settings = context?.settings ?? {};
  registerCommands();
  loadCache();
  void refresh().catch(() => {
  });
  startRefreshTimer();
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
  console.log("[kaboomserverlist] loaded");
}
function kaboomServerListDeactivate() {
  if (!state) return;
  state.finished = true;
  stopRefreshTimer();
  closePanel();
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[kaboomserverlist] could not remove lifecycle listener", event, error);
    }
  }
  state.lifecycleListeners = [];
  detachFromBot();
  setState(null);
}
export {
  kaboomServerListDeactivate as deactivate,
  kaboomServerList as default,
  kaboomServerListDeactivate
};
