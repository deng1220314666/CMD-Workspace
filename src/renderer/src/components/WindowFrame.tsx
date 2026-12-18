import { readOptions } from '../turn-options'
import { TurnSettings } from './TurnSettings'
import { titles, type TurnEvent } from '../../../shared/turns'
import { AISettings } from './AISettings'
import { StorageSettings } from './StorageSettings'
import type { WorkspaceProject } from '../workspace-state'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { tr, type Language } from '../i18n'
import { SettingsIcon } from './icons'

interface WindowFrameProps {
  projects: WorkspaceProject[]
  onOpenTurn: (projectId: string, profileId: string) => void
  projectId: string | null
  locale: Language
  onLanguage: (next: Language) => void
  children: ReactNode
}

export function WindowFrame({
  projects,
  onOpenTurn,
  projectId,
  locale,
  onLanguage,
  children,
}: WindowFrameProps) {
  const [aiOpen, setAI] = useState(false)
  const [aiError, setAIError] = useState('')
  const [settings, showSettings] = useState(false)
  const [failed, setFailed] = useState(false)
  const [options, setOptions] = useState(readOptions)
  const [alertError, setAlertError] = useState(false)
  const [pending, setPending] = useState<TurnEvent[]>([])
  const dismiss = (id: string) =>
    setPending((items) => items.filter((item) => item.id !== id))
  function findTarget(id: string) {
    for (const project of projects) {
      const tab = project.terminals.find((t) => t.runtime?.terminalId === id)
      if (tab) return { project, tab }
    }
  }
  function open(id: string) {
    dismiss(id)
    const target = findTarget(id)
    if (!target) return
    setAI(false)
    showSettings(false)
    onOpenTurn(target.project.projectId, target.tab.profileId)
  }
  useEffect(() => {
    let active = true
    void window.cmdWorkspace.terminal
      .configureTurns({ ...options, locale, projectId })
      .catch(() => {
        if (active) setAlertError(true)
      })
    return () => {
      active = false
    }
  }, [options, locale, projectId])
  useEffect(() =>
    window.cmdWorkspace.terminal.onTurn((event) => {
      if (event.action === 'clear') dismiss(event.id)
      else if (event.action === 'open') open(event.id)
      else if (options.enabled && options.inApp)
        setPending((items) =>
          [event, ...items.filter((item) => item.id !== event.id)].slice(0, 20),
        )
    }),
  )
  const gear = useRef<HTMLButtonElement>(null)
  const back = () => {
    showSettings(false)
    gear.current?.focus()
  }
  return (
    <div
      className="window-frame"
      onKeyDown={(event) => {
        if (!settings) return
        event.stopPropagation()
        if (event.key === 'Escape') {
          if (aiOpen) setAI(false)
          else back()
        }
      }}
    >
      <header className="window-bar">
        <img src="./logo/logo-2.png" alt="" />
        <strong>CMD Workspace Next</strong>
        <button
          ref={gear}
          type="button"
          className="settings-trigger"
          title={tr('Settings')}
          aria-label={tr('Settings')}
          aria-pressed={settings}
          onClick={() => {
            if (settings) back()
            else showSettings(true)
          }}
        >
          <SettingsIcon size={17} />
        </button>
      </header>
      <div className="workspace-view" inert={settings}>
        {children}
      </div>
      {settings && (
        <main className="settings-page" aria-labelledby="settings-heading">
          <div className="settings-content">
            <button
              className="settings-back"
              type="button"
              autoFocus
              onClick={back}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M20 12H4m7-7-7 7 7 7" />
              </svg>
              {tr('Back to workspace')}
            </button>
            <h1 id="settings-heading">{tr('Settings')}</h1>
            <section
              className="language-section"
              aria-labelledby="language-heading"
            >
              <h2 id="language-heading">{tr('Language')}</h2>
              <div className="language-row">
                <div>
                  <strong>{tr('Display language')}</strong>
                  <p>
                    {tr('Choose the language for menus, buttons and dialogs.')}
                  </p>
                </div>
                <div
                  className="language-options"
                  role="radiogroup"
                  aria-label={tr('Display language')}
                >
                  {(['zh', 'en'] as const).map((value) => (
                    <label key={value}>
                      <input
                        type="radio"
                        name="language"
                        checked={locale === value}
                        onChange={() => {
                          try {
                            onLanguage(value)
                            setFailed(false)
                          } catch {
                            setFailed(true)
                          }
                        }}
                      />
                      <span lang={value === 'zh' ? 'zh-CN' : 'en'}>
                        {value === 'zh' ? '简体中文' : 'English'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              {failed ? (
                <p role="alert">{tr('Could not save language.')}</p>
              ) : (
                <p>{tr('Changes are saved automatically.')}</p>
              )}
            </section>
            <TurnSettings
              failed={alertError}
              options={options}
              change={(next) => {
                setAlertError(false)
                setOptions(next)
                if (!next.enabled || !next.inApp) setPending([])
              }}
            />
            <div className="provider-settings">
              <button
                type="button"
                className="storage-button"
                onClick={() => {
                  setAIError('')
                  setAI(true)
                }}
              >
                {tr('AI Settings')}
              </button>
              {aiError && <span role="alert">{aiError}</span>}
            </div>
            <AISettings
              open={aiOpen}
              onClose={() => setAI(false)}
              onError={setAIError}
            />
            <StorageSettings projectId={projectId} locale={locale} />
          </div>
        </main>
      )}
      <aside className="turn-stack" aria-live="polite">
        {pending.map(({ id, kind }) => {
          const target = findTarget(id)
          if (!target && kind !== 'test') return null
          const name = !target
            ? 'CMD Workspace Next'
            : (target.project.remarkName || target.project.name) +
              ' · ' +
              target.tab.title
          return (
            <div key={id} className="turn-notice" data-kind={kind}>
              <button type="button" onClick={() => open(id)} title={name}>
                <strong>{titles[kind][locale === 'zh' ? 1 : 0]}</strong>
                <span>{name}</span>
              </button>
              <button
                type="button"
                onClick={() => dismiss(id)}
                aria-label={tr('Dismiss')}
              >
                ×
              </button>
            </div>
          )
        })}
      </aside>
    </div>
  )
}
