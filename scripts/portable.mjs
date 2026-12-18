import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync } from 'node:fs'
import path from 'node:path'

if (process.platform !== 'win32') throw new Error('Windows build host required')
const output = process.argv[2] ?? 'release/next'
const dest = path.resolve(output, 'CMD-Workspace-Next-portable')
// NSIS places its helper next to the outer launcher, outside Electron's runtime.
mkdirSync(path.join(dest, 'resources'), { recursive: true })
const compiler = path.join(
  process.env.SystemRoot,
  'Microsoft.NET/Framework64/v4.0.30319/csc.exe',
)
execFileSync(
  compiler,
  [
    '/nologo',
    '/codepage:65001',
    '/target:winexe',
    '/platform:x64',
    '/reference:System.Windows.Forms.dll',
    '/win32icon:' + path.resolve('build/icon.ico'),
    '/out:' + path.join(dest, 'CMD Workspace Next.exe'),
    path.resolve('scripts/PortableLauncher.cs'),
  ],
  { stdio: 'inherit' },
)
cpSync(path.resolve(output, 'win-unpacked'), path.join(dest, 'runtime'), {
  recursive: true,
  errorOnExist: true,
  force: false,
})
