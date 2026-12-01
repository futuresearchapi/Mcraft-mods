// GENERATED FILE: do not edit. Built from futuresearchapi.tortransport/src by `npm run build`.

// futuresearchapi.tortransport/src/state.js
var state = {
  active: false,
  /** the mod definition MCraft passed in */
  mod: null,
  /** MCraft's settings proxy for this mod; the loader persists writes to it */
  settings: null,
  /** bumped when the settings proxy changes, so the overlay re-renders */
  settingsVersion: 0,
  /** @type {Phase} */
  phase: "off",
  endpoint: "",
  exitIp: "",
  country: "",
  countryCode: "",
  error: "",
  busy: false,
  checkedAt: 0,
  /** true once the lastConnectOptions hook is in place */
  hooked: false,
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
var notify = () => {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch (error) {
      console.warn("[tortransport] overlay listener failed", error);
    }
  }
};
var setState = (patch) => {
  Object.assign(state, patch);
  notify();
};
var setting = (name, fallback) => {
  const value = state.settings?.[name];
  return value === void 0 || value === null ? fallback : value;
};

// futuresearchapi.tortransport/src/torClient.js
var REQUEST_TIMEOUT_MS = 8e3;
var normalizeEndpoint = (value) => String(value ?? "").trim().replace(/\/+$/, "");
var describeError = (error) => {
  if (!error) return "Unknown error";
  const message = (
    /** @type {any} */
    error?.message ?? String(error)
  );
  if (message === "The operation was aborted.") return "The Tor proxy did not answer";
  return message;
};
var readStatus = (json) => {
  if (!json || typeof json !== "object") return { connected: false, exitIp: "", country: "", countryCode: "" };
  const exitIp = json.exitIp ?? json.exit_ip ?? json.ip ?? "";
  const countryCode = String(json.countryCode ?? json.country_code ?? json.cc ?? "").toUpperCase();
  const country = String(json.country ?? json.countryName ?? countryCode ?? "");
  const connected = json.connected ?? json.torConnected ?? Boolean(exitIp);
  return {
    connected: Boolean(connected),
    exitIp: String(exitIp || ""),
    country,
    countryCode
  };
};
var fields = (status2) => ({
  exitIp: status2.exitIp,
  country: status2.country,
  countryCode: status2.countryCode
});
var request = async (path, { method = "GET", body } = {}) => {
  const endpoint = normalizeEndpoint(setting("torEndpoint", ""));
  if (!endpoint) throw new Error("No Tor proxy URL is set in this mod's settings");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let response;
    try {
      response = await fetch(`${endpoint}${path}`, {
        method,
        signal: controller.signal,
        headers: body === void 0 ? void 0 : { "Content-Type": "application/json" },
        body: body === void 0 ? void 0 : JSON.stringify(body)
      });
    } catch (error) {
      if (controller.signal.aborted) throw new Error("The Tor proxy did not answer");
      throw new Error(`Could not reach the Tor proxy (${describeError(error)})`);
    }
    if (!response.ok) throw new Error(`The Tor proxy answered ${response.status} for ${path}`);
    const text = await response.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  } finally {
    clearTimeout(timer);
  }
};
var refreshStatus = async ({ silent = false } = {}) => {
  const endpoint = normalizeEndpoint(setting("torEndpoint", ""));
  setState({ endpoint });
  if (!endpoint) {
    setState({ phase: "off", error: "" });
    return null;
  }
  if (!silent) setState({ phase: "checking", error: "" });
  try {
    const status2 = readStatus(await request("/tor/status"));
    setState({
      ...fields(status2),
      phase: status2.connected ? "connected" : "disconnected",
      error: "",
      checkedAt: Date.now()
    });
    return status2;
  } catch (error) {
    setState({ phase: "unreachable", error: describeError(error), checkedAt: Date.now() });
    return null;
  }
};
var requireStatus = async () => {
  const status2 = readStatus(await request("/tor/status"));
  setState({ ...fields(status2), phase: status2.connected ? "connected" : "disconnected", error: "" });
  return status2;
};
var ensureSession = async () => {
  const status2 = await requireStatus();
  if (status2.connected) return status2;
  await request("/tor/connect", { method: "POST" });
  return requireStatus();
};
var newIdentity = async () => {
  await ensureSession();
  await request("/tor/new-identity", { method: "POST" });
  return refreshStatus();
};
var setExitCountry = async (country) => {
  await request("/tor/exit-location", { method: "POST", body: { country: String(country ?? "") } });
  await request("/tor/new-identity", { method: "POST" }).catch(() => {
  });
  return refreshStatus();
};
var disconnectSession = async () => {
  await request("/tor/disconnect", { method: "POST" });
  return refreshStatus();
};

