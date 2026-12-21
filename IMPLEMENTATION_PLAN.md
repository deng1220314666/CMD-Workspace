# Implementation plan

## Local commit hygiene

Exclude new test files, browser snapshots, coverage, editor settings and local environment files. Verify ignore rules and inspect the staged paths before committing locally. Preserve existing tracked tests and the environment template.

## 1.0.3 — restore CMD Workspace upgrades

Supersedes the independent Windows identity below. Match 0.1.0 package name, executable, AppUserModelID and NSIS uninstall key. Verify workspace-v1 upgrade, type checks, lint, tests, the installer and portable ZIP. Replace both release assets only after validating their hashes. Preserve existing sessions and data.

## v-1.0.3 — project version alignment

Retain CMD Workspace Next and workspace-v2. Verify version 1.0.3 in package metadata, the Windows launcher and both READMEs. Run type checks, lint, unit tests and a portable build. Earlier headings below record development iterations.

## 1.5.3 Terminal stability and throughput

Reproduce protocol replies interrupting history and UTF-8 truncation on 1.5.2. Preserve live PTY transport while fixing navigation, bound output storage by bytes, avoid redundant task snapshots and pane resizes, and suppress stale notifications. Check mixed UTF-8 suffixes, continuous output, alert timing, pane focus and PID continuity in the Windows portable build.

## Repository guidance maintenance (no application release)

Align AGENTS.md and repository skills with current Windows, file storage and PTY workflows. Check skill discovery, reference paths, project commands and representative routing. Preserve existing skill names, security boundaries and release artifacts. Older milestones below record historical decisions.

## 1.5.2 Conversation drawer toolbar control

Move the toggle directly before Restart. Verify full width when closed, per-terminal state, split focus, marker navigation and stable PIDs at 1024×768 and 1440×900.

## 1.5.1 Conversation drawer and notification filtering

Default each pane to an open, collapsible dot drawer. Check preview, jump, reflow, independent panes and PID continuity. Default to response completion only, ignore unrecognized terminal messages, and verify opt-in status and pause alerts with existing preferences and packaged Windows tests.

## 1.5.0 Conversation navigation per terminal

Mark the beginning of each non-empty interactive submission in the renderer. Keep only bounded, visible previews in memory. Verify wrapped text, clear and trim, redraws, return to live output, independent split navigation, project switching without PID changes, and packaged layout at 1024×768 and 1440×900.

## 1.4.0 Universal interactive terminal alerts

Keep original commands and arguments. Prefer explicit events, classify stable prompts and errors, label inactivity as a pause. Check per-PTY isolation, bounded parsing, debounce and cleanup, shell prompt suppression, project filtering, bilingual preferences, test delivery and click routing in the Windows portable build.

## 1.3.0 Terminal turn notifications

Accept explicit local completion signals from interactive PTYs only. Verify session isolation, deduplication, bilingual opt-out persistence, background Windows alerts, click to switch projects without restarting shells, and the packaged Windows helper. Do not store prompt text or change global CLI settings.

## 1.2.4 Mouse clipboard handling

Route one right-click through one terminal clipboard operation. Verify duplicate context and browser paste events, separate rapid clicks, copied selections, mouse multiline confirmation, keyboard and toolbar, split isolation, and unchanged PTY ownership using an isolated Windows profile and test-only clipboard.

Windows 1.2.3 reproduced duplicate writes with synthetic duplicate context events and a context event followed by native paste. A normal isolated right-click wrote once. The same tests on packaged 1.2.4 with a fixture clipboard and real CMD verified one write per gesture, distinct rapid clicks, selection copy then paste, toolbar, Ctrl+V, Ctrl+Shift+V, Shift+Insert, multiline cancellation and acceptance, single-line trailing newline handling, and separate split targets. TypeScript, lint, 13 tests and ZIP integrity passed.

## 1.2.3 Workspace cleanup

Consolidate project actions and terminal status, remove repeated paths, names, floating copy and redundant start controls, retain split identification and move AI settings to Settings. Verify compact and large windows, keyboard controls, PID retention, cancellation, both languages and portable archive.

