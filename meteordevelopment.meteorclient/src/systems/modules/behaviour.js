//@ts-check
import { getBot } from '../../output.js'

// ---------------------------------------------------------------------------
// what a module can actually do in a browser client
//
// MeteorClient's modules subscribe to Fabric events: onTick, onRender, packet
// events and mixins that reach into the Minecraft client itself. MCraft runs the
// game through a mineflayer-style bot, so a module here can only use what that
// bot exposes: its controls, its inventory, its packets and the chat.
//
// A module with a behaviour below works. A module without one is still
// registered, still listed, still has its settings - Meteor's module set is
// kept whole - but it reports that this client has no hook for it (Meteor's own
// render and mixin modules have nothing to attach to on a page).
// ---------------------------------------------------------------------------

const distanceTo = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2)

const safe = (fn) => (...args) => {
  try {
    return fn(...args)
  } catch (error) {
    console.warn('[meteorclient] module hook failed', error)
  }
}

/** Is this entity a player or a mob Kill Aura may attack? */
const attackable = (bot, entity, range) => {
  if (!entity?.position || !bot?.entity?.position) return false
  if (entity === bot.entity) return false
  if (entity.name === bot.entity.name && entity.username === bot.username) return false
  if (entity.kind && entity.kind !== 'Hostile mobs' && entity.kind !== 'Passive mobs' && entity.kind !== 'Unknown') return false
  if (entity.username === undefined && entity.kind === undefined) return false
  return distanceTo(entity.position, bot.entity.position) <= range
}

const nearestAttackable = (bot, range) => {
  let best = null
  let bestDistance = Infinity
  for (const entity of Object.values(bot?.entities ?? {})) {
    if (!attackable(bot, entity, range)) continue
    const distance = distanceTo(entity.position, bot.entity.position)
    if (distance < bestDistance) {
      best = entity
      bestDistance = distance
    }
  }
  return best
}

const inventoryItems = (bot) => (typeof bot?.inventory?.items === 'function' ? bot.inventory.items() : [])

const bestItem = (bot, pattern, score) => {
  const items = inventoryItems(bot).filter(item => pattern.test(item.name))
  if (!items.length) return null
  return items.sort((a, b) => score(b) - score(a))[0]
}

const equip = async (bot, item, destination = 'hand') => {
  if (!item || typeof bot?.equip !== 'function') return false
  try {
    await bot.equip(item, destination)
    return true
  } catch {
    return false
  }
}

const armMacro = {
  armor: [
    [/helmet/, 'head'],
    [/chestplate/, 'torso'],
    [/leggings/, 'legs'],
    [/boots/, 'feet'],
  ],
}

const armorScore = (item) => {
  const table = [
    [/netherite/, 6],
    [/diamond/, 5],
    [/iron/, 4],
    [/chainmail|golden/, 3],
    [/leather/, 1],
  ]
  return table.reduce((score, [pattern, value]) => (pattern.test(item.name) ? value : score), 0)
}

const weaponScore = (item) => {
  const table = [
    [/netherite_sword/, 8],
    [/diamond_sword/, 7],
    [/iron_sword/, 6],
    [/stone_sword/, 4],
    [/wooden_sword|golden_sword/, 2],
  ]
  return table.reduce((score, [pattern, value]) => (pattern.test(item.name) ? value : score), 0)
}

const foodScore = (item) => {
  const table = [
    [/golden_carrot|cooked_beef/, 8],
    [/cooked_porkchop|cooked_mutton/, 7],
    [/bread|cooked_chicken|cooked_rabbit/, 6],
    [/apple|carrot|baked_potato/, 4],
    [/.*/, 1],
  ]
  return table.reduce((score, [pattern, value]) => (pattern.test(item.name) ? value : score), 0)
}

const FOOD = /^(?!rotten_flesh|spider_eye|poisonous_potato|pufferfish|suspicious_stew).*(apple|bread|carrot|potato|beef|porkchop|chicken|mutton|rabbit|cod|salmon|melon|berries|cookie|cake|pumpkin_pie|stew)$/

const arrowVector = (from, to) => {
  const dx = to.x - from.x
  const dz = to.z - from.z
  return { yaw: Math.atan2(-dx, dz), distance: Math.hypot(dx, dz) }
}

