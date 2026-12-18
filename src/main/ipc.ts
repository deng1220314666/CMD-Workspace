import { registerTurnAlerts } from './turn-alerts'
import { registerSettings } from './settings-ipc'
import { registerTasks } from './task-ipc'
import { realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import {
  BrowserWindow,
  dialog,
  ipcMain,
  type IpcMainInvokeEvent,
} from 'electron'
import type { AppInfo, ProjectInfo } from '../shared/terminal'
import {
  TERMINAL_DATA_CHANNEL,
  TERMINAL_STATUS_CHANNEL,
} from '../shared/terminal'
import {
  createTerminalSchema,
  closeTerminalSchema,
  createProfileSchema,
  deleteProfileSchema,
  deleteProjectSchema,
  renameProfileSchema,
  reorderProfilesSchema,
  resizeTerminalSchema,
  restartTerminalSchema,
  saveSelectionSchema,
  aiProviderIdSchema,
  saveAIProviderSchema,
  terminalIdSchema,
  updateProjectAnnotationsSchema,
  validationMessage,
  writeTerminalSchema,
} from '../shared/validation'
import {
  normalizeProjectPath,
  type PersistenceRepository,
} from '../storage/repository'
import { TerminalManager } from './terminal-manager'
import { TerminalRunTracker } from './run-tracker'
import { CredentialService } from './ai/credential-service'
import { AIProviderService } from './ai/provider-service'

function parse<T>(
  schema: {
    safeParse(
      value: unknown,
    ):
      | { success: true; data: T }
      | { success: false; error: import('zod').ZodError }
  },
  value: unknown,
): T {
  const result = schema.safeParse(value)
  if (!result.success)
    throw new Error(`Invalid IPC payload: ${validationMessage(result.error)}`)
  return result.data
}

function assertTrustedAIRequest(event: IpcMainInvokeEvent) {
  const owner = BrowserWindow.fromWebContents(event.sender)
  if (
    !owner ||
    owner.isDestroyed() ||
    event.senderFrame !== event.sender.mainFrame
  )
    throw new Error('AI request was rejected')
}

export function registerIpc(
  getAppInfo: () => AppInfo,
  repository: PersistenceRepository | null,
  applicationInstanceId: string,
  credentialStorePath: string,
) {
  const publish = (channel: string, payload: unknown) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send(channel, payload)
    }
  }
  const runTracker = repository
    ? new TerminalRunTracker(repository, applicationInstanceId)
    : null
  const alerts = registerTurnAlerts(repository, runTracker)
  const manager = new TerminalManager({
    prepareEnvironment: alerts.prepare,
    onData: (event) => {
      publish(TERMINAL_DATA_CHANNEL, event)
      alerts.output(event.terminalId, event.data)
    },
    onStatus: (event) => {
      if (event.status === 'failed' || event.status === 'exited')
        alerts.detach(event.terminalId)
      publish(TERMINAL_STATUS_CHANNEL, event)
      void runTracker?.recordStatus(event).catch((error: unknown) =>
        publish(TERMINAL_STATUS_CHANNEL, {
          ...event,
          message: `Could not persist terminal run state: ${error instanceof Error ? error.message : String(error)}`,
        }),
      )
    },
  })
  const aiService = repository
    ? new AIProviderService(
        repository,
        new CredentialService(credentialStorePath),
      )
    : null
  const requireRepository = () => {
    if (!repository)
      throw new Error(
        'Local workspace unavailable. Check file permissions and restart.',
      )
    return repository
  }
  const disposeSettings = registerSettings(repository)
  const tasks = registerTasks(requireRepository, applicationInstanceId)
  const requireAIService = () => {
    if (!aiService) throw new Error('Local settings are unavailable')
    return aiService
  }

  ipcMain.handle('app:info', () => getAppInfo())
  ipcMain.handle('ai:list-providers', (event) => {
    assertTrustedAIRequest(event)
    return requireAIService().listProviders()
  })
  ipcMain.handle('ai:save-provider', (event, value) => {
    assertTrustedAIRequest(event)
    return requireAIService().saveProvider(parse(saveAIProviderSchema, value))
  })
  ipcMain.handle('ai:delete-provider', (event, value) => {
    assertTrustedAIRequest(event)
    return requireAIService().deleteProvider(
      parse(aiProviderIdSchema, value).providerId,
    )
  })
  ipcMain.handle('ai:delete-credential', (event, value) => {
    assertTrustedAIRequest(event)
    return requireAIService().deleteCredential(
      parse(aiProviderIdSchema, value).providerId,
    )
  })
  ipcMain.handle('ai:test-connection', (event, value) => {
    assertTrustedAIRequest(event)
    return requireAIService().testConnection(
      parse(aiProviderIdSchema, value).providerId,
    )
  })
  ipcMain.handle('project:import', async () => {
    const selection = await dialog.showOpenDialog({
      title: '导入本地项目 / Import local project',
      buttonLabel: '导入 / Import',
      properties: ['openDirectory'],
    })
    if (selection.canceled || selection.filePaths.length === 0) return null
    const selectedPath = path.resolve(selection.filePaths[0])
    const info = await stat(selectedPath).catch(() => null)
    if (!info?.isDirectory())
      throw new Error(`Project directory does not exist: ${selectedPath}`)
    const resolvedPath = await realpath(selectedPath)
    const project: Omit<ProjectInfo, 'projectId'> = {
      name: path.basename(resolvedPath) || resolvedPath,
      path: resolvedPath,
    }
    const persisted = await requireRepository().importProject({
      name: project.name,
      displayPath: project.path,
      normalizedPath: normalizeProjectPath(project.path),
    })
    return {
      projectId: persisted.projectId,
      name: persisted.name,
      path: persisted.path,
    }
  })
  ipcMain.handle('persistence:load-workspace', () =>
    requireRepository().loadWorkspace(),
  )
  ipcMain.handle('persistence:update-project-annotations', (_event, value) => {
    const request = parse(updateProjectAnnotationsSchema, value)
    return requireRepository().updateProjectAnnotations(request.projectId, {
      remarkName: request.remarkName || null,
      purpose: request.purpose || null,
      pinned: request.pinned,
      group: request.group || null,
    })
  })
  ipcMain.handle('persistence:delete-project', (_event, value) => {
    const id = parse(deleteProjectSchema, value).projectId
    tasks.idle(id)
    return requireRepository().deleteProject(id)
  })
  ipcMain.handle('persistence:create-profile', (_event, value) => {
    const request = parse(createProfileSchema, value)
    const shell =
      request.shell === 'cmd'
        ? { executable: 'cmd.exe', arguments: ['/Q'] }
        : { executable: 'powershell.exe', arguments: ['-NoLogo'] }
    return requireRepository().createProfile({ ...request, ...shell })
  })
  ipcMain.handle('persistence:rename-profile', (_event, value) => {
    const request = parse(renameProfileSchema, value)
    return requireRepository().renameProfile(
      request.profileId,
      request.displayName,
    )
  })
  ipcMain.handle('persistence:reorder-profiles', (_event, value) => {
    const request = parse(reorderProfilesSchema, value)
    return requireRepository().reorderProfiles(
      request.projectId,
      request.orderedProfileIds,
    )
  })
  ipcMain.handle('persistence:delete-profile', async (_event, value) => {
    const id = parse(deleteProfileSchema, value).profileId
    const repo = requireRepository()
    const project = (await repo.loadWorkspace()).projects.find((p) =>
      p.profiles.some((t) => t.profileId === id),
    )
    if (project) tasks.idle(project.projectId)
    return repo.deleteProfile(id)
  })
  ipcMain.handle('persistence:save-selection', (_event, value) =>
    requireRepository().saveSelection(parse(saveSelectionSchema, value)),
  )
  ipcMain.handle('terminal:create', async (_event, value) => {
    const request = parse(createTerminalSchema, value)
    const runtime = await manager.create(request)
    try {
      requireRepository()
      await runTracker?.recordStart(request.profileId, runtime)
      return runtime
    } catch (error) {
      runTracker?.forget(runtime.terminalId)
      await manager.close(runtime.terminalId, 'force', runtime.pid)
      throw error
    }
  })
  ipcMain.handle('terminal:list', () => manager.list())
  ipcMain.handle('terminal:snapshot', (_event, value) =>
    manager.snapshot(parse(terminalIdSchema, value).terminalId),
  )
  ipcMain.handle('terminal:write', (_event, value) => {
    const request = parse(writeTerminalSchema, value)
    manager.write(request.terminalId, request.data)
    alerts.input(request.terminalId, request.data)
  })
  ipcMain.handle('terminal:resize', (_event, value) => {
    const request = parse(resizeTerminalSchema, value)
    manager.resize(request.terminalId, request.cols, request.rows)
  })
  ipcMain.handle('terminal:stop', (_event, value) =>
    manager.stop(parse(terminalIdSchema, value).terminalId),
  )
  ipcMain.handle('terminal:kill', (_event, value) =>
    manager.kill(parse(terminalIdSchema, value).terminalId),
  )
  ipcMain.handle('terminal:restart', async (_event, value) => {
    const request = parse(restartTerminalSchema, value)
    requireRepository()
    const profileId = runTracker?.profileIdFor(request.terminalId)
    if (!profileId)
      throw new Error('Terminal profile association does not exist')
    const runtime = await manager.restart(
      request.terminalId,
      request.expectedPid,
    )
    try {
      await runTracker?.recordStart(profileId, runtime)
    } catch (error) {
      publish(TERMINAL_STATUS_CHANNEL, {
        ...runtime,
        message: error instanceof Error ? error.message : String(error),
      })
    }
    return runtime
  })
  ipcMain.handle('terminal:end-session', (_event, value) => {
    const request = parse(closeTerminalSchema, value)
    return manager.endSession(
      request.terminalId,
      request.mode,
      request.expectedPid,
    )
  })
  ipcMain.handle('terminal:close', async (_event, value) => {
    const request = parse(closeTerminalSchema, value)
    await manager.close(request.terminalId, request.mode, request.expectedPid)
    runTracker?.forget(request.terminalId)
  })

  return Object.assign(
    () => {
      alerts.dispose()
      disposeSettings()
      tasks.dispose()
      manager.dispose()
      for (const channel of [
        'app:info',
        'ai:list-providers',
        'ai:save-provider',
        'ai:delete-provider',
        'ai:delete-credential',
        'ai:test-connection',
        'project:import',
        'persistence:load-workspace',
        'persistence:update-project-annotations',
        'persistence:delete-project',
        'persistence:create-profile',
        'persistence:rename-profile',
        'persistence:reorder-profiles',
        'persistence:delete-profile',
        'persistence:save-selection',
        'terminal:create',
        'terminal:list',
        'terminal:snapshot',
        'terminal:write',
        'terminal:resize',
        'terminal:stop',
        'terminal:kill',
        'terminal:restart',
        'terminal:end-session',
        'terminal:close',
      ])
        ipcMain.removeHandler(channel)
    },
    { hasLive: tasks.hasLive },
  )
}
