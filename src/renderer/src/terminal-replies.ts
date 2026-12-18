// xterm sends these through onData alongside keystrokes. They must reach the
// shell, but should not change the user's viewport or create a conversation.
export function isTerminalReply(data: string) {
  if (!data.startsWith('\x1b')) return false
  if (data.startsWith('\x1b[')) {
    return /^(?:[IO]|0n|\??\d+;\d+R|[?>][\d;]+c|\??\d+;\d+\$y|[468];\d+;\d+t)$/.test(
      data.slice(2),
    )
  }
  return (
    (data.startsWith('\x1b]') || data.startsWith('\x1bP')) &&
    data.endsWith('\x1b\\')
  )
}
