import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
if (process.platform === 'win32') {
  const dir = 'dist/turn-hooks'
  mkdirSync(dir, { recursive: true })
  execFileSync(
    path.join(
      process.env.SystemRoot,
      'Microsoft.NET/Framework64/v4.0.30319/csc.exe',
    ),
    [
      '/nologo',
      '/target:exe',
      '/reference:System.Web.Extensions.dll',
      '/out:' + path.resolve(dir, 'cw-notify.exe'),
      path.resolve('scripts/TurnNotice.cs'),
    ],
    { stdio: 'inherit' },
  )
  writeFileSync(
    dir + '/cw-codex.cmd',
    `@codex -c "notify=['%~dp0cw-notify.exe']"\r\n`,
  )
  writeFileSync(
    dir + '/cw-claude.cmd',
    '@claude --settings "%~dp0claude-turn.json"\r\n',
  )
  writeFileSync(
    dir + '/claude-turn.json',
    JSON.stringify({
      hooks: {
        Stop: [
          { hooks: [{ type: 'command', command: 'cw-notify.exe --stop' }] },
        ],
      },
    }),
  )
}
