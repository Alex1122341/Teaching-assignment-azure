> **Historical/task-scoped record (2026-12-11):** Past approvals, reviews, holds, no-deploy instructions and acceptance conditions below belong to the recorded task, not standing release gates. Current release policy: [AGENTS.md](../AGENTS.md). Preserve factual evidence and applicable product/security constraints.

## Current: UX-03 Change History search fix PR — 2026-11-03

Read `updates/2026-11-03-ux03-change-history-search.md`. Year filter and six columns verified working; keyword search now finds names typed "Last, First" as displayed. One API file; separate freeze promotion.

## Current: current MASTER DOE reconciliation — 2026-10-30

Continue `updates/2026-10-30-live-master-doe-reconciliation.md`. All 111 applied operations independently verified; never replay either transaction. Numeric source roles match 195/195. Product and freeze governance independently reviewed. Finish final running checks and Draft/source-review resolution, then actual Dashboard acceptance before any merge/release. Draft rev2 has 107 review rows; no publication while that gate fails. Owner says retain Archer HICC / Pfau and Weller contract values unavailable. Keep the 105 empty trainee-count snapshots and one missing teaching-hours issue explicit; no invented zeros. Private reconciliation workbook has current and proposed totals, applied rows, roles and outstanding issues. Preserve approved leadership source metadata; no permission change.

## Previous: UX-07 AFC date edit PR (stacked on UX-01) — 2026-10-29

Read `updates/2026-10-29-ux07-afc-date-edit.md`. Product `3425cba`: office "Edit dates" (direct, history old->new), faculty "Change dates" on approved requests (new approval; old dates stay until approved; old request superseded), pending must be withdrawn. Migration 064 + gate `PAWS_AFC_EDIT_WRITE_ENABLED`; not applied/enabled. Merge UX-01 first.

## Current: UX-01 AFC Withdraw / Withdrawn wording PR — 2026-10-29

Read `updates/2026-10-29-ux01-afc-withdraw-wording.md`. Product `7dca82e` makes the admin AFC record removal say Withdraw / Withdrawn everywhere (list, filter, profile, messages, API errors); governance commit promotes the two-static/one-API freeze. No SQL/data/permission change. Awaiting review, merge and release.

## Current: Tim real roles accepted; finish existing-owner correction and PR148 release — 2026-10-28

Read `updates/2026-10-28-pr148-role-accepted-owner-picker.md`. Actual2grants/1audit confirmed by sameUUID twice; ExtraRolesEnabled=1, Faculty retained,505HICC+BovineVISC/date bounds verified. No duplicate operations, source/MASTER/profile changes or Firestorewrites. Existing Bovine owner actuallyTim(oldSeptember8source); oldGupta claim came from faultybase-rolepicker. Product2c87d5c corrects picker/currentownerretention,30relatedtests/independentreview pass. Separate one-static/one-API freeze, newofficialcandidatevisual check, exactmerge/mainGraphify/fullrelease and originalExcel remain. Live18787/Hosting/rules stillold.

## Current: PR148 real-role acceptance; retry persisted operation after GUID fix — 2026-10-28

Read `updates/2026-10-28-pr148-live-role-acceptance.md`. School061/062/063 installed, source/profile snapshots preserved. Two approved Tim grants committed once with one audit but oldcandidateAPI503 from uppercaseSQLGUIDs. ExtraRolesEnabled=0. NEVER submit a new operation: retry5d4e1c5a-b696-4cf2-8a1b-24a1548fc71e against corrected candidate. Product8df12ef38related tests green, including canonical own-name components; final governed freeze targetsit. Live18787/Hosting/rules unchanged; officialnewcandidate, realTim acceptance, exactmerge/mainrelease/Graphify and Excel remain.

## Current: PR148 MASTER compatibility accepted; final release gates — 2026-10-28

Continue `updates/2026-10-28-pr148-master-compatibility.md`. Product2974df3 passes all six SQL workflows; Account40694847142/job122838749541 has37 markers. Two fresh standards/spec reviews report no additional code findings. Separate freeze promotion, controlled full server, final root/emulator/artifact, Tim exact mapping/live roles and coordinated release remain. Every merge requires Graphify regenerated on exact merged main before tracing/signoff. No school061–063/grant/restart/merge/deploy.

## Current: Graphify-first script lookup; PR148 Task4 continues — 2026-10-27

Always consult the local Graphify index before investigating script relationships, then confirm current source. Start with `docs/architecture/script-dependency-graph.md`; the local outputs are `graphify-out/graph.json` and `graphify-out/SCRIPT_MAP.html`. Refresh on missing/stale data. Read `updates/2026-10-27-graphify-script-map.md` and preserve the ongoing Task4 UI/API/SQL changes; do not restart the accepted multi-role plan or mistake this documentation change for a deployment.

Task4 product0deedde and fixtures441f886/b809f6b are pushed. Server1004pass/0fail/7skip; frontend34/34; synthetic actual-app1280/390 acceptance passes, including stale-year clearing. Collect exact b809f6b Account SQL35 proof, then finish Tim's bounded configuration/recovery preview, independent product/freeze reviews and final exact-head/main acceptance/release. Existing34-marker327b4aa proof remains historical after Task4 SQL edits. No live061–063/grant/Auth creation/restart/gate/rules/merge/deploy. Read `updates/2026-10-27-teaching-roles-management-ui.md`.

Latest8547479: all six isolated SQL workflows SUCCESS, Account40628160864/job122617982193 passes35 markers; prior capture/empty-array failures resolved.76 frontend/auth/client checks pass after stale-scope assignment fix. Full root1270pass/46unpromoted runtime-governance fail/55skip; emulator and official artifact not run. Resume Task5 exact Tim configuration/recovery preview, then independent product/freeze review and final release gates; no repeat of accepted slices. Graphify raw/view outputs match8547479. No live mutation/release.

## Prior checkpoint: PR148 concurrent Faculty/HICC/VISC in progress — 2026-10-27

Newest step: collect hardened061–063 exact SQL proof. Reproduced approved-scope widening before fixing; scope/window signatures now constrain additional grants, not just invalidate previews. Own-self/workflow identity/queue/rechecks implemented, full server991/0/7 before latest small additions. SQL063 exact package/mixed scope/self-review/SWAP route/recovery source is ready; actual SQL pending. Then finish Task3 SWAP identity rechecks and Task4 routes/UI/guard/collaboration. See updates/2026-10-27-teaching-roles-workflow-integration.md. Do not reuse older27-marker green for changed migrations or claim Tim is configured/live.

Task2 isolated SQL/Owner command accepted at eba55eb: run40605457721/job122543708622 all27 markers including concurrency/recorded VISC/atomic recovery.81 focused current checks pass; local request-time identity composer exists but is unmounted. Continue plan Task3 versioned profile/identity + union workflow/per-package capabilities + exact SQL/SWAP authority, then Task4 UI/guard/collaboration, Task5 exact Tim mapping/review/freeze, Task6 acceptance/release. Collect newest full server log. Root32 unfinished runtime-freeze failures are unresolved release gates, anchor unchanged. No actual061/062, grant or Auth account created. Tim remains Faculty +505 HICC/CC+Bovine VISC only with dates; no Firestore ownership transfer. Owner permits a suitable Faculty login if truly needed, not fake business fixture grants. Prior060/IAM resolved; original Excel remains under acceptance. Read updates/2026-10-27-teaching-roles-sql-accepted.md; older service update contains exact production/candidate/ledger paths.

## Historical: PR148 Calendar default / service access corrected — 2026-10-27

Product cb4298c implements teaching-only Calendar initial/Reset defaults with explicit work/Rotation opt-ins;38 focused checks pass and independent product/governance review has no outstanding findings. Current anchor protects96static/130API inputs. Existing DPAPI credential authenticates; earlier ADC-only absence diagnosis was wrong. After explicit action-time owner approval, five-permission pawsSqlCollaboration was bound to the existing verifier principal with default-database-only condition. School-server named-app bounded group/info/audit reads now pass; announcement document absent. Fresh final-head CI/artifact, full real-role adapters, SQL060 and coordinated API/Hosting/rules release remain pending. No business writes/restart/merge/deployment. Continue updates/2026-10-27-calendar-default-and-service-access.md and RELEASE_CHECKLIST.md; preserve legacy storage until University hosting transition.

## Historical: Ledger26–27 / PR148 candidate verified — 2026-10-26

Product179fa70 reviewed; governancec17f351 independently reviewed; candidate7a7ebde all seven workflows pass (root1299/server934/emulator1335,0fail; skips separate). Official PR artifact12708131502 digest and downloaded app/API freezes verified. Original Excel26/27 updated27cells with native features/formulas/signatures preserved;39/46/16passed/29open/1NA. PR remains Draft/unmerged/unpublished: server ADC_UNAVAILABLE blocks actual HICC/info adapter and role acceptance. This is separate from the waived Windows SQL account. Live APIe7d3ffec/anchoref2d053/27gates unchanged, latest main42622acf integrated. Continue updates/2026-10-26-effective-access-candidate-verified.md and RELEASE_CHECKLIST.md; do not replay imports, weaken rules, or restart production before credential readiness.

## Historical: Ledger26–27 initial implementation checkpoint — 2026-10-26

Follow2026-10-26-effective-access plan sequentially. Task1 fresh baseline complete; Task2 accountAPI core12newtests pass, SQL060/disposable workflow prepared but not executed. Tasks3–7 group/info server boundaries, rules, runtime/client/UI, review/freeze/CI/release and original Excel remain. Owner-only real effective access, collaboration-only groups, last Owner, next-request revocation and reason/preview/readback/audit approved; user ended grilling. No production role/group writes or publication. Publishede7d3ffec/95assets/27gates unchanged. Read updates/2026-10-26-effective-access-started.md. User explicitly reconfirmed Beta/SQL; do not switch to Pages from the old Desktop note.

## Historical: Custom Reports23–25 published and original workbook updated — 2026-10-26

Implementation/review/CI/merge/University API/Hosting/real-role browser acceptance and workbook writeback complete. PR146/147; deployed maine7d3ffec, anchor ef2d053; Build40364636235; artifact12670375863; Hosting1793035279588000/version5e4d032f63f916d8;95/95 public files,119API inputs,27gates and recovery verified. Original Excel has39tasks/46checks/16passed/29open/1N/A; R01–R03 are pending human business acceptance, not technical blockers. Both accounts signed out. Latest user Desktop AGENTS selects Teaching-assignment/Pages/vista-teaching-lab for new development; local note matches. Historical Beta selection below is superseded for future work, not grounds for another deployment or architecture transfer. Read updates/2026-10-26-custom-reports-published.md.

## Historical: Custom Reports23–25 product implemented; review/release pending — 2026-10-26

Owner explicitly reaffirmed Teaching-assignment-azure/Beta/SQL; downloaded AGENTS note corrected at owner request. Branch feat/custom-reports-20261025, basec0970caf. Registry/adapters/API/runtime/client/lazy Reports tab implemented;160 Dashboard-related tests pass. Four selectable sources, per-source columns/conditions/sort, private snapshots, CSVcurrent/XLSXall. Slim10001-sentinel roster avoids ordinary200-row truncation. Synthetic browser downloads117/94/15 verified. Product independent review, separate freeze governance, full checks, coordinated API+Hosting release and original Excel23–25 remain pending. Report PR/merge/live status: the implementation described here is present in the HEAD main tree (see `server/src/reports/*`, `frontend/scripts/faculty-reports.js`, Reports tab); its merge PR, release and live acceptance still need separate verification — the earlier “no merge yet” statement is superseded for source presence. Follow plan docs/superpowers/plans/2026-10-25-custom-reports.md.

## Current: Custom reports23–25 target clarification — 2026-10-25

Owner requested all report families selectable. Branch feat/custom-reports-20261025 HEAD fc912804: registry/adapters committed; snapshot/export API and tests uncommitted, targeted25/25 pass. UI/runtime/release not completed. Latest user-supplied AGENTS points to Teaching-assignment/Pages/Firestore whereas existing explicitly selected Beta work uses Teaching-assignment-azure/SQL. Await pending target answer before dependent wiring or deployment. Preserve both directories and uncommitted work. See updates/2026-10-25-custom-reports-target-clarification.md.

## Current: PR145 published; custom reports23–25 await requirements — 2026-10-25

Rotation Calendar / independent Other working activities is complete and published. PR145/mainc0970caf, producta28f02dc, governancea280edd. Exact-main CI40258712593 SUCCESS; Hosting1792981645109000/d623422b9538772f;93/93 raw assets match officialartifact12623975651.119 API inputs,114 live API sources,27gates/recovery config unchanged. Local serial root1235/1288pass0fail53skip; mainCI root1236/server868/emulator1269 all0fail. Real published ADFA327/50 other ranges, exclusive current-weekRotation2; Faculty own2026–27 empty sample; both signed out. Original Excel updated27cells, human signoffs and39/43/16/26/1 totals preserved. Reports23–25 remain unimplemented; owner has been asked audience/privacy scope, first concrete reports and academic-year/history semantics. Resume only after answers from updates/2026-10-25-rotation-calendar-published.md. Do not rerun540 migration/413CCC replacement or republish local artifacts.

## Current: Rotation Calendar / Other work Dashboard — 2026-10-25

Published main62dfa3c is the base. Branch feat/rotation-calendar-workspace-20261025, independently reviewed product5826454: exclusive Rotation Year, scheduled CCC/Rotation projections, independent paginated Other working activities, display defaults08:30–16:30. Source evidence, DOE, API/SQL and27gates unchanged. Review fixes for Month overflow, canonical multiword search and overlapping time positioning verified. Separate93static/119API governance c0e404b awaits review; full CI/merge/Hosting/ledger and real-role smoke remain pending. Custom reports23–25 require owner clarification after this slice. Resume from updates/2026-10-25-rotation-calendar-workspace.md.

## Current: PR139–144 integrated release acceptance — 2026-10-25

PR139 delivered via140;140/143 already published. PR144 reviewed head5a2e292 passes full CI40221355164 and mergesc7ca3d9. Calendar141 + History142 product90b8c2f integrates all four histories; cancellation race fixed with three RED→GREEN regressions; focused80pass; independent product reviews clear. Separate92static/119API governance and final full candidate/main CI/Hosting-only publication remain pending. Current APIc2/trust50 and27gates unchanged. Follow updates/2026-10-25-pr139-144-integrated-release.md.

## Historical: Calendar search performance PR — 2026-10-24

Correction round after CHANGES REQUIRED on PR141. Product02388d6 fixes cached-cancelled-empty rows (onCancel:throw + AbortError-shaped result, never cached) and adds createInlineSessionBlockController for the module-absent case; governance26edea6 promotes the anchor with92 static (no add/remove) and unchanged115+3 API. Evidence: 13 cancellation tests (9 failed before), 5 degraded-mode tests, root1222/1170/0/52, both freezes and artifact freezes pass. Awaiting independent re-review; no merge or deployment.

## Historical: recovered backend; publishable ingress preparation — 2026-10-24

Resume product486ea03/governancebb424dd on PR140. Backend/API/SQL/TLS and27 gates accepted; old server output files preserved, owned PID/log paths persisted. Actual Faculty/admin read-only candidate acceptance passes, including Faculty other403. New origin needs reviewed frontend publication; earlier884 artifact is historical. Complete final exact-head CI/artifact/Hosting metadata and follow current publication authorization contract, then actual-origin smoke and recovery CheckOnly. No SQL work or healthy API restart. See updates/2026-10-24-saturday-runtime-recovery.md.

## Historical: PR140 supplemental name-search correction — 2026-10-24

Productfcc3623/governance8133ecd corrects aggregate searching by the displayed shared name label. Focused57/57, governance4/4 and actual1280/390 browser searches pass; independent supplemental review has no findings. Prior d441daf CI is historical after this correction. Finish fresh exact-candidate verification and PR evidence, then resume existing server recovery only when RDC returns. No API/SQL/permission change and no merge/deploy. See updates/2026-10-24-office-search-acceptance.md.

## Historical: PR140 integrated office candidate verified; release blocked — 2026-10-24

Branch feat/paws-workspace-release-ready-20261023, PR140 targets main8bb40c6. Final producta6c5092, separate governance4de4a3e;91static/115API+3inputs, main API/SQL unchanged. Whole-branch reviewer2Important fixed with regressions; targeted216 and corrected fixtures54 green. Full automatic run40102576801 atf42e01d SUCCESS (root1103/server854/emulator1136/supplemental62;0fail), merge checkout tree identical to HEAD; downloaded artifact12562494826 digest verified and artifact freezes pass. Local isolated server855/0/4skip; sequential build/all4freezes pass. Final documentation-only HEAD requires fresh CI before claims. Four-width synthetic screenshots and real own/admin/other403 read checks completed before later outage. Fresh Hosting87/87 matches main, raw rollback saved privately. API temporary DNS now NXDOMAIN and school RDC offline: release blocked, no merge/deploy. Native200percent zoom and complete populated lazy-tab visuals remain unverified. Preserve PR136/139 until accepted supersession; PR125 unrelated. Continue from updates/2026-10-24-office-workspace-release-candidate.md and docs/ui/office-workspace-release-20261024.md. Owner chooses recommended routine options; no approval loop.

## Current: integrated office workspace implementation — 2026-10-23

Branch feat/paws-workspace-release-ready-20261023 integrates current main8bb40c6 and UI139/138fdc1. Main role-period frontend/API/SQL repairs retained; final product and separate governance are pending. Active main anchor58daab3 is intentionally unchanged during product work, so UI drift is expected until reviewed promotion. Continue plan2026-10-23-office-workspace-release.md; owner selects recommended routine options, no approval loop. No live writes, merge or deployment.

## Current: Demo-guided Calendar workspace / stacked UI Phase 2 — 2026-10-23

Branch feat/paws-calendar-workspace-20261023 is stacked on open PR136 exact0baedfef; draft PR139 is published and attached. Product6447700, governance6381fc8: dated single-row weeks, removable content chips, adaptive64/224px Schedule navigation and width-aware Tasks; actual source helpers/handlers retained. Independent product/governance review complete;17 new tests and combined89static/115API build plus all4freezes pass. Final corrected Node22 full-root:1101total1048pass0fail53skip, exit0; test-only correction commit4a55faf. Synthetic seven-width before/after and light/dark/long/large/empty/loading/error browser evidence in docs/ui-evidence/phase2/. Local preview19041/after. Real-role/API negatives and native200%zoom remain unverified. Fresh main8bb40c6 includes merged PR137/138 role-period frontend/API/SQL repairs absent from this stack; preserve them and create a fresh integrated product/governance before retargeting to main. No merge/deploy authorization under latest UI directive. Next: guarded Faculty/Assignments shell adapters; reconcile main/PR136 and new governance before integration. See updates/2026-10-23-calendar-workspace-ui.md and docs/ui/paws-demo-alignment.md.

PR136 exact-head CI40004215338 succeeded at0baedfef; its earlier pending-final-CI statement below is historical. Do not treat that Phase1 result as Phase2 CI or reuse old live Hosting receipts.

## Current: office UI phase 1 / PR136 — 2026-10-23

Branch feat/paws-office-ui-20261023; product16027769, governance30f763d, PR136. Compact Schedule filters and searchable HICC/CC/VISC lists; actual synthetic screenshots and independent critique/fix completed. Targeted15/15 plus governance4/4 pass; final local1083tests:1030pass0fail53skip; sequential build/source/artifact freezes pass. CI40002951608 head46e6ed0 SUCCESS (root/server/emulator/container/allfreezes), final doc-only head requires fresh CI in PR136. Source inventory covers5routes, other populated views and native200%zoom remain unverified. See updates/2026-10-23-office-ui-phase1.md and docs/ui-design.md. Latest UI brief forbids automatic merge/deploy. Names PR135 remains published; do not roll back/redo live data. PR125 isolated.

