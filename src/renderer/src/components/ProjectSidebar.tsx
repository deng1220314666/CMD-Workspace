import { tr } from '../i18n'
import { Fragment, useState } from 'react'
import type { AppInfo } from '../../../shared/terminal'
import type { WorkspaceProject } from '../workspace-state'
import { FolderIcon, MoreIcon, PlusIcon } from './icons'
import { isLiveStatus } from './terminal-status'

interface ProjectSidebarProps {
  activeRuns: string[]
  language: string
  projects: WorkspaceProject[]
  activeProjectId: string | null
  hydrated: boolean
  busy: boolean
  platform: AppInfo['platform'] | undefined
  onSelectProject: (projectId: string) => void
  onEditProject: (project: WorkspaceProject) => void
  onImportProject: () => void
}

export function ProjectSidebar({
  activeRuns,
  language,
  projects,
  activeProjectId,
  hydrated,
  busy,
  platform,
  onSelectProject,
  onEditProject,
  onImportProject,
}: ProjectSidebarProps) {
  const [query, setQuery] = useState('')
  const [runningOnly, setRunningOnly] = useState(false)
  const [sort, setSort] = useState('import')
  const term = query.trim().toLowerCase()
  const visible = projects
    .map((project) => ({
      project,
      running: project.terminals.filter((tab) =>
        isLiveStatus(tab.runtime?.status),
      ).length,
    }))
    .filter(
      ({ project: p, running }) =>
        (!runningOnly || running > 0 || activeRuns.includes(p.projectId)) &&
        [p.name, p.remarkName, p.group, p.path, p.purpose].some((value) =>
          value?.toLowerCase().includes(term),
        ),
    )
    .sort(
      (a, b) =>
        Number(!!b.project.pinned) - Number(!!a.project.pinned) ||
        (a.project.group ?? '').localeCompare(b.project.group ?? '') ||
        (sort === 'name'
          ? (a.project.remarkName ?? a.project.name).localeCompare(
              b.project.remarkName ?? b.project.name,
            )
          : 0),
    )
  return (
    <aside className="project-sidebar">
      <input
        className="project-search"
        type="search"
        placeholder={tr('Find project or path')}
        aria-label={tr('Search projects')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setQuery('')
          if (e.key === 'Enter' && visible.length)
            onSelectProject(visible[0].project.projectId)
        }}
      />
      <div className="sidebar-section-label">
        <button
          type="button"
          className="project-filter"
          aria-pressed={runningOnly}
          onClick={() => setRunningOnly(!runningOnly)}
        >
          {tr('Running only')}
        </button>
        <select
          aria-label={tr('Sort projects')}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="import">{tr('Added')}</option>
          <option value="name">{tr('Name')}</option>
        </select>
        <span>{visible.length.toString().padStart(2, '0')}</span>
      </div>

      <div className="project-list" aria-label={tr('Imported projects')}>
        {hydrated && projects.length === 0 && (
          <div className="project-list-empty">
            <FolderIcon size={22} />
            <p>{tr('No local projects yet')}</p>
          </div>
        )}
        {projects.length > 0 && !visible.length && (
          <button
            className="clear-filter"
            onClick={() => {
              setQuery('')
              setRunningOnly(false)
            }}
          >
            {tr('No matches · Clear filters')}
          </button>
        )}
        {visible.map(({ project, running }, i) => {
          const previous = visible[i - 1]?.project
          const heading =
            !previous ||
            !!previous.pinned !== !!project.pinned ||
            previous.group !== project.group
          const displayName = project.remarkName ?? project.name
          const active = project.projectId === activeProjectId
          return (
            <Fragment key={project.projectId}>
              {heading && (
                <div className="project-group">
                  {project.pinned ? tr('★ Pinned · ') : ''}
                  {project.group || tr('Projects')}
                </div>
              )}
              <div className={`project-row-shell ${active ? 'active' : ''}`}>
                <button
                  className="project-row"
                  title={`${project.name}\n${project.path}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectProject(project.projectId)}
                >
                  <span className="project-glyph" aria-hidden="true">
                    {displayName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="project-copy">
                    <strong>{displayName}</strong>
                    {(activeRuns.includes(project.projectId) ||
                      project.purpose ||
                      displayName !== project.name) && (
                      <small>
                        {activeRuns.includes(project.projectId)
                          ? language === 'zh'
                            ? '● 任务运行中'
                            : '● Tasks running'
                          : (project.purpose ?? project.name)}
                      </small>
                    )}
                  </span>
                  <span
                    className={`running-count ${running === 0 ? 'idle' : ''}`}
                    title={
                      language === 'zh'
                        ? `${running} 个运行中的终端`
                        : `${running} live terminals`
                    }
                    aria-label={
                      language === 'zh'
                        ? `${running} 个运行中的终端`
                        : `${running} live terminals`
                    }
                  >
                    {running}
                  </span>
                </button>
                <button
                  className="project-edit-button icon-button"
                  aria-label={
                    language === 'zh'
                      ? `编辑 ${displayName}`
                      : `Edit ${displayName}`
                  }
                  title={tr('Edit project info')}
                  onClick={() => onEditProject(project)}
                >
                  <MoreIcon size={16} />
                </button>
              </div>
            </Fragment>
          )
        })}
      </div>

      {projects.length > 0 && (
        <button
          className="import-button"
          onClick={onImportProject}
          disabled={busy}
        >
          <PlusIcon size={14} />
          <span>{tr('Import project')}</span>
        </button>
      )}
      <footer className="sidebar-footer">
        {platform === 'win32' ? tr('Windows / ConPTY / Local files') : platform}
      </footer>
    </aside>
  )
}