Verified the portable build at 1024 and 1920 pixels. Checked both languages, single-pane and split layouts, search, task and AI settings access, bulk launch, stop cancellation, project removal cancellation, project switching, three persistent PTY IDs, empty workspace, and archived ZIP integrity. TypeScript, lint and nine unit tests passed.

## 1.2.2 Settings storage and locations

Expose real app, launcher, workspace, project, session, history and preferences locations. Allow copy and reveal by validated identifiers. Confirm before clearing only HTTP and code caches. Verify on an isolated portable profile, including cancellation, preserved settings and PIDs, missing files, rejected arbitrary paths, Chinese and English.

The 1.2.2 Windows ZIP passed integrity, type, lint and nine unit checks. Isolated packaged tests verified Chinese and English locations, clipboard path, missing history handling, rejection of arbitrary paths, cancelled and confirmed cleanup, identical workspace configuration and PTY IDs, and language and history on restart. Explorer calls were intercepted to check targets.

## 1.2.1 Window settings

Move language selection to a dedicated page accessible from the title bar, including an empty workspace. Preserve native window controls, mounted terminals, project selection and splits. Verify English and Chinese persistence, Escape and Back, shortcut isolation, PID stability, minimum size and maximized window.

Verified on Windows using the 1.2.1 portable build and isolated profiles. The gear cleared native window controls at 1024 and 1920 pixels. Empty-state access, Back, Escape, shortcut isolation, language persistence and two panes with three stable PTY IDs passed. TypeScript, lint, nine unit tests, production build and ZIP integrity passed.

## 1.2.0 M4 and bilingual UI

Save structured commands and prerequisites per profile. Run only after explicit review. Check cycles, project ownership, executable and directory validation, concurrent branches, started/delay/loopback TCP/HTTP/success gates, bounded retries, cancellation and isolated output. Verify language switching and persistence without replacing terminals, Windows packaging and upgrade from v2.

Verified on Windows 2026-12-18. TypeScript, lint, nine Vitest cases, production build and 254-file ZIP integrity passed. An isolated packaged Electron run verified two live shell PIDs across language changes, dependency order through a file handoff, retry after exit code 3, cancellation of a long-running task and persisted language and commands after restart. Test automation supplied confirmation responses for the fixture. Production profiles were not opened by 1.2.0.

## 1.1.0 Local workspace and terminal controls

Migrate a copy of v1 to a staged v2 directory. Verify atomic project revisions, backup recovery, session-only writes, monthly summaries and interrupted runs without scanning archives. Add project search, grouping and pinning. Start idle shells, confirm project stops and restarts, preserve profiles and isolate other projects. Verify on an isolated profile with TypeScript, lint, Vitest and Electron. AI and automatic execution of imported commands stay out of scope.

Verified on 2026-12-18 with an isolated migration of 15 projects and 19 terminal profiles. Three storage regression tests passed. The packaged Windows runtime passed search, pinning, grouping, batch launch, restart, forced and graceful stops, cross-project PID isolation and profile persistence. ZIP integrity passed.

## CMD Workspace Next 1.0.0 — independent Windows identity

Use cmd-workspace-next and dev.cmdworkspace.next for an independent application. Keep the old application, processes and data untouched. Verify executable metadata, portable launcher, UI name, isolated profile and lock, workspace copy, package contents and desktop startup.

2026-12-18 verification: copied and hash-checked 21 workspace files containing 15 projects and 19 terminal profiles. The sandbox-built executable failed in place. After extracting the ZIP outside the checkout, the packaged runtime started under default security settings alongside the original app. Playwright confirmed version 1.0.0, the Next title and sidebar, the independent cmd-workspace-next directory and all 15 projects. A temporary profile passed CMD input/output, normal exit, JSONL recording and JSON recovery on restart. TypeScript, lint, production compilation, ZIP and NSIS archive checks passed. The installer was not run.

## M5 fix — Windows portable startup on sandbox initialization failure

