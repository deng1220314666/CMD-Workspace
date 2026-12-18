---
name: design-pgsql-persistence
description: Inspect or repair the read-only PostgreSQL legacy export into CMD Workspace local files.
---

# Legacy export only

The existing skill name preserves compatibility. Current application storage is JSON/JSONL. For normal persistence changes use `$build-cmd-workspace`.

Follow the [export contract](references/data-contract.md) for `scripts/export-postgres.mjs` and the corresponding import boundary. Keep the source database read-only. Do not create tables, run schema migrations or add a runtime database dependency. Use synthetic exports for routine validation. A live export needs an explicitly intended source and a fresh destination.
