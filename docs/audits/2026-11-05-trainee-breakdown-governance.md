# Trainee DOE breakdown display promotion

> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../../AGENTS.md). Preserve factual evidence and applicable product/security constraints.


Product commit: `23af7e978ef928469cc985ffcfee20d946413f20`, based on accepted main `619e7c76decfc5965c7205e3e22e75774a8abf9b`.

Promote the shared static/API Git-object anchor from `4da4598bd27f2b7adea07c9682f6569a2c7a3529` to this immutable product commit in a separate governance commit. Preserve all 96 protected static paths and the complete API/build-input union. The sole static runtime delta is `faculty-admin-doe-worksheet.js`; every protected API input remains byte-equivalent. Reporting hashes are derived from the product's Git blobs. Historical receipts remain unchanged. The PR155 governance test now checks its immutable governance commit `7c950e20db8c457a316b60912483c399163458a5` instead of requiring every future current anchor to equal PR155; its original protected-delta assertions remain, together with ancestry and current shared-anchor checks.

The lookup breakdown now displays **Training Actual**, **Training Reserve**, and **Applied Trainee DOE**, in that order. It reuses raw supervision, the server's initial trainee reserve, and applied supervision. Zero remains numeric; missing reserve displays Needs Review. The UI does not recalculate reserve, backfill, proration, signed adjustments, or totals. This display change is not evidence that the owner's latest reserve/backfill interpretation has been activated in the annual DOE engine.

Acceptance scope: root test suite, focused renderer/governance tests, repository and built static/API freeze checks, and Edge synthetic before/after screenshots at 1440px and 640px, keyboard operation and enlarged text. Five fixtures cover distinct server values, Teaching cap, non-Teaching cap, zero and missing reserve. Real faculty login and production DOE recalculation are outside this display-only acceptance. Private screenshots/results remain outside the repository and Hosting bundle.

The owner has explicitly authorized local release verification while GitHub Actions quota is exhausted. Do not label local evidence as GitHub CI. Merge and Hosting publication require verified results and an independent review; this document alone proves neither. Release only Hosting, preserving the currently healthy API origin and live Hosting configuration. No SQL writes, policy publication, Firestore deployment or API restart is included. Regenerate Graphify from exact merged main before release signoff.
