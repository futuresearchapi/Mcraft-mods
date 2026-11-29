//@ts-check

// ---------------------------------------------------------------------------
// storage helpers
// ---------------------------------------------------------------------------

export const storageGet = (key) => {
  try {
    return globalThis.localStorage?.getItem(key) ?? null
  } catch (error) {
    return null
  }
}

export const storageSet = (key, value) => {
  try {
    globalThis.localStorage?.setItem(key, value)
  } catch (error) {
    console.warn('[chipmunkmod] could not save to localStorage', error)
  }
}

const storageRemove = (key) => {
  try {
    globalThis.localStorage?.removeItem(key)
  } catch (error) {
    console.warn('[chipmunkmod] could not remove from localStorage', error)
  }
}

export const storageJson = (key, fallback) => {
  const raw = storageGet(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch (error) {
    return fallback
  }
}

export const bytesToBase64 = (bytes) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return globalThis.btoa(binary)
}

export const base64ToBytes = (text) => {
  const binary = globalThis.atob(String(text).replace(/[^A-Za-z0-9+/=]/g, ''))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export const concatBytes = (...arrays) => {
  const length = arrays.reduce((total, array) => total + array.length, 0)
  const result = new Uint8Array(length)
  let offset = 0
  for (const array of arrays) {
    result.set(array, offset)
    offset += array.length
  }
  return result
}

export const bigIntToBytesBE = (value, length) => {
  const bytes = new Uint8Array(length)
  let remaining = value
  for (let i = length - 1; i >= 0; i--) {
    bytes[i] = Number(remaining & 0xffn)
    remaining >>= 8n
  }
  return bytes
}

export const bigIntToBytesLE = (value, length) => {
  const bytes = new Uint8Array(length)
  let remaining = value
  for (let i = 0; i < length; i++) {
    bytes[i] = Number(remaining & 0xffn)
    remaining >>= 8n
  }
  return bytes
}

export const bytesToBigIntLE = (bytes) => {
  let value = 0n
  for (let i = bytes.length - 1; i >= 0; i--) value = (value << 8n) | BigInt(bytes[i])
  return value
}
