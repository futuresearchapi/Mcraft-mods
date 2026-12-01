// GENERATED FILE: do not edit. Built from futuresearchapi.directconnect/src by `npm run build`.

// futuresearchapi.directconnect/src/state.js
var state = {
  active: false,
  /** the mod definition MCraft passed in */
  mod: null,
  /** MCraft's settings proxy for this mod; the loader persists writes to it */
  settings: null,
  /** bumped when a setting changes, so the overlay re-renders */
  settingsVersion: 0,
  /** 'idle' | 'loading' | 'ready' | 'unsupported' — the Puter.js script */
  puter: "idle",
  /** the last connection this mod rerouted, as `host:port` */
  lastTarget: "",
  /** set when the transport cannot be used, so the panel can say why */
  error: "",
  /** true once the WebSocket patch is in place */
  patched: false,
  /** true once the serversList overlay is registered */
  registered: false,
  /** cleanup callbacks collected during activation */
  lifecycle: (
    /** @type {Array<() => void>} */
    []
  )
};
var listeners = /* @__PURE__ */ new Set();
var subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
var setState = (patch) => {
  Object.assign(state, patch);
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch (error) {
      console.warn("[directconnect] overlay listener failed", error);
    }
  }
};
var setting = (name, fallback) => {
  const value = state.settings?.[name];
  return value === void 0 || value === null ? fallback : value;
};

// futuresearchapi.directconnect/src/puter.js
var SCRIPT_URL = "https://js.puter.com/v2/";
var loading = null;
var ensurePuter = () => {
  loading ??= load();
  return loading;
};
var load = async () => {
  setState({ puter: "loading" });
  if (!globalThis.puter) await injectScript();
  const Socket = globalThis.puter?.net?.Socket;
  if (typeof Socket !== "function") {
    setState({ puter: "unsupported", error: "Puter.js loaded without puter.net.Socket" });
    throw new Error("puter.net.Socket is not available");
  }
  setState({ puter: "ready", error: "" });
  return Socket;
};
var injectScript = () => new Promise((resolve, reject) => {
  const existing = document.querySelector(`script[src="${SCRIPT_URL}"]`);
  if (existing) {
    existing.addEventListener("load", () => resolve(void 0));
    existing.addEventListener("error", () => reject(new Error("Puter.js failed to load")));
    return;
  }
  const script = document.createElement("script");
  script.src = SCRIPT_URL;
  script.async = true;
  script.addEventListener("load", () => resolve(void 0));
  script.addEventListener("error", () => reject(new Error("Puter.js failed to load")));
  document.head.append(script);
});
var warmUp = () => {
  if (state.puter === "ready" || state.puter === "loading") return;
  void ensurePuter().catch((error) => {
    setState({ error: String(error?.message ?? error) });
  });
};