## Current: person-name constitution published; UI inspection started — 2026-10-23

PR135 merged main9734d2d9ba6cd927dbec3585838689f235ed0e9f, product5a3117d4aec48b685e734651f4caa24d9050ba4f. Exact-main automatic Build39988089596 passed; Hostingd491d9394e8eb9d7/release1792773691703000 at16:41:31.703Z;87/87servedrawhashesmatch. School API live9734d2d/trust5a3117d,113sourcefilesverified,115APIinventory,27gatesunchanged. PublicHTTPS normalFacultylogin directory91HICC/CC+35VISC/publicfieldsonly/adminRoles403. RecoveryCheckOnlysiteReady/apiReadytrue;candidate18789stopped. Originaldata/audits/PDFs/signatures/DOE/Authunchanged;newPDFrenderer1.1.0. Names are complete. Next: requested Teaching Schedule/leadership UI density/search/consistency, local preview and desktop/narrow screenshots using existing code. See updates/2026-10-23-person-name-release-and-ui-start.md.


## Role & Appointment rowversion SQL root fix (candidate) — 2026-10-23

Previous Production release 49f34d0 remains live; the owner saw "Appointment version is unavailable" when editing Active Period. Read-only DB inspection proved existing SQL rowversion serialization was raw binary bytes, not hex; this is not a user mistake. New product 58daab3 corrects both SQL Dashboard queries and introduces additive stored-proc migration 058 (2 identical source conversion corrections), with no data/schema/permission/DOE changes. Keep the prior 035 migration unchanged, maintain strict optimistic concurrency and existing PR137 front-end guard. New SQL conversion TDD 3/3 passed. Separate immutable freeze governance/CI is pending; no SQL migration, merge or deployment is authorized by the latest user question. Review docs/role-appointment-rowversion-root-cause-20261023.md and agent.Ai/updates/2026-10-23-role-period-sql-rowversion-root-cause.md.
## Current: Role & Appointment version-format bug candidate - 2026-10-23

Branch fix/role-appointment-period-version-20261023 from main 9734d2d, product 4c23f7f. The exact UI error is Dashboard API HTTP 400 INVALID_ROLE_VERSION, not SQL concurrent-write HTTP 409. The browser and server now canonicalize only supported eight-byte SQL version forms (0x hex, bare hex and Buffer JSON); invalid tokens fail closed, 409 stale protection stays intact. Focused tests 11/11 and adjacent tests 113/113 passed. Freeze governance / exact PR CI require verification. No live DB/API/Firebase write or release. See docs/role-period-version-fix-20261023.md and agent.Ai/updates/2026-10-23-role-period-version-compat.md.
## Current: PAWS name constitution candidate — 2026-10-23

Branch feat/paws-person-name-constitution-20261023 starts from accepted main2664fee. Implements shared Last name, First name labels, structured/partial names, new output names and PAWS_CONSTITUTION.md; source identities, audits, immutable PDFs and DOE remain untouched. Product review corrections are in progress; no merge/deploy for this candidate. No local suites/install. Follow-on requested UI work targets Teaching Schedule and leadership lists after names acceptance.

## Current: PR132/133 complete — 2026-10-23

Both reviewed/merged/published/liveaccepted. Currentmain/API2664fee,anchor8570198,Hosting0bf901b15bb72eef;87served files match,27gates unchanged, real Faculty91/35read+403admin denial, real Chrome dialogs/refresh/keyboard passed. Recovery siteReadytrue;candidate-only18789 stopped. Actual latest PR CI success, no local tests/installations. See updates/2026-10-23-pr132-pr133-release-acceptance.md. Do not redo migrations/replacements or publish obsolete85file133artifact. Resume separate125 only against its own current ledger/School DB authority blocker and integrate current frontend layout deliberately.

## Historical: HICC–CC / VISC directory candidate (not merged/released) — 2026-10-22

Read updates/2026-10-22-hicc-visc-directory.md and docs/hicc-visc-directory-20261022.md. Branch feature/hicc-visc-directory-20261022 on main 924cc676: Course List replaced by HICC–CC List / VISC List, read-only /api/v1/dashboard/leadership-directory (no DOE, no migration). Governance anchor 5b135df -> de4d3ca (static 87 / API 114 / protected 117) pending review. Production release blocked on Owner access; no live operations.

## Current: PR #133 source organization and build simplification - 2026-10-22

The Owner extended the same PR to tidy the repository. From checkpoint `8249a33`, all 85 browser sources moved into `frontend/{pages,scripts,styles,assets}` without changing public URLs or runtime bytes. Root files reduced from 96 to 11. Static packaging is shared in `tools/build/static-bundle.js`; test source resolution and exact-commit Firebase API-origin lookup follow the new layout. Immutable runtime anchor `f78b10a` stays unchanged. Initial 46 targeted checks passed; corrected path-harness suite passed 57 with one Windows symlink-permission skip. Final exact-HEAD CI remains the completion authority. No merge, database mutation or live deployment. See `docs/architecture/repository-layout.md`.

## Current: Azure frontend dependency retirement PR #133 — 2026-10-22

Draft PR #133, branch \`chore/retire-azure-frontend-coupling-20261022\`, starts from Beta main \`ad605dbb\`. Product commit \`f78b10a\` replaces stale Azure names in two published browser assets and updates related tests; 54 targeted tests passed. A separate freeze governance commit promotes this exact product commit; final CI acceptance still must be confirmed. Full audit: \`docs/azure-frontend-retirement-audit-20261022.md\`. No merge, SQL write or Production deploy. Independent PR #125 is blocked by retired non-DB Azure Testing architecture and must be reviewed separately.

## Current: faculty name display PR #131 corrected product SHA — 2026-10-22

PR #131 (`feature/faculty-display-last-first-20261022`) corrects the previous headless and legacy test breakage: browser-only name presentation now gracefully falls back when DOM globals are absent, the historical CCC freeze test stays pinned to its old product receipt, input-display separators preserve spacing, and only UI assertions are updated to `Last, First`. Final candidate product SHA `ba915e99ca06677d58e129f6fb671bd40d21600e`, prior product candidate `5948db79e8bccb4170c15a79bbbc127cfe37e155` superseded. Exactly 18 of 85 static protected files differ from original anchor, zero API/SQL source differences; governance follows product with no protected runtime blob changes. Initial PR CI at previous candidate returned 941 PASS / 40 FAIL / 52 SKIP; current SHA CI unverified. PR remains DRAFT, no merge/deploy. See `agent.Ai/updates/2026-10-22-faculty-name-ci-regression-corrections.md`.

## Current: Last-name-first display presentation-only PR — 2026-10-22

Branch `feature/faculty-display-last-first-20261022` starts at Beta `main` `924cc6761a3b2dfba4f19c2df912436cbd965b43`. Candidate product SHA `5948db79e8bccb4170c15a79bbbc127cfe37e155` changes the on-screen presentation of faculty names to `Last, First` with a single shared formatter and minimal render-time overrides. Protects original names/IDs for matching, filtering, writes and SQL. Exactly 18 of 85 existing static protected files changed; zero API/SQL changes; separate Freeze Governance promotion points to the product SHA. Regression and complete GitHub CI are pending. **NOT MERGED, NOT DEPLOYED.** See `agent.Ai/updates/2026-10-22-faculty-name-last-first.md`. PR #125 remains separate.

## Current: CCC Schedule PR #130 product corrections and freeze promotion — 2026-10-21

PR130 remains Draft/unmerged, branch `feature/ccc-schedule-readonly-20261021`, base main `a46c3bd9075af146177b7a0b614a4955e829c2fd`. Product commit `5b135dfc91332a6fad29376d1d88d9acd33fd62a` corrects two real defects found in review: the API rejected any faculty name longer than 256 characters although the SQL contract allows 260 (one long name returned 503 for a whole academic year), and `ccc-schedule.js` aborted module setup when `firebase.auth()` threw before `initializeApp()`, leaving `window.PAWS_CCC_SCHEDULE` undefined and the new button inert. `057_ccc_schedule_read.sql` also requires `paws.Course`. Regression tests were added at both layers and negative-controlled. Freeze governance anchored to that product commit: static 83→85 (added exactly `ccc-schedule.css`, `ccc-schedule.js`; changed exactly `index.html`, `paws-data-client.js`, `timetable.js`; none removed), API 107→110 (three new CCC runtime files, none removed); `beta-freeze` reports `ok:true, protected:85` and `beta-api-freeze` reports `ok:true, runtimeFiles:110, drift:[]`. Server suite 810/806pass/4skip/0fail. Still blocked: GitHub Actions zero-step billing failures since 2026-10-21T02:45Z, no disposable SQL Server, no independent product/governance review, no production SQL credential, owner-side API cutover. No merge, no production SQL057, no API cutover, no Firebase deployment. See `agent.Ai/updates/2026-10-21-pr130-product-fixes-and-freeze-promotion.md`.

## Current: CCC Schedule PR #130 candidate verification — 2026-10-21

PR130 remains Draft/unmerged, branch `feature/ccc-schedule-readonly-20261021`. The last accepted starting main is `a46c3bd9075af146177b7a0b614a4955e829c2fd`. Product fix `0be27151369aff17c71419a9fc92a96d99b3e0cf` protects distinct CCC source end-date ranges in the UI and sets `Cache-Control: private, no-store` on every CCC Schedule API result; targeted tests were extended. These new code bytes have **not yet been independently executed/accepted**. Prior executor evidence at `c10c662da9e8d5f3ea6ab83a09b8ea4e822b97e4`: CCC focused22pass, server805pass/0fail/4skip, partial root229pass/2freeze-drift failures. Node22/npm ci remains stuck, emulator and SQL057 disposable testing unrun, GitHub Actions zero-step failures, independent product/security and freeze governance incomplete. No merge, production SQL057, API cutover or Firebase deployment. Next executor action: verify fresh HEAD, run dependency-free Node22 targeted tests and `node --check`, then collect full install/root/emulator/SQL evidence as available; do not claim earlier test totals cover new code. See `agent.Ai/updates/2026-10-21-ccc-schedule-cache-and-range-fix.md`.

## Current: Availability local acceptance complete; cloud CI handoff — 2026-10-21

Latest cloud follow-up reports Node22/full Git/PowerShell/Java/Docker restored and root964/0fail/52skip; one server recovery test fails before hash validation. Local unchanged test reproduces exact error with TEMP inside repository and passes with normal external TEMP. Cloud path itself must still be verified. Keep recovery restrictions intact; next cloud prompt verifies external temp then targeted/server tests. SQL image/emulator/GitHub403 and40-character SHA receipt remain unresolved. See updates/2026-10-21-availability-cloud-recovery-temp-diagnosis.md. No source, HEAD or deployment changes.

Cloud return: unsupported Node24, missing historical Git objects/PowerShell/disposable SQL and HTTP403 emulator/GitHub access prevent valid acceptance. Owner-pasted SHA was39 characters; local checked target is32f3dd0fc06ba07aaa875f2e65838d7cf14b1931. Preserve local passing results, require prerequisite-first cloud verification, and keep this target stable. New cloud-result records are local/uncommitted; no source changes or network CI polling. See updates/2026-10-21-availability-cloud-environment-blocked.md.

PR124 remains unmerged on feature/faculty-availability-single-20261020. Product370c30a21d99ae7227f97f1e0cb781864c674768 preserves latest main33c4e9f History restoration and original23e35c8 Availability bytes; independent product READY85 affected tests. Governancead2493629420fe66e107f95a75c222e3457f60f4 READY,193 protected paths,247 current/historical hashes and7 mutation checks preserved. SQL056 applied once with106 business-table fingerprints/counts, original schema/permissions/memberships and27 gates unchanged. Actual Node SQL contract, pagination, canonical teaching241, work143, AFC37 and role5 samples passed; these are not authenticated API acceptance. Current live API33c4e9f/a3317b1 and SQL healthy; old2731631/a0c candidate is loopback18793 only and MUST NOT be cut over over newer History. GitHub Actions09e5 jobs never started due payment/spending-limit restriction; owner says temporarily cannot resolve, complete local checks. All local checks complete: root1016/964pass/52skip, server802/798pass/4skip, emulator1016/997pass/19skip, all0fail. Build/static/API artifact freezes and191-file local ZIP verification pass; local bundle is not a CI artifact. Original progress Excel updated only12 scoped evidence/date cells plus2 row heights; other statuses and human signoffs preserved. Real Admin/Faculty API/browser acceptance outstanding; browser connection currently times out. See docs/faculty-availability-archive-reconciliation-20261020.md and plan-scoped progress. Do not replay056, earlier540 migration, MASTER source imports, CCC replacement or DOE publication/recalculation. Blocked report: docs/faculty-availability-acceptance-release-report-20261021.md. Next: restore Actions, obtain fresh exact-head CI/artifact, complete real authenticated acceptance, then exact-main coordinated release; preserve every remaining gate. Owner now requests CI checks in a separate cloud conversation: provide an exact-HEAD prompt at each CI gate; do not create that conversation, poll or rerun CI here. See updates/2026-10-21-availability-local-acceptance-ci-handoff.md.

## Current: owner superseded reset, restoring original grouped Dashboard History — 2026-10-20

Dashboard display now reads preserved historical SQL AuditEvent/DOE sources from 2026-10-05 UTC, groups by real submission, shows all academic years by default and keeps field/role allowlists. Owner expressly supersedes only 2026-10-20 display-reset floor; no SQL audit, migration, DOE, AFC, role, My History or Calendar Changes mutation is authorized. Candidate product `a3317b1d30b1caa66c81ee5f4be2932f941b565b` on `feat/dashboard-history-archive-restoration-20261020`; freeze promotion, CI, PR and full real-data release still pending. See `docs/dashboard-history-archive-restoration-20261020.md`.

## Current: Owner-approved Dashboard History one-time presentation reset — 2026-10-20

Fixed Dashboard-only SQL read baseline at `2026-10-20T21:13:42.660Z`; keep all underlying AuditEvent/DOE audits and other History scopes. Branch `feat/dashboard-history-reset-baseline-20261020` product `573dbe468eb23b177d92317f9a6e3ec04d2c94ec` from main `15dd7390d613bd3bd2163f411b81bc4ffdf22fd1`; code/tests are candidate-only until freeze governance, full CI, PR acceptance and separate real-data University API/Hosting release. No SQL deletion, replay, migration, DOE publish, recalculation, or changes to 27 gates. See `docs/dashboard-history-reset-baseline-20261020.md`.

## Current: Azure SWA static-hosting code retirement candidate — 2026-10-19

Owner requested unused Azure Static Web Apps release code removal. See `agent.Ai/updates/2026-10-19-retire-azure-swa-static.md`. Branch `chore/remove-retired-azure-swa-static-20261019` (base main `9fcabc0`); removed static-only Azure workflows, PS deployer, SWA config and associated tests, retained Firebase Hosting + exact artifact freeze and University API/SQL/ACA runtime. **Candidate only:** PR, CI, merge and deployment status must be verified; no live mutations performed. Do not delete `swa-api/` or `server/src/runtime/swa-*` due to active API dependencies.

## Current: MASTER source applied; PR120 empty-search SQL acceptance - 2026-10-19

Read updates/2026-10-19-master-source-applied-empty-search.md. Do not replay completed413CCC/139appointments/110trainees or540migration. Private recovery school/local verified. PR119 main501e9edCI/artifact passed; fresh valid Draft exists with18 held mismatches, Active unchanged. Complete SQL055 PR120 full/isolated acceptance and exact-main checks, apply only the narrow read serialization patch with preserved business fingerprints, then retry real self empty search and browser empty CSV. Finish original Excel/current private Draft report. Original human signoffs remain pending. No API/static/freeze change or healthy runtime restart needed.

## Current: MASTER6bc6a64 released; trusted Draft CLI follow-up - 2026-10-19

Read updates/2026-10-19-master-released-draft-cli.md. PR118/main6bc6a64 is LIVE: SQL052-054,101 attested API files,Hosting81 protected matches, all27 gates unchanged,98 existing table fingerprints/counts unchanged. Exact-mainCI39261350102/SQL39261350093 green;186 candidate/main files raw-identical. Task8 source application still pending. Actual fresh Draft transaction rolled back because SQL clone returns flat metadata while MASTER expects a bundle; new CLI-only adapter and2regressions23/23green, focused independent review/CI pending on fix/master-draft-hydration-20261019. No static/API runtime or freeze changes in this follow-up. Original source unchanged; latest private comparison243matched/13held among256, one new appointment aggregate safe. Keep failed private Draft output, fresh retry path. Exact413CCC preview confirmation remains mandatory; no540replay or Active publication/recalculation. Original Excel needs release/source refresh. Recovery configs repinned/CheckOnly; task not installed.
## Current: MASTER product fixes verified; separate freeze review pending - 2026-10-19

Read updates/2026-10-19-master-review-fixes.md, docs/master-assignment-refresh-acceptance-20261018.md and the plan-scoped ledger. Tasks1-7 implemented; one fresh reviewer found5 Important, all reproduced and fixed in one pass at b5d3376. Fullserver772/768pass4skip0fail; affected68 and runtimecontracts65 pass. SQL39258233965 all four modes green with actual aggregate/history/transactions/races/rollback markers. New credit holds incomplete/changed applied DOE. Governance candidate promotes894090c->b5d3376, static81/API103runtime106protected, no path removal; needs separate governance review and fresh full root/CI/artifacts. Draft PR118; no live schema/data/gate/policy/merge/release. Original Excel updated56 scoped cells preserving native parts/signoffs; final phase refresh remains. Exact fresh413 CCC preview confirmation required; no540replay.

## Current: MASTER Tasks1-5 accepted; Task6 trainee API candidate - 2026-10-18

Read updates/2026-10-18-master-trainees-candidate.md and plan-scoped ledger. Draft PR118, sequential implementation. Task5 at b4ad21c passed complete CCC SQL CI39187518020, actual v2/legacy races and rollback markers. Complete source remains413=402+11. Task6 API/repository/HTTP CSV56 focused tests pass; SQL054 candidate, not executed yet. Source333 assignments includes4 inactive; active110rows/329 assignments. No live schema/data/policy/gate/deploy changes. Tasks6-8 remain; exact destructive CCC preview confirmation required later. Original progress Excel implementation update outstanding.

## Current: MASTER Tasks1-4 accepted; Task5 complete-CCC candidate active - 2026-10-18

Read updates/2026-10-18-master-ccc-candidate.md and the plan-scoped ignored ledger. Draft PR118; native sequential implementation. Task3 engine SQL accepted d3d92fd (CI39186051541), Task4 slot/public/personal/timing/legacy-receipt/rollback accepted8cafbd0 (CI39186919075; all actual markers checked). Task5 candidate42 focused pass, trusted adapter preserves413=402+11; source adapter manifest FEB1009B4353AD42648617A9738A548EE8BC9D663B0AC92AE82560A9753737C6. Changed SQL053 and replacement paths need fresh SQL CI, compatibility/races, and recovery export verification. No live schema/staging/data/policy/gate/deploy changes. Preserve DOEmismatches, CCCcommitfalse, original540 AFC migration; Tasks5-8 remain. Exact destructive source manifest confirmation still required later. Original progress Excel not yet updated for this implementation phase.

## Current: MASTER Task2 accepted, Task3 engine candidate active - 2026-10-18

