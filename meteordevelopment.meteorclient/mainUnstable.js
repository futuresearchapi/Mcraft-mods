// GENERATED FILE: do not edit. Built from meteordevelopment.meteorclient/src by `npm run build`.
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// meteordevelopment.meteorclient/src/constants.js
var DEFAULT_COMMAND_PREFIX, CONFIG_KEY, CONFIG_VERSION, TICK_MS;
var init_constants = __esm({
  "meteordevelopment.meteorclient/src/constants.js"() {
    DEFAULT_COMMAND_PREFIX = ".";
    CONFIG_KEY = "meteorclient:config";
    CONFIG_VERSION = 1;
    TICK_MS = 50;
  }
});

// meteordevelopment.meteorclient/src/state.js
var state, setState, createState;
var init_state = __esm({
  "meteordevelopment.meteorclient/src/state.js"() {
    state = null;
    setState = (value) => {
      state = value;
    };
    createState = () => ({
      mod: null,
      settings: {},
      /** @type {Map<string, any>} name -> Module */
      modules: /* @__PURE__ */ new Map(),
      /** @type {Map<string, { usage: string, description: string, run: (raw: string, args: string[]) => any }>} */
      commands: /* @__PURE__ */ new Map(),
      /** Meteor's category order (Categories.java). */
      categories: ["Combat", "Player", "Movement", "Render", "World", "Misc"],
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
      finished: false
    });
  }
});

// meteordevelopment.meteorclient/src/config.js
var config_exports = {};
__export(config_exports, {
  loadConfig: () => loadConfig,
  saveConfig: () => saveConfig
});
var saveConfig, read, loadConfig;
var init_config = __esm({
  "meteordevelopment.meteorclient/src/config.js"() {
    init_constants();
    init_state();
    saveConfig = () => {
      try {
        const active = [];
        const settings = {};
        for (const module of state?.modules?.values() ?? []) {
          if (module.active) active.push(module.name);
          settings[module.name] = module.settings.toObject();
        }
        globalThis.localStorage?.setItem(CONFIG_KEY, JSON.stringify({ version: CONFIG_VERSION, active, settings }));
      } catch (error) {
        console.warn("[meteorclient] could not save the config", error);
      }
    };
    read = () => {
      try {
        const raw = globalThis.localStorage?.getItem(CONFIG_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.version !== CONFIG_VERSION) return null;
        return parsed;
      } catch {
        return null;
      }
    };
    loadConfig = (enable) => {
      const config = read();
      if (!config) return 0;
      let restored = 0;
      for (const module of state?.modules?.values() ?? []) {
        module.settings.load(config.settings?.[module.name]);
        if (Array.isArray(config.active) && config.active.includes(module.name)) {
          enable(module);
          restored++;
        }
      }
      return restored;
    };
  }
});

// meteordevelopment.meteorclient/src/settings.js
init_constants();
init_state();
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
var getCommandPrefix = () => getStringSetting("commandPrefix", DEFAULT_COMMAND_PREFIX);

