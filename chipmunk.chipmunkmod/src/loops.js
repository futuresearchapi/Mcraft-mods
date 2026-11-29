//@ts-check
import { coreRun } from './commandCore.js'
import { sendCommand } from './output.js'
import { state } from './state.js'
import { addTimer } from './timers.js'

// ---------------------------------------------------------------------------
// command loops
//
// Port of CommandLoopManager.CommandLoop: the timer runs the command through
// CommandCore.INSTANCE.run. When the core is unavailable the loop falls back to
// a chat command (the Fabric mod has no such state).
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
    if (coreRun(text)) return
    sendCommand(text)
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