Read updates/2026-10-18-master-engine-guard-candidate.md and the plan-scoped ledger. Draft PR118 on feat/master-assignment-refresh-20261018; Task1 a807add/parser21pass. Task2 SQL accepted at024fb90:39185897459 has actual transaction, four observed races and MASTER_EMPTY_ROLLBACK_OK markers. Task3 candidate focused63pass; source/engine guard, fresh exception-preserving Draft, private Plan comparison implemented; changed SQL needs new CI. Prior251 source comparison has242 executable agreement+1 departed identity excluded+2mismatch+6missing. No live writes/policy/gate/release. Preserve DOE differences, CCCcommitfalse, no540replay; Tasks4-8 remain. Continue native sequential execution without another design prompt.

## Current: MASTER Task1 parser implemented; Task2 active — 2026-10-18

Read updates/2026-10-18-master-parser-task1-implemented.md and the plan-scoped ignored ledger. Owner approved exact plan/native execution. Task1 a807add/focused21pass; accepted private Plan v3 has70appointments/50rotation roles/413CCC slots/11Locum/22annualCCC allocations/113trainees. Task2 uncommitted service/repository and9pass1SQLskip; SQL/CLI/DTO guard not implemented. Root982/923pass7freeze-fail52skip (promotion stillTask8); server713/706pass4timeouts3skip, affected41tests pass bounded rerun. No live writes/release; preserve DOE holds, CCCcommitfalse, no540replay. Continue sequentially without another plan permission prompt.

## Current: MASTER design approved; implementation plan review pending — 2026-10-18

Read updates/2026-10-18-master-refresh-implementation-plan.md. Owner approved design; concrete8-task plan saved at docs/superpowers/plans/2026-10-18-master-assignment-refresh-implementation.md, self-reviewed against spec/current interfaces. Preserve native sequential implementation plus final independent review. Await concrete plan confirmation per writing-plans, then executing-plans/Task1 synthetic TDD. CCC annual22 allocations distinct from413slots; fresh policy clone must includeExceptions=true/reuseWorkingDraft=false. No code/schema/data/policy/gate/deploy/test operation this planning turn. Existing private discrepancies and source evidence unchanged; no540replay or DOE overwrite.

## Current: MASTER source reconciliation; design review pending — 2026-10-18

Read updates/2026-10-18-master-source-reconciliation.md and docs/superpowers/specs/2026-10-18-master-assignment-refresh-design.md. New feature branch from d9a200a; source34sheets/hash cb85141c. Private owner workbook saved under Desktop/PAWS进度管理/outputs/master-20261018. CCC413slots=402resolved+11Locum versus161current; not committed. Exact engine251comparisons:243match/2differences/6sourceDOEabsent. Preserve mismatching DOE; no broad recalculation, no540replay, CCCcommitfalse. HICC/VISC periods, new/removed appointments and Trainee tab need implementation after design review. Live d9a200a/894healthy; no SQL business writes, source import, merge or deployment. Original ledger39tasks43checks remains unchanged. Private source data stays outside Git and synthetic lab.

## Current: SWAP DOE columns released; Excel current — 2026-10-18

Read updates/2026-10-18-swap-doe-columns-released.md. PR117/main d9a200ade6ff7c664fbab4ef7c022277853c3014 and accepted anchor894090c5204f8df97671b0dc4588f661534bad32 are LIVE after exact-mainCI39137313144.176 candidate/main rawfiles identical;school93filesattested/2API changes;Hosting79/79,SQLhealthy,27gates unchanged;32protectedtable fingerprints/counts unchanged. NoSQLmigration;SQL050/051 remains. Outgoing Current/Course/Projected DOE;candidate Availability,raw Contract,Current,pre-SWAP Remaining,Projected separate. Independent reviewsReady,root971/919pass52skip andserver704/701pass3skip0fail;CIroot919/API700/emulator952/final65 all0fail. Excel29checks15pass13open1N/A,S04technicalpass,S01/S02manual/fullSWAP retained. Recovery school+desktop repinned/CheckOnlyhealthy,taskNOTinstalled. Never replay540 or enableCCCcommit without approvedsource/exactpreview. This post-merge continuitycloseout is local pending future docsintegration.
## Current: SWAP DOE column update reviewed; final acceptance/release pending — 2026-10-18

Read updates/2026-10-18-swap-doe-columns-candidate.md. Branch feat/swap-doe-columns-20261018 from main55813f8;product894090c and governance1dfd7f9. Outgoing Current/Course/Projected DOE;candidate Availability,raw Contract,current Remaining and server Projected separate columns. Independent product Ready,19UI/17API checks;executor fullserver704total701pass3skip0fail. Static79/API95/98protected unchanged;root/governance review/PR/CI/artifact/releasepending. Live55813f8/d7e4887/SQL050-051 remains healthy. No new SQL migration needed;preserve27gates,CCCcommitfalse and completed540migration. Previous History release/Excel28checks14pass13open1NA complete.
## Current: History/PDF/template released; Excel current — 2026-10-18

Read updates/2026-10-18-history-record-originals-released.md. PR116/main55813f81b8fe2d7a1f6fd95178e79a993e3953c5 and accepted anchor d7e4887 are LIVE: SQL050/051,93 attested API files,Hosting79/79. Exact-main CI39134175843/39134175883 success;176 files raw-identical to candidate.31 protected tables/counts unchanged,all27 gates identical,CCC commitfalse. History compact six columns/academic-year full-authorized keywords/exports; CCC genuine header-only template; optional record-linked PDF and faculty-own archive/download. Original Excel28 checks14pass13open1N/A;H02/F03/C08 technical passed;H01/F02/C07/O01 still manual. Recovery school+desktop config repinned;CheckOnly healthy,task NOT installed. Never replay540 or blindly reapply050/051. Local post-merge continuity changes are uncommitted pending future docs integration.
## Current: AFC/CCC released; original Excel updated; human acceptance pending — 2026-10-17

Read updates/2026-10-17-afc-ccc-released-excel-acceptance.md. PR115/main27d339b and exact-main CI39065616080 passed. SQL048/049, API27d339b/9eb2daf and Hosting are LIVE;79/79 public raw bytes match,91 school source files attested,28 protected tables/counts unchanged. New gates: AFC form=true, CCC stage=true, CCC commit=false; old24 unchanged. Fresh SQL540activities/540recovery/161CCC,0forms/stages/CCC receipts. Original Excel25checks=11pass/13open/1N/A; tasks12/14 updated. Open PR0; accepted-but-unreleased0. Real source/actual PDF/native picker/new live tab interaction, existing13checks and restart installation/reboot remain. Never replay540 or blindly apply048/049. Recovery config repinned/CheckOnly healthy, task NOT installed.

## Current: Task12/14 product accepted with review corrections; governance/release pending — 2026-10-17

Read updates/2026-10-17-afc-ccc-product-and-governance.md. Product9eb2daf on feat/afc-form-ccc-replacement-20261017 implements AFC original uploads and whole-year CCC replacement; fullserver684pass/3skip, parser33, SQL39064333728 incl six observed races/rollback passed. Independent review Important fixed RED→GREEN, Minor existing target faculty GUID label deferred. Separate freeze promotion to9eb2daf/fullCI/PR/release/Excel pending. Live6b5e744/331a636/SQL047 unchanged; never replay540. CCC commit stays closed until approved complete source and exact preview. Existing approved runtime identity allowed.

## Current: PR114 merged; login live; human task installation remains — 2026-10-17

Read updates/2026-10-17-startup-recovery-pr114-merged.md. Ops PR114/main3632b89 and exact-main CI39043651675 passed.160 runtime artifact files identical to live6b5e744/331a636; no redundant app redeploy. Login/SQL047/API/Hosting restored and verified. Recovery scripts on school server P:\PAWS\Runtime\Recovery validated in CheckOnly/export-only, NOT installed. Human local credential registration, reboot acceptance and fixed hostname remain. Original Excel09–11 live/pending manual acceptance;9pass8open1N/A;12–14 preserved. Never replay540 migration.

## Current: login restored; restart recovery prepared — 2026-10-17

Read updates/2026-10-17-login-restored-startup-recovery.md. PR113/main6b5e744 and anchor331a636 are LIVE: SQL047/API/Hosting released after exact-main CI39041652862;77/77 public bytes match; Chrome login/timetable restored. No540 replay. Startup scripts independently reviewed and real-server CheckOnly/TaskScheduler XML validated; copied P:\PAWS\Runtime\Recovery, NOT installed. Full-root tests/ops PR pending. Human local credential registration and reboot acceptance remain; no fixed hostname, so Quick Tunnel origin changes still require reviewed frontend update. Original Excel09–11 now live/pending manual acceptance;9pass8open1N/A;12–14 retained.

## Current: login outage ingress recovery — 2026-10-17

Read updates/2026-10-17-login-outage-recovery.md. SaturdayrebootstoppedAPI/tunnel; oldquickhostnameNXDOMAIN. Deviceonline, accepted9287APIrestoredSQL200; newverifiedcharge-concerning-hypothesis-represents.trycloudflare.com ingress. Product331a636/configonlyandseparategovernanceReady; candidate/mainCI+coordinated047/API/Hostingpending. No540replay. Ownerrequeststartup/healthscripts,noNamedTunnelavailable; prepareafterloginrelease.

## Current: history CI contract correction — 2026-10-17

PR112 product0798408/governance95ad477 reviewed Ready. Both95ad SQL suites passed. Build39035901918 found10stale pre-history test expectations; eight test files corrected without runtime changes,119/119local and60/60independent pass. Fullroot/retry pending. Read updates/2026-10-17-history-ci-contract-corrections.md. School device offline, SQL047/API/Hosting deferred;540migration never replay. OriginalExcel09–11验收中/待发布.

## Current: history09–11 candidate reviewed; final release preparation — 2026-10-17

Product0798408 on PR112 Ready after legacy AFC, Rule Book evidence, work-time/recovery and faculty-filter corrections. Fullserver651pass/3skip/0fail; syntheticChrome workflows passed. Next: separate freeze review → final candidate CI/artifact checks → authorized merge/exact-main CI → accepted package and original Excel. University remote device offline: live SQL047/API/Hosting and authenticated acceptance deferred. Hosting follows matching API/schema. Completed540 migration and manual C01/C05 are unchanged. See updates/2026-10-17-faculty-history-candidate-and-release-blocker.md.

## Historical: migration automatic stage complete;09–11 active — 2026-10-16

Read updates/2026-10-16-calendar-work-migration-complete-history-next.md. PR111main9394/SQL046live;540migrated/exactAFC0/receipt1/recovery540,privatefile+28fingerprintsverified. Sevenfilters/personalrange/SWAPNeedsReview/sourcefields/weekendsactualAPIpassed. Excel9passed8open1N/A;C01/C05manualUIpending, no falsefullfourthyear/CCCclaims. Ownerexplicitlyrequests09MyChangeHistoryexport→10facultypublicChanges→11filtersCSV/XLSX, plusDashboardLookup/AFC/DOERuleBookhistory; noquestions, skiphuman-onlystepsandcontinue. Worktree .worktrees/faculty-change-history-20261016, base9394. Design/plan/TDD/independentreview, separatePR andgovernance. Preserveprivacy/coverage/authority;Task10publictimetablechangesforALLauthenticatedfaculty,MyHistoryprivateaffectedself,Dashboardselfprivate/globalpublicrules. Do not recommit sourcebatch or generateanotherkey.

## Historical: PR110 live; PR111 commit preflight correction — 2026-10-16

PR1109287/3d fullyreleasedHosting+SQL045+API,75/75publicandSQLhealthpassed. Exactv2preview540/256/4/12,C62manifest verifiedIDs/versions/dates=old541minusRemote245. NormalAPIcommit timedout90sec; DURABLE CHECK staged/Calendar0/receipt0/all540AFCintact, privateportclosed/tokenremoved. Keep originalprivateidempotencykey+beforefingerprints; neverblindlyreplayorcreateanotherkey. ReadonlyserializableprobeisolatedidentityIFEXISTS>60sec vs materialized47names15.7sec/identicalevidence; exactAFC139ms. PR111draft/fb8b761 testfirst onfix/calendar-commit-preflight-20261016, implementation046notyetwritten. Excelnow7pass10open1N/A,C02passed. Continue updates/2026-10-16-calendar-commit-timeout-performance-diagnosis.md. CurrentSQLCI38990381610awaitingmeaningfulRED.

## PR110 merged; release preparation — 2026-10-16

Main9287d91 and exact-main CI38986507704 passed. SQL045 acceptance38981843686 passed; independent product/governance Ready. Downloaded candidate/main153raw files match; freezes75static/76API79protected pass. Runtime9287 prepared74attested; live stillb2ecc/0be, SQLhealthy,newgatesclosed. Hosting9287 released from exact-main package and75/75 public bytes verified. SQL045 apply, APIcutover and540 migration NOT done; originalExcel updated andnative/manual preservationverified (6pass11open1N/A). Operational release review ongoing; follow updates/2026-10-16-away-pr110-merged-release-preparation.md. Do not execute superseded541manifest.

## Latest owner revision: RemoteWork and abnormal rows are Away — 2026-10-16

PR108/109releasedaccepted(e74Hosting/b2eccAPI). Source541oldpreview superseded: ownerconditionallyapprovedmigrationexcludingRemoteWork and putting12abnormalAway; boundeddesignapprovedAway+NeedsReview, no fabricateddates/identity, no source-rowguess/no duplicates. Expected540work,256validretained,4excluded,12Awayneedsreview; verifyfresh, neverdeleteold541. Newbranchfeat/calendar-away-classification-20261016, parserRED2thenpartialimpl, SQL045notyetwritten. OriginalExcelupdatedafterlockclosed,6pass11open1N/Aandmanual/nativepreservationverified. ActualCalendar/receipt0. Temporarypreviewoff/authtokenremoved, liveAPIb2eccanchored0be7e75healthyallgatesunchanged. Continue TDD→SQLrevision/previewv2+legacycommitreject→sevenworkfilter/AwayUI→independentproduct/governance→CI/artifacts/release→freshapprovedsubsetpreview→atomiccommit/export/fullacceptance. Exactsourceandremote/localevidenceinupdates/2026-10-16-away-classification-owner-revision.md.

## Tasks12–14 active: all work categories; filters live — 2026-10-16

Eight source categories identified,541active imported AFC work candidates (inventory only). PR108 filters live e74bdba;75/75public and actualChrome clear/all/count/Reset passed after candidate/main CI. One812row source batch staged, then preview15s native driver timeout; no businessmigration. Dedicated90s pool product0be7e75 independently Ready and root872/923+51skip/server614/617+3skip,0fail; separate governanceReady. Continue API correction exactcandidate/mainCI→attestedAPIrelease withgatesclosed→refreshsamebatchpreview→private recovery/exactmanifest confirmation→atomiccommit, not historical541deletion. OPA/travel/vacation/RSL/leave/manual/excludedquarantine preserved. FullCourseCalendar/CCC replacement and rotation-subtype unknowns remain separate. Resume updates/2026-10-16-work-filter-release-and-import-timeout.md; sameExcelupdatepending.

## Fresh release/workbook reconciliation — 2026-10-16

Release recheck complete; accepted code already liveab8b587, public75/75 matches, API9ebhealthy, fresh root863pass/49skip/0fail. Same Excel reconciled:18checks/6pass/11open/1N/A. Continue unresolved full live SWAP/Tasks/Calendar checks, source preview/recovery/atomic migration, human export signoff and DOE D01/D02; do not repeat deployed code publication or perform unapproved source deletion. Details: updates/2026-10-16-beta-release-recheck-workbook.md.

## Requested PR acceptance and Beta release complete — 2026-10-16

PR103/106 DOE UI is accepted and live; same Excel updated (25tasks,18checks:5pass,12open,1N/A;Task22partial,D01/D02pending). PR55 refreshed and merged asd75d8eb with CI405/406 passed and no runtime change. PR73 AFC safeguards improved, independently reviewed, merged asab8b587 and Hosting-only released after CI409/main410, package/freezes and75/75public-byte checks. Actual authenticated AFC page loaded810records/809active-filterrows with no console errors; no live business write. Final runtime anchor d049fe0 retains75static/76APIruntime79protectedinputs, APIbytes unchanged. See updates/2026-10-16-pr103-73-55-release-complete.md and docs/beta-pr103-73-55-closeout-20261016.md. Wider DOE source reconciliation and remaining workbook checks stay open. No SQL/API/rules/policy/permission/gate mutation. Final docs-only feature PR preserves this evidence; no repeat deployment required.

## PR73 wiring test follows accepted module split — 2026-10-16

CI408 on2c39af8 found one obsolete static-wiring assertion (912 total,862pass,49skip,1fail); it still required the create call in the main controller. Updated the test to verify actual controller API injection, helper create call, both Firestore denials and present/ordered script references. Both test-only reviews Ready;64/64 focused flow/controller/wiring and12/12 final B1 checks passed. Runtime product/anchor d049fe0 unchanged. Fresh candidate CI/artifact and exact-main CI remain required before release. See updates/2026-10-16-pr73-module-wiring-test-followup.md. No failed candidate was merged or released.

## PR73 corrected candidate; full verification running — 2026-10-16

Previous candidate CI407 and local root each found one controller-size failure (60,938 LF bytes; limit below 60,000). No merge/release. Corrective product `d049fe0` moves manual AFC confirmation into the existing AFC records module; controller 58,397 bytes. Refreshed server capability now survives final button updates. Both corrective product reviews Ready; 52/52 focused checks pass. Separate three-file static promotion RED→GREEN (1/1), same 75 static / 76 API runtime / 79 protected API inputs, API bytes unchanged. Final full-root/build and corrected governance review pending. See updates/2026-10-16-pr73-controller-bound-correction.md. PR55 is merged with main CI406 passed; Hosting remains accepted DOE release21c2db7; Excel D03pass, Task22partial.

## PR55 complete; PR73 bounded AFC candidate — 2026-10-16

PR55 updated, independently reviewed and merged asd75d8eb;candidate405/main406CIallpass,153runtimefiles unchanged from accepted21c. PR73 retains useful AFC confirmation/uncertain-write/date/signature safeguards only;obsoleteDOEcode replaced bycurrentmain. Product9898266 (5d3a7e8 plusPR55integration),focused25/25andbothproductreviewsReady. Separate75static/76APIruntime79inputfreeze proposalhasexact2staticdelta,APIunchanged;promotionRED→GREEN1/1;fullrootandfinalgovernancereviewpending. Resumeupdates/2026-10-16-pr73-afc-candidate-and-pr55-closeout.md. NoAPI/SQL/rules/policy/gatemutation. PriorDOEUI/Excelacceptanceintact.

## DOE UI live accepted; PR73/55 triage active — 2026-10-16

PR103/106 completed release and actual Chrome acceptance on main21c2db7. Exact-main CI404: root851/899,server609/613,emulator883/899,governance61/61,zero failures. Downloaded153file artifact verified and Hosting-only published;75public files match. Three-column31row summary fits;Active read-only;Worksheet bottom;Working Activities preserved. Same Excel updated:18checks,5pass,12open,1N/A;Task22partial,D01/D02pending. See updates/2026-10-16-1505-pr103-106-live-acceptance-and-pr-triage.md. PR55 current-main integration/docs-test refresh under verification; PR73 independent unique-value audit underway. No SQL/API/rules/policy/gate mutation.

## Owner directs acceptance then release with existing Beta identity — 2026-10-15

