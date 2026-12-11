# Current MASTER DOE source alignment

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


Owner-approved source: the read-only downloaded current MASTER copy, identified by SHA256 `92d32ddbf38d78511f7cbf6ce4a8b65d8612c0dd0198740aea916cc06f3948f3`. Private staff evidence stays outside Git and Hosting. When Excel aggregates conflict with verified teaching or appointment details, the owner explicitly selected the verified details and a separate source-issues register. Preserve archived people, unknown inputs, manual overrides, history and original source bytes.

## Approved reserve change

The owner approved the current Excel contract-reserve formula on 2026-10-30: derive initial trainee reserve from **contract** Teaching DOE and stream, apply the smaller of actual supervision and that initial reserve, then add signed manual adjustments separately. Example: contract 10%, raw supervision 25%, initial reserve 5%, applied supervision 5%. Effective target overrides affect remaining DOE, not the contract basis. Assigned teaching does not reduce this source reserve a second time. Do not infer a contract value from a target override.

Represent this behavior with one optional annual reserve parameter `contractReserveCap=1`. Absent or zero preserves existing flexible-transfer behavior and historical years. Reuse existing normalized policy parameters, SQL worksheet source, reserve service, worksheet/SWAP preview and Draft/validate/impact/publish lifecycle. No new database table, permission, authentication path or browser-side calculation.

Only a newly reviewed 2026–27 policy version enables the mode. Missing contract remains an explicit unavailable calculation. Teaching rates, trainee count formulas, genuine zero values and signed adjustments retain source provenance. Do not balance totals by inventing adjustment rows.

## Data operations

The first guarded transaction already committed 20 target overrides and 30 manual allocations with 50 audits, private before/after receipts and replay guards. Do not rerun it. Remaining exact detail corrections require a new before-image, identity/version validation, rollback preview and independent readback. Preserve original Active policy and existing Drafts when creating a new version.
