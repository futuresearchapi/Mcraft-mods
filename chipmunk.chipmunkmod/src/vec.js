//@ts-check
// ---------------------------------------------------------------------------
// vec3-compatible points
//
// mineflayer passes whatever it is given straight to prismarine-world, which
// calls methods on it: `getBlock(pos)` does `block.position = pos.floored()`.
// A plain `{ x, y, z }` therefore throws `floored is not a function` inside the
// bundled client, even though the coordinates are fine. Everything handed to
// `bot.blockAt` or `bot.placeBlock` goes through `vec()`.
// ---------------------------------------------------------------------------

export class Vec3 {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  constructor(x = 0, y = 0, z = 0) {
    this.x = x
    this.y = y
    this.z = z
  }

  clone() {
    return new Vec3(this.x, this.y, this.z)
  }

  set(x, y, z) {
    this.x = x
    this.y = y
    this.z = z
    return this
  }

  /** vec3's mutating helpers, used by prismarine/mineflayer code. */
  add(other) {
    this.x += other.x
    this.y += other.y
    this.z += other.z
    return this
  }

  subtract(other) {
    this.x -= other.x
    this.y -= other.y
    this.z -= other.z
    return this
  }

  multiply(other) {
    this.x *= other.x
    this.y *= other.y
    this.z *= other.z
    return this
  }

  divide(other) {
    this.x /= other.x
    this.y /= other.y
    this.z /= other.z
    return this
  }

  floor() {
    this.x = Math.floor(this.x)
    this.y = Math.floor(this.y)
    this.z = Math.floor(this.z)
    return this
  }

  round() {
    this.x = Math.round(this.x)
    this.y = Math.round(this.y)
    this.z = Math.round(this.z)
    return this
  }

  update(other) {
    this.x = other.x ?? this.x
    this.y = other.y ?? this.y
    this.z = other.z ?? this.z
    return this
  }

  /** @param {number} x @param {number} y @param {number} z */
  offset(x = 0, y = 0, z = 0) {
    return new Vec3(this.x + x, this.y + y, this.z + z)
  }

  plus(other) {
    return new Vec3(this.x + other.x, this.y + other.y, this.z + other.z)
  }

  minus(other) {
    return new Vec3(this.x - other.x, this.y - other.y, this.z - other.z)
  }

  scaled(scalar) {
    return new Vec3(this.x * scalar, this.y * scalar, this.z * scalar)
  }

  translate(x = 0, y = 0, z = 0) {
    this.x += x
    this.y += y
    this.z += z
    return this
  }

  floored() {
    return new Vec3(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z))
  }

  abs() {
    return new Vec3(Math.abs(this.x), Math.abs(this.y), Math.abs(this.z))
  }

  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z)
  }

  distanceTo(other) {
    const dx = this.x - other.x
    const dy = this.y - other.y
    const dz = this.z - other.z
    return Math.sqrt(dx * dx + dy * dy + dz * dz)
  }

  equals(other) {
    return this.x === other.x && this.y === other.y && this.z === other.z
  }

  dot(other) {
    return this.x * other.x + this.y * other.y + this.z * other.z
  }

  toArray() {
    return [this.x, this.y, this.z]
  }

  toString() {
    return `(${this.x}, ${this.y}, ${this.z})`
  }
}

/**
 * A point with vec3 methods, so it survives mineflayer/prismarine-world.
 * @param {number} x
 * @param {number} y
 * @param {number} z
 */
export const vec = (x = 0, y = 0, z = 0) => new Vec3(x, y, z)