Latest explicit instructions: all current development proceeds without requiring a new dedicated University runtime account; publish once acceptance passes, and focus acceptance now. This supersedes the dedicated-account prerequisite for this controlled Beta milestone in earlier decisions/release notes. Use the existing authorized environment; do not claim least privilege was verified or change account credentials/authority. Future production identity hardening remains debt. Exact integrated-main CI/artifact, coherent API/Hosting cutover, live acceptance, independent domain gates and rollback remain required. The owner has already authorized merge/publication of accepted scope; no repeat permission question is needed. Fresh source-bound Calendar/AFC import and permanent counterpart deletion remain a separate operation requiring exact preview/recovery acceptance. PR103 stays separate. Do not advance Task04 during this acceptance/release phase.

## Current 25-task checklist — 2026-10-15

Owner-facing local tracker: C:/Users/xinyu.zhu1/Desktop/PAWS进度管理/outputs/paws-20261015/PAWS任务进度.xlsx. It contains all25 tasks and15 outstanding acceptance items, with separate candidate/release/migration status. Update this existing workbook when progress changes, preserving manual reviewer/date/result entries. This is a manually maintained local file, not an automatic GitHub/live-state feed.

This is the current evidence-based status, superseding the initial2026-10-14 assessment where noted. Candidate acceptance is not a live release. Fresh PR/CI/artifact/SQL-health observations are recorded in updates/2026-10-15-task03-technical-candidate-accepted.md. Task03 technical candidate acceptance advanced; no merge or release occurred.

| Task | Scope | Current progress | Remaining work |
|---|---|---|---|
| 01 | Teaching Assignment SWAP | ADFA enhancement remains accepted candidate PR99. Independent full-directive audit S01 NOT PASSED: source exists but complete faculty/multi-office/search/concurrency/history evidence is missing | Fill specific gaps in docs/task01-acceptance-gaps-20261015.md; do not count ADFA extension as full Task01 acceptance; release remains separate |
| 02 | Scheduling conflicts and Tasks | Development candidate accepted in draft PR100; independent product/governance review, SQL races, CI and artifact verification complete | Live prerequisites, authorized merge/release and live acceptance |
| 03 | Selected course/session export | Technical candidate accepted in draft PR104 (stacked on100); product bb6b866, separate reviewed governance e76878c;29/29 focused incl9Chrome, exact-candidate CI38838908757 and downloaded artifact12020660903 verified | Actual user/live acceptance and coordinated release after accepted stack integration; no Task04 continuation |
| 04 | VISC Calendar filters | Initial audit complete; no dedicated implementation yet | Confirm authoritative subject/session mappings, then filter UI/API; initial coverage incomplete |
| 05 | HICC/VISC directory button | Existing responsibility/assignee foundations audited | Sanitized searchable directory and button; verify authoritative assignment coverage |
| 06 | Active Roles & Appointments Calendar tab | Existing appointment-period foundations audited | Public-field projection, read-only tab/filter and temporal/privacy acceptance |
| 07 | VISC faculty lookup | Existing lookup and authority foundations audited | Verified VISC associations and multiselect; no inferred specialty mappings |
| 08 | Faculty lookup table/export | New requested flow not implemented | Selected/all copy, CSV/XLSX, sorting and authorized public-field export; depends07 |
| 09 | My Change History export | Legacy shell/audit foundations exist | SQL affected-faculty history projection and export, coverage notice and privacy tests |
| 10 | Faculty-visible timetable Changes | New requested tab not implemented | Durable sanitized SQL history, Changes tab and authorized scope |
| 11 | Change-history filters/downloads | Legacy filtering foundations exist | Shared SQL filters and CSV/XLSX; depends09/10 and confirmed VISC mapping |
| 12 | AFC form upload | Existing generated-artifact foundation only | Separate authenticated upload/preview/download lifecycle and permission acceptance |
| 13 | Working activities out of AFC | Exact-match atomic Calendar/AFC migration candidate reviewed/tested in draft PR98; release preparation accepted | Fresh live source-bound preview, runtime/recovery prerequisites, separate migration authorization and live acceptance |
| 14 | CCC Excel full replacement | Shared parser/range/staging foundations implemented by PR98 | Separate complete dataset/year replacement semantics, implementation and acceptance; PR98 is not full replacement |
| 15 | Course Calendar full replacement | Existing import foundations audited; new replacement flow not implemented | Staged atomic replacement capability with protected-reference checks; owner instructed no current data replacement |
| 16 | Fourth-year rotation Calendar | Shared working-range Calendar/profile/availability candidate accepted in PR98 | Release/import acceptance and confirmation of remaining full rotation fields/coverage; missing times/groups stay explicit |
| 17 | Rotation full replacement + AFC cleanup | Shared atomic exact-counterpart migration foundation in PR98 | Complete replacement scope/dataset semantics and acceptance; full replacement not yet delivered |
| 18 | Faculty trainee breakdown | Existing supervision snapshot/worksheet foundations audited | Category/count/year/source presentation and own/admin privacy acceptance |
| 19 | All-faculty trainee report | Aggregate foundations exist | Confirm Tosin source/categories/format, consolidated report and exports |
| 20 | Special activities/exceptions report | Existing allocations/exceptions foundations audited | Approved workload-source coverage and report; activity dates alone are not DOE evidence |
| 21 | DOE override report/export | Existing override/adjustment sources audited | Unified source-discriminated report and safe exports, preserving additive/replacement semantics |
| 22 | DOE reconciliation | PR101 architecture refresh and PR102 DOE_MAPPING merged; three calculation/output paths documented. Prior DOE handoff and separate draft PR103 UI candidate are recorded, not backend migration acceptance | Read-only same-Faculty/year/source/API/UI reconciliation, fresh Active-policy/source verification, Reserve/override/dedup/missing-evidence checks. PR103 review/governance/CI/browser remain separate; no policy publication/global recalc |
| 23 | Visual query builder | New requested subsystem not implemented | Approved field registry, typed bounded query model and authorization design |
| 24 | Report source selection | Domain readers exist; unified registry missing | Approved source/adaptor registry with row/field scope and provenance |
| 25 | Report preview/columns/download | New builder output not implemented | Preview/export parity, column order/sort/copy/CSV/XLSX and limits; depends23/24 |

Task03 technical candidate is accepted after independent product/fix-pass and separate governance, exact-candidate full CI and downloaded-artifact checks. Current workbook saved/verified25tasks/18acceptance items/4passed/14open;2tasks have fully accepted technical candidates (02/03), while01/13/16 remain partial-scope candidates. Actual E05user/live acceptance and release are pending. Owner now explicitly authorizes release after acceptance using the existing Beta identity; the new dedicated account is no longer a prerequisite. Stack integration and activity recovery/fresh exact source confirmation remain prerequisites; historical counts never authorize deletion. Task22 status uses merged101/102 plus prior handoff; separate103runtime remains untouched. No Task04 implementation.

## Task03 local responsive export slice verified; stop at this small stage — 2026-10-15

Owner approved the bounded design/TDD and later requested stopping after this current small stage. On feat/selected-schedule-export-20261015 / HEAD fcb2bda, initial export model/modal and desktop/mobile layout are local/uncommitted. Focused22/22 including5 actual Chrome tests passed. Whole-feature review, remaining authorization/paging/race acceptance, separate governance, candidate CI/artifact and PR remain future work. No Task04 continuation until requested. See updates/2026-10-15-task03-responsive-slice.md; preserve external untracked SQL fixture and prior accepted draft stack.

Full local npm test869:823pass/44skips/2fail, both immutable static-freeze assertions for current unpromoted runtime changes. Do not bypass/promote governance in this small stage.

## Historical: Task03 repository reviewed; short design pending — 2026-10-15

Now on separate branch feat/selected-schedule-export-20261015 from6ab3a52 (Task02 accepted candidate a356df1 plus docs only). Six-part review is docs/selected-schedule-export-review-20261015.md. Existing CSV/filter/selection/authorized reads are reusable; add read-only selection/preview and safe public CSV projection after the pending bounded-design approval. No Task03 product changes. Resume updates/2026-10-15-task03-repository-review.md. PR100 remains accepted draft/unmerged/undeployed; original plan workspace retained after automatic cleanup rejection, with verified Temp evidence copy.

## Task02 candidate accepted; Task03 next — 2026-10-15

Tested candidate a356df1, immutable product a3dd9ca; draft PR100 remains unmerged/undeployed, stacked on99/98. Independent governance retry returned Ready with no findings. Exact-candidate Beta Build38806801078 and SQL38806807330 SUCCESS; root821pass/39skips, server609pass/4skips, emulator853pass/7browser skips, governance58/58; actual Chrome/adapter9/9 separate. Downloaded artifact12006518723 digest/inventories/static+API freezes verified. Resume updates/2026-10-15-task02-candidate-acceptance.md. Dedicated University service identity and explicit release authorization remain outstanding. Continue Task03 existing selected-schedule export flow, beginning with six-part repository review and short bounded design; preserve edit restrictions and safe public CSV fields. No grilling.

## Task02 review fixes verified; freeze review unavailable — 2026-10-15

Product a3dd9ca pushed to draft PR100; four Important findings reproduced and fixed. Actual SQL38771955259 SUCCESS, Chrome/real-adapter9/9, server610pass/3environment skips. Proposed governance tests69/69 and sequential full root821pass/39environment skips/0fail. Canonical local static/API builds and repository/artifact freezes pass (75static/76API,79API protected paths);153-file inventory checked. Independent freeze reviewer failed on workspace credits before final report; preserve uncommitted governance draft and do not promote it. Final exact-head CI/emulator/downloaded artifact remains after review; Java unavailable locally. Resume updates/2026-10-15-task02-review-fixes-and-governance-hold.md. No live operation.

## Task02 product implemented; independent review active — 2026-10-15

Draft PR100, branch feat/scheduling-conflict-tasks-20261015, review base b53c23e/product277a51c. SQL detection/review, seven observed races and guarded rollback passed38769250842; API focused46/46, full Windows server610pass/613 with3environment skips, actual Chrome UI5/5. Root suite still finishing; immutable governance not promoted. Reviewer /root/review_scheduling_tasks is active; preliminary possible empty-assignment review-evidence gap awaits final review/fix pass. Supplemental identity-quality SQL tests being added. Resume updates/2026-10-15-task02-product-review-active.md and this plan's ledger. No live operation; preserve external fixture and earlier Calendar workspace.

## Task02 design approved; implementation plan ready — 2026-10-15

Owner approved written design and ADFA-only review. Five-task plan docs/superpowers/plans/2026-10-15-scheduling-conflict-tasks-implementation.md is self-reviewed and awaits concrete plan approval. Sequential native execution plus final independent review already selected. No product/live changes. Resume updates/2026-10-15-task02-implementation-plan.md; do not repeat design approval or ask for execution method again.

## Task02 written design ready for owner review — 2026-10-15

On feat/scheduling-conflict-tasks-20261015 from b53c23e, repository review and proposed design are saved in docs/superpowers/specs/2026-10-15-scheduling-conflict-tasks-design.md. Extend existing Tasks with scoped SQL issues and review metadata; reviewed unresolved issues stay visible. ADFA-only review authority is proposed. Existing SWAP availability scalar cannot classify all unknown times as Task02 confirmed conflicts. Written-design review pending; no implementation plan/product code/live operations. Resume updates/2026-10-15-task02-written-design.md. Preserve external untracked SQL fixture and accepted PR98/99 work. No grilling.

## ADFA SWAP candidate accepted; Task02 next — 2026-10-15

ADFA current/projected DOE and availability extension is implemented and independently reviewed in draft PR99, stacked on PR98. Product0f81c3e; separate reviewed governancec6dab5d. Exact-head Beta38678006715, SQL38678006632 and migration38678007053 passed; emulator849/849, thirteen observed SQL races and ADFA read-preview/rollback accepted. Static75/API73 runtime files protected. Downloaded artifact digest and both freezes verified. See updates/2026-10-15-adfa-swap-acceptance.md. No merge or live release; dedicated least-privilege principal prerequisite remains unresolved. Next: extend existing Tasks for Task02 after repository reuse/gap review. Owner permits essential questions, prohibits grilling, and requests automatic continuation. Preserve external untracked SQL fixture and prior Calendar live-phase workspace.

## Calendar review and release preparation accepted — 2026-10-14

Tasks1–6 complete; Task7 review/preparation accepted, live release/data phase incomplete. Owner confirmed no dedicated Windows service account and requested preparation only. Accepted runtime7526e86, independently reviewed governance9f4290d plus test-only correction9202ad0. Candidate CI38671919004 passed root799/831+32 skips, server588/590+2 skips, full Auth/Firestore831/831 zero skips, build/container/freeze; SQL38671919009 passed13 real races and guarded rollback. Windows server589/590+1 SQL skip; positive Windows ACL acceptance.74 static/73 API runtime files protected. Read updates/2026-10-14-2045-calendar-review-release-preparation.md and docs/calendar-working-activities-release-20261014.md. Draft PR98 unmerged; no live schema/data/role/gate/release change. Dedicated least-privilege principal, private recovery destination, fresh exact preview and separate authorizations remain prerequisites. Preserve ledger/workspace and unrelated untracked fixture; do not repeat completed implementation/review/archive/row812/prior release.
## Calendar activity implementation active — 2026-10-14

Tasks1–6 complete on feat/calendar-working-activities-20261014 / draft PR98; Task7 whole-module acceptance, fresh independent review and release preparation in progress. Actual SQL038–041 and eleven two-connection wait proofs passed38643556361; full server588pass/1SQL-environment skip. Calendar SQL range lane, authorized profile schedule and gated admin preview implemented, latest focused closure99/99. Whole root suite is not yet green: six old freeze checks await separately reviewed governance; other initial failures were corrected and focused-tested. No new live mutation or publication. Resume updates/2026-10-14-1610-calendar-activity-ui-acceptance.md and the canonical plan ledger. Preserve all rulings; continue final review and concrete release/source approvals.

## Historical: Calendar activity design approved; plan review pending — 2026-10-14

Owner approved PR97's written range-activity design and requested the implementation plan. Seven-task plan docs/superpowers/plans/2026-10-14-calendar-working-activities-implementation.md is ready and self-reviewed, with exact source-bound staging/atomic commands, activity-aware SWAP snapshots/locks, scoped API/Calendar/profile UI, synthetic acceptance and separate reviewed release/data operation. Proposed Native execution plus independent whole-branch review; owner plan review/method selection pending under writing-plans. No product code or live operation this turn. Draft PR97 remains documentation only. Runtime ca465bf/trustfb2c625 unchanged. Resume updates/2026-10-14-1040-calendar-activity-plan.md; do not repeat archived-person or prior release work.

## Full directive audit, source exclusions and Archive — 2026-10-14

Current task is the owner-selected Teaching-assignment-azure / Beta full25-task directive. Branch docs/paws-directive-assessment-20261014 from main0d4b4d9. Full matrix and first activity-import design are independently reviewed in draft PR97; documentation commit ad01271. No new product implementation/merge/release. Runtime remains ca465bf/trustfb2c625. Source workbook hash4FDB517FE0B6CDF26678643E6B606D9F8388701AAF7EA540206BEF8A5733E2DF; raw812 rows, OPA retained, actual work moves to Calendar atomically with exact AFC deletion, Course Calendar capability only. Four rows of one departed unmatched person are excluded by owner; no new active identity. Refreshed SELECT-only reconciliation still541 exact work targets; previously-new retained row812 nowexists. Concurrent AFC changes require fresh commit preview.

One owner-authorized existing Faculty archive completed with original SQL guards/audit through a parameterized admin batch. Active119/inactive2, one archive audit; Sessions1937/Assignments4970 unchanged; Chrome Inactive Faculty proof saved. Existing DeactivateFaculty stored metadata has QUOTED_IDENTIFIER0, causing SQL1934/API503; no module/schema repair or gate/permission expansion performed. Do not repeat archive. See updates/2026-10-14-1015-full-directive-source-and-archive.md. Next: review written activity design, then plan; separately prepare reviewed Faculty SQL metadata correction.

# Current PAWS Beta breakpoint — 2026-10-16

Current: PR103 merged/released asbfe175b with exact candidate/main CI and75public asset match. Final Chrome visual acceptance found a1150px inherited minimum width in the new3-column summary; isolated CSS product3cd51ca on `fix/doe-lookup-summary-layout-20261016` fits793/340pxfixtures and both product reviews passed. Complete separate governance/CI/artifact/merge/exact-main and Hosting-only correction release, then Chrome/Excel acceptance before PR73/55. Exact resume: `updates/2026-10-16-pr103-release-and-layout-followup.md`. The prior candidate checkpoint below is historical.

PR103 product `6b1d2fe` integrates main `d8b2109` and reviewed DOE UI fixes. Product and separate governance reviews passed; focused20/20, root850/898+48environment/browser skips, server610/613+3SQL-environment skips, canonical build and both repository/artifact freezes passed, all0fail. Exact-candidate CI/artifact still pending. The next actions are governance commit/push, exact-candidate acceptance, authorized expected-head merge, exact-main CI/artifact, then verified Beta Hosting-only publication and read-only live acceptance. No new dedicated runtime account is required for this owner-authorized Beta milestone. No DOE policy publish/recalculate, SQL/source migration, or API deployment is part of PR103.

After this phase, inspect open PR73 and PR55: close if obsolete; otherwise improve, review and merge accepted value. Preserve Task22's merged PR101/102 documentation and the limited UI scope of PR103. Resume `updates/2026-10-16-pr103-reviewed-product-and-freeze-candidate.md`; do not repeat finished product implementation/reviews or prior releases.

# Historical PAWS Beta task chain — 2026-10-15

**Evidence boundary:** Beta main 0d4b4d9; last documented live API/Hosting ca465bf (2026-10-14). This is a documentation-only reconciliation, **not owner approval to merge/deploy/run live SQL**. Historical task chain is retained below.

| Workstream | Status at review | Next safe action |
| --- | --- | --- |
| Beta infrastructure / security | Functioning Firebase Hosting -> Auth -> Cloudflare Quick Tunnel -> University Node API -> VetMed-Ops; temporary high-privilege runtime identity noted | Institutional hostname/ingress/cert, separate least-privileged service identity, exact SQL roles, service recovery, secrets and IT security review before production |
| Identity and roles | SQL UserProfile server role/scope; developer/adfa_general/adfa_regular/faculty/hicc/visc/adc/lab | Preserve exact linkage, Faculty privacy and 20 write gates |
| Timetable and Faculty | SQL Session and Dashboard UI; scoped create/edit/assignment and Faculty edit; Role effective periods | Verify actual gate, procedure and revision before writes; never fabricate missing time/Faculty/HR values |
| Teaching Assignments | HICC draft -> VISC review -> HICC final submit -> ADFAD final -> explicit immutable Publish implemented | Use current stable responsibility/group assignee and revision; no automatic publish |
| DOE | Worksheet, signed Manual, contract Target overrides, annual Rules Draft/Validate/Impact/Publish/Recalculate API/UI implemented | Fresh read-only SQL Active policy check. 58-rule revision2 Master/Guidelines policy is only a candidate Draft in last receipts; do not auto-publish/recalc |
| AFC | Oct14 SQL036/037 accepted and admin Create/Cancel + grouped LAB UI deployed; no visible Faculty UID | Real UI create/cancel not exercised; owner-authorized synthetic end-to-end test only, no hard-delete |
| SWAP | Oct09 published/read accepted, real final approval/apply unproven | Review actual reviewer configuration/availability, preserve stale checks |
| Developer Support and Tasks | Published Oct09; time-limited audited Undo and all-year tasks | Live Undo not exercised; full collision Tasks remains unmerged |
| Calendar working activities | Draft #97 design and #98 reviewed implementation; no live SQL migration/import/delete | Dedicated narrow SQL identity, exact preflight/recovery, reviewed source classification and separate authorization |
| ADFA SWAP DOE/availability preview | Draft #99, stacked on #98 | Keep admin-only candidate view, preserve private DOE; no deployment until parent chain approved |
| Scheduling conflicts / Tasks | Draft #100, stacked on #99/#98; latest inspected Beta Build #386 FAILED | Finish work, inspect failing CI; do not report live or release-ready |
| D2L / Outlook calendar automation | Discussion/design only | Future scoped Graph/Brightspace integration; not a current deployed connector |