- Keep normal startup as the default. Surface native startup failures before Electron loads the main process. Offer a clearly labelled one-run compatibility option only on early breakpoint exit and only with consent.
- Lock packaged navigation to bundled UI, preserve the existing userData directory and bring an existing instance forward on repeat launches.
- Verify the portable archive, default launch, isolated compatibility launch, actual ConPTY input and output, local storage, type checking and regression tests.

2026-12-18 verification: the normal Electron runtime and a minimal Electron sample both exited in sandbox::policy::Sandbox::Initialize. The outer launcher displayed a prompt on this machine. An isolated Playwright test of the packaged runtime with compatibility enabled loaded two local projects, started CMD, verified output through xterm and ConPTY, preserved the PID across project switches, and exited the shell normally. TypeScript, ESLint, 10 Vitest cases, compilation and ZIP integrity passed. Native sandbox initialization still fails here and compatibility mode requires explicit consent.

## M3 replacement — approved local file persistence

Replace runtime PostgreSQL, Drizzle and service configuration with versioned local JSON and JSONL under Electron userData. Keep the existing terminal, layout and credential behavior. Product upgrades remain paused.

- [x] Verify fresh startup without external services, project/profile CRUD, ordering, selection and restart using mocked Electron and real IPC handlers.
- [x] Verify serialized atomic writes, backup recovery, invalid files and stale run reconciliation.
- [x] Verify optional read-only PostgreSQL migration preserves ownership, IDs, tasks, provider metadata and history without overwriting local data.
- [x] Run formatting, lint, both TypeScript checks, Vitest, build and practical Electron/PTY smoke checks. Document environmental limits.

2026-12-18 verification: 10 tests passed, including real file persistence and simulated desktop startup. Reopened an isolated import and compared 15 projects, 19 profiles and 92 run IDs with the source. First launch still requires choosing Import. ESLint, TypeScript and production compilation passed. Vitest and Vite used the runner config loader because esbuild could not read an ancestor directory. Changed files use LF for Git. The repository-wide CRLF formatting check still reports differences. Electron exited before startup (0x80000003) and a standalone ConPTY check exited without the expected echo. Interactive desktop validation is outstanding.

## Completed fix: Windows installer executable resources

Scope: replace electron-builder 26.0.12's legacy rcedit resource editing with the resedit-based 26.11.1 release and restore the tracked application icon. Preserve Electron and application runtime behavior.

Acceptance checks:

- [x] Reproduce rcedit failure on a packaged executable copy while the original Electron executable copy succeeds.
- [x] Pin the updated builder and refresh the pnpm lockfile.
- [x] Restore build/icon.ico and verify executable icon and version metadata.
- [x] Generate the x64 NSIS installer with resource editing and ASAR integrity retained.
- [x] Run applicable static checks and review the final diff; record environment limitations.

Verification (2026-09-14): TypeScript, lint, production compilation, and changed-file formatting pass. electron-builder 26.11.1 generated the NSIS installer and blockmap. The packaged EXE contains icon resources, version 0.1.0, and the INTEGRITY/ELECTRONASAR resource. This runner uses Electron in Node mode, so packaging was invoked directly with an ignored .tools shim to disable Electron argument/ASAR handling; normal Node users retain the existing package:installer command. Vitest reports no test files because the working tree's tests were already deleted. Installation and desktop launch were not exercised. pnpm reported optional Squirrel/macOS peer-version warnings; the requested Windows NSIS target built successfully.

## Active fix: follow latest terminal output

Scope: keep the terminal viewport at the latest output after asynchronous writes, project activation, and resize. Preserve deliberate history scrolling and stable xterm/PTY instances.

Acceptance checks:

- [x] Follow output after xterm has parsed each batch, including snapshot restoration.
- [x] Resume following when a project/pane is activated or the user types; retain bottom alignment after resize.
- [x] Allow scrolling up to read history and resume following when scrolled back to the bottom.
- [x] Pass changed-file formatting, lint, TypeScript, 33 unit tests, and production compilation.
- [x] Browser-check the actual TerminalView/xterm with simulated IPC output: snapshot, streaming, history retention, resume, activation during pending output, resize, typing, and repeated hide/show preserve the xterm DOM instance and end at the bottom.
- [ ] Verify streaming CLI replies, history scrolling, and rapid project switching in a desktop window.

