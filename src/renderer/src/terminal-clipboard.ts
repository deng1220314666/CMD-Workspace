// A fresh press starts a new gesture, even when two clicks have identical timestamps.
// Bound the fallback for native paste events without a corresponding pointer event.
export class MouseClipboardGesture {
  private handledAt: number | null = null
  reset() {
    this.handledAt = null
  }
  handled(now: number) {
    return (
      this.handledAt !== null &&
      now >= this.handledAt &&
      now - this.handledAt < 500
    )
  }
  claim(now: number) {
    if (this.handled(now)) return false
    this.handledAt = now
    return true
  }
}

export function mousePasteText(
  text: string,
  bracketed: boolean,
  confirmMultiple: () => boolean,
) {
  if (bracketed) return text
  let end = text.length
  while (end > 0 && (text[end - 1] === '\r' || text[end - 1] === '\n')) end--
  const command = text.slice(0, end)
  if (!/[\r\n]/.test(command)) return command
  return confirmMultiple() ? text : ''
}
