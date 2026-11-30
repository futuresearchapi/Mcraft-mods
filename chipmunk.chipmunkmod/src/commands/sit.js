//@ts-check
import { registerCommand } from './registry.js'
import { getBot, printChat, printError, sendCommand } from '../output.js'

// Sit on an invisible interaction entity, the way plobot's sit plugin does it: summon the entity
// where the player stands, then make them ride it. `.sit stop` dismounts and removes the mount
// again. The entity is tagged per player, so two people sitting at once do not fight over the same
// mount. Needs op (or a server that allows `/summon` and `/ride`).

const NAME = /^[A-Za-z0-9_]{1,16}$/

/** @param {string} name */
const tagFor = (name) => `chipmunkmod_sit_${name.toLowerCase()}`

export const registerSitCommand = () => {
  registerCommand('sit', '.sit [player|stop]', 'Sit on an invisible interaction entity', (raw, args) => {
    const asked = (args[0] ?? '').trim()
    const stop = asked.toLowerCase() === 'stop'
    const target = stop
      ? (args[1] ?? '').trim() || getBot()?.username || ''
      : asked || getBot()?.username || ''

    if (!target) return printError('No target.')
    if (!NAME.test(target)) return printError('That is not a Minecraft name.')

    const tag = tagFor(target)
    if (stop) {
      sendCommand(`ride ${target} dismount`)
      sendCommand(`execute at ${target} run kill @e[type=minecraft:interaction,tag=${tag},limit=1,sort=nearest]`)
      return printChat(`${target} is up.`)
    }

    sendCommand(`execute at ${target} run summon minecraft:interaction ~ ~ ~ {Tags:["${tag}"],width:0.0f,height:0.0f}`)
    sendCommand(`execute at ${target} run ride ${target} mount @e[type=minecraft:interaction,tag=${tag},limit=1,sort=nearest]`)
    return printChat(`${target} sits.`)
  })
}
