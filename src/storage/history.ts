import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { appendFile, mkdir, rename, rm, stat } from 'node:fs/promises'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { z } from 'zod'
import { atomicWrite, historyPath, readOptional, WorkspaceFile } from './files'
import { runSchema, type Run } from './model'

export async function exists(dir: string) {
  return stat(dir).then(
    () => true,
    (error) => {
      if (error.code === 'ENOENT') return false
      throw error
    },
  )
}
const activeFile = (root: string) => path.join(root, 'active-runs.json')
export async function saveActive(root: string, active: Map<string, Run>) {
  await atomicWrite(activeFile(root), JSON.stringify([...active.values()]))
}
function archive(root: string, row: Run) {
  return path.join(
    root,
    'history',
    z.uuid().parse(row.profileId),
    row.startedAt.slice(0, 7) + '.jsonl',
  )
}
export async function appendSummary(root: string, row: Run) {
  const file = archive(root, row)
  await mkdir(path.dirname(file), { recursive: true })
  await appendFile(file, JSON.stringify(row) + '\n', {
    flush: true,
    mode: 0o600,
  })
}
export async function recoverActive(
  store: WorkspaceFile,
  profiles: Set<string>,
) {
  const root = store.root
  try {
    const rows = z
      .array(runSchema)
      .parse(JSON.parse((await readOptional(activeFile(root))) ?? '[]'))
    return await reconcile(root, profiles, rows, store)
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof z.ZodError))
      throw error
    await rename(
      activeFile(root),
      activeFile(root) + '.invalid-' + randomUUID(),
    )
    store.warning = 'Damaged active run index saved separately.'
    return new Map<string, Run>()
  }
}
async function reconcile(
  root: string,
  profiles: Set<string>,
  rows: Run[],
  store: WorkspaceFile,
) {
  const active = new Map<string, Run>()
  for (const row of rows) {
    if (!profiles.has(row.profileId)) continue
    // A crash can leave a completed summary on disk before the active index is cleared.
    const file = archive(root, row)
    const text = (await readOptional(file)) ?? ''
    let finished = false
    for (const line of text.split('\n')) {
      if (!line) continue
      try {
        const data = runSchema.parse(JSON.parse(line))
        if (data.id === row.id && !isLive(data)) finished = true
      } catch {
        store.warning =
          'Damaged run history entries ignored. Original file preserved.'
      }
    }
    if (text && !text.endsWith('\n')) await appendFile(file, '\n')
    if (!finished) active.set(row.id, row)
  }
  if (rows.length !== active.size) await saveActive(root, active)
  return active
}
function isLive(row: Run) {
  return ['starting', 'running', 'stopping'].includes(row.state)
}

export async function migrateLegacy(root: string, legacy: string) {
  if ((await exists(root)) || !(await exists(legacy))) return
  const source = new WorkspaceFile(legacy)
  const data = await source.open(true)
  const staging = root + '.migrate-' + randomUUID()
  const target = new WorkspaceFile(staging)
  const active = new Map<string, Run>()
  try {
    await target.save(data)
    await target.saveSession(data.selection)
    for (const profile of data.projects.flatMap((p) => p.profiles)) {
      const file = historyPath(legacy, profile.profileId)
      if (!(await exists(file))) continue
      let currentFile = '',
        buffer = ''
      const flush = async () => {
        if (buffer)
          await appendFile(currentFile, buffer, { flush: true, mode: 0o600 })
        buffer = ''
      }
      const stream = createReadStream(file, { encoding: 'utf8' })
      const lines = createInterface({ input: stream, crlfDelay: Infinity })
      try {
        for await (const line of lines) {
          if (!line) continue
          let row: Run
          try {
            row = runSchema.parse(JSON.parse(line))
            if (row.profileId !== profile.profileId)
              throw new Error('Profile mismatch')
          } catch {
            source.warning =
              'Skipped invalid history entries. Originals retained in workspace-v1.'
            continue
          }
          if (isLive(row)) active.set(row.id, row)
          else {
            active.delete(row.id)
            const dest = archive(staging, row)
            if (dest !== currentFile) {
              await flush()
              currentFile = dest
              await mkdir(path.dirname(dest), { recursive: true })
            }
            buffer += JSON.stringify(row) + '\n'
            if (buffer.length >= 262144) await flush()
          }
        }
        await flush()
      } finally {
        lines.close()
        stream.destroy()
      }
    }
    await saveActive(staging, active)
    await new WorkspaceFile(staging).open()
    await rename(staging, root)
    return source.warning
  } catch (error) {
    await rm(staging, { recursive: true, force: true })
    throw error
  }
}
