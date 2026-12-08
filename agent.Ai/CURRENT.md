# PAWS Beta — Verified Source Checkpoint


## University HTTP maintenance release proposal

Exact product `b57e3d4c7b96b50480a1e575a7a1e19b1fd78bcd` shares the CCC Schedule and Leadership Directory request adapter and equivalent Bearer parsing. It removes the retired one-off lab importer, the SWA lab settings preview and stale deployment instructions. The active University adapters, CI packaging paths, Windows installation and rollback consumers, and SQL recovery verification still use historical path names. Their shipping contracts and earlier freeze receipts stay in force.

This local freeze proposal permits the exact reviewed HTTP adapter delta. It requires independent governance review and normal PR and exact-main CI before acceptance. API runtime bytes differ from the current Live commit, so a future static-only release of this tree cannot satisfy the existing API identity check.

## University API maintenance and endpoint retirement audit

The audit uses Beta main `e94cb688e41cd9913cc0c496fcc859fc4ef3b050` and the deployed University route layout. The current browser entry points, checked-in tools, CI, operations docs and Beta PR history showed no direct current browser caller for the three client methods below. All three remain callable and retain their tests.

- `POST /api/v1/doe/workflow-preview` remains a tested client contract. The underlying preview service is also called by the separate SWAP workflow.
- `GET /api/v1/calendar-activity-imports/:batchId` remains an import-detail and recovery contract, with its own SQL operation and acceptance tests.
- `POST /api/v1/calendar-activities/:activityId/time-evidence` remains the separately gated procedure for resolving uncertain activity times.

No approved route-level usage totals or external client roster were available. Before retiring any of these endpoints, confirm operator and integration usage across an import or teaching cycle, agree a sunset and keep the previous immutable API artifact available as the rollback.

## AFC PDF upload hyperlink sanitization