// meteordevelopment.meteorclient/src/bot.js
init_state();
var patchedChat = function(message, ...args) {
  if (typeof message !== "string" || !state.originalChat) {
    return state.originalChat?.apply(this, [message, ...args]);
  }
  const prefix = getCommandPrefix();
  if (prefix && message.startsWith(prefix)) {
    if (message.startsWith(prefix + prefix)) {
      return state.originalChat.apply(this, [message.slice(prefix.length), ...args]);
    }
    const handled = runClientCommand(message.slice(prefix.length));
    if (handled) return;
  }
  return state.originalChat.apply(this, [message, ...args]);
};
var runCommand = () => false;
var setCommandRunner = (runner) => {
  runCommand = runner;
};
var runClientCommand = (input) => runCommand(input);
var detachFromBot = () => {
  for (const { bot: bot2, event, handler } of state.listeners) {
    try {
      bot2.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[meteorclient] could not remove listener", event, error);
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

// meteordevelopment.meteorclient/src/output.js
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
    console.log("[meteorclient]", typeof payload === "string" ? payload : JSON.stringify(payload));
  }
};
var printError = (message) => printChat({ text: message, color: "red" });

// meteordevelopment.meteorclient/src/commands.js
init_state();

// meteordevelopment.meteorclient/src/systems/modules/modules.js
init_state();

// meteordevelopment.meteorclient/src/systems/modules/catalog.js
var CATALOG = [
  {
    "className": "AnchorAura",
    "category": "Combat",
    "name": "anchor-aura",
    "title": "Anchor Aura",
    "description": "Automatically places and breaks Respawn Anchors to harm entities.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "target-range",
        "description": "Range in which to target players.",
        "default": 10
      },
      {
        "type": "double",
        "name": "min-damage",
        "description": "The minimum damage to inflict on your target.",
        "default": 7
      },
      {
        "type": "double",
        "name": "max-self-damage",
        "description": "The maximum damage to inflict on yourself.",
        "default": 7
      },
      {
        "type": "bool",
        "name": "anti-suicide",
        "description": "Will not place and break anchors if they will kill you.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swap-back",
        "description": "Switches to your previous slot after using anchors.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates server-side towards the anchors being placed/broken.",
        "default": true
      },
      {
        "type": "bool",
        "name": "place",
        "description": "Allows Anchor Aura to place anchors.",
        "default": true
      },
      {
        "type": "int",
        "name": "place-delay",
        "description": "The tick delay between placing anchors.",
        "default": 5
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "The range at which anchors can be placed.",
        "default": 4
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to place anchors when behind blocks.",
        "default": 4
      },
      {
        "type": "bool",
        "name": "air-place",
        "description": "Allows Anchor Aura to place anchors in the air.",
        "default": true
      },
      {
        "type": "int",
        "name": "charge-delay",
        "description": "The tick delay it takes to charge anchors.",
        "default": 1
      },
      {
        "type": "int",
        "name": "break-delay",
        "description": "The tick delay it takes to break anchors.",
        "default": 1
      },
      {
        "type": "double",
        "name": "break-range",
        "description": "Range in which to break anchors.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to break anchors when behind blocks.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "pause-on-use",
        "description": "Pauses while using an item.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-mine",
        "description": "Pauses while mining blocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-CA",
        "description": "Pauses while Crystal Aura is placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Whether to swing your hand client-side.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders the block where it is placing an anchor.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color for positions to be placed.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color for positions to be placed.",
        "default": null
      }
    ]
  },
  {
    "className": "AntiAnvil",
    "category": "Combat",
    "name": "anti-anvil",
    "title": "Anti Anvil",
    "description": "Automatically prevents Auto Anvil by placing between you and the anvil.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "swing",
        "description": "Swings your hand client-side when placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Makes you rotate when placing.",
        "default": true
      }
    ]
  },
  {
    "className": "AntiBed",
    "category": "Combat",
    "name": "anti-bed",
    "title": "Anti Bed",
    "description": "Places string to prevent beds being placed on you.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "place-string-top",
        "description": "Places string above you.",
        "default": false
      },
      {
        "type": "bool",
        "name": "place-string-middle",
        "description": "Places string in your upper hitbox.",
        "default": true
      },
      {
        "type": "bool",
        "name": "place-string-bottom",
        "description": "Places string at your feet.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-in-hole",
        "description": "Only functions when you are standing in a hole.",
        "default": true
      }
    ]
  },
  {
    "className": "ArrowDodge",
    "category": "Combat",
    "name": "arrow-dodge",
    "title": "Arrow Dodge",
    "description": "Tries to dodge arrows coming at you.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "move-speed",
        "description": "How fast should you be when dodging arrow.",
        "default": 1
      },
      {
        "type": "double",
        "name": "distance-check",
        "description": "How far should an arrow be from the player to be considered not hitting.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "ground-check",
        "description": "Tries to prevent you from falling to your death.",
        "default": true
      },
      {
        "type": "bool",
        "name": "all-projectiles",
        "description": "Dodge all projectiles, not only arrows.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-own",
        "description": "Ignore your own projectiles.",
        "default": true
      },
      {
        "type": "int",
        "name": "simulation-steps",
        "description": "How many steps to simulate projectiles. Zero for no limit.",
        "default": 500
      }
    ]
  },
  {
    "className": "AttributeSwap",
    "category": "Combat",
    "name": "attribute-swap",
    "title": "Attribute Swap",
    "description": "Swaps to a target slot when you attack.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "target-slot",
        "description": "Hotbar slot to swap to (1-9).",
        "default": 1
      },
      {
        "type": "bool",
        "name": "swap-on-miss",
        "description": "Whether to swap on a missed attack. Useful for quickly lunging with spears.",
        "default": false
      },
      {
        "type": "bool",
        "name": "swap-back",
        "description": "Swap back to the original slot after a delay.",
        "default": true
      },
      {
        "type": "int",
        "name": "swap-back-delay",
        "description": "Delay in ticks before swapping back.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "shield-breaker",
        "description": "Automatically swaps to an axe if the target is blocking.",
        "default": true
      },
      {
        "type": "bool",
        "name": "durability-saver",
        "description": "Swaps to a non-damageable item to save durability on the main weapon.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sword-swapping",
        "description": "Enables smart swapping for sword enchantments.",
        "default": true
      },
      {
        "type": "bool",
        "name": "mace-swapping",
        "description": "Enables smart swapping for mace enchantments.",
        "default": true
      },
      {
        "type": "bool",
        "name": "spear-swapping",
        "description": "Enables smart swapping for spear enchantments.",
        "default": true
      },
      {
        "type": "bool",
        "name": "other-swapping",
        "description": "Enables smart swapping for other enchantments like Impaling.",
        "default": true
      },
      {
        "type": "bool",
        "name": "fire-aspect",
        "description": "Swaps to an item with Fire Aspect to set the target on fire, if target isn't already on fire",
        "default": true
      },
      {
        "type": "bool",
        "name": "looting",
        "description": "Swaps to an item with Looting for better drops or more experience. Only prefers for mobs (but fire aspect is priority)",
        "default": true
      },
      {
        "type": "bool",
        "name": "sharpness",
        "description": "Swaps to an item with Sharpness for increased damage against all entities.",
        "default": true
      },
      {
        "type": "bool",
        "name": "smite",
        "description": "Swaps to an item with Smite for increased damage against undead mobs.",
        "default": true
      },
      {
        "type": "bool",
        "name": "bane-of-arthropods",
        "description": "Swaps to an item with Bane of Arthropods for increased damage against arthropods.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sweeping-edge",
        "description": "Swaps to an item with Sweeping Edge for increased sweeping attack damage.",
        "default": true
      },
      {
        "type": "bool",
        "name": "regular-mace",
        "description": "Swaps to a regular Mace when falling if no better option is available.",
        "default": true
      },
      {
        "type": "bool",
        "name": "density",
        "description": "Swaps to a Mace with Density to deal increased damage when falling.",
        "default": true
      },
      {
        "type": "bool",
        "name": "breach",
        "description": "Swaps to a Mace with Breach to reduce the target's armor effectiveness.",
        "default": true
      },
      {
        "type": "bool",
        "name": "wind-burst",
        "description": "Swaps to a Mace with Wind Burst to launch up when hitting while falling.",
        "default": true
      },
      {
        "type": "bool",
        "name": "impaling",
        "description": "Swaps to an item with Impaling for increased damage against aquatic mobs.",
        "default": true
      },
      {
        "type": "bool",
        "name": "lunge",
        "description": "Swaps to a spear with Lunge for traveling.",
        "default": true
      },
      {
        "type": "bool",
        "name": "hitbox",
        "description": "Swaps to a spear for extended reach when target is far.",
        "default": true
      },
      {
        "type": "bool",
        "name": "exclude-lunge-from-hitbox",
        "description": "Don't use lunge-enchanted spears for hitbox extension.",
        "default": true
      },
      {
        "type": "bool",
        "name": "only-on-weapon",
        "description": "Only swaps when holding a selected weapon in hand.",
        "default": false
      },
      {
        "type": "bool",
        "name": "sword",
        "description": "Works while holding a sword.",
        "default": true
      },
      {
        "type": "bool",
        "name": "axe",
        "description": "Works while holding an axe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pickaxe",
        "description": "Works while holding a pickaxe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "shovel",
        "description": "Works while holding a shovel.",
        "default": true
      },
      {
        "type": "bool",
        "name": "hoe",
        "description": "Works while holding a hoe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "mace",
        "description": "Works while holding a mace.",
        "default": true
      },
      {
        "type": "bool",
        "name": "spear",
        "description": "Works while holding a spear.",
        "default": true
      },
      {
        "type": "bool",
        "name": "trident",
        "description": "Works while holding a trident.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoAnvil",
    "category": "Combat",
    "name": "auto-anvil",
    "title": "Auto Anvil",
    "description": "Automatically places anvils above players to destroy helmets.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "target-range",
        "description": "The radius in which players get targeted.",
        "default": 4
      },
      {
        "type": "int",
        "name": "height",
        "description": "The height to place anvils at.",
        "default": 2
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The delay in between anvil placements.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "place-at-feet",
        "description": "Automatically places a button or pressure plate at the targets feet to break the anvils.",
        "default": true
      },
      {
        "type": "bool",
        "name": "multi-place",
        "description": "Places multiple anvils at once.",
        "default": true
      },
      {
        "type": "bool",
        "name": "toggle-on-break",
        "description": "Toggles when the target's helmet slot is empty.",
        "default": false
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically rotates towards the position anvils/pressure plates/buttons are placed.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoArmor",
    "category": "Combat",
    "name": "auto-armor",
    "title": "Auto Armor",
    "description": "Automatically equips armor.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "swap-delay",
        "description": "The delay between equipping armor pieces.",
        "default": 1
      },
      {
        "type": "enchantmentList",
        "name": "avoided-enchantments",
        "description": "Enchantments that should be avoided.",
        "default": []
      },
      {
        "type": "bool",
        "name": "blast-prot-leggings",
        "description": "Uses blast protection for leggings regardless of preferred protection.",
        "default": true
      },
      {
        "type": "bool",
        "name": "anti-break",
        "description": "Takes off armor if it is about to break.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-elytra",
        "description": "Will not replace your elytra if you have it equipped.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoCity",
    "category": "Combat",
    "name": "auto-city",
    "title": "Auto City",
    "description": "Automatically mine blocks next to someone's feet.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "target-range",
        "description": "The radius in which players get targeted.",
        "default": 5.5
      },
      {
        "type": "double",
        "name": "break-range",
        "description": "How close a block must be to you to be considered.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "support",
        "description": "If there is no block below a city block it will place one before mining.",
        "default": true
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "How far away to try and place a block.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically rotates you towards the city block.",
        "default": true
      },
      {
        "type": "bool",
        "name": "chat-info",
        "description": "Whether the module should send messages in chat.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swing-hand",
        "description": "Whether to render your hand swinging.",
        "default": false
      },
      {
        "type": "bool",
        "name": "render-block",
        "description": "Whether to render the block being broken.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the rendering.",
        "default": null
      }
    ]
  },
  {
    "className": "AutoEXP",
    "category": "Combat",
    "name": "auto-exp",
    "title": "Auto Exp",
    "description": "Automatically repairs your armor and tools in pvp.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "replenish",
        "description": "Automatically replenishes exp into a selected hotbar slot.",
        "default": true
      },
      {
        "type": "bool",
        "name": "only-on-ground",
        "description": "Only throw when the player is on the ground.",
        "default": false
      },
      {
        "type": "int",
        "name": "exp-slot",
        "description": "The slot to replenish exp into.",
        "default": 6
      },
      {
        "type": "int",
        "name": "min-threshold",
        "description": "The minimum durability percentage that an item needs to fall to, to be repaired.",
        "default": 30
      },
      {
        "type": "int",
        "name": "max-threshold",
        "description": "The maximum durability percentage to repair items to.",
        "default": 80
      }
    ]
  },
  {
    "className": "AutoLog",
    "category": "Combat",
    "name": "auto-log",
    "title": "Auto Log",
    "description": "Automatically disconnects you when certain requirements are met.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "health",
        "description": "Automatically disconnects when health is lower or equal to this value. Set to 0 to disable.",
        "default": 6
      },
      {
        "type": "bool",
        "name": "predict-incoming-damage",
        "description": "Disconnects when it detects you're about to take enough damage to set you under the 'health' setting.",
        "default": true
      },
      {
        "type": "int",
        "name": "totem-pops",
        "description": "Disconnects when you have popped this many totems. Set to 0 to disable.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "only-trusted",
        "description": "Disconnects when a player not on your friends list appears in render distance.",
        "default": false
      },
      {
        "type": "bool",
        "name": "32K",
        "description": "Disconnects when a player near you can instantly kill you.",
        "default": false
      },
      {
        "type": "bool",
        "name": "smart-toggle",
        "description": "Disables Auto Log after a low-health logout. WILL re-enable once you heal.",
        "default": false
      },
      {
        "type": "bool",
        "name": "toggle-off",
        "description": "Disables Auto Log after usage.",
        "default": true
      },
      {
        "type": "bool",
        "name": "toggle-auto-reconnect",
        "description": "Whether to disable Auto Reconnect after a logout.",
        "default": true
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Disconnects when a specified entity is present within a specified range.",
        "default": []
      },
      {
        "type": "bool",
        "name": "use-total-count",
        "description": "Toggle between counting the total number of all selected entities or each entity individually.",
        "default": true
      },
      {
        "type": "int",
        "name": "combined-entity-threshold",
        "description": "The minimum total number of selected entities that must be near you before disconnection occurs.",
        "default": 10
      },
      {
        "type": "int",
        "name": "individual-entity-threshold",
        "description": "The minimum number of entities individually that must be near you before disconnection occurs.",
        "default": 2
      },
      {
        "type": "int",
        "name": "range",
        "description": "How close an entity has to be to you before you disconnect.",
        "default": 5
      }
    ]
  },
  {
    "className": "AutoTotem",
    "category": "Combat",
    "name": "auto-totem",
    "title": "Auto Totem",
    "description": "Automatically equips a totem in your offhand.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "delay",
        "description": "The ticks between slot movements.",
        "default": 0
      },
      {
        "type": "int",
        "name": "health",
        "description": "The health to hold a totem at.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "elytra",
        "description": "Will always hold a totem when flying with elytra.",
        "default": true
      },
      {
        "type": "bool",
        "name": "fall",
        "description": "Will hold a totem when fall damage could kill you.",
        "default": true
      },
      {
        "type": "bool",
        "name": "explosion",
        "description": "Will hold a totem when explosion damage could kill you.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoTrap",
    "category": "Combat",
    "name": "auto-trap",
    "title": "Auto Trap",
    "description": "Traps people in a box to prevent them from moving.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "whitelist",
        "description": "Which blocks to use.",
        "default": []
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "The range at which blocks can be placed.",
        "default": 4
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to place when behind blocks.",
        "default": 4
      },
      {
        "type": "double",
        "name": "target-range",
        "description": "The maximum distance to target players.",
        "default": 3
      },
      {
        "type": "int",
        "name": "place-delay",
        "description": "How many ticks between block placements.",
        "default": 1
      },
      {
        "type": "int",
        "name": "blocks-per-tick",
        "description": "How many blocks to place in one tick.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "self-toggle",
        "description": "Turns off after placing all blocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates towards blocks when placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders an overlay where blocks will be placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the target block rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the target block rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "next-side-color",
        "description": "The side color of the next block to be placed.",
        "default": null
      },
      {
        "type": "color",
        "name": "next-line-color",
        "description": "The line color of the next block to be placed.",
        "default": null
      }
    ]
  },
  {
    "className": "AutoWeapon",
    "category": "Combat",
    "name": "auto-weapon",
    "title": "Auto Weapon",
    "description": "Finds the best weapon to use in your hotbar.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "threshold",
        "description": "If the non-preferred weapon produces this much damage this will favor it over your preferred weapon.",
        "default": 4
      },
      {
        "type": "bool",
        "name": "anti-break",
        "description": "Prevents you from breaking your weapon.",
        "default": false
      }
    ]
  },
  {
    "className": "AutoWeb",
    "category": "Combat",
    "name": "auto-web",
    "title": "Auto Web",
    "description": "Automatically places webs on other players.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "place-range",
        "description": "The range at which webs can be placed.",
        "default": 4
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to place webs when behind blocks.",
        "default": 4
      },
      {
        "type": "double",
        "name": "target-range",
        "description": "The maximum distance to target players.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "predict-movement",
        "description": "Predict target movement to account for ping.",
        "default": true
      },
      {
        "type": "double",
        "name": "ticks-to-predict",
        "description": "How many ticks ahead we should predict for.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "doubles",
        "description": "Places webs in the target's upper hitbox as well as the lower hitbox.",
        "default": false
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates towards the webs when placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders an overlay where webs are placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the placed web rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the placed web rendering.",
        "default": null
      }
    ]
  },
  {
    "className": "BedAura",
    "category": "Combat",
    "name": "bed-aura",
    "title": "Bed Aura",
    "description": "Automatically places and explodes beds in the Nether and End.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "delay",
        "description": "The delay between placing beds in ticks.",
        "default": 9
      },
      {
        "type": "bool",
        "name": "strict-direction",
        "description": "Only places beds in the direction you are facing.",
        "default": false
      },
      {
        "type": "double",
        "name": "target-range",
        "description": "The range at which players can be targeted.",
        "default": 4
      },
      {
        "type": "double",
        "name": "min-damage",
        "description": "The minimum damage to inflict on your target.",
        "default": 7
      },
      {
        "type": "double",
        "name": "max-self-damage",
        "description": "The maximum damage to inflict on yourself.",
        "default": 7
      },
      {
        "type": "bool",
        "name": "anti-suicide",
        "description": "Will not place and break beds if they will kill you.",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-move",
        "description": "Moves beds into a selected hotbar slot.",
        "default": false
      },
      {
        "type": "int",
        "name": "auto-move-slot",
        "description": "The slot auto move moves beds to.",
        "default": 9
      },
      {
        "type": "bool",
        "name": "auto-switch",
        "description": "Switches to and from beds automatically.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-eat",
        "description": "Pauses while eating.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-drink",
        "description": "Pauses while drinking.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-mine",
        "description": "Pauses while mining.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Whether to swing hand client-side.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders the block where it is placing a bed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color for positions to be placed.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color for positions to be placed.",
        "default": null
      }
    ]
  },
  {
    "className": "BowAimbot",
    "category": "Combat",
    "name": "bow-aimbot",
    "title": "Bow Aimbot",
    "description": "Automatically aims your bow for you.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "range",
        "description": "The maximum range the entity can be to aim at it.",
        "default": 20
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Entities to attack.",
        "default": []
      },
      {
        "type": "bool",
        "name": "babies",
        "description": "Whether or not to attack baby variants of the entity.",
        "default": true
      },
      {
        "type": "bool",
        "name": "nametagged",
        "description": "Whether or not to attack mobs with a name tag.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pause-on-combat",
        "description": "Freezes Baritone temporarily until you released the bow.",
        "default": false
      }
    ]
  },
  {
    "className": "BowSpam",
    "category": "Combat",
    "name": "bow-spam",
    "title": "Bow Spam",
    "description": "Spams bows and crossbows.",
    "aliases": [
      "auto-bow",
      "crossbow-spam",
      "auto-crossbow"
    ],
    "settings": [
      {
        "type": "int",
        "name": "charge",
        "description": "How long to charge the bow before releasing in ticks.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "when-holding-right-click",
        "description": "Works only when holding right click.",
        "default": false
      },
      {
        "type": "bool",
        "name": "spam-crossbows",
        "description": "Whether to spam loaded crossbows; takes priority over charging bows.",
        "default": true
      },
      {
        "type": "int",
        "name": "crossbow-delay",
        "description": "Delay between shooting crossbows in ticks.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "search-inventory",
        "description": "Whether to search your inventory to find loaded crossbows.",
        "default": true
      }
    ]
  },
  {
    "className": "Burrow",
    "category": "Combat",
    "name": "burrow",
    "title": "Burrow",
    "description": "Attempts to clip you into a block.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "instant",
        "description": "Jumps with packets rather than vanilla jump.",
        "default": true
      },
      {
        "type": "bool",
        "name": "automatic",
        "description": "Automatically burrows on activate rather than waiting for jump.",
        "default": true
      },
      {
        "type": "double",
        "name": "trigger-height",
        "description": "How high you have to jump before a rubberband is triggered.",
        "default": 1.12
      },
      {
        "type": "double",
        "name": "rubberband-height",
        "description": "How far to attempt to cause rubberband.",
        "default": 12
      },
      {
        "type": "double",
        "name": "timer",
        "description": "Timer override.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "only-in-holes",
        "description": "Stops you from burrowing when not in a hole.",
        "default": false
      },
      {
        "type": "bool",
        "name": "center",
        "description": "Centers you to the middle of the block before burrowing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Faces the block you place server-side.",
        "default": true
      }
    ]
  },
  {
    "className": "Criticals",
    "category": "Combat",
    "name": "criticals",
    "title": "Criticals",
    "description": "Performs critical attacks when you hit your target.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "only-killaura",
        "description": "Only performs crits when using killaura.",
        "default": false
      },
      {
        "type": "bool",
        "name": "smash-attack",
        "description": "Will always perform smash attacks when using a mace.",
        "default": true
      },
      {
        "type": "double",
        "name": "additional-height",
        "description": "The amount of additional height to spoof. More height means more damage.",
        "default": 0
      }
    ]
  },
  {
    "className": "CrystalAura",
    "category": "Combat",
    "name": "crystal-aura",
    "title": "Crystal Aura",
    "description": "Automatically places and attacks crystals.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "target-range",
        "description": "Range in which to target players.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "predict-movement",
        "description": "Predicts target movement.",
        "default": false
      },
      {
        "type": "double",
        "name": "min-damage",
        "description": "Minimum damage the crystal needs to deal to your target.",
        "default": 6
      },
      {
        "type": "double",
        "name": "max-damage",
        "description": "Maximum damage crystals can deal to yourself.",
        "default": 6
      },
      {
        "type": "bool",
        "name": "anti-suicide",
        "description": "Will not place and break crystals if they will kill you.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ignore-nakeds",
        "description": "Ignore players with no items.",
        "default": false
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates server-side towards the crystals being hit/placed.",
        "default": true
      },
      {
        "type": "double",
        "name": "yaw-steps",
        "description": "Maximum number of degrees its allowed to rotate in one tick.",
        "default": 180
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Entities to attack.",
        "default": []
      },
      {
        "type": "int",
        "name": "switch-delay",
        "description": "The delay in ticks to wait to break a crystal after switching hotbar slot.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "no-gap-switch",
        "description": "Won't auto switch if you're holding a gapple.",
        "default": true
      },
      {
        "type": "bool",
        "name": "no-bow-switch",
        "description": "Won't auto switch if you're holding a bow.",
        "default": true
      },
      {
        "type": "bool",
        "name": "anti-weakness",
        "description": "Switches to tools with so you can break crystals with the weakness effect.",
        "default": true
      },
      {
        "type": "bool",
        "name": "place",
        "description": "If the CA should place crystals.",
        "default": true
      },
      {
        "type": "int",
        "name": "place-delay",
        "description": "The delay in ticks to wait to place a crystal after it's exploded.",
        "default": 0
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "Range in which to place crystals.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to place crystals when behind blocks.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "1.12-placement",
        "description": "Uses 1.12 crystal placement.",
        "default": false
      },
      {
        "type": "int",
        "name": "support-delay",
        "description": "Delay in ticks after placing support block.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "face-place",
        "description": "Will face-place when target is below a certain health or armor durability threshold.",
        "default": true
      },
      {
        "type": "double",
        "name": "face-place-health",
        "description": "The health the target has to be at to start face placing.",
        "default": 8
      },
      {
        "type": "double",
        "name": "face-place-durability",
        "description": "The durability threshold percentage to be able to face-place.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "face-place-missing-armor",
        "description": "Automatically starts face placing when a target misses a piece of armor.",
        "default": false
      },
      {
        "type": "keybind",
        "name": "force-face-place",
        "description": "Starts face place when this button is pressed.",
        "default": "none"
      },
      {
        "type": "bool",
        "name": "break",
        "description": "If the CA should break crystals.",
        "default": true
      },
      {
        "type": "int",
        "name": "break-delay",
        "description": "The delay in ticks to wait to break a crystal after it's placed.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "smart-delay",
        "description": "Only breaks crystals when the target can receive damage.",
        "default": false
      },
      {
        "type": "double",
        "name": "break-range",
        "description": "Range in which to break crystals.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to break crystals when behind blocks.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "only-own",
        "description": "Only breaks own crystals.",
        "default": false
      },
      {
        "type": "int",
        "name": "break-attempts",
        "description": "How many times to hit a crystal before stopping to target it.",
        "default": 2
      },
      {
        "type": "int",
        "name": "ticks-existed",
        "description": "Amount of ticks a crystal needs to have lived for it to be attacked by CrystalAura.",
        "default": 0
      },
      {
        "type": "int",
        "name": "attack-frequency",
        "description": "Maximum hits to do per second.",
        "default": 25
      },
      {
        "type": "bool",
        "name": "fast-break",
        "description": "Ignores break delay and tries to break the crystal as soon as it's spawned in the world.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-lag",
        "description": "Whether to pause if the server is not responding.",
        "default": true
      },
      {
        "type": "moduleList",
        "name": "pause-modules",
        "description": "Pauses while any of the selected modules are active.",
        "default": []
      },
      {
        "type": "double",
        "name": "pause-health",
        "description": "Pauses when you go below a certain health.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "render-place",
        "description": "Renders a block overlay over the block the crystals are being placed on.",
        "default": true
      },
      {
        "type": "int",
        "name": "place-time",
        "description": "How long to render placements.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "render-break",
        "description": "Renders a block overlay over the block the crystals are broken on.",
        "default": false
      },
      {
        "type": "int",
        "name": "break-time",
        "description": "How long to render breaking for.",
        "default": 13
      },
      {
        "type": "int",
        "name": "smoothness",
        "description": "How smoothly the render should move around.",
        "default": 10
      },
      {
        "type": "double",
        "name": "height",
        "description": "How tall the gradient should be.",
        "default": 0.7
      },
      {
        "type": "int",
        "name": "render-time",
        "description": "How long to render placements.",
        "default": 10
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the block overlay.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the block overlay.",
        "default": null
      },
      {
        "type": "bool",
        "name": "damage",
        "description": "Renders crystal damage text in the block overlay.",
        "default": true
      },
      {
        "type": "color",
        "name": "damage-color",
        "description": "The color of the damage text.",
        "default": null
      },
      {
        "type": "double",
        "name": "damage-scale",
        "description": "How big the damage text should be.",
        "default": 1.25
      }
    ]
  },
  {
    "className": "Hitboxes",
    "category": "Combat",
    "name": "hitboxes",
    "title": "Hitboxes",
    "description": "Expands an entity's hitboxes.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Which entities to target.",
        "default": []
      },
      {
        "type": "double",
        "name": "expand",
        "description": "How much to expand the hitbox of the entity.",
        "default": 0.5
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Doesn't expand the hitboxes of friends.",
        "default": true
      },
      {
        "type": "bool",
        "name": "only-on-weapon",
        "description": "Only modifies hitbox when holding a weapon in hand.",
        "default": false
      },
      {
        "type": "bool",
        "name": "sword",
        "description": "Enable when holding a sword.",
        "default": true
      },
      {
        "type": "bool",
        "name": "axe",
        "description": "Enable when holding an axe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pickaxe",
        "description": "Enable when holding a pickaxe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "shovel",
        "description": "Enable when holding a shovel.",
        "default": true
      },
      {
        "type": "bool",
        "name": "hoe",
        "description": "Enable when holding a hoe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "mace",
        "description": "Enable when holding a mace.",
        "default": true
      },
      {
        "type": "bool",
        "name": "spear",
        "description": "Enable when holding a spear.",
        "default": true
      },
      {
        "type": "bool",
        "name": "trident",
        "description": "Enable when holding a trident.",
        "default": true
      }
    ]
  },
  {
    "className": "HoleFiller",
    "category": "Combat",
    "name": "hole-filler",
    "title": "Hole Filler",
    "description": "Fills holes with specified blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "Which blocks can be used to fill holes.",
        "default": []
      },
      {
        "type": "int",
        "name": "search-radius",
        "description": "Horizontal radius in which to search for holes.",
        "default": 5
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "How far away from the player you can place a block.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "How far away from the player you can place a block behind walls.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "doubles",
        "description": "Fills double holes.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically rotates towards the holes being filled.",
        "default": false
      },
      {
        "type": "int",
        "name": "place-delay",
        "description": "The ticks delay between placement.",
        "default": 1
      },
      {
        "type": "int",
        "name": "blocks-per-tick",
        "description": "How many blocks to place in one tick.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "smart",
        "description": "Take more factors into account before filling a hole.",
        "default": true
      },
      {
        "type": "keybind",
        "name": "force-fill",
        "description": "Fills all holes around you regardless of target checks.",
        "default": "none"
      },
      {
        "type": "bool",
        "name": "predict-movement",
        "description": "Predict target movement to account for ping.",
        "default": true
      },
      {
        "type": "double",
        "name": "ticks-to-predict",
        "description": "How many ticks ahead we should predict for.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "ignore-safe",
        "description": "Ignore players in safe holes.",
        "default": true
      },
      {
        "type": "bool",
        "name": "only-moving",
        "description": "Ignore players if they're standing still.",
        "default": true
      },
      {
        "type": "double",
        "name": "target-range",
        "description": "How far away to target players.",
        "default": 7
      },
      {
        "type": "double",
        "name": "feet-range",
        "description": "How far from a hole a player's feet must be to fill it.",
        "default": 1.5
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Swing the player's hand when placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders an overlay where blocks will be placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the target block rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the target block rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "next-side-color",
        "description": "The side color of the next block to be placed.",
        "default": null
      },
      {
        "type": "color",
        "name": "next-line-color",
        "description": "The line color of the next block to be placed.",
        "default": null
      }
    ]
  },
  {
    "className": "KillAura",
    "category": "Combat",
    "name": "kill-aura",
    "title": "Kill Aura",
    "description": "Attacks specified entities around you.",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "selected-weapon-types",
        "description": "Which types of weapons to attack with (if you select the diamond sword, any type of sword may be used to attack).",
        "default": []
      },
      {
        "type": "bool",
        "name": "auto-switch",
        "description": "Switches to an acceptable weapon when attacking the target.",
        "default": false
      },
      {
        "type": "bool",
        "name": "swap-back",
        "description": "Switches to your previous slot when done attacking the target.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-on-click",
        "description": "Only attacks when holding left click.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-on-look",
        "description": "Only attacks when looking at an entity.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pause-baritone",
        "description": "Freezes Baritone temporarily until you are finished attacking the entity.",
        "default": true
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Entities to attack.",
        "default": []
      },
      {
        "type": "int",
        "name": "max-targets",
        "description": "How many entities to target at once.",
        "default": 1
      },
      {
        "type": "double",
        "name": "range",
        "description": "The maximum range the entity can be to attack it.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "The maximum range the entity can be attacked through walls.",
        "default": 3.5
      },
      {
        "type": "bool",
        "name": "ignore-named",
        "description": "Whether or not to attack mobs with a name.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-passive",
        "description": "Will only attack sometimes passive mobs if they are targeting you.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ignore-tamed",
        "description": "Will avoid attacking mobs you tamed.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pause-on-lag",
        "description": "Pauses if the server is lagging.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-use",
        "description": "Does not attack while using an item.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pause-on-CA",
        "description": "Does not attack while CA is placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "TPS-sync",
        "description": "Tries to sync attack delay with the server's TPS.",
        "default": true
      },
      {
        "type": "bool",
        "name": "custom-delay",
        "description": "Use a custom delay instead of the vanilla cooldown.",
        "default": false
      },
      {
        "type": "int",
        "name": "hit-delay",
        "description": "How fast you hit the entity in ticks.",
        "default": 11
      },
      {
        "type": "int",
        "name": "switch-delay",
        "description": "How many ticks to wait before hitting an entity after switching hotbar slots.",
        "default": 0
      }
    ]
  },
  {
    "className": "Offhand",
    "category": "Combat",
    "name": "offhand",
    "title": "Offhand",
    "description": "Allows you to hold specified items in your offhand.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "item-switch-delay",
        "description": "The delay in ticks between slot movements.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "hotbar",
        "description": "Whether to use items from your hotbar.",
        "default": false
      },
      {
        "type": "bool",
        "name": "right-gapple",
        "description": "Will switch to a gapple when holding right click.(DO NOT USE WITH POTION ON)",
        "default": false
      },
      {
        "type": "bool",
        "name": "sword-gapple",
        "description": "Will switch to a gapple when holding a sword and right click.",
        "default": false
      },
      {
        "type": "bool",
        "name": "always-gap-on-sword",
        "description": "Holds an Enchanted Golden Apple when you are holding a sword.",
        "default": false
      },
      {
        "type": "bool",
        "name": "always-pot-on-sword",
        "description": "Will switch to a potion when holding a sword",
        "default": false
      },
      {
        "type": "bool",
        "name": "sword-pot",
        "description": "Will switch to a potion when holding a sword and right click.",
        "default": false
      },
      {
        "type": "double",
        "name": "min-health",
        "description": "Will hold a totem when below this amount of health.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "elytra",
        "description": "Will always hold a totem while flying with an elytra.",
        "default": false
      },
      {
        "type": "bool",
        "name": "falling",
        "description": "Will hold a totem if fall damage could kill you.",
        "default": false
      },
      {
        "type": "bool",
        "name": "explosion",
        "description": "Will hold a totem when explosion damage could kill you.",
        "default": true
      }
    ]
  },
  {
    "className": "Quiver",
    "category": "Combat",
    "name": "quiver",
    "title": "Quiver",
    "description": "Shoots arrows at yourself.",
    "aliases": [],
    "settings": [
      {
        "type": "statusEffectList",
        "name": "effects",
        "description": "Which effects to shoot you with.",
        "default": []
      },
      {
        "type": "int",
        "name": "cooldown",
        "description": "How many ticks between shooting effects (19 minimum for NCP).",
        "default": 10
      },
      {
        "type": "bool",
        "name": "check-effects",
        "description": "Won't shoot you with effects you already have.",
        "default": true
      },
      {
        "type": "bool",
        "name": "silent-bow",
        "description": "Takes a bow from your inventory to quiver.",
        "default": true
      },
      {
        "type": "bool",
        "name": "chat-info",
        "description": "Sends info about quiver checks in chat.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-in-holes",
        "description": "Only quiver when you're in a hole.",
        "default": true
      },
      {
        "type": "bool",
        "name": "only-on-ground",
        "description": "Only quiver when you're on the ground.",
        "default": true
      },
      {
        "type": "double",
        "name": "min-health",
        "description": "How much health you must have to quiver.",
        "default": 10
      }
    ]
  },
  {
    "className": "SelfAnvil",
    "category": "Combat",
    "name": "self-anvil",
    "title": "Self Anvil",
    "description": "Automatically places an anvil on you to prevent other players from going into your hole.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "SelfTrap",
    "category": "Combat",
    "name": "self-trap",
    "title": "Self Trap",
    "description": "Places blocks above your head.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "whitelist",
        "description": "Which blocks to use.",
        "default": []
      },
      {
        "type": "int",
        "name": "place-delay",
        "description": "How many ticks between block placements.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "center",
        "description": "Centers you on the block you are standing on before placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "turn-off",
        "description": "Turns off after placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Sends rotation packets to the server when placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders a block overlay where the blocks will be placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The color of the sides of the blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color of the lines of the blocks being rendered.",
        "default": null
      }
    ]
  },
  {
    "className": "SelfWeb",
    "category": "Combat",
    "name": "self-web",
    "title": "Self Web",
    "description": "Automatically places webs on you.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "range",
        "description": "How far away the player has to be from you to place webs. Requires Mode to Smart.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "double-place",
        "description": "Places webs in your upper hitbox as well.",
        "default": false
      },
      {
        "type": "bool",
        "name": "auto-toggle",
        "description": "Toggles off after placing the webs.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Forces you to rotate downwards when placing webs.",
        "default": true
      }
    ]
  },
  {
    "className": "Surround",
    "category": "Combat",
    "name": "surround",
    "title": "Surround",
    "description": "Surrounds you in blocks to prevent massive crystal damage.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "What blocks to use for surround.",
        "default": []
      },
      {
        "type": "int",
        "name": "delay",
        "description": "Delay, in ticks, between block placements.",
        "default": 0
      },
      {
        "type": "int",
        "name": "blocks-per-tick",
        "description": "How many blocks to place in one tick.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "double-height",
        "description": "Places obsidian on top of the original surround blocks to prevent people from face-placing you.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-on-ground",
        "description": "Works only when you are standing on blocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "air-place",
        "description": "Allows Surround to place blocks in the air.",
        "default": true
      },
      {
        "type": "bool",
        "name": "toggle-modules",
        "description": "Turn off other modules when surround is activated.",
        "default": false
      },
      {
        "type": "bool",
        "name": "toggle-back-on",
        "description": "Turn the other modules back on when surround is deactivated.",
        "default": false
      },
      {
        "type": "moduleList",
        "name": "modules",
        "description": "Which modules to disable on activation.",
        "default": []
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically faces towards the obsidian being placed.",
        "default": true
      },
      {
        "type": "bool",
        "name": "protect",
        "description": "Attempts to break crystals around surround positions to prevent surround break.",
        "default": true
      },
      {
        "type": "bool",
        "name": "toggle-on-y-change",
        "description": "Automatically disables when your y level changes (step, jumping, etc).",
        "default": true
      },
      {
        "type": "bool",
        "name": "toggle-on-complete",
        "description": "Toggles off when all blocks are placed.",
        "default": false
      },
      {
        "type": "bool",
        "name": "toggle-on-death",
        "description": "Toggles off when you die.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Render your hand swinging when placing surround blocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders a block overlay where the obsidian will be placed.",
        "default": true
      },
      {
        "type": "bool",
        "name": "below",
        "description": "Renders the block below you.",
        "default": false
      },
      {
        "type": "color",
        "name": "safe-side-color",
        "description": "The side color for safe blocks.",
        "default": null
      },
      {
        "type": "color",
        "name": "safe-line-color",
        "description": "The line color for safe blocks.",
        "default": null
      },
      {
        "type": "color",
        "name": "normal-side-color",
        "description": "The side color for normal blocks.",
        "default": null
      },
      {
        "type": "color",
        "name": "normal-line-color",
        "description": "The line color for normal blocks.",
        "default": null
      },
      {
        "type": "color",
        "name": "unsafe-side-color",
        "description": "The side color for unsafe blocks.",
        "default": null
      },
      {
        "type": "color",
        "name": "unsafe-line-color",
        "description": "The line color for unsafe blocks.",
        "default": null
      }
    ]
  },
  {
    "className": "AntiPacketKick",
    "category": "Misc",
    "name": "anti-packet-kick",
    "title": "Anti Packet Kick",
    "description": "Attempts to prevent you from being disconnected by large packets.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "catch-exceptions",
        "description": "Drops corrupted packets.",
        "default": false
      },
      {
        "type": "bool",
        "name": "log-exceptions",
        "description": "Logs caught exceptions.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoReconnect",
    "category": "Misc",
    "name": "auto-reconnect",
    "title": "Auto Reconnect",
    "description": "Automatically reconnects when disconnected from a server.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "delay",
        "description": "The amount of seconds to wait before reconnecting to the server.",
        "default": 3.5
      },
      {
        "type": "bool",
        "name": "hide-buttons",
        "description": "Will hide the buttons related to Auto Reconnect.",
        "default": false
      }
    ]
  },
  {
    "className": "BetterBeacons",
    "category": "Misc",
    "name": "better-beacons",
    "title": "Better Beacons",
    "description": "Select effects unaffected by beacon level.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "BetterChat",
    "category": "Misc",
    "name": "better-chat",
    "title": "Better Chat",
    "description": "Improves your chat experience in various ways.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "annoy",
        "description": "Makes your messages aNnOyInG.",
        "default": false
      },
      {
        "type": "bool",
        "name": "fancy-chat",
        "description": "Makes your messages \u0493\u1D00\u0274\u1D04\u028F!",
        "default": false
      },
      {
        "type": "bool",
        "name": "timestamps",
        "description": "Adds client-side time stamps to the beginning of chat messages.",
        "default": false
      },
      {
        "type": "bool",
        "name": "show-seconds",
        "description": "Shows seconds in the chat message timestamps",
        "default": false
      },
      {
        "type": "bool",
        "name": "player-heads",
        "description": "Displays player heads next to their messages.",
        "default": true
      },
      {
        "type": "bool",
        "name": "coords-protection",
        "description": "Prevents you from sending messages in chat that may contain coordinates.",
        "default": true
      },
      {
        "type": "bool",
        "name": "keep-history",
        "description": "Prevents the chat history from being cleared when disconnecting.",
        "default": true
      },
      {
        "type": "bool",
        "name": "anti-spam",
        "description": "Blocks duplicate messages from filling your chat.",
        "default": true
      },
      {
        "type": "int",
        "name": "depth",
        "description": "How many messages to filter.",
        "default": 20
      },
      {
        "type": "bool",
        "name": "anti-clear",
        "description": "Prevents servers from clearing chat.",
        "default": true
      },
      {
        "type": "bool",
        "name": "filter-regex",
        "description": "Filter out chat messages that match the regex filter.",
        "default": false
      },
      {
        "type": "stringList",
        "name": "regex-filter",
        "description": "Regex filter used for filtering chat messages.",
        "default": []
      },
      {
        "type": "bool",
        "name": "infinite-chat-box",
        "description": "Lets you type infinitely long messages.",
        "default": true
      },
      {
        "type": "bool",
        "name": "longer-chat-history",
        "description": "Extends chat length.",
        "default": true
      },
      {
        "type": "int",
        "name": "extra-lines",
        "description": "The amount of extra chat lines.",
        "default": 1e3
      },
      {
        "type": "bool",
        "name": "prefix",
        "description": "Adds a prefix to your chat messages.",
        "default": false
      },
      {
        "type": "bool",
        "name": "random",
        "description": "Uses a random number as your prefix.",
        "default": false
      },
      {
        "type": "string",
        "name": "text",
        "description": "The text to add as your prefix.",
        "default": "> "
      },
      {
        "type": "bool",
        "name": "small-caps",
        "description": "Uses small caps in the prefix.",
        "default": false
      },
      {
        "type": "bool",
        "name": "suffix",
        "description": "Adds a suffix to your chat messages.",
        "default": false
      },
      {
        "type": "bool",
        "name": "random",
        "description": "Uses a random number as your suffix.",
        "default": false
      },
      {
        "type": "string",
        "name": "text",
        "description": "The text to add as your suffix.",
        "default": " | meteor on crack!"
      },
      {
        "type": "bool",
        "name": "small-caps",
        "description": "Uses small caps in the suffix.",
        "default": true
      }
    ]
  },
  {
    "className": "BookBot",
    "category": "Misc",
    "name": "book-bot",
    "title": "Book Bot",
    "description": "Automatically writes in books.",
    "aliases": [],
    "settings": [
      {
        "type": "file",
        "name": "file",
        "description": "Which file to use.",
        "default": null
      },
      {
        "type": "int",
        "name": "pages",
        "description": "The number of pages to write per book.",
        "default": 50
      },
      {
        "type": "int",
        "name": "characters",
        "description": "How many characters to write per page.",
        "default": 128
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The amount of delay between writing books.",
        "default": 20
      },
      {
        "type": "bool",
        "name": "sign",
        "description": "Whether to sign the book.",
        "default": true
      },
      {
        "type": "string",
        "name": "name",
        "description": "The name you want to give your books.",
        "default": "Meteor on Crack!"
      },
      {
        "type": "bool",
        "name": "append-count",
        "description": "Whether to append the number of the book to the title.",
        "default": true
      },
      {
        "type": "bool",
        "name": "word-wrap",
        "description": "Prevents words from being cut in the middle of lines.",
        "default": true
      }
    ]
  },
  {
    "className": "DiscordPresence",
    "category": "Misc",
    "name": "discord-presence",
    "title": "Discord Presence",
    "description": "Displays Meteor as your presence on Discord.",
    "aliases": [],
    "settings": [
      {
        "type": "stringList",
        "name": "line-1-messages",
        "description": "Messages used for the first line.",
        "default": []
      },
      {
        "type": "int",
        "name": "line-1-update-delay",
        "description": "How fast to update the first line in ticks.",
        "default": 200
      },
      {
        "type": "stringList",
        "name": "line-2-messages",
        "description": "Messages used for the second line.",
        "default": []
      },
      {
        "type": "int",
        "name": "line-2-update-delay",
        "description": "How fast to update the second line in ticks.",
        "default": 60
      }
    ]
  },
  {
    "className": "InventoryTweaks",
    "category": "Misc",
    "name": "inventory-tweaks",
    "title": "Inventory Tweaks",
    "description": "Various inventory related utilities.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "mouse-drag-item-move",
        "description": "Moving mouse over items while holding shift will transfer it to the other container.",
        "default": true
      },
      {
        "type": "bool",
        "name": "xcarry",
        "description": "Allows you to store four extra item stacks in your crafting grid.",
        "default": true
      },
      {
        "type": "bool",
        "name": "uncap-bundle-scrolling",
        "description": "Whether to uncap the bundle scrolling feature to let you select any item.",
        "default": true
      },
      {
        "type": "bool",
        "name": "frame-input-handling",
        "description": '"Changes input handling to work every frame instead of every tick. A very minor effect but may\\n" +\n            "make inputs feel smoother, especially in laggy environments. Will flag anticheats that check packet order (Grim)."',
        "default": false
      },
      {
        "type": "bool",
        "name": "sorting-enabled",
        "description": "Automatically sorts stacks in inventory.",
        "default": true
      },
      {
        "type": "keybind",
        "name": "sorting-key",
        "description": "Key to trigger the sort.",
        "default": "none"
      },
      {
        "type": "int",
        "name": "sorting-delay",
        "description": "Delay in ticks between moving items when sorting.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "disable-in-creative",
        "description": "Disables the inventory sorter when in creative mode.",
        "default": true
      },
      {
        "type": "itemList",
        "name": "anti-drop-items",
        "description": "Items to prevent dropping. Doesn't work in creative inventory screen.",
        "default": []
      },
      {
        "type": "bool",
        "name": "item-frames",
        "description": "Prevent anti-drop items from being placed in item frames or pots",
        "default": true
      },
      {
        "type": "keybind",
        "name": "override-bind",
        "description": "Hold this bind to temporarily bypass anti-drop",
        "default": "none"
      },
      {
        "type": "itemList",
        "name": "auto-drop-items",
        "description": "Items to drop.",
        "default": []
      },
      {
        "type": "bool",
        "name": "exclude-equipped",
        "description": "Whether or not to drop items equipped in armor slots.",
        "default": true
      },
      {
        "type": "bool",
        "name": "exclude-hotbar",
        "description": "Whether or not to drop items from your hotbar.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-full-stacks",
        "description": "Only drops the items if the stack is full.",
        "default": false
      },
      {
        "type": "screenHandlerList",
        "name": "steal-screens",
        "description": "Select the screens to display buttons and auto steal.",
        "default": [
          "MenuType.GENERIC_9x3",
          "MenuType.GENERIC_9x6"
        ]
      },
      {
        "type": "bool",
        "name": "inventory-buttons",
        "description": "Shows steal and dump buttons in container guis.",
        "default": true
      },
      {
        "type": "bool",
        "name": "steal-drop",
        "description": "Drop items to the ground instead of stealing them.",
        "default": false
      },
      {
        "type": "bool",
        "name": "drop-backwards",
        "description": "Drop items behind you.",
        "default": false
      },
      {
        "type": "itemList",
        "name": "dump-items",
        "description": "Items to dump.",
        "default": []
      },
      {
        "type": "itemList",
        "name": "steal-items",
        "description": "Items to steal.",
        "default": []
      },
      {
        "type": "bool",
        "name": "auto-steal",
        "description": "Automatically removes all possible items when you open a container.",
        "default": false
      },
      {
        "type": "bool",
        "name": "auto-dump",
        "description": "Automatically dumps all possible items when you open a container.",
        "default": false
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The minimum delay between stealing the next stack in milliseconds.",
        "default": 20
      },
      {
        "type": "int",
        "name": "initial-delay",
        "description": "The initial delay before stealing in milliseconds. 0 to use normal delay instead.",
        "default": 50
      },
      {
        "type": "int",
        "name": "random",
        "description": "Randomly adds a delay of up to the specified time in milliseconds.",
        "default": 50
      }
    ]
  },
  {
    "className": "MessageAura",
    "category": "Misc",
    "name": "message-aura",
    "title": "Message Aura",
    "description": "Sends a specified message to any player that enters render distance.",
    "aliases": [],
    "settings": [
      {
        "type": "string",
        "name": "message",
        "description": "The specified message sent to the player.",
        "default": "Meteor on Crack!"
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Will not send any messages to people friended.",
        "default": false
      }
    ]
  },
  {
    "className": "Notebot",
    "category": "Misc",
    "name": "notebot",
    "title": "Notebot",
    "description": "Plays noteblock nicely",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "tick-delay",
        "description": "The delay when loading a song.",
        "default": 1
      },
      {
        "type": "int",
        "name": "concurrent-tune-blocks",
        "description": "How many noteblocks can be tuned at the same time. On Paper it is recommended to set it to 1 to avoid bugs.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "polyphonic",
        "description": "Whether or not to allow multiple notes to be played at the same time",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-rotate",
        "description": "Should client look at note block when it wants to hit it",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-play",
        "description": "Auto plays random songs",
        "default": false
      },
      {
        "type": "bool",
        "name": "transpose-out-of-range",
        "description": "Transposes out of range notes",
        "default": false
      },
      {
        "type": "bool",
        "name": "swing-arm",
        "description": "Should swing arm on hit",
        "default": true
      },
      {
        "type": "int",
        "name": "check-noteblocks-again-delay",
        "description": "How much delay should be between end of tuning and checking again",
        "default": 10
      },
      {
        "type": "bool",
        "name": "render-text",
        "description": "Whether or not to render the text above noteblocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render-boxes",
        "description": "Whether or not to render the outline around the noteblocks.",
        "default": true
      },
      {
        "type": "color",
        "name": "untuned-side-color",
        "description": "The color of the sides of the untuned blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "untuned-line-color",
        "description": "The color of the lines of the untuned blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "tuned-side-color",
        "description": "The color of the sides of the tuned blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "tuned-line-color",
        "description": "The color of the lines of the tuned blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "hit-side-color",
        "description": "The color of the sides being rendered on noteblock tune hit.",
        "default": null
      },
      {
        "type": "color",
        "name": "hit-line-color",
        "description": "The color of the lines being rendered on noteblock tune hit.",
        "default": null
      },
      {
        "type": "color",
        "name": "scanned-noteblock-side-color",
        "description": "The color of the sides of the scanned noteblocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "scanned-noteblock-line-color",
        "description": "The color of the lines of the scanned noteblocks being rendered.",
        "default": null
      },
      {
        "type": "double",
        "name": "note-text-scale",
        "description": "The scale.",
        "default": 1.5
      },
      {
        "type": "bool",
        "name": "show-scanned-noteblocks",
        "description": "Show scanned Noteblocks",
        "default": false
      }
    ]
  },
  {
    "className": "Notifier",
    "category": "Misc",
    "name": "notifier",
    "title": "Notifier",
    "description": "Notifies you of different events.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "totem-pops",
        "description": "Notifies you when a player pops a totem.",
        "default": true
      },
      {
        "type": "bool",
        "name": "distance-check",
        "description": "Limits the distance in which the pops are recognized.",
        "default": false
      },
      {
        "type": "int",
        "name": "player-radius",
        "description": "The radius in which to log totem pops.",
        "default": 30
      },
      {
        "type": "bool",
        "name": "ignore-own",
        "description": "Ignores your own totem pops.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Ignores friends totem pops.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-others",
        "description": "Ignores other players totem pops.",
        "default": false
      },
      {
        "type": "bool",
        "name": "visual-range",
        "description": "Notifies you when an entity enters your render distance.",
        "default": false
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Which entities to notify about.",
        "default": []
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Ignores friends.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ignore-fake-players",
        "description": "Ignores fake players.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sound",
        "description": "Emits a sound effect on enter / leave",
        "default": true
      },
      {
        "type": "bool",
        "name": "pearl",
        "description": "Notifies you when a player is teleported using an ender pearl.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ignore-own",
        "description": "Ignores your own pearls.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Ignores friends pearls.",
        "default": false
      },
      {
        "type": "int",
        "name": "notification-delay",
        "description": "How long to wait in ticks before posting the next join/leave notification in your chat.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "simple-notifications",
        "description": "Display join/leave notifications without a prefix, to reduce chat clutter.",
        "default": true
      }
    ]
  },
  {
    "className": "PacketCanceller",
    "category": "Misc",
    "name": "packet-canceller",
    "title": "Packet Canceller",
    "description": "Allows you to cancel certain packets.",
    "aliases": [],
    "settings": [
      {
        "type": "packetList",
        "name": "S2C-packets",
        "description": "Server-to-client packets to cancel.",
        "default": []
      },
      {
        "type": "packetList",
        "name": "C2S-packets",
        "description": "Client-to-server packets to cancel.",
        "default": []
      }
    ]
  },
  {
    "className": "PacketLogger",
    "category": "Misc",
    "name": "packet-logger",
    "title": "Packet Logger",
    "description": "Allows you to log certain packets.",
    "aliases": [],
    "settings": [
      {
        "type": "packetList",
        "name": "S2C-packets",
        "description": "Server-to-client packets to log.",
        "default": []
      },
      {
        "type": "packetList",
        "name": "C2S-packets",
        "description": "Client-to-server packets to log.",
        "default": []
      },
      {
        "type": "bool",
        "name": "show-timestamp",
        "description": "Show timestamp for each logged packet.",
        "default": true
      },
      {
        "type": "bool",
        "name": "show-packet-data",
        "description": "Show the packet's toString() data for debugging.",
        "default": false
      },
      {
        "type": "bool",
        "name": "show-count",
        "description": "Show how many times each packet type has been logged.",
        "default": true
      },
      {
        "type": "bool",
        "name": "show-summary",
        "description": "Show final packet count summary when module is deactivated.",
        "default": true
      },
      {
        "type": "bool",
        "name": "log-to-chat",
        "description": "Log packets to chat.",
        "default": true
      },
      {
        "type": "bool",
        "name": "log-to-file",
        "description": "Save packet logs to a file in the meteor-client folder.",
        "default": false
      },
      {
        "type": "int",
        "name": "flush-interval",
        "description": "How often to flush logs to disk (in seconds).",
        "default": 1
      },
      {
        "type": "int",
        "name": "max-file-size-mb",
        "description": "Maximum size per log file in MB. Creates new file when exceeded.",
        "default": 10
      },
      {
        "type": "int",
        "name": "max-total-logs-mb",
        "description": "Maximum total disk space for all packet logs in MB. Deletes oldest when exceeded.",
        "default": 50
      }
    ]
  },
  {
    "className": "ServerSpoof",
    "category": "Misc",
    "name": "server-spoof",
    "title": "Server Spoof",
    "description": "Spoof client brand, resource pack and channels.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "spoof-brand",
        "description": "Whether or not to spoof the brand.",
        "default": true
      },
      {
        "type": "string",
        "name": "brand",
        "description": "Specify the brand that will be send to the server.",
        "default": "vanilla"
      },
      {
        "type": "bool",
        "name": "resource-pack",
        "description": "Spoof accepting server resource pack.",
        "default": false
      },
      {
        "type": "bool",
        "name": "block-channels",
        "description": "Whether or not to block some channels.",
        "default": true
      },
      {
        "type": "stringList",
        "name": "channels",
        "description": "If the channel contains the keyword, this outgoing channel will be blocked.",
        "default": []
      }
    ]
  },
  {
    "className": "SoundBlocker",
    "category": "Misc",
    "name": "sound-blocker",
    "title": "Sound Blocker",
    "description": "Cancels out selected sounds.",
    "aliases": [],
    "settings": [
      {
        "type": "soundEventList",
        "name": "sounds",
        "description": "Sounds to block.",
        "default": []
      }
    ]
  },
  {
    "className": "Spam",
    "category": "Misc",
    "name": "spam",
    "title": "Spam",
    "description": "Spams specified messages in chat.",
    "aliases": [],
    "settings": [
      {
        "type": "stringList",
        "name": "messages",
        "description": "Messages to use for spam.",
        "default": [
          "Meteor on Crack!"
        ]
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The delay between specified messages in ticks.",
        "default": 20
      },
      {
        "type": "bool",
        "name": "disable-on-leave",
        "description": "Disables spam when you leave a server.",
        "default": true
      },
      {
        "type": "bool",
        "name": "disable-on-disconnect",
        "description": "Disables spam when you are disconnected from a server.",
        "default": true
      },
      {
        "type": "bool",
        "name": "randomise",
        "description": "Selects a random message from your spam message list.",
        "default": false
      },
      {
        "type": "bool",
        "name": "auto-split-messages",
        "description": "Automatically split up large messages after a certain length",
        "default": false
      },
      {
        "type": "int",
        "name": "split-length",
        "description": "The length after which to split messages in chat",
        "default": 256
      },
      {
        "type": "int",
        "name": "split-delay",
        "description": "The delay between split messages in ticks.",
        "default": 20
      },
      {
        "type": "bool",
        "name": "bypass",
        "description": "Add random text at the end of the message to try to bypass anti spams.",
        "default": false
      },
      {
        "type": "bool",
        "name": "include-uppercase-characters",
        "description": "Whether the bypass text should include uppercase characters.",
        "default": true
      },
      {
        "type": "int",
        "name": "length",
        "description": "Number of characters used to bypass anti spam.",
        "default": 16
      }
    ]
  },
  {
    "className": "Swarm",
    "category": "Misc",
    "name": "swarm",
    "title": "Swarm",
    "description": "Allows you to control multiple instances of Meteor from one central host.",
    "aliases": [],
    "settings": [
      {
        "type": "string",
        "name": "ip",
        "description": "The IP address of the host server.",
        "default": "localhost"
      },
      {
        "type": "int",
        "name": "port",
        "description": "The port used for connections.",
        "default": 6969
      }
    ]
  },
  {
    "className": "AirJump",
    "category": "Movement",
    "name": "air-jump",
    "title": "Air Jump",
    "description": "Lets you jump in the air.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "maintain-level",
        "description": "Maintains your current Y level when holding the jump key.",
        "default": false
      }
    ]
  },
  {
    "className": "Anchor",
    "category": "Movement",
    "name": "anchor",
    "title": "Anchor",
    "description": "Helps you get into holes by stopping your movement completely over a hole.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "max-height",
        "description": "The maximum height Anchor will work at.",
        "default": 10
      },
      {
        "type": "int",
        "name": "min-pitch",
        "description": "The minimum pitch at which anchor will work.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "cancel-jump-in-hole",
        "description": "Prevents you from jumping when Anchor is active and Min Pitch is met.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pull",
        "description": "The pull strength of Anchor.",
        "default": false
      },
      {
        "type": "double",
        "name": "pull-speed",
        "description": "How fast to pull towards the hole in blocks per second.",
        "default": 0.3
      }
    ]
  },
  {
    "className": "AntiVoid",
    "category": "Movement",
    "name": "anti-void",
    "title": "Anti Void",
    "description": "Attempts to prevent you from falling into the void.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "AutoJump",
    "category": "Movement",
    "name": "auto-jump",
    "title": "Auto Jump",
    "description": "Automatically jumps.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "velocity-height",
        "description": "The distance that velocity mode moves you.",
        "default": 0.25
      }
    ]
  },
  {
    "className": "AutoWalk",
    "category": "Movement",
    "name": "auto-walk",
    "title": "Auto Walk",
    "description": "Automatically walks forward.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "disable-on-input",
        "description": "Disable module on manual movement input",
        "default": false
      },
      {
        "type": "bool",
        "name": "disable-on-y-change",
        "description": "Disable module if player moves vertically",
        "default": false
      },
      {
        "type": "bool",
        "name": "no-unloaded-chunks",
        "description": "Do not allow movement into unloaded chunks",
        "default": true
      }
    ]
  },
  {
    "className": "AutoWasp",
    "category": "Movement",
    "name": "auto-wasp",
    "title": "Auto Wasp",
    "description": "Wasps for you. Unable to traverse around blocks, assumes a clear straight line to the target.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "horizontal-speed",
        "description": "Horizontal elytra speed.",
        "default": 2
      },
      {
        "type": "double",
        "name": "vertical-speed",
        "description": "Vertical elytra speed.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "avoid-landing",
        "description": "Will try to avoid landing if your target is on the ground.",
        "default": true
      },
      {
        "type": "bool",
        "name": "predict-movement",
        "description": "Tries to predict the targets position according to their movement.",
        "default": true
      },
      {
        "type": "bool",
        "name": "only-friends",
        "description": "Will only follow friends.",
        "default": false
      },
      {
        "type": "vector3d",
        "name": "offset",
        "description": "How many blocks offset to wasp at from the target.",
        "default": "0, 0, 0"
      }
    ]
  },
  {
    "className": "Blink",
    "category": "Movement",
    "name": "blink",
    "title": "Blink",
    "description": "Allows you to essentially teleport while suspending motion updates.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "render-original",
        "description": "Renders your player model at the original position.",
        "default": true
      },
      {
        "type": "int",
        "name": "pulse-delay",
        "description": "After the duration in ticks has elapsed, send all packets and start blinking again. 0 to disable.",
        "default": 0
      },
      {
        "type": "keybind",
        "name": "cancel-blink",
        "description": "Cancels sending packets and sends you back to your original position.",
        "default": "none"
      }
    ]
  },
  {
    "className": "ClickTP",
    "category": "Movement",
    "name": "click-tp",
    "title": "Click Tp",
    "description": "Teleports you to the block you click on.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "ElytraBoost",
    "category": "Movement",
    "name": "elytra-boost",
    "title": "Elytra Boost",
    "description": "Boosts your elytra as if you used a firework.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "anti-consume",
        "description": "Prevents fireworks from being consumed when using Elytra Boost.",
        "default": true
      },
      {
        "type": "int",
        "name": "firework-duration",
        "description": "The duration of the firework.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "play-sound",
        "description": "Plays the firework sound when a boost is triggered.",
        "default": true
      },
      {
        "type": "keybind",
        "name": "keybind",
        "description": "The keybind to boost.",
        "default": "none"
      }
    ]
  },
  {
    "className": "ElytraFly",
    "category": "Movement",
    "name": "elytra-fly",
    "title": "Elytra Fly",
    "description": "Gives you more control over your elytra.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "auto-take-off",
        "description": "Automatically takes off when you hold jump without needing to double jump.",
        "default": false
      },
      {
        "type": "double",
        "name": "fall-multiplier",
        "description": "Controls how fast will you go down naturally.",
        "default": 0.01
      },
      {
        "type": "double",
        "name": "horizontal-speed",
        "description": "How fast you go forward and backward.",
        "default": 1
      },
      {
        "type": "double",
        "name": "vertical-speed",
        "description": "How fast you go up and down.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "acceleration",
        "description": "",
        "default": false
      },
      {
        "type": "double",
        "name": "acceleration-step",
        "description": "",
        "default": 1
      },
      {
        "type": "double",
        "name": "acceleration-start",
        "description": "",
        "default": 0
      },
      {
        "type": "bool",
        "name": "stop-in-water",
        "description": "Stops flying in water.",
        "default": true
      },
      {
        "type": "bool",
        "name": "no-unloaded-chunks",
        "description": "Stops you from going into unloaded chunks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-hover",
        "description": "Automatically hover .3 blocks off ground when holding shift.",
        "default": false
      },
      {
        "type": "bool",
        "name": "no-crash",
        "description": "Stops you from going into walls.",
        "default": false
      },
      {
        "type": "int",
        "name": "crash-look-ahead",
        "description": "Distance to look ahead when flying.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "insta-drop",
        "description": "Makes you drop out of flight instantly.",
        "default": false
      },
      {
        "type": "double",
        "name": "pitch40-lower-bounds",
        "description": '"The bottom height boundary for pitch40. You must be at least 40 blocks above this boundary when starting the module.\\n" +\n                "After descending below this boundary you will start pitching upwards."',
        "default": 180
      },
      {
        "type": "double",
        "name": "pitch40-upper-bounds",
        "description": '"The upper height boundary for pitch40. You must be above this boundary when starting the module.\\n" +\n                "When ascending above this boundary, if you are not already, you will start pitching downwards."',
        "default": 220
      },
      {
        "type": "double",
        "name": "pitch40-rotate-speed-up",
        "description": "The speed for pitch rotation upwards (degrees per tick).",
        "default": 5.45
      },
      {
        "type": "double",
        "name": "pitch40-rotate-speed-down",
        "description": "The speed for pitch rotation downwards (degrees per tick).",
        "default": 0.9
      },
      {
        "type": "bool",
        "name": "auto-jump",
        "description": "Automatically jumps for you.",
        "default": true
      },
      {
        "type": "double",
        "name": "yaw",
        "description": "The yaw angle to look at when using simple rotation lock in bounce mode.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "pitch-lock",
        "description": "Whether to lock your pitch angle.",
        "default": true
      },
      {
        "type": "double",
        "name": "pitch",
        "description": "The pitch angle to look at when using the bounce mode.",
        "default": 85
      },
      {
        "type": "bool",
        "name": "restart",
        "description": "Restarts flying with the elytra when rubberbanding.",
        "default": true
      },
      {
        "type": "int",
        "name": "restart-delay",
        "description": "How many ticks to wait before restarting the elytra again after rubberbanding.",
        "default": 7
      },
      {
        "type": "bool",
        "name": "sprint-constantly",
        "description": "Sprints all the time. If turned off, it will only sprint when the player is touching the ground.",
        "default": true
      },
      {
        "type": "bool",
        "name": "manual-takeoff",
        "description": "Does not automatically take off.",
        "default": false
      },
      {
        "type": "bool",
        "name": "elytra-replace",
        "description": "Replaces broken elytra with a new elytra.",
        "default": false
      },
      {
        "type": "int",
        "name": "replace-durability",
        "description": "The durability threshold your elytra will be replaced at.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "replenish-fireworks",
        "description": "Moves fireworks into a selected hotbar slot.",
        "default": false
      },
      {
        "type": "int",
        "name": "replenish-slot",
        "description": "The slot auto move moves fireworks to.",
        "default": 9
      },
      {
        "type": "bool",
        "name": "auto-pilot",
        "description": "Moves forward while elytra flying.",
        "default": false
      },
      {
        "type": "bool",
        "name": "use-fireworks",
        "description": "Uses firework rockets every second of your choice.",
        "default": false
      },
      {
        "type": "double",
        "name": "firework-delay",
        "description": 'The delay in seconds in between using fireworks if "Use Fireworks" is enabled.',
        "default": 8
      },
      {
        "type": "double",
        "name": "minimum-height",
        "description": "The minimum height for autopilot.",
        "default": 120
      }
    ]
  },
  {
    "className": "EntityControl",
    "category": "Movement",
    "name": "entity-control",
    "title": "Entity Control",
    "description": "Lets you control rideable entities without a saddle.",
    "aliases": [
      "entity-speed",
      "entity-fly",
      "boat-fly"
    ],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Target entities.",
        "default": []
      },
      {
        "type": "bool",
        "name": "spoof-saddle*",
        "description": "Lets you control rideable entities without them being saddled. Only works on older server versions.",
        "default": false
      },
      {
        "type": "bool",
        "name": "max-jump",
        "description": "Sets jump power to maximum.",
        "default": true
      },
      {
        "type": "bool",
        "name": "lock-yaw",
        "description": "Locks the Entity's yaw.",
        "default": true
      },
      {
        "type": "bool",
        "name": "cancel-server-packets",
        "description": "Cancels incoming vehicle move packets. WILL desync you from the server if you make an invalid movement.",
        "default": false
      },
      {
        "type": "bool",
        "name": "speed",
        "description": "Makes you go faster horizontally when riding entities.",
        "default": false
      },
      {
        "type": "double",
        "name": "horizontal-speed",
        "description": "Horizontal speed in blocks per second.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "only-on-ground",
        "description": "Use speed only when standing on a block.",
        "default": false
      },
      {
        "type": "bool",
        "name": "in-water",
        "description": "Use speed when in water.",
        "default": true
      },
      {
        "type": "bool",
        "name": "fly",
        "description": "Allows you to fly with entities.",
        "default": false
      },
      {
        "type": "double",
        "name": "vertical-speed",
        "description": "Vertical speed in blocks per second.",
        "default": 6
      },
      {
        "type": "double",
        "name": "fall-speed",
        "description": "How fast you will fall in blocks per second. Set to a small value to prevent fly kicks.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "anti-fly-kick",
        "description": "Whether to prevent the server from kicking you for flying.",
        "default": true
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The amount of delay, in ticks, between flying down a bit and return to original position",
        "default": 40
      }
    ]
  },
  {
    "className": "FastClimb",
    "category": "Movement",
    "name": "fast-climb",
    "title": "Fast Climb",
    "description": "Allows you to climb faster.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "timer-mode",
        "description": "Use timer.",
        "default": false
      },
      {
        "type": "double",
        "name": "climb-speed",
        "description": "Your climb speed.",
        "default": 0.2872
      },
      {
        "type": "double",
        "name": "timer",
        "description": "The timer value for Timer.",
        "default": 1.436
      }
    ]
  },
  {
    "className": "Flight",
    "category": "Movement",
    "name": "flight",
    "title": "Flight",
    "description": "FLYYYY! No Fall is recommended with this module.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "speed",
        "description": "Your speed when flying.",
        "default": 0.1
      },
      {
        "type": "bool",
        "name": "vertical-speed-match",
        "description": "Matches your vertical speed to your horizontal speed, otherwise uses vanilla ratio.",
        "default": false
      },
      {
        "type": "bool",
        "name": "no-sneak",
        "description": "Prevents you from sneaking while flying.",
        "default": false
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The amount of delay, in ticks, between flying down a bit and return to original position",
        "default": 20
      },
      {
        "type": "int",
        "name": "off-time",
        "description": "The amount of delay, in ticks, to fly down a bit to reset floating ticks.",
        "default": 1
      }
    ]
  },
  {
    "className": "GUIMove",
    "category": "Movement",
    "name": "gui-move",
    "title": "Gui Move",
    "description": "Allows you to perform various actions while in GUIs.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "jump",
        "description": "Allows you to jump while in GUIs.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sneak",
        "description": "Allows you to sneak while in GUIs.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sprint",
        "description": "Allows you to sprint while in GUIs.",
        "default": true
      },
      {
        "type": "bool",
        "name": "arrows-rotate",
        "description": "Allows you to use your arrow keys to rotate while in GUIs.",
        "default": true
      },
      {
        "type": "double",
        "name": "rotate-speed",
        "description": "Rotation speed while in GUIs.",
        "default": 4
      }
    ]
  },
  {
    "className": "HighJump",
    "category": "Movement",
    "name": "high-jump",
    "title": "High Jump",
    "description": "Makes you jump higher than normal.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "jump-multiplier",
        "description": "Jump height multiplier.",
        "default": 1
      }
    ]
  },
  {
    "className": "Jesus",
    "category": "Movement",
    "name": "jesus",
    "title": "Jesus",
    "description": "Walk on liquids and powder snow like Jesus.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "powder-snow",
        "description": "Walk on powder snow.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ncp-bypass",
        "description": "Whether to apply a bypass for NCP.",
        "default": false
      },
      {
        "type": "bool",
        "name": "slow-down",
        "description": "Further movement option to try bypassing NCP",
        "default": false
      },
      {
        "type": "bool",
        "name": "dip-if-burning",
        "description": "Lets you go into the water when you are burning.",
        "default": true
      },
      {
        "type": "bool",
        "name": "dip-on-sneak",
        "description": "Lets you go into the water when your sneak key is held.",
        "default": true
      },
      {
        "type": "bool",
        "name": "dip-on-fall",
        "description": "Lets you go into the water when you fall over a certain height.",
        "default": true
      },
      {
        "type": "int",
        "name": "dip-fall-height",
        "description": "The fall height at which you will go into the water.",
        "default": 4
      },
      {
        "type": "bool",
        "name": "dip-if-resistant",
        "description": "Lets you go into the lava if you have Fire Resistance effect.",
        "default": true
      },
      {
        "type": "bool",
        "name": "dip-on-sneak",
        "description": "Lets you go into the lava when your sneak key is held.",
        "default": true
      },
      {
        "type": "bool",
        "name": "dip-on-fall",
        "description": "Lets you go into the lava when you fall over a certain height.",
        "default": true
      },
      {
        "type": "int",
        "name": "dip-fall-height",
        "description": "The fall height at which you will go into the lava.",
        "default": 4
      }
    ]
  },
  {
    "className": "LongJump",
    "category": "Movement",
    "name": "long-jump",
    "title": "Long Jump",
    "description": "Allows you to jump further than normal.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "vanilla-boost-factor",
        "description": "The amount by which to boost the jump.",
        "default": 1.261
      },
      {
        "type": "double",
        "name": "burst-initial-speed",
        "description": "The initial speed of the runup.",
        "default": 6
      },
      {
        "type": "double",
        "name": "burst-boost-factor",
        "description": "The amount by which to boost the jump.",
        "default": 2.149
      },
      {
        "type": "bool",
        "name": "only-on-ground",
        "description": "Only performs the jump if you are on the ground.",
        "default": true
      },
      {
        "type": "bool",
        "name": "on-jump",
        "description": "Whether the player needs to jump first or not.",
        "default": false
      },
      {
        "type": "double",
        "name": "glide-multiplier",
        "description": "The amount by to multiply the glide velocity.",
        "default": 1
      },
      {
        "type": "double",
        "name": "timer",
        "description": "Timer override.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "auto-disable",
        "description": "Automatically disabled the module after jumping.",
        "default": true
      },
      {
        "type": "bool",
        "name": "disable-on-rubberband",
        "description": "Disables the module when you get lagged back.",
        "default": true
      }
    ]
  },
  {
    "className": "NoFall",
    "category": "Movement",
    "name": "no-fall",
    "title": "No Fall",
    "description": "Attempts to prevent you from taking fall damage.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "reset-on-disable",
        "description": "Sends reset packets when disabling No Ground.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates toward placement and bucket pickup targets.",
        "default": true
      },
      {
        "type": "bool",
        "name": "anchor",
        "description": "Centers the player and reduces movement when using bucket or air place mode.",
        "default": true
      },
      {
        "type": "bool",
        "name": "anti-bounce",
        "description": "Disables bouncing on slime-block and bed upon landing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-on-mace",
        "description": "Pauses NoFall when using a mace.",
        "default": true
      }
    ]
  },
  {
    "className": "NoSlow",
    "category": "Movement",
    "name": "no-slow",
    "title": "No Slow",
    "description": "Allows you to move normally when using objects that will slow you.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "items",
        "description": "Whether or not using items will slow you.",
        "default": true
      },
      {
        "type": "double",
        "name": "web-timer",
        "description": "The timer value for WebMode Timer.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "honey-block",
        "description": "Whether or not honey blocks will not slow you down.",
        "default": true
      },
      {
        "type": "bool",
        "name": "soul-sand",
        "description": "Whether or not soul sand will not slow you down.",
        "default": true
      },
      {
        "type": "bool",
        "name": "slime-block",
        "description": "Whether or not slime blocks will not slow you down.",
        "default": true
      },
      {
        "type": "bool",
        "name": "berry-bush",
        "description": "Whether or not berry bushes will not slow you down.",
        "default": true
      },
      {
        "type": "bool",
        "name": "air-strict",
        "description": "Will attempt to bypass anti-cheats like 2b2t's. Only works while in air.",
        "default": false
      },
      {
        "type": "bool",
        "name": "fluid-drag",
        "description": "Whether or not fluid drag will not slow you down.",
        "default": false
      },
      {
        "type": "bool",
        "name": "sneaking",
        "description": "Whether or not sneaking will not slow you down.",
        "default": false
      },
      {
        "type": "bool",
        "name": "hunger",
        "description": "Whether or not hunger will not slow you down.",
        "default": false
      },
      {
        "type": "bool",
        "name": "slowness",
        "description": "Whether or not slowness will not slow you down.",
        "default": false
      }
    ]
  },
  {
    "className": "Parkour",
    "category": "Movement",
    "name": "parkour",
    "title": "Parkour",
    "description": "Automatically jumps at the edges of blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "edge-distance",
        "description": "How far from the edge should you jump.",
        "default": 1e-3
      }
    ]
  },
  {
    "className": "ReverseStep",
    "category": "Movement",
    "name": "reverse-step",
    "title": "Reverse Step",
    "description": "Allows you to fall down blocks at a greater speed.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "fall-speed",
        "description": "How fast to fall in blocks per second.",
        "default": 3
      },
      {
        "type": "double",
        "name": "fall-distance",
        "description": "The maximum fall distance this setting will activate at.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "vehicles",
        "description": "Whether or not reverse step should affect vehicles.",
        "default": false
      }
    ]
  },
  {
    "className": "SafeWalk",
    "category": "Movement",
    "name": "safe-walk",
    "title": "Safe Walk",
    "description": "Prevents you from walking off blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "minimum-fall-distance",
        "description": "The minimum number of blocks you are expected to fall before the module activates.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "sneak",
        "description": "Sneak when approaching edge of block.",
        "default": false
      },
      {
        "type": "bool",
        "name": "safe-sneak",
        "description": "Prevent you from falling if sneak doesn't trigger correctly.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sneak-on-sprint",
        "description": "Sneak even when sprinting at the block edge.",
        "default": true
      },
      {
        "type": "double",
        "name": "edge-distance",
        "description": "Distance offset before reaching an edge.",
        "default": 0.3
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Render edge distance helper.",
        "default": false
      },
      {
        "type": "bool",
        "name": "render-player-box",
        "description": "Render player box helper.",
        "default": false
      }
    ]
  },
  {
    "className": "Scaffold",
    "category": "Movement",
    "name": "scaffold",
    "title": "Scaffold",
    "description": "Automatically places blocks under you.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "Selected blocks.",
        "default": []
      },
      {
        "type": "bool",
        "name": "fast-tower",
        "description": "Whether or not to scaffold upwards faster.",
        "default": false
      },
      {
        "type": "double",
        "name": "tower-speed",
        "description": "The speed at which to tower.",
        "default": 0.5
      },
      {
        "type": "bool",
        "name": "while-moving",
        "description": "Allows you to tower while moving.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-on-click",
        "description": "Only places blocks when holding right click.",
        "default": false
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Renders your client-side swing.",
        "default": false
      },
      {
        "type": "bool",
        "name": "auto-switch",
        "description": "Automatically swaps to a block before placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates towards the blocks being placed.",
        "default": true
      },
      {
        "type": "bool",
        "name": "air-place",
        "description": "Allow air place. This also allows you to modify scaffold radius.",
        "default": false
      },
      {
        "type": "double",
        "name": "ahead-distance",
        "description": "How far ahead to place blocks.",
        "default": 0
      },
      {
        "type": "double",
        "name": "closest-block-range",
        "description": "How far can scaffold place blocks when you are in air.",
        "default": 4
      },
      {
        "type": "double",
        "name": "radius",
        "description": "Scaffold radius.",
        "default": 0
      },
      {
        "type": "int",
        "name": "blocks-per-tick",
        "description": "How many blocks to place in one tick.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Whether to render blocks that have been placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the target block rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the target block rendering.",
        "default": null
      }
    ]
  },
  {
    "className": "Slippy",
    "category": "Movement",
    "name": "slippy",
    "title": "Slippy",
    "description": "Changes the base friction level of blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "friction",
        "description": "The base friction level.",
        "default": 1
      },
      {
        "type": "blockList",
        "name": "ignored-blocks",
        "description": "Decide which blocks not to slip on",
        "default": []
      },
      {
        "type": "blockList",
        "name": "allowed-blocks",
        "description": "Decide which blocks to slip on",
        "default": []
      }
    ]
  },
  {
    "className": "Sneak",
    "category": "Movement",
    "name": "sneak",
    "title": "Sneak",
    "description": "Sneaks for you",
    "aliases": [],
    "settings": []
  },
  {
    "className": "Speed",
    "category": "Movement",
    "name": "speed",
    "title": "Speed",
    "description": "Modifies your movement speed when moving on the ground.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "vanilla-speed",
        "description": "The speed in blocks per second.",
        "default": 5.6
      },
      {
        "type": "double",
        "name": "strafe-speed",
        "description": "The speed.",
        "default": 1.6
      },
      {
        "type": "bool",
        "name": "speed-limit",
        "description": "Limits your speed on servers with very strict anticheats.",
        "default": false
      },
      {
        "type": "double",
        "name": "timer",
        "description": "Timer override.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "in-liquids",
        "description": "Uses speed when in lava or water.",
        "default": false
      },
      {
        "type": "bool",
        "name": "when-sneaking",
        "description": "Uses speed when sneaking.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-on-ground",
        "description": "Uses speed only when standing on a block.",
        "default": false
      }
    ]
  },
  {
    "className": "Spider",
    "category": "Movement",
    "name": "spider",
    "title": "Spider",
    "description": "Allows you to climb walls like a spider.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "climb-speed",
        "description": "The speed you go up blocks.",
        "default": 0.2
      }
    ]
  },
  {
    "className": "Sprint",
    "category": "Movement",
    "name": "sprint",
    "title": "Sprint",
    "description": "Automatically sprints.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "keep-sprint",
        "description": "Whether to keep sprinting after attacking.",
        "default": false
      },
      {
        "type": "bool",
        "name": "unsprint-on-hit",
        "description": "Whether to stop sprinting before attacking, to ensure you get crits and sweep attacks.",
        "default": false
      },
      {
        "type": "bool",
        "name": "unsprint-in-water",
        "description": "Whether to stop sprinting when in water.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sprint-while-stationary",
        "description": "Sprint even when not moving.",
        "default": false
      }
    ]
  },
  {
    "className": "Step",
    "category": "Movement",
    "name": "step",
    "title": "Step",
    "description": "Allows you to walk up full blocks instantly.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "height",
        "description": "Step height.",
        "default": 1.25
      },
      {
        "type": "bool",
        "name": "safe-step",
        "description": "Doesn't let you step out of a hole if you are low on health or there is a crystal nearby.",
        "default": false
      },
      {
        "type": "int",
        "name": "step-health",
        "description": "The health you stop being able to step at.",
        "default": 5
      }
    ]
  },
  {
    "className": "TridentBoost",
    "category": "Movement",
    "name": "trident-boost",
    "title": "Trident Boost",
    "description": "Boosts you when using riptide with a trident.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "boost",
        "description": "How much your velocity is multiplied by when using riptide.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "out-of-water",
        "description": "Whether riptide should work out of water",
        "default": true
      }
    ]
  },
  {
    "className": "Velocity",
    "category": "Movement",
    "name": "velocity",
    "title": "Velocity",
    "description": "Prevents you from being moved by external forces.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "knockback",
        "description": "Modifies the amount of knockback you take from attacks.",
        "default": true
      },
      {
        "type": "double",
        "name": "knockback-horizontal",
        "description": "How much horizontal knockback you will take.",
        "default": 0
      },
      {
        "type": "double",
        "name": "knockback-vertical",
        "description": "How much vertical knockback you will take.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "explosions",
        "description": "Modifies your knockback from explosions.",
        "default": true
      },
      {
        "type": "double",
        "name": "explosions-horizontal",
        "description": "How much velocity you will take from explosions horizontally.",
        "default": 0
      },
      {
        "type": "double",
        "name": "explosions-vertical",
        "description": "How much velocity you will take from explosions vertically.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "liquids",
        "description": "Modifies the amount you are pushed by flowing liquids.",
        "default": true
      },
      {
        "type": "double",
        "name": "liquids-horizontal",
        "description": "How much velocity you will take from liquids horizontally.",
        "default": 0
      },
      {
        "type": "double",
        "name": "liquids-vertical",
        "description": "How much velocity you will take from liquids vertically.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "entity-push",
        "description": "Modifies the amount you are pushed by entities.",
        "default": true
      },
      {
        "type": "double",
        "name": "entity-push-amount",
        "description": "How much you will be pushed.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "blocks",
        "description": "Prevents you from being pushed out of blocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "sinking",
        "description": "Prevents you from sinking in liquids.",
        "default": false
      },
      {
        "type": "bool",
        "name": "fishing",
        "description": "Prevents you from being pulled by fishing rods.",
        "default": false
      }
    ]
  },
  {
    "className": "AirPlace",
    "category": "Player",
    "name": "air-place",
    "title": "Air Place",
    "description": "Places a block where your crosshair is pointing at.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "render",
        "description": "Renders a block overlay where the obsidian will be placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The color of the sides of the blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color of the lines of the blocks being rendered.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-range",
        "description": "Use custom range for air place.",
        "default": false
      },
      {
        "type": "double",
        "name": "range",
        "description": "Custom range to place at.",
        "default": 5
      }
    ]
  },
  {
    "className": "AntiAFK",
    "category": "Player",
    "name": "anti-afk",
    "title": "Anti Afk",
    "description": "Performs different actions to prevent getting kicked while AFK.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "jump",
        "description": "Jump randomly.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Swings your hand.",
        "default": false
      },
      {
        "type": "bool",
        "name": "sneak",
        "description": "Sneaks and unsneaks quickly.",
        "default": false
      },
      {
        "type": "int",
        "name": "sneak-time",
        "description": "How many ticks to stay sneaked.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "strafe",
        "description": "Strafe right and left.",
        "default": false
      },
      {
        "type": "bool",
        "name": "spin",
        "description": "Spins the player in place.",
        "default": true
      },
      {
        "type": "int",
        "name": "speed",
        "description": "The speed to spin you.",
        "default": 7
      },
      {
        "type": "int",
        "name": "pitch",
        "description": "The pitch to send to the server.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "switch-hotbar",
        "description": "Randomly switches active hotbar slots to avoid AFK detection.",
        "default": false
      },
      {
        "type": "int",
        "name": "switch-delay",
        "description": "The delay between hotbar switches in seconds.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "random-slot",
        "description": "Switches to a completely random slot instead of sequential.",
        "default": true
      },
      {
        "type": "bool",
        "name": "send-messages",
        "description": "Sends messages to prevent getting kicked for AFK.",
        "default": false
      },
      {
        "type": "bool",
        "name": "random",
        "description": "Selects a random message from your message list.",
        "default": false
      },
      {
        "type": "int",
        "name": "delay",
        "description": "The delay between specified messages in seconds.",
        "default": 15
      },
      {
        "type": "stringList",
        "name": "messages",
        "description": "The messages to choose from.",
        "default": []
      }
    ]
  },
  {
    "className": "AntiHunger",
    "category": "Player",
    "name": "anti-hunger",
    "title": "Anti Hunger",
    "description": "Reduces (does NOT remove) hunger consumption.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "sprint",
        "description": "Spoofs sprinting packets.",
        "default": true
      },
      {
        "type": "bool",
        "name": "on-ground",
        "description": "Spoofs the onGround flag.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoClicker",
    "category": "Player",
    "name": "auto-clicker",
    "title": "Auto Clicker",
    "description": "Automatically clicks.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "while-in-screens",
        "description": "Whether to click while a screen is open.",
        "default": true
      },
      {
        "type": "int",
        "name": "delay-left",
        "description": "The amount of delay between left clicks in ticks.",
        "default": 2
      },
      {
        "type": "int",
        "name": "delay-right",
        "description": "The amount of delay between right clicks in ticks.",
        "default": 2
      }
    ]
  },
  {
    "className": "AutoEat",
    "category": "Player",
    "name": "auto-eat",
    "title": "Auto Eat",
    "description": "Automatically eats food.",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "blacklist",
        "description": "Which items to not eat.",
        "default": []
      },
      {
        "type": "bool",
        "name": "pause-auras",
        "description": "Pauses all auras when eating.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-baritone",
        "description": "Pause baritone when eating.",
        "default": true
      },
      {
        "type": "bool",
        "name": "search-inventory",
        "description": "Search the full inventory for food, not only the hotbar.",
        "default": false
      },
      {
        "type": "double",
        "name": "health-threshold",
        "description": "The level of health you eat at.",
        "default": 10
      },
      {
        "type": "int",
        "name": "hunger-threshold",
        "description": "The level of hunger you eat at.",
        "default": 16
      }
    ]
  },
  {
    "className": "AutoFish",
    "category": "Player",
    "name": "auto-fish",
    "title": "Auto Fish",
    "description": "Automatically fishes for you.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "auto-switch",
        "description": "Automatically switch to a fishing rod.",
        "default": true
      },
      {
        "type": "bool",
        "name": "anti-break",
        "description": "Avoid using rods that would break if they were cast.",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-cast",
        "description": "Automatically cast the fishing rod.",
        "default": true
      },
      {
        "type": "int",
        "name": "cast-delay",
        "description": "How long to wait between recasts if the bobber fails to land in water.",
        "default": 14
      },
      {
        "type": "int",
        "name": "cast-delay-variance",
        "description": "Maximum amount of randomness added to cast delay.",
        "default": 0
      },
      {
        "type": "int",
        "name": "catch-delay",
        "description": "How long to wait after hooking a fish to reel it in.",
        "default": 6
      },
      {
        "type": "int",
        "name": "catch-delay-variance",
        "description": "Maximum amount of randomness added to catch delay.",
        "default": 0
      }
    ]
  },
  {
    "className": "AutoGap",
    "category": "Player",
    "name": "auto-gap",
    "title": "Auto Gap",
    "description": "Automatically eats Gaps or E-Gaps.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "allow-egap",
        "description": "Allow eating E-Gaps over Gaps if found.",
        "default": true
      },
      {
        "type": "bool",
        "name": "always",
        "description": "If it should always eat.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pause-auras",
        "description": "Pauses all auras when eating.",
        "default": true
      },
      {
        "type": "bool",
        "name": "pause-baritone",
        "description": "Pause baritone when eating.",
        "default": true
      },
      {
        "type": "bool",
        "name": "before-expiry",
        "description": "If it should eat before potion effects expire.",
        "default": false
      },
      {
        "type": "int",
        "name": "expiry-threshold",
        "description": "Time in ticks before the potion effect expires to start eating.",
        "default": 60
      },
      {
        "type": "bool",
        "name": "potions-regeneration",
        "description": "If it should eat when Regeneration runs out.",
        "default": false
      },
      {
        "type": "bool",
        "name": "potions-fire-resistance",
        "description": "If it should eat when Fire Resistance runs out. Requires E-Gaps.",
        "default": true
      },
      {
        "type": "bool",
        "name": "potions-absorption",
        "description": "If it should eat when Absorption runs out. Requires E-Gaps.",
        "default": false
      },
      {
        "type": "bool",
        "name": "health-enabled",
        "description": "If it should eat when health drops below threshold.",
        "default": true
      },
      {
        "type": "int",
        "name": "health-threshold",
        "description": "Health threshold to eat at. Includes absorption.",
        "default": 20
      }
    ]
  },
  {
    "className": "AutoMend",
    "category": "Player",
    "name": "auto-mend",
    "title": "Auto Mend",
    "description": "Automatically replaces items in your offhand with mending when fully repaired.",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "blacklist",
        "description": "Item blacklist.",
        "default": []
      },
      {
        "type": "bool",
        "name": "force",
        "description": "Replaces item in offhand even if there is some other non-repairable item.",
        "default": false
      },
      {
        "type": "bool",
        "name": "auto-disable",
        "description": "Automatically disables when there are no more items to repair.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoReplenish",
    "category": "Player",
    "name": "auto-replenish",
    "title": "Auto Replenish",
    "description": "Automatically refills items in your hotbar, main hand, or offhand.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "min-count",
        "description": "Replenish a slot when it reaches this item count.",
        "default": 8
      },
      {
        "type": "int",
        "name": "delay",
        "description": "How long in ticks to wait between replenishing your hotbar.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "offhand",
        "description": "Whether or not to replenish items in your offhand.",
        "default": true
      },
      {
        "type": "bool",
        "name": "unstackable",
        "description": "Replenish unstackable items.",
        "default": true
      },
      {
        "type": "bool",
        "name": "same-enchants",
        "description": "Only replace unstackables with items that have the same enchants.",
        "default": true
      },
      {
        "type": "bool",
        "name": "search-hotbar",
        "description": "Combine stacks in your hotbar/offhand as a last resort.",
        "default": false
      },
      {
        "type": "itemList",
        "name": "excluded-items",
        "description": "Items that won't be replenished.",
        "default": []
      }
    ]
  },
  {
    "className": "AutoRespawn",
    "category": "Player",
    "name": "auto-respawn",
    "title": "Auto Respawn",
    "description": "Automatically respawns after death.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "AutoTool",
    "category": "Player",
    "name": "auto-tool",
    "title": "Auto Tool",
    "description": "Automatically switches to the most effective tool when performing an action.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "silk-touch-for-ender-chest",
        "description": "Mines Ender Chests only with the Silk Touch enchantment.",
        "default": true
      },
      {
        "type": "bool",
        "name": "fortune-for-ores-and-crops",
        "description": "Mines Ores and crops only with the Fortune enchantment.",
        "default": false
      },
      {
        "type": "bool",
        "name": "anti-break",
        "description": "Stops you from breaking your tool.",
        "default": false
      },
      {
        "type": "int",
        "name": "anti-break-percentage",
        "description": "The durability percentage to stop using a tool.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "switch-back",
        "description": "Switches your hand to whatever was selected when releasing your attack key.",
        "default": false
      },
      {
        "type": "int",
        "name": "switch-delay",
        "description": "Delay in ticks before switching tools.",
        "default": 0
      },
      {
        "type": "itemList",
        "name": "whitelist",
        "description": "The tools you want to use.",
        "default": []
      },
      {
        "type": "itemList",
        "name": "blacklist",
        "description": "The tools you don't want to use.",
        "default": []
      }
    ]
  },
  {
    "className": "BreakDelay",
    "category": "Player",
    "name": "break-delay",
    "title": "Break Delay",
    "description": "Changes the delay between breaking blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "cooldown",
        "description": "Block break cooldown in ticks.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "no-insta-break",
        "description": "Prevents you from misbreaking blocks if you can instantly break them.",
        "default": false
      }
    ]
  },
  {
    "className": "ChestSwap",
    "category": "Player",
    "name": "chest-swap",
    "title": "Chest Swap",
    "description": "Automatically swaps between a chestplate and an elytra.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "stay-on",
        "description": "Stays on and activates when you turn it off.",
        "default": false
      },
      {
        "type": "bool",
        "name": "close-inventory",
        "description": "Sends inventory close after swap.",
        "default": true
      }
    ]
  },
  {
    "className": "EXPThrower",
    "category": "Player",
    "name": "exp-thrower",
    "title": "Exp Thrower",
    "description": "Automatically throws XP bottles from your hotbar.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "FakePlayer",
    "category": "Player",
    "name": "fake-player",
    "title": "Fake Player",
    "description": "Spawns a client-side fake player for testing usages. No need to be active.",
    "aliases": [],
    "settings": [
      {
        "type": "string",
        "name": "name",
        "description": "The name of the fake player.",
        "default": "seasnail8169"
      },
      {
        "type": "bool",
        "name": "copy-inv",
        "description": "Copies your inventory to the fake player.",
        "default": true
      },
      {
        "type": "int",
        "name": "health",
        "description": "The fake player's default health.",
        "default": 20
      }
    ]
  },
  {
    "className": "FastUse",
    "category": "Player",
    "name": "fast-use",
    "title": "Fast Use",
    "description": "Allows you to use items at very high speeds.",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "items",
        "description": 'Which items should fast place work on in "Some" mode.',
        "default": []
      },
      {
        "type": "bool",
        "name": "blocks",
        "description": 'Fast-places blocks if the mode is "Some" mode.',
        "default": false
      },
      {
        "type": "int",
        "name": "cooldown",
        "description": "Fast-use cooldown in ticks.",
        "default": 0
      }
    ]
  },
  {
    "className": "GhostHand",
    "category": "Player",
    "name": "ghost-hand",
    "title": "Ghost Hand",
    "description": "Opens containers through walls.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "InstantRebreak",
    "category": "Player",
    "name": "instant-rebreak",
    "title": "Instant Rebreak",
    "description": "Instantly re-breaks blocks in the same position.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "delay",
        "description": "The delay between break attempts.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "only-pick",
        "description": "Only tries to mine the block if you are holding a pickaxe.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Faces the block being mined server side.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders an overlay on the block being broken.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The color of the sides of the blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color of the lines of the blocks being rendered.",
        "default": null
      }
    ]
  },
  {
    "className": "LiquidInteract",
    "category": "Player",
    "name": "liquid-interact",
    "title": "Liquid Interact",
    "description": "Allows you to interact with liquids.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "MiddleClickExtra",
    "category": "Player",
    "name": "middle-click-extra",
    "title": "Middle Click Extra",
    "description": "Perform various actions when you middle click.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "send-message",
        "description": "Sends a message when you add a player as a friend.",
        "default": false
      },
      {
        "type": "string",
        "name": "message-to-send",
        "description": "Message to send when you add a player as a friend (use %player for the player's name)",
        "default": "/msg %player I just friended you on Meteor."
      },
      {
        "type": "bool",
        "name": "quick-swap",
        "description": "Allows you to use items in your inventory by simulating hotbar key presses. May get flagged by anticheats.",
        "default": false
      },
      {
        "type": "bool",
        "name": "swap-back",
        "description": "Swap back to your original slot when you finish using an item.",
        "default": false
      },
      {
        "type": "bool",
        "name": "disable-in-creative",
        "description": "Middle click action is disabled in Creative mode.",
        "default": true
      },
      {
        "type": "bool",
        "name": "notify",
        "description": "Notifies you when you do not have the specified item in your hotbar.",
        "default": true
      }
    ]
  },
  {
    "className": "Multitask",
    "category": "Player",
    "name": "multitask",
    "title": "Multitask",
    "description": "Lets you use items and attack at the same time.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "attacking-entities",
        "description": "Lets you attack entities while using an item.",
        "default": true
      }
    ]
  },
  {
    "className": "NameProtect",
    "category": "Player",
    "name": "name-protect",
    "title": "Name Protect",
    "description": "Hide player names and skins.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "name-protect",
        "description": "Hides your name client-side.",
        "default": true
      },
      {
        "type": "string",
        "name": "name",
        "description": "Name to be replaced with.",
        "default": "seasnail"
      },
      {
        "type": "bool",
        "name": "skin-protect",
        "description": "Make players become Steves.",
        "default": true
      }
    ]
  },
  {
    "className": "NoInteract",
    "category": "Player",
    "name": "no-interact",
    "title": "No Interact",
    "description": "Blocks interactions with certain types of inputs.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "block-mine",
        "description": "Cancels block mining.",
        "default": []
      },
      {
        "type": "blockList",
        "name": "block-interact",
        "description": "Cancels block interaction.",
        "default": []
      },
      {
        "type": "entityTypeList",
        "name": "entity-hit",
        "description": "Cancel entity hitting.",
        "default": []
      },
      {
        "type": "entityTypeList",
        "name": "entity-interact",
        "description": "Cancel entity interaction.",
        "default": []
      }
    ]
  },
  {
    "className": "NoMiningTrace",
    "category": "Player",
    "name": "no-mining-trace",
    "title": "No Mining Trace",
    "description": "Allows you to mine blocks through entities.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "blacklisted-entities",
        "description": "Entities you will interact with as normal.",
        "default": []
      },
      {
        "type": "bool",
        "name": "only-when-holding-a-pickaxe",
        "description": "Whether or not to work only when holding a pickaxe.",
        "default": true
      }
    ]
  },
  {
    "className": "NoRotate",
    "category": "Player",
    "name": "no-rotate",
    "title": "No Rotate",
    "description": "Attempts to block rotations sent from server to client.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "NoStatusEffects",
    "category": "Player",
    "name": "no-status-effects",
    "title": "No Status Effects",
    "description": "Blocks specified status effects.",
    "aliases": [],
    "settings": [
      {
        "type": "statusEffectList",
        "name": "blocked-effects",
        "description": "Effects to block.",
        "default": []
      }
    ]
  },
  {
    "className": "Portals",
    "category": "Player",
    "name": "portals",
    "title": "Portals",
    "description": "Allows you to use GUIs normally while in a Nether Portal.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "PotionSaver",
    "category": "Player",
    "name": "potion-saver",
    "title": "Potion Saver",
    "description": "Stops potion effects ticking when you stand still.",
    "aliases": [],
    "settings": [
      {
        "type": "statusEffectList",
        "name": "effects",
        "description": "The effects to preserve.",
        "default": []
      },
      {
        "type": "bool",
        "name": "only-when-stationary",
        "description": "Only freezes effects when you aren't moving.",
        "default": false
      }
    ]
  },
  {
    "className": "Reach",
    "category": "Player",
    "name": "reach",
    "title": "Reach",
    "description": "Gives you super long arms.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "extra-block-reach",
        "description": "The distance to add to your block reach.",
        "default": null
      },
      {
        "type": "double",
        "name": "extra-entity-reach",
        "description": "The distance to add to your entity reach.",
        "default": null
      }
    ]
  },
  {
    "className": "Rotation",
    "category": "Player",
    "name": "rotation",
    "title": "Rotation",
    "description": "Changes/locks your yaw and pitch.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "yaw-angle",
        "description": "Yaw angle in degrees.",
        "default": 0
      },
      {
        "type": "double",
        "name": "pitch-angle",
        "description": "Pitch angle in degrees.",
        "default": 0
      }
    ]
  },
  {
    "className": "SpeedMine",
    "category": "Player",
    "name": "speed-mine",
    "title": "Speed Mine",
    "description": "Allows you to quickly mine blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "Selected blocks.",
        "default": []
      },
      {
        "type": "double",
        "name": "modifier",
        "description": "Mining speed modifier. An additional value of 0.2 is equivalent to one haste level (1.2 = haste 1).",
        "default": 1.4
      },
      {
        "type": "int",
        "name": "haste-amplifier",
        "description": "What value of haste to give you. Above 2 not recommended.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "instamine",
        "description": "Whether or not to instantly mine blocks under certain conditions.",
        "default": true
      },
      {
        "type": "bool",
        "name": "grim-bypass",
        "description": "Bypasses Grim's fastbreak check, working as of 2.3.58",
        "default": false
      }
    ]
  },
  {
    "className": "BetterTab",
    "category": "Render",
    "name": "better-tab",
    "title": "Better Tab",
    "description": "Various improvements to the tab list.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "tablist-size",
        "description": "How many players in total to display in the tablist.",
        "default": 100
      },
      {
        "type": "int",
        "name": "column-height",
        "description": "How many players to display in each column.",
        "default": 20
      },
      {
        "type": "bool",
        "name": "highlight-self",
        "description": "Highlights yourself in the tablist.",
        "default": true
      },
      {
        "type": "color",
        "name": "self-color",
        "description": "The color to highlight your name with.",
        "default": null
      },
      {
        "type": "bool",
        "name": "highlight-friends",
        "description": "Highlights friends in the tablist.",
        "default": true
      },
      {
        "type": "bool",
        "name": "accurate-latency",
        "description": "Shows latency as a number in the tablist.",
        "default": true
      },
      {
        "type": "bool",
        "name": "gamemode",
        "description": "Display gamemode next to the nick.",
        "default": false
      }
    ]
  },
  {
    "className": "BetterTooltips",
    "category": "Render",
    "name": "better-tooltips",
    "title": "Better Tooltips",
    "description": "Displays more useful tooltips for certain items.",
    "aliases": [],
    "settings": [
      {
        "type": "keybind",
        "name": "keybind",
        "description": "The bind for keybind mode.",
        "default": "none"
      },
      {
        "type": "bool",
        "name": "open-contents",
        "description": "Opens a GUI window with the inventory of the storage block or book when you click the item.",
        "default": true
      },
      {
        "type": "keybind",
        "name": "keybind",
        "description": "Key to open contents (containers, books, etc.) when pressed on items.",
        "default": "none"
      },
      {
        "type": "bool",
        "name": "pause-in-creative",
        "description": "Pauses middle click open while the player is in creative mode.",
        "default": true
      },
      {
        "type": "bool",
        "name": "containers",
        "description": "Shows a preview of a containers when hovering over it in an inventory.",
        "default": true
      },
      {
        "type": "bool",
        "name": "compact-shulker-tooltip",
        "description": "Compacts the lines of the shulker tooltip.",
        "default": true
      },
      {
        "type": "bool",
        "name": "echests",
        "description": "Shows a preview of your echest when hovering over it in an inventory.",
        "default": true
      },
      {
        "type": "bool",
        "name": "maps",
        "description": "Shows a preview of a map when hovering over it in an inventory.",
        "default": true
      },
      {
        "type": "double",
        "name": "map-scale",
        "description": "The scale of the map preview.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "books",
        "description": "Shows contents of a book when hovering over it in an inventory.",
        "default": true
      },
      {
        "type": "bool",
        "name": "banners",
        "description": "Shows banners' patterns when hovering over it in an inventory. Also works with shields.",
        "default": true
      },
      {
        "type": "bool",
        "name": "entities-in-buckets",
        "description": "Shows entities in buckets when hovering over it in an inventory.",
        "default": true
      },
      {
        "type": "bool",
        "name": "bundles",
        "description": "Shows a preview of bundle contents when hovering over it in an inventory.",
        "default": true
      },
      {
        "type": "bool",
        "name": "food-info",
        "description": "Shows hunger and saturation values for food items.",
        "default": true
      },
      {
        "type": "bool",
        "name": "byte-size",
        "description": "Displays an item's size in bytes in the tooltip.",
        "default": true
      },
      {
        "type": "bool",
        "name": "status-effects",
        "description": "Adds list of status effects to tooltips of food items.",
        "default": true
      },
      {
        "type": "bool",
        "name": "tooltip",
        "description": "Show the tooltip when it's hidden.",
        "default": false
      },
      {
        "type": "bool",
        "name": "tooltip-components",
        "description": "Shows tooltip components when they're hidden - e.g. enchantments, attributes, lore, etc.",
        "default": false
      }
    ]
  },
  {
    "className": "BlockESP",
    "category": "Render",
    "name": "block-esp",
    "title": "Block Esp",
    "description": "Renders specified blocks through walls.",
    "aliases": [
      "search"
    ],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "Blocks to search for.",
        "default": []
      },
      {
        "type": "bool",
        "name": "tracers",
        "description": "Render tracer lines.",
        "default": false
      }
    ]
  },
  {
    "className": "BlockSelection",
    "category": "Render",
    "name": "block-selection",
    "title": "Block Selection",
    "description": "Modifies how your block selection is rendered.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "advanced",
        "description": "Shows a more advanced outline on different types of shape blocks.",
        "default": true
      },
      {
        "type": "bool",
        "name": "single-side",
        "description": "Only renders the side you are looking at.",
        "default": false
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color.",
        "default": null
      },
      {
        "type": "bool",
        "name": "hide-when-inside-block",
        "description": "Hide selection when inside target block.",
        "default": true
      }
    ]
  },
  {
    "className": "Blur",
    "category": "Render",
    "name": "blur",
    "title": "Blur",
    "description": "Blurs background when in GUI screens.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "strength",
        "description": "How strong the blur should be.",
        "default": 5
      },
      {
        "type": "int",
        "name": "fade-time",
        "description": "How long the fade will last in milliseconds.",
        "default": 100
      },
      {
        "type": "bool",
        "name": "meteor",
        "description": "Applies blur to Meteor screens.",
        "default": true
      },
      {
        "type": "bool",
        "name": "inventories",
        "description": "Applies blur to inventory screens.",
        "default": true
      },
      {
        "type": "bool",
        "name": "chat",
        "description": "Applies blur when in chat.",
        "default": false
      },
      {
        "type": "bool",
        "name": "other",
        "description": "Applies blur to all other screen types.",
        "default": true
      }
    ]
  },
  {
    "className": "BossStack",
    "category": "Render",
    "name": "boss-stack",
    "title": "Boss Stack",
    "description": "Stacks boss bars to make your HUD less cluttered.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "stack",
        "description": "Stacks boss bars and adds a counter to the text.",
        "default": true
      },
      {
        "type": "bool",
        "name": "hide-name",
        "description": "Hides the names of boss bars.",
        "default": false
      },
      {
        "type": "double",
        "name": "bar-spacing",
        "description": "The spacing reduction between each boss bar.",
        "default": 10
      }
    ]
  },
  {
    "className": "Breadcrumbs",
    "category": "Render",
    "name": "breadcrumbs",
    "title": "Breadcrumbs",
    "description": "Displays a trail behind where you have walked.",
    "aliases": [],
    "settings": [
      {
        "type": "color",
        "name": "color",
        "description": "The color of the Breadcrumbs trail.",
        "default": null
      },
      {
        "type": "int",
        "name": "max-sections",
        "description": "The maximum number of sections.",
        "default": 1e3
      },
      {
        "type": "double",
        "name": "section-length",
        "description": "The section length in blocks.",
        "default": 0.5
      }
    ]
  },
  {
    "className": "BreakIndicators",
    "category": "Render",
    "name": "break-indicators",
    "title": "Break Indicators",
    "description": "Renders the progress of a block being broken.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "packet-mine",
        "description": "Whether or not to render blocks being packet mined.",
        "default": true
      },
      {
        "type": "color",
        "name": "start-side-color",
        "description": "The side color for the non-broken block.",
        "default": null
      },
      {
        "type": "color",
        "name": "start-line-color",
        "description": "The line color for the non-broken block.",
        "default": null
      },
      {
        "type": "color",
        "name": "end-side-color",
        "description": "The side color for the fully-broken block.",
        "default": null
      },
      {
        "type": "color",
        "name": "end-line-color",
        "description": "The line color for the fully-broken block.",
        "default": null
      }
    ]
  },
  {
    "className": "CameraTweaks",
    "category": "Render",
    "name": "camera-tweaks",
    "title": "Camera Tweaks",
    "description": "Allows modification of the third person camera.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "clip",
        "description": "Allows the camera to clip through blocks.",
        "default": true
      },
      {
        "type": "double",
        "name": "camera-distance",
        "description": "The distance the third person camera is from the player.",
        "default": 4
      },
      {
        "type": "bool",
        "name": "scrolling",
        "description": "Allows you to scroll to change camera distance.",
        "default": true
      },
      {
        "type": "keybind",
        "name": "bind",
        "description": "Binds camera distance scrolling to a key.",
        "default": "none"
      },
      {
        "type": "double",
        "name": "sensitivity",
        "description": "Sensitivity of the scroll wheel when changing the cameras distance.",
        "default": 1
      }
    ]
  },
  {
    "className": "Chams",
    "category": "Render",
    "name": "chams",
    "title": "Chams",
    "description": "Tweaks rendering of entities.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Select entities to show through walls.",
        "default": []
      },
      {
        "type": "color",
        "name": "color",
        "description": "The color that the shader is drawn with.",
        "default": null
      },
      {
        "type": "bool",
        "name": "ignore-self",
        "description": "Ignores yourself drawing the player.",
        "default": true
      },
      {
        "type": "bool",
        "name": "players",
        "description": "Enables model tweaks for players.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-self",
        "description": "Ignores yourself when tweaking player models.",
        "default": false
      },
      {
        "type": "bool",
        "name": "texture",
        "description": "Enables player model textures.",
        "default": false
      },
      {
        "type": "color",
        "name": "color",
        "description": "The color of player models.",
        "default": null
      },
      {
        "type": "double",
        "name": "scale",
        "description": "Players scale.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "crystals",
        "description": "Enables model tweaks for end crystals.",
        "default": false
      },
      {
        "type": "double",
        "name": "scale",
        "description": "Crystal scale.",
        "default": 0.6
      },
      {
        "type": "double",
        "name": "bounce",
        "description": "How high crystals bounce.",
        "default": 0.6
      },
      {
        "type": "double",
        "name": "rotation-speed",
        "description": "Multiplies the rotation speed of the crystal.",
        "default": 0.3
      },
      {
        "type": "bool",
        "name": "texture",
        "description": "Whether to render crystal model textures.",
        "default": true
      },
      {
        "type": "color",
        "name": "crystal-color",
        "description": "The color of the of the crystal.",
        "default": null
      },
      {
        "type": "bool",
        "name": "enabled",
        "description": "Enables tweaks of hand rendering.",
        "default": false
      },
      {
        "type": "bool",
        "name": "texture",
        "description": "Whether to render hand textures.",
        "default": false
      },
      {
        "type": "color",
        "name": "hand-color",
        "description": "The color of your hand.",
        "default": null
      }
    ]
  },
  {
    "className": "CityESP",
    "category": "Render",
    "name": "city-esp",
    "title": "City Esp",
    "description": "Displays blocks that can be broken in order to city another player.",
    "aliases": [],
    "settings": [
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the rendering.",
        "default": null
      }
    ]
  },
  {
    "className": "EntityOwner",
    "category": "Render",
    "name": "entity-owner",
    "title": "Entity Owner",
    "description": "Displays the name of the player who owns the entity you're looking at.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "scale",
        "description": "The scale of the text.",
        "default": 1
      }
    ]
  },
  {
    "className": "ESP",
    "category": "Render",
    "name": "esp",
    "title": "Esp",
    "description": "Renders entities through walls.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "highlight-target",
        "description": "highlights the currently targeted entity differently",
        "default": false
      },
      {
        "type": "bool",
        "name": "target-hitbox",
        "description": "draw the hitbox of the target entity",
        "default": true
      },
      {
        "type": "int",
        "name": "outline-width",
        "description": "The width of the shader outline.",
        "default": 2
      },
      {
        "type": "double",
        "name": "glow-multiplier",
        "description": "Multiplier for glow effect",
        "default": 3.5
      },
      {
        "type": "bool",
        "name": "ignore-self",
        "description": "Ignores yourself drawing the shader.",
        "default": true
      },
      {
        "type": "double",
        "name": "fill-opacity",
        "description": "The opacity of the shape fill.",
        "default": 0.3
      },
      {
        "type": "double",
        "name": "fade-distance",
        "description": "The distance from an entity where the color begins to fade.",
        "default": 3
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Select specific entities.",
        "default": []
      },
      {
        "type": "bool",
        "name": "show-friend-colors",
        "description": "Whether or not to override the distance/health color of friends with the friend color.",
        "default": true
      },
      {
        "type": "color",
        "name": "non-living-entity-color",
        "description": "The color used for non living entities such as dropped items.",
        "default": null
      },
      {
        "type": "color",
        "name": "players-color",
        "description": "The other player's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "animals-color",
        "description": "The animal's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "water-animals-color",
        "description": "The water animal's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "monsters-color",
        "description": "The monster's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "ambient-color",
        "description": "The ambient's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "misc-color",
        "description": "The misc color.",
        "default": null
      },
      {
        "type": "color",
        "name": "target-color",
        "description": "The target color.",
        "default": null
      },
      {
        "type": "color",
        "name": "target-hitbox-color",
        "description": "The target hitbox color.",
        "default": null
      }
    ]
  },
  {
    "className": "FreeLook",
    "category": "Render",
    "name": "free-look",
    "title": "Free Look",
    "description": "Allows more rotation options in third person.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "toggle-perspective",
        "description": "Changes your perspective on toggle.",
        "default": true
      },
      {
        "type": "double",
        "name": "camera-sensitivity",
        "description": "How fast the camera moves in camera mode.",
        "default": 8
      },
      {
        "type": "bool",
        "name": "arrows-control-opposite",
        "description": "Allows you to control the other entities rotation with the arrow keys.",
        "default": true
      },
      {
        "type": "double",
        "name": "arrow-speed",
        "description": "Rotation speed with arrow keys.",
        "default": 4
      }
    ]
  },
  {
    "className": "Freecam",
    "category": "Render",
    "name": "freecam",
    "title": "Freecam",
    "description": "Allows the camera to move away from the player.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "speed",
        "description": "Your speed while in freecam.",
        "default": 1
      },
      {
        "type": "double",
        "name": "speed-scroll-sensitivity",
        "description": "Allows you to change speed value using scroll wheel. 0 to disable.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "stay-sneaking",
        "description": "If you are sneaking when you enter freecam, whether your player should remain sneaking.",
        "default": true
      },
      {
        "type": "bool",
        "name": "toggle-on-damage",
        "description": "Disables freecam when you take damage.",
        "default": false
      },
      {
        "type": "bool",
        "name": "toggle-on-death",
        "description": "Disables freecam when you die.",
        "default": false
      },
      {
        "type": "bool",
        "name": "toggle-on-log",
        "description": "Disables freecam when you disconnect from a server.",
        "default": true
      },
      {
        "type": "bool",
        "name": "reload-chunks",
        "description": "Disables cave culling.",
        "default": true
      },
      {
        "type": "bool",
        "name": "show-hands",
        "description": "Whether or not to render your hands in freecam.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates to the block or entity you are looking at.",
        "default": false
      },
      {
        "type": "bool",
        "name": "static",
        "description": "Disables settings that move the view.",
        "default": true
      },
      {
        "type": "bool",
        "name": "click-to-path",
        "description": "Sets a pathfinding goal to any block/entity you click at.",
        "default": false
      },
      {
        "type": "bool",
        "name": "double-click",
        "description": "Require two clicks to start pathing.",
        "default": false
      }
    ]
  },
  {
    "className": "Fullbright",
    "category": "Render",
    "name": "fullbright",
    "title": "Fullbright",
    "description": "Lights up your world!",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "minimum-light-level",
        "description": "Minimum light level when using Luminance mode.",
        "default": 8
      }
    ]
  },
  {
    "className": "HandView",
    "category": "Render",
    "name": "hand-view",
    "title": "Hand View",
    "description": "Alters the way items are rendered in your hands.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "server-rotations",
        "description": "Makes your hands follow your serverside rotations.",
        "default": false
      },
      {
        "type": "bool",
        "name": "old-animations",
        "description": "Changes hit animations to those like 1.8",
        "default": false
      },
      {
        "type": "bool",
        "name": "skip-swapping-animation",
        "description": "Whether or not to skip the item swapping animation",
        "default": false
      },
      {
        "type": "bool",
        "name": "disable-eating-animation",
        "description": "Disables the eating animation. Potentially desirable if it goes offscreen.",
        "default": false
      },
      {
        "type": "bool",
        "name": "sword-slash",
        "description": "Replaces the sword swing animation with the offhand idle animation.",
        "default": false
      },
      {
        "type": "double",
        "name": "swing-speed",
        "description": "The swing speed of your hands.",
        "default": 6
      },
      {
        "type": "double",
        "name": "main-hand-progress",
        "description": "The swing progress of your main hand.",
        "default": 0
      },
      {
        "type": "double",
        "name": "off-hand-progress",
        "description": "The swing progress of your off hand.",
        "default": 0
      },
      {
        "type": "vector3d",
        "name": "scale",
        "description": "The scale of your main hand.",
        "default": "1, 1, 1"
      },
      {
        "type": "vector3d",
        "name": "position",
        "description": "The position of your main hand.",
        "default": "0, 0, 0"
      },
      {
        "type": "vector3d",
        "name": "rotation",
        "description": "The rotation of your main hand.",
        "default": "0, 0, 0"
      },
      {
        "type": "vector3d",
        "name": "scale",
        "description": "The scale of your off hand.",
        "default": "1, 1, 1"
      },
      {
        "type": "vector3d",
        "name": "position",
        "description": "The position of your off hand.",
        "default": "0, 0, 0"
      },
      {
        "type": "vector3d",
        "name": "rotation",
        "description": "The rotation of your off hand.",
        "default": "0, 0, 0"
      },
      {
        "type": "vector3d",
        "name": "scale",
        "description": "",
        "default": "1, 1, 1"
      },
      {
        "type": "vector3d",
        "name": "position",
        "description": "",
        "default": "0, 0, 0"
      },
      {
        "type": "vector3d",
        "name": "rotation",
        "description": "",
        "default": "0, 0, 0"
      }
    ]
  },
  {
    "className": "HoleESP",
    "category": "Render",
    "name": "hole-esp",
    "title": "Hole Esp",
    "description": "Displays holes that you will take less damage in.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "horizontal-radius",
        "description": "Horizontal radius in which to search for holes.",
        "default": 10
      },
      {
        "type": "int",
        "name": "vertical-radius",
        "description": "Vertical radius in which to search for holes.",
        "default": 5
      },
      {
        "type": "int",
        "name": "min-height",
        "description": "Minimum hole height required to be rendered.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "doubles",
        "description": "Highlights double holes that can be stood across.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ignore-own",
        "description": "Ignores rendering the hole you are currently standing in.",
        "default": false
      },
      {
        "type": "bool",
        "name": "webs",
        "description": "Whether to show holes that have webs inside of them.",
        "default": false
      },
      {
        "type": "double",
        "name": "height",
        "description": "The height of rendering.",
        "default": 0.2
      },
      {
        "type": "bool",
        "name": "top-quad",
        "description": "Whether to render a quad at the top of the hole.",
        "default": true
      },
      {
        "type": "bool",
        "name": "bottom-quad",
        "description": "Whether to render a quad at the bottom of the hole.",
        "default": false
      },
      {
        "type": "color",
        "name": "bedrock-top",
        "description": "The top color for holes that are completely bedrock.",
        "default": null
      },
      {
        "type": "color",
        "name": "bedrock-bottom",
        "description": "The bottom color for holes that are completely bedrock.",
        "default": null
      },
      {
        "type": "color",
        "name": "obsidian-top",
        "description": "The top color for holes that are completely obsidian.",
        "default": null
      },
      {
        "type": "color",
        "name": "obsidian-bottom",
        "description": "The bottom color for holes that are completely obsidian.",
        "default": null
      },
      {
        "type": "color",
        "name": "mixed-top",
        "description": "The top color for holes that have mixed bedrock and obsidian.",
        "default": null
      },
      {
        "type": "color",
        "name": "mixed-bottom",
        "description": "The bottom color for holes that have mixed bedrock and obsidian.",
        "default": null
      }
    ]
  },
  {
    "className": "ItemHighlight",
    "category": "Render",
    "name": "item-highlight",
    "title": "Item Highlight",
    "description": "Highlights selected items when in guis",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "items",
        "description": "Items to highlight.",
        "default": []
      },
      {
        "type": "color",
        "name": "color",
        "description": "The color to highlight the items with.",
        "default": null
      }
    ]
  },
  {
    "className": "ItemPhysics",
    "category": "Render",
    "name": "item-physics",
    "title": "Item Physics",
    "description": "Applies physics to items on the ground.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "random-rotation",
        "description": "Adds a random rotation to every item.",
        "default": true
      }
    ]
  },
  {
    "className": "LightOverlay",
    "category": "Render",
    "name": "light-overlay",
    "title": "Light Overlay",
    "description": "Shows blocks where mobs can spawn.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "horizontal-range",
        "description": "Horizontal range in blocks.",
        "default": 8
      },
      {
        "type": "int",
        "name": "vertical-range",
        "description": "Vertical range in blocks.",
        "default": 4
      },
      {
        "type": "bool",
        "name": "see-through-blocks",
        "description": "Allows you to see the lines through blocks.",
        "default": false
      },
      {
        "type": "int",
        "name": "light-level",
        "description": "Which light levels to render. Old spawning light: 7.",
        "default": 0
      },
      {
        "type": "color",
        "name": "color",
        "description": "Color of places where mobs can currently spawn.",
        "default": null
      },
      {
        "type": "color",
        "name": "potential-color",
        "description": "Color of places where mobs can potentially spawn (eg at night).",
        "default": null
      }
    ]
  },
  {
    "className": "LogoutSpots",
    "category": "Render",
    "name": "logout-spots",
    "title": "Logout Spots",
    "description": "Displays a box where another player has logged out at.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "scale",
        "description": "The scale.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "full-height",
        "description": "Displays the height as the player's full height.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color.",
        "default": null
      },
      {
        "type": "color",
        "name": "name-color",
        "description": "The name color.",
        "default": null
      },
      {
        "type": "color",
        "name": "name-background-color",
        "description": "The name background color.",
        "default": null
      }
    ]
  },
  {
    "className": "Marker",
    "category": "Render",
    "name": "marker",
    "title": "Marker",
    "description": "Renders shapes. Useful for large scale projects",
    "aliases": [],
    "settings": []
  },
  {
    "className": "Nametags",
    "category": "Render",
    "name": "nametags",
    "title": "Nametags",
    "description": "Displays customizable nametags above players, items and other entities.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Select entities to draw nametags on.",
        "default": []
      },
      {
        "type": "double",
        "name": "scale",
        "description": "The scale of the nametag.",
        "default": 1.1
      },
      {
        "type": "bool",
        "name": "ignore-self",
        "description": "Ignore yourself when in third person or freecam.",
        "default": true
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Ignore rendering nametags for friends.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-bots",
        "description": "Only render non-bot nametags.",
        "default": true
      },
      {
        "type": "bool",
        "name": "culling",
        "description": "Only render a certain number of nametags at a certain distance.",
        "default": false
      },
      {
        "type": "double",
        "name": "culling-range",
        "description": "Only render nametags within this distance of your player.",
        "default": 20
      },
      {
        "type": "int",
        "name": "culling-count",
        "description": "Only render this many nametags.",
        "default": 50
      },
      {
        "type": "bool",
        "name": "health",
        "description": "Shows the player's health.",
        "default": true
      },
      {
        "type": "bool",
        "name": "use-display-name",
        "description": "Uses the players server display name instead of their account name.",
        "default": false
      },
      {
        "type": "bool",
        "name": "gamemode",
        "description": "Shows the player's GameMode.",
        "default": false
      },
      {
        "type": "bool",
        "name": "distance",
        "description": "Shows the distance between you and the player.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ping",
        "description": "Shows the player's ping.",
        "default": true
      },
      {
        "type": "bool",
        "name": "items",
        "description": "Displays armor and hand items above the name tags.",
        "default": true
      },
      {
        "type": "double",
        "name": "item-spacing",
        "description": "The spacing between items.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "ignore-empty-slots",
        "description": "Doesn't add spacing where an empty item stack would be.",
        "default": true
      },
      {
        "type": "bool",
        "name": "display-enchants",
        "description": "Displays item enchantments on the items.",
        "default": false
      },
      {
        "type": "enchantmentList",
        "name": "shown-enchantments",
        "description": "The enchantments that are shown on nametags.",
        "default": []
      },
      {
        "type": "int",
        "name": "enchant-name-length",
        "description": "The length enchantment names are trimmed to.",
        "default": 3
      },
      {
        "type": "double",
        "name": "enchant-text-scale",
        "description": "The scale of the enchantment text.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "show-count",
        "description": "Displays the number of items in the stack.",
        "default": true
      },
      {
        "type": "color",
        "name": "background-color",
        "description": "The color of the nametag background.",
        "default": null
      },
      {
        "type": "color",
        "name": "name-color",
        "description": "The color of the nametag names.",
        "default": null
      },
      {
        "type": "color",
        "name": "ping-color",
        "description": "The color of the nametag ping.",
        "default": null
      },
      {
        "type": "color",
        "name": "gamemode-color",
        "description": "The color of the nametag gamemode.",
        "default": null
      },
      {
        "type": "color",
        "name": "distance-color",
        "description": "The color of the nametag distance.",
        "default": null
      }
    ]
  },
  {
    "className": "NoRender",
    "category": "Render",
    "name": "no-render",
    "title": "No Render",
    "description": "Disables certain animations or overlays from rendering.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "portal-overlay",
        "description": "Disables rendering of the nether portal overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "spyglass-overlay",
        "description": "Disables rendering of the spyglass overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "nausea",
        "description": "Disables rendering of the nausea overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pumpkin-overlay",
        "description": "Disables rendering of the pumpkin head overlay",
        "default": false
      },
      {
        "type": "bool",
        "name": "powdered-snow-overlay",
        "description": "Disables rendering of the powdered snow overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "fire-overlay",
        "description": "Disables rendering of the fire overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "liquid-overlay",
        "description": "Disables rendering of the liquid overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "in-wall-overlay",
        "description": "Disables rendering of the overlay when inside blocks.",
        "default": false
      },
      {
        "type": "bool",
        "name": "vignette",
        "description": "Disables rendering of the vignette overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "gui-background",
        "description": "Disables rendering of the GUI background overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "totem-animation",
        "description": "Disables rendering of the totem animation when you pop a totem.",
        "default": false
      },
      {
        "type": "bool",
        "name": "eating-particles",
        "description": "Disables rendering of eating particles.",
        "default": false
      },
      {
        "type": "bool",
        "name": "enchantment-glint",
        "description": "Disables rending of the enchantment glint.",
        "default": false
      },
      {
        "type": "bool",
        "name": "boss-bar",
        "description": "Disable rendering of boss bars.",
        "default": false
      },
      {
        "type": "bool",
        "name": "scoreboard",
        "description": "Disable rendering of the scoreboard.",
        "default": false
      },
      {
        "type": "bool",
        "name": "crosshair",
        "description": "Disables rendering of the crosshair.",
        "default": false
      },
      {
        "type": "bool",
        "name": "title",
        "description": "Disables rendering of the title.",
        "default": false
      },
      {
        "type": "bool",
        "name": "held-item-name",
        "description": "Disables rendering of the held item name.",
        "default": false
      },
      {
        "type": "bool",
        "name": "obfuscation",
        "description": "Disables obfuscation styling of characters.",
        "default": false
      },
      {
        "type": "bool",
        "name": "potion-icons",
        "description": "Disables rendering of status effect icons.",
        "default": false
      },
      {
        "type": "bool",
        "name": "message-signature-indicator",
        "description": "Disables chat message signature indicator on the left of the message.",
        "default": false
      },
      {
        "type": "bool",
        "name": "weather",
        "description": "Disables rendering of weather.",
        "default": false
      },
      {
        "type": "bool",
        "name": "world-border",
        "description": "Disables rendering of the world border.",
        "default": false
      },
      {
        "type": "bool",
        "name": "blindness",
        "description": "Disables rendering of blindness.",
        "default": false
      },
      {
        "type": "bool",
        "name": "darkness",
        "description": "Disables rendering of darkness.",
        "default": false
      },
      {
        "type": "bool",
        "name": "fog",
        "description": "Disables rendering of fog.",
        "default": false
      },
      {
        "type": "bool",
        "name": "enchantment-table-book",
        "description": "Disables rendering of books above enchanting tables.",
        "default": false
      },
      {
        "type": "bool",
        "name": "sign-text",
        "description": "Disables rendering of text on signs.",
        "default": false
      },
      {
        "type": "bool",
        "name": "block-break-overlay",
        "description": "Disables rendering of block-break overlay.",
        "default": false
      },
      {
        "type": "bool",
        "name": "beacon-beams",
        "description": "Disables rendering of beacon beams.",
        "default": false
      },
      {
        "type": "bool",
        "name": "falling-blocks",
        "description": "Disables rendering of falling blocks.",
        "default": false
      },
      {
        "type": "bool",
        "name": "cave-culling",
        "description": "Disables Minecraft's cave culling algorithm.",
        "default": false
      },
      {
        "type": "bool",
        "name": "map-markers",
        "description": "Disables markers on maps.",
        "default": false
      },
      {
        "type": "bool",
        "name": "map-contents",
        "description": "Disable rendering of maps.",
        "default": false
      },
      {
        "type": "bool",
        "name": "firework-explosions",
        "description": "Disables rendering of firework explosions.",
        "default": false
      },
      {
        "type": "particleTypeList",
        "name": "particles",
        "description": "Particles to not render.",
        "default": []
      },
      {
        "type": "bool",
        "name": "barrier-invisibility",
        "description": "Disables barriers being invisible when not holding one.",
        "default": false
      },
      {
        "type": "bool",
        "name": "texture-rotations",
        "description": "Changes texture rotations and model offsets to use a constant value instead of the block position.",
        "default": false
      },
      {
        "type": "blockList",
        "name": "block-entities",
        "description": "Block entities (chest, shulker block, etc.) to not render.",
        "default": []
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Disables rendering of selected entities.",
        "default": []
      },
      {
        "type": "bool",
        "name": "drop-spawn-packets",
        "description": "WARNING! Drops all spawn packets of entities selected in the above list.",
        "default": false
      },
      {
        "type": "bool",
        "name": "armor",
        "description": "Disables rendering of armor on entities.",
        "default": false
      },
      {
        "type": "bool",
        "name": "invisibility",
        "description": "Shows invisible entities.",
        "default": false
      },
      {
        "type": "bool",
        "name": "glowing",
        "description": "Disables rendering of the glowing effect",
        "default": false
      },
      {
        "type": "bool",
        "name": "spawner-entities",
        "description": "Disables rendering of spinning mobs inside of mob spawners",
        "default": false
      },
      {
        "type": "bool",
        "name": "dead-entities",
        "description": "Disables rendering of dead entities",
        "default": false
      },
      {
        "type": "bool",
        "name": "nametags",
        "description": "Disables rendering of entity nametags",
        "default": false
      }
    ]
  },
  {
    "className": "PopChams",
    "category": "Render",
    "name": "pop-chams",
    "title": "Pop Chams",
    "description": "Renders a ghost where players pop totem.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "only-one",
        "description": "Only allow one ghost per player.",
        "default": false
      },
      {
        "type": "double",
        "name": "render-time",
        "description": "How long the ghost is rendered in seconds.",
        "default": 1
      },
      {
        "type": "double",
        "name": "y-modifier",
        "description": "How much should the Y position of the ghost change per second.",
        "default": 0.75
      },
      {
        "type": "double",
        "name": "scale-modifier",
        "description": "How much should the scale of the ghost change per second.",
        "default": -0.25
      },
      {
        "type": "bool",
        "name": "fade-out",
        "description": "Fades out the color.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color.",
        "default": null
      }
    ]
  },
  {
    "className": "StorageESP",
    "category": "Render",
    "name": "storage-esp",
    "title": "Storage Esp",
    "description": "Renders all specified storage blocks.",
    "aliases": [],
    "settings": [
      {
        "type": "storageBlockList",
        "name": "storage-blocks",
        "description": "Select the storage blocks to display.",
        "default": []
      },
      {
        "type": "bool",
        "name": "tracers",
        "description": "Draws tracers to storage blocks.",
        "default": false
      },
      {
        "type": "int",
        "name": "fill-opacity",
        "description": "The opacity of the shape fill.",
        "default": 50
      },
      {
        "type": "int",
        "name": "width",
        "description": "The width of the shader outline.",
        "default": 1
      },
      {
        "type": "double",
        "name": "glow-multiplier",
        "description": "Multiplier for glow effect",
        "default": 3.5
      },
      {
        "type": "color",
        "name": "chest",
        "description": "The color of chests.",
        "default": null
      },
      {
        "type": "color",
        "name": "trapped-chest",
        "description": "The color of trapped chests.",
        "default": null
      },
      {
        "type": "color",
        "name": "barrel",
        "description": "The color of barrels.",
        "default": null
      },
      {
        "type": "color",
        "name": "shulker",
        "description": "The color of Shulker Boxes.",
        "default": null
      },
      {
        "type": "color",
        "name": "ender-chest",
        "description": "The color of Ender Chests.",
        "default": null
      },
      {
        "type": "color",
        "name": "other",
        "description": "The color of furnaces, dispensers, droppers and hoppers.",
        "default": null
      },
      {
        "type": "double",
        "name": "fade-distance",
        "description": "The distance at which the color will fade.",
        "default": 6
      },
      {
        "type": "bool",
        "name": "hide-opened",
        "description": "Hides opened containers.",
        "default": false
      },
      {
        "type": "color",
        "name": "opened-color",
        "description": "Optional setting to change colors of opened chests, as opposed to not rendering. Disabled at zero opacity.",
        "default": null
      }
    ]
  },
  {
    "className": "TimeChanger",
    "category": "Render",
    "name": "time-changer",
    "title": "Time Changer",
    "description": "Makes you able to set a custom time.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "time",
        "description": "The specified time to be set.",
        "default": 0
      }
    ]
  },
  {
    "className": "Tracers",
    "category": "Render",
    "name": "tracers",
    "title": "Tracers",
    "description": "Displays tracer lines to specified entities.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Select specific entities.",
        "default": []
      },
      {
        "type": "bool",
        "name": "ignore-self",
        "description": "Doesn't draw tracers to yourself when in third person or freecam.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-friends",
        "description": "Doesn't draw tracers to friends.",
        "default": false
      },
      {
        "type": "bool",
        "name": "show-invisible",
        "description": "Shows invisible entities.",
        "default": true
      },
      {
        "type": "bool",
        "name": "stem",
        "description": "Draw a line through the center of the tracer target.",
        "default": true
      },
      {
        "type": "int",
        "name": "max-distance",
        "description": "Maximum distance for tracers to show.",
        "default": 256
      },
      {
        "type": "int",
        "name": "distance-offscreen",
        "description": "Offscreen's distance from center.",
        "default": 200
      },
      {
        "type": "int",
        "name": "size-offscreen",
        "description": "Offscreen's size.",
        "default": 10
      },
      {
        "type": "bool",
        "name": "blink-offscreen",
        "description": "Make offscreen Blink.",
        "default": true
      },
      {
        "type": "double",
        "name": "blink-offscreen-speed",
        "description": "Offscreen's blink speed.",
        "default": 4
      },
      {
        "type": "bool",
        "name": "distance-colors",
        "description": "Changes the color of tracers depending on distance.",
        "default": false
      },
      {
        "type": "bool",
        "name": "show-friend-colors",
        "description": "Whether or not to override the distance color of friends with the friend color.",
        "default": true
      },
      {
        "type": "color",
        "name": "players-colors",
        "description": "The player's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "animals-color",
        "description": "The animal's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "water-animals-color",
        "description": "The water animal's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "monsters-color",
        "description": "The monster's color.",
        "default": null
      },
      {
        "type": "color",
        "name": "ambient-color",
        "description": "The ambient color.",
        "default": null
      },
      {
        "type": "color",
        "name": "misc-color",
        "description": "The misc color.",
        "default": null
      }
    ]
  },
  {
    "className": "Trail",
    "category": "Render",
    "name": "trail",
    "title": "Trail",
    "description": "Renders a customizable trail behind your player.",
    "aliases": [],
    "settings": [
      {
        "type": "particleTypeList",
        "name": "particles",
        "description": "Particles to draw.",
        "default": []
      },
      {
        "type": "bool",
        "name": "pause-when-stationary",
        "description": "Whether or not to add particles when you are not moving.",
        "default": true
      }
    ]
  },
  {
    "className": "Trajectories",
    "category": "Render",
    "name": "trajectories",
    "title": "Trajectories",
    "description": "Predicts the trajectory of throwable items.",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "items",
        "description": "Items to display trajectories for.",
        "default": []
      },
      {
        "type": "bool",
        "name": "other-players",
        "description": "Calculates trajectories for other players.",
        "default": true
      },
      {
        "type": "bool",
        "name": "fired-projectiles",
        "description": "Calculates trajectories for already fired projectiles.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-wither-skulls",
        "description": "Whether to ignore fired wither skulls.",
        "default": false
      },
      {
        "type": "bool",
        "name": "accurate",
        "description": "Whether or not to calculate more accurate.",
        "default": false
      },
      {
        "type": "int",
        "name": "simulation-steps",
        "description": "How many steps to simulate projectiles. Zero for no limit",
        "default": 500
      },
      {
        "type": "int",
        "name": "ignore-rendering-first-ticks",
        "description": "Ignores rendering the first given ticks, to make the rest of the path more visible.",
        "default": 3
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color.",
        "default": null
      },
      {
        "type": "bool",
        "name": "render-position-boxes",
        "description": "Renders the actual position the projectile will be at each tick along it's trajectory.",
        "default": false
      },
      {
        "type": "double",
        "name": "position-box-size",
        "description": "The size of the box drawn at the simulated positions.",
        "default": 0.02
      },
      {
        "type": "color",
        "name": "position-side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "position-line-color",
        "description": "The line color.",
        "default": null
      }
    ]
  },
  {
    "className": "TunnelESP",
    "category": "Render",
    "name": "tunnel-esp",
    "title": "Tunnel Esp",
    "description": "Highlights tunnels.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "height",
        "description": "Height of the rendered box.",
        "default": 0.1
      },
      {
        "type": "bool",
        "name": "connected",
        "description": "If neighbouring holes should be connected.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color.",
        "default": null
      }
    ]
  },
  {
    "className": "VoidESP",
    "category": "Render",
    "name": "void-esp",
    "title": "Void Esp",
    "description": "Renders holes in bedrock layers that lead to the void.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "air-only",
        "description": "Checks bedrock only for air blocks.",
        "default": false
      },
      {
        "type": "int",
        "name": "horizontal-radius",
        "description": "Horizontal radius in which to search for holes.",
        "default": 64
      },
      {
        "type": "int",
        "name": "hole-height",
        "description": "The minimum hole height to be rendered.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "nether-roof",
        "description": "Check for holes in nether roof.",
        "default": true
      },
      {
        "type": "color",
        "name": "fill-color",
        "description": "The color that fills holes in the void.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color to draw lines of holes to the void.",
        "default": null
      }
    ]
  },
  {
    "className": "WallHack",
    "category": "Render",
    "name": "wall-hack",
    "title": "Wall Hack",
    "description": "Makes blocks translucent.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "opacity",
        "description": "The opacity for rendered blocks.",
        "default": 0
      },
      {
        "type": "blockList",
        "name": "blocks",
        "description": "What blocks should be targeted for Wall Hack.",
        "default": []
      },
      {
        "type": "bool",
        "name": "occlude-chunks",
        "description": "Whether caves should occlude underground (may look wonky when on).",
        "default": false
      }
    ]
  },
  {
    "className": "WaypointsModule",
    "category": "Render",
    "name": "waypoints",
    "title": "Waypoints",
    "description": "Allows you to create waypoints.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "text-render-distance",
        "description": "Maximum distance from the center of the screen at which text will be rendered.",
        "default": 100
      },
      {
        "type": "int",
        "name": "waypoint-fade-distance",
        "description": "The distance to a waypoint at which it begins to start fading.",
        "default": 20
      },
      {
        "type": "int",
        "name": "max-death-positions",
        "description": "The amount of death positions to save, 0 to disable",
        "default": 0
      },
      {
        "type": "bool",
        "name": "chat",
        "description": "Send a chat message with your position once you die",
        "default": false
      }
    ]
  },
  {
    "className": "WeatherChanger",
    "category": "Render",
    "name": "weather-changer",
    "title": "Weather Changer",
    "description": "Allows you to override the world's current weather.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "rain-level",
        "description": "The specified rain level to be set.",
        "default": 0
      },
      {
        "type": "double",
        "name": "thunder-level",
        "description": "The specified thunder level to be set.",
        "default": 0
      }
    ]
  },
  {
    "className": "Xray",
    "category": "Render",
    "name": "xray",
    "title": "Xray",
    "description": "Only renders specified blocks. Good for mining.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "whitelist",
        "description": "Which blocks to show x-rayed.",
        "default": []
      },
      {
        "type": "int",
        "name": "opacity",
        "description": "The opacity for all other blocks.",
        "default": 25
      },
      {
        "type": "bool",
        "name": "exposed-only",
        "description": "Show only exposed ores.",
        "default": false
      }
    ]
  },
  {
    "className": "Zoom",
    "category": "Render",
    "name": "zoom",
    "title": "Zoom",
    "description": "Zooms your view.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "zoom",
        "description": "How much to zoom.",
        "default": 6
      },
      {
        "type": "double",
        "name": "scroll-sensitivity",
        "description": "Allows you to change zoom value using scroll wheel. 0 to disable.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "smooth",
        "description": "Smooth transition.",
        "default": true
      },
      {
        "type": "bool",
        "name": "cinematic",
        "description": "Enables cinematic camera.",
        "default": false
      },
      {
        "type": "bool",
        "name": "hide-HUD",
        "description": "Whether or not to hide the Minecraft HUD.",
        "default": false
      },
      {
        "type": "bool",
        "name": "show-hands",
        "description": "Whether or not to render your hands.",
        "default": false
      }
    ]
  },
  {
    "className": "Ambience",
    "category": "World",
    "name": "ambience",
    "title": "Ambience",
    "description": "Change the color of various pieces of the environment.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "end-sky",
        "description": "Makes the sky like the end.",
        "default": false
      },
      {
        "type": "bool",
        "name": "custom-sky-color",
        "description": "Whether the sky color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "overworld-sky-color",
        "description": "The color of the overworld sky.",
        "default": null
      },
      {
        "type": "color",
        "name": "nether-sky-color",
        "description": "The color of the nether sky.",
        "default": null
      },
      {
        "type": "color",
        "name": "end-sky-color",
        "description": "The color of the end sky.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-cloud-color",
        "description": "Whether the clouds color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "cloud-color",
        "description": "The color of the clouds.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-lightning-color",
        "description": "Whether the lightning color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "lightning-color",
        "description": "The color of the lightning.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-grass-color",
        "description": "Whether the grass color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "grass-color",
        "description": "The color of the grass.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-foliage-color",
        "description": "Whether the foliage color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "foliage-color",
        "description": "The color of the foliage.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-water-color",
        "description": "Whether the water color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "water-color",
        "description": "The color of the water.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-lava-color",
        "description": "Whether the lava color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "lava-color",
        "description": "The color of the lava.",
        "default": null
      },
      {
        "type": "bool",
        "name": "custom-fog-color",
        "description": "Whether the fog color should be changed.",
        "default": false
      },
      {
        "type": "color",
        "name": "fog-color",
        "description": "The color of the fog.",
        "default": null
      }
    ]
  },
  {
    "className": "AutoBreed",
    "category": "World",
    "name": "auto-breed",
    "title": "Auto Breed",
    "description": "Automatically breeds specified animals.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Entities to breed.",
        "default": []
      },
      {
        "type": "double",
        "name": "range",
        "description": "How far away the animals can be to be bred.",
        "default": 4.5
      },
      {
        "type": "bool",
        "name": "continuous-breeding",
        "description": "Whether to feed the same animal again after a certain time period.",
        "default": false
      },
      {
        "type": "int",
        "name": "breeding-interval",
        "description": "Determines how often the same animal is fed in ticks.",
        "default": 6600
      }
    ]
  },
  {
    "className": "AutoBrewer",
    "category": "World",
    "name": "auto-brewer",
    "title": "Auto Brewer",
    "description": "Automatically brews the specified potion.",
    "aliases": [],
    "settings": [
      {
        "type": "potion",
        "name": "potion",
        "description": "The type of potion to brew.",
        "default": null
      }
    ]
  },
  {
    "className": "AutoMount",
    "category": "World",
    "name": "auto-mount",
    "title": "Auto Mount",
    "description": "Automatically mounts entities.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "check-saddle",
        "description": "Checks if the entity contains a saddle before mounting.",
        "default": false
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Faces the entity you mount.",
        "default": true
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Rideable entities.",
        "default": []
      }
    ]
  },
  {
    "className": "AutoNametag",
    "category": "World",
    "name": "auto-nametag",
    "title": "Auto Nametag",
    "description": "Automatically uses nametags on entities without a nametag. WILL nametag ALL entities in the specified distance.",
    "aliases": [],
    "settings": [
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Which entities to nametag.",
        "default": []
      },
      {
        "type": "double",
        "name": "range",
        "description": "The maximum range an entity can be to be nametagged.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "renametag",
        "description": "Allows already nametagged entities to be renamed.",
        "default": true
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically faces towards the mob being nametagged.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoShearer",
    "category": "World",
    "name": "auto-shearer",
    "title": "Auto Shearer",
    "description": "Automatically shears sheep.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "distance",
        "description": "The maximum distance the sheep have to be to be sheared.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "anti-break",
        "description": "Prevents shears from being broken.",
        "default": false
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically faces towards the animal being sheared.",
        "default": true
      }
    ]
  },
  {
    "className": "AutoSign",
    "category": "World",
    "name": "auto-sign",
    "title": "Auto Sign",
    "description": "Automatically writes signs. The first sign's text will be used.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "delay",
        "description": "The tick delay between sign update packets.",
        "default": 10
      }
    ]
  },
  {
    "className": "AutoSmelter",
    "category": "World",
    "name": "auto-smelter",
    "title": "Auto Smelter",
    "description": "Automatically smelts items from your inventory",
    "aliases": [],
    "settings": [
      {
        "type": "itemList",
        "name": "fuel-items",
        "description": "Items to use as fuel",
        "default": []
      },
      {
        "type": "int",
        "name": "fuel-items-per-refill",
        "description": "How many fuel items to put into the furnace each time it refills",
        "default": 64
      },
      {
        "type": "itemList",
        "name": "smeltable-items",
        "description": "Items to smelt",
        "default": []
      },
      {
        "type": "bool",
        "name": "disable-when-out-of-items",
        "description": "Disable the module when you run out of items",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-close",
        "description": "",
        "default": false
      }
    ]
  },
  {
    "className": "BuildHeight",
    "category": "World",
    "name": "build-height",
    "title": "Build Height",
    "description": "Allows you to interact with objects at the build limit.",
    "aliases": [],
    "settings": []
  },
  {
    "className": "Collisions",
    "category": "World",
    "name": "collisions",
    "title": "Collisions",
    "description": "Adds collision boxes to certain blocks/areas.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "What blocks should be added collision box.",
        "default": []
      },
      {
        "type": "bool",
        "name": "magma",
        "description": "Prevents you from walking over magma blocks.",
        "default": false
      },
      {
        "type": "bool",
        "name": "unloaded-chunks",
        "description": "Stops you from going into unloaded chunks.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-border",
        "description": "Removes world border collision.",
        "default": false
      }
    ]
  },
  {
    "className": "EChestFarmer",
    "category": "World",
    "name": "echest-farmer",
    "title": "Echest Farmer",
    "description": "Places and breaks EChests to farm obsidian.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "self-toggle",
        "description": "Disables when you reach the desired amount of obsidian.",
        "default": false
      },
      {
        "type": "bool",
        "name": "ignore-existing",
        "description": "Ignores existing obsidian in your inventory and mines the total target amount.",
        "default": true
      },
      {
        "type": "int",
        "name": "amount",
        "description": "The amount of obsidian to farm.",
        "default": 64
      },
      {
        "type": "bool",
        "name": "swing-hand",
        "description": "Swing hand client-side.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Renders a block overlay where the obsidian will be placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The color of the sides of the blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color of the lines of the blocks being rendered.",
        "default": null
      }
    ]
  },
  {
    "className": "EndermanLook",
    "category": "World",
    "name": "enderman-look",
    "title": "Enderman Look",
    "description": "Either looks at all Endermen or prevents you from looking at Endermen.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "stun-hostiles",
        "description": "Automatically stares at hostile endermen to stun them in place.",
        "default": true
      }
    ]
  },
  {
    "className": "Excavator",
    "category": "World",
    "name": "excavator",
    "title": "Excavator",
    "description": "Excavate a selection area.",
    "aliases": [],
    "settings": [
      {
        "type": "keybind",
        "name": "selection-bind",
        "description": "Bind to draw selection.",
        "default": "none"
      },
      {
        "type": "bool",
        "name": "log-selection",
        "description": "Logs the selection coordinates to the chat.",
        "default": true
      },
      {
        "type": "bool",
        "name": "keep-active",
        "description": "Keep the module active after finishing the excavation.",
        "default": false
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color.",
        "default": null
      }
    ]
  },
  {
    "className": "Flamethrower",
    "category": "World",
    "name": "flamethrower",
    "title": "Flamethrower",
    "description": "Ignites every alive piece of food.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "distance",
        "description": "The maximum distance the animal has to be to be roasted.",
        "default": 5
      },
      {
        "type": "bool",
        "name": "anti-break",
        "description": "Prevents flint and steel from being broken.",
        "default": false
      },
      {
        "type": "bool",
        "name": "put-out-fire",
        "description": "Tries to put out the fire when animal is low health, so the items don't burn.",
        "default": true
      },
      {
        "type": "bool",
        "name": "target-babies",
        "description": "If checked babies will also be killed.",
        "default": false
      },
      {
        "type": "int",
        "name": "tick-interval",
        "description": "",
        "default": 5
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically faces towards the animal roasted.",
        "default": true
      },
      {
        "type": "entityTypeList",
        "name": "entities",
        "description": "Entities to cook.",
        "default": []
      }
    ]
  },
  {
    "className": "HighwayBuilder",
    "category": "World",
    "name": "highway-builder",
    "title": "Highway Builder",
    "description": "Automatically builds highways.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "width",
        "description": "Width of the highway.",
        "default": 4
      },
      {
        "type": "int",
        "name": "height",
        "description": "Height of the highway.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "railings",
        "description": "Builds railings next to the highway.",
        "default": true
      },
      {
        "type": "bool",
        "name": "corner-support-block",
        "description": "Places a support block underneath the railings, to prevent air placing.",
        "default": true
      },
      {
        "type": "bool",
        "name": "mine-above-railings",
        "description": "Mines blocks above railings.",
        "default": true
      },
      {
        "type": "bool",
        "name": "disconnect-on-toggle",
        "description": "Automatically disconnects when the module is turned off, for example for not having enough blocks.",
        "default": false
      },
      {
        "type": "bool",
        "name": "pause-on-lag",
        "description": "Pauses the current process while the server stops responding.",
        "default": true
      },
      {
        "type": "bool",
        "name": "destroy-crystal-traps",
        "description": "Use a bow to defuse crystal traps safely from a distance. An infinity bow is recommended.",
        "default": true
      },
      {
        "type": "bool",
        "name": "double-mine",
        "description": "Whether to double mine blocks when applicable (normal mine and packet mine simultaneously).",
        "default": true
      },
      {
        "type": "bool",
        "name": "fast-break",
        "description": "Whether to finish breaking blocks faster than normal while double mining.",
        "default": true
      },
      {
        "type": "bool",
        "name": "dont-break-tools",
        "description": "Don't break tools.",
        "default": false
      },
      {
        "type": "int",
        "name": "durability-percentage",
        "description": "The durability percentage at which to stop using a tool.",
        "default": 2
      },
      {
        "type": "int",
        "name": "save-pickaxes",
        "description": "How many pickaxes to ensure are saved. Hitting this number in your inventory will trigger a restock or the module toggling off.",
        "default": 1
      },
      {
        "type": "int",
        "name": "break-delay",
        "description": "The delay between breaking blocks.",
        "default": 0
      },
      {
        "type": "int",
        "name": "blocks-per-tick",
        "description": "The maximum amount of blocks that can be mined in a tick. Only applies to blocks instantly breakable.",
        "default": 1
      },
      {
        "type": "blockList",
        "name": "blocks-to-place",
        "description": "Blocks it is allowed to place.",
        "default": []
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "The maximum distance at which you can place blocks.",
        "default": 4.5
      },
      {
        "type": "int",
        "name": "place-delay",
        "description": "The delay between placing blocks.",
        "default": 0
      },
      {
        "type": "int",
        "name": "placements-per-tick",
        "description": "The maximum amount of blocks that can be placed in a tick.",
        "default": 1
      },
      {
        "type": "itemList",
        "name": "trash-items",
        "description": "Items that are considered trash and can be thrown out.",
        "default": []
      },
      {
        "type": "int",
        "name": "inventory-delay",
        "description": "Delay in ticks on inventory interactions.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "eject-useless-shulkers",
        "description": "Whether you should eject useless shulkers. Warning - will throw out any shulkers that don't contain blocks to place, pickaxes, or food. Be careful with your kits.",
        "default": true
      },
      {
        "type": "bool",
        "name": "search-ender-chest",
        "description": "Searches your ender chest to find items to use. Be careful with this one, especially if you let it search through shulkers.",
        "default": false
      },
      {
        "type": "bool",
        "name": "search-shulkers",
        "description": "Searches through shulkers to find items to use.",
        "default": true
      },
      {
        "type": "int",
        "name": "minimum-empty-slots",
        "description": "The minimum amount of empty slots you want left after mining obsidian.",
        "default": 3
      },
      {
        "type": "bool",
        "name": "mine-ender-chests",
        "description": "Mines ender chests for obsidian.",
        "default": true
      },
      {
        "type": "int",
        "name": "save-ender-chests",
        "description": "How many ender chests to ensure are saved. Hitting this number in your inventory will trigger a restock or the module toggling off.",
        "default": 2
      },
      {
        "type": "bool",
        "name": "instantly-rebreak-echests",
        "description": "Whether or not to use the instant rebreak exploit to break echests.",
        "default": false
      },
      {
        "type": "int",
        "name": "rebreak-delay",
        "description": "Delay between rebreak attempts.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "render-blocks-to-mine",
        "description": "Render blocks to be mined.",
        "default": true
      },
      {
        "type": "color",
        "name": "blocks-to-mine-side-color",
        "description": "Color of blocks to be mined.",
        "default": null
      },
      {
        "type": "color",
        "name": "blocks-to-mine-line-color",
        "description": "Color of blocks to be mined.",
        "default": null
      },
      {
        "type": "bool",
        "name": "render-blocks-to-place",
        "description": "Render blocks to be placed.",
        "default": true
      },
      {
        "type": "color",
        "name": "blocks-to-place-side-color",
        "description": "Color of blocks to be placed.",
        "default": null
      },
      {
        "type": "color",
        "name": "blocks-to-place-line-color",
        "description": "Color of blocks to be placed.",
        "default": null
      }
    ]
  },
  {
    "className": "InfinityMiner",
    "category": "World",
    "name": "infinity-miner",
    "title": "Infinity Miner",
    "description": "Allows you to essentially mine forever by mining repair blocks when the durability gets low. Needs a mending pickaxe.",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "target-blocks",
        "description": "The target blocks to mine.",
        "default": []
      },
      {
        "type": "itemList",
        "name": "target-items",
        "description": "The target items to collect.",
        "default": []
      },
      {
        "type": "blockList",
        "name": "repair-blocks",
        "description": "The repair blocks to mine.",
        "default": []
      },
      {
        "type": "double",
        "name": "repair-threshold",
        "description": "The durability percentage at which to start repairing.",
        "default": 20
      },
      {
        "type": "double",
        "name": "mine-threshold",
        "description": "The durability percentage at which to start mining.",
        "default": 70
      },
      {
        "type": "bool",
        "name": "walk-home",
        "description": "Will walk 'home' when your inventory is full.",
        "default": false
      },
      {
        "type": "bool",
        "name": "log-out",
        "description": "Logs out when your inventory is full. Will walk home FIRST if walk home is enabled.",
        "default": false
      }
    ]
  },
  {
    "className": "LiquidFiller",
    "category": "World",
    "name": "liquid-filler",
    "title": "Liquid Filler",
    "description": "Places blocks inside of liquid source blocks within range of you.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "place-range",
        "description": "The range at which blocks can be placed.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to place when behind blocks.",
        "default": 4.5
      },
      {
        "type": "int",
        "name": "delay",
        "description": "Delay between actions in ticks.",
        "default": 0
      },
      {
        "type": "int",
        "name": "max-blocks-per-tick",
        "description": "Maximum blocks to try to place per tick.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Automatically rotates towards the space targeted for filling.",
        "default": true
      },
      {
        "type": "blockList",
        "name": "whitelist",
        "description": "The allowed blocks that it will use to fill up the liquid.",
        "default": []
      },
      {
        "type": "blockList",
        "name": "blacklist",
        "description": "The denied blocks that it not will use to fill up the liquid.",
        "default": []
      }
    ]
  },
  {
    "className": "NoGhostBlocks",
    "category": "World",
    "name": "no-ghost-blocks",
    "title": "No Ghost Blocks",
    "description": "Attempts to prevent ghost blocks arising.",
    "aliases": [],
    "settings": [
      {
        "type": "bool",
        "name": "breaking",
        "description": "Whether to apply for block breaking actions.",
        "default": true
      },
      {
        "type": "bool",
        "name": "placing",
        "description": "Whether to apply for block placement actions.",
        "default": true
      }
    ]
  },
  {
    "className": "Nuker",
    "category": "World",
    "name": "nuker",
    "title": "Nuker",
    "description": "Breaks blocks around you.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "range",
        "description": "The break range.",
        "default": 4
      },
      {
        "type": "int",
        "name": "up",
        "description": "The break range.",
        "default": 1
      },
      {
        "type": "int",
        "name": "down",
        "description": "The break range.",
        "default": 1
      },
      {
        "type": "int",
        "name": "left",
        "description": "The break range.",
        "default": 1
      },
      {
        "type": "int",
        "name": "right",
        "description": "The break range.",
        "default": 1
      },
      {
        "type": "int",
        "name": "forward",
        "description": "The break range.",
        "default": 1
      },
      {
        "type": "int",
        "name": "back",
        "description": "The break range.",
        "default": 1
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "Range in which to break when behind blocks.",
        "default": 4
      },
      {
        "type": "int",
        "name": "delay",
        "description": "Delay in ticks between breaking blocks.",
        "default": 0
      },
      {
        "type": "int",
        "name": "max-blocks-per-tick",
        "description": "Maximum blocks to try to break per tick. Useful when insta mining.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "packet-mine",
        "description": "Attempt to instamine everything at once.",
        "default": false
      },
      {
        "type": "bool",
        "name": "only-suitable-tools",
        "description": "Only mines when using an appropriate for the block.",
        "default": false
      },
      {
        "type": "bool",
        "name": "interact",
        "description": "Interacts with the block instead of mining.",
        "default": false
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates server-side to the block being mined.",
        "default": true
      },
      {
        "type": "blockList",
        "name": "blacklist",
        "description": "The blocks you don't want to mine.",
        "default": []
      },
      {
        "type": "blockList",
        "name": "whitelist",
        "description": "The blocks you want to mine.",
        "default": []
      },
      {
        "type": "keybind",
        "name": "select-block-bind",
        "description": "Adds targeted block to list when this button is pressed.",
        "default": "none"
      },
      {
        "type": "bool",
        "name": "swing",
        "description": "Whether to swing hand client-side.",
        "default": true
      },
      {
        "type": "bool",
        "name": "bounding-box",
        "description": "Enable rendering bounding box for Cube and Uniform Cube.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the bounding box.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the bounding box.",
        "default": null
      },
      {
        "type": "bool",
        "name": "broken-blocks",
        "description": "Enable rendering bounding box for Cube and Uniform Cube.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The side color of the target block rendering.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The line color of the target block rendering.",
        "default": null
      }
    ]
  },
  {
    "className": "PacketMine",
    "category": "World",
    "name": "packet-mine",
    "title": "Packet Mine",
    "description": "Sends packets to mine blocks without the mining animation.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "delay",
        "description": "Delay between mining blocks in ticks.",
        "default": 1
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Sends rotation packets to the server when mining.",
        "default": true
      },
      {
        "type": "bool",
        "name": "auto-switch",
        "description": "Automatically switches to the best tool when the block is ready to be mined instantly.",
        "default": false
      },
      {
        "type": "bool",
        "name": "not-on-use",
        "description": "Won't auto switch if you're using an item.",
        "default": true
      },
      {
        "type": "bool",
        "name": "obscure-breaking-progress",
        "description": "Spams abort breaking packets to obscure the block mining progress from other players. Does not hide it perfectly.",
        "default": false
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Whether or not to render the block being mined.",
        "default": true
      },
      {
        "type": "color",
        "name": "ready-side-color",
        "description": "The color of the sides of the blocks that can be broken.",
        "default": null
      },
      {
        "type": "color",
        "name": "ready-line-color",
        "description": "The color of the lines of the blocks that can be broken.",
        "default": null
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The color of the sides of the blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color of the lines of the blocks being rendered.",
        "default": null
      }
    ]
  },
  {
    "className": "SpawnProofer",
    "category": "World",
    "name": "spawn-proofer",
    "title": "Spawn Proofer",
    "description": "Automatically spawnproofs unlit areas.",
    "aliases": [],
    "settings": [
      {
        "type": "int",
        "name": "place-delay",
        "description": "The tick delay between placing blocks.",
        "default": 1
      },
      {
        "type": "double",
        "name": "place-range",
        "description": "How far away from the player you can place a block.",
        "default": 4.5
      },
      {
        "type": "double",
        "name": "walls-range",
        "description": "How far away from the player you can place a block behind walls.",
        "default": 4.5
      },
      {
        "type": "int",
        "name": "blocks-per-tick",
        "description": "How many blocks to place in one tick.",
        "default": 1
      },
      {
        "type": "int",
        "name": "light-level",
        "description": "Light levels to spawn proof. Old spawning light: 7.",
        "default": 0
      },
      {
        "type": "blockList",
        "name": "blocks",
        "description": "Block to use for spawn proofing.",
        "default": []
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Rotates towards the blocks being placed.",
        "default": true
      }
    ]
  },
  {
    "className": "StashFinder",
    "category": "World",
    "name": "stash-finder",
    "title": "Stash Finder",
    "description": "Searches loaded chunks for storage blocks. Saves to <your minecraft folder>/meteor-client",
    "aliases": [],
    "settings": [
      {
        "type": "storageBlockList",
        "name": "storage-blocks",
        "description": "Select the storage blocks to search for.",
        "default": []
      },
      {
        "type": "int",
        "name": "minimum-storage-count",
        "description": "The minimum amount of storage blocks in a chunk to record the chunk.",
        "default": 4
      },
      {
        "type": "blockList",
        "name": "blacklisted-support-blocks",
        "description": "Blocks that prevent counting a storage block entity when it sits on them.",
        "default": []
      },
      {
        "type": "int",
        "name": "minimum-distance",
        "description": "The minimum distance you must be from spawn to record a certain chunk.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "notifications",
        "description": "Sends Minecraft notifications when new stashes are found.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render-tracer",
        "description": "Renders a tracer to the last found stash.",
        "default": true
      },
      {
        "type": "color",
        "name": "tracer-color",
        "description": "Color of the stash tracer.",
        "default": null
      },
      {
        "type": "int",
        "name": "tracer-hide-at-distance",
        "description": "Hide the trace when you are this close to the stash.",
        "default": 16
      },
      {
        "type": "int",
        "name": "tracer-max-distance",
        "description": "Hide the trace when you are farther than this distance from the stash.",
        "default": 2e3
      },
      {
        "type": "bool",
        "name": "render-chunk-column",
        "description": "Renders a vertical column at the center of traced chunks.",
        "default": false
      },
      {
        "type": "color",
        "name": "chunk-column-color",
        "description": "Color of the stash tracer column.",
        "default": null
      },
      {
        "type": "keybind",
        "name": "clear-traces-bind",
        "description": "Keybind to clear all stash traces.",
        "default": "none"
      }
    ]
  },
  {
    "className": "Timer",
    "category": "World",
    "name": "timer",
    "title": "Timer",
    "description": "Changes the speed of everything in your game.",
    "aliases": [],
    "settings": [
      {
        "type": "double",
        "name": "multiplier",
        "description": "The timer multiplier amount.",
        "default": 1
      }
    ]
  },
  {
    "className": "VeinMiner",
    "category": "World",
    "name": "vein-miner",
    "title": "Vein Miner",
    "description": "Mines all nearby blocks with this type",
    "aliases": [],
    "settings": [
      {
        "type": "blockList",
        "name": "blocks",
        "description": "Which blocks to select.",
        "default": []
      },
      {
        "type": "int",
        "name": "depth",
        "description": "Amount of iterations used to scan for similar blocks.",
        "default": 3
      },
      {
        "type": "int",
        "name": "delay",
        "description": "Delay between mining blocks.",
        "default": 0
      },
      {
        "type": "bool",
        "name": "rotate",
        "description": "Sends rotation packets to the server when mining.",
        "default": true
      },
      {
        "type": "bool",
        "name": "swing-hand",
        "description": "Swing hand client-side.",
        "default": true
      },
      {
        "type": "bool",
        "name": "render",
        "description": "Whether or not to render the block being mined.",
        "default": true
      },
      {
        "type": "color",
        "name": "side-color",
        "description": "The color of the sides of the blocks being rendered.",
        "default": null
      },
      {
        "type": "color",
        "name": "line-color",
        "description": "The color of the lines of the blocks being rendered.",
        "default": null
      }
    ]
  }
];

