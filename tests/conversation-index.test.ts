import { it, expect, vi, afterEach, beforeEach } from 'vitest'
import type { Terminal } from '@xterm/xterm'
import {
  ConversationIndex,
  submissionType,
  type ConversationPoint,
} from '../src/renderer/src/conversation-index'

function fixture() {
  let echo = 'cmd> '
  let items: ConversationPoint[] = []
  const buffer = {
    type: 'normal',
    baseY: 0,
    cursorX: 5,
    cursorY: 0,
    length: 4,
    getLine: (row: number) => ({
      isWrapped: row === 1,
      translateToString: (trim: boolean, _?: number, end?: number) =>
        row === 0
          ? echo.slice(0, end)
          : row === 1 && echo.length > 5
            ? ' rest'
            : '',
    }),
  }
  const terminal = {
    buffer: { active: buffer },
    registerMarker: () => {
      const events: Array<() => void> = []
      return {
        line: 0,
        isDisposed: false,
        onDispose(fn: () => void) {
          events.push(fn)
        },
        dispose() {
          this.isDisposed = true
          events.forEach((fn) => fn())
        },
      }
    },
  }
  const index = new ConversationIndex(
    terminal as unknown as Terminal,
    (points) => (items = points),
  )
  return {
    index,
    items: () => items,
    show: (text: string) => {
      echo = 'cmd> ' + text
    },
  }
}
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())
it('captures the first echoed row and wrapped continuation despite late echo', () => {
  const { index, items, show } = fixture()
  index.input('secret')
  index.input('\r')
  show('visible')
  vi.advanceTimersByTime(150)
  expect(items()[0].preview).toBe('visible rest')
  expect(index.locate(items()[0])).toBe(0)
  show('different')
  expect(index.locate(items()[0])).toBe(-1)
  items()[0].marker.dispose()
  expect(items()).toEqual([])
})
it('does not store raw input, empty or cancelled submissions', () => {
  const { index, items } = fixture()
  index.input('\r')
  index.input('private')
  index.input('\r')
  index.input('cancelled')
  index.input('\x03')
  index.input('\r')
  vi.advanceTimersByTime(150)
  expect(items()).toEqual([])
  expect(submissionType('\x1b[200~a\rb\x1b[201~')).toBe('edit')
  expect(submissionType('\x1b[1;2R')).toBe('ignore')
})
it('bounds history and clears pending updates independently', () => {
  const a = fixture(),
    b = fixture()
  for (let i = 0; i < 126; i++) {
    a.index.input('x')
    a.show(String(i))
    a.index.input('\r')
    vi.advanceTimersByTime(150)
  }
  expect(a.items()).toHaveLength(120)
  expect(a.items()[0].number).toBe(7)
  b.index.input('x')
  b.show('pending')
  b.index.input('\r')
  b.index.clear()
  vi.advanceTimersByTime(150)
  expect(b.items()).toEqual([])
  a.index.clear()
  expect(a.items()).toEqual([])
})