Verification note (2026-09-07): terminal-manager smoke returned exit 0 and TERMINAL_MANAGER_SMOKE_OK, but its ConPTY helper emitted AttachConsole failed; clean process-tree shutdown verification remains limited in this runner. Browser checks use the real renderer component and simulated IPC, not a full Electron/CLI session.

## M0 — Repository foundation

- Initialize Electron + React + TypeScript + Vite with pnpm.
- Establish `main`, `preload`, `renderer`, `shared`, `database`, and `tests` boundaries.
- Add lint, formatting, typecheck, unit test, packaging, and development commands.
- Add environment validation and a local PostgreSQL Docker Compose file.

Acceptance: development window opens; renderer has no Node.js globals; lint, typecheck, and unit tests pass.

## M1 — One real interactive terminal

- Spawn PowerShell through node-pty in the main process.
- Render it through xterm.js with bidirectional IPC.
- Support ANSI colors, keyboard input, Ctrl+C, resize, exit state, restart, and bounded output buffering.

Acceptance: `node`, `python`, `npm run dev`, and a long-running command behave interactively; resizing does not corrupt output.

## M2 — Projects and multiple terminals

- Import a local project directory and display it in the left sidebar.
- Create, rename, reorder, restart, and close terminal tabs.
- Maintain independent active-terminal selection per project.
- Switching projects keeps all PTYs alive and restores screen contents.

Acceptance: two projects can each run at least two terminals; repeated switching does not change their PIDs or stop output.

## M3 — PostgreSQL persistence

- Add migrations for projects, terminal profiles, terminal runs, task definitions, dependencies, and app state.
- Restore projects and terminal profiles on startup.
- Record run start, exit status, duration, exit code, and optional log path.
- Reconcile stale `running` rows after an unclean app exit.

Acceptance: application restart restores configuration; it never pretends an old PID is a live PTY.

## M4 — Scheduler

- Add one-click project start and stop.
- Support task dependencies with cycle detection.
- Implement readiness conditions: process started, delay, TCP port, HTTP health, and prerequisite success.
- Add bounded retries and restart policies with visible state transitions.

Acceptance: backend readiness can gate frontend startup; cycles are rejected; failed readiness times out and explains why.

## M5 — Product hardening

- Running-task close confirmation and optional minimize-to-tray behavior.
- Structured application logs and bounded terminal log files.
- Keyboard shortcuts, empty/error/loading states, database migration UX, and packaged Windows smoke test.

Acceptance: closing, crashing, restarting, migration failure, missing project paths, and command failure are recoverable and understandable.

## Deferred

- Background daemon that survives UI exit
- Remote control and multi-machine agents
- Authentication and multi-user collaboration
- AI command generation or autonomous execution
- Cloud terminal history synchronization

## Active delivery: M0 + M1

Scope: repository foundation plus one real interactive terminal. PostgreSQL is limited to a development service and startup environment validation; no business schema, migrations, or scheduler are included.

Acceptance checks:

- [x] Install dependencies from `pnpm-lock.yaml`.
- [ ] Open an isolated Electron window with a typed preload API and no renderer Node.js globals.
- [ ] Start a real PowerShell PTY in a validated working directory and render it with xterm.js.
- [x] Verify input, ANSI/Unicode output, Ctrl+C, resize, exit, restart, failure handling, and bounded history.
- [ ] Run format check, lint, typecheck, unit tests, production build, and a practical Electron development smoke check.
- [ ] Validate the Docker Compose PostgreSQL configuration and document any unavailable daemon or ConPTY checks.

Environment note (2026-09-02): Electron 41.10.5 and 43.4.0 both crash when the managed runner launches a Chromium GPU process, so renderer-in-window checks remain pending in that account. Real Electron-ABI ConPTY sessions and terminal-manager lifecycle checks pass outside the Chromium window. `docker compose config --quiet` passes; service reachability still needs a normal Docker Desktop session.

Development service configuration update:

- [x] Configure a new PostgreSQL `cmd_workspace` database on port 5433 with the local `nexus` credentials and UTC timezone; do not use `miniopen`.
- [x] Configure passwordless Redis on port 6380 using database 1.
- [x] Confirm PostgreSQL on port 5433 and Redis on port 6380 are reachable; the managed account still cannot access Docker's control pipe.

## Active delivery: M2

Scope: transient local-project import and multi-terminal management. Persistence remains deferred to M3.

Acceptance checks:

- [x] Import and validate local project folders through main-process IPC.
- [x] Create, select, rename, reorder, restart, and close terminal tabs per project.
- [x] Remember each project's selected terminal while switching projects.
- [x] Keep every PTY and its PID unchanged while its project view is detached.
- [x] Restore buffered output without gaps or duplication when a terminal view reattaches.
- [x] Require explicit graceful-stop or force-kill confirmation before closing a live terminal.
- [x] Pass format, lint, typecheck, unit tests, production build, packaging, Compose syntax validation, and real ConPTY lifecycle/PID-stability smoke tests.
- [ ] Complete the practical renderer-in-window check from a normal desktop session; the managed runner cannot start Chromium's GPU process.

## Active delivery: M3

Scope: PostgreSQL-backed project, terminal-profile, application-state, and terminal-run persistence using Drizzle ORM and repeatable SQL migrations. Live PTY objects and high-frequency output remain exclusively in bounded main-process memory.

Acceptance checks:

- [x] Add reviewable Drizzle schemas and repeatable migrations for projects, terminal profiles, terminal runs, tasks, task dependencies, and application state.
- [x] Restore projects, terminal profiles, ordering, and active selections without treating stored PIDs as live processes.
- [x] Persist profile creation, rename, reorder, and deletion through validated main-process IPC.
- [x] Record run start, state transitions, exit code, duration, error summary, and optional log path without storing terminal output.
- [x] Reconcile stale starting/running/stopping runs to interrupted on startup.
- [x] Verify unique normalized paths, ownership/cascades, task dependency constraints, and cycle rejection.
- [x] Apply migrations to an empty database, reapply them, and exercise persistence/restart reconciliation against PostgreSQL.
- [x] Pass format, lint, typecheck, unit tests, production build, packaging, ConPTY regression, and security review.
- [ ] Complete practical renderer-in-window persistence verification from a normal desktop session; the managed runner's Chromium GPU process exits before the window loads.

### M3 packaged configuration fix

- [x] Provide safe local PostgreSQL/Redis defaults so a packaged executable does not depend on its launch working directory.
- [x] Allow explicit overrides from process environment, an executable-adjacent `.env`, and the application user-data `.env`.
- [x] Suppress persistence writes when database initialization failed and show one actionable startup error.
- [x] Verify configuration precedence, static checks, database smoke, and production compilation.
- [x] Repackage after the running CMD Workspace processes released the old executable, and verify the packaged archive contains the new configuration loader and defaults.

### M3 project annotations

- [x] Add nullable project remark-name and purpose columns through an additive Drizzle migration.
- [x] Expose validated main-process persistence IPC for updating project annotations.
- [x] Add an accessible sidebar editor while retaining the real folder name and path.
- [x] Restore annotations after restart and verify migration, persistence, UI state, static checks, database smoke, and packaging.

## Active delivery: terminal workspace UX and safe copy

Scope: refine the existing local-project command-center interface and add terminal copy interactions that never steal plain `Ctrl+C` from the running PTY.

Acceptance checks:

- [x] Copy selected terminal text with `Ctrl+C`, `Ctrl+Shift+C`, `Ctrl+Insert`, the terminal copy button, and the selection context menu.
- [x] Keep plain `Ctrl+C` routed to the PTY when there is no selection so interactive CLIs receive their interrupt signal.
- [x] Surface copy availability and feedback through a narrow clipboard capability without exposing raw Node.js access.
- [x] Improve workspace hierarchy, responsive behavior, keyboard focus, terminal density, and actionable empty/error states.
- [x] Preserve terminal runtime IDs and PIDs while switching projects and while attaching/detaching terminal views.
- [x] Pass format, lint, typecheck, unit tests, production build, packaging, and applicable ConPTY lifecycle smoke tests.