// meteordevelopment.meteorclient/src/systems/modules/module.js
init_config();

// meteordevelopment.meteorclient/src/systems/settings/settings.js
var clone = (value) => Array.isArray(value) ? [...value] : value;
var isBoolType = (type) => type === "bool";
var isNumberType = (type) => type === "int" || type === "double" || type === "long";
var isListType = (type) => type.endsWith("List") || type === "statusEffectAmplifierMap" || type === "blockData";
var settingKind = (setting) => {
  if (isBoolType(setting.type)) return "bool";
  if (isNumberType(setting.type)) return "number";
  if (setting.type === "color") return "color";
  if (isListType(setting.type)) return "list";
  if (setting.type === "enum") return "enum";
  if (setting.type === "keybind") return "keybind";
  return "text";
};
var parseBool = (value) => {
  if (typeof value === "boolean") return value;
  return /^(true|on|yes|1|enabled)$/i.test(String(value).trim());
};
var parseNumber = (value, fallback) => {
  const parsed = Number.parseFloat(String(value).replace(/[^0-9.eE+-]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
};
var parseColor = (value, fallback) => {
  const text = String(value ?? "").trim();
  if (/^#[0-9a-f]{6}$/i.test(text)) return 255 | Number.parseInt(text.slice(1), 16) * 256;
  if (/^0x[0-9a-f]+$/i.test(text)) return Number.parseInt(text.slice(2), 16);
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : fallback;
};
var parseList = (value, fallback) => {
  if (Array.isArray(value)) return [...value];
  const text = String(value ?? "").trim();
  if (!text || text === "[]") return [];
  return text.replace(/^\[|\]$/g, "").split(",").map((part) => part.trim()).filter(Boolean);
};
var Setting = class {
  /** @param {{ type: string, name: string, description: string, default: any }} definition */
  constructor(definition) {
    this.type = definition.type;
    this.name = definition.name;
    this.description = definition.description ?? "";
    this.kind = settingKind(definition);
    this.defaultValue = clone(definition.default);
    this.value = clone(definition.default);
  }
  get() {
    return this.value;
  }
  /** @param {any} value */
  set(value) {
    switch (this.kind) {
      case "bool":
        this.value = parseBool(value);
        break;
      case "number":
        this.value = this.type === "int" || this.type === "long" ? Math.trunc(parseNumber(value, this.value ?? 0)) : parseNumber(value, this.value ?? 0);
        break;
      case "color":
        this.value = parseColor(value, this.value ?? 0);
        break;
      case "list":
        this.value = parseList(value, this.value ?? []);
        break;
      default:
        this.value = value === void 0 || value === null ? this.defaultValue : String(value);
    }
    return this.value;
  }
  reset() {
    this.value = clone(this.defaultValue);
  }
  /** `.settings` line: `keep-sprint (Whether to keep sprinting) = false` */
  toString() {
    const current = this.kind === "bool" ? this.value ? "true" : "false" : this.kind === "list" ? `[${(this.value ?? []).join(", ")}]` : String(this.value);
    const differed = JSON.stringify(this.value) !== JSON.stringify(this.defaultValue) ? " *" : "";
    return `${this.name} = ${current}${differed}`;
  }
};
var Settings = class {
  /** @param {Array<{ type: string, name: string, description: string, default: any }>} definitions */
  constructor(definitions = []) {
    this.list = definitions.map((definition) => new Setting(definition));
    this.map = new Map(this.list.map((setting) => [setting.name, setting]));
  }
  /** @param {string} name */
  get(name) {
    return this.map.get(name)?.value;
  }
  /** @param {string} name */
  getSetting(name) {
    return this.map.get(name);
  }
  /** @param {string} name @param {any} fallback */
  bool(name, fallback = false) {
    const value = this.map.get(name)?.value;
    return typeof value === "boolean" ? value : fallback;
  }
  /** @param {string} name @param {number} fallback */
  number(name, fallback = 0) {
    const value = this.map.get(name)?.value;
    return typeof value === "number" ? value : fallback;
  }
  /** @param {string} name @param {string} fallback */
  string(name, fallback = "") {
    const value = this.map.get(name)?.value;
    return typeof value === "string" ? value : fallback;
  }
  reset() {
    for (const setting of this.list) setting.reset();
  }
  /** @param {Array<any>} values serialized values, by name */
  load(values) {
    if (!values || typeof values !== "object") return;
    for (const setting of this.list) {
      if (!(setting.name in values)) continue;
      setting.set(values[setting.name]);
    }
  }
  /** @return {Record<string, any>} */
  toObject() {
    return Object.fromEntries(this.list.map((setting) => [setting.name, setting.value]));
  }
};

// meteordevelopment.meteorclient/src/systems/modules/behaviour.js
var distanceTo = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
var safe = (fn) => (...args) => {
  try {
    return fn(...args);
  } catch (error) {
    console.warn("[meteorclient] module hook failed", error);
  }
};
var attackable = (bot, entity, range) => {
  if (!entity?.position || !bot?.entity?.position) return false;
  if (entity === bot.entity) return false;
  if (entity.name === bot.entity.name && entity.username === bot.username) return false;
  if (entity.kind && entity.kind !== "Hostile mobs" && entity.kind !== "Passive mobs" && entity.kind !== "Unknown") return false;
  if (entity.username === void 0 && entity.kind === void 0) return false;
  return distanceTo(entity.position, bot.entity.position) <= range;
};
var nearestAttackable = (bot, range) => {
  let best = null;
  let bestDistance = Infinity;
  for (const entity of Object.values(bot?.entities ?? {})) {
    if (!attackable(bot, entity, range)) continue;
    const distance = distanceTo(entity.position, bot.entity.position);
    if (distance < bestDistance) {
      best = entity;
      bestDistance = distance;
    }
  }
  return best;
};
var inventoryItems = (bot) => typeof bot?.inventory?.items === "function" ? bot.inventory.items() : [];
var bestItem = (bot, pattern, score) => {
  const items = inventoryItems(bot).filter((item) => pattern.test(item.name));
  if (!items.length) return null;
  return items.sort((a, b) => score(b) - score(a))[0];
};
var equip = async (bot, item, destination = "hand") => {
  if (!item || typeof bot?.equip !== "function") return false;
  try {
    await bot.equip(item, destination);
    return true;
  } catch {
    return false;
  }
};
var armMacro = {
  armor: [
    [/helmet/, "head"],
    [/chestplate/, "torso"],
    [/leggings/, "legs"],
    [/boots/, "feet"]
  ]
};
var armorScore = (item) => {
  const table = [
    [/netherite/, 6],
    [/diamond/, 5],
    [/iron/, 4],
    [/chainmail|golden/, 3],
    [/leather/, 1]
  ];
  return table.reduce((score, [pattern, value]) => pattern.test(item.name) ? value : score, 0);
};
var weaponScore = (item) => {
  const table = [
    [/netherite_sword/, 8],
    [/diamond_sword/, 7],
    [/iron_sword/, 6],
    [/stone_sword/, 4],
    [/wooden_sword|golden_sword/, 2]
  ];
  return table.reduce((score, [pattern, value]) => pattern.test(item.name) ? value : score, 0);
};
var foodScore = (item) => {
  const table = [
    [/golden_carrot|cooked_beef/, 8],
    [/cooked_porkchop|cooked_mutton/, 7],
    [/bread|cooked_chicken|cooked_rabbit/, 6],
    [/apple|carrot|baked_potato/, 4],
    [/.*/, 1]
  ];
  return table.reduce((score, [pattern, value]) => pattern.test(item.name) ? value : score, 0);
};
var FOOD = /^(?!rotten_flesh|spider_eye|poisonous_potato|pufferfish|suspicious_stew).*(apple|bread|carrot|potato|beef|porkchop|chicken|mutton|rabbit|cod|salmon|melon|berries|cookie|cake|pumpkin_pie|stew)$/;
var arrowVector = (from, to) => {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return { yaw: Math.atan2(-dx, dz), distance: Math.hypot(dx, dz) };
};
var BEHAVIOURS = {
  // -------------------------------------------------------------------------
  // movement
  // -------------------------------------------------------------------------
  sprint: {
    onActivate: safe((module) => {
      getBot()?.setControlState?.("sprint", true);
    }),
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.setControlState) return;
      const stationary = !bot.entity?.velocity || Math.hypot(bot.entity.velocity.x, bot.entity.velocity.z) < 0.01;
      if (stationary && !module.settings.bool("sprint-while-stationary", false)) return;
      if (module.settings.bool("unsprint-in-water", true) && bot.entity?.isInWater) {
        bot.setControlState("sprint", false);
        return;
      }
      bot.setControlState("sprint", true);
    }),
    onDeactivate: safe(() => {
      getBot()?.setControlState?.("sprint", false);
    })
  },
  sneak: {
    onActivate: safe((module) => {
      if (module.settings.string("mode", "Vanilla") !== "Vanilla") return;
      getBot()?.setControlState?.("sneak", true);
    }),
    onDeactivate: safe(() => {
      getBot()?.setControlState?.("sneak", false);
    })
  },
  "auto-walk": {
    onActivate: safe(() => {
      getBot()?.setControlState?.("forward", true);
    }),
    onDeactivate: safe(() => {
      getBot()?.setControlState?.("forward", false);
    })
  },
  "auto-jump": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity || !bot.setControlState) return;
      if (!bot.entity.onGround) return;
      const yaw = bot.entity.yaw ?? 0;
      const ahead = bot.entity.position?.offset?.(Math.sin(yaw) * 0.6, 0, Math.cos(yaw) * 0.6);
      const block = ahead && bot.blockAt?.(ahead);
      const blocked = block && block.boundingBox === "block";
      if (blocked || module.settings.bool("always-jump", false)) {
        bot.setControlState("jump", true);
        setTimeout(() => bot.setControlState?.("jump", false), 200);
      }
    })
  },
  // -------------------------------------------------------------------------
  // combat
  // -------------------------------------------------------------------------
  "kill-aura": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity || !bot.attack) return;
      const range = module.settings.number("range", module.settings.number("target-range", 4.5));
      const target = nearestAttackable(bot, range);
      if (!target) return;
      const delay = module.settings.number("attack-delay", module.settings.number("delay", 100));
      const now = Date.now();
      if (now - (module.runtime.lastAttack ?? 0) < delay) return;
      module.runtime.lastAttack = now;
      if (module.settings.bool("rotate", true)) {
        const { yaw } = arrowVector(bot.entity.position, target.position);
        bot.look?.(yaw, 0, false);
      }
      bot.attack(target);
    })
  },
  "auto-armor": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.inventory) return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 1e3) return;
      module.runtime.lastRun = now;
      for (const [pattern, destination] of armMacro.armor) {
        const current = bot.inventory.slots?.[destination === "head" ? 5 : destination === "torso" ? 6 : destination === "legs" ? 7 : 8];
        const currentScore = current ? armorScore(current) : -1;
        const candidate = bestItem(bot, pattern, armorScore);
        if (candidate && armorScore(candidate) > currentScore) void equip(bot, candidate, destination);
      }
    })
  },
  "auto-weapon": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.inventory || !bot.heldItem) return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 500) return;
      module.runtime.lastRun = now;
      const heldScore = weaponScore(bot.heldItem);
      const candidate = bestItem(bot, /_sword$|_axe$/, weaponScore);
      if (candidate && weaponScore(candidate) > heldScore && heldScore >= 0) void equip(bot, candidate, "hand");
    })
  },
  "auto-totem": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.inventory) return;
      const health = bot.health ?? 20;
      const threshold = module.settings.number("health", 16);
      if (health > threshold) return;
      const offhand = bot.inventory.slots?.[45];
      if (offhand?.name === "totem_of_undying") return;
      const totem = inventoryItems(bot).find((item) => item.name === "totem_of_undying");
      if (totem) void equip(bot, totem, "off-hand");
    })
  },
  "auto-log": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot || typeof bot.quit !== "function") return;
      const health = bot.health ?? 20;
      if (health > module.settings.number("health", 6)) return;
      bot.quit?.("AutoLog");
      module.disable();
    })
  },
  // -------------------------------------------------------------------------
  // player
  // -------------------------------------------------------------------------
  "auto-eat": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity || typeof bot.consume !== "function") return;
      const food = bot.food ?? 20;
      if (food > module.settings.number("hunger-threshold", 16)) return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 1500) return;
      module.runtime.lastRun = now;
      const item = bestItem(bot, FOOD, foodScore);
      if (!item) return;
      void equip(bot, item, "hand").then((equipped) => {
        if (equipped) bot.consume?.();
      });
    })
  },
  "auto-respawn": {
    onActivate: safe(() => {
      const bot = getBot();
      if (!bot?._client) return;
      bot.on?.("death", () => {
        bot._client.write?.("client_command", { actionId: 0 });
      });
    })
  },
  "anti-afk": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity) return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 3e3) return;
      module.runtime.lastRun = now;
      if (module.settings.bool("spin", true)) bot.look?.((bot.entity.yaw ?? 0) + (Math.random() - 0.5) * 0.4, bot.entity.pitch ?? 0, false);
      if (module.settings.bool("jump", false) && bot.entity.onGround) {
        bot.setControlState?.("jump", true);
        setTimeout(() => bot.setControlState?.("jump", false), 150);
      }
      if (module.settings.bool("swing", false)) bot.swingArm?.("right");
    })
  },
  "auto-clicker": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity) return;
      const interval = Math.max(1, module.settings.number("delay-left", 2)) * 50;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < interval) return;
      module.runtime.lastRun = now;
      const target = nearestAttackable(bot, module.settings.number("range", 4));
      if (target) bot.attack?.(target);
      else bot.swingArm?.("left");
    })
  },
  // -------------------------------------------------------------------------
  // world
  // -------------------------------------------------------------------------
  "auto-shearer": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity || typeof bot.activateEntity !== "function") return;
      const sheep = bot.nearestEntity?.((entity) => entity?.name?.includes?.("sheep") && entity.metadata);
      if (!sheep) return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 1e3) return;
      module.runtime.lastRun = now;
      const shears = inventoryItems(bot).find((item) => item.name === "shears");
      if (!shears) return;
      void equip(bot, shears, "hand").then(() => bot.activateEntity?.(sheep));
    })
  },
  "auto-breed": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity || typeof bot.activateEntity !== "function") return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 1200) return;
      module.runtime.lastRun = now;
      const food = inventoryItems(bot).find((item) => /wheat$|carrot|potato|beetroot|seeds|apple|golden_carrot/.test(item.name));
      if (!food) return;
      const animal = bot.nearestEntity?.((entity) => entity?.name && /cow|sheep|pig|chicken|rabbit|horse|llama|wolf|cat|parrot/.test(entity.name));
      if (!animal) return;
      void equip(bot, food, "hand").then(() => bot.activateEntity?.(animal));
    })
  },
  "auto-mount": {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot?.entity || typeof bot.activateEntity !== "function") return;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < 1500) return;
      module.runtime.lastRun = now;
      if (bot.vehicle) return;
      const mount = bot.nearestEntity?.((entity) => entity?.name && /boat|minecart|horse|pig|strider|camel/.test(entity.name) && distanceTo(entity.position, bot.entity.position) < 4);
      if (mount) bot.activateEntity(mount);
    })
  },
  "auto-fish": {
    onTick: safe((module) => {
      const bot = getBot();
      if (typeof bot?.fish !== "function") return;
      if (module.runtime.fishing) return;
      module.runtime.fishing = true;
      void bot.fish().catch(() => {
      }).finally(() => {
        module.runtime.fishing = false;
      });
    })
  },
  // -------------------------------------------------------------------------
  // misc
  // -------------------------------------------------------------------------
  spam: {
    onTick: safe((module) => {
      const bot = getBot();
      if (!bot || typeof bot.chat !== "function") return;
      const delay = Math.max(1, module.settings.number("delay", 20)) * 50;
      const now = Date.now();
      if (now - (module.runtime.lastRun ?? 0) < delay) return;
      const messages = module.settings.get("messages");
      const message = Array.isArray(messages) && messages.length ? messages[module.settings.bool("randomise", false) ? Math.floor(Math.random() * messages.length) : 0] : "";
      if (!message) return;
      module.runtime.lastRun = now;
      bot.chat(message);
    })
  },
  "auto-reconnect": {
    onActivate: safe(() => {
      const bot = getBot();
      if (!bot?.on) return;
      bot.on("end", () => {
        const location = globalThis.location;
        if (!location?.href || typeof location.assign !== "function") return;
        const target = new URL(location.href);
        target.searchParams.set("autoConnect", "1");
        location.assign(target.toString());
      });
    })
  },
  "packet-logger": {
    onActivate: safe((module) => {
      const bot = getBot();
      if (!bot?._client) return;
      module.runtime.onPacket = (data, meta) => {
        console.log("[meteorclient] packet", meta?.name, data);
      };
      bot._client.on?.("packet", module.runtime.onPacket);
    }),
    onDeactivate: safe((module) => {
      const bot = getBot();
      if (!bot?._client || !module.runtime.onPacket) return;
      bot._client.removeListener?.("packet", module.runtime.onPacket);
      module.runtime.onPacket = null;
    })
  },
  notifier: {
    onActivate: safe((module) => {
      const bot = getBot();
      if (!bot?.on) return;
      module.runtime.onJoined = (player) => console.log("[meteorclient] joined", player?.username);
      module.runtime.onLeft = (player) => console.log("[meteorclient] left", player?.username);
      bot.on("playerJoined", module.runtime.onJoined);
      bot.on("playerLeft", module.runtime.onLeft);
    }),
    onDeactivate: safe((module) => {
      const bot = getBot();
      if (!bot?.removeListener) return;
      if (module.runtime.onJoined) bot.removeListener("playerJoined", module.runtime.onJoined);
      if (module.runtime.onLeft) bot.removeListener("playerLeft", module.runtime.onLeft);
      module.runtime.onJoined = null;
      module.runtime.onLeft = null;
    })
  }
};
var behaviourFor = (module) => BEHAVIOURS[module.name] ?? null;

