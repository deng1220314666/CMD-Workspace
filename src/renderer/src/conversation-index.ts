import type { Terminal, IBuffer, IMarker } from '@xterm/xterm'

export interface ConversationPoint {
  number: number
  marker: IMarker
  buffer: IBuffer['type']
  preview: string
}

interface Draft {
  marker: IMarker
  buffer: IBuffer['type']
  prefix: string
  before: string
}

function readLine(buffer: IBuffer, row: number) {
  let text = buffer.getLine(row)?.translateToString(true) ?? ''
  for (let i = 1; i < 12 && text.length < 240; i++) {
    const next = buffer.getLine(row + i)
    if (!next?.isWrapped) break
    text += next.translateToString(true)
  }
  return text
}

export function submissionType(data: string) {
  if (data.includes('\x03') || data.includes('\x04')) return 'cancel'
  if (data.startsWith('\x1b[200~')) return 'edit'
  if (data.includes('\r') || data.includes('\n')) return 'submit'
  if (
    data === '\x1b[A' ||
    data === '\x1b[B' ||
    data === '\t' ||
    (data.charCodeAt(0) >= 32 && data !== '\x7f')
  )
    return 'edit'
  return 'ignore'
}

// Read only echoed cells. Never use the contents of an input event as a label.
export class ConversationIndex {
  private draft?: Draft
  private points: ConversationPoint[] = []
  private serial = 0
  private pending = new Map<Draft, ReturnType<typeof setTimeout>>()
  private disposed = false
  constructor(
    private terminal: Terminal,
    private update: (items: ConversationPoint[]) => void,
  ) {}
  private start() {
    const b = this.terminal.buffer.active
    const row = b.baseY + b.cursorY
    const marker = this.terminal.registerMarker(0)
    if (!marker) return
    return {
      marker,
      buffer: b.type,
      prefix: b.getLine(row)?.translateToString(false, 0, b.cursorX) ?? '',
      before: readLine(b, row),
    }
  }
  input(data: string) {
    const type = submissionType(data)
    if (type === 'ignore') return
    if (type === 'cancel') {
      this.draft?.marker.dispose()
      this.draft = undefined
      return
    }
    if (type === 'edit') {
      if (!this.draft || this.draft.marker.isDisposed) this.draft = this.start()
      return
    }
    const draft =
      this.draft ??
      (data.trim() && !data.startsWith('\x1b') ? this.start() : undefined)
    this.draft = undefined
    if (!draft) return
    const initial = this.preview(draft)
    // ConPTY may echo the last keystrokes a frame after Enter.
    const timer = setTimeout(() => {
      this.pending.delete(draft)
      if (this.disposed) return
      const final = this.preview(draft)
      const preview = initial && !final.startsWith(initial) ? initial : final
      if (!preview || (draft.marker.isDisposed && draft.buffer === 'normal')) {
        draft.marker.dispose()
        return
      }
      const point = {
        number: ++this.serial,
        marker: draft.marker,
        buffer: draft.buffer,
        preview,
      }
      this.points.push(point)
      if (point.buffer === 'normal')
        point.marker.onDispose(() => {
          if (this.disposed || !this.points.includes(point)) return
          this.points = this.points.filter((p) => p !== point)
          this.update([...this.points])
        })
      if (this.points.length > 120) this.points.shift()?.marker.dispose()
      this.update([...this.points])
    }, 120)
    this.pending.set(draft, timer)
  }
  private preview(draft: Draft) {
    const b = this.terminal.buffer.active
    if (draft.marker.isDisposed || draft.buffer !== b.type) return ''
    const line = readLine(b, draft.marker.line)
    if (line === draft.before) return ''
    const echo = line.startsWith(draft.prefix)
      ? line.slice(draft.prefix.length)
      : line
    return echo.trim().slice(0, 200)
  }
  locate(point: ConversationPoint) {
    const b = this.terminal.buffer.active
    if (b.type !== point.buffer) return -1
    const row = point.marker.line
    const needle = point.preview.slice(0, 48)
    const matches = (i: number) =>
      i >= 0 && i < b.length && readLine(b, i).includes(needle)
    if (matches(row)) return row
    // TUIs often move the submitted prompt above their input box.
    for (let i = 1; i <= Math.min(240, b.length); i++) {
      if (matches(row - i)) return row - i
      if (matches(row + i)) return row + i
    }
    return -1
  }
  clear() {
    this.draft?.marker.dispose()
    this.draft = undefined
    for (const [draft, timer] of this.pending) {
      clearTimeout(timer)
      draft.marker.dispose()
    }
    this.pending.clear()
    const items = this.points
    this.points = []
    for (const item of items) item.marker.dispose()
    if (!this.disposed) this.update([])
  }
  dispose() {
    this.disposed = true
    this.clear()
  }
}
