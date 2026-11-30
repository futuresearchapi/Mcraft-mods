//@ts-check
// MD5 (RFC 1321). Only needed for offline-mode player UUIDs: Java's
// `UUID.nameUUIDFromBytes` is an MD5 name-based (version 3) UUID. WebCrypto has no MD5 and the
// browser bundle cannot import `node:crypto`, so this is a plain-JS implementation like the
// Ed25519 and SHA3-224 code in this folder.

const SHIFTS = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]

const CONSTANTS = new Int32Array(64)
for (let i = 0; i < 64; i += 1) {
  CONSTANTS[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) | 0
}

/** @param {number} value @param {number} count */
const rotateLeft = (value, count) => (value << count) | (value >>> (32 - count))

/**
 * @param {Uint8Array} bytes
 * @returns {Uint8Array} the 16-byte digest
 */
export const md5 = (bytes) => {
  const bitLength = bytes.length * 8
  const padded = new Uint8Array((((bytes.length + 8) >>> 6) + 1) * 64)
  padded.set(bytes)
  padded[bytes.length] = 0x80

  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, bitLength >>> 0, true)
  view.setUint32(padded.length - 4, Math.floor(bitLength / 0x100000000), true)

  let a0 = 0x67452301
  let b0 = 0xefcdab89 | 0
  let c0 = 0x98badcfe | 0
  let d0 = 0x10325476

  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = new Int32Array(16)
    for (let i = 0; i < 16; i += 1) words[i] = view.getInt32(offset + i * 4, true)

    let a = a0
    let b = b0
    let c = c0
    let d = d0

    for (let i = 0; i < 64; i += 1) {
      let f
      let g
      if (i < 16) {
        f = (b & c) | (~b & d)
        g = i
      } else if (i < 32) {
        f = (d & b) | (~d & c)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = b ^ c ^ d
        g = (3 * i + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * i) % 16
      }

      const temp = d
      d = c
      c = b
      const sum = (a + f + CONSTANTS[i] + words[g]) | 0
      b = (b + rotateLeft(sum, SHIFTS[i])) | 0
      a = temp
    }

    a0 = (a0 + a) | 0
    b0 = (b0 + b) | 0
    c0 = (c0 + c) | 0
    d0 = (d0 + d) | 0
  }

  const digest = new Uint8Array(16)
  const digestView = new DataView(digest.buffer)
  digestView.setInt32(0, a0, true)
  digestView.setInt32(4, b0, true)
  digestView.setInt32(8, c0, true)
  digestView.setInt32(12, d0, true)
  return digest
}
