# Legacy export and import

`pnpm migrate:local` compiles Electron code and runs `scripts/export-postgres.mjs`. It can load `DATABASE_URL` from `.env`. Never print the connection string. The script runs a read-only repeatable-read transaction.

- Preserve IDs, project/profile ownership, ordering, display paths, normalized paths, task edges, selection, other settings, optional provider metadata and terminal run summaries. Preserve timestamp semantics when converting to JSON.
- Verify the exported shape with `validateImport` in `src/storage/files.ts`. Reject orphaned profiles, invalid references and cycles. Test missing optional provider tables and the existing-output guard.
- The export destination is `.local-migration/workspace-import.json`. Keep the no-overwrite guarantee. Treat exported data as private.
- `src/main/main.ts` controls user confirmation and startup import. Verify import, cancel, start empty and existing-workspace behavior in separate disposable profiles. Validate the v1 to v2 upgrade independently from the database connection.