// futuresearchapi.directconnect/src/transport.js
var DIRECT_HOST = "direct.puter.invalid";
var DIRECT_ORIGIN = `wss://${DIRECT_HOST}/`;
var directUrlFor = (host, port) => `${DIRECT_ORIGIN}?target=${encodeURIComponent(`${host}:${port}`)}`;
var isDirectUrl = (url) => typeof url === "string" && url.startsWith(DIRECT_ORIGIN);
var targetOf = (url) => {
  try {
    return new URL(url).searchParams.get("target") ?? "";
  } catch {
    return "";
  }
};
var splitTarget = (target) => {
  const index = target.lastIndexOf(":");
  if (index === -1) return { host: target, port: 25565 };
  const port = Number(target.slice(index + 1));
  return {
    host: target.slice(0, index),
    port: Number.isInteger(port) && port > 0 ? port : 25565
  };
};
var toArrayBuffer = (data) => {
  if (data instanceof ArrayBuffer) return data;
  if (ArrayBuffer.isView(data)) return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  if (typeof data === "string") return new TextEncoder().encode(data).buffer;
  return new ArrayBuffer(0);
};
var toBytes = (data) => {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return new Uint8Array(0);
};
var messageEvent = (data) => {
  if (typeof MessageEvent === "function") return new MessageEvent("message", { data });
  return Object.assign(new Event("message"), { data });
};
var DirectSocket = class extends EventTarget {
  /** @param {string} url */
  constructor(url) {
    super();
    this.url = url;
    this.readyState = 0;
    this.binaryType = "arraybuffer";
    this.protocol = "";
    this.extensions = "";
    this._socket = null;
    this._queue = [];
    this._closed = false;
    void this._start();
  }
  async _start() {
    const target = targetOf(this.url);
    const { host, port } = splitTarget(target);
    if (!host) {
      this._fail("The connection has no server address");
      return;
    }
    let Socket;
    try {
      Socket = await ensurePuter();
    } catch (error) {
      this._fail(error);
      return;
    }
    if (this._closed) return;
    setState({ lastTarget: `${host}:${port}`, error: "" });
    let socket;
    try {
      socket = new Socket(host, port);
    } catch (error) {
      this._fail(error);
      return;
    }
    this._socket = socket;
    socket.on("open", () => {
      if (this._closed) return;
      this.readyState = 1;
      this.dispatchEvent(new Event("open"));
      for (const chunk of this._queue.splice(0)) this._write(chunk);
    });
    socket.on("data", (data) => {
      this.dispatchEvent(messageEvent(toArrayBuffer(data)));
    });
    socket.on("close", () => {
      if (this.readyState === 3) return;
      this.readyState = 3;
      this.dispatchEvent(new Event("close"));
    });
    socket.on("error", (error) => {
      this._fail(error);
    });
  }
  /** @param {any} chunk */
  _write(chunk) {
    try {
      this._socket?.write(toBytes(chunk));
    } catch (error) {
      this._fail(error);
    }
  }
  /** @param {any} data */
  send(data) {
    if (this._closed) throw new Error("The direct connection is closed");
    const chunk = toBytes(data);
    if (this.readyState === 1) {
      this._write(chunk);
      return;
    }
    this._queue.push(chunk);
  }
  /** @param {any} [reason] */
  _fail(reason) {
    if (this.readyState === 3) return;
    const message = String(reason?.message ?? reason ?? "connection failed");
    setState({ error: `Direct connection failed: ${message}` });
    this.readyState = 3;
    this.dispatchEvent(new Event("error"));
    this.dispatchEvent(new Event("close"));
  }
  close() {
    if (this._closed) return;
    this._closed = true;
    this.readyState = 3;
    try {
      this._socket?.close?.();
    } catch {
    }
    this.dispatchEvent(new Event("close"));
  }
  // The WebSocket surface MCraft and net-browserify reach for.
  addEventListener(type, listener, options) {
    super.addEventListener(type, listener, options);
  }
};
var native = null;
var installWebSocketPatch = () => {
  if (native) return true;
  const Native = globalThis.WebSocket;
  if (typeof Native !== "function") return false;
  native = Native;
  const Patched = function(url, protocols) {
    if (isDirectUrl(url)) return new DirectSocket(String(url));
    return protocols === void 0 ? new Native(url) : new Native(url, protocols);
  };
  Patched.prototype = Native.prototype;
  for (const key of ["CONNECTING", "OPEN", "CLOSING", "CLOSED"]) {
    Patched[key] = Native[key];
  }
  globalThis.WebSocket = /** @type {any} */
  Patched;
  setState({ patched: true });
  return true;
};
var removeWebSocketPatch = () => {
  if (!native) return;
  globalThis.WebSocket = native;
  native = null;
  setState({ patched: false });
};

