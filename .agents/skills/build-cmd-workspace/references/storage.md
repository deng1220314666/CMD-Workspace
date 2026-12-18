# Local workspace storage

Start at `src/main/main.ts` for startup and `src/storage/repository.ts` for serialized operations. Inspect the matching schema in `model.ts` and the public contract in `src/shared/persistence.ts` before changing a field.

- Under `userData/workspace-v2`, `files.ts` writes a manifest (`workspace.json`), project revisions (`projects/<digest>.json`) and separate selection (`session.json`). Verify digests and ownership. Keep revisions referenced by retained backups. Preserve the existing refusal to overwrite unsupported newer formats.
- `history.ts` tracks active runs separately from monthly JSONL summaries. Reconcile unfinished runs as interrupted on startup. Never reconnect to a stored PID.
- `commands.ts` validates profile ownership and dependency graphs. Keep normalized comparison paths separate from display paths. Do not include plaintext credentials in snapshots.
- Test with temporary roots using `tests/workspace-v2.test.ts`. Exercise relevant fresh, upgrade, interrupted-write, corrupted revision, recovery and newer-version cases. Preserve v1 source data. Inspect only synthetic fixtures when checking for secret leakage.
