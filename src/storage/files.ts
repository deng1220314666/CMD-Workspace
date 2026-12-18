import { createHash, randomUUID } from 'node:crypto'
import {
  mkdir,
  rm,
  stat,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from 'node:fs/promises'
import path from 'node:path'
import { saveSelectionSchema } from '../shared/validation'
import { z } from 'zod'
import {
  emptyWorkspace,
  runSchema,
  schema,
  validateWorkspace,
  type Workspace,
} from './model'

export async function readOptional(file: string) {
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export async function atomicWrite(file: string, content: string) {
  const tmp = file + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(tmp, content, { flag: 'wx', mode: 0o600, flush: true })
    await rename(tmp, file)
  } finally {
    await unlink(tmp).catch(() => undefined)
  }
}

export function validateImport(input: unknown) {
  const { workspace, runs } = z
    .strictObject({ workspace: schema, runs: z.array(runSchema) })
    .parse(input)
  const data = validateWorkspace(workspace)
  const profiles = new Set(
    data.projects.flatMap((p) => p.profiles.map((t) => t.profileId)),
  )
  if (
    runs.some((r) => !profiles.has(r.profileId)) ||
    new Set(runs.map((r) => r.id)).size !== runs.length
  )
    throw new Error('Invalid imported run IDs or profiles')
  return { workspace: data, runs }
}

// Publish the entire import in one directory rename. Never merge with live data.
export async function installImport(root: string, input: unknown) {
  const { workspace, runs } = validateImport(input)
  const exists = await stat(root).catch((error) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (exists) throw new Error('Workspace already exists')
  const staging = root + '.import-' + randomUUID()
  await mkdir(staging, { recursive: true })
  try {
    const files = new Map<string, string[]>()
    for (const run of runs) {
      const lines = files.get(run.profileId) ?? []
      lines.push(JSON.stringify(run))
      files.set(run.profileId, lines)
    }
    for (const [profileId, lines] of files)
      await atomicWrite(
        historyPath(staging, profileId),
        lines.join('\n') + '\n',
      )
    const snapshot = JSON.stringify(workspace, null, 2)
    await atomicWrite(path.join(staging, 'workspace.json'), snapshot)
    await atomicWrite(path.join(staging, 'workspace.0.bak'), snapshot)
    await rename(staging, root)
  } catch (error) {
    await rm(staging, { recursive: true, force: true })
    throw error
  }
}

export function historyPath(root: string, profileId: string) {
  return path.join(root, z.uuid().parse(profileId) + '.jsonl')
}

class UnsupportedVersion extends Error {}
function decode(text: string) {
  const value = JSON.parse(text)
  if (value?.version !== undefined && value.version !== 1)
    throw new UnsupportedVersion(
      'Unsupported workspace version. Open it with a compatible release.',
    )
  return validateWorkspace(value)
}

const manifest = schema.omit({ selection: true }).extend({
  version: z.literal(2),
  projects: z.array(z.string().regex(/^[a-f0-9]{64}$/)),
})
function digest(content: string) {
  return createHash('sha256').update(content).digest('hex')
}

export class WorkspaceFile {
  readonly file: string
  private current = ''
  private revision = 0
  warning: string | null = null
  constructor(readonly root: string) {
    this.file = path.join(root, 'workspace.json')
  }

  async saveSession(selection: Workspace['selection']) {
    await atomicWrite(
      path.join(this.root, 'session.json'),
      JSON.stringify(selection),
    )
  }
  private async load(text: string, legacy: boolean) {
    if (legacy) return decode(text)
    const value = JSON.parse(text)
    if (value?.version !== undefined && value.version !== 2)
      throw new UnsupportedVersion('Unsupported workspace version')
    const index = manifest.parse(value)
    const projects = await Promise.all(
      index.projects.map(async (key) => {
        const raw = await readFile(
          path.join(this.root, 'projects', key + '.json'),
          'utf8',
        )
        if (digest(raw) !== key) throw new Error('Invalid project revision')
        return JSON.parse(raw)
      }),
    )
    let selection = emptyWorkspace().selection
    const raw = await readOptional(path.join(this.root, 'session.json'))
    if (raw !== null) {
      try {
        selection = saveSelectionSchema.parse(JSON.parse(raw))
      } catch {
        this.warning = 'Invalid session. Restored default selection.'
      }
    }
    return validateWorkspace({ ...index, version: 1, projects, selection })
  }
  async open(legacy = false) {
    if (!legacy)
      await mkdir(path.join(this.root, 'projects'), { recursive: true })
    const names = await this.backups()
    this.revision = Number(names[0]?.split('.')[1] ?? 0)
    const text = await readOptional(this.file)
    if (text !== null) {
      try {
        const data = await this.load(text, legacy)
        this.current = text
        return data
      } catch (error) {
        if (error instanceof UnsupportedVersion) throw error
      }
    } else if (!names.length) {
      if (
        legacy ||
        (await readdir(this.root)).some((name) => name !== 'projects') ||
        (await readdir(path.join(this.root, 'projects'))).length
      )
        throw new Error(
          'Missing workspace.json. Restore the workspace folder from backup.',
        )
      const data = emptyWorkspace()
      await this.save(data)
      return data
    }
    for (const name of names) {
      const backup = await readOptional(path.join(this.root, name))
      if (!backup) continue
      let data: Workspace
      try {
        data = await this.load(backup, legacy)
      } catch (error) {
        if (error instanceof UnsupportedVersion) throw error
        continue
      }
      if (!legacy) {
        if (text !== null)
          await atomicWrite(this.file + '.invalid-' + randomUUID(), text)
        await atomicWrite(this.file, backup)
      }
      this.current = backup
      this.warning =
        'Restored workspace.json from ' + name + '. Check recent changes.'
      return data
    }
    throw new Error(
      'Invalid workspace.json and no valid backup. Restore files in ' +
        this.root,
    )
  }

  private async backups() {
    return (await readdir(this.root))
      .filter((n) => /^workspace\.\d+\.bak$/.test(n))
      .sort((a, b) => Number(b.split('.')[1]) - Number(a.split('.')[1]))
  }

  async save(data: Workspace) {
    const { tasks, edges, providers, otherState } = data
    const dir = path.join(this.root, 'projects')
    await mkdir(dir, { recursive: true })
    const previous = new Set<string>(
      this.current ? JSON.parse(this.current).projects : [],
    )
    const projects = []
    for (const project of data.projects) {
      const raw = JSON.stringify(project, null, 2)
      const key = digest(raw)
      if (!previous.has(key))
        await atomicWrite(path.join(dir, key + '.json'), raw)
      projects.push(key)
    }
    const next = JSON.stringify(
      { version: 2, projects, tasks, edges, providers, otherState },
      null,
      2,
    )
    if (this.current === next) return
    if (this.current) {
      const backup = path.join(
        this.root,
        'workspace.' + ++this.revision + '.bak',
      )
      await atomicWrite(backup, this.current)
      for (const name of (await this.backups()).slice(5))
        await unlink(path.join(this.root, name))
    }
    await atomicWrite(this.file, next)
    if (!this.current)
      await atomicWrite(path.join(this.root, 'workspace.0.bak'), next)
    this.current = next
    // Prune only revisions no longer reachable from any retained manifest.
    await this.prune(dir, projects).catch(() => {
      this.warning = 'Could not prune old project revisions.'
    })
  }
  private async prune(dir: string, projects: string[]) {
    const keep = new Set(projects)
    for (const name of await this.backups()) {
      const index = manifest.parse(
        JSON.parse(await readFile(path.join(this.root, name), 'utf8')),
      )
      for (const key of index.projects) keep.add(key)
    }
    for (const name of await readdir(dir))
      if (/^[a-f0-9]{64}\.json$/.test(name) && !keep.has(name.slice(0, -5)))
        await unlink(path.join(dir, name))
  }
}