## Active delivery: workspace UI phase 1

Scope: refine only the project sidebar, terminal tab strip, and renderer layout. Preserve all PTY, database, IPC, preload, and process-management behavior.

Acceptance checks:

- [x] Use a compact resizable 180-320px project sidebar with a 240px default and locally persisted width.
- [x] Keep terminal views mounted while switching projects or tabs so xterm viewport state is retained.
- [x] Use a 36px accessible terminal tab strip with shell and text status cues, keyboard navigation, and labelled actions.
- [x] Keep the main workspace usable at 1440x900 and 1024x768 without oversized headings, gradients, or unnecessary chrome.
- [x] Pass lint and type checking and review the diff for changes outside the renderer UI scope.

## Completed delivery: terminal workspace UI phase 2

Scope: add renderer-owned horizontal and vertical terminal splits, resizable panes, safe shell selection, terminal tools, and keyboard shortcuts while preserving stable PTY/runtime ownership. Reuse existing terminal-profile columns; do not add a database migration.

Acceptance checks:

- [x] Create horizontal and vertical splits with `react-resizable-panels`, persist renderer layout locally, and resize each visible xterm through the existing fit/resize path.
- [x] Keep one stable xterm instance per runtime across project, tab, pane, and layout changes; only restart replaces its view generation.
- [x] Create PowerShell or Command Prompt profiles using validated shell identifiers mapped to fixed executables and argument arrays.
- [x] Rename terminals and show starting, running, exited, and failed states with text and semantic color in tabs and panes.
- [x] Route every live-terminal close through the existing graceful/force confirmation flow and PID check.
- [x] Support terminal find, copy, paste, clear, split, focus, tab navigation, rename, new-terminal, and close shortcuts without stealing plain Ctrl+C from a running PTY.
- [x] Pass format, lint, typecheck, unit tests, production build, applicable ConPTY lifecycle smoke tests, and diff/security review.

## Completed fix: compact viewport fit

Scope: keep the workbench fully contained by the Electron viewport, compact the CMD Workspace and terminal-pane title typography, and prevent idle status text from wrapping or creating scrollbars.

Acceptance checks:

- [x] The root workspace and workbench can shrink within the viewport without clipping the terminal status bar.
- [x] The application window defaults to 1280×820 and enforces the 1024×768 desktop minimum.
- [x] Terminal pane titles remain single-line and the idle state uses the compact `Idle` label.

## Completed fix: compact new-terminal action

Scope: replace the persistent Shell selector with a compact split-button while retaining explicit PowerShell and Command Prompt creation.

Acceptance checks:

- [x] Clicking `+` immediately creates a terminal using the remembered Shell.
- [x] The adjacent arrow opens a keyboard-accessible menu whose choices immediately create the selected Shell.
- [x] Existing terminals, PTYs, shortcuts, and split creation behavior remain unchanged.

## Completed fix: desktop scrollbar styling

Scope: replace native Chromium scrollbar visuals with compact dark-theme styling without changing scroll behavior or terminal lifecycle.

Acceptance checks:

- [x] Project lists, terminal tabs, and xterm history use consistent low-contrast scrollbar tracks and handles.
- [x] Hover and active states remain visible without overpowering terminal content.
- [x] Horizontal tab scrolling stays compact and all scrollable regions retain mouse, wheel, touchpad, and keyboard behavior.

## Completed fix: application branding asset

Scope: use `src/public/logo/logo-2.png` consistently for in-app branding, the Electron window, and the packaged Windows executable.

Acceptance checks:

- [x] Vite copies the shared logo into the Renderer build and the sidebar displays it without changing layout dimensions.
- [x] Electron uses the shared PNG for the development window and packaged runtime.
- [x] electron-builder writes a multi-size `build/icon.ico` into the unpacked Windows executable.

## Completed fix: Windows installer command

Scope: expose a repeatable NSIS installer command and document the difference between unpacked and installable artifacts.

Acceptance checks:

