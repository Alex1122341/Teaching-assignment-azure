# Agent Update — Restore grouped Dashboard History from source archive

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.

Date: 2026-10-20
Status: IMPLEMENTED IN BRANCH — CI/PR/release pending at authoring
Base main: 1b4c3fb3be383119039ee170660c395d8e556847
Reviewed product SHA: a3317b1d30b1caa66c81ee5f4be2932f941b565b
Feature branch: feat/dashboard-history-archive-restoration-20261020

Owner superseded the earlier Dashboard-only reset and requests the original archived operations to be consolidated and displayed in current History. Preserve complete SQL audit logs, no raw JSONL import or deletion, no changes to My History/Calendar Changes, no write-gate changes. Source inventory at export 1792 events, 9175 derived JSON field differences, 2026-10-05 earliest AuditEvent. New Dashboard has all years default; source window begins 2026-10-05T00:00:00Z and maintains trusted end bound. Existing group by receipt/true batch ID, privacy allowlists, snapshots, pagination, CSV/XLSX retained. Tests explicitly cover pre-reset read, date/source bounds, spoof rejection and other scopes.

Changed protected product files: `server/src/history/change-history-api.js`, `change-history.js`; focused test files updated. Preserve 81 static assets, 104 API protected files, and every other source blob. Freeze governance, CI and release must follow separate steps. No SQL DML/DDL or production restart so far.

Next: separate immutable freeze promotion to SHA above, full tests/CI, PR review/merge, exact-main artifact, isolated Stage with 27-gate and SQL/401 acceptance, controlled University API then Firebase Hosting, verification and fallback; no synthetic production writes or source import.
