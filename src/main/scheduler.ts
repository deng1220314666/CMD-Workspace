import { randomUUID } from 'node:crypto'
import { stat, realpath } from 'node:fs/promises'
import { connect } from 'node:net'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { stripVTControlCharacters } from 'node:util'
import type { Command, Progress, TaskStatus } from '../shared/tasks'
import type { TerminalManager } from './terminal-manager'
import type { PersistenceRepository } from '../storage/repository'

export interface Job extends Command {
  name: string
}
export async function resolveJob(
  c: Command,
  base: string,
  name: string,
): Promise<Job> {
  if (!(await stat(base)).isDirectory())
    throw new Error('Invalid project directory')
  const cwd = await realpath(path.resolve(base, c.cwd || '.'))
  if (!(await stat(cwd)).isDirectory())
    throw new Error('Invalid task directory')
  const input = c.executable
  if (!path.isAbsolute(input) && !/^[-\w.]+$/.test(input))
    throw new Error('Use a program name or absolute path')
  const exe =
    process.platform === 'win32' && !path.extname(input)
      ? input + '.exe'
      : input
  const candidates = path.isAbsolute(exe)
    ? [exe]
    : (process.env.PATH ?? '')
        .split(path.delimiter)
        .filter((p) => path.isAbsolute(p))
        .map((p) => path.join(p, exe))
  for (const candidate of candidates) {
    if (!(await stat(candidate).catch(() => null))?.isFile()) continue
    const executable = await realpath(candidate)
    if (process.platform === 'win32' && !/\.exe$/i.test(executable)) break
    if (
      /^(cmd|powershell|pwsh|wscript|cscript|mshta|bash|sh)(\.exe)?$/i.test(
        path.basename(executable),
      )
    )
      throw new Error('Run a program directly instead of a shell')
    return { ...c, executable, cwd, name }
  }
  throw new Error('Executable not found. Use a full executable path.')
}
export function selectJobs(commands: Command[], target?: string) {
  const wanted = new Set<string>()
  function add(id: string) {
    if (wanted.has(id)) return
    const job = commands.find((c) => c.profileId === id)
    if (!job) throw new Error('Unknown task')
    wanted.add(id)
    job.dependencies.forEach(add)
  }
  if (target) add(target)
  return commands.filter((c) => !target || wanted.has(c.profileId))
}
async function probe(job: Job, ms: number) {
  if (job.ready === 'tcp')
    return new Promise<boolean>((resolve) => {
      const socket = connect({ host: '127.0.0.1', port: job.port })
      const done = (ok: boolean) => {
        socket.destroy()
        resolve(ok)
      }
      socket.setTimeout(ms, () => done(false))
      socket.once('connect', () => done(true)).once('error', () => done(false))
    })
  try {
    const result = await fetch('http://127.0.0.1:' + job.port + job.route, {
      redirect: 'manual',
      signal: AbortSignal.timeout(ms),
    })
    await result.body?.cancel()
    return result.ok
  } catch {
    return false
  }
}
interface Item extends Progress {
  cancel: boolean
  terminal?: string
  done: boolean
}
function mask(text: string) {
  return stripVTControlCharacters(text)
    .replace(
      /((?:authorization|token|password|secret|api[_-]?key)\s*[:=]\s*)(?:bearer\s+)?[^\s,]+/gi,
      '$1***',
    )
    .slice(-4096)
}
export class TaskRun {
  readonly id = randomUUID()
  readonly items = new Map<string, Item>()
  constructor(
    private manager: TerminalManager,
    private repo: PersistenceRepository,
    private instance: string,
    private jobs: Job[],
  ) {
    for (const job of jobs)
      this.items.set(job.profileId, {
        profileId: job.profileId,
        phase: 'pending',
        attempt: 0,
        cancel: false,
        done: false,
      })
  }
  get running() {
    return [...this.items.values()].some((i) => !i.done)
  }
  status(): TaskStatus {
    return {
      runId: this.id,
      running: this.running,
      items: [...this.items.values()].map((i) => ({
        profileId: i.profileId,
        phase: i.phase,
        attempt: i.attempt,
        pid: i.pid,
        reason: i.reason,
        output: i.output,
      })),
    }
  }
  stop(id?: string) {
    for (const item of this.items.values())
      if (!item.done && (!id || id === item.profileId)) {
        item.cancel = true
        item.phase = 'stopping'
      }
  }
  async start() {
    await Promise.all(
      this.jobs.map(async (job) => {
        const item = this.items.get(job.profileId)!
        try {
          await this.execute(job, item)
        } catch (error) {
          item.reason = String(error)
          item.phase = 'failed'
        } finally {
          if (item.cancel && !item.terminal) item.phase = 'stopped'
          item.done = true
        }
      }),
    )
  }
  private async execute(job: Job, item: Item) {
    const deps = job.dependencies.map((id) => this.items.get(id)!)
    const deadline = Date.now() + job.timeout * 1000
    while (!deps.every((d) => d.phase === 'ready' || d.phase === 'succeeded')) {
      if (item.cancel) return
      if (
        deps.some((d) => d.done && d.phase !== 'succeeded') ||
        Date.now() >= deadline
      ) {
        item.phase = 'blocked'
        item.reason = 'Dependency failed or timed out'
        return
      }
      await sleep(100)
    }
    while (!item.cancel) {
      item.attempt++
      item.phase = 'starting'
      item.reason = undefined
      const ok = await this.attempt(job, item)
      if (item.cancel) return
      if (
        item.attempt > job.retries ||
        job.restart === 'never' ||
        (ok && job.restart !== 'always')
      ) {
        item.phase = ok ? 'succeeded' : 'failed'
        return
      }
      item.phase = 'retrying'
      for (let i = 0; i < 10 * item.attempt && !item.cancel; i++)
        await sleep(100)
    }
  }
  private async attempt(job: Job, item: Item) {
    const runtime = await this.manager.create(
      {
        profileId: job.profileId,
        cwd: job.cwd,
        shell: 'cmd',
        cols: 110,
        rows: 30,
      },
      { executable: job.executable, args: job.args },
    )
    const id = runtime.terminalId
    item.terminal = id
    item.pid = runtime.pid
    let runId: string | undefined
    let ok = false
    let exitCode: number | undefined
    try {
      runId = await this.repo.startRun({
        profileId: job.profileId,
        diagnosticPid: runtime.pid,
        applicationInstanceId: this.instance,
      })
      const start = Date.now()
      item.phase = 'waiting'
      let outputSequence = -1
      while (!item.cancel) {
        const snapshot = this.manager.snapshot(id)
        if (outputSequence !== snapshot.lastSequence) {
          item.output = mask(snapshot.output)
          outputSequence = snapshot.lastSequence
        }
        const elapsed = Date.now() - start
        if (snapshot.pid === null) {
          exitCode = snapshot.exitCode
          ok =
            exitCode === 0 &&
            (job.ready === 'success' ||
              job.ready === 'started' ||
              item.phase === 'ready')
          if (!ok)
            item.reason =
              exitCode === 0
                ? 'Exited before readiness'
                : exitCode === undefined
                  ? 'Could not start program'
                  : 'Exit ' + exitCode
          return ok
        }
        if (item.phase !== 'ready') {
          const remaining = job.timeout * 1000 - elapsed
          if (remaining <= 0) {
            item.reason = 'Readiness timed out'
            return false
          }
          if (
            job.ready === 'started' ||
            (job.ready === 'delay' && elapsed >= job.delay * 1000) ||
            ((job.ready === 'tcp' || job.ready === 'http') &&
              (await probe(job, Math.min(500, remaining))))
          )
            item.phase = 'ready'
        }
        await sleep(150)
      }
      return false
    } finally {
      try {
        await this.manager.close(id, 'force', this.manager.snapshot(id).pid)
      } catch (error) {
        // Keep ownership until the OS reports exit, even if termination timed out.
        item.reason = String(error)
        item.phase = 'stopping'
        while (this.manager.snapshot(id).pid !== null) {
          if (item.cancel) this.manager.kill(id)
          await sleep(500)
        }
        await this.manager.close(id, 'force', null)
      }
      item.pid = null
      item.terminal = undefined
      if (runId)
        await this.repo.finishRun(runId, {
          state: item.cancel ? 'interrupted' : ok ? 'exited' : 'failed',
          exitCode,
          errorSummary: item.reason,
        })
    }
  }
}
