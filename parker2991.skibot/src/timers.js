//@ts-check
import { state } from './state.js'

// ---------------------------------------------------------------------------
// timers
// ---------------------------------------------------------------------------

/**
 * @param {any} timer
 * @param {boolean} [track] false for loops that own their own lifetime
 */
export const addTimer = (timer, track = true) => {
  if (track) state.timers.add(timer)
  return timer
}

export const clearTimers = () => {
  for (const timer of state.timers) clearInterval(timer)
  state.timers.clear()
  if (state.commandTimer) clearTimeout(state.commandTimer)
  state.commandTimer = null
}
