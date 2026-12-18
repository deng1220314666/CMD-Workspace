import { useEffect, useState } from 'react'
import type { Command, TaskStatus } from '../../../shared/tasks'
import { language, message, tr } from '../i18n'
import type { WorkspaceProject } from '../workspace-state'
function blank(profileId: string): Command {
  return {
    profileId,
    executable: '',
    args: [],
    cwd: '',
    dependencies: [],
    ready: 'success',
    delay: 2,
    port: 3000,
    route: '/',
    timeout: 60,
    restart: 'never',
    retries: 0,
  }
}
export function TaskPanel({
  project,
  close,
}: {
  project: WorkspaceProject
  close: () => void
}) {
  const { projectId, terminals } = project
  const [selected, select] = useState(
    project.activeProfileId ?? terminals[0].profileId,
  )
  const [commands, set] = useState<Command[]>([])
  const [status, update] = useState<TaskStatus | null>(null)
  const [dirty, mark] = useState(false)
  const [busy, lock] = useState(true)
  const [error, report] = useState('')
  const zh = language() === 'zh'
  const t = (cn: string, en: string) => (zh ? cn : en)
  const api = window.cmdWorkspace.tasks
  useEffect(() => {
    let disposed = false
    let timer: number
    async function poll() {
      try {
        const next = await api.status(projectId)
        if (!disposed) update(next)
      } catch (e) {
        if (!disposed) report(message(e))
      }
      if (!disposed) timer = window.setTimeout(poll, 500)
    }
    void api
      .load(projectId)
      .then(async (data) => {
        if (!disposed) {
          set(data)
          await poll()
          lock(false)
        }
      })
      .catch((e) => report(message(e)))
    return () => {
      disposed = true
      clearTimeout(timer)
    }
  }, [api, projectId])
  const command =
    commands.find((c) => c.profileId === selected) ?? blank(selected)
  function change(delta: Partial<Command>) {
    const next = { ...command, ...delta }
    set(
      commands.some((c) => c.profileId === selected)
        ? commands.map((c) => (c.profileId === selected ? next : c))
        : [...commands, next],
    )
    mark(true)
  }
  const current = status?.items.find((i) => i.profileId === selected)
  const running = !!status?.running
  async function act(action: () => Promise<void>) {
    lock(true)
    report('')
    try {
      await action()
      update(await api.status(projectId))
    } catch (e) {
      report(message(e))
    } finally {
      lock(false)
    }
  }
  function run(target?: string) {
    void act(() =>
      api.run({ projectId, commands, target, language: language() }),
    )
  }
  function stop(profileId?: string) {
    if (
      status &&
      window.confirm(
        t(
          '终止所选任务的进程树并取消重试？',
          'End the selected process trees and cancel retries?',
        ),
      )
    )
      void act(() => api.stop({ projectId, runId: status.runId, profileId }))
  }
  const number = (
    key: 'delay' | 'port' | 'timeout' | 'retries',
    label: string,
    max: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={key === 'retries' ? 0 : 1}
        max={max}
        value={command[key]}
        onChange={(e) => change({ [key]: Number(e.target.value) })}
      />
    </label>
  )
  const configured = commands.some((c) => c.profileId === selected)
  return (
    <div className="modal-backdrop">
      <section
        className="task-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-heading"
      >
        <header>
          <div>
            <p className="eyebrow">{project.remarkName || project.name}</p>
            <h2 id="task-heading">{t('启动任务', 'Project tasks')}</h2>
          </div>
          <button
            onClick={() => {
              if (
                !dirty ||
                window.confirm(
                  t('放弃未保存的修改？', 'Discard unsaved changes?'),
                )
              )
                close()
            }}
          >
            {tr('Close')}
          </button>
        </header>
        <div className="task-body">
          <nav>
            {terminals.map((tab) => {
              const item = status?.items.find(
                (i) => i.profileId === tab.profileId,
              )
              return (
                <button
                  key={tab.profileId}
                  aria-pressed={tab.profileId === selected}
                  onClick={() => select(tab.profileId)}
                >
                  {tab.title}
                  <small>
                    {item
                      ? tr(item.phase) + ' · ' + item.attempt
                      : commands.some((c) => c.profileId === tab.profileId)
                        ? t('已配置', 'Configured')
                        : t('未配置', 'Not configured')}
                  </small>
                </button>
              )
            })}
          </nav>
          <div className="task-content">
            {current && (
              <div className="task-log">
                <strong>
                  {tr(current.phase)} {current.pid ? 'PID ' + current.pid : ''}{' '}
                  {current.reason && tr(current.reason)}
                </strong>
                <pre>{current.output}</pre>
              </div>
            )}
            <fieldset disabled={busy || running}>
              <label>
                {t(
                  '可执行程序（名称或 .exe 完整路径）',
                  'Program name or full .exe path',
                )}
                <input
                  placeholder="node.exe"
                  value={command.executable}
                  onChange={(e) => change({ executable: e.target.value })}
                />
              </label>
              <label>
                {t(
                  '工作目录（默认项目根目录）',
                  'Working directory (defaults to project root)',
                )}
                <input
                  value={command.cwd}
                  placeholder={project.path}
                  onChange={(e) => change({ cwd: e.target.value })}
                />
              </label>
              <label className="wide">
                {t(
                  '参数 · 每行一个，无需引号。请勿填写密钥。',
                  'Arguments · one per line, no quotes. Do not enter secrets.',
                )}
                <textarea
                  rows={3}
                  placeholder={'server.js\n--port\n3000'}
                  value={command.args.join('\n')}
                  onChange={(e) =>
                    change({
                      args: e.target.value ? e.target.value.split('\n') : [],
                    })
                  }
                />
              </label>
              <label>
                {t('就绪条件', 'Ready when')}
                <select
                  value={command.ready}
                  onChange={(e) =>
                    change({ ready: e.target.value as Command['ready'] })
                  }
                >
                  {(
                    ['success', 'started', 'delay', 'tcp', 'http'] as const
                  ).map((key, i) => (
                    <option key={key} value={key}>
                      {
                        [
                          t('成功退出', 'Exit code 0'),
                          t('进程启动', 'Process started'),
                          t('延时', 'Delay'),
                          'TCP · 127.0.0.1',
                          'HTTP · 127.0.0.1',
                        ][i]
                      }
                    </option>
                  ))}
                </select>
              </label>
              {number(
                'timeout',
                t('依赖与就绪超时（秒）', 'Dependency / readiness timeout (s)'),
                86400,
              )}
              {command.ready === 'delay' &&
                number('delay', t('延时（秒）', 'Delay (s)'), 3600)}
              {['tcp', 'http'].includes(command.ready) &&
                number('port', t('本机端口', 'Local port'), 65535)}
              {command.ready === 'http' && (
                <label>
                  {t('健康检查路径', 'Health path')}
                  <input
                    value={command.route}
                    onChange={(e) => change({ route: e.target.value })}
                  />
                </label>
              )}
              <label>
                {t('重启策略', 'Restart policy')}
                <select
                  value={command.restart}
                  onChange={(e) =>
                    change({
                      restart: e.target.value as Command['restart'],
                      retries:
                        e.target.value === 'never' ? 0 : command.retries || 1,
                    })
                  }
                >
                  <option value="never">{t('不重启', 'Never')}</option>
                  <option value="failure">
                    {t('失败时重试', 'On failure')}
                  </option>
                  <option value="always">
                    {t('每次退出后', 'After each exit')}
                  </option>
                </select>
              </label>
              {command.restart !== 'never' &&
                number(
                  'retries',
                  t('最多重试次数（0–5）', 'Retry limit (0–5)'),
                  5,
                )}
              <div className="wide">
                {t('等待以下任务就绪', 'Wait for these tasks')}
                {terminals
                  .filter(
                    (tab) =>
                      tab.profileId !== selected &&
                      commands.some((c) => c.profileId === tab.profileId),
                  )
                  .map((tab) => (
                    <label className="dependency" key={tab.profileId}>
                      <input
                        type="checkbox"
                        checked={command.dependencies.includes(tab.profileId)}
                        onChange={(e) =>
                          change({
                            dependencies: e.target.checked
                              ? [...command.dependencies, tab.profileId]
                              : command.dependencies.filter(
                                  (id) => id !== tab.profileId,
                                ),
                          })
                        }
                      />
                      {tab.title}
                    </label>
                  ))}
                {commands.filter((c) => c.profileId !== selected).length ===
                  0 && (
                  <small>
                    {t(
                      '先为其他终端配置任务即可添加依赖。',
                      'Configure another terminal to add prerequisites.',
                    )}
                  </small>
                )}
              </div>
            </fieldset>
          </div>
        </div>
        {error && (
          <div role="alert" className="task-error">
            {error}
          </div>
        )}
        <footer>
          {running ? (
            <>
              <button
                disabled={busy || !current}
                onClick={() => stop(selected)}
              >
                {t('停止所选', 'Stop selected')}
              </button>
              <button disabled={busy} onClick={() => stop()}>
                {t('停止全部', 'Stop all')}
              </button>
            </>
          ) : (
            <>
              <button
                disabled={busy || !configured}
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        '移除该任务和相关依赖？',
                        'Remove task and related dependencies?',
                      ),
                    )
                  ) {
                    set(
                      commands
                        .filter((c) => c.profileId !== selected)
                        .map((c) => ({
                          ...c,
                          dependencies: c.dependencies.filter(
                            (id) => id !== selected,
                          ),
                        })),
                    )
                    mark(true)
                  }
                }}
              >
                {t('移除任务', 'Remove task')}
              </button>
              <button
                disabled={busy || !dirty}
                onClick={() =>
                  void act(async () => {
                    await api.save({ projectId, commands })
                    mark(false)
                  })
                }
              >
                {t('保存配置', 'Save tasks')}
                {dirty ? ' *' : ''}
              </button>
              <button
                disabled={busy || dirty || !configured}
                onClick={() => run(selected)}
              >
                {t('运行所选及依赖', 'Run selected + dependencies')}
              </button>
              <button
                className="task-primary"
                disabled={busy || dirty || !commands.length}
                onClick={() => run()}
              >
                {t('运行全部', 'Run all')}
              </button>
            </>
          )}
        </footer>
      </section>
    </div>
  )
}
