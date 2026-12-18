import path from 'node:path'
import { z } from 'zod'
import { saveSelectionSchema } from '../shared/validation'
import { assertAcyclicDependencies } from './dependency-graph'

export function normalizeProjectPath(value: string) {
  const resolved = path.resolve(value)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}
const id = z.uuid()
const text = z.string().min(1)
const order = z.int().nonnegative()
const timestamps = {
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
}
const profile = z.strictObject({
  profileId: id,
  projectId: id,
  displayName: text,
  executable: text,
  arguments: z.array(z.string()),
  workingDirectory: text,
  startupCommand: z.string().nullable(),
  autoStart: z.boolean(),
  restartPolicy: z.enum(['never', 'on-failure', 'always']),
  orderIndex: order,
  environmentRefs: z.array(z.string()).optional(),
  ...timestamps,
})
const project = z.strictObject({
  projectId: id,
  name: text,
  pinned: z.boolean().optional(),
  group: z.string().max(64).nullable().optional(),
  remarkName: z.string().nullable(),
  purpose: z.string().nullable(),
  path: text,
  orderIndex: order,
  profiles: z.array(profile),
  defaultShell: text.optional(),
  environmentRefs: z.array(z.string()).optional(),
  ...timestamps,
})
export const provider = z.strictObject({
  id,
  credentialId: id,
  name: text,
  type: z.enum(['openai', 'openai-compatible']),
  protocol: z.enum(['responses', 'chat-completions']),
  baseUrl: z.url().refine((value) => {
    if (!URL.canParse(value)) return false
    const url = new URL(value)
    return !url.username && !url.password && !url.search && !url.hash
  }),
  model: text,
  enabled: z.boolean(),
  timeoutMs: z.int().min(1000).max(120000),
  ...timestamps,
})
const task = z.strictObject({
  id,
  projectId: id,
  profileId: id,
  name: text,
  readiness: z.json().nullable(),
  timeoutMs: z.int().positive(),
  retryPolicy: z.json(),
  stopPolicy: z.json(),
  orderIndex: order,
  ...timestamps,
})
export const schema = z.strictObject({
  version: z.literal(1),
  projects: z.array(project),
  selection: saveSelectionSchema,
  tasks: z.array(task),
  edges: z.array(z.strictObject({ taskId: id, prerequisiteTaskId: id })),
  providers: z.array(provider),
  otherState: z.array(
    z.strictObject({
      key: text,
      version: z.int(),
      value: z.json(),
      updatedAt: z.string().optional(),
    }),
  ),
})
export type Workspace = z.infer<typeof schema>
export function emptyWorkspace(): Workspace {
  return {
    version: 1,
    projects: [],
    selection: { activeProjectId: null, activeProfileIds: {} },
    tasks: [],
    edges: [],
    providers: [],
    otherState: [],
  }
}
function unique(values: (string | number)[]) {
  if (new Set(values).size !== values.length)
    throw new Error('Duplicate workspace identifier, path or ordering')
}
export function validateWorkspace(value: unknown) {
  const data = schema.parse(value)
  unique(data.projects.map((p) => p.projectId))
  unique(data.projects.map((p) => normalizeProjectPath(p.path)))
  unique(data.providers.map((p) => p.id))
  unique(data.providers.map((p) => p.credentialId))
  unique(data.tasks.map((t) => t.id))
  unique(data.edges.map((e) => e.taskId + e.prerequisiteTaskId))
  const profiles = new Map<string, string>()
  for (const p of data.projects) {
    unique(p.profiles.map((t) => t.orderIndex))
    for (const t of p.profiles) {
      if (t.projectId !== p.projectId || profiles.has(t.profileId))
        throw new Error('Invalid terminal ownership')
      profiles.set(t.profileId, p.projectId)
    }
  }
  const tasks = new Map(data.tasks.map((t) => [t.id, t.projectId]))
  for (const t of data.tasks)
    if (profiles.get(t.profileId) !== t.projectId)
      throw new Error('Invalid task ownership')
  for (const e of data.edges)
    if (tasks.get(e.taskId) !== tasks.get(e.prerequisiteTaskId))
      throw new Error('Cross-project dependency')
  assertAcyclicDependencies([...tasks.keys()], data.edges)
  normalizeSelection(data.projects, data.selection)
  return data
}
export function normalizeSelection(
  projects: Workspace['projects'],
  selection: Workspace['selection'],
) {
  if (!projects.some((p) => p.projectId === selection.activeProjectId))
    selection.activeProjectId = projects[0]?.projectId ?? null
  selection.activeProfileIds = Object.fromEntries(
    projects.map((p) => {
      const selected = selection.activeProfileIds[p.projectId]
      return [
        p.projectId,
        p.profiles.some((t) => t.profileId === selected)
          ? selected
          : (p.profiles[0]?.profileId ?? null),
      ]
    }),
  )
  return selection
}

export const runSchema = z.strictObject({
  id,
  profileId: id,
  applicationInstanceId: id,
  diagnosticPid: z.int().nullable(),
  startedAt: z.iso.datetime({ offset: true }),
  state: z.enum([
    'starting',
    'running',
    'stopping',
    'failed',
    'exited',
    'interrupted',
  ]),
  finishedAt: z.iso.datetime({ offset: true }).nullish(),
  durationMs: order.nullish(),
  exitCode: z.int().nullish(),
  errorSummary: z.string().nullish(),
  logPath: z.string().nullish(),
})
export type Run = z.infer<typeof runSchema>
