import { test, expect, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { TaskRun, selectJobs, type Job } from '../src/main/scheduler'
import type { TerminalManager } from '../src/main/terminal-manager'
import type { PersistenceRepository } from '../src/storage/repository'
import { validateCommands } from '../src/storage/commands'
import { commandSchema } from '../src/shared/tasks'
function job(options: Partial<Job> = {}): Job {
  return {
    name: 'test',
    profileId: randomUUID(),
    cwd: process.cwd(),
    executable: process.execPath,
    args: [],
    ready: 'success',
    port: 3000,
    route: '/',
    delay: 1,
    timeout: 3,
    restart: 'never',
    retries: 0,
    dependencies: [],
    ...options,
  }
}
function fixture(jobs: Job[], codes: (number | null)[]) {
  const order: string[] = []
  const snapshots = new Map()
  const manager = {
    create: vi.fn(async ({ profileId }) => {
      order.push(profileId)
      const code = codes.shift()
      const runtime = {
        terminalId: randomUUID(),
        pid: code === null ? 123 : null,
        exitCode: code,
        lastSequence: 1,
        output: 'password=secret',
      }
      snapshots.set(runtime.terminalId, runtime)
      return runtime
    }),
    snapshot: (id: string) => snapshots.get(id),
    close: vi.fn(async (id: string) => {
      snapshots.delete(id)
    }),
  }
  const repo = { startRun: async () => randomUUID(), finishRun: vi.fn() }
  const run = new TaskRun(
    manager as unknown as TerminalManager,
    repo as unknown as PersistenceRepository,
    randomUUID(),
    jobs,
  )
  return { run, order, manager, repo }
}
test('rejects cycles, foreign profiles, malformed commands and unbounded retries', () => {
  const a = job(),
    b = job({ dependencies: [a.profileId] })
  a.dependencies = [b.profileId]
  expect(() => validateCommands([a.profileId, b.profileId], [a, b])).toThrow(
    /cycle/,
  )
  expect(() => validateCommands([], [a])).toThrow()
  const valid = commandSchema.parse(
    Object.fromEntries(Object.entries(a).filter(([key]) => key !== 'name')),
  )
  for (const delta of [
    { args: ['--password=secret'] },
    { args: ['\0'] },
    { timeout: 0 },
    { retries: 6 },
  ])
    expect(commandSchema.safeParse({ ...valid, ...delta }).success).toBe(false)
})
test('run selected includes prerequisites and masks common credentials', async () => {
  const a = job(),
    b = job({ dependencies: [a.profileId] })
  expect(selectJobs([a, b, job()], b.profileId)).toEqual([a, b])
  const { run, order } = fixture([b, a], [0, 0])
  await run.start()
  expect(order).toEqual([a.profileId, b.profileId])
  expect(
    run
      .status()
      .items.every(
        (i) => i.phase === 'succeeded' && !i.output?.includes('secret'),
      ),
  ).toBe(true)
})
test('bounds retries and blocks dependents on failure', async () => {
  const a = job({ restart: 'failure', retries: 1 }),
    b = job({ dependencies: [a.profileId] })
  const { run, order } = fixture([a, b], [1, 1])
  await run.start()
  expect(order).toEqual([a.profileId, a.profileId])
  expect(run.status().items.map((i) => i.phase)).toEqual(['failed', 'blocked'])
})
test('cancels parallel tasks independently and cancels a waiting dependent', async () => {
  const a = job({ ready: 'started' }),
    b = job({ ready: 'delay' }),
    c = job({ dependencies: [b.profileId] })
  const { run, order, manager } = fixture([a, b, c], [null, null])
  const done = run.start()
  await vi.waitFor(() => expect(run.status().items[0].phase).toBe('ready'))
  run.stop(a.profileId)
  await vi.waitFor(() => expect(run.status().items[0].phase).toBe('stopped'))
  expect(run.running).toBe(true)
  run.stop()
  await done
  expect(order.length).toBe(2)
  expect(manager.close).toHaveBeenCalledTimes(2)
})
test('success gate times out and closes the PTY', async () => {
  const { run, manager } = fixture([job({ timeout: 1 })], [null])
  await run.start()
  expect(run.status().items[0].reason).toMatch(/timed out/)
  expect(manager.close).toHaveBeenCalledOnce()
})
test('local HTTP and TCP gates release only after readiness', async () => {
  const server = createServer((req, res) => {
    res.writeHead(req.url === '/health' ? 204 : 404)
    res.end()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error()
  const a = job({ ready: 'http', port: address.port, route: '/health' }),
    b = job({ ready: 'tcp', port: address.port })
  const c = job({ dependencies: [a.profileId, b.profileId] })
  const { run } = fixture([a, b, c], [null, null, 0])
  const done = run.start()
  try {
    await vi.waitFor(
      () => expect(run.status().items[2].phase).toBe('succeeded'),
      { timeout: 2500 },
    )
  } finally {
    run.stop()
    await done
    server.close()
  }
})

test('only reads task output for new sequences, including the final output', async () => {
  const { run, manager } = fixture([job()], [null])
  const original = manager.snapshot
  const reads = vi.fn((seq: number) => 'line ' + seq + ' password=secret')
  let poll = 0
  manager.snapshot = (id) => {
    const initial = original(id)
    const seq = ++poll < 3 ? 1 : 2
    return {
      ...initial,
      pid: seq === 1 ? 123 : null,
      exitCode: seq === 1 ? undefined : 0,
      lastSequence: seq,
      get output() {
        return reads(seq)
      },
    }
  }
  await run.start()
  expect(reads.mock.calls).toEqual([[1], [2]])
  expect(run.status().items[0].output).toBe('line 2 password=***')
})