/** @type {Record<string, { onActivate?: Function, onDeactivate?: Function, onTick?: Function }>} */
export const BEHAVIOURS = {
  // -------------------------------------------------------------------------
  // movement
  // -------------------------------------------------------------------------
  sprint: {
    onActivate: safe((module) => {
      getBot()?.setControlState?.('sprint', true)
    }),
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.setControlState) return
      const stationary = !bot.entity?.velocity || Math.hypot(bot.entity.velocity.x, bot.entity.velocity.z) < 0.01
      if (stationary && !module.settings.bool('sprint-while-stationary', false)) return
      if (module.settings.bool('unsprint-in-water', true) && bot.entity?.isInWater) {
        bot.setControlState('sprint', false)
        return
      }
      bot.setControlState('sprint', true)
    }),
    onDeactivate: safe(() => {
      getBot()?.setControlState?.('sprint', false)
    }),
  },

  sneak: {
    onActivate: safe((module) => {
      if (module.settings.string('mode', 'Vanilla') !== 'Vanilla') return
      getBot()?.setControlState?.('sneak', true)
    }),
    onDeactivate: safe(() => {
      getBot()?.setControlState?.('sneak', false)
    }),
  },

  'auto-walk': {
    onActivate: safe(() => {
      getBot()?.setControlState?.('forward', true)
    }),
    onDeactivate: safe(() => {
      getBot()?.setControlState?.('forward', false)
    }),
  },

  'auto-jump': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity || !bot.setControlState) return
      if (!bot.entity.onGround) return
      const yaw = bot.entity.yaw ?? 0
      const ahead = bot.entity.position?.offset?.(Math.sin(yaw) * 0.6, 0, Math.cos(yaw) * 0.6)
      const block = ahead && bot.blockAt?.(ahead)
      const blocked = block && block.boundingBox === 'block'
      if (blocked || module.settings.bool('always-jump', false)) {
        bot.setControlState('jump', true)
        setTimeout(() => bot.setControlState?.('jump', false), 200)
      }
    }),
  },

  // -------------------------------------------------------------------------
  // combat
  // -------------------------------------------------------------------------
  'kill-aura': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity || !bot.attack) return
      const range = module.settings.number('range', module.settings.number('target-range', 4.5))
      const target = nearestAttackable(bot, range)
      if (!target) return
      const delay = module.settings.number('attack-delay', module.settings.number('delay', 100))
      const now = Date.now()
      if (now - (module.runtime.lastAttack ?? 0) < delay) return
      module.runtime.lastAttack = now
      // Meteor rotates server-side; the bot can look the same way.
      if (module.settings.bool('rotate', true)) {
        const { yaw } = arrowVector(bot.entity.position, target.position)
        bot.look?.(yaw, 0, false)
      }
      bot.attack(target)
    }),
  },

  'auto-armor': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.inventory) return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 1000) return
      module.runtime.lastRun = now
      for (const [pattern, destination] of armMacro.armor) {
        const current = bot.inventory.slots?.[destination === 'head' ? 5 : destination === 'torso' ? 6 : destination === 'legs' ? 7 : 8]
        const currentScore = current ? armorScore(current) : -1
        const candidate = bestItem(bot, pattern, armorScore)
        if (candidate && armorScore(candidate) > currentScore) void equip(bot, candidate, destination)
      }
    }),
  },

  'auto-weapon': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.inventory || !bot.heldItem) return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 500) return
      module.runtime.lastRun = now
      const heldScore = weaponScore(bot.heldItem)
      const candidate = bestItem(bot, /_sword$|_axe$/, weaponScore)
      if (candidate && weaponScore(candidate) > heldScore && heldScore >= 0) void equip(bot, candidate, 'hand')
    }),
  },

  'auto-totem': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.inventory) return
      const health = bot.health ?? 20
      const threshold = module.settings.number('health', 16)
      if (health > threshold) return
      const offhand = bot.inventory.slots?.[45]
      if (offhand?.name === 'totem_of_undying') return
      const totem = inventoryItems(bot).find(item => item.name === 'totem_of_undying')
      if (totem) void equip(bot, totem, 'off-hand')
    }),
  },

  'auto-log': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot || typeof bot.quit !== 'function') return
      const health = bot.health ?? 20
      if (health > module.settings.number('health', 6)) return
      bot.quit?.('AutoLog')
      module.disable()
    }),
  },

  // -------------------------------------------------------------------------
  // player
  // -------------------------------------------------------------------------
  'auto-eat': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity || typeof bot.consume !== 'function') return
      const food = bot.food ?? 20
      if (food > module.settings.number('hunger-threshold', 16)) return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 1500) return
      module.runtime.lastRun = now
      const item = bestItem(bot, FOOD, foodScore)
      if (!item) return
      void equip(bot, item, 'hand').then((equipped) => {
        if (equipped) bot.consume?.()
      })
    }),
  },

  'auto-respawn': {
    onActivate: safe(() => {
      const bot = getBot()
      if (!bot?._client) return
      bot.on?.('death', () => {
        bot._client.write?.('client_command', { actionId: 0 })
      })
    }),
  },

  'anti-afk': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity) return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 3000) return
      module.runtime.lastRun = now
      if (module.settings.bool('spin', true)) bot.look?.((bot.entity.yaw ?? 0) + (Math.random() - 0.5) * 0.4, bot.entity.pitch ?? 0, false)
      if (module.settings.bool('jump', false) && bot.entity.onGround) {
        bot.setControlState?.('jump', true)
        setTimeout(() => bot.setControlState?.('jump', false), 150)
      }
      if (module.settings.bool('swing', false)) bot.swingArm?.('right')
    }),
  },

  'auto-clicker': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity) return
      // Meteor counts the click delay in ticks.
      const interval = Math.max(1, module.settings.number('delay-left', 2)) * 50
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < interval) return
      module.runtime.lastRun = now
      const target = nearestAttackable(bot, module.settings.number('range', 4))
      if (target) bot.attack?.(target)
      else bot.swingArm?.('left')
    }),
  },

  // -------------------------------------------------------------------------
  // world
  // -------------------------------------------------------------------------
  'auto-shearer': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity || typeof bot.activateEntity !== 'function') return
      const sheep = bot.nearestEntity?.(entity => entity?.name?.includes?.('sheep') && entity.metadata)
      if (!sheep) return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 1000) return
      module.runtime.lastRun = now
      const shears = inventoryItems(bot).find(item => item.name === 'shears')
      if (!shears) return
      void equip(bot, shears, 'hand').then(() => bot.activateEntity?.(sheep))
    }),
  },

  'auto-breed': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity || typeof bot.activateEntity !== 'function') return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 1200) return
      module.runtime.lastRun = now
      const food = inventoryItems(bot).find(item => /wheat$|carrot|potato|beetroot|seeds|apple|golden_carrot/.test(item.name))
      if (!food) return
      const animal = bot.nearestEntity?.(entity => entity?.name && /cow|sheep|pig|chicken|rabbit|horse|llama|wolf|cat|parrot/.test(entity.name))
      if (!animal) return
      void equip(bot, food, 'hand').then(() => bot.activateEntity?.(animal))
    }),
  },

  'auto-mount': {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot?.entity || typeof bot.activateEntity !== 'function') return
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < 1500) return
      module.runtime.lastRun = now
      if (bot.vehicle) return
      const mount = bot.nearestEntity?.(entity => entity?.name && /boat|minecart|horse|pig|strider|camel/.test(entity.name) && distanceTo(entity.position, bot.entity.position) < 4)
      if (mount) bot.activateEntity(mount)
    }),
  },

  'auto-fish': {
    onTick: safe((module) => {
      const bot = getBot()
      if (typeof bot?.fish !== 'function') return
      if (module.runtime.fishing) return
      module.runtime.fishing = true
      void bot.fish()
        .catch(() => {})
        .finally(() => {
          module.runtime.fishing = false
        })
    }),
  },

  // -------------------------------------------------------------------------
  // misc
  // -------------------------------------------------------------------------
  spam: {
    onTick: safe((module) => {
      const bot = getBot()
      if (!bot || typeof bot.chat !== 'function') return
      // Meteor counts the delay in ticks and keeps the lines in `messages`.
      const delay = Math.max(1, module.settings.number('delay', 20)) * 50
      const now = Date.now()
      if (now - (module.runtime.lastRun ?? 0) < delay) return
      const messages = module.settings.get('messages')
      const message = Array.isArray(messages) && messages.length
        ? messages[module.settings.bool('randomise', false) ? Math.floor(Math.random() * messages.length) : 0]
        : ''
      if (!message) return
      module.runtime.lastRun = now
      bot.chat(message)
    }),
  },

  'auto-reconnect': {
    onActivate: safe(() => {
      const bot = getBot()
      if (!bot?.on) return
      bot.on('end', () => {
        const location = globalThis.location
        if (!location?.href || typeof location.assign !== 'function') return
        const target = new URL(location.href)
        target.searchParams.set('autoConnect', '1')
        location.assign(target.toString())
      })
    }),
  },

  'packet-logger': {
    onActivate: safe((module) => {
      const bot = getBot()
      if (!bot?._client) return
      module.runtime.onPacket = (data, meta) => {
        // `data` is the packet body, `meta.name` its name.
        console.log('[meteorclient] packet', meta?.name, data)
      }
      bot._client.on?.('packet', module.runtime.onPacket)
    }),
    onDeactivate: safe((module) => {
      const bot = getBot()
      if (!bot?._client || !module.runtime.onPacket) return
      bot._client.removeListener?.('packet', module.runtime.onPacket)
      module.runtime.onPacket = null
    }),
  },

  notifier: {
    onActivate: safe((module) => {
      const bot = getBot()
      if (!bot?.on) return
      module.runtime.onJoined = (player) => console.log('[meteorclient] joined', player?.username)
      module.runtime.onLeft = (player) => console.log('[meteorclient] left', player?.username)
      bot.on('playerJoined', module.runtime.onJoined)
      bot.on('playerLeft', module.runtime.onLeft)
    }),
    onDeactivate: safe((module) => {
      const bot = getBot()
      if (!bot?.removeListener) return
      if (module.runtime.onJoined) bot.removeListener('playerJoined', module.runtime.onJoined)
      if (module.runtime.onLeft) bot.removeListener('playerLeft', module.runtime.onLeft)
      module.runtime.onJoined = null
      module.runtime.onLeft = null
    }),
  },
}

/** Meteor's module name (or its alias) to the behaviour that ports it. */
export const behaviourFor = (module) => BEHAVIOURS[module.name] ?? null

/** True when this client gives the module something to hook into. */
export const isAvailable = (module) => Boolean(behaviourFor(module))