- [x] `pnpm package:installer` is configured to build an x64 Windows NSIS installer.
- [x] English and Simplified Chinese documentation identify both artifact locations.
- [x] Both documents warn that unsigned installers can trigger Windows SmartScreen and recommend code signing for public distribution.

## Active fix: terminal activation and IME focus

Scope: make a terminal return to its live prompt when its project or pane is activated, and keep Chinese IME composition anchored to the single visible, focused xterm instance. Preserve mounted terminal views and all PTY runtime IDs/PIDs.

Acceptance checks:

- [x] Activating a project or terminal pane fits the visible xterm, scrolls it to the bottom, and focuses it without recreating the terminal view.
- [x] Snapshot restoration does not let background terminal views steal focus.
- [x] Hidden or inactive terminal views release focus so IME composition and candidate UI remain anchored to the active prompt.
- [x] Project switching retains terminal runtime IDs/PIDs and buffered output.
- [x] Pass format, lint, typecheck, unit tests, production build, and the terminal-manager ConPTY lifecycle smoke test.
- [ ] Complete a practical Chinese IME candidate-position check in a normal desktop session; the managed runner's Chromium GPU process exits before the window loads.

## Active fix: external terminal paste

Scope: route standard Windows paste interactions through the existing bounded Electron clipboard capability and xterm input path without changing PTY ownership or plain `Ctrl+C` behavior.

Acceptance checks:

- [x] Paste external text with `Ctrl+V`, `Ctrl+Shift+V`, and `Shift+Insert`.
- [x] Right-click copies a terminal selection and pastes when there is no selection.
- [x] Keep plain `Ctrl+C` available to interrupt the running PTY when no text is selected.
- [x] Pass format, lint, typecheck, unit tests, production build, and the terminal-manager ConPTY smoke test.
- [ ] Complete a practical cross-application clipboard paste check in a normal desktop session; the managed runner's Chromium GPU process exits before the window loads.

## Active fix: IME duplicate cursor indicator

Scope: keep Chinese IME composition anchored to the active xterm while suppressing the stale terminal cursor that otherwise appears beside the composition caret. Preserve PTY ownership, terminal output, and input forwarding.

Acceptance checks:

- [ ] Show only the IME composition caret while composing text; restore the normal terminal cursor when composition finishes or is cancelled.
- [x] Clear composition state when a terminal loses focus or becomes inactive so hidden terminal views cannot retain a highlighted cursor.
- [x] Pass format, lint, typecheck, unit tests, production build, and the terminal-manager ConPTY smoke test.
- [ ] Complete a practical Chinese IME visual check in a normal desktop session; the managed runner cannot launch the Chromium window reliably.

## Active fix: single terminal cursor and direct-input layout

Scope: remove the bottom command composer and make the active xterm the only command-input surface. Enforce single-cursor ownership across visible split panes and IME composition without changing PTY runtime ownership, output transport, or project switching.

Acceptance checks:

- [x] Remove the bottom command composer, its helper state, tests, layout row, and related guidance.
- [x] Keep direct xterm typing, REPL interaction, Ctrl+C, completion, copy/paste, search, splits, and shortcuts unchanged.
- [x] Render one stable, non-blinking cursor only on the active terminal surface; inactive and hidden surfaces render no cursor.
- [x] During IME composition, hide the xterm cursor layer and retain only the composition caret.
- [x] Coalesce ordered PTY output received within one animation frame so xterm does not paint intermediate TUI cursor positions.
- [x] Hide the cursor layer while an output batch is being parsed and reveal it only after the final cursor position has settled.
- [x] Target xterm 5.5's actual DOM-renderer cursor cell (`.xterm-cursor`) rather than the nonexistent canvas-layer selector.
- [x] Switching projects or panes keeps runtime IDs/PIDs and does not recreate, restart, or stop a PTY.
- [x] Pass formatting, lint, typecheck, 26 unit tests, production build, and terminal-manager lifecycle verification.
- [ ] Complete a practical cursor check in a normal desktop session.

## Active fix: latest terminal content after project switching

Scope: keep every PTY and xterm instance alive while ensuring a terminal returning from a hidden project renders the newest buffered screen and prompt.

Acceptance checks:

