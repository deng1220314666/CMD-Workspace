---
name: design-cmd-workspace-ui
description: Implement or review CMD Workspace desktop UI, including bilingual settings, terminal controls, split panes and interaction states.
---

# Desktop UI

Identify the intended control, its owner and the state that should survive the interaction. For layout and visual decisions use the [design system](references/design-system.md). Follow the existing React, CSS, SVG icon and react-resizable-panels conventions.

- `WindowFrame.tsx` owns the settings overlay. Keep the workspace mounted and prevent hidden shortcuts from firing. User-facing strings need both languages, including accessible names and tooltips.
- `TerminalWorkspace.tsx` routes toolbar actions to the active pane. `TerminalSurfaceRegistry.tsx` retains views. Keep terminal focus, text selection and scroll position when changing chrome. A toolbar move alone should not change IPC or PTY ownership.
- Inspect the actual rendered result at 1024×768 and 1440×900 for layout changes. Check clipping, keyboard focus and active versus inactive controls. For a screenshot or recording, reproduce the specific interaction and compare the same state after the fix. Preserve unrelated surfaces.