// futuresearchapi.tortransport/src/connectHook.js
var holder = null;
var descriptor = null;
var currentValue = null;
var isProxyEligible = (options) => {
  if (!options || typeof options !== "object") return false;
  if (options.singleplayer || options.peerId || options.viewerWsConnect || options.worldStateFileContents) return false;
  const server = typeof options.server === "string" ? options.server : "";
  if (!server) return false;
  if (/^wss?:\/\//i.test(server)) return false;
  return true;
};
var applyTorProxy = (options) => {
  if (!setting("torEnabled", false)) return;
  const endpoint = normalizeEndpoint(setting("torEndpoint", ""));
  if (!endpoint) return;
  if (!isProxyEligible(options)) return;
  if (options.proxy === endpoint) return;
  options.proxy = endpoint;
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
        applyTorProxy(next);
      } catch (error) {
        console.warn("[tortransport] could not point the connection at the Tor proxy", error);
      }
    }
  });
  state.hooked = true;
  return true;
};
var removeConnectHook = () => {
  if (!holder || !descriptor) return;
  try {
    Object.defineProperty(holder, "value", { ...descriptor, value: currentValue });
  } catch (error) {
    console.warn("[tortransport] could not restore lastConnectOptions", error);
  }
  holder = null;
  descriptor = null;
  state.hooked = false;
};

