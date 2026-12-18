---
name: build-cmd-workspace
description: Implement cross-layer CMD Workspace features and changes to local project data, JSON revisions or JSONL history.
---

# CMD Workspace Next

Trace the requested action from its visible entry point to the owner of the state. Choose a small change that can be verified through that same entry point.

- For navigation or lifecycle semantics, consult the [product contract](references/product-contract.md).
- For workspace reads, writes, upgrades and recovery, use the [storage contract](references/storage.md).
- For a new privileged action, connect a shared request type and validator to a narrow preload method and main handler. Test a valid request and rejected input or ownership. Keep presentation-only changes in the renderer.

Use the relevant milestone as context. An old unchecked box does not authorize additional product work. Preserve saved workspaces and existing PTYs when introducing a feature.
