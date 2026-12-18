import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { TurnDetector } from '../src/main/turn-detector'
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})
it.each([
  ['确认是否继续 [Y/n]', 'confirm'],
  ['Error: denied', 'error'],
  ['Waiting for input', 'input'],
  ['回复已完成', 'complete'],
])('detects stable %s', (text, kind) => {
  const emit = vi.fn()
  const d = new TurnDetector(emit, 10, {
    statusAlerts: true,
    pauseAlerts: true,
  })
  d.input('\r')
  d.output('\x1b[32m' + text.slice(0, 3))
  d.output(text.slice(3) + '\x1b[0m')
  vi.advanceTimersByTime(799)
  expect(emit).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(emit.mock.calls).toEqual([[kind]])
})
it('distinguishes a pause, resets on new output and prioritizes completion', () => {
  const emit = vi.fn()
  const d = new TurnDetector(emit, 10, {
    statusAlerts: true,
    pauseAlerts: true,
  })
  d.input('\r')
  d.output('a'.repeat(160))
  vi.advanceTimersByTime(9500)
  d.output('more')
  vi.advanceTimersByTime(9900)
  expect(emit).not.toHaveBeenCalled()
  vi.advanceTimersByTime(100)
  d.input('\r')
  d.output('b'.repeat(180))
  d.signal()
  d.signal()
  vi.advanceTimersByTime(12000)
  expect(emit.mock.calls).toEqual([['paused'], ['complete']])
})
it('ignores startup, shell returns, cancellation and resets', () => {
  const emit = vi.fn()
  const d = new TurnDetector(emit, 3, { statusAlerts: true, pauseAlerts: true })
  d.output('Error: ignored')
  for (const action of [
    '\r\nC:\\work>',
    '\r\nPS D:\\dir> ',
    'cancel',
    'reset',
  ]) {
    d.input('\r')
    d.output('x'.repeat(8192))
    if (action === 'cancel') d.input('\x03')
    else if (action === 'reset') d.reset()
    else d.output(action)
    vi.advanceTimersByTime(4000)
  }
  expect(emit).not.toHaveBeenCalled()
})
it('handles fragmented terminal events without publishing payloads or progress', () => {
  const emit = vi.fn()
  const d = new TurnDetector(emit, 3)
  d.output('\x1b]9;4;1;30\x07\x1b]0;title\x07\x07')
  d.output('\x1b]777;not')
  d.output('ify;Response complete;private\x1b')
  d.output('\\')
  d.input('\r')
  d.output('\x1b]9;private\x07')
  expect(emit.mock.calls).toEqual([['complete']])
})

it('keeps routine output, errors, unknown OSC and pauses silent by default', () => {
  const notify = vi.fn()
  const detector = new TurnDetector(notify, 3)
  for (const msg of [
    'x'.repeat(500),
    'Error: failed',
    '[Y/n]',
    'Waiting for input',
    'Task completed',
    '任务已完成',
    '\x1b]777;notify;build;Response complete\x07',
    '\x1b]9;update\x07',
  ]) {
    detector.input('\r')
    vi.advanceTimersByTime(1100)
    detector.output(msg)
    vi.advanceTimersByTime(5000)
  }
  expect(notify).not.toHaveBeenCalled()
  detector.input('\r')
  detector.output('AI 回复已完成')
  vi.advanceTimersByTime(900)
  detector.signal()
  expect(notify.mock.calls).toEqual([['complete']])
})
it('allows status prompts without enabling idle alerts', () => {
  const notify = vi.fn()
  const detector = new TurnDetector(notify, 3, {
    statusAlerts: true,
    pauseAlerts: false,
  })
  detector.input('\r')
  detector.output('x'.repeat(500))
  vi.advanceTimersByTime(4000)
  detector.output('\r\n是否继续 [y/n]')
  vi.advanceTimersByTime(1000)
  expect(notify.mock.calls).toEqual([['confirm']])
})

it('invalidates delayed notifications when a new turn starts but ignores duplicate signals', () => {
  const detector = new TurnDetector(vi.fn(), 10)
  detector.signal()
  const emitted = detector.revision
  detector.signal()
  detector.input('\x1b[0n')
  expect(detector.revision).toBe(emitted)
  detector.input('\r')
  expect(detector.revision).not.toBe(emitted)
})
