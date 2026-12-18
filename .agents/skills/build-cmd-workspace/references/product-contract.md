# Project and session identity

- `src/renderer/src/workspace-state.ts` owns project selection and the selected profile in each project. A project can have no terminal yet.
- `TerminalWorkspace.tsx` maps profiles to panes. `TerminalSurfaceRegistry.tsx` keeps running views mounted across tab and project switches. Use the active pane's profile for toolbar actions. Keep transient view state scoped to the intended runtime.
- `src/main/run-tracker.ts` associates a profile with runs. Restarting a shell creates a new process. Closing a view, ending a process and removing saved configuration have distinct effects.
- For actions spanning projects, verify with two projects and multiple profiles, including similar names. Check IDs, output continuity and process identity. Names and list indices cannot establish ownership.
