import { validateCommands, readCommands, writeCommands } from './commands'
import type { Command } from '../shared/tasks'
import { randomUUID } from 'node:crypto'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import {
  appendSummary,
  saveActive,
  recoverActive,
  migrateLegacy,
} from './history'
import type {
  WorkspaceBootstrap,
  WorkspaceSelection,
} from '../shared/persistence'
import type { TaskDependencyEdge } from './dependency-graph'
import { WorkspaceFile } from './files'
import {
  normalizeProjectPath,
  normalizeSelection,
  runSchema,
  validateWorkspace,
  type Run,
  type Workspace,
} from './model'
export { normalizeProjectPath }
type Provider = Workspace['providers'][number]
function required<T>(item: T | undefined, kind: string): T {
  if (!item) throw new Error(kind + ' does not exist')
  return item
}
function project(data: Workspace, id: string) {
  return required(
    data.projects.find((p) => p.projectId === id),
    'Project',
  )
}
function owner(data: Workspace, id: string) {
  return required(
    data.projects.find((p) => p.profiles.some((t) => t.profileId === id)),
    'Terminal profile',
  )
}
function nextOrder(items: { orderIndex: number }[]) {
  return items.reduce((index, item) => Math.max(index, item.orderIndex + 1), 0)
}

export class PersistenceRepository {
  private queue = Promise.resolve()
  private active = new Map<string, Run>()
  private constructor(
    private file: WorkspaceFile,
    private data: Workspace,
  ) {}
  static async connect(root: string, legacy?: string) {
    const warning = legacy ? await migrateLegacy(root, legacy) : null
    const file = new WorkspaceFile(root)
    const repo = new PersistenceRepository(file, await file.open())
    if (warning) file.warning = warning
    repo.active = await recoverActive(
      file,
      new Set(
        repo.data.projects.flatMap((p) => p.profiles.map((t) => t.profileId)),
      ),
    )
    await repo.reconcileStaleRuns()
    return repo
  }
  get warning() {
    return this.file.warning
  }
  close() {
    return this.queue
  }

  private enqueue<T>(action: () => Promise<T>) {
    const result = this.queue.then(action)
    this.queue = result.then(
      () => undefined,
      () => undefined,
    )
    return result
  }
  private change<T>(action: (value: Workspace) => T) {
    return this.enqueue(async () => {
      const draft = structuredClone(this.data)
      const result = action(draft)
      const next = validateWorkspace(draft)
      await this.file.save(next)
      this.data = next
      return structuredClone(result)
    })
  }

  async loadWorkspace(): Promise<WorkspaceBootstrap> {
    await this.queue
    const { projects, selection } = this.data
    return structuredClone({ projects, selection })
  }
  async terminalLabel(profileId: string) {
    await this.queue
    for (const project of this.data.projects) {
      const profile = project.profiles.find(
        (item) => item.profileId === profileId,
      )
      if (profile)
        return {
          projectId: project.projectId,
          projectName: project.remarkName || project.name,
          terminalName: profile.displayName,
        }
    }
    return null
  }
  async listAIProviders() {
    await this.queue
    return structuredClone(this.data.providers)
  }
  async findAIProvider(id: string) {
    return (await this.listAIProviders()).find((p) => p.id === id) ?? null
  }
  saveAIProvider(input: Provider) {
    return this.change((data) => {
      const i = data.providers.findIndex((p) => p.id === input.id)
      if (i < 0) data.providers.push(input)
      else data.providers[i] = { ...data.providers[i], ...input }
      return input
    })
  }
  deleteAIProvider(id: string) {
    return this.change((data) => {
      const row = required(
        data.providers.find((p) => p.id === id),
        'AI provider',
      )
      data.providers = data.providers.filter((p) => p.id !== id)
      return row
    })
  }