## Non-negotiable release/data boundaries

1. Latest owner directive and exact current GitHub HEAD/CI take precedence over this snapshot.
2. Code implemented != merged != deployed != live accepted. The Oct14 live release and old historical migrations do not need to be repeated for handoff.
3. No direct edits to main, no automatic Experimental -> Beta merge; separate product code, freeze promotion, test, approved merge and exact-main Hosting/API acceptance.
4. Source migration under #98 may delete exact legacy AFC counterparts; never treat preview counts as destructive authorization or bypass the dedicated service account requirement.
5. UI permissions are convenience; SQL UserProfile/Faculty/Responsibility/role/procedure/write gate remain authoritative. DOE Draft/Active and Work/Published distinctions are preserved.

---

## Archived chronological task entries below (historical evidence, not current priority order)

## AFC and grouped LAB published — 2026-10-14

Owner-authorized release complete. PR94/95 merged; API/Hosting ca465bf1401b457ca3b74048cfaf170bedc7694a, trust fb2c625745957fa7d9990033f15a7b1ef91974a5, PID17348. SQL036/037 plus all rollback acceptance passed; narrow cancellation role membership and gate enabled. Final exact-main CI38453614170 /38453614145 green;71 public static assets verified against the accepted artifact. Hosting-only CLI used after the old workflow stopped before deployment on its stale DOE-off check; no workflow/gate workaround change.

Chrome acceptance completed: actual grouped course206 LAB/SRL modal and row controls, missing data labelled, enabled AFC create, name-only options and803 Delete controls. Delete confirmation dismissed; fresh read still803 records, no real UI writes. See updates/2026-10-14-afc-lab-release.md and local screenshots under output/afc-release. Final documentation review/merge only; published release stays ca465bf. Continue on a concrete new task; do not repeat SQL/import/deployment or stop unrelated18788.

## AFC release correction — 2026-10-13

PR94 merged b9dc273; exact-main CI/artifact succeeded. Owner authorized release. SQL036 applied with cancellation closed; rollback acceptance exposed timestamp encoding. Reviewed037 passes encoding+manual rollback preview; 0 manual/803 active imported/0 cancellation audits. Public API remains a9b8061, candidateb9 on18789 only. Resume updates/2026-10-13-afc-version-encoding-hotfix.md for hotfix PR/CI and coordinated release. No imports or unrelated18788 stop.

## AFC/LAB PR94 — 2026-10-13

Candidate: https://github.com/Alex1122341/Teaching-assignment-azure/pull/94, branch fix/afc-record-management-20261013. Product/trust fb2c625745957fa7d9990033f15a7b1ef91974a5; separate reviewed governance a1aed94f78bfdc757778434a5da917606c70735d. Latest-head CI/evidence are authoritative in PR94. No live SQL, data, permission, gate, merge or deployment operation. Resume from updates/2026-10-13-afc-lab-pr94.md; directed coordinated release remains pending.

## AFC/LAB candidate — 2026-10-13

User confirmed Teaching-assignment-azure / Beta. Branch fix/afc-record-management-20261013 from3f8db17; reviewed candidate adds capability refresh, name-only AFC labels, audited row cancellation and grouped LAB/SRL tables with explicit missing groups and per-row actions. Final PR/freeze verification pending. No live SQL, permission, gate, data, merge or deployment change. Resume from updates/2026-10-13-afc-record-management-lab-candidate.md and docs/afc-record-management-lab-release-20261013.md.

## Developer support and Tasks published — 2026-10-09

PR80/81/82 merged. Live725622029369a1b1fc97ed316701c16490cd275f, trust b200e27db7993b915b951641fe00e8f0d972e56e, API PID31904. Exact-main Beta37990808638 and migration37990808543 succeeded. SQL033/034 applied;62 reversible tables,0 support operations. Hosting68 files released; source66 attested. Chrome ADFA acceptance confirmed35 all-week tasks,571 search, close/reopen and Nov23 Prions detail/week jump. Existing Developer required for support entry; live write/Undo not exercised with ADFA. No business test records or guessed login. See updates/2026-10-09-developer-support-release-complete.md. Work complete; do not repeat migrations/imports/releases.

## Current — Session SWAP / preferred names (2026-10-09)

Owner-authorized implementation and publication completed. PR79 merged; exact-main CI37957382593 passed; live789963e/PID10976,65 Hosting assets, SQL030–032 applied,97 HR names imported and24 unresolved blank. Current durable checkpoint: updates/2026-10-09-session-swap-release-complete.md. Actual office reviewer assignment remains absent, not fabricated.

# Current checkpoint — Faculty UI and DOE Rule Book published

2026-10-09: PR77 and PR78 merged and deployed. Live release2b48f7d4131d562a9b3e3ac29e9d88ab4ebb737a, trust902a6cc6a876e24badf12df1deb7853fc0cc2993, API PID31700. PR CI37947427258 and exact-main CI37947990687 succeeded; 60 source files attested and 62-file Hosting-only release completed. Public API and SQL health both ok. Faculty/Rule Book screenshots saved and inspected.

SQL draft-save compilation and atomic cloning fixes included. Original normalized Draft A607… has6 rules; old failed clone327C… remains empty and untouched. Annual Active policy/source data/deferred targets/allocations preserved. Server C is full; live runtime/temp/logs use P with prior release rollback launcher retained. No remaining runtime work under this instruction.

See updates/2026-10-09-faculty-rulebook-release-complete.md. Continue only on a new concrete instruction; do not repeat imports or releases.

---
# Current checkpoint — Faculty reference UI deployed; SQL hotfix releasing

2026-10-09: PR77 merged c5f7106cc429b4f082682f004e1545dad834fc29; exact-main CI37944509892 and Hosting-only62-file release completed. Live University API c5f7106/trust0f9ce1c/PID20056; DOE operation gates enabled under owner's explicit request, existing scoped roles bound. Source data, annual Active policy and allocations preserved.

Follow-up PR78 branch fix/doe-sql-draft-clone-20261009 fixes SQL error2717 (nvarchar8000), atomic cloning and guarded publication checksum query; product/trust902a6cc6a876e24badf12df1deb7853fc0cc2993 reviewed, governance reviewed. C drive0 free; new source-attested60-file runtime staged under P:\PAWS\Runtime\Staging\DoeDraftHotfix-20261009. Resume final PR/exact-main CI, guarded cutover with c5 rollback and Hosting-only release. Original normalized Draft A607… remains6 rules; failed clone327C… remains empty revision0; do not silently edit/archive it. No source reimport or filling deferred targets.

See updates/2026-10-09-faculty-rulebook-deployed-and-sql-hotfix.md. Completion evidence will supersede this pending checkpoint after release.

---
# Current checkpoint — Master targets applied, remainder deferred

Owner authorized Master values and leaves other blanks unfilled. Batch71f5ecd1-6298-4e44-8986-f10e5dc7d128 inserted Andrew60% and Jennifer30%, with2 audit events. Active target coverage111; live totals49.50% and14.00%, both Calculated. Remaining Derrick/Douglas/Renate/Shannon/Thilo targets verified null and intentionally deferred. No code/deployment/gate change; live d423137/PID19656. See updates/2026-10-08-master-target-recovery.md. Do not rerun imports or fill remaining blanks.

---
# Current task — DOE Worksheet release 2026-10-08

Live API and Hosting: d42313746f6edfca34d22055d11d7d89df720d96; PR75 merged; exact-main CI37850151374/37850151391 successful. Trust anchor0e6f7a20dae9f0ba86f4157aabefda0a1fa8fb5f; API PID19656. Source import committed116/569.25/42; do not rerun. Live Alanna Worksheet complete and source-labelled.109 real faculty have complete totals; seven real faculty need formal contract targets, requested from owner. Four placeholders and inactive fixture remain without source/target. See updates/2026-10-08-doe-worksheet-source-release.md for exact evidence and next breakpoint. All gates/credentials preserved; annual draft not published.

---
# Current task — DOE Worksheet source recovery 2026-10-08

Status: source import committed; PR #75 under CI, release pending.
Branch: fix/doe-worksheet-evidence-20261008. Base/live API: 092122c84d5a5ab49c1de19a829fe82d6650598d. Product/trust anchor: 0e6f7a20dae9f0ba86f4157aabefda0a1fa8fb5f.
User confirms Derrick Rancourt, Shannon Toy, Emma Vaasjo, Tara Arndt and Douglas Morck trainee counts zero; missing source formula rows may use existing formulas. Workload Guidelines PDF and # Trainees worksheet are approved evidence.
Migration 028 and guarded import committed on ITAPPVETOPSDB01/VetMed-Ops: 116 snapshots, raw aggregate 569.25, 42 explicit zeros. Rollback preview matched before commit. Do not rerun import or prior role batch. Source plan retained privately in outputs/worksheet-recovery-20261008 and server Acceptance/WorksheetDOE-20261008.
Reviewed product/governance; scoped source SELECT grants and NULL-safe guards fixed. PR CI exposed stale baseline report count and source permission fixture, now corrected. No manual/new tests run. Existing CI checks must pass before merge and exact-main release.
Next: require final PR CI, merge #75, require exact-main CI, deploy exact server runtime and Firebase Hosting static-only. Preserve all write gates, configured credentials and draft annual policy. Verify live Worksheet amounts/status and record final release evidence. Missing source/target values must remain explicit rather than inferred.

---
# Current task — PAWS Beta P3 all-status Faculty roster hotfix and closeout

- Architect #6 approved the narrow query fix, protected trust-anchor advance, one two-commit PR, merge commit, exact-main artifact, University API rollout, and read-only fixture acceptance. No P4.
- Repository Alex1122341/Teaching-assignment-azure; base/origin main 436d9a5e79bb1ce62997902ebe665fb1ae14318b; branch fix/p3-faculty-all-roster.
- Functional/trust-anchor commit: d6b433f3b7f5bb62400deedba537e47b970b34d2. Separate governance commit is the branch HEAD; verify its SHA with `git log -2`. Push/PR/merge/deployment remain outstanding.
- Fixture FacultyId 7AE9027A-BFD3-4795-B79F-8621E351C291 remains inactive; expected count is 120 active / 1 inactive. No business mutation is needed. Do not recreate/change fixture or rerun migrations 023/024.
- Focused tests 75/75; P3 suite 89/89; server 398/398; root 782 total / 750 pass / 32 skipped / 0 fail; candidate and repository/artifact freezes zero drift; static build 56 files / 1,835,569 bytes; diff and added-diff secret scan pass (`gitleaks` unavailable).
- Existing API release remains 436d9a5… with trust anchor 576fff…; no runtime or live business-data change in this checkpoint. Do not use ACR/ACA, redeploy Hosting if static bytes remain unchanged, or begin P4.
- Next: push/open one two-commit PR; require hosted CI; merge without squash; require exact-main CI/artifact; deploy API to ITAPPVETOPSDB01; verify all roster routes, inactive fixture inclusion, ProfileVersion/stale tests, and bounded P1/P2 read/health surfaces.

---

# Historical checkpoint — P0 W1Q0 Static anonymous auth boundary coverage

- `fix/beta-w1q0-static-auth-boundary` is based on `main` at `d81c1e9117bfccb2044724ede72036e994a58a35`. Governance commit `6d334d5953f01191a450169c8b796f529c7c6aed` is open as PR #58 to `main`.
- Static upload workflow and test enforce the exact same nine anonymous protected routes independently before and after upload; each request requires HTTP 401.
- PR head `6d334d5` Azure Beta Build `37491345772` / job `112364580460` completed SUCCESS. SQL Migration Tests did not trigger under configured path filters. Local root suite 775 total / 743 pass / 32 skipped / 0 fail; focused static workflow 7/7; governance suite 55/55.
- Static freeze remains 52 / zero drift; API runtime remains 34 / zero drift; exact product anchor remains `06b517dff59a07e802cb8dff09400532fb195fe4`; ACA deploy workflow is unchanged.
- No merge, deployment, runtime restart/change, SQL/Azure/Firebase/Firestore mutation, migration, permission change, or gate activation.
- **Next:** Architect #6 final review. Do not merge PR #58 or deploy Static until separately directed.

---

# Historical checkpoint — P0 W1M runtime attestation + static release governance

**Status:** Product and separate freeze/governance commits are locally accepted. Exact feature branch push follows continuity update. No PR, merge, or deployment.
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` / `origin/main` `ab8f8085ddfe073c0b872a6678b0a8d2174b220b`
**Branch:** `feature/beta-w1m-runtime-attestation-static-governance`
**Product commit:** `06b517dff59a07e802cb8dff09400532fb195fe4`
**Governance commit:** `951fbb3b20414594273e0bb056caea07c88b198c`

- University HTTP adapter serves `GET /api/health/runtime`, validating `PAWS_RELEASE_SHA` and `PAWS_RUNTIME_TRUST_ANCHOR` as lowercase 40-character Git SHAs at server construction. It reports configured identity, `vetmed-ops-sql` authority, and the six existing `createWriteGates(env)` booleans; it is anonymous, GET-only, no-store/nosniff, and bypasses generic runtime/Firebase/SQL.
- Static Deploy derives the HTTPS API origin from `paws-api-origin.js`; it checks SQL health, runtime attestation/release SHA/trust anchor, all six gates false, anonymous auth boundaries and exact CORS preflight before and after static-only release. Existing exact-main, successful build, exact artifact, freeze, and public byte convergence remain. Public convergence covers seven named files including `afc-workflow-sql.js`.
- Freeze promotion is a separate governance commit anchored at product SHA `06b517d…`. Coverage remains 52 static and 34 API runtime paths (37 protected items including build/repository inputs); protected static delta from W1H is empty, protected API delta is only `server/src/runtime/university-http-server.js`.
- Runbook records that the endpoint is an operational self-report, not cryptographic proof. API origin and separate ACA deploy workflow/tooling are unchanged.
- Verification: server 340/340; root 775 total / 743 pass / 32 skipped / 0 fail; Auth/Firestore emulator 775/775; runtime/workflow focused 11/11; repository/artifact freeze and candidate verifier zero drift; combined static/API artifact built at governance SHA and zero drift; YAML, syntax, diff, ACA unchanged, and targeted added-line secret checks pass. Local Node 24.19.0 versus declared server Node 22.x noted in chronological update.
- No live server access, API requests, SQL/Firebase/Firestore mutation, write-gate change, deployment, PR, merge, or main modification.
- Chronological evidence: `agent.Ai/updates/2026-10-06-0846-paws-w1m-runtime-attestation-static-governance.md`.

**Next:** push only this feature branch after final branch-state verification; then Architect #6 reviews. No PR, merge, deployment, service restart, live mutation, or gate activation.

---
---
# Current task — P0 W1F integration / freeze reconciliation / hosted CI

- Existing branch: `feature/beta-w1e-identity-runtime-least-privilege`, starting SHA `ef7d925c4393d0d3c5e5d93ebd99e9870bc4d59c`; `origin/main` remains `1dca1037f61e8dbb054cc53b119d2b73982ab810`.
- Accepted history is main → W1C `0863327` / `916a90c` → W1D product `da21223` / accepted checkpoint `2d40117` → W1E `ef7d925`; the promoted immutable freeze anchor is the W1D product commit `da21223a1d92572ff72767796229a655d122efb4`.
- W1F local static/API freeze and artifact checks are zero-drift; no whitelist or protected-path removal. Detailed counts, runtime hash equality, test commands, security scan scope, and AFC correction are in the new W1F chronological update.
- Required root, emulator, server, and focused suites pass; hosted CI has not yet run because the one integration PR is pending.
- AFC build run `37366171691` attempt 3 and job `112055470521` succeeded; static deploy `37397731687` succeeded. AFC evidence remains PARTIAL only for screenshot, authenticated `/api/v1/me`, and network zero-write capture. The older W1E update remains preserved as historical chronology; current state is corrected in `PROJECT_STATE.md` and the W1F update.
- Runtime identity remains the previously observed personal identity with `db_owner`, `CONTROL DATABASE`, and `ALTER DATABASE`; live write activation remains NO-GO. SQL migrations 016/017, Firestore rules publication, Firebase configuration, runtime service, deployment, gates, and live data remain untouched.
- **Next:** commit W1F governance and evidence separately from accepted runtime/product commits, push the same branch, create exactly one PR to `main`, wait for every required workflow/job on the exact PR SHA, report the result to Architect #6, and stop before merge for Architect's deep final review.

---

# Superseded checkpoint — P0 W1E identity authority and runtime least privilege

# Superseded task — P0 W1D Firestore authority containment

- Starting point: W1C accepted at `916a90cc2e3e9f55c01e26ace6a14f21c7d2cca9`; work is isolated on `feature/beta-w1d-firestore-authority-containment`.
- W1D local changes make SQL-canonical Firestore rules independent of `settings/system_state`, fail-close old reachable client writers, retain separate user/group/announcement behavior, and inventory each path in the authority matrix.
- Identity overlap (`users.role` / Firebase `facultyRoles` vs SQL `UserProfile.BaseRole`) remains unresolved for Architect #6. The runtime SQL principal still has previously evidenced broad authority; no permission change is in scope.
- No live Firestore/SQL/Azure write, rules publish, Firebase configuration mutation, W1C activation, migration 016, deployment, PR, merge, or `main` change.
- Current local verification and freeze-drift classification are in `agent.Ai/updates/2026-10-05-paws-w1d-firestore-authority-containment.md`.
- W1D implementation commit `da21223a1d92572ff72767796229a655d122efb4` is pushed to origin; independent read-only review found no Critical or Important issue; a Minor AFC Firestore read-path description was corrected in the matrix. A–L report sent to Architect #6. **Next:** wait for Architect review; no PR/deploy/rules publication/SQL change is authorized.

---

# Current task — P0 W1C containment ready for Architect #6 review

- Implementation commit `08633276663b71d7a6fc995e9be2d20c7cba4065` is pushed on `feature/beta-w1c-write-containment`; no PR/deployment.
- Independent server gates for AFC single, AFC batch, and Session PATCH are default-disabled; client capability is false. Migration 016 is local-only.
- Focused 70/70; server 318/318; root 771 total / 738 pass / 4 expected immutable-freeze failures / 29 skipped. Four failures correspond only to W1C static/API drift; no unrelated protected drift.
- P0 readiness remains PARTIAL / write activation NO-GO: legacy Firestore business writers remain allowed while the maintenance lock doc is absent; current University SQL identity has `db_owner` and `CONTROL DATABASE`.
- Next: Architect #6 reviews the branch and audit. Keep no PR, merge, permission/rules change, migration apply, gate activation, or deployment until separately instructed.

---

# Current task — AFC Multi Input date paste normalization

- Status: product commit complete; separate freeze/documentation promotion prepared; root and server suites pass; emulator suite requires CI verification.
- Base `main`: `1a6e04b895650718cdd4bc41ddfaa9c7014a05a1`; product commit `51ed5f7aa0851aac5f20133ea213666028e018a3`; branch `fix/beta-afc-paste-date-normalization`.
- Scope: frontend-only strict year-first pasted-date normalization and visible row errors. Keep SQL/API/auth/Firebase/data unchanged, and do not start unrelated queued UI work.
- Local evidence: root 771 total / 742 pass / 29 skipped / 0 failed; server 309/309; static/API candidate and artifact checks pass; release build succeeds. Emulator tests encounter local Windows Java native-memory failure and child-process crash; do not change product code or weaken gates for this host issue.
- Next: commit separate freeze/doc promotion, inspect diff, push/open PR, wait for Node 22/Java 21 CI (including emulator tests), merge under owner authorization, then use exact-main static release workflow and attempt live UI acceptance without submitting rows.
- Experimental repository, password workflow, and PR #76 remain parked and untouched.

---
# Superseded checkpoint — Firebase Admin security patch locally verified; PR pending

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` @ `99906c6b9abb29ae5e0932368ccb352798e111d0`
**Branch:** `fix/beta-firebase-admin-security`
**Product commit:** `ae45597cc1bd9da38bccdb1807ba763c9f763ca8`
**Freeze/governance commit:** `810873d672a4ea04720ac105667faf56641a8bc6`
**Status:** local checks accepted; push/PR/hosted CI and any runtime activation are pending.

