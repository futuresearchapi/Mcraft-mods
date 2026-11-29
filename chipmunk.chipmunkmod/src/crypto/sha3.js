//@ts-check

// ---------------------------------------------------------------------------
// SHA3-224 (WebCrypto has no SHA-3, and the key hash has to match chat-attestation)
// ---------------------------------------------------------------------------

const MASK_64 = 0xffffffffffffffffn

const KECCAK_ROUND_CONSTANTS = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
]

const KECCAK_ROTATION_OFFSETS = [
  0, 1, 62, 28, 27,
  36, 44, 6, 55, 20,
  3, 10, 43, 25, 39,
  41, 45, 15, 21, 8,
  18, 2, 61, 56, 14,
]

const rotateLeft64 = (value, shift) => {
  const amount = BigInt(shift)
  if (amount === 0n) return value
  return ((value << amount) | (value >> (64n - amount))) & MASK_64
}

/** @param {bigint[]} state */
const keccakF1600 = (state) => {
  for (let round = 0; round < 24; round++) {
    const columns = new Array(5)
    for (let x = 0; x < 5; x++) {
      columns[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20]
    }
    for (let x = 0; x < 5; x++) {
      const delta = columns[(x + 4) % 5] ^ rotateLeft64(columns[(x + 1) % 5], 1)
      for (let y = 0; y < 5; y++) state[x + 5 * y] ^= delta
    }

    const rotated = new Array(25).fill(0n)
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        rotated[y + 5 * ((2 * x + 3 * y) % 5)] = rotateLeft64(state[x + 5 * y], KECCAK_ROTATION_OFFSETS[x + 5 * y])
      }
    }

    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        state[x + 5 * y] = rotated[x + 5 * y] ^
          (~rotated[(x + 1) % 5 + 5 * y] & MASK_64 & rotated[(x + 2) % 5 + 5 * y])
      }
    }

    state[0] ^= KECCAK_ROUND_CONSTANTS[round]
  }
}

/** @param {Uint8Array} input @returns {Uint8Array} 28-byte digest */
export const sha3_224 = (input) => {
  const rate = 144
  const state = new Array(25).fill(0n)
  const paddedLength = (Math.floor(input.length / rate) + 1) * rate
  const padded = new Uint8Array(paddedLength)
  padded.set(input)
  padded[input.length] = 0x06
  padded[paddedLength - 1] |= 0x80

  for (let offset = 0; offset < paddedLength; offset += rate) {
    for (let lane = 0; lane < rate / 8; lane++) {
      let value = 0n
      for (let byte = 7; byte >= 0; byte--) value = (value << 8n) | BigInt(padded[offset + lane * 8 + byte])
      state[lane] ^= value
    }
    keccakF1600(state)
  }

  const digest = new Uint8Array(28)
  for (let i = 0; i < 28; i++) {
    digest[i] = Number((state[Math.floor(i / 8)] >> BigInt(8 * (i % 8))) & 0xffn)
  }
  return digest
}
