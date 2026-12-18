import { WindowFrame } from './components/WindowFrame'
import { TaskPanel } from './components/TaskPanel'
import { tr, language, setLanguage, message } from './i18n'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  AppInfo,
  TerminalCloseMode,
  TerminalShell,
  TerminalStatusEvent,
} from '../../shared/terminal'
import { ProjectSidebar } from './components/ProjectSidebar'
import { TerminalWorkspace } from './components/TerminalWorkspace'
import { isLiveStatus } from './components/terminal-status'
import { WorkspaceLayout } from './components/WorkspaceLayout'
import { ChevronDownIcon } from './components/icons'
import {
  addProfile,
  addProject,
  attachRuntime,
  emptyWorkspace,
  moveTerminal,
  removeProject,
  removeTerminal,
  renameTerminal,
  selectionFromWorkspace,
  selectProject,
  selectTerminal,
  updateTerminal,
  updateProjectAnnotations,
  workspaceFromBootstrap,
  type TerminalTab,
  type WorkspaceProject,
} from './workspace-state'

interface PendingAction {
  kind: 'close' | 'restart'
  projectId: string
  tab: TerminalTab
}

interface ProjectEditor {
  projectId: string
  remarkName: string
  purpose: string
  group: string
  pinned: boolean
}

interface PendingProjectRemoval {
  project: WorkspaceProject
  liveTerminalCount: number
}