  importProject(input: {
    name: string
    displayPath: string
    normalizedPath: string
  }) {
    return this.change((data) => {
      const existing = data.projects.find(
        (p) => normalizeProjectPath(p.path) === input.normalizedPath,
      )
      if (existing) return existing
      const created = {
        projectId: randomUUID(),
        name: input.name,
        path: input.displayPath,
        remarkName: null,
        purpose: null,
        orderIndex: nextOrder(data.projects),
        profiles: [],
      }
      data.projects.push(created)
      return created
    })
  }
  updateProjectAnnotations(
    id: string,
    input: {
      remarkName: string | null
      purpose: string | null
      pinned?: boolean
      group?: string | null
    },
  ) {
    return this.change((data) => {
      Object.assign(project(data, id), input)
    })
  }
  createProfile(input: {
    projectId: string
    displayName: string
    workingDirectory: string
    executable: string
    arguments: string[]
  }) {
    return this.change((data) => {
      const { profiles } = project(data, input.projectId)
      const created = {
        profileId: randomUUID(),
        projectId: input.projectId,
        displayName: input.displayName,
        workingDirectory: input.workingDirectory,
        executable: input.executable,
        arguments: input.arguments,
        startupCommand: null,
        autoStart: false,
        restartPolicy: 'never' as const,
        orderIndex: nextOrder(profiles),
      }
      profiles.push(created)
      return created
    })
  }
  renameProfile(id: string, displayName: string) {
    return this.change((data) => {
      required(
        owner(data, id).profiles.find((p) => p.profileId === id),
        'Terminal profile',
      ).displayName = displayName
    })
  }
  reorderProfiles(projectId: string, ids: string[]) {
    return this.change((data) => {
      const p = project(data, projectId)
      const byId = new Map(p.profiles.map((t) => [t.profileId, t]))
      if (
        ids.length !== byId.size ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => !byId.has(id))
      )
        throw new Error(
          'Terminal reorder must include every profile in this project exactly once',
        )
      p.profiles = ids.map((id, orderIndex) => ({
        ...byId.get(id)!,
        orderIndex,
      }))
    })
  }
  async taskPlan(id: string) {
    await this.queue
    const p = project(this.data, id)
    const commands = readCommands(this.data, id)
    validateCommands(
      p.profiles.map((t) => t.profileId),
      commands,
    )
    return {
      commands,
      path: p.path,
      name: p.remarkName || p.name,
      profiles: structuredClone(p.profiles),
    }
  }
  saveCommands(id: string, commands: Command[]) {
    return this.change((data) => {
      validateCommands(
        project(data, id).profiles.map((t) => t.profileId),
        commands,
      )
      writeCommands(data, id, commands)
    })
  }
  deleteProject(id: string) {
    return this.remove(id, null)
  }
  deleteProfile(id: string) {
    return this.remove(null, id)
  }
  private async remove(projectId: string | null, profileId: string | null) {
    const removed = await this.change((data) => {
      const p = projectId ? project(data, projectId) : owner(data, profileId!)
      const ids = profileId ? [profileId] : p.profiles.map((t) => t.profileId)
      const commands = readCommands(data, p.projectId).filter(
        (c) => !ids.includes(c.profileId),
      )
      if (commands.some((c) => c.dependencies.some((key) => ids.includes(key))))
        throw new Error('Remove task dependencies first')
      writeCommands(data, p.projectId, commands)
      if (projectId) data.projects = data.projects.filter((item) => item !== p)
      else
        p.profiles = p.profiles
          .filter((t) => t.profileId !== profileId)
          .map((t, orderIndex) => ({ ...t, orderIndex }))
      data.tasks = data.tasks.filter((t) => !ids.includes(t.profileId))
      const tasks = new Set(data.tasks.map((t) => t.id))
      data.edges = data.edges.filter(
        (e) => tasks.has(e.taskId) && tasks.has(e.prerequisiteTaskId),
      )
      return ids
    })
    await this.enqueue(async () => {
      for (const [key, run] of this.active)
        if (removed.includes(run.profileId)) this.active.delete(key)
      await saveActive(this.file.root, this.active)
      for (const id of removed)
        await rm(path.join(this.file.root, 'history', id), {
          recursive: true,
          force: true,
        }).catch(() => {
          this.file.warning = 'Could not remove retired history.'
        })
    })
  }
  saveSelection(selection: WorkspaceSelection) {
    return this.enqueue(async () => {
      const next = normalizeSelection(
        this.data.projects,
        structuredClone(selection),
      )
      if (JSON.stringify(next) === JSON.stringify(this.data.selection)) return
      await this.file.saveSession(next)
      this.data.selection = next
    })
  }
  replaceTaskDependencies(id: string, edges: TaskDependencyEdge[]) {
    return this.change((data) => {
      project(data, id)
      const ids = new Set(
        data.tasks.filter((t) => t.projectId === id).map((t) => t.id),
      )
      if (
        edges.some((e) => !ids.has(e.taskId) || !ids.has(e.prerequisiteTaskId))
      )
        throw new Error('Task outside project')
      data.edges = [...data.edges.filter((e) => !ids.has(e.taskId)), ...edges]
    })
  }

  private async record(run: Run) {
    const row = runSchema.parse(run)
    const next = new Map(this.active)
    if (['starting', 'running', 'stopping'].includes(row.state))
      next.set(row.id, row)
    else {
      await appendSummary(this.file.root, row)
      next.delete(row.id)
    }
    await saveActive(this.file.root, next)
    this.active = next
  }
  private async reconcileStaleRuns() {
    for (const id of [...this.active.keys()])
      await this.finishRun(id, {
        state: 'interrupted',
        errorSummary: 'Application exited before the terminal run completed',
      })
  }
  startRun(
    input: Pick<Run, 'profileId' | 'applicationInstanceId' | 'diagnosticPid'>,
  ) {
    return this.enqueue(async () => {
      owner(this.data, input.profileId)
      const id = randomUUID()
      await this.record({
        ...input,
        id,
        state: 'running',
        startedAt: new Date().toISOString(),
      })
      return id
    })
  }
  markRunStopping(id: string) {
    return this.enqueue(async () => {
      const run = this.active.get(id)
      if (run) await this.record({ ...run, state: 'stopping' })
    })
  }
  finishRun(
    id: string,
    input: {
      state: 'exited' | 'failed' | 'interrupted'
      exitCode?: number
      errorSummary?: string
      logPath?: string
    },
  ) {
    return this.enqueue(async () => {
      const run = this.active.get(id)
      if (!run) return
      const now = new Date()
      await this.record({
        ...run,
        ...input,
        finishedAt: now.toISOString(),
        durationMs: Math.max(0, now.getTime() - Date.parse(run.startedAt)),
      })
    })
  }
}
