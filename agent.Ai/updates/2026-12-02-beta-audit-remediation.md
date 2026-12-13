# Beta audit remediation candidate

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


Audit base `132e2c861739c362481b96e53584a6dd97446ec4`. PR #177 rebased onto `3921b169430ed57621e9660d7552e688aeb12d15` following the merge of #176. Review the Teaching Assignments year and package response guards, Calendar history and export behavior, Tasks filters, mobile DOE and runtime proof readers together with their regression tests.

Read-only University Query Store observations over seven days showed five directory projections averaging 11,651.72 ms and five candidate reads averaging 173.93 ms. SQL 075 materializes historical membership after the existing authorization and volume checks. Its predecessor fingerprint matched the University procedure at review. The rollback restores that procedure. Validate both migrations and business scopes in disposable SQL before any University change.

Install the fingerprint-aware recovery and Hosting verifiers before activating the updated API. Both verifiers accept the prior runtime response. Recovery compares the configured release, trust anchor and complete Boolean gate set. The Hosting workflow verifies the expected release and identical before/after gate fingerprints. The build workflow retains a separate raw bundle file inventory after the existing freeze checks.

Release approval remains outstanding. University SQL 073 was absent at inspection. The Beta artifact for the live API source had expired from Actions. Verify annual DOE against a versioned, authorized reference and obtain University role acceptance, a stable ingress and the approved live composition before release.

CI confirmed identical 512-row SQL result hashes across the old and indexed readers, seven timed samples per version, and a working migration/rollback/reapplication cycle. On the first passing run, p50 changed from 459 to 37 ms, p95 from 515 to 99.1 ms. University query times after deployment remain unmeasured.

Both Node 22 package roots now pin uuid 11.1.1 for transitive 8.x/9.x dependencies. ExcelJS, google-gax, gaxios and teeny-request consume the CommonJS v4 API. The packaged Azure Functions adapter moved to 4.17.1. Review this override when those upstream ranges adopt the patched dependency. Both lockfiles passed clean installation and production dependency audit.

Two technical reviews of product `5b6931c17d0e5ef6796068e6e058b9543cd8877d` accepted its immutable static/API freeze for merge. The reviewed corrections bind publication receipts to the year and identity, keep stale DOE responses inside their original editor, recheck authorized Faculty matches across directory page boundaries, keep healthy Tasks sources usable during partial failures and derive the expected Hosting trust anchor from the exact tested API release.

The later University read-only check found SQL 073 and 074 installed. The active API process uses the existing interactive operating identity, which can read the protected account email column. The configured virtual service is disabled. The release owner requested merge with live deployment deferred until the restricted identity is ready. SQL 075, the API switch and Firebase Hosting are outside this merge step.

Final reviewed product `7f5698ff6cd4b681238d7d3e39bcb449849e6531` changes one protected browser script after the first freeze. Exact full-name rechecks in both recorded name orders keep an eligible match selectable when a surname lookup reaches its 200-record limit. Independent Chrome checks covered both sides of the directory boundary and both name orders.
