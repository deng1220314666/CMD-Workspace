import { expect, test, vi } from 'vitest'
import {
  MouseClipboardGesture,
  mousePasteText,
} from '../src/renderer/src/terminal-clipboard'

test('one press handles duplicate context and native paste events only once', () => {
  const gesture = new MouseClipboardGesture()
  expect(gesture.claim(100)).toBe(true)
  expect(gesture.claim(101)).toBe(false)
  expect(gesture.handled(102)).toBe(true)
  expect(gesture.handled(800)).toBe(false)
})
test('a new press or another pane remains independent', () => {
  const pane = new MouseClipboardGesture()
  expect(pane.claim(1)).toBe(true)
  pane.reset()
  expect(pane.claim(1)).toBe(true)
  expect(new MouseClipboardGesture().claim(1)).toBe(true)
})
test('a mouse paste does not submit a copied single line', () => {
  const ask = vi.fn(() => true)
  for (const end of ['', '\n', '\r', '\r\n', '\r\n\r\n'])
    expect(mousePasteText('  echo 你好 ' + end, false, ask)).toBe(
      '  echo 你好 ',
    )
  expect(mousePasteText('\r\n', false, ask)).toBe('')
  expect(ask).not.toHaveBeenCalled()
})
test('multiple commands require confirmation and intentionally repeated lines stay intact', () => {
  const lines = 'echo one\r\necho one\r\n'
  expect(mousePasteText(lines, false, () => false)).toBe('')
  expect(mousePasteText(lines, false, () => true)).toBe(lines)
  expect(mousePasteText(lines, true, () => false)).toBe(lines)
})