- Product diff changes only `server/package.json` and `server/package-lock.json`; Firebase Admin is exact-pinned at 13.10.0. Top-level msnodesqlv8, mssql, and pdf-lib remain unchanged.
- Before production audit: 9 findings (2 HIGH, 7 MODERATE, 0 CRITICAL). After: 8 MODERATE, 0 HIGH, 0 CRITICAL. Remaining grouped moderate findings are in the Firebase Admin production dependency tree; see `agent.Ai/updates/2026-10-05-firebase-admin-security.md` for packages, paths, advisory and fix classification.
- Node 22.23.2 verification: focused 40/40; server 309/309; root 764 total / 735 passed / 29 skipped / 0 failed. Static freeze 52 protected / zero drift; API freeze and candidate verifier zero drift; secret scan no matches; diff check passes.
- Freeze anchor is the immutable product commit above. Governance was committed separately; zero-drift assertions remain strict.
- The previously staged vulnerable runtime remains preserved and inactive. No SQL/Firebase/Azure/Cloudflare/service/configuration/data mutation, migration replay, deployment, or synthetic-record work occurred.

**Next:** review the final branch diff, push `fix/beta-firebase-admin-security`, open the focused PR, and wait for required hosted CI. Do not activate/deploy until the exact-main release process is authorized and the production audit still has HIGH=0 and CRITICAL=0. Do not start Work Queue or touch the Experimental repository.

---
# Superseded checkpoint — migration 015 applied; live AFC/session acceptance partial

**Last verified:** 2026-10-05
**Repository:** `Alex1122341/Teaching-assignment-azure`
**Base:** `main` / start `340f599e13de98847b2e41a057be32517e79fee7`
**Branch:** `feature/beta-doe-afc-data-completion`
**Working head:** still base SHA; milestone changes remain uncommitted. No PR, push, merge, or deployment.

- Do not rerun the accepted AFC source import: imported active count 803; 799/799 valid source rows represented.
- Local DOE/FTE, AFC Multi Input, and Session Edit feature implementation remains on `feature/beta-doe-afc-data-completion`; no commit/PR/push/merge/deployment.
- Migration 015 was applied successfully to VetMed-Ops after two rolled-back attempts uncovered SQL Server batch-compilation and filtered-index SET-option issues. Post-state verified: nullable `ManualPurpose nvarchar(1000)` and legacy `ReasonCode`; batch procedure + unified view; required constraints/index; 803 imported active AFC; 0 manual rows; procedure hash matches reviewed local procedure; runtime role unchanged and no new explicit grant (effective EXECUTE via existing db_owner). Do not rerun migration 015.
- Focused migration/AFC tests 19/19; full server suite 309/309; root suite 762 total / 726 passed / 29 skipped / 7 immutable freeze-baseline drift failures; `git diff --check` passed. Gates remain unchanged.
- Public Beta sign-in remains unresponsive. A temporary local real-browser probe proves both frozen and feature-branch sources bind one Sign in click handler and open the modal. Live Beta has no visible response and no console error. The raw public HTML has no static `approval-workflow.js` reference, while the loaded DOM includes that script with an app-specific marker; its origin is unproven. Do not guess at a fix or alter auth architecture; no credentials entered. Details: `agent.Ai/updates/2026-10-05-0954-signin-reproduction.md`.
- No synthetic AFC/session rows or AuditEvents, no deployment, commit, push, PR, or merge.

**Next:** ask Architect#5 to direct a supported check for the live click listener/callback and the extra DOM node's source. The sign-in root cause remains unisolated; do not change auth code. Once sign-in works, run the authorized synthetic AFC + session sentinel API acceptance and safe cleanup. Reconcile deliberate runtime drift through the normal frozen-baseline review and rerun full root tests; do not relax freeze gates or release before acceptance.

---
# Latest checkpoint — PAWS post-P3 stabilization released / acceptance partial

**Released application main:** `e03fd867c4b5af36a2d980e7a515bd13af2d34d3`, PR #48 merged. Exact-main Build `37255508927`, SQL Migration Tests `37255508911`, ACR Publish `37255826375`, ACA Deploy `37255946409`, and Static Deploy `37256161825` succeeded.

- Repository cleanup completed: 57 branches / 10 open PRs immediately before cleanup; 3 branches / 0 open PRs after. PR #48 merged; #2, #4, #5, and #8–#13 closed. Keep `docs/agent-ai-continuity` and `feature/faculty-enrichment-phase-a` for documented future work.
- ADFA General Beta sign-in, read-only timetable/list access, timeout-notice clearing after fresh reload, and Faculty Dashboard/DOE page load verified.
- Full-year list partition: 1,902 grid-ready + 35 unknown-time check-needed = 1,937 unique sessions; no live session business row changed. The 1,938 accessibility row count includes the table header.
- SQL scalar edit endpoint and transaction/AuditEvent path are implemented and tested, but `sessionWritesEnabled()` remains false. Admin login failed and no test-safe sentinel exists; therefore no live edit/AuditEvent, Faculty-denial acceptance, or Firestore-negative live test was performed.
- Live business-data normalization/import: 0 rows. DOE workbook identity conflicts remain 0 exact active matches / 112 name mismatches / 3 no-match. Policy/target tables remain empty; contract DOE, 91 teaching-role/rate gaps, 78 role DOE gaps, and 162 role-date gaps require authoritative sources.
- Next: resume live write acceptance only with a secure working admin test account and an explicitly test-safe session/isolated target; otherwise continue only source-backed read-only review.

**Do not redo:** do not reapply migrations 012/013; do not apply the DOE workbook; do not infer DOE/identity/FTE/time values; do not edit a real session as a test; do not directly mutate assignments or Firestore timetable data.

---

# Historical checkpoint — PAWS post-P3 stabilization before release

Status: **PR #48 OPEN / ORIGINAL HEAD CI GREEN / THREE SELF-REVIEW FIXES VERIFIED LOCALLY / PUSH AND FRESH CI PENDING**

1. **Complete:** aggregate VetMed-Ops audit; safe/reversible schema migration 012 for bounded scalar session edits and migration 013 for DOE target allocations; rollback scripts; DOE source audit and no-import decision because 112 identity mismatches and 3 no-match rows remain.
2. **Complete:** Firebase-verified SQL scalar session edit endpoint with server-resolved role, transaction, and AuditEvent. Assignment/DOE edits and unsupported add/bulk/swap writers remain unavailable.
3. **Complete:** timeout notice lifecycle fix and academic-year-wide ALL / GRID-READY / CHECK NEEDED list with canonical reasons and coverage tests.
4. **Complete:** merge reviewed B2B login retry, prefetch, and navigation continuity work into the candidate branch.
5. **Complete:** promote immutable static/API freeze to `6cd77eb53d532b1f2279777452d45e55182b49ee`; repository and built artifacts have zero drift.
6. **In progress:** PR #48 (`ddb4cbf`) is open with its original exact-head CI green; local review fixes now enforce May–April academic-year bounds, block DOE Apply on any unmatched/inactive source row, and restrict importer SQL access to local shared memory on ITAPPVETOPSDB01. Focused tests, full local suites, PowerShell parsing, release build, and freezes pass; these fixes are not pushed yet. The current Beta login worked for ADFA General after one network retry. The admin test credential autofill was rejected. No synthetic sentinel session exists in live data, and no real course row was edited.
7. **Next:** commit and push the review fixes/state update, verify fresh exact-head CI, then use the authorized exact-main API/static release flow. Complete only acceptance that can use a confirmed test target and valid authorized login. Close stale PRs and delete documented merged/superseded refs after their disposition is verified.

**Do not redo:** do not reapply migrations 012/013; do not apply the DOE import (it was not applied and remains blocked by identity conflicts); do not infer Faculty FTE, contract DOE, HICC/CCC role DOE, identity, or session times; do not edit a real timetable session as a test; do not directly edit assignments or Firestore timetable data.

---

# Historical checkpoint — P3B4 — APPROVED AFC ARTIFACT / CANDIDATE ACCEPTED BY CI

# P3 BETA END-TO-END CONNECTION — CURRENT

**Branch:** `feature/p3-beta-end-to-end-cutover`
**Base:** `feature/p3-stage-a-activation-prep` @ `45d06cfc5e528409e820fea05a7d8205317b30eb`
**Product commit:** `6fc77fb94e0de3aa116c9c4d5743d4aec45da61c`
**Status:** product and governance commits pushed; PR #47 open; exact-head Azure Beta Build green; not merged or deployed.

- P3B3/P3B4 approved feature work and the Stage A lineage were combined from the exact Stage A head.
- A single `paws-api-origin.js` now owns the clearly marked temporary Quick Tunnel API origin; page load order, data client, protected manifest, tests, and release verification are updated.
- Live read-only checks matched the accepted migrations/tables/procedures/counts. No migrations were repeated and no authenticated AFC rows/artifacts were created.
- Quick Tunnel maps only to `127.0.0.1:18787`; external health/auth boundary and exact Beta SWA CORS checks passed. SQL/RDP/SMB remain private.
- Root suite: 686 total / 657 passed / 29 skipped / 0 failed. Emulator root suite: 686/686. Server suite: 270/270. Release build, repository freeze, API freeze, static artifact freeze, and API artifact freeze passed with zero drift (50 static files / 32 API files).
- Local Node is 24.19.0. Hosted Azure Beta Build run `37240070237` passed on exact SHA `6a197270d7bd65f61871fe55c54476cf1c51f277` using Node 22.
- The open Beta site shows an authorized admin-role session, but the deployed static page lacks both `paws-api-origin.js` and `afc-workflow-sql.js`. It cannot exercise the new AFC lifecycle. No credential/token was inspected.
- Do not merge/deploy before authenticated backend E2E passes. This creates a current gate cycle because the old deployed UI has no AFC API workflow. Next: ask Architect #5/owner for a safe pre-deployment authenticated test route or other approved client. Do not bypass the E2E deployment gate.

# Historical P3B4 — APPROVED AFC ARTIFACT

Status: PRODUCT + GOVERNANCE + REMEDIATION COMMITS PUSHED / AZURE BETA BUILD SUCCESS / BRANCH-ONLY / NOT MERGED / NOT DEPLOYED.

- Branch: `feature/p3b4-afc-approved-artifact`; CI-validated candidate head `5caecdda95786ce24a3fcdbbb2fdda7f93dbbd7e` (run `37227596042` succeeded on this exact SHA). The current tip advances with docs-only closeout commit(s).
- Product commit: `b7b9ed45bcc88ea774fb2c64bbca8c753da41393`; product commit unchanged. Original governance commit: `7ff3b50d8bcd73b75b8e0a12005fda6371548164`; remediation commits: `46b93dbf3825bd891f595dc644862ec042cc9c3b` and `5caecdda95786ce24a3fcdbbb2fdda7f93dbbd7e`.
- Azure Beta Build `37227596042` succeeded on the exact head. Failed runs `37226440192` and `37226741275` and their causes are recorded in `agent.Ai/updates/2026-10-04-p3b4-candidate-acceptance.md`.
- Node 22.23.3 root suite: 679 total / 650 passed / 29 skipped / 0 failed. Server suite: 270/270. Focused P3B4: 45/45; runtime regression group: 38/38; workflow governance test: 11/11.
- Static freeze: 49 protected paths, zero drift in repository and artifact. API freeze: 32 runtime files + Dockerfile + 2 repository-only package inputs, zero drift in repository and artifact. SWA production artifact build passed and package verification found the approved-artifact route, repository, renderer, PDF template, and `pdf-lib@1.17.1`.
- SQL migrations 009–011 were not applied. Migration 011/rollback static review and contract tests passed; no local SQL Server parser was available. No live SQL/grants, Firebase, Cloudflare, deployment, main merge, or Remote Desktop Commander action. PR: none.
- Current breakpoint: P3B4 code and CI acceptance are complete. Live AFC activation remains out of scope and requires its own controlled task.

# P3B3 — AFC FRONTEND/API MIGRATION (IMPLEMENTED; REVIEW ONLY; NOT LIVE)

Status: **P3B3 IMPLEMENTED / REVIEW BASELINE PROMOTED / BRANCH PUSHED / PR NOT OPENED / NOT MERGED / NOT DEPLOYED**

- Base P3B2 branch head: `a45d63a986e18808b02cd36599e35a6479ec574c`.
- Feature branch: `feature/p3b3-afc-frontend-api`.
- Product candidate: `2adafc731d3eaeec10ca08e058c1272ca2a463fb`; baseline governance commit: `0d16194cac6e9c9c5ac052db2b6465712035b3cd`.
- Remote branch head was verified as the governance commit before continuity docs were added.
- AFC browser list/submit/withdraw/recommend/reject/approve use University API in SQL mode; Firestore behavior remains backend-guarded. Client omits server-derived identity/workflow fields. Approved-PDF transport is pending.
- Static freeze grows 48 → 49 solely by adding `afc-workflow-sql.js`; static and API freeze checks pass at the exact candidate.
- Root suite: 662 total / 633 passed / 29 skipped / 0 failed. Server suite: 224/224. P3B3/client/legacy focused: 29/29. Baseline suite after correction: 26/26. GitHub CI not verified (`gh` absent on target; Actions page fetch returned 404).
- Multi-user ingress still has the tested `10.58.160.21/32` restriction; PDF artifact API is undefined. DOE source and IAM cleanup are deferred blockers.
- No SQL/database, Firebase, Azure, firewall, IAM, service, certificate, deployment, merge, or live PAWS mutation. No PR opened.
- Exact next action: provide Architect #5 the checkpoint and await review; keep the candidate unmerged and undeployed.

## Historical task chain

# Historical checkpoint — PAWS VETMED-OPS WINDOWS AUTH / PR #44

Status: **IMPLEMENTED / LIVE READ + ROLLBACK PROOF COMPLETE / PR #44 OPEN / CI GREEN / NOT MERGED / NOT DEPLOYED**

- Base: `main` at `c99b064002d0cf07a9ef44b7914321f3921777ad`.
- Branch: `feature/vetmedops-windows-auth-runtime`.
- Runtime candidate: `e80d73558c137f9d2cb6de316e2179e4ad073353`.
- Governance baseline commit: `a79810b1d3f476193fa8c928730bd6b65de490c0`.
- CI test isolation fix: `37bb5a6b28a1ee18000ccbce85423c694c4de626`.
- PR: #44, https://github.com/Alex1122341/Teaching-assignment-azure/pull/44.
- GitHub Actions run `37138852302` passed for code head `37bb5a6b28a1ee18000ccbce85423c694c4de626`. This run validates the implementation/test head; the continuity documentation records that verified checkpoint.
- Server tests: 174/174. Root tests: 623 passed / 29 skipped / 0 failed.
- Static freeze: 48 protected paths, zero drift. API freeze: 18 protected runtime paths, zero path-set drift.
- Actual PAWS runtime health/read passed against VetMed-Ops. Strict certificate validation failed on the server's untrusted self-signed certificate as expected; production TLS remains blocked.
- AFC `paws_api.CreateAfcRecord` repository-path proof completed within an outer transaction; test row and audit event were removed by rollback, with no residue.
- No permanent test data, SQL schema, permissions, SQL configuration/certificate, Azure, Firebase, deployment, or main mutation. PR remains unmerged.
- The temporary migration identity is not approved as the production runtime identity. A dedicated least-privilege Windows service identity needs server-level SQL login administration; current server scope lacks `ALTER ANY LOGIN` and `CREATE LOGIN`.

**Exact next action:** Architect review of PR #44, then continue service-identity and trusted-certificate readiness work. Do not merge or deploy in this stage.

## Historical task chain

# B2B-PERF-PR — SERVER TIMING BASELINE PROMOTION / PR GATE

Status: **B2B-PERF ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE**

- Accepted B2B-PERF runtime candidate: `6bfd637af57955ded38e6a39d2c055bec67a0aa0`.
- Previous frozen baseline: `65766bcf9fc57e50ff8b4fe7dd7cedcffb6825be`.
- Promoted static/API baseline: `6bfd637af57955ded38e6a39d2c055bec67a0aa0`.
- Static protected set: 48; added paths 0; removed paths 0; content drift 0; the 11
  recorded `sha256` values are unchanged and `tools/static-assets.json` is unchanged.
- API runtime count becomes 18. The only new protected API runtime path is
  `server/src/perf/request-timing.js`. The accepted previous→new API delta is exactly
  `server/src/data/data-api.js`, `server/src/data/sql-connection.js`,
  `server/src/data/sql-user-repository.js`, `server/src/runtime/swa-functions.js`
  (modified) plus `server/src/perf/request-timing.js` (added).
- `deploy/aca/Dockerfile` delta is zero; `swa-api/*` delta is zero.
- B2B-PERF adds the fixed `/me` `Server-Timing` allowlist `firebase_verify`,
  `sql_connect`, `sql_user_query`, `profile_validate`, `me_total` with monotonic
  request-local timing only — no persistence, telemetry backend, logging sink, or
  identity exposure. Anonymous/invalid-token requests receive no detailed timing.
- B2A and B2B behavior is preserved. B2B-PERF is NOT LIVE.
- Governance promotion only. No merge, deployment, Azure scaling change, SQL,
  Firebase, Firestore, secret, B3, or DOE action is authorized by this state.

# B2B-PR — LOGIN UX / PERFORMANCE BASELINE PROMOTION / PR GATE

Status: **B2B ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE**

- Accepted B2B runtime candidate: `65766bcf9fc57e50ff8b4fe7dd7cedcffb6825be`.
- Previous frozen baseline: `f2d76449a4881cb24196289ebf63fd4cfaaa7d05`.
- Promoted static/API baseline: `65766bcf9fc57e50ff8b4fe7dd7cedcffb6825be`.
- Static protected set: 48; previous paths missing: 0; only added path:
  `paws-login-performance.js`.
- B2A continuity remains protected; B2B adds Email/Phone single-flight login UX,
  sanitized in-memory T0–T7 timing, post-T7 optional Firestore enrichment,
  SQL-authoritative FacultyId, safe My Timetable reconciliation, stale-user
  protection, and precise password-change diagnostics.
- Governance promotion only. No merge, deployment, SQL, Firebase, Firestore,
  secret, Azure, B3, or DOE action is authorized by this state.

# B2A-PR — AUTHENTICATION CONTINUITY BASELINE PROMOTION / PR GATE

Status: **B2A ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE**

