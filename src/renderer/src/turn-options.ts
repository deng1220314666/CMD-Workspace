import { defaults, type TurnOptions } from '../../shared/turns'
export const key = 'workspace.notifications'
export function readOptions(): TurnOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    const options = {
      ...defaults,
      enabled: localStorage.getItem('workspace.turnAlerts') !== 'off',
    }
    for (const name of [
      'enabled',
      'inApp',
      'desktop',
      'sound',
      'backgroundOnly',
      'statusAlerts',
      'pauseAlerts',
    ] as const) {
      if (typeof saved[name] === 'boolean') options[name] = saved[name]
    }
    if (
      Number.isInteger(saved.seconds) &&
      saved.seconds >= 3 &&
      saved.seconds <= 120
    )
      options.seconds = saved.seconds
    return options
  } catch {
    return { ...defaults }
  }
}