The Owner authorized merging and releasing open Beta PRs after their normal gates pass. This proposed freeze for [PR #182](https://github.com/Alex1122341/Teaching-assignment-azure/pull/182) binds exact product `0deb8639ff76e33f8786dd499e9dc88806cd15ab`. The delta from the Availability anchor is two protected frontend assets and three existing AFC API modules. The protected inventories and prior review records are preserved.

Require independent review of this exact product and governance, green PR and exact-main CI, and the approved University runtime release and rollback checks. Release the compatible API before the new Hosting client. Existing clients that omit `stripHyperlinks` retain their previous validation and upload bytes. Mixed browser assets prevent uploading until reload. Reverting to an API that lacks support for the flag requires closing AFC writes until a compatible API is restored and any pending upload idempotency keys can be reconciled. No AFC schema changes are required.

## 2026-12-05 Availability search disclosure

The Owner requested Beta publication on 2026-12-05. The proposed freeze binds product `fd2b67ce342f37450cd4cc7abd839b85c9633114` and changes one protected frontend asset, `faculty-availability.js`. The prior Availability anchor and its review history remain intact. Desktop and mobile Chromium confirmed visible search, automatic expansion, retained manual picks and self-service scope with synthetic data.

Live API release `281b421ade710e0824308aa986e6b2e7a0b31d93` matched its runtime fingerprint and returned HTTP 200 on both health checks. All 140 protected API inputs match the product. Separate review and exact PR/main CI precede the official static-only Hosting workflow. Preserve the existing API, SQL and gate fingerprint.

## 2026-12-03 Availability professional search freeze review

The Owner requested release of [PR #180](https://github.com/Alex1122341/Teaching-assignment-azure/pull/180) on 2026-12-03. The governance commit binds the independently checked product head `6cd5d5e60bb8e690ffe874773cec9b848b16a199` and changes only one protected static asset, `faculty-availability.js`. The prior approved anchor `a33496ce650a4bbeb32ecbc3109cb176e58394ca` and its receipt remain in history. The product preserves all protected API and package bytes relative to its base.

Independent review of the exact governance commit, required PR and exact-main CI, and applicable release controls remain necessary. The reported Live API release `f10f7eb2bec22447359627bf814b2b551512e108` differs in 17 API runtime paths and two server package inputs. The official static-only mode requires byte identity across all protected API inputs. SQL 078 stays pending coordinated Hosting readiness, with SQL 077 retained on Live. The request covers PR #180.

## 2026-12-03 Restricted Developer Support sessions

The [restricted support release](https://github.com/Alex1122341/Teaching-assignment-azure/pull/178) pins product `a33496ce650a4bbeb32ecbc3109cb176e58394ca`. Its sole protected runtime change is `server/src/support/support-service.js`. The API delegates session and operation auditing to migration 076. The [University runbook](../docs/operations/PAWSApi-university-runtime-runbook.md#restricted-support-sessions) covers the service role. The SQL fixture covers actor binding, rollback, concurrent revocation, reversible writes and rejection of delegated writes outside the runtime's Undo permissions.

## 2026-12-02 Beta audit remediation under review

[Draft PR #177](https://github.com/Alex1122341/Teaching-assignment-azure/pull/177) is based on the #176 merge. See the [remediation handoff](updates/2026-12-02-beta-audit-remediation.md) for the SQL reader prerequisite, coordinated runtime verifier change and outstanding University acceptance.


## 2026-12-02 PR #171 merge checkpoint

- [PR #171](https://github.com/Alex1122341/Teaching-assignment-azure/pull/171) merged as `501293d57eae4538a44b4b708dde6d94d457642f`. Its final head `f78666b111915b8a61b9fdb54b1ea85518fef845` passed all 15 checks. The Owner approved product `2be4c619daa63c37e349502dd9fd470fbd55f070` as the shared freeze baseline. The merged tree matched the verified PR tree. [PR build](https://github.com/Alex1122341/Teaching-assignment-azure/actions/runs/46941614087)
- Exact-product checks covered concurrent batch DOE persistence, interrupted transaction recovery, the browser role matrix and isolated migration 073. The merged-main dependency graph was rebuilt and both views were verified.
- The exact merge commit passed the manual [main verification build](https://github.com/Alex1122341/Teaching-assignment-azure/actions/runs/46943439949). GitHub issued artifact 15640616841 after the static and API freeze checks passed.
- Production release remains pending a successful current-main push build, DBA approval for SQL 073, verification of the approved restricted API identity, and disposition of the outstanding annual DOE discrepancies. This checkpoint records repository verification only.

## 2026-12-02 PR #171 integration checkpoint

- [Draft PR #171](https://github.com/Alex1122341/Teaching-assignment-azure/pull/171) integrates post-#174 main `027e9f94127ed46e4c69a1a2eac3a2e4199403fc`. Product `0bc610a3968a52e355537878a3d123cc040bf8bf` preserves Owner directory contacts after an access update and uses each Calendar session date for Faculty eligibility. QA commit `4a418b9284c6e405b72e3c7bdac720180757c11e` binds the isolated Browser, Availability and DOE checks to that candidate. The focused suite passed 148 tests and the local server suite passed 1,124 tests with 7 skipped.
- The approved main freeze still pins `fd7f89ad171082cbd8a05a828662d296c41a38c1`. The [separate rehearsal](https://github.com/Alex1122341/Teaching-assignment-azure/actions/runs/46933541241) builds 97 static assets and 137 API runtime files from the integrated candidate. Independent Owner approval and complete exact-PR CI stay open. Verify this run and the current PR head before signoff.
- The separate University Staging round was canceled. Production deployment still requires approval of SQL 073, acceptance with the actual least-privileged runtime identity, disposition of the open annual DOE reconciliation, and exact-main CI. No production change has occurred for this candidate.

## 2026-12-01 repository and release evidence

- **Beta main:** e5242d2b6bdc52e4c85b32f948cce2575c3ed598. [PR #173](https://github.com/Alex1122341/Teaching-assignment-azure/pull/173) merged at this SHA. Its [exact main build](https://github.com/Alex1122341/Teaching-assignment-azure/actions/runs/46495147768/job/142117926987) passed and produced artifact 15413169896. The static release and rollback rehearsal used synthetic data on loopback. A Firebase Hosting release ID binding this SHA to the live site remains to be verified.
- **Beta PR #171:** [Open Draft](https://github.com/Alex1122341/Teaching-assignment-azure/pull/171) at 91d02b6050707ebc8b81555f1f213e7bb230213d. The [Draft build](https://github.com/Alex1122341/Teaching-assignment-azure/actions/runs/46032542986/job/140619705280) stopped at the root tests. Local integration candidate c6da042978ba78f7e6be29ff2027ead4df9558d9 is separate. Formal CI and SQL acceptance for that local candidate remain pending. The Owner canceled the separate University Staging round. Applicable repository and University release controls continue to govern production work.
- **Teaching Assignments cross-year candidate:** 3f0f39315039130921fb435b7400a37a546f43cb was verified locally on synthetic desktop and narrow-screen fixtures. Formal CI and integration into Beta main remain pending.
- The entries below retain their original dates and scope. Recheck the exact PR, GitHub run, artifact, and deployment receipt for the decision in front of you.

## 2026-11-25 Testing parity candidate (not live)

[Draft PR #171](https://github.com/Alex1122341/Teaching-assignment-azure/pull/171) contains University Closures, Workflow Notifications, gated Select Sessions batch editing and the Owner directory candidate with SQL 073. The exact candidate product is `75191cd454064a70293d34c549338469aa34fbb8`. At `8d2b7aa2f238b132b43f61c631fd74f65291ae94`, isolated browser and DOE rollback CI passed. The Beta build stopped on 58 active freeze assertions, and Exact Product Review stopped before DOE SQL because its checkout still pinned an earlier product. Exact Product Review now binds to the candidate and reads the earlier Owner-approved governance receipt `5d90e1ffffafa4ba3b482abd010355d6abfa6e4e` at its own commit. The active PR freeze still pins `343f04b06f7360d0b5ee3b1ab0c9d8bda4a6ded8`. Re-fetch the PR head and CI before signoff. Dot owns independent acceptance. University Staging, real Firebase and mobile acceptance, annual DOE reconciliation, SQL 073 authorization and candidate freeze approval remain open. See the [handoff](updates/2026-11-25-testing-pass-parity.md) and [University UAT gates](../docs/testing/pr171-university-uat-gates.md).

## 2026-11-25 Faculty Availability coordination merged to main (not live evidence)

[Coordination scope and release notes](../docs/faculty-availability-coordination.md) cover multi-Faculty queries, Agenda, Summary, Timeline, common time, and the additive read-only migration 072. PR #170 merged to main at f10f7eb2bec22447359627bf814b2b551512e108. Its accepted shared freeze anchor is 54a8e23cc88b628eb5cf3234c29388b7f800dfb9. This is repository evidence only, not proof of migration 072, runtime or Hosting deployment. Check exact-main CI and separately authorized deployment evidence.

## 2026-11-24 Faculty Availability coordination candidate

[Coordination scope and release notes](../docs/faculty-availability-coordination.md) cover multi-Faculty queries, Agenda, Summary, Timeline, common time, and the additive read-only migration 072. This work is for Owner review. Check CI and independent review on the exact candidate head before considering any merge or release.

## 2026-11-24 AFC multi-input

[PR #168 handoff](updates/2026-11-24-afc-multi-input.md) covers direct entry and linking PDFs to saved records. The initial release merged as `20a5e893a6d446def353991d251c91307ab9a8a5` and published Firebase Hosting version `3409e8bb928b17c5` after SQL migration 071 and API cutover were verified.

The follow-up adds the optional PDF picker to each Multi Input row and focuses the upload section after the save is confirmed. Keep the existing University API and SQL deployment for this static change. Check exact-main CI and the current Hosting release before reporting it live.

## 2026-11-18 Beta release checkpoint

PR #165 merged as `869f2884a6432f9c860eb2f09a89ab3ccc896e38`. All three main push workflows passed, including the Beta build (run 44326046312) and the SQL acceptance. The Firebase site and the University host verified the active API at `https://barrel-jean-arabia-sought.trycloudflare.com`. The previous repository origin failed preflight. This release pins the published origin to product `0e4f3fc2e2a8d94fcfec999387114fc866c82e34` and retains the existing API source.

**Date:** 2026-11-01. **Scope:** connected GitHub repository/PR/CI metadata, **not** live University SQL, API, browser, Firebase or private MASTER reconciliation.

## Repository and tracks

- **Beta:** `Alex1122341/Teaching-assignment-azure`, default branch `main`.
- **Verified Beta main at this documentation review:** `5752b148b1966943910e87e1cfe2c272b934b072` (PR #154 integrated). Re-fetch current `main` after this note changes.
- **PR #156:** documentation audit/cleanup on `docs/beta-markdown-audit-20261101`; initial audit head `66ce2a39de165ae4ddbec3ce036aa22db066be8f`. Its final head and checks must be re-fetched, not assumed.
- **PR #155:** open **Draft** as checked 2026-11-01; Faculty future start/create/assignment restrictions are **not** in Beta main by virtue of this PR. Do not modify or merge it during documentation cleanup.
- **PR #125:** open **Draft** as checked 2026-11-01; treat as separate work.
- **Testing/Demo:** `UCVM-Teaching-Assignment/Teaching-assignment` (GitHub Pages/synthetic browser-local data) is a different repository and not evidence of Beta SQL parity.

## Architecture and safety

- Documented Beta route: Firebase Hosting (`https://tester-teaching.web.app`) → Firebase Auth → temporary Cloudflare HTTPS ingress → University Node API → `ITAPPVETOPSDB01` / `VetMed-Ops` SQL. **No live health/deployment validation occurred during this review.**
- SQL is the Beta business-data authority; do not infer Firestore business writes or deployed SQL migrations from code/PR status.
- `AGENTS.md`, `PAWS_CONSTITUTION.md`, protected Git-object runtime freeze, role/privacy controls and all owner/review/CI/release approvals remain binding. A documentation-only merge is **not** a Hosting/API release.
- Old Azure Static Web Apps deployment guidance and September Azure SQL lab-import counts are historical. Read `docs/azure-sql-migration.md` only for the **2026-09-24 lab** provenance, not current University SQL inventory.
- The 2026-10-04 DOE/data-quality reports are **dated snapshots**. DOE Rule Book publication, Faculty-level parity with MASTER, roles, migration status and live gate values require fresh evidence; do not guess.

## Agent startup and continuity

Read root [`AGENTS.md`](../AGENTS.md), this file, exact current PR/source and only the task-specific references. Search `PROJECT_STATE.md`, `TASK_CHAIN.md`, `DECISIONS.md` or `updates/` for particular historical evidence before replaying operations. One brief handoff per substantive PR/major checkpoint is sufficient. Never rewrite original acceptance receipts.

**Documentation index:** [`docs/README.md`](../docs/README.md). **Audit/dispositions:** [`BETA_MARKDOWN_AUDIT_2026-11-01.md`](../docs/maintenance/BETA_MARKDOWN_AUDIT_2026-11-01.md).
