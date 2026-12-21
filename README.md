# CMD Workspace

[English](README.md) | [简体中文](README.zh-CN.md)

CMD Workspace is a Windows-first desktop application for organizing local projects and their interactive terminals in one place. Each project can keep multiple live PowerShell or Command Prompt sessions, and switching projects never terminates their PTY processes.

> Version 1.0.3. Extract the portable ZIP outside the repository and quit older versions before switching.

## What’s new in 1.0.3 (`v-1.0.3`)

- Unlike `v-1.0.2`, this version runs without PostgreSQL. Save your work and quit CMD Workspace 0.1.0 before running the installer to upgrade in place. The app upgrades a copy of workspace-v1 in the original user profile. Separate Next profiles remain independent. Export database-only data before upgrading. See [Local storage and upgrades](#local-storage-and-upgrades).
- Use Settings to switch between English and Chinese, configure alerts, clear caches and locate files.
- Jump to earlier prompts using the dots beside each terminal. Start services in dependency order with readiness checks.

## Highlights

- Import local project directories and switch between them from a compact, resizable sidebar.
- Add project aliases and purpose notes without losing the real directory name or path.
- Create multiple independent PowerShell or Command Prompt terminals per project.
- Split the terminal workspace horizontally or vertically and resize panes.
- Rename, reorder, start, restart, switch, and close terminal profiles.
- Keep live PTYs and stable runtime IDs running while projects, tabs, and panes are switched.
- Search terminal output, copy selections, paste text, and clear the viewport.
- Show explicit `starting`, `running`, `exited`, and `failed` process states.
- Confirm before closing or restarting a terminal that still has a live process.
- Persist projects, terminal profiles, application selection, and run summaries in local files.
- Restore configuration after an application restart without treating historical PIDs as live processes.

## Technology

- Electron, React, TypeScript, and Vite
- xterm.js and node-pty with Windows ConPTY
- JSON, JSONL and Zod
- Vitest, ESLint, and Prettier
- pnpm

## Architecture

```text
React renderer
  |-- project navigation and terminal layouts
  |-- stable xterm.js view registry
  |-- renderer-only selection and split state
  |
  +-- narrow typed contextBridge API
        |
Electron main process
  |-- validated IPC handlers
  |-- TerminalManager
  |     +-- node-pty / Windows ConPTY
  |     +-- bounded in-memory output buffers
  |
  +-- PersistenceRepository
        +-- JSON / JSONL
```

The application maintains these security and lifecycle boundaries:

- The renderer does not spawn processes, write workspace files, or receive raw Node.js access.
- `contextIsolation` remains enabled and `nodeIntegration` remains disabled.
- IPC payloads are validated before use.
- Shell choices are validated identifiers mapped to fixed executable and argument arrays.
- Live terminal output remains in bounded main-process memory.
- PTY instances are owned by the main process and keyed by stable runtime IDs.
- Project and tab selection only attach or hide terminal views; they do not stop PTYs.

## Requirements

- Windows 10 or Windows 11, x64
- Node.js 22 LTS or newer
- pnpm 10; this repository declares `pnpm@10.15.0`
- .NET Framework 4.x C# compiler for development and packaging

`node-pty` normally uses a prebuilt native module. If a local source build is required, install these Visual Studio Build Tools components:

- Desktop development with C++
- The matching MSVC toolset and Windows SDK
- Spectre-mitigated libraries for the selected toolset and architecture

## Quick start

### 1. Install dependencies

```powershell
corepack enable
pnpm install --frozen-lockfile
```

### 2. Start the desktop application

```powershell
pnpm dev
```

## Using the workspace

1. Select **Import project** and choose a local directory.
2. Use the project action button to add an alias or purpose note.
3. Select **+** to create a terminal using the current default Shell.
4. Use the arrow beside **+** to create either PowerShell or Command Prompt explicitly.
5. Use the split buttons or keyboard shortcuts to add horizontal or vertical terminal panes.
6. Double-click a terminal tab, or press `F2`, to rename it.
7. Switch projects or tabs freely. Their background PTYs continue running and buffered output remains available.
8. After restarting the application, restored profiles are idle until **Start** creates a new PTY and PID.

## Conversation navigation

Each terminal has a drawer on the right, open by default. Use the toolbar button just left of Restart to collapse or reopen it. Hover over a dot to preview a submitted line. Click to jump and highlight it. The bottom arrow resumes live output. Each terminal keeps up to 120 in-memory markers, including ordinary commands. Previews use up to 200 characters of visible text. Clearing or restarting the terminal removes the markers. Lines lost from scrollback cannot be restored. If an interactive program redraws a line, the preview may be the only text available.

## Terminal alerts

Run normal interactive commands with their usual arguments. Settings → Notifications lets you test delivery, toggle in-app alerts, Windows notifications and sound, filter to other projects and choose a pause of 3–120 seconds (default 10).

By default only explicit completion events and recognizable response completion messages trigger alerts. Unknown OSC messages are ignored. Enable status prompts or output pauses separately if desired. These options can also match ordinary programs. Tools without a recognizable signal may not trigger an alert. Alerts show the project and terminal names only. Windows may suppress banners. Use `cw-codex` or `cw-claude` for explicit completion hooks.

## Language and tasks

Open Settings with the gear next to Minimize in the title bar. Select English or 简体中文. Press Esc or choose Back to workspace to return. The first launch follows the system language. Changes persist without restarting terminals.

1. Create a terminal and open Tasks. Each profile can have a separate task process alongside its interactive shell.
2. Enter a direct executable such as node.exe and one argument per line. For example, put server.js, --port and 3000 on separate lines. Arguments are stored as plain text. Omit secrets and shell expressions. An empty working directory selects the project root.
3. Choose process start, delay, local TCP or local HTTP for services. HTTP expects a 2xx response on 127.0.0.1 without redirects. For build tasks use exit code zero.
4. Select prerequisites, timeout and up to five retries. Save and confirm the selected task with its prerequisites or run all. Independent branches run concurrently. A service exiting after readiness leaves already started dependents running.
5. Check status, attempts and recent output in Tasks. Closing the panel or switching projects keeps tasks running. Use the panel to stop a single task or all tasks after confirmation.

## Cache and file locations

Settings shows the HTTP cache size. Confirm Clear cache to remove HTTP and code caches while keeping the workspace, layouts, credentials and history. File locations lists the actual installation or extraction folder, executables, configuration files and current project. Copy a path or reveal it in Explorer. Missing files are marked unavailable.

## Keyboard shortcuts

| Shortcut                                    | Action                                                 |
| ------------------------------------------- | ------------------------------------------------------ |
| `Ctrl+Shift+N`                              | Create a terminal                                      |
| `Ctrl+Shift+H`                              | Split horizontally                                     |
| `Ctrl+Shift+J`                              | Split vertically                                       |
| `Ctrl+PageUp` / `Ctrl+PageDown`             | Select the previous or next terminal tab               |
| `F2`                                        | Rename the active terminal                             |
| `Ctrl+Shift+W`                              | Close the active terminal                              |
| `Ctrl+F`                                    | Search terminal output                                 |
| `Ctrl+Shift+C` or `Ctrl+Insert`             | Copy selected terminal text                            |
| `Ctrl+V`, `Ctrl+Shift+V`, or `Shift+Insert` | Paste external clipboard text into the active terminal |
| `Ctrl+Shift+K`                              | Clear the terminal viewport                            |

When terminal text is selected, `Ctrl+C` copies the selection. Without a selection, plain `Ctrl+C` is sent to the running PTY so interactive commands still receive the interrupt signal.
Right-click copies and clears the selection. Right-click again to paste. For mouse pastes outside bracketed paste mode, a trailing line break on a single command is removed. Multiple lines require confirmation. Keyboard shortcuts keep their original behavior.

## Local storage and upgrades

No database is required. If `workspace-v2` is missing, the app upgrades a copy of `workspace-v1` when available. See Settings → File locations for the actual path. Later edits remain independent. The main process atomically replaces workspace.json and retains five backups. The projects directory stores content-addressed project revisions. session.json tracks selection. active-runs.json tracks unfinished runs. Monthly JSONL summaries live in history by profile. Layouts remain local to the renderer and credentials stay encrypted.

Search by name, path, notes or group and press Enter to select the first match. Use the project ellipsis to edit, pin or remove a project. For multiple terminals, use Bulk actions to start idle shells, stop or restart live terminals. Individual controls stay on tabs and the terminal toolbar. AI settings are available under the title bar gear.

**Upgrade from PostgreSQL**

1. Quit the old app. If you already have `.local-migration/workspace-import.json`, skip to step 2. Otherwise set legacy `DATABASE_URL` via environment or the repository .env and run `pnpm migrate:local` from the development checkout. It reads the old database in a read-only transaction and refuses to overwrite an export. Move an older export to safety before refreshing it.
2. Run `pnpm dev` and choose **Import** on first launch. For packaged builds place the entire `.local-migration` directory under Electron userData before launch. Import is offered only when neither workspace-v1 nor workspace-v2 exists. **Start empty** creates a fresh workspace. Existing workspaces are never merged or replaced.
3. Verify the imported projects and terminals. Secure or remove the export, which can contain private paths, commands and summaries. Never commit or share it. Live processes cannot be transferred.

## Commands

| Command                  | Purpose                                                               |
| ------------------------ | --------------------------------------------------------------------- |
| `pnpm dev`               | Run Vite, Electron TypeScript watch mode, and the desktop application |
| `pnpm build`             | Type-check Electron code and create production renderer assets        |
| `pnpm package`           | Create the unpacked Windows application                               |
| `pnpm package:installer` | Create an installable Windows NSIS package                            |
| `pnpm test`              | Run the Vitest unit test suite                                        |
| `pnpm lint`              | Run ESLint                                                            |
| `pnpm typecheck`         | Type-check renderer, main, and preload code                           |
| `pnpm format:check`      | Check Prettier formatting                                             |

Recommended milestone verification:

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
```

## Windows packaging

`pnpm build` and the packaging commands below clear `dist` and `release/windows`. Move any builds you want to keep outside these folders first.

Create an unpacked application for local testing:

```powershell
pnpm package
```

The unpacked application is written to:

```text
release/windows/CMD-Workspace-portable/CMD Workspace.exe
```

Copy or zip the entire `CMD-Workspace-portable` folder. Open the top-level launcher and keep the adjacent `runtime` folder intact. The launcher builds with the Windows .NET Framework 4.x compiler.

On early exit with `0x80000003`, the launcher offers a one-time compatibility mode. Save your work and restart Windows first if possible. Compatibility mode disables Chromium process sandboxing and reduces protection. Use it only in trusted local environments. Normal mode remains the default on every launch.

Create an installer that can be sent to other Windows users:

```powershell
pnpm package:installer
```

The NSIS installer is written to a file similar to:

```text
release/windows/CMD Workspace Setup 1.0.3.exe
```

Code signing is not configured. Windows SmartScreen may warn recipients that the publisher is unknown. They should only select **More info → Run anyway** when they trust the source of the installer. A trusted code-signing certificate is recommended before public distribution.

## Project structure

```text
src/
|-- main/       Electron main process, IPC, PTY management, and run tracking
|-- preload/    Narrow typed contextBridge API
|-- renderer/   React workspace, layouts, and xterm.js views
|-- storage/    JSON / JSONL
+-- shared/     Contracts and validation shared across processes
drizzle/        Legacy SQL (archive)
tests/          Vitest
```

## Troubleshooting

### `MSB8040: Spectre-mitigated libraries are required`

Open Visual Studio Installer and add the Spectre-mitigated libraries for the active MSVC toolset and x64 architecture, then run `pnpm install` again.

### Local workspace unavailable

Quit the app, back up the entire `workspace-v2` folder, and check permissions and free space. Invalid configuration triggers automatic backup recovery and preservation of the damaged file. Use a compatible release for newer formats.

### `Recreating node_modules` takes a long time

The first installation and native `node-pty` setup can take a while. Confirm that no other `pnpm dev` or Electron process is locking `node_modules`, then retry the installation.

### Do terminals stop when switching projects?

No. Project selection is renderer state only. Switching projects does not invoke stop, kill, restart, or close operations and does not replace live PTY processes.

## Roadmap

- [x] M0: Electron, React, and TypeScript foundation
- [x] M1: Interactive Windows ConPTY terminal
- [x] M2: Project navigation and multiple terminal management
- [x] M3: local file persistence and run summaries
- [x] UI phase 1: Compact project sidebar, terminal tabs, and main layout
- [x] UI phase 2: Split terminal workspace, Shell selection, tools, and shortcuts
- [x] M4: Task orchestration, dependencies, readiness checks, and retry policies
- [ ] M5: Code signing, logging, and production recovery workflows

See [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) for detailed milestones and acceptance checks.

## Contributing

Read [`AGENTS.md`](AGENTS.md) before making changes. In particular:

1. Do not spawn processes or connect to the database from the renderer.
2. Do not persist high-frequency PTY output in workspace files.
3. Give every IPC addition an explicit type and runtime validation.
4. Keep migrations incremental and protect existing user data.
5. Run checks and smoke tests appropriate to the changed area before committing.

## License

This repository does not currently include an open-source license. Standard copyright restrictions apply until a suitable `LICENSE` file is added.