// futuresearchapi.directconnect/src/connectHook.js
var holder = null;
var descriptor = null;
var currentValue = null;
var isEligible = (options) => {
  if (!options || typeof options !== "object") return false;
  if (options.singleplayer || options.peerId || options.viewerWsConnect || options.worldStateFileContents) return false;
  const server = typeof options.server === "string" ? options.server : "";
  if (!server) return false;
  if (/^wss?:\/\//i.test(server)) return false;
  return true;
};
var splitAddress = (address) => {
  const parts = address.split(":");
  const withVersion = parts.length > 2 && /^\d+\.\d+/.test(parts[parts.length - 1]);
  if (withVersion) parts.pop();
  const port = parts.length > 1 ? Number(parts.pop()) : 25565;
  return {
    host: parts.join(":"),
    port: Number.isInteger(port) && port > 0 ? port : 25565
  };
};
var reroute = (options) => {
  if (!setting("directEnabled", true)) return;
  if (!isEligible(options)) return;
  const { host, port } = splitAddress(options.server);
  if (!host) return;
  const direct = directUrlFor(host, port);
  if (options.server === direct) return;
  options.server = direct;
  options.saveServerToHistory = false;
  setState({ lastTarget: `${host}:${port}` });
};
var installConnectHook = () => {
  if (holder) return true;
  const candidate = globalThis.lastConnectOptions;
  if (!candidate || typeof candidate !== "object") return false;
  const existing = Object.getOwnPropertyDescriptor(candidate, "value");
  if (!existing || existing.get) return false;
  holder = candidate;
  descriptor = existing;
  currentValue = existing.value ?? null;
  Object.defineProperty(holder, "value", {
    configurable: true,
    enumerable: true,
    get: () => currentValue,
    set: (next) => {
      currentValue = next;
      try {
        reroute(next);
      } catch (error) {
        console.warn("[directconnect] could not make this connection direct", error);
      }
    }
  });
  return true;
};
var removeConnectHook = () => {
  if (!holder || !descriptor) return;
  try {
    Object.defineProperty(holder, "value", { ...descriptor, value: currentValue });
  } catch (error) {
    console.warn("[directconnect] could not restore lastConnectOptions", error);
  }
  holder = null;
  descriptor = null;
};

// futuresearchapi.directconnect/src/overlay.js
var PLACE = "serversList";
var WRAPPER_ID = "direct-connect";
var panel = {
  position: "fixed",
  right: "16px",
  bottom: "16px",
  width: "244px",
  zIndex: "10001",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  padding: "10px",
  background: "rgba(30, 30, 33, 0.97)",
  color: "#fff",
  border: "1px solid #3a3a3f",
  borderRadius: "6px",
  boxShadow: "0 8px 40px rgba(0, 0, 0, 0.5)",
  fontFamily: "inherit",
  fontSize: "12px",
  lineHeight: "1.35"
};
var header = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" };
var title = { fontSize: "13px", fontWeight: "600", letterSpacing: "0.02em" };
var dot = { width: "8px", height: "8px", borderRadius: "50%", display: "inline-block" };
var status = { fontSize: "11px", wordBreak: "break-word" };
var registerOverlay = () => {
  const ui = globalThis.mcraft?.ui;
  if (!ui || typeof ui.registerReactWrapper !== "function") return false;
  ui.registerReactWrapper(PLACE, WRAPPER_ID, DirectOverlay);
  state.registered = true;
  return true;
};
var unregisterOverlay = () => {
  const registered = globalThis.mcraft?.ui?.registeredReactWrappers;
  if (registered?.[PLACE]) delete registered[PLACE][WRAPPER_ID];
  state.registered = false;
};
var DirectOverlay = (props) => {
  const React = globalThis.mcraft?.React;
  if (!React) return props?.children ?? null;
  const children = props?.children ?? null;
  if (props?.hidden) return children;
  return React.createElement(React.Fragment, null, children, React.createElement(DirectPanel));
};
var DirectPanel = () => {
  const React = globalThis.mcraft?.React;
  const h = React.createElement;
  const [, bump] = React.useState(0);
  React.useEffect(() => subscribe(() => bump((value) => value + 1)), []);
  const enabled = Boolean(setting("directEnabled", true));
  const toggle = () => {
    if (!state.settings) return;
    state.settings.directEnabled = !enabled;
    setState({ settingsVersion: state.settingsVersion + 1, error: "" });
  };
  const line = () => {
    if (!state.patched) return { text: "This MCraft build has no WebSocket to take over", color: "#ff8f8f" };
    if (state.error) return { text: state.error, color: "#ff8f8f" };
    if (state.puter === "loading") return { text: "Loading the TCP transport\u2026", color: "#d0d0d0" };
    if (state.puter === "unsupported") return { text: "The TCP transport is unavailable", color: "#ff8f8f" };
    if (!enabled) return { text: "Off: connections use MCraft's proxy", color: "#9a9a9a" };
    if (state.lastTarget) return { text: `Direct \xB7 ${state.lastTarget}`, color: "#8ce07a" };
    return { text: "On: the next connection goes straight to the server", color: "#8ce07a" };
  };
  const current = line();
  return h(
    "div",
    { style: panel, "data-test-id": "direct-connect-panel" },
    h(
      "div",
      { style: header },
      h("span", { style: title }, "Direct connect"),
      h("span", { style: { ...dot, background: enabled ? "#4caf50" : "#e05252" }, "aria-hidden": true })
    ),
    h(
      "button",
      {
        type: "button",
        style: {
          width: "100%",
          padding: "6px 8px",
          border: "none",
          borderRadius: "4px",
          color: "#fff",
          font: "inherit",
          fontSize: "12px",
          cursor: "pointer",
          background: enabled ? "#2f7d32" : "#a33a3a"
        },
        title: enabled ? "Connect through a real TCP socket instead of the proxy" : "Use MCraft's proxy again",
        onClick: toggle
      },
      enabled ? "Direct: on" : "Direct: off"
    ),
    h("div", { style: { ...status, color: current.color } }, current.text)
  );
};

// futuresearchapi.directconnect/src/main.js
var bindSettings = () => {
  const valtio = globalThis.mcraft?.valtio;
  const settings = state.settings;
  if (!valtio?.subscribe || !settings) return;
  const unsubscribe = valtio.subscribe(settings, () => {
    setState({ settingsVersion: state.settingsVersion + 1 });
  });
  state.lifecycle.push(unsubscribe);
};
function directConnect(mod, context) {
  if (state.active) directConnectDeactivate();
  state.active = true;
  state.mod = mod;
  state.settings = context?.settings ?? {};
  const patched = installWebSocketPatch();
  if (!patched) console.warn("[directconnect] no WebSocket in this environment, direct connections are unavailable");
  const hooked = installConnectHook();
  if (!hooked) console.warn("[directconnect] MCraft connect options not found, connections cannot be rerouted yet");
  const registered = registerOverlay();
  if (!registered) console.warn("[directconnect] no React UI API on this MCraft build, skipping the overlay");
  bindSettings();
  warmUp();
  console.log("[directconnect] loaded");
}
function directConnectDeactivate() {
  if (!state.active) return;
  for (const cleanup of state.lifecycle) {
    try {
      cleanup();
    } catch (error) {
      console.warn("[directconnect] cleanup failed", error);
    }
  }
  state.lifecycle = [];
  unregisterOverlay();
  removeConnectHook();
  removeWebSocketPatch();
  setState({
    active: false,
    settings: null,
    puter: "idle",
    lastTarget: "",
    error: ""
  });
}
export {
  directConnectDeactivate as deactivate,
  directConnect as default,
  directConnectDeactivate
};
