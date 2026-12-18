import { tr } from '../i18n'
import type { TerminalStatus } from '../../../shared/terminal'

export const isLiveStatus = (status: TerminalStatus | undefined) =>
  status === 'starting' || status === 'running' || status === 'stopping'

export const terminalStatusLabel = (status: TerminalStatus | undefined) => {
  switch (status) {
    case 'starting':
      return tr('Starting')
    case 'running':
      return tr('Running')
    case 'stopping':
      return tr('Stopping')
    case 'exited':
      return tr('Exited')
    case 'failed':
      return tr('Failed')
    default:
      return tr('Idle')
  }
}
