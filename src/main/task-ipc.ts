import { dialog, ipcMain } from 'electron'
import { z } from 'zod'
import { runRequest, taskRequest, stopRequest } from '../shared/tasks'
import type { PersistenceRepository } from '../storage/repository'
import { TaskRun, selectJobs, resolveJob } from './scheduler'
import { TerminalManager } from './terminal-manager'
export function registerTasks(
  repository: () => PersistenceRepository,
  instance: string,
) {
  const manager = new TerminalManager({
    onData: () => {},
    onStatus: () => {},
    maxBufferBytes: 32768,
  })
  const runs = new Map<string, TaskRun>()
  const pending = new Set<string>()
  const idle = (id: string) => {
    if (pending.has(id) || runs.get(id)?.running)
      throw new Error('Stop project tasks first')
  }
  const channels: string[] = []
  function handle<T>(
    name: string,
    schema: z.ZodType<T>,
    action: (request: T) => unknown,
  ) {
    const channel = 'tasks:' + name
    channels.push(channel)
    ipcMain.handle(channel, (event, input) => {
      if (event.senderFrame !== event.sender.mainFrame)
        throw new Error('Invalid frame')
      const result = schema.safeParse(input)
      if (!result.success) throw new Error('Invalid task settings')
      return action(result.data)
    })
  }
  handle(
    'load',
    z.uuid(),
    async (id) => (await repository().taskPlan(id)).commands,
  )
  handle('active', z.null(), () =>
    [...runs].filter(([, run]) => run.running).map(([id]) => id),
  )
  handle('status', z.uuid(), (id) => runs.get(id)?.status() ?? null)
  handle('save', taskRequest, async ({ projectId, commands }) => {
    idle(projectId)
    await repository().saveCommands(projectId, commands)
    runs.delete(projectId)
  })
  handle('stop', stopRequest, ({ projectId, runId, profileId }) => {
    const run = runs.get(projectId)
    if (!run || run.id !== runId) throw new Error('Task run changed')
    run.stop(profileId)
  })
  handle(
    'run',
    runRequest,
    async ({ projectId, commands, target, language }) => {
      idle(projectId)
      pending.add(projectId)
      try {
        const repo = repository()
        const plan = await repo.taskPlan(projectId)
        if (
          !commands.length ||
          JSON.stringify(plan.commands) !== JSON.stringify(commands)
        )
          throw new Error('Save tasks before running')
        const jobs = await Promise.all(
          selectJobs(commands, target).map((c) =>
            resolveJob(
              c,
              plan.path,
              plan.profiles.find((p) => p.profileId === c.profileId)!
                .displayName,
            ),
          ),
        )
        const zh = language === 'zh'
        const choice = await dialog.showMessageBox({
          type: 'warning',
          message:
            (zh ? '运行项目任务？' : 'Run project tasks?') + ' ' + plan.name,
          detail:
            jobs
              .map(
                (j) =>
                  j.name +
                  ' · ' +
                  j.executable +
                  '\n' +
                  j.cwd +
                  ' · ' +
                  (zh ? '参数 ' : 'Arguments ') +
                  JSON.stringify(
                    j.args.map((arg) =>
                      /(token|password|api[_-]?key|secret|bearer|authorization|:\/\/[^/]+@)/i.test(
                        arg,
                      )
                        ? '***'
                        : arg,
                    ),
                  ),
              )
              .join('\n\n') +
            '\n\n' +
            (zh
              ? '仅运行已核对参数的可信程序。超时会终止进程树。'
              : 'Review arguments and run trusted programs only. Timeout ends the process tree.'),
          buttons: zh ? ['取消', '运行'] : ['Cancel', 'Run'],
          defaultId: 0,
          cancelId: 0,
        })
        if (choice.response !== 1) return
        const run = new TaskRun(manager, repo, instance, jobs)
        runs.set(projectId, run)
        void run.start()
      } finally {
        pending.delete(projectId)
      }
    },
  )
  return {
    idle,
    hasLive: () => [...runs.values()].some((run) => run.running),
    dispose: () => {
      for (const channel of channels) ipcMain.removeHandler(channel)
      for (const run of runs.values()) run.stop()
      manager.dispose()
    },
  }
}
