import { expect, it } from 'vitest'
import { BoundedTerminalBuffer } from '../src/main/bounded-buffer'
import { isTerminalReply } from '../src/renderer/src/terminal-replies'

it('keeps the longest complete UTF-8 suffix after each wrap', () => {
  for (const limit of [1, 2, 3, 4, 5, 7, 13, 32, 67, 129]) {
    const buffer = new BoundedTerminalBuffer(limit)
    let expected = ''
    for (let i = 0; i < 180; i++) {
      const chunk = [
        'a',
        '中文',
        '🙂',
        'é',
        '\x1b[31m',
        'b'.repeat(33),
        '你好😊',
        '\r\n',
      ][i % 8]
      buffer.append(chunk)
      const chars = Array.from(expected + chunk)
      while (Buffer.byteLength(chars.join('')) > limit) chars.shift()
      expected = chars.join('')
      expect(buffer.size).toBe(Buffer.byteLength(expected))
      expect(buffer.toString()).toBe(expected)
      expect(buffer.toString()).toBe(expected)
    }
    buffer.clear()
    expect(buffer.size).toBe(0)
    expect(buffer.toString()).toBe('')
  }
})
it('grows before wrapping and handles many small writes and oversized chunks', () => {
  const b = new BoundedTerminalBuffer(16001)
  for (let i = 0; i < 50000; i++) b.append('x')
  expect(b.toString()).toBe('x'.repeat(16001))
  b.append('你'.repeat(6000))
  expect(b.toString()).toBe('你'.repeat(5333))
  b.append('abc')
  expect(b.toString()).toBe('你'.repeat(5332) + 'abc')
})
it('separates xterm responses from keyboard input and paste', () => {
  for (const reply of [
    '[0n',
    '[I',
    '[O',
    '[?1;2c',
    '[>0;276;0c',
    '[12;44R',
    '[?1;1R',
    '[?7;1$y',
    '[8;34;99t',
    ']10;rgb:ffff/ffff/ffff\x1b\\',
    'P1$r0m\x1b\\',
  ]) {
    expect(isTerminalReply('\x1b' + reply)).toBe(true)
  }
  for (const input of [
    '\r',
    '\x03',
    '中文',
    '\x1b[A',
    '\x1b[200~abc\x1b[201~',
    '\x1bOP',
    '\x1bx',
    '\x1b[0nhello',
  ]) {
    expect(isTerminalReply(input)).toBe(false)
  }
})
