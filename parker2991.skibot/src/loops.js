//@ts-check
import { coreRunOrChat } from './commandCore.js'
import { state } from './state.js'
import { addTimer } from './timers.js'

// ---------------------------------------------------------------------------
// command loops
//
// Port of CloopModule: `Executor.scheduleAtFixedRate(() -> core.runCommand(command))`.
// Like SkiBot, the loop goes through the core; when the core cannot run it the
// loop falls back to a chat command.
// ---------------------------------------------------------------------------

/**
 * @param {string} command
 * @param {number} interval
 */
export const addLoop = (command, interval) => {
  const text = command.replace(/^\//, '')
  const id = state.loops.length
  const timer = setInterval(() => {
    if (state.finished) return
    coreRunOrChat(text)
  }, interval)
  state.loops.push({ command: text, interval, timer })
  addTimer(timer, false)
  return id
}

/** @param {number} id */
export const removeLoop = (id) => {
  const loop = state.loops[id]
  if (!loop) return false
  clearInterval(loop.timer)
  state.loops.splice(id, 1)
  return true
}

export const clearLoops = () => {
  for (const loop of state.loops) clearInterval(loop.timer)
  state.loops = []
}