- Accepted B2A candidate: `f2d76449a4881cb24196289ebf63fd4cfaaa7d05`.
- Previous frozen baseline: `5a7f8a535caaf42992598c6fc8fe301818075e67`.
- Promoted static/API baseline: `f2d76449a4881cb24196289ebf63fd4cfaaa7d05`.
- Static protected set: 47; previous paths missing: 0; only added path:
  `paws-auth-continuity.js`.
- Authentication continuity is accepted: bounded first-401 refresh/replay,
  transient API/SQL failures preserve Firebase login, inactive accounts fail closed,
  and Dashboard self-service capability is explicit for Faculty/HICC/VISC while
  `other_office` is denied.
- Governance promotion only. No merge, deployment, SQL, Firebase, Firestore,
  secret, Azure, B2B, B3, or DOE action is authorized by this state.

# BETA-R4D-12B1D-RG — CORRECTED API BASELINE PROMOTION / PR INTEGRATION GATE

Status: **B1D-R CORRECTED / BASELINE PROMOTED / PR PENDING / NOT LIVE**

- Superseded frozen baseline: `68bda43a71034089a57d3369128e5dafd80f06eb`.
- Promoted frozen baseline (corrected runtime):
  `5a7f8a535caaf42992598c6fc8fe301818075e67`.
- Branch: `feature/beta-r4d12b1d-r-afc-unfiltered-list`.
- `origin/main` before merge: `c83faeb39ab637ba1fa17ca066c74004d8a9d620`.
- Reason: the accepted API runtime corrected the unfiltered AFC list query,
  which had returned 503 `SQL_UNAVAILABLE` because a bare `WHERE` was emitted
  when no predicates were supplied.
- `tools/beta-freeze.js` and `tools/beta-baseline.json` now use the corrected
  runtime as the single static/API trust anchor; `beta-api-freeze.js` still
  imports it and declares no anchor of its own.
- Static protected set 46, delta 0. API protected set 17 runtime files plus
  `deploy/aca/Dockerfile`, delta 1 = `server/src/data/sql-dashboard-repository.js`
  (the intended correction). All nine recorded static `sha256` values unchanged.
- Static freeze PASS (`protected: 46, drift: []`); candidate verifier PASS with
  static drift `[]` and API drift `[]`.
- Scope is limited to freeze configuration, baseline/governance tests, active
  static release evidence metadata, and continuity docs.
- One governance commit is pushed on this branch; one PR goes to `main` and must
  integrate with a merge commit only.
- No SQL apply, permission apply, live proof, live AFC creation, ACR publish,
  ACA deploy, SWA cutover, Azure mutation, A2B, Work Queue, B2A, B2B, or DOE
  change has occurred. B1D-RD, C10 resume, and C11 must not start automatically.

# BETA-R4D-12B1G — BASELINE PROMOTION / PR INTEGRATION GATE

Status: **B1 IMPLEMENTED / B1R+B1R2 ACCEPTED / BASELINE PROMOTED / PR PENDING / NOT LIVE**

- Accepted B1 candidate and required governance parent:
  `68bda43a71034089a57d3369128e5dafd80f06eb`.
- `origin/main` remains `68cd57074bbcf7916da6a031a238175d5530ae0b`; before merge,
  main must still equal that SHA.
- `tools/beta-freeze.js` and `tools/beta-baseline.json` use the candidate as
  the single static/API trust anchor; `beta-api-freeze.js` still imports it.
- Static protected set remains 46 with zero drift. API protection now includes
  `server/src/data/sql-afc-write-repository.js`; runtime and Dockerfile drift
  are zero.
- Candidate-to-governance product-runtime and SQL/business diffs must be empty.
- Only governance configuration, derived hashes, baseline/governance tests,
  active release evidence metadata, and continuity docs are in scope.
- No SQL apply, permission apply, live AFC, deployment, Azure mutation, PR
  merge, A2B, Work Queue, B2A, B2B, or DOE change has occurred.
- After local validation, make one governance commit on this branch, push it,
  open one PR to `main`, and merge with a merge commit only. B1D must not start
  automatically; B1D, B2A, B2B, B3, and DOE remain queued.

# BETA-R4D-12B1R2 — EXACT AFC SQL PERMISSION CONTRACT CORRECTION

Status: **CORRECTED / PENDING ARCHITECT FINAL REVIEW / NOT LIVE**

- Starting B1R2 HEAD: `b38afabeba683f728e751cfca0bfd144e471d5ee`.
- B1R2 correction commit and remote HEAD: `87026ec216ffbd418e2c61fb2f78d6a4862c2584`.
- Same branch: `feature/beta-r4d12b1-afc-dashboard-write-foundation`.
- Frozen baseline remains `b3458f79a05353ce1255874754e1c6c1ec8ee683`.
- 007 permissions and proof now share the same normalized exact permission
  contract: CONNECT, reviewed R4D-10A/10A2 reads, four paws DENYs, five staging
  DENYs, and only the two B1 object grants.
- Valid preflight states are exact pre-B1 and exact idempotent post-B1. Any
  unexpected class, permission, state, object, column, grant option, role,
  ownership, public broadening, missing DENY, or other delta fails before GRANT.
- Offline fixtures cover valid pre/post contracts, the class=1/class=3 guard
  regression, all requested invalid permission variants, and public broadening.
- No runtime/API/UI/auth/data behavior changed. No SQL apply, live permission
  mutation, proof against live, deployment, PR, baseline promotion, A2B, Work
  Queue, B2A, B2B, or DOE change occurred.
- B1R2 correction commit and push succeeded; B1G, B1D, B2A, B2B, B3, and DOE
  remain queued.

# BETA-R4D-12B1R — AFC WRITE SECURITY + DATA INTEGRITY CORRECTIONS

Status: **CORRECTED / PENDING ARCHITECT FINAL REVIEW / NOT LIVE**

- Starting `origin/main`: `68cd57074bbcf7916da6a031a238175d5530ae0b`.
- Feature branch: `feature/beta-r4d12b1-afc-dashboard-write-foundation`.
- Starting B1R HEAD: `59632a1f6c04650fabc177bbb1687ebb904a203f`.
- Correction commit: `438dba9cce6f0c917614643c13e6e011b6a0b668`.
- Frozen baseline remains `b3458f79a05353ce1255874754e1c6c1ec8ee683`.
- B0 remains LIVE ACCEPTED / CLOSED.
- Migration 007 adds `paws.AfcManualRecord`, `paws.vAfcRecordUnified`, and
  `paws_api.CreateAfcRecord` as proposal-only artifacts independent of 005/006.
- Dashboard AFC reads use the unified view and a hard maximum of 2,000 rows;
  AFC counts and faculty detail use the same source. The write repository is
  separate and can invoke only the hard-coded stored procedure.
- The API adds administrator-only GET/POST `/api/v1/dashboard/afc-records`;
  all existing Dashboard routes remain GET-only. Actor identity and record /
  request IDs are server-trusted/generated.
- The admin-only AFC Records tab renders one row per unified record, uses the
  canonical FacultyId selector, validates the frozen reason vocabulary and
  notes/date rules, disables Submit while saving, and reloads from the server.
- B1R corrected exact SQL ReasonCode case, widened procedure validation inputs,
  made schema/object ownership checks fail closed, hardened permission apply
  preflight and least-privilege proof, restored inactive-Faculty AFC history,
  and removed the post-commit response read.
- Focused B1/B1R tests pass 25/25; server suite passes 140/140. Full root and
  emulator suites pass all behavioral tests; each reports only the expected
  three frozen-baseline drift assertions. `git diff --check` and changed-JS
  syntax checks pass.
- No SQL apply, permission apply, live AFC creation, Firestore/Firebase/Auth/
  Rules mutation, Azure mutation, ACR/ACA/SWA deployment, PR, merge, baseline
  promotion, A2B, Work Queue, B2A, B2B, or DOE change occurred.

- Focused B1/B1R tests pass 25/25; server suite passes 140/140. Root and
  emulator behavioral tests are green with only the three expected baseline
  drift assertions.

Next exact action: push the B1R correction commit on the same feature branch,
then return the B1R report. B1G and B1D remain queued.

# PAWS Task Chain

## BETA-R4D-12B0G — FROZEN BASELINE PROMOTION / PR-INTEGRATION GATE

Status: **IMPLEMENTED / RUNTIME ACCEPTED / FROZEN BASELINE PROMOTED / PENDING PR-INTEGRATION / NOT LIVE**

- Reviewed B0 runtime candidate: `b3458f79a05353ce1255874754e1c6c1ec8ee683`.
- Previous frozen baseline: `8b1388f5afe210c761d6dbc3b4240536758f7342`.
- `origin/main` remains `5e5d947fd4c24b340185c1b8bb1a4bbe2c27d67d`; the
  feature branch starts from the accepted candidate and is ahead 2, behind 0.
- The protected static manifest remains exactly 46 paths: previous paths
  missing = 0 and new paths = 0. The old baseline is retained only in
  historical update/spec/plan records.
- The B0G governance commit changes only freeze references, regenerated
  reporting hashes, baseline tests, and active continuity documentation. It
  must not change protected runtime/API bytes.
- Current live R4D-11 remains unchanged. No SQL write, Firestore write,
  Firebase Auth mutation, Rules change, deployment, A2B, Work Queue, B1, B2,
  or DOE work is part of B0G.

Next exact action after the governance commit is one PR to `main`, followed by
required green CI and a merge-commit-only integration gate. After merge, the
next task is **B0D — controlled static release + final live acceptance**. Do
not begin B1.

## BETA-R4D-12B0 — APPROVAL QUEUE REAL-DATA CLEANUP / REVIEW GATE

Status: **IMPLEMENTED / LIVE LEGACY QUEUE CLEANUP COMPLETE / RUNTIME ACCEPTED / FROZEN BASELINE PROMOTED / PENDING PR-INTEGRATION / NOT LIVE**

- Starting `origin/main`: `5e5d947fd4c24b340185c1b8bb1a4bbe2c27d67d`.
- Feature branch: `feature/beta-r4d12b0-approval-queue-real-data-cleanup`.
- Verified Beta Firebase project: `tester-teaching`.
- Live R4D-11 runtime was not deployed or mutated; SQL health remained 200.
- Migration 005 and 006 remain unapplied; no authority seed exists.
- Pre-cleanup inventory: `change_requests` total 3 (`pending` 2,
  `rejected` 1); request types `session_edit` 1 and `faculty_swap` 2.
  `afc_requests` total 2 (`pending_admin` 1, `approved` 1).
- Private backup is outside Git at the B0 output path recorded in
  `PROJECT_STATE.md`, SHA-256
  `e8bbf5e61d1dd60ff44918e0b7d140456f842fcb2c6a66864f59ed5d932ab572`.
- Targeted cleanup deleted exactly two pending change requests and one pending
  AFC request; no `pdf_chunks` children existed. Post-cleanup pending counts
  are all zero, with completed records preserved.
- Azure SQL containment skips legacy approval dependencies, guards direct
  `approval-workflow.js` loading before `UCVM.init()`, and exposes a safe AFC
  facade that preserves panel navigation without Firestore request/approval
  reads or writes.
- Focused B0 and all non-freeze runtime regression tests pass. The only full
  suite failure is the existing zero-drift baseline assertion, intentionally
  reporting the exact three protected frontend B0 files; the freeze baseline
  was not promoted. API freeze remains zero drift.
- No PR, merge, deployment, SQL write, migration, seed, A2B, Work Queue, B1,
  B2, DOE, Firebase Auth, or Firestore-rules change was performed.

Next exact action: Architect review/integration gate for B0. Do not begin B1.

## BETA-R4D-12A5G — FOUNDATION ACCEPTED / CONTINUITY SYNC / PR MERGE GATE

Status: **A5/A5R ACCEPTED FOR INTEGRATION; CONTINUITY DOCUMENTATION ONLY**

- Expected `origin/main`: `342b45ab7433997ed2961dc13a68a2978fa989a5`.
- Accepted branch: `feature/beta-r4d12a5-concurrent-responsibility-assignees`.
- Accepted A5R implementation HEAD before this documentation-only commit:
  `e9a415247c80ade128210384a87992257b4c4959`.
- Expected branch distance before continuity sync: ahead 2, behind 0.
- R4D-12A5 is **FOUNDATION ACCEPTED / NOT LIVE / NOT SEEDED**.
- Migration 005 is MERGED / NOT APPLIED. Migration 006 is MERGED AFTER A5G /
  NOT APPLIED. No authority seed, SQL write, Work Queue implementation,
  deployment, or B-series implementation is included.

Accepted concurrency contract: `exclusive` and `concurrent` are the only
assignment modes; different Faculty rows may overlap only when both are
`concurrent`; same-Faculty overlap and all `exclusive` overlap fail; touching
boundaries and deliberate gaps are valid; co-HICC shares one package; co-VISC
shares one stable leader responsibility; package identity does not depend on
assignees; DOE is independent.

Continuity evidence: R1/R2/R3/R4/R5 = 9/9/0/0/0; four exact Faculty lookups
remain NO_MATCH; 18 legacy-only HICC courses remain historical/not-current
candidates; exact live evidence is 539 Session rows, 24 legacy ambiguous HICC
RoleAssignment rows, and all 18 `paws.Course` rows. Private V2.1 CSV/XLSX
remain outside Git.

Required documentation-only changes:

- Update `agent.Ai/PROJECT_STATE.md` without rewriting historical sections.
- Update this task chain without rewriting historical update files.
- Add `agent.Ai/updates/2026-09-29-beta-r4d12a5-concurrent-authority-accepted.md`.
- Commit only documentation with message
  `docs: record R4D-12A5 concurrent authority acceptance`.
- Re-run `git diff --check`, `node tools/beta-freeze.js`,
  `node tools/beta-api-freeze.js`, and the normal Beta test suite.
- Push the same feature branch and open one PR to `main`.

### Future product order — do not implement in A5G

1. **B0 — Beta Approval Queue real-data cleanup.** Trace each visible ADFA,
   AFC, and Timetable request to its source; classify REAL, TEST, SYNTHETIC,
   HARDCODED, or DEMO/FALLBACK; preserve real business records; remove or
   disable only confirmed non-real data after downstream/audit review. An
   empty queue is correct when no real pending requests exist. Acceptance must
   prove no mock/hardcoded/Firestore-demo fallback remains on the migrated
   Beta path and real SQL/API records remain untouched.
2. **B1 — AFC line-by-line and controlled create.** One AFC record per line
   with canonical Faculty, Start Date, End Date, Reason, and optional Notes;
   `EndDate >= StartDate` including same-day AFC; reasons are University
   Travel, Vacation, RSL, Medical, MAT, Special, Other; Special/Other require
   explanatory Notes. AFC does not reassign HICC/VISC, sessions, DOE, or
   packages automatically.
3. **B2 — Login UX and measured performance diagnostics.** Separate visible
   Signing in state, loading, duplicate-submit prevention, accessible status,
   failure recovery, and retry from timing instrumentation T0 through T7.
   Report T0-T2, T2-T4, T4-T5, T5-T7, and T0-T7. Do not replace Firebase or
   assume cold start without evidence.
4. **B3 — remaining Dashboard/UI cleanup.** Keep after B0, B1, and B2.
5. **DOE semantic/source repair.** Keep after current Dashboard/UI work; do
   not present a sum of personal Faculty DOE percentages as one institutional
   percentage. Required future sources remain Faculty Summary, Faculty
   Workload, UCVM Workload Guidelines, DOE Map/role DOE, Azure
   teaching/service evidence, with experimental DOE logic reference-only.

Parallel owner-dependent path remains: Owner review -> A2B -> SQL-backed
Teaching Assignment Work Queue. It must not block independent B-series work.

## BETA-R4D-12A1 — FOUNDATION ACCEPTED / NOT LIVE / MIGRATION NOT APPLIED

Status: **FOUNDATION ACCEPTED / AWAITING INTEGRATION GATE**

- Accepted branch: `feature/beta-r4d12a1-ta-authority-foundation`.
- Accepted implementation HEAD: `bae3d11784575b4b4dc5f17c9789c023e54de5bf`.
- Live deployed release remains `dcf0607c027a08e5341710a449091fca4c7aa106`; current accepted runtime remains R4D-11.
- This is dormant foundation code. Merging it does not deploy it.
- Migration `005_teaching_assignment_authority_foundation.sql` is proposal-only and NOT applied; no seed data, API mount, Work Queue UI, DOE change, or live SQL/Firebase/Firestore/Azure mutation exists.
- Evidence at acceptance: focused 22/22, server 125/125, Beta 500 passed / 29 skipped / 0 failed, static freeze protected 46 with zero drift, API freeze zero protected runtime drift.

### Immediate next bounded unit — BETA-R4D-12A2

**CONTROLLED TEACHING ASSIGNMENT SEED / SOURCE RECONCILIATION AUDIT**

Read-only first. Produce deterministic reviewed seed evidence for canonical
Subjects, stable HICC/VISC responsibilities, exact HICC Course/Subject scopes,
temporal Faculty assignee windows, Teaching Assignment Groups, explicit HICC
memberships, VISC group leaders, AY + Group + HICC packages, and working-session
ownership. No fuzzy or guessed seeding and no live seed/apply before a later
Architect gate. A2 is not Work Queue UI implementation.

Queued after the bounded A2 audit: SQL-backed read-only Work Queue; owner-directed
Dashboard/UI repair; AFC line-by-line records plus a separate controlled write
design; and DOE semantic/source repair. These queues are not implemented here.

## BETA-R4D-11 — FINAL RELEASE CLOSURE

Status: **COMPLETE / LIVE ACCEPTED / CLOSED**

The deployed release SHA is `dcf0607c027a08e5341710a449091fca4c7aa106`. The release sequence is complete: Dashboard/DOE presentation accepted, ACR guard defect fixed, exact-main Build #134 passed (run `36574888135`), immutable ACR image published by ACR Publish #9 (run `36575614909`), ACA exact-digest activation passed by ACA Deploy #2 (run `36582044521`), static cutover passed by Static Deploy #7 (run `36582983859`), ADFA authenticated acceptance passed, and Faculty authenticated acceptance passed.

Release evidence:

- Tested artifact `azure-beta-dcf0607c027a08e5341710a449091fca4c7aa106`, artifact ID `11036059566`, artifact digest `sha256:2adbfbdcd94ec580d8f5ee84878dab4ebee66d82091ae65b2c5feb4675c00103`.
- Immutable ACR image digest `sha256:a9d9021fec23439fa33bd4f67cc958cec8d2737d0cb9afa90f85912948b12503`.
- Active ACA revision `paws-sql-beta-api-260926--rdcf0607c027a`.
- Faculty scope proved exact `153/153` `SessionId` set equality; admin-boundary calls returned 403; cross-faculty detail returned 403.
- Session writes are disabled; the migrated timetable/dashboard path has no Firestore business fallback; DOE remains presentation-only (`DOE_PRESENTATION_PARITY=YES`, `FULL_DOE_ENGINE_PARITY=NO`).

ACA Deploy #1 (run `36581374421`) is retained as a safe failure before mutation: missing `Microsoft.App/containerApps/read`, `activationPerformed=false`, and no revision/image mutation. The ACR G1 failure is likewise retained as a historical safe failure with no image build/push. No private service-principal identifiers are recorded.

The deployed release SHA and repository main are distinct concepts. Documentation-only advancement of main after this closure must not be described as a deployment. The next task is **AWAITING OWNER / ARCHITECT SCOPING**; no R4D-12 is created.

## Historical task chain (pre-closure)

