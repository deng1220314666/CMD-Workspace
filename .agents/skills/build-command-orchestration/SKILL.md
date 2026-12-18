---
name: build-command-orchestration
description: Implement scheduled project commands, dependency validation, readiness checks, retries, cancellation and task progress.
---

# Project tasks

Separate saved commands from individual attempts. `src/shared/tasks.ts` defines the allowed inputs, readiness modes and progress phases. `src/storage/commands.ts` checks project ownership and dependencies. `src/main/task-ipc.ts` owns project runs and `src/main/scheduler.ts` resolves executables and schedules jobs.

- Validate the graph before launching anything. A selected target includes its prerequisites. Respect each readiness condition, timeout and retry policy. Distinguish readiness from successful exit.
- On Windows, preserve the direct executable restriction in `resolveJob`. Pass arguments separately. Do not work around rejection by invoking a shell or batch wrapper. Do not save secret values in command arguments, progress or history.
- Stop the intended run and its dependent work without affecting unrelated siblings. Reject stale run IDs. Cancellation must stop pending waits and retries. Destructive termination requires confirmation.
- For requested project detection, use [discovery guidance](references/discovery.md). Detection alone never runs a repository script.

Use `tests/tasks.test.ts` for graph, startup, failure, timeout, retry and cancellation paths. Check that stopping tasks leaves interactive sessions intact.
