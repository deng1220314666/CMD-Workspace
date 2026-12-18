---
name: build-ai-terminal-assistant
description: Maintain CMD Workspace’s built-in AI providers, protected credentials and assistant context. CLI completion alerts belong to terminal runtime work.
---

# Built-in assistant

Start with `src/main/ai/provider-service.ts`, `credential-service.ts`, `src/shared/ai.ts` or `AISettings.tsx` according to the requested change. Treat the [roadmap](references/roadmap.md) as planning material. Confirm implemented capabilities from source.

## Trust boundaries

- Main owns provider requests and saved credentials. Return only sanitized status and metadata to the renderer. Never log, export or persist raw keys in workspace data. Do not reuse credentials across changed provider origins.
- Only send approved content to the selected provider. Show a bounded preview before attaching terminal text. Treat model output as untrusted. Suggested commands may be copied or visibly inserted without execution or an implicit Enter.
- Preserve the local terminal lifecycle. Provider settings work does not authorize automated tools, file modification by the assistant, source scanning, environment collection or remote shells.

## Select the relevant reference

- [Architecture](references/architecture.md) for service boundaries and proposed contracts.
- [Credentials](references/credentials.md) for safe storage, replacement and deletion.
- [Providers](references/providers.md) for adapters and connection tests.
- [Streaming IPC](references/streaming-ipc.md) for cancellation, buffering, request identity and listener cleanup.
- [Terminal context](references/terminal-context.md) for redaction, attachment and command insertion.
- [Persistence and UI](references/persistence-and-ui.md) for local conversations and panel behavior.
- [Acceptance](references/acceptance.md) for the affected feature and security checks.
