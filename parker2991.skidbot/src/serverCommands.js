//@ts-check
import { state } from './state.js'

// ---------------------------------------------------------------------------
// server command detection
// ---------------------------------------------------------------------------

export const hasServerCommand = (name) => {
  if (!state.serverCommands) return true
  return state.serverCommands.has(name) || state.serverCommands.has(`minecraft:${name}`)
}

/** `ServerDataModule.getServerCommands`: the root node's children are the server's commands. */
export const handleDeclareCommands = (packet) => {
  try {
    const nodes = packet?.nodes
    if (!Array.isArray(nodes)) return
    const root = nodes[packet.rootIndex ?? 0]
    const children = root?.children ?? []
    /** @type {Set<string>} */
    const names = new Set()
    for (const index of children) {
      const name = nodes[index]?.name
      if (typeof name === 'string' && name) names.add(name)
    }
    state.serverCommands = names
  } catch (error) {
    console.warn('[skidbot] could not read the server command tree', error)
  }
}
