---
name: implement-pty-runtime
description: Debug interactive ConPTY and xterm.js sessions, output, paste, history markers and local AI CLI completion alerts.
---

# Interactive terminals

Locate the first divergence between the user's action, the PTY event and the rendered result. See the [runtime contract](references/runtime-contract.md) for process and event ordering.

- Process or output issues span `src/main/terminal-manager.ts`, `src/main/ipc.ts`, `src/preload/preload.ts` and `src/renderer/src/TerminalView.tsx`. Inspect the failing boundary with synthetic input. Preserve raw ANSI data for xterm.
- For mouse paste, distinguish pointer, context menu and browser paste events. One gesture writes once. Separate deliberate clicks remain independent. Check multiline confirmation and keyboard paste.
- For history, use echoed cells and buffer markers in `conversation-index.ts`. Keep hidden input private. Exercise wrapped Chinese text, reflow, trimmed lines and new output during review. A disposed marker cannot restore missing scrollback.
- For CLI alerts, follow `turn-signals.ts`, `turn-detector.ts` and `turn-alerts.ts`. Explicit completion takes precedence. Ordinary logs, unknown terminal messages and pauses stay quiet by default. Test opt-in filters, deduplication, inactive projects and cleanup on restart. Keep alerts free of conversation text.

Choose the corresponding tests under `tests/`. For process changes verify real process identity and output continuity in an isolated Windows session. Preserve the user's existing shells.
