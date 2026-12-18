import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { app, BrowserWindow, Menu, dialog } from 'electron'
import { registerIpc } from './ipc'
import { PersistenceRepository } from '../storage/repository'
import { exists as directoryExists } from '../storage/history'
import { installImport, readOptional } from '../storage/files'
import { stat } from 'node:fs/promises'
import { ZodError } from 'zod'

if (process.env.CMD_WORKSPACE_SMOKE === '1') app.disableHardwareAcceleration()
if (process.platform === 'win32') app.setAppUserModelId('dev.cmdworkspace.next')
let cleanupIpc: ReturnType<typeof registerIpc> | undefined
let repository: PersistenceRepository | null = null
let storageError: string | null = null

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    title: 'CMD Workspace Next',
    ...(process.platform === 'win32'
      ? {
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: {
            color: '#0c131a',
            symbolColor: '#dce5ec',
            height: 36,
          },
        }
      : {}),
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 768,
    icon: path.join(__dirname, '..', 'renderer', 'logo', 'logo-2.png'),
    backgroundColor: '#111923',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })
  window.once('ready-to-show', () => window.show())
  if (app.isPackaged) {
    window.webContents.on('will-navigate', (event) => event.preventDefault())
    window.webContents.on('will-redirect', (event) => event.preventDefault())
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  }
  const developmentUrl = !app.isPackaged && process.env.VITE_DEV_SERVER_URL
  if (developmentUrl) void window.loadURL(developmentUrl)
  else
    void window.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))
  if (process.env.CMD_WORKSPACE_SMOKE === '1') {
    window.webContents.once('did-finish-load', () => {
      void window.webContents
        .executeJavaScript(
          `new Promise((resolve, reject) => {
          const started = Date.now();
          const poll = () => {
            const terminal = document.querySelector('.terminal-host');
            const emptyWorkspace = document.querySelector('.empty-workspace');
            const state = document.querySelector('[class^="state-"]')?.textContent;
            if (document.querySelector('.environment-note,.error-banner')) {reject(new Error('Workspace error'));return}
            if ((emptyWorkspace && document.querySelector('.empty-workspace button')) || (terminal && state === 'running')) {
              resolve({ terminal: Boolean(terminal), emptyWorkspace: Boolean(emptyWorkspace), state, nodeGlobal: typeof process });
            } else if (Date.now() - started > 10000) {
              reject(new Error('Renderer terminal did not reach running state'));
            } else setTimeout(poll, 50);
          };
          poll();
        })`,
        )
        .then((result) => {
          console.log(`ELECTRON_SMOKE_OK ${JSON.stringify(result)}`)
          app.quit()
        })
        .catch((error: unknown) => {
          console.error('ELECTRON_SMOKE_FAILED', error)
          process.exitCode = 1
          app.quit()
        })
    })
  }
  return window
}

async function openLocalWorkspace() {
  const legacy = path.join(app.getPath('userData'), 'workspace-v1')
  const root = path.join(app.getPath('userData'), 'workspace-v2')
  const exists = await stat(root).catch((error) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (
    !exists &&
    !(await directoryExists(legacy)) &&
    process.env.CMD_WORKSPACE_SMOKE !== '1'
  ) {
    const candidate = path.join(
      app.isPackaged ? app.getPath('userData') : app.getAppPath(),
      '.local-migration',
      'workspace-import.json',
    )
    const snapshot = await readOptional(candidate)
    if (snapshot !== null) {
      const { response } = await dialog.showMessageBox({
        type: 'question',
        message: 'Import your previous CMD Workspace data?',
        detail: candidate,
        buttons: ['Import', 'Start empty', 'Cancel'],
        cancelId: 2,
      })
      if (response === 2)
        throw new Error('Import cancelled. Restart to choose again.')
      if (response === 0) await installImport(legacy, JSON.parse(snapshot))
    }
  }
  return PersistenceRepository.connect(root, legacy)
}

if (!app.requestSingleInstanceLock()) app.quit()
else
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null)
    try {
      repository = await openLocalWorkspace()
    } catch (error) {
      storageError =
        'Cannot open local workspace. ' +
        (error instanceof SyntaxError || error instanceof ZodError
          ? 'Invalid JSON. Check workspace and migration files.'
          : error instanceof Error
            ? error.message
            : String(error))
    }
    cleanupIpc = registerIpc(
      () => ({
        platform: process.platform,
        homeDirectory: app.getPath('home'),
        storageWarning: repository?.warning ?? null,
        storageError,
      }),
      repository,
      randomUUID(),
      path.join(app.getPath('userData'), 'credentials', 'ai-credentials.json'),
    )
    const primary = createWindow()
    primary.on('close', (event) => {
      if (
        !draining &&
        cleanupIpc?.hasLive() &&
        dialog.showMessageBoxSync(primary, {
          type: 'warning',
          message:
            '任务仍在运行，退出并终止进程树？ / Stop active task trees and quit?',
          buttons: ['取消 / Cancel', '退出 / Quit'],
          cancelId: 0,
          defaultId: 0,
        }) !== 1
      )
        event.preventDefault()
    })
    app.on('second-instance', () => {
      if (primary.isDestroyed()) return
      if (primary.isMinimized()) primary.restore()
      primary.show()
      primary.focus()
    })
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

let draining = false
app.on('before-quit', (event) => {
  if (!repository && !cleanupIpc) return
  event.preventDefault()
  if (draining) return
  draining = true
  cleanupIpc?.()
  cleanupIpc = undefined
  void Promise.resolve(repository?.close()).then(() => {
    repository = null
    app.quit()
  })
})
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
