import { test, expect, afterEach } from 'vitest'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { PersistenceRepository as Repo } from '../src/storage/repository'
import { installImport } from '../src/storage/files'
import { emptyWorkspace } from '../src/storage/model'
const dirs: string[] = []
afterEach(async () => {
  for (const dir of dirs.splice(0))
    await rm(dir, { recursive: true, force: true })
})
async function fixture() {
  const dir = await mkdtemp(path.join(tmpdir(), 'cmd-v2-'))
  dirs.push(dir)
  const legacy = path.join(dir, 'v1'),
    root = path.join(dir, 'v2')
  const projectId = randomUUID(),
    profileId = randomUUID()
  const workspace = emptyWorkspace()
  workspace.projects.push({
    projectId,
    name: 'Alpha',
    path: dir,
    remarkName: null,
    purpose: null,
    orderIndex: 0,
    profiles: [
      {
        profileId,
        projectId,
        displayName: 'Shell',
        workingDirectory: dir,
        autoStart: false,
        restartPolicy: 'never',
        executable: 'cmd.exe',
        arguments: ['/Q'],
        startupCommand: null,
        orderIndex: 0,
      },
    ],
  })
  const input = {
    profileId,
    applicationInstanceId: randomUUID(),
    diagnosticPid: 1,
  }
  await installImport(legacy, {
    workspace,
    runs: [
      {
        ...input,
        id: randomUUID(),
        startedAt: '2025-01-01T00:00:00Z',
        state: 'exited',
      },
    ],
  })
  const read = (name: string) => readFile(path.join(root, name), 'utf8')
  const before = await readFile(path.join(legacy, 'workspace.json'), 'utf8')
  const repo = await Repo.connect(root, legacy)
  expect(await readFile(path.join(legacy, 'workspace.json'), 'utf8')).toBe(
    before,
  )
  return { root, legacy, repo, read, projectId, profileId, input }
}
test('migrates once and saves selection independently', async () => {
  const { repo, read, root, legacy, profileId, projectId } = await fixture()
  expect(
    JSON.parse(await read('history/' + profileId + '/2025-01.jsonl')).state,
  ).toBe('exited')
  const b = await repo.importProject({
    name: 'Beta',
    displayPath: root,
    normalizedPath: root.toLowerCase(),
  })
  const index = await read('workspace.json')
  await repo.saveSelection({
    activeProjectId: b.projectId,
    activeProfileIds: { [b.projectId]: profileId },
  })
  expect(await read('workspace.json')).toBe(index)
  expect(
    JSON.parse(await read('session.json')).activeProfileIds[b.projectId],
  ).toBeNull()
  await repo.updateProjectAnnotations(projectId, {
    pinned: true,
    group: 'Web',
    remarkName: null,
    purpose: null,
  })
  const ids = JSON.parse(await read('workspace.json')).projects
  expect(ids[1]).toBe(JSON.parse(index).projects[1])
  expect(ids[0]).not.toBe(JSON.parse(index).projects[0])
  const data = await (await Repo.connect(root, legacy)).loadWorkspace()
  expect(data.selection.activeProjectId).toBe(b.projectId)
  expect(data.projects[0].pinned).toBe(true)
})
test('recovers exactly one interrupted summary and respects a completed run after a crash', async () => {
  const { repo, read, root, input, profileId } = await fixture()
  const id = await repo.startRun(input)
  const stale = await read('active-runs.json')
  await repo.finishRun(id, { state: 'exited', exitCode: 0 })
  await writeFile(path.join(root, 'active-runs.json'), stale)
  const reopened = await Repo.connect(root)
  await reopened.startRun(input)
  await Repo.connect(root)
  await Repo.connect(root)
  expect(JSON.parse(await read('active-runs.json'))).toEqual([])
  const folder = 'history/' + profileId
  const entries = await readdir(path.join(root, folder))
  const lines = (await Promise.all(entries.map((f) => read(folder + '/' + f))))
    .join('')
    .trim()
    .split('\n')
  expect(lines.map((line) => JSON.parse(line).state).sort()).toEqual([
    'exited',
    'exited',
    'interrupted',
  ])
})
test('restores a valid revision and refuses a newer format', async () => {
  const { root, repo, read, profileId } = await fixture()
  for (let i = 0; i < 8; i++) await repo.renameProfile(profileId, 'Shell ' + i)
  expect((await readdir(path.join(root, 'projects'))).length).toBe(6)
  const key = JSON.parse(await read('workspace.json')).projects[0]
  await writeFile(path.join(root, 'projects', key + '.json'), '{}')
  const restored = await Repo.connect(root)
  expect(restored.warning).toMatch(/Restored/)
  expect(
    (await restored.loadWorkspace()).projects[0].profiles[0].displayName,
  ).toBe('Shell 6')
  await writeFile(path.join(root, 'workspace.json'), '{"version":3}')
  await expect(Repo.connect(root)).rejects.toThrow(/Unsupported/)
})

test('notification labels honor current project names and omit deleted profiles', async () => {
  const { repo, profileId, projectId } = await fixture()
  await repo.updateProjectAnnotations(projectId, {
    remarkName: 'Local',
    purpose: null,
    pinned: false,
    group: null,
  })
  expect(await repo.terminalLabel(profileId)).toEqual({
    projectId,
    projectName: 'Local',
    terminalName: 'Shell',
  })
  await repo.deleteProfile(profileId)
  expect(await repo.terminalLabel(profileId)).toBeNull()
  await repo.close()
})
