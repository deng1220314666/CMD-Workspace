// Grow on demand. Only a full ring can wrap, so growth never has to unwrap it.
export class BoundedTerminalBuffer {
  private bytes = Buffer.alloc(0)
  private head = 0
  private byteLength = 0
  private cached?: string

  constructor(private readonly maxBytes: number) {
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1)
      throw new Error('maxBytes must be positive')
  }

  append(data: string): void {
    if (!data) return
    this.cached = undefined
    const length = Buffer.byteLength(data)
    const required = Math.min(this.maxBytes, this.byteLength + length)
    if (required > this.bytes.length) {
      const next = Buffer.alloc(
        Math.min(
          this.maxBytes,
          Math.max(4096, this.bytes.length * 2, required),
        ),
      )
      this.bytes.copy(next, 0, 0, this.byteLength)
      this.bytes = next
    }

    const capacity = this.bytes.length
    if (length >= capacity) {
      const input = Buffer.from(data)
      input.copy(this.bytes, 0, length - capacity)
      this.head = 0
      this.byteLength = capacity
    } else {
      const end = (this.head + this.byteLength) % capacity
      if (end + length <= capacity) this.bytes.write(data, end)
      else {
        const input = Buffer.from(data)
        const copied = input.copy(this.bytes, end)
        input.copy(this.bytes, 0, copied)
      }
      const overflow = Math.max(0, this.byteLength + length - capacity)
      this.head = (this.head + overflow) % capacity
      this.byteLength = required
    }
    // A byte limit can cut through the oldest code point.
    while (this.byteLength > 0 && (this.bytes[this.head] & 0xc0) === 0x80) {
      this.head = (this.head + 1) % capacity
      this.byteLength--
    }
  }

  clear(): void {
    this.bytes = Buffer.alloc(0)
    this.head = this.byteLength = 0
    this.cached = undefined
  }

  toString(): string {
    if (this.cached !== undefined) return this.cached
    const end = this.head + this.byteLength
    if (end <= this.bytes.length)
      this.cached = this.bytes.toString('utf8', this.head, end)
    else {
      const ordered = Buffer.allocUnsafe(this.byteLength)
      const copied = this.bytes.copy(ordered, 0, this.head)
      this.bytes.copy(ordered, copied, 0, end - this.bytes.length)
      this.cached = ordered.toString()
    }
    return this.cached
  }
  get size() {
    return this.byteLength
  }
}