// meteordevelopment.meteorclient/src/systems/modules/module.js
var Module = class {
  /**
   * @param {{ className: string, category: string, name: string, title: string, description: string, aliases: string[], settings: Array<any> }} definition
   */
  constructor(definition) {
    this.className = definition.className;
    this.category = definition.category;
    this.name = definition.name;
    this.title = definition.title;
    this.description = definition.description;
    this.aliases = definition.aliases ?? [];
    this.settings = new Settings(definition.settings ?? []);
    this.behaviour = behaviourFor(this);
    this.available = Boolean(this.behaviour);
    this.active = false;
    this.keybind = "none";
    this.chatFeedback = true;
    this.favorite = false;
    this.runtime = {};
  }
  /** Meteor's `Module#toggle`. */
  toggle() {
    if (this.active) return this.disable();
    return this.enable();
  }
  enable() {
    if (this.active) return false;
    this.active = true;
    if (this.behaviour?.onActivate) this.behaviour.onActivate(this);
    this.sendToggledMsg();
    saveConfig();
    return true;
  }
  disable() {
    if (!this.active) return false;
    this.active = false;
    if (this.behaviour?.onDeactivate) this.behaviour.onDeactivate(this);
    this.sendToggledMsg();
    saveConfig();
    return true;
  }
  /** Meteor's `sendToggledMsg`, with the (highlight) colour codes left out. */
  sendToggledMsg() {
    if (!getBoolSetting("chatFeedback", true) || !this.chatFeedback) return;
    printChat({
      text: `${this.title} `,
      color: "gray",
      extra: [
        { text: this.active ? "enabled" : "disabled", color: this.active ? "green" : "red" },
        { text: this.available ? "" : " (this client has no hook for it)", color: "dark_gray" }
      ]
    });
  }
  /** Called every client tick while the module is active. */
  tick() {
    if (!this.active || !this.behaviour?.onTick) return;
    this.behaviour.onTick(this);
  }
  /** Meteor's `Module#info`. */
  info(message) {
    printChat({
      text: `[${this.title}] `,
      color: "gray",
      extra: [{ text: String(message), color: "white" }]
    });
  }
  getSetting(name) {
    return this.settings.getSetting(name);
  }
  /** `.settings <module>` - the module's settings, one per line. */
  describeSettings() {
    if (!this.settings.list.length) return [];
    return this.settings.list.map((setting) => setting.toString());
  }
};