- [x] Preserve terminal runtime IDs/PIDs and live output subscriptions while switching projects.
- [x] After the active terminal slot has a usable layout, fit it, scroll to the bottom, refresh every visible row, and restore focus.
- [x] Repeat the refresh on the following animation frame so a delayed ResizeObserver/layout update cannot leave stale DOM-renderer rows visible.
- [x] Pass formatting, lint, typecheck, unit tests, production build, and terminal-manager lifecycle verification.
- [ ] Complete a practical rapid project-switch check in a normal desktop session.

## Stage 3.1: AI providers and secure credentials

AI settings theme alignment: reuse workspace surface, text, border and amber accent tokens; explicitly theme inputs, selects, provider rows and buttons, including focus, disabled and result states. Acceptance: formatting, lint, TypeScript and renderer build pass; verify desktop colors visually when a desktop session is available.

Scope: add provider-neutral contracts, OpenAI and OpenAI-compatible configuration, device-local `safeStorage` credentials, sanitized connection testing, and an AI settings surface. Do not add chat, terminal context, or command execution.

Acceptance checks:

- [x] Persist provider metadata in PostgreSQL without API keys or credential ciphertext.
- [x] Encrypt API keys beneath Electron `userData`; expose only credential presence/status to the renderer.
- [x] Validate provider URLs and require a replacement credential when a configured destination origin changes.
- [x] Test OpenAI Responses and OpenAI-compatible Chat Completions connections in the main process with bounded timeouts and sanitized errors.
- [x] Provide create, edit, delete, credential-delete, and connection-test UI states.
- [ ] Pass migrations, lint, typecheck, unit tests, production build, packaging, and credential leakage review.
- [ ] Verify Windows DPAPI encryption in a normal signed-in desktop session; the managed runner reports `safeStorage` unavailable and the application blocks plaintext fallback as designed.

## Active fix: remove a project from the workspace

Scope: remove an imported project from CMD Workspace without deleting or modifying its directory or files. Require explicit process-stop confirmation when the project owns live terminals.

Acceptance checks:

- [x] Keep the ellipsis as the direct Edit action and show an icon-only Remove action on the selected project row.
- [x] State clearly that removal affects only CMD Workspace records, never disk files.
- [x] Close every retained terminal runtime using the explicitly confirmed graceful or force mode before deleting persisted project configuration.
- [x] Delete the project transactionally and rely on existing foreign-key cascades for owned profiles, runs, tasks, and dependencies.
- [x] Select a neighboring project after removal and keep unrelated project terminals running.
- [x] Pass formatting, lint, typecheck, unit tests, database and terminal-manager smoke tests, production build, and diff review.

## Completed fix: duplicate external clipboard paste

Scope: cancel the browser default action for handled terminal shortcuts so one paste gesture reaches the existing clipboard/xterm input path once. Preserve native paste events, Ctrl+C without selection, terminal instances, and PTY ownership.

Acceptance checks:

- [x] Reproduce duplicate Ctrl+V with the real TerminalView/xterm and verify exactly one input after the fix.
- [x] Verify Ctrl+Shift+V, Shift+Insert, right-click, native paste, consecutive intentional pastes, and clipboard error feedback.
- [x] Verify Ctrl+C without selection and view activation retain terminal behavior and instance identity.
- [x] Pass changed-file formatting, lint, TypeScript, production compilation, and diff review; record unavailable checks.

Verification (2026-10-08): Playwright exercised the real TerminalView/xterm in Chromium with simulated preload IPC and an actual browser clipboard. The original handler sent two identical writes for one Ctrl+V; the fixed handler sent one. Ctrl+Shift+V, Shift+Insert, right-click, native paste, two intentional consecutive pastes, clipboard error feedback, Ctrl+C interruption, and retained xterm identity across activation all passed. Changed-file formatting, ESLint, both TypeScript checks, Electron TypeScript compilation, and Vite production build passed. Vitest exited 1 because the repository contains no test files; terminal-manager smoke scripts are also absent. A normal Windows Electron cross-application clipboard/ConPTY session was not exercised. Existing Vite chunk-size warning remains.
