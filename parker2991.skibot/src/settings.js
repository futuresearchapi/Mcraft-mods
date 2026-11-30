//@ts-check
import { DEFAULT_COMMAND_PREFIX } from './constants.js'
import { state } from './state.js'

// ---------------------------------------------------------------------------
// settings helpers
// ---------------------------------------------------------------------------

export const getStringSetting = (key, fallback) => {
  const value = state?.settings?.[key]
  if (value === undefined || value === null || value === '') return fallback
  return String(value)
}

export const getBoolSetting = (key, fallback) => {
  const value = state?.settings?.[key]
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'boolean') return value
  return /^(true|on|yes|1|enabled)$/i.test(String(value))
}

export const getNumberSetting = (key, fallback, min, max) => {
  const parsed = Number.parseFloat(getStringSetting(key, String(fallback)))
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(parsed, min), max)
}

export const getCommandPrefix = () => getStringSetting('commandPrefix', DEFAULT_COMMAND_PREFIX)

export const getCommandInterval = () => getNumberSetting('commandInterval', 100, 0, 5000)
