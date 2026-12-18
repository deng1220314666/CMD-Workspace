import {
  app,
  BrowserWindow,
  ipcMain,
  Notification,
  shell,
  type IpcMainInvokeEvent,
} from 'electron'
import path from 'node:path'
import { z } from 'zod'
import type { PersistenceRepository } from '../storage/repository'
import type { TerminalRunTracker } from './run-tracker'
import {
  defaults,
  titles,
  type TurnKind,
  type TurnSettings,
  type TurnEvent,
} from '../shared/turns'
import { TurnSignals } from './turn-signals'
import { TurnDetector } from './turn-detector'

const schema = z
  .object({
    enabled: z.boolean(),
    locale: z.enum(['zh', 'en']),
    desktop: z.boolean(),
    sound: z.boolean(),
    inApp: z.boolean(),
    backgroundOnly: z.boolean(),
    statusAlerts: z.boolean(),
    pauseAlerts: z.boolean(),
    seconds: z.number().int().min(3).max(120),
    projectId: z.string().uuid().nullable(),
  })
  .strict()
function ownerOf(event: IpcMainInvokeEvent) {
  const owner = BrowserWindow.fromWebContents(event.sender)
  if (!owner || event.senderFrame !== event.sender.mainFrame)
    throw new Error('Invalid sender')
  return owner
}
export function registerTurnAlerts(
  repo: PersistenceRepository | null,
  tracker: TerminalRunTracker | null,
) {
  let prefs: TurnSettings = {
    ...defaults,
    enabled: false,
    locale: 'zh',
    projectId: null,
  }
  let owner: BrowserWindow | undefined
  const monitors = new Map<string, TurnDetector>()
  const notices = new Map<string, Notification>()
  const visible = new Set<string>()
  const dir = path.join(
    app.isPackaged
      ? process.resourcesPath
      : path.join(app.getAppPath(), 'dist'),
    'turn-hooks',
  )
  const send = (event: TurnEvent) => {
    if (owner && !owner.isDestroyed())
      owner.webContents.send('terminal:turn', event)
  }
  const clear = (id: string) => {
    const item = notices.get(id)
    notices.delete(id)
    item?.close()
    if (visible.delete(id)) send({ id, kind: 'attention', action: 'clear' })
  }
  function present(id: string, kind: TurnKind, body: string) {
    const win = owner
    if (!prefs.enabled || !win || win.isDestroyed()) return
    const test = kind === 'test'
    const background = win.isMinimized() || !win.isVisible() || !win.isFocused()
    clear(id)
    if (prefs.inApp) {
      visible.add(id)
      send({ id, kind, action: 'show' })
    }
    if (prefs.sound) shell.beep()
    if (!prefs.desktop || (!background && !test)) return
    if (background) win.flashFrame(true)
    if (!Notification.isSupported()) {
      if (test) throw new Error('Desktop notifications unavailable')
      return
    }
    const notice = new Notification({
      title: titles[kind][prefs.locale === 'zh' ? 1 : 0],
      body,
      silent: true,
    })
    notices.set(id, notice)
    notice.on('click', () => {
      if (
        win.isDestroyed() ||
        !prefs.enabled ||
        notices.get(id) !== notice ||
        (!test && !monitors.has(id))
      )
        return
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
      if (!test) send({ id, kind, action: 'open' })
    })
    const forget = () => {
      if (notices.get(id) === notice) notices.delete(id)
    }
    notice.on('close', forget)
    notice.on('failed', forget)
    notice.show()
  }
  function notify(id: string, kind: TurnKind) {
    const monitor = monitors.get(id)
    const profileId = tracker?.profileIdFor(id)
    if (!prefs.enabled || !monitor || !repo || !profileId) return
    const revision = monitor.revision
    void repo
      .terminalLabel(profileId)
      .then((label) => {
        if (
          !label ||
          monitors.get(id) !== monitor ||
          monitor.revision !== revision
        )
          return
        if (prefs.backgroundOnly && prefs.projectId === label.projectId) return
        present(id, kind, label.projectName + ' · ' + label.terminalName)
      })
      .catch(() => console.warn('Terminal notification unavailable'))
  }
  const signals = new TurnSignals((id) => monitors.get(id)?.signal())
  if (process.platform === 'win32')
    signals.listen(() =>
      console.warn('Optional turn signal channel unavailable'),
    )
  const stopFlash = () => {
    if (owner && !owner.isDestroyed()) owner.flashFrame(false)
  }
  ipcMain.handle('terminal:turn-settings', (event, value) => {
    const win = ownerOf(event)
    const next = schema.parse(value)
    if (owner !== win) {
      owner?.removeListener('focus', stopFlash)
      owner = win
      owner.on('focus', stopFlash)
    }
    const filtersChanged =
      next.statusAlerts !== prefs.statusAlerts ||
      next.pauseAlerts !== prefs.pauseAlerts
    if (!next.enabled || filtersChanged || next.seconds !== prefs.seconds) {
      for (const [id, detector] of monitors) {
        detector.reset()
        monitors.set(
          id,
          new TurnDetector((kind) => notify(id, kind), next.seconds, next),
        )
      }
    }
    if (
      !next.enabled ||
      filtersChanged ||
      next.inApp !== prefs.inApp ||
      next.desktop !== prefs.desktop
    ) {
      for (const id of new Set([...notices.keys(), ...visible])) clear(id)
      stopFlash()
    }
    prefs = next
  })
  ipcMain.handle('terminal:test-turn', (event, value) => {
    if (ownerOf(event) !== owner || value !== null || !prefs.enabled)
      throw new Error('Invalid test request')
    present('test', 'test', 'CMD Workspace Next')
  })
  return {
    prepare(id: string, env: Record<string, string>) {
      monitors.get(id)?.reset()
      monitors.set(
        id,
        new TurnDetector((kind) => notify(id, kind), prefs.seconds, prefs),
      )
      if (process.platform !== 'win32') return
      const key =
        Object.keys(env).find((k) => k.toLowerCase() === 'path') ?? 'Path'
      env[key] = dir + ';' + (env[key] ?? '')
      Object.assign(env, signals.attach(id))
    },
    input(id: string, data: string) {
      if (!prefs.enabled) return
      if (/[\r\n]/.test(data)) clear(id)
      monitors.get(id)?.input(data)
    },
    output(id: string, data: string) {
      if (prefs.enabled) monitors.get(id)?.output(data)
    },
    detach(id: string) {
      monitors.get(id)?.reset()
      monitors.delete(id)
      signals.detach(id)
      clear(id)
    },
    dispose() {
      prefs.enabled = false
      owner?.removeListener('focus', stopFlash)
      for (const detector of monitors.values()) detector.reset()
      monitors.clear()
      for (const id of notices.keys()) clear(id)
      ipcMain.removeHandler('terminal:turn-settings')
      ipcMain.removeHandler('terminal:test-turn')
      signals.dispose()
    },
  }
}
