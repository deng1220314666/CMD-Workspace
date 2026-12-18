# Verification by change

## Application code

Check available scripts and fixture paths in the current checkout. Use `pnpm exec vitest run tests/<area>.test.ts` for a focused suite. For wider changes run `pnpm typecheck`, `pnpm lint` and `pnpm test`. If Vite configuration loading is blocked, check whether the installed runner supports `--configLoader runner`. Preserve the same assertions. Some legacy smoke script entries may refer to missing files.

| Area | Evidence |
| --- | --- |
| Terminal | In an isolated Electron profile, run a short command, failed command and long-running job. Verify input, Unicode, resize, interrupt, switch away and back, independent close, restart and exit as applicable. Compare runtime IDs and PIDs before and after view changes. |
| Terminal interactions | Use the relevant clipboard, conversation-index, turn-detector or turn-signals tests. Reproduce the actual gesture in the UI. For notifications distinguish mocked delivery, a genuine CLI event and a visible OS banner. |
| Desktop UI | Check narrow and regular windows, both locales, keyboard focus and the active pane. Inspect rendered evidence for clipping and neighboring controls. |
| Local storage | Use `tests/workspace-v2.test.ts` and disposable roots. Exercise ownership, recovery, upgrades and interrupted runs. A database connection is unnecessary for local persistence. |
| Tasks | Use `tests/tasks.test.ts`. Check readiness, cycles, timeouts, cancellation, bounded retries, blocked dependents and unaffected siblings. |
| Built-in assistant | Use synthetic credentials and controlled provider responses. Check redaction, origin changes and failure paths. Avoid real provider requests unless authorized. |

## Windows packaging

Only package when in scope. Inspect `package.json` and `scripts/portable.mjs` before choosing an output directory. `pnpm build` and the default packaging scripts can erase existing release output through `clean`.

To preserve existing releases, compile Electron with `pnpm exec tsc -p tsconfig.electron.json`, build the renderer with `pnpm exec vite build` and generate Windows helpers with `node scripts/build-alert.mjs`. Use `pnpm exec electron-builder --win dir --x64 --config.directories.output=<fresh-output>` followed by `node scripts/portable.mjs <fresh-output>`. Substitute a fresh path, stop on failure and inspect the resulting files.

For portable delivery test the outer launcher as well as the runtime. Extract a fresh copy outside the checkout when investigating Windows integrity labels. Check single-instance behavior, executable version and a responsive window. Use a temporary `--user-data-dir` for isolated runtime smoke tests. Do not weaken the sandbox or stop a user's existing session to make a test pass.

## Guidance only

Check skill names and descriptions, local links, referenced paths and command availability. Review the scoped diff, including new files. No release bump or app build is implied.
