import { expect, it, vi } from 'vitest'
import { TurnSignals } from '../src/main/turn-signals'
it('routes one completion per shell, ignores invalid, duplicate, restarted and detached senders', () => {
  const notify = vi.fn()
  const turns = new TurnSignals(notify)
  const a = turns.attach('alpha').CW_TURN_TOKEN
  const b = turns.attach('beta').CW_TURN_TOKEN
  turns.receive('agent-turn-complete')
  turns.receive(a)
  turns.receive(a)
  turns.receive(b)
  const restarted = turns.attach('alpha').CW_TURN_TOKEN
  turns.receive(a)
  turns.receive(restarted)
  turns.detach('beta')
  turns.receive(b)
  expect(notify.mock.calls).toEqual([['alpha'], ['beta'], ['alpha']])
})