// meteordevelopment.meteorclient/src/systems/modules/modules.js
var CATEGORY_ORDER = ["Combat", "Player", "Movement", "Render", "World", "Misc"];
var initModules = () => {
  state.modules = /* @__PURE__ */ new Map();
  for (const definition of CATALOG) {
    const module = new Module(definition);
    state.modules.set(module.name, module);
  }
  return state.modules;
};
var allModules = () => [...state?.modules?.values() ?? []];
var modulesIn = (category) => allModules().filter((module) => module.category.toLowerCase() === String(category ?? "").toLowerCase());
var categories = () => CATEGORY_ORDER.filter((category) => modulesIn(category).length > 0);
var getModule = (value) => {
  const needle = String(value ?? "").trim().toLowerCase();
  if (!needle) return null;
  const modules = allModules();
  return modules.find((module) => module.name === needle) ?? modules.find((module) => module.aliases.some((alias) => alias.toLowerCase() === needle)) ?? modules.find((module) => module.name.replace(/-/g, " ") === needle) ?? null;
};
var searchModules = (text) => {
  const needle = String(text ?? "").trim().toLowerCase();
  if (!needle) return [];
  return allModules().filter((module) => module.name.includes(needle) || module.title.toLowerCase().includes(needle) || module.description.toLowerCase().includes(needle));
};
var activeModules = () => allModules().filter((module) => module.active);
var tickModules = () => {
  for (const module of allModules()) {
    if (module.active) module.tick();
  }
};

