import { existsSync } from 'node:fs'
import { mkdir, link, unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { Client } from 'pg'
import { validateImport, atomicWrite } from '../dist/storage/files.js'

if (existsSync('.env') && !process.env.DATABASE_URL) process.loadEnvFile('.env')
if (!process.env.DATABASE_URL)
  throw new Error('Set DATABASE_URL for the legacy export only.')
const dir = '.local-migration'
const destination = dir + '/workspace-import.json'
if (existsSync(destination))
  throw new Error(
    'Export already exists. Move the previous export to a safe location first.',
  )
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
})
const rows = async (sql) =>
  (await client.query(sql)).rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([k, v]) => [
        k.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
        v instanceof Date ? v.toISOString() : v,
      ]),
    ),
  )

async function snapshot() {
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const projects = await rows(
    'SELECT * FROM public.projects ORDER BY order_index,created_at',
  )
  const profiles = await rows(
    'SELECT * FROM public.terminal_profiles ORDER BY order_index,created_at',
  )
  const state = await rows('SELECT * FROM public.application_state')
  const [{ hasProviders }] = await rows(
    "SELECT to_regclass('public.ai_providers') IS NOT NULL AS has_providers",
  )
  const workspace = {
    version: 1,
    projects: projects.map(({ id, displayPath, normalizedPath, ...p }) => {
      if (!normalizedPath) throw new Error('Missing normalized project path')
      return {
        ...p,
        projectId: id,
        path: displayPath,
        remarkName: p.remarkName ?? null,
        purpose: p.purpose ?? null,
        profiles: profiles
          .filter((t) => t.projectId === id)
          .map(({ id, ...t }) => ({ ...t, profileId: id })),
      }
    }),
    selection: state.find((s) => s.key === 'workspace-selection')?.value ?? {
      activeProjectId: null,
      activeProfileIds: {},
    },
    otherState: state.filter((s) => s.key !== 'workspace-selection'),
    providers: hasProviders
      ? await rows('SELECT * FROM public.ai_providers ORDER BY created_at')
      : [],
    tasks: await rows(
      'SELECT * FROM public.tasks ORDER BY order_index,created_at',
    ),
    edges: await rows('SELECT * FROM public.task_dependencies'),
  }
  if (workspace.projects.flatMap((p) => p.profiles).length !== profiles.length)
    throw new Error('Orphaned terminal profile')
  const runs = await rows(
    'SELECT * FROM public.terminal_runs ORDER BY started_at',
  )
  await client.query('COMMIT')
  return validateImport({ workspace, runs })
}

try {
  await client.connect()
  const data = await snapshot()
  await mkdir(dir, { recursive: true })
  const temp = dir + '/' + randomUUID() + '.json'
  await atomicWrite(temp, JSON.stringify(data, null, 2))
  try {
    await link(temp, destination)
  } finally {
    await unlink(temp)
  }
  console.log(
    'Validated export:',
    data.workspace.projects.length,
    'projects,',
    data.workspace.projects.flatMap((p) => p.profiles).length,
    'profiles,',
    data.runs.length,
    'runs. Saved to',
    destination,
  )
} catch (error) {
  console.error(
    'Export failed. Check the legacy database schema, permissions and output path.',
    error.code ?? error.name,
  )
  process.exitCode = 1
} finally {
  await client.end()
}
