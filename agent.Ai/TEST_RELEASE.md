# Beta verification and release

[AGENTS.md](../AGENTS.md) is the current release policy. A previous PR's review or hold is not a new approval requirement.

- Verify the exact source and actual workflow results in [CI](../.github/workflows/). For protected changes check [static](../tools/beta-freeze.js) and [API](../tools/beta-api-freeze.js) Git anchors and the built artifacts, not historical file counts.
- Use the [University runtime runbook](../docs/operations/PAWSApi-university-runtime-runbook.md) for the target service, health checks and rollback. Record the prior version and preserve rollback evidence. Keep the API compatible with current and incoming clients; see [AFC](CURRENT.md).
- Verify applied SQL state and prior receipts before any persistent operation. Do not replay the original reset, initial load or completed imports. A source merge does not publish DOE policy, change write permissions or authorize destructive operations.
- Distinguish passing CI, merge, deployed artifact and live user acceptance. Report unverified behavior separately.

[Historical TEST_RELEASE snapshot](https://github.com/Alex1122341/Teaching-assignment-azure/blob/4cff1327224dadc4fa8787fbc9dea0644f45d9a8/agent.Ai/TEST_RELEASE.md) retains earlier milestone-specific checks, test counts, release receipts and recovery notes.
