---
name: verify-cmd-workspace
description: Check CMD Workspace regressions, Windows Electron flows, local data upgrades and portable builds against observable acceptance criteria.
---

# Verification

Select checks from the [verification matrix](references/verification-matrix.md) that could disprove the requested outcome. Use the original failing case, a neighboring case that should stay unchanged, and the relevant platform.

For intermittent issues, preserve the first failure and compare the same setup on retry. Separate application defects from fixture timing, unsupported environments and unavailable tools. Change a test expectation only when it conflicts with the intended behavior.

Report what was exercised, what passed or failed, and what is still unverified. A packaged executable opening, a working terminal and successful native notification delivery are separate observations.
