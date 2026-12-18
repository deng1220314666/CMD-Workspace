import { useEffect, useState } from 'react'
import type {
  LocationId,
  LocationInfo,
  SettingsInfo,
} from '../../../shared/settings'
import type { Language } from '../i18n'

const names: Record<LocationId, [string, string]> = {
  installation: [
    '应用所在目录（安装或解压位置）',
    'Application folder (installed or extracted)',
  ],
  launcher: ['启动器', 'Launcher'],
  runtime: ['运行程序', 'Runtime executable'],
  workspace: ['工作区主配置与启动任务', 'Workspace and task configuration'],
  projects: ['项目与终端配置目录', 'Project and terminal configurations'],
  session: ['上次选中的项目与终端', 'Last selected project and terminals'],
  history: ['运行历史目录', 'Run history folder'],
  preferences: ['语言与分屏布局存储目录', 'Language and layout storage'],
  project: ['当前项目目录', 'Current project folder'],
  activeRuns: ['运行状态索引', 'Active run index'],
}
function formatSize(value: number) {
  if (value < 1024) return value + ' B'
  if (value < 1048576) return (value / 1024).toFixed(1) + ' KiB'
  return (value / 1048576).toFixed(1) + ' MiB'
}
export function StorageSettings({
  projectId,
  locale,
}: {
  projectId: string | null
  locale: Language
}) {
  const zh = locale === 'zh'
  const t = (cn: string, en: string) => (zh ? cn : en)
  const [info, setInfo] = useState<SettingsInfo>()
  const [reload, refresh] = useState(0)
  const [loadFailed, setFailed] = useState(false)
  const [cache, setCache] = useState<
    'idle' | 'confirm' | 'working' | 'cleared' | 'error'
  >('idle')
  const [feedback, setFeedback] = useState<{
    id: LocationId
    state: 'copied' | 'error'
  }>()
  const api = window.cmdWorkspace.settings
  useEffect(() => {
    let active = true
    void api
      .inspect(projectId)
      .then((value) => {
        if (active) {
          setInfo(value)
          setFailed(false)
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [api, projectId, reload])
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(undefined), 3000)
    return () => clearTimeout(timer)
  }, [feedback])
  async function clear() {
    setCache('working')
    try {
      const cacheBytes = await api.clearCache()
      setInfo((previous) => previous && { ...previous, cacheBytes })
      setCache('cleared')
    } catch {
      setCache('error')
    }
  }
  async function action(item: LocationInfo, copy: boolean) {
    try {
      if (copy) {
        await window.cmdWorkspace.clipboard.writeText(item.path)
        setFeedback({ id: item.id, state: 'copied' })
      } else await api.reveal({ id: item.id, projectId })
    } catch {
      setFeedback({ id: item.id, state: 'error' })
    }
  }
  if (loadFailed)
    return (
      <div role="alert">
        {t('无法读取存储信息。', 'Storage details unavailable.')}{' '}
        <button
          className="storage-button"
          onClick={() => refresh((n) => n + 1)}
        >
          {t('重试', 'Retry')}
        </button>
      </div>
    )
  if (!info)
    return (
      <p role="status">{t('正在读取存储信息…', 'Loading storage details…')}</p>
    )
  return (
    <>
      <section className="storage-section" aria-labelledby="cache-heading">
        <h2 id="cache-heading">{t('缓存管理', 'Cache management')}</h2>
        <div className="language-row cache-row">
          <div>
            <strong>
              {t('HTTP 缓存', 'HTTP cache')} ·{' '}
              {info.cacheBytes === null
                ? t('大小未知', 'Size unavailable')
                : formatSize(info.cacheBytes)}
            </strong>
            <p>
              {t(
                '仅清理本应用的 HTTP 和代码缓存。保留配置、凭证、运行记录与终端会话。',
                'Clears HTTP and code caches only. Settings, credentials, history and terminals are preserved.',
              )}
            </p>
            <div role="status">
              {cache === 'confirm' &&
                t('确定清理缓存？', 'Clear the application cache?')}
              {cache === 'cleared' && t('缓存已清理。', 'Cache cleared.')}
              {cache === 'error' &&
                t(
                  '清理未完成，请重试。',
                  'Could not complete cleanup. Try again.',
                )}
            </div>
          </div>
          {cache === 'confirm' ? (
            <div className="storage-actions">
              <button
                className="storage-button"
                onClick={() => setCache('idle')}
              >
                {t('取消', 'Cancel')}
              </button>
              <button
                className="storage-button confirm-cache"
                onClick={() => void clear()}
              >
                {t('确认清理', 'Confirm clear')}
              </button>
            </div>
          ) : (
            <button
              className="storage-button"
              disabled={cache === 'working'}
              onClick={() => setCache('confirm')}
            >
              {cache === 'working'
                ? t('清理中…', 'Clearing…')
                : t('清理缓存', 'Clear cache')}
            </button>
          )}
        </div>
      </section>
      <section className="storage-section" aria-labelledby="paths-heading">
        <h2 id="paths-heading">
          {t('文件位置', 'File locations')}{' '}
          <small>CMD Workspace Next · {info.version}</small>
        </h2>
        <div className="location-list">
          {info.locations.map((item) => {
            const name = names[item.id][zh ? 0 : 1]
            const state = feedback?.id === item.id ? feedback.state : null
            return (
              <div
                key={item.id}
                className="location-row"
                data-location={item.id}
              >
                <div>
                  <strong>{name}</strong>
                  {!item.exists && (
                    <small>
                      {t('尚未生成或不可用', 'Not created or unavailable')}
                    </small>
                  )}
                  <code>{item.path}</code>
                  {state === 'error' && (
                    <span role="alert">
                      {t(
                        '操作失败，请检查路径或权限。',
                        'Check the path and permissions.',
                      )}
                    </span>
                  )}
                </div>
                <div className="storage-actions">
                  <button
                    className="storage-button"
                    aria-label={t('复制路径', 'Copy path') + ' · ' + name}
                    onClick={() => void action(item, true)}
                  >
                    {state === 'copied'
                      ? t('已复制', 'Copied')
                      : t('复制', 'Copy')}
                  </button>
                  <button
                    className="storage-button"
                    disabled={!item.exists}
                    aria-label={
                      t('在资源管理器中查看', 'Show in Explorer') + ' · ' + name
                    }
                    onClick={() => void action(item, false)}
                  >
                    {t('打开位置', 'Show in folder')}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}
