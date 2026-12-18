import { useState } from 'react'
import { type TurnOptions } from '../../../shared/turns'
import { tr } from '../i18n'

import { key } from '../turn-options'
export function TurnSettings({
  options,
  change,
  failed,
}: {
  options: TurnOptions
  change: (o: TurnOptions) => void
  failed: boolean
}) {
  const [error, setError] = useState(false)
  const [seconds, setSeconds] = useState(String(options.seconds))
  function save(patch: Partial<TurnOptions>) {
    try {
      const next = { ...options, ...patch }
      localStorage.setItem(key, JSON.stringify(next))
      change(next)
      setError(false)
    } catch {
      setError(true)
    }
  }
  const check = (
    name: Exclude<keyof TurnOptions, 'seconds'>,
    label: string,
  ) => (
    <label>
      <input
        type="checkbox"
        checked={options[name]}
        onChange={(e) => save({ [name]: e.target.checked })}
      />
      {tr(label)}
    </label>
  )
  return (
    <section className="language-section turn-settings">
      <h2>{tr('Notifications')}</h2>
      <div className="turn-card">
        <strong>{check('enabled', 'Detect terminal activity')}</strong>
        <p>
          {tr(
            'By default, only clear signs of a completed reply trigger alerts. Some tools do not report completion.',
          )}
        </p>
        <fieldset disabled={!options.enabled}>
          {check('inApp', 'In-app alerts')}
          {check('desktop', 'Windows notifications in the background')}
          {check('sound', 'Play a sound')}
          {check('backgroundOnly', 'Other projects only')}
          {check('statusAlerts', 'Confirmation, input and error prompts')}
          {check('pauseAlerts', 'Output pauses (any program)')}
          <label>
            {tr('Pause after (seconds)')}
            <input
              type="number"
              disabled={!options.pauseAlerts}
              min={3}
              max={120}
              value={seconds}
              onChange={(e) => {
                setSeconds(e.target.value)
                if (e.target.validity.valid && e.target.value)
                  save({ seconds: Number(e.target.value) })
              }}
              onBlur={() => setSeconds(String(options.seconds))}
            />
          </label>
          <button
            type="button"
            className="storage-button"
            disabled={!options.desktop && !options.inApp && !options.sound}
            onClick={() => {
              setError(false)
              void window.cmdWorkspace.terminal
                .testTurns()
                .catch(() => setError(true))
            }}
          >
            {tr('Test notification')}
          </button>
        </fieldset>
        {(failed || error) && (
          <p role="alert">{tr('Could not configure notifications.')}</p>
        )}
      </div>
    </section>
  )
}