// meteordevelopment.meteorclient/src/ui.js
init_config();
init_state();
var style = (element, rules) => {
  for (const [key, value] of Object.entries(rules)) element.style[key] = value;
};
var closePanel = () => {
  try {
    state.panel?.remove();
  } catch {
  }
  state.panel = null;
  state.panelRerender = null;
};
var refreshPanel = () => state?.panelRerender?.();
var button = (doc, label, onClick, primary = false) => {
  const element = doc.createElement("button");
  element.textContent = label;
  style(element, {
    background: primary ? "#3c8527" : "#4a4a4f",
    color: "#fff",
    border: "none",
    borderRadius: "4px",
    padding: "4px 10px",
    cursor: "pointer",
    font: "inherit",
    fontSize: "12px",
    minWidth: "44px"
  });
  element.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return element;
};
var row = (doc, children, rules = {}) => {
  const element = doc.createElement("div");
  style(element, { display: "flex", alignItems: "center", gap: "8px", ...rules });
  element.append(...children);
  return element;
};
var renderSettings = (doc, module, rerender) => {
  const container = doc.createElement("div");
  style(container, {
    padding: "8px 10px 12px 18px",
    borderBottom: "1px solid #2b2b2f",
    display: "flex",
    flexDirection: "column",
    gap: "6px"
  });
  if (!module.settings.list.length) {
    const empty = doc.createElement("div");
    empty.textContent = "This module has no settings.";
    style(empty, { color: "#9a9a9a", fontSize: "12px" });
    container.append(empty);
    return container;
  }
  for (const setting of module.settings.list) {
    const line = row(doc, [], { justifyContent: "space-between", fontSize: "12px" });
    const label = doc.createElement("div");
    style(label, { display: "flex", flexDirection: "column", gap: "1px", maxWidth: "62%" });
    const name = doc.createElement("div");
    name.textContent = setting.name;
    style(name, { color: "#e0e0e0" });
    label.append(name);
    if (setting.description) {
      const description = doc.createElement("div");
      description.textContent = setting.description;
      style(description, { color: "#8a8a8a", fontSize: "11px" });
      label.append(description);
    }
    let control;
    if (setting.kind === "bool") {
      control = doc.createElement("input");
      control.type = "checkbox";
      control.checked = Boolean(setting.get());
      control.addEventListener("change", () => {
        setting.set(control.checked);
        saveConfig();
      });
    } else {
      control = doc.createElement("input");
      control.type = "text";
      control.value = setting.kind === "list" ? (setting.get() ?? []).join(", ") : String(setting.get() ?? "");
      style(control, {
        background: "#2a2a2e",
        color: "#fff",
        border: "1px solid #3a3a3f",
        borderRadius: "4px",
        padding: "3px 6px",
        font: "inherit",
        fontSize: "12px",
        width: "150px"
      });
      control.addEventListener("change", () => {
        setting.set(control.value);
        control.value = setting.kind === "list" ? (setting.get() ?? []).join(", ") : String(setting.get() ?? "");
        saveConfig();
      });
    }
    line.append(label, control);
    container.append(line);
  }
  void rerender;
  return container;
};
var renderList = (doc, list, category, query, rerender) => {
  list.textContent = "";
  const modules = query ? searchModules(query) : category === "Active" ? [...state.modules.values()].filter((module) => module.active) : modulesIn(category);
  if (!modules.length) {
    const empty = doc.createElement("div");
    empty.textContent = query ? `No module matches "${query}"` : "No modules active";
    style(empty, { color: "#9a9a9a", padding: "14px", fontSize: "13px" });
    list.append(empty);
    return;
  }
  for (const module of modules) {
    const item = doc.createElement("div");
    style(item, { borderBottom: "1px solid #2b2b2f" });
    const header = row(doc, [], { padding: "8px 12px", cursor: "pointer" });
    const info = doc.createElement("div");
    style(info, { display: "flex", flexDirection: "column", gap: "2px", flex: "1", minWidth: "0" });
    const title = doc.createElement("div");
    title.textContent = `${module.title}${module.active ? " (on)" : ""}`;
    style(title, {
      fontSize: "13px",
      fontWeight: "600",
      color: module.active ? "#7ee787" : module.available ? "#ffffff" : "#8a8a8a"
    });
    const description = doc.createElement("div");
    description.textContent = module.available ? module.description : `${module.description} \u2014 not available: this client has no hook for it.`;
    style(description, { color: "#9a9a9a", fontSize: "11px" });
    info.append(title, description);
    const toggle = button(doc, module.active ? "Disable" : "Enable", () => {
      module.toggle();
      rerender();
    }, !module.active);
    const settingsButton = button(doc, "Settings", () => {
      const existing = item.querySelector('[data-settings="1"]');
      if (existing) {
        existing.remove();
        return;
      }
      const panel = renderSettings(doc, module, rerender);
      panel.dataset.settings = "1";
      item.append(panel);
    });
    header.append(info, settingsButton, toggle);
    item.append(header);
    list.append(item);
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
    width: "min(760px, 94vw)",
    maxHeight: "82vh",
    display: "flex",
    flexDirection: "column",
    borderRadius: "6px",
    border: "1px solid #3a3a3f",
    fontFamily: "inherit",
    boxShadow: "0 8px 40px rgba(0, 0, 0, 0.5)"
  });
  const header = row(doc, [], {
    justifyContent: "space-between",
    padding: "12px 14px",
    borderBottom: "1px solid #3a3a3f"
  });
  const heading = doc.createElement("div");
  const title = doc.createElement("div");
  title.textContent = "Meteor Client";
  style(title, { fontSize: "15px", fontWeight: "600" });
  const status = doc.createElement("div");
  const active = [...state.modules.values()].filter((module) => module.active).length;
  status.textContent = `${state.modules.size} modules, ${active} active`;
  style(status, { color: "#9a9a9a", fontSize: "12px" });
  heading.append(title, status);
  header.append(heading, button(doc, "Close", closePanel));
  const body = row(doc, [], { alignItems: "stretch", minHeight: "0", flex: "1" });
  const sidebar = doc.createElement("div");
  style(sidebar, {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    padding: "10px",
    borderRight: "1px solid #3a3a3f",
    minWidth: "130px"
  });
  const list = doc.createElement("div");
  style(list, { overflowY: "auto", flex: "1" });
  const search = doc.createElement("input");
  search.type = "text";
  search.placeholder = "Search";
  search.value = "";
  style(search, {
    background: "#2a2a2e",
    color: "#fff",
    border: "1px solid #3a3a3f",
    borderRadius: "4px",
    padding: "4px 6px",
    font: "inherit",
    fontSize: "12px",
    marginBottom: "6px"
  });
  let selected = categories()[0];
  const rerender = () => {
    renderList(doc, list, selected, (search.value ?? "").trim(), rerender);
    const count = [...state.modules.values()].filter((module) => module.active).length;
    status.textContent = `${state.modules.size} modules, ${count} active`;
    for (const element of sidebar.querySelectorAll("button")) {
      const isSelected = element.textContent === selected;
      element.style.background = isSelected ? "#3c8527" : "#4a4a4f";
    }
  };
  const tabs = ["Active", ...categories()];
  for (const category of tabs) {
    const tab = doc.createElement("button");
    tab.textContent = category;
    style(tab, {
      background: "#4a4a4f",
      color: "#fff",
      border: "none",
      borderRadius: "4px",
      padding: "5px 8px",
      cursor: "pointer",
      font: "inherit",
      fontSize: "12px",
      textAlign: "left"
    });
    tab.addEventListener("click", () => {
      selected = category;
      search.value = "";
      rerender();
    });
    sidebar.append(tab);
  }
  search.addEventListener("input", rerender);
  sidebar.append(search);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closePanel();
  });
  body.append(sidebar, list);
  panel.append(header, body);
  overlay.append(panel);
  doc.body.append(overlay);
  state.panel = overlay;
  state.panelRerender = rerender;
  rerender();
  return true;
};

