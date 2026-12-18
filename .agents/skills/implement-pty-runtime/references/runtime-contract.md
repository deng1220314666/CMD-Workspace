# Interactive terminal contract

- Main-process `TerminalManager` owns PTYs and bounded output buffers. Use `profileId` for saved configuration and `terminalId` for live sessions. Recheck the expected PID before a destructive action since restart can replace the process under the same runtime ID.
- Follow `TerminalApi` in `src/shared/terminal.ts`. Creation, writing, resizing, graceful stop, forced termination, restart, ending a session and closing a runtime have distinct effects. Preserve UI confirmation and the intended process tree.
- `onData` carries ordered output. `onStatus` carries lifecycle state, PID and optional exit code or error message. `onTurn` handles notification presentation and navigation separately.
- Subscribe before requesting the snapshot. Buffer live events until it arrives, render snapshot output once, then apply only sequences newer than `lastSequence` for that terminal. Dispose subscriptions on detach without stopping the PTY.
- A view change, resize or history jump must not send shell input. Preserve user scroll intent while output continues. Distinguish terminal protocol responses from user typing when debugging a jump back to the bottom.