## BETA-R4D-11G3 — ACR guard PR continuity synchronized / awaiting merge gate

Status: **PR #32 OPEN / CI PASSED / AWAITING FINAL MERGE GATE**

- Base: `origin/main` at `22194b098ddde312c16af5af01633387374cdd72`.
- Clean branch: `fix/beta-r4d11g2-acr-tag-guard`.
- Local implementation `378dd79...` was cherry-picked as `295cc8c...`; the historical R4D-11C branch was not reused.
- Scope: ACR exact-SHA absent-tag classification, behavior-level tests, and continuity documentation only.
- PR #32 is open against `main`; the original accepted PR head before this continuity sync was `16aac238426fafcc59c72719ba3fa6bae35c5171`.
- Azure Beta Build #132 / run ID `36572092893` passed; synthetic PR merge SHA was `b6929c5dfdd3bc21e522beb18a033e71cbb2a8d7`.
- Protected static runtime: 46 paths / zero drift. Protected API runtime: 16 runtime files plus `deploy/aca/Dockerfile` / zero drift.
- No product runtime, Azure, SQL, Firebase, ACR, ACA, SWA, merge, or deployment mutation occurred.
- Current breakpoint: PR #32 exists, CI passed, merge has not occurred, and release has not started.
- Next safe action: await the Architect merge gate. After any future merge, use a new exact-main Build before release.

## BETA-R4D-11A — Dashboard UI + DOE parity

Status: **IMPLEMENTED / AWAITING ARCHITECT REVIEW**

- Branch: `feature/beta-r4d11a-dashboard-ui-doe-parity`
- Base: `6adf40cd8cd89a915e23bcd505d0e3110f91b2e4`
- Added pure DOE/course view models, three administrator-only GET aggregate
  routes, lazy API client methods, four read-only Dashboard tabs, rich detail
  sections, deterministic course/session expansion, and scoped self-service.
- No Firestore dependency/fallback, CRUD/import/rule editor, SQL write,
  deployment, merge, baseline promotion, or PR was performed.
- Server suite: 102/102. Focused R4D-11A frontend suite passes; legacy Stage 3
  source-shape assertions that require the retired lookup-only UI are tracked
  as expected compatibility-test drift.

**Last updated:** 2026-09-27

## BETA-R4D-10B — Dashboard Firestore → Azure SQL/API read cutover

Status: **STAGE 2 IMPLEMENTED / AWAITING ARCHITECT REVIEW**

- Branch: `feature/beta-r4d10b-dashboard-api-client-auth`
- Base: `db777d721ccff5665bc103fba89482a356dc0041`
- Stage 1 audit: accepted (`READY_FOR_IMPLEMENTATION`).
- Stage 2: Dashboard API client methods added; Dashboard auth profile source
  changed from Firestore `users/{uid}` to `/api/v1/me`.
- Current auth path has zero `users/{uid}` reads, zero `UCVM.ready()` calls,
  zero `UCVM.watch()` calls, zero `linkFacultyIdentity()` calls, and one
  `UCVM_PAWS_DATA.currentUser()` call.
- No PR, baseline promotion, deployment, backend, SQL, or live data mutation.
- Next only after Architect approval: Stage 3 Dashboard UI API read cutover and
  fail-closed legacy mutation controls.

## BETA-R4D-9J — Authoritative session-time reconciliation

Status: **LIVE ACCEPTANCE PASSED / READY FOR FINAL PR MERGE**

- Branch: `feature/beta-r4d9j-session-time-reconciliation`
- PR: `#20`
- Starting PR HEAD for live operation: `90b4276cfb03891a679bfce1ae4765f8608a77d9`
- Operator safety fix: `6f875be2302b75082aa51d47a87dfe19b397421c`
- Focused test follow-up: `c825f87497ab2852bf19be9d00b7046da5a7a13e`
- Manifest: 423 corrections; SHA-256 `3802b09a9e0bc5b75a598f45390667577da90e7cb11493a399d0fee947fa17a9`
- Rebuild gate PASS: 4,974 raw Teaching Assignments, 4,970 canonical
  SessionAssignments before/after, 1,937 sessions before/after, identical
  SessionIds and assignment relationships.
- Live repair COMMITTED: 423 updates, 0 inserts, 0 deletes; Session 1,937 ->
  1,937; SessionAssignment 4,970 -> 4,970.
- SessionId SHA before/after:
  `2a105c0086ac52dc574a732d7aef2b2eb9cac0cdfe9648d6ca346c4db1093224`.
- Backup SHA-256:
  `3c47c9890e56d65e3319947da2a88e92aa0cd3ea3d2d803d8ff819ecc7817ad8`.
- Post-SQL: 423/423 new times match; `vCalendarSession` = 1,937; 20/20
  corrected view samples pass.
- Browser/API: `sessionBackend() = azure-sql`,
  `sessionWritesEnabled() = false`, `listSessions().length = 1937`,
  corrected API sample = 20/20.
- Calendar partition PASS: Fall W1 52+25=77; Fall W5 60+9=69; Fall W6
  60+19=79; Spring W4 10+7=17; unique counts equal totals.
- Fall W5 before/after: 37 grid / 32 check -> 60 grid / 9 check; total 69.
- Remaining Check-needed: 493 early-clock + 65 reversed + 35 00:00 sentinel
  = 593; other invalid/out-of-window = 0.
- Rollback preview PASS; `applied=false`, `writesPerformed=false`.
- No protected frontend runtime change; no SWA deployment; no Firestore
  timetable fallback.

## BETA-R4D-9B — Runtime Commit C

Status: **IMPLEMENTED / MERGED / DEPLOYED**

- Fresh base main: `37b4db8a556cb12e588a0f95b08a83e793960851`
- Goal: direct browser timetable reads to the approved ACA API with Firebase
  Auth retained, no Firestore session fallback, and writes fail-closed.
- The production SWA workflow must remain manual exact-main and must not attach
  `.azure-production/api`; the API artifact may remain buildable for packaging.
- Runtime Commit C intentionally changed the protected browser client. Governance
  Commit D is the separate follow-up that promotes the frozen baseline to C.
- No Azure/Firebase/SQL mutation or deployment is part of R4D-9B.

## BETA-R4D-9C — Governance Commit D

Status: **IMPLEMENTED / MERGED / DEPLOYED**

- Parent was Runtime Commit C `4fed98d908476df7c4066062ad6435194d3b0493`; Governance Commit D is now merged and deployed.
- Governance-only changes update the immutable freeze anchor and active docs/tests.
- PR #16 remains the existing review vehicle; no replacement PR is allowed.

## BETA-R4D-9E — Runtime Commit E

Status: **IMPLEMENTED / PR #17 OPEN / GOVERNANCE PROMOTION IN PROGRESS**

- Base main: `4071f7f339418162e473d9a3c7830f625bc1fa35`.
- Branch: `feature/beta-r4d9e-calendar-period-mapping`.
- `azureSessionRow` derives `semester` and `week` from the existing academic
  date mapping; invalid dates fail closed.
- SQL/API/backend/auth/CORS behavior is unchanged.

## BETA-R4D-9H — Governance Commit J

Status: **IN PROGRESS / NOT MERGED / NOT DEPLOYED**

- Parent must be Runtime Commit I `2b10aca5b9ab26ffecdffb685bddd33ae4de70f5`.
- Governance-only changes promote the freeze anchor and update active tests/docs.
- Keep PR #19 as the only review vehicle; do not create a replacement PR.

## BETA-R4D-4 — ACA packaging + UAMI SQL adapter

Status: **R4D-4A HARDENED / CI GREEN / DRAFT PR OPEN**

- Branch: `task/beta-r4d4-aca-packaging`
- Base: `main` at `ffd870ee5faae298049df08d1bcb616832a07d87`
- Adds the official Node 22 Functions Dockerfile, deterministic API artifact
  packaging, private-file exclusions, and explicit `mssql` Azure AD default
  authentication for `PAWS_SQL_MI_CLIENT_ID`.
- Existing Firebase verification, public routes, and frontend freeze assets
  remain unchanged.
- No Azure deployment, ACR push, SQL mutation, or merge is authorized in this
  phase.

Draft PR: https://github.com/Alex1122341/Teaching-assignment-azure/pull/14

R4D-4A adds strict allowlist parsing, conflict detection, secure encryption
enforcement, stale-reference cleanup, and a no-push Docker build step to the
existing workflow. Azure Beta Build run `36289550648` passed. Next safe action:
architect review. Do not merge, deploy, push an image, or mutate
Azure/SQL/Firebase/SWA.

## P0 — Current Beta objective

Get the Azure Beta frontend reading the existing Azure SQL database.

### BETA-R0 — SQL foundation/import

Status: **COMPLETE as a loaded checkpoint**

- Azure SQL reset completed.
- canonical schema/data load completed.
- do not rerun reset/initial loader.
- PR #3 remains Draft/open as the migration foundation.

### BETA-R1 — connect frontend read path to Azure SQL

Status: **IMPLEMENTATION COMPLETE / NOT DEPLOYED**

PR #6:

- base `main` (`ea80eecc9fa2ac2b693c23979bad5c5809a26863`) — retargeted 2026-09-26
- **Runtime Commit A** `6eeb1a4ac8c9565a4afbf479277a7e2f543f9e26` (merge of `main` into the PR
  branch; parents `075852b…` + `ea80eecc…`; tree `543b00af…`)
- **Commit B (BETA-R3A-3)** — governance-only: promotes the frozen baseline from
  `86bd5aa2c8a25259f3f708e49b322220ff43a147` to `6eeb1a4ac8c9565a4afbf479277a7e2f543f9e26`
- HEAD = Commit B; the 4 BETA-R1 commits `c006c9a`, `b230718`, `4af5af8`, `075852b` preserved
- Firebase login retained
- API token verification
- SQL UserProfile authorization
- `/api/v1/sessions` → `paws.vCalendarSession`
- no Firestore session fallback
- session writes disabled
- no DOE changes
- protected runtime assets changed by Commit B: **0** (all 45 blobs identical to Commit A)
- protected path set 44 → 45 (superset; `paws-data-client.js` added)
- zero protected runtime drift required on `pull_request` and on `push` to `main`
- **PR #6 is NOT merged and NOT deployed.** Do not merge on green CI alone: architect review
  and owner approval are required, and the later merge must preserve Commit A ancestry
  (no squash, no rebase-merge)

### BETA-R2 — activation preview

Status: **NEXT**

Read-only/operator preview only:

1. build/review exact six-profile UserProfile plan;
2. verify HICC-1 exact Faculty link;
3. confirm HICC-2 exclusion;
4. inspect live `paws_swa_beta` principal state;
5. preview narrow 004 permission contract;
6. inspect SWA runtime setting names as PRESENT/ABSENT, never values;
7. verify PR #6 candidate/artifact;
8. stop before live mutation.

Expected output:

`READY-FOR-LIVE-ACTIVATION` or a precise blocker.

### BETA-R3 — live activation

Status: **NOT AUTHORIZED YET**

Only after explicit owner approval and a clean R2:

- insert approved UserProfile rows;
- create/configure runtime SQL principal if needed;
- apply reviewed read permissions;
- configure required server-side runtime settings;
- deploy exact candidate;
- run authenticated live smoke test.

Do not combine R2 preview and R3 mutation without explicit approval.

### BETA-R4 — first live SQL-backed Beta validation

Status: **PENDING R3**

Prove:

- Firebase login works;
- SQL profile lookup works;
- Beta timetable shows Azure SQL sessions;
- browser has no SQL credentials;
- no Firestore session fallback;
- writes remain fail-closed;
- errors fail closed.

## Separate/parallel Beta work

### PR #5 Faculty enrichment

Status: Draft, architecture accepted, live apply not completed at last checkpoint.

Do not let enrichment block the first timetable connection unless a required field is actually missing.

### Session reconciliation

Status: needed before destructive/session migration decisions.

Classify 1,861 Firestore vs 1,937 SQL deterministically. This does not block a read-only SQL Beta if the owner accepts the loaded SQL baseline for the read path.

### PR #3 metadata cleanup

Status: historical prose drift remains possible.

Do not rerun operations because the PR body still mentions the old empty checkpoint.

## HOLD

### PR #4 old session-read candidate

Status: HOLD / reference only.

Do not merge as-is.

PR #6 supersedes it for the current Beta-R1 implementation direction.

## Experimental/Demo track

Repository `Teaching-assignment`.

### P3.1

PR #76 remains a future-feature architecture source.

Do not require full P3.1 completion before the immediate Beta SQL connection milestone.

### DOE

Current owner decision:

- keep DOE algorithm/engine in Experimental/Demo;
- no Azure DOE migration/rewrite now;
- DOE must not block BETA-R1/R2/R3.

## Later work, not current P0

- Beta write APIs
- full Change Request SQL port
- live AFC SQL workflow/document sealing
- Published Timetable implementation
- P3.1 authority/review port
- LAB SQL port
- DOE SQL port
- complete Firestore retirement
- production hardening/hosting redesign if owner chooses it


# Historical checkpoint — P3B4 AFC artifact specification (superseded 2026-10-04)

This planning-only checkpoint is superseded by the current Tasks 1–7 implementation status at the top of this file.

## P3B3 AFC frontend/API candidate

Status: **CI ACCEPTED FOR EXACT HEAD / REVIEW-ONLY / NOT MERGED / NOT DEPLOYED**

- Branch: `feature/p3b3-afc-frontend-api`.
- Exact head tested: `1454934473d2e1431402f22c8b02d9584b8be4d0`.
- GitHub Actions `Azure Beta Build` run `37214972330` (run 170): SUCCESS.
- Existing test/freeze evidence: root 662 total / 633 passed / 29 skipped / 0 failed; server 224/224; focused 29/29; static freeze 49 paths and API freeze 27 paths, no drift.
- Code review found rapid repeat submits may create duplicate AFC requests because there is no single-flight lock and each attempt gets a new request ID.
- The separate owner question for the narrow P3B3 fix remains unanswered. Do not implement it until answered.
- No PR, merge, or deployment is recorded for this checkpoint.

## Cloudflare named endpoint

Status: **BLOCKED_EXTERNAL_ACCOUNT_OR_DOMAIN**

Read-only account inspection found an authenticated Cloudflare account, no DNS zones/domains, and no named tunnels. Do not create a tunnel or change DNS without a concrete authorized domain/zone and explicit task.

## P3B4 approved AFC artifact

Status: **OWNER DESIGN APPROVED / SPECIFICATION DRAFTED / OWNER SPEC REVIEW PENDING / NO IMPLEMENTATION / NOT LIVE**

- Branch: `feature/p3b4-afc-approved-artifact`, based on P3B3 exact head `1454934473d2e1431402f22c8b02d9584b8be4d0`.
- Specification: `docs/superpowers/specs/2026-10-04-p3b4-afc-approved-artifact.md`.
- Proposed contract: immutable SQL `varbinary(max)` PDF artifact, server-rendered from SQL-authoritative approved data, authenticated and idempotent retrieval/creation, integrity metadata, no public URL.
- No code, SQL migration, table/procedure/grant, live SQL write, Firebase/Firestore change, deployment, merge, or frontend cutover.
- Next gate: owner reviews the saved specification. After approval, write a concrete implementation plan and obtain separate plan approval before coding.
- P3B2 run `37205085774` and P3B3 run `37214972330` are already verified successful; do not repeat without a change.

**Next action:** Commit and push the docs-only spec/checkpoint on the feature branch, present the saved spec to the owner for review, and wait before implementation planning.
## 2026-10-04 — P3B3 duplicate-submit closure
- Fixed the AFC SQL-mode frontend single-flight defect and added regression coverage.
- Product commit `adb943ccadff8851ba9de47bfc6b1d226916b89b`; baseline/governance commit `c818f3937b4fca6372312c41a484ae541a7aa6ae`.
- Exact-head Azure Beta Build run `37216988289` SUCCESS.
- Root suite 666/637 passed/29 skipped; server 224/224; focused client+legacy 50/50; baseline/governance 27/27; static 49 and API 27 protected files, no drift.
- No live SQL/Firebase/cloud/network/deployment changes. Branch remains unmerged and undeployed.
- Stable Cloudflare hostname blocked by unavailable authorized DNS zone/domain. P3B4 remains design-only per owner approval.



## 2026-10-08 — Manual DOE release complete
- Owner-confirmed signed additive DOE and editable Course / Subject / Scope published via PR76. Live source e1005a909eca0c18df19f3a8f23b722d01084896; runtime anchor33f1742a938702643cdec946352db05875641929.
- Exact-main build37874892141 and migration37874892158 SUCCESS; existing emulator799/799 and governance53/53. No new tests or local test execution.
- Migration029 applied; scoped procedure EXECUTE membership and CourseCode/CourseName reads. Pre-existing db_owner unchanged; broad DOE roles empty. Runtime60-file attestation and API/SQL health passed; existing gates unchanged, manual gate enabled.
- Hosting60 assets released, version c81a9c4ffcc263d5, release1791513302939000. CLI release succeeded before debug-log cleanup EBUSY/exit1; no repeated release. Public manual script equals source SHA256992ff87c3a9e13c455d0e2a2cd8a9e43dd4256de610f38d6cb8cee9cb9f992de.
- Live editor verified editable scope/174 suggestions, enabled Save assignment, signed DOE input without min/step any, existing source DOE visible. Read-only acceptance; no invented negotiated entries.
- Postflight manual records0, role records196, supervision snapshots116. Prior111 formal targets and five deferred targets preserved. Do not rerun imports.
- Screenshot: C:/Users/xinyu/Documents/Codex/2026-08-31/outputs/manual-doe-20261008/manual-doe-editor.png.
- Rollback: C:/PAWS/Runtime/Acceptance/WorksheetDOE-20261008/Start-WorksheetDOE-Live.ps1. New launcher: C:/PAWS/Runtime/Acceptance/ManualDOE-20261008/Start-ManualDOE-Live.ps1.
- Breakpoint: published. Administrators enter actual negotiated values case by case; helper positive credit remains separate; negative adjustment requires Notes. No automatic paired allocations.


## 2026-10-08 — Faculty reference parity request
Read-only comparison complete; manual versus automatic DOE interaction clarification pending. See updates/2026-10-08-faculty-reference-ui-review.md. No product/live changes.


## 2026-10-08 — Reference parity design review
Owner approved retaining manual signed DOE over the automatic policy baseline. Written specification: docs/superpowers/specs/2026-10-08-faculty-ui-doe-rulebook-parity-design.md. Current gate: written-spec review; implementation plan follows its approval. No product or live changes.

# Owner queue update — 2026-10-16 reconnect

Finish current Tasks12–14 work/Away migration acceptance first. Then advance09 My Change History export,10 faculty-visible timetable Changes tab,11 history filters/downloads. Include Faculty Dashboard authorized history of Lookup data changes, AFC changes and DOE Rule Book changes. Owner directs recommended decisions without questions; record and skip genuinely human-only dependencies and continue other implementable work. Preserve privacy, source/coverage notices and durable audit evidence; do not fabricate historical events. These features belong in a separate feature PR after111, not in its bounded SQL correction. Prior instructions forbidding any next-task work are superseded for09–11 only.

# Immediate: restore live maintenance-broken ingress — 2026-10-23

Use separate reviewed origin-only repair from currentmain, exactmain build/immutable freezes and Hosting-only publication, then served85/runtime/SQL/gates/CORS/browser and Recovery config synchronization. Existing API restored, no business-data migration. Owner waives local tests/install; no greenCI claim. PR125/School Testing stays separate and resumes after live restoration. Read2026-10-23-maintenance-origin-recovery-ready update before acting.