// meteordevelopment.meteorclient/src/commands.js
var USAGE = "help [command] | toggle <module> | enable <module> | disable <module> | modules [category|search <text>] | settings <module> | set <module> <setting> <value> | reset <module> [setting] | gui";
var registerCommand = (name, usage, description, run) => {
  state.commands.set(name, { usage, description, run });
};
var runClientCommand2 = (input) => {
  const trimmed = input.trim();
  if (!trimmed) return false;
  const [name, ...rest] = trimmed.split(/\s+/);
  const command = state.commands.get(name.toLowerCase());
  if (!command) return false;
  try {
    const result = command.run(rest.join(" ").trim(), rest);
    if (result && typeof result.catch === "function") result.catch((error) => printError(String(error?.message ?? error)));
  } catch (error) {
    printError(String(error?.message ?? error));
  }
  return true;
};
var printModules = (modules) => {
  if (!modules.length) return printChat("No modules match");
  let category = "";
  for (const module of modules) {
    if (module.category !== category) {
      category = module.category;
      printChat({ text: `${category}:`, color: "aqua" });
    }
    printChat({ text: `  ${module.name}${module.active ? " [on]" : ""}${module.available ? "" : "  (no hook on this client)"}`, color: module.active ? "green" : module.available ? "gray" : "dark_gray" });
  }
};
var registerCommands = () => {
  registerCommand("help", USAGE, "List Meteor Client commands", () => {
    printChat({ text: "Meteor Client", color: "aqua" });
    for (const [name, command] of [...state.commands].sort()) {
      printChat({ text: `  ${getCommandPrefix()}${name} - ${command.description}`, color: "gray" });
    }
    printChat({ text: `Usage: ${getCommandPrefix()}${USAGE}`, color: "dark_gray" });
  });
  registerCommand("toggle", "toggle <module>", "Toggle a module", (raw) => {
    if (!raw) return printError(`Usage: ${getCommandPrefix()}toggle <module>`);
    const module = getModule(raw);
    if (!module) return printError(`No module named "${raw}"`);
    module.toggle();
    refreshPanel();
    return true;
  });
  registerCommand("enable", "enable <module>", "Enable a module", (raw) => {
    const module = getModule(raw);
    if (!module) return printError(`No module named "${raw}"`);
    module.enable();
    refreshPanel();
  });
  registerCommand("disable", "disable <module>", "Disable a module", (raw) => {
    const module = getModule(raw);
    if (!module) return printError(`No module named "${raw}"`);
    module.disable();
    refreshPanel();
  });
  registerCommand("modules", "modules [category|search <text>]", "List modules, grouped by category", (raw) => {
    const argument = raw.trim();
    if (!argument) {
      for (const category2 of categories()) {
        printChat({ text: `${category2} (${modulesIn(category2).length})`, color: "aqua" });
        printChat({ text: `  ${modulesIn(category2).map((module) => module.name).join(", ")}`, color: "gray" });
      }
      const active = activeModules();
      printChat({ text: `Active: ${active.length ? active.map((module) => module.name).join(", ") : "none"}`, color: "yellow" });
      return;
    }
    if (/^search\s+/i.test(argument)) return printModules(searchModules(argument.replace(/^search\s+/i, "")));
    const category = argument.toLowerCase();
    const known = categories().find((entry) => entry.toLowerCase() === category);
    if (known) return printModules(modulesIn(known));
    return printModules(searchModules(argument));
  });
  registerCommand("settings", "settings <module> [setting]", "A module's settings", (raw) => {
    const [moduleName, settingName] = raw.split(/\s+/);
    const module = getModule(moduleName);
    if (!module) return printError(`No module named "${moduleName ?? ""}"`);
    if (!module.settings.list.length) return printChat({ text: `${module.name} has no settings`, color: "gray" });
    if (settingName) {
      const setting = module.settings.getSetting(settingName);
      if (!setting) return printError(`No setting "${settingName}" on ${module.name}`);
      printChat({ text: `${module.name}.${setting.name} = ${setting.toString().replace(/^.*= /, "")}`, color: "gray" });
      if (setting.description) printChat({ text: setting.description, color: "dark_gray" });
      return;
    }
    printChat({ text: `${module.title} - ${module.description}`, color: "aqua" });
    for (const setting of module.settings.list) {
      printChat({ text: `  ${setting.toString()}`, color: "gray" });
      if (setting.description) printChat({ text: `    ${setting.description}`, color: "dark_gray" });
    }
  });
  registerCommand("set", "set <module> <setting> <value>", "Change a setting", (raw) => {
    const match = /^(\S+)\s+(\S+)\s+([\s\S]+)$/.exec(raw.trim());
    if (!match) return printError(`Usage: ${getCommandPrefix()}set <module> <setting> <value>`);
    const [, moduleName, settingName, value] = match;
    const module = getModule(moduleName);
    if (!module) return printError(`No module named "${moduleName}"`);
    const setting = module.settings.getSetting(settingName);
    if (!setting) return printError(`No setting "${settingName}" on ${module.name}`);
    setting.set(value);
    return Promise.resolve().then(() => (init_config(), config_exports)).then(({ saveConfig: saveConfig2 }) => {
      saveConfig2();
      printChat({ text: `${module.name}.${setting.name} = ${setting.toString().replace(/^.*= /, "")}`, color: "gray" });
    });
  });
  registerCommand("reset", "reset <module> [setting]", "Reset a module or one of its settings", (raw) => {
    const [moduleName, settingName] = raw.split(/\s+/);
    const module = getModule(moduleName);
    if (!module) return printError(`No module named "${moduleName ?? ""}"`);
    if (settingName) {
      const setting = module.settings.getSetting(settingName);
      if (!setting) return printError(`No setting "${settingName}" on ${module.name}`);
      setting.reset();
    } else {
      module.settings.reset();
    }
    return Promise.resolve().then(() => (init_config(), config_exports)).then(({ saveConfig: saveConfig2 }) => {
      saveConfig2();
      printChat({ text: `Reset ${module.name}${settingName ? `.${settingName}` : ""}`, color: "gray" });
    });
  });
  registerCommand("gui", "gui", "Open the module list", () => {
    if (!openPanel()) printError("This client has no page to put the panel in");
  });
  registerCommand("meteor", USAGE, "Shortcut for help", () => {
    state.commands.get("help")?.run("", []);
  });
  const aliases = { h: "help", t: "toggle", m: "modules" };
  for (const [alias, target] of Object.entries(aliases)) {
    const command = state.commands.get(target);
    if (command) state.commands.set(alias, command);
  }
};

