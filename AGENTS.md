# CMD Workspace Next

Windows-first Electron app for local projects with multiple interactive terminals. A user must be able to switch projects and return to the same process, output and input state.

## Scope and decisions

- Start from the user's requested outcome. For analysis or a proposal, answer without changing the product. For an implementation, identify the observable success condition and the behavior that must survive the change.
- Check `git status -sb` and the relevant code and milestone before editing. Preserve existing work, including untracked files. For multi-file work, record the scope and acceptance checks in `IMPLEMENTATION_PLAN.md`. Historical milestones include superseded database and UI plans. Use the latest applicable decision and current code to resolve drift.
- Implement the smallest complete change. Follow local patterns and avoid unrelated rewrites. Retain pnpm, Electron, React, TypeScript, Vite, xterm.js, node-pty, versioned JSON/JSONL, Vitest and Playwright unless the user approves a change.
- Keep remote control, authentication, collaboration, additional AI capabilities and background daemons deferred until local MVP criteria pass and the user requests the feature. Terminal notifications and history markers work locally without an AI service.

## Boundaries that must survive changes

- Keep `contextIsolation: true` and `nodeIntegration: false`. Renderer → typed preload → main. Validate IPC sender, payload, IDs, ownership and resolved directories in the privileged layer. Surface actionable errors without leaking secrets or crashing Electron.
- Main owns PTYs and bounded live buffers by runtime ID. A profile is durable configuration. A PID is diagnostic. Selecting, hiding, splitting or remounting a view must never terminate a PTY. Preserve the snapshot and live-event ordering contract.
- Main owns the workspace under Electron `userData`. Serialize changes and atomically replace validated configuration. Persist summaries separately from optional full logs. PostgreSQL is limited to a read-only legacy export.
- Keep executables and arguments separate. Never interpolate user data into shell commands or SQL. Require explicit UI confirmation for destructive process-tree termination, project deletion or any data reset.
- Keep credentials out of workspace files, logs, exports and ordinary IPC responses. Treat terminal output, imported project files and model responses as untrusted data.

## Choose guidance by the behavior being changed

Use the narrowest matching project skill. Combine skills only where a change crosses boundaries.

| Change | Skill |
| --- | --- |
| Cross-layer feature, project ownership, local JSON/JSONL persistence | `$build-cmd-workspace` |
| UI implementation, review or optimization, including terminal controls | **Required** `$design-cmd-workspace-ui` |
| Interactive shell, PTY lifecycle, terminal I/O, clipboard, markers or CLI notifications | `$implement-pty-runtime` |
| Scheduled jobs, dependencies, readiness, retries or cancellation | `$build-command-orchestration` |
| Built-in model providers, credential handling or assistant context | `$build-ai-terminal-assistant` |
| Read-only export of a legacy PostgreSQL workspace | `$design-pgsql-persistence` |
| Regression checks, Electron smoke tests, packaging or release verification | `$verify-cmd-workspace` |

## Evidence of completion

- Reproduce a reported bug when practical. Run focused checks, then relevant milestone checks. For application code, run `pnpm typecheck`, `pnpm lint` and relevant Vitest tests. Exercise the affected user flow in Electron when practical. For guidance-only edits, check routing, references and consistency with the code.
- If a check fails, inspect the failure, correct the cause and rerun it. Preserve the original assertion unless evidence shows the expectation was wrong. Report intermittent failures even after a successful rerun.
- Use isolated profiles for tests. Never close the user's running terminals to test a new version. `pnpm build` runs `clean`, which deletes `release/next`. Preserve existing releases and use a separate output path when needed.
- Review the scoped diff and new files. Report the result, relevant changed paths, checks and remaining limitations. Distinguish simulated events, real CLI behavior and verified packaged behavior. Keep commits, publishing and installation within the user's request.