export function App() {
  const [locale, changeLanguage] = useState(language)
  const [activeRuns, setActiveRuns] = useState<string[]>([])
  useEffect(() => {
    let disposed = false
    const refresh = () => {
      void window.cmdWorkspace.tasks
        .active()
        .then((ids) => {
          if (!disposed)
            setActiveRuns((old) => (old.join() === ids.join() ? old : ids))
        })
        .catch(() => {})
    }
    refresh()
    const timer = setInterval(refresh, 1200)
    return () => {
      disposed = true
      clearInterval(timer)
    }
  }, [])
  const [tasksOpen, showTasks] = useState(false)

  const [workspace, setWorkspace] = useState(emptyWorkspace)
  const [hydrated, setHydrated] = useState(false)
  const [persistenceReady, setPersistenceReady] = useState(false)
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [batch, setBatch] = useState<{
    kind: 'Stop' | 'Restart'
    name: string
    tabs: TerminalTab[]
  } | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [projectEditor, setProjectEditor] = useState<ProjectEditor | null>(null)
  const [pendingProjectRemoval, setPendingProjectRemoval] =
    useState<PendingProjectRemoval | null>(null)
  const reportError = useCallback((message: string) => setError(message), [])

  const activeProject = useMemo(
    () =>
      workspace.projects.find(
        (project) => project.projectId === workspace.activeProjectId,
      ) ?? null,
    [workspace],
  )
  const selectionSignature = JSON.stringify(selectionFromWorkspace(workspace))

  useEffect(() => {
    let active = true
    const unsubscribe = window.cmdWorkspace.terminal.onStatus(
      (event: TerminalStatusEvent) => {
        if (!active) return
        setWorkspace((current) =>
          updateTerminal(current, event.terminalId, event),
        )
        if (event.message) setError(event.message)
      },
    )
    void window.cmdWorkspace
      .getAppInfo()
      .then(async (info) => {
        if (!active) return
        setAppInfo(info)
        if (info.storageError) {
          setHydrated(true)
          return
        }
        const bootstrap = await window.cmdWorkspace.persistence.loadWorkspace()
        if (!active) return
        setWorkspace(workspaceFromBootstrap(bootstrap))
        setPersistenceReady(true)
        setHydrated(true)
      })
      .catch((reason: unknown) => {
        if (!active) return
        setError(reason instanceof Error ? reason.message : String(reason))
        setHydrated(true)
      })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!hydrated || !persistenceReady) return
    const timer = window.setTimeout(() => {
      void window.cmdWorkspace.persistence
        .saveSelection(JSON.parse(selectionSignature))
        .catch((reason: unknown) =>
          setError(reason instanceof Error ? reason.message : String(reason)),
        )
    }, 300)
    return () => window.clearTimeout(timer)
  }, [hydrated, persistenceReady, selectionSignature])

  const startTerminal = async (tab: TerminalTab) => {
    const runtime = await window.cmdWorkspace.terminal.create({
      profileId: tab.profileId,
      cwd: tab.cwd,
      cols: 100,
      rows: 30,
      shell: tab.shell,
    })
    setWorkspace((current) => attachRuntime(current, tab.profileId, runtime))
  }

  const createTerminal = async (
    project: WorkspaceProject,
    shell: TerminalShell = 'powershell',
    select = true,
  ): Promise<string | null> => {
    setBusy(true)
    setError(null)
    try {
      const profile = await window.cmdWorkspace.persistence.createProfile({
        projectId: project.projectId,
        displayName: `${shell === 'cmd' ? 'Command Prompt' : 'PowerShell'} ${project.terminals.length + 1}`,
        workingDirectory: project.path,
        shell,
      })
      setWorkspace((current) => addProfile(current, profile, null, select))
      await startTerminal({
        profileId: profile.profileId,
        title: profile.displayName,
        cwd: profile.workingDirectory,
        shell,
        runtime: null,
      })
      return profile.profileId
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
      return null
    } finally {
      setBusy(false)
    }
  }

  const importProject = async () => {
    setBusy(true)
    setError(null)
    try {
      const imported = await window.cmdWorkspace.project.import()
      if (!imported) return
      const existing = workspace.projects.find(
        (project) => project.projectId === imported.projectId,
      )
      setWorkspace((current) => addProject(current, imported))
      if (!existing)
        await createTerminal(
          {
            ...imported,
            remarkName: null,
            purpose: null,
            terminals: [],
            activeProfileId: null,
          },
          'powershell',
        )
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const performClose = async (
    projectId: string,
    tab: TerminalTab,
    mode: TerminalCloseMode,
  ) => {
    setBusy(true)
    setError(null)
    try {
      if ((await window.cmdWorkspace.tasks.active()).includes(projectId))
        throw new Error('Stop project tasks first')
      const commands = await window.cmdWorkspace.tasks.load(projectId)
      if (commands.some((c) => c.dependencies.includes(tab.profileId)))
        throw new Error('Remove task dependencies first')
      if (
        commands.some((c) => c.profileId === tab.profileId) &&
        !window.confirm(
          locale === 'zh'
            ? '删除终端及其启动任务？'
            : 'Delete terminal and its task?',
        )
      )
        return
      if (tab.runtime)
        await window.cmdWorkspace.terminal.close({
          terminalId: tab.runtime.terminalId,
          mode,
          expectedPid: tab.runtime.pid,
        })
      await window.cmdWorkspace.persistence.deleteProfile({
        profileId: tab.profileId,
      })
      setWorkspace((current) =>
        removeTerminal(current, projectId, tab.profileId),
      )
      setPendingAction(null)
    } catch (reason) {
      setPendingAction(null)
      setError(message(reason))
    } finally {
      setBusy(false)
    }
  }

  const requestClose = (projectId: string, tab: TerminalTab) => {
    if (isLiveStatus(tab.runtime?.status))
      setPendingAction({ kind: 'close', projectId, tab })
    else void performClose(projectId, tab, 'graceful')
  }

  const launch = async (tab: TerminalTab) => {
    if (!tab.runtime) {
      await startTerminal(tab)
    } else {
      const runtime = await window.cmdWorkspace.terminal.restart({
        terminalId: tab.runtime.terminalId,
        expectedPid: tab.runtime.pid,
      })
      setWorkspace((current) => attachRuntime(current, tab.profileId, runtime))
    }
  }
  const performRestart = async (tab: TerminalTab) => {
    setBusy(true)
    setError(null)
    try {
      await launch(tab)
      setPendingAction(null)
    } catch (reason) {
      setError(String(reason))
    } finally {
      setBusy(false)
    }
  }
  const live =
    activeProject?.terminals.filter((tab) =>
      isLiveStatus(tab.runtime?.status),
    ) ?? []
  const idle =
    activeProject?.terminals.filter(
      (tab) => !isLiveStatus(tab.runtime?.status),
    ) ?? []
  const runBatch = async (tabs: TerminalTab[], mode?: TerminalCloseMode) => {
    if (busy) return
    setBusy(true)
    setBatch(null)
    setPendingAction(null)
    setError(null)
    const failures: string[] = []
    try {
      for (const tab of tabs) {
        try {
          if (mode && tab.runtime)
            await window.cmdWorkspace.terminal.endSession({
              terminalId: tab.runtime.terminalId,
              expectedPid: tab.runtime.pid,
              mode,
            })
          else await launch(tab)
        } catch (error) {
          failures.push(tab.title + ' — ' + String(error))
        }
      }
      if (failures.length) setError(failures.join(' • '))
    } finally {
      setBusy(false)
    }
  }
  const requestRestart = (projectId: string, tab: TerminalTab) => {
    if (isLiveStatus(tab.runtime?.status))
      setPendingAction({ kind: 'restart', projectId, tab })
    else void performRestart(tab)
  }

  const finishRename = async (projectId: string, profileId: string) => {
    const title = draftTitle.trim()
    setEditingProfileId(null)
    if (!title) return
    const previous = workspace
    setWorkspace((current) =>
      renameTerminal(current, projectId, profileId, title),
    )
    try {
      await window.cmdWorkspace.persistence.renameProfile({
        profileId,
        displayName: title,
      })
    } catch (reason) {
      setWorkspace(previous)
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const persistMove = async (
    project: WorkspaceProject,
    tab: TerminalTab,
    offset: -1 | 1,
  ) => {
    const next = moveTerminal(
      workspace,
      project.projectId,
      tab.profileId,
      offset,
    )
    setWorkspace(next)
    const reordered = next.projects.find(
      (candidate) => candidate.projectId === project.projectId,
    )
    if (!reordered) return
    try {
      await window.cmdWorkspace.persistence.reorderProfiles({
        projectId: project.projectId,
        orderedProfileIds: reordered.terminals.map((item) => item.profileId),
      })
    } catch (reason) {
      setWorkspace(workspace)
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const saveProjectAnnotations = async () => {
    if (!projectEditor) return
    setBusy(true)
    setError(null)
    const remarkName = projectEditor.remarkName.trim() || null
    const purpose = projectEditor.purpose.trim() || null
    const attributes = {
      group: projectEditor.group.trim() || null,
      pinned: projectEditor.pinned,
    }
    try {
      await window.cmdWorkspace.persistence.updateProjectAnnotations({
        projectId: projectEditor.projectId,
        remarkName,
        purpose,
        ...attributes,
      })
      setWorkspace((current) =>
        updateProjectAnnotations(current, projectEditor.projectId, {
          remarkName,
          purpose,
          ...attributes,
        }),
      )
      setProjectEditor(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const requestProjectRemoval = (project: WorkspaceProject) => {
    setPendingProjectRemoval({
      project,
      liveTerminalCount: project.terminals.filter((tab) =>
        isLiveStatus(tab.runtime?.status),
      ).length,
    })
  }

  const performProjectRemoval = async (mode: TerminalCloseMode) => {
    if (!pendingProjectRemoval) return
    const { project } = pendingProjectRemoval
    setBusy(true)
    setError(null)
    try {
      if (
        (await window.cmdWorkspace.tasks.active()).includes(project.projectId)
      )
        throw new Error('Stop project tasks first')
      for (const tab of project.terminals) {
        if (!tab.runtime) continue
        await window.cmdWorkspace.terminal.close({
          terminalId: tab.runtime.terminalId,
          mode,
          expectedPid: tab.runtime.pid,
        })
      }
      await window.cmdWorkspace.persistence.deleteProject({
        projectId: project.projectId,
      })
      setWorkspace((current) => removeProject(current, project.projectId))
      setPendingProjectRemoval(null)
    } catch (reason) {
      setPendingProjectRemoval(null)
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setBusy(false)
    }
  }

  const workspaceView = (
    <WorkspaceLayout
      sidebar={
        <ProjectSidebar
          activeRuns={activeRuns}
          language={locale}
          projects={workspace.projects}
          activeProjectId={workspace.activeProjectId}
          hydrated={hydrated}
          busy={busy || !!appInfo?.storageError}
          platform={appInfo?.platform}
          onSelectProject={(projectId) =>
            setWorkspace((current) => selectProject(current, projectId))
          }
          onEditProject={(project) =>
            setProjectEditor({
              projectId: project.projectId,
              remarkName: project.remarkName ?? '',
              purpose: project.purpose ?? '',
              group: project.group ?? '',
              pinned: project.pinned ?? false,
            })
          }
          onImportProject={() => void importProject()}
        />
      }
    >
      <section className="workbench">
        {(appInfo?.storageError ?? appInfo?.storageWarning) && (
          <div className="environment-note">
            {appInfo?.storageError ?? appInfo?.storageWarning}
          </div>
        )}
        {error && (
          <div className="error-banner" role="alert">
            <span>{message(error)}</span>
            <button onClick={() => setError(null)}>{tr('Dismiss')}</button>
          </div>
        )}

        {!hydrated ? (
          <div className="empty-workspace">
            <p className="eyebrow">{tr('LOADING WORKSPACE')}</p>
            <h1>{tr('Reading local workspace…')}</h1>
          </div>
        ) : appInfo?.storageError ? (
          <div className="empty-workspace">
            <h1>{tr('Local workspace unavailable')}</h1>
            <p>
              {tr('Check the workspace files and restart CMD Workspace Next.')}
            </p>
          </div>
        ) : !activeProject ? (
          <div className="empty-workspace">
            <p className="eyebrow">{tr('NO PROJECT ATTACHED')}</p>
            <h1>{tr('Bring a local project into focus.')}</h1>
            <p>
              {tr(
                'Projects and terminal profiles persist across app restarts. Live processes do not.',
              )}
            </p>
            <button
              className="primary-button"
              onClick={() => void importProject()}
              disabled={busy}
            >
              {tr('Import project')}
            </button>
          </div>
        ) : (
          <>
            <header className="topbar">
              <div className="project-heading">
                <h1 title={activeProject.remarkName ?? activeProject.name}>
                  {activeProject.remarkName ?? activeProject.name}
                </h1>
                <p title={activeProject.path}>{activeProject.path}</p>
              </div>
              <div className="project-controls">
                {activeProject.terminals.length > 0 && (
                  <button
                    className="task-open"
                    disabled={busy}
                    onClick={() => showTasks(true)}
                  >
                    {activeRuns.includes(activeProject.projectId)
                      ? locale === 'zh'
                        ? '任务运行中'
                        : 'Tasks • Live'
                      : locale === 'zh'
                        ? '启动任务'
                        : 'Tasks'}
                  </button>
                )}
                {activeProject.terminals.length > 1 && (
                  <details
                    key={activeProject.projectId}
                    className="batch-actions"
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget))
                        event.currentTarget.open = false
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.currentTarget.open = false
                        event.currentTarget.querySelector('summary')?.focus()
                      }
                    }}
                  >
                    <summary>
                      {locale === 'zh' ? '批量操作' : 'Bulk actions'}
                      <ChevronDownIcon size={14} />
                    </summary>
                    <div
                      className="batch-options"
                      onClick={(event) => {
                        if (event.target instanceof HTMLButtonElement)
                          event.currentTarget.closest('details')!.open = false
                      }}
                    >
                      <button
                        disabled={busy || !idle.length}
                        onClick={() => void runBatch(idle)}
                        title={tr(
                          'Open idle shells without running saved commands',
                        )}
                      >
                        {locale === 'zh'
                          ? '启动空闲终端'
                          : 'Start idle terminals'}{' '}
                        ({idle.length})
                      </button>
                      {(['Restart', 'Stop'] as const).map((kind) => (
                        <button
                          key={kind}
                          disabled={busy || !live.length}
                          onClick={() =>
                            setBatch({
                              kind,
                              name:
                                activeProject.remarkName ?? activeProject.name,
                              tabs: live,
                            })
                          }
                        >
                          {locale === 'zh'
                            ? kind === 'Restart'
                              ? '重启运行中的终端'
                              : '停止运行中的终端'
                            : kind + ' live terminals'}{' '}
                          ({live.length})
                        </button>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </header>
            <TerminalWorkspace
              projects={workspace.projects}
              project={activeProject}
              busy={busy}
              editingProfileId={editingProfileId}
              draftTitle={draftTitle}
              onSelect={(profileId) =>
                setWorkspace((current) =>
                  selectTerminal(current, activeProject.projectId, profileId),
                )
              }
              onBeginRename={(tab) => {
                setDraftTitle(tab.title)
                setEditingProfileId(tab.profileId)
              }}
              onDraftTitleChange={setDraftTitle}
              onFinishRename={(profileId) =>
                void finishRename(activeProject.projectId, profileId)
              }
              onCancelRename={() => setEditingProfileId(null)}
              onMove={(tab, offset) =>
                void persistMove(activeProject, tab, offset)
              }
              onClose={(tab) => requestClose(activeProject.projectId, tab)}
              onCreate={(shell, select) =>
                createTerminal(activeProject, shell, select)
              }
              onStart={(tab) => void performRestart(tab)}
              onRestart={(tab) => requestRestart(activeProject.projectId, tab)}
              onError={reportError}
            />
          </>
        )}
      </section>

      {batch && (
        <div className="modal-backdrop">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="batch-title"
            className="confirm-dialog"
          >
            <p className="eyebrow">{batch.name}</p>
            <h2 id="batch-title">
              {tr(batch.kind)} {batch.tabs.length} {tr('live terminals?')}
            </h2>
            <p>
              {tr(
                'Saved profiles will stay. Force termination ends process trees and may lose unsaved work.',
              )}
            </p>
            <ul className="batch-list">
              {batch.tabs.map((tab) => (
                <li key={tab.profileId}>
                  {tab.title} · PID {tab.runtime?.pid}
                </li>
              ))}
            </ul>
            <div className="dialog-actions">
              <button onClick={() => setBatch(null)}>{tr('Cancel')}</button>
              {batch.kind === 'Stop' && (
                <button onClick={() => void runBatch(batch.tabs, 'graceful')}>
                  {tr('Stop gracefully')}
                </button>
              )}
              <button
                className="danger-button"
                onClick={() =>
                  void runBatch(
                    batch.tabs,
                    batch.kind === 'Stop' ? 'force' : undefined,
                  )
                }
              >
                {tr('Force')}{' '}
                {locale === 'zh' ? tr(batch.kind) : batch.kind.toLowerCase()}
              </button>
            </div>
          </div>
        </div>
      )}
      {pendingAction && pendingAction.tab.runtime && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            <p className="eyebrow">{tr('PROCESS CONFIRMATION')}</p>
            <h2 id="confirm-title">
              {pendingAction.kind === 'close'
                ? `${tr('Close')} ${pendingAction.tab.title}?`
                : `${tr('Restart')} ${pendingAction.tab.title}?`}
            </h2>
            <p>
              PID {pendingAction.tab.runtime.pid ?? '—'}{' '}
              {tr('is still running.')}{' '}
              {pendingAction.kind === 'close'
                ? tr('Closing also removes its saved profile.')
                : tr('Restarting creates a new run record and PID.')}
            </p>
            <div className="dialog-actions">
              <button onClick={() => setPendingAction(null)} disabled={busy}>
                {tr('Cancel')}
              </button>
              {pendingAction.kind === 'close' ? (
                <>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void runBatch([pendingAction.tab], 'graceful')
                    }
                  >
                    {tr('Stop &amp; keep')}
                  </button>
                  <button
                    onClick={() =>
                      void performClose(
                        pendingAction.projectId,
                        pendingAction.tab,
                        'graceful',
                      )
                    }
                    disabled={busy}
                  >
                    {tr('Stop gracefully')}
                  </button>
                  <button
                    className="danger-button"
                    onClick={() =>
                      void performClose(
                        pendingAction.projectId,
                        pendingAction.tab,
                        'force',
                      )
                    }
                    disabled={busy}
                  >
                    {tr('Force close')}
                  </button>
                </>
              ) : (
                <button
                  className="danger-button"
                  onClick={() => void performRestart(pendingAction.tab)}
                  disabled={busy}
                >
                  {tr('Restart terminal')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {pendingProjectRemoval && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-project-title"
          >
            <p className="eyebrow">{tr('REMOVE FROM WORKSPACE')}</p>
            <h2 id="remove-project-title">
              {tr('Remove')}{' '}
              {pendingProjectRemoval.project.remarkName ??
                pendingProjectRemoval.project.name}
              ?
            </h2>
            <p>
              {tr(
                'This removes the project and its saved terminal configuration from CMD Workspace Next. It will not delete or modify any folder or file on disk.',
              )}
            </p>
            {pendingProjectRemoval.liveTerminalCount > 0 && (
              <p className="dialog-warning">
                {pendingProjectRemoval.liveTerminalCount}{' '}
                {tr(
                  'terminal process(es) are running and must be stopped before removal.',
                )}
              </p>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                onClick={() => setPendingProjectRemoval(null)}
                disabled={busy}
              >
                {tr('Cancel')}
              </button>
              {pendingProjectRemoval.liveTerminalCount > 0 && (
                <button
                  type="button"
                  onClick={() => void performProjectRemoval('graceful')}
                  disabled={busy}
                >
                  {tr('Stop gracefully and remove')}
                </button>
              )}
              <button
                className="danger-button"
                type="button"
                onClick={() =>
                  void performProjectRemoval(
                    pendingProjectRemoval.liveTerminalCount > 0
                      ? 'force'
                      : 'graceful',
                  )
                }
                disabled={busy}
              >
                {pendingProjectRemoval.liveTerminalCount > 0
                  ? tr('Force stop and remove')
                  : tr('Remove from workspace')}
              </button>
            </div>
          </div>
        </div>
      )}

      {projectEditor && (
        <div className="modal-backdrop" role="presentation">
          <form
            className="confirm-dialog project-editor"
            onSubmit={(event) => {
              event.preventDefault()
              void saveProjectAnnotations()
            }}
          >
            <p className="eyebrow">{tr('PROJECT NOTES')}</p>
            <h2>{tr('Project details')}</h2>
            <label>
              <span>{tr('Group')}</span>
              <input
                list="project-groups"
                maxLength={64}
                placeholder={tr('Optional group')}
                value={projectEditor.group}
                onChange={(e) =>
                  setProjectEditor({ ...projectEditor, group: e.target.value })
                }
              />
            </label>
            <datalist id="project-groups">
              {Array.from(new Set(workspace.projects.map((p) => p.group))).map(
                (group) => group && <option key={group} value={group} />,
              )}
            </datalist>
            <label className="pin-project">
              <input
                type="checkbox"
                checked={projectEditor.pinned}
                onChange={(e) =>
                  setProjectEditor({
                    ...projectEditor,
                    pinned: e.target.checked,
                  })
                }
              />
              {tr('Pin to top')}
            </label>
            <label>
              <span>{tr('Remark name')}</span>
              <input
                autoFocus
                maxLength={120}
                value={projectEditor.remarkName}
                placeholder={tr('e.g. Payment API')}
                onChange={(event) =>
                  setProjectEditor({
                    ...projectEditor,
                    remarkName: event.target.value,
                  })
                }
              />
            </label>
            <label>
              <span>{tr('What is this project for?')}</span>
              <textarea
                maxLength={500}
                rows={4}
                value={projectEditor.purpose}
                placeholder={tr(
                  'A short description shown in the project list',
                )}
                onChange={(event) =>
                  setProjectEditor({
                    ...projectEditor,
                    purpose: event.target.value,
                  })
                }
              />
            </label>
            <div className="dialog-actions">
              <button
                className="remove-from-editor"
                type="button"
                disabled={busy}
                onClick={() => {
                  const project = workspace.projects.find(
                    (p) => p.projectId === projectEditor.projectId,
                  )
                  if (project) {
                    setProjectEditor(null)
                    requestProjectRemoval(project)
                  }
                }}
              >
                {tr('Remove from workspace')}
              </button>
              <button
                type="button"
                onClick={() => setProjectEditor(null)}
                disabled={busy}
              >
                {tr('Cancel')}
              </button>
              <button type="submit" disabled={busy}>
                {tr('Save notes')}
              </button>
            </div>
          </form>
        </div>
      )}
      {tasksOpen && activeProject && (
        <TaskPanel
          key={activeProject.projectId}
          project={activeProject}
          close={() => showTasks(false)}
        />
      )}
    </WorkspaceLayout>
  )
  return (
    <WindowFrame
      projects={workspace.projects}
      onOpenTurn={(projectId, profileId) => {
        showTasks(false)
        setWorkspace((current) =>
          selectTerminal(
            selectProject(current, projectId),
            projectId,
            profileId,
          ),
        )
      }}
      projectId={activeProject?.projectId ?? null}
      locale={locale}
      onLanguage={(next) => {
        setLanguage(next)
        changeLanguage(next)
      }}
    >
      {workspaceView}
    </WindowFrame>
  )
}