// meteordevelopment.meteorclient/src/main.js
init_config();
init_constants();
init_state();
function meteorClient(mod, context) {
  if (state) meteorClientDeactivate();
  setState(createState());
  state.mod = mod;
  state.settings = context?.settings ?? {};
  initModules();
  setCommandRunner(runClientCommand2);
  registerCommands();
  loadConfig((module) => module.enable());
  const tryAttach = () => {
    if (state.finished) return;
    const bot = getBot();
    if (bot) attachToBot(bot);
  };
  const customEvents = globalThis.customEvents;
  if (customEvents && typeof customEvents.on === "function") {
    for (const event of ["mineflayerBotCreated", "gameLoaded"]) {
      const handler = () => tryAttach();
      customEvents.on(event, handler);
      state.lifecycleListeners.push({ customEvents, event, handler });
    }
  }
  tryAttach();
  state.tickTimer = setInterval(() => {
    if (state.finished) return;
    tryAttach();
    tickModules();
  }, TICK_MS);
  console.log(`[meteorclient] loaded ${state.modules.size} modules`);
}
function meteorClientDeactivate() {
  if (!state) return;
  state.finished = true;
  if (state.tickTimer) clearInterval(state.tickTimer);
  state.tickTimer = null;
  saveConfig();
  closePanel();
  for (const { customEvents, event, handler } of state.lifecycleListeners) {
    try {
      customEvents.removeListener?.(event, handler);
    } catch (error) {
      console.warn("[meteorclient] could not remove lifecycle listener", event, error);
    }
  }
  state.lifecycleListeners = [];
  detachFromBot();
  setState(null);
}
export {
  meteorClientDeactivate as deactivate,
  meteorClient as default,
  meteorClientDeactivate
};
