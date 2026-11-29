//@ts-check
import { sendCommand } from './output.js'
import { state } from './state.js'
import { addTimer } from './timers.js'

// ---------------------------------------------------------------------------
// command loops
// ---------------------------------------------------------------------------

export const addLoop = (command, interval) => {
  const id = state.loops.length
  const timer = setInterval(() => sendCommand(command), interval)
  state.loops.push({ command, interval, timer })
  addTimer(timer, false)
  return id
}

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