// futuresearchapi.tortransport/src/overlay.js
var PLACE = "serversList";
var WRAPPER_ID = "tor-transport";
var POLL_MS = 15e3;
var NO_ENDPOINT = "Set the Tor proxy URL in this mod's settings";
var EXIT_COUNTRIES = [
  ["", "Anywhere"],
  ["NL", "Netherlands"],
  ["US", "United States"],
  ["DE", "Germany"],
  ["CH", "Switzerland"],
  ["SE", "Sweden"],
  ["NO", "Norway"],
  ["FI", "Finland"],
  ["DK", "Denmark"],
  ["IS", "Iceland"],
  ["FR", "France"],
  ["GB", "United Kingdom"],
  ["AT", "Austria"],
  ["BE", "Belgium"],
  ["CZ", "Czechia"],
  ["PL", "Poland"],
  ["RO", "Romania"],
  ["ES", "Spain"],
  ["IT", "Italy"],
  ["LU", "Luxembourg"],
  ["CA", "Canada"],
  ["BR", "Brazil"],
  ["JP", "Japan"],
  ["SG", "Singapore"],
  ["AU", "Australia"]
];
var panel = {
  position: "fixed",
  right: "16px",
  bottom: "16px",
  width: "236px",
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
var button = {
  width: "100%",
  padding: "6px 8px",
  border: "none",
  borderRadius: "4px",
  color: "#fff",
  font: "inherit",
  fontSize: "12px",
  cursor: "pointer"
};
var row = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" };
var picker = {
  flex: "1",
  minWidth: "0",
  padding: "4px 6px",
  background: "#2b2b2f",
  color: "#fff",
  border: "1px solid #3a3a3f",
  borderRadius: "4px",
  font: "inherit",
  fontSize: "12px"
};
var status = { fontSize: "11px", wordBreak: "break-word" };
var registerOverlay = () => {
  const ui = globalThis.mcraft?.ui;
  if (!ui || typeof ui.registerReactWrapper !== "function") return false;
  ui.registerReactWrapper(PLACE, WRAPPER_ID, TorOverlay);
  state.registered = true;
  return true;
};
var unregisterOverlay = () => {
  const registered = globalThis.mcraft?.ui?.registeredReactWrappers;
  if (registered?.[PLACE]) delete registered[PLACE][WRAPPER_ID];
  state.registered = false;
};
var TorOverlay = (props) => {
  const React = globalThis.mcraft?.React;
  if (!React) return props?.children ?? null;
  const children = props?.children ?? null;
  if (props?.hidden) return children;
  return React.createElement(React.Fragment, null, children, React.createElement(TorPanel));
};
var TorPanel = () => {
  const React = globalThis.mcraft?.React;
  const h = React.createElement;
  const [, bump] = React.useState(0);
  const endpoint = normalizeEndpoint(setting("torEndpoint", ""));
  const enabled = Boolean(setting("torEnabled", false));
  const exitCountry = String(setting("torExitCountry", "") || "").toUpperCase();
  const busy = state.busy;
  React.useEffect(() => subscribe(() => bump((value) => value + 1)), []);
  React.useEffect(() => {
    void refreshStatus({ silent: true });
    if (!endpoint) return void 0;
    const timer = setInterval(() => {
      void refreshStatus({ silent: true });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [endpoint, enabled]);
  const toggle = async () => {
    if (!state.settings) return;
    if (!endpoint) {
      setState({ error: NO_ENDPOINT });
      return;
    }
    const next = !enabled;
    state.settings.torEnabled = next;
    setState({ settingsVersion: state.settingsVersion + 1, error: "", phase: next ? state.phase : "off" });
    if (!next) {
      if (!globalThis.bot?.player) await disconnectSession().catch(() => {
      });
      return;
    }
    await refreshStatus().catch(() => {
    });
  };
  const changeIp = async () => {
    if (!endpoint || busy) return;
    setState({ busy: true, error: "" });
    try {
      await newIdentity();
    } catch (error) {
      setState({ error: describeError(error), phase: "unreachable" });
    } finally {
      setState({ busy: false });
    }
  };
  const changeExit = async (next) => {
    if (!state.settings) return;
    state.settings.torExitCountry = next;
    setState({ settingsVersion: state.settingsVersion + 1, error: "", busy: Boolean(endpoint) });
    if (!endpoint) {
      setState({ busy: false });
      return;
    }
    try {
      await setExitCountry(next);
    } catch (error) {
      setState({ error: describeError(error) });
    } finally {
      setState({ busy: false });
    }
  };
  const line = () => {
    if (!endpoint) return { text: NO_ENDPOINT, color: "#e0b341" };
    if (state.error) return { text: state.error, color: "#ff8f8f" };
    if (busy) return { text: "Working\u2026", color: "#d0d0d0" };
    switch (state.phase) {
      case "connected": {
        const place = state.country || state.countryCode;
        return {
          text: `Exit ${state.exitIp || "unknown"}${place ? ` \xB7 ${place}` : ""}`,
          color: "#8ce07a"
        };
      }
      case "checking":
        return { text: "Checking the Tor proxy\u2026", color: "#d0d0d0" };
      case "disconnected":
        return { text: "Tor session not connected \xB7 Change IP connects it", color: "#e0b341" };
      case "unreachable":
        return { text: "Tor proxy unreachable", color: "#ff8f8f" };
      default:
        return { text: enabled ? "On for new connections" : "Off: connections go direct", color: "#9a9a9a" };
    }
  };
  const current = line();
  return h(
    "div",
    { style: panel, "data-test-id": "tor-transport-panel" },
    h(
      "div",
      { style: header },
      h("span", { style: title }, "Tor"),
      h("span", { style: { ...dot, background: enabled ? "#4caf50" : "#e05252" }, "aria-hidden": true })
    ),
    h(
      "button",
      {
        type: "button",
        style: { ...button, background: enabled ? "#2f7d32" : "#a33a3a" },
        title: enabled ? "Send the next connection through the Tor proxy" : "Stop using the Tor proxy",
        onClick: toggle
      },
      enabled ? "Tor: on" : "Tor: off"
    ),
    h(
      "button",
      {
        type: "button",
        style: { ...button, background: "#4a4a4f", opacity: !endpoint || busy ? 0.6 : 1, cursor: !endpoint || busy ? "default" : "pointer" },
        title: "New Tor circuit, and connect the session first if it is not up yet",
        disabled: !endpoint || busy,
        onClick: changeIp
      },
      busy ? "Changing IP\u2026" : "Change IP"
    ),
    h(
      "label",
      { style: row },
      h("span", null, "Exit location"),
      h(
        "select",
        {
          style: { ...picker, opacity: !endpoint || busy ? 0.6 : 1 },
          value: exitCountry,
          disabled: !endpoint || busy,
          onChange: (event) => void changeExit(event.target.value),
          title: "Preferred Tor exit country"
        },
        EXIT_COUNTRIES.map(([code, label]) => h("option", { key: code || "any", value: code }, label))
      )
    ),
    h("div", { style: { ...status, color: current.color } }, current.text)
  );
};

// futuresearchapi.tortransport/src/main.js
var bindSettings = () => {
  const valtio = globalThis.mcraft?.valtio;
  const settings = state.settings;
  if (!valtio?.subscribe || !settings) return;
  const unsubscribe = valtio.subscribe(settings, () => {
    setState({ settingsVersion: state.settingsVersion + 1 });
    void refreshStatus({ silent: true });
  });
  state.lifecycle.push(unsubscribe);
};
function torTransport(mod, context) {
  if (state.active) torTransportDeactivate();
  state.active = true;
  state.mod = mod;
  state.settings = context?.settings ?? {};
  const hooked = installConnectHook();
  if (!hooked) console.warn("[tortransport] MCraft connect options not found, Tor cannot be applied yet");
  const registered = registerOverlay();
  if (!registered) console.warn("[tortransport] no React UI API on this MCraft build, skipping the overlay");
  bindSettings();
  void refreshStatus({ silent: true }).catch(() => {
  });
  console.log("[tortransport] loaded");
}
function torTransportDeactivate() {
  if (!state.active) return;
  for (const cleanup of state.lifecycle) {
    try {
      cleanup();
    } catch (error) {
      console.warn("[tortransport] cleanup failed", error);
    }
  }
  state.lifecycle = [];
  unregisterOverlay();
  removeConnectHook();
  setState({
    active: false,
    settings: null,
    phase: "off",
    endpoint: "",
    exitIp: "",
    country: "",
    countryCode: "",
    error: "",
    busy: false,
    checkedAt: 0
  });
}
export {
  torTransportDeactivate as deactivate,
  torTransport as default,
  torTransportDeactivate
};
