import { randomUUID } from 'node:crypto'
import { createServer } from 'node:net'
export class TurnSignals {
  private sessions = new Map<string, { id: string; last?: number }>()
  private pipe = 'cw-turn-' + randomUUID()
  private server = createServer((socket) => {
    let token = ''
    socket.setTimeout(1500, () => socket.destroy())
    socket.on('error', () => socket.destroy())
    socket.on('data', (chunk) => {
      if (token.length + chunk.length > 36) {
        socket.destroy()
        return
      }
      token += chunk.toString('latin1')
    })
    socket.on('end', () => this.receive(token))
  })
  constructor(private onTurn: (id: string) => void) {}
  listen(onError: () => void) {
    this.server.maxConnections = 32
    this.server.on('error', onError)
    this.server.listen('\\\\.\\pipe\\' + this.pipe)
  }
  attach(id: string) {
    this.detach(id)
    const token = randomUUID()
    this.sessions.set(token, { id })
    return { CW_TURN_TOKEN: token, CW_TURN_PIPE: this.pipe }
  }
  detach(id: string) {
    for (const [key, session] of this.sessions)
      if (session.id === id) this.sessions.delete(key)
  }
  receive(token: string) {
    const session = this.sessions.get(token)
    const now = Date.now()
    if (!session || (session.last !== undefined && now - session.last < 1500))
      return
    session.last = now
    this.onTurn(session.id)
  }
  dispose() {
    this.sessions.clear()
    this.server.close()
  }
}
