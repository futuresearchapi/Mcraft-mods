//@ts-check
import { bigIntToBytesLE, bytesToBigIntLE, concatBytes } from '../storage.js'

// ---------------------------------------------------------------------------
// Ed25519 (RFC 8032, signing only)
// ---------------------------------------------------------------------------

const ED_P = 2n ** 255n - 19n
const ED_N = 2n ** 252n + 27742317777372353535851937790883648493n
const ED_D = 37095705934669439343138083508754565189542113879843219016388785533085940283555n
const ED_GX = 15112221349535400772501151409588531511454012693041857206046113283949847762202n
const ED_GY = 46316835694926478169428394003475163141307993866256225615783033603165251855960n
const ED_G = [ED_GX, ED_GY, 1n, (ED_GX * ED_GY) % ED_P]

const edMod = (value) => {
  const result = value % ED_P
  return result >= 0n ? result : result + ED_P
}

const edPow = (base, exponent) => {
  let result = 1n
  let b = edMod(base)
  let e = exponent
  while (e > 0n) {
    if (e & 1n) result = (result * b) % ED_P
    b = (b * b) % ED_P
    e >>= 1n
  }
  return result
}

const edInv = (value) => edPow(value, ED_P - 2n)

/** @param {bigint[]} left @param {bigint[]} right */
const edAdd = (left, right) => {
  const [x1, y1, z1, t1] = left
  const [x2, y2, z2, t2] = right
  const a = edMod((y1 - x1) * (y2 - x2))
  const b = edMod((y1 + x1) * (y2 + x2))
  const c = edMod(t1 * 2n * ED_D * t2)
  const d = edMod(z1 * 2n * z2)
  const e = b - a
  const f = d - c
  const g = d + c
  const h = b + a
  return [edMod(e * f), edMod(g * h), edMod(f * g), edMod(e * h)]
}

/** @param {bigint[]} point @param {bigint} scalar */
const edMul = (point, scalar) => {
  let result = [0n, 1n, 1n, 0n]
  let addend = point
  let remaining = scalar
  while (remaining > 0n) {
    if (remaining & 1n) result = edAdd(result, addend)
    addend = edAdd(addend, addend)
    remaining >>= 1n
  }
  return result
}

/** @param {bigint[]} point */
const edEncodePoint = (point) => {
  const [x, y, z] = point
  const inverse = edInv(z)
  const px = edMod(x * inverse)
  const py = edMod(y * inverse)
  const bytes = bigIntToBytesLE(py, 32)
  if (px & 1n) bytes[31] |= 0x80
  return bytes
}

const sha512 = async (bytes) => new Uint8Array(await globalThis.crypto.subtle.digest('SHA-512', bytes))

/** @param {Uint8Array} seed 32-byte private key seed */
export const ed25519PublicKey = async (seed) => {
  const hash = await sha512(seed)
  const scalarBytes = hash.slice(0, 32)
  scalarBytes[0] &= 248
  scalarBytes[31] &= 127
  scalarBytes[31] |= 64
  return edEncodePoint(edMul(ED_G, bytesToBigIntLE(scalarBytes)))
}

/** 2^((p-1)/4), the square root of -1 mod p, used to decode a point. */
const ED_SQRT_M1 = 19681161376707505956807079304988542015446066515923890162744021073123829784752n

/**
 * Decode a compressed Edwards point: y with x's sign bit, RFC 8032 5.1.3.
 * @param {Uint8Array} bytes
 * @returns {bigint[] | null}
 */
const edDecodePoint = (bytes) => {
  if (!(bytes instanceof Uint8Array) || bytes.length !== 32) return null
  const sign = (bytes[31] & 0x80) !== 0
  const y = bytesToBigIntLE(bytes) & ((1n << 255n) - 1n)
  if (y >= ED_P) return null

  const y2 = (y * y) % ED_P
  const numerator = edMod(y2 - 1n)
  const denominator = edMod(ED_D * y2 % ED_P + 1n)
  if (denominator === 0n) return null

  // x = u v^3 (u v^7)^((p-5)/8); x² is u/v, and sqrt(-1) covers the other root.
  const v3 = edPow(denominator, 3n)
  const v7 = edPow(denominator, 7n)
  let x = edMod(edMod(numerator * v3) * edPow(edMod(numerator * v7), (ED_P - 5n) / 8n))
  if (edMod(denominator * x % ED_P * x) !== numerator) x = edMod(x * ED_SQRT_M1)
  if (edMod(denominator * x % ED_P * x) !== numerator) return null

  if (x === 0n && sign) return null
  if ((x & 1n) !== (sign ? 1n : 0n)) x = edMod(-x)
  return [x, y, 1n, (x * y) % ED_P]
}

const edBytesEqual = (left, right) => {
  if (left.length !== right.length) return false
  for (let index = 0; index < left.length; index++) if (left[index] !== right[index]) return false
  return true
}

/**
 * Verify an Ed25519 signature (RFC 8032 5.1.7): check [S]B = R + [k]A.
 * @param {Uint8Array} publicKey 32 raw bytes
 * @param {Uint8Array} message
 * @param {Uint8Array} signature 64 bytes
 * @returns {Promise<boolean>}
 */
export const ed25519Verify = async (publicKey, message, signature) => {
  if (!(publicKey instanceof Uint8Array) || publicKey.length !== 32) return false
  if (!(signature instanceof Uint8Array) || signature.length !== 64) return false

  const s = bytesToBigIntLE(signature.slice(32))
  if (s >= ED_N) return false

  const encodedR = signature.slice(0, 32)
  const pointA = edDecodePoint(publicKey)
  const pointR = edDecodePoint(encodedR)
  if (!pointA || !pointR) return false

  const k = bytesToBigIntLE(await sha512(concatBytes(encodedR, publicKey, message))) % ED_N
  const left = edEncodePoint(edMul(ED_G, s))
  const right = edEncodePoint(edAdd(pointR, edMul(pointA, k)))
  return edBytesEqual(left, right)
}

/** @param {Uint8Array} seed @param {Uint8Array} message */
export const ed25519Sign = async (seed, message) => {
  const hash = await sha512(seed)
  const scalarBytes = hash.slice(0, 32)
  scalarBytes[0] &= 248
  scalarBytes[31] &= 127
  scalarBytes[31] |= 64
  const scalar = bytesToBigIntLE(scalarBytes)
  const publicKey = edEncodePoint(edMul(ED_G, scalar))
  const prefix = hash.slice(32)
  const r = bytesToBigIntLE(await sha512(concatBytes(prefix, message))) % ED_N
  const encodedR = edEncodePoint(edMul(ED_G, r))
  const k = bytesToBigIntLE(await sha512(concatBytes(encodedR, publicKey, message))) % ED_N
  const s = (r + k * scalar) % ED_N
  return concatBytes(encodedR, bigIntToBytesLE(s, 32))
}
