import {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  type IpcMainInvokeEvent,
  type Session,
} from 'electron'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import {
  locationIds,
  type LocationInfo,
  type SettingsInfo,
} from '../shared/settings'
import type { PersistenceRepository } from '../storage/repository'

const project = z.uuid().nullable()
const reveal = z.strictObject({ id: z.enum(locationIds), projectId: project })
function trustedSession(event: IpcMainInvokeEvent) {
  if (
    !BrowserWindow.fromWebContents(event.sender) ||
    event.senderFrame !== event.sender.mainFrame
  )
    throw new Error('Invalid settings request')
  return event.sender.session
}
async function size(session: Session) {
  const bytes = await session.getCacheSize().catch(() => -1)
  return bytes >= 0 ? bytes : null
}
async function locations(
  repo: PersistenceRepository | null,
  projectId: string | null,
): Promise<LocationInfo[]> {
  const exe = app.getPath('exe')
  const runtime = path.dirname(exe)
  const outer = path.join(path.dirname(runtime), path.basename(exe))
  const wrapped =
    app.isPackaged &&
    path.basename(runtime).toLowerCase() === 'runtime' &&
    (await stat(outer).then(
      (s) => s.isFile(),
      () => false,
    ))
  const root = path.join(app.getPath('userData'), 'workspace-v2')
  const current =
    projectId && repo
      ? (await repo.loadWorkspace()).projects.find(
          (p) => p.projectId === projectId,
        )
      : null
  const paths = {
    installation: app.isPackaged
      ? wrapped
        ? path.dirname(outer)
        : runtime
      : app.getAppPath(),
    launcher: wrapped ? outer : null,
    runtime: exe,
    workspace: path.join(root, 'workspace.json'),
    projects: path.join(root, 'projects'),
    session: path.join(root, 'session.json'),
    history: path.join(root, 'history'),
    preferences: path.join(app.getPath('sessionData'), 'Local Storage'),
    project: current?.path ?? null,
    activeRuns: path.join(root, 'active-runs.json'),
  }
  const entries: LocationInfo[] = []
  for (const id of locationIds) {
    const location = paths[id]
    if (!location) continue
    const exists = await stat(location).then(
      (s) => s.isDirectory() || s.isFile(),
      () => false,
    )
    entries.push({ id, path: location, exists })
  }
  return entries
}
export function registerSettings(repo: PersistenceRepository | null) {
  ipcMain.handle(
    'settings:inspect',
    async (event, value): Promise<SettingsInfo> => {
      const session = trustedSession(event)
      const [cacheBytes, entries] = await Promise.all([
        size(session),
        locations(repo, project.parse(value)),
      ])
      return { version: app.getVersion(), cacheBytes, locations: entries }
    },
  )
  ipcMain.handle('settings:reveal', async (event, value) => {
    trustedSession(event)
    const { projectId, id } = reveal.parse(value)
    const item = (await locations(repo, projectId)).find((row) => row.id === id)
    if (!item?.exists) throw new Error('Location unavailable')
    // Only open verified directories. Files are selected, never executed.
    if ((await stat(item.path)).isDirectory()) {
      const error = await shell.openPath(item.path)
      if (error) throw new Error(error)
    } else shell.showItemInFolder(item.path)
  })
  ipcMain.handle('settings:clear-cache', async (event, value) => {
    const session = trustedSession(event)
    z.null().parse(value)
    await session.clearCache()
    await session.clearCodeCaches({ urls: [] })
    return size(session)
  })
  return () => {
    for (const name of ['inspect', 'reveal', 'clear-cache'])
      ipcMain.removeHandler('settings:' + name)
  }
}
